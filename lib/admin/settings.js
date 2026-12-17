// lib/admin/settings.js
// Bogbon Admin — Settings moduli server logikasi (ESM, 3–7-bosqichlar)

import crypto from "node:crypto";
import { handleSecurityAction } from "./security.js";
import { handleRolesAction } from "./roles.js";
import { handleSystemAction } from "./system.js";

const BRAND_BUCKET = "brand-assets";
const AVATAR_BUCKET = "admin-avatars";
const MAX_ASSET_BYTES = 2 * 1024 * 1024; // 2 MB
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s()\-]{6,22}$/;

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

function escapeRegExp(str) {
  return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidAvatarPath(storagePath, userId) {
  if (typeof storagePath !== "string" || !userId) return false;
  const re = new RegExp(`^${escapeRegExp(userId)}/avatar-[a-z0-9-]+\\.(jpg|png|webp)$`, "i");
  return re.test(storagePath);
}

function isSafeHttpUrl(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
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

function isValidTimeZone(tz) {
  if (typeof tz !== "string") return false;
  const trimmed = tz.trim();
  if (!trimmed || trimmed.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(trimmed)) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed });
    return true;
  } catch (_) {
    return false;
  }
}

function sanitizePrefsPatch(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  if (["light", "dark", "system"].includes(input.theme_mode)) out.theme_mode = input.theme_mode;
  if (["comfortable", "compact"].includes(input.ui_density)) out.ui_density = input.ui_density;
  if (["expanded", "collapsed"].includes(input.sidebar_state)) out.sidebar_state = input.sidebar_state;
  if (Object.prototype.hasOwnProperty.call(input, "timezone") && input.timezone != null && input.timezone !== "") {
    const tz = String(input.timezone).trim();
    if (!isValidTimeZone(tz)) {
      throw new Error("Noto‘g‘ri vaqt mintaqasi (IANA timezone).");
    }
    out.timezone = tz;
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

function isPng(buffer) {
  return (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  );
}

function isWebp(buffer) {
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function isJpeg(buffer) {
  return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

function verifyBinaryFormat(buffer, ext, slot) {
  if (ext === "png") {
    if (!isPng(buffer)) throw new Error("Fayl haqiqiy PNG formatida emas.");
    return { buffer, contentType: "image/png" };
  }
  if (ext === "webp") {
    if (!isWebp(buffer)) throw new Error("Fayl haqiqiy WebP formatida emas.");
    return { buffer, contentType: "image/webp" };
  }
  if (ext === "ico") {
    if (slot !== "favicon") throw new Error("ICO formati faqat Favicon uchun ruxsat etiladi.");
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

function verifyAvatarFormat(buffer, rawExt) {
  const ext = rawExt === "jpeg" ? "jpg" : rawExt;
  if (ext === "jpg") {
    if (!isJpeg(buffer)) throw new Error("Fayl haqiqiy JPG/JPEG formatida emas.");
    return { buffer, ext: "jpg", contentType: "image/jpeg" };
  }
  if (ext === "png") {
    if (!isPng(buffer)) throw new Error("Fayl haqiqiy PNG formatida emas.");
    return { buffer, ext: "png", contentType: "image/png" };
  }
  if (ext === "webp") {
    if (!isWebp(buffer)) throw new Error("Fayl haqiqiy WebP formatida emas.");
    return { buffer, ext: "webp", contentType: "image/webp" };
  }
  throw new Error("Profil rasmi uchun faqat JPG, PNG yoki WebP ruxsat etiladi.");
}

async function parseErrorMessage(res, fallback) {
  const data = await res.json().catch(() => null);
  const raw = String(data?.message || data?.error_description || data?.error || data?.msg || fallback || "");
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

    const authUser = await userRes.json().catch(() => null);
    if (!authUser || !authUser.id) {
      return { ok: false, status: 401, error: "Foydalanuvchi aniqlanmadi." };
    }

    const adminRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        authUser.id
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
    const confirmedEmail = String(authUser.email || "").trim().toLowerCase();
    // Email o'zgarishi tasdiqlangan bo'lsa, admin_users.email ni avtomatik moslab qo'yish
    if (confirmedEmail && admin.email && confirmedEmail !== String(admin.email).trim().toLowerCase()) {
      await fetch(
        `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(authUser.id)}`,
        {
          method: "PATCH",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({ email: confirmedEmail }),
        }
      ).catch(() => {});
      admin.email = confirmedEmail;
    }

    const sessionId = crypto.createHash("sha256").update(token).digest("hex").slice(0, 16);

    return {
      ok: true,
      token,
      authUser,
      user: { id: authUser.id, email: authUser.email || admin.email || "" },
      admin,
      isSuperAdmin: String(admin.role || "").trim().toLowerCase() === "super_admin",
      ipAddress: getClientIp(req),
      sessionId,
    };
  }

  async function verifyCurrentPassword(email, password) {
    const authRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: anonKey || serviceRoleKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    const data = await authRes.json().catch(() => ({}));
    if (!authRes.ok || !data.access_token) {
      return { ok: false, data: null };
    }
    return { ok: true, data };
  }

  async function createAvatarSignedUrl(storagePath) {
    if (!storagePath) return null;
    try {
      const signRes = await fetch(
        `${supabaseUrl}/storage/v1/object/sign/${AVATAR_BUCKET}/${encodeStoragePath(storagePath)}`,
        {
          method: "POST",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ expiresIn: 86400 }),
        }
      );
      if (!signRes.ok) return null;
      const data = await signRes.json().catch(() => null);
      const rawUrl = data?.signedURL || data?.signedUrl || "";
      if (!rawUrl) return null;
      if (isSafeHttpUrl(rawUrl)) return rawUrl;
      if (rawUrl.startsWith("/storage/v1/")) return `${supabaseUrl}${rawUrl}`;
      if (rawUrl.startsWith("/")) return `${supabaseUrl}/storage/v1${rawUrl}`;
      return `${supabaseUrl}/storage/v1/${rawUrl}`;
    } catch (_) {
      return null;
    }
  }

  async function deleteStoragePaths(bucket, paths, validator) {
    const valid = (Array.isArray(paths) ? paths : []).filter(validator);
    if (!valid.length) return;
    await fetch(`${supabaseUrl}/storage/v1/object/${bucket}`, {
      method: "DELETE",
      headers: {
        ...getAdminHeaders(serviceRoleKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: valid }),
    }).catch(() => {});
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

  async function fetchRawProfileRow(userId) {
    const profileRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*&limit=1`,
      { headers: getAdminHeaders(serviceRoleKey) }
    );
    if (!profileRes.ok) {
      throw new Error(await parseErrorMessage(profileRes, "profiles o‘qilmadi."));
    }
    const rows = await profileRes.json();
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  }

  async function buildProfilePayload(ctx, rawRow) {
    const meta =
      ctx.authUser?.user_metadata && typeof ctx.authUser.user_metadata === "object"
        ? ctx.authUser.user_metadata
        : {};
    const avatarPath = isValidAvatarPath(meta.avatar_path, ctx.user.id) ? meta.avatar_path : null;
    const signedAvatarUrl = avatarPath ? await createAvatarSignedUrl(avatarPath) : null;
    const fallbackAvatarUrl = isSafeHttpUrl(rawRow?.avatar_url) ? rawRow.avatar_url.trim() : null;

    return {
      id: ctx.user.id,
      email: ctx.user.email,
      pending_email: ctx.authUser?.new_email || null,
      role: ctx.admin?.role || "admin",
      full_name: String(rawRow?.full_name || meta.full_name || ctx.admin?.full_name || "").trim(),
      phone: String(rawRow?.phone || meta.phone || ctx.authUser?.phone || "").trim(),
      job_title: String(rawRow?.job_title || meta.job_title || "").trim(),
      bio: String(rawRow?.bio || meta.bio || "").trim(),
      avatar_path: avatarPath,
      avatar_url: signedAvatarUrl || fallbackAvatarUrl,
      last_sign_in_at: ctx.authUser?.last_sign_in_at || null,
      created_at: ctx.authUser?.created_at || null,
    };
  }

  async function saveProfileRowSafely(userId, desiredFields, existingRow) {
    const payload = { ...desiredFields };
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const isUpdate = Boolean(existingRow);
      const url = isUpdate
        ? `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`
        : `${supabaseUrl}/rest/v1/profiles`;
      const body = isUpdate ? payload : { id: userId, ...payload };

      const saveRes = await fetch(url, {
        method: isUpdate ? "PATCH" : "POST",
        headers: {
          ...getAdminHeaders(serviceRoleKey),
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(body),
      });

      if (saveRes.ok) {
        const rows = await saveRes.json().catch(() => []);
        return { ok: true, row: Array.isArray(rows) && rows[0] ? rows[0] : body, warning: null };
      }

      const errJson = await saveRes.json().catch(() => ({}));
      const errMsg = String(errJson?.message || errJson?.details || "");
      const missingMatch =
        errMsg.match(/Could not find the '([^']+)' column/i) ||
        errMsg.match(/column\s+"?([a-z0-9_]+)"?\s+of relation/i) ||
        errMsg.match(/column\s+profiles\.([a-z0-9_]+)\s+does not exist/i);

      if (
        missingMatch &&
        missingMatch[1] &&
        Object.prototype.hasOwnProperty.call(payload, missingMatch[1])
      ) {
        delete payload[missingMatch[1]];
        if (Object.keys(payload).length === 0) {
          return { ok: false, row: existingRow, warning: "profiles jadvalida mos ustun topilmadi." };
        }
        continue;
      }

      return { ok: false, row: existingRow, warning: errMsg || "profiles jadvalini yangilab bo‘lmadi." };
    }
    return { ok: false, row: existingRow, warning: "profiles jadvalini yangilab bo‘lmadi." };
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
    let rawProfile = null;
    let preferences_warning = null;
    let company_warning = null;
    let profile_warning = null;

    await Promise.all([
      fetchPreferences(ctx.user.id)
        .then((row) => { preferences = row; })
        .catch((err) => { preferences_warning = err.message; }),
      fetchCompanySettings()
        .then((row) => { company_settings = row; })
        .catch((err) => { company_warning = err.message; }),
      fetchRawProfileRow(ctx.user.id)
        .then((row) => { rawProfile = row; })
        .catch((err) => { profile_warning = err.message; }),
    ]);

    const profile = await buildProfilePayload(ctx, rawProfile);

    return res.status(200).json({
      ok: true,
      data: {
        user: ctx.user,
        admin: ctx.admin,
        isSuperAdmin: ctx.isSuperAdmin,
        preferences,
        company_settings,
        profile,
        preferences_warning,
        company_warning,
        profile_warning,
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
    /* --- 7-bosqich: Xavfsizlik (parol, 2FA/MFA, faol sessiyalar, tarix) --- */
    if (action.startsWith("security_")) {
      const secRes = await handleSecurityAction({
        req,
        user: ctx.user,
        userToken: ctx.token,
        action,
        body,
        supabaseUrl,
        serviceKey: serviceRoleKey,
        anonKey: anonKey || serviceRoleKey,
      });
      return res.status(secRes.status).json(secRes.body);
    }
/* --- 8-bosqich: Foydalanuvchilar, rollar (RBAC) va xodim paroli --- */
 if (action.startsWith("roles_")) {
   const roleRes = await handleRolesAction({
     ctx,
     action,
     body,
     supabaseUrl,
     serviceRoleKey,
     anonKey: anonKey || serviceRoleKey,
     getAdminHeaders,
     writeAuditLog,
   });
   return res.status(roleRes.status).json(roleRes.body);
 }
    /* --- 9-bosqich: Bildirishnomalar va tizim sozlamalari --- */
 if (action.startsWith("notifications_") || action.startsWith("system_")) {
   const sysRes = await handleSystemAction({
     ctx,
     action,
     body,
     supabaseUrl,
     serviceRoleKey,
     getAdminHeaders,
     writeAuditLog,
   });
   return res.status(sysRes.status).json(sysRes.body);
 }
    /* --- 3-bosqich: UI / mavzu sozlamalari --- */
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
      return res.status(200).json({ ok: true, data: sanitizePrefsPatch(saved) });
    }

    /* --- 4-bosqich: Brend rasmlari va sozlamalari --- */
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
      const rand = crypto.randomBytes(4).toString("hex");
      const storagePath = `${folder}/${slot.replace(/_/g, "-")}-${Date.now()}-${rand}.${ext}`;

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
        data: { path: storagePath, publicUrl: buildPublicUrl(supabaseUrl, storagePath) },
      });
    }

    if (action === "delete_brand_assets") {
      if (!ctx.isSuperAdmin) {
        return res.status(403).json({ ok: false, error: "Ruxsat berilmadi." });
      }
      await deleteStoragePaths(
        BRAND_BUCKET,
        body.paths,
        (p) => typeof p === "string" && (VALID_PATH_RE.logos.test(p) || VALID_PATH_RE.favicons.test(p))
      );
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
        return res.status(400).json({ ok: false, error: "Kompaniya nomi 2–120 ta belgi bo‘lishi kerak." });
      }
      if (siteName.length < 2 || siteName.length > 80) {
        return res.status(400).json({ ok: false, error: "Admin sayt nomi 2–80 ta belgi bo‘lishi kerak." });
      }
      if (shortDescription.length > 220) {
        return res.status(400).json({ ok: false, error: "Qisqa tavsif 220 ta belgidan oshmasligi kerak." });
      }

      const colorsInput =
        body.brand_colors && typeof body.brand_colors === "object"
          ? body.brand_colors
          : DEFAULT_BRAND_COLORS;
      const primary = String(colorsInput.primary || "").trim().toUpperCase();
      const accent = String(colorsInput.accent || "").trim().toUpperCase();
      const forestDark = String(colorsInput.forest_dark || "").trim().toUpperCase();

      if (!HEX_RE.test(primary) || !HEX_RE.test(accent) || !HEX_RE.test(forestDark)) {
        return res.status(400).json({ ok: false, error: "Brend ranglari #RRGGBB formatida bo‘lishi kerak." });
      }

      const oldSettings = await fetchCompanySettings();
      const resolveSlotPath = (fieldName, folder) => {
        if (!Object.prototype.hasOwnProperty.call(body, fieldName)) return oldSettings[fieldName] || null;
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
        brand_colors: { primary, accent, forest_dark: forestDark },
        updated_by: ctx.user.id,
      };

      const saveRes = await fetch(`${supabaseUrl}/rest/v1/company_settings?on_conflict=id`, {
        method: "POST",
        headers: {
          ...getAdminHeaders(serviceRoleKey),
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify(dbRow),
      });

      if (!saveRes.ok) {
        const msg = await parseErrorMessage(saveRes, "Brend sozlamalarini saqlab bo‘lmadi.");
        return res.status(saveRes.status >= 400 ? saveRes.status : 500).json({ ok: false, error: msg });
      }

      const savedRows = await saveRes.json();
      const saved = Array.isArray(savedRows) && savedRows[0] ? savedRows[0] : dbRow;

      const oldPathsToDelete = [];
      ["logo_light_path", "logo_dark_path", "favicon_path"].forEach((key) => {
        if (oldSettings[key] && oldSettings[key] !== saved[key]) oldPathsToDelete.push(oldSettings[key]);
      });
      if (oldPathsToDelete.length) {
        await deleteStoragePaths(
          BRAND_BUCKET,
          oldPathsToDelete,
          (p) => typeof p === "string" && (VALID_PATH_RE.logos.test(p) || VALID_PATH_RE.favicons.test(p))
        );
      }

      const changedFields = [];
      ["company_name", "site_name", "short_description", "logo_light_url", "logo_dark_url", "favicon_url"].forEach((k) => {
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
          brand_colors: oldSettings.brand_colors,
        },
        new_values: {
          company_name: saved.company_name,
          site_name: saved.site_name,
          short_description: saved.short_description,
          brand_colors: saved.brand_colors,
        },
      });

      return res.status(200).json({ ok: true, data: saved, auditLogged });
    }

    /* --- 5-bosqich: Administrator profili (avatar, ma'lumotlar, parol, email) --- */
    if (action === "upload_avatar") {
      const extRaw = String(body.ext || "").trim().toLowerCase();
      if (!["jpg", "jpeg", "png", "webp"].includes(extRaw)) {
        return res.status(400).json({
          ok: false,
          error: "Profil rasmi uchun faqat JPG, PNG yoki WebP ruxsat etiladi.",
        });
      }

      const rawBase64 = String(body.content_base64 || "").replace(/\s+/g, "");
      if (!rawBase64 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
        return res.status(400).json({ ok: false, error: "Fayl ma’lumoti noto‘g‘ri formatda." });
      }

      const decoded = Buffer.from(rawBase64, "base64");
      if (decoded.length === 0 || decoded.length > MAX_ASSET_BYTES) {
        return res.status(413).json({ ok: false, error: "Rasm hajmi 2 MB dan oshmasligi kerak." });
      }

      const verified = verifyAvatarFormat(decoded, extRaw);
      const rand = crypto.randomBytes(4).toString("hex");
      const storagePath = `${ctx.user.id}/avatar-${Date.now()}-${rand}.${verified.ext}`;

      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${AVATAR_BUCKET}/${encodeStoragePath(storagePath)}`,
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
        const msg = await parseErrorMessage(uploadRes, "Profil rasmini yuklab bo‘lmadi.");
        return res.status(uploadRes.status >= 400 ? uploadRes.status : 500).json({ ok: false, error: msg });
      }

      const signedUrl = await createAvatarSignedUrl(storagePath);
      return res.status(200).json({
        ok: true,
        data: { path: storagePath, signedUrl },
      });
    }

    if (action === "delete_avatar_files") {
      await deleteStoragePaths(
        AVATAR_BUCKET,
        body.paths,
        (p) => isValidAvatarPath(p, ctx.user.id)
      );
      return res.status(200).json({ ok: true });
    }

    if (action === "save_profile") {
      const fullName = String(body.full_name || "").trim();
      const phone = String(body.phone || "").trim();
      const jobTitle = String(body.job_title || "").trim();
      const bio = String(body.bio || "").trim();

      if (fullName.length < 2 || fullName.length > 120) {
        return res.status(400).json({ ok: false, error: "Ism-familiya 2–120 ta belgi bo‘lishi kerak." });
      }
      if (phone && !PHONE_RE.test(phone)) {
        return res.status(400).json({
          ok: false,
          error: "Telefon raqami noto‘g‘ri formatda (masalan: +998 90 123 45 67).",
        });
      }
      if (jobTitle.length > 100) {
        return res.status(400).json({ ok: false, error: "Lavozim 100 ta belgidan oshmasligi kerak." });
      }
      if (bio.length > 500) {
        return res.status(400).json({ ok: false, error: "Qisqa bio 500 ta belgidan oshmasligi kerak." });
      }

      const existingMeta =
        ctx.authUser?.user_metadata && typeof ctx.authUser.user_metadata === "object"
          ? ctx.authUser.user_metadata
          : {};
      const oldAvatarPath = isValidAvatarPath(existingMeta.avatar_path, ctx.user.id)
        ? existingMeta.avatar_path
        : null;

      let nextAvatarPath = oldAvatarPath;
      if (Object.prototype.hasOwnProperty.call(body, "avatar_path")) {
        const requested = body.avatar_path;
        if (requested === null || requested === "") {
          nextAvatarPath = null;
        } else if (isValidAvatarPath(requested, ctx.user.id)) {
          nextAvatarPath = requested;
        } else {
          return res.status(400).json({ ok: false, error: "Noto‘g‘ri profil rasmi yo‘li." });
        }
      }

      const rawOldProfile = await fetchRawProfileRow(ctx.user.id).catch(() => null);
      const oldSnapshot = await buildProfilePayload(ctx, rawOldProfile);

      // 1. Supabase Auth user_metadata yangilash (avatar_path va zaxira profil maydonlari)
      const metaRes = await fetch(
        `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(ctx.user.id)}`,
        {
          method: "PUT",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_metadata: {
              ...existingMeta,
              full_name: fullName,
              phone,
              job_title: jobTitle,
              bio,
              avatar_path: nextAvatarPath,
            },
          }),
        }
      );

      if (!metaRes.ok) {
        const msg = await parseErrorMessage(metaRes, "Auth profilini yangilab bo‘lmadi.");
        return res.status(metaRes.status >= 400 ? metaRes.status : 500).json({ ok: false, error: msg });
      }

      const updatedAuthUser = await metaRes.json().catch(() => ctx.authUser);
      ctx.authUser = updatedAuthUser || {
        ...ctx.authUser,
        user_metadata: { ...existingMeta, full_name: fullName, phone, job_title: jobTitle, bio, avatar_path: nextAvatarPath },
      };

      // 2. public.profiles jadvalini moslashuvchan yangilash
      const profileFields = {
        full_name: fullName,
        phone,
        job_title: jobTitle,
        bio,
      };
      if (!rawOldProfile) {
        profileFields.email = ctx.user.email;
      }
      if (nextAvatarPath !== oldAvatarPath && nextAvatarPath === null) {
        profileFields.avatar_url = null;
      }

      const profileSave = await saveProfileRowSafely(ctx.user.id, profileFields, rawOldProfile);

      // 3. public.admin_users.full_name ni sinxronlash
      await fetch(
        `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(ctx.user.id)}`,
        {
          method: "PATCH",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({ full_name: fullName }),
        }
      ).catch(() => {});

      ctx.admin = { ...ctx.admin, full_name: fullName };

      // 4. Eski profil rasmini tozalash
      if (oldAvatarPath && oldAvatarPath !== nextAvatarPath) {
        await deleteStoragePaths(
          AVATAR_BUCKET,
          [oldAvatarPath],
          (p) => isValidAvatarPath(p, ctx.user.id)
        );
      }

      const nextProfile = await buildProfilePayload(ctx, profileSave.row);

      const changedFields = [];
      ["full_name", "phone", "job_title", "bio"].forEach((k) => {
        if ((oldSnapshot[k] || "") !== (nextProfile[k] || "")) changedFields.push(k);
      });
      if (oldAvatarPath !== nextAvatarPath) changedFields.push("avatar");

      const auditLogged = await writeAuditLog(ctx, {
        action: "settings.profile.updated",
        entity_type: "profiles",
        entity_id: ctx.user.id,
        details: {
          changed_fields: changedFields,
          profiles_warning: profileSave.warning || null,
        },
        old_values: {
          full_name: oldSnapshot.full_name,
          phone: oldSnapshot.phone,
          job_title: oldSnapshot.job_title,
          bio: oldSnapshot.bio,
        },
        new_values: {
          full_name: nextProfile.full_name,
          phone: nextProfile.phone,
          job_title: nextProfile.job_title,
          bio: nextProfile.bio,
          avatar_updated: oldAvatarPath !== nextAvatarPath,
        },
      });

      return res.status(200).json({
        ok: true,
        data: nextProfile,
        auditLogged,
        warning: profileSave.warning,
      });
    }

    if (action === "change_password") {
      const currentPassword = String(body.current_password || "");
      const newPassword = String(body.new_password || "");
      const confirmPassword = String(body.confirm_password || "");

      if (!currentPassword) {
        return res.status(400).json({ ok: false, error: "Joriy parolni kiriting." });
      }
      if (newPassword.length < 8 || newPassword.length > 128) {
        return res.status(400).json({
          ok: false,
          error: "Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.",
        });
      }
      if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
        return res.status(400).json({
          ok: false,
          error: "Yangi parolda kamida bitta harf va bitta raqam bo‘lishi kerak.",
        });
      }
      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          ok: false,
          error: "Yangi parol va tasdiqlash paroli mos kelmadi.",
        });
      }
      if (newPassword === currentPassword) {
        return res.status(400).json({
          ok: false,
          error: "Yangi parol joriy paroldan farq qilishi kerak.",
        });
      }

      const check = await verifyCurrentPassword(ctx.user.email, currentPassword);
      if (!check.ok) {
        return res.status(401).json({ ok: false, error: "Joriy parol noto‘g‘ri." });
      }

      const updateRes = await fetch(
        `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(ctx.user.id)}`,
        {
          method: "PUT",
          headers: {
            ...getAdminHeaders(serviceRoleKey),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ password: newPassword }),
        }
      );

      if (!updateRes.ok) {
        const msg = await parseErrorMessage(updateRes, "Parolni yangilab bo‘lmadi.");
        return res.status(updateRes.status >= 400 ? updateRes.status : 500).json({ ok: false, error: msg });
      }

      // Yangi parol bilan faol sessiyani uzluksiz yangilash
      let freshSession = null;
      const reLogin = await verifyCurrentPassword(ctx.user.email, newPassword);
      if (reLogin.ok && reLogin.data?.access_token) {
        freshSession = {
          access_token: reLogin.data.access_token,
          refresh_token: reLogin.data.refresh_token || "",
          expires_in: reLogin.data.expires_in || 3600,
          expires_at: Date.now() + (Number(reLogin.data.expires_in || 3600) - 60) * 1000,
          user: { id: ctx.user.id, email: ctx.user.email },
          admin: ctx.admin,
        };
      }

      const auditLogged = await writeAuditLog(ctx, {
        action: "settings.security.password_changed",
        entity_type: "auth.users",
        entity_id: ctx.user.id,
        details: { method: "self_service" },
      });

      return res.status(200).json({
        ok: true,
        session: freshSession,
        auditLogged,
        message: freshSession
          ? "Parol muvaffaqiyatli yangilandi va sessiyangiz davom ettirildi."
          : "Parol yangilandi. Xavfsizlik uchun tizimga yangi parol bilan qayta kiring.",
      });
    }

    if (action === "change_email") {
      const currentPassword = String(body.current_password || "");
      const newEmail = String(body.new_email || "").trim().toLowerCase();

      if (!currentPassword) {
        return res.status(400).json({ ok: false, error: "Tasdiqlash uchun joriy parolni kiriting." });
      }
      if (!EMAIL_RE.test(newEmail) || newEmail.length > 254) {
        return res.status(400).json({ ok: false, error: "Yangi email manzili noto‘g‘ri formatda." });
      }
      if (newEmail === String(ctx.user.email || "").trim().toLowerCase()) {
        return res.status(400).json({ ok: false, error: "Yangi email joriy email bilan bir xil." });
      }

      const check = await verifyCurrentPassword(ctx.user.email, currentPassword);
      if (!check.ok) {
        return res.status(401).json({ ok: false, error: "Joriy parol noto‘g‘ri." });
      }

      const userToken = check.data?.access_token || ctx.token;
      const emailRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        method: "PUT",
        headers: {
          apikey: anonKey || serviceRoleKey,
          Authorization: `Bearer ${userToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: newEmail }),
      });

      if (!emailRes.ok) {
        const msg = await parseErrorMessage(emailRes, "Email o‘zgartirish so‘rovi yuborilmadi.");
        return res.status(emailRes.status >= 400 ? emailRes.status : 500).json({ ok: false, error: msg });
      }

      const updatedUser = await emailRes.json().catch(() => ({}));
      const pendingEmail = updatedUser?.new_email || newEmail;

      const auditLogged = await writeAuditLog(ctx, {
        action: "settings.profile.email_change_requested",
        entity_type: "auth.users",
        entity_id: ctx.user.id,
        details: { verification_required: true },
        old_values: { email: ctx.user.email },
        new_values: { requested_email: pendingEmail },
      });

      return res.status(200).json({
        ok: true,
        pending_email: pendingEmail,
        auditLogged,
        message: `Tasdiqlash havolasi yuborildi (${pendingEmail}). Email tasdiqlangach tizim avtomatik yangilanadi.`,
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
