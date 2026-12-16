(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  async function requestInventory(method, queryParams = {}, body = null) {
    const token = await global.BogbonAdmin.auth?.getAccessToken();
    if (!token) {
      return { ok: false, error: "Administrator sessiyasi topilmadi. Qayta kiring." };
    }

    const params = new URLSearchParams({ resource: "inventory" });
    Object.entries(queryParams).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        params.set(k, String(v));
      }
    });

    const opts = {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    };
    if (body && method !== "GET") {
      opts.body = JSON.stringify({ resource: "inventory", ...body });
    }

    try {
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`, opts);
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        return {
          ok: false,
          error: json.error || `Server xatoligi (${res.status})`,
        };
      }
      return { ok: true, data: json.data };
    } catch (err) {
      return {
        ok: false,
        error: "Server bilan bog‘lanishda tarmoq xatoligi yuz berdi.",
      };
    }
  }

  global.BogbonAdmin.inventoryService = {
    getBalances(filters = {}) {
      return requestInventory("GET", { view: "balances", ...filters });
    },
    getMovements(filters = {}) {
      return requestInventory("GET", { view: "movements", ...filters });
    },
    stockIn(payload) {
      return requestInventory("POST", {}, { action: "stock_in", ...payload });
    },
    stockOut(payload) {
      return requestInventory("POST", {}, { action: "stock_out", ...payload });
    },
    adjustStock(payload) {
      return requestInventory("POST", {}, { action: "adjust", ...payload });
    },
    updateMinStock(productId, minStock) {
      return requestInventory("POST", {}, {
        action: "update_min_stock",
        product_id: productId,
        min_stock: minStock,
      });
    },
  };
})(window);
