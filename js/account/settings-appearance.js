(function () {
  const I18N = {
    uz: {
      pageTitle: "Sozlamalar",
      profileTitle: "Shaxsiy ma'lumotlar",
      profileSub: "Profil rasmi, ism-familiya, telefon va email",
      edit: "Tahrirlash",
      fullName: "Ism va familiya",
      phone: "Telefon raqami",
      email: "Email",
      notSet: "Kiritilmagan",
      secTitle: "Xavfsizlik",
      secSub: "Parolni yangilash va faol sessiyalar",
      changePass: "Parolni o‘zgartirish",
      signOutAll: "Barcha qurilmalardan chiqish",
      appTitle: "Til va ko‘rinish",
      appSub: "Interfeys tili va mavzu rejimi",
      langLabel: "Til",
      themeLabel: "Ko‘rinish",
      themeLight: "Yorug‘ rejim",
      themeDark: "Qorong‘i rejim",
      themeSystem: "Tizim rejimi",
      accTitle: "Akkaunt",
      accSub: "Sessiyani yakunlash yoki o‘chirish so‘rovi",
      logout: "Akkauntdan chiqish",
      deleteReq: "Akkauntni o‘chirish uchun so‘rov yuborish",
      cancel: "Bekor qilish",
      save: "Saqlash",
      nav: {
        orders: "Buyurtmalarim",
        favorites: "Sevimlilar",
        addresses: "Manzillar",
        payments: "To‘lovlar",
        notifications: "Bildirishnomalar",
        profile: "Shaxsiy profil",
        settings: "Sozlamalar",
      },
    },
    ru: {
      pageTitle: "Настройки",
      profileTitle: "Личные данные",
      profileSub: "Фото профиля, имя, телефон и email",
      edit: "Изменить",
      fullName: "Имя и фамилия",
      phone: "Номер телефона",
      email: "Email",
      notSet: "Не указан",
      secTitle: "Безопасность",
      secSub: "Смена пароля и активные сессии",
      changePass: "Изменить пароль",
      signOutAll: "Выйти со всех устройств",
      appTitle: "Язык и оформление",
      appSub: "Язык интерфейса и тема",
      langLabel: "Язык",
      themeLabel: "Оформление",
      themeLight: "Светлая тема",
      themeDark: "Тёмная тема",
      themeSystem: "Системная",
      accTitle: "Аккаунт",
      accSub: "Завершение сессии или запрос на удаление",
      logout: "Выйти из аккаунта",
      deleteReq: "Запросить удаление аккаунта",
      cancel: "Отмена",
      save: "Сохранить",
      nav: {
        orders: "Мои заказы",
        favorites: "Избранное",
        addresses: "Адреса",
        payments: "Оплата",
        notifications: "Уведомления",
        profile: "Личный профиль",
        settings: "Настройки",
      },
    },
    en: {
      pageTitle: "Settings",
      profileTitle: "Personal Info",
      profileSub: "Profile photo, name, phone and email",
      edit: "Edit",
      fullName: "Full name",
      phone: "Phone number",
      email: "Email",
      notSet: "Not set",
      secTitle: "Security",
      secSub: "Update password and active sessions",
      changePass: "Change password",
      signOutAll: "Sign out of all devices",
      appTitle: "Language & Appearance",
      appSub: "Interface language and theme mode",
      langLabel: "Language",
      themeLabel: "Appearance",
      themeLight: "Light mode",
      themeDark: "Dark mode",
      themeSystem: "System",
      accTitle: "Account",
      accSub: "End session or request account deletion",
      logout: "Log out",
      deleteReq: "Request account deletion",
      cancel: "Cancel",
      save: "Save",
      nav: {
        orders: "My Orders",
        favorites: "Favorites",
        addresses: "Addresses",
        payments: "Payments",
        notifications: "Notifications",
        profile: "Profile",
        settings: "Settings",
      },
    },
  };

  function getLang() {
    const saved = localStorage.getItem("bogbon_lang");
    return I18N[saved] ? saved : "uz";
  }

  function t(key) {
    const lang = getLang();
    return I18N[lang][key] || I18N.uz[key] || key;
  }

  function applyDomTranslations(lang) {
    const dict = I18N[lang] || I18N.uz;
    document.documentElement.lang = lang;

    // 1. Shaxsiy ma'lumotlar kartasi
    const pCard = document.querySelector('.settings-card[data-card="profile"]');
    if (pCard) {
      const h3 = pCard.querySelector("h3");
      const p = pCard.querySelector(".settings-card__head p");
      const btn = pCard.querySelector(".btn-edit");
      const dts = pCard.querySelectorAll(".settings-kv dt");
      if (h3) h3.textContent = dict.profileTitle;
      if (p) p.textContent = dict.profileSub;
      if (btn) btn.textContent = dict.edit;
      if (dts[0]) dts[0].textContent = dict.fullName;
      if (dts[1]) dts[1].textContent = dict.phone;
      if (dts[2]) dts[2].textContent = dict.email;
    }

    // 2. Xavfsizlik kartasi
    const sCard = document.querySelector('.settings-card[data-card="security"]');
    if (sCard) {
      const h3 = sCard.querySelector("h3");
      const p = sCard.querySelector(".settings-card__head p");
      const pwBtn = sCard.querySelector('[data-open-modal="password"]');
      const outAllBtn = sCard.querySelector("#btnSignOutAll");
      if (h3) h3.textContent = dict.secTitle;
      if (p) p.textContent = dict.secSub;
      if (pwBtn) pwBtn.textContent = dict.changePass;
      if (outAllBtn) outAllBtn.textContent = dict.signOutAll;
    }

    // 3. Til va ko'rinish kartasi
    const aCard = document.querySelector('.settings-card[data-card="appearance"]');
    if (aCard) {
      const h3 = aCard.querySelector("h3");
      const p = aCard.querySelector(".settings-card__head p");
      const labels = aCard.querySelectorAll(".seg-label");
      const tBtns = aCard.querySelectorAll("#themeButtons button");
      if (h3) h3.textContent = dict.appTitle;
      if (p) p.textContent = dict.appSub;
      if (labels[0]) labels[0].textContent = dict.langLabel;
      if (labels[1]) labels[1].textContent = dict.themeLabel;
      tBtns.forEach((b) => {
        if (b.dataset.theme === "light") b.textContent = dict.themeLight;
        if (b.dataset.theme === "dark") b.textContent = dict.themeDark;
        if (b.dataset.theme === "system") b.textContent = dict.themeSystem;
      });
    }

    // 4. Akkaunt kartasi
    const accCard = document.querySelector('.settings-card[data-card="account"]');
    if (accCard) {
      const h3 = accCard.querySelector("h3");
      const p = accCard.querySelector(".settings-card__head p");
      const outBtn = accCard.querySelector("#btnLogout");
      const delBtn = accCard.querySelector("#btnRequestDelete");
      if (h3) h3.textContent = dict.accTitle;
      if (p) p.textContent = dict.accSub;
      if (outBtn) outBtn.textContent = dict.logout;
      if (delBtn) delBtn.textContent = dict.deleteReq;
    }

    // 5. Header sahifa sarlavhasi (faqat Sozlamalar ochiq bo'lganda)
    const pageTitle = document.querySelector(".sf-page-title");
    if (pageTitle) {
      const txt = pageTitle.textContent.trim();
      if (["Sozlamalar", "Настройки", "Settings"].includes(txt)) {
        pageTitle.textContent = dict.pageTitle;
      }
    }

    // 6. Chap sidebar menyu matnlari
    const navMap = {
      orders: dict.nav.orders,
      favorites: dict.nav.favorites,
      addresses: dict.nav.addresses,
      payments: dict.nav.payments,
      notifications: dict.nav.notifications,
      profile: dict.nav.profile,
      settings: dict.nav.settings,
    };
    document.querySelectorAll(".sf-nav-item").forEach((item) => {
      const key = item.dataset.tab || item.dataset.section || "";
      const textEl = item.querySelector(".sf-nav-text");
      if (textEl && navMap[key]) {
        textEl.textContent = navMap[key];
      }
    });
  }

  function applyLang(lang) {
    const next = I18N[lang] ? lang : "uz";
    localStorage.setItem("bogbon_lang", next);
    document.querySelectorAll("#langButtons button").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.lang === next);
    });
    applyDomTranslations(next);
    return next;
  }

  function applyTheme(theme) {
    const valid = ["light", "dark", "system"].includes(theme) ? theme : "light";
    localStorage.setItem("bogbon_theme", valid);
    const resolved =
      valid === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : valid;
    document.documentElement.setAttribute("data-theme", resolved);
    document.querySelectorAll("#themeButtons button").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.theme === valid);
    });
    return valid;
  }

  window.BogbonSettingsAppearance = {
    t,
    applyLang,
    applyTheme,
    renderCard() {
      const lang = getLang();
      const d = I18N[lang];
      return `
        <article class="settings-card" data-card="appearance">
          <div class="settings-card__head">
            <div><h3>${d.appTitle}</h3><p>${d.appSub}</p></div>
          </div>
          <div class="settings-seg-group">
            <div class="seg-label">${d.langLabel}</div>
            <div class="seg-buttons" id="langButtons">
              <button type="button" data-lang="uz">O‘zbekcha</button>
              <button type="button" data-lang="ru">Русский</button>
              <button type="button" data-lang="en">English</button>
            </div>
          </div>
          <div class="settings-seg-group">
            <div class="seg-label">${d.themeLabel}</div>
            <div class="seg-buttons" id="themeButtons">
              <button type="button" data-theme="light">${d.themeLight}</button>
              <button type="button" data-theme="dark">${d.themeDark}</button>
              <button type="button" data-theme="system">${d.themeSystem}</button>
            </div>
          </div>
        </article>
      `;
    },
  };
})();
