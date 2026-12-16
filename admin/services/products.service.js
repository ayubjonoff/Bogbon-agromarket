(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const MAX_RAW_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  function getAccessToken() {
    if (global.BogbonAdmin.auth && typeof global.BogbonAdmin.auth.getAccessToken === "function") {
      return global.BogbonAdmin.auth.getAccessToken();
    }
    return "";
  }

  function authHeaders(withJson = true) {
    const token = getAccessToken();
    return {
      Accept: "application/json",
      ...(withJson ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async function listProducts(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        params.set(k, String(v));
      }
    });

    const res = await fetch(`/api/admin/products?${params.toString()}`, {
      method: "GET",
      headers: authHeaders(false),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        code: data.code || "",
        error: data.error || "Yuklashda xatolik.",
      };
    }
    return { ok: true, data };
  }

  async function createProduct(payload) {
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || "Mahsulot qo‘shilmadi." };
    }
    return { ok: true, item: data.item };
  }

  async function updateProduct(id, changedFields) {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ id, ...changedFields }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || "Mahsulot yangilanmadi." };
    }
    return { ok: true, item: data.item };
  }

  async function deleteProduct(id) {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: authHeaders(false),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || "O‘chirishda xatolik." };
    }
    return { ok: true, data };
  }

  function optimizeImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("Fayl tanlanmadi."));
        return;
      }
      if (!ALLOWED_TYPES.includes(file.type)) {
        reject(new Error("Faqat JPG, PNG yoki WebP formatidagi rasmlarni yuklang."));
        return;
      }
      if (file.size > MAX_RAW_SIZE_BYTES) {
        reject(new Error("Rasm hajmi 5 MB dan oshmasligi kerak."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Rasmni o‘qib bo‘lmadi."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Rasm fayli shikastlangan."));
        img.onload = () => {
          const maxDim = 1200;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          const targetMime = file.type === "image/png" ? "image/png" : "image/webp";
          const dataUrl = canvas.toDataURL(targetMime, 0.85);
          resolve({
            fileName: file.name,
            mimeType: targetMime,
            base64Data: dataUrl,
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadProductImage(file) {
    const optimized = await optimizeImageFile(file);
    const res = await fetch("/api/admin/upload-product-image", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(optimized),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || "Rasm yuklanmadi." };
    }
    return { ok: true, url: data.url };
  }

  function parseStrictNumber(v) {
    if (v === null || v === undefined || typeof v === "boolean") return NaN;
    const s = String(v).trim();
    if (!s) return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function validateProductForm(values) {
    const errors = [];
    if (!String(values.name || "").trim()) {
      errors.push("Mahsulot nomi kiritilishi shart.");
    }
    if (!String(values.category || "").trim()) {
      errors.push("Kategoriya tanlanishi shart.");
    }

    const price = parseStrictNumber(values.price);
    if (Number.isNaN(price) || price < 0) {
      errors.push("Asosiy narx 0 dan kichik yoki bo‘sh bo‘lishi mumkin emas.");
    }

    if (values.discount_price !== "" && values.discount_price !== null) {
      const discount = parseStrictNumber(values.discount_price);
      if (Number.isNaN(discount) || discount < 0) {
        errors.push("Chegirmali narx manfiy bo‘lishi mumkin emas.");
      } else if (!Number.isNaN(price) && discount > price) {
        errors.push("Chegirmali narx asosiy narxdan katta bo‘lmasligi kerak.");
      }
    }

    if (values.purchase_price !== "" && values.purchase_price !== null) {
      const purchase = parseStrictNumber(values.purchase_price);
      if (Number.isNaN(purchase) || purchase < 0) {
        errors.push("Xarid narxi manfiy bo‘lishi mumkin emas.");
      }
    }

    const stock = parseStrictNumber(values.stock_quantity);
    if (!Number.isInteger(stock) || stock < 0) {
      errors.push("Mavjud ombor miqdori 0 yoki undan katta butun son bo‘lishi kerak.");
    }

    const minStock = parseStrictNumber(values.min_stock);
    if (!Number.isInteger(minStock) || minStock < 0) {
      errors.push("Minimal zaxira 0 yoki undan katta butun son bo‘lishi kerak.");
    }

    return errors;
  }

  global.BogbonAdmin.productsService = {
    listProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    uploadProductImage,
    validateProductForm,
  };
})(window);
