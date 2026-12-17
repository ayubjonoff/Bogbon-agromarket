(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  /**
   * @typedef {Object} ConnectionStatus
   * @property {boolean} connected
   * @property {boolean} authenticated
   * @property {string|null} userId
   * @property {string|null} email
   * @property {string|null} role
   * @property {'supabase'|'local'} source
   * @property {string|null} warning
   */

  function isSupabaseInstance(obj) {
    return (
      obj &&
      typeof obj.from === "function" &&
      obj.auth &&
      typeof obj.auth.getSession === "function"
    );
  }

  function resolveSupabaseClient(explicitClient) {
    const candidates = [
      explicitClient,
      global.BogbonAdmin.supabase,
      global.BogbonAdmin.supabaseClient,
      global.BogbonAdmin.db,
      global.BogbonAdmin.auth && global.BogbonAdmin.auth.supabase,
      global.BogbonAdmin.auth && global.BogbonAdmin.auth.client,
      global.supabaseClient,
      global.sbClient,
    ];

    for (const c of candidates) {
      if (isSupabaseInstance(c)) return c;
    }
    return null;
  }

  function formatError(err) {
    if (!err) return "Noma’lum xatolik yuz berdi.";
    const code = String(err.code || "");
    const msg = String(err.message || err);

    if (code === "42P01" || code === "PGRST205" || /user_preferences/.test(msg) && /not found|does not exist/i.test(msg)) {
      return "user_preferences jadvali bazada topilmadi. Avval SQL migratsiyani Supabase SQL Editor’da ishga tushiring.";
    }
    if (code === "42501" || /row-level security|permission denied/i.test(msg)) {
      return "Ruxsat berilmadi (RLS). Faol administrator sessiyasi bilan qayta kiring.";
    }
    if (code === "PGRST301" || /jwt expired/i.test(msg)) {
      return "Sessiya muddati tugagan. Tizimga qayta kiring.";
    }
    return msg;
  }

  async function getContext(options = {}) {
    const client = resolveSupabaseClient(options.supabase);
    if (!client) {
      return {
        client: null,
        userId: null,
        email: null,
        role: null,
        connected: false,
        authenticated: false,
        warning:
          "Supabase klienti avtomatik aniqlanmadi (admin-auth.js tekshirilishi kerak). Hozircha sozlamalar brauzer keshida saqlanadi.",
      };
    }

    const { data, error } = await client.auth.getSession();
    if (error) {
      return {
        client,
        userId: null,
        email: null,
        role: null,
        connected: true,
        authenticated: false,
        warning: formatError(error),
      };
    }

    const session = data && data.session;
    const user = session && session.user;
    if (!user) {
      return {
        client,
        userId: null,
        email: null,
        role: null,
        connected: true,
        authenticated: false,
        warning:
          "Faol administrator sessiyasi topilmadi. O‘zgarishlar hozircha shu brauzerda saqlanadi.",
      };
    }

    let role = null;
    try {
      const { data: adminRow } = await client
        .from("admin_users")
        .select("role, is_active")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminRow && adminRow.is_active) {
        role = adminRow.role || null;
      }
    } catch (_) {}

    return {
      client,
      userId: user.id,
      email: user.email || null,
      role,
      connected: true,
      authenticated: true,
      warning: null,
    };
  }

  async function loadPreferences(options = {}) {
    const tm = global.BogbonAdmin.themeManager;
    const localPrefs = tm ? tm.readLocal() : {
      theme_mode: "system",
      ui_density: "comfortable",
      sidebar_state: "expanded",
      timezone: "Asia/Tashkent",
      time_format: "24h",
      date_format: "DD.MM.YYYY",
      locale: "uz",
    };

    const ctx = await getContext(options);
    if (!ctx.client || !ctx.authenticated || !ctx.userId) {
      return {
        prefs: localPrefs,
        status: {
          connected: ctx.connected,
          authenticated: ctx.authenticated,
          userId: ctx.userId,
          email: ctx.email,
          role: ctx.role,
          source: "local",
          warning: ctx.warning,
        },
      };
    }

    try {
      const synced = await tm.syncFromSupabase(ctx.client, ctx.userId);
      return {
        prefs: synced,
        status: {
          connected: true,
          authenticated: true,
          userId: ctx.userId,
          email: ctx.email,
          role: ctx.role,
          source: "supabase",
          warning: null,
        },
      };
    } catch (err) {
      return {
        prefs: localPrefs,
        status: {
          connected: true,
          authenticated: true,
          userId: ctx.userId,
          email: ctx.email,
          role: ctx.role,
          source: "local",
          warning: formatError(err),
        },
      };
    }
  }

  async function savePreferences(patch, options = {}) {
    const tm = global.BogbonAdmin.themeManager;
    const ctx = await getContext(options);

    if (!ctx.client || !ctx.authenticated || !ctx.userId) {
      const saved = tm.writeLocal(patch);
      tm.apply(saved);
      return {
        prefs: saved,
        persistedTo: "local",
        message: "Sozlamalar brauzerda saqlandi (baza bilan sinxronlash uchun tizimga kiring).",
      };
    }

    try {
      const saved = await tm.saveToSupabase(ctx.client, ctx.userId, patch);
      return {
        prefs: saved,
        persistedTo: "supabase",
        message: "Sozlamalar profilingizga (Supabase) muvaffaqiyatli saqlandi.",
      };
    } catch (err) {
      throw new Error(formatError(err));
    }
  }

  global.BogbonAdmin.services = global.BogbonAdmin.services || {};
  global.BogbonAdmin.services.settings = {
    resolveSupabaseClient,
    formatError,
    getContext,
    loadPreferences,
    savePreferences,
  };
})(window);
