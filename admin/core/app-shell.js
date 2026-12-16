(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const config = global.BogbonAdmin.navigationConfig;
    const SidebarComponent = global.BogbonAdmin.SidebarComponent;
    const pages = global.BogbonAdmin.pages || {};
    const DashboardPage = pages.DashboardPage;
    const ProductsPage = pages.ProductsPage;

    const allItems = config.groups.flatMap((group) => group.items);
    const titleEl = document.getElementById("adminPageTitle");
    const routeEl = document.getElementById("adminPageRoute");
    const mobileBtn = document.getElementById("adminMobileMenuBtn");
    const viewContainer = document.getElementById("adminViewContainer");

    function findItemById(id) {
      return allItems.find((item) => item.id === id) || allItems[0];
    }

    function findItemByPath(pathname) {
      const cleanPath = (pathname || "/admin").replace(/\/+$/, "") || "/admin";
      return (
        allItems.find((item) => item.route === cleanPath) ||
        allItems.find((item) => item.id === "dashboard")
      );
    }

    function navigateTo(route) {
      const next = findItemByPath(route);
      sidebar.setActive(next.id);
      if (window.history && typeof window.history.pushState === "function") {
        window.history.pushState({ sectionId: next.id }, "", next.route);
      }
      renderActiveSection(next);
    }

    function renderActiveSection(target) {
      if (titleEl) titleEl.textContent = target.label;
      if (routeEl) routeEl.textContent = target.route;
      if (!viewContainer) return;

      if (target.id === "dashboard" && DashboardPage) {
        const dashboard = new DashboardPage({
          container: viewContainer,
          navigate: navigateTo,
        });
        dashboard.mount();
      } else if (target.id === "products" && ProductsPage) {
        const productsPage = new ProductsPage({
          container: viewContainer,
          navigate: navigateTo,
        });
        productsPage.mount();
      } else {
        viewContainer.innerHTML = `
          <div class="bogbon-placeholder-card">
            <h2 style="margin:0 0 6px;font-size:18px;font-weight:800;">${target.label}</h2>
            <p style="margin:0;font-size:13px;color:#64748b;">
              Bu bo‘lim (${target.route}) keyingi bosqichda alohida modul sifatida ulanadi.
            </p>
          </div>
        `;
      }
    }

    const initialItem = findItemByPath(window.location.pathname);

    const sidebar = new SidebarComponent({
      mount: "#bogbonSidebarMount",
      activeId: initialItem.id,
      onNavigate: function ({ id, event }) {
        event.preventDefault();
        const target = findItemById(id);
        navigateTo(target.route);
        return true;
      },
      onLogout: function () {
        if (global.BogbonAdmin.auth) {
          global.BogbonAdmin.auth.clearSession();
        }
        window.location.href = "/";
      },
    });

    renderActiveSection(initialItem);

    if (mobileBtn) {
      mobileBtn.addEventListener("click", function () {
        sidebar.toggleMobile();
      });
    }

    window.addEventListener("popstate", function () {
      const current = findItemByPath(window.location.pathname);
      sidebar.setActive(current.id);
      renderActiveSection(current);
    });

    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons();
    }

    global.BogbonAdmin.sidebarInstance = sidebar;
  });
})(window);
