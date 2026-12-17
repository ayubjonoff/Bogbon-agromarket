(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.pages = global.BogbonAdmin.pages || {};

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const GROUPS = [
    {
      id: "personal",
      label: "Shaxsiy sozlamalar",
      items: [
        {
          id: "appearance",
          label: "Tashqi ko‘rinish",
          icon: "palette",
          ready: true,
          desc: "Light, Dark yoki System rejimi, interfeys zichligi va sidebar holati.",
        },
        {
          id: "profile",
          label: "Administrator profili",
          icon: "user-circle",
          ready: true,
          desc: "Profil rasmi, ism-familiya, telefon, lavozim, bio va parol/email o‘zgartirish.",
        },
        {
          id: "locale",
          label: "Sana, vaqt va til",
          icon: "globe",
          ready: false,
          stage: "6-bosqich",
          resources: ["user_preferences", "Asia/Tashkent", "Intl.DateTimeFormat"],
          desc: "Timezone (default: Asia/Tashkent), 12/24 soat, sana formati va O‘z/Rus/Ing tillari.",
        },
      ],
    },
    {
      id: "brand-system",
      label: "Brend va tizim",
      items: [
        {
          id: "brand",
          label: "Bogbon brend",
          icon: "sprout",
          ready: true,
          desc: "Light/Dark logotiplar, favicon, kompaniya nomi, tavsifi va brend ranglari.",
        },
        {
          id: "notifications",
          label: "Bildirishnomalar",
          icon: "bell",
          ready: false,
          stage: "9-bosqich",
          resources: ["notification_settings", "Email / SMS provayder"],
          desc: "Yangi buyurtma, mijoz, kam qoldiq va tizim ogohlantirishlari kanallari.",
        },
        {
          id: "system",
          label: "Tizim sozlamalari",
          icon: "sliders-horizontal",
          ready: false,
          stage: "9-bosqich",
          resources: ["system_settings", "DB health check"],
          desc: "Active/Maintenance rejimi, UZS, soliq/yetkazib berish parametrlari va versiya.",
        },
      ],
    },
    {
      id: "security-team",
      label: "Xavfsizlik va jamoa",
      items: [
        {
          id: "security",
          label: "Xavfsizlik",
          icon: "shield-check",
          ready: false,
          stage: "7-bosqich",
          resources: ["Supabase Auth MFA", "Faol sessiyalar API"],
          desc: "Parol, ikki bosqichli autentifikatsiya (2FA), sessiyalar va kirish tarixi.",
        },
        {
          id: "roles",
          label: "Foydalanuvchilar va ruxsatlar",
          icon: "user-cog",
          ready: false,
          stage: "8-bosqich",
          resources: ["admin_users", "user_roles", "role_permissions", "api/admin/*"],
          desc: "Administratorlar, rollar (Super Admin → Ombor xodimi) va modul ruxsatlari.",
        },
      ],
    },
    {
      id: "data-audit",
      label: "Ma’lumotlar va nazorat",
      items: [
        {
          id: "backups",
          label: "Zaxira va tiklash",
          icon: "database-backup",
          ready: false,
          stage: "10-bosqich",
          resources: ["backup_logs", "admin-backups", "Server snapshot API"],
          desc: "Real backup yaratish, eksport, checksum va tasdiqlash orqali tiklash.",
        },
        {
          id: "audit",
          label: "Tizim jurnali",
          icon: "scroll-text",
          ready: false,
          stage: "10-bosqich",
          resources: ["audit_logs", "Read-only RLS"],
          desc: "O‘zgarishlar tarixi: kim, qachon, oldingi va yangi qiymatlar.",
        },
      ],
    },
  ];

  const ALL_ITEMS = GROUPS.flatMap((g) => g.items);

  function getInitialTab() {
    try {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab && ALL_ITEMS.some((i) => i.id === tab)) return tab;
    } catch (_) {}
    return "appearance";
  }

  class SettingsPage {
    constructor(options = {}) {
      this.container = options.container;
      this.navigate = typeof options.navigate === "function" ? options.navigate : null;
      this.service = global.BogbonAdmin.services && global.BogbonAdmin.services.settings;
      this.themeManager = global.BogbonAdmin.themeManager;

      this.activeTab = getInitialTab();
      this.searchQuery = "";
      this.isLoading = true;
      this.isSaving = false;
      this.status = {
        connected: false,
        authenticated: false,
        source: "local",
        role: null,
        email: null,
        isSuperAdmin: false,
        warning: null,
      };

      const initial = this.themeManager ? this.themeManager.readLocal() : {
        theme_mode: "system",
        ui_density: "comfortable",
        sidebar_state: "expanded",
      };
      this.savedPrefs = Object.assign({}, initial);
      this.draftPrefs = Object.assign({}, initial);
      this.pendingTab = null;
      this.toastContainer = null;

      const BrandCtor = global.BogbonAdmin.components && global.BogbonAdmin.components.BrandSettingsComponent;
      this.brandComp = BrandCtor
        ? new BrandCtor({
            onDirtyChange: () => this._syncSaveBar(),
            onNotify: (msg, type) => this.showToast(msg, type),
            onRenderRequest: () => this.render(),
          })
        : null;

      const ProfileCtor = global.BogbonAdmin.components && global.BogbonAdmin.components.ProfileSettingsComponent;
      this.profileComp = ProfileCtor
        ? new ProfileCtor({
            onDirtyChange: () => this._syncSaveBar(),
            onNotify: (msg, type) => this.showToast(msg, type),
            onRenderRequest: () => this.render(),
          })
        : null;

      this._onBeforeUnload = this._onBeforeUnload.bind(this);
      this._onSystemChange = this._onSystemChange.bind(this);
    }

    get isAppearanceDirty() {
      return (
        this.draftPrefs.theme_mode !== this.savedPrefs.theme_mode ||
        this.draftPrefs.ui_density !== this.savedPrefs.ui_density ||
        this.draftPrefs.sidebar_state !== this.savedPrefs.sidebar_state
      );
    }

    get isDirty() {
      if (this.activeTab === "appearance") return this.isAppearanceDirty;
      if (this.activeTab === "brand" && this.brandComp) return this.brandComp.isDirty;
      if (this.activeTab === "profile" && this.profileComp) return this.profileComp.isDirty;
      return false;
    }

    _syncSaveBar() {
      const bar = this.container && this.container.querySelector("[data-stg-save-bar]");
      if (bar) bar.classList.toggle("is-clean", !this.isDirty);
    }

    _onBeforeUnload(event) {
      if (!this.isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    }

    _onSystemChange() {
      if (this.activeTab === "appearance") {
        const badge = this.container.querySelector("[data-resolved-theme-label]");
        if (badge && this.themeManager) {
          const resolved = this.themeManager.resolveTheme(this.draftPrefs.theme_mode);
          badge.textContent = resolved === "dark" ? "Dark (qorong‘u)" : "Light (yorug‘)";
        }
      }
    }

    async mount() {
      if (!this.container) return;

      window.addEventListener("beforeunload", this._onBeforeUnload);
      document.addEventListener("bogbon:preferences-changed", this._onSystemChange);

      this.toastContainer = document.createElement("div");
      this.toastContainer.className = "stg-toast-stack";
      document.body.appendChild(this.toastContainer);

      this.render();

      if (this.service) {
        const [prefRes] = await Promise.all([
          this.service.loadPreferences(),
          this.brandComp ? this.brandComp.load() : Promise.resolve(),
          this.profileComp ? this.profileComp.load() : Promise.resolve(),
        ]);
        this.savedPrefs = Object.assign({}, prefRes.prefs);
        this.draftPrefs = Object.assign({}, prefRes.prefs);
        this.status = prefRes.status;
      }

      this.isLoading = false;
      this.render();
    }

    destroy() {
      window.removeEventListener("beforeunload", this._onBeforeUnload);
      document.removeEventListener("bogbon:preferences-changed", this._onSystemChange);

      if (this.isAppearanceDirty && this.themeManager) {
        this.themeManager.apply(this.savedPrefs);
      }
      if (this.brandComp) this.brandComp.destroy();
      if (this.profileComp) this.profileComp.destroy();

      if (this.toastContainer && this.toastContainer.parentNode) {
        this.toastContainer.parentNode.removeChild(this.toastContainer);
      }
      this.toastContainer = null;
    }

    showToast(message, type = "success") {
      if (!this.toastContainer) return;
      const el = document.createElement("div");
      el.className = `stg-toast is-${type}`;
      el.innerHTML = `
        <i data-lucide="${type === "error" ? "alert-circle" : "check-circle-2"}" style="width:17px;height:17px;flex-shrink:0;"></i>
        <span>${escapeHtml(message)}</span>
      `;
      this.toastContainer.appendChild(el);
      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: el });
      }
      setTimeout(() => el.remove(), 4200);
    }

    _updateTabUrl(tabId) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tabId);
        window.history.replaceState(window.history.state, "", url.pathname + url.search);
      } catch (_) {}
    }

    _requestTabChange(tabId) {
      if (tabId === this.activeTab) return;
      if (this.isDirty) {
        this.pendingTab = tabId;
        this.render();
        return;
      }
      this.activeTab = tabId;
      this._updateTabUrl(tabId);
      this.render();
    }

    _setAppearanceDraft(patch) {
      this.draftPrefs = Object.assign({}, this.draftPrefs, patch);
      if (this.themeManager) this.themeManager.apply(this.draftPrefs);
      this.render();
    }

    _discardChanges() {
      if (this.activeTab === "appearance") {
        this.draftPrefs = Object.assign({}, this.savedPrefs);
        if (this.themeManager) this.themeManager.apply(this.savedPrefs);
        this.render();
      } else if (this.activeTab === "brand" && this.brandComp) {
        this.brandComp.discard();
      } else if (this.activeTab === "profile" && this.profileComp) {
        this.profileComp.discard();
      }
    }

    async _saveChanges(nextTabAfterSave = null) {
      if (!this.service || this.isSaving) return;
      this.isSaving = true;
      this.render();

      try {
        if (this.activeTab === "appearance") {
          const res = await this.service.savePreferences({
            theme_mode: this.draftPrefs.theme_mode,
            ui_density: this.draftPrefs.ui_density,
            sidebar_state: this.draftPrefs.sidebar_state,
          });
          this.savedPrefs = Object.assign({}, res.prefs);
          this.draftPrefs = Object.assign({}, res.prefs);
          this.status.source = res.persistedTo;
          if (res.persistedTo === "supabase") this.status.warning = null;
          this.showToast(res.message, "success");
        } else if (this.activeTab === "brand" && this.brandComp) {
          const message = await this.brandComp.save();
          this.showToast(message, "success");
        } else if (this.activeTab === "profile" && this.profileComp) {
          const message = await this.profileComp.save();
          this.showToast(message, "success");
        }

        if (nextTabAfterSave) {
          this.activeTab = nextTabAfterSave;
          this.pendingTab = null;
          this._updateTabUrl(nextTabAfterSave);
        }
      } catch (err) {
        this.showToast(err && err.message ? err.message : "Saqlashda xatolik yuz berdi.", "error");
      } finally {
        this.isSaving = false;
        this.render();
      }
    }

    _renderSidebar() {
      const q = this.searchQuery.trim().toLowerCase();
      const groupsHtml = GROUPS.map((group) => {
        const filtered = group.items.filter(
          (item) =>
            !q ||
            item.label.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q)
        );
        if (!filtered.length) return "";

        const itemsHtml = filtered
          .map((item) => {
            const active = item.id === this.activeTab;
            return `
              <button
                type="button"
                data-stg-tab="${escapeHtml(item.id)}"
                aria-current="${active ? "page" : "false"}"
                class="stg-tab-btn ${active ? "is-active" : ""}"
              >
                <span class="stg-tab-left">
                  <i data-lucide="${escapeHtml(item.icon)}"></i>
                  <span class="stg-tab-text">${escapeHtml(item.label)}</span>
                </span>
                <span class="stg-tab-chip ${item.ready ? "" : "is-planned"}">
                  ${item.ready ? "Faol" : escapeHtml(item.stage)}
                </span>
              </button>
            `;
          })
          .join("");

        return `
          <div class="stg-nav-group">
            <div class="stg-nav-group-label">${escapeHtml(group.label)}</div>
            <div class="stg-nav-list">${itemsHtml}</div>
          </div>
        `;
      }).join("");

      return `
        <aside class="stg-nav-card" aria-label="Sozlamalar kategoriyalari">
          <div class="stg-search-wrap">
            <i data-lucide="search"></i>
            <input
              type="search"
              data-stg-search
              value="${escapeHtml(this.searchQuery)}"
              placeholder="Sozlama qidirish..."
              class="stg-search-input"
              aria-label="Sozlama kategoriyasini qidirish"
            />
          </div>
          ${groupsHtml || `<p class="stg-section-hint" style="text-align:center;margin:12px 0 4px;">Mos kategoriya topilmadi.</p>`}
        </aside>
      `;
    }

    _renderAppearancePanel() {
      const resolved = this.themeManager
        ? this.themeManager.resolveTheme(this.draftPrefs.theme_mode)
        : "light";
      const resolvedLabel = resolved === "dark" ? "Dark (qorong‘u)" : "Light (yorug‘)";

      const noticeHtml = this.status.warning
        ? `<div class="stg-notice">
             <i data-lucide="info"></i>
             <span>${escapeHtml(this.status.warning)}</span>
           </div>`
        : `<div class="stg-notice is-info">
             <i data-lucide="check-circle-2"></i>
             <span>
               <strong>${escapeHtml(this.status.email || "Administrator")}</strong> hisobiga ulangan.
               Tanlangan mavzu <code>user_preferences</code> jadvaliga saqlanadi.
             </span>
           </div>`;

      const themes = [
        { id: "light", label: "Light", icon: "sun", desc: "Yorug‘ Forest Mint oyna dizayni." },
        { id: "dark", label: "Dark", icon: "moon", desc: "Chuqur Emerald Forest oyna dizayni." },
        { id: "system", label: "System", icon: "monitor", desc: "Qurilma mavzusiga avtomatik moslashadi." },
      ];

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">Tashqi ko‘rinish</h2>
            <p class="stg-panel-desc">
              Mavzu, interfeys zichligi va yon menyu holatini tanlang. Doimiy saqlash uchun <strong>Saqlash</strong> tugmasini bosing.
            </p>
          </div>
          <span class="stg-meta-pill">
            Hozirgi ko‘rinish: <strong data-resolved-theme-label>${escapeHtml(resolvedLabel)}</strong>
          </span>
        </div>

        ${this.isLoading ? `<p class="stg-section-hint">Sozlamalar yuklanmoqda...</p>` : noticeHtml}

        <section class="stg-section">
          <h3 class="stg-section-title">Rang mavzusi</h3>
          <p class="stg-section-hint">Tanlov barcha admin sahifalarida bir xil qo‘llanadi.</p>
          <div class="stg-theme-grid" role="radiogroup" aria-label="Rang mavzusi">
            ${themes
              .map((t) => {
                const selected = this.draftPrefs.theme_mode === t.id;
                return `
                  <button
                    type="button"
                    role="radio"
                    aria-checked="${selected ? "true" : "false"}"
                    data-stg-theme="${t.id}"
                    class="stg-theme-card ${selected ? "is-selected" : ""}"
                  >
                    <div class="stg-theme-preview is-${t.id}" aria-hidden="true">
                      <div class="stg-prev-side">
                        <div class="stg-prev-bar is-accent"></div>
                        <div class="stg-prev-bar"></div>
                        <div class="stg-prev-bar"></div>
                      </div>
                      <div class="stg-prev-main">
                        <div class="stg-prev-card"></div>
                        <div class="stg-prev-card"></div>
                      </div>
                    </div>
                    <div class="stg-theme-meta">
                      <span class="stg-theme-name">
                        <i data-lucide="${t.icon}" style="width:15px;height:15px;"></i>
                        ${escapeHtml(t.label)}
                      </span>
                      <span class="stg-radio-dot"></span>
                    </div>
                    <p class="stg-theme-desc">${escapeHtml(t.desc)}</p>
                  </button>
                `;
              })
              .join("")}
          </div>
        </section>

        <section class="stg-section">
          <h3 class="stg-section-title">Interfeys zichligi</h3>
          <p class="stg-section-hint">Jadval va kartalar orasidagi bo‘shliq miqdori.</p>
          <div class="stg-option-grid" role="radiogroup" aria-label="Interfeys zichligi">
            <button type="button" role="radio" aria-checked="${this.draftPrefs.ui_density === "comfortable" ? "true" : "false"}" data-stg-density="comfortable" class="stg-option-card ${this.draftPrefs.ui_density === "comfortable" ? "is-selected" : ""}">
              <div>
                <div class="stg-option-title"><i data-lucide="layout-grid" style="width:15px;height:15px;"></i> Comfortable</div>
                <div class="stg-option-desc">Keng va erkin joylashuv.</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
            <button type="button" role="radio" aria-checked="${this.draftPrefs.ui_density === "compact" ? "true" : "false"}" data-stg-density="compact" class="stg-option-card ${this.draftPrefs.ui_density === "compact" ? "is-selected" : ""}">
              <div>
                <div class="stg-option-title"><i data-lucide="rows-3" style="width:15px;height:15px;"></i> Compact</div>
                <div class="stg-option-desc">Bir ekranda ko‘proq qator ko‘rish uchun.</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
          </div>
        </section>

        <section class="stg-section">
          <h3 class="stg-section-title">Chap menyu (Sidebar) holati</h3>
          <p class="stg-section-hint">Desktop ekranlarda chap menyuning standart kengligi.</p>
          <div class="stg-option-grid" role="radiogroup" aria-label="Sidebar holati">
            <button type="button" role="radio" aria-checked="${this.draftPrefs.sidebar_state === "expanded" ? "true" : "false"}" data-stg-sidebar="expanded" class="stg-option-card ${this.draftPrefs.sidebar_state === "expanded" ? "is-selected" : ""}">
              <div>
                <div class="stg-option-title"><i data-lucide="panel-left" style="width:15px;height:15px;"></i> Expanded</div>
                <div class="stg-option-desc">To‘liq kenglikda (280px).</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
            <button type="button" role="radio" aria-checked="${this.draftPrefs.sidebar_state === "collapsed" ? "true" : "false"}" data-stg-sidebar="collapsed" class="stg-option-card ${this.draftPrefs.sidebar_state === "collapsed" ? "is-selected" : ""}">
              <div>
                <div class="stg-option-title"><i data-lucide="panel-left-close" style="width:15px;height:15px;"></i> Collapsed</div>
                <div class="stg-option-desc">Ixcham (80px) ikonka rejimi.</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
          </div>
        </section>
      `;
    }

    _renderPlannedPanel(item) {
      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">${escapeHtml(item.label)}</h2>
            <p class="stg-panel-desc">${escapeHtml(item.desc)}</p>
          </div>
          <span class="stg-meta-pill">${escapeHtml(item.stage)}da ulanadi</span>
        </div>

        <div class="stg-roadmap-box">
          <div class="stg-roadmap-icon">
            <i data-lucide="${escapeHtml(item.icon)}" style="width:24px;height:24px;"></i>
          </div>
          <h3 class="stg-roadmap-title">Real Supabase va backend integratsiyasi kutilmoqda</h3>
          <p class="stg-roadmap-text">
            Soxta tugma va demo formalar qo‘ymaslik maqsadida bu bo‘lim <strong>${escapeHtml(item.stage)}</strong>da to‘liq ishlaydigan backend va RLS siyosatlari bilan qo‘shiladi.
          </p>
          <div class="stg-roadmap-meta">
            ${item.resources.map((r) => `<span class="stg-meta-pill">${escapeHtml(r)}</span>`).join("")}
          </div>
        </div>
      `;
    }

    _renderModal() {
      if (!this.pendingTab) return "";
      return `
        <div class="stg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="stgUnsavedTitle">
          <div class="stg-modal">
            <h3 id="stgUnsavedTitle" class="stg-modal-title">Saqlanmagan o‘zgarishlar bor</h3>
            <p class="stg-modal-text">
              Boshqa bo‘limga o‘tishdan oldin o‘zgarishlarni saqlaysizmi yoki bekor qilasizmi?
            </p>
            <div class="stg-modal-actions">
              <button type="button" class="stg-btn" data-stg-modal="stay">Qolish</button>
              <button type="button" class="stg-btn stg-btn-danger" data-stg-modal="discard">Bekor qilib o‘tish</button>
              <button type="button" class="stg-btn stg-btn-primary" data-stg-modal="save" ${this.isSaving ? "disabled" : ""}>
                ${this.isSaving ? "Saqlanmoqda..." : "Saqlash va o‘tish"}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    render() {
      if (!this.container) return;

      const activeItem = ALL_ITEMS.find((i) => i.id === this.activeTab) || ALL_ITEMS[0];
      const syncClass = this.status.source === "supabase" ? "is-online" : "is-local";
      const syncLabel = this.status.source === "supabase" ? "Supabase ulangan" : "Brauzer keshida";

      let panelHtml = "";
      if (activeItem.id === "appearance") {
        panelHtml = this._renderAppearancePanel();
      } else if (activeItem.id === "brand" && this.brandComp) {
        panelHtml = this.brandComp.render();
      } else if (activeItem.id === "profile" && this.profileComp) {
        panelHtml = this.profileComp.render();
      } else {
        panelHtml = this._renderPlannedPanel(activeItem);
      }

      this.container.innerHTML = `
        <div class="stg-wrap">
          <header class="stg-hero-card">
            <div>
              <h1 class="stg-hero-title">Sozlamalar</h1>
              <p class="stg-hero-sub">Bog‘bon Agromarket boshqaruv paneli, brend, xavfsizlik va tizim parametrlari.</p>
            </div>
            <span class="stg-sync-pill ${syncClass}">
              <span class="stg-sync-dot"></span>
              ${escapeHtml(syncLabel)}
            </span>
          </header>

          <div class="stg-layout">
            ${this._renderSidebar()}
            <main class="stg-panel-card" data-stg-panel>${panelHtml}</main>
          </div>

          <div class="stg-save-bar ${this.isDirty ? "" : "is-clean"}" data-stg-save-bar role="region" aria-label="Saqlash paneli">
            <span class="stg-save-status">
              <i data-lucide="alert-triangle" style="width:16px;height:16px;"></i>
              Saqlanmagan o‘zgarishlar mavjud
            </span>
            <div class="stg-save-actions">
              <button type="button" class="stg-btn" data-stg-action="discard" ${this.isSaving ? "disabled" : ""}>
                Bekor qilish
              </button>
              <button type="button" class="stg-btn stg-btn-primary" data-stg-action="save" ${this.isSaving ? "disabled" : ""}>
                <i data-lucide="${this.isSaving ? "loader-2" : "save"}" class="${this.isSaving ? "stg-spin" : ""}" style="width:15px;height:15px;"></i>
                ${this.isSaving ? "Saqlanmoqda..." : "Saqlash"}
              </button>
            </div>
          </div>
        </div>
        ${this._renderModal()}
      `;

      this._bindEvents();

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: this.container });
      }
    }

    _bindEvents() {
      const searchInput = this.container.querySelector("[data-stg-search]");
      if (searchInput) {
        searchInput.addEventListener("input", (e) => {
          this.searchQuery = e.target.value;
          const pos = e.target.selectionStart;
          this.render();
          const next = this.container.querySelector("[data-stg-search]");
          if (next) {
            next.focus();
            try { next.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }

      this.container.querySelectorAll("[data-stg-tab]").forEach((btn) => {
        btn.addEventListener("click", () => this._requestTabChange(btn.getAttribute("data-stg-tab")));
      });

      this.container.querySelectorAll("[data-stg-theme]").forEach((btn) => {
        btn.addEventListener("click", () => this._setAppearanceDraft({ theme_mode: btn.getAttribute("data-stg-theme") }));
      });

      this.container.querySelectorAll("[data-stg-density]").forEach((btn) => {
        btn.addEventListener("click", () => this._setAppearanceDraft({ ui_density: btn.getAttribute("data-stg-density") }));
      });

      this.container.querySelectorAll("[data-stg-sidebar]").forEach((btn) => {
        btn.addEventListener("click", () => this._setAppearanceDraft({ sidebar_state: btn.getAttribute("data-stg-sidebar") }));
      });

      const panelRoot = this.container.querySelector("[data-stg-panel]");
      if (this.activeTab === "brand" && this.brandComp) {
        this.brandComp.bindEvents(panelRoot);
      } else if (this.activeTab === "profile" && this.profileComp) {
        this.profileComp.bindEvents(panelRoot);
      }

      const discardBtn = this.container.querySelector('[data-stg-action="discard"]');
      if (discardBtn) discardBtn.addEventListener("click", () => this._discardChanges());

      const saveBtn = this.container.querySelector('[data-stg-action="save"]');
      if (saveBtn) saveBtn.addEventListener("click", () => this._saveChanges());

      this.container.querySelectorAll("[data-stg-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const action = btn.getAttribute("data-stg-modal");
          const targetTab = this.pendingTab;
          if (action === "stay") {
            this.pendingTab = null;
            this.render();
          } else if (action === "discard") {
            this._discardChanges();
            this.activeTab = targetTab;
            this.pendingTab = null;
            this._updateTabUrl(targetTab);
            this.render();
          } else if (action === "save") {
            this._saveChanges(targetTab);
          }
        });
      });
    }
  }

  global.BogbonAdmin.SettingsPage = SettingsPage;
  global.BogbonAdmin.pages.SettingsPage = SettingsPage;
})(window);
