(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  const STORAGE_KEY = "bogbon_admin_locale_prefs_v1";

  const DEFAULTS = {
    timezone: "Asia/Tashkent",
    time_format: "24h",
    date_format: "DD.MM.YYYY",
    locale: "uz",
  };

  const INTL_LOCALE_MAP = {
    uz: ["uz-Latn-UZ", "uz", "en-GB"],
    ru: ["ru-RU", "ru"],
    en: ["en-US", "en"],
  };

  const POPULAR_TIMEZONES = [
    { id: "Asia/Tashkent", group: "central" },
    { id: "Asia/Samarkand", group: "central" },
    { id: "Asia/Almaty", group: "central" },
    { id: "Asia/Bishkek", group: "central" },
    { id: "Asia/Dushanbe", group: "central" },
    { id: "Asia/Ashgabat", group: "central" },
    { id: "Europe/Moscow", group: "world" },
    { id: "Europe/Istanbul", group: "world" },
    { id: "Asia/Dubai", group: "world" },
    { id: "Europe/Berlin", group: "world" },
    { id: "Europe/Rome", group: "world" },
    { id: "Europe/London", group: "world" },
    { id: "Asia/Tokyo", group: "world" },
    { id: "America/New_York", group: "world" },
    { id: "UTC", group: "world" },
  ];

  const I18N = {
    uz: {
      page_title: "Sozlamalar",
      page_sub: "Bog‘bon Agromarket boshqaruv paneli, brend, xavfsizlik va tizim parametrlari.",
      sync_online: "Supabase ulangan",
      sync_local: "Brauzer keshida",
      search_placeholder: "Sozlama qidirish...",
      search_empty: "Mos kategoriya topilmadi.",
      badge_active: "Faol",
      group_personal: "Shaxsiy sozlamalar",
      group_brand_system: "Brend va tizim",
      group_security_team: "Xavfsizlik va jamoa",
      group_data_audit: "Ma’lumotlar va nazorat",
      tab_appearance: "Tashqi ko‘rinish",
      tab_profile: "Administrator profili",
      tab_locale: "Sana, vaqt va til",
      tab_brand: "Bogbon brend",
      tab_notifications: "Bildirishnomalar",
      tab_system: "Tizim sozlamalari",
      tab_security: "Xavfsizlik",
      tab_roles: "Foydalanuvchilar va ruxsatlar",
      tab_backups: "Zaxira va tiklash",
      tab_audit: "Tizim jurnali",
      save_unsaved: "Saqlanmagan o‘zgarishlar mavjud",
      btn_discard: "Bekor qilish",
      btn_save: "Saqlash",
      btn_saving: "Saqlanmoqda...",
      modal_title: "Saqlanmagan o‘zgarishlar bor",
      modal_text: "Boshqa bo‘limga o‘tishdan oldin o‘zgarishlarni saqlaysizmi yoki bekor qilasizmi?",
      modal_stay: "Qolish",
      modal_discard: "Bekor qilib o‘tish",
      modal_save: "Saqlash va o‘tish",
      locale_title: "Sana, vaqt va til",
      locale_desc: "Vaqt mintaqasi, soat/sana ko‘rinishi va interfeys tilini sozlang.",
      locale_default_pill: "Standart: Asia/Tashkent",
      locale_preview_label: "Jonli ko‘rinish",
      locale_preview_sub: "Buyurtmalar, profil va audit jurnalidagi sanalar shu formatda chiqadi.",
      locale_sample_sum: "Namuna summa",
      locale_device_tz: "Qurilmangiz mintaqasi",
      locale_use_device: "Qurilma mintaqasini olish",
      locale_tz_title: "Vaqt mintaqasi (Timezone)",
      locale_tz_hint: "O‘zbekiston uchun standart qiymat Asia/Tashkent (UTC+05:00, yozgi soat o‘zgarishi yo‘q).",
      locale_tz_search: "Mintaqa qidirish (masalan: Tashkent, Berlin, UTC)...",
      locale_tz_empty: "Mos mintaqa topilmadi",
      locale_group_popular: "Tavsiya etilgan mintaqalar",
      locale_group_all: "Barcha IANA mintaqalar",
      locale_time_title: "Soat formati",
      locale_time_hint: "12 yoki 24 soatlik vaqt ko‘rinishini tanlang.",
      locale_24h_title: "24 soatlik",
      locale_24h_desc: "Standart: 14:30, 00:15",
      locale_12h_title: "12 soatlik (AM / PM)",
      locale_12h_desc: "Xalqaro: 02:30 PM, 12:15 AM",
      locale_date_title: "Sana formati",
      locale_date_hint: "Barcha jadval va hisobotlarda sana tartibi.",
      locale_lang_title: "Interfeys tili",
      locale_lang_hint: "Tanlangan til sana/oy nomlari, <html lang> atributi va Sozlamalar bo‘limida darhol qo‘llanadi. Boshqa modullar tarjimasi bosqichma-bosqich ulanadi.",
      locale_saved_supabase: "Sana, vaqt va til sozlamalari profilingizga (Supabase) saqlandi.",
      locale_saved_local: "Sana, vaqt va til sozlamalari brauzerda saqlandi.",
    },
    ru: {
      page_title: "Настройки",
      page_sub: "Параметры панели управления Bog‘bon Agromarket, бренда, безопасности и системы.",
      sync_online: "Supabase подключён",
      sync_local: "В кэше браузера",
      search_placeholder: "Поиск настройки...",
      search_empty: "Подходящая категория не найдена.",
      badge_active: "Активен",
      group_personal: "Личные настройки",
      group_brand_system: "Бренд и система",
      group_security_team: "Безопасность и команда",
      group_data_audit: "Данные и контроль",
      tab_appearance: "Внешний вид",
      tab_profile: "Профиль администратора",
      tab_locale: "Дата, время и язык",
      tab_brand: "Бренд Bogbon",
      tab_notifications: "Уведомления",
      tab_system: "Системные настройки",
      tab_security: "Безопасность",
      tab_roles: "Пользователи и роли",
      tab_backups: "Резервные копии",
      tab_audit: "Журнал системы",
      save_unsaved: "Есть несохранённые изменения",
      btn_discard: "Отменить",
      btn_save: "Сохранить",
      btn_saving: "Сохранение...",
      modal_title: "Несохранённые изменения",
      modal_text: "Сохранить или отменить изменения перед переходом в другой раздел?",
      modal_stay: "Остаться",
      modal_discard: "Отменить и перейти",
      modal_save: "Сохранить и перейти",
      locale_title: "Дата, время и язык",
      locale_desc: "Настройте часовой пояс, формат даты/времени и язык интерфейса.",
      locale_default_pill: "По умолчанию: Asia/Tashkent",
      locale_preview_label: "Предпросмотр",
      locale_preview_sub: "Даты в заказах, профиле и журнале аудита отображаются в этом формате.",
      locale_sample_sum: "Пример суммы",
      locale_device_tz: "Часовой пояс устройства",
      locale_use_device: "Взять с устройства",
      locale_tz_title: "Часовой пояс (Timezone)",
      locale_tz_hint: "Для Узбекистана по умолчанию Asia/Tashkent (UTC+05:00, без перехода на летнее время).",
      locale_tz_search: "Поиск пояса (например: Tashkent, Moscow, UTC)...",
      locale_tz_empty: "Пояс не найден",
      locale_group_popular: "Рекомендуемые пояса",
      locale_group_all: "Все пояса IANA",
      locale_time_title: "Формат времени",
      locale_time_hint: "Выберите 12-часовой или 24-часовой формат.",
      locale_24h_title: "24-часовой",
      locale_24h_desc: "Стандарт: 14:30, 00:15",
      locale_12h_title: "12-часовой (AM / PM)",
      locale_12h_desc: "Международный: 02:30 PM, 12:15 AM",
      locale_date_title: "Формат даты",
      locale_date_hint: "Порядок даты во всех таблицах и отчётах.",
      locale_lang_title: "Язык интерфейса",
      locale_lang_hint: "Язык сразу применяется к названиям месяцев/дней, атрибуту <html lang> и разделу Настроек. Остальные модули подключаются поэтапно.",
      locale_saved_supabase: "Настройки даты, времени и языка сохранены в Supabase.",
      locale_saved_local: "Настройки даты, времени и языка сохранены локально.",
    },
    en: {
      page_title: "Settings",
      page_sub: "Bog‘bon Agromarket admin panel preferences, brand, security, and system settings.",
      sync_online: "Supabase connected",
      sync_local: "Browser cache",
      search_placeholder: "Search settings...",
      search_empty: "No matching category found.",
      badge_active: "Active",
      group_personal: "Personal settings",
      group_brand_system: "Brand & system",
      group_security_team: "Security & team",
      group_data_audit: "Data & audit",
      tab_appearance: "Appearance",
      tab_profile: "Admin profile",
      tab_locale: "Date, time & language",
      tab_brand: "Bogbon brand",
      tab_notifications: "Notifications",
      tab_system: "System settings",
      tab_security: "Security",
      tab_roles: "Users & permissions",
      tab_backups: "Backup & restore",
      tab_audit: "Audit log",
      save_unsaved: "You have unsaved changes",
      btn_discard: "Discard",
      btn_save: "Save",
      btn_saving: "Saving...",
      modal_title: "Unsaved changes",
      modal_text: "Do you want to save or discard your changes before switching sections?",
      modal_stay: "Stay",
      modal_discard: "Discard & switch",
      modal_save: "Save & switch",
      locale_title: "Date, time & language",
      locale_desc: "Configure your time zone, date/time format, and interface language.",
      locale_default_pill: "Default: Asia/Tashkent",
      locale_preview_label: "Live preview",
      locale_preview_sub: "Timestamps in orders, profile, and audit logs follow these preferences.",
      locale_sample_sum: "Sample amount",
      locale_device_tz: "Device time zone",
      locale_use_device: "Use device zone",
      locale_tz_title: "Time zone",
      locale_tz_hint: "Default for Uzbekistan is Asia/Tashkent (UTC+05:00, no DST).",
      locale_tz_search: "Search time zone (e.g. Tashkent, Berlin, UTC)...",
      locale_tz_empty: "No matching time zone",
      locale_group_popular: "Recommended zones",
      locale_group_all: "All IANA time zones",
      locale_time_title: "Time format",
      locale_time_hint: "Choose between 12-hour and 24-hour clock format.",
      locale_24h_title: "24-hour",
      locale_24h_desc: "Standard: 14:30, 00:15",
      locale_12h_title: "12-hour (AM / PM)",
      locale_12h_desc: "International: 02:30 PM, 12:15 AM",
      locale_date_title: "Date format",
      locale_date_hint: "Date order used across tables and reports.",
      locale_lang_title: "Interface language",
      locale_lang_hint: "Applies immediately to month/weekday names, <html lang>, and the Settings module. Other modules will be translated progressively.",
      locale_saved_supabase: "Date, time & language preferences saved to Supabase.",
      locale_saved_local: "Date, time & language preferences saved locally.",
    },
  };

  function isValidTimeZone(tz) {
    if (typeof tz !== "string" || !tz.trim()) return false;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: tz.trim() });
      return true;
    } catch (_) {
      return false;
    }
  }

  function normalize(input) {
    const src = input && typeof input === "object" ? input : {};
    return {
      timezone: isValidTimeZone(src.timezone) ? src.timezone.trim() : DEFAULTS.timezone,
      time_format: ["24h", "12h"].includes(src.time_format) ? src.time_format : DEFAULTS.time_format,
      date_format: ["DD.MM.YYYY", "YYYY-MM-DD", "MM/DD/YYYY"].includes(src.date_format)
        ? src.date_format
        : DEFAULTS.date_format,
      locale: ["uz", "ru", "en"].includes(src.locale) ? src.locale : DEFAULTS.locale,
    };
  }

  function readLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (_) {}
    return Object.assign({}, DEFAULTS);
  }

  function writeLocal(patch) {
    const next = normalize(Object.assign({}, readLocal(), patch || {}));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (_) {}
    return next;
  }

  function getIntlLocales(locale) {
    return INTL_LOCALE_MAP[locale] || INTL_LOCALE_MAP.uz;
  }

  function getDeviceTimeZone() {
    try {
      const tz = new Intl.DateTimeFormat().resolvedOptions().timeZone;
      return isValidTimeZone(tz) ? tz : DEFAULTS.timezone;
    } catch (_) {
      return DEFAULTS.timezone;
    }
  }

  function normalizeOffsetString(raw) {
    if (!raw) return "UTC";
    if (raw === "GMT" || raw === "UTC") return "UTC+00:00";
    const m = String(raw).match(/^(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?$/i);
    if (!m) return String(raw);
    const sign = m[1];
    const hh = String(m[2]).padStart(2, "0");
    const mm = String(m[3] || "00").padStart(2, "0");
    return `UTC${sign}${hh}:${mm}`;
  }

  function getOffsetLabel(timeZone, refDate = new Date()) {
    if (!isValidTimeZone(timeZone)) return "UTC";
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        timeZoneName: "shortOffset",
      }).formatToParts(refDate);
      const part = parts.find((p) => p.type === "timeZoneName");
      return normalizeOffsetString(part ? part.value : "");
    } catch (_) {
      return timeZone === "Asia/Tashkent" || timeZone === "Asia/Samarkand" ? "UTC+05:00" : "UTC";
    }
  }

  function getTimeZoneOptions() {
    const popularIds = new Set(POPULAR_TIMEZONES.map((z) => z.id));
    let allIds = POPULAR_TIMEZONES.map((z) => z.id);
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      try {
        const supported = Intl.supportedValuesOf("timeZone");
        if (Array.isArray(supported) && supported.length) {
          allIds = supported;
        }
      } catch (_) {}
    }

    const now = new Date();
    const popular = POPULAR_TIMEZONES.filter((z) => isValidTimeZone(z.id)).map((z) => {
      const offset = getOffsetLabel(z.id, now);
      return { id: z.id, offset, label: `${z.id.replace(/_/g, " ")} (${offset})` };
    });

    const others = allIds
      .filter((id) => !popularIds.has(id) && isValidTimeZone(id))
      .map((id) => {
        const offset = getOffsetLabel(id, now);
        return { id, offset, label: `${id.replace(/_/g, " ")} (${offset})` };
      });

    return { popular, others };
  }

  function toDate(value) {
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (value == null || value === "") return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatDate(value, overridePrefs = null) {
    const d = toDate(value);
    if (!d) return "";
    const prefs = normalize(Object.assign({}, readLocal(), overridePrefs || {}));
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: prefs.timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(d);
      const map = {};
      parts.forEach((p) => { map[p.type] = p.value; });
      const dd = map.day || "01";
      const mm = map.month || "01";
      const yyyy = map.year || "2026";
      if (prefs.date_format === "YYYY-MM-DD") return `${yyyy}-${mm}-${dd}`;
      if (prefs.date_format === "MM/DD/YYYY") return `${mm}/${dd}/${yyyy}`;
      return `${dd}.${mm}.${yyyy}`;
    } catch (_) {
      return d.toISOString().slice(0, 10);
    }
  }

  function formatTime(value, overridePrefs = null, opts = {}) {
    const d = toDate(value);
    if (!d) return "";
    const prefs = normalize(Object.assign({}, readLocal(), overridePrefs || {}));
    const withSeconds = Boolean(opts && opts.seconds);
    const is12h = prefs.time_format === "12h";

    try {
      const fmtOpts = {
        timeZone: prefs.timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: is12h,
      };
      if (withSeconds) fmtOpts.second = "2-digit";
      if (!is12h) fmtOpts.hourCycle = "h23";

      const parts = new Intl.DateTimeFormat("en-US", fmtOpts).formatToParts(d);
      const map = {};
      parts.forEach((p) => { map[p.type] = p.value; });

      let hh = map.hour || "00";
      if (!is12h && hh === "24") hh = "00";
      const mm = map.minute || "00";
      const ss = withSeconds ? `:${map.second || "00"}` : "";
      const period = is12h && map.dayPeriod ? ` ${map.dayPeriod.toUpperCase()}` : "";
      return `${hh}:${mm}${ss}${period}`;
    } catch (_) {
      return d.toTimeString().slice(0, withSeconds ? 8 : 5);
    }
  }

  function formatDateTime(value, overridePrefs = null, opts = {}) {
    const d = toDate(value);
    if (!d) return "";
    return `${formatDate(d, overridePrefs)}, ${formatTime(d, overridePrefs, opts)}`;
  }

  function formatLongDate(value, overridePrefs = null) {
    const d = toDate(value);
    if (!d) return "";
    const prefs = normalize(Object.assign({}, readLocal(), overridePrefs || {}));
    try {
      return new Intl.DateTimeFormat(getIntlLocales(prefs.locale), {
        timeZone: prefs.timezone,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(d);
    } catch (_) {
      return formatDate(d, prefs);
    }
  }

  function formatNumber(num, overridePrefs = null) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    const prefs = normalize(Object.assign({}, readLocal(), overridePrefs || {}));
    try {
      return new Intl.NumberFormat(getIntlLocales(prefs.locale)).format(n);
    } catch (_) {
      return String(n);
    }
  }

  function formatCurrency(amount, overridePrefs = null, currency = "UZS") {
    return `${formatNumber(amount, overridePrefs)} ${currency}`;
  }

  function t(key, overrideLocale = null) {
    const lang = ["uz", "ru", "en"].includes(overrideLocale)
      ? overrideLocale
      : readLocal().locale;
    return (I18N[lang] && I18N[lang][key]) || (I18N.uz && I18N.uz[key]) || key;
  }

  function apply(prefsInput) {
    const prefs = normalize(Object.assign({}, readLocal(), prefsInput || {}));
    try {
      document.documentElement.lang = prefs.locale;
      document.documentElement.dataset.locale = prefs.locale;
      document.documentElement.dataset.timezone = prefs.timezone;
      document.documentElement.dataset.dateFormat = prefs.date_format;
      document.documentElement.dataset.timeFormat = prefs.time_format;
    } catch (_) {}

    try {
      document.dispatchEvent(new CustomEvent("bogbon:locale-changed", { detail: prefs }));
    } catch (_) {}
    return prefs;
  }

  const localeManager = {
    DEFAULTS,
    isValidTimeZone,
    normalize,
    readLocal,
    writeLocal,
    getDeviceTimeZone,
    getOffsetLabel,
    getTimeZoneOptions,
    formatDate,
    formatTime,
    formatDateTime,
    formatLongDate,
    formatNumber,
    formatCurrency,
    t,
    apply,
  };

  global.BogbonAdmin.localeManager = localeManager;
  apply(readLocal());
})(window);
