// api/admin/categories.js
// Bogbon Admin — Kategoriyalar CRUD, iyerarxiya (parent_id) va mahsulotlar bog'lanishi (ESM)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

function slugifyUz(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replace(/o['‘’`ʻʼ]/g, "o")
    .replace(/g['‘’`ʻʼ]/g, "g")
    .replace(/sh/g, "sh")
    .replace(/ch/g, "ch")
    .replace(/['‘’`ʻʼ"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function normalizeText(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/['‘’`ʻʼ]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ");
}

async function fetchAllRows(supabaseUrl, headers, table, selectCols = "*") {
  const pageSize = 1000;
  let offset = 0;
  let all = [];
  while (true) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/${table}?select=${encodeURIComponent(selectCols)}&limit=${pageSize}&offset=${offset}`,
      { headers }
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `${table} jadvalini o‘qishda xatolik (${res.status})`);
    }
    const chunk = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    all = all.concat(chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }
  return all;
}

function hasCycle(categoryId, candidateParentId, allCategories) {
  if (!candidateParentId) return false;
  if (String(categoryId) === String(candidateParentId)) return true;

  const parentMap = new Map(allCategories.map((c) => [String(c.id), c.parent_id ? String(c.parent_id) : null]));
  let curr = String(candidateParentId);
  let steps = 0;

  while (curr && steps < 50) {
    if (curr === String(categoryId)) return true;
    curr = parentMap.get(curr) || null;
    steps += 1;
  }
  return false;
}

async function parseError(res, fallback) {
  try {
    const data = await res.json();
    return data?.message || data?.error || data?.details || fallback;
  } catch (_) {
    return fallback;
  }
}

export default async function handler(req, res) {
  const isWrite = req.method !== "GET";
  const auth = await verifyAdminRequest(req, {
    requireWrite: isWrite,
    permission: isWrite ? "categories.write" : "products.read",
  });

  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, code: auth.code, error: auth.error });
  }

  const { supabaseUrl, headers } = auth;

  try {
    // 1. KATEGORIYALAR RO'YXATI, QIDIRUV VA FILTR (GET)
    if (req.method === "GET") {
      const { q = "", status = "all", parent = "all" } = req.query || {};

      const [categoriesRaw, productsRaw] = await Promise.all([
        fetchAllRows(supabaseUrl, headers, "categories", "*"),
        fetchAllRows(supabaseUrl, headers, "products", "id,category_id,category"),
      ]);

      // Har bir kategoriya uchun ichki kategoriyalar va mahsulotlar sonini hisoblash
      const childCountMap = new Map();
      const byIdMap = new Map();
      for (const c of categoriesRaw) {
        byIdMap.set(String(c.id), c);
        if (c.parent_id) {
          const pid = String(c.parent_id);
          childCountMap.set(pid, (childCountMap.get(pid) || 0) + 1);
        }
      }

      const productCountById = new Map();
      const productCountByNormName = new Map();
      for (const p of productsRaw) {
        if (p.category_id) {
          const cid = String(p.category_id);
          productCountById.set(cid, (productCountById.get(cid) || 0) + 1);
        } else if (p.category) {
          const norm = normalizeText(p.category);
          productCountByNormName.set(norm, (productCountByNormName.get(norm) || 0) + 1);
        }
      }

      const enriched = categoriesRaw.map((c) => {
        const idStr = String(c.id);
        const parentObj = c.parent_id ? byIdMap.get(String(c.parent_id)) : null;
        const countById = productCountById.get(idStr) || 0;
        const countByLegacyName = productCountByNormName.get(normalizeText(c.name)) || 0;

        return {
          ...c,
          parent_name: parentObj ? parentObj.name : null,
          children_count: childCountMap.get(idStr) || 0,
          products_count: countById + countByLegacyName,
        };
      });

      // Tartiblash: sort_order ASC, name ASC
      enriched.sort((a, b) => {
        const orderDiff = Number(a.sort_order || 0) - Number(b.sort_order || 0);
        if (orderDiff !== 0) return orderDiff;
        return String(a.name || "").localeCompare(String(b.name || ""), "uz");
      });

      const normQ = normalizeText(q);
      const filtered = enriched.filter((c) => {
        if (normQ) {
          const hay = normalizeText(`${c.name || ""} ${c.slug || ""} ${c.description || ""} ${c.parent_name || ""}`);
          if (!hay.includes(normQ)) return false;
        }
        if (status === "active" && !c.is_active) return false;
        if (status === "inactive" && c.is_active) return false;
        if (parent === "root" && c.parent_id) return false;
        if (parent === "sub" && !c.parent_id) return false;
        return true;
      });

      return res.status(200).json({
        ok: true,
        data: {
          items: filtered,
          allCategories: enriched.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            parent_id: c.parent_id,
            parent_name: c.parent_name,
            is_active: c.is_active,
          })),
          summary: {
            total: enriched.length,
            active: enriched.filter((c) => c.is_active).length,
            inactive: enriched.filter((c) => !c.is_active).length,
            rootCount: enriched.filter((c) => !c.parent_id).length,
            subCount: enriched.filter((c) => Boolean(c.parent_id)).length,
          },
        },
      });
    }

    // 2. YANGI KATEGORIYA QO'SHISH (POST)
    if (req.method === "POST") {
      const body = req.body || {};
      const name = String(body.name || "").trim();
      if (!name) {
        return res.status(400).json({ ok: false, error: "Kategoriya nomi majburiy." });
      }

      let slug = slugifyUz(body.slug || name);
      if (!slug) {
        slug = `cat-${Date.now()}`;
      }

      const parentId = body.parent_id ? String(body.parent_id).trim() : null;
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;

      // Slug unikal ekanligini tekshirish, band bo'lsa suffiks qo'shish
      const slugCheckRes = await fetch(
        `${supabaseUrl}/rest/v1/categories?slug=eq.${encodeURIComponent(slug)}&select=id&limit=1`,
        { headers }
      );
      if (slugCheckRes.ok) {
        const dup = await slugCheckRes.json();
        if (Array.isArray(dup) && dup.length > 0) {
          slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
        }
      }

      const insertPayload = {
        name,
        slug,
        description: String(body.description || "").trim() || null,
        image_url: String(body.image_url || "").trim() || null,
        parent_id: parentId || null,
        sort_order: sortOrder,
        is_active: body.is_active !== false,
      };

      const createRes = await fetch(`${supabaseUrl}/rest/v1/categories`, {
        method: "POST",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify(insertPayload),
      });

      if (!createRes.ok) {
        const msg = await parseError(createRes, "Kategoriyani saqlashda xatolik.");
        return res.status(400).json({ ok: false, error: msg });
      }

      const createdRows = await createRes.json();
      const created = Array.isArray(createdRows) ? createdRows[0] : createdRows;

      await writeAuditLog(auth, {
        action: "create_category",
        entityType: "category",
        entityId: created?.id,
        details: { name: created?.name, slug: created?.slug, parent_id: created?.parent_id },
      });

      return res.status(201).json({ ok: true, data: created });
    }

    // 3. KATEGORIYANI TAHRIRLASH (PATCH / PUT)
    if (req.method === "PATCH" || req.method === "PUT") {
      const body = req.body || {};
      const id = (req.query && req.query.id) || body.id;
      if (!id) {
        return res.status(400).json({ ok: false, error: "Kategoriya ID ko‘rsatilmagan." });
      }

      const allCats = await fetchAllRows(supabaseUrl, headers, "categories", "id,name,slug,parent_id");
      const current = allCats.find((c) => String(c.id) === String(id));
      if (!current) {
        return res.status(404).json({ ok: false, error: "Kategoriya topilmadi." });
      }

      const patch = {};
      if (body.name !== undefined) {
        const cleanName = String(body.name || "").trim();
        if (!cleanName) {
          return res.status(400).json({ ok: false, error: "Kategoriya nomi bo‘sh bo‘lishi mumkin emas." });
        }
        patch.name = cleanName;
      }

      if (body.slug !== undefined) {
        const cleanSlug = slugifyUz(body.slug || patch.name || current.name);
        if (!cleanSlug) {
          return res.status(400).json({ ok: false, error: "Slug noto‘g‘ri." });
        }
        const dupSlug = allCats.find((c) => String(c.id) !== String(id) && c.slug === cleanSlug);
        if (dupSlug) {
          return res.status(400).json({ ok: false, error: "Bu slug boshqa kategoriyada ishlatilgan." });
        }
        patch.slug = cleanSlug;
      }

      if (body.description !== undefined) {
        patch.description = String(body.description || "").trim() || null;
      }
      if (body.image_url !== undefined) {
        patch.image_url = String(body.image_url || "").trim() || null;
      }
      if (body.sort_order !== undefined) {
        patch.sort_order = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
      }
      if (body.is_active !== undefined) {
        patch.is_active = Boolean(body.is_active);
      }

      if (body.parent_id !== undefined) {
        const nextParentId = body.parent_id ? String(body.parent_id).trim() : null;
        if (nextParentId && hasCycle(id, nextParentId, allCats)) {
          return res.status(400).json({
            ok: false,
            error: "O‘ziga o‘zi yoki o‘zining ichki kategoriyasiga biriktirish (sikl) mumkin emas.",
          });
        }
        patch.parent_id = nextParentId;
      }

      patch.updated_at = new Date().toISOString();

      const updateRes = await fetch(
        `${supabaseUrl}/rest/v1/categories?id=eq.${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { ...headers, Prefer: "return=representation" },
          body: JSON.stringify(patch),
        }
      );

      if (!updateRes.ok) {
        const msg = await parseError(updateRes, "Kategoriyani yangilashda xatolik.");
        return res.status(400).json({ ok: false, error: msg });
      }

      const updatedRows = await updateRes.json();
      const updated = Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;

      // Agar kategoriya nomi o'zgargan bo'lsa, bog'langan mahsulotlarning category matnini ham yangilaymiz
      if (patch.name && patch.name !== current.name) {
        await fetch(
          `${supabaseUrl}/rest/v1/products?category_id=eq.${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({ category: patch.name, updated_at: new Date().toISOString() }),
          }
        );
      }

      await writeAuditLog(auth, {
        action: "update_category",
        entityType: "category",
        entityId: id,
        details: patch,
      });

      return res.status(200).json({ ok: true, data: updated });
    }

    // 4. KATEGORIYANI O'CHIRISH (DELETE)
    if (req.method === "DELETE") {
      const id = (req.query && req.query.id) || (req.body && req.body.id);
      const force = String(req.query?.force || req.body?.force || "false") === "true";

      if (!id) {
        return res.status(400).json({ ok: false, error: "Kategoriya ID ko‘rsatilmagan." });
      }

      // Bog'langan mahsulotlar va ichki kategoriyalarni tekshirish
      const [prodRes, subRes] = await Promise.all([
        fetch(
          `${supabaseUrl}/rest/v1/products?category_id=eq.${encodeURIComponent(id)}&select=id`,
          { headers }
        ),
        fetch(
          `${supabaseUrl}/rest/v1/categories?parent_id=eq.${encodeURIComponent(id)}&select=id`,
          { headers }
        ),
      ]);

      const linkedProducts = prodRes.ok ? await prodRes.json() : [];
      const childCats = subRes.ok ? await subRes.json() : [];
      const prodCount = Array.isArray(linkedProducts) ? linkedProducts.length : 0;
      const subCount = Array.isArray(childCats) ? childCats.length : 0;

      if ((prodCount > 0 || subCount > 0) && !force) {
        return res.status(409).json({
          ok: false,
          code: "CATEGORY_HAS_DEPENDENCIES",
          requiresConfirmation: true,
          productsCount: prodCount,
          childrenCount: subCount,
          error: `Ushbu kategoriyada ${prodCount} ta mahsulot va ${subCount} ta ichki kategoriya mavjud. O‘chirilsa, mahsulotlar o‘chmaydi — ularning bog‘lanishi uziladi.`,
        });
      }

      // Bog'langan mahsulotlarning category_id qiymatini xavfsiz NULL qilamiz (mahsulotlar o'chmaydi)
      if (prodCount > 0) {
        await fetch(
          `${supabaseUrl}/rest/v1/products?category_id=eq.${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({ category_id: null, updated_at: new Date().toISOString() }),
          }
        );
      }

      // Ichki kategoriyalarni asosiy (root) darajaga ko'taramiz
      if (subCount > 0) {
        await fetch(
          `${supabaseUrl}/rest/v1/categories?parent_id=eq.${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({ parent_id: null, updated_at: new Date().toISOString() }),
          }
        );
      }

      const delRes = await fetch(
        `${supabaseUrl}/rest/v1/categories?id=eq.${encodeURIComponent(id)}`,
        { method: "DELETE", headers }
      );

      if (!delRes.ok) {
        const msg = await parseError(delRes, "Kategoriyani o‘chirishda xatolik.");
        return res.status(400).json({ ok: false, error: msg });
      }

      await writeAuditLog(auth, {
        action: "delete_category",
        entityType: "category",
        entityId: id,
        details: { unlinkedProducts: prodCount, detachedChildren: subCount },
      });

      return res.status(200).json({
        ok: true,
        data: {
          deleted: true,
          message:
            prodCount > 0
              ? `Kategoriya o‘chirildi. ${prodCount} ta mahsulot saqlab qolindi.`
              : "Kategoriya muvaffaqiyatli o‘chirildi.",
        },
      });
    }

    return res.status(405).json({ ok: false, error: "Ruxsat etilmagan metod." });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "Serverda ichki xatolik yuz berdi."),
    });
  }
}
