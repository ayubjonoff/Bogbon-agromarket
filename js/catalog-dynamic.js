// js/catalog-dynamic.js
// Bog'bon Agromarket — Dinamik katalog joylashuvlari, 6 ta dizayn, qurilma filtri va Realtime sinxronizatsiya

(function (global) {
  "use strict";

  const R = () => global.BogbonCategoryRenderer;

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

  function ensureContainerAfterSearch(id, className) {
    let el = document.getElementById(id);
    if (el) return el;

    const searchInput = document.getElementById("catalogSearchInput");
    const grid = document.getElementById("catalogProductGrid");

    el = document.createElement("div");
    el.id = id;
    el.className = className || "";

    if (searchInput) {
      const anchor =
        searchInput.parentElement && searchInput.parentElement.parentElement
          ? searchInput.parentElement
          : searchInput;
      anchor.parentNode.insertBefore(el, anchor);
      return el;
    }
    if (grid && grid.parentNode) {
      grid.parentNode.insertBefore(el, grid);
      return el;
    }
    return null;
  }

  function applyCategoryFilter(cat) {
    // 1. Agar mavjud catalog.js da qidiruv/filtr funksiyasi bo'lsa, undan foydalanamiz
    const searchInput = document.getElementById("catalogSearchInput");
    if (searchInput) {
      searchInput.value = cat.name || "";
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (typeof global.onDynamicCategorySelected === "function") {
      global.onDynamicCategorySelected(cat);
    }
  }

  function bindCardClicks(container, categories) {
    if (!container) return;
    const bySlug = new Map(categories.map((c) => [String(c.slug || ""), c]));

    container.querySelectorAll("[data-cat-slug]").forEach((node) => {
      node.addEventListener("click", () => {
        const slug = node.getAttribute("data-cat-slug");
        const cat = bySlug.get(String(slug || ""));
        if (!cat) return;

        // Aktiv holatni belgilash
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

    // 1. Ichki kategoriyalar qatori (DOM'da bo'lmasa o'zi yaratadi)
    ensureContainerAfterSearch("catalogCategoryBar", "my-2");
    const barCats = activeCats.filter((c) => hasPlacement(c, "catalog_bar"));
    renderPlacementBlock("catalogCategoryBar", barCats, device, { showCount: true });

    // 2. Katalog yuqori tablari (HTML'da #dynamicCatalogTabs bo'lsa chizadi)
    const tabCats = activeCats.filter((c) => hasPlacement(c, "catalog_tabs"));
    renderPlacementBlock("dynamicCatalogTabs", tabCats, device, { showCount: false });

    // 3. Bosh sahifa asosiy kataloglar qismi (#homepageCategoriesBlock bo'lsa)
    const homeCats = activeCats.filter((c) => hasPlacement(c, "homepage_main"));
    renderPlacementBlock("homepageCategoriesBlock", homeCats, device, { showCount: true });

    // 4. Header menyu (#headerCategoriesMenu bo'lsa)
    const headerEl = document.getElementById("headerCategoriesMenu");
    if (headerEl) {
      const headerCats = activeCats.filter((c) => hasPlacement(c, "header_menu"));
      headerEl.innerHTML = headerCats
        .map(
          (c) =>
            `<button type="button" data-cat-slug="${String(c.slug || "").replace(/"/g, "&quot;")}" style="background:transparent;border:none;font-weight:700;cursor:pointer;padding:6px 10px;">${String(
              c.name || ""
            )
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")}</button>`
        )
        .join("");
      bindCardClicks(headerEl, headerCats);
    }

    // 5. Sidebar (#sidebarCategoriesBlock bo'lsa)
    const sideCats = activeCats.filter((c) => hasPlacement(c, "sidebar"));
    renderPlacementBlock("sidebarCategoriesBlock", sideCats, device, { showCount: true });
  }

  async function fetchFreshCategories() {
    if (!global.supabaseClient) return;
    const { data, error } = await global.supabaseClient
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
    if (!global.supabaseClient || global._bogbonCatRealtimeBound) return;
    global._bogbonCatRealtimeBound = true;

    global.supabaseClient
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

  // Resize paytida Desktop/Tablet/Mobile ko'rinishini yangilash
  let resizeTimer = null;
  global.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderAllPlacements(), 200);
  });

  // Eksport
  global.BogbonDynamicCatalog = {
    renderAllPlacements,
    fetchFreshCategories,
    subscribeRealtime,
  };

  // Ishga tushirish
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      setTimeout(() => {
        fetchFreshCategories();
        subscribeRealtime();
      }, 300);
    });
  } else {
    setTimeout(() => {
      fetchFreshCategories();
      subscribeRealtime();
    }, 300);
  }
})(window);
