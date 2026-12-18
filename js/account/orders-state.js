// js/account/orders-state.js
// Bogbon Smart Farmer — Buyurtmalar holati, status mapping va filtrlash mantiqi

export const STATUS_META = {
  all: {
    key: "all",
    label: "Barchasi",
    icon: "fa-layer-group",
    deliveryText: "",
  },
  new: {
    key: "new",
    label: "Yangi",
    icon: "fa-sparkles",
    deliveryText: "Qabul qilingan",
  },
  confirmed: {
    key: "confirmed",
    label: "Tasdiqlangan",
    icon: "fa-clipboard-check",
    deliveryText: "Tasdiqlangan",
  },
  processing: {
    key: "processing",
    label: "Tayyorlanmoqda",
    icon: "fa-box-open",
    deliveryText: "Omborda yig‘ilmoqda",
  },
  shipped: {
    key: "shipped",
    label: "Yetkazib berilmoqda",
    icon: "fa-truck-fast",
    deliveryText: "Kuryer yo‘lda",
  },
  delivered: {
    key: "delivered",
    label: "Yetkazib berilgan",
    icon: "fa-circle-check",
    deliveryText: "Topshirilgan",
  },
  cancelled: {
    key: "cancelled",
    label: "Bekor qilingan",
    icon: "fa-ban",
    deliveryText: "Bekor qilingan",
  },
};

export const PAYMENT_STATUS_META = {
  pending: { key: "pending", label: "Kutilmoqda" },
  paid: { key: "paid", label: "To‘langan" },
  failed: { key: "failed", label: "Muvaffaqiyatsiz" },
  refunded: { key: "refunded", label: "Qaytarilgan" },
};

export const PAYMENT_METHOD_LABELS = {
  cash: "Naqd",
  card: "Karta",
  click: "Click",
  payme: "Payme",
  transfer: "O‘tkazma",
};

export const TIMELINE_STEPS = [
  { key: "new", label: "Buyurtma qabul qilindi", icon: "fa-receipt" },
  { key: "confirmed", label: "Buyurtma tasdiqlandi", icon: "fa-clipboard-check" },
  { key: "processing", label: "Tayyorlanmoqda", icon: "fa-box-open" },
  { key: "shipped", label: "Yetkazib berishga topshirildi", icon: "fa-truck-fast" },
  { key: "delivered", label: "Yetkazib berildi", icon: "fa-circle-check" },
];

export function formatMoney(amount) {
  const num = Number(amount || 0);
  return `${Math.round(num).toLocaleString("ru-RU")} so‘m`;
}

export function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${year} • ${hh}:${mm}`;
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createInitialState() {
  return {
    loading: true,
    error: "",
    orders: [],
    stats: {
      total: 0,
      in_progress: 0,
      new: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    },
    filters: {
      status: "all",       // all | in_progress | new | confirmed | processing | shipped | delivered | cancelled
      search: "",
      dateRange: "all",    // all | 7d | 30d | 90d
      sort: "newest",      // newest | oldest | price_desc | price_asc
    },
  };
}

export function filterAndSortOrders(orders, filters) {
  const q = String(filters.search || "").trim().toLowerCase();
  const now = Date.now();
  const rangeMs =
    filters.dateRange === "7d"
      ? 7 * 86400000
      : filters.dateRange === "30d"
      ? 30 * 86400000
      : filters.dateRange === "90d"
      ? 90 * 86400000
      : 0;

  const list = (Array.isArray(orders) ? orders : []).filter((o) => {
    // Status
    if (filters.status === "in_progress") {
      if (!["new", "confirmed", "processing", "shipped"].includes(o.status)) return false;
    } else if (filters.status !== "all" && o.status !== filters.status) {
      return false;
    }

    // Qidiruv (buyurtma raqami yoki mahsulot nomi)
    if (q) {
      const names = (o.preview_items || []).map((it) => it.product_name || "").join(" ");
      const hay = `${o.order_number || ""} ${o.id || ""} ${names}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    // Sana oralig'i
    if (rangeMs > 0) {
      const ts = new Date(o.created_at || 0).getTime();
      if (!ts || now - ts > rangeMs) return false;
    }

    return true;
  });

  list.sort((a, b) => {
    if (filters.sort === "oldest") {
      return new Date(a.created_at || 0) - new Date(b.created_at || 0);
    }
    if (filters.sort === "price_desc") {
      return Number(b.total_amount || 0) - Number(a.total_amount || 0);
    }
    if (filters.sort === "price_asc") {
      return Number(a.total_amount || 0) - Number(b.total_amount || 0);
    }
    return new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });

  return list;
}
