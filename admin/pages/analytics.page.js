(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.pages = global.BogbonAdmin.pages || {};

  const TABS = [
    { id: "overview", label: "Umumiy tahlil", ready: true },
    { id: "sales", label: "Savdo hisobotlari", ready: false, stage: "4-bosqich" },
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
        loading: true,
        error: null,
        meta: null,
        payload: null,
      };
    }

    async mount() {
      await this.loadOverview();
    }

    async loadOverview() {
      this.state.loading = true;
      this.state.error = null;
      this.render();

      const params = { preset: this.state.preset };
      if (this.state.preset === "custom") {
        params.dateFrom = this.state.dateFrom;
        params.dateTo = this.state.dateTo;
      }

      const res = await global.BogbonAdmin.analyticsService.getOverview(params);
      if (res.aborted) return;

      this.state.loading = false;
      if (!res.ok) {
        this.state.error = res.error;
        this.render();
        return;
      }

      this.state.meta = res.data?.meta || null;
      this.state.payload = res.data?.payload || null;
      if (this.state.meta?.period) {
        this.state.dateFrom = this.state.meta.period.from;
        this.state.dateTo = this.state.meta.period.to;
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
      const { payload, meta } = this.state;
      if (!payload) {
        return `
          <div class="prd-card" style="padding:36px;text-align:center;color:#64748b;">
            <strong style="display:block;color:#0f172a;margin-bottom:6px;">Tahlil ma'lumotlari topilmadi</strong>
            Tanlangan davr bo‘yicha ko‘rsatkichlar mavjud emas.
          </div>
        `;
      }

      const { kpis, financials, trendSeries = [], topProducts = [], categoryBreakdown = [] } = payload;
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
          icon: "banknote",
        },
        {
          title: "Buyurtmalar soni",
          value: `${Number(kpis.ordersCount?.value || 0)} ta`,
          prev: `${Number(kpis.ordersCount?.previousValue || 0)} ta (Jami faol: ${Number(kpis.ordersCount?.activeOrdersCount || 0)} ta)`,
          growth: kpis.ordersCount?.growth,
          accent: "#0f172a",
          icon: "shopping-bag",
        },
        {
          title: "O‘rtacha chek",
          value: formatMoney(kpis.averageOrderValue?.value),
          prev: formatMoney(kpis.averageOrderValue?.previousValue),
          growth: kpis.averageOrderValue?.growth,
          accent: "#0369a1",
          icon: "receipt",
        },
        {
          title: "Yangi mijozlar soni",
          value: `${Number(kpis.newCustomersCount?.value || 0)} nafar`,
          prev: `${Number(kpis.newCustomersCount?.previousValue || 0)} nafar`,
          growth: kpis.newCustomersCount?.growth,
          accent: "#6d28d9",
          icon: "user-plus",
        },
      ];

      const profitText = financials.profit?.hasCostData
        ? `${formatMoney(financials.profit.grossProfit)} (${financials.profit.coveragePercent}% mahsulot tannarxi asosida)`
        : "Tannarx ma'lumoti kiritilmagan";

      return `
        <!-- 4 TA ASOSIY KPI KARTA -->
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

        <!-- HISOB-KITOB ANIQLIGI PANELI -->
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

        <!-- INTERAKTIV SAVDO DINAMIKASI GRAFIGI -->
        <section class="prd-card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">Savdo dinamikasi (Kunlik haqiqiy tushum)</h3>
              <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Ustun ustiga sichqonchani olib boring — aniq sana, tushum va buyurtmalar soni ko‘rinadi</p>
            </div>
          </div>
          <div id="anOverviewChartHost"></div>
        </section>

        <!-- TOP MAHSULOTLAR VA KATEGORIYALAR -->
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

    _renderPendingStageNotice(tabObj) {
      return `
        <section class="prd-card" style="padding:36px;text-align:center;">
          <span class="prd-count-pill" style="margin-bottom:10px;">${esc(tabObj.stage)} rejada</span>
          <h3 style="margin:6px 0;font-size:17px;font-weight:800;color:#0f172a;">«${esc(tabObj.label)}» bo‘limi</h3>
          <p style="margin:0 auto;max-width:520px;font-size:13px;color:#64748b;">
            Hozir <strong>3-bosqich: Umumiy tahlil</strong> faol. Ushbu bo‘lim tasdiqlangan ishlab chiqish ketma-ketligi bo‘yicha ${esc(tabObj.stage)}da ishga tushiriladi.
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
          <!-- SARLAVHA VA VAQT FILTRLARI -->
          <section class="prd-card" style="margin-bottom:14px;">
            <div class="prd-header">
              <div>
                <div class="prd-title-row">
                  <h2 class="prd-title">Tahlil va hisobotlar</h2>
                  <span class="prd-count-pill">3-bosqich: Umumiy tahlil</span>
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

            <!-- 6 TA BO'LIM NAVIGATSIYASI -->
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
              : this._renderOverview()
          }
        </div>
      `;

      this._bindEvents();

      if (activeTab === "overview" && !loading && this.state.payload) {
        const chartHost = this.container.querySelector("#anOverviewChartHost");
        global.BogbonAdmin.analyticsCharts?.renderTrendChart(
          chartHost,
          this.state.payload.trendSeries || []
        );
      }

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: this.container });
      }
    }

    _bindEvents() {
      const root = this.container;

      root.querySelectorAll("[data-an-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.activeTab = btn.getAttribute("data-an-tab");
          this.render();
        });
      });

      root.querySelector("#anPresetSelect")?.addEventListener("change", (e) => {
        this.state.preset = e.target.value;
        if (this.state.preset !== "custom") {
          this.loadOverview();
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
        this.loadOverview();
      });

      root.querySelector("#anRetryBtn")?.addEventListener("click", () => this.loadOverview());
      root.querySelector("#anLoginBtn")?.addEventListener("click", () => {
        global.BogbonAdmin.auth?.openLoginModal(() => this.loadOverview());
      });
    }
  }

  global.BogbonAdmin.pages.AnalyticsPage = AnalyticsPage;
})(window);
