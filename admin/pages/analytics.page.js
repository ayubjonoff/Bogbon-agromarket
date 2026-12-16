(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.pages = global.BogbonAdmin.pages || {};

  const TABS = [
    { id: "overview", label: "Umumiy tahlil", ready: true },
    { id: "sales", label: "Savdo hisobotlari", ready: true },
    { id: "products", label: "Mahsulotlar tahlili", ready: false, stage: "5-bosqich" },
    { id: "customers", label: "Mijozlar tahlili", ready: false, stage: "6-bosqich" },
    { id: "inventory", label: "Ombor hisobotlari", ready: false, stage: "7-bosqich" },
    { id: "archive", label: "Hisobotlar arxivi", ready: false, stage: "8-bosqich" },
  ];

  const PRESETS = [
    { id: "today", label: "Bugun" },
    { id: "7d", label: "Oxirgi 7 kun" },
    { id: "30d", label: "Oxirgi 30 kun" },
    { id: "90d", label: "Oxirgi 90 kun" },
    { id: "year", label: "Joriy yil" },
    { id: "custom", label: "Maxsus oraliq" },
  ];

  const GRANULARITIES = [
    { id: "daily", label: "Kunlik" },
    { id: "weekly", label: "Haftalik" },
    { id: "monthly", label: "Oylik" },
    { id: "yearly", label: "Yillik" },
  ];

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatMoney(val) {
    return `${Math.round(Number(val || 0)).toLocaleString("ru-RU")} so‘m`;
  }

  function formatQty(val, unit = "") {
    const n = Number(val || 0);
    const s = Number.isInteger(n)
      ? n.toLocaleString("ru-RU")
      : n.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
    return unit ? `${s} ${esc(unit)}` : s;
  }

  function renderGrowthBadge(growth) {
    if (!growth) return "";
    if (growth.isNew) {
      return `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:#dcfce7;color:#166534;">Yangi o‘sish</span>`;
    }
    const pct = Number(growth.percent || 0);
    if (pct > 0) {
      return `<span style="display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:#dcfce7;color:#166534;">+${pct}%</span>`;
    }
    if (pct < 0) {
      return `<span style="display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:#fef2f2;color:#b91c1c;">${pct}%</span>`;
    }
    return `<span style="display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700;background:#f1f5f9;color:#475569;">0%</span>`;
  }

  class AnalyticsPage {
    constructor(options = {}) {
      this.container = options.container;
      this.navigate = options.navigate;
      this.state = {
        activeTab: "overview",
        preset: "30d",
        dateFrom: "",
        dateTo: "",
        granularity: "daily",
        salesMetric: "revenue",
        loading: true,
        error: null,
        meta: null,
        overviewPayload: null,
        salesPayload: null,
      };
    }

    async mount() {
      await this.loadActiveSection();
    }

    async loadActiveSection() {
      const tabObj = TABS.find((t) => t.id === this.state.activeTab) || TABS[0];
      if (!tabObj.ready) {
        this.state.loading = false;
        this.state.error = null;
        this.render();
        return;
      }

      this.state.loading = true;
      this.state.error = null;
      this.render();

      const params = { preset: this.state.preset };
      if (this.state.preset === "custom") {
        params.dateFrom = this.state.dateFrom;
        params.dateTo = this.state.dateTo;
      }

      let res;
      if (this.state.activeTab === "sales") {
        params.granularity = this.state.granularity;
        res = await global.BogbonAdmin.analyticsService.getSales(params);
      } else {
        res = await global.BogbonAdmin.analyticsService.getOverview(params);
      }

      if (res.aborted) return;

      this.state.loading = false;
      if (!res.ok) {
        this.state.error = res.error;
        this.render();
        return;
      }

      this.state.meta = res.data?.meta || null;
      if (this.state.meta?.period) {
        this.state.dateFrom = this.state.meta.period.from;
        this.state.dateTo = this.state.meta.period.to;
      }

      if (this.state.activeTab === "sales") {
        this.state.salesPayload = res.data?.payload || null;
        if (this.state.salesPayload?.granularity) {
          this.state.granularity = this.state.salesPayload.granularity;
        }
      } else {
        this.state.overviewPayload = res.data?.payload || null;
      }

      this.render();
    }

    _renderSkeleton() {
      return `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:14px;">
          ${[1, 2, 3, 4]
            .map(
              () => `
              <div class="prd-card" style="padding:18px;">
                <div style="height:12px;width:45%;background:#e2e8f0;border-radius:6px;margin-bottom:12px;"></div>
                <div style="height:26px;width:70%;background:#e2e8f0;border-radius:8px;margin-bottom:10px;"></div>
                <div style="height:12px;width:55%;background:#f1f5f9;border-radius:6px;"></div>
              </div>
            `
            )
            .join("")}
        </div>
        <div class="prd-card" style="height:280px;display:flex;align-items:center;justify-content:center;color:#64748b;font-weight:600;">
          Supabase ma'lumotlari tahlil qilinmoqda (Asia/Tashkent UTC+5)...
        </div>
      `;
    }

    _renderOverview() {
      const payload = this.state.overviewPayload;
      const meta = this.state.meta;
      if (!payload) {
        return `
          <div class="prd-card" style="padding:36px;text-align:center;color:#64748b;">
            <strong style="display:block;color:#0f172a;margin-bottom:6px;">Tahlil ma'lumotlari topilmadi</strong>
            Tanlangan davr bo‘yicha ko‘rsatkichlar mavjud emas.
          </div>
        `;
      }

      const { kpis, financials, topProducts = [], categoryBreakdown = [] } = payload;
      const prevLabel = meta?.previousPeriod
        ? `${meta.previousPeriod.from} — ${meta.previousPeriod.to}`
        : "Oldingi davr";

      const cards = [
        {
          title: "Jami tushum (Haqiqiy)",
          value: formatMoney(kpis.totalRevenue?.value),
          prev: formatMoney(kpis.totalRevenue?.previousValue),
          growth: kpis.totalRevenue?.growth,
          accent: "#15803d",
        },
        {
          title: "Buyurtmalar soni",
          value: `${Number(kpis.ordersCount?.value || 0)} ta`,
          prev: `${Number(kpis.ordersCount?.previousValue || 0)} ta (Jami faol: ${Number(kpis.ordersCount?.activeOrdersCount || 0)} ta)`,
          growth: kpis.ordersCount?.growth,
          accent: "#0f172a",
        },
        {
          title: "O‘rtacha chek",
          value: formatMoney(kpis.averageOrderValue?.value),
          prev: formatMoney(kpis.averageOrderValue?.previousValue),
          growth: kpis.averageOrderValue?.growth,
          accent: "#0369a1",
        },
        {
          title: "Yangi mijozlar soni",
          value: `${Number(kpis.newCustomersCount?.value || 0)} nafar`,
          prev: `${Number(kpis.newCustomersCount?.previousValue || 0)} nafar`,
          growth: kpis.newCustomersCount?.growth,
          accent: "#6d28d9",
        },
      ];

      const profitText = financials.profit?.hasCostData
        ? `${formatMoney(financials.profit.grossProfit)} (${financials.profit.coveragePercent}% mahsulot tannarxi asosida)`
        : "Tannarx ma'lumoti kiritilmagan";

      return `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:12px;margin-bottom:14px;">
          ${cards
            .map(
              (c) => `
              <div class="prd-card" style="padding:16px 18px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <span style="font-size:12.5px;font-weight:600;color:#64748b;">${esc(c.title)}</span>
                  ${renderGrowthBadge(c.growth)}
                </div>
                <div style="font-size:22px;font-weight:800;color:${c.accent};line-height:1.2;margin-bottom:8px;">
                  ${esc(c.value)}
                </div>
                <div style="font-size:11.5px;color:#64748b;">
                  Oldingi davr: <strong style="color:#334155;">${esc(c.prev)}</strong>
                </div>
              </div>
            `
            )
            .join("")}
        </div>

        <section class="prd-card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">Moliyaviy aniqlik va buyurtmalar tasnifi</h3>
              <p style="margin:2px 0 0;font-size:12px;color:#64748b;">
                Bekor qilingan va to‘lanmagan buyurtmalar haqiqiy tushumga qo‘shilmaydi (${esc(prevLabel)} bilan taqqoslangan)
              </p>
            </div>
            <span class="prd-count-pill">Vaqt zonasi: Asia/Tashkent (UTC+5)</span>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
            <div style="padding:12px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">
              <div style="font-size:11.5px;color:#64748b;">Buyurtmalar jami summasi</div>
              <div style="font-size:16px;font-weight:800;color:#0f172a;margin-top:3px;">${esc(formatMoney(financials.grossOrdersAmount))}</div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#f0fdf4;border:1px solid #bbf7d0;">
              <div style="font-size:11.5px;color:#166534;">Haqiqiy tushum (To‘langan / Yetkazilgan)</div>
              <div style="font-size:16px;font-weight:800;color:#15803d;margin-top:3px;">${esc(formatMoney(financials.realRevenue))}</div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;">
              <div style="font-size:11.5px;color:#1d4ed8;">To‘langan, ammo bajarilmagan (${financials.paidUnfulfilledCount} ta)</div>
              <div style="font-size:16px;font-weight:800;color:#1e40af;margin-top:3px;">${esc(formatMoney(financials.paidUnfulfilledAmount))}</div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#fffbeb;border:1px solid #fde68a;">
              <div style="font-size:11.5px;color:#b45309;">To‘lanmagan kutilayotgan (${financials.unpaidPendingCount} ta)</div>
              <div style="font-size:16px;font-weight:800;color:#92400e;margin-top:3px;">${esc(formatMoney(financials.unpaidPendingAmount))}</div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;">
              <div style="font-size:11.5px;color:#b91c1c;">Bekor qilingan / Qaytarilgan (${financials.cancelledCount + financials.returnedCount} ta)</div>
              <div style="font-size:16px;font-weight:800;color:#991b1b;margin-top:3px;">${esc(formatMoney(financials.cancelledAmount + financials.returnedAmount))}</div>
            </div>
            <div style="padding:12px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">
              <div style="font-size:11.5px;color:#64748b;">Yalpi foyda (Tannarx asosida)</div>
              <div style="font-size:14px;font-weight:800;color:${financials.profit?.hasCostData ? "#15803d" : "#64748b"};margin-top:4px;">
                ${esc(profitText)}
              </div>
            </div>
          </div>
        </section>

        <section class="prd-card" style="margin-bottom:14px;">
          <div style="margin-bottom:12px;">
            <h3 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">Savdo dinamikasi (Kunlik haqiqiy tushum)</h3>
            <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Ustun ustiga sichqonchani olib boring — aniq sana, tushum va buyurtmalar soni ko‘rinadi</p>
          </div>
          <div id="anOverviewChartHost"></div>
        </section>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
          <section class="prd-card">
            <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;color:#0f172a;">Top-5 eng ko‘p tushum keltirgan mahsulotlar</h3>
            ${
              topProducts.length === 0
                ? `<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">Ushbu davrda yakunlangan mahsulot sotuvlari yo‘q.</div>`
                : `
              <div class="prd-table-wrap">
                <table class="prd-table">
                  <thead>
                    <tr>
                      <th>Mahsulot</th>
                      <th>Miqdor</th>
                      <th>Tushum</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${topProducts
                      .map(
                        (p) => `
                        <tr>
                          <td>
                            <div class="prd-name-title">${esc(p.name)}</div>
                            <div class="prd-name-sub">${esc(p.sku)}</div>
                          </td>
                          <td>${formatQty(p.quantity, p.unit)}</td>
                          <td><strong style="color:#15803d;">${esc(formatMoney(p.revenue))}</strong></td>
                        </tr>
                      `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
            }
          </section>

          <section class="prd-card">
            <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;color:#0f172a;">Kategoriyalar bo‘yicha sotuv ulushi</h3>
            ${
              categoryBreakdown.length === 0
                ? `<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">Kategoriyalar bo‘yicha ma'lumot mavjud emas.</div>`
                : `
              <div style="display:flex;flex-direction:column;gap:12px;">
                ${categoryBreakdown
                  .map(
                    (c) => `
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
                        <strong style="color:#0f172a;">${esc(c.category)}</strong>
                        <span style="color:#475569;">${esc(formatMoney(c.revenue))} (<strong>${c.sharePercent}%</strong>)</span>
                      </div>
                      <div style="height:8px;border-radius:999px;background:#f1f5f9;overflow:hidden;">
                        <div style="height:100%;width:${Math.min(c.sharePercent, 100)}%;background:#16a34a;border-radius:999px;"></div>
                      </div>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            `
            }
          </section>
        </div>
      `;
    }

    _renderSales() {
      const payload = this.state.salesPayload;
      const meta = this.state.meta;
      const { granularity, salesMetric } = this.state;

      if (!payload) {
        return `
          <div class="prd-card" style="padding:36px;text-align:center;color:#64748b;">
            <strong style="display:block;color:#0f172a;margin-bottom:6px;">Savdo hisoboti ma'lumotlari topilmadi</strong>
            Tanlangan davr bo‘yicha buyurtmalar mavjud emas.
          </div>
        `;
      }

      const { kpis, breakdown, series = [], statusBreakdown = [], paymentBreakdown = [] } = payload;
      const prevLabel = meta?.previousPeriod
        ? `${meta.previousPeriod.from} — ${meta.previousPeriod.to}`
        : "Oldingi davr";

      const cards = [
        {
          title: "Haqiqiy tushum",
          value: formatMoney(kpis.realRevenue?.value),
          prev: formatMoney(kpis.realRevenue?.previousValue),
          growth: kpis.realRevenue?.growth,
          accent: "#15803d",
        },
        {
          title: "Tasdiqlangan sotuvlar soni",
          value: `${Number(kpis.ordersCount?.value || 0)} ta`,
          prev: `${Number(kpis.ordersCount?.previousValue || 0)} ta (Faol jami: ${Number(kpis.ordersCount?.activeOrdersCount || 0)} ta)`,
          growth: kpis.ordersCount?.growth,
          accent: "#0f172a",
        },
        {
          title: "O‘rtacha chek",
          value: formatMoney(kpis.averageOrderValue?.value),
          prev: formatMoney(kpis.averageOrderValue?.previousValue),
          growth: kpis.averageOrderValue?.growth,
          accent: "#0369a1",
        },
        {
          title: "Buyurtmalar jami summasi",
          value: formatMoney(kpis.grossOrdersAmount?.value),
          prev: formatMoney(kpis.grossOrdersAmount?.previousValue),
          growth: kpis.grossOrdersAmount?.growth,
          accent: "#475569",
        },
      ];

      const granTitleMap = {
        daily: "Kunlik",
        weekly: "Haftalik",
        monthly: "Oylik",
        yearly: "Yillik",
      };

      return `
        <!-- KESIM ALMASHTIRGICH (KUNLIK / HAFTALIK / OYLIK / YILLIK) -->
        <section class="prd-card" style="margin-bottom:14px;padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:12.5px;font-weight:700;color:#475569;margin-right:4px;">Davr kesimi:</span>
              ${GRANULARITIES.map(
                (g) => `
                <button
                  type="button"
                  data-an-gran="${g.id}"
                  class="prd-btn ${granularity === g.id ? "prd-btn-primary" : ""}"
                >
                  ${esc(g.label)}
                </button>
              `
              ).join("")}
            </div>

            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-size:12.5px;font-weight:700;color:#475569;margin-right:4px;">Grafik ko‘rsatkichi:</span>
              <button
                type="button"
                data-an-metric="revenue"
                class="prd-btn ${salesMetric === "revenue" ? "prd-btn-primary" : ""}"
              >
                Haqiqiy tushum
              </button>
              <button
                type="button"
                data-an-metric="orders"
                class="prd-btn ${salesMetric === "orders" ? "prd-btn-primary" : ""}"
              >
                Buyurtmalar soni
              </button>
            </div>
          </div>
        </section>

        <!-- 4 TA SAVDO KPI KARTASI -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:12px;margin-bottom:14px;">
          ${cards
            .map(
              (c) => `
              <div class="prd-card" style="padding:16px 18px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <span style="font-size:12.5px;font-weight:600;color:#64748b;">${esc(c.title)}</span>
                  ${renderGrowthBadge(c.growth)}
                </div>
                <div style="font-size:22px;font-weight:800;color:${c.accent};line-height:1.2;margin-bottom:8px;">
                  ${esc(c.value)}
                </div>
                <div style="font-size:11.5px;color:#64748b;">
                  Oldingi davr (${esc(prevLabel)}): <strong style="color:#334155;">${esc(c.prev)}</strong>
                </div>
              </div>
            `
            )
            .join("")}
        </div>

        <!-- QO'SHIMCHA MOLIYAVIY KO'RSATKICHLAR -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:10px;margin-bottom:14px;">
          <div class="prd-card" style="padding:12px 14px;background:#eff6ff;border-color:#bfdbfe;">
            <div style="font-size:11.5px;color:#1d4ed8;">To‘langan, bajarilmagan (${breakdown.paidUnfulfilledCount} ta)</div>
            <div style="font-size:15px;font-weight:800;color:#1e40af;margin-top:3px;">${esc(formatMoney(breakdown.paidUnfulfilledAmount))}</div>
          </div>
          <div class="prd-card" style="padding:12px 14px;background:#fffbeb;border-color:#fde68a;">
            <div style="font-size:11.5px;color:#b45309;">To‘lanmagan kutilayotgan (${breakdown.unpaidPendingCount} ta)</div>
            <div style="font-size:15px;font-weight:800;color:#92400e;margin-top:3px;">${esc(formatMoney(breakdown.unpaidPendingAmount))}</div>
          </div>
          <div class="prd-card" style="padding:12px 14px;background:#fef2f2;border-color:#fecaca;">
            <div style="font-size:11.5px;color:#b91c1c;">Bekor qilingan (${breakdown.cancelledCount} ta)</div>
            <div style="font-size:15px;font-weight:800;color:#991b1b;margin-top:3px;">${esc(formatMoney(breakdown.cancelledAmount))}</div>
          </div>
          <div class="prd-card" style="padding:12px 14px;background:#fef2f2;border-color:#fecaca;">
            <div style="font-size:11.5px;color:#b91c1c;">Qaytarilgan (${breakdown.returnedCount} ta)</div>
            <div style="font-size:15px;font-weight:800;color:#991b1b;margin-top:3px;">${esc(formatMoney(breakdown.returnedAmount))}</div>
          </div>
          <div class="prd-card" style="padding:12px 14px;">
            <div style="font-size:11.5px;color:#64748b;">Chegirmalar / Yetkazib berish</div>
            <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:3px;">
              -${esc(formatMoney(breakdown.discountTotal))} / +${esc(formatMoney(breakdown.deliveryTotal))}
            </div>
          </div>
        </div>

        <!-- INTERAKTIV SAVDO GRAFIGI -->
        <section class="prd-card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">
                ${esc(granTitleMap[granularity] || "Kunlik")} savdo dinamikasi — ${
        salesMetric === "orders" ? "Buyurtmalar soni" : "Haqiqiy tushum"
      }
              </h3>
              <p style="margin:2px 0 0;font-size:12px;color:#64748b;">
                Ustun ustiga olib boring — davr, haqiqiy tushum, jami buyurtmalar summasi va o‘rtacha chek ko‘rinadi
              </p>
            </div>
            <span class="prd-count-pill">${series.length} ta davr nuqtasi</span>
          </div>
          <div id="anSalesChartHost"></div>
        </section>

        <!-- BUYURTMALAR HOLATI VA TO'LOV USULLARI BO'YICHA TAHLIL -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;margin-bottom:14px;">
          <section class="prd-card">
            <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;color:#0f172a;">Buyurtmalar holati bo‘yicha tahlil</h3>
            ${
              statusBreakdown.length === 0
                ? `<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">Ushbu davrda buyurtmalar mavjud emas.</div>`
                : `
              <div class="prd-table-wrap">
                <table class="prd-table">
                  <thead>
                    <tr>
                      <th>Holat</th>
                      <th>Soni</th>
                      <th>Ulush</th>
                      <th>Summa</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${statusBreakdown
                      .map(
                        (s) => `
                        <tr>
                          <td>
                            <strong style="color:${s.isExcludedFromRevenue ? "#b91c1c" : "#0f172a"};">${esc(s.statusLabel)}</strong>
                            ${
                              s.isExcludedFromRevenue
                                ? `<div style="font-size:11px;color:#b91c1c;">Tushumga kirmaydi</div>`
                                : ""
                            }
                          </td>
                          <td>${s.ordersCount} ta</td>
                          <td>${s.sharePercent}%</td>
                          <td><strong>${esc(formatMoney(s.totalAmount))}</strong></td>
                        </tr>
                      `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
            }
          </section>

          <section class="prd-card">
            <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;color:#0f172a;">To‘lov usullari bo‘yicha tahlil</h3>
            ${
              paymentBreakdown.length === 0
                ? `<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">To‘lov usullari bo‘yicha ma'lumot mavjud emas.</div>`
                : `
              <div class="prd-table-wrap">
                <table class="prd-table">
                  <thead>
                    <tr>
                      <th>To‘lov usuli</th>
                      <th>Soni</th>
                      <th>To‘langan</th>
                      <th>Kutilayotgan</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${paymentBreakdown
                      .map(
                        (p) => `
                        <tr>
                          <td><strong>${esc(p.paymentMethod)}</strong></td>
                          <td>${p.ordersCount} ta (${p.sharePercent}%)</td>
                          <td style="color:#15803d;font-weight:700;">${esc(formatMoney(p.paidAmount))}</td>
                          <td style="color:#b45309;">${esc(formatMoney(p.unpaidAmount))}</td>
                        </tr>
                      `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
            }
          </section>
        </div>

        <!-- DAVRLAR KESIMIDA BATAFSIL SAVDO JADVALI -->
        <section class="prd-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">
              ${esc(granTitleMap[granularity] || "Kunlik")} savdo ko‘rsatkichlari jadvali
            </h3>
          </div>
          ${
            series.length === 0
              ? `<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">Jadval uchun ma'lumot topilmadi.</div>`
              : `
            <div class="prd-table-wrap">
              <table class="prd-table">
                <thead>
                  <tr>
                    <th>Davr</th>
                    <th>Faol buyurtmalar</th>
                    <th>Tasdiqlangan sotuvlar</th>
                    <th>Buyurtmalar summasi</th>
                    <th>Haqiqiy tushum</th>
                    <th>O‘rtacha chek</th>
                    <th>Bekor / Qaytarilgan</th>
                  </tr>
                </thead>
                <tbody>
                  ${series
                    .slice()
                    .reverse()
                    .map(
                      (row) => `
                      <tr>
                        <td><strong>${esc(row.label)}</strong></td>
                        <td>${row.activeOrders} ta</td>
                        <td>${row.orders} ta</td>
                        <td>${esc(formatMoney(row.grossAmount))}</td>
                        <td><strong style="color:#15803d;">${esc(formatMoney(row.revenue))}</strong></td>
                        <td>${esc(formatMoney(row.averageOrderValue))}</td>
                        <td style="color:#64748b;">${row.cancelledOrders + row.returnedOrders} ta</td>
                      </tr>
                    `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `
          }
        </section>
      `;
    }

    _renderPendingStageNotice(tabObj) {
      return `
        <section class="prd-card" style="padding:36px;text-align:center;">
          <span class="prd-count-pill" style="margin-bottom:10px;">${esc(tabObj.stage)} rejada</span>
          <h3 style="margin:6px 0;font-size:17px;font-weight:800;color:#0f172a;">«${esc(tabObj.label)}» bo‘limi</h3>
          <p style="margin:0 auto;max-width:520px;font-size:13px;color:#64748b;">
            Hozir <strong>4-bosqich: Savdo hisobotlari</strong> yakunlandi. Ushbu bo‘lim tasdiqlangan ishlab chiqish ketma-ketligi bo‘yicha ${esc(tabObj.stage)}da ishga tushiriladi.
          </p>
        </section>
      `;
    }

    render() {
      if (!this.container) return;
      const { activeTab, preset, dateFrom, dateTo, loading, error } = this.state;
      const activeTabObj = TABS.find((t) => t.id === activeTab) || TABS[0];

      this.container.innerHTML = `
        <div class="prd-wrap">
          <section class="prd-card" style="margin-bottom:14px;">
            <div class="prd-header">
              <div>
                <div class="prd-title-row">
                  <h2 class="prd-title">Tahlil va hisobotlar</h2>
                  <span class="prd-count-pill">4-bosqich: Savdo hisobotlari</span>
                </div>
                <p class="prd-subtitle">Bogbon Agromarket savdo, mahsulotlar, mijozlar va ombor ko‘rsatkichlari markazi</p>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select id="anPresetSelect" class="prd-select" style="min-width:160px;">
                  ${PRESETS.map(
                    (p) =>
                      `<option value="${p.id}" ${preset === p.id ? "selected" : ""}>${esc(p.label)}</option>`
                  ).join("")}
                </select>

                <input
                  id="anDateFrom"
                  type="date"
                  value="${esc(dateFrom)}"
                  class="prd-input"
                  style="width:auto;"
                  title="Boshlanish sanasi"
                />
                <input
                  id="anDateTo"
                  type="date"
                  value="${esc(dateTo)}"
                  class="prd-input"
                  style="width:auto;"
                  title="Tugash sanasi"
                />
                <button id="anApplyRangeBtn" type="button" class="prd-btn prd-btn-primary">
                  Qo‘llash
                </button>
              </div>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;">
              ${TABS.map(
                (t) => `
                <button
                  type="button"
                  data-an-tab="${t.id}"
                  class="prd-btn ${activeTab === t.id ? "prd-btn-primary" : ""}"
                >
                  ${esc(t.label)}
                </button>
              `
              ).join("")}
            </div>
          </section>

          ${
            error
              ? `<div class="prd-alert prd-alert-error" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                   <span>${esc(error)}</span>
                   <div style="display:flex;gap:8px;">
                     <button id="anRetryBtn" type="button" class="prd-btn">Qayta urinish</button>
                     <button id="anLoginBtn" type="button" class="prd-btn prd-btn-primary">Administrator kirishi</button>
                   </div>
                 </div>`
              : ""
          }

          ${
            !activeTabObj.ready
              ? this._renderPendingStageNotice(activeTabObj)
              : loading
              ? this._renderSkeleton()
              : activeTab === "sales"
              ? this._renderSales()
              : this._renderOverview()
          }
        </div>
      `;

      this._bindEvents();

      if (!loading) {
        if (activeTab === "overview" && this.state.overviewPayload) {
          const chartHost = this.container.querySelector("#anOverviewChartHost");
          global.BogbonAdmin.analyticsCharts?.renderTrendChart(
            chartHost,
            this.state.overviewPayload.trendSeries || [],
            { metric: "revenue" }
          );
        } else if (activeTab === "sales" && this.state.salesPayload) {
          const salesHost = this.container.querySelector("#anSalesChartHost");
          global.BogbonAdmin.analyticsCharts?.renderTrendChart(
            salesHost,
            this.state.salesPayload.series || [],
            { metric: this.state.salesMetric }
          );
        }
      }

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: this.container });
      }
    }

    _bindEvents() {
      const root = this.container;

      root.querySelectorAll("[data-an-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextTab = btn.getAttribute("data-an-tab");
          if (nextTab === this.state.activeTab) return;
          this.state.activeTab = nextTab;
          this.loadActiveSection();
        });
      });

      root.querySelectorAll("[data-an-gran]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const g = btn.getAttribute("data-an-gran");
          if (!g || g === this.state.granularity) return;
          this.state.granularity = g;
          this.loadActiveSection();
        });
      });

      root.querySelectorAll("[data-an-metric]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const m = btn.getAttribute("data-an-metric");
          if (!m || m === this.state.salesMetric) return;
          this.state.salesMetric = m;
          this.render();
        });
      });

      root.querySelector("#anPresetSelect")?.addEventListener("change", (e) => {
        this.state.preset = e.target.value;
        if (this.state.preset !== "custom") {
          this.loadActiveSection();
        } else {
          this.render();
        }
      });

      root.querySelector("#anApplyRangeBtn")?.addEventListener("click", () => {
        const fromVal = root.querySelector("#anDateFrom")?.value || "";
        const toVal = root.querySelector("#anDateTo")?.value || "";
        this.state.preset = "custom";
        this.state.dateFrom = fromVal;
        this.state.dateTo = toVal;
        this.loadActiveSection();
      });

      root.querySelector("#anRetryBtn")?.addEventListener("click", () => this.loadActiveSection());
      root.querySelector("#anLoginBtn")?.addEventListener("click", () => {
        global.BogbonAdmin.auth?.openLoginModal(() => this.loadActiveSection());
      });
    }
  }

  global.BogbonAdmin.pages.AnalyticsPage = AnalyticsPage;
})(window);
