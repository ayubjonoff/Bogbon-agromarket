(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  /**
   * @typedef {Object} AuthContext
   * @property {any|null} client
   * @property {string|null} userId
   * @property {string|null} email
   * @property {string|null} role
   * @property {boolean} isSuperAdmin
   * @property {boolean} connected
   * @property {boolean} authenticated
   * @property {string|null} warning
   */

  /**
   * @typedef {Object} AuditEntry
   * @property {string} [action]
   * @property {string} [entity_type]
   * @property {string|number|null} [entity_id]
   * @property {Record<string, any>} [details]
   * @property {any} [old_values]
   * @property {any} [new_values]
   */

  /**
   * @param {any} obj
   * @returns {boolean}
   */
  function isSupabaseInstance(obj) {
    return Boolean(
      obj &&
        typeof obj === "object" &&
        typeof obj.from === "function" &&
        obj.auth &&
        typeof obj.auth.getSession === "function"
    );
  }

  /**
   * Mavjud global yoki auth obyektlaridan faol Supabase klientini topadi.
   * @param {any} [explicitClient]
   * @returns {any|null}
   */
  function resolveSupabaseClient(explicitClient) {
    const adminNs = global.BogbonAdmin || {};
    const authObj = adminNs.auth && typeof adminNs.auth === "object" ? adminNs.auth : null;

    let authGetterClient = null;
    if (authObj && typeof authObj.getClient === "function") {
      try {
        authGetterClient = authObj.getClient();
      } catch (_) {
        authGetterClient = null;
      }
    }

    const candidates = [
      explicitClient,
      adminNs.supabase,
      adminNs.supabaseClient,
      adminNs.client,
      adminNs.db,
      authObj && authObj.supabase,
      authObj && authObj.supabaseClient,
      authObj && authObj.client,
      authObj && authObj.sb,
      authGetterClient,
      global.supabaseClient,
      global.sbClient,
      global.sb,
      isSupabaseInstance(global.supabase) ? global.supabase : null,
    ];

    for (const candidate of candidates) {
      if (isSupabaseInstance(candidate)) {
        return candidate;
      }
    }
    return null;
  }

  /**
   * @param {string|null|undefined} role
   * @returns {boolean}
   */
  function isSuperAdmin(role) {
    return String(role || "").trim().toLowerCase() === "super_admin";
  }

  /**
   * Baza, RLS, Storage va Auth xatolarini tushunarli xabarga o‘tkazadi.
   * @param {any} err
   * @returns {string}
   */
  function formatError(err) {
    if (!err) return "Noma’lum xatolik yuz berdi.";
    const code = String(err.code || "");
    const msg = String(err.message || err);

    if (
      code === "42P01" ||
      code === "PGRST205" ||
      (/does not exist|not found/i.test(msg) &&
        /user_preferences|company_settings|system_settings|notification_settings|backup_logs/i.test(msg))
    ) {
      return "Kerakli jadval bazada topilmadi. SQL migratsiya bajarilganini tekshiring.";
    }
    if (code === "42501" || /row-level security|permission denied|unauthorized/i.test(msg)) {
      return "Ruxsat berilmadi (RLS). Faqat vakolatli administrator ushbu amalni bajara oladi.";
    }
    if (code === "PGRST301" || /jwt expired/i.test(msg)) {
      return "Sessiya muddati tugagan. Tizimga qayta kiring.";
    }
    if (/payload too large|maximum allowed size|exceeded/i.test(msg)) {
      return "Fayl hajmi ruxsat etilgan 2 MB limitdan oshib ketdi.";
    }
    if (/mime type|invalid mime/i.test(msg)) {
      return "Bu fayl formati Storage bucket tomonidan ruxsat etilmagan.";
    }
    return msg;
  }

  /**
   * Joriy sessiya va administrator rolini qaytaradi.
   * @param {{ supabase?: any }} [options]
   * @returns {Promise<AuthContext>}
   */
  async function getContext(options = {}) {
    const client = resolveSupabaseClient(options.supabase);
    if (!client) {
      return {
        client: null,
        userId: null,
        email: null,
        role: null,
        isSuperAdmin: false,
        connected: false,
        authenticated: false,
        warning:
          "Supabase klienti avtomatik aniqlanmadi (admin-auth.js ulanishi kerak).",
      };
    }

    const { data, error } = await client.auth.getSession();
    if (error) {
      return {
        client,
        userId: null,
        email: null,
        role: null,
        isSuperAdmin: false,
        connected: true,
        authenticated: false,
        warning: formatError(error),
      };
    }

    const user = data && data.session && data.session.user;
    if (!user) {
      return {
        client,
        userId: null,
        email: null,
        role: null,
        isSuperAdmin: false,
        connected: true,
        authenticated: false,
        warning:
          "Faol administrator sessiyasi topilmadi. O‘zgarishlar hozircha faqat lokal ko‘rinishda qoladi.",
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
    } catch (_) {
      role = null;
    }

    return {
      client,
      userId: user.id,
      email: user.email || null,
      role,
      isSuperAdmin: isSuperAdmin(role),
      connected: true,
      authenticated: true,
      warning: null,
    };
  }

  /**
   * Muhim o‘zgarishlarni audit_logs jadvaliga yozadi.
   * @param {AuthContext} ctx
   * @param {AuditEntry} entry
   * @returns {Promise<boolean>}
   */
  async function writeAuditLog(ctx, entry) {
    if (!ctx || !ctx.client || !ctx.authenticated) return false;
    try {
      const { error } = await ctx.client.from("audit_logs").insert({
        admin_user_id: ctx.userId || null,
        admin_email: ctx.email || null,
        action: String(entry.action || "settings.updated"),
        entity_type: String(entry.entity_type || "settings"),
        entity_id: entry.entity_id != null ? String(entry.entity_id) : null,
        details: entry.details && typeof entry.details === "object" ? entry.details : {},
        old_values: entry.old_values != null ? entry.old_values : null,
        new_values: entry.new_values != null ? entry.new_values : null,
      });
      if (error) {
        console.warn("Audit log yozilmadi:", error.message || error);
        return false;
      }
      return true;
    } catch (err) {
      console.warn("Audit log xatosi:", err);
      return false;
    }
  }

  /* --- A. Shaxsiy UI preferences --- */
  async function loadPreferences(options = {}) {
    const tm = global.BogbonAdmin.themeManager;
    const localPrefs = tm ? tm.readLocal() : {};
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
          isSuperAdmin: false,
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
          isSuperAdmin: ctx.isSuperAdmin,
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
          isSuperAdmin: ctx.isSuperAdmin,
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

  /* --- B. Bogbon brend sozlamalari --- */
  async function loadCompanySettings(options = {}) {
    const bm = global.BogbonAdmin.brandManager;
    const fallback = bm ? bm.readLocal() : {};
    const ctx = await getContext(options);

    if (!ctx.client || !ctx.authenticated) {
      return {
        data: fallback,
        source: "local",
        canEdit: false,
        warning: ctx.warning,
      };
    }

    try {
      const synced = await bm.syncFromSupabase(ctx.client);
      return {
        data: synced,
        source: "supabase",
        canEdit: ctx.isSuperAdmin,
        warning: ctx.isSuperAdmin
          ? null
          : "Sizda faqat ko‘rish huquqi mavjud. Brend sozlamalarini faqat Super Admin o‘zgartira oladi.",
      };
    } catch (err) {
      return {
        data: fallback,
        source: "local",
        canEdit: false,
        warning: formatError(err),
      };
    }
  }

  async function uploadBrandAsset(ctx, slotKey, blob, ext, contentType) {
    if (!ctx || !ctx.client || !ctx.authenticated || !ctx.isSuperAdmin) {
      throw new Error("Fayl yuklash uchun Super Admin sessiyasi talab etiladi.");
    }

    const folder = slotKey === "favicon" ? "favicons" : "logos";
    const safeSlug = String(slotKey || "asset").replace(/[^a-z0-9-]/gi, "").toLowerCase();
    const rand = Math.random().toString(36).slice(2, 8);
    const path = `${folder}/${safeSlug}-${Date.now()}-${rand}.${ext}`;

    const { error } = await ctx.client.storage
      .from("brand-assets")
      .upload(path, blob, {
        contentType,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw new Error(formatError(error));

    const { data: pub } = ctx.client.storage.from("brand-assets").getPublicUrl(path);
    return {
      path,
      publicUrl: pub && pub.publicUrl ? pub.publicUrl : null,
    };
  }

  async function deleteBrandAssets(ctx, paths) {
    if (!ctx || !ctx.client || !Array.isArray(paths)) return;
    const valid = paths.filter(
      (p) =>
        typeof p === "string" &&
        (p.startsWith("logos/") || p.startsWith("favicons/")) &&
        !p.includes("..")
    );
    if (!valid.length) return;
    try {
      await ctx.client.storage.from("brand-assets").remove(valid);
    } catch (err) {
      console.warn("Eski brend fayli o‘chirilmadi:", err);
    }
  }

  async function saveCompanySettings(payload, oldSettings, pendingAssets = {}, onStep = null) {
    const bm = global.BogbonAdmin.brandManager;
    const ctx = await getContext();

    if (!ctx.client || !ctx.authenticated) {
      throw new Error("Brend sozlamalarini saqlash uchun tizimga kiring.");
    }
    if (!ctx.isSuperAdmin) {
      throw new Error("Faqat Super Admin brend sozlamalarini o‘zgartira oladi.");
    }

    const next = Object.assign({}, oldSettings, payload);
    const uploadedPaths = [];
    const oldPathsToDelete = [];

    const slotMap = [
      { key: "logo_light", pathCol: "logo_light_path", urlCol: "logo_light_url" },
      { key: "logo_dark", pathCol: "logo_dark_path", urlCol: "logo_dark_url" },
      { key: "favicon", pathCol: "favicon_path", urlCol: "favicon_url" },
    ];

    try {
      for (const slot of slotMap) {
        const asset = pendingAssets[slot.key];
        if (!asset) continue;

        if (asset.removed && !asset.blob) {
          if (oldSettings[slot.pathCol]) oldPathsToDelete.push(oldSettings[slot.pathCol]);
          next[slot.pathCol] = null;
          next[slot.urlCol] = null;
        } else if (asset.blob) {
          if (typeof onStep === "function") {
            onStep(`Yuklanmoqda: ${slot.key.replace("_", " ")}...`);
          }
          const res = await uploadBrandAsset(
            ctx,
            slot.key,
            asset.blob,
            asset.ext,
            asset.contentType
          );
          uploadedPaths.push(res.path);
          if (oldSettings[slot.pathCol]) oldPathsToDelete.push(oldSettings[slot.pathCol]);
          next[slot.pathCol] = res.path;
          next[slot.urlCol] = res.publicUrl;
        }
      }

      if (typeof onStep === "function") onStep("Baza yangilanmoqda...");

      const dbRow = {
        id: 1,
        company_name: next.company_name,
        site_name: next.site_name,
        short_description: next.short_description,
        logo_light_path: next.logo_light_path,
        logo_light_url: next.logo_light_url,
        logo_dark_path: next.logo_dark_path,
        logo_dark_url: next.logo_dark_url,
        favicon_path: next.favicon_path,
        favicon_url: next.favicon_url,
        brand_colors: bm ? bm.sanitizeColors(next.brand_colors) : next.brand_colors,
        updated_by: ctx.userId,
      };

      const { data, error } = await ctx.client
        .from("company_settings")
        .upsert(dbRow, { onConflict: "id" })
        .select(
          "id, company_name, site_name, short_description, logo_light_path, logo_light_url, logo_dark_path, logo_dark_url, favicon_path, favicon_url, brand_colors"
        )
        .single();

      if (error) throw error;

      if (oldPathsToDelete.length) {
        await deleteBrandAssets(ctx, oldPathsToDelete);
      }

      const changedFields = [];
      [
        "company_name",
        "site_name",
        "short_description",
        "logo_light_url",
        "logo_dark_url",
        "favicon_url",
      ].forEach((k) => {
        if ((oldSettings[k] || null) !== (data[k] || null)) changedFields.push(k);
      });
      if (JSON.stringify(oldSettings.brand_colors) !== JSON.stringify(data.brand_colors)) {
        changedFields.push("brand_colors");
      }

      const auditLogged = await writeAuditLog(ctx, {
        action: "settings.brand.updated",
        entity_type: "company_settings",
        entity_id: "1",
        details: { changed_fields: changedFields },
        old_values: {
          company_name: oldSettings.company_name,
          site_name: oldSettings.site_name,
          short_description: oldSettings.short_description,
          logo_light_url: oldSettings.logo_light_url,
          logo_dark_url: oldSettings.logo_dark_url,
          favicon_url: oldSettings.favicon_url,
          brand_colors: oldSettings.brand_colors,
        },
        new_values: {
          company_name: data.company_name,
          site_name: data.site_name,
          short_description: data.short_description,
          logo_light_url: data.logo_light_url,
          logo_dark_url: data.logo_dark_url,
          favicon_url: data.favicon_url,
          brand_colors: data.brand_colors,
        },
      });

      const saved = bm ? bm.writeLocal(data) : data;
      if (bm) bm.apply(saved);

      return {
        data: saved,
        auditLogged,
        message: auditLogged
          ? "Brend sozlamalari saqlandi va tizim jurnaliga yozildi."
          : "Brend sozlamalari saqlandi (eslatma: audit jurnaliga yozishda ogohlantirish chiqdi).",
      };
    } catch (err) {
      if (uploadedPaths.length) {
        await deleteBrandAssets(ctx, uploadedPaths);
      }
      throw new Error(formatError(err));
    }
  }

  global.BogbonAdmin.services = global.BogbonAdmin.services || {};
  global.BogbonAdmin.services.settings = {
    resolveSupabaseClient,
    isSuperAdmin,
    formatError,
    getContext,
    writeAuditLog,
    loadPreferences,
    savePreferences,
    loadCompanySettings,
    saveCompanySettings,
  };
})(window);
