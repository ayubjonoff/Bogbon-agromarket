(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.components = global.BogbonAdmin.components || {};

  const QUICK_ZONES = [
    "Asia/Tashkent",
    "Asia/Samarkand",
    "Europe/Moscow",
    "Europe/Istanbul",
    "Europe/Berlin",
    "UTC",
  ];

  const LANGUAGES = [
    { id: "uz", code: "UZ", title: "O‘zbekcha", desc: "Lotin alifbosi (asosiy til)" },
    { id: "ru", code: "RU", title: "Русский", desc: "Кириллица, международный стандарт" },
    { id: "en", code: "EN", title: "English", desc: "Global English formatting" },
  ];

  const DATE_FORMATS = ["DD.MM.YYYY", "YYYY-MM-DD", "MM/DD/YYYY"];

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  class LocaleSettingsComponent {
    constructor(options = {}) {
      this.service = global.BogbonAdmin.services.settings;
      this.lm = global.BogbonAdmin.localeManager;
      this.onDirtyChange = typeof options.onDirtyChange === "function" ? options.onDirtyChange : () => {};
      this.onNotify = typeof options.onNotify === "function" ? options.onNotify : () => {};
      this.onRenderRequest = typeof options.onRenderRequest === "function" ? options.onRenderRequest : () => {};

      const initial = this.lm ? this.lm.readLocal() : {
        timezone: "Asia/Tashkent",
        time_format: "24h",
        date_format: "DD.MM.YYYY",
        locale: "uz",
      };

      this.saved = Object.assign({}, initial);
      this.draft = Object.assign({}, initial);
      this.tzQuery = "";
      this.warning = null;
      this.isLoaded = false;
      this._clockTimer = null;
      this._tzOptions = this.lm ? this.lm.getTimeZoneOptions() : { popular: [], others: [] };
    }

    syncFromPrefs(prefs, status = null) {
      const normalized = this.lm ? this.lm.normalize(prefs) : Object.assign({}, this.saved, prefs);
      this.saved = Object.assign({}, normalized);
      this.draft = Object.assign({}, normalized);
      this.warning = status && status.warning ? status.warning : null;
      this.isLoaded = true;
    }

    stopClock() {
      if (this._clockTimer) {
        clearInterval(this._clockTimer);
        this._clockTimer = null;
      }
    }

    destroy() {
      this.stopClock();
    }

    get isDirty() {
      return (
        this.draft.timezone !== this.saved.timezone ||
        this.draft.time_format !== this.saved.time_format ||
        this.draft.date_format !== this.saved.date_format ||
        this.draft.locale !== this.saved.locale
      );
    }

    discard() {
      this.draft = Object.assign({}, this.saved);
      this.tzQuery = "";
      if (this.lm) this.lm.apply(this.saved);
      this.onDirtyChange();
      this.onRenderRequest();
    }

    async save() {
      if (this.lm && !this.lm.isValidTimeZone(this.draft.timezone)) {
        throw new Error("Noto‘g‘ri vaqt mintaqasi tanlangan.");
      }

      const res = await this.service.savePreferences({
        timezone: this.draft.timezone,
        time_format: this.draft.time_format,
        date_format: this.draft.date_format,
        locale: this.draft.locale,
      });

      const savedLocale = this.lm ? this.lm.normalize(res.prefs) : Object.assign({}, this.draft);
      this.saved = Object.assign({}, savedLocale);
      this.draft = Object.assign({}, savedLocale);
      if (this.lm) this.lm.apply(this.saved);
      this.onDirtyChange();

      const msgKey = res.persistedTo === "supabase" ? "locale_saved_supabase" : "locale_saved_local";
      const message = this.lm ? this.lm.t(msgKey, this.saved.locale) : res.message;
      return { prefs: res.prefs, persistedTo: res.persistedTo, message };
    }

    _t(key) {
      return this.lm ? this.lm.t(key, this.draft.locale) : key;
    }

    _buildOptionsHtml(filterText = "") {
      const q = String(filterText || "").trim().toLowerCase();
      const match = (opt) =>
        !q || opt.id.toLowerCase().includes(q) || opt.label.toLowerCase().includes(q);

      const popular = this._tzOptions.popular.filter(match);
      const others = this._tzOptions.others.filter(match);

      // Tanlangan mintaqa filterga tushmasa ham yo'qolib qolmasin
      if (
        this.draft.timezone &&
        !popular.some((o) => o.id === this.draft.timezone) &&
        !others.some((o) => o.id === this.draft.timezone)
      ) {
        const currentOffset = this.lm ? this.lm.getOffsetLabel(this.draft.timezone) : "";
        popular.unshift({
          id: this.draft.timezone,
          offset: currentOffset,
          label: `${this.draft.timezone.replace(/_/g, " ")} (${currentOffset})`,
        });
      }

      if (!popular.length && !others.length) {
        return `<option value="${escapeHtml(this.draft.timezone)}" selected>${escapeHtml(this._t("locale_tz_empty"))}</option>`;
      }

      const renderList = (list) =>
        list
          .map(
            (o) =>
              `<option value="${escapeHtml(o.id)}" ${o.id === this.draft.timezone ? "selected" : ""}>${escapeHtml(o.label)}</option>`
          )
          .join("");

      const chunks = [];
      if (popular.length) {
        chunks.push(`<optgroup label="${escapeHtml(this._t("locale_group_popular"))}">${renderList(popular)}</optgroup>`);
      }
      if (others.length) {
        chunks.push(`<optgroup label="${escapeHtml(this._t("locale_group_all"))}">${renderList(others)}</optgroup>`);
      }
      return chunks.join("");
    }

    _updateLiveDom(root) {
      if (!root || !this.lm) return;
      const now = new Date();
      const clockEl = root.querySelector("[data-locale-live-time]");
      const dateEl = root.querySelector("[data-locale-live-date]");
      const longEl = root.querySelector("[data-locale-live-long]");
      const tzBadgeEl = root.querySelector("[data-locale-live-tz]");
      const sumEl = root.querySelector("[data-locale-live-sum]");

      if (clockEl) clockEl.textContent = this.lm.formatTime(now, this.draft, { seconds: true });
      if (dateEl) dateEl.textContent = this.lm.formatDate(now, this.draft);
      if (longEl) longEl.textContent = this.lm.formatLongDate(now, this.draft);
      if (tzBadgeEl) {
        tzBadgeEl.textContent = `${this.draft.timezone} · ${this.lm.getOffsetLabel(this.draft.timezone, now)}`;
      }
      if (sumEl) sumEl.textContent = this.lm.formatCurrency(1250000, this.draft, "UZS");

      DATE_FORMATS.forEach((fmt) => {
        const sampleEl = root.querySelector(`[data-date-sample="${fmt}"]`);
        if (sampleEl) {
          sampleEl.textContent = this.lm.formatDate(now, Object.assign({}, this.draft, { date_format: fmt }));
        }
      });
    }

    render() {
      const now = new Date();
      const deviceTz = this.lm ? this.lm.getDeviceTimeZone() : "Asia/Tashkent";
      const tzOffset = this.lm ? this.lm.getOffsetLabel(this.draft.timezone, now) : "UTC+05:00";
      const liveTime = this.lm ? this.lm.formatTime(now, this.draft, { seconds: true }) : "";
      const liveDate = this.lm ? this.lm.formatDate(now, this.draft) : "";
      const liveLong = this.lm ? this.lm.formatLongDate(now, this.draft) : "";
      const liveSum = this.lm ? this.lm.formatCurrency(1250000, this.draft, "UZS") : "1 250 000 UZS";

      const noticeHtml = this.warning
        ? `<div class="stg-notice">
             <i data-lucide="info"></i>
             <span>${escapeHtml(this.warning)}</span>
           </div>`
        : "";

      const deviceHint =
        deviceTz !== this.draft.timezone
          ? `<div class="stg-locale-device-row">
               <span>${escapeHtml(this._t("locale_device_tz"))}: <strong>${escapeHtml(deviceTz)}</strong></span>
               <button type="button" class="stg-btn" data-locale-use-device>
                 <i data-lucide="locate-fixed" style="width:14px;height:14px;"></i>
                 ${escapeHtml(this._t("locale_use_device"))}
               </button>
             </div>`
          : "";

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">${escapeHtml(this._t("locale_title"))}</h2>
            <p class="stg-panel-desc">${escapeHtml(this._t("locale_desc"))}</p>
          </div>
          <span class="stg-meta-pill">${escapeHtml(this._t("locale_default_pill"))}</span>
        </div>

        ${!this.isLoaded ? `<p class="stg-section-hint">Yuklanmoqda...</p>` : noticeHtml}

        <!-- Jonli ko'rinish -->
        <section class="stg-section">
          <div class="stg-locale-preview">
            <div class="stg-locale-preview-main">
              <div class="stg-locale-preview-kicker">
                <i data-lucide="clock" style="width:14px;height:14px;"></i>
                <span>${escapeHtml(this._t("locale_preview_label"))}</span>
              </div>
              <div class="stg-locale-clock" data-locale-live-time>${escapeHtml(liveTime)}</div>
              <div class="stg-locale-long" data-locale-live-long>${escapeHtml(liveLong)}</div>
              <p class="stg-locale-preview-sub">${escapeHtml(this._t("locale_preview_sub"))}</p>
            </div>
            <div class="stg-locale-preview-meta">
              <div class="stg-locale-stat">
                <span class="stg-locale-stat-label">Timezone</span>
                <strong data-locale-live-tz>${escapeHtml(this.draft.timezone)} · ${escapeHtml(tzOffset)}</strong>
              </div>
              <div class="stg-locale-stat">
                <span class="stg-locale-stat-label">${escapeHtml(this._t("locale_date_title"))}</span>
                <strong data-locale-live-date>${escapeHtml(liveDate)}</strong>
              </div>
              <div class="stg-locale-stat">
                <span class="stg-locale-stat-label">${escapeHtml(this._t("locale_sample_sum"))}</span>
                <strong data-locale-live-sum>${escapeHtml(liveSum)}</strong>
              </div>
            </div>
          </div>
        </section>

        <!-- Vaqt mintaqasi -->
        <section class="stg-section">
          <h3 class="stg-section-title">${escapeHtml(this._t("locale_tz_title"))}</h3>
          <p class="stg-section-hint">${escapeHtml(this._t("locale_tz_hint"))}</p>

          <div class="stg-tz-chips">
            ${QUICK_ZONES.map((z) => {
              const active = this.draft.timezone === z;
              const shortLabel = z.includes("/") ? z.split("/")[1].replace(/_/g, " ") : z;
              return `<button type="button" class="stg-tz-chip ${active ? "is-active" : ""}" data-locale-tz-chip="${escapeHtml(z)}">${escapeHtml(shortLabel)}</button>`;
            }).join("")}
          </div>

          <div class="stg-tz-controls">
            <div class="stg-search-wrap" style="margin-bottom:0;">
              <i data-lucide="search"></i>
              <input
                type="search"
                class="stg-search-input"
                data-locale-tz-filter
                value="${escapeHtml(this.tzQuery)}"
                placeholder="${escapeHtml(this._t("locale_tz_search"))}"
                aria-label="Timezone filter"
              />
            </div>

            <select class="stg-select" data-locale-input="timezone" aria-label="Timezone">
              ${this._buildOptionsHtml(this.tzQuery)}
            </select>
          </div>

          ${deviceHint}
        </section>

        <!-- Soat formati -->
        <section class="stg-section">
          <h3 class="stg-section-title">${escapeHtml(this._t("locale_time_title"))}</h3>
          <p class="stg-section-hint">${escapeHtml(this._t("locale_time_hint"))}</p>
          <div class="stg-option-grid" role="radiogroup" aria-label="Time format">
            <button
              type="button"
              role="radio"
              aria-checked="${this.draft.time_format === "24h" ? "true" : "false"}"
              data-locale-time="24h"
              class="stg-option-card ${this.draft.time_format === "24h" ? "is-selected" : ""}"
            >
              <div>
                <div class="stg-option-title"><i data-lucide="clock-4" style="width:15px;height:15px;"></i> ${escapeHtml(this._t("locale_24h_title"))}</div>
                <div class="stg-option-desc">${escapeHtml(this._t("locale_24h_desc"))}</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked="${this.draft.time_format === "12h" ? "true" : "false"}"
              data-locale-time="12h"
              class="stg-option-card ${this.draft.time_format === "12h" ? "is-selected" : ""}"
            >
              <div>
                <div class="stg-option-title"><i data-lucide="sunrise" style="width:15px;height:15px;"></i> ${escapeHtml(this._t("locale_12h_title"))}</div>
                <div class="stg-option-desc">${escapeHtml(this._t("locale_12h_desc"))}</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
          </div>
        </section>

        <!-- Sana formati -->
        <section class="stg-section">
          <h3 class="stg-section-title">${escapeHtml(this._t("locale_date_title"))}</h3>
          <p class="stg-section-hint">${escapeHtml(this._t("locale_date_hint"))}</p>
          <div class="stg-locale-date-grid" role="radiogroup" aria-label="Date format">
            ${DATE_FORMATS.map((fmt) => {
              const selected = this.draft.date_format === fmt;
              const sample = this.lm ? this.lm.formatDate(now, Object.assign({}, this.draft, { date_format: fmt })) : fmt;
              return `
                <button
                  type="button"
                  role="radio"
                  aria-checked="${selected ? "true" : "false"}"
                  data-locale-date="${fmt}"
                  class="stg-option-card ${selected ? "is-selected" : ""}"
                >
                  <div>
                    <div class="stg-option-title">${escapeHtml(fmt)}</div>
                    <div class="stg-option-desc" data-date-sample="${fmt}">${escapeHtml(sample)}</div>
                  </div>
                  <span class="stg-radio-dot"></span>
                </button>
              `;
            }).join("")}
          </div>
        </section>

        <!-- Til -->
        <section class="stg-section">
          <h3 class="stg-section-title">${escapeHtml(this._t("locale_lang_title"))}</h3>
          <p class="stg-section-hint">${escapeHtml(this._t("locale_lang_hint"))}</p>
          <div class="stg-locale-date-grid" role="radiogroup" aria-label="Interface language">
            ${LANGUAGES.map((lang) => {
              const selected = this.draft.locale === lang.id;
              return `
                <button
                  type="button"
                  role="radio"
                  aria-checked="${selected ? "true" : "false"}"
                  data-locale-lang="${lang.id}"
                  class="stg-option-card ${selected ? "is-selected" : ""}"
                >
                  <div style="display:flex;align-items:center;gap:10px;">
                    <span class="stg-lang-code">${escapeHtml(lang.code)}</span>
                    <div>
                      <div class="stg-option-title">${escapeHtml(lang.title)}</div>
                      <div class="stg-option-desc">${escapeHtml(lang.desc)}</div>
                    </div>
                  </div>
                  <span class="stg-radio-dot"></span>
                </button>
              `;
            }).join("")}
          </div>
        </section>
      `;
    }

    bindEvents(root) {
      this.stopClock();
      if (!root) return;

      this._clockTimer = setInterval(() => {
        if (!root.isConnected) {
          this.stopClock();
          return;
        }
        this._updateLiveDom(root);
      }, 1000);

      const tzSelect = root.querySelector('[data-locale-input="timezone"]');
      const tzFilter = root.querySelector("[data-locale-tz-filter]");

      if (tzFilter && tzSelect) {
        tzFilter.addEventListener("input", () => {
          this.tzQuery = tzFilter.value;
          tzSelect.innerHTML = this._buildOptionsHtml(this.tzQuery);
        });
      }

      if (tzSelect) {
        tzSelect.addEventListener("change", () => {
          const val = tzSelect.value;
          if (!this.lm || this.lm.isValidTimeZone(val)) {
            this.draft.timezone = val;
            if (this.lm) this.lm.apply(this.draft);
            root.querySelectorAll("[data-locale-tz-chip]").forEach((chip) => {
              chip.classList.toggle("is-active", chip.getAttribute("data-locale-tz-chip") === val);
            });
            this._updateLiveDom(root);
            this.onDirtyChange();
          }
        });
      }

      root.querySelectorAll("[data-locale-tz-chip]").forEach((chip) => {
        chip.addEventListener("click", () => {
          const val = chip.getAttribute("data-locale-tz-chip");
          this.draft.timezone = val;
          this.tzQuery = "";
          if (this.lm) this.lm.apply(this.draft);
          this.onDirtyChange();
          this.onRenderRequest();
        });
      });

      const deviceBtn = root.querySelector("[data-locale-use-device]");
      if (deviceBtn) {
        deviceBtn.addEventListener("click", () => {
          const devTz = this.lm ? this.lm.getDeviceTimeZone() : "Asia/Tashkent";
          this.draft.timezone = devTz;
          this.tzQuery = "";
          if (this.lm) this.lm.apply(this.draft);
          this.onDirtyChange();
          this.onRenderRequest();
        });
      }

      root.querySelectorAll("[data-locale-time]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.draft.time_format = btn.getAttribute("data-locale-time");
          if (this.lm) this.lm.apply(this.draft);
          this.onDirtyChange();
          this.onRenderRequest();
        });
      });

      root.querySelectorAll("[data-locale-date]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.draft.date_format = btn.getAttribute("data-locale-date");
          if (this.lm) this.lm.apply(this.draft);
          this.onDirtyChange();
          this.onRenderRequest();
        });
      });

      root.querySelectorAll("[data-locale-lang]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.draft.locale = btn.getAttribute("data-locale-lang");
          if (this.lm) this.lm.apply(this.draft);
          this.onDirtyChange();
          this.onRenderRequest();
        });
      });
    }
  }

  global.BogbonAdmin.components.LocaleSettingsComponent = LocaleSettingsComponent;
})(window);
