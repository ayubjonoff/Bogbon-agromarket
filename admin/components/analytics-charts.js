(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatCompactValue(val, metric) {
    const n = Number(val || 0);
    if (metric === "orders" || metric === "quantity" || metric === "customers") {
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
      if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
      return Number.isInteger(n) ? `${n}` : n.toFixed(1);
    }
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} mlrd`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} mln`;
    if (n >= 1_000) return `${Math.round(n / 1_000)} ming`;
    return `${Math.round(n)}`;
  }

  function formatFullMoney(val) {
    return `${Math.round(Number(val || 0)).toLocaleString("ru-RU")} so‘m`;
  }

  function formatShortDate(pt) {
    if (pt && pt.label) return pt.label;
    const dateStr = pt?.date || "";
    if (!dateStr || dateStr.length < 10) return dateStr;
    const [, m, d] = dateStr.split("-");
    const months = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
    return `${Number(d)}-${months[Number(m) - 1] || m}`;
  }

  function renderTrendChart(container, series = [], options = {}) {
    if (!container) return;

    const metric =
      options.metric === "orders"
        ? "orders"
        : options.metric === "quantity"
        ? "quantity"
        : options.metric === "customers"
        ? "customers"
        : "revenue";
    const unitLabel = options.unit ? ` ${options.unit}` : "";

    const barColor =
      metric === "orders"
        ? "#0284c7"
        : metric === "quantity"
        ? "#7c3aed"
        : metric === "customers"
        ? "#0d9488"
        : "#16a34a";
    const barHoverColor =
      metric === "orders"
        ? "#0369a1"
        : metric === "quantity"
        ? "#6d28d9"
        : metric === "customers"
        ? "#0f766e"
        : "#15803d";

    if (!Array.isArray(series) || series.length === 0) {
      container.innerHTML = `
        <div style="padding:36px;text-align:center;color:#64748b;font-size:13px;">
          Tanlangan sana oralig‘ida dinamika ma'lumotlari mavjud emas.
        </div>
      `;
      return;
    }

    const width = 880;
    const height = 280;
    const padLeft = 68;
    const padRight = 24;
    const padTop = 20;
    const padBottom = 42;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const getVal = (pt) => {
      if (metric === "orders") return Number(pt.orders || 0);
      if (metric === "quantity") return Number(pt.quantity || 0);
      if (metric === "customers") return Number(pt.activeBuyers || 0);
      return Number(pt.revenue || 0);
    };

    const maxVal = Math.max(...series.map(getVal), 1);
    const yTicks = 4;
    const gridLines = [];

    for (let i = 0; i <= yTicks; i += 1) {
      const ratio = i / yTicks;
      const y = padTop + plotH - ratio * plotH;
      const val = maxVal * ratio;
      gridLines.push(`
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#f1f5f9" stroke-width="1" />
        <text x="${padLeft - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b">${esc(
        formatCompactValue(val, metric)
      )}</text>
      `);
    }

    const count = series.length;
    const stepX = plotW / Math.max(count, 1);
    const barW = Math.min(Math.max(stepX * 0.56, 5), 34);
    const labelEvery = Math.max(Math.ceil(count / 7), 1);

    const bars = series.map((pt, idx) => {
      const v = getVal(pt);
      const barH = (v / maxVal) * plotH;
      const xCenter = padLeft + idx * stepX + stepX / 2;
      const x = xCenter - barW / 2;
      const y = padTop + plotH - barH;
      const showLabel = idx % labelEvery === 0 || idx === count - 1;

      return `
        <g class="an-bar-group" data-idx="${idx}" style="cursor:pointer;">
          <rect
            x="${(xCenter - stepX / 2).toFixed(1)}"
            y="${padTop}"
            width="${stepX.toFixed(1)}"
            height="${plotH}"
            fill="transparent"
          />
          <rect
            class="an-bar-rect"
            x="${x.toFixed(1)}"
            y="${y.toFixed(1)}"
            width="${barW.toFixed(1)}"
            height="${Math.max(barH, v > 0 ? 3 : 0).toFixed(1)}"
            rx="4"
            fill="${barColor}"
            opacity="0.9"
          />
          ${
            showLabel
              ? `<text x="${xCenter.toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="11" fill="#64748b">${esc(
                  formatShortDate(pt)
                )}</text>`
              : ""
          }
        </g>
      `;
    });

    container.innerHTML = `
      <div style="position:relative;width:100%;">
        <div
          id="anChartTooltip"
          style="display:none;position:absolute;z-index:10;pointer-events:none;background:#0f172a;color:#ffffff;padding:9px 12px;border-radius:10px;font-size:12px;line-height:1.5;box-shadow:0 8px 20px rgba(15,23,42,0.24);white-space:nowrap;"
        ></div>
        <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;overflow:visible;">
          ${gridLines.join("")}
          <line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - padRight}" y2="${padTop + plotH}" stroke="#cbd5e1" stroke-width="1" />
          ${bars.join("")}
        </svg>
      </div>
    `;

    const tooltip = container.querySelector("#anChartTooltip");
    const wrapper = container.firstElementChild;

    container.querySelectorAll(".an-bar-group").forEach((g) => {
      const idx = Number(g.getAttribute("data-idx"));
      const pt = series[idx];
      const rect = g.querySelector(".an-bar-rect");

      g.addEventListener("mouseenter", () => {
        if (rect) rect.setAttribute("fill", barHoverColor);
        if (!tooltip || !pt) return;
        const aov =
          pt.averageOrderValue !== undefined
            ? pt.averageOrderValue
            : Number(pt.orders || 0) > 0
            ? Math.round(Number(pt.revenue || 0) / Number(pt.orders || 1))
            : 0;

        const qtyLine =
          pt.quantity !== undefined && metric === "quantity"
            ? `<div>Sotuv miqdori: <strong>${Number(pt.quantity || 0).toLocaleString("ru-RU")}${esc(unitLabel)}</strong></div>`
            : "";

        const buyersLine =
          pt.activeBuyers !== undefined
            ? `<div>Faol xaridorlar: <strong>${Number(pt.activeBuyers || 0)} nafar</strong> (Yangi: ${Number(pt.newCustomers || 0)})</div>`
            : "";

        tooltip.innerHTML = `
          <div style="font-weight:700;color:#86efac;margin-bottom:3px;">${esc(pt.label || pt.date)}</div>
          <div>Haqiqiy tushum: <strong>${esc(formatFullMoney(pt.revenue))}</strong></div>
          ${qtyLine}
          ${buyersLine}
          <div>Buyurtmalar: <strong>${Number(pt.orders || 0)} ta</strong></div>
          <div>O‘rtacha chek: <strong>${esc(formatFullMoney(aov))}</strong></div>
        `;
        tooltip.style.display = "block";
      });

      g.addEventListener("mousemove", (e) => {
        if (!tooltip || !wrapper) return;
        const bounds = wrapper.getBoundingClientRect();
        const left = Math.min(Math.max(e.clientX - bounds.left + 12, 8), bounds.width - 245);
        const top = Math.max(e.clientY - bounds.top - 105, 4);
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
      });

      g.addEventListener("mouseleave", () => {
        if (rect) rect.setAttribute("fill", barColor);
        if (tooltip) tooltip.style.display = "none";
      });
    });
  }

  global.BogbonAdmin.analyticsCharts = {
    renderTrendChart,
  };
})(window);
