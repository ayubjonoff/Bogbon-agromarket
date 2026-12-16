// api/admin/login.js
// Bogbon Agromarket — Faqat tasdiqlangan administratorlar uchun kirish API

import { getSupabaseServerConfig, getAdminHeaders } from "./_auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Faqat POST so‘roviga ruxsat etiladi." });
  }

  const { supabaseUrl, serviceRoleKey, anonKey } = getSupabaseServerConfig();
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({
      error: "Serverda Supabase muhit o‘zgaruvchilari sozlanmagan.",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const action = body.action || "login";

    // Refresh token orqali sessiyani yangilash
    if (action === "refresh") {
      const refreshToken = String(body.refresh_token || "").trim();
      if (!refreshToken) {
        return res.status(400).json({ error: "Refresh token topilmadi." });
      }

      const refreshRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      const refreshData = await refreshRes.json().catch(() => ({}));
      if (!refreshRes.ok || !refreshData.access_token) {
        return res.status(401).json({ error: "Sessiyani yangilab bo‘lmadi. Qayta kiring." });
      }

      return res.status(200).json({
        access_token: refreshData.access_token,
        refresh_token: refreshData.refresh_token,
        expires_at: refreshData.expires_at,
      });
    }

    // Email va parol bilan kirish
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Email va parolni kiriting." });
    }

    const authRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const authData = await authRes.json().catch(() => ({}));
    if (!authRes.ok || !authData.access_token || !authData.user) {
      return res.status(401).json({
        error: "Email yoki parol noto‘g‘ri.",
      });
    }

    // Oddiy foydalanuvchini admin panelga kiritmaslik
    const adminCheck = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        authData.user.id
      )}&is_active=eq.true&select=id,role,full_name,email`,
      { headers: getAdminHeaders(serviceRoleKey) }
    );

    const adminRows = adminCheck.ok ? await adminCheck.json() : [];
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return res.status(403).json({
        error: "Kirish rad etildi: ushbu foydalanuvchi administratorlar ro‘yxatida mavjud emas.",
      });
    }

    return res.status(200).json({
      access_token: authData.access_token,
      refresh_token: authData.refresh_token,
      expires_at: authData.expires_at,
      admin: adminRows[0],
    });
  } catch (_) {
    return res.status(500).json({ error: "Kirish serverida xatolik yuz berdi." });
  }
}
