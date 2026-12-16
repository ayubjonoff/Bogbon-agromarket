// admin/js/homepage-builder.service.js
// Bogbon Admin — Home Page Builder API va holatlar servisi

(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  const API_ENDPOINT = "/api/admin/dashboard";
  const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/svg+xml",
    "image/avif",
  ]);
  const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

  let initController = null;
  let cachedMedia = [];
  let cachedCatalog = { products: [], categories: [] };

  // =========================================================================
  // JWT TOKENNI OLISH (MAVJUD ADMIN AUTH BILAN MOS)
  // =========================================================================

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

  // =========================================================================
  // UMUMIY HTTP SO‘ROV YORDAMCHISI
  // =========================================================================

  async function requestApi({ method = "GET", query = {}, body = null, signal = null } = {}) {
    const token = await resolveToken();
    if (!token) {
      return {
        ok: false,
        code: "AUTH_REQUIRED",
        error: "Administrator sessiyasi topilmadi. Tizimga qayta kiring.",
      };
    }

    const qs = new URLSearchParams({ resource: "homepage_builder" });
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        qs.set(k, String(v));
      }
    });

    const url = `${API_ENDPOINT}?${qs.toString()}`;
    const payloadBody =
      body && typeof body === "object"
        ? { resource: "homepage_builder", ...body }
        : body;

    try {
      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: payloadBody ? JSON.stringify(payloadBody) : undefined,
        signal: signal || undefined,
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

  // =========================================================================
  // LAYOUT, DRAFT VA PUBLISH METODLARI
  // =========================================================================

  async function init({ cancelPrevious = true } = {}) {
    if (cancelPrevious && initController) {
      try {
        initController.abort();
      } catch (_) {}
    }
    const controller = new AbortController();
    if (cancelPrevious) {
      initController = controller;
    }

    const res = await requestApi({
      method: "GET",
      query: { action: "init" },
      signal: controller.signal,
    });

    if (res.ok && res.data) {
      if (Array.isArray(res.data.media)) {
        cachedMedia = res.data.media;
      }
      if (res.data.catalog) {
        cachedCatalog = {
          products: Array.isArray(res.data.catalog.products) ? res.data.catalog.products : [],
          categories: Array.isArray(res.data.catalog.categories) ? res.data.catalog.categories : [],
        };
      }
    }

    return res;
  }

  async function saveDraft({ sections, theme_settings, createSnapshot = false, note = "" } = {}) {
    const registry = global.BogbonAdmin.homepageRegistry;
    const cleanSections = registry ? registry.sanitizeSectionsList(sections) : sections;
    const cleanTheme = registry ? registry.normalizeTheme(theme_settings) : theme_settings;

    return requestApi({
      method: "POST",
      body: {
        action: "save_draft",
        sections: cleanSections,
        theme_settings: cleanTheme,
        createSnapshot: Boolean(createSnapshot),
        note: String(note || "").slice(0, 240),
      },
    });
  }

  async function publish({ sections, theme_settings, note = "" } = {}) {
    const registry = global.BogbonAdmin.homepageRegistry;
    const cleanSections =
      sections && registry ? registry.sanitizeSectionsList(sections) : sections;
    const cleanTheme =
      theme_settings && registry ? registry.normalizeTheme(theme_settings) : theme_settings;

    return requestApi({
      method: "POST",
      body: {
        action: "publish",
        sections: cleanSections,
        theme_settings: cleanTheme,
        note: String(note || "").slice(0, 280),
      },
    });
  }

  async function discardDraft() {
    return requestApi({
      method: "POST",
      body: { action: "discard_draft" },
    });
  }

  async function rollback(versionId) {
    return requestApi({
      method: "POST",
      body: {
        action: "rollback",
        versionId,
      },
    });
  }

  // =========================================================================
  // MEDIA MANAGER METODLARI
  // =========================================================================

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Faylni o‘qib bo‘lmadi."));
      reader.readAsDataURL(file);
    });
  }

  async function listMedia({ folder = "all", q = "" } = {}) {
    const res = await requestApi({
      method: "GET",
      query: {
        action: "media_list",
        folder,
        q,
      },
    });

    if (res.ok && Array.isArray(res.data?.media)) {
      if (folder === "all" && !q) {
        cachedMedia = res.data.media;
      }
    }

    return res;
  }

  async function uploadMediaFile(file, { folder = "general", altText = null } = {}) {
    if (!file || !(file instanceof File)) {
      return { ok: false, error: "Yaroqli rasm fayli tanlanmadi." };
    }

    const mimeType = String(file.type || "").toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
      return {
        ok: false,
        error: "Faqat JPEG, PNG, WebP, SVG yoki AVIF formatdagi rasmlarni yuklash mumkin.",
      };
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return {
        ok: false,
        error: "Rasm hajmi 5 MB dan oshmasligi shart.",
      };
    }

    let base64Data = "";
    try {
      base64Data = await fileToBase64(file);
    } catch (err) {
      return { ok: false, error: err.message || "Faylni o‘qishda xatolik." };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const resolvedAlt =
      altText && typeof altText === "object"
        ? altText
        : { uz: baseName, ru: baseName, en: baseName };

    const res = await requestApi({
      method: "POST",
      body: {
        action: "media_upload",
        fileName: file.name,
        mimeType,
        base64Data,
        folder,
        altText: resolvedAlt,
      },
    });

    if (res.ok && res.data?.item) {
      cachedMedia = [res.data.item, ...cachedMedia.filter((m) => m.id !== res.data.item.id)];
    }

    return res;
  }

  async function updateMedia(id, { altText, folder } = {}) {
    const res = await requestApi({
      method: "POST",
      body: {
        action: "media_update",
        id,
        altText,
        folder,
      },
    });

    if (res.ok && res.data?.item) {
      cachedMedia = cachedMedia.map((m) => (m.id === id ? res.data.item : m));
    }

    return res;
  }

  async function deleteMedia(id) {
    const res = await requestApi({
      method: "POST",
      body: {
        action: "media_delete",
        id,
      },
    });

    if (res.ok) {
      cachedMedia = cachedMedia.filter((m) => m.id !== id);
    }

    return res;
  }

  function getCachedMedia() {
    return cachedMedia.slice();
  }

  function setCachedMedia(list) {
    cachedMedia = Array.isArray(list) ? list.slice() : [];
  }

  function getCachedCatalog() {
    return cachedCatalog;
  }

  global.BogbonAdmin.homepageService = {
    ALLOWED_IMAGE_TYPES,
    MAX_FILE_BYTES,
    init,
    saveDraft,
    publish,
    discardDraft,
    rollback,
    listMedia,
    uploadMediaFile,
    updateMedia,
    deleteMedia,
    getCachedMedia,
    setCachedMedia,
    getCachedCatalog,
  };
})(window);
