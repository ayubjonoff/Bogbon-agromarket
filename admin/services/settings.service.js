(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  const API_URL = "/api/admin/settings";
  let inflightBootstrap = null;
  let lastBootstrap = null;
  let lastBootstrapAt = 0;

  function isSuperAdmin(role) {
    return String(role || "").trim().toLowerCase() === "super_admin";
  }

  function formatError(err) {
    if (!err) return "Noma’lum xatolik yuz berdi.";
    return String(err.message || err);
  }

  function hasToken() {
    const auth = global.BogbonAdmin && global.BogbonAdmin.auth;
    return Boolean(auth && typeof auth.getToken === "function" && auth.getToken());
  }

  function invalidateCache() {
    lastBootstrap = null;
    lastBootstrapAt = 0;
  }

  async function parseResponse(res) {
    const text = await res.text();
    let payload = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch (_) {
      payload = { ok: false, error: text || `Server xatosi (${res.status})` };
    }
    return payload;
  }

  async function fetchBootstrap(force = false) {
    if (!hasToken()) {
      return {
        ok: false,
        status: 401,
        error: "Faol sessiya topilmadi. Yuqoridagi «Administrator kirishi» tugmasi orqali kiring.",
      };
    }

    const now = Date.now();
    if (!force && lastBootstrap && now - lastBootstrapAt < 1500) {
      return lastBootstrap;
    }
    if (!force && inflightBootstrap) {
      return inflightBootstrap;
    }

    inflightBootstrap = (async () => {
      try {
        const res = await fetch(API_URL, {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        const payload = await parseResponse(res);
        if (!res.ok || payload.ok === false || !payload.data) {
          return {
            ok: false,
            status: res.status,
            error:
              payload.error ||
              (res.status === 401
                ? "Sessiya muddati tugagan. Yuqoridagi tugma orqali qayta tizimga kiring."
                : `Serverdan ma’lumot olinmadi (${res.status}).`),
          };
        }

        const result = { ok: true, status: 200, data: payload.data };
        lastBootstrap = result;
        lastBootstrapAt = Date.now();
        return result;
      } catch (_) {
        return {
          ok: false,
          status: 0,
          error: "Server bilan aloqa o‘rnatilmadi. Internet yoki deploy holatini tekshiring.",
        };
      } finally {
        inflightBootstrap = null;
      }
    })();

    return inflightBootstrap;
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || "");
        const comma = raw.indexOf(",");
        resolve(comma >= 0 ? raw.slice(comma + 1) : raw);
      };
      reader.onerror = () => reject(new Error("Faylni o‘qib bo‘lmadi."));
      reader.readAsDataURL(blob);
    });
  }

  async function postAction(body) {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await parseResponse(res);
    if (!res.ok || payload.ok === false) {
      throw new Error(payload.error || `Server xatosi (${res.status}).`);
    }
    return payload;
  }

  async function getContext() {
    const boot = await fetchBootstrap();
    if (!boot.ok) {
      return {
        client: null,
        userId: null,
        email: null,
        role: null,
        isSuperAdmin: false,
        connected: boot.status !== 0,
        authenticated: false,
        warning: boot.error,
      };
    }

    const d = boot.data;
    return {
      client: null,
      userId: d.user?.id || null,
      email: d.user?.email || null,
      role: d.admin?.role || null,
      isSuperAdmin: Boolean(d.isSuperAdmin),
      connected: true,
      authenticated: true,
      warning: null,
    };
  }

  async function loadPreferences() {
    const tm = global.BogbonAdmin.themeManager;
    const localPrefs = tm ? tm.readLocal() : {};
    const boot = await fetchBootstrap();

    if (!boot.ok) {
      return {
        prefs: localPrefs,
        status: {
          connected: boot.status !== 0,
          authenticated: false,
          userId: null,
          email: null,
          role: null,
          isSuperAdmin: false,
          source: "local",
          warning: boot.error,
        },
      };
    }

    const d = boot.data;
    if (d.preferences_warning) {
      return {
        prefs: localPrefs,
        status: {
          connected: true,
          authenticated: true,
          userId: d.user?.id || null,
          email: d.user?.email || null,
          role: d.admin?.role || null,
          isSuperAdmin: Boolean(d.isSuperAdmin),
          source: "local",
          warning: d.preferences_warning,
        },
      };
    }

    const merged = tm ? tm.writeLocal(d.preferences) : d.preferences;
    if (tm) tm.apply(merged);

    return {
      prefs: merged,
      status: {
        connected: true,
        authenticated: true,
        userId: d.user?.id || null,
        email: d.user?.email || null,
        role: d.admin?.role || null,
        isSuperAdmin: Boolean(d.isSuperAdmin),
        source: "supabase",
        warning: null,
      },
    };
  }

  async function savePreferences(patch) {
    const tm = global.BogbonAdmin.themeManager;

    if (!hasToken()) {
      const savedLocal = tm.writeLocal(patch);
      tm.apply(savedLocal);
      return {
        prefs: savedLocal,
        persistedTo: "local",
        message: "Sozlamalar brauzerda saqlandi (baza bilan sinxronlash uchun tizimga kiring).",
      };
    }

    const payload = await postAction({ action: "save_preferences", patch });
    invalidateCache();
    const saved = tm ? tm.writeLocal(payload.data || patch) : (payload.data || patch);
    if (tm) tm.apply(saved);

    return {
      prefs: saved,
      persistedTo: "supabase",
      message: "Sozlamalar profilingizga (Supabase) muvaffaqiyatli saqlandi.",
    };
  }

  async function loadCompanySettings() {
    const bm = global.BogbonAdmin.brandManager;
    const fallback = bm ? bm.readLocal() : {};
    const boot = await fetchBootstrap();

    if (!boot.ok) {
      return {
        data: fallback,
        source: "local",
        canEdit: false,
        warning: boot.error,
      };
    }

    const d = boot.data;
    if (d.company_warning) {
      return {
        data: fallback,
        source: "local",
        canEdit: false,
        warning: d.company_warning,
      };
    }

    const synced = bm ? bm.writeLocal(d.company_settings) : d.company_settings;
    if (bm) bm.apply(synced);

    return {
      data: synced,
      source: "supabase",
      canEdit: Boolean(d.isSuperAdmin),
      warning: d.isSuperAdmin
        ? null
        : "Sizda faqat ko‘rish huquqi mavjud. Brend sozlamalarini faqat Super Admin o‘zgartira oladi.",
    };
  }

  async function saveCompanySettings(payload, oldSettings, pendingAssets = {}, onStep = null) {
    const bm = global.BogbonAdmin.brandManager;
    if (!hasToken()) {
      throw new Error("Brend sozlamalarini saqlash uchun tizimga kiring.");
    }

    const nextPaths = {
      logo_light_path: oldSettings.logo_light_path || null,
      logo_dark_path: oldSettings.logo_dark_path || null,
      favicon_path: oldSettings.favicon_path || null,
    };

    const uploadedPaths = [];
    const slotMap = [
      { key: "logo_light", pathCol: "logo_light_path" },
      { key: "logo_dark", pathCol: "logo_dark_path" },
      { key: "favicon", pathCol: "favicon_path" },
    ];

    try {
      for (const slot of slotMap) {
        const asset = pendingAssets[slot.key];
        if (!asset) continue;

        if (asset.removed && !asset.blob) {
          nextPaths[slot.pathCol] = null;
        } else if (asset.blob) {
          if (typeof onStep === "function") {
            onStep(`Yuklanmoqda: ${slot.key.replace("_", " ")}...`);
          }
          const contentBase64 = await blobToBase64(asset.blob);
          const upRes = await postAction({
            action: "upload_brand_asset",
            slot: slot.key,
            ext: asset.ext,
            content_base64: contentBase64,
          });
          uploadedPaths.push(upRes.data.path);
          nextPaths[slot.pathCol] = upRes.data.path;
        }
      }

      if (typeof onStep === "function") onStep("Baza yangilanmoqda...");

      const saveRes = await postAction({
        action: "save_company_settings",
        company_name: payload.company_name,
        site_name: payload.site_name,
        short_description: payload.short_description,
        brand_colors: payload.brand_colors,
        logo_light_path: nextPaths.logo_light_path,
        logo_dark_path: nextPaths.logo_dark_path,
        favicon_path: nextPaths.favicon_path,
      });

      invalidateCache();
      const saved = bm ? bm.writeLocal(saveRes.data) : saveRes.data;
      if (bm) bm.apply(saved);

      return {
        data: saved,
        auditLogged: Boolean(saveRes.auditLogged),
        message: saveRes.auditLogged
          ? "Brend sozlamalari saqlandi va tizim jurnaliga yozildi."
          : "Brend sozlamalari saqlandi (eslatma: audit jurnaliga yozishda ogohlantirish chiqdi).",
      };
    } catch (err) {
      if (uploadedPaths.length) {
        await postAction({ action: "delete_brand_assets", paths: uploadedPaths }).catch(() => {});
      }
      throw new Error(formatError(err));
    }
  }

  global.BogbonAdmin.services = global.BogbonAdmin.services || {};
  global.BogbonAdmin.services.settings = {
    isSuperAdmin,
    formatError,
    getContext,
    invalidateCache,
    loadPreferences,
    savePreferences,
    loadCompanySettings,
    saveCompanySettings,
  };
})(window);
