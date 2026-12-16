// api/admin/products.js
// Bogbon Agromarket — Mahsulotlarni boshqarish server API (Tuzatilgan va himoyalangan)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const SAFE_ID_REGEX = /^[a-zA-Z0-9-]{1,64}$/;

function sanitizeText(value, maxLen = 500) {
  if (value === null || value === undefined) return null;
  const cleaned = String(value)
    .replace(/<[^>]*>/g, "")
    .trim();
  return cleaned ? cleaned.slice(0, maxLen) : null;
}

function normalizeSku(value) {
  const cleaned = sanitizeText(value, 80);
  return cleaned ? cleaned.toUpperCase() : null;
}

function parseStrictNumber(value) {
  if (value === null || value === undefined || typeof value === "boolean") return NaN;
  const str = String(value).trim();
  if (!str) return NaN;
  const num = Number(str);
  return Number.isFinite(num) ? num : NaN;
}

function parseStrictInt(value) {
  const num = parseStrictNumber(value);
  return Number.isInteger(num) ? num : NaN;
}

function sanitizeImageArray(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((url) => sanitizeText(url, 1000))
    .filter((url) => url && (url.startsWith("https://") || url.startsWith("/")));
}

function validateAndBuildProductPayload(body, existingProduct = null) {
  const isPartial = Boolean(existingProduct);
  const errors = [];
  const payload = {};

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "name")) {
    const name = sanitizeText(body.name, 200);
    if (!name) errors.push("Mahsulot nomi majburiy.");
    else payload.name = name;
  }

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "category")) {
    const category = sanitizeText(body.category, 140);
    if (!category) errors.push("Kategoriya tanlanishi shart.");
    else payload.category = category;
  }

  if (Object.prototype.hasOwnProperty.call(body, "sku")) {
    payload.sku = normalizeSku(body.sku);
  }

  if (Object.prototype.hasOwnProperty.call(body, "brand")) {
    payload.brand = sanitizeText(body.brand, 120);
  }

  if (Object.prototype.hasOwnProperty.call(body, "short_description")) {
    const shortDesc = sanitizeText(body.short_description, 400);
    payload.short_description = shortDesc;
    payload.active_ingredient = shortDesc;
  }

  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    payload.description = sanitizeText(body.description, 4000);
  }

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "price")) {
    const price = parseStrictNumber(body.price);
    if (Number.isNaN(price) || price < 0 || price > 10000000000) {
      errors.push("Asosiy narx 0 dan kichik yoki noto‘g‘ri formatda bo‘lishi mumkin emas.");
    } else {
      payload.price = price;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "discount_price")) {
    if (body.discount_price === "" || body.discount_price === null) {
      payload.discount_price = null;
    } else {
      const discount = parseStrictNumber(body.discount_price);
      if (Number.isNaN(discount) || discount < 0) {
        errors.push("Chegirmali narx manfiy yoki noto‘g‘ri bo‘lishi mumkin emas.");
      } else {
        payload.discount_price = discount;
      }
    }
  }

  // Bazadagi haqiqiy narx bilan chegirmali narxni solishtirish
  const effectivePrice =
    payload.price !== undefined ? payload.price : Number(existingProduct?.price ?? 0);
  const effectiveDiscount = Object.prototype.hasOwnProperty.call(payload, "discount_price")
    ? payload.discount_price
    : existingProduct?.discount_price ?? null;

  if (effectiveDiscount !== null && Number(effectiveDiscount) > effectivePrice) {
    errors.push("Chegirmali narx asosiy narxdan katta bo‘lmasligi kerak.");
  }

  if (Object.prototype.hasOwnProperty.call(body, "purchase_price")) {
    if (body.purchase_price === "" || body.purchase_price === null) {
      payload.purchase_price = null;
    } else {
      const purchase = parseStrictNumber(body.purchase_price);
      if (Number.isNaN(purchase) || purchase < 0) {
        errors.push("Xarid narxi manfiy yoki noto‘g‘ri bo‘lishi mumkin emas.");
      } else {
        payload.purchase_price = purchase;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "image_url")) {
    const img = sanitizeText(body.image_url, 1000);
    if (img && !img.startsWith("https://") && !img.startsWith("/")) {
      errors.push("Rasm havolasi https:// yoki / bilan boshlanishi kerak.");
    } else {
      payload.image_url = img;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "gallery_images")) {
    payload.gallery_images = sanitizeImageArray(body.gallery_images);
  }

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "stock_quantity")) {
    const stock = parseStrictInt(body.stock_quantity);
    if (Number.isNaN(stock) || stock < 0 || stock > 100000000) {
      errors.push("Ombordagi miqdor 0 yoki undan katta butun son bo‘lishi kerak.");
    } else {
      payload.stock_quantity = stock;
    }
  }

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "min_stock")) {
    const minStock = parseStrictInt(body.min_stock ?? 5);
    if (Number.isNaN(minStock) || minStock < 0 || minStock > 100000000) {
      errors.push("Minimal zaxira 0 yoki undan katta butun son bo‘lishi kerak.");
    } else {
      payload.min_stock = minStock;
    }
  }

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "unit")) {
    payload.unit = sanitizeText(body.unit, 40) || "dona";
  }

  if (!isPartial || Object.prototype.hasOwnProperty.call(body, "status")) {
    const allowedStatuses = ["active", "inactive", "archived"];
    const status = String(body.status || "active");
    if (!allowedStatuses.includes(status)) {
      errors.push("Mahsulot holati noto‘g‘ri.");
    } else {
      payload.status = status;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, "is_featured")) {
    payload.is_featured = Boolean(body.is_featured);
  }

  if (Object.prototype.hasOwnProperty.call(body, "is_new")) {
    payload.is_new = Boolean(body.is_new);
  }

  if (Object.prototype.hasOwnProperty.call(body, "seo_title")) {
    payload.seo_title = sanitizeText(body.seo_title, 180);
  }

  if (Object.prototype.hasOwnProperty.call(body, "seo_description")) {
    payload.seo_description = sanitizeText(body.seo_description, 320);
  }

  // Asosiy do'kon katalogi (in_stock) bilan sinxronlash
  if (payload.status !== undefined || payload.stock_quantity !== undefined) {
    const finalStatus = payload.status || existingProduct?.status || "active";
    const finalStock =
      payload.stock_quantity !== undefined
        ? payload.stock_quantity
        : Number(existingProduct?.stock_quantity ?? 1);
    payload.in_stock = finalStatus === "active" && finalStock > 0;
  }

  return { errors, payload };
}

async function checkDuplicateSku(auth, sku, excludeId = null) {
  if (!sku) return false;
  const query = `${auth.supabaseUrl}/rest/v1/products?sku=ilike.${encodeURIComponent(
    sku
  )}&select=id,sku&limit=5`;
  const res = await fetch(query, { headers: auth.headers });
  if (!res.ok) return false;
  const rows = await res.json();
  if (!Array.isArray(rows)) return false;
  return rows.some(
    (r) =>
      String(r.sku || "").trim().toUpperCase() === sku &&
      (excludeId === null || String(r.id) !== String(excludeId))
  );
}

function normalizeProductRow(row) {
  const stockQty =
    typeof row.stock_quantity === "number"
      ? row.stock_quantity
      : row.in_stock === false
      ? 0
      : null;

  const rawStatus = row.status || (row.in_stock === false ? "inactive" : "active");
  let computedState = "active";
  if (rawStatus === "archived") {
    computedState = "archived";
  } else if (rawStatus === "inactive" || row.in_stock === false) {
    computedState = "inactive";
  } else if (stockQty !== null && stockQty <= 0) {
    computedState = "out_of_stock";
  }

  return {
    ...row,
    status: rawStatus,
    computed_state: computedState,
    stock_quantity: stockQty,
    min_stock: typeof row.min_stock === "number" ? row.min_stock : 5,
    gallery_images: Array.isArray(row.gallery_images) ? row.gallery_images : [],
  };
}

export default async function handler(req, res) {
  const isWriteMethod = ["POST", "PATCH", "DELETE"].includes(req.method);
  const auth = await verifyAdminRequest(req, { requireWrite: isWriteMethod });
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error, code: auth.code });
  }

  const baseEndpoint = `${auth.supabaseUrl}/rest/v1/products`;

  try {
    // 1. GET — Bazadagi haqiqiy mahsulotlar ro'yxati
    if (req.method === "GET") {
      const {
        q = "",
        category = "all",
        minPrice = "",
        maxPrice = "",
        stockState = "all",
        status = "all",
        sort = "created_desc",
        page = "1",
        pageSize = "12",
      } = req.query || {};

      const response = await fetch(`${baseEndpoint}?select=*&limit=2000`, {
        headers: auth.headers,
      });

      if (!response.ok) {
        return res.status(502).json({
          error: "Supabase products jadvalidan ma'lumot o‘qib bo‘lmadi.",
          code: "PRODUCTS_FETCH_FAILED",
        });
      }

      const rawRows = await response.json();
      const allNormalized = (Array.isArray(rawRows) ? rawRows : []).map(normalizeProductRow);

      const categories = Array.from(
        new Set(allNormalized.map((p) => p.category).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b));

      const queryLower = String(q).toLowerCase().trim();
      const minP = minPrice !== "" ? Number(minPrice) : null;
      const maxP = maxPrice !== "" ? Number(maxPrice) : null;

      const filtered = allNormalized.filter((item) => {
        if (queryLower) {
          const matchName = String(item.name || "").toLowerCase().includes(queryLower);
          const matchSku = String(item.sku || "").toLowerCase().includes(queryLower);
          const matchBrand = String(item.brand || "").toLowerCase().includes(queryLower);
          if (!matchName && !matchSku && !matchBrand) return false;
        }

        if (category !== "all" && item.category !== category) return false;

        const effectivePrice = Number(item.discount_price ?? item.price ?? 0);
        if (minP !== null && !Number.isNaN(minP) && effectivePrice < minP) return false;
        if (maxP !== null && !Number.isNaN(maxP) && effectivePrice > maxP) return false;

        if (status !== "all" && item.computed_state !== status) return false;

        if (stockState === "in_stock") {
          if (item.stock_quantity !== null && item.stock_quantity <= 0) return false;
          if (item.stock_quantity === null && item.in_stock === false) return false;
        } else if (stockState === "low_stock") {
          if (
            item.stock_quantity === null ||
            item.stock_quantity <= 0 ||
            item.stock_quantity > item.min_stock
          ) {
            return false;
          }
        } else if (stockState === "out_of_stock") {
          if (item.stock_quantity !== null && item.stock_quantity > 0) return false;
          if (item.stock_quantity === null && item.in_stock !== false) return false;
        }

        return true;
      });

      filtered.sort((a, b) => {
        if (sort === "created_asc") return new Date(a.created_at || 0) - new Date(b.created_at || 0);
        if (sort === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
        if (sort === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
        if (sort === "name_asc") return String(a.name || "").localeCompare(String(b.name || ""));
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      });

      const safePageSize = Math.min(50, Math.max(5, parseInt(pageSize, 10) || 12));
      const totalFiltered = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalFiltered / safePageSize));
      const safePage = Math.min(totalPages, Math.max(1, parseInt(page, 10) || 1));
      const startIndex = (safePage - 1) * safePageSize;

      return res.status(200).json({
        items: filtered.slice(startIndex, startIndex + safePageSize),
        categories,
        summary: {
          totalAll: allNormalized.length,
          totalFiltered,
          activeCount: allNormalized.filter((p) => p.computed_state === "active").length,
          inactiveCount: allNormalized.filter((p) => p.computed_state === "inactive").length,
          outOfStockCount: allNormalized.filter((p) => p.computed_state === "out_of_stock").length,
          archivedCount: allNormalized.filter((p) => p.computed_state === "archived").length,
        },
        pagination: {
          page: safePage,
          pageSize: safePageSize,
          totalItems: totalFiltered,
          totalPages,
        },
      });
    }

    // 2. POST — Yangi mahsulot qo'shish
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const { errors, payload } = validateAndBuildProductPayload(body, null);

      if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(" "), code: "VALIDATION_ERROR" });
      }

      if (payload.sku && (await checkDuplicateSku(auth, payload.sku, null))) {
        return res.status(409).json({
          error: `Ushbu SKU kodi (${payload.sku}) bazadagi boshqa mahsulotda allaqachon mavjud.`,
          code: "DUPLICATE_SKU",
        });
      }

      const createRes = await fetch(baseEndpoint, {
        method: "POST",
        headers: { ...auth.headers, Prefer: "return=representation" },
        body: JSON.stringify(payload),
      });

      const createdData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        if (createdData.code === "23505") {
          return res.status(409).json({
            error: `Ushbu SKU kodi (${payload.sku}) takrorlangan.`,
            code: "DUPLICATE_SKU",
          });
        }
        return res.status(400).json({
          error: createdData.message || "Mahsulotni bazaga saqlashda xatolik yuz berdi.",
          code: createdData.code || "CREATE_FAILED",
        });
      }

      const createdItem = Array.isArray(createdData) ? createdData[0] : createdData;
      await writeAuditLog(auth, {
        action: "product.create",
        entityType: "products",
        entityId: createdItem?.id,
        details: { name: payload.name, sku: payload.sku, price: payload.price },
      });

      return res.status(201).json({ item: normalizeProductRow(createdItem) });
    }

    // 3. PATCH — Mahsulotni tahrirlash (avval bazadagi joriy satr tekshiriladi)
    if (req.method === "PATCH") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
      const id = String(body.id || "").trim();
      if (!id || !SAFE_ID_REGEX.test(id)) {
        return res.status(400).json({ error: "Mahsulot ID noto‘g‘ri.", code: "INVALID_ID" });
      }

      const existingRes = await fetch(
        `${baseEndpoint}?id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
        { headers: auth.headers }
      );
      const existingRows = existingRes.ok ? await existingRes.json() : [];
      if (!Array.isArray(existingRows) || existingRows.length === 0) {
        return res.status(404).json({ error: "Tahrirlanayotgan mahsulot bazada topilmadi." });
      }

      const existingProduct = existingRows[0];
      const { errors, payload } = validateAndBuildProductPayload(body, existingProduct);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors.join(" "), code: "VALIDATION_ERROR" });
      }

      if (payload.sku && (await checkDuplicateSku(auth, payload.sku, id))) {
        return res.status(409).json({
          error: `Ushbu SKU kodi (${payload.sku}) boshqa mahsulotda allaqachon ishlatilgan.`,
          code: "DUPLICATE_SKU",
        });
      }

      if (Object.keys(payload).length === 0) {
        return res.status(400).json({ error: "O‘zgartirilgan maydonlar topilmadi." });
      }

      payload.updated_at = new Date().toISOString();

      const updateRes = await fetch(`${baseEndpoint}?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { ...auth.headers, Prefer: "return=representation" },
        body: JSON.stringify(payload),
      });

      const updatedData = await updateRes.json().catch(() => ({}));
      if (!updateRes.ok) {
        if (updatedData.code === "23505") {
          return res.status(409).json({
            error: `Ushbu SKU kodi (${payload.sku}) takrorlangan.`,
            code: "DUPLICATE_SKU",
          });
        }
        return res.status(400).json({
          error: updatedData.message || "Mahsulotni yangilashda xatolik yuz berdi.",
        });
      }

      const updatedItem = Array.isArray(updatedData) ? updatedData[0] : updatedData;
      await writeAuditLog(auth, {
        action: "product.update",
        entityType: "products",
        entityId: id,
        details: { changedFields: Object.keys(payload) },
      });

      return res.status(200).json({ item: normalizeProductRow(updatedItem) });
    }

    // 4. DELETE — Xavfsiz o'chirish (buyurtmalarda bo'lsa arxivga o'tkaziladi)
    if (req.method === "DELETE") {
      const id = String(req.query?.id || "").trim();
      if (!id || !SAFE_ID_REGEX.test(id)) {
        return res.status(400).json({ error: "Mahsulot ID noto‘g‘ri." });
      }

      const orderRefCheck = await fetch(
        `${auth.supabaseUrl}/rest/v1/order_items?product_id=eq.${encodeURIComponent(
          id
        )}&select=id&limit=1`,
        { headers: auth.headers }
      );

      if (orderRefCheck.ok) {
        const refs = await orderRefCheck.json();
        if (Array.isArray(refs) && refs.length > 0) {
          await fetch(`${baseEndpoint}?id=eq.${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: auth.headers,
            body: JSON.stringify({
              status: "archived",
              in_stock: false,
              updated_at: new Date().toISOString(),
            }),
          });

          await writeAuditLog(auth, {
            action: "product.auto_archive",
            entityType: "products",
            entityId: id,
            details: { reason: "Referenced in order_items" },
          });

          return res.status(200).json({
            archivedInstead: true,
            message:
              "Mahsulot avvalgi buyurtmalarda qatnashgani uchun o‘chirilmadi va xavfsiz arxivlandi.",
          });
        }
      }

      const delRes = await fetch(`${baseEndpoint}?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: auth.headers,
      });

      if (!delRes.ok) {
        return res.status(400).json({ error: "Mahsulotni o‘chirishda xatolik yuz berdi." });
      }

      await writeAuditLog(auth, {
        action: "product.delete",
        entityType: "products",
        entityId: id,
        details: {},
      });

      return res.status(200).json({ deleted: true, message: "Mahsulot o‘chirildi." });
    }

    return res.status(405).json({ error: "Qo‘llab-quvvatlanmaydigan HTTP metod." });
  } catch (_) {
    return res.status(500).json({ error: "Mahsulotlar API serverida xatolik yuz berdi." });
  }
}
