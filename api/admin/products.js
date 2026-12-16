const { createClient } = require("@supabase/supabase-js");
const authModule = require("./_auth");

function getAdminSupabase(auth) {
  if (auth && auth.supabase) return auth.supabase;
  if (typeof authModule.getServiceClient === "function") {
    return authModule.getServiceClient();
  }
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function normalizeText(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/['‘’`ʻʼ]/g, "'")
    .replace(/\s+/g, " ");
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

async function fetchAllProducts(supabase) {
  const pageSize = 1000;
  let from = 0;
  let all = [];

  while (true) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .range(from, from + pageSize - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    all = all.concat(data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return all;
}

async function writeAuditLog(supabase, auth, action, entityId, details) {
  try {
    await supabase.from("audit_logs").insert({
      admin_user_id: auth?.admin?.id || auth?.user?.id || null,
      admin_email: auth?.user?.email || null,
      action,
      entity_type: "product",
      entity_id: String(entityId || ""),
      details: details || {},
    });
  } catch (_) {
    // Audit jadvali hali yaratilmagan bo'lsa ham asosiy amal to'xtab qolmaydi
  }
}

function validatePayload(body, isPatch = false) {
  const errors = [];

  if (!isPatch || body.name !== undefined) {
    if (!String(body.name || "").trim()) {
      errors.push("Mahsulot nomi majburiy.");
    }
  }

  if (!isPatch || body.category !== undefined) {
    if (!String(body.category || "").trim()) {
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

module.exports = async function handler(req, res) {
  const auth = await authModule.requireAdmin(req, res);
  if (!auth) return;

  const supabase = getAdminSupabase(auth);

  try {
    // 1. RO'YXAT VA FILTRLASH (GET)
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

      const allRaw = await fetchAllProducts(supabase);

      // Barcha eski va yangi mahsulotlardan unikal kategoriyalarni yig'ish
      const categoryMap = new Map();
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

      // Holatlarni hisoblash
      const enriched = allRaw.map((p) => ({
        ...p,
        computed_state: computeProductState(p),
      }));

      // Filtrlash
      const normQuery = normalizeText(q);
      const normCategory = normalizeText(category);
      const hasMinPrice = minPrice !== "" && !Number.isNaN(Number(minPrice));
      const hasMaxPrice = maxPrice !== "" && !Number.isNaN(Number(maxPrice));
      const minPriceNum = Number(minPrice);
      const maxPriceNum = Number(maxPrice);

      const filtered = enriched.filter((p) => {
        if (normQuery) {
          const haystack = normalizeText(
            `${p.name || ""} ${p.sku || ""} ${p.brand || ""} ${p.category || ""} ${p.short_description || ""}`
          );
          if (!haystack.includes(normQuery)) return false;
        }

        if (category && category !== "all") {
          const itemCat = normalizeText(p.category);
          if (itemCat !== normCategory && !itemCat.includes(normCategory)) {
            return false;
          }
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

      // Saralash
      filtered.sort((a, b) => {
        if (sort === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
        if (sort === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
        if (sort === "name_asc") return String(a.name || "").localeCompare(String(b.name || ""), "uz");
        if (sort === "created_asc") {
          return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        }
        // created_desc (default)
        const timeDiff = new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        if (timeDiff !== 0) return timeDiff;
        return String(b.id || "").localeCompare(String(a.id || ""));
      });

      // Sahifalash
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
        const { data: dupSku } = await supabase
          .from("products")
          .select("id")
          .ilike("sku", sku)
          .limit(1);
        if (dupSku && dupSku.length > 0) {
          return res.status(400).json({ ok: false, error: "Bu SKU kodi boshqa mahsulotda band." });
        }
      }

      const stockQty = body.stock_quantity !== undefined ? Number(body.stock_quantity) : 10;
      const insertRow = {
        name: String(body.name).trim(),
        category: String(body.category).trim(),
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

      const { data: created, error } = await supabase
        .from("products")
        .insert(insertRow)
        .select("*")
        .single();

      if (error) {
        return res.status(400).json({ ok: false, error: error.message });
      }

      await writeAuditLog(supabase, auth, "create_product", created.id, { name: created.name });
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

      if (patchData.sku !== undefined) {
        const cleanSku = String(patchData.sku || "").trim() || null;
        patchData.sku = cleanSku;
        if (cleanSku) {
          const { data: dupSku } = await supabase
            .from("products")
            .select("id")
            .ilike("sku", cleanSku)
            .neq("id", id)
            .limit(1);
          if (dupSku && dupSku.length > 0) {
            return res.status(400).json({ ok: false, error: "Bu SKU kodi boshqa mahsulotda band." });
          }
        }
      }

      if (patchData.stock_quantity !== undefined || patchData.status !== undefined) {
        const { data: existing } = await supabase
          .from("products")
          .select("stock_quantity, status")
          .eq("id", id)
          .single();

        const nextQty =
          patchData.stock_quantity !== undefined
            ? Number(patchData.stock_quantity)
            : existing?.stock_quantity ?? 10;
        const nextStatus = patchData.status !== undefined ? patchData.status : existing?.status || "active";
        patchData.in_stock = nextQty > 0 && nextStatus === "active";
      }

      patchData.updated_at = new Date().toISOString();

      const { data: updated, error } = await supabase
        .from("products")
        .update(patchData)
        .eq("id", id)
        .select("*")
        .single();

      if (error) {
        return res.status(400).json({ ok: false, error: error.message });
      }

      await writeAuditLog(supabase, auth, "update_product", id, patchData);
      return res.status(200).json({ ok: true, data: updated });
    }

    // 4. MAHSULOTNI O'CHIRISH YOKI ARXIVLASH (DELETE)
    if (req.method === "DELETE") {
      const id = (req.query && req.query.id) || (req.body && req.body.id);
      if (!id) {
        return res.status(400).json({ ok: false, error: "Mahsulot ID ko‘rsatilmagan." });
      }

      const { error: delError } = await supabase.from("products").delete().eq("id", id);

      if (delError) {
        // Agar buyurtmalarga bog'langan bo'lsa, xavfsiz arxivlaymiz
        const { error: archError } = await supabase
          .from("products")
          .update({ status: "archived", in_stock: false, updated_at: new Date().toISOString() })
          .eq("id", id);

        if (archError) {
          return res.status(400).json({ ok: false, error: delError.message });
        }

        await writeAuditLog(supabase, auth, "archive_product", id, { reason: "referenced_in_orders" });
        return res.status(200).json({
          ok: true,
          data: {
            archived: true,
            message: "Mahsulot avvalgi buyurtmalarda qatnashgani uchun xavfsiz arxivga o‘tkazildi.",
          },
        });
      }

      await writeAuditLog(supabase, auth, "delete_product", id, {});
      return res.status(200).json({
        ok: true,
        data: { deleted: true, message: "Mahsulot o‘chirildi." },
      });
    }

    return res.status(405).json({ ok: false, error: "Ruxsat etilmagan metod." });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || "Serverda ichki xatolik yuz berdi.",
    });
  }
};
