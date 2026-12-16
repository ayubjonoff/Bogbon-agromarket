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
    if (auth && typeof auth.getToken === "function") {
      token = auth.getToken() || "";
    }
    if (!token) {
      try {
        token = localStorage.getItem("bogbon_admin_token") || "";
        if (!token) {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
              const parsed = JSON.parse(localStorage.getItem(k) || "{}");
              if (parsed?.access_token) {
                token = parsed.access_token;
                break;
              }
            }
          }
        }
      } catch (_) {}
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  async function requestJson(url, options = {}) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...getAuthHeaders(options.body !== undefined),
          ...(options.headers || {}),
        },
      });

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

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const commaIdx = result.indexOf(",");
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error("Faylni o‘qishda xatolik."));
      reader.readAsDataURL(file);
    });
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

    async uploadProductImage(file) {
      if (!file) return { ok: false, error: "Rasm tanlanmagan." };
      if (file.size > 5 * 1024 * 1024) {
        return { ok: false, error: "Rasm hajmi 5 MB dan oshmasligi kerak." };
      }

      const base64 = await fileToBase64(file);
      const res = await requestJson("/api/admin/upload-product-image", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          filename: file.name,
          mimeType: file.type,
          contentType: file.type,
          base64,
          data: base64,
        }),
      });

      if (!res.ok) return res;
      return {
        ok: true,
        url: res.data?.url || res.data?.publicUrl || res.data,
      };
    },
  };

  global.BogbonAdmin.productsService = productsService;
})(window);
