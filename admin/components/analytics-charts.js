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

  function formatCompactMoney(val) {
    const n = Number(val || 0);
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} mlrd`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} mln`;
    if (n >= 1_000) return `${Math.round(n / 1_000)} ming`;
    return `${Math.round(n)}`;
  }

  function formatFullMoney(val) {
    return `${Math.round(Number(val || 0)).toLocaleString("ru-RU")} so‘m`;
  }

  function formatShortDate(dateStr) {
    if (!dateStr || dateStr.length < 10) return dateStr || "";
    const [, m, d] = dateStr.split("-");
    const months = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
    return `${Number(d)}-${months[Number(m) - 1] || m}`;
  }

  function renderTrendChart(container, series = []) {
    if (!container) return;

    if (!Array.isArray(series) || series.length === 0) {
      container.innerHTML = `
        <div style="padding:36px;text-align:center;color:#64748b;font-size:13px;">
          Tanlangan sana oralig‘ida savdo dinamikasi ma'lumotlari mavjud emas.
        </div>
      `;
      return;
    }

    const width = 860;
    const height = 270;
    const padLeft = 64;
    const padRight = 24;
    const padTop = 20;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxRev = Math.max(...series.map((d) => Number(d.revenue || 0)), 1);
    const yTicks = 4;
    const gridLines = [];

    for (let i = 0; i <= yTicks; i += 1) {
      const ratio = i / yTicks;
      const y = padTop + plotH - ratio * plotH;
      const val = maxRev * ratio;
      gridLines.push(`
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#f1f5f9" stroke-width="1" />
        <text x="${padLeft - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b">${esc(formatCompactMoney(val))}</text>
      `);
    }

    const count = series.length;
    const stepX = plotW / Math.max(count, 1);
    const barW = Math.min(Math.max(stepX * 0.56, 4), 28);
    const labelEvery = Math.max(Math.ceil(count / 8), 1);

    const bars = series.map((pt, idx) => {
      const rev = Number(pt.revenue || 0);
      const barH = (rev / maxRev) * plotH;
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
            height="${Math.max(barH, rev > 0 ? 3 : 0).toFixed(1)}"
            rx="4"
            fill="#16a34a"
            opacity="0.88"
          />
          ${
            showLabel
              ? `<text x="${xCenter.toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="11" fill="#64748b">${esc(
                  formatShortDate(pt.date)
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
          style="display:none;position:absolute;z-index:10;pointer-events:none;background:#0f172a;color:#ffffff;padding:8px 11px;border-radius:10px;font-size:12px;line-height:1.45;box-shadow:0 8px 20px rgba(15,23,42,0.22);white-space:nowrap;"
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
        if (rect) rect.setAttribute("fill", "#15803d");
        if (!tooltip || !pt) return;
        tooltip.innerHTML = `
          <div style="font-weight:700;color:#86efac;margin-bottom:2px;">${esc(pt.date)}</div>
          <div>Haqiqiy tushum: <strong>${esc(formatFullMoney(pt.revenue))}</strong></div>
          <div>Sotuv buyurtmalari: <strong>${Number(pt.orders || 0)} ta</strong></div>
        `;
        tooltip.style.display = "block";
      });

      g.addEventListener("mousemove", (e) => {
        if (!tooltip || !wrapper) return;
        const bounds = wrapper.getBoundingClientRect();
        const left = Math.min(Math.max(e.clientX - bounds.left + 12, 8), bounds.width - 210);
        const top = Math.max(e.clientY - bounds.top - 68, 4);
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
      });

      g.addEventListener("mouseleave", () => {
        if (rect) rect.setAttribute("fill", "#16a34a");
        if (tooltip) tooltip.style.display = "none";
      });
    });
  }

  global.BogbonAdmin.analyticsCharts = {
    renderTrendChart,
  };
})(window);
