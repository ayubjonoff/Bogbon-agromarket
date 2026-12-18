(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.components = global.BogbonAdmin.components || {};

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const EVENT_LIST = [
    { key: "new_order", label: "Yangi buyurtma" },
    { key: "new_customer", label: "Yangi mijoz" },
    { key: "low_stock", label: "Ombor kam qoldig‘i" },
    { key: "system_alert", label: "Tizim ogohlantirishlari" },
  ];

  const CHANNEL_LIST = [
    { key: "in_app", label: "Panel" },
    { key: "email", label: "Email" },
    { key: "telegram", label: "Telegram" },
    { key: "sms", label: "SMS" },
  ];

  /* === 1. Bildirishnomalar === */
  class NotificationsSettingsComponent {
    constructor(options = {}) {
      this.service = global.BogbonAdmin.services && global.BogbonAdmin.services.settings;
      this.onNotify = typeof options.onNotify === "function" ? options.onNotify : () => {};
      this.onRenderRequest = typeof options.onRenderRequest === "function" ? options.onRenderRequest : () => {};
      this.isLoaded = false;
      this.isLoading = false;
      this.busy = false;
      this.testing = false;
      this.loadError = null;
      this.canEdit = false;
      this.draft = null;
      this.envStatus = null;
      this.testResult = null;
    }

    get isDirty() {
      return false;
    }

    async ensureLoaded() {
      if (this.isLoaded || this.isLoading) return;
      this.isLoading = true;
      this.loadError = null;
      this.onRenderRequest();
      try {
        const res = await this.service.loadNotificationsSettings();
        this.draft = JSON.parse(JSON.stringify(res.settings || {}));
        this.canEdit = Boolean(res.is_super_admin);
        this.envStatus = res.env_status || null;
        this.isLoaded = true;
      } catch (err) {
        this.loadError = err?.message || "Yuklab bo‘lmadi.";
        this.isLoaded = true;
      } finally {
        this.isLoading = false;
        this.onRenderRequest();
      }
    }

    destroy() {}

    _renderTestResult() {
      if (!this.testResult) return "";
      const tg = this.testResult.telegram;
      const inApp = this.testResult.in_app;
      const details = Array.isArray(tg?.details) ? tg.details : [];
      const cls = this.testResult.delivered ? "is-info" : "is-error";

      const lines = details
        .map((item) => {
          const badge = item.ok ? "Yuborildi" : `Xato: ${item.error || "noma’lum"}`;
          return `<div><code>${escapeHtml(item.chat_id)}</code> — ${escapeHtml(badge)}</div>`;
        })
        .join("");

      const invalidLine =
        Array.isArray(tg?.invalid_ids) && tg.invalid_ids.length
          ? `<div style="margin-top:4px;">Noto‘g‘ri ID lar o‘tkazib yuborildi: <code>${escapeHtml(tg.invalid_ids.join(", "))}</code></div>`
          : "";

      const panelLine = inApp
        ? `<div style="margin-top:4px;"><strong>Panel (in_app):</strong> ${inApp.ok ? "Yozildi" : escapeHtml(inApp.error || "Xato")}</div>`
        : "";

      return `
        <div class="stg-notice ${cls}" style="display:block;margin-top:12px;">
          <div><strong>Test natijasi:</strong> ${escapeHtml(this.testResult.message || "")}</div>
          ${lines ? `<div style="margin-top:6px;font-size:13px;">${lines}</div>` : ""}
          ${invalidLine}
          ${panelLine}
        </div>
      `;
    }

    render() {
      if (this.isLoading && !this.isLoaded) {
        return `<div class="stg-panel-head"><div><h2 class="stg-panel-title">Bildirishnomalar</h2><p class="stg-panel-desc">Yuklanmoqda...</p></div></div>`;
      }
      if (this.loadError) {
        return `<div class="stg-panel-head"><div><h2 class="stg-panel-title">Bildirishnomalar</h2></div></div><div class="stg-notice is-error"><span>${escapeHtml(this.loadError)}</span></div>`;
      }

      const d = this.draft || { channels: {}, events: {}, low_stock_threshold: 5 };
      const dis = !this.canEdit || this.busy || this.testing ? "disabled" : "";
      const tokenOk = Boolean(this.envStatus && this.envStatus.telegram_token_set);
      const defaultChatOk = Boolean(this.envStatus && this.envStatus.telegram_default_chat_set);

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">Bildirishnomalar</h2>
            <p class="stg-panel-desc">Yangi buyurtma, mijoz, kam qoldiq va tizim ogohlantirishlari kanallari.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${this.canEdit ? `<button type="button" class="stg-btn" data-ntf-test ${dis}>${this.testing ? "Yuborilmoqda..." : "Telegram test yuborish"}</button>` : ""}
            ${this.canEdit ? `<button type="button" class="stg-btn stg-btn-primary" data-ntf-save ${dis}>${this.busy ? "Saqlanmoqda..." : "Saqlash"}</button>` : `<span class="stg-meta-pill">Faqat ko‘rish</span>`}
          </div>
        </div>

        <div class="stg-notice ${tokenOk ? "is-info" : ""}">
          <span>
            <strong>Telegram bot (Vercel):</strong> ${tokenOk ? "Token ulangan" : "TELEGRAM_BOT_TOKEN topilmadi"} ·
            <strong>Zaxira Chat ID (Env):</strong> ${defaultChatOk ? "Topildi" : "Kiritilmagan (pastdagi maydondan olinadi)"}
          </span>
        </div>

        ${this._renderTestResult()}

        <section class="stg-section">
          <h3 class="stg-section-title">Hodisalar va kanallar</h3>
          <div class="stg-sec-table-wrap">
            <table class="stg-sec-table">
              <thead>
                <tr>
                  <th style="text-align:left;padding:10px 12px;border-bottom:1px solid var(--fg-border);">Hodisa</th>
                  ${CHANNEL_LIST.map((c) => `<th style="text-align:center;padding:10px 8px;border-bottom:1px solid var(--fg-border);font-size:12px;">${escapeHtml(c.label)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${EVENT_LIST.map((ev) => `
                  <tr>
                    <td><strong>${escapeHtml(ev.label)}</strong></td>
                    ${CHANNEL_LIST.map((ch) => {
                      const on = Boolean(d.events?.[ev.key]?.[ch.key]);
                      return `<td style="text-align:center;"><input type="checkbox" data-ntf-ev="${ev.key}" data-ntf-ch="${ch.key}" ${on ? "checked" : ""} ${dis} style="width:16px;height:16px;" /></td>`;
                    }).join("")}
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="stg-section">
          <h3 class="stg-section-title">Qabul qiluvchi ma’lumotlari</h3>
          <div class="stg-option-grid">
            <div class="stg-sec-field">
              <label>Kam qoldiq chegarasi (dona/kg)</label>
              <input type="number" min="0" max="10000" class="stg-sec-input" style="padding-right:12px;" data-ntf-field="low_stock_threshold" value="${escapeHtml(d.low_stock_threshold ?? 5)}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Ogohlantirish email</label>
              <input type="email" class="stg-sec-input" style="padding-right:12px;" data-ntf-field="alert_email" placeholder="admin@bogbon.uz" value="${escapeHtml(d.alert_email || "")}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Telegram Chat ID (bir nechta bo‘lsa vergul bilan)</label>
              <input type="text" class="stg-sec-input" style="padding-right:12px;" data-ntf-field="telegram_chat_id" placeholder="123456789, -1001234567890" value="${escapeHtml(d.telegram_chat_id || "")}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>SMS jo‘natuvchi nomi</label>
              <input type="text" class="stg-sec-input" style="padding-right:12px;" data-ntf-field="sms_sender" placeholder="BOGBON" value="${escapeHtml(d.sms_sender || "")}" ${dis} />
            </div>
          </div>
        </section>
      `;
    }

    bindEvents(root) {
      if (!root || !this.draft) return;

      root.querySelectorAll("[data-ntf-ev]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const ev = cb.getAttribute("data-ntf-ev");
          const ch = cb.getAttribute("data-ntf-ch");
          this.draft.events = this.draft.events || {};
          this.draft.events[ev] = this.draft.events[ev] || {};
          this.draft.events[ev][ch] = cb.checked;
        });
      });

      root.querySelectorAll("[data-ntf-field]").forEach((el) => {
        el.addEventListener("input", () => {
          const k = el.getAttribute("data-ntf-field");
          this.draft[k] = k === "low_stock_threshold" ? Number(el.value || 0) : el.value;
        });
      });

      const testBtn = root.querySelector("[data-ntf-test]");
      if (testBtn) {
        testBtn.addEventListener("click", async () => {
          if (!this.service || typeof this.service.sendTestNotification !== "function") {
            this.onNotify("settings.service.js keshdan eskirgan. Ctrl + Shift + R bosing.", "error");
            return;
          }
          this.testing = true;
          this.testResult = null;
          this.onRenderRequest();
          try {
            const res = await this.service.sendTestNotification({
              telegram_chat_id: this.draft.telegram_chat_id || "",
            });
            const data = res.data || {};
            this.testResult = Object.assign({ message: res.message || "" }, data);
            this.onNotify(res.message || "Test bajarildi.", data.delivered ? "success" : "error");
          } catch (err) {
            this.testResult = { delivered: false, message: err?.message || "Test xatosi." };
            this.onNotify(err?.message || "Test xatosi.", "error");
          } finally {
            this.testing = false;
            this.onRenderRequest();
          }
        });
      }

      const saveBtn = root.querySelector("[data-ntf-save]");
      if (saveBtn) {
        saveBtn.addEventListener("click", async () => {
          this.busy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.saveNotificationsSettings(this.draft);
            this.draft = JSON.parse(JSON.stringify(res.data || this.draft));
            this.onNotify(res.message || "Saqlandi.", "success");
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
          } finally {
            this.busy = false;
            this.onRenderRequest();
          }
        });
      }
    }
  }

  /* === 2. Tizim sozlamalari === */
  class SystemSettingsComponent {
    constructor(options = {}) {
      this.service = global.BogbonAdmin.services && global.BogbonAdmin.services.settings;
      this.onNotify = typeof options.onNotify === "function" ? options.onNotify : () => {};
      this.onRenderRequest = typeof options.onRenderRequest === "function" ? options.onRenderRequest : () => {};
      this.isLoaded = false;
      this.isLoading = false;
      this.busy = false;
      this.loadError = null;
      this.canEdit = false;
      this.draft = null;
      this.health = null;
    }

    get isDirty() {
      return false;
    }

    async ensureLoaded() {
      if (this.isLoaded || this.isLoading) return;
      this.isLoading = true;
      this.loadError = null;
      this.onRenderRequest();
      try {
        const res = await this.service.loadSystemSettings();
        this.draft = Object.assign({}, res.settings || {});
        this.canEdit = Boolean(res.is_super_admin);
        this.health = res.health || null;
        this.isLoaded = true;
      } catch (err) {
        this.loadError = err?.message || "Yuklab bo‘lmadi.";
        this.isLoaded = true;
      } finally {
        this.isLoading = false;
        this.onRenderRequest();
      }
    }

    destroy() {}

    render() {
      if (this.isLoading && !this.isLoaded) {
        return `<div class="stg-panel-head"><div><h2 class="stg-panel-title">Tizim sozlamalari</h2><p class="stg-panel-desc">Yuklanmoqda...</p></div></div>`;
      }
      if (this.loadError) {
        return `<div class="stg-panel-head"><div><h2 class="stg-panel-title">Tizim sozlamalari</h2></div></div><div class="stg-notice is-error"><span>${escapeHtml(this.loadError)}</span></div>`;
      }

      const d = this.draft || {};
      const dis = !this.canEdit || this.busy ? "disabled" : "";
      const hOk = this.health && this.health.ok;

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">Tizim sozlamalari</h2>
            <p class="stg-panel-desc">Active/Maintenance rejimi, UZS, soliq/yetkazib berish parametrlari va DB holati.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="stg-btn" data-sys-health>DB holatini tekshirish</button>
            ${this.canEdit ? `<button type="button" class="stg-btn stg-btn-primary" data-sys-save ${dis}>${this.busy ? "Saqlanmoqda..." : "Saqlash"}</button>` : ""}
          </div>
        </div>

        <div class="stg-notice ${hOk ? "is-info" : ""}">
          <span>
            <strong>Supabase DB:</strong> ${hOk ? `Aloqa barqaror (${escapeHtml(this.health.latency_ms)} ms)` : "Tekshirilmagan"} ·
            <strong>Versiya:</strong> ${escapeHtml(d.app_version || "1.0.0")}
          </span>
        </div>

        <section class="stg-section">
          <h3 class="stg-section-title">Sayt holati</h3>
          <div class="stg-option-grid">
            <button type="button" class="stg-option-card ${d.site_status !== "maintenance" ? "is-selected" : ""}" data-sys-status="active" ${dis}>
              <div>
                <div class="stg-option-title">Active (Faol)</div>
                <div class="stg-option-desc">Sayt va buyurtmalar odatiy tartibda ishlaydi.</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
            <button type="button" class="stg-option-card ${d.site_status === "maintenance" ? "is-selected" : ""}" data-sys-status="maintenance" ${dis}>
              <div>
                <div class="stg-option-title">Maintenance (Profilaktika)</div>
                <div class="stg-option-desc">Vaqtincha texnik ishlar rejimini yoqish.</div>
              </div>
              <span class="stg-radio-dot"></span>
            </button>
          </div>
          <div class="stg-sec-field" style="margin-top:12px;">
            <label>Profilaktika xabari</label>
            <input type="text" class="stg-sec-input" style="padding-right:12px;" data-sys-field="maintenance_message" value="${escapeHtml(d.maintenance_message || "")}" ${dis} />
          </div>
        </section>

        <section class="stg-section">
          <h3 class="stg-section-title">Savdo va yetkazib berish</h3>
          <div class="stg-option-grid">
            <div class="stg-sec-field">
              <label>Asosiy valyuta</label>
              <input type="text" class="stg-sec-input" style="padding-right:12px;" data-sys-field="currency" value="${escapeHtml(d.currency || "UZS")}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Soliq (%)</label>
              <input type="number" step="0.1" min="0" max="100" class="stg-sec-input" style="padding-right:12px;" data-sys-field="tax_percent" value="${escapeHtml(d.tax_percent ?? 0)}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Yetkazib berish narxi (${escapeHtml(d.currency || "UZS")})</label>
              <input type="number" min="0" class="stg-sec-input" style="padding-right:12px;" data-sys-field="delivery_fee" value="${escapeHtml(d.delivery_fee ?? 0)}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Bepul yetkazish chegarasi</label>
              <input type="number" min="0" class="stg-sec-input" style="padding-right:12px;" data-sys-field="free_delivery_from" value="${escapeHtml(d.free_delivery_from ?? 0)}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Minimal buyurtma summasi</label>
              <input type="number" min="0" class="stg-sec-input" style="padding-right:12px;" data-sys-field="min_order_amount" value="${escapeHtml(d.min_order_amount ?? 0)}" ${dis} />
            </div>
            <div class="stg-sec-field">
              <label>Ilova versiyasi</label>
              <input type="text" class="stg-sec-input" style="padding-right:12px;" data-sys-field="app_version" value="${escapeHtml(d.app_version || "1.0.0")}" ${dis} />
            </div>
          </div>
        </section>
      `;
    }

    bindEvents(root) {
      if (!root || !this.draft) return;

      root.querySelectorAll("[data-sys-status]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.draft.site_status = btn.getAttribute("data-sys-status");
          this.onRenderRequest();
        });
      });

      root.querySelectorAll("[data-sys-field]").forEach((el) => {
        el.addEventListener("input", () => {
          const k = el.getAttribute("data-sys-field");
          const isNum = ["tax_percent", "delivery_fee", "free_delivery_from", "min_order_amount"].includes(k);
          this.draft[k] = isNum ? Number(el.value || 0) : el.value;
        });
      });

      const healthBtn = root.querySelector("[data-sys-health]");
      if (healthBtn) {
        healthBtn.addEventListener("click", async () => {
          try {
            this.health = await this.service.checkSystemHealth();
            this.onNotify(`DB aloqa: ${this.health.latency_ms} ms`, "success");
            this.onRenderRequest();
          } catch (err) {
            this.onNotify(err?.message || "Tekshirib bo‘lmadi.", "error");
          }
        });
      }

      const saveBtn = root.querySelector("[data-sys-save]");
      if (saveBtn) {
        saveBtn.addEventListener("click", async () => {
          this.busy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.saveSystemSettings(this.draft);
            this.draft = Object.assign({}, res.data || this.draft);
            this.onNotify(res.message || "Saqlandi.", "success");
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
          } finally {
            this.busy = false;
            this.onRenderRequest();
          }
        });
      }
    }
  }

  global.BogbonAdmin.components.NotificationsSettingsComponent = NotificationsSettingsComponent;
  global.BogbonAdmin.components.SystemSettingsComponent = SystemSettingsComponent;
})(window);
