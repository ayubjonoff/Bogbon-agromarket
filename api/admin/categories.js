// api/admin/categories.js
// Bogbon Admin — Kategoriyalar CRUD, iyerarxiya, joylashuv, dizayn sozlamalari va mahsulotlar bog'lanishi (ESM)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const VALID_PLACEMENTS = new Set([
  "homepage_main",
  "catalog_tabs",
  "catalog_bar",
  "header_menu",
  "sidebar",
  "products_page",
  "category_page",
  "landing_page",
]);

const VALID_DISPLAY_TYPES = new Set([
  "grid",
  "list",
  "horizontal_scroll",
  "image_card",
  "banner",
  "compact_card",
]);

const VALID_STATUSES = new Set(["draft", "published"]);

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

function sanitizeUrl(val) {
  const s = String(val || "").trim();
  if (!s) return null;
  if (s.startsWith("https://") || s.startsWith("http://") || s.startsWith("/")) {
    return s;
  }
  return null;
}

function sanitizePlacements(input, fallback = ["catalog_bar"]) {
  if (!Array.isArray(input)) return fallback;
  const cleaned = Array.from(
    new Set(input.map((x) => String(x || "").trim()).filter((x) => VALID_PLACEMENTS.has(x)))
  );
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeDisplayType(val, fallback = "compact_card") {
  const clean = String(val || "").trim();
  return VALID_DISPLAY_TYPES.has(clean) ? clean : fallback;
}

function sanitizeStatus(val, fallback = "published") {
  const clean = String(val || "").trim();
  return VALID_STATUSES.has(clean) ? clean : fallback;
}

function sanitizeDeviceVisibility(input) {
  const src = input && typeof input === "object" ? input : {};
  return {
    desktop: src.desktop !== false,
    tablet: src.tablet !== false,
    mobile: src.mobile !== false,
  };
}

function sanitizeDesignConfig(input) {
  const src = input && typeof input === "object" ? input : {};
  const clampNum = (v, min, max, def) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, Math.round(n)));
  };
  const safeColor = (v, def) => {
    const s = String(v || "").trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : def;
  };

  return {
    card_size: ["sm", "md", "lg"].includes(src.card_size) ? src.card_size : "md",
    card_shape: ["rounded", "square", "pill"].includes(src.card_shape) ? src.card_shape : "rounded",
    border_radius: clampNum(src.border_radius, 0, 32, 16),
    image_position: ["top", "left", "background", "none"].includes(src.image_position)
      ? src.image_position
      : "top",
    image_height: clampNum(src.image_height, 60, 360, 140),
    title_position: ["bottom", "top", "overlay", "hidden"].includes(src.title_position)
      ? src.title_position
      : "bottom",
    show_title: src.show_title !== false,
    text_size: clampNum(src.text_size, 11, 28, 14),
    section_bg: safeColor(src.section_bg, "#ffffff"),
    card_bg: safeColor(src.card_bg, "#f8fafc"),
    gap: clampNum(src.gap, 4, 40, 12),
    cols_desktop: clampNum(src.cols_desktop, 1, 6, 4),
    cols_tablet: clampNum(src.cols_tablet, 1, 4, 3),
    cols_mobile: clampNum(src.cols_mobile, 1, 3, 2),
  };
}

function sanitizeIsoDate(val) {
  const s = String(val || "").trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function clampProductsLimit(val, fallback = 24) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(200, Math.max(1, Math.round(n)));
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

  const parentMap = new Map(
    allCategories.map((c) => [String(c.id), c.parent_id ? String(c.parent_id) : null])
  );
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

async function makeUniqueSlug(supabaseUrl, headers, rawSlug) {
  let slug = slugifyUz(rawSlug) || `cat-${Date.now()}`;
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
  return slug;
}

async function syncLinkedProducts(supabaseUrl, headers, categoryId, categoryName, productIds) {
  if (!Array.isArray(productIds)) return;
  const cleanIds = Array.from(new Set(productIds.map((id) => String(id || "").trim()).filter(Boolean)));
  const nowIso = new Date().toISOString();

  // Avval eski bog'lanishdan olib tashlanadiganlarini bo'shatamiz
  const curRes = await fetch(
    `${supabaseUrl}/rest/v1/products?category_id=eq.${encodeURIComponent(categoryId)}&select=id`,
    { headers }
  );
  const currentLinked = curRes.ok ? await curRes.json() : [];
  const toUnlink = (Array.isArray(currentLinked) ? currentLinked : [])
    .map((p) => String(p.id))
    .filter((id) => !cleanIds.includes(id));

  for (const pid of toUnlink) {
    await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(pid)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ category_id: null, updated_at: nowIso }),
    });
  }

  for (const pid of cleanIds) {
    await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(pid)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        category_id: categoryId,
        category: categoryName,
        updated_at: nowIso,
      }),
    });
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
      const { q = "", status = "all", parent = "all", placement = "all" } = req.query || {};

      const [categoriesRaw, productsRaw] = await Promise.all([
        fetchAllRows(supabaseUrl, headers, "categories", "*"),
        fetchAllRows(supabaseUrl, headers, "products", "id,category_id,category"),
      ]);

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
          status: sanitizeStatus(c.status, "published"),
          is_visible: c.is_visible !== false,
          placements: sanitizePlacements(c.placements, c.parent_id ? ["catalog_bar"] : ["catalog_tabs", "catalog_bar"]),
          display_type: sanitizeDisplayType(c.display_type, "compact_card"),
          design_config: sanitizeDesignConfig(c.design_config),
          device_visibility: sanitizeDeviceVisibility(c.device_visibility),
          products_limit: clampProductsLimit(c.products_limit, 24),
          parent_name: parentObj ? parentObj.name : null,
          children_count: childCountMap.get(idStr) || 0,
          products_count: countById + countByLegacyName,
        };
      });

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
        if (status === "draft" && c.status !== "draft") return false;
        if (status === "published" && c.status !== "published") return false;
        if (parent === "root" && c.parent_id) return false;
        if (parent === "sub" && !c.parent_id) return false;
        if (placement !== "all" && !c.placements.includes(placement)) return false;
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
            status: c.status,
            is_visible: c.is_visible,
          })),
          summary: {
            total: enriched.length,
            active: enriched.filter((c) => c.is_active).length,
            inactive: enriched.filter((c) => !c.is_active).length,
            draft: enriched.filter((c) => c.status === "draft").length,
            published: enriched.filter((c) => c.status === "published").length,
            rootCount: enriched.filter((c) => !c.parent_id).length,
            subCount: enriched.filter((c) => Boolean(c.parent_id)).length,
          },
        },
      });
    }

    // 2. YANGI KATEGORIYA QO'SHISH YOKI NUSXALASH (POST)
    if (req.method === "POST") {
      const body = req.body || {};

      // 2a. Nusxalash (duplicate)
      if (body.action === "duplicate" && body.source_id) {
        const srcRes = await fetch(
          `${supabaseUrl}/rest/v1/categories?id=eq.${encodeURIComponent(body.source_id)}&select=*&limit=1`,
          { headers }
        );
        const srcRows = srcRes.ok ? await srcRes.json() : [];
        const src = Array.isArray(srcRows) ? srcRows[0] : null;
        if (!src) {
          return res.status(404).json({ ok: false, error: "Nusxalanadigan kategoriya topilmadi." });
        }

        const copyName = `${src.name} (nusxa)`;
        const copySlug = await makeUniqueSlug(supabaseUrl, headers, `${src.slug}-copy`);

        const dupPayload = {
          name: copyName,
          slug: copySlug,
          description: src.description || null,
          image_url: src.image_url || null,
          banner_url: src.banner_url || null,
          icon: src.icon || null,
          parent_id: src.parent_id || null,
          sort_order: Number(src.sort_order || 0) + 1,
          is_active: true,
          is_visible: false,
          status: "draft",
          placements: sanitizePlacements(src.placements, ["catalog_bar"]),
          display_type: sanitizeDisplayType(src.display_type, "compact_card"),
          design_config: sanitizeDesignConfig(src.design_config),
          device_visibility: sanitizeDeviceVisibility(src.device_visibility),
          products_limit: clampProductsLimit(src.products_limit, 24),
          start_date: src.start_date || null,
          end_date: src.end_date || null,
        };

        const dupRes = await fetch(`${supabaseUrl}/rest/v1/categories`, {
          method: "POST",
          headers: { ...headers, Prefer: "return=representation" },
          body: JSON.stringify(dupPayload),
        });

        if (!dupRes.ok) {
          const msg = await parseError(dupRes, "Kategoriyadan nusxa olishda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        const createdRows = await dupRes.json();
        const created = Array.isArray(createdRows) ? createdRows[0] : createdRows;

        await writeAuditLog(auth, {
          action: "duplicate_category",
          entityType: "category",
          entityId: created?.id,
          details: { source_id: body.source_id, name: created?.name },
        });

        return res.status(201).json({ ok: true, data: created });
      }

      // 2b. Yangi kategoriya yaratish
      const name = String(body.name || "").trim();
      if (!name) {
        return res.status(400).json({ ok: false, error: "Kategoriya nomi majburiy." });
      }

      const parentId = body.parent_id ? String(body.parent_id).trim() : null;
      const slug = await makeUniqueSlug(supabaseUrl, headers, body.slug || name);
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;

      const startDate = sanitizeIsoDate(body.start_date);
      const endDate = sanitizeIsoDate(body.end_date);
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        return res.status(400).json({
          ok: false,
          error: "Tugash sanasi boshlanish sanasidan oldin bo‘lishi mumkin emas.",
        });
      }

      const insertPayload = {
        name,
        slug,
        description: String(body.description || "").trim() || null,
        image_url: sanitizeUrl(body.image_url),
        banner_url: sanitizeUrl(body.banner_url),
        icon: String(body.icon || "").trim().slice(0, 60) || null,
        parent_id: parentId || null,
        sort_order: sortOrder,
        is_active: body.is_active !== false,
        is_visible: body.is_visible !== false,
        status: sanitizeStatus(body.status, "published"),
        placements: sanitizePlacements(
          body.placements,
          parentId ? ["catalog_bar"] : ["catalog_tabs", "catalog_bar"]
        ),
        display_type: sanitizeDisplayType(body.display_type, "compact_card"),
        design_config: sanitizeDesignConfig(body.design_config),
        device_visibility: sanitizeDeviceVisibility(body.device_visibility),
        products_limit: clampProductsLimit(body.products_limit, 24),
        start_date: startDate,
        end_date: endDate,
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

      if (Array.isArray(body.product_ids) && created?.id) {
        await syncLinkedProducts(supabaseUrl, headers, created.id, created.name, body.product_ids);
      }

      await writeAuditLog(auth, {
        action: "create_category",
        entityType: "category",
        entityId: created?.id,
        details: {
          name: created?.name,
          slug: created?.slug,
          parent_id: created?.parent_id,
          status: created?.status,
          placements: created?.placements,
          display_type: created?.display_type,
        },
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
        patch.image_url = sanitizeUrl(body.image_url);
      }
      if (body.banner_url !== undefined) {
        patch.banner_url = sanitizeUrl(body.banner_url);
      }
      if (body.icon !== undefined) {
        patch.icon = String(body.icon || "").trim().slice(0, 60) || null;
      }
      if (body.sort_order !== undefined) {
        patch.sort_order = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
      }
      if (body.is_active !== undefined) {
        patch.is_active = Boolean(body.is_active);
      }
      if (body.is_visible !== undefined) {
        patch.is_visible = Boolean(body.is_visible);
      }
      if (body.status !== undefined) {
        patch.status = sanitizeStatus(body.status, "published");
      }
      if (body.placements !== undefined) {
        patch.placements = sanitizePlacements(body.placements, ["catalog_bar"]);
      }
      if (body.display_type !== undefined) {
        patch.display_type = sanitizeDisplayType(body.display_type, "compact_card");
      }
      if (body.design_config !== undefined) {
        patch.design_config = sanitizeDesignConfig(body.design_config);
      }
      if (body.device_visibility !== undefined) {
        patch.device_visibility = sanitizeDeviceVisibility(body.device_visibility);
      }
      if (body.products_limit !== undefined) {
        patch.products_limit = clampProductsLimit(body.products_limit, 24);
      }
      if (body.start_date !== undefined) {
        patch.start_date = sanitizeIsoDate(body.start_date);
      }
      if (body.end_date !== undefined) {
        patch.end_date = sanitizeIsoDate(body.end_date);
      }
      if (
        patch.start_date &&
        patch.end_date &&
        new Date(patch.end_date) < new Date(patch.start_date)
      ) {
        return res.status(400).json({
          ok: false,
          error: "Tugash sanasi boshlanish sanasidan oldin bo‘lishi mumkin emas.",
        });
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

      if (Array.isArray(body.product_ids)) {
        await syncLinkedProducts(
          supabaseUrl,
          headers,
          id,
          updated?.name || current.name,
          body.product_ids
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
