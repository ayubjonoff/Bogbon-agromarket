// api/admin/login.js
// Bogbon Admin — Administrator kirishi, sessiyani yangilash va Settings router (ESM)

import { getSupabaseServerConfig, getAdminHeaders } from "./_auth.js";
import handleSettings from "../../lib/admin/settings.js";

export default async function handler(req, res) {
  // Vercel API limitini oshirmaslik uchun /api/admin/settings -> lib/admin/settings.js
  const reqUrl = String(req.url || "");
  const queryIndex = reqUrl.indexOf("?");
  const pathname = queryIndex >= 0 ? reqUrl.slice(0, queryIndex) : reqUrl;
  const routeParam =
    req.query?.__route ||
    (queryIndex >= 0 ? new URLSearchParams(reqUrl.slice(queryIndex + 1)).get("__route") : "");

  if (routeParam === "settings" || pathname === "/api/admin/settings") {
    return handleSettings(req, res, { getSupabaseServerConfig, getAdminHeaders });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Faqat POST so‘rovi qabul qilinadi." });
  }

  const { supabaseUrl, serviceRoleKey, anonKey } = getSupabaseServerConfig();
  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({
      ok: false,
      error: "Serverda Supabase muhit o‘zgaruvchilari sozlanmagan.",
    });
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  } catch (_) {
    return res.status(400).json({ ok: false, error: "So‘rov ma'lumotlari noto‘g‘ri formatda." });
  }

  const refreshToken = String(body.refresh_token || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  try {
    let tokenUrl = `${supabaseUrl}/auth/v1/token?grant_type=password`;
    let authPayload = { email, password };

    if (refreshToken && !password) {
      tokenUrl = `${supabaseUrl}/auth/v1/token?grant_type=refresh_token`;
      authPayload = { refresh_token: refreshToken };
    } else if (!email || !password) {
      return res.status(400).json({ ok: false, error: "Email va parolni kiriting." });
    }

    const authRes = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        apikey: anonKey || serviceRoleKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(authPayload),
    });

    const authData = await authRes.json().catch(() => ({}));

    if (!authRes.ok || !authData.access_token || !authData.user) {
      const rawMsg = String(
        authData?.error_description || authData?.msg || authData?.message || ""
      ).toLowerCase();

      let uzError = "Email yoki parol noto‘g‘ri. Qayta tekshirib kiriting.";
      if (rawMsg.includes("email not confirmed")) {
        uzError = "Email tasdiqlanmagan. Supabase Users bo‘limida Auto Confirm yoqing.";
      } else if (rawMsg.includes("refresh")) {
        uzError = "Sessiya muddati tugagan. Qayta tizimga kiring.";
      } else if (rawMsg.includes("too many")) {
        uzError = "Juda ko‘p urinish bo‘ldi. 1 daqiqa kutib qayta urinib ko‘ring.";
      }

      return res.status(401).json({ ok: false, error: uzError });
    }

    // Administratorlar jadvalidan tekshirish
    const adminCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        authData.user.id
      )}&is_active=eq.true&select=id,user_id,role,full_name,email`,
      { headers: getAdminHeaders(serviceRoleKey) }
    );

    const adminRows = adminCheckRes.ok ? await adminResJsonSafe(adminCheckRes) : [];
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return res.status(403).json({
        ok: false,
        error: "Kirish rad etildi: ushbu foydalanuvchi administratorlar ro‘yxatida mavjud emas.",
      });
    }

    const sessionPayload = {
      access_token: authData.access_token,
      refresh_token: authData.refresh_token || refreshToken || "",
      expires_in: authData.expires_in || 3600,
      expires_at: Date.now() + (Number(authData.expires_in || 3600) - 60) * 1000,
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
      admin: adminRows[0],
    };

    return res.status(200).json({
      ok: true,
      ...sessionPayload,
      data: sessionPayload,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || "Kirish vaqtida server xatoligi yuz berdi.",
    });
  }
}

async function adminResJsonSafe(res) {
  try {
    return await res.json();
  } catch (_) {
    return [];
  }
}
