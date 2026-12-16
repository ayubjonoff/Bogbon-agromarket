// api/admin/homepage-builder.js
// Bogbon Admin — Home Page Builder himoyalangan Serverless API

const ALLOWED_COMPONENTS = {
  hero_banner: { maxInstances: 1 },
  agro_services_bar: { maxInstances: 1 },
  categories_grid: { maxInstances: 1 },
  featured_products: { maxInstances: 3 },
  irrigation_promo: { maxInstances: 2 },
  about_agromarket: { maxInstances: 1 },
  contacts_map: { maxInstances: 1 },
  seasonal_promo_banner: { maxInstances: 3 },
};

const ALLOWED_CONTAINER_WIDTHS = new Set(["lg", "xl", "full"]);
const ALLOWED_ALIGNMENTS = new Set(["left", "center", "right"]);
const ALLOWED_CARD_STYLES = new Set(["glass-blue", "clean-white", "soft-emerald", "bordered"]);
const ALLOWED_FONTS = new Set([
  "Inter, system-ui, sans-serif",
  "'Plus Jakarta Sans', Inter, sans-serif",
  "system-ui, -apple-system, sans-serif",
]);

const ALLOWED_IMAGE_MIMES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/avif": "avif",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

// ============================================================================
// MUHIT O‘ZGARUVCHILARI VA SUPABASE REST YORDAMCHILARI
// ============================================================================

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
  return { url, anonKey, serviceKey };
}

async function sbRest(path, { method = "GET", body, prefer, query = "" } = {}) {
  const { url, serviceKey } = getSupabaseEnv();
  const fullUrl = `${url}/rest/v1/${path}${query ? `?${query}` : ""}`;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };
  if (prefer) {
    headers.Prefer = prefer;
  }

  const res = await fetch(fullUrl, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = text;
  }

  if (!res.ok) {
    const msg = (data && (data.message || data.error || data.hint)) || `Supabase REST xatosi (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.details = data;
    throw err;
  }

  return data;
}

// ============================================================================
// ADMIN AUTENTIFIKATSIYA VA RUXSAT TEKSHIRUVI
// ============================================================================

async function verifyAdminRequest(req) {
  const { url, anonKey, serviceKey } = getSupabaseEnv();
  if (!url || !serviceKey) {
    return {
      ok: false,
      status: 500,
      code: "SERVER_CONFIG_ERROR",
      error: "Supabase server muhit o‘zgaruvchilari (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) sozlanmagan.",
    };
  }

  const authHeader = req.headers.authorization || req.headers.Authorization || "";
  const match = String(authHeader).match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      code: "AUTH_REQUIRED",
      error: "Administrator sessiyasi topilmadi. Tizimga qayta kiring.",
    };
  }

  const authRes = await fetch(`${url}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: anonKey || serviceKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!authRes.ok) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_SESSION",
      error: "Sessiya muddati tugagan yoki yaroqsiz. Qayta kiring.",
    };
  }

  const user = await authRes.json();
  if (!user || !user.id) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_USER",
      error: "Foydalanuvchi aniqlanmadi.",
    };
  }

  // 1) JWT metadata orqali tekshirish
  const appRole = String(user.app_metadata?.role || "").toLowerCase();
  const userRole = String(user.user_metadata?.role || "").toLowerCase();
  let isAdmin = ["admin", "superadmin"].includes(appRole) || ["admin", "superadmin"].includes(userRole);

  // 2) profiles jadvalidan tekshirish
  if (!isAdmin) {
    try {
      const rows = await sbRest("profiles", {
        query: `id=eq.${encodeURIComponent(user.id)}&select=id,role,is_admin&limit=1`,
      });
      if (Array.isArray(rows) && rows[0]) {
        const pRole = String(rows[0].role || "").toLowerCase();
        if (["admin", "superadmin"].includes(pRole) || rows[0].is_admin === true) {
          isAdmin = true;
        }
      }
    } catch (_) {
      // profiles ustunlari farq qilsa, role ustuni bilan qayta urinib ko‘ramiz
      try {
        const rows = await sbRest("profiles", {
          query: `id=eq.${encodeURIComponent(user.id)}&select=id,role&limit=1`,
        });
        if (Array.isArray(rows) && rows[0]) {
          const pRole = String(rows[0].role || "").toLowerCase();
          if (["admin", "superadmin"].includes(pRole)) {
            isAdmin = true;
          }
        }
      } catch (__) {}
    }
  }

  // 3) Ixtiyoriy ADMIN_EMAILS ro‘yxati bo‘yicha zaxira tekshiruvi
  if (!isAdmin && process.env.ADMIN_EMAILS && user.email) {
    const allowedEmails = process.env.ADMIN_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    if (allowedEmails.includes(String(user.email).toLowerCase())) {
      isAdmin = true;
    }
  }

  if (!isAdmin) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      error: "Sizda Home Page Builder modulidan foydalanish uchun administrator huquqi yo‘q.",
    };
  }

  return { ok: true, user };
}

// ============================================================================
// SERVER TOMONIDAGI XAVFSIZ SANITARIZATSIYA (XSS / URL / WHITELIST)
// ============================================================================

function sanitizePlainText(val, maxLen = 1200) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .slice(0, maxLen);
}

function sanitizeUrl(raw, fallback = "#") {
  const val = String(raw ?? "").trim();
  if (!val) return fallback;
  if (val.startsWith("#") || (val.startsWith("/") && !val.startsWith("//"))) {
    return val.replace(/[<>"'`\s]/g, "").slice(0, 500) || fallback;
  }
  if (/^(https:\/\/|tel:|mailto:)/i.test(val)) {
    return val.replace(/[<>"'`]/g, "").slice(0, 500);
  }
  return fallback;
}

function sanitizeImageUrl(raw) {
  const val = String(raw ?? "").trim();
  if (!val) return "";
  if (val.startsWith("/") && !val.startsWith("//")) {
    return val.replace(/[<>"'`\s]/g, "").slice(0, 600);
  }
  if (/^https:\/\//i.test(val)) {
    return val.replace(/[<>"'`]/g, "").slice(0, 600);
  }
  return "";
}

function sanitizeHexColor(raw, fallback = "#FFFFFF") {
  const val = String(raw ?? "").trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val)) {
    return val.toUpperCase();
  }
  return fallback;
}

function clampInt(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.round(n), min), max);
}

function sanitizeI18n(raw, maxLen = 1200) {
  if (typeof raw === "string") {
    const clean = sanitizePlainText(raw, maxLen);
    return { uz: clean, ru: clean, en: clean };
  }
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    uz: sanitizePlainText(src.uz, maxLen),
    ru: sanitizePlainText(src.ru, maxLen),
    en: sanitizePlainText(src.en, maxLen),
  };
}

function sanitizeContentTree(obj, depth = 0) {
  if (depth > 5) return null;
  if (obj === null || obj === undefined) return "";
  if (typeof obj === "boolean") return obj;
  if (typeof obj === "number") return Number.isFinite(obj) ? obj : 0;
  if (typeof obj === "string") return sanitizePlainText(obj, 1200);

  if (Array.isArray(obj)) {
    return obj.slice(0, 30).map((item) => sanitizeContentTree(item, depth + 1));
  }

  if (typeof obj === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(obj)) {
      const safeKey = sanitizePlainText(k, 64).replace(/[^a-zA-Z0-9_]/g, "");
      if (!safeKey) continue;

      if (/url$/i.test(safeKey)) {
        if (/image/i.test(safeKey)) {
          clean[safeKey] = sanitizeImageUrl(v);
        } else {
          clean[safeKey] = sanitizeUrl(v, "#");
        }
      } else if (safeKey === "uz" || safeKey === "ru" || safeKey === "en") {
        clean[safeKey] = sanitizePlainText(v, 1200);
      } else {
        clean[safeKey] = sanitizeContentTree(v, depth + 1);
      }
    }
    return clean;
  }

  return "";
}

function sanitizeSections(rawSections) {
  if (!Array.isArray(rawSections)) return [];
  const counts = {};
  const result = [];

  for (const raw of rawSections) {
    if (!raw || typeof raw !== "object") continue;
    const type = String(raw.type || "").trim();
    const rule = ALLOWED_COMPONENTS[type];
    if (!rule) continue; // Whitelistdan tashqaridagi bo‘lim rad etiladi

    const count = counts[type] || 0;
    if (count >= rule.maxInstances) continue;
    counts[type] = count + 1;

    const rawId = String(raw.id || "")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 64);
    const id = rawId || `sec_${type}_${Date.now().toString(36)}_${count + 1}`;

    const d = raw.design && typeof raw.design === "object" ? raw.design : {};
    const design = {
      backgroundColor: sanitizeHexColor(d.backgroundColor, "#FFFFFF"),
      textColor: sanitizeHexColor(d.textColor, "#0F172A"),
      accentColor: sanitizeHexColor(d.accentColor, "#15803D"),
      paddingTop: clampInt(d.paddingTop, 0, 140, 48),
      paddingBottom: clampInt(d.paddingBottom, 0, 140, 48),
      containerWidth: ALLOWED_CONTAINER_WIDTHS.has(d.containerWidth) ? d.containerWidth : "xl",
      alignment: ALLOWED_ALIGNMENTS.has(d.alignment) ? d.alignment : "left",
      cardStyle: ALLOWED_CARD_STYLES.has(d.cardStyle) ? d.cardStyle : "clean-white",
    };

    result.push({
      id,
      type,
      visible: raw.visible !== false,
      locked: Boolean(raw.locked),
      content: sanitizeContentTree(raw.content || {}),
      design,
    });
  }

  return result;
}

function sanitizeTheme(rawTheme) {
  const t = rawTheme && typeof rawTheme === "object" ? rawTheme : {};
  return {
    palette: sanitizePlainText(t.palette || "light-blue-glass", 40) || "light-blue-glass",
    primaryColor: sanitizeHexColor(t.primaryColor, "#15803D"),
    secondaryColor: sanitizeHexColor(t.secondaryColor, "#0284C7"),
    surfaceColor: sanitizeHexColor(t.surfaceColor, "#FFFFFF"),
    borderRadius: clampInt(t.borderRadius, 0, 32, 16),
    fontFamily: ALLOWED_FONTS.has(t.fontFamily) ? t.fontFamily : "Inter, system-ui, sans-serif",
  };
}

function computeDiffState(draftRow, publishedRow) {
  if (!draftRow || !publishedRow) return false;
  const dSig = JSON.stringify({
    sections: draftRow.sections || [],
    theme_settings: draftRow.theme_settings || {},
  });
  const pSig = JSON.stringify({
    sections: publishedRow.sections || [],
    theme_settings: publishedRow.theme_settings || {},
  });
  return dSig !== pSig;
}

async function writeAuditLog(user, action, details) {
  try {
    await sbRest("audit_logs", {
      method: "POST",
      prefer: "return=minimal",
      body: {
        user_id: user.id,
        actor_email: user.email || null,
        action: `homepage_builder:${action}`,
        entity_type: "homepage_layouts",
        details: details || {},
      },
    });
  } catch (_) {
    // audit_logs jadvali yoki ustunlari farq qilsa asosiy jarayonni to‘xtatmaydi
  }
}

// ============================================================================
// BOSH REJA: BAZADA DRAFT / PUBLISHED BO‘LMASA STANDART QATORLARNI YARATISH
// ============================================================================

async function ensureLayoutsExist() {
  const rows = await sbRest("homepage_layouts", {
    query: "select=*&order=environment.asc",
  });

  let draft = rows.find((r) => r.environment === "draft") || null;
  let published = rows.find((r) => r.environment === "published") || null;

  if (!published) {
    const insertedPub = await sbRest("homepage_layouts", {
      method: "POST",
      prefer: "return=representation",
      body: {
        environment: "published",
        sections: draft ? draft.sections : [],
        theme_settings: draft ? draft.theme_settings : sanitizeTheme({}),
        version_number: 1,
        published_at: new Date().toISOString(),
      },
    });
    published = Array.isArray(insertedPub) ? insertedPub[0] : insertedPub;
  }

  if (!draft) {
    const insertedDraft = await sbRest("homepage_layouts", {
      method: "POST",
      prefer: "return=representation",
      body: {
        environment: "draft",
        sections: published.sections || [],
        theme_settings: published.theme_settings || sanitizeTheme({}),
        version_number: published.version_number || 1,
        published_at: published.published_at || null,
      },
    });
    draft = Array.isArray(insertedDraft) ? insertedDraft[0] : insertedDraft;
  }

  return { draft, published };
}

// ============================================================================
// ASOSIY HANDLER
// ============================================================================

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");

  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }

  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({
      ok: false,
      code: auth.code,
      error: auth.error,
    });
  }

  const adminUser = auth.user;

  try {
    // ------------------------------------------------------------------------
    // GET SO‘ROVLARI: init | media_list
    // ------------------------------------------------------------------------
    if (req.method === "GET") {
      const action = String(req.query?.action || "init");

      if (action === "media_list") {
        const folder = sanitizePlainText(req.query?.folder || "", 40);
        const q = sanitizePlainText(req.query?.q || "", 80);
        const filters = ["select=*", "order=created_at.desc", "limit=100"];
        if (folder && folder !== "all") {
          filters.push(`folder=eq.${encodeURIComponent(folder)}`);
        }
        if (q) {
          filters.push(`file_name=ilike.*${encodeURIComponent(q)}*`);
        }
        const media = await sbRest("homepage_media", { query: filters.join("&") });
        return res.status(200).json({ ok: true, data: { media: media || [] } });
      }

      // action === "init"
      const { draft, published } = await ensureLayoutsExist();

      const [versions, media, catalogProducts] = await Promise.all([
        sbRest("homepage_versions", {
          query: "select=id,version_number,status,note,created_by,created_at&order=created_at.desc&limit=25",
        }).catch(() => []),
        sbRest("homepage_media", {
          query: "select=*&order=created_at.desc&limit=60",
        }).catch(() => []),
        sbRest("products", {
          query: "select=id,name,sku,category,price,unit,image_url,stock_quantity,is_active&order=name.asc&limit=250",
        }).catch(() => []),
      ]);

      const activeProducts = (Array.isArray(catalogProducts) ? catalogProducts : []).filter(
        (p) => p.is_active !== false
      );

      const categoryMap = new Map();
      for (const p of activeProducts) {
        const cat = String(p.category || "Boshqa").trim();
        categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
      }
      const categories = Array.from(categoryMap.entries()).map(([name, count]) => ({
        name,
        count,
      }));

      return res.status(200).json({
        ok: true,
        data: {
          draft,
          published,
          hasUnpublishedChanges: computeDiffState(draft, published),
          versions: versions || [],
          media: media || [],
          catalog: {
            products: activeProducts,
            categories,
          },
          admin: {
            id: adminUser.id,
            email: adminUser.email || "",
          },
        },
      });
    }

    // ------------------------------------------------------------------------
    // POST SO‘ROVLARI
    // ------------------------------------------------------------------------
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const action = String(body.action || "").trim();

      // 1) SAVE DRAFT
      if (action === "save_draft") {
        const { published } = await ensureLayoutsExist();
        const cleanSections = sanitizeSections(body.sections);
        const cleanTheme = sanitizeTheme(body.theme_settings);

        const updatedRows = await sbRest("homepage_layouts", {
          method: "PATCH",
          prefer: "return=representation",
          query: "environment=eq.draft",
          body: {
            sections: cleanSections,
            theme_settings: cleanTheme,
            updated_by: adminUser.id,
          },
        });
        const draft = Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;

        if (body.createSnapshot) {
          await sbRest("homepage_versions", {
            method: "POST",
            prefer: "return=minimal",
            body: {
              version_number: draft.version_number || 1,
              status: "draft_snapshot",
              sections_snapshot: cleanSections,
              theme_snapshot: cleanTheme,
              note: sanitizePlainText(body.note || "Qoralama nusxasi", 240),
              created_by: adminUser.id,
            },
          });
        }

        return res.status(200).json({
          ok: true,
          data: {
            draft,
            published,
            hasUnpublishedChanges: computeDiffState(draft, published),
          },
        });
      }

      // 2) PUBLISH (TASDIQLASH VA OMMAAVIY SAYTGA CHIQARISH)
      if (action === "publish") {
        const { draft: currentDraft, published: currentPub } = await ensureLayoutsExist();

        const sectionsToPublish = Array.isArray(body.sections)
          ? sanitizeSections(body.sections)
          : sanitizeSections(currentDraft.sections);

        const themeToPublish = body.theme_settings
          ? sanitizeTheme(body.theme_settings)
          : sanitizeTheme(currentDraft.theme_settings);

        if (sectionsToPublish.length === 0) {
          return res.status(400).json({
            ok: false,
            error: "Kamida bitta faol bo‘lim bo‘lishi shart. Bo‘sh sahifani nashr qilib bo‘lmaydi.",
          });
        }

        const nextVersion = Number(currentPub?.version_number || 0) + 1;
        const nowIso = new Date().toISOString();
        const releaseNote = sanitizePlainText(
          body.note || `Versiya #${nextVersion} nashr qilindi`,
          280
        );

        const [pubUpdated, draftUpdated] = await Promise.all([
          sbRest("homepage_layouts", {
            method: "PATCH",
            prefer: "return=representation",
            query: "environment=eq.published",
            body: {
              sections: sectionsToPublish,
              theme_settings: themeToPublish,
              version_number: nextVersion,
              updated_by: adminUser.id,
              published_at: nowIso,
            },
          }),
          sbRest("homepage_layouts", {
            method: "PATCH",
            prefer: "return=representation",
            query: "environment=eq.draft",
            body: {
              sections: sectionsToPublish,
              theme_settings: themeToPublish,
              version_number: nextVersion,
              updated_by: adminUser.id,
              published_at: nowIso,
            },
          }),
        ]);

        const published = Array.isArray(pubUpdated) ? pubUpdated[0] : pubUpdated;
        const draft = Array.isArray(draftUpdated) ? draftUpdated[0] : draftUpdated;

        await sbRest("homepage_versions", {
          method: "POST",
          prefer: "return=minimal",
          body: {
            version_number: nextVersion,
            status: "published_release",
            sections_snapshot: sectionsToPublish,
            theme_snapshot: themeToPublish,
            note: releaseNote,
            created_by: adminUser.id,
          },
        });

        await writeAuditLog(adminUser, "publish", {
          version_number: nextVersion,
          sections_count: sectionsToPublish.length,
          note: releaseNote,
        });

        const versions = await sbRest("homepage_versions", {
          query: "select=id,version_number,status,note,created_by,created_at&order=created_at.desc&limit=25",
        }).catch(() => []);

        return res.status(200).json({
          ok: true,
          data: {
            draft,
            published,
            hasUnpublishedChanges: false,
            versions: versions || [],
          },
        });
      }

      // 3) DISCARD DRAFT (QORALAMANI BEKOR QILIB PUBLISHED HOLATGA QAYTARISH)
      if (action === "discard_draft") {
        const { published } = await ensureLayoutsExist();
        const updatedDraftRows = await sbRest("homepage_layouts", {
          method: "PATCH",
          prefer: "return=representation",
          query: "environment=eq.draft",
          body: {
            sections: published.sections || [],
            theme_settings: published.theme_settings || sanitizeTheme({}),
            version_number: published.version_number || 1,
            updated_by: adminUser.id,
          },
        });
        const draft = Array.isArray(updatedDraftRows) ? updatedDraftRows[0] : updatedDraftRows;

        return res.status(200).json({
          ok: true,
          data: {
            draft,
            published,
            hasUnpublishedChanges: false,
          },
        });
      }

      // 4) ROLLBACK (OLDINGI VERSIYANI QORALAMAGA TIKLASH)
      if (action === "rollback") {
        const versionId = sanitizePlainText(body.versionId || "", 64);
        if (!versionId) {
          return res.status(400).json({ ok: false, error: "Tiklanadigan versiya ID si ko‘rsatilmagan." });
        }

        const foundVersions = await sbRest("homepage_versions", {
          query: `id=eq.${encodeURIComponent(versionId)}&limit=1`,
        });
        const target = Array.isArray(foundVersions) ? foundVersions[0] : null;
        if (!target) {
          return res.status(404).json({ ok: false, error: "Tanlangan versiya topilmadi." });
        }

        const { draft: currentDraft, published } = await ensureLayoutsExist();

        // Joriy qoralamani zaxira nusxa sifatida saqlab qo‘yamiz
        await sbRest("homepage_versions", {
          method: "POST",
          prefer: "return=minimal",
          body: {
            version_number: currentDraft.version_number || 1,
            status: "rollback_backup",
            sections_snapshot: currentDraft.sections || [],
            theme_snapshot: currentDraft.theme_settings || {},
            note: `Versiya #${target.version_number} ga qaytishdan oldingi zaxira`,
            created_by: adminUser.id,
          },
        });

        const restoredSections = sanitizeSections(target.sections_snapshot);
        const restoredTheme = sanitizeTheme(target.theme_snapshot);

        const updatedDraftRows = await sbRest("homepage_layouts", {
          method: "PATCH",
          prefer: "return=representation",
          query: "environment=eq.draft",
          body: {
            sections: restoredSections,
            theme_settings: restoredTheme,
            updated_by: adminUser.id,
          },
        });
        const draft = Array.isArray(updatedDraftRows) ? updatedDraftRows[0] : updatedDraftRows;

        await writeAuditLog(adminUser, "rollback", {
          restored_version_id: target.id,
          restored_version_number: target.version_number,
        });

        const versions = await sbRest("homepage_versions", {
          query: "select=id,version_number,status,note,created_by,created_at&order=created_at.desc&limit=25",
        }).catch(() => []);

        return res.status(200).json({
          ok: true,
          data: {
            draft,
            published,
            hasUnpublishedChanges: computeDiffState(draft, published),
            versions: versions || [],
          },
        });
      }

      // 5) MEDIA UPLOAD (BASE64 -> SUPABASE STORAGE 'homepage-media')
      if (action === "media_upload") {
        const mimeType = String(body.mimeType || "").toLowerCase().trim();
        const ext = ALLOWED_IMAGE_MIMES[mimeType];
        if (!ext) {
          return res.status(400).json({
            ok: false,
            error: "Faqat JPEG, PNG, WebP, SVG yoki AVIF rasmlarga ruxsat etiladi.",
          });
        }

        const rawBase64 = String(body.base64Data || "").replace(/^data:[^;]+;base64,/, "");
        if (!rawBase64) {
          return res.status(400).json({ ok: false, error: "Rasm ma'lumoti bo‘sh." });
        }

        const buffer = Buffer.from(rawBase64, "base64");
        if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
          return res.status(400).json({
            ok: false,
            error: "Rasm hajmi 5 MB dan oshmasligi kerak.",
          });
        }

        const folder =
          sanitizePlainText(body.folder || "general", 32)
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "") || "general";

        const originalName = sanitizePlainText(body.fileName || `image.${ext}`, 120);
        const safeSlug = originalName
          .replace(/\.[^.]+$/, "")
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 48) || "media";

        const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const storagePath = `${folder}/${safeSlug}_${uniqueSuffix}.${ext}`;

        const { url, serviceKey } = getSupabaseEnv();
        const uploadRes = await fetch(
          `${url}/storage/v1/object/homepage-media/${storagePath}`,
          {
            method: "POST",
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
              "Content-Type": mimeType,
              "x-upsert": "false",
            },
            body: buffer,
          }
        );

        if (!uploadRes.ok) {
          const errText = await uploadRes.text().catch(() => "");
          return res.status(502).json({
            ok: false,
            error: `Storage ga yuklashda xatolik: ${errText || uploadRes.status}`,
          });
        }

        const publicUrl = `${url}/storage/v1/object/public/homepage-media/${storagePath}`;
        const altText = sanitizeI18n(body.altText || { uz: safeSlug, ru: safeSlug, en: safeSlug }, 200);

        const insertedMedia = await sbRest("homepage_media", {
          method: "POST",
          prefer: "return=representation",
          body: {
            file_name: originalName,
            storage_path: storagePath,
            public_url: publicUrl,
            mime_type: mimeType,
            size_bytes: buffer.length,
            alt_text: altText,
            folder,
            uploaded_by: adminUser.id,
          },
        });

        const item = Array.isArray(insertedMedia) ? insertedMedia[0] : insertedMedia;
        return res.status(200).json({ ok: true, data: { item } });
      }

      // 6) MEDIA UPDATE (ALT MATN YOKI PAPKANI TAHRIRLASH)
      if (action === "media_update") {
        const mediaId = sanitizePlainText(body.id || "", 64);
        if (!mediaId) {
          return res.status(400).json({ ok: false, error: "Media ID ko‘rsatilmagan." });
        }

        const patch = {};
        if (body.altText !== undefined) {
          patch.alt_text = sanitizeI18n(body.altText, 200);
        }
        if (body.folder !== undefined) {
          patch.folder =
            sanitizePlainText(body.folder, 32)
              .toLowerCase()
              .replace(/[^a-z0-9_-]/g, "") || "general";
        }

        const updated = await sbRest("homepage_media", {
          method: "PATCH",
          prefer: "return=representation",
          query: `id=eq.${encodeURIComponent(mediaId)}`,
          body: patch,
        });

        return res.status(200).json({
          ok: true,
          data: { item: Array.isArray(updated) ? updated[0] : updated },
        });
      }

      // 7) MEDIA DELETE
      if (action === "media_delete") {
        const mediaId = sanitizePlainText(body.id || "", 64);
        if (!mediaId) {
          return res.status(400).json({ ok: false, error: "Media ID ko‘rsatilmagan." });
        }

        const found = await sbRest("homepage_media", {
          query: `id=eq.${encodeURIComponent(mediaId)}&limit=1`,
        });
        const target = Array.isArray(found) ? found[0] : null;
        if (!target) {
          return res.status(404).json({ ok: false, error: "Media fayl topilmadi." });
        }

        const { url, serviceKey } = getSupabaseEnv();
        await fetch(
          `${url}/storage/v1/object/homepage-media/${target.storage_path}`,
          {
            method: "DELETE",
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
            },
          }
        ).catch(() => null);

        await sbRest("homepage_media", {
          method: "DELETE",
          query: `id=eq.${encodeURIComponent(mediaId)}`,
        });

        return res.status(200).json({ ok: true, data: { deletedId: mediaId } });
      }

      return res.status(400).json({
        ok: false,
        error: `Noma'lum amal: ${action}`,
      });
    }

    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  } catch (err) {
    return res.status(err.status || 500).json({
      ok: false,
      error: err.message || "Serverda kutilmagan xatolik yuz berdi.",
    });
  }
}
