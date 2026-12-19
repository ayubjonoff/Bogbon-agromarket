// js/account/notifications-sync.js
// Bogbon Smart Farmer — 3 & 4-bosqich: API sinxronizatsiya + Supabase Realtime

(function (global) {
  "use strict";

  let activeToken = "";
  let activeUserId = "";
  let rtChannel = null;

  function getSb() {
    return global.BogbonAuth?.getClient?.() || global.supabaseClient || null;
  }

  async function apiCall(method, payload) {
    if (!activeToken) return null;
    const opts = {
      method,
      headers: {
        Authorization: "Bearer " + activeToken,
        "Content-Type": "application/json",
      },
    };
    if (method === "POST") opts.body = JSON.stringify(payload || {});
    const res = await fetch("/api/account/notifications", opts);
    return res.json().catch(() => null);
  }

  function isWithinDnd(prefs) {
    if (!prefs?.dnd_enabled) return false;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    const [sh, sm] = String(prefs.dnd_start || "22:00").split(":").map(Number);
    const [eh, em] = String(prefs.dnd_end || "07:00").split(":").map(Number);
    const start = sh * 60 + sm;
    const end = eh * 60 + em;
    if (start === end) return false;
    return start < end ? cur >= start && cur < end : cur >= start || cur < end;
  }

  function handleIncomingRealtime(row) {
    if (!row || !global.BogbonNotifications) return;
    const prefs = global.BogbonNotifications.getPrefs();
    if (prefs.in_app === false) return;
    if (prefs.categories && prefs.categories[row.category] === false) return;
    if (prefs.important_only && row.priority === "normal") return;

    const dnd = isWithinDnd(prefs);
    if (dnd && !(prefs.dnd_allow_critical && row.priority === "critical")) {
      global.BogbonNotifications.prependItem(row);
      return;
    }

    global.BogbonNotifications.prependItem(row);
    global.showToast?.(row.title);

    // 6-bosqichdagi ovoz moduli ulangan bo'lsa ijro etadi
    if (prefs.sound_enabled && typeof global.BogbonNotifAudio?.playForNotification === "function") {
      global.BogbonNotifAudio.playForNotification(row, prefs);
    }
  }

  function bindRealtime(sb, userId) {
    if (rtChannel) return;
    rtChannel = sb
      .channel("public:notifications:" + userId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => handleIncomingRealtime(payload.new)
      )
      .subscribe();
  }

  async function initSync() {
    const sb = getSb();
    if (!sb || !global.BogbonNotifications) return;

    const { data } = await sb.auth.getSession();
    const session = data?.session;
    if (!session?.user || !session.access_token) return;

    activeToken = session.access_token;
    activeUserId = session.user.id;

    // 1. Hooklarni ulash
    global.BogbonNotifications.onMarkRead = (id) => apiCall("POST", { action: "mark_read", id });
    global.BogbonNotifications.onMarkAllRead = () => apiCall("POST", { action: "mark_all_read" });
    global.BogbonNotifications.onClearAll = () => apiCall("POST", { action: "clear_all" });
    global.BogbonNotifications.onPrefsSaved = (prefs) => apiCall("POST", { action: "save_prefs", prefs });

    // 2. Bazadan yuklash
    const res = await apiCall("GET");
    if (res?.ok) {
      global.BogbonNotifications.setItems(res.items || []);
      if (res.prefs) global.BogbonNotifications.setPrefs(res.prefs);
    }

    // 3. Real-time obuna
    bindRealtime(sb, activeUserId);
  }

  global.BogbonNotifSync = { initSync, apiCall };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(initSync, 400));
  } else {
    setTimeout(initSync, 400);
  }
})(window);
