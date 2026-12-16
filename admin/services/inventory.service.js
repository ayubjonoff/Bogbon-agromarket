(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  async function getAdminToken() {
    try {
      const auth = global.BogbonAdmin.auth;
      if (auth) {
        for (const fn of ["getAccessToken", "getToken", "getSessionToken"]) {
          if (typeof auth[fn] === "function") {
            const res = await auth[fn]();
            if (typeof res === "string" && res.trim()) return res.trim();
            if (res && typeof res === "object") {
              const t = res.access_token || res.token || res.session?.access_token;
              if (t) return String(t).trim();
            }
          }
        }
        if (typeof auth.getSession === "function") {
          const s = await auth.getSession();
          const t = s?.access_token || s?.data?.session?.access_token || s?.session?.access_token;
          if (t) return String(t).trim();
        }
        if (auth.session?.access_token) return String(auth.session.access_token).trim();
        if (auth.token) return String(auth.token).trim();
      }

      const sb = global.supabaseClient || global.sb || global.BogbonAdmin.supabase;
      if (sb && sb.auth && typeof sb.auth.getSession === "function") {
        const { data } = await sb.auth.getSession();
        if (data && data.session && data.session.access_token) {
          return String(data.session.access_token).trim();
        }
      }

      for (const store of [global.sessionStorage, global.localStorage]) {
        if (!store) continue;
        for (let i = 0; i < store.length; i++) {
          const key = store.key(i) || "";
          if (key.includes("auth-token") || key.includes("bogbon_admin_token") || key.includes("supabase")) {
            const raw = store.getItem(key);
            if (!raw) continue;
            if (raw.startsWith("eyJ")) return raw.trim();
            try {
              const obj = JSON.parse(raw);
              const t = obj && (obj.access_token || (obj.currentSession && obj.currentSession.access_token) || (obj.session && obj.session.access_token));
              if (t) return String(t).trim();
            } catch (_) {}
          }
        }
      }
    } catch (_) {}

    return "";
  }

  async function reqInventory(method, query = {}, body = null) {
    const token = await getAdminToken();
    if (!token) {
      return {
        ok: false,
        code: "AUTH_REQUIRED",
        error: "Administrator sessiyasi topilmadi. Iltimos, administrator hisobi bilan kiring.",
      };
    }

    const qs = new URLSearchParams({ resource: "inventory" });
    Object.keys(query || {}).forEach((k) => {
      const v = query[k];
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    });

    const opts = {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
    };
    if (body && method !== "GET") {
      opts.body = JSON.stringify(Object.assign({ resource: "inventory" }, body));
    }

    try {
      const resp = await fetch("/api/admin/dashboard?" + qs.toString(), opts);
      const data = await resp.json().catch(function () {
        return {};
      });
      if (!resp.ok || !data.ok) {
        return {
          ok: false,
          code: data.code || null,
          error: data.error || "Server xatoligi (" + resp.status + ")",
        };
      }
      return { ok: true, data: data.data };
    } catch (_) {
      return {
        ok: false,
        error: "Server bilan bog‘lanishda tarmoq xatoligi yuz berdi.",
      };
    }
  }

  global.BogbonAdmin.inventoryService = {
    getBalances: function (filters) {
      return reqInventory("GET", Object.assign({ view: "balances" }, filters || {}));
    },
    getMovements: function (filters) {
      return reqInventory("GET", Object.assign({ view: "movements" }, filters || {}));
    },
    stockIn: function (payload) {
      return reqInventory("POST", {}, Object.assign({ action: "stock_in" }, payload || {}));
    },
    stockOut: function (payload) {
      return reqInventory("POST", {}, Object.assign({ action: "stock_out" }, payload || {}));
    },
    adjustStock: function (payload) {
      return reqInventory("POST", {}, Object.assign({ action: "adjust" }, payload || {}));
    },
    updateMinStock: function (productId, minStock) {
      return reqInventory("POST", {}, {
        action: "update_min_stock",
        product_id: productId,
        min_stock: minStock,
      });
    },
  };
})(window);
