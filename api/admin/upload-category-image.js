// api/admin/upload-category-image.js
// Bogbon Admin — Kategoriya rasmlarini Supabase Storage (category-images) ga yuklash va o'chirish

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const BUCKET = "category-images";
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { ext: "png", mime: "image/png" };
  }
  // WebP: RIFF .... WEBP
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
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export default async function handler(req, res) {
  const auth = await verifyAdminRequest(req, {
    requireWrite: true,
    permission: "categories.write",
  });

  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, error: auth.error });
  }

  const { supabaseUrl, serviceRoleKey } = auth;

  // Rasmni Storage'dan o'chirish (DELETE)
  if (req.method === "DELETE") {
    const imageUrl = String(req.query?.url || req.body?.url || "").trim();
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const idx = imageUrl.indexOf(marker);

    if (idx === -1) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const objectPath = decodeURIComponent(imageUrl.slice(idx + marker.length));
    const delRes = await fetch(
      `${supabaseUrl}/storage/v1/object/${BUCKET}/${objectPath}`,
      {
        method: "DELETE",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );

    if (!delRes.ok) {
      return res.status(400).json({ ok: false, error: "Storage faylini o‘chirishda xatolik." });
    }

    await writeAuditLog(auth, {
      action: "delete_category_image",
      entityType: "storage",
      entityId: objectPath,
      details: { bucket: BUCKET },
    });

    return res.status(200).json({ ok: true, deleted: true });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Faqat POST yoki DELETE so‘rovi qabul qilinadi." });
  }

  try {
    const body = req.body || {};
    const base64Raw = String(body.base64 || body.data || "").replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
    if (!base64Raw) {
      return res.status(400).json({ ok: false, error: "Rasm ma'lumoti yuborilmadi." });
    }

    const buffer = Buffer.from(base64Raw, "base64");
    if (buffer.length === 0) {
      return res.status(400).json({ ok: false, error: "Fayl bo‘sh." });
    }
    if (buffer.length > MAX_BYTES) {
      return res.status(400).json({ ok: false, error: "Rasm hajmi 5 MB dan oshmasligi kerak." });
    }

    const detected = detectImageType(buffer);
    if (!detected) {
      return res.status(400).json({
        ok: false,
        error: "Faqat JPG, PNG yoki WebP formatidagi haqiqiy rasmlar qabul qilinadi.",
      });
    }

    const fileName = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${detected.ext}`;
    const uploadUrl = `${supabaseUrl}/storage/v1/object/${BUCKET}/${fileName}`;

    const upRes = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": detected.mime,
        "x-upsert": "true",
      },
      body: buffer,
    });

    if (!upRes.ok) {
      const errText = await upRes.text();
      return res.status(400).json({
        ok: false,
        error: `Storage yuklash xatosi: ${errText || upRes.statusText}`,
      });
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${fileName}`;

    await writeAuditLog(auth, {
      action: "upload_category_image",
      entityType: "storage",
      entityId: fileName,
      details: { bucket: BUCKET, size: buffer.length, mime: detected.mime },
    });

    return res.status(200).json({
      ok: true,
      url: publicUrl,
      data: { url: publicUrl, path: fileName },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || "Rasmni yuklashda server xatoligi.",
    });
  }
}
