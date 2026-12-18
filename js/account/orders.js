// js/account/orders.js
// Bogbon Smart Farmer — Buyurtmalarim bosh moduli (Controller)

import { createInitialState } from "./orders-state.js";
import { fetchMyOrders, fetchOrderDetail } from "./orders-api.js";
import { renderOrdersView } from "./orders-render.js";
import { openOrderModal, openOrderModalLoading, openOrderModalError } from "./orders-modal.js";

const state = createInitialState();
let containerEl = null;
let searchTimer = null;

function render() {
  if (!containerEl) return;
  containerEl.innerHTML = renderOrdersView(state);
  bindEvents();
}

function bindEvents() {
  // Status filter (KPI kartalar va Pill tugmalar)
  containerEl.querySelectorAll("[data-bo-status]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filters.status = btn.getAttribute("data-bo-status") || "all";
      render();
    });
  });

  // Qidiruv
  const searchInput = containerEl.querySelector("[data-bo-search]");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      const val = e.target.value;
      searchTimer = setTimeout(() => {
        state.filters.search = val;
        render();
        const nextInput = containerEl.querySelector("[data-bo-search]");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(val.length, val.length);
        }
      }, 180);
    });
  }

  // Sana filtri
  const dateSelect = containerEl.querySelector("[data-bo-date]");
  if (dateSelect) {
    dateSelect.addEventListener("change", (e) => {
      state.filters.dateRange = e.target.value;
      render();
    });
  }

  // Saralash
  const sortSelect = containerEl.querySelector("[data-bo-sort]");
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      render();
    });
  }

  // Filtrlarni tozalash
  const resetBtn = containerEl.querySelector("[data-bo-reset]");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.filters = { status: "all", search: "", dateRange: "all", sort: "newest" };
      render();
    });
  }

  // Qayta yuklash
  const retryBtn = containerEl.querySelector("[data-bo-retry]");
  if (retryBtn) {
    retryBtn.addEventListener("click", () => loadOrders());
  }

  // Tafsilotlar modalini ochish
  containerEl.querySelectorAll("[data-bo-open]").forEach((el) => {
    el.addEventListener("click", async () => {
      const id = el.getAttribute("data-bo-open");
      if (!id) return;
      openOrderModalLoading();
      try {
        const detail = await fetchOrderDetail(id);
        openOrderModal(detail);
      } catch (err) {
        openOrderModalError(err?.message || "Tafsilotlarni yuklab bo‘lmadi.");
      }
    });
  });
}

export async function loadOrders() {
  state.loading = true;
  state.error = "";
  render();

  try {
    const data = await fetchMyOrders();
    state.orders = Array.isArray(data?.items) ? data.items : [];
    state.stats = data?.stats || state.stats;
  } catch (err) {
    state.error = err?.message || "Server bilan aloqa uzildi.";
  } finally {
    state.loading = false;
    render();
  }
}

export function initOrdersModule(targetId = "tabPanel_orders") {
  containerEl = document.getElementById(targetId);
  if (!containerEl) return;
  loadOrders();
}

// Avtomatik ishga tushirish
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => initOrdersModule("tabPanel_orders"));
} else {
  initOrdersModule("tabPanel_orders");
}
