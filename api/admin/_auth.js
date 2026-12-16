// api/admin/_auth.js
// Bogbon Admin — Umumiy server-side autentifikatsiya va audit log moduli

export function getSupabaseServerConfig() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { supabaseUrl, serviceRoleKey };
}

export function getAdminHeaders(serviceRoleKey) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
  };
}

export async function verifyAdminRequest(req) {
  const { supabaseUrl, serviceRoleKey } = getSupabaseServerConfig();
  if (!supabaseUrl || !serviceRoleKey) {
    return {
      ok: false,
      status: 503,
      code: "SUPABASE_ENV_MISSING",
      error: "Serverda Supabase muhit o‘zgaruvchilari sozlanmagan.",
    };
  }

  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      code: "AUTH_REQUIRED",
      error: "Administrator sessiyasi topilmadi. Avval tizimga kiring.",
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
        error: "Sessiya muddati tugagan yoki yaroqsiz.",
      };
    }

    const authUser = await userRes.json();
    const headers = getAdminHeaders(serviceRoleKey);

    const adminCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        authUser.id
      )}&is_active=eq.true&select=id,user_id,role,full_name`,
      { headers }
    );

    if (!adminCheckRes.ok) {
      return {
        ok: false,
        status: 403,
        code: "ADMIN_TABLE_UNAVAILABLE",
        error: "Administratorlar jadvali topilmadi yoki ruxsat tekshirilmadi.",
      };
    }

    const adminRows = await adminCheckRes.json();
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN",
        error: "Sizda administrator huquqi mavjud emas.",
      };
    }

    return {
      ok: true,
      supabaseUrl,
      serviceRoleKey,
      headers,
      user: authUser,
      admin: adminRows[0],
    };
  } catch (_) {
    return {
      ok: false,
      status: 500,
      code: "AUTH_VERIFY_ERROR",
      error: "Autentifikatsiyani tekshirishda server xatoligi yuz berdi.",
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
  } catch (_) {
    // Audit log jadvali hali yaratilmagan bo'lsa ham asosiy amal to'xtab qolmaydi
  }
}
