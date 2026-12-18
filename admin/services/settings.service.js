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

  function syncLocalSessionAdmin(patch) {
    const auth = global.BogbonAdmin && global.BogbonAdmin.auth;
    if (!auth || typeof auth.getSession !== "function" || typeof auth.setSession !== "function") return;
    const current = auth.getSession();
    if (!current || !current.access_token) return;
    auth.setSession(
      Object.assign({}, current, {
        admin: Object.assign({}, current.admin || {}, patch),
      })
    );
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

  /* --- A. Tashqi ko'rinish --- */
  async function loadPreferences() {
    const tm = global.BogbonAdmin.themeManager;
    const lm = global.BogbonAdmin.localeManager;
    const localPrefs = Object.assign(
      {},
      tm ? tm.readLocal() : {},
      lm ? lm.readLocal() : {}
    );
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

    const mergedTheme = tm ? tm.writeLocal(d.preferences) : {};
    if (tm && mergedTheme) tm.apply(mergedTheme);

    const mergedLocale = lm ? lm.writeLocal(d.preferences) : {};
    if (lm && mergedLocale) lm.apply(mergedLocale);

    const merged = Object.assign(
      {},
      d.preferences,
      {
        theme_mode: (mergedTheme && mergedTheme.theme_mode) || d.preferences.theme_mode,
        ui_density: (mergedTheme && mergedTheme.ui_density) || d.preferences.ui_density,
        sidebar_state: (mergedTheme && mergedTheme.sidebar_state) || d.preferences.sidebar_state,
      },
      mergedLocale
    );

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
    const lm = global.BogbonAdmin.localeManager;
    const hasAppearanceKeys =
      patch && ("theme_mode" in patch || "ui_density" in patch || "sidebar_state" in patch);
    const hasLocaleKeys =
      patch && ("timezone" in patch || "time_format" in patch || "date_format" in patch || "locale" in patch);

    if (!hasToken()) {
      const savedTheme = hasAppearanceKeys && tm ? tm.writeLocal(patch) : (tm ? tm.readLocal() : {});
      if (hasAppearanceKeys && tm) tm.apply(savedTheme);
      const savedLocale = hasLocaleKeys && lm ? lm.writeLocal(patch) : (lm ? lm.readLocal() : {});
      if (hasLocaleKeys && lm) lm.apply(savedLocale);

      return {
        prefs: Object.assign({}, savedTheme, savedLocale),
        persistedTo: "local",
        message: "Sozlamalar brauzerda saqlandi (baza bilan sinxronlash uchun tizimga kiring).",
      };
    }

    const payload = await postAction({ action: "save_preferences", patch });
    invalidateCache();
    const serverData = payload.data || patch;

    const savedTheme = tm ? tm.writeLocal(serverData) : {};
    if (hasAppearanceKeys && tm) tm.apply(savedTheme);
    const savedLocale = lm ? lm.writeLocal(serverData) : {};
    if (hasLocaleKeys && lm) lm.apply(savedLocale);

    return {
      prefs: Object.assign({}, serverData, savedLocale),
      persistedTo: "supabase",
      message: "Sozlamalar profilingizga (Supabase) muvaffaqiyatli saqlandi.",
    };
  }

  /* --- B. Bogbon brend --- */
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

  /* --- C. Administrator profili --- */
  async function loadProfile() {
    const boot = await fetchBootstrap();
    if (!boot.ok) {
      return {
        data: null,
        source: "local",
        canEdit: false,
        warning: boot.error,
      };
    }

    const d = boot.data;
    return {
      data: d.profile || null,
      source: "supabase",
      canEdit: Boolean(d.user?.id),
      warning: d.profile_warning || null,
    };
  }

  async function saveProfile(payload, oldProfile, pendingAvatar = null, onStep = null) {
    if (!hasToken()) {
      throw new Error("Profilni saqlash uchun tizimga kiring.");
    }

    let nextAvatarPath = oldProfile ? oldProfile.avatar_path || null : null;
    const uploadedPaths = [];

    try {
      if (pendingAvatar) {
        if (pendingAvatar.removed && !pendingAvatar.blob) {
          nextAvatarPath = null;
        } else if (pendingAvatar.blob) {
          if (typeof onStep === "function") onStep("Profil rasmi yuklanmoqda...");
          const contentBase64 = await blobToBase64(pendingAvatar.blob);
          const upRes = await postAction({
            action: "upload_avatar",
            ext: pendingAvatar.ext,
            content_base64: contentBase64,
          });
          uploadedPaths.push(upRes.data.path);
          nextAvatarPath = upRes.data.path;
        }
      }

      if (typeof onStep === "function") onStep("Profil yangilanmoqda...");

      const saveRes = await postAction({
        action: "save_profile",
        full_name: payload.full_name,
        phone: payload.phone,
        job_title: payload.job_title,
        bio: payload.bio,
        avatar_path: nextAvatarPath,
      });

      invalidateCache();
      if (saveRes.data && saveRes.data.full_name) {
        syncLocalSessionAdmin({ full_name: saveRes.data.full_name });
      }

      return {
        data: saveRes.data,
        auditLogged: Boolean(saveRes.auditLogged),
        warning: saveRes.warning || null,
        message: saveRes.warning
          ? `Profil saqlandi (eslatma: ${saveRes.warning}).`
          : "Administrator profili muvaffaqiyatli saqlandi.",
      };
    } catch (err) {
      if (uploadedPaths.length) {
        await postAction({ action: "delete_avatar_files", paths: uploadedPaths }).catch(() => {});
      }
      throw new Error(formatError(err));
    }
  }

  async function changePassword(currentPassword, newPassword, confirmPassword) {
    if (!hasToken()) {
      throw new Error("Parolni o‘zgartirish uchun tizimga kiring.");
    }

    const res = await postAction({
      action: "change_password",
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });

    if (res.session && res.session.access_token) {
      const auth = global.BogbonAdmin && global.BogbonAdmin.auth;
      if (auth && typeof auth.setSession === "function") {
        auth.setSession(res.session);
      }
    }
    invalidateCache();

    return {
      message: res.message || "Parol muvaffaqiyatli yangilandi.",
      auditLogged: Boolean(res.auditLogged),
    };
  }

  async function changeEmail(currentPassword, newEmail) {
    if (!hasToken()) {
      throw new Error("Emailni o‘zgartirish uchun tizimga kiring.");
    }

    const res = await postAction({
      action: "change_email",
      current_password: currentPassword,
      new_email: newEmail,
    });

    invalidateCache();
    return {
      pending_email: res.pending_email || newEmail,
      message: res.message || "Tasdiqlash havolasi yuborildi.",
      auditLogged: Boolean(res.auditLogged),
    };
  }

  /* --- D. Xavfsizlik (7-bosqich: 2FA, sessiyalar, kirish tarixi) --- */
  async function loadSecurityOverview() {
    const payload = await postAction({ action: "security_overview" });
    return payload.data || payload;
  }

  async function enrollMfa(friendlyName) {
    const payload = await postAction({
      action: "security_mfa_enroll",
      friendly_name: friendlyName || "Bogbon Authenticator",
    });
    return payload.data || payload;
  }

  async function verifyMfa(factorId, code) {
    const payload = await postAction({
      action: "security_mfa_verify",
      factor_id: factorId,
      code: String(code || "").trim(),
    });
    return payload;
  }

  async function removeMfa(factorId) {
    const payload = await postAction({
      action: "security_mfa_remove",
      factor_id: factorId,
    });
    return payload;
  }

  async function revokeSession(sessionId) {
    const payload = await postAction({
      action: "security_revoke_session",
      session_id: sessionId,
    });
    return payload;
  }

  async function signOutAllSessions() {
    const payload = await postAction({ action: "security_signout_all" });
    return payload;
  }

  /* --- E. Foydalanuvchilar va ruxsatlar / RBAC (8-bosqich) --- */
  async function loadRolesOverview() {
    const payload = await postAction({ action: "roles_overview" });
    return payload.data || payload;
  }

  async function createRoleUser({ mode, email, full_name, role, password }) {
    return postAction({
      action: "roles_create_user",
      mode,
      email,
      full_name,
      role,
      password: password || "",
    });
  }

  async function updateRoleUser({ user_id, role, is_active, full_name }) {
    return postAction({
      action: "roles_update_user",
      user_id,
      role,
      is_active,
      full_name,
    });
  }

  async function setRoleUserPassword({ user_id, new_password, send_recovery, revoke_sessions }) {
    return postAction({
      action: "roles_set_password",
      user_id,
      new_password: new_password || "",
      send_recovery: Boolean(send_recovery),
      revoke_sessions: Boolean(revoke_sessions),
    });
  }

  async function toggleRolePermission({ role, permission_key, enabled }) {
    return postAction({
      action: "roles_toggle_permission",
      role,
      permission_key,
      enabled: Boolean(enabled),
    });
  }

  /* --- F. Bildirishnomalar va tizim sozlamalari (9-bosqich) --- */
  async function loadNotificationsSettings() {
    const payload = await postAction({ action: "notifications_load" });
    return payload.data || payload;
  }

  async function saveNotificationsSettings(settings) {
    return postAction(Object.assign({ action: "notifications_save" }, settings));
  }

  async function loadSystemSettings() {
    const payload = await postAction({ action: "system_load" });
    return payload.data || payload;
  }

  async function saveSystemSettings(settings) {
    return postAction(Object.assign({ action: "system_save" }, settings));
  }

  async function checkSystemHealth() {
    const payload = await postAction({ action: "system_health_check" });
    return payload.data || payload;
  }
async function sendTestNotification(payload = {}) {
    return postAction(
      Object.assign({ action: "notifications_test" }, payload)
    );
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
    loadProfile,
    saveProfile,
    changePassword,
    changeEmail,
    // 7-bosqich
    loadSecurityOverview,
    enrollMfa,
    verifyMfa,
    removeMfa,
    revokeSession,
    signOutAllSessions,
    // 8-bosqich
    loadRolesOverview,
    createRoleUser,
    updateRoleUser,
    setRoleUserPassword,
    toggleRolePermission,
    // 9-bosqich
    loadNotificationsSettings,
    saveNotificationsSettings,
    loadSystemSettings,
    saveSystemSettings,
    checkSystemHealth,
     sendTestNotification,
  };
})(window);
