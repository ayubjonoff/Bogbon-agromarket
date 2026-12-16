(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  class SidebarComponent {
    constructor(options = {}) {
      this.mountEl =
        typeof options.mount === "string"
          ? document.querySelector(options.mount)
          : options.mount;

      if (!this.mountEl) {
        throw new Error("SidebarComponent: mount konteyner topilmadi.");
      }

      const config = global.BogbonAdmin.navigationConfig;
      this.brand = options.brand || config.brand;
      this.groups = options.groups || config.groups;
      this.admin = Object.assign({}, config.defaultAdmin, options.admin || {});
      this.activeId = options.activeId || "dashboard";
      this.storageKey = options.storageKey || "bogbon_admin_sidebar_collapsed";
      this.isCollapsed = this._getStoredCollapse();
      this.isMobileOpen = false;

      this.onNavigate =
        typeof options.onNavigate === "function" ? options.onNavigate : null;
      this.onLogout =
        typeof options.onLogout === "function" ? options.onLogout : null;

      this._onKeyDown = this._onKeyDown.bind(this);
      this._onResize = this._onResize.bind(this);

      this.render();
      this._bindWindowEvents();
    }

    _getStoredCollapse() {
      try {
        return localStorage.getItem(this.storageKey) === "1";
      } catch (_) {
        return false;
      }
    }

    _setStoredCollapse(value) {
      try {
        localStorage.setItem(this.storageKey, value ? "1" : "0");
      } catch (_) {}
    }

    _bindWindowEvents() {
      document.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("resize", this._onResize);
    }

    destroy() {
      document.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("resize", this._onResize);
    }

    _onKeyDown(event) {
      if (event.key === "Escape" && this.isMobileOpen) {
        this.closeMobile();
      }
    }

    _onResize() {
      if (window.innerWidth >= 1024 && this.isMobileOpen) {
        this.closeMobile();
      }
    }

    setActive(itemId) {
      this.activeId = itemId;
      const items = this.mountEl.querySelectorAll("[data-sidebar-item]");
      items.forEach((el) => {
        const isCurrent = el.getAttribute("data-sidebar-item") === itemId;
        el.classList.toggle("is-active", isCurrent);
        el.setAttribute("aria-current", isCurrent ? "page" : "false");
      });
    }

    toggleCollapse() {
      this.isCollapsed = !this.isCollapsed;
      this._setStoredCollapse(this.isCollapsed);
      this.render();
      document.dispatchEvent(
        new CustomEvent("bogbon:sidebar-collapse", {
          detail: { collapsed: this.isCollapsed },
        })
      );
    }

    openMobile() {
      this.isMobileOpen = true;
      this._updateMobileState();
    }

    closeMobile() {
      this.isMobileOpen = false;
      this._updateMobileState();
    }

    toggleMobile() {
      if (this.isMobileOpen) {
        this.closeMobile();
      } else {
        this.openMobile();
      }
    }

    _updateMobileState() {
      const aside = this.mountEl.querySelector("[data-bogbon-sidebar]");
      const backdrop = this.mountEl.querySelector("[data-bogbon-backdrop]");
      if (!aside || !backdrop) return;

      aside.classList.toggle("is-mobile-open", this.isMobileOpen);
      backdrop.classList.toggle("is-open", this.isMobileOpen);
      document.body.style.overflow = this.isMobileOpen ? "hidden" : "";
    }

    _renderAvatar() {
      if (this.admin.avatarUrl) {
        return `<img src="${this.admin.avatarUrl}" alt="${this.admin.name}" />`;
      }
      return `<span>${this.admin.initials}</span>`;
    }

    _renderGroups() {
      return this.groups
        .map((group) => {
          const linksHtml = group.items
            .map((item) => {
              const isActive = item.id === this.activeId;
              return `
                <a
                  href="${item.route}"
                  data-sidebar-item="${item.id}"
                  data-sidebar-route="${item.route}"
                  title="${item.label}"
                  aria-current="${isActive ? "page" : "false"}"
                  class="bogbon-nav-item ${isActive ? "is-active" : ""}"
                >
                  <i data-lucide="${item.icon}" class="bogbon-nav-icon"></i>
                  <span class="bogbon-nav-label">${item.label}</span>
                </a>
              `;
            })
            .join("");

          return `
            <div class="bogbon-nav-group">
              <div class="bogbon-nav-group-title">${group.title}</div>
              <div class="bogbon-nav-list">${linksHtml}</div>
            </div>
          `;
        })
        .join("");
    }

    render() {
      this.mountEl.innerHTML = `
        <div data-bogbon-backdrop class="bogbon-sidebar-backdrop ${
          this.isMobileOpen ? "is-open" : ""
        }"></div>

        <aside
          data-bogbon-sidebar
          aria-label="Bogbon Admin asosiy menyusi"
          class="bogbon-sidebar ${this.isCollapsed ? "is-collapsed" : ""} ${
        this.isMobileOpen ? "is-mobile-open" : ""
      }"
        >
          <div>
            <div class="bogbon-sidebar-header">
              <a href="${this.brand.homeRoute}" data-sidebar-item="dashboard" data-sidebar-route="${
        this.brand.homeRoute
      }" class="bogbon-brand-link">
                <span class="bogbon-brand-logo">
                  <i data-lucide="${this.brand.icon}"></i>
                </span>
                <div class="bogbon-brand-meta">
                  <div class="bogbon-brand-title">${this.brand.name} <span>${
        this.brand.subname
      }</span></div>
                  <span class="bogbon-admin-badge">${this.brand.badge}</span>
                </div>
              </a>

              <button
                type="button"
                data-action="collapse"
                title="${this.isCollapsed ? "Menyuni kengaytirish" : "Menyuni yig‘ish"}"
                aria-label="${this.isCollapsed ? "Menyuni kengaytirish" : "Menyuni yig‘ish"}"
                class="bogbon-icon-btn bogbon-desktop-collapse-btn"
              >
                <i data-lucide="${
                  this.isCollapsed ? "panel-left-open" : "panel-left-close"
                }"></i>
              </button>

              <button
                type="button"
                data-action="close-mobile"
                aria-label="Menyuni yopish"
                class="bogbon-icon-btn bogbon-mobile-close-btn"
              >
                <i data-lucide="x"></i>
              </button>
            </div>
          </div>

          <nav class="bogbon-sidebar-nav">
            ${this._renderGroups()}
          </nav>

          <div class="bogbon-sidebar-footer">
            <div class="bogbon-admin-profile-card">
              <div class="bogbon-admin-user">
                <div class="bogbon-admin-avatar">${this._renderAvatar()}</div>
                <div class="bogbon-admin-info">
                  <div class="bogbon-admin-name">${this.admin.name}</div>
                  <div class="bogbon-admin-role">${this.admin.role}</div>
                </div>
              </div>

              <button
                type="button"
                data-action="logout"
                title="Chiqish"
                aria-label="Tizimdan chiqish"
                class="bogbon-logout-btn"
              >
                <i data-lucide="log-out"></i>
              </button>
            </div>
          </div>
        </aside>
      `;

      this._bindComponentEvents();

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: this.mountEl });
      }
    }

    _bindComponentEvents() {
      const backdrop = this.mountEl.querySelector("[data-bogbon-backdrop]");
      const collapseBtn = this.mountEl.querySelector('[data-action="collapse"]');
      const closeBtn = this.mountEl.querySelector('[data-action="close-mobile"]');
      const logoutBtn = this.mountEl.querySelector('[data-action="logout"]');

      if (backdrop) {
        backdrop.addEventListener("click", () => this.closeMobile());
      }

      if (collapseBtn) {
        collapseBtn.addEventListener("click", () => this.toggleCollapse());
      }

      if (closeBtn) {
        closeBtn.addEventListener("click", () => this.closeMobile());
      }

      if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
          if (this.onLogout) {
            this.onLogout();
          }
        });
      }

      const links = this.mountEl.querySelectorAll("[data-sidebar-item]");
      links.forEach((link) => {
        link.addEventListener("click", (event) => {
          const id = link.getAttribute("data-sidebar-item");
          const route = link.getAttribute("data-sidebar-route");

          if (this.onNavigate) {
            const prevent = this.onNavigate({ id, route, event });
            if (prevent === true) {
              event.preventDefault();
            }
          }

          if (this.isMobileOpen) {
            this.closeMobile();
          }
        });
      });
    }
  }

  global.BogbonAdmin.SidebarComponent = SidebarComponent;
})(window);
