// lib/admin/notify.js
// Bogbon Admin — Markaziy bildirishnoma yuboruvchi (Telegram ko'p ID + Panel in_app)

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function getTelegramEnv() {
  const botToken = String(
    process.env.TELEGRAM_BOT_TOKEN || process.env.TG_BOT_TOKEN || ""
  ).trim();

  const defaultChatRaw = String(
    process.env.TELEGRAM_CHAT_ID ||
      process.env.TG_CHAT_ID ||
      process.env.TELEGRAM_ADMIN_ID ||
      process.env.TELEGRAM_ADMIN_CHAT_ID ||
      ""
  ).trim();

  return { botToken, defaultChatRaw };
}

export function parseChatIds(raw) {
  const tokens = String(raw || "")
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const ids = [];
  const invalid = [];

  for (const t of tokens) {
    if (/^-?\d{5,20}$/.test(t)) {
      if (!ids.includes(t)) ids.push(t);
    } else {
      invalid.push(t);
    }
  }
  return { ids, invalid };
}

async function sendTelegramOne({ botToken, chatId, title, message }) {
  const text = `<b>${escHtml(title)}</b>\n\n${escHtml(message)}`;
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    return {
      chat_id: chatId,
      ok: false,
      error: String(data.description || `HTTP ${res.status}`),
    };
  }
  return {
    chat_id: chatId,
    ok: true,
    message_id: data.result?.message_id || null,
  };
}

export async function dispatchNotification({
  eventKey,
  title,
  message,
  meta = {},
  targetUserId = null,
  forceTelegram = false,
  overrideTelegramChatId = null,
  supabaseUrl = process.env.SUPABASE_URL,
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY,
}) {
  const { botToken, defaultChatRaw } = getTelegramEnv();

  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
  };

  let rows = [];
  if (supabaseUrl && serviceRoleKey) {
    const filter = targetUserId
      ? `?user_id=eq.${encodeURIComponent(targetUserId)}&select=*`
      : `?select=*`;
    const cfgRes = await fetch(
      `${supabaseUrl}/rest/v1/notification_settings${filter}`,
      { headers }
    );
    if (cfgRes.ok) {
      const parsed = await cfgRes.json().catch(() => []);
      if (Array.isArray(parsed)) rows = parsed;
    }
  }

  if (!rows.length && forceTelegram) {
    rows = [
      {
        user_id: targetUserId || null,
        events: { [eventKey]: { in_app: false, telegram: true } },
        telegram_chat_id: String(overrideTelegramChatId || "").trim() || null,
      },
    ];
  }

  if (!rows.length) {
    return {
      ok: true,
      delivered: false,
      results: [],
      note: "notification_settings qatori topilmadi.",
    };
  }

  const results = [];
  let anyTelegramSent = false;

  for (const row of rows) {
    const evCfg = row.events?.[eventKey] || {};
    const channelResults = [];

    // 1. Panel (in_app)
    if (evCfg.in_app && row.user_id && supabaseUrl && serviceRoleKey) {
      try {
        const r = await fetch(`${supabaseUrl}/rest/v1/admin_notifications`, {
          method: "POST",
          headers: { ...headers, Prefer: "return=minimal" },
          body: JSON.stringify({
            recipient_user_id: row.user_id,
            event_key: eventKey,
            title: String(title).slice(0, 160),
            message: String(message).slice(0, 1000),
            meta,
          }),
        });
        channelResults.push({
          channel: "in_app",
          ok: r.ok,
          status: r.status,
          error: r.ok ? null : "admin_notifications jadvaliga yozib bo‘lmadi (2-qadam SQL ni tekshiring).",
        });
      } catch (err) {
        channelResults.push({
          channel: "in_app",
          ok: false,
          error: String(err?.message || "Panel xatosi"),
        });
      }
    }

    // 2. Telegram (ko'p Chat ID qo'llab-quvvatlanadi)
    if (forceTelegram || evCfg.telegram) {
      const overrideStr = String(overrideTelegramChatId ?? "").trim();
      const rowChatStr = String(row.telegram_chat_id ?? "").trim();
      const rawChatSource = overrideStr || rowChatStr || defaultChatRaw;
      const { ids, invalid } = parseChatIds(rawChatSource);

      if (!botToken) {
        channelResults.push({
          channel: "telegram",
          ok: false,
          skipped: true,
          sent: 0,
          failed: 0,
          details: [],
          invalid_ids: invalid,
          error: "Vercel’da TELEGRAM_BOT_TOKEN (yoki TG_BOT_TOKEN) topilmadi.",
        });
      } else if (!ids.length) {
        channelResults.push({
          channel: "telegram",
          ok: false,
          skipped: true,
          sent: 0,
          failed: 0,
          details: [],
          invalid_ids: invalid,
          error: invalid.length
            ? `Noto‘g‘ri Chat ID formati: ${invalid.join(", ")}. Faqat raqamli ID kiriting.`
            : "Telegram Chat ID kiritilmagan (maydonga yozing yoki Vercel’da TELEGRAM_CHAT_ID sozlang).",
        });
      } else {
        const settled = await Promise.all(
          ids.map((chatId) =>
            sendTelegramOne({ botToken, chatId, title, message }).catch((err) => ({
              chat_id: chatId,
              ok: false,
              error: String(err?.message || "So‘rov xatosi"),
            }))
          )
        );
        const sent = settled.filter((s) => s.ok).length;
        const failed = settled.length - sent;
        if (sent > 0) anyTelegramSent = true;
        channelResults.push({
          channel: "telegram",
          ok: sent > 0,
          sent,
          failed,
          invalid_ids: invalid,
          details: settled,
          error:
            sent === 0 && settled[0]
              ? `${settled[0].chat_id}: ${settled[0].error}`
              : null,
        });
      }
    }

    results.push({
      user_id: row.user_id,
      channels: channelResults,
    });
  }

  return {
    ok: true,
    delivered: anyTelegramSent,
    results,
  };
}
