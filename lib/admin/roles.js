// lib/admin/roles.js
// Bogbon Admin — 8-bosqich: Foydalanuvchilar, rollar (RBAC) va xodim parolini boshqarish (ESM)

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ROLES = [
  { id: "super_admin", label: "Super Admin", desc: "To‘liq nazorat: xodimlar, rollar, parollar va tizim." },
  { id: "admin", label: "Admin", desc: "Mahsulotlar, buyurtmalar, mijozlar, ombor va hisobotlar." },
  { id: "manager", label: "Menejer", desc: "Savdo, buyurtmalar, mijozlar va mahsulotlar." },
  { id: "warehouse", label: "Ombor xodimi", desc: "Ombor qoldiqlari va buyurtmalarni tayyorlash." },
  { id: "viewer", label: "Kuzatuvchi", desc: "Faqat dashboard va hisobotlarni ko‘rish." },
];
const ROLE_SET = new Set(ROLES.map((r) => r.id));

const PERMISSIONS = [
  { key: "dashboard.view", label: "Dashboard ko‘rish" },
  { key: "products.manage", label: "Mahsulotlar" },
  { key: "orders.manage", label: "Buyurtmalar" },
  { key: "customers.manage", label: "Mijozlar" },
  { key: "inventory.manage", label: "Ombor nazorati" },
  { key: "analytics.view", label: "Tahlil va hisobotlar" },
  { key: "settings.manage", label: "Brend va tizim sozlamalari" },
  { key: "roles.manage", label: "Xodimlar va rollar" },
  { key: "audit.view", label: "Audit jurnali" },
];
const PERM_SET = new Set(PERMISSIONS.map((p) => p.key));

async function supaFetch(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch (_) { data = null; }
  }
  return { ok: res.ok, status: res.status, data, raw: text };
}

function errMsg(data, fallback) {
  return String(data?.message || data?.msg || data?.error_description || data?.error || fallback);
}

export async function handleRolesAction({
  ctx,
  action,
  body = {},
  supabaseUrl,
  serviceRoleKey,
  anonKey,
  getAdminHeaders,
  writeAuditLog,
}) {
  const headers = (extra = {}) => ({
    ...getAdminHeaders(serviceRoleKey),
    "Content-Type": "application/json",
    ...extra,
  });

  // 1. Ro'yxat va ruxsatlar matritsasini olish (hamma admin ko'ra oladi, tahrir faqat super_admin)
  if (action === "roles_overview") {
    const [adminsRes, permsRes] = await Promise.all([
      supaFetch(
        `${supabaseUrl}/rest/v1/admin_users?select=id,user_id,email,full_name,role,is_active,created_at,updated_at&order=created_at.asc`,
        { headers: headers() }
      ),
      supaFetch(
        `${supabaseUrl}/rest/v1/role_permissions?select=role,permission_key,description&order=role.asc,permission_key.asc`,
        { headers: headers() }
      ),
    ]);

    if (!adminsRes.ok) {
      return { status: adminsRes.status || 500, body: { ok: false, error: errMsg(adminsRes.data, "Xodimlar ro‘yxatini olib bo‘lmadi.") } };
    }

    const matrix = {};
    for (const r of ROLES) matrix[r.id] = [];
    if (permsRes.ok && Array.isArray(permsRes.data)) {
      for (const row of permsRes.data) {
        if (!matrix[row.role]) matrix[row.role] = [];
        matrix[row.role].push(row.permission_key);
      }
    }

    return {
      status: 200,
      body: {
        ok: true,
        data: {
          current_user_id: ctx.user.id,
          is_super_admin: ctx.isSuperAdmin,
          roles: ROLES,
          permissions: PERMISSIONS,
          users: Array.isArray(adminsRes.data) ? adminsRes.data : [],
          matrix,
        },
      },
    };
  }

  // Qolgan barcha o'zgartirishlar faqat super_admin uchun!
  if (!ctx.isSuperAdmin) {
    return {
      status: 403,
      body: { ok: false, error: "Faqat Super Admin xodimlar, rollar va parollarni boshqara oladi." },
    };
  }

  // 2. Yangi xodim qo'shish (vaqtinchalik parol YOKI emailga taklifnoma)
  if (action === "roles_create_user") {
    const mode = body.mode === "invite" ? "invite" : "password";
    const email = String(body.email || "").trim().toLowerCase();
    const fullName = String(body.full_name || "").trim().slice(0, 120);
    const role = String(body.role || "viewer").trim();
    const tempPassword = String(body.password || "");

    if (!EMAIL_RE.test(email)) {
      return { status: 400, body: { ok: false, error: "To‘g‘ri email manzil kiriting." } };
    }
    if (fullName.length < 2) {
      return { status: 400, body: { ok: false, error: "Ism-familiya kamida 2 ta belgi bo‘lishi kerak." } };
    }
    if (!ROLE_SET.has(role)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri rol tanlandi." } };
    }

    let authRes;
    if (mode === "invite") {
      authRes = await supaFetch(`${supabaseUrl}/auth/v1/invite`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          email,
          data: { full_name: fullName, role },
        }),
      });
    } else {
      if (tempPassword.length < 8 || tempPassword.length > 128) {
        return { status: 400, body: { ok: false, error: "Vaqtinchalik parol kamida 8 ta belgi bo‘lishi kerak." } };
      }
      authRes = await supaFetch(`${supabaseUrl}/auth/v1/admin/users`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: { full_name: fullName, role },
        }),
      });
    }

    if (!authRes.ok || !authRes.data?.id) {
      return {
        status: authRes.status || 400,
        body: { ok: false, error: errMsg(authRes.data, "Yangi xodimni Auth tizimida yaratib bo‘lmadi.") },
      };
    }

    const newUserId = authRes.data.id;

    // admin_users va user_roles ga yozish
    const [auRes, urRes] = await Promise.all([
      supaFetch(`${supabaseUrl}/rest/v1/admin_users?on_conflict=user_id`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=representation" }),
        body: JSON.stringify({
          user_id: newUserId,
          email,
          full_name: fullName,
          role,
          is_active: true,
        }),
      }),
      supaFetch(`${supabaseUrl}/rest/v1/user_roles?on_conflict=user_id`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({
          user_id: newUserId,
          role,
          is_active: true,
          assigned_by: ctx.user.id,
        }),
      }),
    ]);

    if (!auRes.ok || !urRes.ok) {
      return {
        status: 500,
        body: {
          ok: false,
          error: errMsg(auRes.data || urRes.data, "Xodim yaratildi, lekin rol jadvaliga yozib bo‘lmadi. 8-bosqich SQL migratsiyasini ishga tushiring."),
        },
      };
    }

    await writeAuditLog(ctx, {
      action: mode === "invite" ? "roles.user.invited" : "roles.user.created",
      entity_type: "admin_users",
      entity_id: newUserId,
      details: { email, role, mode },
      new_values: { full_name: fullName, role, is_active: true },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: { user_id: newUserId, email, full_name: fullName, role, mode },
        message:
          mode === "invite"
            ? `${email} manziliga taklifnoma yuborildi.`
            : `${fullName} muvaffaqiyatli yaratildi.`,
      },
    };
  }

  // 3. Xodim rolini yoki faol/blok holatini yangilash
  if (action === "roles_update_user") {
    const targetUserId = String(body.user_id || "").trim();
    if (!UUID_RE.test(targetUserId)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri user_id." } };
    }

    const existingRes = await supaFetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(targetUserId)}&select=*&limit=1`,
      { headers: headers() }
    );
    const existing = Array.isArray(existingRes.data) && existingRes.data[0];
    if (!existing) {
      return { status: 404, body: { ok: false, error: "Xodim topilmadi." } };
    }

    const nextRole = body.role !== undefined ? String(body.role).trim() : existing.role;
    const nextActive = body.is_active !== undefined ? Boolean(body.is_active) : existing.is_active;
    const nextName = body.full_name !== undefined ? String(body.full_name).trim().slice(0, 120) : existing.full_name;

    if (!ROLE_SET.has(nextRole)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri rol." } };
    }

    // Oxirgi faol super_admin ni o'chirish/pasaytirishdan himoya
    const losingSuper = existing.role === "super_admin" && (nextRole !== "super_admin" || !nextActive);
    if (losingSuper) {
      const supersRes = await supaFetch(
        `${supabaseUrl}/rest/v1/admin_users?role=eq.super_admin&is_active=eq.true&select=user_id`,
        { headers: headers() }
      );
      const activeSupers = Array.isArray(supersRes.data) ? supersRes.data : [];
      if (activeSupers.length <= 1) {
        return {
          status: 400,
          body: { ok: false, error: "Tizimda kamida bitta faol Super Admin qolishi shart." },
        };
      }
    }

    const [auUpd, urUpd] = await Promise.all([
      supaFetch(`${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(targetUserId)}`, {
        method: "PATCH",
        headers: headers({ Prefer: "return=representation" }),
        body: JSON.stringify({ role: nextRole, is_active: nextActive, full_name: nextName }),
      }),
      supaFetch(`${supabaseUrl}/rest/v1/user_roles?on_conflict=user_id`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({
          user_id: targetUserId,
          role: nextRole,
          is_active: nextActive,
          assigned_by: ctx.user.id,
        }),
      }),
    ]);

    if (!auUpd.ok || !urUpd.ok) {
      return {
        status: 500,
        body: { ok: false, error: errMsg(auUpd.data || urUpd.data, "Xodim ma’lumotlarini yangilab bo‘lmadi.") },
      };
    }

    await writeAuditLog(ctx, {
      action: "roles.user.updated",
      entity_type: "admin_users",
      entity_id: targetUserId,
      old_values: { role: existing.role, is_active: existing.is_active, full_name: existing.full_name },
      new_values: { role: nextRole, is_active: nextActive, full_name: nextName },
    });

    return {
      status: 200,
      body: { ok: true, message: "Xodim ma’lumotlari va roli yangilandi." },
    };
  }

  // 4. Xodim parolini almashtirish (yoki tiklash havolasi yuborish)
  if (action === "roles_set_password") {
    const targetUserId = String(body.user_id || "").trim();
    const newPassword = String(body.new_password || "");
    const sendRecovery = Boolean(body.send_recovery);
    const revokeSessions = Boolean(body.revoke_sessions);

    if (!UUID_RE.test(targetUserId)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri user_id." } };
    }

    const existingRes = await supaFetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(targetUserId)}&select=user_id,email,full_name&limit=1`,
      { headers: headers() }
    );
    const target = Array.isArray(existingRes.data) && existingRes.data[0];
    if (!target) {
      return { status: 404, body: { ok: false, error: "Xodim topilmadi." } };
    }

    if (sendRecovery) {
      const recRes = await supaFetch(`${supabaseUrl}/auth/v1/recover`, {
        method: "POST",
        headers: { apikey: anonKey || serviceRoleKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email: target.email }),
      });
      if (!recRes.ok) {
        return {
          status: recRes.status || 400,
          body: { ok: false, error: errMsg(recRes.data, "Tiklash havolasini yuborib bo‘lmadi.") },
        };
      }
      await writeAuditLog(ctx, {
        action: "roles.password.recovery_sent",
        entity_type: "auth.users",
        entity_id: targetUserId,
        details: { email: target.email },
      });
      return {
        status: 200,
        body: { ok: true, message: `${target.email} manziliga parolni tiklash havolasi yuborildi.` },
      };
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      return { status: 400, body: { ok: false, error: "Yangi parol kamida 8 ta belgi bo‘lishi kerak." } };
    }

    const updRes = await supaFetch(
      `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`,
      {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ password: newPassword }),
      }
    );

    if (!updRes.ok) {
      return {
        status: updRes.status || 400,
        body: { ok: false, error: errMsg(updRes.data, "Xodim parolini yangilab bo‘lmadi.") },
      };
    }

    if (revokeSessions) {
      // 7-bosqich SQL funksiyalari mavjud bo'lsa sessiyalarni yopamiz
      const listRes = await supaFetch(`${supabaseUrl}/rest/v1/rpc/admin_list_user_sessions`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ p_user_id: targetUserId }),
      });
      if (listRes.ok && Array.isArray(listRes.data)) {
        for (const s of listRes.data) {
          if (s && s.session_id) {
            await supaFetch(`${supabaseUrl}/rest/v1/rpc/admin_revoke_user_session`, {
              method: "POST",
              headers: headers(),
              body: JSON.stringify({ p_user_id: targetUserId, p_session_id: s.session_id }),
            }).catch(() => {});
          }
        }
      }
    }

    await writeAuditLog(ctx, {
      action: "roles.password.reset_by_admin",
      entity_type: "auth.users",
      entity_id: targetUserId,
      details: { email: target.email, sessions_revoked: revokeSessions },
    });

    return {
      status: 200,
      body: {
        ok: true,
        message: `${target.full_name || target.email} paroli muvaffaqiyatli yangilandi.`,
      },
    };
  }

  // 5. Rol ruxsatini yoqish/o'chirish
  if (action === "roles_toggle_permission") {
    const role = String(body.role || "").trim();
    const permissionKey = String(body.permission_key || "").trim();
    const enabled = Boolean(body.enabled);

    if (!ROLE_SET.has(role) || !PERM_SET.has(permissionKey)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri rol yoki ruxsat kaliti." } };
    }
    if (role === "super_admin" && permissionKey === "roles.manage" && !enabled) {
      return { status: 400, body: { ok: false, error: "Super Admin’dan «Xodimlar va rollar» ruxsatini olib bo‘lmaydi." } };
    }

    let opRes;
    if (enabled) {
      const meta = PERMISSIONS.find((p) => p.key === permissionKey);
      opRes = await supaFetch(`${supabaseUrl}/rest/v1/role_permissions?on_conflict=role,permission_key`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify({
          role,
          permission_key: permissionKey,
          description: meta ? meta.label : permissionKey,
        }),
      });
    } else {
      opRes = await supaFetch(
        `${supabaseUrl}/rest/v1/role_permissions?role=eq.${encodeURIComponent(role)}&permission_key=eq.${encodeURIComponent(permissionKey)}`,
        { method: "DELETE", headers: headers() }
      );
    }

    if (!opRes.ok) {
      return {
        status: opRes.status || 500,
        body: { ok: false, error: errMsg(opRes.data, "Ruxsatni yangilab bo‘lmadi.") },
      };
    }

    await writeAuditLog(ctx, {
      action: "roles.permission.toggled",
      entity_type: "role_permissions",
      entity_id: `${role}:${permissionKey}`,
      new_values: { role, permission_key: permissionKey, enabled },
    });

    return {
      status: 200,
      body: { ok: true, message: "Ruxsat yangilandi." },
    };
  }

  return { status: 400, body: { ok: false, error: `Noma’lum RBAC amali: ${action}` } };
}
