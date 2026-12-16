(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function formatISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function resolveDatePreset(preset, customStart, customEnd) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (preset) {
      case "today": {
        const d = formatISODate(today);
        return { preset, label: "Bugun", startDate: d, endDate: d };
      }
      case "yesterday": {
        const y = new Date(today);
        y.setDate(y.getDate() - 1);
        const d = formatISODate(y);
        return { preset, label: "Kecha", startDate: d, endDate: d };
      }
      case "last7": {
        const s = new Date(today);
        s.setDate(s.getDate() - 6);
        return {
          preset,
          label: "Oxirgi 7 kun",
          startDate: formatISODate(s),
          endDate: formatISODate(today),
        };
      }
      case "last30": {
        const s = new Date(today);
        s.setDate(s.getDate() - 29);
        return {
          preset,
          label: "Oxirgi 30 kun",
          startDate: formatISODate(s),
          endDate: formatISODate(today),
        };
      }
      case "thisMonth": {
        const s = new Date(today.getFullYear(), today.getMonth(), 1);
        return {
          preset,
          label: "Shu oy",
          startDate: formatISODate(s),
          endDate: formatISODate(today),
        };
      }
      case "lastMonth": {
        const s = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const e = new Date(today.getFullYear(), today.getMonth(), 0);
        return {
          preset,
          label: "O‘tgan oy",
          startDate: formatISODate(s),
          endDate: formatISODate(e),
        };
      }
      case "custom": {
        return {
          preset: "custom",
          label: "Maxsus sana",
          startDate: customStart || formatISODate(today),
          endDate: customEnd || formatISODate(today),
        };
      }
      default: {
        const s = new Date(today);
        s.setDate(s.getDate() - 29);
        return {
          preset: "last30",
          label: "Oxirgi 30 kun",
          startDate: formatISODate(s),
          endDate: formatISODate(today),
        };
      }
    }
  }

  function getStoredAccessToken() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
          const parsed = JSON.parse(localStorage.getItem(key) || "null");
          if (parsed && parsed.access_token) {
            return parsed.access_token;
          }
        }
      }
    } catch (_) {}
    return "";
  }

  async function fetchDashboardData(range) {
    const token = getStoredAccessToken();
    const params = new URLSearchParams();
    if (range && range.startDate) params.set("startDate", range.startDate);
    if (range && range.endDate) params.set("endDate", range.endDate);

    const response = await fetch(`/api/admin/dashboard?${params.toString()}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        code: payload.code || "REQUEST_FAILED",
        error: payload.error || "Ma'lumotlarni olishda xatolik yuz berdi.",
      };
    }

    return {
      ok: true,
      data: payload,
    };
  }

  global.BogbonAdmin.dashboardService = {
    resolveDatePreset,
    fetchDashboardData,
  };
})(window);
