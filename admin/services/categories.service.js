(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function slugify(text) {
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
    const headers = Object.assign(
      { "Content-Type": "application/json" },
      options.headers || {}
    );

    if (global.BogbonAdmin.auth && typeof global.BogbonAdmin.auth.getAuthHeaders === "function") {
      Object.assign(headers, await global.BogbonAdmin.auth.getAuthHeaders());
    }

    const res = await fetch(url, { ...options, headers });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }

    if (!res.ok || (data && data.ok === false)) {
      return {
        ok: false,
        status: res.status,
        code: data?.code,
        requiresConfirmation: Boolean(data?.requiresConfirmation),
        productsCount: data?.productsCount || 0,
        childrenCount: data?.childrenCount || 0,
        error: data?.error || `So‘rovda xatolik (${res.status})`,
      };
    }

    return { ok: true, data: data?.data ?? data };
  }

  const categoriesService = {
    slugify,

    async listCategories(filters = {}) {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", filters.q);
      if (filters.status && filters.status !== "all") params.set("status", filters.status);
      if (filters.parent && filters.parent !== "all") params.set("parent", filters.parent);
      if (filters.placement && filters.placement !== "all") params.set("placement", filters.placement);
      const qs = params.toString();
      return requestJson(`/api/admin/categories${qs ? `?${qs}` : ""}`, { method: "GET" });
    },

    async createCategory(payload) {
      return requestJson("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async duplicateCategory(sourceId) {
      return requestJson("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify({ action: "duplicate", source_id: sourceId }),
      });
    },

    async updateCategory(id, payload) {
      return requestJson(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ ...payload, id }),
      });
    },

    async deleteCategory(id, force = false) {
      return requestJson(
        `/api/admin/categories?id=${encodeURIComponent(id)}&force=${force ? "true" : "false"}`,
        { method: "DELETE" }
      );
    },

    async listProductsForLinking(q = "") {
      const params = new URLSearchParams({ limit: "100" });
      if (q) params.set("q", q);
      const res = await requestJson(`/api/admin/products?${params.toString()}`, { method: "GET" });
      if (!res.ok) return res;
      const items = res.data?.items || res.data || [];
      return { ok: true, data: Array.isArray(items) ? items : [] };
    },

    async uploadCategoryImage(file) {
      if (global.BogbonAdmin.uploadService?.uploadCategoryImage) {
        return global.BogbonAdmin.uploadService.uploadCategoryImage(file);
      }
      return { ok: false, error: "uploadService topilmadi." };
    },

    async deleteCategoryImage(url) {
      if (global.BogbonAdmin.uploadService?.deleteCategoryImage) {
        return global.BogbonAdmin.uploadService.deleteCategoryImage(url);
      }
      return { ok: true };
    },
  };

  global.BogbonAdmin.categoriesService = categoriesService;
})(window);
