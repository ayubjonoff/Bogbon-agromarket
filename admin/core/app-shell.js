(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const DEFAULT_SECTIONS = [
    { id: "dashboard", label: "Dashboard", route: "/admin", icon: "layout-dashboard" },
    { id: "products", label: "Mahsulotlar", route: "/admin/products", icon: "package" },
    { id: "categories", label: "Katalog va kategoriyalar", route: "/admin/categories", icon: "folder-tree" },
    { id: "orders", label: "Buyurtmalar", route: "/admin/orders", icon: "shopping-bag" },
    { id: "customers", label: "Mijozlar", route: "/admin/customers", icon: "users" },
    { id: "inventory", label: "Ombor nazorati", route: "/admin/inventory", icon: "warehouse" },
    { id: "analytics", label: "Tahlil va hisobotlar", route: "/admin/analytics", icon: "bar-chart-3" },
    { id: "settings", label: "Sozlamalar", route: "/admin/settings", icon: "settings" },
  ];

  function resolveSections() {
    const nav = global.BogbonAdmin.navigation || global.BogbonAdmin.navConfig || {};
    const rawList = Array.isArray(nav)
      ? nav
      : Array.isArray(nav.sections)
      ? nav.sections
      : Array.isArray(nav.items)
      ? nav.items
      : DEFAULT_SECTIONS;

    const normalized = rawList.map((item) => ({
      id: item.id || item.key || "dashboard",
      label: item.label || item.title || item.name || "Bo‘lim",
      route: item.route || item.path || (item.id === "dashboard" ? "/admin" : `/admin/${item.id}`),
      icon: item.icon || "circle",
      description: item.description || "",
    }));

    if (!normalized.some((s) => s.id === "categories" || s.route === "/admin/categories")) {
      const prodIdx = normalized.findIndex((s) => s.id === "products");
      const catItem = {
        id: "categories",
        label: "Katalog va kategoriyalar",
        route: "/admin/categories",
        icon: "folder-tree",
      };
      if (prodIdx >= 0) {
        normalized.splice(prodIdx + 1, 0, catItem);
      } else {
        normalized.push(catItem);
      }
    }

    if (!normalized.some((s) => s.id === "orders" || s.route === "/admin/orders")) {
      const catIdx = normalized.findIndex((s) => s.id === "categories");
      const ordItem = {
        id: "orders",
        label: "Buyurtmalar",
        route: "/admin/orders",
        icon: "shopping-bag",
      };
      if (catIdx >= 0) {
        normalized.splice(catIdx + 1, 0, ordItem);
      } else {
        normalized.push(ordItem);
      }
    }

    if (!normalized.some((s) => s.id === "customers" || s.route === "/admin/customers")) {
      const ordIdx = normalized.findIndex((s) => s.id === "orders");
      const custItem = {
        id: "customers",
        label: "Mijozlar",
        route: "/admin/customers",
        icon: "users",
      };
      if (ordIdx >= 0) {
        normalized.splice(ordIdx + 1, 0, custItem);
      } else {
        normalized.push(custItem);
      }
    }

    if (!normalized.some((s) => s.id === "analytics" || s.route === "/admin/analytics")) {
      const settingsIdx = normalized.findIndex((s) => s.id === "settings");
      const analyticsItem = {
        id: "analytics",
        label: "Tahlil va hisobotlar",
        route: "/admin/analytics",
        icon: "bar-chart-3",
      };
      if (settingsIdx >= 0) {
        normalized.splice(settingsIdx, 0, analyticsItem);
      } else {
        normalized.push(analyticsItem);
      }
    }

    return normalized;
  }

  function findSectionByRoute(sections, routeOrId) {
    if (!routeOrId || routeOrId === "/admin" || routeOrId === "/admin/") {
      return sections.find((s) => s.id === "dashboard") || sections[0] || null;
    }
    const clean = String(routeOrId).replace(/\/+$/, "");
    return (
      sections.find((s) => s.route === clean || s.id === clean) ||
      sections[0] ||
      null
    );
  }

  function renderComingSoon(container, section) {
    container.innerHTML = `
      <div class="prd-wrap">
        <section class="prd-card bogbon-coming-soon">
          <div class="bogbon-coming-soon-icon">
            <i data-lucide="${escapeHtml(section.icon || "layers")}"></i>
          </div>
          <h2 class="prd-title bogbon-coming-soon-title">${escapeHtml(section.label)}</h2>
          <p class="prd-subtitle bogbon-coming-soon-text">
            ${escapeHtml(section.description || "Ushbu modul keyingi bosqichda bazaga ulanadi.")}
          </p>
          <span class="prd-count-pill">Bosqichma-bosqich ulanmoqda</span>
        </section>
      </div>
    `;
  }

  function initAppShell() {
    const sidebarEl = document.getElementById("bogbonSidebar");
    const overlayEl = document.getElementById("sidebarOverlay");
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const pageHeading = document.getElementById("pageHeading");
    const pageRouteBadge = document.getElementById("pageRouteBadge");
    const viewContainer = document.getElementById("adminViewContainer");

    const sections = resolveSections();
    let activeSection = findSectionByRoute(sections, window.location.pathname);
    let activePageInstance = null;
    let renderSeq = 0;

    function closeMobileSidebar() {
      sidebarEl?.classList.remove("is-mobile-open", "is-open");
      overlayEl?.classList.remove("is-open", "is-visible");
      document.body.style.overflow = "";
    }

    function openMobileSidebar() {
      sidebarEl?.classList.add("is-mobile-open", "is-open");
      overlayEl?.classList.add("is-open", "is-visible");
      document.body.style.overflow = "hidden";
    }

    function renderSidebar() {
      if (!sidebarEl) return;

      sidebarEl.innerHTML = `
        <div class="bogbon-sidebar-header bogbon-shell-brand-header">
          <div class="bogbon-shell-brand-mark">B</div>
          <div class="bogbon-shell-brand-meta">
            <div class="bogbon-shell-brand-title">Bogbon Admin</div>
            <div class="bogbon-shell-brand-sub">Agromarket CRM</div>
          </div>
        </div>

        <nav class="bogbon-sidebar-nav bogbon-shell-nav" aria-label="Bo‘limlar">
          ${sections
            .map((s) => {
              const isAct = s.id === activeSection?.id;
              return `
                <button
                  type="button"
                  data-nav-id="${escapeHtml(s.id)}"
                  data-nav-route="${escapeHtml(s.route)}"
                  aria-current="${isAct ? "page" : "false"}"
                  class="bogbon-nav-item ${isAct ? "is-active" : ""}"
                >
                  <i data-lucide="${escapeHtml(s.icon || "circle")}" class="bogbon-nav-icon"></i>
                  <span class="bogbon-nav-label">${escapeHtml(s.label)}</span>
                </button>
              `;
            })
            .join("")}
        </nav>
      `;

      sidebarEl.querySelectorAll("[data-nav-route]").forEach((btn) => {
        btn.addEventListener("click", () => {
          navigateTo(btn.getAttribute("data-nav-route"));
          closeMobileSidebar();
        });
      });

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: sidebarEl });
      }
    }

    function renderActiveSection(section) {
      if (!section || !viewContainer) return;

      if (activePageInstance) {
        try {
          if (typeof activePageInstance.destroy === "function") {
            activePageInstance.destroy();
          } else if (typeof activePageInstance.unmount === "function") {
            activePageInstance.unmount();
          }
        } catch (_) {}
        activePageInstance = null;
      }

      if (pageHeading) pageHeading.textContent = section.label;
      if (pageRouteBadge) pageRouteBadge.textContent = section.route;

      renderSeq += 1;
      const pageRoot = document.createElement("div");
      pageRoot.className = "bogbon-page-root";
      pageRoot.dataset.route = section.route;
      pageRoot.dataset.renderSeq = String(renderSeq);
      viewContainer.replaceChildren(pageRoot);

      const pages = global.BogbonAdmin.pages || {};
      const pageMap = {
        dashboard: pages.DashboardPage || global.BogbonAdmin.DashboardPage,
        products: pages.ProductsPage || global.BogbonAdmin.ProductsPage,
        categories: pages.CategoriesPage || global.BogbonAdmin.CategoriesPage,
        orders: pages.OrdersPage || global.BogbonAdmin.OrdersPage,
        customers: pages.CustomersPage || global.BogbonAdmin.CustomersPage,
        inventory: pages.InventoryPage || global.BogbonAdmin.InventoryPage,
        analytics: pages.AnalyticsPage || global.BogbonAdmin.AnalyticsPage,
      };

      const PageCtor = pageMap[section.id];

      if (PageCtor) {
        const pageInstance = new PageCtor({
          container: pageRoot,
          navigate: navigateTo,
        });
        activePageInstance = pageInstance;
        if (typeof pageInstance.mount === "function") {
          pageInstance.mount();
        } else if (typeof pageInstance.render === "function") {
          pageInstance.render();
        }
      } else {
        renderComingSoon(pageRoot, section);
        if (global.lucide && typeof global.lucide.createIcons === "function") {
          global.lucide.createIcons({ root: pageRoot });
        }
      }
    }

    function navigateTo(routeOrId, push = true) {
      const target = findSectionByRoute(sections, routeOrId);
      if (!target) return;

      activeSection = target;

      if (push && window.location.pathname !== target.route) {
        try {
          window.history.pushState({ route: target.route }, "", target.route);
        } catch (_) {}
      }

      renderSidebar();
      renderActiveSection(target);
    }

    mobileMenuBtn?.addEventListener("click", openMobileSidebar);
    overlayEl?.addEventListener("click", closeMobileSidebar);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMobileSidebar();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1024) {
        closeMobileSidebar();
      }
    });

    window.addEventListener("popstate", () => {
      navigateTo(window.location.pathname, false);
    });

    global.BogbonAdmin.navigate = navigateTo;

    renderSidebar();
    renderActiveSection(activeSection);

    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAppShell);
  } else {
    initAppShell();
  }
})(window);
