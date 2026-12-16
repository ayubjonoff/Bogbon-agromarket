(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.pages = global.BogbonAdmin.pages || {};

  const MOVEMENT_META = {
    stock_in: { label: "Kirim", bg: "#dcfce7", color: "#166534", border: "#86efac" },
    manual_out: { label: "Qo‘lda chiqim", bg: "#fef2f2", color: "#b91c1c", border: "#fecaca" },
    order_reserve: { label: "Buyurtma rezervi", bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
    order_release: { label: "Rezerv qaytarilishi", bg: "#f0fdf4", color: "#15803d", border: "#bbf7d0" },
    order_shipment: { label: "Buyurtma jo‘natilishi", bg: "#f5f3ff", color: "#6d28d9", border: "#ddd6fe" },
    inventory_adjustment: { label: "Inventarizatsiya tuzatishi", bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
  };

  const STOCK_OUT_REASONS = [
    "Yaroqsiz mahsulot",
    "Shikastlangan mahsulot",
    "Yo‘qotish",
    "Boshqa sabab",
  ];

  const ADJUSTMENT_REASONS = [
    "Davriy inventarizatsiya",
    "Qayta sanash natijasi",
    "Hisob xatosini tuzatish",
    "Tabiiy kamayish / qurish",
    "Boshqa sabab",
  ];

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatQty(val, unit = "") {
    const num = Number(val || 0);
    const formatted = Number.isInteger(num)
      ? num.toLocaleString("ru-RU")
      : num.toLocaleString("ru-RU", { maximumFractionDigits: 3 });
    return unit ? `${formatted} ${escapeHtml(unit)}` : formatted;
  }

  function formatMoney(val) {
    if (val === null || val === undefined || val === "") return "—";
    return `${Number(val).toLocaleString("ru-RU")} so‘m`;
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("uz-UZ", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (_) {
      return "—";
    }
  }

  function todayInputDate() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function renderStatusBadge(status) {
    if (status === "out") {
      return `<span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;">Tugagan</span>`;
    }
    if (status === "low") {
      return `<span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#fffbeb;color:#b45309;border:1px solid #fde68a;">Kam qolgan</span>`;
    }
    return `<span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#dcfce7;color:#166534;border:1px solid #86efac;">Yetarli</span>`;
  }

  class InventoryPage {
    constructor(options = {}) {
      this.container = options.container;
      this.navigate = options.navigate;
      this.state = {
        activeTab: "balances",
        loading: true,
        actionBusy: false,
        error: null,
        notice: null,
        modalError: null,
        stats: {
          total_products: 0,
          total_physical_stock: 0,
          total_reserved_stock: 0,
          total_available_stock: 0,
          low_stock_count: 0,
          out_of_stock_count: 0,
          unit_breakdown: [],
        },
        items: [],
        categories: [],
        productsOptions: [],
        pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 1 },
        filters: {
          q: "",
          category: "all",
          status: "all",
          page: 1,
          pageSize: 12,
        },
        movements: [],
        movPagination: { page: 1, pageSize: 15, totalItems: 0, totalPages: 1 },
        movFilters: {
          q: "",
          movement_type: "all",
          page: 1,
          pageSize: 15,
        },
        activeModal: null, // { type, productId, searchText }
      };
      this._searchTimer = null;
    }

    async mount() {
      await this.loadBalances();
    }

    async loadBalances() {
      this.state.loading = true;
      this.state.error = null;
      this.render();

      const res = await global.BogbonAdmin.inventoryService.getBalances(this.state.filters);
      this.state.loading = false;

      if (!res.ok) {
        this.state.error = res.error;
      } else {
        this.state.stats = res.data?.stats || this.state.stats;
        this.state.items = res.data?.items || [];
        this.state.categories = res.data?.categories || [];
        this.state.productsOptions = res.data?.products_options || [];
        this.state.pagination = res.data?.pagination || this.state.pagination;
      }
      this.render();
    }

    async loadMovements() {
      this.state.loading = true;
      this.state.error = null;
      this.render();

      const res = await global.BogbonAdmin.inventoryService.getMovements(this.state.movFilters);
      this.state.loading = false;

      if (!res.ok) {
        this.state.error = res.error;
      } else {
        this.state.movements = res.data?.items || [];
        this.state.movPagination = res.data?.pagination || this.state.movPagination;
      }
      this.render();
    }

    async switchTab(tab) {
      this.state.activeTab = tab;
      this.state.error = null;
      if (tab === "balances") await this.loadBalances();
      else if (tab === "movements") await this.loadMovements();
    }

    openModal(type, productId = "") {
      const defaultProd = productId || String(this.state.productsOptions[0]?.product_id || "");
      this.state.activeModal = {
        type,
        productId: defaultProd,
        searchText: "",
      };
      this.state.modalError = null;
      this.render();
    }

    closeModal() {
      this.state.activeModal = null;
      this.state.modalError = null;
      this.render();
    }

    _getFilteredOptions(searchText = "") {
      const q = String(searchText || "").trim().toLowerCase();
      const opts = this.state.productsOptions || [];
      if (!q) return opts;
      return opts.filter((p) => {
        const hay = `${p.name || ""} ${p.sku || ""}`.toLowerCase();
        return hay.includes(q);
      });
    }

    _getOptionProduct(productId) {
      return (
        this.state.productsOptions.find((p) => String(p.product_id) === String(productId)) || null
      );
    }

    async submitStockIn() {
      const root = this.container;
      const product_id = root.querySelector("#invInProduct")?.value || "";
      const quantity = Number(root.querySelector("#invInQty")?.value || 0);
      const unit = root.querySelector("#invInUnit")?.value.trim() || "dona";
      const unit_cost = root.querySelector("#invInCost")?.value || "";
      const supplier_name = root.querySelector("#invInSupplier")?.value.trim() || "";
      const document_number = root.querySelector("#invInDocNum")?.value.trim() || "";
      const note = root.querySelector("#invInNote")?.value.trim() || "";
      const movement_date = root.querySelector("#invInDate")?.value || todayInputDate();

      if (!product_id || quantity <= 0) {
        this.state.modalError = "Mahsulotni tanlang va 0 dan katta kirim miqdorini kiriting.";
        this.render();
        return;
      }

      this.state.actionBusy = true;
      this.state.modalError = null;
      this.render();

      const res = await global.BogbonAdmin.inventoryService.stockIn({
        product_id,
        quantity,
        unit,
        unit_cost,
        supplier_name,
        document_number,
        note,
        movement_date,
      });

      this.state.actionBusy = false;
      if (!res.ok) {
        this.state.modalError = res.error;
        this.render();
        return;
      }

      this.state.activeModal = null;
      this.state.notice = "Mahsulot kirimi saqlandi va mahsulot qoldig‘i yangilandi.";
      await this.loadBalances();
    }

    async submitStockOut() {
      const root = this.container;
      const product_id = root.querySelector("#invOutProduct")?.value || "";
      const quantity = Number(root.querySelector("#invOutQty")?.value || 0);
      const reason = root.querySelector("#invOutReason")?.value || "";
      const note = root.querySelector("#invOutNote")?.value.trim() || "";
      const movement_date = root.querySelector("#invOutDate")?.value || todayInputDate();

      const prod = this._getOptionProduct(product_id);
      if (!product_id || quantity <= 0) {
        this.state.modalError = "Mahsulotni tanlang va 0 dan katta chiqim miqdorini kiriting.";
        this.render();
        return;
      }
      if (prod && quantity > Number(prod.available_quantity)) {
        this.state.modalError = `Chiqim miqdori mavjud qoldiqdan (${formatQty(
          prod.available_quantity,
          prod.unit
        )}) oshmasligi kerak.`;
        this.render();
        return;
      }

      this.state.actionBusy = true;
      this.state.modalError = null;
      this.render();

      const res = await global.BogbonAdmin.inventoryService.stockOut({
        product_id,
        quantity,
        reason,
        note,
        movement_date,
      });

      this.state.actionBusy = false;
      if (!res.ok) {
        this.state.modalError = res.error;
        this.render();
        return;
      }

      this.state.activeModal = null;
      this.state.notice = "Mahsulot chiqimi tasdiqlandi va qoldiq kamaytirildi.";
      await this.loadBalances();
    }

    async submitAdjustment() {
      const root = this.container;
      const product_id = root.querySelector("#invAdjProduct")?.value || "";
      const countedRaw = root.querySelector("#invAdjCounted")?.value;
      const reason = root.querySelector("#invAdjReason")?.value || "";
      const note = root.querySelector("#invAdjNote")?.value.trim() || "";

      if (!product_id || countedRaw === "" || countedRaw === null || Number(countedRaw) < 0) {
        this.state.modalError = "Mahsulotni tanlang va haqiqiy sanalgan qoldiqni kiriting.";
        this.render();
        return;
      }

      this.state.actionBusy = true;
      this.state.modalError = null;
      this.render();

      const res = await global.BogbonAdmin.inventoryService.adjustStock({
        product_id,
        counted_quantity: Number(countedRaw),
        reason,
        note,
      });

      this.state.actionBusy = false;
      if (!res.ok) {
        this.state.modalError = res.error;
        this.render();
        return;
      }

      this.state.activeModal = null;
      this.state.notice = "Inventarizatsiya tasdiqlandi, mahsulot qoldig‘i yangilandi va tarixga yozildi.";
      await this.loadBalances();
    }

    async submitMinStock() {
      const root = this.container;
      const product_id = root.querySelector("#invMinProduct")?.value || "";
      const minRaw = root.querySelector("#invMinVal")?.value;

      if (!product_id || minRaw === "" || Number(minRaw) < 0) {
        this.state.modalError = "Minimal zaxira 0 yoki undan katta bo‘lishi kerak.";
        this.render();
        return;
      }

      this.state.actionBusy = true;
      this.state.modalError = null;
      this.render();

      const res = await global.BogbonAdmin.inventoryService.updateMinStock(product_id, Number(minRaw));
      this.state.actionBusy = false;

      if (!res.ok) {
        this.state.modalError = res.error;
        this.render();
        return;
      }

      this.state.activeModal = null;
      this.state.notice = "Minimal zaxira me'yori yangilandi.";
      await this.loadBalances();
    }

    _renderLowStockBanner() {
      const { low_stock_count, out_of_stock_count } = this.state.stats;
      if (low_stock_count === 0 && out_of_stock_count === 0) return "";

      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 16px;border-radius:14px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;margin-bottom:14px;font-size:13px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <i data-lucide="alert-triangle" style="width:18px;height:18px;color:#d97706;flex-shrink:0;"></i>
            <span>
              <strong>Ombor ogohlantirishi:</strong>
              ${out_of_stock_count > 0 ? `<strong>${out_of_stock_count} ta</strong> mahsulot tugagan` : ""}
              ${out_of_stock_count > 0 && low_stock_count > 0 ? " va " : ""}
              ${low_stock_count > 0 ? `<strong>${low_stock_count} ta</strong> mahsulot minimal zaxiradan kam qolgan` : ""}.
            </span>
          </div>
          <div style="display:flex;gap:6px;">
            ${
              out_of_stock_count > 0
                ? `<button type="button" data-inv-kpi="out" class="prd-btn" style="font-size:12px;padding:5px 10px;">Tugaganlarni ko‘rish</button>`
                : ""
            }
            ${
              low_stock_count > 0
                ? `<button type="button" data-inv-kpi="low" class="prd-btn" style="font-size:12px;padding:5px 10px;">Kam qolganlarni ko‘rish</button>`
                : ""
            }
          </div>
        </div>
      `;
    }

    _renderKpiCards() {
      const { stats, filters, activeTab } = this.state;
      const breakdownText =
        Array.isArray(stats.unit_breakdown) && stats.unit_breakdown.length > 0
          ? stats.unit_breakdown
              .slice(0, 3)
              .map((u) => formatQty(u.quantity, u.unit))
              .join(" • ")
          : "Barcha birliklar bo‘yicha";

      const cards = [
        {
          id: "all",
          label: "Jami mahsulotlar",
          value: `${stats.total_products} ta`,
          sub: `Band qilingan: ${formatQty(stats.total_reserved_stock)}`,
          accent: "#0f172a",
          active: activeTab === "balances" && filters.status === "all",
        },
        {
          id: "adequate",
          label: "Jami qoldiq",
          value: formatQty(stats.total_physical_stock),
          sub: breakdownText,
          accent: "#15803d",
          active: activeTab === "balances" && filters.status === "adequate",
        },
        {
          id: "low",
          label: "Kam qolgan mahsulotlar",
          value: `${stats.low_stock_count} ta`,
          sub: "Minimal zaxira chegarasida",
          accent: "#b45309",
          active: activeTab === "balances" && filters.status === "low",
        },
        {
          id: "out",
          label: "Tugagan mahsulotlar",
          value: `${stats.out_of_stock_count} ta`,
          sub: "Mavjud qoldiq 0",
          accent: "#b91c1c",
          active: activeTab === "balances" && filters.status === "out",
        },
      ];

      return `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px;">
          ${cards
            .map(
              (c) => `
              <button
                type="button"
                data-inv-kpi="${c.id}"
                style="text-align:left;padding:15px 16px;border-radius:16px;background:#ffffff;border:1.5px solid ${
                  c.active ? "#16a34a" : "#e2e8f0"
                };box-shadow:${
                c.active ? "0 4px 12px rgba(22,163,74,0.12)" : "none"
              };cursor:pointer;transition:all 0.15s ease;"
              >
                <div style="font-size:12.5px;font-weight:600;color:#64748b;margin-bottom:6px;">${escapeHtml(c.label)}</div>
                <div style="font-size:23px;font-weight:800;color:${c.accent};line-height:1.15;">${escapeHtml(c.value)}</div>
                <div style="font-size:11.5px;color:#64748b;margin-top:5px;">${escapeHtml(c.sub)}</div>
              </button>
            `
            )
            .join("")}
        </div>
      `;
    }

    _renderBalancesSection() {
      const { items, filters, categories, pagination, loading } = this.state;

      return `
        <section class="prd-card" style="margin-bottom:14px;">
          <div style="display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:8px;">
            <input
              id="invSearchInput"
              type="search"
              value="${escapeHtml(filters.q)}"
              placeholder="Mahsulot nomi yoki SKU kodi bo‘yicha qidirish..."
              class="prd-input"
            />

            <select id="invCategoryFilter" class="prd-select">
              <option value="all" ${filters.category === "all" ? "selected" : ""}>Kategoriya: Barchasi</option>
              ${categories
                .map(
                  (cat) =>
                    `<option value="${escapeHtml(cat)}" ${filters.category === cat ? "selected" : ""}>${escapeHtml(cat)}</option>`
                )
                .join("")}
            </select>

            <select id="invStatusFilter" class="prd-select">
              <option value="all" ${filters.status === "all" ? "selected" : ""}>Holati: Barchasi</option>
              <option value="adequate" ${filters.status === "adequate" ? "selected" : ""}>Yetarli</option>
              <option value="low" ${filters.status === "low" ? "selected" : ""}>Kam qolgan</option>
              <option value="out" ${filters.status === "out" ? "selected" : ""}>Tugagan</option>
            </select>

            <button id="invResetFiltersBtn" type="button" class="prd-btn" title="Filtrlarni tozalash">
              <i data-lucide="rotate-ccw" style="width:15px;height:15px;"></i>
            </button>
          </div>
        </section>

        <section class="prd-card">
          ${
            loading
              ? `<div style="padding:36px;text-align:center;color:#64748b;font-weight:700;">Mahsulotlar qoldig‘i yuklanmoqda...</div>`
              : items.length === 0
              ? `<div style="padding:36px;text-align:center;color:#64748b;">
                   <strong style="display:block;color:#0f172a;margin-bottom:4px;">Mahsulotlar topilmadi</strong>
                   Mahsulotlar bazasida yozuv topilmadi yoki filtr bo‘yicha mos mahsulot yo‘q.
                 </div>`
              : `
            <div class="prd-table-wrap">
              <table class="prd-table">
                <thead>
                  <tr>
                    <th>Rasm</th>
                    <th>Nomi</th>
                    <th>SKU</th>
                    <th>Kategoriya</th>
                    <th>Joriy qoldiq</th>
                    <th>Band qilingan miqdor</th>
                    <th>Mavjud qoldiq</th>
                    <th>Minimal zaxira</th>
                    <th>Holati</th>
                    <th>Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  ${items
                    .map((item) => {
                      const imgHtml = item.image_url
                        ? `<img src="${escapeHtml(item.image_url)}" alt="" style="width:38px;height:38px;border-radius:10px;object-fit:cover;border:1px solid #e2e8f0;" />`
                        : `<span style="width:38px;height:38px;border-radius:10px;background:#f1f5f9;color:#64748b;display:inline-flex;align-items:center;justify-content:center;"><i data-lucide="package" style="width:17px;height:17px;"></i></span>`;

                      return `
                        <tr>
                          <td>${imgHtml}</td>
                          <td>
                            <div class="prd-name-title">${escapeHtml(item.name)}</div>
                            <div class="prd-name-sub">Birlik: ${escapeHtml(item.unit)}</div>
                          </td>
                          <td><strong>${escapeHtml(item.sku)}</strong></td>
                          <td>${escapeHtml(item.category_name)}</td>
                          <td><strong>${formatQty(item.physical_quantity, item.unit)}</strong></td>
                          <td style="color:${item.reserved_quantity > 0 ? "#1d4ed8" : "#64748b"};font-weight:700;">
                            ${formatQty(item.reserved_quantity, item.unit)}
                          </td>
                          <td>
                            <strong style="color:${
                              item.available_quantity <= 0
                                ? "#b91c1c"
                                : item.available_quantity <= item.min_stock
                                ? "#b45309"
                                : "#15803d"
                            };">
                              ${formatQty(item.available_quantity, item.unit)}
                            </strong>
                          </td>
                          <td>
                            <button
                              type="button"
                              data-inv-action="min_stock"
                              data-product-id="${escapeHtml(item.product_id)}"
                              class="prd-btn"
                              style="padding:4px 9px;font-size:12px;"
                              title="Minimal zaxirani o‘zgartirish"
                            >
                              ${formatQty(item.min_stock, item.unit)}
                            </button>
                          </td>
                          <td>${renderStatusBadge(item.stock_status)}</td>
                          <td>
                            <div style="display:flex;gap:5px;flex-wrap:wrap;">
                              <button
                                type="button"
                                data-inv-action="stock_in"
                                data-product-id="${escapeHtml(item.product_id)}"
                                class="prd-btn prd-btn-primary"
                                style="padding:5px 9px;font-size:12px;"
                              >
                                + Kirim
                              </button>
                              <button
                                type="button"
                                data-inv-action="stock_out"
                                data-product-id="${escapeHtml(item.product_id)}"
                                class="prd-btn"
                                style="padding:5px 9px;font-size:12px;"
                              >
                                - Chiqim
                              </button>
                              <button
                                type="button"
                                data-inv-action="adjust"
                                data-product-id="${escapeHtml(item.product_id)}"
                                class="prd-btn"
                                style="padding:5px 9px;font-size:12px;"
                              >
                                Sanash
                              </button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:13px;color:#64748b;">
              <span>Sahifa ${pagination.page} / ${pagination.totalPages} (Jami: ${pagination.totalItems} ta mahsulot)</span>
              <div style="display:flex;gap:8px;">
                <button id="invPrevPageBtn" type="button" class="prd-btn" ${pagination.page <= 1 ? "disabled" : ""}>Oldingi</button>
                <button id="invNextPageBtn" type="button" class="prd-btn" ${pagination.page >= pagination.totalPages ? "disabled" : ""}>Keyingi</button>
              </div>
            </div>
            `
          }
        </section>
      `;
    }

    _renderMovementsSection() {
      const { movements, movFilters, movPagination, loading } = this.state;

      return `
        <section class="prd-card" style="margin-bottom:14px;">
          <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
            <input
              id="movSearchInput"
              type="search"
              value="${escapeHtml(movFilters.q)}"
              placeholder="Mahsulot nomi, SKU, buyurtma raqami, hujjat yoki administrator..."
              class="prd-input"
            />
            <select id="movTypeFilter" class="prd-select">
              <option value="all" ${movFilters.movement_type === "all" ? "selected" : ""}>Harakat turi: Barchasi</option>
              <option value="stock_in" ${movFilters.movement_type === "stock_in" ? "selected" : ""}>Kirim</option>
              <option value="manual_out" ${movFilters.movement_type === "manual_out" ? "selected" : ""}>Qo‘lda chiqim</option>
              <option value="order_reserve" ${movFilters.movement_type === "order_reserve" ? "selected" : ""}>Buyurtma rezervi</option>
              <option value="order_release" ${movFilters.movement_type === "order_release" ? "selected" : ""}>Rezerv qaytarilishi</option>
              <option value="order_shipment" ${movFilters.movement_type === "order_shipment" ? "selected" : ""}>Buyurtma jo‘natilishi</option>
              <option value="inventory_adjustment" ${movFilters.movement_type === "inventory_adjustment" ? "selected" : ""}>Inventarizatsiya tuzatishlari</option>
            </select>
          </div>
        </section>

        <section class="prd-card">
          <div style="font-size:12px;color:#64748b;margin-bottom:10px;">
            Tarixiy yozuvlar o‘zgartirilmaydi va o‘chirilmaydi. Xatoliklar alohida inventarizatsiya tuzatishi bilan qayd etiladi.
          </div>
          ${
            loading
              ? `<div style="padding:36px;text-align:center;color:#64748b;font-weight:700;">Harakatlar tarixi yuklanmoqda...</div>`
              : movements.length === 0
              ? `<div style="padding:36px;text-align:center;color:#64748b;">Harakatlar tarixi bo‘sh.</div>`
              : `
            <div class="prd-table-wrap">
              <table class="prd-table">
                <thead>
                  <tr>
                    <th>Sana va vaqt</th>
                    <th>Mahsulot nomi</th>
                    <th>Harakat turi</th>
                    <th>Miqdor</th>
                    <th>Oldingi qoldiq</th>
                    <th>Keyingi qoldiq</th>
                    <th>Buyurtma raqami</th>
                    <th>Administrator</th>
                    <th>Izoh / Tafsilot</th>
                  </tr>
                </thead>
                <tbody>
                  ${movements
                    .map((m) => {
                      const meta = MOVEMENT_META[m.movement_type] || {
                        label: m.movement_type,
                        bg: "#f1f5f9",
                        color: "#334155",
                        border: "#cbd5e1",
                      };
                      const qtyNum = Number(m.quantity || 0);
                      const qtyPrefix = qtyNum > 0 ? "+" : "";
                      const details = [
                        m.reason ? `Sabab: ${m.reason}` : "",
                        m.supplier_name ? `Yetkazib beruvchi: ${m.supplier_name}` : "",
                        m.document_number ? `Hujjat: ${m.document_number}` : "",
                        m.unit_cost ? `Narx: ${formatMoney(m.unit_cost)}` : "",
                        m.note || "",
                      ]
                        .filter(Boolean)
                        .join(" • ");

                      return `
                        <tr>
                          <td style="white-space:nowrap;">${formatDateTime(m.created_at || m.movement_date)}</td>
                          <td>
                            <div class="prd-name-title">${escapeHtml(m.product_name)}</div>
                            ${m.product_sku ? `<div class="prd-name-sub">${escapeHtml(m.product_sku)}</div>` : ""}
                          </td>
                          <td>
                            <span style="display:inline-flex;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:${meta.bg};color:${meta.color};border:1px solid ${meta.border};">
                              ${escapeHtml(meta.label)}
                            </span>
                          </td>
                          <td>
                            <strong style="color:${qtyNum >= 0 ? "#15803d" : "#b91c1c"};">
                              ${qtyPrefix}${formatQty(qtyNum, m.unit)}
                            </strong>
                          </td>
                          <td>${formatQty(m.previous_quantity, m.unit)}</td>
                          <td><strong>${formatQty(m.new_quantity, m.unit)}</strong></td>
                          <td>${m.order_number ? `<span class="prd-count-pill">${escapeHtml(m.order_number)}</span>` : "—"}</td>
                          <td>${escapeHtml(m.performed_by_email || "Tizim / Checkout")}</td>
                          <td style="max-width:260px;">${escapeHtml(details || "—")}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:13px;color:#64748b;">
              <span>Sahifa ${movPagination.page} / ${movPagination.totalPages} (Jami: ${movPagination.totalItems} ta yozuv)</span>
              <div style="display:flex;gap:8px;">
                <button id="movPrevPageBtn" type="button" class="prd-btn" ${movPagination.page <= 1 ? "disabled" : ""}>Oldingi</button>
                <button id="movNextPageBtn" type="button" class="prd-btn" ${movPagination.page >= movPagination.totalPages ? "disabled" : ""}>Keyingi</button>
              </div>
            </div>
            `
          }
        </section>
      `;
    }

    _renderProductPicker(selectId, searchInputId, selectedProductId, searchText = "") {
      const filteredOpts = this._getFilteredOptions(searchText);
      const activeId =
        filteredOpts.find((p) => String(p.product_id) === String(selectedProductId))?.product_id ||
        filteredOpts[0]?.product_id ||
        "";

      return `
        <div class="prd-field">
          <label class="prd-label">Mahsulotni yozib qidiring va tanlang *</label>
          <input
            id="${searchInputId}"
            type="search"
            value="${escapeHtml(searchText)}"
            placeholder="Masalan: shlang, kran, o‘g‘it yoki SKU yozing..."
            class="prd-input"
            style="margin-bottom:6px;"
          />
          <select id="${selectId}" class="prd-select">
            ${
              filteredOpts.length === 0
                ? `<option value="">Mos mahsulot topilmadi</option>`
                : filteredOpts
                    .map(
                      (p) => `
                    <option value="${escapeHtml(p.product_id)}" ${
                        String(p.product_id) === String(activeId) ? "selected" : ""
                      }>
                      ${escapeHtml(p.name)} (${escapeHtml(p.sku)}) — Mavjud: ${formatQty(p.available_quantity, p.unit)}
                    </option>
                  `
                    )
                    .join("")
            }
          </select>
        </div>
      `;
    }

    _renderModal() {
      const modal = this.state.activeModal;
      if (!modal) return "";

      const filteredOpts = this._getFilteredOptions(modal.searchText || "");
      const selectedProd =
        this._getOptionProduct(modal.productId) ||
        filteredOpts[0] ||
        this.state.productsOptions[0] ||
        null;

      if (modal.type === "stock_in") {
        return `
          <div class="prd-modal-backdrop" id="invModalBackdrop">
            <div class="prd-modal" style="max-width:560px;">
              <h3 style="margin:0 0 6px;font-size:17px;font-weight:800;color:#0f172a;">Mahsulot kirimi qo‘shish</h3>
              <p style="margin:0 0 12px;font-size:12.5px;color:#64748b;">
                Mahsulotni nomini yozib toping yoki ro‘yxatdan tanlang. Kirim tasdiqlanganda joriy qoldiq oshadi.
              </p>
              ${this.state.modalError ? `<div class="prd-alert prd-alert-error">${escapeHtml(this.state.modalError)}</div>` : ""}

              ${this._renderProductPicker("invInProduct", "invInSearch", selectedProd?.product_id, modal.searchText)}

              <div class="prd-form-grid-2" style="margin-top:8px;">
                <div class="prd-field">
                  <label class="prd-label">Kirim miqdori *</label>
                  <input id="invInQty" type="number" step="0.001" min="0.001" placeholder="Masalan: 50" class="prd-input" />
                </div>
                <div class="prd-field">
                  <label class="prd-label">O‘lchov birligi</label>
                  <select id="invInUnit" class="prd-select">
                    ${["dona", "kg", "litr", "qop", "metr", "pachka", "quti"]
                      .map(
                        (u) =>
                          `<option value="${u}" ${(selectedProd?.unit || "dona") === u ? "selected" : ""}>${u}</option>`
                      )
                      .join("")}
                  </select>
                </div>
                <div class="prd-field">
                  <label class="prd-label">Xarid narxi (so‘m, ixtiyoriy)</label>
                  <input id="invInCost" type="number" step="1" min="0" placeholder="Masalan: 45000" class="prd-input" />
                </div>
                <div class="prd-field">
                  <label class="prd-label">Sana</label>
                  <input id="invInDate" type="date" value="${todayInputDate()}" class="prd-input" />
                </div>
                <div class="prd-field">
                  <label class="prd-label">Yetkazib beruvchi (ixtiyoriy)</label>
                  <input id="invInSupplier" type="text" placeholder="Firma yoki yetkazib beruvchi..." class="prd-input" />
                </div>
                <div class="prd-field">
                  <label class="prd-label">Hujjat raqami (ixtiyoriy)</label>
                  <input id="invInDocNum" type="text" placeholder="Masalan: NK-2026-041" class="prd-input" />
                </div>
              </div>

              <div class="prd-field" style="margin-top:8px;">
                <label class="prd-label">Izoh</label>
                <textarea id="invInNote" rows="2" placeholder="Kirim bo‘yicha qo‘shimcha izoh..." class="prd-textarea"></textarea>
              </div>

              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                <button id="invModalCancelBtn" type="button" class="prd-btn">Bekor qilish</button>
                <button id="invSubmitInBtn" type="button" class="prd-btn prd-btn-primary" ${this.state.actionBusy ? "disabled" : ""}>
                  ${this.state.actionBusy ? "Saqlanmoqda..." : "Kirimni tasdiqlash"}
                </button>
              </div>
            </div>
          </div>
        `;
      }

      if (modal.type === "stock_out") {
        return `
          <div class="prd-modal-backdrop" id="invModalBackdrop">
            <div class="prd-modal" style="max-width:520px;">
              <h3 style="margin:0 0 6px;font-size:17px;font-weight:800;color:#b91c1c;">Mahsulot chiqimi qo‘shish</h3>
              <p style="margin:0 0 12px;font-size:12.5px;color:#64748b;">
                Mavjud qoldiq: <strong>${formatQty(
                  selectedProd?.available_quantity || 0,
                  selectedProd?.unit || "dona"
                )}</strong>. Chiqim miqdori bundan oshmasligi shart.
              </p>
              ${this.state.modalError ? `<div class="prd-alert prd-alert-error">${escapeHtml(this.state.modalError)}</div>` : ""}

              ${this._renderProductPicker("invOutProduct", "invOutSearch", selectedProd?.product_id, modal.searchText)}

              <div class="prd-form-grid-2" style="margin-top:8px;">
                <div class="prd-field">
                  <label class="prd-label">Chiqim miqdori (${escapeHtml(selectedProd?.unit || "dona")}) *</label>
                  <input id="invOutQty" type="number" step="0.001" min="0.001" max="${
                    selectedProd?.available_quantity || 0
                  }" placeholder="Miqdor..." class="prd-input" />
                </div>
                <div class="prd-field">
                  <label class="prd-label">Sana</label>
                  <input id="invOutDate" type="date" value="${todayInputDate()}" class="prd-input" />
                </div>
              </div>

              <div class="prd-field" style="margin-top:8px;">
                <label class="prd-label">Chiqim sababi *</label>
                <select id="invOutReason" class="prd-select">
                  ${STOCK_OUT_REASONS.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join("")}
                </select>
              </div>

              <div class="prd-field" style="margin-top:8px;">
                <label class="prd-label">Izoh</label>
                <textarea id="invOutNote" rows="2" placeholder="Chiqim sababi tafsilotlari..." class="prd-textarea"></textarea>
              </div>

              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                <button id="invModalCancelBtn" type="button" class="prd-btn">Bekor qilish</button>
                <button id="invSubmitOutBtn" type="button" class="prd-btn prd-btn-danger" ${this.state.actionBusy ? "disabled" : ""}>
                  ${this.state.actionBusy ? "Saqlanmoqda..." : "Chiqimni tasdiqlash"}
                </button>
              </div>
            </div>
          </div>
        `;
      }

      if (modal.type === "adjust") {
        const sysQty = Number(selectedProd?.physical_quantity || 0);
        const resQty = Number(selectedProd?.reserved_quantity || 0);
        return `
          <div class="prd-modal-backdrop" id="invModalBackdrop">
            <div class="prd-modal" style="max-width:520px;">
              <h3 style="margin:0 0 6px;font-size:17px;font-weight:800;color:#0f172a;">Inventarizatsiya (Qoldiqni solishtirish)</h3>
              <p style="margin:0 0 12px;font-size:12.5px;color:#64748b;">
                Ombordagi haqiqiy sanalgan miqdorni kiriting. Tasdiqlangandan keyingina mahsulot qoldig‘i yangilanadi.
              </p>
              ${this.state.modalError ? `<div class="prd-alert prd-alert-error">${escapeHtml(this.state.modalError)}</div>` : ""}

              ${this._renderProductPicker("invAdjProduct", "invAdjSearch", selectedProd?.product_id, modal.searchText)}

              <div class="prd-form-grid-2" style="margin-top:8px;">
                <div class="prd-field">
                  <label class="prd-label">Tizimdagi joriy qoldiq</label>
                  <input type="text" readonly value="${formatQty(sysQty, selectedProd?.unit || "dona")}" class="prd-input" style="background:#f8fafc;font-weight:700;" />
                </div>
                <div class="prd-field">
                  <label class="prd-label">Haqiqiy sanalgan qoldiq *</label>
                  <input id="invAdjCounted" type="number" step="0.001" min="${resQty}" value="${sysQty}" class="prd-input" />
                </div>
              </div>

              <div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;justify-content:space-between;font-size:13px;">
                <span>Hisoblangan farq:</span>
                <strong id="invAdjDiffPreview" style="color:#64748b;">0 ${escapeHtml(selectedProd?.unit || "dona")}</strong>
              </div>

              <div class="prd-field" style="margin-top:8px;">
                <label class="prd-label">Tuzatish sababi *</label>
                <select id="invAdjReason" class="prd-select">
                  ${ADJUSTMENT_REASONS.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join("")}
                </select>
              </div>

              <div class="prd-field" style="margin-top:8px;">
                <label class="prd-label">Izoh</label>
                <textarea id="invAdjNote" rows="2" placeholder="Inventarizatsiya bo‘yicha izoh..." class="prd-textarea"></textarea>
              </div>

              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                <button id="invModalCancelBtn" type="button" class="prd-btn">Bekor qilish</button>
                <button id="invSubmitAdjBtn" type="button" class="prd-btn prd-btn-primary" ${this.state.actionBusy ? "disabled" : ""}>
                  ${this.state.actionBusy ? "Saqlanmoqda..." : "Inventarizatsiyani tasdiqlash"}
                </button>
              </div>
            </div>
          </div>
        `;
      }

      if (modal.type === "min_stock") {
        return `
          <div class="prd-modal-backdrop" id="invModalBackdrop">
            <div class="prd-modal" style="max-width:440px;">
              <h3 style="margin:0 0 6px;font-size:17px;font-weight:800;color:#0f172a;">Minimal zaxirani belgilash</h3>
              <p style="margin:0 0 12px;font-size:12.5px;color:#64748b;">
                Mavjud qoldiq ushbu me'yordan pastga tushsa, «Kam qolgan» ogohlantirishi ko‘rsatiladi.
              </p>
              ${this.state.modalError ? `<div class="prd-alert prd-alert-error">${escapeHtml(this.state.modalError)}</div>` : ""}

              <input id="invMinProduct" type="hidden" value="${escapeHtml(selectedProd?.product_id || "")}" />
              <div class="prd-field">
                <label class="prd-label">Mahsulot</label>
                <input type="text" readonly value="${escapeHtml(selectedProd?.name || "")}" class="prd-input" style="background:#f8fafc;font-weight:700;" />
              </div>

              <div class="prd-field" style="margin-top:8px;">
                <label class="prd-label">Minimal zaxira (${escapeHtml(selectedProd?.unit || "dona")}) *</label>
                <input id="invMinVal" type="number" step="0.001" min="0" value="${Number(selectedProd?.min_stock ?? 5)}" class="prd-input" />
              </div>

              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                <button id="invModalCancelBtn" type="button" class="prd-btn">Bekor qilish</button>
                <button id="invSubmitMinBtn" type="button" class="prd-btn prd-btn-primary" ${this.state.actionBusy ? "disabled" : ""}>
                  Saqlash
                </button>
              </div>
            </div>
          </div>
        `;
      }

      return "";
    }

    render() {
      if (!this.container) return;
      const { activeTab } = this.state;

      this.container.innerHTML = `
        <div class="prd-wrap">
          ${this._renderLowStockBanner()}
          ${this._renderKpiCards()}

          <section class="prd-card" style="margin-bottom:14px;">
            <div class="prd-header">
              <div>
                <div class="prd-title-row">
                  <h2 class="prd-title">Ombor nazorati</h2>
                  <span class="prd-count-pill">Yagona manba: Mahsulotlar bazasi</span>
                </div>
                <p class="prd-subtitle">Mahsulot qoldiqlari, buyurtma rezervlari, kirim-chiqim va harakatlar tarixi</p>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="invOpenInBtn" type="button" class="prd-btn prd-btn-primary">
                  <i data-lucide="plus-circle" style="width:15px;height:15px;"></i>
                  <span>Kirim qo‘shish</span>
                </button>
                <button id="invOpenOutBtn" type="button" class="prd-btn prd-btn-danger">
                  <i data-lucide="minus-circle" style="width:15px;height:15px;"></i>
                  <span>Chiqim qo‘shish</span>
                </button>
                <button id="invOpenAdjBtn" type="button" class="prd-btn">
                  <i data-lucide="clipboard-check" style="width:15px;height:15px;"></i>
                  <span>Inventarizatsiya</span>
                </button>
              </div>
            </div>

            <div style="display:flex;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;flex-wrap:wrap;">
              <button
                type="button"
                data-inv-tab="balances"
                class="prd-btn ${activeTab === "balances" ? "prd-btn-primary" : ""}"
              >
                Mahsulotlar qoldig‘i
              </button>
              <button
                type="button"
                data-inv-tab="movements"
                class="prd-btn ${activeTab === "movements" ? "prd-btn-primary" : ""}"
              >
                Harakatlar tarixi
              </button>
            </div>
          </section>

          ${
            this.state.error
              ? `<div class="prd-alert prd-alert-error" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                   <span>${escapeHtml(this.state.error)}</span>
                   <button id="invAuthBtn" type="button" class="prd-btn prd-btn-primary">Administrator kirishi</button>
                 </div>`
              : ""
          }
          ${this.state.notice ? `<div class="prd-alert prd-alert-success">${escapeHtml(this.state.notice)}</div>` : ""}

          ${activeTab === "balances" ? this._renderBalancesSection() : this._renderMovementsSection()}
        </div>
        ${this._renderModal()}
      `;

      this._bindEvents();

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: this.container });
      }
    }

    _bindEvents() {
      const root = this.container;

      root.querySelector("#invAuthBtn")?.addEventListener("click", () => {
        global.BogbonAdmin.auth?.openLoginModal(() => this.loadBalances());
      });

      root.querySelectorAll("[data-inv-kpi]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const kpi = btn.getAttribute("data-inv-kpi");
          this.state.activeTab = "balances";
          this.state.filters.status = kpi;
          this.state.filters.page = 1;
          this.loadBalances();
        });
      });

      root.querySelectorAll("[data-inv-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.switchTab(btn.getAttribute("data-inv-tab"));
        });
      });

      root.querySelector("#invOpenInBtn")?.addEventListener("click", () => this.openModal("stock_in"));
      root.querySelector("#invOpenOutBtn")?.addEventListener("click", () => this.openModal("stock_out"));
      root.querySelector("#invOpenAdjBtn")?.addEventListener("click", () => this.openModal("adjust"));

      root.querySelectorAll("[data-inv-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.openModal(btn.getAttribute("data-inv-action"), btn.getAttribute("data-product-id"));
        });
      });

      root.querySelector("#invSearchInput")?.addEventListener("input", (e) => {
        this.state.filters.q = e.target.value;
        this.state.filters.page = 1;
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this.loadBalances(), 300);
      });

      root.querySelector("#invCategoryFilter")?.addEventListener("change", (e) => {
        this.state.filters.category = e.target.value;
        this.state.filters.page = 1;
        this.loadBalances();
      });

      root.querySelector("#invStatusFilter")?.addEventListener("change", (e) => {
        this.state.filters.status = e.target.value;
        this.state.filters.page = 1;
        this.loadBalances();
      });

      root.querySelector("#invResetFiltersBtn")?.addEventListener("click", () => {
        this.state.filters = { q: "", category: "all", status: "all", page: 1, pageSize: 12 };
        this.loadBalances();
      });

      root.querySelector("#invPrevPageBtn")?.addEventListener("click", () => {
        if (this.state.filters.page > 1) {
          this.state.filters.page -= 1;
          this.loadBalances();
        }
      });

      root.querySelector("#invNextPageBtn")?.addEventListener("click", () => {
        if (this.state.filters.page < this.state.pagination.totalPages) {
          this.state.filters.page += 1;
          this.loadBalances();
        }
      });

      root.querySelector("#movSearchInput")?.addEventListener("input", (e) => {
        this.state.movFilters.q = e.target.value;
        this.state.movFilters.page = 1;
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this.loadMovements(), 300);
      });

      root.querySelector("#movTypeFilter")?.addEventListener("change", (e) => {
        this.state.movFilters.movement_type = e.target.value;
        this.state.movFilters.page = 1;
        this.loadMovements();
      });

      root.querySelector("#movPrevPageBtn")?.addEventListener("click", () => {
        if (this.state.movFilters.page > 1) {
          this.state.movFilters.page -= 1;
          this.loadMovements();
        }
      });

      root.querySelector("#movNextPageBtn")?.addEventListener("click", () => {
        if (this.state.movFilters.page < this.state.movPagination.totalPages) {
          this.state.movFilters.page += 1;
          this.loadMovements();
        }
      });

      root.querySelector("#invModalCancelBtn")?.addEventListener("click", () => this.closeModal());
      root.querySelector("#invModalBackdrop")?.addEventListener("click", (e) => {
        if (e.target.id === "invModalBackdrop") this.closeModal();
      });

      // Qidiruv matni yozilganda ro'yxatni yangilash (kursor va qiymat saqlanadi)
      [
        { searchId: "#invInSearch", selectId: "#invInProduct" },
        { searchId: "#invOutSearch", selectId: "#invOutProduct" },
        { searchId: "#invAdjSearch", selectId: "#invAdjProduct" },
      ].forEach(({ searchId, selectId }) => {
        root.querySelector(searchId)?.addEventListener("input", (e) => {
          const val = e.target.value;
          const selStart = e.target.selectionStart;
          if (!this.state.activeModal) return;
          this.state.activeModal.searchText = val;
          const matches = this._getFilteredOptions(val);
          if (matches.length > 0) {
            this.state.activeModal.productId = String(matches[0].product_id);
          }
          this.render();
          const newInput = this.container.querySelector(searchId);
          if (newInput) {
            newInput.focus();
            if (typeof selStart === "number") {
              try {
                newInput.setSelectionRange(selStart, selStart);
              } catch (_) {}
            }
          }
        });

        root.querySelector(selectId)?.addEventListener("change", (e) => {
          if (this.state.activeModal) {
            this.state.activeModal.productId = e.target.value;
            this.render();
          }
        });
      });

      root.querySelector("#invAdjCounted")?.addEventListener("input", (e) => {
        const prod = this._getOptionProduct(this.state.activeModal?.productId);
        const sysQty = Number(prod?.physical_quantity || 0);
        const counted = Number(e.target.value || 0);
        const diff = Math.round((counted - sysQty) * 1000) / 1000;
        const preview = root.querySelector("#invAdjDiffPreview");
        if (preview) {
          preview.textContent = `${diff > 0 ? "+" : ""}${formatQty(diff, prod?.unit || "dona")}`;
          preview.style.color = diff > 0 ? "#15803d" : diff < 0 ? "#b91c1c" : "#64748b";
        }
      });

      root.querySelector("#invSubmitInBtn")?.addEventListener("click", () => this.submitStockIn());
      root.querySelector("#invSubmitOutBtn")?.addEventListener("click", () => this.submitStockOut());
      root.querySelector("#invSubmitAdjBtn")?.addEventListener("click", () => this.submitAdjustment());
      root.querySelector("#invSubmitMinBtn")?.addEventListener("click", () => this.submitMinStock());
    }
  }

  global.BogbonAdmin.pages.InventoryPage = InventoryPage;
})(window);
