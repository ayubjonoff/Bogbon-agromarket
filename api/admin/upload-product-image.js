// api/admin/upload-product-image.js
// Bog'bon Agromarket — 413 xatosini oldini olish uchun Signed Upload URL berish

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const ALLOWED_BUCKETS = new Set([
  "product-images",
  "pvc",
  "irrigetion system",
  "yomgirlatib sugorish",
]);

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
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Faqat POST so‘roviga ruxsat etiladi." });
  }

  const auth = await verifyAdminRequest(req, { requireWrite: true });
  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, error: auth.error, code: auth.code });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const {
      fileName = "product",
      contentType = "image/webp",
      bucket = "product-images",
    } = body;

    const normalizedMime = String(contentType || "").toLowerCase().trim();
    const ext = ALLOWED_MIME_TO_EXT[normalizedMime];
    if (!ext) {
      return res.status(400).json({
        ok: false,
        error: "Faqat JPG, PNG yoki WebP formatdagi rasmlarga ruxsat etiladi.",
      });
    }

    const targetBucket = ALLOWED_BUCKETS.has(bucket) ? bucket : "product-images";
    const supabaseUrl = String(auth.supabaseUrl || "").replace(/\/+$/, "");

    const safeSlug =
      String(fileName)
        .toLowerCase()
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "item";

    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const objectPath = `catalog/${Date.now()}-${safeSlug}-${randomSuffix}.${ext}`;

    const signEndpoint = `${supabaseUrl}/storage/v1/object/upload/sign/${encodeURIComponent(
      targetBucket
    )}/${encodeStoragePath(objectPath)}`;

    const signRes = await fetch(signEndpoint, {
      method: "POST",
      headers: {
        apikey: auth.serviceRoleKey,
        Authorization: `Bearer ${auth.serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ upsert: false }),
    });

    const signData = await signRes.json().catch(() => ({}));
    if (!signRes.ok || !signData.url) {
      return res.status(400).json({
        ok: false,
        error:
          signData.message ||
          signData.error ||
          `Signed URL yaratib bo‘lmadi. '${targetBucket}' bucket mavjudligini tekshiring.`,
      });
    }

    const signedUrl = signData.url.startsWith("http")
      ? signData.url
      : `${supabaseUrl}/storage/v1${signData.url.startsWith("/") ? "" : "/"}${signData.url}`;

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(
      targetBucket
    )}/${encodeStoragePath(objectPath)}`;

    await writeAuditLog(auth, {
      action: "product.image_sign_url",
      entityType: "storage",
      entityId: `${targetBucket}/${objectPath}`,
      details: { mimeType: normalizedMime, bucket: targetBucket },
    });

    return res.status(200).json({
      ok: true,
      signedUrl,
      url: publicUrl,
      path: objectPath,
      bucket: targetBucket,
      data: { url: publicUrl, path: objectPath, bucket: targetBucket },
    });
  } catch (_) {
    return res.status(500).json({ ok: false, error: "Upload URL yaratishda server xatoligi yuz berdi." });
  }
}
