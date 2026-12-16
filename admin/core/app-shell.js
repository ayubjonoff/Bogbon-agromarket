(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function findSectionByRoute(routeOrId) {
    const sections = global.BogbonAdmin.navigation?.sections || [];
    if (!routeOrId || routeOrId === "/admin" || routeOrId === "/admin/") {
      return sections[0] || null;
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
        <section class="prd-card" style="padding:36px 24px;text-align:center;">
          <div style="width:48px;height:48px;margin:0 auto 12px;border-radius:14px;background:#ecfdf5;color:#15803d;display:flex;align-items:center;justify-content:center;">
            <i data-lucide="${escapeHtml(section.icon || "layers")}" style="width:22px;height:22px;"></i>
          </div>
          <h2 class="prd-title" style="margin-bottom:6px;">${escapeHtml(section.label)}</h2>
          <p class="prd-subtitle" style="max-width:460px;margin:0 auto 16px;">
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

    const sections = global.BogbonAdmin.navigation?.sections || [];
    let activeSection = findSectionByRoute(window.location.pathname);

    function closeMobileSidebar() {
      sidebarEl?.classList.remove("is-open");
      overlayEl?.classList.remove("is-visible");
    }

    function openMobileSidebar() {
      sidebarEl?.classList.add("is-open");
      overlayEl?.classList.add("is-visible");
    }

    function renderSidebar() {
      if (!sidebarEl) return;
      if (typeof global.BogbonAdmin.renderSidebar === "function") {
        global.BogbonAdmin.renderSidebar(sidebarEl, {
          sections,
          activeId: activeSection?.id,
          onSelect: (section) => {
            navigateTo(section.route || section.id);
            closeMobileSidebar();
          },
        });
      } else {
        sidebarEl.innerHTML = `
          <div style="padding:18px 16px;border-bottom:1px solid #e2e8f0;font-weight:800;color:#0f172a;">
            Bogbon Admin
          </div>
          <nav style="padding:10px;display:flex;flex-direction:column;gap:4px;">
            ${sections
              .map((s) => {
                const isAct = s.id === activeSection?.id;
                return `
                  <button
                    type="button"
                    data-nav-route="${escapeHtml(s.route)}"
                    style="display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:none;border-radius:12px;text-align:left;font-size:13.5px;font-weight:${
                      isAct ? "700" : "600"
                    };background:${isAct ? "#ecfdf5" : "transparent"};color:${
                  isAct ? "#15803d" : "#334155"
                };cursor:pointer;"
                  >
                    <i data-lucide="${escapeHtml(s.icon || "circle")}" style="width:17px;height:17px;"></i>
                    <span>${escapeHtml(s.label)}</span>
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
      }

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: sidebarEl });
      }
    }

    function renderActiveSection(section) {
      if (!section || !viewContainer) return;

      if (pageHeading) pageHeading.textContent = section.label;
      if (pageRouteBadge) pageRouteBadge.textContent = section.route;

      const pages = global.BogbonAdmin.pages || {};
      const DashboardPage = pages.DashboardPage;
      const ProductsPage = pages.ProductsPage;
      const CategoriesPage = pages.CategoriesPage;

      if (section.id === "dashboard" && DashboardPage) {
        const dashboardPage = new DashboardPage({
          container: viewContainer,
          navigate: navigateTo,
        });
        dashboardPage.mount();
      } else if (section.id === "products" && ProductsPage) {
        const productsPage = new ProductsPage({
          container: viewContainer,
          navigate: navigateTo,
        });
        productsPage.mount();
      } else if (section.id === "categories" && CategoriesPage) {
        const categoriesPage = new CategoriesPage({
          container: viewContainer,
          navigate: navigateTo,
        });
        categoriesPage.mount();
      } else {
        renderComingSoon(viewContainer, section);
        if (global.lucide && typeof global.lucide.createIcons === "function") {
          global.lucide.createIcons({ root: viewContainer });
        }
      }
    }

    function navigateTo(routeOrId, push = true) {
      const target = findSectionByRoute(routeOrId);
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
