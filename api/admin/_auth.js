// api/admin/_auth.js
// Bogbon Admin — Server-side autentifikatsiya, rol nazorati va audit log

const WRITE_ROLES = ["super_admin", "admin"];
const READ_ROLES = ["super_admin", "admin", "viewer"];

export function getSupabaseServerConfig() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    serviceRoleKey;
  return { supabaseUrl, serviceRoleKey, anonKey };
}

export function getAdminHeaders(serviceRoleKey) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
  };
}

export async function verifyAdminRequest(req, options = {}) {
  const { requireWrite = false } = options;
  const { supabaseUrl, serviceRoleKey } = getSupabaseServerConfig();

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      ok: false,
      status: 503,
      code: "SUPABASE_ENV_MISSING",
      error: "Serverda Supabase muhit o‘zgaruvchilari (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) sozlanmagan.",
    };
  }

  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      code: "AUTH_REQUIRED",
      error: "Administrator sessiyasi topilmadi. Iltimos, administrator hisobi bilan kiring.",
    };
  }

  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!userRes.ok) {
      return {
        ok: false,
        status: 401,
        code: "INVALID_TOKEN",
        error: "Sessiya muddati tugagan yoki token yaroqsiz. Qayta tizimga kiring.",
      };
    }

    const authUser = await userRes.json();
    const headers = getAdminHeaders(serviceRoleKey);

    const adminCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        authUser.id
      )}&is_active=eq.true&select=id,user_id,role,full_name,email`,
      { headers }
    );

    if (!adminCheckRes.ok) {
      return {
        ok: false,
        status: 403,
        code: "ADMIN_TABLE_UNAVAILABLE",
        error: "Bazadagi admin_users jadvali topilmadi. 003_products_management.sql migratsiyasini ishga tushiring.",
      };
    }

    const adminRows = await adminCheckRes.json();
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN",
        error: "Sizda administrator huquqi mavjud emas (admin_users jadvaliga biriktirilmagan).",
      };
    }

    const admin = adminRows[0];
    const allowedRoles = requireWrite ? WRITE_ROLES : READ_ROLES;
    if (!allowedRoles.includes(admin.role)) {
      return {
        ok: false,
        status: 403,
        code: "INSUFFICIENT_ROLE",
        error: "Sizning rolingiz ushbu amalni bajarish huquqiga ega emas.",
      };
    }

    return {
      ok: true,
      supabaseUrl,
      serviceRoleKey,
      headers,
      user: authUser,
      admin,
    };
  } catch (_) {
    return {
      ok: false,
      status: 500,
      code: "AUTH_VERIFY_ERROR",
      error: "Administrator huquqini tekshirishda server xatoligi yuz berdi.",
    };
  }
}

export async function writeAuditLog(ctx, { action, entityType, entityId, details }) {
  try {
    await fetch(`${ctx.supabaseUrl}/rest/v1/audit_logs`, {
      method: "POST",
      headers: ctx.headers,
      body: JSON.stringify({
        admin_user_id: ctx.user.id,
        admin_email: ctx.user.email || null,
        action,
        entity_type: entityType,
        entity_id: entityId ? String(entityId) : null,
        details: details || {},
      }),
    });
  } catch (_) {}
}
