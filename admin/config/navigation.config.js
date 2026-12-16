(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  global.BogbonAdmin.navigationConfig = {
    brand: {
      name: "Bog‘bon",
      subname: "Agromarket",
      badge: "ADMIN PANEL",
      homeRoute: "/admin",
      icon: "sprout",
    },
    defaultAdmin: {
      name: "Kamolov Javlon",
      role: "Administrator",
      initials: "KJ",
      avatarUrl: "",
    },
    groups: [
      {
        id: "main",
        title: "ASOSIY",
        items: [
          {
            id: "dashboard",
            label: "Dashboard",
            route: "/admin",
            icon: "layout-dashboard",
            modulePath: "/admin/pages/dashboard.page.js",
          },
        ],
      },
      {
        id: "sales",
        title: "SAVDO BOSHQARUVI",
        items: [
          {
            id: "products",
            label: "Mahsulotlar",
            route: "/admin/products",
            icon: "package",
            modulePath: "/admin/pages/products.page.js",
          },
          {
            id: "orders",
            label: "Buyurtmalar",
            route: "/admin/orders",
            icon: "shopping-bag",
            modulePath: "/admin/pages/orders.page.js",
          },
          {
            id: "catalog",
            label: "Katalog va kategoriyalar",
            route: "/admin/catalog",
            icon: "folder-tree",
            modulePath: "/admin/pages/catalog.page.js",
          },
          {
            id: "customers",
            label: "Mijozlar",
            route: "/admin/customers",
            icon: "users",
            modulePath: "/admin/pages/customers.page.js",
          },
        ],
      },
      {
        id: "site-agro",
        title: "SAYT VA AGRO XIZMATLAR",
        items: [
          {
            id: "homepage",
            label: "Bosh sahifa boshqaruvi",
            route: "/admin/homepage",
            icon: "home",
            modulePath: "/admin/pages/homepage.page.js",
          },
          {
            id: "agro-tools",
            label: "Agro vositalar",
            route: "/admin/agro-tools",
            icon: "sprout",
            modulePath: "/admin/pages/agro-tools.page.js",
          },
          {
            id: "agro-calendar",
            label: "Agro kalendar",
            route: "/admin/agro-calendar",
            icon: "calendar-days",
            modulePath: "/admin/pages/agro-calendar.page.js",
          },
          {
            id: "weather",
            label: "Ob-havo",
            route: "/admin/weather",
            icon: "cloud-sun",
            modulePath: "/admin/pages/weather.page.js",
          },
          {
            id: "articles",
            label: "Maqolalar va yangiliklar",
            route: "/admin/articles",
            icon: "newspaper",
            modulePath: "/admin/pages/articles.page.js",
          },
          {
            id: "messages",
            label: "Murojaatlar",
            route: "/admin/messages",
            icon: "message-square",
            modulePath: "/admin/pages/messages.page.js",
          },
        ],
      },
      {
        id: "analytics-system",
        title: "TAHLIL VA TIZIM",
        items: [
          {
            id: "analytics",
            label: "Statistika va tahlil",
            route: "/admin/analytics",
            icon: "bar-chart-3",
            modulePath: "/admin/pages/analytics.page.js",
          },
          {
            id: "seo",
            label: "SEO boshqaruvi",
            route: "/admin/seo",
            icon: "search",
            modulePath: "/admin/pages/seo.page.js",
          },
          {
            id: "security",
            label: "Xavfsizlik",
            route: "/admin/security",
            icon: "shield-check",
            modulePath: "/admin/pages/security.page.js",
          },
          {
            id: "settings",
            label: "Sozlamalar",
            route: "/admin/settings",
            icon: "settings",
            modulePath: "/admin/pages/settings.page.js",
          },
        ],
      },
    ],
  };
})(window);
