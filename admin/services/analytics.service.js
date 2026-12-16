(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  let activeController = null;

  async function resolveToken() {
    try {
      const auth = global.BogbonAdmin.auth;
      if (auth) {
        for (const fn of ["getAccessToken", "getToken", "getSessionToken"]) {
          if (typeof auth[fn] === "function") {
            const val = await auth[fn]();
            if (typeof val === "string" && val.trim()) return val.trim();
            if (val && typeof val === "object") {
              const t = val.access_token || val.token || val.session?.access_token;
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
      if (sb?.auth?.getSession) {
        const { data } = await sb.auth.getSession();
        if (data?.session?.access_token) return String(data.session.access_token).trim();
      }

      for (const store of [global.sessionStorage, global.localStorage]) {
        if (!store) continue;
        for (let i = 0; i < store.length; i += 1) {
          const k = store.key(i) || "";
          if (k.includes("auth-token") || k.includes("bogbon_admin_token") || k.includes("supabase")) {
            const raw = store.getItem(k);
            if (!raw) continue;
            if (raw.startsWith("eyJ")) return raw.trim();
            try {
              const obj = JSON.parse(raw);
              const t =
                obj?.access_token ||
                obj?.currentSession?.access_token ||
                obj?.session?.access_token;
              if (t) return String(t).trim();
            } catch (_) {}
          }
        }
      }
    } catch (_) {}
    return "";
  }

  async function fetchAnalytics(params = {}) {
    if (activeController) {
      try {
        activeController.abort();
      } catch (_) {}
    }
    activeController = new AbortController();

    const token = await resolveToken();
    if (!token) {
      return {
        ok: false,
        code: "AUTH_REQUIRED",
        error: "Administrator sessiyasi topilmadi. Tizimga qayta kiring.",
      };
    }

    const qs = new URLSearchParams({ resource: "analytics" });
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        qs.set(k, String(v));
      }
    });

    try {
      const res = await fetch(`/api/admin/dashboard?${qs.toString()}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        signal: activeController.signal,
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        return {
          ok: false,
          code: json.code || null,
          error: json.error || `Server xatoligi (${res.status})`,
        };
      }
      return { ok: true, data: json.data };
    } catch (err) {
      if (err && err.name === "AbortError") {
        return { ok: false, aborted: true };
      }
      return {
        ok: false,
        error: "Server bilan bog‘lanishda tarmoq xatoligi yuz berdi.",
      };
    }
  }

  async function logExport(meta) {
    const token = await resolveToken();
    if (!token) return;
    try {
      await fetch("/api/admin/dashboard?resource=analytics", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resource: "analytics",
          action: "log_export",
          ...meta,
        }),
      });
    } catch (_) {}
  }

  global.BogbonAdmin.analyticsService = {
    getOverview(filters = {}) {
      return fetchAnalytics({ section: "overview", ...filters });
    },
    getSales(filters = {}) {
      return fetchAnalytics({ section: "sales", ...filters });
    },
    getProducts(filters = {}) {
      return fetchAnalytics({ section: "products", ...filters });
    },
    logExport,
  };
})(window);
