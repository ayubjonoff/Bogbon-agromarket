async function handleInventoryResource(req, res) {
  const isWrite = req.method !== "GET";
  const auth = await verifyAdminRequest(req, { requireWrite: isWrite });

  if (!auth.ok) {
    return res.status(auth.status || 401).json({
      ok: false,
      error: auth.error || "Administrator sessiyasi topilmadi.",
    });
  }

  const { supabaseUrl, headers, user } = auth;
  const adminRole = String(auth.admin?.role || "").toLowerCase();
  if (isWrite && !["super_admin", "admin", "manager"].includes(adminRole)) {
    return res.status(403).json({
      ok: false,
      error: "Sizda ombor qoldiqlarini o‘zgartirish vakolati yo‘q.",
    });
  }

  const norm = (v) =>
    String(v ?? "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

  async function readAll(pathWithQuery) {
    const sep = pathWithQuery.includes("?") ? "&" : "?";
    const r = await fetch(`${supabaseUrl}/rest/v1/${pathWithQuery}${sep}limit=1000`, { headers });
    const txt = await r.text();
    let json = null;
    try {
      json = txt ? JSON.parse(txt) : null;
    } catch (_) {
      json = null;
    }
    if (!r.ok) {
      throw new Error(json?.message || json?.error || txt || `Supabase xatosi (${r.status})`);
    }
    return Array.isArray(json) ? json : [];
  }

  async function execRpc(fnName, payload) {
    const r = await fetch(`${supabaseUrl}/rest/v1/rpc/${fnName}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    const txt = await r.text();
    let json = null;
    try {
      json = txt ? JSON.parse(txt) : null;
    } catch (_) {
      json = { message: txt };
    }
    if (!r.ok) {
      throw new Error(json?.message || json?.error || json?.details || `${fnName} xatosi`);
    }
    return json;
  }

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
        const movs = await readAll("stock_movements?select=*&order=created_at.desc");
        const qNorm = norm(q);
        const filtered = movs.filter((m) => {
          if (movement_type !== "all" && m.movement_type !== movement_type) return false;
          if (qNorm) {
            const hay = norm(
              `${m.product_name || ""} ${m.product_sku || ""} ${m.order_number || ""} ${m.note || ""} ${m.performed_by_email || ""}`
            );
            if (!hay.includes(qNorm)) return false;
          }
          return true;
        });

        const size = Math.min(Math.max(parseInt(pageSize, 10) || 15, 1), 100);
        const totalItems = filtered.length;
        const totalPages = Math.max(Math.ceil(totalItems / size), 1);
        const curPage = Math.min(Math.max(parseInt(page, 10) || 1, 1), totalPages);
        const start = (curPage - 1) * size;

        return res.status(200).json({
          ok: true,
          data: {
            items: filtered.slice(start, start + size),
            pagination: { page: curPage, pageSize: size, totalItems, totalPages },
          },
        });
      }

      const productsRaw = await readAll("products?select=*");
      let categoriesRaw = [];
      try {
        categoriesRaw = await readAll("categories?select=*");
      } catch (_) {
        categoriesRaw = [];
      }

      const catById = new Map(categoriesRaw.map((c) => [String(c.id), c.name || c.title || ""]));
      const catBySlug = new Map(
        categoriesRaw
          .filter((c) => c.slug)
          .map((c) => [norm(c.slug), c.name || c.title || ""])
      );

      const enriched = productsRaw.map((p) => {
        const pid = String(p.id);
        const phys = Number(p.stock_quantity ?? p.quantity ?? p.stock ?? 0) || 0;
        const resv = Number(p.reserved_quantity ?? 0) || 0;
        const avail = Math.max(phys - resv, 0);
        const minS = Number(p.min_stock ?? 5) || 0;
        const unit = p.unit || "dona";

        const rawCat = p.category_id ?? p.category ?? "";
        const categoryName =
          catById.get(String(rawCat)) ||
          catBySlug.get(norm(rawCat)) ||
          (typeof p.category === "string" && p.category.trim() ? p.category.trim() : "Kategoriyasiz");

        const stockStatus = avail <= 0 ? "out" : avail <= minS ? "low" : "adequate";

        return {
          product_id: p.id,
          name: p.name || p.title || "Nomsiz mahsulot",
          sku: p.sku || `BGB-${pid.slice(0, 6).toUpperCase()}`,
          image_url: p.image_url || p.image || null,
          category_id: p.category_id ?? null,
          category_name: categoryName,
          unit,
          price: Number(p.price || 0),
          physical_quantity: phys,
          reserved_quantity: resv,
          available_quantity: avail,
          min_stock: minS,
          stock_status: stockStatus,
        };
      });

      const unitMap = new Map();
      let totalPhys = 0;
      let totalRes = 0;
      let totalAvail = 0;
      let lowCount = 0;
      let outCount = 0;

      for (const it of enriched) {
        totalPhys += it.physical_quantity;
        totalRes += it.reserved_quantity;
        totalAvail += it.available_quantity;
        unitMap.set(it.unit, (unitMap.get(it.unit) || 0) + it.physical_quantity);
        if (it.stock_status === "out") outCount += 1;
        else if (it.stock_status === "low") lowCount += 1;
      }

      const qNorm = norm(q);
      const filtered = enriched.filter((it) => {
        if (qNorm && !norm(`${it.name} ${it.sku} ${it.category_name}`).includes(qNorm)) return false;
        if (category !== "all" && norm(it.category_name) !== norm(category)) return false;
        if (status !== "all" && it.stock_status !== status) return false;
        return true;
      });

      const size = Math.min(Math.max(parseInt(pageSize, 10) || 12, 1), 100);
      const totalItems = filtered.length;
      const totalPages = Math.max(Math.ceil(totalItems / size), 1);
      const curPage = Math.min(Math.max(parseInt(page, 10) || 1, 1), totalPages);
      const start = (curPage - 1) * size;

      return res.status(200).json({
        ok: true,
        data: {
          stats: {
            total_products: enriched.length,
            total_physical_stock: Math.round(totalPhys * 1000) / 1000,
            total_reserved_stock: Math.round(totalRes * 1000) / 1000,
            total_available_stock: Math.round(totalAvail * 1000) / 1000,
            low_stock_count: lowCount,
            out_of_stock_count: outCount,
            unit_breakdown: Array.from(unitMap.entries()).map(([unit, quantity]) => ({
              unit,
              quantity: Math.round(quantity * 1000) / 1000,
            })),
          },
          items: filtered.slice(start, start + size),
          categories: [...new Set(enriched.map((x) => x.category_name).filter(Boolean))].sort(),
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
          pagination: { page: curPage, pageSize: size, totalItems, totalPages },
        },
      });
    }

    if (req.method === "POST" || req.method === "PATCH") {
      const body = req.body || {};
      const action = String(body.action || "").trim();

      if (action === "stock_in") {
        const data = await execRpc("rpc_products_stock_in", {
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
        await writeAuditLog(auth, {
          action: "inventory_stock_in",
          entityType: "product",
          entityId: String(body.product_id),
          details: { quantity: Number(body.quantity), unit: body.unit },
        });
        return res.status(200).json({ ok: true, data });
      }

      if (action === "stock_out") {
        const data = await execRpc("rpc_products_stock_out", {
          p_product_id: String(body.product_id || ""),
          p_quantity: Number(body.quantity || 0),
          p_reason: String(body.reason || ""),
          p_note: body.note || null,
          p_movement_date: body.movement_date ? new Date(body.movement_date).toISOString() : new Date().toISOString(),
          p_admin_id: user.id,
          p_admin_email: user.email || null,
        });
        await writeAuditLog(auth, {
          action: "inventory_stock_out",
          entityType: "product",
          entityId: String(body.product_id),
          details: { quantity: Number(body.quantity), reason: body.reason },
        });
        return res.status(200).json({ ok: true, data });
      }

      if (action === "adjust") {
        const data = await execRpc("rpc_products_inventory_adjust", {
          p_product_id: String(body.product_id || ""),
          p_counted_quantity: Number(body.counted_quantity),
          p_reason: String(body.reason || ""),
          p_note: body.note || null,
          p_admin_id: user.id,
          p_admin_email: user.email || null,
        });
        await writeAuditLog(auth, {
          action: "inventory_adjustment",
          entityType: "product",
          entityId: String(body.product_id),
          details: data,
        });
        return res.status(200).json({ ok: true, data });
      }

      if (action === "update_min_stock") {
        const data = await execRpc("rpc_products_update_min_stock", {
          p_product_id: String(body.product_id || ""),
          p_min_stock: Number(body.min_stock),
        });
        return res.status(200).json({ ok: true, data });
      }

      return res.status(400).json({ ok: false, error: "Noma'lum ombor amali." });
    }

    return res.status(405).json({ ok: false, error: "Ruxsat etilmagan metod." });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: `Ombor xatosi: ${err?.message || "Noma'lum xato"}`,
    });
  }
}
