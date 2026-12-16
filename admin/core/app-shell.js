(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const config = global.BogbonAdmin.navigationConfig;
    const SidebarComponent = global.BogbonAdmin.SidebarComponent;

    const allItems = config.groups.flatMap((group) => group.items);
    const titleEl = document.getElementById("adminPageTitle");
    const routeEl = document.getElementById("adminPageRoute");
    const mobileBtn = document.getElementById("adminMobileMenuBtn");

    function findItemById(id) {
      return allItems.find((item) => item.id === id) || allItems[0];
    }

    function findItemByPath(pathname) {
      const cleanPath = pathname.replace(/\/+$/, "") || "/admin";
      return (
        allItems.find((item) => item.route === cleanPath) ||
        allItems.find((item) => item.id === "dashboard")
      );
    }

    const initialItem = findItemByPath(window.location.pathname);

    const sidebar = new SidebarComponent({
      mount: "#bogbonSidebarMount",
      activeId: initialItem.id,
      onNavigate: function ({ id, event }) {
        event.preventDefault();
        const target = findItemById(id);
        sidebar.setActive(target.id);

        if (titleEl) titleEl.textContent = target.label;
        if (routeEl) routeEl.textContent = target.route;

        if (window.history && typeof window.history.pushState === "function") {
          window.history.pushState({ sectionId: target.id }, "", target.route);
        }

        document.dispatchEvent(
          new CustomEvent("bogbon:admin-route-change", { detail: target })
        );
        return true;
      },
      onLogout: function () {
        window.location.href = "/";
      },
    });

    if (titleEl) titleEl.textContent = initialItem.label;
    if (routeEl) routeEl.textContent = initialItem.route;

    if (mobileBtn) {
      mobileBtn.addEventListener("click", function () {
        sidebar.toggleMobile();
      });
    }

    window.addEventListener("popstate", function () {
      const current = findItemByPath(window.location.pathname);
      sidebar.setActive(current.id);
      if (titleEl) titleEl.textContent = current.label;
      if (routeEl) routeEl.textContent = current.route;
    });

    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons();
    }

    global.BogbonAdmin.sidebarInstance = sidebar;
  });
})(window);
