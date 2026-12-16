// api/admin/_inventory.js
// Bogbon Admin — Ombor nazorati moduli (Single Source of Truth: public.products)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const WRITE_ROLES = new Set(["super_admin", "admin", "manager"]);

function normalizeText(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

async function fetchTable(supabaseUrl, headers, pathWithQuery) {
  const pageSize = 1000;
  let offset = 0;
  let all = [];
  const sep = pathWithQuery.includes("?") ? "&" : "?";

  while (true) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/${pathWithQuery}${sep}limit=${pageSize}&offset=${offset}`,
      { headers }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: errText || `Jadvalni o‘qishda xato (${res.status})`, data: [] };
    }
    const chunk = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    all = all.concat(chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }
  return { ok: true, status: 200, data: all };
}

async function callRpc(supabaseUrl, headers, fnName, payload) {
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = { message: text };
  }
  if (!res.ok) {
    const errMsg = data?.message || data?.error || data?.details || `RPC (${fnName}) xatosi.`;
    return { ok: false, error: errMsg };
  }
  return { ok: true, data };
}

function getStockStatus(available, minStock) {
  if (available <= 0) return "out";
  if (available <= minStock) return "low";
  return "adequate";
}

export default async function handler(req, res) {
  const isWrite = req.method !== "GET";
  const auth = await verifyAdminRequest(req, { requireWrite: isWrite });

  if (!auth.ok) {
    return res.status(auth.status || 401).json({
      ok: false,
      code: auth.code || "AUTH_ERROR",
      error: auth.error || "Avtorizatsiya xatoligi.",
    });
  }

  const adminRole = String(auth.admin?.role || "").toLowerCase();
  if (isWrite && !WRITE_ROLES.has(adminRole)) {
    return res.status(403).json({
      ok: false,
      code: "FORBIDDEN",
      error: "Sizda ombor qoldiqlarini o‘zgartirish vakolati yo‘q.",
    });
  }

  const { supabaseUrl, headers, user } = auth;

  try {
    if (req.method === "GET") {
      const {
        view = "balances",
        q = "",
        category = "all",
        status = "all",
        movement_type = "all",
        page = "1",
        pageSize = "12",
      } = req.query || {};

      if (view === "movements") {
        const movRes = await fetchTable(
          supabaseUrl,
          headers,
          "stock_movements?select=*&order=created_at.desc"
        );
        if (!movRes.ok) {
          return res.status(500).json({
            ok: false,
            error: `Harakatlar tarixini o‘qishda xato: ${movRes.error}`,
          });
        }

        const normQ = normalizeText(q);
        const filtered = movRes.data.filter((m) => {
          if (movement_type !== "all" && m.movement_type !== movement_type) return false;
          if (normQ) {
            const hay = normalizeText(
              `${m.product_name} ${m.product_sku || ""} ${m.order_number || ""} ${m.supplier_name || ""} ${m.document_number || ""} ${m.note || ""} ${m.performed_by_email || ""}`
            );
            if (!hay.includes(normQ)) return false;
          }
          return true;
        });

        const safePageSize = Math.min(Math.max(parseInt(pageSize, 10) || 15, 1), 100);
        const totalItems = filtered.length;
        const totalPages = Math.max(Math.ceil(totalItems / safePageSize), 1);
        const safePage = Math.min(Math.max(parseInt(page, 10) || 1, 1), totalPages);
        const startIdx = (safePage - 1) * safePageSize;

        return res.status(200).json({
          ok: true,
          data: {
            items: filtered.slice(startIdx, startIdx + safePageSize),
            pagination: { page: safePage, pageSize: safePageSize, totalItems, totalPages },
          },
        });
      }

      const [prodRes, catRes] = await Promise.all([
        fetchTable(supabaseUrl, headers, "products?select=*"),
        fetchTable(supabaseUrl, headers, "categories?select=*"),
      ]);

      if (!prodRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Mahsulotlar bazasini o‘qishda xato: ${prodRes.error}`,
        });
      }

      const productsRaw = prodRes.data;
      const categoriesRaw = catRes.ok ? catRes.data : [];

      const catById = new Map(categoriesRaw.map((c) => [String(c.id), c.name || c.title || ""]));
      const catBySlug = new Map(
        categoriesRaw
          .filter((c) => c.slug)
          .map((c) => [normalizeText(c.slug), c.name || c.title || ""])
      );

      const enriched = productsRaw.map((p) => {
        const pid = String(p.id);
        const rawQty = p.stock_quantity ?? p.quantity ?? p.stock ?? 0;
        const currentQty = Number(rawQty) || 0;
        const reservedQty = Number(p.reserved_quantity ?? 0) || 0;
        const availableQty = Math.max(currentQty - reservedQty, 0);
        const minStock = Number(p.min_stock ?? 5) || 0;
        const unit = p.unit || "dona";

        const rawCat = p.category_id ?? p.category ?? "";
        const categoryName =
          catById.get(String(rawCat)) ||
          catBySlug.get(normalizeText(rawCat)) ||
          (typeof p.category === "string" && p.category.trim() ? p.category.trim() : "Kategoriyasiz");

        return {
          product_id: p.id,
          name: p.name || p.title || "Nomsiz mahsulot",
          sku: p.sku || `BGB-${pid.slice(0, 6).toUpperCase()}`,
          image_url: p.image_url || p.image || null,
          category_id: p.category_id ?? null,
          category_name: categoryName,
          unit,
          price: Number(p.price || 0),
          physical_quantity: currentQty,
          reserved_quantity: reservedQty,
          available_quantity: availableQty,
          min_stock: minStock,
          stock_status: getStockStatus(availableQty, minStock),
        };
      });

      const unitMap = new Map();
      let totalPhysical = 0;
      let totalReserved = 0;
      let totalAvailable = 0;
      let lowCount = 0;
      let outCount = 0;

      for (const item of enriched) {
        totalPhysical += item.physical_quantity;
        totalReserved += item.reserved_quantity;
        totalAvailable += item.available_quantity;
        unitMap.set(item.unit, (unitMap.get(item.unit) || 0) + item.physical_quantity);

        if (item.stock_status === "out") outCount += 1;
        else if (item.stock_status === "low") lowCount += 1;
      }

      const unitBreakdown = Array.from(unitMap.entries()).map(([unit, qty]) => ({
        unit,
        quantity: Math.round(qty * 1000) / 1000,
      }));

      const stats = {
        total_products: enriched.length,
        total_physical_stock: Math.round(totalPhysical * 1000) / 1000,
        total_reserved_stock: Math.round(totalReserved * 1000) / 1000,
        total_available_stock: Math.round(totalAvailable * 1000) / 1000,
        low_stock_count: lowCount,
        out_of_stock_count: outCount,
        unit_breakdown: unitBreakdown,
      };

      const availableCategories = [...new Set(enriched.map((x) => x.category_name).filter(Boolean))].sort();

      const normQ = normalizeText(q);
      const filtered = enriched.filter((item) => {
        if (normQ) {
          const hay = normalizeText(`${item.name} ${item.sku} ${item.category_name}`);
          if (!hay.includes(normQ)) return false;
        }
        if (category && category !== "all" && normalizeText(item.category_name) !== normalizeText(category)) {
          return false;
        }
        if (status && status !== "all" && item.stock_status !== status) {
          return false;
        }
        return true;
      });

      const safePageSize = Math.min(Math.max(parseInt(pageSize, 10) || 12, 1), 100);
      const totalItems = filtered.length;
      const totalPages = Math.max(Math.ceil(totalItems / safePageSize), 1);
      const safePage = Math.min(Math.max(parseInt(page, 10) || 1, 1), totalPages);
      const startIdx = (safePage - 1) * safePageSize;

      return res.status(200).json({
        ok: true,
        data: {
          stats,
          items: filtered.slice(startIdx, startIdx + safePageSize),
          categories: availableCategories,
          products_options: enriched.map((p) => ({
            product_id: p.product_id,
            name: p.name,
            sku: p.sku,
            unit: p.unit,
            physical_quantity: p.physical_quantity,
            reserved_quantity: p.reserved_quantity,
            available_quantity: p.available_quantity,
            min_stock: p.min_stock,
          })),
          pagination: {
            page: safePage,
            pageSize: safePageSize,
            totalItems,
            totalPages,
          },
        },
      });
    }

    if (req.method === "POST" || req.method === "PATCH") {
      const body = req.body || {};
      const action = String(body.action || "").trim();

      if (action === "stock_in") {
        const rpc = await callRpc(supabaseUrl, headers, "rpc_products_stock_in", {
          p_product_id: String(body.product_id || ""),
          p_quantity: Number(body.quantity || 0),
          p_unit: body.unit || null,
          p_unit_cost:
            body.unit_cost !== "" && body.unit_cost !== null && body.unit_cost !== undefined
              ? Number(body.unit_cost)
              : null,
          p_supplier_name: body.supplier_name || null,
          p_document_number: body.document_number || null,
          p_note: body.note || null,
          p_movement_date: body.movement_date ? new Date(body.movement_date).toISOString() : new Date().toISOString(),
          p_admin_id: user.id,
          p_admin_email: user.email || null,
        });

        if (!rpc.ok) return res.status(400).json({ ok: false, error: rpc.error });

        await writeAuditLog(auth, {
          action: "inventory_stock_in",
          entityType: "product",
          entityId: String(body.product_id),
          details: { quantity: Number(body.quantity), unit: body.unit, document_number: body.document_number || null },
        });

        return res.status(200).json({ ok: true, data: rpc.data });
      }

      if (action === "stock_out") {
        const rpc = await callRpc(supabaseUrl, headers, "rpc_products_stock_out", {
          p_product_id: String(body.product_id || ""),
          p_quantity: Number(body.quantity || 0),
          p_reason: String(body.reason || ""),
          p_note: body.note || null,
          p_movement_date: body.movement_date ? new Date(body.movement_date).toISOString() : new Date().toISOString(),
          p_admin_id: user.id,
          p_admin_email: user.email || null,
        });

        if (!rpc.ok) return res.status(400).json({ ok: false, error: rpc.error });

        await writeAuditLog(auth, {
          action: "inventory_stock_out",
          entityType: "product",
          entityId: String(body.product_id),
          details: { quantity: Number(body.quantity), reason: body.reason, note: body.note || null },
        });

        return res.status(200).json({ ok: true, data: rpc.data });
      }

      if (action === "adjust") {
        const rpc = await callRpc(supabaseUrl, headers, "rpc_products_inventory_adjust", {
          p_product_id: String(body.product_id || ""),
          p_counted_quantity: Number(body.counted_quantity),
          p_reason: String(body.reason || ""),
          p_note: body.note || null,
          p_admin_id: user.id,
          p_admin_email: user.email || null,
        });

        if (!rpc.ok) return res.status(400).json({ ok: false, error: rpc.error });

        await writeAuditLog(auth, {
          action: "inventory_adjustment",
          entityType: "product",
          entityId: String(body.product_id),
          details: rpc.data,
        });

        return res.status(200).json({ ok: true, data: rpc.data });
      }

      if (action === "update_min_stock") {
        const rpc = await callRpc(supabaseUrl, headers, "rpc_products_update_min_stock", {
          p_product_id: String(body.product_id || ""),
          p_min_stock: Number(body.min_stock),
        });

        if (!rpc.ok) return res.status(400).json({ ok: false, error: rpc.error });

        await writeAuditLog(auth, {
          action: "update_min_stock",
          entityType: "product",
          entityId: String(body.product_id),
          details: { min_stock: Number(body.min_stock) },
        });

        return res.status(200).json({ ok: true, data: rpc.data });
      }

      return res.status(400).json({ ok: false, error: "Noma'lum ombor amali." });
    }

    return res.status(405).json({ ok: false, error: "Ruxsat etilmagan metod." });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "Ombor serverida ichki xatolik yuz berdi."),
    });
  }
}
