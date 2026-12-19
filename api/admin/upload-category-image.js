// api/admin/upload-category-image.js
// Bogbon Admin — Kategoriya rasmlari uchun Signed Upload URL va o'chirish

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const BUCKET = "category-images";

const ALLOWED_MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function encodeStoragePath(path) {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export default async function handler(req, res) {
  const auth = await verifyAdminRequest(req, {
    requireWrite: true,
    permission: "categories.write",
  });

  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, error: auth.error });
  }

  const supabaseUrl = String(auth.supabaseUrl || "").replace(/\/+$/, "");
  const { serviceRoleKey } = auth;

  // Rasmni Storage'dan o'chirish (DELETE)
  if (req.method === "DELETE") {
    const bodyObj = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const imageUrl = String(req.query?.url || bodyObj?.url || "").trim();
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const idx = imageUrl.indexOf(marker);

    if (idx === -1) {
      return res.status(200).json({ ok: true, skipped: true });
    }

    const objectPath = decodeURIComponent(imageUrl.slice(idx + marker.length));
    const delRes = await fetch(
      `${supabaseUrl}/storage/v1/object/${BUCKET}/${encodeStoragePath(objectPath)}`,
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
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { fileName = "category", contentType = "image/webp" } = body;

    const normalizedMime = String(contentType || "").toLowerCase().trim();
    const ext = ALLOWED_MIME_TO_EXT[normalizedMime];
    if (!ext) {
      return res.status(400).json({
        ok: false,
        error: "Faqat JPG, PNG yoki WebP formatidagi rasmlar qabul qilinadi.",
      });
    }

    const safeSlug =
      String(fileName)
        .toLowerCase()
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "cat";

    const objectPath = `cat-${Date.now()}-${safeSlug}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const signUrl = `${supabaseUrl}/storage/v1/object/upload/sign/${BUCKET}/${encodeStoragePath(
      objectPath
    )}`;

    const signRes = await fetch(signUrl, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ upsert: true }),
    });

    const signData = await signRes.json().catch(() => ({}));
    if (!signRes.ok || !signData.url) {
      return res.status(400).json({
        ok: false,
        error:
          signData.message ||
          signData.error ||
          "Signed URL yaratib bo‘lmadi. 'category-images' bucket mavjudligini tekshiring.",
      });
    }

    const signedUrl = signData.url.startsWith("http")
      ? signData.url
      : `${supabaseUrl}/storage/v1${signData.url.startsWith("/") ? "" : "/"}${signData.url}`;

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${encodeStoragePath(
      objectPath
    )}`;

    await writeAuditLog(auth, {
      action: "upload_category_image_sign_url",
      entityType: "storage",
      entityId: objectPath,
      details: { bucket: BUCKET, mime: normalizedMime },
    });

    return res.status(200).json({
      ok: true,
      signedUrl,
      url: publicUrl,
      path: objectPath,
      bucket: BUCKET,
      data: { url: publicUrl, path: objectPath },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || "Rasmni yuklashda server xatoligi.",
    });
  }
}
