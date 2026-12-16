// api/admin/products.js
// Bogbon Admin — Mahsulotlar CRUD, filtr va categories (category_id) bog'lanishi (ESM)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

function normalizeText(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/['‘’`ʻʼ]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ");
}

function slugifyUz(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replace(/['‘’`ʻʼ"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function computeProductState(p) {
  const status = String(p.status || "active").toLowerCase();
  if (status === "archived") return "archived";
  if (status === "inactive") return "inactive";

  const hasQty = typeof p.stock_quantity === "number" && !Number.isNaN(p.stock_quantity);
  if ((hasQty && p.stock_quantity <= 0) || p.in_stock === false || status === "out_of_stock") {
    return "out_of_stock";
  }
  return "active";
}

async function fetchAllTable(supabaseUrl, headers, table, selectCols = "*") {
  const pageSize = 1000;
  let offset = 0;
  let all = [];

  while (true) {
    const url = `${supabaseUrl}/rest/v1/${table}?select=${encodeURIComponent(selectCols)}&limit=${pageSize}&offset=${offset}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(errBody || `${table} jadvalini yuklashda xatolik (${res.status})`);
    }
    const chunk = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;

    all = all.concat(chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }

  return all;
}

async function resolveCategoryLink(supabaseUrl, headers, categoryIdInput, categoryNameInput) {
  const allCats = await fetchAllTable(supabaseUrl, headers, "categories", "id,name,slug,is_active");

  if (categoryIdInput) {
    const foundById = allCats.find((c) => String(c.id) === String(categoryIdInput));
    if (foundById) {
      return { category_id: foundById.id, category: foundById.name };
    }
  }

  const cleanName = String(categoryNameInput || "").trim();
  if (!cleanName) {
    return { category_id: null, category: "" };
  }

  const norm = normalizeText(cleanName);
  const foundByName = allCats.find((c) => normalizeText(c.name) === norm);
  if (foundByName) {
    return { category_id: foundByName.id, category: foundByName.name };
  }

  // Yangi kategoriya matni kiritilgan bo'lsa, categories jadvalida ham yaratib bog'laymiz
  const baseSlug = slugifyUz(cleanName) || `cat-${Date.now()}`;
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  const createCatRes = await fetch(`${supabaseUrl}/rest/v1/categories`, {
    method: "POST",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({ name: cleanName, slug, is_active: true }),
  });

  if (createCatRes.ok) {
    const rows = await createCatRes.json();
    const created = Array.isArray(rows) ? rows[0] : rows;
    if (created?.id) {
      return { category_id: created.id, category: created.name };
    }
  }

  return { category_id: null, category: cleanName };
}

function validatePayload(body, isPatch = false) {
  const errors = [];

  if (!isPatch || body.name !== undefined) {
    if (!String(body.name || "").trim()) {
      errors.push("Mahsulot nomi majburiy.");
    }
  }

  if (!isPatch || body.category !== undefined || body.category_id !== undefined) {
    if (!String(body.category || "").trim() && !String(body.category_id || "").trim()) {
      errors.push("Kategoriya majburiy.");
    }
  }

  if (!isPatch || body.price !== undefined) {
    const price = Number(body.price);
    if (body.price === "" || body.price === null || Number.isNaN(price) || price < 0) {
      errors.push("Asosiy narx 0 dan kichik bo‘lmasligi kerak.");
    }
  }

  if (body.discount_price !== undefined && body.discount_price !== null && body.discount_price !== "") {
    const discount = Number(body.discount_price);
    const basePrice = body.price !== undefined ? Number(body.price) : null;
    if (Number.isNaN(discount) || discount < 0) {
      errors.push("Chegirmali narx noto‘g‘ri.");
    } else if (basePrice !== null && !Number.isNaN(basePrice) && discount > basePrice) {
      errors.push("Chegirmali narx asosiy narxdan katta bo‘lmasligi kerak.");
    }
  }

  if (body.stock_quantity !== undefined && body.stock_quantity !== null) {
    const qty = Number(body.stock_quantity);
    if (Number.isNaN(qty) || qty < 0) {
      errors.push("Ombor miqdori manfiy bo‘lmasligi kerak.");
    }
  }

  return errors;
}

async function parseSupabaseError(res, fallback) {
  try {
    const data = await res.json();
    return data?.message || data?.error || data?.details || fallback;
  } catch (_) {
    return fallback;
  }
}

export default async function handler(req, res) {
  const isWrite = req.method !== "GET";
  const auth = await verifyAdminRequest(req, { requireWrite: isWrite });

  if (!auth.ok) {
    return res.status(auth.status).json({
      ok: false,
      code: auth.code,
      error: auth.error,
    });
  }

  const { supabaseUrl, headers } = auth;

  try {
    // 1. RO'YXAT, QIDIRUV VA FILTRLASH (GET)
    if (req.method === "GET") {
      const {
        q = "",
        category = "all",
        categoryId = "",
        minPrice = "",
        maxPrice = "",
        stockState = "all",
        status = "all",
        sort = "created_desc",
        page = "1",
        pageSize = "12",
      } = req.query || {};

      const [allRaw, dbCategories] = await Promise.all([
        fetchAllTable(supabaseUrl, headers, "products", "*"),
        fetchAllTable(supabaseUrl, headers, "categories", "id,name,slug,parent_id,is_active,sort_order"),
      ]);

      const catById = new Map(dbCategories.map((c) => [String(c.id), c]));

      // Unikal kategoriyalar ro'yxati (categories jadvalidan + eski mahsulotlardan)
      const categoryMap = new Map();
      for (const c of dbCategories) {
        const norm = normalizeText(c.name);
        if (norm && !categoryMap.has(norm)) {
          categoryMap.set(norm, c.name);
        }
      }
      for (const item of allRaw) {
        const rawCat = String(item.category || "").trim();
        if (!rawCat) continue;
        const norm = normalizeText(rawCat);
        if (!categoryMap.has(norm)) {
          categoryMap.set(norm, rawCat);
        }
      }
      const categories = Array.from(categoryMap.values()).sort((a, b) =>
        a.localeCompare(b, "uz")
      );

      const categoryOptions = [...dbCategories]
        .sort((a, b) => {
          const ord = Number(a.sort_order || 0) - Number(b.sort_order || 0);
          return ord !== 0 ? ord : String(a.name || "").localeCompare(String(b.name || ""), "uz");
        })
        .map((c) => {
          const parent = c.parent_id ? catById.get(String(c.parent_id)) : null;
          return {
            id: c.id,
            name: c.name,
            label: parent ? `${parent.name} → ${c.name}` : c.name,
            is_active: c.is_active,
          };
        });

      const enriched = allRaw.map((p) => {
        const linkedCat = p.category_id ? catById.get(String(p.category_id)) : null;
        return {
          ...p,
          category: linkedCat ? linkedCat.name : p.category,
          computed_state: computeProductState(p),
        };
      });

      const normQuery = normalizeText(q);
      const normCategory = normalizeText(category);
      const hasMinPrice = minPrice !== "" && !Number.isNaN(Number(minPrice));
      const hasMaxPrice = maxPrice !== "" && !Number.isNaN(Number(maxPrice));
      const minPriceNum = Number(minPrice);
      const maxPriceNum = Number(maxPrice);

      const filtered = enriched.filter((p) => {
        if (normQuery) {
          const haystack = normalizeText(
            `${p.name || ""} ${p.sku || ""} ${p.brand || ""} ${p.category || ""} ${p.short_description || ""} ${p.active_ingredient || ""}`
          );
          if (!haystack.includes(normQuery)) return false;
        }

        if (categoryId) {
          if (String(p.category_id || "") !== String(categoryId)) return false;
        } else if (category && category !== "all") {
          const itemCat = normalizeText(p.category);
          if (itemCat !== normCategory) return false;
        }

        const effectivePrice =
          p.discount_price !== null && p.discount_price !== undefined && p.discount_price !== ""
            ? Number(p.discount_price)
            : Number(p.price || 0);

        if (hasMinPrice && effectivePrice < minPriceNum) return false;
        if (hasMaxPrice && effectivePrice > maxPriceNum) return false;

        if (stockState && stockState !== "all") {
          const qty = typeof p.stock_quantity === "number" ? p.stock_quantity : null;
          const minQty = typeof p.min_stock === "number" ? p.min_stock : 5;
          if (stockState === "out_of_stock") {
            if (p.computed_state !== "out_of_stock") return false;
          } else if (stockState === "low_stock") {
            if (qty === null || qty <= 0 || qty > minQty) return false;
          } else if (stockState === "in_stock") {
            if (p.computed_state === "out_of_stock") return false;
          }
        }

        if (status && status !== "all") {
          if (p.computed_state !== status) return false;
        }

        return true;
      });

      filtered.sort((a, b) => {
        if (sort === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
        if (sort === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
        if (sort === "name_asc") return String(a.name || "").localeCompare(String(b.name || ""), "uz");
        if (sort === "created_asc") {
          return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        }
        const timeDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        if (timeDiff !== 0) return timeDiff;
        return String(b.id || "").localeCompare(String(a.id || ""));
      });

      const safePageSize = Math.min(Math.max(parseInt(pageSize, 10) || 12, 1), 100);
      const totalItems = filtered.length;
      const totalPages = Math.max(Math.ceil(totalItems / safePageSize), 1);
      const safePage = Math.min(Math.max(parseInt(page, 10) || 1, 1), totalPages);
      const startIdx = (safePage - 1) * safePageSize;
      const items = filtered.slice(startIdx, startIdx + safePageSize);

      return res.status(200).json({
        ok: true,
        data: {
          items,
          categories,
          categoryOptions,
          summary: {
            totalAll: enriched.length,
            totalFiltered: totalItems,
          },
          pagination: {
            page: safePage,
            pageSize: safePageSize,
            totalItems,
            totalPages,
          },
        },
      });
    }

    // 2. YANGI MAHSULOT QO'SHISH (POST)
    if (req.method === "POST") {
      const body = req.body || {};
      const errors = validatePayload(body, false);
      if (errors.length > 0) {
        return res.status(400).json({ ok: false, error: errors.join(" ") });
      }

      const sku = String(body.sku || "").trim() || null;
      if (sku) {
        const dupRes = await fetch(
          `${supabaseUrl}/rest/v1/products?sku=ilike.${encodeURIComponent(sku)}&select=id&limit=1`,
          { headers }
        );
        if (dupRes.ok) {
          const dupRows = await dupRes.json();
          if (Array.isArray(dupRows) && dupRows.length > 0) {
            return res.status(400).json({ ok: false, error: "Bu SKU kodi boshqa mahsulotda band." });
          }
        }
      }

      const catLink = await resolveCategoryLink(supabaseUrl, headers, body.category_id, body.category);

      const stockQty = body.stock_quantity !== undefined ? Number(body.stock_quantity) : 10;
      const insertRow = {
        name: String(body.name).trim(),
        category: catLink.category,
        category_id: catLink.category_id,
        short_description: String(body.short_description || "").trim() || null,
        description: String(body.description || "").trim() || null,
        brand: String(body.brand || "").trim() || null,
        sku,
        price: Number(body.price),
        discount_price:
          body.discount_price === "" || body.discount_price === null || body.discount_price === undefined
            ? null
            : Number(body.discount_price),
        purchase_price:
          body.purchase_price === "" || body.purchase_price === null || body.purchase_price === undefined
            ? null
            : Number(body.purchase_price),
        image_url: String(body.image_url || "").trim() || null,
        gallery_images: Array.isArray(body.gallery_images) ? body.gallery_images : [],
        stock_quantity: stockQty,
        min_stock: body.min_stock !== undefined ? Number(body.min_stock) : 5,
        unit: String(body.unit || "dona").trim(),
        status: body.status || "active",
        in_stock: stockQty > 0 && (body.status || "active") === "active",
        is_featured: Boolean(body.is_featured),
        is_new: Boolean(body.is_new),
        seo_title: String(body.seo_title || "").trim() || null,
        seo_description: String(body.seo_description || "").trim() || null,
      };

      const createRes = await fetch(`${supabaseUrl}/rest/v1/products`, {
        method: "POST",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify(insertRow),
      });

      if (!createRes.ok) {
        const msg = await parseSupabaseError(createRes, "Mahsulotni saqlashda xatolik.");
        return res.status(400).json({ ok: false, error: msg });
      }

      const createdRows = await createRes.json();
      const created = Array.isArray(createdRows) ? createdRows[0] : createdRows;

      await writeAuditLog(auth, {
        action: "create_product",
        entityType: "product",
        entityId: created?.id,
        details: { name: created?.name, category_id: created?.category_id },
      });

      return res.status(201).json({ ok: true, data: created });
    }

    // 3. MAHSULOTNI TAHRIRLASH (PATCH / PUT)
    if (req.method === "PATCH" || req.method === "PUT") {
      const body = req.body || {};
      const id = (req.query && req.query.id) || body.id;
      if (!id) {
        return res.status(400).json({ ok: false, error: "Mahsulot ID ko‘rsatilmagan." });
      }

      const patchData = { ...body };
      delete patchData.id;
      delete patchData._meta;

      const errors = validatePayload(patchData, true);
      if (errors.length > 0) {
        return res.status(400).json({ ok: false, error: errors.join(" ") });
      }

      if (patchData.category !== undefined || patchData.category_id !== undefined) {
        const catLink = await resolveCategoryLink(
          supabaseUrl,
          headers,
          patchData.category_id,
          patchData.category
        );
        patchData.category = catLink.category;
        patchData.category_id = catLink.category_id;
      }

      if (patchData.sku !== undefined) {
        const cleanSku = String(patchData.sku || "").trim() || null;
        patchData.sku = cleanSku;
        if (cleanSku) {
          const dupRes = await fetch(
            `${supabaseUrl}/rest/v1/products?sku=ilike.${encodeURIComponent(cleanSku)}&id=neq.${encodeURIComponent(id)}&select=id&limit=1`,
            { headers }
          );
          if (dupRes.ok) {
            const dupRows = await dupRes.json();
            if (Array.isArray(dupRows) && dupRows.length > 0) {
              return res.status(400).json({ ok: false, error: "Bu SKU kodi boshqa mahsulotda band." });
            }
          }
        }
      }

      if (patchData.stock_quantity !== undefined || patchData.status !== undefined) {
        const curRes = await fetch(
          `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(id)}&select=stock_quantity,status&limit=1`,
          { headers }
        );
        const curRows = curRes.ok ? await curRes.json() : [];
        const existing = Array.isArray(curRows) ? curRows[0] : null;

        const nextQty =
          patchData.stock_quantity !== undefined
            ? Number(patchData.stock_quantity)
            : existing?.stock_quantity ?? 10;
        const nextStatus = patchData.status !== undefined ? patchData.status : existing?.status || "active";
        patchData.in_stock = nextQty > 0 && nextStatus === "active";
      }

      patchData.updated_at = new Date().toISOString();

      const updateRes = await fetch(
        `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { ...headers, Prefer: "return=representation" },
          body: JSON.stringify(patchData),
        }
      );

      if (!updateRes.ok) {
        const msg = await parseSupabaseError(updateRes, "Mahsulotni yangilashda xatolik.");
        return res.status(400).json({ ok: false, error: msg });
      }

      const updatedRows = await updateRes.json();
      const updated = Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;

      await writeAuditLog(auth, {
        action: "update_product",
        entityType: "product",
        entityId: id,
        details: patchData,
      });

      return res.status(200).json({ ok: true, data: updated });
    }

    // 4. MAHSULOTNI O'CHIRISH YOKI ARXIVLASH (DELETE)
    if (req.method === "DELETE") {
      const id = (req.query && req.query.id) || (req.body && req.body.id);
      if (!id) {
        return res.status(400).json({ ok: false, error: "Mahsulot ID ko‘rsatilmagan." });
      }

      const delRes = await fetch(
        `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(id)}`,
        { method: "DELETE", headers }
      );

      if (!delRes.ok) {
        const archRes = await fetch(
          `${supabaseUrl}/rest/v1/products?id=eq.${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              status: "archived",
              in_stock: false,
              updated_at: new Date().toISOString(),
            }),
          }
        );

        if (!archRes.ok) {
          const msg = await parseSupabaseError(delRes, "Mahsulotni o‘chirishda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        await writeAuditLog(auth, {
          action: "archive_product",
          entityType: "product",
          entityId: id,
          details: { reason: "referenced_in_orders" },
        });

        return res.status(200).json({
          ok: true,
          data: {
            archived: true,
            message: "Mahsulot avvalgi buyurtmalarda qatnashgani uchun xavfsiz arxivga o‘tkazildi.",
          },
        });
      }

      await writeAuditLog(auth, {
        action: "delete_product",
        entityType: "product",
        entityId: id,
        details: {},
      });

      return res.status(200).json({
        ok: true,
        data: { deleted: true, message: "Mahsulot o‘chirildi." },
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
