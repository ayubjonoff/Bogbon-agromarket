(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.components = global.BogbonAdmin.components || {};

  const I18N = {
    uz: {
      title: "Xavfsizlik",
      desc: "Parol, ikki bosqichli autentifikatsiya (2FA), faol sessiyalar va kirish tarixi.",
      pill_secure: "Himoyalangan (2FA)",
      pill_basic: "2FA o‘chirilgan",
      refresh: "Yangilash",
      loading: "Xavfsizlik ma’lumotlari yuklanmoqda...",
      kpi_mfa: "2FA (TOTP) holati",
      kpi_mfa_on: "Yoqilgan",
      kpi_mfa_off: "O‘chirilgan",
      kpi_session: "Joriy sessiya darajasi",
      kpi_sessions: "Faol sessiyalar",
      kpi_last_login: "Oxirgi kirish",
      migration_note:
        "Faol qurilmalar ro‘yxati, bitta sessiyani tugatish va to‘liq kirish tarixini ko‘rish uchun supabase/migrations/20261217_admin_security_stage7.sql faylini Supabase SQL Editor’da bir marta ishga tushiring.",
      pw_title: "Parolni almashtirish",
      pw_hint: "Kamida 8 ta belgi: katta-kichik harf, raqam va maxsus belgi tavsiya etiladi.",
      pw_current: "Joriy parol",
      pw_new: "Yangi parol",
      pw_confirm: "Yangi parolni tasdiqlash",
      pw_mfa_code: "6 xonali Authenticator kodi (2FA yoqilgan bo‘lsa)",
      pw_btn: "Parolni yangilash",
      pw_saving: "Yangilanmoqda...",
      pw_mismatch: "Yangi parol va tasdiqlash mos kelmadi.",
      pw_short: "Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.",
      str_0: "Parol kiritilmagan",
      str_1: "Kuchsiz",
      str_2: "O‘rtacha",
      str_3: "Yaxshi",
      str_4: "Juda kuchli",
      mfa_title: "Ikki bosqichli autentifikatsiya (2FA / TOTP)",
      mfa_hint: "Google Authenticator, Authy yoki 1Password ilovasi orqali kirishni himoyalang.",
      mfa_enable: "2FA ni yoqish",
      mfa_enrolling: "Tayyorlanmoqda...",
      mfa_scan: "QR-kodni Authenticator ilovasida skanerlang yoki maxfiy kalitni qo‘lda kiriting:",
      mfa_secret: "Maxfiy kalit",
      mfa_copy: "Nusxalash",
      mfa_copied: "Maxfiy kalit nusxalandi.",
      mfa_code_label: "Ilovadagi 6 xonali tasdiqlash kodi",
      mfa_verify_btn: "Tasdiqlash va yoqish",
      mfa_cancel: "Bekor qilish",
      mfa_disable: "2FA ni o‘chirish",
      mfa_disable_hint: "O‘chirish uchun ilovadagi joriy 6 xonali kodni kiriting:",
      mfa_disable_confirm: "Tasdiqlab o‘chirish",
      mfa_active_badge: "Faol (TOTP)",
      sess_title: "Faol sessiyalar",
      sess_hint: "Hisobingiz ochiq turgan brauzer va qurilmalar ro‘yxati.",
      sess_revoke_others: "Boshqa barcha sessiyalarni tugatish",
      sess_current: "Joriy sessiya",
      sess_revoke: "Tugatish",
      sess_empty: "Faol sessiyalar topilmadi.",
      hist_title: "Kirish va xavfsizlik tarixi",
      hist_hint: "Oxirgi kirishlar, parol/2FA o‘zgarishlari va sessiya hodisalari.",
      hist_empty: "Hozircha yozuvlar yo‘q.",
      flt_all: "Barchasi",
      flt_auth: "Kirish / chiqish",
      flt_sec: "Parol va 2FA",
      flt_sess: "Sessiyalar",
      modal_cancel: "Bekor qilish",
      modal_confirm: "Tasdiqlash",
      modal_revoke_title: "Sessiyani tugatasizmi?",
      modal_revoke_text: "Tanlangan qurilma tizimdan chiqariladi va qayta kirishi kerak bo‘ladi.",
      modal_others_title: "Boshqa barcha sessiyalarni tugatasizmi?",
      modal_others_text: "Joriy brauzerdan tashqari barcha qurilmalardagi admin sessiyalari yopiladi.",
      need_login: "Xavfsizlik bo‘limidan foydalanish uchun admin hisobingizga kiring.",
    },
    ru: {
      title: "Безопасность",
      desc: "Пароль, двухфакторная аутентификация (2FA), активные сессии и история входов.",
      pill_secure: "Защищён (2FA)",
      pill_basic: "2FA выключена",
      refresh: "Обновить",
      loading: "Загрузка параметров безопасности...",
      kpi_mfa: "Статус 2FA (TOTP)",
      kpi_mfa_on: "Включена",
      kpi_mfa_off: "Выключена",
      kpi_session: "Уровень сессии",
      kpi_sessions: "Активные сессии",
      kpi_last_login: "Последний вход",
      migration_note:
        "Для списка активных устройств, завершения отдельной сессии и полной истории входов выполните файл supabase/migrations/20261217_admin_security_stage7.sql в Supabase SQL Editor.",
      pw_title: "Смена пароля",
      pw_hint: "Минимум 8 символов: рекомендуются заглавные/строчные буквы, цифры и спецсимволы.",
      pw_current: "Текущий пароль",
      pw_new: "Новый пароль",
      pw_confirm: "Подтвердите новый пароль",
      pw_mfa_code: "6-значный код Authenticator (если 2FA включена)",
      pw_btn: "Обновить пароль",
      pw_saving: "Обновление...",
      pw_mismatch: "Новый пароль и подтверждение не совпадают.",
      pw_short: "Новый пароль должен быть не менее 8 символов.",
      str_0: "Не введён",
      str_1: "Слабый",
      str_2: "Средний",
      str_3: "Хороший",
      str_4: "Очень сильный",
      mfa_title: "Двухфакторная аутентификация (2FA / TOTP)",
      mfa_hint: "Защитите вход с помощью Google Authenticator, Authy или 1Password.",
      mfa_enable: "Включить 2FA",
      mfa_enrolling: "Подготовка...",
      mfa_scan: "Отсканируйте QR-код в приложении Authenticator или введите ключ вручную:",
      mfa_secret: "Секретный ключ",
      mfa_copy: "Копировать",
      mfa_copied: "Секретный ключ скопирован.",
      mfa_code_label: "6-значный код подтверждения",
      mfa_verify_btn: "Подтвердить и включить",
      mfa_cancel: "Отмена",
      mfa_disable: "Отключить 2FA",
      mfa_disable_hint: "Для отключения введите текущий 6-значный код:",
      mfa_disable_confirm: "Подтвердить отключение",
      mfa_active_badge: "Активен (TOTP)",
      sess_title: "Активные сессии",
      sess_hint: "Устройства и браузеры с открытой сессией.",
      sess_revoke_others: "Завершить все остальные",
      sess_current: "Текущая сессия",
      sess_revoke: "Завершить",
      sess_empty: "Активные сессии не найдены.",
      hist_title: "История входов и безопасности",
      hist_hint: "Последние входы, изменения пароля/2FA и действия с сессиями.",
      hist_empty: "Записей пока нет.",
      flt_all: "Все",
      flt_auth: "Вход / выход",
      flt_sec: "Пароль и 2FA",
      flt_sess: "Сессии",
      modal_cancel: "Отмена",
      modal_confirm: "Подтвердить",
      modal_revoke_title: "Завершить сессию?",
      modal_revoke_text: "Выбранное устройство будет разлогинено.",
      modal_others_title: "Завершить все остальные сессии?",
      modal_others_text: "Все устройства, кроме текущего браузера, будут отключены.",
      need_login: "Войдите в аккаунт администратора для доступа к безопасности.",
    },
    en: {
      title: "Security",
      desc: "Password, two-factor authentication (2FA), active sessions, and login history.",
      pill_secure: "Protected (2FA)",
      pill_basic: "2FA disabled",
      refresh: "Refresh",
      loading: "Loading security overview...",
      kpi_mfa: "2FA (TOTP) status",
      kpi_mfa_on: "Enabled",
      kpi_mfa_off: "Disabled",
      kpi_session: "Session assurance",
      kpi_sessions: "Active sessions",
      kpi_last_login: "Last sign-in",
      migration_note:
        "Run supabase/migrations/20261217_admin_security_stage7.sql in Supabase SQL Editor once to enable active device listing, single-session revocation, and full login history.",
      pw_title: "Change password",
      pw_hint: "Minimum 8 characters: uppercase, lowercase, numbers, and symbols recommended.",
      pw_current: "Current password",
      pw_new: "New password",
      pw_confirm: "Confirm new password",
      pw_mfa_code: "6-digit Authenticator code (if 2FA enabled)",
      pw_btn: "Update password",
      pw_saving: "Updating...",
      pw_mismatch: "New password and confirmation do not match.",
      pw_short: "Password must be at least 8 characters.",
      str_0: "Empty",
      str_1: "Weak",
      str_2: "Fair",
      str_3: "Good",
      str_4: "Very strong",
      mfa_title: "Two-factor authentication (2FA / TOTP)",
      mfa_hint: "Protect sign-ins with Google Authenticator, Authy, or 1Password.",
      mfa_enable: "Enable 2FA",
      mfa_enrolling: "Preparing...",
      mfa_scan: "Scan the QR code with your Authenticator app or enter the secret manually:",
      mfa_secret: "Secret key",
      mfa_copy: "Copy",
      mfa_copied: "Secret copied to clipboard.",
      mfa_code_label: "6-digit verification code",
      mfa_verify_btn: "Verify & enable",
      mfa_cancel: "Cancel",
      mfa_disable: "Disable 2FA",
      mfa_disable_hint: "Enter your current 6-digit Authenticator code to disable:",
      mfa_disable_confirm: "Confirm disable",
      mfa_active_badge: "Active (TOTP)",
      sess_title: "Active sessions",
      sess_hint: "Browsers and devices currently signed into your account.",
      sess_revoke_others: "Sign out other devices",
      sess_current: "Current session",
      sess_revoke: "Revoke",
      sess_empty: "No active sessions found.",
      hist_title: "Login & security history",
      hist_hint: "Recent sign-ins, password/2FA changes, and session actions.",
      hist_empty: "No events recorded yet.",
      flt_all: "All",
      flt_auth: "Sign-in / out",
      flt_sec: "Password & 2FA",
      flt_sess: "Sessions",
      modal_cancel: "Cancel",
      modal_confirm: "Confirm",
      modal_revoke_title: "Revoke this session?",
      modal_revoke_text: "The selected device will be signed out and must sign in again.",
      modal_others_title: "Sign out all other sessions?",
      modal_others_text: "Every active session except this browser will be terminated.",
      need_login: "Sign in as an administrator to manage security settings.",
    },
  };

  const EVENT_LABELS = {
    uz: {
      login: "Tizimga kirish",
      logout: "Tizimdan chiqish",
      token_revoked: "Token bekor qilindi",
      user_updated_password: "Parol yangilandi (Auth)",
      password_changed: "Parol o‘zgartirildi",
      password_change_failed: "Parol almashtirish muvaffaqiyatsiz",
      mfa_enroll_started: "2FA sozlash boshlandi",
      mfa_verify_failed: "2FA kodi xato kiritildi",
      mfa_enabled: "2FA yoqildi",
      mfa_disabled: "2FA o‘chirildi",
      session_revoked: "Sessiya tugatildi",
      other_sessions_revoked: "Boshqa sessiyalar tugatildi",
    },
    ru: {
      login: "Вход в систему",
      logout: "Выход из системы",
      token_revoked: "Токен отозван",
      user_updated_password: "Пароль обновлён (Auth)",
      password_changed: "Пароль изменён",
      password_change_failed: "Ошибка смены пароля",
      mfa_enroll_started: "Начата настройка 2FA",
      mfa_verify_failed: "Неверный код 2FA",
      mfa_enabled: "2FA включена",
      mfa_disabled: "2FA отключена",
      session_revoked: "Сессия завершена",
      other_sessions_revoked: "Остальные сессии завершены",
    },
    en: {
      login: "Sign in",
      logout: "Sign out",
      token_revoked: "Token revoked",
      user_updated_password: "Password updated (Auth)",
      password_changed: "Password changed",
      password_change_failed: "Password change failed",
      mfa_enroll_started: "2FA setup started",
      mfa_verify_failed: "Invalid 2FA code",
      mfa_enabled: "2FA enabled",
      mfa_disabled: "2FA disabled",
      session_revoked: "Session revoked",
      other_sessions_revoked: "Other sessions revoked",
    },
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseDevice(ua) {
    const s = String(ua || "");
    if (!s) return { browser: "Brauzer", os: "Noma’lum qurilma", icon: "monitor" };

    let browser = "Brauzer";
    if (/YaBrowser/i.test(s)) browser = "Yandex Browser";
    else if (/Edg\//i.test(s)) browser = "Edge";
    else if (/OPR\/|Opera/i.test(s)) browser = "Opera";
    else if (/Firefox\//i.test(s)) browser = "Firefox";
    else if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) browser = "Chrome";
    else if (/Safari\//i.test(s)) browser = "Safari";

    let os = "Desktop";
    let icon = "monitor";
    if (/iPhone|iPad/i.test(s)) {
      os = /iPad/i.test(s) ? "iPad" : "iPhone";
      icon = "smartphone";
    } else if (/Android/i.test(s)) {
      os = "Android";
      icon = "smartphone";
    } else if (/Windows/i.test(s)) {
      os = "Windows";
    } else if (/Mac OS X|Macintosh/i.test(s)) {
      os = "macOS";
    } else if (/Linux/i.test(s)) {
      os = "Linux";
    }
    return { browser, os, icon };
  }

  function passwordStrength(pw) {
    const s = String(pw || "");
    if (!s) return 0;
    let score = 0;
    if (s.length >= 8) score++;
    if (/[a-z]/.test(s) && /[A-Z]/.test(s)) score++;
    if (/\d/.test(s)) score++;
    if (/[^A-Za-z0-9]/.test(s) || s.length >= 12) score++;
    return Math.min(4, Math.max(1, score));
  }

  class SecuritySettingsComponent {
    constructor(options = {}) {
      this.service = global.BogbonAdmin.services && global.BogbonAdmin.services.settings;
      this.lm = global.BogbonAdmin.localeManager;
      this.onNotify = typeof options.onNotify === "function" ? options.onNotify : () => {};
      this.onRenderRequest = typeof options.onRenderRequest === "function" ? options.onRenderRequest : () => {};

      this.isLoaded = false;
      this.isLoading = false;
      this.loadError = null;
      this.data = null;

      this.pwDraft = { current: "", next: "", confirm: "", mfaCode: "" };
      this.pwBusy = false;
      this.pwError = null;
      this.pwShowMfa = false;
      this.showPwFields = { current: false, next: false, confirm: false };

      this.mfaBusy = false;
      this.mfaEnroll = null;
      this.mfaCode = "";
      this.mfaError = null;
      this.disableFactorId = null;
      this.disableCode = "";

      this.historyFilter = "all";
      this.confirmAction = null; // { type: "session" | "others", sessionId?: string }
      this.actionBusy = false;
    }

    get isDirty() {
      return false; // Xavfsizlik bo'limidagi har bir amal o'z tugmasi bilan darhol bajariladi
    }

    _lang() {
      return this.lm ? this.lm.readLocal().locale : "uz";
    }

    _t(key) {
      const lang = this._lang();
      return (I18N[lang] && I18N[lang][key]) || I18N.uz[key] || key;
    }

    _eventLabel(type) {
      const lang = this._lang();
      return (EVENT_LABELS[lang] && EVENT_LABELS[lang][type]) || EVENT_LABELS.uz[type] || type;
    }

    _formatDt(iso) {
      if (!iso) return "—";
      if (this.lm && typeof this.lm.formatDateTime === "function") {
        const res = this.lm.formatDateTime(iso);
        if (res) return res;
      }
      return String(iso).slice(0, 16).replace("T", " ");
    }

    async ensureLoaded() {
      if (this.isLoaded || this.isLoading) return;
      await this.load();
    }

    async load(forceRender = true) {
      if (!this.service || typeof this.service.loadSecurityOverview !== "function") {
        this.loadError = this._t("need_login");
        this.isLoaded = true;
        if (forceRender) this.onRenderRequest();
        return;
      }

      this.isLoading = true;
      this.loadError = null;
      if (forceRender) this.onRenderRequest();

      try {
        this.data = await this.service.loadSecurityOverview();
        this.isLoaded = true;
      } catch (err) {
        this.loadError = (err && err.message) || this._t("need_login");
        this.isLoaded = true;
      } finally {
        this.isLoading = false;
        if (forceRender) this.onRenderRequest();
      }
    }

    destroy() {}

    _filteredHistory() {
      const list = (this.data && Array.isArray(this.data.history)) ? this.data.history : [];
      if (this.historyFilter === "all") return list;
      if (this.historyFilter === "auth") {
        return list.filter((e) => ["login", "logout", "token_revoked"].includes(e.event_type));
      }
      if (this.historyFilter === "sec") {
        return list.filter((e) =>
          String(e.event_type || "").includes("password") || String(e.event_type || "").includes("mfa")
        );
      }
      if (this.historyFilter === "sess") {
        return list.filter((e) => String(e.event_type || "").includes("session"));
      }
      return list;
    }

    _renderPasswordSection() {
      const score = passwordStrength(this.pwDraft.next);
      const showMfaInput = this.pwShowMfa || Boolean(this.data && this.data.mfa_enabled);
      const eyeIcon = (open) => (open ? "eye-off" : "eye");

      return `
        <section class="stg-section">
          <h3 class="stg-section-title">${escapeHtml(this._t("pw_title"))}</h3>
          <p class="stg-section-hint">${escapeHtml(this._t("pw_hint"))}</p>

          <form class="stg-sec-form" data-sec-pw-form autocomplete="off">
            <div class="stg-sec-field">
              <label for="secPwCurrent">${escapeHtml(this._t("pw_current"))}</label>
              <div class="stg-sec-pw-wrap">
                <input
                  id="secPwCurrent"
                  type="${this.showPwFields.current ? "text" : "password"}"
                  class="stg-sec-input"
                  data-sec-pw="current"
                  value="${escapeHtml(this.pwDraft.current)}"
                  autocomplete="current-password"
                  required
                />
                <button type="button" class="stg-sec-eye" data-sec-toggle-pw="current" aria-label="Ko‘rsatish">
                  <i data-lucide="${eyeIcon(this.showPwFields.current)}" style="width:16px;height:16px;"></i>
                </button>
              </div>
            </div>

            <div class="stg-sec-grid-2">
              <div class="stg-sec-field">
                <label for="secPwNew">${escapeHtml(this._t("pw_new"))}</label>
                <div class="stg-sec-pw-wrap">
                  <input
                    id="secPwNew"
                    type="${this.showPwFields.next ? "text" : "password"}"
                    class="stg-sec-input"
                    data-sec-pw="next"
                    value="${escapeHtml(this.pwDraft.next)}"
                    autocomplete="new-password"
                    minlength="8"
                    required
                  />
                  <button type="button" class="stg-sec-eye" data-sec-toggle-pw="next" aria-label="Ko‘rsatish">
                    <i data-lucide="${eyeIcon(this.showPwFields.next)}" style="width:16px;height:16px;"></i>
                  </button>
                </div>
                <div class="stg-sec-strength" data-sec-strength-wrap>
                  <div class="stg-sec-bars">
                    ${[1, 2, 3, 4]
                      .map((n) => `<span class="stg-sec-bar ${score >= n ? `is-lvl-${score}` : ""}"></span>`)
                      .join("")}
                  </div>
                  <span data-sec-strength-label>${escapeHtml(this._t(`str_${score}`))}</span>
                </div>
              </div>

              <div class="stg-sec-field">
                <label for="secPwConfirm">${escapeHtml(this._t("pw_confirm"))}</label>
                <div class="stg-sec-pw-wrap">
                  <input
                    id="secPwConfirm"
                    type="${this.showPwFields.confirm ? "text" : "password"}"
                    class="stg-sec-input"
                    data-sec-pw="confirm"
                    value="${escapeHtml(this.pwDraft.confirm)}"
                    autocomplete="new-password"
                    minlength="8"
                    required
                  />
                  <button type="button" class="stg-sec-eye" data-sec-toggle-pw="confirm" aria-label="Ko‘rsatish">
                    <i data-lucide="${eyeIcon(this.showPwFields.confirm)}" style="width:16px;height:16px;"></i>
                  </button>
                </div>
              </div>
            </div>

            ${
              showMfaInput
                ? `<div class="stg-sec-field" style="max-width:280px;">
                     <label for="secPwMfa">${escapeHtml(this._t("pw_mfa_code"))}</label>
                     <input
                       id="secPwMfa"
                       type="text"
                       inputmode="numeric"
                       maxlength="6"
                       pattern="\\d{6}"
                       placeholder="123456"
                       class="stg-sec-input stg-sec-otp"
                       data-sec-pw="mfaCode"
                       value="${escapeHtml(this.pwDraft.mfaCode)}"
                     />
                   </div>`
                : ""
            }

            ${
              this.pwError
                ? `<div class="stg-notice is-error"><i data-lucide="alert-circle"></i><span>${escapeHtml(this.pwError)}</span></div>`
                : ""
            }

            <div>
              <button type="submit" class="stg-btn stg-btn-primary" ${this.pwBusy ? "disabled" : ""}>
                <i data-lucide="${this.pwBusy ? "loader-2" : "key-round"}" class="${this.pwBusy ? "stg-spin" : ""}" style="width:15px;height:15px;"></i>
                ${escapeHtml(this.pwBusy ? this._t("pw_saving") : this._t("pw_btn"))}
              </button>
            </div>
          </form>
        </section>
      `;
    }

    _renderMfaSection() {
      const factors = (this.data && Array.isArray(this.data.factors)) ? this.data.factors : [];
      const verifiedFactors = factors.filter((f) => f.factor_type === "totp" && f.status === "verified");

      let bodyHtml = "";

      if (this.mfaEnroll) {
        bodyHtml = `
          <div class="stg-sec-enroll-card">
            <div class="stg-sec-qr-box">
              ${
                this.mfaEnroll.qr_data_url
                  ? `<img src="${escapeHtml(this.mfaEnroll.qr_data_url)}" alt="2FA QR code" />`
                  : `<span class="stg-section-hint">QR yuklanmadi</span>`
              }
            </div>
            <div class="stg-sec-enroll-info">
              <p class="stg-sec-text">${escapeHtml(this._t("mfa_scan"))}</p>
              <div class="stg-sec-secret-row">
                <div>
                  <span class="stg-sec-mini-label">${escapeHtml(this._t("mfa_secret"))}</span>
                  <code class="stg-sec-secret">${escapeHtml(this.mfaEnroll.secret || "—")}</code>
                </div>
                <button type="button" class="stg-btn" data-sec-copy-secret>
                  <i data-lucide="copy" style="width:14px;height:14px;"></i>
                  ${escapeHtml(this._t("mfa_copy"))}
                </button>
              </div>
              <form class="stg-sec-otp-form" data-sec-mfa-verify-form>
                <label for="secMfaCode">${escapeHtml(this._t("mfa_code_label"))}</label>
                <div class="stg-sec-otp-row">
                  <input
                    id="secMfaCode"
                    type="text"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    maxlength="6"
                    placeholder="000000"
                    class="stg-sec-input stg-sec-otp"
                    data-sec-mfa-code
                    value="${escapeHtml(this.mfaCode)}"
                    required
                  />
                  <button type="submit" class="stg-btn stg-btn-primary" ${this.mfaBusy ? "disabled" : ""}>
                    ${escapeHtml(this._t("mfa_verify_btn"))}
                  </button>
                  <button type="button" class="stg-btn" data-sec-mfa-cancel ${this.mfaBusy ? "disabled" : ""}>
                    ${escapeHtml(this._t("mfa_cancel"))}
                  </button>
                </div>
              </form>
              ${
                this.mfaError
                  ? `<div class="stg-notice is-error" style="margin-top:10px;"><i data-lucide="alert-circle"></i><span>${escapeHtml(this.mfaError)}</span></div>`
                  : ""
              }
            </div>
          </div>
        `;
      } else if (verifiedFactors.length) {
        bodyHtml = verifiedFactors
          .map((f) => {
            const isDisabling = this.disableFactorId === f.id;
            return `
              <div class="stg-sec-factor-card">
                <div class="stg-sec-factor-top">
                  <div class="stg-sec-factor-left">
                    <span class="stg-sec-badge-icon is-ok">
                      <i data-lucide="shield-check" style="width:18px;height:18px;"></i>
                    </span>
                    <div>
                      <div class="stg-sec-factor-name">
                        ${escapeHtml(f.friendly_name)}
                        <span class="stg-sec-status is-ok">${escapeHtml(this._t("mfa_active_badge"))}</span>
                      </div>
                      <div class="stg-option-desc">${escapeHtml(this._formatDt(f.created_at))}</div>
                    </div>
                  </div>
                  ${
                    !isDisabling
                      ? `<button type="button" class="stg-btn stg-btn-danger" data-sec-mfa-disable-open="${escapeHtml(f.id)}">
                           ${escapeHtml(this._t("mfa_disable"))}
                         </button>`
                      : ""
                  }
                </div>
                ${
                  isDisabling
                    ? `<form class="stg-sec-disable-box" data-sec-mfa-disable-form="${escapeHtml(f.id)}">
                         <p class="stg-sec-text" style="margin:0 0 8px;">${escapeHtml(this._t("mfa_disable_hint"))}</p>
                         <div class="stg-sec-otp-row">
                           <input
                             type="text"
                             inputmode="numeric"
                             maxlength="6"
                             placeholder="000000"
                             class="stg-sec-input stg-sec-otp"
                             data-sec-disable-code
                             value="${escapeHtml(this.disableCode)}"
                             required
                           />
                           <button type="submit" class="stg-btn stg-btn-danger" ${this.mfaBusy ? "disabled" : ""}>
                             ${escapeHtml(this._t("mfa_disable_confirm"))}
                           </button>
                           <button type="button" class="stg-btn" data-sec-disable-cancel>
                             ${escapeHtml(this._t("mfa_cancel"))}
                           </button>
                         </div>
                         ${
                           this.mfaError
                             ? `<div class="stg-notice is-error" style="margin-top:10px;"><i data-lucide="alert-circle"></i><span>${escapeHtml(this.mfaError)}</span></div>`
                             : ""
                         }
                       </form>`
                    : ""
                }
              </div>
            `;
          })
          .join("");
      } else {
        bodyHtml = `
          <div class="stg-sec-factor-card is-off">
            <div class="stg-sec-factor-top">
              <div class="stg-sec-factor-left">
                <span class="stg-sec-badge-icon is-warn">
                  <i data-lucide="shield-alert" style="width:18px;height:18px;"></i>
                </span>
                <div>
                  <div class="stg-sec-factor-name">${escapeHtml(this._t("kpi_mfa_off"))}</div>
                  <div class="stg-option-desc">${escapeHtml(this._t("mfa_hint"))}</div>
                </div>
              </div>
              <button type="button" class="stg-btn stg-btn-primary" data-sec-mfa-start ${this.mfaBusy ? "disabled" : ""}>
                <i data-lucide="${this.mfaBusy ? "loader-2" : "qr-code"}" class="${this.mfaBusy ? "stg-spin" : ""}" style="width:15px;height:15px;"></i>
                ${escapeHtml(this.mfaBusy ? this._t("mfa_enrolling") : this._t("mfa_enable"))}
              </button>
            </div>
            ${
              this.mfaError
                ? `<div class="stg-notice is-error" style="margin-top:12px;"><i data-lucide="alert-circle"></i><span>${escapeHtml(this.mfaError)}</span></div>`
                : ""
            }
          </div>
        `;
      }

      return `
        <section class="stg-section">
          <h3 class="stg-section-title">${escapeHtml(this._t("mfa_title"))}</h3>
          <p class="stg-section-hint">${escapeHtml(this._t("mfa_hint"))}</p>
          ${bodyHtml}
        </section>
      `;
    }

    _renderSessionsSection() {
      const d = this.data || {};
      const list = d.sessions_ready && Array.isArray(d.sessions)
        ? d.sessions
        : [
            {
              session_id: d.current_session_id || "current",
              user_agent: d.current_user_agent || navigator.userAgent,
              ip: d.current_ip || "",
              aal: d.current_aal || "aal1",
              refreshed_at: d.last_sign_in_at,
              created_at: d.last_sign_in_at,
              is_current: true,
            },
          ];

      return `
        <section class="stg-section">
          <div class="stg-sec-head-row">
            <div>
              <h3 class="stg-section-title">${escapeHtml(this._t("sess_title"))}</h3>
              <p class="stg-section-hint" style="margin-bottom:0;">${escapeHtml(this._t("sess_hint"))}</p>
            </div>
            <button type="button" class="stg-btn stg-btn-danger" data-sec-revoke-others-open ${this.actionBusy ? "disabled" : ""}>
              <i data-lucide="log-out" style="width:14px;height:14px;"></i>
              ${escapeHtml(this._t("sess_revoke_others"))}
            </button>
          </div>

          <div class="stg-sec-list">
            ${
              list.length
                ? list
                    .map((s) => {
                      const dev = parseDevice(s.user_agent);
                      const lastSeen = this._formatDt(s.refreshed_at || s.updated_at || s.created_at);
                      return `
                        <div class="stg-sec-session-row ${s.is_current ? "is-current" : ""}">
                          <div class="stg-sec-session-left">
                            <span class="stg-sec-badge-icon ${s.is_current ? "is-ok" : ""}">
                              <i data-lucide="${dev.icon}" style="width:17px;height:17px;"></i>
                            </span>
                            <div>
                              <div class="stg-sec-factor-name">
                                ${escapeHtml(dev.browser)} · ${escapeHtml(dev.os)}
                                ${
                                  s.is_current
                                    ? `<span class="stg-sec-status is-ok">${escapeHtml(this._t("sess_current"))}</span>`
                                    : ""
                                }
                                <span class="stg-sec-aal">${escapeHtml(String(s.aal || "aal1").toUpperCase())}</span>
                              </div>
                              <div class="stg-option-desc">
                                ${s.ip ? `IP: ${escapeHtml(s.ip)} · ` : ""}${escapeHtml(lastSeen)}
                              </div>
                            </div>
                          </div>
                          ${
                            !s.is_current && d.sessions_ready
                              ? `<button type="button" class="stg-btn" data-sec-revoke-one-open="${escapeHtml(s.session_id)}">
                                   ${escapeHtml(this._t("sess_revoke"))}
                                 </button>`
                              : ""
                          }
                        </div>
                      `;
                    })
                    .join("")
                : `<p class="stg-section-hint">${escapeHtml(this._t("sess_empty"))}</p>`
            }
          </div>
        </section>
      `;
    }

    _renderHistorySection() {
      const d = this.data || {};
      const items = this._filteredHistory();
      const filters = [
        { id: "all", label: this._t("flt_all") },
        { id: "auth", label: this._t("flt_auth") },
        { id: "sec", label: this._t("flt_sec") },
        { id: "sess", label: this._t("flt_sess") },
      ];

      return `
        <section class="stg-section">
          <div class="stg-sec-head-row">
            <div>
              <h3 class="stg-section-title">${escapeHtml(this._t("hist_title"))}</h3>
              <p class="stg-section-hint" style="margin-bottom:0;">${escapeHtml(this._t("hist_hint"))}</p>
            </div>
            <div class="stg-tz-chips" style="margin:0;">
              ${filters
                .map(
                  (f) => `<button type="button" class="stg-tz-chip ${this.historyFilter === f.id ? "is-active" : ""}" data-sec-filter="${f.id}">${escapeHtml(f.label)}</button>`
                )
                .join("")}
            </div>
          </div>

          ${
            !d.history_ready
              ? `<p class="stg-section-hint" style="margin-top:12px;">${escapeHtml(this._t("migration_note"))}</p>`
              : items.length
              ? `<div class="stg-sec-table-wrap">
                   <table class="stg-sec-table">
                     <tbody>
                       ${items
                         .map((e) => {
                           const stClass = e.status === "error" ? "is-err" : e.status === "warning" ? "is-warn" : "is-ok";
                           const dev = e.user_agent ? parseDevice(e.user_agent) : null;
                           return `
                             <tr>
                               <td>
                                 <span class="stg-sec-dot ${stClass}"></span>
                                 <strong>${escapeHtml(this._eventLabel(e.event_type))}</strong>
                               </td>
                               <td class="stg-sec-muted">${e.ip_address ? escapeHtml(e.ip_address) : "—"}</td>
                               <td class="stg-sec-muted">${dev ? escapeHtml(`${dev.browser} · ${dev.os}`) : escapeHtml(e.source || "auth")}</td>
                               <td class="stg-sec-time">${escapeHtml(this._formatDt(e.created_at))}</td>
                             </tr>
                           `;
                         })
                         .join("")}
                     </tbody>
                   </table>
                 </div>`
              : `<p class="stg-section-hint" style="margin-top:12px;">${escapeHtml(this._t("hist_empty"))}</p>`
          }
        </section>
      `;
    }

    _renderConfirmModal() {
      if (!this.confirmAction) return "";
      const isOthers = this.confirmAction.type === "others";
      return `
        <div class="stg-modal-backdrop" role="dialog" aria-modal="true">
          <div class="stg-modal">
            <h3 class="stg-modal-title">${escapeHtml(this._t(isOthers ? "modal_others_title" : "modal_revoke_title"))}</h3>
            <p class="stg-modal-text">${escapeHtml(this._t(isOthers ? "modal_others_text" : "modal_revoke_text"))}</p>
            <div class="stg-modal-actions">
              <button type="button" class="stg-btn" data-sec-confirm="cancel" ${this.actionBusy ? "disabled" : ""}>
                ${escapeHtml(this._t("modal_cancel"))}
              </button>
              <button type="button" class="stg-btn stg-btn-danger" data-sec-confirm="ok" ${this.actionBusy ? "disabled" : ""}>
                ${escapeHtml(this._t("modal_confirm"))}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    render() {
      const mfaOn = Boolean(this.data && this.data.mfa_enabled);
      const pillClass = mfaOn ? "is-ok" : "is-warn";

      if (this.isLoading && !this.isLoaded) {
        return `
          <div class="stg-panel-head">
            <div>
              <h2 class="stg-panel-title">${escapeHtml(this._t("title"))}</h2>
              <p class="stg-panel-desc">${escapeHtml(this._t("desc"))}</p>
            </div>
          </div>
          <p class="stg-section-hint">${escapeHtml(this._t("loading"))}</p>
        `;
      }

      if (this.loadError) {
        return `
          <div class="stg-panel-head">
            <div>
              <h2 class="stg-panel-title">${escapeHtml(this._t("title"))}</h2>
              <p class="stg-panel-desc">${escapeHtml(this._t("desc"))}</p>
            </div>
            <button type="button" class="stg-btn" data-sec-refresh>
              <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i>
              ${escapeHtml(this._t("refresh"))}
            </button>
          </div>
          <div class="stg-notice is-error">
            <i data-lucide="alert-circle"></i>
            <span>${escapeHtml(this.loadError)}</span>
          </div>
        `;
      }

      const d = this.data || {};
      const sessionsCount = d.sessions_ready && Array.isArray(d.sessions) ? String(d.sessions.length) : "SQL";

      return `
        <div class="stg-panel-head">
          <div>
            <h2 class="stg-panel-title">${escapeHtml(this._t("title"))}</h2>
            <p class="stg-panel-desc">${escapeHtml(this._t("desc"))}</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="stg-sec-status ${pillClass}">
              ${escapeHtml(this._t(mfaOn ? "pill_secure" : "pill_basic"))}
            </span>
            <button type="button" class="stg-btn" data-sec-refresh ${this.isLoading ? "disabled" : ""}>
              <i data-lucide="refresh-cw" class="${this.isLoading ? "stg-spin" : ""}" style="width:14px;height:14px;"></i>
              ${escapeHtml(this._t("refresh"))}
            </button>
          </div>
        </div>

        ${
          d.migration_missing
            ? `<div class="stg-notice">
                 <i data-lucide="database"></i>
                 <span>${escapeHtml(this._t("migration_note"))}</span>
               </div>`
            : ""
        }

        <div class="stg-sec-kpi-grid">
          <div class="stg-sec-kpi">
            <span class="stg-locale-stat-label">${escapeHtml(this._t("kpi_mfa"))}</span>
            <strong>${escapeHtml(this._t(mfaOn ? "kpi_mfa_on" : "kpi_mfa_off"))}</strong>
          </div>
          <div class="stg-sec-kpi">
            <span class="stg-locale-stat-label">${escapeHtml(this._t("kpi_session"))}</span>
            <strong>${escapeHtml(String(d.current_aal || "aal1").toUpperCase())}</strong>
          </div>
          <div class="stg-sec-kpi">
            <span class="stg-locale-stat-label">${escapeHtml(this._t("kpi_sessions"))}</span>
            <strong>${escapeHtml(sessionsCount)}</strong>
          </div>
          <div class="stg-sec-kpi">
            <span class="stg-locale-stat-label">${escapeHtml(this._t("kpi_last_login"))}</span>
            <strong>${escapeHtml(this._formatDt(d.last_sign_in_at))}</strong>
          </div>
        </div>

        ${this._renderPasswordSection()}
        ${this._renderMfaSection()}
        ${this._renderSessionsSection()}
        ${this._renderHistorySection()}
        ${this._renderConfirmModal()}
      `;
    }

    bindEvents(root) {
      if (!root) return;

      const refreshBtn = root.querySelector("[data-sec-refresh]");
      if (refreshBtn) refreshBtn.addEventListener("click", () => this.load(true));

      /* Parol inputlari (to'liq qayta chizmasdan draftni saqlash) */
      root.querySelectorAll("[data-sec-pw]").forEach((input) => {
        input.addEventListener("input", () => {
          const key = input.getAttribute("data-sec-pw");
          this.pwDraft[key] = input.value;
          if (key === "next") {
            const score = passwordStrength(input.value);
            const bars = root.querySelectorAll(".stg-sec-bar");
            bars.forEach((b, idx) => {
              b.className = `stg-sec-bar ${score >= idx + 1 ? `is-lvl-${score}` : ""}`;
            });
            const lbl = root.querySelector("[data-sec-strength-label]");
            if (lbl) lbl.textContent = this._t(`str_${score}`);
          }
        });
      });

      root.querySelectorAll("[data-sec-toggle-pw]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.getAttribute("data-sec-toggle-pw");
          this.showPwFields[key] = !this.showPwFields[key];
          this.onRenderRequest();
        });
      });

      const pwForm = root.querySelector("[data-sec-pw-form]");
      if (pwForm) {
        pwForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          this.pwError = null;
          if (this.pwDraft.next.length < 8) {
            this.pwError = this._t("pw_short");
            this.onRenderRequest();
            return;
          }
          if (this.pwDraft.next !== this.pwDraft.confirm) {
            this.pwError = this._t("pw_mismatch");
            this.onRenderRequest();
            return;
          }
          this.pwBusy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.changePassword({
              current_password: this.pwDraft.current,
              new_password: this.pwDraft.next,
              mfa_code: this.pwDraft.mfaCode,
            });
            this.pwDraft = { current: "", next: "", confirm: "", mfaCode: "" };
            this.pwShowMfa = false;
            this.onNotify(res.message || "Parol yangilandi.", "success");
            await this.load(false);
          } catch (err) {
            const msg = (err && err.message) || "Xatolik yuz berdi.";
            this.pwError = msg;
            if (msg.toLowerCase().includes("2fa") || msg.toLowerCase().includes("authenticator")) {
              this.pwShowMfa = true;
            }
          } finally {
            this.pwBusy = false;
            this.onRenderRequest();
          }
        });
      }

      /* 2FA boshlash */
      const startMfaBtn = root.querySelector("[data-sec-mfa-start]");
      if (startMfaBtn) {
        startMfaBtn.addEventListener("click", async () => {
          this.mfaError = null;
          this.mfaBusy = true;
          this.onRenderRequest();
          try {
            this.mfaEnroll = await this.service.enrollMfa("Bogbon Admin");
            this.mfaCode = "";
          } catch (err) {
            this.mfaError = (err && err.message) || "2FA boshlab bo‘lmadi.";
          } finally {
            this.mfaBusy = false;
            this.onRenderRequest();
          }
        });
      }

      const copyBtn = root.querySelector("[data-sec-copy-secret]");
      if (copyBtn && this.mfaEnroll && this.mfaEnroll.secret) {
        copyBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(this.mfaEnroll.secret);
            this.onNotify(this._t("mfa_copied"), "success");
          } catch (_) {
            this.onNotify(this.mfaEnroll.secret, "success");
          }
        });
      }

      const mfaCodeInput = root.querySelector("[data-sec-mfa-code]");
      if (mfaCodeInput) {
        mfaCodeInput.addEventListener("input", () => {
          this.mfaCode = mfaCodeInput.value.replace(/\D/g, "").slice(0, 6);
          mfaCodeInput.value = this.mfaCode;
        });
      }

      const cancelMfaBtn = root.querySelector("[data-sec-mfa-cancel]");
      if (cancelMfaBtn) {
        cancelMfaBtn.addEventListener("click", () => {
          this.mfaEnroll = null;
          this.mfaCode = "";
          this.mfaError = null;
          this.onRenderRequest();
        });
      }

      const verifyForm = root.querySelector("[data-sec-mfa-verify-form]");
      if (verifyForm && this.mfaEnroll) {
        verifyForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          this.mfaError = null;
          this.mfaBusy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.verifyMfa({
              factor_id: this.mfaEnroll.factor_id,
              code: this.mfaCode,
            });
            this.mfaEnroll = null;
            this.mfaCode = "";
            this.onNotify(res.message || "2FA yoqildi.", "success");
            await this.load(false);
          } catch (err) {
            this.mfaError = (err && err.message) || "Kod noto‘g‘ri.";
          } finally {
            this.mfaBusy = false;
            this.onRenderRequest();
          }
        });
      }

      /* 2FA o'chirish */
      root.querySelectorAll("[data-sec-mfa-disable-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.disableFactorId = btn.getAttribute("data-sec-mfa-disable-open");
          this.disableCode = "";
          this.mfaError = null;
          this.onRenderRequest();
        });
      });

      const disCancelBtn = root.querySelector("[data-sec-disable-cancel]");
      if (disCancelBtn) {
        disCancelBtn.addEventListener("click", () => {
          this.disableFactorId = null;
          this.disableCode = "";
          this.mfaError = null;
          this.onRenderRequest();
        });
      }

      const disCodeInput = root.querySelector("[data-sec-disable-code]");
      if (disCodeInput) {
        disCodeInput.addEventListener("input", () => {
          this.disableCode = disCodeInput.value.replace(/\D/g, "").slice(0, 6);
          disCodeInput.value = this.disableCode;
        });
      }

      root.querySelectorAll("[data-sec-mfa-disable-form]").forEach((form) => {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const factorId = form.getAttribute("data-sec-mfa-disable-form");
          this.mfaError = null;
          this.mfaBusy = true;
          this.onRenderRequest();
          try {
            const res = await this.service.disableMfa({
              factor_id: factorId,
              code: this.disableCode,
            });
            this.disableFactorId = null;
            this.disableCode = "";
            this.onNotify(res.message || "2FA o‘chirildi.", "success");
            await this.load(false);
          } catch (err) {
            this.mfaError = (err && err.message) || "O‘chirishda xatolik.";
          } finally {
            this.mfaBusy = false;
            this.onRenderRequest();
          }
        });
      });

      /* Sessiyalar */
      const othersBtn = root.querySelector("[data-sec-revoke-others-open]");
      if (othersBtn) {
        othersBtn.addEventListener("click", () => {
          this.confirmAction = { type: "others" };
          this.onRenderRequest();
        });
      }

      root.querySelectorAll("[data-sec-revoke-one-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.confirmAction = {
            type: "session",
            sessionId: btn.getAttribute("data-sec-revoke-one-open"),
          };
          this.onRenderRequest();
        });
      });

      root.querySelectorAll("[data-sec-confirm]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const act = btn.getAttribute("data-sec-confirm");
          if (act === "cancel") {
            this.confirmAction = null;
            this.onRenderRequest();
            return;
          }
          if (!this.confirmAction) return;
          this.actionBusy = true;
          this.onRenderRequest();
          try {
            let res;
            if (this.confirmAction.type === "others") {
              res = await this.service.revokeOtherSessions();
            } else {
              res = await this.service.revokeSession(this.confirmAction.sessionId);
            }
            this.confirmAction = null;
            this.onNotify(res.message || "Bajarildi.", "success");
            await this.load(false);
          } catch (err) {
            this.confirmAction = null;
            this.onNotify((err && err.message) || "Xatolik yuz berdi.", "error");
          } finally {
            this.actionBusy = false;
            this.onRenderRequest();
          }
        });
      });

      /* Tarix filtri */
      root.querySelectorAll("[data-sec-filter]").forEach((chip) => {
        chip.addEventListener("click", () => {
          this.historyFilter = chip.getAttribute("data-sec-filter");
          this.onRenderRequest();
        });
      });
    }
  }

  global.BogbonAdmin.components.SecuritySettingsComponent = SecuritySettingsComponent;
})(window);
