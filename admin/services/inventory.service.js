(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  async function resolveAdminToken() {
    const auth = global.BogbonAdmin.auth;

    if (auth) {
      for (const fnName of ["getAccessToken", "getToken", "getSessionToken"]) {
        if (typeof auth[fnName] === "function") {
          const val = await auth[fnName]();
          if (typeof val === "string" && val.trim()) return val.trim();
          if (val && typeof val === "object") {
            const t = val.access_token || val.token || val.session?.access_token;
            if (t) return String(t).trim();
          }
        }
      }

      if (typeof auth.getSession === "function") {
        const sess = await auth.getSession();
        const t = sess?.access_token || sess?.data?.session?.access_token || sess?.session?.access_token;
        if (t) return String(t).trim();
      }

      if (auth.session?.access_token) return String(auth.session.access_token).trim();
      if (auth.token) return String(auth.token).trim();
    }

    // Supabase client (agar global obyektda bo'lsa)
    const sb = global.supabaseClient || global.sb || global.BogbonAdmin.supabase;
    if (sb?.auth?.getSession) {
      try {
        const { data } = await sb.auth.getSession();
        if (data?.session?.access_token) return String(data.session.access_token).trim();
      } catch (_) {}
    }

    // Storage fallback
    for (const store of [global.sessionStorage, global.localStorage]) {
      if (!store) continue;
      for (let i = 0; i < store.length; i += 1) {
        const k = store.key(i) || "";
        if (k.includes("auth-token") || k.includes("bogbon_admin_token") || k.includes("supabase")) {
          const raw = store.getItem(k);
          if (!raw) continue;
          if (raw.startsWith("eyJ")) return raw.trim();
          try {
            const parsed = JSON.parse(raw);
            const t =
              parsed?.access_token ||
              parsed?.currentSession?.access_token ||
              parsed?.session?.access_token;
            if (t) return String(t).trim();
          } catch (_) {}
        }
      }
    }

    return "";
  }

  async function requestInventory(method, queryParams = {}, body = null) {
    const token = await resolveAdminToken();
    if (!token) {
      return {
        ok: false,
        code: "AUTH_REQUIRED",
        error: "Administrator sessiyasi topilmadi. Iltimos, administrator hisobi bilan kiring.",
      };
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
          code: json.code || null,
          error: json.error || `Server xatoligi (${res.status})`,
        };
      }
      return { ok: true, data: json.data };
    } catch (_) {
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
