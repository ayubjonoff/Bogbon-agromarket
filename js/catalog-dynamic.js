// js/catalog-dynamic.js
// Bog'bon Agromarket — Dinamik katalog, 1-harfdan qidiruv, filtr va bo'limga mos Tavsiya etilganlar

(function (global) {
  "use strict";

  const R = () => global.BogbonCategoryRenderer;

  function getSb() {
    if (global.supabaseClient) return global.supabaseClient;
    if (global.BogbonAuth && typeof global.BogbonAuth.getClient === "function") {
      return global.BogbonAuth.getClient();
    }
    return null;
  }

  function detectDevice() {
    const w = global.innerWidth || 1280;
    if (w < 640) return "mobile";
    if (w < 1024) return "tablet";
    return "desktop";
  }

  function isVisibleForCurrentDevice(cat, device) {
    const dv = cat.device_visibility;
    if (!dv || typeof dv !== "object") return true;
    return dv[device] !== false;
  }

  function isWithinDateWindow(cat, nowMs) {
    if (cat.start_date) {
      const s = new Date(cat.start_date).getTime();
      if (!Number.isNaN(s) && nowMs < s) return false;
    }
    if (cat.end_date) {
      const e = new Date(cat.end_date).getTime();
      if (!Number.isNaN(e) && nowMs > e) return false;
    }
    return true;
  }

  function isPublishable(cat, device, nowMs) {
    if (!cat) return false;
    if (cat.is_active === false) return false;
    if (cat.is_visible === false) return false;
    if (cat.status && cat.status !== "published") return false;
    if (!isVisibleForCurrentDevice(cat, device)) return false;
    if (!isWithinDateWindow(cat, nowMs)) return false;
    return true;
  }

  function hasPlacement(cat, placementKey) {
    const arr = Array.isArray(cat.placements) ? cat.placements : [];
    if (arr.length === 0) {
      return cat.parent_id ? placementKey === "catalog_bar" : placementKey === "catalog_tabs";
    }
    return arr.includes(placementKey);
  }

  function sortCats(list) {
    return [...list].sort((a, b) => {
      const d = Number(a.sort_order || 0) - Number(b.sort_order || 0);
      if (d !== 0) return d;
      return String(a.name || "").localeCompare(String(b.name || ""), "uz");
    });
  }

  // 6 ta katta rasmli banner ostidagi mayda pill-qatorni yashirish
  function hideSubPillBar() {
    const bar = document.getElementById("catalogCategoryBar");
    if (bar) {
      bar.innerHTML = "";
      bar.style.display = "none";
    }
    // Agar index.html da statik qator bo'lsa (Mineral o'g'itlar / Himoya vositalari / ...)
    const grid = document.getElementById("catalogProductGrid");
    if (grid && grid.parentElement) {
      const candidateRows = grid.parentElement.querySelectorAll("div, nav");
      candidateRows.forEach((el) => {
        if (el.id === "homepageCategoriesBlock" || el.id === "catalogProductGrid") return;
        const buttons = el.querySelectorAll("button");
        if (buttons.length >= 4 && buttons.length <= 10) {
          const texts = Array.from(buttons).map((b) => (b.textContent || "").trim().toLowerCase());
          const hasCats = texts.some((t) => t.includes("mineral")) && texts.some((t) => t.includes("himoya"));
          if (hasCats) el.style.display = "none";
        }
      });
    }
  }

  function formatSum(val) {
    const num = Number(String(val || "").replace(/[^\d.]/g, ""));
    if (!num) return "Kelishiladi";
    return num.toLocaleString("ru-RU") + " so'm";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 2-rasmdagi kabi "Tavsiya etilgan mahsulotlar" bloki (katalogdan bo'lim tanlanganda chiqadi)
  function renderRecommendedForCategory(cat, products) {
    let section = document.getElementById("bogbonRecommendedSection");
    if (!section) {
      const grid = document.getElementById("catalogProductGrid");
      if (!grid || !grid.parentElement) return;
      section = document.createElement("section");
      section.id = "bogbonRecommendedSection";
      section.className = "mt-8 mb-6";
      grid.parentElement.insertBefore(section, grid.nextSibling);
    }

    if (!cat || !Array.isArray(products) || products.length === 0) {
      section.innerHTML = "";
      section.style.display = "none";
      return;
    }

    section.style.display = "block";
    const items = products.slice(0, 8);
    section.innerHTML = `
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-base sm:text-lg font-extrabold text-[#1E3A8A]">Tavsiya etilgan mahsulotlar — ${escapeHtml(cat.name)}</h3>
        <button type="button" id="bogbonClearCatRecBtn" class="text-xs font-bold text-[#10B981] hover:underline">Barchasini ko'rish →</button>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        ${items.map((p) => {
          const title = escapeHtml(p.name || p.title || "Mahsulot");
          const catLabel = escapeHtml(p.category || p.subcategory || cat.name || "");
          const img = p.image_url || p.image || p.img || "";
          const price = formatSum(p.price);
          const unit = escapeHtml(p.unit || "dona");
          return `
            <div class="bg-white rounded-2xl border border-[#DBEAFE] overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col">
              <div class="relative bg-[#F8FAFC] h-40 sm:h-44 flex items-center justify-center p-3">
                <span class="absolute top-2.5 left-2.5 bg-[#FF6400] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Yangi</span>
                ${img
                  ? `<img src="${escapeHtml(img)}" alt="${title}" class="max-h-full max-w-full object-contain" loading="lazy">`
                  : `<span class="text-emerald-600 text-2xl">🌱</span>`
                }
              </div>
              <div class="p-3 flex flex-col flex-1">
                <div class="text-[10px] font-bold uppercase text-[#10B981] truncate">${catLabel}</div>
                <div class="text-xs sm:text-sm font-bold text-[#0F172A] line-clamp-2 mt-0.5 mb-2">${title}</div>
                <div class="text-xs sm:text-sm font-extrabold text-[#1D4ED8] mt-auto">${price} <span class="text-[10px] font-medium text-slate-400">/ ${unit}</span></div>
                <button type="button" class="mt-2.5 w-full py-1.5 rounded-lg border border-[#BFDBFE] text-[#1D4ED8] text-xs font-bold hover:bg-[#EFF6FF] transition" data-rec-product-name="${title}">
                  Katalogda ko'rish
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    const clearBtn = document.getElementById("bogbonClearCatRecBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (typeof global.resetFiltersAndShowAll === "function") {
          global.resetFiltersAndShowAll();
        }
        section.style.display = "none";
      });
    }

    section.querySelectorAll("[data-rec-product-name]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const searchInput = document.getElementById("catalogSearchInput");
        if (searchInput) {
          searchInput.value = btn.getAttribute("data-rec-product-name") || "";
          searchInput.dispatchEvent(new Event("input", { bubbles: true }));
          searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  }

  function getAllLoadedProducts() {
    if (Array.isArray(global.DB_PRODUCTS) && global.DB_PRODUCTS.length) return global.DB_PRODUCTS;
    if (Array.isArray(global.ALL_PRODUCTS) && global.ALL_PRODUCTS.length) return global.ALL_PRODUCTS;
    if (Array.isArray(global.products) && global.products.length) return global.products;
    return [];
  }

  function filterProductsByCategoryOrQuery(cat, queryText) {
    const q = String(queryText || "").trim().toLowerCase();
    const catName = cat ? String(cat.name || "").trim().toLowerCase() : "";
    const catSlug = cat ? String(cat.slug || "").trim().toLowerCase() : "";
    const grid = document.getElementById("catalogProductGrid");
    if (!grid) return [];

    // Agar sahifadagi mahsulot kartochkalari DOM da bo'lsa, 1 harfdan darhol filtrlaymiz
    const cards = Array.from(grid.children);
    let visibleCount = 0;
    cards.forEach((card) => {
      const txt = (card.textContent || "").toLowerCase();
      const matchQuery = !q || txt.includes(q);
      const matchCat = !catName || txt.includes(catName) || (catSlug && txt.includes(catSlug));
      const show = q ? matchQuery : matchCat;
      card.style.display = show ? "" : "none";
      if (show) visibleCount++;
    });

    // Tavsiya etilgan mahsulotlar ro'yxatini baza massividan tanlaymiz
    const allProds = getAllLoadedProducts();
    if (cat && allProds.length) {
      return allProds.filter((p) => {
        const hay = [p.category, p.subcategory, p.category_slug, p.group, p.name, p.title]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(catName) || (catSlug && hay.includes(catSlug));
      });
    }
    return [];
  }

  function applyCategoryFilter(cat) {
    const searchInput = document.getElementById("catalogSearchInput");
    if (searchInput) {
      searchInput.value = cat.name || "";
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (typeof global.onDynamicCategorySelected === "function") {
      global.onDynamicCategorySelected(cat);
    }
    const matched = filterProductsByCategoryOrQuery(cat, "");
    renderRecommendedForCategory(cat, matched);
  }

  function bindInstantSearch() {
    const searchInput = document.getElementById("catalogSearchInput");
    if (!searchInput || searchInput._bogbonInstantBound) return;
    searchInput._bogbonInstantBound = true;

    searchInput.addEventListener("input", () => {
      const val = searchInput.value || "";
      // 1 harfdan boshlab darhol ishlaydi
      filterProductsByCategoryOrQuery(null, val);
    });
  }

  function bindCardClicks(container, categories) {
    if (!container) return;
    const bySlug = new Map(categories.map((c) => [String(c.slug || ""), c]));

    container.querySelectorAll("[data-cat-slug]").forEach((node) => {
      node.addEventListener("click", () => {
        const slug = node.getAttribute("data-cat-slug");
        const cat = bySlug.get(String(slug || ""));
        if (!cat) return;

        container.querySelectorAll("[data-cat-slug]").forEach((b) => {
          b.style.outline = "none";
        });
        node.style.outline = "2px solid #198754";

        applyCategoryFilter(cat);
      });
    });
  }

  function renderPlacementBlock(containerId, categories, device, options = {}) {
    const el = document.getElementById(containerId);
    if (!el || !R()) return;

    if (!categories || categories.length === 0) {
      el.innerHTML = "";
      return;
    }

    el.innerHTML = R().renderCategoryCollection(categories, {
      device,
      showCount: options.showCount !== false,
    });
    bindCardClicks(el, categories);
  }

  function renderAllPlacements() {
    const raw = Array.isArray(global.DB_CATEGORIES) ? global.DB_CATEGORIES : [];
    const device = detectDevice();
    const nowMs = Date.now();
    const activeCats = sortCats(raw.filter((c) => isPublishable(c, device, nowMs)));

    // 1. Mayda pill-qatorni yashiramiz
    hideSubPillBar();

    // 2. Katalog yuqori tablari
    const tabCats = activeCats.filter((c) => hasPlacement(c, "catalog_tabs"));
    renderPlacementBlock("dynamicCatalogTabs", tabCats, device, { showCount: false });

    // 3. Bosh sahifa 6 ta asosiy kataloglar qismi
    const homeCats = activeCats.filter((c) => hasPlacement(c, "homepage_main"));
    renderPlacementBlock("homepageCategoriesBlock", homeCats, device, { showCount: true });

    // 4. Header menyu
    const headerEl = document.getElementById("headerCategoriesMenu");
    if (headerEl) {
      const headerCats = activeCats.filter((c) => hasPlacement(c, "header_menu"));
      headerEl.innerHTML = headerCats
        .map(
          (c) =>
            `<button type="button" data-cat-slug="${escapeHtml(c.slug)}" style="background:transparent;border:none;font-weight:700;cursor:pointer;padding:6px 10px;">${escapeHtml(c.name)}</button>`
        )
        .join("");
      bindCardClicks(headerEl, headerCats);
    }

    // 5. Sidebar
    const sideCats = activeCats.filter((c) => hasPlacement(c, "sidebar"));
    renderPlacementBlock("sidebarCategoriesBlock", sideCats, device, { showCount: true });

    bindInstantSearch();
  }

  async function fetchFreshCategories() {
    const sb = getSb();
    if (!sb) return;
    const { data, error } = await sb
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (!error && Array.isArray(data)) {
      global.DB_CATEGORIES = data;
      renderAllPlacements();
    }
  }

  function subscribeRealtime() {
    const sb = getSb();
    if (!sb || global._bogbonCatRealtimeBound) return;
    global._bogbonCatRealtimeBound = true;

    sb
      .channel("public:categories-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "categories" },
        () => {
          fetchFreshCategories();
        }
      )
      .subscribe();
  }

  let resizeTimer = null;
  global.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderAllPlacements(), 200);
  });

  global.BogbonDynamicCatalog = {
    renderAllPlacements,
    fetchFreshCategories,
    subscribeRealtime,
    renderRecommendedForCategory,
  };

  function boot() {
    hideSubPillBar();
    bindInstantSearch();
    fetchFreshCategories();
    subscribeRealtime();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 250));
  } else {
    setTimeout(boot, 250);
  }
})(window);
