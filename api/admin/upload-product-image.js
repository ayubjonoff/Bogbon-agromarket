// api/admin/upload-product-image.js
// Bogbon Agromarket — Rasm formatlari (JPG, PNG, WebP) va 5 MB cheklovini serverda tekshirish

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function detectRealImageFormat(buffer) {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: "image/png", ext: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }

  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Faqat POST so‘roviga ruxsat etiladi." });
  }

  const auth = await verifyAdminRequest(req, { requireWrite: true });
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error, code: auth.code });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { fileName = "product", base64Data = "" } = body;

    if (!base64Data || typeof base64Data !== "string") {
      return res.status(400).json({ error: "Rasm fayli yuborilmadi." });
    }

    const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    if (cleanBase64.length > 7200000) {
      return res.status(400).json({ error: "Rasm hajmi 5 MB limitidan katta." });
    }

    const buffer = Buffer.from(cleanBase64, "base64");
    if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
      return res.status(400).json({ error: "Rasm hajmi 5 MB dan oshmasligi kerak." });
    }

    const detected = detectRealImageFormat(buffer);
    if (!detected) {
      return res.status(400).json({
        error: "Fayl imzosi tasdiqlanmadi: faqat haqiqiy JPG, PNG yoki WebP rasmlarga ruxsat etiladi.",
      });
    }

    const safeSlug =
      String(fileName)
        .toLowerCase()
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "item";

    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const objectPath = `catalog/${Date.now()}-${safeSlug}-${randomSuffix}.${detected.ext}`;
    const bucket = "product-images";

    const uploadRes = await fetch(
      `${auth.supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: "POST",
        headers: {
          apikey: auth.serviceRoleKey,
          Authorization: `Bearer ${auth.serviceRoleKey}`,
          "Content-Type": detected.mimeType,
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
      });
    }

    const publicUrl = `${auth.supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;

    await writeAuditLog(auth, {
      action: "product.image_upload",
      entityType: "storage",
      entityId: objectPath,
      details: { mimeType: detected.mimeType, bytes: buffer.length },
    });

    return res.status(200).json({ url: publicUrl, path: objectPath });
  } catch (_) {
    return res.status(500).json({ error: "Rasm yuklashda server xatoligi yuz berdi." });
  }
}
