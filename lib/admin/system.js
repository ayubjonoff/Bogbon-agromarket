// lib/admin/system.js
// Bogbon Admin — 9-bosqich: Bildirishnomalar (user_id PK + Telegram test) va tizim sozlamalari (ESM)

import { dispatchNotification, getTelegramEnv } from "./notify.js";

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

const DEFAULT_NOTIFICATIONS = {
  channels: { in_app: true, email: true, telegram: false, sms: false },
  events: {
    new_order: { in_app: true, email: true, telegram: false, sms: false },
    new_customer: { in_app: true, email: false, telegram: false, sms: false },
    low_stock: { in_app: true, email: true, telegram: false, sms: false },
    system_alert: { in_app: true, email: true, telegram: false, sms: false },
  },
  low_stock_threshold: 5,
  alert_email: "",
  telegram_chat_id: "",
  sms_sender: "",
};

const DEFAULT_SYSTEM = {
  id: 1,
  site_status: "active",
  maintenance_message: "Tizimda texnik profilaktika olib borilmoqda. Tez orada qaytamiz.",
  currency: "UZS",
  tax_percent: 0,
  delivery_fee: 0,
  free_delivery_from: 0,
  min_order_amount: 0,
  app_version: "1.0.0",
};

function computeChannels(eventsObj) {
  const values = Object.values(eventsObj || {});
  return {
    in_app: values.some((e) => Boolean(e?.in_app)),
    email: values.some((e) => Boolean(e?.email)),
    telegram: values.some((e) => Boolean(e?.telegram)),
    sms: values.some((e) => Boolean(e?.sms)),
  };
}

export async function handleSystemAction({
  ctx,
  action,
  body = {},
  supabaseUrl,
  serviceRoleKey,
  getAdminHeaders,
  writeAuditLog,
}) {
  const headers = (extra = {}) => ({
    ...getAdminHeaders(serviceRoleKey),
    "Content-Type": "application/json",
    ...extra,
  });

  /* --- A. Bildirishnomalar (user_id PK bo'yicha) --- */
  if (action === "notifications_load") {
    const uid = encodeURIComponent(ctx.user.id);
    const r = await supaFetch(
      `${supabaseUrl}/rest/v1/notification_settings?user_id=eq.${uid}&select=*&limit=1`,
      { headers: headers() }
    );
    if (!r.ok) {
      return {
        status: r.status || 500,
        body: { ok: false, error: errMsg(r.data, "notification_settings jadvalini o‘qib bo‘lmadi.") },
      };
    }

    const rawRow = Array.isArray(r.data) && r.data[0] ? r.data[0] : null;
    const events = { ...DEFAULT_NOTIFICATIONS.events, ...(rawRow?.events || {}) };
    const row = {
      ...DEFAULT_NOTIFICATIONS,
      ...(rawRow || {}),
      user_id: rawRow?.user_id || ctx.user.id,
      events,
      channels: computeChannels(events),
    };

    const tgEnv = getTelegramEnv();
    return {
      status: 200,
      body: {
        ok: true,
        data: {
          settings: row,
          is_super_admin: ctx.isSuperAdmin,
          env_status: {
            telegram_token_set: Boolean(tgEnv.botToken),
            telegram_default_chat_set: Boolean(tgEnv.defaultChatRaw),
          },
        },
      },
    };
  }

  if (action === "notifications_save") {
    if (!ctx.isSuperAdmin) {
      return { status: 403, body: { ok: false, error: "Faqat Super Admin bildirishnoma sozlamalarini o‘zgartira oladi." } };
    }

    const threshold = Number(body.low_stock_threshold ?? 5);
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 10000) {
      return { status: 400, body: { ok: false, error: "Kam qoldiq chegarasi 0 dan 10 000 gacha bo‘lishi kerak." } };
    }

    const events =
      body.events && typeof body.events === "object"
        ? body.events
        : DEFAULT_NOTIFICATIONS.events;
    const channels = computeChannels(events);

    const patch = {
      channels,
      events,
      low_stock_threshold: Math.round(threshold),
      alert_email: String(body.alert_email || "").trim().slice(0, 160) || null,
      telegram_chat_id: String(body.telegram_chat_id || "").trim().slice(0, 200) || null,
      sms_sender: String(body.sms_sender || "").trim().slice(0, 40) || null,
      updated_by: ctx.user.id,
      updated_at: new Date().toISOString(),
    };

    const uid = encodeURIComponent(ctx.user.id);
    let up = await supaFetch(
      `${supabaseUrl}/rest/v1/notification_settings?user_id=eq.${uid}`,
      {
        method: "PATCH",
        headers: headers({ Prefer: "return=representation" }),
        body: JSON.stringify(patch),
      }
    );

    if (up.ok && (!Array.isArray(up.data) || up.data.length === 0)) {
      up = await supaFetch(`${supabaseUrl}/rest/v1/notification_settings?on_conflict=user_id`, {
        method: "POST",
        headers: headers({ Prefer: "resolution=merge-duplicates,return=representation" }),
        body: JSON.stringify({ user_id: ctx.user.id, ...patch }),
      });
    }

    if (!up.ok) {
      return { status: up.status || 500, body: { ok: false, error: errMsg(up.data, "Bildirishnoma sozlamalarini saqlab bo‘lmadi.") } };
    }

    await writeAuditLog(ctx, {
      action: "notifications.updated",
      entity_type: "notification_settings",
      entity_id: ctx.user.id,
      new_values: {
        channels: patch.channels,
        low_stock_threshold: patch.low_stock_threshold,
        telegram_chat_id_set: Boolean(patch.telegram_chat_id),
      },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: Array.isArray(up.data) && up.data[0] ? up.data[0] : { user_id: ctx.user.id, ...patch },
        message: "Bildirishnoma sozlamalari saqlandi.",
      },
    };
  }

  if (action === "notifications_test") {
    if (!ctx.isSuperAdmin) {
      return { status: 403, body: { ok: false, error: "Faqat Super Admin test xabar yubora oladi." } };
    }

    const nowTashkent = new Date().toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" });
    const dispatchRes = await dispatchNotification({
      eventKey: "system_alert",
      title: "Bog‘bon Agromarket — Test bildirishnoma",
      message: `Telegram bildirishnomasi muvaffaqiyatli faollashtirildi.\nAdmin: ${ctx.user.email || "Super Admin"}\nVaqt (Toshkent): ${nowTashkent}`,
      meta: { source: "settings_test" },
      targetUserId: ctx.user.id,
      forceTelegram: true,
      overrideTelegramChatId: body.telegram_chat_id ?? null,
      supabaseUrl,
      serviceRoleKey,
    });

    const firstChannels = dispatchRes.results?.[0]?.channels || [];
    const tg = firstChannels.find((c) => c.channel === "telegram") || null;
    const inApp = firstChannels.find((c) => c.channel === "in_app") || null;

    let message = "Test bajarildi.";
    if (tg?.ok && tg.failed > 0) {
      message = `Telegram: ${tg.sent} ta ID ga yuborildi, ${tg.failed} ta xatolik berdi.`;
    } else if (tg?.ok) {
      message = `Telegram test xabari yuborildi (${tg.sent} ta ID ga).`;
    } else if (tg?.error) {
      message = tg.error;
    }

    return {
      status: 200,
      body: {
        ok: true,
        data: {
          delivered: Boolean(tg?.ok),
          telegram: tg,
          in_app: inApp,
        },
        message,
      },
    };
  }

  /* --- B. Tizim sozlamalari + DB health check --- */
  if (action === "system_load") {
    const t0 = Date.now();
    const r = await supaFetch(
      `${supabaseUrl}/rest/v1/system_settings?id=eq.1&select=*&limit=1`,
      { headers: headers() }
    );
    const latencyMs = Date.now() - t0;

    if (!r.ok) {
      return {
        status: r.status || 500,
        body: { ok: false, error: errMsg(r.data, "system_settings jadvalini o‘qib bo‘lmadi.") },
      };
    }

    const row = Array.isArray(r.data) && r.data[0] ? r.data[0] : DEFAULT_SYSTEM;
    return {
      status: 200,
      body: {
        ok: true,
        data: {
          settings: row,
          is_super_admin: ctx.isSuperAdmin,
          health: { ok: true, latency_ms: latencyMs, checked_at: new Date().toISOString() },
        },
      },
    };
  }

  if (action === "system_health_check") {
    const t0 = Date.now();
    const r = await supaFetch(
      `${supabaseUrl}/rest/v1/admin_users?select=id&limit=1`,
      { headers: headers() }
    );
    const latencyMs = Date.now() - t0;
    return {
      status: 200,
      body: {
        ok: true,
        data: {
          ok: r.ok,
          status: r.status,
          latency_ms: latencyMs,
          checked_at: new Date().toISOString(),
        },
      },
    };
  }

  if (action === "system_save") {
    if (!ctx.isSuperAdmin) {
      return { status: 403, body: { ok: false, error: "Faqat Super Admin tizim sozlamalarini o‘zgartira oladi." } };
    }

    const statusVal = body.site_status === "maintenance" ? "maintenance" : "active";
    const tax = Number(body.tax_percent ?? 0);
    const deliveryFee = Number(body.delivery_fee ?? 0);
    const freeFrom = Number(body.free_delivery_from ?? 0);
    const minOrder = Number(body.min_order_amount ?? 0);

    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      return { status: 400, body: { ok: false, error: "Soliq foizi 0 dan 100 gacha bo‘lishi kerak." } };
    }
    if ([deliveryFee, freeFrom, minOrder].some((n) => !Number.isFinite(n) || n < 0)) {
      return { status: 400, body: { ok: false, error: "Summalar manfiy bo‘lmasligi kerak." } };
    }

    const payload = {
      id: 1,
      site_status: statusVal,
      maintenance_message: String(body.maintenance_message || DEFAULT_SYSTEM.maintenance_message).trim().slice(0, 400),
      currency: String(body.currency || "UZS").trim().toUpperCase().slice(0, 8),
      tax_percent: tax,
      delivery_fee: deliveryFee,
      free_delivery_from: freeFrom,
      min_order_amount: minOrder,
      app_version: String(body.app_version || "1.0.0").trim().slice(0, 24),
      updated_by: ctx.user.id,
      updated_at: new Date().toISOString(),
    };

    const up = await supaFetch(`${supabaseUrl}/rest/v1/system_settings?on_conflict=id`, {
      method: "POST",
      headers: headers({ Prefer: "resolution=merge-duplicates,return=representation" }),
      body: JSON.stringify(payload),
    });

    if (!up.ok) {
      return { status: up.status || 500, body: { ok: false, error: errMsg(up.data, "Tizim sozlamalarini saqlab bo‘lmadi.") } };
    }

    await writeAuditLog(ctx, {
      action: "system.updated",
      entity_type: "system_settings",
      entity_id: "1",
      new_values: {
        site_status: payload.site_status,
        currency: payload.currency,
        tax_percent: payload.tax_percent,
        delivery_fee: payload.delivery_fee,
      },
    });

    return {
      status: 200,
      body: {
        ok: true,
        data: Array.isArray(up.data) && up.data[0] ? up.data[0] : payload,
        message: "Tizim sozlamalari saqlandi.",
      },
    };
  }

  return { status: 400, body: { ok: false, error: `Noma’lum tizim amali: ${action}` } };
}
