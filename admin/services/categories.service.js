(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function slugifyUz(text) {
    return String(text || "")
      .trim()
      .toLowerCase()
      .replace(/o['‘’`ʻʼ]/g, "o")
      .replace(/g['‘’`ʻʼ]/g, "g")
      .replace(/['‘’`ʻʼ"]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  async function requestJson(url, options = {}) {
    try {
      const headers = { ...(options.headers || {}) };
      if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
      }
      if (global.BogbonAdmin.auth?.getAuthHeaders) {
        Object.assign(headers, global.BogbonAdmin.auth.getAuthHeaders());
      }

      const res = await fetch(url, { ...options, headers });
      const text = await res.text();
      let payload = {};
      try {
        payload = text ? JSON.parse(text) : {};
      } catch (_) {
        payload = { error: text || res.statusText };
      }

      if (!res.ok || payload.ok === false) {
        return {
          ok: false,
          status: res.status,
          requiresConfirmation: Boolean(payload.requiresConfirmation),
          productsCount: payload.productsCount || 0,
          childrenCount: payload.childrenCount || 0,
          error: payload.error || `Server xatosi (${res.status})`,
        };
      }

      return {
        ok: true,
        data: payload.data !== undefined ? payload.data : payload,
      };
    } catch (err) {
      return {
        ok: false,
        error: err?.message || "Tarmoq xatosi.",
      };
    }
  }

  const categoriesService = {
    slugify(name) {
      return slugifyUz(name);
    },

    async listCategories(filters = {}) {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", String(filters.q));
      if (filters.status) params.set("status", String(filters.status));
      if (filters.parent) params.set("parent", String(filters.parent));
      return requestJson(`/api/admin/categories?${params.toString()}`, { method: "GET" });
    },

    async createCategory(payload) {
      return requestJson("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async updateCategory(id, payload) {
      return requestJson(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ id, ...payload }),
      });
    },

    async deleteCategory(id, force = false) {
      return requestJson(
        `/api/admin/categories?id=${encodeURIComponent(id)}&force=${force ? "true" : "false"}`,
        { method: "DELETE" }
      );
    },

    async uploadCategoryImage(file) {
      if (!file) return { ok: false, error: "Rasm tanlanmagan." };
      const allowed = ["image/jpeg", "image/png", "image/webp"];
      if (!allowed.includes(file.type)) {
        return { ok: false, error: "Faqat JPG, PNG yoki WebP rasmlar qabul qilinadi." };
      }

      const uploadSvc = global.BogbonAdmin?.uploadService;
      if (!uploadSvc || typeof uploadSvc.uploadCategoryImage !== "function") {
        return { ok: false, error: "upload.service.js ulanmagan." };
      }

      const authHeaders = global.BogbonAdmin.auth?.getAuthHeaders
        ? global.BogbonAdmin.auth.getAuthHeaders()
        : {};
      const authToken = authHeaders.Authorization
        ? String(authHeaders.Authorization).replace(/^Bearer\s+/i, "")
        : "";

      const res = await uploadSvc.uploadCategoryImage(file, { authToken });
      if (!res || !res.ok || !res.url) {
        return { ok: false, error: res?.error || "Kategoriya rasmini yuklab bo‘lmadi." };
      }

      return {
        ok: true,
        url: res.url,
        path: res.path,
        bucket: res.bucket || "category-images",
        data: { url: res.url, path: res.path },
      };
    },

    async deleteCategoryImage(url) {
      if (!url) return { ok: true };
      return requestJson(`/api/admin/upload-category-image?url=${encodeURIComponent(url)}`, {
        method: "DELETE",
      });
    },
  };

  global.BogbonAdmin.categoriesService = categoriesService;
})(window);
