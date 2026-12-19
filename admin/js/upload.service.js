(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function getAdminAuthToken() {
    const auth = global.BogbonAdmin.auth;
    if (auth && typeof auth.getAccessToken === "function") {
      return auth.getAccessToken();
    }
    if (auth && typeof auth.getToken === "function") {
      return auth.getToken();
    }
    if (auth && auth.session && auth.session.access_token) {
      return auth.session.access_token;
    }

    // Supabase localStorage fallback
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key || !key.includes("auth-token")) continue;
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        const token =
          parsed?.access_token ||
          parsed?.currentSession?.access_token ||
          parsed?.session?.access_token;
        if (token) return token;
      }
    } catch (_) {}

    return "";
  }

  async function compressImageForUpload(file, options = {}) {
    const maxSide = Number(options.maxSide || 1200);
    const quality = Number(options.quality || 0.82);

    if (!file || !(file instanceof Blob)) {
      throw new Error("Rasm fayli topilmadi.");
    }

    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0, width, height);
    if (typeof bitmap.close === "function") bitmap.close();

    const blob = await new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/webp", quality);
    });

    if (!blob) {
      throw new Error("Rasmni WebP formatga siqib bo‘lmadi.");
    }

    const baseName = String(file.name || "image").replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  }

  async function uploadViaSignedUrl(endpoint, file, options = {}) {
    const compressedFile = await compressImageForUpload(file, {
      maxSide: options.maxSide || 1200,
      quality: options.quality || 0.82,
    });

    const token = options.authToken || getAdminAuthToken();
    const headers = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const payload = {
      fileName: compressedFile.name,
      contentType: compressedFile.type || "image/webp",
    };
    if (options.bucket) {
      payload.bucket = options.bucket;
    }

    const signRes = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const signData = await signRes.json().catch(() => ({}));
    if (!signRes.ok || signData.ok === false || !signData.signedUrl) {
      return {
        ok: false,
        error: signData.error || `Signed URL olinmadi (${signRes.status}).`,
      };
    }

    const putRes = await fetch(signData.signedUrl, {
      method: "PUT",
      headers: {
        "Content-Type": compressedFile.type || "image/webp",
      },
      body: compressedFile,
    });

    if (!putRes.ok) {
      return {
        ok: false,
        error: `Storage'ga PUT yuklashda xato (${putRes.status}).`,
      };
    }

    return {
      ok: true,
      url: signData.url,
      path: signData.path,
      bucket: signData.bucket,
    };
  }

  global.BogbonAdmin.uploadService = {
    compressImageForUpload,
    uploadViaSignedUrl,
    uploadProductImage(file, bucket = "product-images", options = {}) {
      return uploadViaSignedUrl("/api/admin/upload-product-image", file, {
        ...options,
        bucket,
      });
    },
    uploadCategoryImage(file, options = {}) {
      return uploadViaSignedUrl("/api/admin/upload-category-image", file, options);
    },
  };
})(window);
