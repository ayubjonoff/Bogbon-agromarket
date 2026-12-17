// lib/admin/settings.js
// Bogbon Admin — Settings moduli server logikasi (ESM, Vercel API limitini ishlatmaydi)

import crypto from "node:crypto";

const BRAND_BUCKET = "brand-assets";
const MAX_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const DEFAULT_PREFS = {
  theme_mode: "system",
  ui_density: "comfortable",
  sidebar_state: "expanded",
  timezone: "Asia/Tashkent",
  time_format: "24h",
  date_format: "DD.MM.YYYY",
  locale: "uz",
};

const DEFAULT_BRAND_COLORS = {
  primary: "#16A34A",
  accent: "#22C55E",
  forest_dark: "#14532D",
};

const DEFAULT_COMPANY = {
  id: 1,
  company_name: "Bog‘bon Agromarket",
  site_name: "Bogbon Admin",
  short_description: "Agromarket boshqaruv markazi",
  logo_light_path: null,
  logo_light_url: null,
  logo_dark_path: null,
  logo_dark_url: null,
  favicon_path: null,
  favicon_url: null,
  brand_colors: { ...DEFAULT_BRAND_COLORS },
};

const ALLOWED_SVG_TAGS = new Set([
  "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
  "defs", "lineargradient", "radialgradient", "stop", "clippath", "mask",
  "title", "desc", "symbol", "use",
]);

const FORBIDDEN_SVG_TAGS = new Set([
  "script", "foreignobject", "iframe", "object", "embed", "style", "link",
  "meta", "base", "form", "input", "button", "audio", "video", "image",
  "feimage", "animate", "animatetransform", "animatemotion", "set", "handler",
]);

const ALLOWED_SVG_ATTRS = new Set([
  "xmlns", "xmlns:xlink", "version", "id", "class", "viewbox", "width", "height",
  "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "fx", "fy",
  "dx", "dy", "d", "points", "fill", "fill-rule", "fill-opacity",
  "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin",
  "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset", "stroke-opacity",
  "opacity", "transform", "gradientunits", "gradienttransform", "spreadmethod",
  "offset", "stop-color", "stop-opacity", "clip-path", "clip-rule", "clippathunits",
  "mask", "maskunits", "maskcontentunits", "preserveaspectratio",
  "href", "xlink:href", "style", "role", "aria-label", "aria-hidden", "focusable", "color",
]);

const SAFE_STYLE_PROPS = new Set([
  "fill", "fill-rule", "fill-opacity", "stroke", "stroke-width",
  "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-opacity",
  "opacity", "stop-color", "stop-opacity", "display", "visibility",
]);

const VALID_PATH_RE = {
  logos: /^logos\/[a-z0-9-]+\.(png|webp|svg)$/i,
  favicons: /^favicons\/[a-z0-9-]+\.(png|webp|svg|ico)$/i,
};

function readJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") return JSON.parse(req.body);
  return req.body;
}

function encodeStoragePath(storagePath) {
  return String(storagePath)
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function getClientIp(req) {
  const xff = req.headers["x-forwarded-for"] || req.headers["X-Forwarded-For"];
  if (typeof xff === "string" && xff.trim()) {
    return xff.split(",")[0].trim().slice(0, 64);
  }
  const realIp = req.headers["x-real-ip"] || req.headers["X-Real-IP"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return null;
}

function buildPublicUrl(supabaseUrl, storagePath) {
  if (!storagePath) return null;
  return `${supabaseUrl}/storage/v1/object/public/${BRAND_BUCKET}/${encodeStoragePath(storagePath)}`;
}

function sanitizePrefsPatch(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  if (["light", "dark", "system"].includes(input.theme_mode)) out.theme_mode = input.theme_mode;
  if (["comfortable", "compact"].includes(input.ui_density)) out.ui_density = input.ui_density;
  if (["expanded", "collapsed"].includes(input.sidebar_state)) out.sidebar_state = input.sidebar_state;
  if (typeof input.timezone === "string" && input.timezone.trim()) {
    out.timezone = input.timezone.trim().slice(0, 64);
  }
  if (["24h", "12h"].includes(input.time_format)) out.time_format = input.time_format;
  if (["DD.MM.YYYY", "YYYY-MM-DD", "MM/DD/YYYY"].includes(input.date_format)) {
    out.date_format = input.date_format;
  }
  if (["uz", "ru", "en"].includes(input.locale)) out.locale = input.locale;
  return out;
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function decodeXmlEntities(str) {
  return String(str || "")
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&#([0-9]+);?/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function hasOnlyLocalUrlRefs(val) {
  const matches = String(val).match(/url\s*\([^)]*\)/gi);
  if (!matches) return true;
  return matches.every((m) => /^url\(\s*['"]?#[a-zA-Z0-9._-]+['"]?\s*\)$/i.test(m));
}

function sanitizeInlineStyle(rawStyle) {
  const parts = [];
  String(rawStyle || "")
    .split(";")
    .forEach((entry) => {
      const idx = entry.indexOf(":");
      if (idx <= 0) return;
      const prop = entry.slice(0, idx).trim().toLowerCase();
      const val = entry.slice(idx + 1).trim();
      if (!SAFE_STYLE_PROPS.has(prop)) return;
      if (/expression\s*\(|javascript:|vbscript:|data:|@import|\\/i.test(val)) return;
      if (!hasOnlyLocalUrlRefs(val)) return;
      parts.push(`${prop}:${val}`);
    });
  return parts.join(";");
}

function sanitizeAndValidateSvg(rawBuffer) {
  let raw = rawBuffer.toString("utf8").replace(/^\uFEFF/, "");
  if (raw.includes("\0")) {
    throw new Error("SVG faylida ruxsat etilmagan belgilar mavjud.");
  }
  if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[|<\?(?!xml\b)/i.test(raw)) {
    throw new Error("Xavfsizlik sababli DOCTYPE, ENTITY yoki CDATA o‘z ichiga olgan SVG rad etildi.");
  }

  raw = raw.replace(/^\s*<\?xml[\s\S]*?\?>/i, "");
  raw = raw.replace(/<!--[\s\S]*?-->/g, "");

  const out = [];
  const stack = [];
  let skipDepth = 0;
  let rootSeen = false;
  let i = 0;

  while (i < raw.length) {
    const lt = raw.indexOf("<", i);
    if (lt === -1) {
      const tail = raw.slice(i);
      if (skipDepth === 0 && stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top === "title" || top === "desc") out.push(escapeXml(tail));
      }
      break;
    }

    if (lt > i && skipDepth === 0 && stack.length > 0) {
      const text = raw.slice(i, lt);
      const top = stack[stack.length - 1];
      if (top === "title" || top === "desc") out.push(escapeXml(text));
    }

    let quote = null;
    let gt = -1;
    for (let j = lt + 1; j < raw.length; j += 1) {
      const ch = raw[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        gt = j;
        break;
      }
    }

    if (gt === -1) {
      throw new Error("SVG XML strukturasi noto‘g‘ri.");
    }

    const token = raw.slice(lt + 1, gt).trim();
    i = gt + 1;

    if (!token) continue;

    if (token.startsWith("/")) {
      const closeName = token.slice(1).trim().toLowerCase();
      if (skipDepth > 0) {
        skipDepth -= 1;
        continue;
      }
      const expected = stack.pop();
      if (!expected || expected !== closeName) {
        throw new Error("SVG teglari muvozanati buzilgan.");
      }
      out.push(`</${closeName}>`);
      continue;
    }

    const selfClosing = token.endsWith("/");
    const body = selfClosing ? token.slice(0, -1).trim() : token;
    const nameMatch = body.match(/^([a-zA-Z][a-zA-Z0-9:_-]*)/);
    if (!nameMatch) {
      throw new Error("SVG teg nomi noto‘g‘ri.");
    }

    const tagName = nameMatch[1].toLowerCase();
    if (FORBIDDEN_SVG_TAGS.has(tagName)) {
      throw new Error(`Xavfsizlik sababli <${tagName}> tegi mavjud SVG rad etildi.`);
    }

    if (!ALLOWED_SVG_TAGS.has(tagName)) {
      if (!selfClosing) skipDepth += 1;
      continue;
    }

    if (skipDepth > 0) {
      if (!selfClosing) skipDepth += 1;
      continue;
    }

    const isRoot = !rootSeen;
    if (isRoot) {
      if (tagName !== "svg") {
        throw new Error("SVG faylining ildiz elementi <svg> bo‘lishi shart.");
      }
      rootSeen = true;
    }

    const attrStr = body.slice(nameMatch[0].length);
    const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    const cleanAttrs = [];
    let hasXmlns = false;
    let match;

    while ((match = attrRe.exec(attrStr)) !== null) {
      const attrName = match[1].toLowerCase();
      const rawVal = match[2] ?? match[3] ?? match[4] ?? "";
      const decoded = decodeXmlEntities(rawVal).trim();

      if (attrName.startsWith("on") || !ALLOWED_SVG_ATTRS.has(attrName)) continue;

      if (attrName === "href" || attrName === "xlink:href") {
        if (!/^#[a-zA-Z0-9._-]+$/.test(decoded)) continue;
      } else if (attrName === "style") {
        const cleanStyle = sanitizeInlineStyle(decoded);
        if (!cleanStyle) continue;
        cleanAttrs.push(`style="${escapeXml(cleanStyle)}"`);
        continue;
      } else {
        if (/javascript:|vbscript:|data:|expression\s*\(/i.test(decoded)) continue;
        if (!hasOnlyLocalUrlRefs(decoded)) continue;
      }

      if (attrName === "xmlns") hasXmlns = true;
      cleanAttrs.push(`${attrName}="${escapeXml(decoded)}"`);
    }

    if (isRoot && !hasXmlns) {
      cleanAttrs.unshift('xmlns="http://www.w3.org/2000/svg"');
    }

    const attrChunk = cleanAttrs.length ? ` ${cleanAttrs.join(" ")}` : "";
    if (selfClosing) {
      out.push(`<${tagName}${attrChunk}/>`);
    } else {
      stack.push(tagName);
      out.push(`<${tagName}${attrChunk}>`);
    }
  }

  if (!rootSeen || stack.length > 0 || skipDepth > 0) {
    throw new Error("SVG fayli to‘liq yoki yaroqli emas.");
  }

  const cleanBuf = Buffer.from(out.join(""), "utf8");
  if (cleanBuf.length === 0 || cleanBuf.length > MAX_ASSET_BYTES) {
    throw new Error("Tozalangan SVG hajmi ruxsat etilgan 2 MB limitdan oshdi.");
  }
  return cleanBuf;
}

function verifyBinaryFormat(buffer, ext, slot) {
  if (ext === "png") {
    const ok =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    if (!ok) throw new Error("Fayl haqiqiy PNG formatida emas.");
    return { buffer, contentType: "image/png" };
  }

  if (ext === "webp") {
    const ok =
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP";
    if (!ok) throw new Error("Fayl haqiqiy WebP formatida emas.");
    return { buffer, contentType: "image/webp" };
  }

  if (ext === "ico") {
    if (slot !== "favicon") {
      throw new Error("ICO formati faqat Favicon uchun ruxsat etiladi.");
    }
    const ok =
      buffer.length >= 4 &&
      buffer[0] === 0x00 &&
      buffer[1] === 0x00 &&
      (buffer[2] === 0x01 || buffer[2] === 0x02) &&
      buffer[3] === 0x00;
    if (!ok) throw new Error("Fayl haqiqiy ICO formatida emas.");
    return { buffer, contentType: "image/x-icon" };
  }

  if (ext === "svg") {
    return { buffer: sanitizeAndValidateSvg(buffer), contentType: "image/svg+xml" };
  }

  throw new Error("Ruxsat etilmagan fayl formati.");
}

async function parseErrorMessage(res, fallback) {
  const data = await res.json().catch(() => null);
  const raw = String(data?.message || data?.error || data?.msg || fallback || "");
  if (/does not exist|relation|not found/i.test(raw)) {
    return "Kerakli jadval bazada topilmadi. SQL migratsiya bajarilganini tekshiring.";
  }
  if (/row-level security|permission denied/i.test(raw)) {
    return "Ruxsat berilmadi (RLS). Faqat vakolatli administrator ushbu amalni bajara oladi.";
  }
  return raw || fallback;
}

export default async function handleSettings(req, res, deps = {}) {
  const { getSupabaseServerConfig, getAdminHeaders } = deps;
  if (
    typeof getSupabaseServerConfig !== "function" ||
    typeof getAdminHeaders !== "function"
  ) {
    return res.status(500).json({
      ok: false,
      error: "Settings handler server konfiguratsiyasi bilan noto‘g‘ri ulangan.",
    });
  }

  const config = getSupabaseServerConfig();
  const supabaseUrl = String(config.supabaseUrl || "").replace(/\/+$/, "");
  const serviceRoleKey = config.serviceRoleKey;
  const anonKey = config.anonKey;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({
      ok: false,
      error: "Serverda Supabase muhit o‘zgaruvchilari sozlanmagan.",
    });
  }

  async function verifyAdmin() {
    const authHeader = String(req.headers.authorization || req.headers.Authorization || "");
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (!token) {
      return { ok: false, status: 401, error: "Avtorizatsiya tokeni topilmadi. Qayta tizimga kiring." };
    }

    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: anonKey || serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!userRes.ok) {
      return { ok: false, status: 401, error: "Sessiya muddati tugagan. Qayta tizimga kiring." };
    }

    const user = await userRes.json().catch(() => null);
    if (!user || !user.id) {
      return { ok: false, status: 401, error: "Foydalanuvchi aniqlanmadi." };
    }

    const adminRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        user.id
      )}&is_active=eq.true&select=id,user_id,role,full_name,email`,
      { headers: getAdminHeaders(serviceRoleKey) }
    );

    const adminRows = adminRes.ok ? await adminRes.json() : [];
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return {
        ok: false,
        status: 403,
        error: "Kirish rad etildi: ushbu hisob faol administrator emas.",
      };
    }

    const admin = adminRows[0];
    const sessionId = crypto.createHash("sha256").update(token).digest("hex").slice(0, 16);

    return {
      ok: true,
      user: { id: user.id, email: user.email || admin.email || "" },
      admin,
      isSuperAdmin: String(admin.role || "").trim().toLowerCase() === "super_admin",
      ipAddress: getClientIp(req),
      sessionId,
    };
  }

  async function fetchPreferences(userId) {
    const prefsRes = await fetch(
      `${supabaseUrl}/rest/v1/user_preferences?user_id=eq.${encodeURIComponent(
        userId
      )}&select=theme_mode,ui_density,sidebar_state,timezone,time_format,date_format,locale&limit=1`,
      { headers: getAdminHeaders(serviceRoleKey) }
    );

    if (!prefsRes.ok) {
      throw new Error(await parseErrorMessage(prefsRes, "user_preferences o‘qilmadi."));
    }
    const rows = await prefsRes.json();
    return Array.isArray(rows) && rows[0] ? { ...DEFAULT_PREFS, ...rows[0] } : { ...DEFAULT_PREFS };
  }

  async function fetchCompanySettings() {
    const companyRes = await fetch(
      `${supabaseUrl}/rest/v1/company_settings?id=eq.1&select=id,company_name,site_name,short_description,logo_light_path,logo_light_url,logo_dark_path,logo_dark_url,favicon_path,favicon_url,brand_colors&limit=1`,
      { headers: getAdminHeaders(serviceRoleKey) }
    );

    if (!companyRes.ok) {
      throw new Error(await parseErrorMessage(companyRes, "company_settings o‘qilmadi."));
    }
    const rows = await companyRes.json();
    if (!Array.isArray(rows) || !rows[0]) return { ...DEFAULT_COMPANY };
    return {
      ...DEFAULT_COMPANY,
      ...rows[0],
      brand_colors: {
        ...DEFAULT_BRAND_COLORS,
        ...(rows[0].brand_colors && typeof rows[0].brand_colors === "object"
          ? rows[0].brand_colors
          : {}),
      },
    };
  }

  async function deleteStoragePaths(paths) {
    const valid = (Array.isArray(paths) ? paths : []).filter(
      (p) =>
        typeof p === "string" &&
        (VALID_PATH_RE.logos.test(p) || VALID_PATH_RE.favicons.test(p))
    );
    if (!valid.length) return;

    await fetch(`${supabaseUrl}/storage/v1/object/${BRAND_BUCKET}`, {
      method: "DELETE",
      headers: {
        ...getAdminHeaders(serviceRoleKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: valid }),
    }).catch(() => {});
  }

  async function writeAuditLog(ctx, entry) {
    try {
      const logRes = await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
        method: "POST",
        headers: {
          ...getAdminHeaders(serviceRoleKey),
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          admin_user_id: ctx.user.id,
          admin_email: ctx.user.email,
          action: String(entry.action || "settings.updated"),
          entity_type: String(entry.entity_type || "settings"),
          entity_id: entry.entity_id != null ? String(entry.entity_id) : null,
          details: entry.details && typeof entry.details === "object" ? entry.details : {},
          old_values: entry.old_values ?? null,
          new_values: entry.new_values ?? null,
          ip_address: ctx.ipAddress,
          session_id: ctx.sessionId,
        }),
      });
      return logRes.ok;
    } catch (_) {
      return false;
    }
  }

  const ctx = await verifyAdmin();
  if (!ctx.ok) {
    return res.status(ctx.status).json({ ok: false, error: ctx.error });
  }

  if (req.method === "GET") {
    let preferences = { ...DEFAULT_PREFS };
    let company_settings = { ...DEFAULT_COMPANY };
    let preferences_warning = null;
    let company_warning = null;

    await Promise.all([
      fetchPreferences(ctx.user.id)
        .then((row) => {
          preferences = row;
        })
        .catch((err) => {
          preferences_warning = err.message;
        }),
      fetchCompanySettings()
        .then((row) => {
          company_settings = row;
        })
        .catch((err) => {
          company_warning = err.message;
        }),
    ]);

    return res.status(200).json({
      ok: true,
      data: {
        user: ctx.user,
        admin: ctx.admin,
        isSuperAdmin: ctx.isSuperAdmin,
        preferences,
        company_settings,
        preferences_warning,
        company_warning,
      },
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Faqat GET yoki POST so‘rovi qabul qilinadi." });
  }

  let body;
  try {
    body = readJsonBody(req);
  } catch (_) {
    return res.status(400).json({ ok: false, error: "So‘rov ma’lumotlari noto‘g‘ri JSON formatida." });
  }

  const action = String(body.action || "").trim();

  try {
    if (action === "save_preferences") {
      const patch = sanitizePrefsPatch(body.patch || body);
      if (Object.keys(patch).length === 0) {
        return res.status(400).json({ ok: false, error: "Yangilash uchun sozlama berilmadi." });
      }

      const current = await fetchPreferences(ctx.user.id).catch(() => ({ ...DEFAULT_PREFS }));
      const merged = { user_id: ctx.user.id, ...current, ...patch };

      const saveRes = await fetch(
        `${supabaseUrl}/rest/v1/user_preferences?on_conflict=user_id`,
        {
          method: "POST",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: JSON.stringify(merged),
        }
      );

      if (!saveRes.ok) {
        const msg = await parseErrorMessage(saveRes, "Sozlamalarni saqlab bo‘lmadi.");
        return res.status(saveRes.status >= 400 ? saveRes.status : 500).json({ ok: false, error: msg });
      }

      const rows = await saveRes.json();
      const saved = Array.isArray(rows) && rows[0] ? rows[0] : merged;
      return res.status(200).json({
        ok: true,
        data: sanitizePrefsPatch(saved),
      });
    }

    if (action === "upload_brand_asset") {
      if (!ctx.isSuperAdmin) {
        return res.status(403).json({
          ok: false,
          error: "Faqat Super Admin brend fayllarini yuklashi mumkin.",
        });
      }

      const slot = String(body.slot || "").trim();
      if (!["logo_light", "logo_dark", "favicon"].includes(slot)) {
        return res.status(400).json({ ok: false, error: "Noto‘g‘ri fayl bo‘limi (slot)." });
      }

      const ext = String(body.ext || "").trim().toLowerCase();
      if (!["png", "webp", "svg", "ico"].includes(ext)) {
        return res.status(400).json({ ok: false, error: "Faqat PNG, WebP, SVG yoki ICO ruxsat etiladi." });
      }

      const rawBase64 = String(body.content_base64 || "").replace(/\s+/g, "");
      if (!rawBase64 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
        return res.status(400).json({ ok: false, error: "Fayl ma’lumoti noto‘g‘ri formatda." });
      }

      const decoded = Buffer.from(rawBase64, "base64");
      if (decoded.length === 0 || decoded.length > MAX_ASSET_BYTES) {
        return res.status(413).json({ ok: false, error: "Fayl hajmi 2 MB dan oshmasligi kerak." });
      }

      const verified = verifyBinaryFormat(decoded, ext, slot);
      const folder = slot === "favicon" ? "favicons" : "logos";
      const safeSlug = slot.replace(/[^a-z0-9-]/gi, "").toLowerCase();
      const rand = crypto.randomBytes(4).toString("hex");
      const storagePath = `${folder}/${safeSlug}-${Date.now()}-${rand}.${ext}`;

      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${BRAND_BUCKET}/${encodeStoragePath(storagePath)}`,
        {
          method: "POST",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": verified.contentType,
            "x-upsert": "false",
            "cache-control": "max-age=3600",
          },
          body: verified.buffer,
        }
      );

      if (!uploadRes.ok) {
        const msg = await parseErrorMessage(uploadRes, "Faylni Storage’ga yuklab bo‘lmadi.");
        return res.status(uploadRes.status >= 400 ? uploadRes.status : 500).json({ ok: false, error: msg });
      }

      return res.status(200).json({
        ok: true,
        data: {
          path: storagePath,
          publicUrl: buildPublicUrl(supabaseUrl, storagePath),
        },
      });
    }

    if (action === "delete_brand_assets") {
      if (!ctx.isSuperAdmin) {
        return res.status(403).json({ ok: false, error: "Ruxsat berilmadi." });
      }
      await deleteStoragePaths(body.paths);
      return res.status(200).json({ ok: true });
    }

    if (action === "save_company_settings") {
      if (!ctx.isSuperAdmin) {
        return res.status(403).json({
          ok: false,
          error: "Faqat Super Admin brend sozlamalarini o‘zgartira oladi.",
        });
      }

      const companyName = String(body.company_name || "").trim();
      const siteName = String(body.site_name || "").trim();
      const shortDescription = String(body.short_description || "").trim();

      if (companyName.length < 2 || companyName.length > 120) {
        return res.status(400).json({
          ok: false,
          error: "Kompaniya nomi 2 tadan 120 tagacha belgidan iborat bo‘lishi kerak.",
        });
      }
      if (siteName.length < 2 || siteName.length > 80) {
        return res.status(400).json({
          ok: false,
          error: "Admin sayt nomi 2 tadan 80 tagacha belgidan iborat bo‘lishi kerak.",
        });
      }
      if (shortDescription.length > 220) {
        return res.status(400).json({
          ok: false,
          error: "Qisqa tavsif 220 ta belgidan oshmasligi kerak.",
        });
      }

      const colorsInput =
        body.brand_colors && typeof body.brand_colors === "object"
          ? body.brand_colors
          : DEFAULT_BRAND_COLORS;
      const primary = String(colorsInput.primary || "").trim().toUpperCase();
      const accent = String(colorsInput.accent || "").trim().toUpperCase();
      const forestDark = String(colorsInput.forest_dark || "").trim().toUpperCase();

      if (!HEX_RE.test(primary) || !HEX_RE.test(accent) || !HEX_RE.test(forestDark)) {
        return res.status(400).json({
          ok: false,
          error: "Brend ranglari #RRGGBB formatida bo‘lishi kerak.",
        });
      }

      const oldSettings = await fetchCompanySettings();

      const resolveSlotPath = (fieldName, folder) => {
        if (!Object.prototype.hasOwnProperty.call(body, fieldName)) {
          return oldSettings[fieldName] || null;
        }
        const val = body[fieldName];
        if (val === null || val === "") return null;
        if (typeof val !== "string" || !VALID_PATH_RE[folder].test(val)) {
          throw new Error(`Noto‘g‘ri fayl yo‘li: ${fieldName}`);
        }
        return val;
      };

      const logoLightPath = resolveSlotPath("logo_light_path", "logos");
      const logoDarkPath = resolveSlotPath("logo_dark_path", "logos");
      const faviconPath = resolveSlotPath("favicon_path", "favicons");

      const dbRow = {
        id: 1,
        company_name: companyName,
        site_name: siteName,
        short_description: shortDescription,
        logo_light_path: logoLightPath,
        logo_light_url: buildPublicUrl(supabaseUrl, logoLightPath),
        logo_dark_path: logoDarkPath,
        logo_dark_url: buildPublicUrl(supabaseUrl, logoDarkPath),
        favicon_path: faviconPath,
        favicon_url: buildPublicUrl(supabaseUrl, faviconPath),
        brand_colors: {
          primary,
          accent,
          forest_dark: forestDark,
        },
        updated_by: ctx.user.id,
      };

      const saveRes = await fetch(
        `${supabaseUrl}/rest/v1/company_settings?on_conflict=id`,
        {
          method: "POST",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: JSON.stringify(dbRow),
        }
      );

      if (!saveRes.ok) {
        const msg = await parseErrorMessage(saveRes, "Brend sozlamalarini saqlab bo‘lmadi.");
        return res.status(saveRes.status >= 400 ? saveRes.status : 500).json({ ok: false, error: msg });
      }

      const savedRows = await saveRes.json();
      const saved = Array.isArray(savedRows) && savedRows[0] ? savedRows[0] : dbRow;

      const oldPathsToDelete = [];
      ["logo_light_path", "logo_dark_path", "favicon_path"].forEach((key) => {
        if (oldSettings[key] && oldSettings[key] !== saved[key]) {
          oldPathsToDelete.push(oldSettings[key]);
        }
      });
      if (oldPathsToDelete.length) {
        await deleteStoragePaths(oldPathsToDelete);
      }

      const changedFields = [];
      [
        "company_name",
        "site_name",
        "short_description",
        "logo_light_url",
        "logo_dark_url",
        "favicon_url",
      ].forEach((k) => {
        if ((oldSettings[k] || null) !== (saved[k] || null)) changedFields.push(k);
      });
      if (JSON.stringify(oldSettings.brand_colors) !== JSON.stringify(saved.brand_colors)) {
        changedFields.push("brand_colors");
      }

      const auditLogged = await writeAuditLog(ctx, {
        action: "settings.brand.updated",
        entity_type: "company_settings",
        entity_id: "1",
        details: { changed_fields: changedFields },
        old_values: {
          company_name: oldSettings.company_name,
          site_name: oldSettings.site_name,
          short_description: oldSettings.short_description,
          logo_light_url: oldSettings.logo_light_url,
          logo_dark_url: oldSettings.logo_dark_url,
          favicon_url: oldSettings.favicon_url,
          brand_colors: oldSettings.brand_colors,
        },
        new_values: {
          company_name: saved.company_name,
          site_name: saved.site_name,
          short_description: saved.short_description,
          logo_light_url: saved.logo_light_url,
          logo_dark_url: saved.logo_dark_url,
          favicon_url: saved.favicon_url,
          brand_colors: saved.brand_colors,
        },
      });

      return res.status(200).json({
        ok: true,
        data: saved,
        auditLogged,
      });
    }

    return res.status(400).json({ ok: false, error: `Noma’lum amal: ${action || "bo‘sh"}` });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err?.message || "Sozlamalar so‘rovini bajarishda xatolik yuz berdi.",
    });
  }
}
