// js/account/orders-render.js
// Bogbon Smart Farmer — Buyurtmalarim UI render moduli

import {
  STATUS_META,
  PAYMENT_STATUS_META,
  PAYMENT_METHOD_LABELS,
  formatMoney,
  formatDateTime,
  escapeHtml,
  filterAndSortOrders,
} from "./orders-state.js";

export function renderSkeleton() {
  return `
    <div class="bo-kpi-grid">
      ${Array(4).fill(`<div class="bo-skeleton" style="height:98px;"></div>`).join("")}
    </div>
    <div class="bo-skeleton" style="height:56px;"></div>
    <div class="bo-list">
      ${Array(3).fill(`<div class="bo-skeleton" style="height:88px;"></div>`).join("")}
    </div>
  `;
}

export function renderHeader(searchValue = "") {
  return `
    <div class="bo-header">
      <div class="bo-header-left">
        <div class="bo-header-icon">
          <i class="fa-solid fa-box-archive"></i>
        </div>
        <div>
          <h2 class="bo-title">Buyurtmalarim</h2>
          <p class="bo-subtitle">Barcha xaridlaringiz va buyurtmalaringizni shu yerda kuzating.</p>
        </div>
      </div>
      <div class="bo-header-right">
        <div class="bo-search-wrap">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input
            type="text"
            class="bo-search-input"
            data-bo-search
            value="${escapeHtml(searchValue)}"
            placeholder="Buyurtma raqami yoki mahsulot..."
          />
        </div>
        <a href="/" class="bo-btn bo-btn-primary">
          <i class="fa-solid fa-store"></i>
          <span>Do‘konga o‘tish</span>
        </a>
      </div>
    </div>
  `;
}

export function renderKpiCards(stats, activeStatus) {
  const cards = [
    { key: "all", label: "Jami buyurtmalar", value: stats.total, note: "Barcha vaqt davomida", icon: "fa-boxes-stacked", color: "blue" },
    { key: "in_progress", label: "Jarayondagi", value: stats.in_progress, note: "Faol buyurtmalar", icon: "fa-clock", color: "amber" },
    { key: "delivered", label: "Yetkazib berilgan", value: stats.delivered, note: "Yakunlangan xaridlar", icon: "fa-circle-check", color: "green" },
    { key: "cancelled", label: "Bekor qilingan", value: stats.cancelled, note: "Bekor qilinganlar", icon: "fa-ban", color: "red" },
  ];

  return `
    <div class="bo-kpi-grid">
      ${cards
        .map(
          (c) => `
        <button type="button" class="bo-kpi-card ${activeStatus === c.key ? "is-active" : ""}" data-bo-status="${c.key}">
          <div>
            <p class="bo-kpi-label">${c.label}</p>
            <p class="bo-kpi-value">${c.value}</p>
            <p class="bo-kpi-note">${c.note}</p>
          </div>
          <div class="bo-kpi-icon ${c.color}">
            <i class="fa-solid ${c.icon}"></i>
          </div>
        </button>
      `
        )
        .join("")}
    </div>
  `;
}

export function renderToolbar(stats, filters) {
  const pillKeys = ["all", "new", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  const countMap = {
    all: stats.total,
    new: stats.new,
    confirmed: stats.confirmed,
    processing: stats.processing,
    shipped: stats.shipped,
    delivered: stats.delivered,
    cancelled: stats.cancelled,
  };

  return `
    <div class="bo-toolbar">
      <div class="bo-pills">
        ${pillKeys
          .map((key) => {
            const meta = STATUS_META[key];
            const active = filters.status === key ? "is-active" : "";
            return `
              <button type="button" class="bo-pill ${active}" data-bo-status="${key}">
                <i class="fa-solid ${meta.icon}"></i>
                <span>${meta.label}</span>
                <span class="bo-pill-count">${countMap[key] ?? 0}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="bo-controls">
        <select class="bo-select" data-bo-date>
          <option value="all" ${filters.dateRange === "all" ? "selected" : ""}>Barcha sanalar</option>
          <option value="7d" ${filters.dateRange === "7d" ? "selected" : ""}>Oxirgi 7 kun</option>
          <option value="30d" ${filters.dateRange === "30d" ? "selected" : ""}>Oxirgi 30 kun</option>
          <option value="90d" ${filters.dateRange === "90d" ? "selected" : ""}>Oxirgi 90 kun</option>
        </select>
        <select class="bo-select" data-bo-sort>
          <option value="newest" ${filters.sort === "newest" ? "selected" : ""}>Eng yangilari</option>
          <option value="oldest" ${filters.sort === "oldest" ? "selected" : ""}>Eng eskilari</option>
          <option value="price_desc" ${filters.sort === "price_desc" ? "selected" : ""}>Narx: yuqoridan</option>
          <option value="price_asc" ${filters.sort === "price_asc" ? "selected" : ""}>Narx: pastdan</option>
        </select>
      </div>
    </div>
  `;
}

function renderThumbs(items) {
  const list = Array.isArray(items) ? items : [];
  const shown = list.slice(0, 3);
  const rest = list.length - shown.length;

  const html = shown
    .map((it) =>
      it.image_url
        ? `<img src="${escapeHtml(it.image_url)}" alt="${escapeHtml(it.product_name)}" class="bo-thumb" loading="lazy" />`
        : `<div class="bo-thumb-fallback"><i class="fa-solid fa-seedling"></i></div>`
    )
    .join("");

  return `<div class="bo-thumbs">${html}${rest > 0 ? `<div class="bo-thumb-more">+${rest}</div>` : ""}</div>`;
}

function renderOrderCard(order) {
  const st = STATUS_META[order.status] || STATUS_META.new;
  const paySt = PAYMENT_STATUS_META[order.payment_status] || PAYMENT_STATUS_META.pending;
  const payMethod = PAYMENT_METHOD_LABELS[order.payment_method] || "Naqd";
  const names = (order.preview_items || []).map((i) => i.product_name).filter(Boolean).join(", ") || "Agro mahsulotlar";

  return `
    <div class="bo-order-card">
      <div>
        <p class="bo-order-num" data-bo-open="${escapeHtml(order.id)}">#${escapeHtml(order.order_number)}</p>
        <p class="bo-order-date">${escapeHtml(formatDateTime(order.created_at))}</p>
      </div>

      <div class="bo-items-preview">
        ${renderThumbs(order.preview_items)}
        <div style="min-width:0;">
          <p class="bo-item-names" title="${escapeHtml(names)}">${escapeHtml(names)}</p>
          <p class="bo-item-count">${order.items_count || 0} xil mahsulot (${order.total_qty || 0} dona)</p>
        </div>
      </div>

      <div>
        <p class="bo-price">${formatMoney(order.total_amount)}</p>
        <div class="bo-pay-meta">
          <span>${escapeHtml(payMethod)}</span>
          <span class="bo-pay-dot ${escapeHtml(paySt.key)}">${escapeHtml(paySt.label)}</span>
        </div>
      </div>

      <div class="bo-status-col">
        <span class="bo-badge st-${escapeHtml(st.key)}">
          <i class="fa-solid ${st.icon}"></i>
          ${escapeHtml(st.label)}
        </span>
        <span style="font-size:11px; color:var(--bo-muted);">${escapeHtml(st.deliveryText)}</span>
      </div>

      <div class="bo-actions">
        <button type="button" class="bo-btn bo-btn-soft" data-bo-open="${escapeHtml(order.id)}">
          <i class="fa-solid fa-eye"></i>
          <span>Tafsilotlar</span>
        </button>
      </div>
    </div>
  `;
}

export function renderOrdersView(state) {
  if (state.loading) {
    return `<div class="bo-root">${renderHeader(state.filters.search)}${renderSkeleton()}</div>`;
  }

  if (state.error) {
    return `
      <div class="bo-root">
        ${renderHeader(state.filters.search)}
        <div class="bo-state-box">
          <div class="bo-state-icon error"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <h3 class="bo-state-title">Ma'lumotlarni yuklab bo‘lmadi</h3>
          <p class="bo-state-text">${escapeHtml(state.error)}</p>
          <button type="button" class="bo-btn bo-btn-primary" data-bo-retry>
            <i class="fa-solid fa-rotate-right"></i>
            <span>Qayta yuklash</span>
          </button>
        </div>
      </div>
    `;
  }

  const filtered = filterAndSortOrders(state.orders, state.filters);

  let listHtml = "";
  if (state.orders.length === 0) {
    listHtml = `
      <div class="bo-state-box">
        <div class="bo-state-icon"><i class="fa-solid fa-basket-shopping"></i></div>
        <h3 class="bo-state-title">Siz hali buyurtma bermagansiz</h3>
        <p class="bo-state-text">Dala ishlari uchun kerakli o‘g‘it, urug‘ va himoya vositalarini do‘konimizdan tanlang.</p>
        <a href="/" class="bo-btn bo-btn-primary">
          <i class="fa-solid fa-store"></i>
          <span>Do‘konga o‘tish</span>
        </a>
      </div>
    `;
  } else if (filtered.length === 0) {
    listHtml = `
      <div class="bo-state-box">
        <div class="bo-state-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
        <h3 class="bo-state-title">Filtrga mos buyurtma topilmadi</h3>
        <p class="bo-state-text">Qidiruv so‘zini yoki tanlangan status filtrini o‘zgartirib ko‘ring.</p>
        <button type="button" class="bo-btn bo-btn-soft" data-bo-reset>Filtrlarni tozalash</button>
      </div>
    `;
  } else {
    listHtml = `<div class="bo-list">${filtered.map(renderOrderCard).join("")}</div>`;
  }

  return `
    <div class="bo-root">
      ${renderHeader(state.filters.search)}
      ${renderKpiCards(state.stats, state.filters.status)}
      ${renderToolbar(state.stats, state.filters)}
      ${listHtml}
    </div>
  `;
}
