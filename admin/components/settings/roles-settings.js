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

  function genPassword(len = 12) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let out = "";
    const buf = new Uint32Array(len);
    crypto.getRandomValues(buf);
    for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
    return out;
  }

  class RolesSettingsComponent {
    constructor(options = {}) {
      this.service = global.BogbonAdmin.services && global.BogbonAdmin.services.settings;
      this.onNotify = typeof options.onNotify === "function" ? options.onNotify : () => {};
      this.onRenderRequest = typeof options.onRenderRequest === "function" ? options.onRenderRequest : () => {};

      this.isLoaded = false;
      this.isLoading = false;
      this.loadError = null;
      this.data = null;
      this.busy = false;
      this.search = "";

      this.showAddModal = false;
      this.addDraft = { mode: "password", full_name: "", email: "", role: "manager", password: genPassword() };

      this.pwTarget = null; // { user_id, email, full_name }
      this.pwDraft = { new_password: genPassword(), revoke_sessions: true, send_recovery: false };
    }

    get isDirty() {
      return false;
    }

    async ensureLoaded() {
      if (this.isLoaded || this.isLoading) return;
      await this.load();
    }

    async load(render = true) {
      if (!this.service || typeof this.service.loadRolesOverview !== "function") {
        this.loadError = "RBAC xizmati ulanmagan.";
        this.isLoaded = true;
        if (render) this.onRenderRequest();
        return;
      }
      this.isLoading = true;
      this.loadError = null;
      if (render) this.onRenderRequest();
      try {
        this.data = await this.service.loadRolesOverview();
        this.isLoaded = true;
      } catch (err) {
        this.loadError = err?.message || "Ma’lumotlarni yuklab bo‘lmadi.";
        this.isLoaded = true;
      } finally {
        this.isLoading = false;
        if (render) this.onRenderRequest();
      }
    }

    destroy() {}

    _roleLabel(id) {
      const r = (this.data?.roles || []).find((x) => x.id === id);
      return r ? r.label : id;
    }

    _filteredUsers() {
      const q = this.search.trim().toLowerCase();
      const list = this.data?.users || [];
      if (!q) return list;
      return list.filter(
        (u) =>
          String(u.full_name || "").toLowerCase().includes(q) ||
          String(u.email || "").toLowerCase().includes(q) ||
          String(u.role || "").toLowerCase().includes(q)
      );
    }

    _renderAddModal() {
      if (!this.showAddModal) return "";
      const roles = this.data?.roles || [];
      return `
        <div class="stg-modal-backdrop" role="dialog" aria-modal="true">
          <div class="stg-modal" style="max-width:480px;">
            <h3 class="stg-modal-title">Yangi xodim qo‘shish</h3>
            <div class="stg-tz-chips" style="margin-bottom:12px;">
              <button type="button" class="stg-tz-chip ${this.addDraft.mode === "password" ? "is-active" : ""}" data-rbac-mode="password">
                Vaqtinchalik parol bilan
              </button>
              <button type="button" class="stg-tz-chip ${this.addDraft.mode === "invite" ? "is-active" : ""}" data-rbac-mode="invite">
                Emailga taklifnoma
              </button>
            </div>
            <form data-rbac-add-form class="stg-sec-form">
              <div class="stg-sec-field">
                <label>Ism-familiya</label>
                <input class="stg-sec-input" style="padding-right:12px;" data-rbac-add="full_name" value="${escapeHtml(this.addDraft.full_name)}" required />
              </div>
              <div class="stg-sec-field">
                <label>Email</label>
                <input type="email" class="stg-sec-input" style="padding-right:12px;" data-rbac-add="email" value="${escapeHtml(this.addDraft.email)}" required />
              </div>
              <div class="stg-sec-field">
                <label>Rol</label>
                <select class="stg-sec-input" style="padding-right:12px;" data-rbac-add="role">
                  ${roles.map((r) => `<option value="${escapeHtml(r.id)}" ${this.addDraft.role === r.id ? "selected" : ""}>${escapeHtml(r.label)}</option>`).join("")}
                </select>
              </div>
              ${
                this.addDraft.mode === "password"
                  ? `<div class="stg-sec-field">
                       <label>Vaqtinchalik parol (bir marta nusxalab bering)</label>
                       <div style="display:flex;gap:8px;">
                         <input class="stg-sec-input" style="padding-right:12px;font-family:monospace;" data-rbac-add="password" value="${escapeHtml(this.addDraft.password)}" minlength="8" required />
                         <button type="button" class="stg-btn" data-rbac-gen-add>Yangi</button>
                       </div>
                     </div>`
                  : `<p class="stg-section-hint" style="margin:0;">Xodimga Supabase orqali parol o‘rnatish havolasi yuboriladi.</p>`
              }
              <div class="stg-modal-actions">
                <button type="button" class="stg-btn" data-rbac-add-close ${this.busy ? "disabled" : ""}>Bekor qilish</button>
                <button type="submit" class="stg-btn stg-btn-primary" ${this.busy ? "disabled" : ""}>
                  ${this.addDraft.mode === "invite" ? "Taklifnoma yuborish" : "Xodim yaratish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    _renderPwModal() {
      if (!this.pwTarget) return "";
      return `
        <div class="stg-modal-backdrop" role="dialog" aria-modal="true">
          <div class="stg-modal" style="max-width:460px;">
            <h3 class="stg-modal-title">Parolni almashtirish</h3>
            <p class="stg-modal-text" style="margin-bottom:12px;">
              <strong>${escapeHtml(this.pwTarget.full_name || this.pwTarget.email)}</strong> (${escapeHtml(this.pwTarget.email)})
            </p>
            <div class="stg-tz-chips" style="margin-bottom:12px;">
              <button type="button" class="stg-tz-chip ${!this.pwDraft.send_recovery ? "is-active" : ""}" data-rbac-pw-mode="direct">
                Yangi parol o‘rnatish
              </button>
              <button type="button" class="stg-tz-chip ${this.pwDraft.send_recovery ? "is-active" : ""}" data-rbac-pw-mode="recovery">
                Tiklash havolasi yuborish
              </button>
            </div>
            <form data-rbac-pw-form class="stg-sec-form">
              ${
                !this.pwDraft.send_recovery
                  ? `<div class="stg-sec-field">
                       <label>Yangi parol</label>
                       <div style="display:flex;gap:8px;">
                         <input class="stg-sec-input" style="padding-right:12px;font-family:monospace;" data-rbac-pw="new_password" value="${escapeHtml(this.pwDraft.new_password)}" minlength="8" required />
                         <button type="button" class="stg-btn" data-rbac-gen-pw>Yangi</button>
                       </div>
                     </div>
                     <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer;">
                       <input type="checkbox" data-rbac-pw="revoke_sessions" ${this.pwDraft.revoke_sessions ? "checked" : ""} />
                       Xodimning barcha faol sessiyalarini darhol tugatish
                     </label>`
                  : `<p class="stg-section-hint" style="margin:0;">Xodimning emailiga parolni o‘zi tiklashi uchun havola yuboriladi.</p>`
              }
              <div class="stg-modal-actions">
                <button type="button" class="stg-btn" data-rbac-pw-close ${this.busy ? "disabled" : ""}>Bekor qilish</button>
                <button type="submit" class="stg-btn stg-btn-primary" ${this.busy ? "disabled" : ""}>
                  ${this.pwDraft.send_recovery ? "Havola yuborish" : "Parolni yangilash"}
                </button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    render() {
      if (this.isLoading && !this.isLoaded) {
        return `<div class="stg-panel-head"><div><h2 class="stg-panel-title">Foydalanuvchilar va ruxsatlar</h2><p class="stg-panel-desc">Yuklanmoqda...</p></div></div>`;
      }
      if (this.loadError) {
        return `<div class="stg-panel-head"><div><h2 class="stg-panel-title">Foydalanuvchilar va ruxsatlar</h2></div></div><div class="stg-notice is-error"><span>${escapeHtml(this.loadError)}</span></div>`;
      }

      const d = this.data || {};
      const canManage = Boolean(d.is_super_admin);
      const roles = d.roles || [];
      const perms = d.permissions || [];
      const matrix = d.matrix || {};
      const users = this._filteredUsers();

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">Foydalanuvchilar va ruxsatlar</h2>
            <p class="stg-panel-desc">Administratorlar, rollar (Super Admin → Ombor xodimi), parollar va modul ruxsatlari.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${
              canManage
                ? `<button type="button" class="stg-btn stg-btn-primary" data-rbac-open-add>
                     <i data-lucide="user-plus" style="width:14px;height:14px;"></i> Xodim qo‘shish
                   </button>`
                : `<span class="stg-meta-pill">Faqat ko‘rish rejimi</span>`
            }
          </div>
        </div>

        <section class="stg-section">
          <div class="stg-sec-head-row" style="margin-bottom:10px;">
            <h3 class="stg-section-title" style="margin:0;">Jamoa a’zolari (${users.length})</h3>
            <input type="search" class="stg-sec-input" style="max-width:240px;min-height:34px;padding:6px 12px;" placeholder="Ism yoki email..." data-rbac-search value="${escapeHtml(this.search)}" />
          </div>
          <div class="stg-sec-table-wrap">
            <table class="stg-sec-table">
              <tbody>
                ${users
                  .map((u) => {
                    const isSelf = u.user_id === d.current_user_id;
                    return `
                      <tr>
                        <td>
                          <strong>${escapeHtml(u.full_name || "Ismsiz")}</strong>
                          ${isSelf ? `<span class="stg-sec-status is-ok" style="margin-left:6px;">Siz</span>` : ""}
                          <div class="stg-option-desc">${escapeHtml(u.email || "—")}</div>
                        </td>
                        <td>
                          ${
                            canManage
                              ? `<select class="stg-sec-input" style="min-height:32px;padding:4px 8px;width:auto;" data-rbac-role="${escapeHtml(u.user_id)}">
                                   ${roles.map((r) => `<option value="${escapeHtml(r.id)}" ${u.role === r.id ? "selected" : ""}>${escapeHtml(r.label)}</option>`).join("")}
                                 </select>`
                              : `<span class="stg-meta-pill">${escapeHtml(this._roleLabel(u.role))}</span>`
                          }
                        </td>
                        <td>
                          <span class="stg-sec-status ${u.is_active ? "is-ok" : "is-warn"}">
                            ${u.is_active ? "Faol" : "Bloklangan"}
                          </span>
                        </td>
                        <td style="text-align:right;white-space:nowrap;">
                          ${
                            canManage
                              ? `<button type="button" class="stg-btn" style="padding:5px 9px;font-size:12px;" data-rbac-pw-open="${escapeHtml(u.user_id)}">Parol</button>
                                 ${
                                   !isSelf
                                     ? `<button type="button" class="stg-btn ${u.is_active ? "stg-btn-danger" : ""}" style="padding:5px 9px;font-size:12px;margin-left:4px;" data-rbac-toggle-active="${escapeHtml(u.user_id)}" data-rbac-next="${u.is_active ? "0" : "1"}">
                                          ${u.is_active ? "Bloklash" : "Yoqish"}
                                        </button>`
                                     : ""
                                 }`
                              : "—"
                          }
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="stg-section">
          <h3 class="stg-section-title">Rollar va ruxsatlar matritsasi</h3>
          <p class="stg-section-hint">Har bir rol qaysi modullardan foydalana olishini belgilang.</p>
          <div class="stg-sec-table-wrap">
            <table class="stg-sec-table">
              <thead>
                <tr>
                  <th style="text-align:left;padding:10px 12px;border-bottom:1px solid var(--fg-border);">Modul / Ruxsat</th>
                  ${roles.map((r) => `<th style="text-align:center;padding:10px 8px;border-bottom:1px solid var(--fg-border);font-size:12px;">${escapeHtml(r.label)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${perms
                  .map(
                    (p) => `
                  <tr>
                    <td><strong>${escapeHtml(p.label)}</strong></td>
                    ${roles
                      .map((r) => {
                        const checked = (matrix[r.id] || []).includes(p.key);
                        const locked = r.id === "super_admin" && p.key === "roles.manage";
                        return `
                          <td style="text-align:center;">
                            <input
                              type="checkbox"
                              data-rbac-perm
                              data-role="${escapeHtml(r.id)}"
                              data-perm="${escapeHtml(p.key)}"
                              ${checked ? "checked" : ""}
                              ${!canManage || locked ? "disabled" : ""}
                              style="width:16px;height:16px;cursor:${canManage && !locked ? "pointer" : "not-allowed"};"
                            />
                          </td>
                        `;
                      })
                      .join("")}
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>

        ${this._renderAddModal()}
        ${this._renderPwModal()}
      `;
    }

    bindEvents(root) {
      if (!root) return;

      const searchEl = root.querySelector("[data-rbac-search]");
      if (searchEl) {
        searchEl.addEventListener("input", () => {
          this.search = searchEl.value;
          const pos = searchEl.selectionStart;
          this.onRenderRequest();
          const next = document.querySelector("[data-rbac-search]");
          if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }

      const openAdd = root.querySelector("[data-rbac-open-add]");
      if (openAdd) openAdd.addEventListener("click", () => { this.showAddModal = true; this.onRenderRequest(); });

      const closeAdd = root.querySelector("[data-rbac-add-close]");
      if (closeAdd) closeAdd.addEventListener("click", () => { this.showAddModal = false; this.onRenderRequest(); });

      root.querySelectorAll("[data-rbac-mode]").forEach((b) => {
        b.addEventListener("click", () => {
          this.addDraft.mode = b.getAttribute("data-rbac-mode");
          this.onRenderRequest();
        });
      });

      root.querySelectorAll("[data-rbac-add]").forEach((el) => {
        el.addEventListener("input", () => {
          this.addDraft[el.getAttribute("data-rbac-add")] = el.value;
        });
      });

      const genAdd = root.querySelector("[data-rbac-gen-add]");
      if (genAdd) genAdd.addEventListener("click", () => { this.addDraft.password = genPassword(); this.onRenderRequest(); });

      const addForm = root.querySelector("[data-rbac-add-form]");
      if (addForm) {
        addForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          this.busy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.createRoleUser(this.addDraft);
            this.onNotify(res.message || "Xodim qo‘shildi.", "success");
            this.showAddModal = false;
            this.addDraft = { mode: "password", full_name: "", email: "", role: "manager", password: genPassword() };
            await this.load(false);
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
          } finally {
            this.busy = false;
            this.onRenderRequest();
          }
        });
      }

      root.querySelectorAll("[data-rbac-role]").forEach((sel) => {
        sel.addEventListener("change", async () => {
          try {
            const res = await this.service.updateRoleUser({
              user_id: sel.getAttribute("data-rbac-role"),
              role: sel.value,
            });
            this.onNotify(res.message || "Rol yangilandi.", "success");
            await this.load(true);
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
            await this.load(true);
          }
        });
      });

      root.querySelectorAll("[data-rbac-toggle-active]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            const res = await this.service.updateRoleUser({
              user_id: btn.getAttribute("data-rbac-toggle-active"),
              is_active: btn.getAttribute("data-rbac-next") === "1",
            });
            this.onNotify(res.message || "Holat yangilandi.", "success");
            await this.load(true);
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
          }
        });
      });

      /* Xodim parolini almashtirish */
      root.querySelectorAll("[data-rbac-pw-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-rbac-pw-open");
          const user = (this.data?.users || []).find((u) => u.user_id === id);
          if (!user) return;
          this.pwTarget = user;
          this.pwDraft = { new_password: genPassword(), revoke_sessions: true, send_recovery: false };
          this.onRenderRequest();
        });
      });

      const closePw = root.querySelector("[data-rbac-pw-close]");
      if (closePw) closePw.addEventListener("click", () => { this.pwTarget = null; this.onRenderRequest(); });

      root.querySelectorAll("[data-rbac-pw-mode]").forEach((b) => {
        b.addEventListener("click", () => {
          this.pwDraft.send_recovery = b.getAttribute("data-rbac-pw-mode") === "recovery";
          this.onRenderRequest();
        });
      });

      root.querySelectorAll("[data-rbac-pw]").forEach((el) => {
        el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
          const k = el.getAttribute("data-rbac-pw");
          this.pwDraft[k] = el.type === "checkbox" ? el.checked : el.value;
        });
      });

      const genPw = root.querySelector("[data-rbac-gen-pw]");
      if (genPw) genPw.addEventListener("click", () => { this.pwDraft.new_password = genPassword(); this.onRenderRequest(); });

      const pwForm = root.querySelector("[data-rbac-pw-form]");
      if (pwForm && this.pwTarget) {
        pwForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          this.busy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.setRoleUserPassword({
              user_id: this.pwTarget.user_id,
              new_password: this.pwDraft.new_password,
              send_recovery: this.pwDraft.send_recovery,
              revoke_sessions: this.pwDraft.revoke_sessions,
            });
            this.onNotify(res.message || "Parol yangilandi.", "success");
            this.pwTarget = null;
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
          } finally {
            this.busy = false;
            this.onRenderRequest();
          }
        });
      }

      /* Ruxsat matritsasi */
      root.querySelectorAll("[data-rbac-perm]").forEach((cb) => {
        cb.addEventListener("change", async () => {
          try {
            await this.service.toggleRolePermission({
              role: cb.getAttribute("data-role"),
              permission_key: cb.getAttribute("data-perm"),
              enabled: cb.checked,
            });
            this.onNotify("Ruxsat yangilandi.", "success");
            await this.load(true);
          } catch (err) {
            this.onNotify(err?.message || "Xatolik.", "error");
            cb.checked = !cb.checked;
          }
        });
      });
    }
  }

  global.BogbonAdmin.components.RolesSettingsComponent = RolesSettingsComponent;
})(window);
