(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function extractErrorMessage(payload, fallback) {
    if (!payload) return fallback || "Noma'lum xatolik yuz berdi.";
    if (typeof payload === "string") return payload;
    if (typeof payload.error === "string" && payload.error.trim()) return payload.error;
    if (payload.error && typeof payload.error === "object") {
      return (
        payload.error.message ||
        payload.error.details ||
        payload.error.hint ||
        JSON.stringify(payload.error)
      );
    }
    if (typeof payload.message === "string" && payload.message.trim()) return payload.message;
    return fallback || "So‘rovni bajarishda xatolik.";
  }

  function getAuthHeaders(includeJson = true) {
    const headers = {};
    if (includeJson) {
      headers["Content-Type"] = "application/json";
    }

    const auth = global.BogbonAdmin.auth;
    if (auth && typeof auth.getAuthHeaders === "function") {
      return { ...headers, ...auth.getAuthHeaders() };
    }

    let token = "";
    try {
      token = localStorage.getItem("bogbon_admin_token") || "";
    } catch (_) {}

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  async function requestJson(url, options = {}, _retried = false) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...getAuthHeaders(options.body !== undefined),
          ...(options.headers || {}),
        },
      });

      if (res.status === 401 && !_retried && global.BogbonAdmin.auth?.refreshSession) {
        const refreshed = await global.BogbonAdmin.auth.refreshSession();
        if (refreshed) {
          return requestJson(url, options, true);
        }
      }

      const text = await res.text();
      let payload = null;
      try {
        payload = text ? JSON.parse(text) : {};
      } catch (_) {
        payload = { error: text || res.statusText };
      }

      if (!res.ok || (payload && payload.ok === false)) {
        return {
          ok: false,
          status: res.status,
          error: extractErrorMessage(payload, `Server xatosi (${res.status})`),
        };
      }

      return {
        ok: true,
        data: payload?.data !== undefined ? payload.data : payload,
      };
    } catch (err) {
      return {
        ok: false,
        error: extractErrorMessage(err, "Tarmoq xatosi. Internet aloqasini tekshiring."),
      };
    }
  }

  const productsService = {
    validateProductForm(form) {
      const errors = [];
      if (!String(form.name || "").trim()) {
        errors.push("Mahsulot nomi majburiy.");
      }
      if (!String(form.category || "").trim()) {
        errors.push("Kategoriya majburiy.");
      }
      const price = Number(form.price);
      if (form.price === "" || form.price === null || Number.isNaN(price) || price < 0) {
        errors.push("Asosiy narx to‘g‘ri kiritilishi shart.");
      }
      if (form.discount_price !== "" && form.discount_price !== null) {
        const disc = Number(form.discount_price);
        if (Number.isNaN(disc) || disc < 0) {
          errors.push("Chegirmali narx noto‘g‘ri.");
        } else if (!Number.isNaN(price) && disc > price) {
          errors.push("Chegirmali narx asosiy narxdan katta bo‘lmasligi kerak.");
        }
      }
      if (Number.isNaN(Number(form.stock_quantity)) || Number(form.stock_quantity) < 0) {
        errors.push("Ombor miqdori 0 dan kichik bo‘lmasligi kerak.");
      }
      return errors;
    },

    async listProducts(filters = {}) {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", String(filters.q));
      if (filters.category) params.set("category", String(filters.category));
      if (filters.minPrice !== "" && filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
      if (filters.maxPrice !== "" && filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
      if (filters.stockState) params.set("stockState", String(filters.stockState));
      if (filters.status) params.set("status", String(filters.status));
      if (filters.sort) params.set("sort", String(filters.sort));
      params.set("page", String(filters.page || 1));
      params.set("pageSize", String(filters.pageSize || 12));

      return requestJson(`/api/admin/products?${params.toString()}`, { method: "GET" });
    },

    async createProduct(payload) {
      return requestJson("/api/admin/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async updateProduct(id, diff) {
      return requestJson(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ id, ...diff }),
      });
    },

    async deleteProduct(id) {
      return requestJson(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },

    async uploadProductImage(file, bucket = "product-images") {
      if (!file) return { ok: false, error: "Rasm tanlanmagan." };

      const uploadSvc = global.BogbonAdmin?.uploadService;
      if (!uploadSvc || typeof uploadSvc.uploadProductImage !== "function") {
        return { ok: false, error: "upload.service.js ulanmagan." };
      }

      const authHeaders = getAuthHeaders(false);
      const authToken = authHeaders.Authorization
        ? String(authHeaders.Authorization).replace(/^Bearer\s+/i, "")
        : "";

      const res = await uploadSvc.uploadProductImage(file, bucket, { authToken });
      if (!res || !res.ok || !res.url) {
        return { ok: false, error: res?.error || "Mahsulot rasmini yuklab bo‘lmadi." };
      }

      return {
        ok: true,
        url: res.url,
        path: res.path,
        bucket: res.bucket || bucket,
        data: { url: res.url, path: res.path, bucket: res.bucket || bucket },
      };
    },

    async uploadProductGallery(files = [], bucket = "product-images") {
      const urls = [];
      for (const file of files) {
        const res = await this.uploadProductImage(file, bucket);
        if (!res.ok) {
          return { ok: false, error: res.error, urls };
        }
        urls.push(res.url);
      }
      return { ok: true, urls };
    },
  };

  global.BogbonAdmin.productsService = productsService;
})(window);
