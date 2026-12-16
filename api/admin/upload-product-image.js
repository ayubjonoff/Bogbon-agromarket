// api/admin/upload-product-image.js
// Bogbon Agromarket — Mahsulot rasmlarini Supabase Storage (product-images) ga yuklash

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const ALLOWED_MIME_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Faqat POST so‘roviga ruxsat etiladi." });
  }

  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error, code: auth.code });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { fileName = "product", mimeType = "", base64Data = "" } = body;

    const ext = ALLOWED_MIME_TYPES[mimeType];
    if (!ext) {
      return res.status(400).json({
        error: "Faqat JPG, PNG yoki WebP formatidagi rasmlarga ruxsat etiladi.",
        code: "INVALID_MIME",
      });
    }

    if (!base64Data || typeof base64Data !== "string") {
      return res.status(400).json({ error: "Rasm fayli yuborilmadi.", code: "EMPTY_FILE" });
    }

    const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");

    if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
      return res.status(400).json({
        error: "Rasm hajmi 5 MB dan oshmasligi kerak.",
        code: "FILE_TOO_LARGE",
      });
    }

    // Xavfsiz fayl nomi yaratish
    const safeSlug = String(fileName)
      .toLowerCase()
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "item";

    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const objectPath = `catalog/${Date.now()}-${safeSlug}-${randomSuffix}.${ext}`;
    const bucket = "product-images";

    const uploadRes = await fetch(
      `${auth.supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: "POST",
        headers: {
          apikey: auth.serviceRoleKey,
          Authorization: `Bearer ${auth.serviceRoleKey}`,
          "Content-Type": mimeType,
          "x-upsert": "false",
        },
        body: buffer,
      }
    );

    if (!uploadRes.ok) {
      const errJson = await uploadRes.json().catch(() => ({}));
      return res.status(400).json({
        error:
          errJson.message ||
          "Rasmni Supabase Storage'ga yuklab bo‘lmadi. 'product-images' bucket yaratilganini tekshiring.",
        code: "STORAGE_UPLOAD_FAILED",
      });
    }

    const publicUrl = `${auth.supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;

    await writeAuditLog(auth, {
      action: "product.image_upload",
      entityType: "storage",
      entityId: objectPath,
      details: { mimeType, bytes: buffer.length },
    });

    return res.status(200).json({
      url: publicUrl,
      path: objectPath,
    });
  } catch (_) {
    return res.status(500).json({
      error: "Rasm yuklashda server xatoligi yuz berdi.",
      code: "UPLOAD_SERVER_ERROR",
    });
  }
}
