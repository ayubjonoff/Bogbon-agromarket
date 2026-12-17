"use strict";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OTP_RE = /^\d{6}$/;

function decodeJwtPayload(token) {
  try {
    if (typeof token !== "string") return {};
    const parts = token.split(".");
    if (parts.length < 2) return {};
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
  } catch (_) {
    return {};
  }
}

function getClientIp(req) {
  try {
    const fwd = req && req.headers && req.headers["x-forwarded-for"];
    if (fwd) return String(fwd).split(",")[0].trim().slice(0, 64);
    const real = req && req.headers && req.headers["x-real-ip"];
    if (real) return String(real).trim().slice(0, 64);
    return String((req && req.socket && req.socket.remoteAddress) || "").slice(0, 64);
  } catch (_) {
    return "";
  }
}

function getUserAgent(req) {
  try {
    return String((req && req.headers && req.headers["user-agent"]) || "").slice(0, 300);
  } catch (_) {
    return "";
  }
}

function normalizeQrDataUrl(qrRaw) {
  const s = String(qrRaw || "").trim();
  if (!s) return "";
  if (/^data:image\/(svg\+xml|png|jpeg|webp)[;,]/i.test(s)) return s;
  if (s.startsWith("<svg")) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
  }
  return "";
}

function extractErrorMessage(data, fallback) {
  if (!data || typeof data !== "object") return fallback;
  return String(
    data.msg || data.message || data.error_description || data.error || fallback
  );
}

function isMissingMigrationError(res) {
  const code = res && res.data && String(res.data.code || "");
  const msg = String((res && res.data && (res.data.message || res.data.error)) || "").toLowerCase();
  return (
    code === "PGRST202" ||
    code === "42883" ||
    code === "42P01" ||
    msg.includes("could not find the function") ||
    msg.includes("does not exist")
  );
}

async function supabaseFetch(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (_) {
      data = null;
    }
  }
  return { ok: res.ok, status: res.status, data, raw: text };
}

function authHeaders(apiKey, bearerToken) {
  return {
    apikey: apiKey,
    Authorization: `Bearer ${bearerToken}`,
    "Content-Type": "application/json",
  };
}

async function fetchAuthUser(supabaseUrl, apiKey, userToken) {
  return supabaseFetch(`${supabaseUrl}/auth/v1/user`, {
    method: "GET",
    headers: authHeaders(apiKey, userToken),
  });
}

async function callRpc(supabaseUrl, serviceKey, fnName, args) {
  return supabaseFetch(`${supabaseUrl}/rest/v1/rpc/${fnName}`, {
    method: "POST",
    headers: authHeaders(serviceKey, serviceKey),
    body: JSON.stringify(args || {}),
  });
}

async function logSecurityEvent(supabaseUrl, serviceKey, payload) {
  if (!serviceKey || !payload || !payload.userId) return;
  try {
    await supabaseFetch(`${supabaseUrl}/rest/v1/admin_security_events`, {
      method: "POST",
      headers: Object.assign({}, authHeaders(serviceKey, serviceKey), {
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({
        user_id: payload.userId,
        event_type: String(payload.eventType || "event").slice(0, 64),
        status: ["success", "warning", "error"].includes(payload.status) ? payload.status : "success",
        ip_address: payload.ip || null,
        user_agent: payload.userAgent || null,
        details: payload.details && typeof payload.details === "object" ? payload.details : {},
      }),
    });
  } catch (_) {
    // Jurnal jadvali hali yaratilmagan bo'lsa asosiy amal to'xtab qolmasin
  }
}

async function verifyTotpCode(supabaseUrl, apiKey, userToken, factorId, code) {
  const chRes = await supabaseFetch(`${supabaseUrl}/auth/v1/factors/${factorId}/challenge`, {
    method: "POST",
    headers: authHeaders(apiKey, userToken),
    body: JSON.stringify({}),
  });
  if (!chRes.ok || !chRes.data || !chRes.data.id) {
    return {
      ok: false,
      status: chRes.status || 400,
      error: extractErrorMessage(chRes.data, "2FA challenge yaratishda xatolik."),
    };
  }

  const vRes = await supabaseFetch(`${supabaseUrl}/auth/v1/factors/${factorId}/verify`, {
    method: "POST",
    headers: authHeaders(apiKey, userToken),
    body: JSON.stringify({
      challenge_id: chRes.data.id,
      code: String(code),
    }),
  });

  if (!vRes.ok || !vRes.data) {
    return {
      ok: false,
      status: vRes.status || 400,
      error: extractErrorMessage(vRes.data, "6 xonali 2FA kodi noto‘g‘ri yoki muddati o‘tgan."),
    };
  }

  return { ok: true, data: vRes.data };
}

function normalizeFactors(rawFactors) {
  if (!Array.isArray(rawFactors)) return [];
  return rawFactors
    .filter((f) => f && f.id)
    .map((f) => ({
      id: f.id,
      friendly_name: f.friendly_name || "Authenticator",
      factor_type: f.factor_type || "totp",
      status: f.status || "unverified",
      created_at: f.created_at || null,
      updated_at: f.updated_at || null,
    }));
}

async function handleSecurityAction(ctx) {
  const {
    req,
    user,
    userToken,
    action,
    body = {},
    supabaseUrl: passedUrl,
    serviceKey: passedServiceKey,
    anonKey: passedAnonKey,
  } = ctx || {};

  const supabaseUrl = String(passedUrl || process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const serviceKey = String(passedServiceKey || process.env.SUPABASE_SERVICE_ROLE_KEY || "");
  const anonKey = String(
    passedAnonKey ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      serviceKey
  );
  const authApiKey = anonKey || serviceKey;

  if (!supabaseUrl || !authApiKey || !user || !user.id || !userToken) {
    return {
      status: 401,
      body: { ok: false, error: "Xavfsizlik bo‘limi uchun tizimga qayta kiring." },
    };
  }

  const ip = getClientIp(req);
  const userAgent = getUserAgent(req);
  const jwt = decodeJwtPayload(userToken);
  const currentSessionId = typeof jwt.session_id === "string" ? jwt.session_id : null;
  const currentAal = jwt.aal === "aal2" ? "aal2" : "aal1";

  /* 1. Umumiy xavfsizlik holati */
  if (action === "security_overview") {
    const userRes = await fetchAuthUser(supabaseUrl, authApiKey, userToken);
    if (!userRes.ok || !userRes.data) {
      return {
        status: userRes.status || 401,
        body: { ok: false, error: extractErrorMessage(userRes.data, "Foydalanuvchi ma’lumotlarini olib bo‘lmadi.") },
      };
    }

    const factors = normalizeFactors(userRes.data.factors);
    const mfaEnabled = factors.some((f) => f.factor_type === "totp" && f.status === "verified");

    let sessionsReady = false;
    let sessions = [];
    let historyReady = false;
    let history = [];
    let migrationMissing = false;

    if (serviceKey) {
      const [sessRes, histRes] = await Promise.all([
        callRpc(supabaseUrl, serviceKey, "admin_list_user_sessions", { p_user_id: user.id }),
        callRpc(supabaseUrl, serviceKey, "admin_list_security_history", {
          p_user_id: user.id,
          p_limit: 40,
        }),
      ]);

      if (sessRes.ok && Array.isArray(sessRes.data)) {
        sessionsReady = true;
        sessions = sessRes.data.map((s) => ({
          session_id: s.session_id,
          created_at: s.created_at,
          updated_at: s.updated_at,
          refreshed_at: s.refreshed_at,
          user_agent: s.user_agent || "",
          ip: s.ip || "",
          aal: s.aal === "aal2" ? "aal2" : "aal1",
          not_after: s.not_after || null,
          is_current: Boolean(currentSessionId && s.session_id === currentSessionId),
        }));
      } else if (isMissingMigrationError(sessRes)) {
        migrationMissing = true;
      }

      if (histRes.ok && Array.isArray(histRes.data)) {
        historyReady = true;
        history = histRes.data;
      } else if (isMissingMigrationError(histRes)) {
        migrationMissing = true;
      }
    }

    return {
      status: 200,
      body: {
        ok: true,
        data: {
          email: userRes.data.email || user.email || "",
          last_sign_in_at: userRes.data.last_sign_in_at || null,
          current_session_id: currentSessionId,
          current_aal: currentAal,
          current_user_agent: userAgent,
          current_ip: ip,
          mfa_enabled: mfaEnabled,
          factors,
          sessions_ready: sessionsReady,
          sessions,
          history_ready: historyReady,
          history,
          migration_missing: migrationMissing || (!serviceKey),
          password_min_length: 8,
        },
      },
    };
  }

  /* 2. Parolni almashtirish */
  if (action === "security_change_password") {
    const currentPassword = String(body.current_password || "");
    const newPassword = String(body.new_password || "");
    const mfaCode = String(body.mfa_code || "").replace(/\s+/g, "");

    if (!currentPassword) {
      return { status: 400, body: { ok: false, error: "Joriy parolni kiriting." } };
    }
    if (newPassword.length < 8) {
      return { status: 400, body: { ok: false, error: "Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak." } };
    }
    if (newPassword.length > 128) {
      return { status: 400, body: { ok: false, error: "Yangi parol juda uzun (maks. 128 belgi)." } };
    }
    if (newPassword === currentPassword) {
      return { status: 400, body: { ok: false, error: "Yangi parol joriy paroldan farq qilishi kerak." } };
    }

    const userRes = await fetchAuthUser(supabaseUrl, authApiKey, userToken);
    if (!userRes.ok || !userRes.data || !userRes.data.email) {
      return { status: 401, body: { ok: false, error: "Sessiya yaroqsiz. Qayta kiring." } };
    }

    // Joriy parolni Supabase Auth orqali tekshiramiz
    const reauthRes = await supabaseFetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: authApiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: userRes.data.email,
        password: currentPassword,
      }),
    });

    if (!reauthRes.ok || !reauthRes.data || !reauthRes.data.access_token) {
      await logSecurityEvent(supabaseUrl, serviceKey, {
        userId: user.id,
        eventType: "password_change_failed",
        status: "warning",
        ip,
        userAgent,
        details: { reason: "wrong_current_password" },
      });
      return { status: 400, body: { ok: false, error: "Joriy parol noto‘g‘ri." } };
    }

    let updateToken = reauthRes.data.access_token;
    const factors = normalizeFactors(userRes.data.factors);
    const verifiedTotp = factors.find((f) => f.factor_type === "totp" && f.status === "verified");

    if (verifiedTotp && mfaCode) {
      if (!OTP_RE.test(mfaCode)) {
        return { status: 400, body: { ok: false, error: "2FA kodi 6 ta raqamdan iborat bo‘lishi kerak." } };
      }
      const mfaVerify = await verifyTotpCode(supabaseUrl, authApiKey, updateToken, verifiedTotp.id, mfaCode);
      if (!mfaVerify.ok) {
        return { status: 400, body: { ok: false, error: mfaVerify.error } };
      }
      if (mfaVerify.data.access_token) updateToken = mfaVerify.data.access_token;
    }

    const updateRes = await supabaseFetch(`${supabaseUrl}/auth/v1/user`, {
      method: "PUT",
      headers: authHeaders(authApiKey, updateToken),
      body: JSON.stringify({ password: newPassword }),
    });

    if (!updateRes.ok) {
      const rawErr = extractErrorMessage(updateRes.data, "Parolni yangilashda xatolik yuz berdi.");
      const needsAal2 =
        rawErr.toLowerCase().includes("aal2") ||
        (updateRes.data && updateRes.data.error_code === "insufficient_aal");

      if (needsAal2 && verifiedTotp) {
        return {
          status: 403,
          body: {
            ok: false,
            code: "MFA_REQUIRED",
            error: "2FA yoqilgan: parolni almashtirish uchun 6 xonali Authenticator kodini ham kiriting.",
          },
        };
      }
      return { status: updateRes.status || 400, body: { ok: false, error: rawErr } };
    }

    await logSecurityEvent(supabaseUrl, serviceKey, {
      userId: user.id,
      eventType: "password_changed",
      status: "success",
      ip,
      userAgent,
      details: { via_mfa: Boolean(verifiedTotp && mfaCode) },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: { updated: true },
        message: "Parol muvaffaqiyatli yangilandi.",
      },
    };
  }

  /* 3. 2FA (TOTP) ro'yxatdan o'tkazishni boshlash */
  if (action === "security_mfa_enroll") {
    const friendlyName = String(body.friendly_name || "Bogbon Admin")
      .trim()
      .replace(/[^\w\s\-().‘'’]/g, "")
      .slice(0, 48) || "Bogbon Admin";

    // Tugallanmagan (unverified) eski urinishlarni tozalash
    const userRes = await fetchAuthUser(supabaseUrl, authApiKey, userToken);
    if (userRes.ok && userRes.data) {
      const existing = normalizeFactors(userRes.data.factors);
      for (const f of existing) {
        if (f.factor_type === "totp" && f.status !== "verified") {
          await supabaseFetch(`${supabaseUrl}/auth/v1/factors/${f.id}`, {
            method: "DELETE",
            headers: authHeaders(authApiKey, userToken),
          });
        }
      }
    }

    const enrollRes = await supabaseFetch(`${supabaseUrl}/auth/v1/factors`, {
      method: "POST",
      headers: authHeaders(authApiKey, userToken),
      body: JSON.stringify({
        factor_type: "totp",
        friendly_name: friendlyName,
        issuer: "Bogbon Agromarket",
      }),
    });

    if (!enrollRes.ok || !enrollRes.data || !enrollRes.data.id) {
      const msg = extractErrorMessage(
        enrollRes.data,
        "2FA ni yoqib bo‘lmadi. Supabase Dashboard → Authentication → MFA bo‘limida TOTP yoqilganini tekshiring."
      );
      return { status: enrollRes.status || 400, body: { ok: false, error: msg } };
    }

    const totp = enrollRes.data.totp || {};
    await logSecurityEvent(supabaseUrl, serviceKey, {
      userId: user.id,
      eventType: "mfa_enroll_started",
      status: "success",
      ip,
      userAgent,
      details: { factor_id: enrollRes.data.id, friendly_name: friendlyName },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: {
          factor_id: enrollRes.data.id,
          friendly_name: enrollRes.data.friendly_name || friendlyName,
          secret: totp.secret || "",
          uri: totp.uri || "",
          qr_data_url: normalizeQrDataUrl(totp.qr_code),
        },
      },
    };
  }

  /* 4. 2FA (TOTP) kodini tasdiqlash va yoqish */
  if (action === "security_mfa_verify") {
    const factorId = String(body.factor_id || "").trim();
    const code = String(body.code || "").replace(/\s+/g, "");

    if (!UUID_RE.test(factorId)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri 2FA factor identifikatori." } };
    }
    if (!OTP_RE.test(code)) {
      return { status: 400, body: { ok: false, error: "6 xonali raqamli kod kiriting." } };
    }

    const verify = await verifyTotpCode(supabaseUrl, authApiKey, userToken, factorId, code);
    if (!verify.ok) {
      await logSecurityEvent(supabaseUrl, serviceKey, {
        userId: user.id,
        eventType: "mfa_verify_failed",
        status: "warning",
        ip,
        userAgent,
        details: { factor_id: factorId },
      });
      return { status: verify.status, body: { ok: false, error: verify.error } };
    }

    await logSecurityEvent(supabaseUrl, serviceKey, {
      userId: user.id,
      eventType: "mfa_enabled",
      status: "success",
      ip,
      userAgent,
      details: { factor_id: factorId },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: {
          verified: true,
          aal: "aal2",
          access_token: verify.data.access_token || null,
          refresh_token: verify.data.refresh_token || null,
          expires_in: verify.data.expires_in || null,
        },
        message: "Ikki bosqichli autentifikatsiya (2FA) muvaffaqiyatli yoqildi.",
      },
    };
  }

  /* 5. 2FA (TOTP) ni o'chirish */
  if (action === "security_mfa_disable") {
    const factorId = String(body.factor_id || "").trim();
    const code = String(body.code || "").replace(/\s+/g, "");

    if (!UUID_RE.test(factorId)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri 2FA factor identifikatori." } };
    }

    const userRes = await fetchAuthUser(supabaseUrl, authApiKey, userToken);
    if (!userRes.ok || !userRes.data) {
      return { status: 401, body: { ok: false, error: "Foydalanuvchi ma’lumotlarini olib bo‘lmadi." } };
    }

    const target = normalizeFactors(userRes.data.factors).find((f) => f.id === factorId);
    if (!target) {
      return { status: 404, body: { ok: false, error: "Bunday 2FA omil topilmadi." } };
    }

    let deleteToken = userToken;
    if (target.status === "verified") {
      if (!OTP_RE.test(code)) {
        return {
          status: 400,
          body: { ok: false, error: "2FA ni o‘chirish uchun joriy 6 xonali Authenticator kodini kiriting." },
        };
      }
      const verify = await verifyTotpCode(supabaseUrl, authApiKey, userToken, factorId, code);
      if (!verify.ok) {
        return { status: verify.status, body: { ok: false, error: verify.error } };
      }
      if (verify.data.access_token) deleteToken = verify.data.access_token;
    }

    const delRes = await supabaseFetch(`${supabaseUrl}/auth/v1/factors/${factorId}`, {
      method: "DELETE",
      headers: authHeaders(authApiKey, deleteToken),
    });

    if (!delRes.ok) {
      return {
        status: delRes.status || 400,
        body: { ok: false, error: extractErrorMessage(delRes.data, "2FA ni o‘chirishda xatolik yuz berdi.") },
      };
    }

    await logSecurityEvent(supabaseUrl, serviceKey, {
      userId: user.id,
      eventType: "mfa_disabled",
      status: "warning",
      ip,
      userAgent,
      details: { factor_id: factorId, friendly_name: target.friendly_name },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: { disabled: true, factor_id: factorId },
        message: "Ikki bosqichli autentifikatsiya (2FA) o‘chirildi.",
      },
    };
  }

  /* 6. Bitta sessiyani tugatish */
  if (action === "security_revoke_session") {
    const sessionId = String(body.session_id || "").trim();
    if (!UUID_RE.test(sessionId)) {
      return { status: 400, body: { ok: false, error: "Noto‘g‘ri sessiya identifikatori." } };
    }
    if (currentSessionId && sessionId === currentSessionId) {
      return {
        status: 400,
        body: { ok: false, error: "Joriy sessiyani bu yerdan emas, «Chiqish» tugmasi orqali tugating." },
      };
    }
    if (!serviceKey) {
      return { status: 500, body: { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY sozlanmagan." } };
    }

    const rpcRes = await callRpc(supabaseUrl, serviceKey, "admin_revoke_user_session", {
      p_user_id: user.id,
      p_session_id: sessionId,
    });

    if (!rpcRes.ok) {
      if (isMissingMigrationError(rpcRes)) {
        return {
          status: 409,
          body: {
            ok: false,
            error: "Sessiyalarni boshqarish uchun 7-bosqich SQL faylini Supabase SQL Editor’da ishga tushiring.",
          },
        };
      }
      return {
        status: 500,
        body: { ok: false, error: extractErrorMessage(rpcRes.data, "Sessiyani tugatib bo‘lmadi.") },
      };
    }

    await logSecurityEvent(supabaseUrl, serviceKey, {
      userId: user.id,
      eventType: "session_revoked",
      status: "warning",
      ip,
      userAgent,
      details: { session_id: sessionId },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: { revoked: Boolean(rpcRes.data), session_id: sessionId },
        message: rpcRes.data ? "Sessiya muvaffaqiyatli tugatildi." : "Sessiya allaqachon yopilgan.",
      },
    };
  }

  /* 7. Boshqa barcha sessiyalarni tugatish (SQL siz ham ishlaydi) */
  if (action === "security_revoke_other_sessions") {
    const outRes = await supabaseFetch(`${supabaseUrl}/auth/v1/logout?scope=others`, {
      method: "POST",
      headers: authHeaders(authApiKey, userToken),
    });

    if (!outRes.ok) {
      return {
        status: outRes.status || 400,
        body: {
          ok: false,
          error: extractErrorMessage(outRes.data, "Boshqa sessiyalarni tugatishda xatolik yuz berdi."),
        },
      };
    }

    await logSecurityEvent(supabaseUrl, serviceKey, {
      userId: user.id,
      eventType: "other_sessions_revoked",
      status: "warning",
      ip,
      userAgent,
      details: {},
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: { revoked_others: true },
        message: "Boshqa barcha qurilmalardagi sessiyalar tugatildi.",
      },
    };
  }

  return {
    status: 400,
    body: { ok: false, error: `Noma’lum xavfsizlik amali: ${action}` },
  };
}

module.exports = { handleSecurityAction };
