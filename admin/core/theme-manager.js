(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  /**
   * @typedef {Object} UserPreferences
   * @property {'light'|'dark'|'system'} theme_mode
   * @property {'comfortable'|'compact'} ui_density
   * @property {'expanded'|'collapsed'} sidebar_state
   * @property {string} timezone
   * @property {'24h'|'12h'} time_format
   * @property {'DD.MM.YYYY'|'YYYY-MM-DD'|'MM/DD/YYYY'} date_format
   * @property {'uz'|'ru'|'en'} locale
   */

  const STORAGE_KEY = "bogbon_admin_ui_prefs_v1";

  /** @type {UserPreferences} */
  const DEFAULTS = {
    theme_mode: "system",
    ui_density: "comfortable",
    sidebar_state: "expanded",
    timezone: "Asia/Tashkent",
    time_format: "24h",
    date_format: "DD.MM.YYYY",
    locale: "uz",
  };

  let systemQuery = null;

  function safeParse(raw) {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  /** @param {Partial<UserPreferences>} input */
  function sanitize(input) {
    const out = {};
    if (!input || typeof input !== "object") return out;

    if (["light", "dark", "system"].includes(input.theme_mode)) {
      out.theme_mode = input.theme_mode;
    }
    if (["comfortable", "compact"].includes(input.ui_density)) {
      out.ui_density = input.ui_density;
    }
    if (["expanded", "collapsed"].includes(input.sidebar_state)) {
      out.sidebar_state = input.sidebar_state;
    }
    if (typeof input.timezone === "string" && input.timezone.trim()) {
      out.timezone = input.timezone.trim();
    }
    if (["24h", "12h"].includes(input.time_format)) {
      out.time_format = input.time_format;
    }
    if (["DD.MM.YYYY", "YYYY-MM-DD", "MM/DD/YYYY"].includes(input.date_format)) {
      out.date_format = input.date_format;
    }
    if (["uz", "ru", "en"].includes(input.locale)) {
      out.locale = input.locale;
    }
    return out;
  }

  /** @returns {UserPreferences} */
  function readLocal() {
    try {
      const stored = safeParse(localStorage.getItem(STORAGE_KEY) || "{}");
      return Object.assign({}, DEFAULTS, sanitize(stored));
    } catch (_) {
      return Object.assign({}, DEFAULTS);
    }
  }

  /** @param {Partial<UserPreferences>} patch */
  function writeLocal(patch) {
    const merged = Object.assign({}, readLocal(), sanitize(patch));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch (_) {}
    return merged;
  }

  /** @param {'light'|'dark'|'system'} mode */
  function resolveTheme(mode) {
    if (mode === "dark" || mode === "light") return mode;
    if (global.matchMedia && global.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  /** @param {Partial<UserPreferences>} [prefs] */
  function apply(prefs) {
    const current = prefs
      ? Object.assign({}, readLocal(), sanitize(prefs))
      : readLocal();
    const resolvedTheme = resolveTheme(current.theme_mode);
    const root = document.documentElement;

    root.setAttribute("data-admin-theme", resolvedTheme);
    root.setAttribute("data-admin-theme-mode", current.theme_mode);
    root.setAttribute("data-admin-density", current.ui_density);
    root.setAttribute("data-admin-sidebar", current.sidebar_state);

    document.dispatchEvent(
      new CustomEvent("bogbon:preferences-changed", {
        detail: { preferences: current, resolvedTheme },
      })
    );

    return current;
  }

  function watchSystemTheme() {
    if (!global.matchMedia || systemQuery) return;
    systemQuery = global.matchMedia("(prefers-color-scheme: dark)");

    const handler = () => {
      const current = readLocal();
      if (current.theme_mode === "system") {
        apply(current);
      }
    };

    if (typeof systemQuery.addEventListener === "function") {
      systemQuery.addEventListener("change", handler);
    } else if (typeof systemQuery.addListener === "function") {
      systemQuery.addListener(handler);
    }
  }

  /**
   * @param {any} supabaseClient
   * @param {string} userId
   */
  async function syncFromSupabase(supabaseClient, userId) {
    if (!supabaseClient || !userId) return readLocal();

    const { data, error } = await supabaseClient
      .from("user_preferences")
      .select("theme_mode, ui_density, sidebar_state, timezone, time_format, date_format, locale")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return apply(readLocal());

    const merged = writeLocal(data);
    return apply(merged);
  }

  /**
   * @param {any} supabaseClient
   * @param {string} userId
   * @param {Partial<UserPreferences>} patch
   */
  async function saveToSupabase(supabaseClient, userId, patch) {
    if (!supabaseClient || !userId) {
      throw new Error("Supabase sessiyasi topilmadi.");
    }

    const cleanPatch = sanitize(patch);
    const merged = Object.assign({}, readLocal(), cleanPatch);

    const { error } = await supabaseClient
      .from("user_preferences")
      .upsert(Object.assign({ user_id: userId }, merged), {
        onConflict: "user_id",
      });

    if (error) throw error;

    writeLocal(merged);
    return apply(merged);
  }

  const themeManager = {
    DEFAULTS,
    STORAGE_KEY,
    sanitize,
    readLocal,
    writeLocal,
    apply,
    resolveTheme,
    syncFromSupabase,
    saveToSupabase,
    init() {
      watchSystemTheme();
      return apply(readLocal());
    },
  };

  global.BogbonAdmin.themeManager = themeManager;
  themeManager.init();
})(window);
