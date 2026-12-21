// lib/admin/audit-redact.js
// Bogbon Admin — Log va backup ma'lumotlaridan maxfiy maydonlarni tozalash (ESM)

export const REDACTED = "[YASHIRILGAN]";

const SENSITIVE_KEY_RE =
  /pass(word|wd)?|pwd|secret|token|api[_-]?key|service[_-]?role|authorization|cookie|session[_-]?token|refresh[_-]?token|access[_-]?token|bot[_-]?token|webhook[_-]?secret|private[_-]?key|otp|totp|mfa[_-]?secret|recovery[_-]?code|cvv|card[_-]?number|credit[_-]?card|pin_code/i;

const JWT_RE = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{6,}\b/g;
const BEARER_RE = /\b(Bearer)\s+[A-Za-z0-9\-._~+/=]{12,}/gi;

export function sanitizeString(value) {
  return String(value)
    .replace(JWT_RE, REDACTED)
    .replace(BEARER_RE, `$1 ${REDACTED}`);
}

export function sanitizeSensitiveData(input, depth = 0, seen = new WeakSet()) {
  if (depth > 10) return "[CHUQURLIK_CHEGARASI]";
  if (input === null || input === undefined) return input;
  if (typeof input === "string") return sanitizeString(input);
  if (typeof input !== "object") return input;

  if (seen.has(input)) return "[SIKL]";
  seen.add(input);

  if (Array.isArray(input)) {
    return input.map((item) => sanitizeSensitiveData(item, depth + 1, seen));
  }

  const out = {};
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      out[k] = REDACTED;
    } else {
      out[k] = sanitizeSensitiveData(v, depth + 1, seen);
    }
  }
  return out;
}

export function inferAuditModule(actionRaw, entityTypeRaw, details, newValues) {
  const action = String(actionRaw || "").toLowerCase();
  const entity = String(entityTypeRaw || "").toLowerCase();

  if (action.startsWith("backup.") || entity.includes("backup")) return "backups";
  if (action.startsWith("audit.") || entity === "audit_logs") return "audit";
  if (action.startsWith("roles.") || entity === "admin_users" || entity === "role_permissions" || entity === "user_roles") return "roles";
  if (action.includes("password") || action.includes("mfa") || action.startsWith("security.") || action.startsWith("settings.security") || entity === "auth.users") return "security";
  if (entity === "category" || entity === "categories" || action.includes("category")) return "categories";
  if (action.startsWith("inventory_") || action === "update_min_stock" || action.includes("stock")) return "inventory";
  if (entity === "order" || entity === "orders" || action.includes("order")) return "orders";
  if (entity === "customer" || entity === "customers" || entity === "farmer_fields" || action.includes("customer") || action.includes("farmer")) return "customers";
  if (entity === "analytics" || action.includes("analytics")) return "analytics";
  if (entity === "homepage_layouts" || action.startsWith("homepage_builder")) return "content";

  if (entity === "product" || entity === "products" || action.includes("product")) {
    const merged = { ...(details || {}), ...(newValues || {}) };
    if (Object.keys(merged).some((k) => /price|discount|sale_price|chegirma|narx/i.test(k))) {
      return "pricing";
    }
    return "products";
  }

  return "settings";
}

export function isDangerousAuditAction(actionRaw, explicitFlag = false) {
  if (explicitFlag === true) return true;
  const a = String(actionRaw || "").toLowerCase();
  return /(delete|archive|restore|block_customer|password\.reset|mfa_remove|revoke|permission\.toggled|roles\.user\.updated|maintenance|backup\.deleted|backup\.restore)/.test(a);
}
