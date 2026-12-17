(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.components = global.BogbonAdmin.components || {};

  const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^[+\d][\d\s()\-]{6,22}$/;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isSafeImgUrl(url) {
    if (typeof url !== "string" || !url.trim()) return false;
    const t = url.trim();
    return /^https?:\/\//i.test(t) || (t.startsWith("/") && !t.startsWith("//"));
  }

 function formatDateTime(iso) {
    if (!iso) return "Ma’lumot yo‘q";
    const lm = global.BogbonAdmin && global.BogbonAdmin.localeManager;
    if (lm && typeof lm.formatDateTime === "function") {
      const formatted = lm.formatDateTime(iso);
      if (formatted) return formatted;
    }
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "Ma’lumot yo‘q";
      return new Intl.DateTimeFormat("uz-UZ", {
        timeZone: "Asia/Tashkent",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(d);
    } catch (_) {
      return String(iso).slice(0, 16).replace("T", " ");
    }
  }

  function getRoleLabel(role) {
    const r = String(role || "").trim().toLowerCase();
    if (r === "super_admin") return "Super Admin";
    if (r === "admin") return "Administrator";
    if (r === "manager") return "Menejer";
    if (r === "warehouse") return "Ombor xodimi";
    return role || "Admin";
  }

  function getInitials(name, email) {
    const src = String(name || email || "A").trim();
    const parts = src.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return src.slice(0, 2).toUpperCase();
  }

  function evaluatePassword(pwd) {
    const s = String(pwd || "");
    if (!s) return { score: 0, label: "", cls: "" };
    let score = 0;
    if (s.length >= 8) score += 1;
    if (s.length >= 12) score += 1;
    if (/[a-zA-Z]/.test(s) && /\d/.test(s)) score += 1;
    if (/[^a-zA-Z0-9]/.test(s)) score += 1;
    if (score <= 1) return { score: 1, label: "Zaif", cls: "is-weak" };
    if (score === 2) return { score: 2, label: "O‘rtacha", cls: "is-medium" };
    return { score: Math.min(score, 4), label: "Kuchli", cls: "is-strong" };
  }

  function validateAvatarFile(file) {
    if (!file) throw new Error("Rasm tanlanmadi.");
    if (file.size > MAX_BYTES) throw new Error("Rasm hajmi 2 MB dan oshmasligi kerak.");

    const name = String(file.name || "").toLowerCase();
    const ext = name.includes(".") ? name.split(".").pop() : "";
    const mime = String(file.type || "").toLowerCase();

    if (ext === "jpg" || ext === "jpeg" || mime === "image/jpeg") {
      return { blob: file, ext: "jpg", contentType: "image/jpeg" };
    }
    if (ext === "png" || mime === "image/png") {
      return { blob: file, ext: "png", contentType: "image/png" };
    }
    if (ext === "webp" || mime === "image/webp") {
      return { blob: file, ext: "webp", contentType: "image/webp" };
    }

    throw new Error("Profil rasmi uchun faqat JPG, PNG yoki WebP formatlari ruxsat etiladi.");
  }

  class ProfileSettingsComponent {
    constructor(options = {}) {
      this.service = global.BogbonAdmin.services.settings;
      this.onDirtyChange = typeof options.onDirtyChange === "function" ? options.onDirtyChange : () => {};
      this.onNotify = typeof options.onNotify === "function" ? options.onNotify : () => {};
      this.onRenderRequest = typeof options.onRenderRequest === "function" ? options.onRenderRequest : () => {};

      this.saved = {
        id: null,
        email: "",
        pending_email: null,
        role: "admin",
        full_name: "",
        phone: "",
        job_title: "",
        bio: "",
        avatar_path: null,
        avatar_url: null,
        last_sign_in_at: null,
        created_at: null,
      };
      this.draft = this._cloneEditable(this.saved);
      this.pendingAvatar = null;
      this.avatarPreviewUrl = null;

      this.canEdit = false;
      this.source = "local";
      this.warning = null;
      this.isLoaded = false;
      this.uploadStep = null;

      this.isSavingPwd = false;
      this.pwdFeedback = null; // { type: 'success'|'error', text: '' }
      this.isSavingEmail = false;
      this.emailFeedback = null;
    }

    _cloneEditable(src) {
      return {
        full_name: String(src.full_name || ""),
        phone: String(src.phone || ""),
        job_title: String(src.job_title || ""),
        bio: String(src.bio || ""),
      };
    }

    _revokePreview() {
      if (this.avatarPreviewUrl) {
        try {
          URL.revokeObjectURL(this.avatarPreviewUrl);
        } catch (_) {}
        this.avatarPreviewUrl = null;
      }
    }

    async load() {
      const res = await this.service.loadProfile();
      if (res.data) {
        this.saved = Object.assign({}, this.saved, res.data);
        this.draft = this._cloneEditable(this.saved);
      }
      this.canEdit = Boolean(res.canEdit);
      this.source = res.source;
      this.warning = res.warning;
      this.isLoaded = true;
      this._revokePreview();
      this.pendingAvatar = null;
    }

    destroy() {
      this._revokePreview();
      this.pendingAvatar = null;
    }

    get isDirty() {
      if (this.pendingAvatar) return true;
      return (
        this.draft.full_name !== (this.saved.full_name || "") ||
        this.draft.phone !== (this.saved.phone || "") ||
        this.draft.job_title !== (this.saved.job_title || "") ||
        this.draft.bio !== (this.saved.bio || "")
      );
    }

    discard() {
      this._revokePreview();
      this.pendingAvatar = null;
      this.draft = this._cloneEditable(this.saved);
      this.uploadStep = null;
      this.onDirtyChange();
      this.onRenderRequest();
    }

    validate() {
      const fullName = String(this.draft.full_name || "").trim();
      const phone = String(this.draft.phone || "").trim();
      const jobTitle = String(this.draft.job_title || "").trim();
      const bio = String(this.draft.bio || "").trim();

      if (fullName.length < 2 || fullName.length > 120) {
        return "Ism-familiya 2 tadan 120 tagacha belgidan iborat bo‘lishi kerak.";
      }
      if (phone && !PHONE_RE.test(phone)) {
        return "Telefon raqami noto‘g‘ri formatda (masalan: +998 90 123 45 67).";
      }
      if (jobTitle.length > 100) {
        return "Lavozim 100 ta belgidan oshmasligi kerak.";
      }
      if (bio.length > 500) {
        return "Qisqa bio 500 ta belgidan oshmasligi kerak.";
      }
      return null;
    }

    async save() {
      if (!this.canEdit) {
        throw new Error("Profilni o‘zgartirish uchun tizimga kiring.");
      }
      const err = this.validate();
      if (err) throw new Error(err);

      this.uploadStep = "Tayyorlanmoqda...";
      this.onRenderRequest();

      try {
        const res = await this.service.saveProfile(
          {
            full_name: this.draft.full_name.trim(),
            phone: this.draft.phone.trim(),
            job_title: this.draft.job_title.trim(),
            bio: this.draft.bio.trim(),
          },
          this.saved,
          this.pendingAvatar,
          (stepText) => {
            this.uploadStep = stepText;
            const el = document.querySelector("[data-profile-upload-status]");
            if (el) el.textContent = stepText;
          }
        );

        this._revokePreview();
        this.pendingAvatar = null;
        if (res.data) {
          this.saved = Object.assign({}, this.saved, res.data);
          this.draft = this._cloneEditable(this.saved);
        }
        this.uploadStep = null;
        this.onDirtyChange();
        return res.message;
      } catch (e) {
        this.uploadStep = null;
        throw e;
      }
    }

    _activeAvatarSrc() {
      if (this.pendingAvatar && this.pendingAvatar.removed && !this.pendingAvatar.blob) {
        return null;
      }
      if (this.avatarPreviewUrl) return this.avatarPreviewUrl;
      return isSafeImgUrl(this.saved.avatar_url) ? this.saved.avatar_url : null;
    }

    render() {
      const disabledAttr = this.canEdit ? "" : "disabled";
      const avatarSrc = this._activeAvatarSrc();
      const initials = getInitials(this.draft.full_name || this.saved.full_name, this.saved.email);
      const roleLabel = getRoleLabel(this.saved.role);

      const noticeHtml = this.warning
        ? `<div class="stg-notice">
             <i data-lucide="info"></i>
             <span>${escapeHtml(this.warning)}</span>
           </div>`
        : "";

      const uploadStatusHtml = this.uploadStep
        ? `<div class="stg-notice is-info">
             <i data-lucide="loader-2" class="stg-spin"></i>
             <span data-profile-upload-status>${escapeHtml(this.uploadStep)}</span>
           </div>`
        : "";

      const pendingEmailHtml = this.saved.pending_email
        ? `<div class="stg-notice">
             <i data-lucide="mail-warning"></i>
             <span>
               Tasdiqlanmagan yangi email: <strong>${escapeHtml(this.saved.pending_email)}</strong>.
               Pochtangizdagi tasdiqlash havolasini bosing — shundan so‘ng tizim avtomatik yangilanadi.
             </span>
           </div>`
        : "";

      const pwdFeedbackHtml = this.pwdFeedback
        ? `<div class="stg-inline-msg is-${this.pwdFeedback.type}">
             <i data-lucide="${this.pwdFeedback.type === "error" ? "alert-circle" : "check-circle-2"}" style="width:15px;height:15px;flex-shrink:0;"></i>
             <span>${escapeHtml(this.pwdFeedback.text)}</span>
           </div>`
        : "";

      const emailFeedbackHtml = this.emailFeedback
        ? `<div class="stg-inline-msg is-${this.emailFeedback.type}">
             <i data-lucide="${this.emailFeedback.type === "error" ? "alert-circle" : "check-circle-2"}" style="width:15px;height:15px;flex-shrink:0;"></i>
             <span>${escapeHtml(this.emailFeedback.text)}</span>
           </div>`
        : "";

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">Administrator profili</h2>
            <p class="stg-panel-desc">
              Shaxsiy ma’lumotlar, profil rasmi hamda kirish paroli va email manzilini boshqaring.
            </p>
          </div>
          <span class="stg-meta-pill">${escapeHtml(roleLabel)}</span>
        </div>

        ${!this.isLoaded ? `<p class="stg-section-hint">Profil ma’lumotlari yuklanmoqda...</p>` : noticeHtml}
        ${uploadStatusHtml}

        <!-- Profil kartasi va avatar -->
        <section class="stg-section">
          <div class="stg-profile-hero">
            <div class="stg-avatar-box">
              ${
                avatarSrc
                  ? `<img src="${escapeHtml(avatarSrc)}" alt="Profil rasmi" class="stg-avatar-img" />`
                  : `<span class="stg-avatar-initials">${escapeHtml(initials)}</span>`
              }
            </div>

            <div class="stg-profile-hero-info">
              <div class="stg-profile-name-row">
                <strong class="stg-profile-name">${escapeHtml(this.draft.full_name || this.saved.email || "Administrator")}</strong>
                ${this.pendingAvatar ? `<span class="stg-meta-pill is-pending">Rasm saqlanmagan</span>` : ""}
              </div>
              <div class="stg-profile-sub">
                <span>${escapeHtml(this.saved.email || "Email ko‘rsatilmagan")}</span>
                <span class="stg-dot-sep">•</span>
                <span>Oxirgi kirish: ${escapeHtml(formatDateTime(this.saved.last_sign_in_at))}</span>
              </div>

              <div class="stg-upload-actions" style="margin-top:10px;">
                <label class="stg-btn ${this.canEdit ? "" : "is-disabled"}">
                  <i data-lucide="camera" style="width:14px;height:14px;"></i>
                  <span>${avatarSrc ? "Rasmni almashtirish" : "Rasm yuklash"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    data-profile-avatar-file
                    hidden
                    ${disabledAttr}
                  />
                </label>

                ${
                  avatarSrc && this.canEdit
                    ? `<button type="button" class="stg-btn stg-btn-danger" data-profile-avatar-remove>
                         <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                         O‘chirish
                       </button>`
                    : ""
                }
                <span class="stg-field-hint">JPG, PNG, WebP (max 2 MB)</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Asosiy profil maydonlari -->
        <section class="stg-section">
          <h3 class="stg-section-title">Asosiy ma’lumotlar</h3>
          <p class="stg-section-hint">O‘zgarishlarni kiritgach pastdagi <strong>Saqlash</strong> tugmasini bosing.</p>

          <div class="stg-form-grid">
            <label class="stg-field">
              <span class="stg-field-label">Ism-familiya <span class="stg-req">*</span></span>
              <input
                type="text"
                class="stg-input"
                maxlength="120"
                data-profile-input="full_name"
                value="${escapeHtml(this.draft.full_name)}"
                placeholder="To‘liq ism va familiya"
                ${disabledAttr}
              />
            </label>

            <label class="stg-field">
              <span class="stg-field-label">Telefon raqami</span>
              <input
                type="tel"
                class="stg-input"
                maxlength="24"
                data-profile-input="phone"
                value="${escapeHtml(this.draft.phone)}"
                placeholder="+998 90 123 45 67"
                ${disabledAttr}
              />
            </label>

            <label class="stg-field stg-col-span-2">
              <span class="stg-field-label">Lavozim</span>
              <input
                type="text"
                class="stg-input"
                maxlength="100"
                data-profile-input="job_title"
                value="${escapeHtml(this.draft.job_title)}"
                placeholder="Masalan: Bosh administrator / Agronom"
                ${disabledAttr}
              />
            </label>

            <label class="stg-field stg-col-span-2">
              <span class="stg-field-label">Qisqa bio</span>
              <textarea
                class="stg-textarea"
                rows="3"
                maxlength="500"
                data-profile-input="bio"
                placeholder="O‘zingiz haqingizda qisqa ma’lumot..."
                ${disabledAttr}
              >${escapeHtml(this.draft.bio)}</textarea>
            </label>
          </div>
        </section>

        <!-- Parolni o'zgartirish -->
        <section class="stg-section">
          <div class="stg-subcard">
            <div class="stg-subcard-head">
              <div>
                <h3 class="stg-section-title" style="display:flex;align-items:center;gap:7px;">
                  <i data-lucide="key-round" style="width:16px;height:16px;color:var(--fg-brand);"></i>
                  Parolni o‘zgartirish
                </h3>
                <p class="stg-section-hint" style="margin-bottom:0;">
                  Xavfsizlik uchun avval joriy parol tekshiriladi. Yangi parol kamida 8 ta belgi (harf + raqam) bo‘lsin.
                </p>
              </div>
            </div>

            ${pwdFeedbackHtml}

            <form data-profile-pwd-form class="stg-form-grid" novalidate>
              <label class="stg-field stg-col-span-2">
                <span class="stg-field-label">Joriy parol</span>
                <div class="stg-pwd-wrap">
                  <input
                    type="password"
                    class="stg-input"
                    name="current_password"
                    autocomplete="current-password"
                    placeholder="Hozirgi parolingiz"
                    ${disabledAttr}
                  />
                  <button type="button" class="stg-pwd-toggle" data-toggle-pwd aria-label="Parolni ko‘rsatish">
                    <i data-lucide="eye" style="width:16px;height:16px;"></i>
                  </button>
                </div>
              </label>

              <label class="stg-field">
                <span class="stg-field-label">Yangi parol</span>
                <div class="stg-pwd-wrap">
                  <input
                    type="password"
                    class="stg-input"
                    name="new_password"
                    autocomplete="new-password"
                    placeholder="Kamida 8 ta belgi"
                    ${disabledAttr}
                  />
                  <button type="button" class="stg-pwd-toggle" data-toggle-pwd aria-label="Parolni ko‘rsatish">
                    <i data-lucide="eye" style="width:16px;height:16px;"></i>
                  </button>
                </div>
                <div class="stg-strength-row" data-pwd-strength>
                  <div class="stg-strength-bar"><span></span></div>
                  <span class="stg-strength-label"></span>
                </div>
              </label>

              <label class="stg-field">
                <span class="stg-field-label">Yangi parolni tasdiqlang</span>
                <div class="stg-pwd-wrap">
                  <input
                    type="password"
                    class="stg-input"
                    name="confirm_password"
                    autocomplete="new-password"
                    placeholder="Yangi parolni qayta kiriting"
                    ${disabledAttr}
                  />
                  <button type="button" class="stg-pwd-toggle" data-toggle-pwd aria-label="Parolni ko‘rsatish">
                    <i data-lucide="eye" style="width:16px;height:16px;"></i>
                  </button>
                </div>
              </label>

              <div class="stg-col-span-2 stg-subcard-actions">
                <button type="submit" class="stg-btn stg-btn-primary" ${!this.canEdit || this.isSavingPwd ? "disabled" : ""}>
                  <i data-lucide="${this.isSavingPwd ? "loader-2" : "shield-check"}" class="${this.isSavingPwd ? "stg-spin" : ""}" style="width:15px;height:15px;"></i>
                  ${this.isSavingPwd ? "Yangilanmoqda..." : "Parolni yangilash"}
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- Emailni o'zgartirish -->
        <section class="stg-section">
          <div class="stg-subcard">
            <div class="stg-subcard-head">
              <div>
                <h3 class="stg-section-title" style="display:flex;align-items:center;gap:7px;">
                  <i data-lucide="mail" style="width:16px;height:16px;color:var(--fg-brand);"></i>
                  Email manzilini o‘zgartirish
                </h3>
                <p class="stg-section-hint" style="margin-bottom:0;">
                  Joriy email: <strong>${escapeHtml(this.saved.email || "—")}</strong>. Yangi emailga tasdiqlash havolasi yuboriladi.
                </p>
              </div>
            </div>

            ${pendingEmailHtml}
            ${emailFeedbackHtml}

            <form data-profile-email-form class="stg-form-grid" novalidate>
              <label class="stg-field">
                <span class="stg-field-label">Yangi email</span>
                <input
                  type="email"
                  class="stg-input"
                  name="new_email"
                  autocomplete="email"
                  placeholder="yangi-email@misol.uz"
                  ${disabledAttr}
                />
              </label>

              <label class="stg-field">
                <span class="stg-field-label">Joriy parol (tasdiqlash uchun)</span>
                <div class="stg-pwd-wrap">
                  <input
                    type="password"
                    class="stg-input"
                    name="current_password"
                    autocomplete="current-password"
                    placeholder="Hozirgi parolingiz"
                    ${disabledAttr}
                  />
                  <button type="button" class="stg-pwd-toggle" data-toggle-pwd aria-label="Parolni ko‘rsatish">
                    <i data-lucide="eye" style="width:16px;height:16px;"></i>
                  </button>
                </div>
              </label>

              <div class="stg-col-span-2 stg-subcard-actions">
                <button type="submit" class="stg-btn" ${!this.canEdit || this.isSavingEmail ? "disabled" : ""}>
                  <i data-lucide="${this.isSavingEmail ? "loader-2" : "send"}" class="${this.isSavingEmail ? "stg-spin" : ""}" style="width:15px;height:15px;"></i>
                  ${this.isSavingEmail ? "Yuborilmoqda..." : "Tasdiqlash xatini yuborish"}
                </button>
              </div>
            </form>
          </div>
        </section>
      `;
    }

    bindEvents(root) {
      if (!root) return;

      // Asosiy matn maydonlari (fokus yo'qolmaydi)
      root.querySelectorAll("[data-profile-input]").forEach((el) => {
        el.addEventListener("input", () => {
          const key = el.getAttribute("data-profile-input");
          this.draft[key] = el.value;
          if (key === "full_name") {
            const nameEl = root.querySelector(".stg-profile-name");
            if (nameEl) nameEl.textContent = el.value.trim() || this.saved.email || "Administrator";
          }
          this.onDirtyChange();
        });
      });

      // Avatar tanlash (validatsiya + lokal preview)
      const fileInput = root.querySelector("[data-profile-avatar-file]");
      if (fileInput) {
        fileInput.addEventListener("change", () => {
          const file = fileInput.files && fileInput.files[0];
          fileInput.value = "";
          if (!file || !this.canEdit) return;
          try {
            const prepared = validateAvatarFile(file);
            this._revokePreview();
            this.avatarPreviewUrl = URL.createObjectURL(prepared.blob);
            this.pendingAvatar = {
              blob: prepared.blob,
              ext: prepared.ext,
              contentType: prepared.contentType,
              removed: false,
            };
            this.onNotify("Rasm oldindan ko‘rishga qo‘yildi. Saqlash tugmasini bosing.", "success");
            this.onDirtyChange();
            this.onRenderRequest();
          } catch (err) {
            this.onNotify(err.message || "Rasmni o‘qib bo‘lmadi.", "error");
          }
        });
      }

      // Avatarni o'chirish belgisi
      const removeBtn = root.querySelector("[data-profile-avatar-remove]");
      if (removeBtn) {
        removeBtn.addEventListener("click", () => {
          if (!this.canEdit) return;
          this._revokePreview();
          this.pendingAvatar = this.saved.avatar_path ? { blob: null, removed: true } : null;
          this.onDirtyChange();
          this.onRenderRequest();
        });
      }

      // Parolni ko'rsatish / yashirish
      root.querySelectorAll("[data-toggle-pwd]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = btn.parentElement && btn.parentElement.querySelector("input");
          if (!input) return;
          const show = input.type === "password";
          input.type = show ? "text" : "password";
          btn.innerHTML = `<i data-lucide="${show ? "eye-off" : "eye"}" style="width:16px;height:16px;"></i>`;
          if (global.lucide && typeof global.lucide.createIcons === "function") {
            global.lucide.createIcons({ root: btn });
          }
        });
      });

      // Parol kuchi indikatori
      const pwdForm = root.querySelector("[data-profile-pwd-form]");
      if (pwdForm) {
        const newPwdInput = pwdForm.querySelector('input[name="new_password"]');
        const strengthWrap = pwdForm.querySelector("[data-pwd-strength]");
        if (newPwdInput && strengthWrap) {
          newPwdInput.addEventListener("input", () => {
            const info = evaluatePassword(newPwdInput.value);
            strengthWrap.className = `stg-strength-row ${info.cls}`;
            const bar = strengthWrap.querySelector(".stg-strength-bar span");
            const label = strengthWrap.querySelector(".stg-strength-label");
            if (bar) bar.style.width = info.score ? `${info.score * 25}%` : "0%";
            if (label) label.textContent = info.label;
          });
        }

        pwdForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          if (!this.canEdit || this.isSavingPwd) return;

          const cur = pwdForm.querySelector('input[name="current_password"]').value;
          const next = pwdForm.querySelector('input[name="new_password"]').value;
          const conf = pwdForm.querySelector('input[name="confirm_password"]').value;

          if (!cur) {
            this.pwdFeedback = { type: "error", text: "Joriy parolni kiriting." };
            this.onRenderRequest();
            return;
          }
          if (next.length < 8 || !/[a-zA-Z]/.test(next) || !/\d/.test(next)) {
            this.pwdFeedback = {
              type: "error",
              text: "Yangi parol kamida 8 ta belgi (harf va raqam) bo‘lishi kerak.",
            };
            this.onRenderRequest();
            return;
          }
          if (next !== conf) {
            this.pwdFeedback = {
              type: "error",
              text: "Yangi parol va tasdiqlash paroli mos kelmadi.",
            };
            this.onRenderRequest();
            return;
          }

          this.isSavingPwd = true;
          this.pwdFeedback = null;
          this.onRenderRequest();

          try {
            const res = await this.service.changePassword(cur, next, conf);
            this.pwdFeedback = { type: "success", text: res.message };
            this.onNotify(res.message, "success");
          } catch (err) {
            this.pwdFeedback = { type: "error", text: err.message || "Parolni yangilab bo‘lmadi." };
            this.onNotify(this.pwdFeedback.text, "error");
          } finally {
            this.isSavingPwd = false;
            this.onRenderRequest();
          }
        });
      }

      // Email o'zgartirish formasi
      const emailForm = root.querySelector("[data-profile-email-form]");
      if (emailForm) {
        emailForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          if (!this.canEdit || this.isSavingEmail) return;

          const newEmail = emailForm.querySelector('input[name="new_email"]').value.trim().toLowerCase();
          const curPwd = emailForm.querySelector('input[name="current_password"]').value;

          if (!EMAIL_RE.test(newEmail)) {
            this.emailFeedback = { type: "error", text: "Yangi email manzili noto‘g‘ri formatda." };
            this.onRenderRequest();
            return;
          }
          if (!curPwd) {
            this.emailFeedback = { type: "error", text: "Tasdiqlash uchun joriy parolni kiriting." };
            this.onRenderRequest();
            return;
          }

          this.isSavingEmail = true;
          this.emailFeedback = null;
          this.onRenderRequest();

          try {
            const res = await this.service.changeEmail(curPwd, newEmail);
            this.saved.pending_email = res.pending_email;
            this.emailFeedback = { type: "success", text: res.message };
            this.onNotify(res.message, "success");
          } catch (err) {
            this.emailFeedback = { type: "error", text: err.message || "Email so‘rovi yuborilmadi." };
            this.onNotify(this.emailFeedback.text, "error");
          } finally {
            this.isSavingEmail = false;
            this.onRenderRequest();
          }
        });
      }
    }
  }

  global.BogbonAdmin.components.ProfileSettingsComponent = ProfileSettingsComponent;
})(window);
