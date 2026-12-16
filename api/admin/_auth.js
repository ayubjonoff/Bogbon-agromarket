// api/admin/_auth.js
// Bogbon Admin — Server-side autentifikatsiya, RBAC rol/ruxsat nazorati va audit log

const WRITE_ROLES = ["super_admin", "admin", "manager"];
const READ_ROLES = ["super_admin", "admin", "manager", "viewer"];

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
  const { requireWrite = false, permission = null } = options;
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

    // 1. Yangi user_roles jadvalidan tekshirish
    let admin = null;
    const roleRes = await fetch(
      `${supabaseUrl}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(
        authUser.id
      )}&is_active=eq.true&select=id,user_id,role,is_active`,
      { headers }
    );

    if (roleRes.ok) {
      const roleRows = await roleRes.json();
      if (Array.isArray(roleRows) && roleRows.length > 0) {
        admin = {
          ...roleRows[0],
          email: authUser.email,
        };
      }
    }

    // 2. Zaxira sifatida admin_users jadvalidan tekshirish
    if (!admin) {
      const adminCheckRes = await fetch(
        `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
          authUser.id
        )}&is_active=eq.true&select=id,user_id,role,full_name,email`,
        { headers }
      );
      if (adminCheckRes.ok) {
        const adminRows = await adminCheckRes.json();
        if (Array.isArray(adminRows) && adminRows.length > 0) {
          admin = adminRows[0];
        }
      }
    }

    if (!admin) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN",
        error: "Sizda administrator huquqi mavjud emas (user_roles jadvaliga biriktirilmagan).",
      };
    }

    const allowedRoles = requireWrite ? WRITE_ROLES : READ_ROLES;
    if (!allowedRoles.includes(admin.role)) {
      return {
        ok: false,
        status: 403,
        code: "INSUFFICIENT_ROLE",
        error: "Sizning rolingiz ushbu amalni bajarish huquqiga ega emas.",
      };
    }

    // 3. role_permissions jadvalidan ruxsatlarni yuklash
    let permissions = admin.role === "super_admin" ? ["*"] : [];
    const permRes = await fetch(
      `${supabaseUrl}/rest/v1/role_permissions?role=eq.${encodeURIComponent(
        admin.role
      )}&select=permission_key`,
      { headers }
    );
    if (permRes.ok) {
      const permRows = await permRes.json();
      if (Array.isArray(permRows) && permRows.length > 0) {
        permissions = permRows.map((r) => r.permission_key);
      }
    }

    if (
      permission &&
      !permissions.includes("*") &&
      !permissions.includes(permission)
    ) {
      return {
        ok: false,
        status: 403,
        code: "PERMISSION_DENIED",
        error: `Ushbu amal uchun '${permission}' ruxsati talab etiladi.`,
      };
    }

    return {
      ok: true,
      supabaseUrl,
      serviceRoleKey,
      headers,
      user: authUser,
      admin,
      permissions,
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
