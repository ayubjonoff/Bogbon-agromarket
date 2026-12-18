// js/account/smart-farmer-shell.js
// BOGBON SMART FARMER — Bosh sahifa UI qobig'i va xavfsiz ma'lumot adapteri
(function (global) {
  "use strict";

  const COLLAPSE_KEY = "bogbon_sf_sidebar_collapsed";

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    const s = String(url || "").trim();
    if (!s) return "";
    if (/^(https?:\/\/|\/|\.\.\/|\.\/)/i.test(s)) return escapeHtml(s);
    return "";
  }

  function formatMoneyUzs(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return "—";
    return `${Math.round(n).toLocaleString("uz-UZ")} so‘m`;
  }

  function formatTodayUz() {
    try {
      const formatted = new Intl.DateTimeFormat("uz-UZ", {
        timeZone: "Asia/Tashkent",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date());
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    } catch (_) {
      return new Date().toLocaleDateString("uz-UZ");
    }
  }

  function createIcons(root) {
    if (global.lucide && typeof global.lucide.createIcons === "function") {
      global.lucide.createIcons({ root: root || document });
    }
  }

  function init(options = {}) {
    const root = document.getElementById("sfApp");
    if (!root) return null;

    const onNavigate = typeof options.onNavigate === "function" ? options.onNavigate : null;
    const onLogout = typeof options.onLogout === "function" ? options.onLogout : null;
    const onAction = typeof options.onAction === "function" ? options.onAction : null;
    const onSearch = typeof options.onSearch === "function" ? options.onSearch : null;

    // 1. Sidebar collapse holati (localStorage)
    try {
      if (localStorage.getItem(COLLAPSE_KEY) === "1") root.classList.add("is-collapsed");
    } catch (_) {}

    const collapseBtn = root.querySelector("[data-sf-collapse]");
    if (collapseBtn) {
      collapseBtn.addEventListener("click", () => {
        const collapsed = root.classList.toggle("is-collapsed");
        try { localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0"); } catch (_) {}
      });
    }

    // 2. Mobil drawer
    const openDrawer = () => root.classList.add("is-drawer-open");
    const closeDrawer = () => root.classList.remove("is-drawer-open");

    root.querySelectorAll("[data-sf-drawer-open]").forEach((btn) => btn.addEventListener("click", openDrawer));
    root.querySelectorAll("[data-sf-drawer-close]").forEach((el) => el.addEventListener("click", closeDrawer));

    // 3. Profil menyusi
    const profileBtn = root.querySelector("[data-sf-profile-toggle]");
    const profileMenu = root.querySelector("[data-sf-profile-menu]");
    const closeProfileMenu = () => {
      if (profileMenu) profileMenu.classList.remove("is-open");
      if (profileBtn) profileBtn.setAttribute("aria-expanded", "false");
    };
    if (profileBtn && profileMenu) {
      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = profileMenu.classList.toggle("is-open");
        profileBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
      document.addEventListener("click", (e) => {
        if (!profileMenu.contains(e.target) && !profileBtn.contains(e.target)) closeProfileMenu();
      });
    }

    // 4. Escape tugmasi
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDrawer();
        closeProfileMenu();
      }
    });

    // 5. Navigatsiya eventlari (mavjud sahifa/modal switcher'ga ulash uchun)
    root.querySelectorAll("[data-sf-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-sf-nav");
        closeDrawer();
        closeProfileMenu();
        if (onNavigate) {
          onNavigate(target);
        } else {
          document.dispatchEvent(new CustomEvent("bogbon:sf-navigate", { detail: { target } }));
        }
      });
    });

    root.querySelectorAll("[data-sf-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-sf-action");
        if (onAction) {
          onAction(action);
        } else {
          document.dispatchEvent(new CustomEvent("bogbon:sf-action", { detail: { action } }));
        }
      });
    });

    const logoutBtn = root.querySelector("[data-sf-logout]");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        closeProfileMenu();
        if (onLogout) {
          onLogout();
        } else {
          document.dispatchEvent(new CustomEvent("bogbon:sf-logout"));
        }
      });
    }

    const searchInput = root.querySelector("[data-sf-search]");
    if (searchInput && onSearch) {
      searchInput.addEventListener("input", () => onSearch(searchInput.value.trim()));
    }

    // 6. Bugungi real sana (Toshkent vaqti)
    const dateEl = root.querySelector("[data-sf-today-date]");
    if (dateEl) dateEl.textContent = formatTodayUz();

    createIcons(root);

    // 7. Haqiqiy ma'lumotlarni chiqarish uchun adapter (keyingi qadamda real API/Supabase ga ulanadi)
    function bindHomeData(data = {}) {
      if (data.user) {
        const fullName = String(data.user.fullName || "").trim();
        root.querySelectorAll("[data-sf-user-name]").forEach((el) => {
          el.textContent = fullName || "Foydalanuvchi";
        });
        const greetEl = root.querySelector("[data-sf-user-greet]");
        if (greetEl) greetEl.textContent = fullName || "fermer";
        const regionEl = root.querySelector("[data-sf-region]");
        if (regionEl && data.user.region) regionEl.textContent = data.user.region;
        const avatarEl = root.querySelector("[data-sf-avatar]");
        if (avatarEl) {
          const url = safeUrl(data.user.avatarUrl);
          if (url) {
            avatarEl.innerHTML = `<img src="${url}" alt="" class="sf-avatar" />`;
          } else {
            avatarEl.textContent = (fullName[0] || "F").toUpperCase();
          }
        }
      }

      if (data.counts) {
        ["fields", "orders", "favorites", "tasks"].forEach((key) => {
          const el = root.querySelector(`[data-sf-kpi="${key}"]`);
          const hintEl = root.querySelector(`[data-sf-kpi-hint="${key}"]`);
          const val = data.counts[key];
          if (el && Number.isFinite(Number(val))) el.textContent = String(val);
          if (hintEl && data.countHints && data.countHints[key]) {
            hintEl.textContent = String(data.countHints[key]);
          }
        });
      }

      if (typeof data.unreadNotifications === "number") {
        const bellBtn = root.querySelector('.sf-icon-btn[data-sf-nav="notifications"]');
        if (bellBtn) bellBtn.classList.toggle("has-unread", data.unreadNotifications > 0);
      }

      if (Array.isArray(data.fields)) {
        const box = root.querySelector("[data-sf-fields-container]");
        if (box) {
          if (!data.fields.length) {
            box.innerHTML = `<div class="sf-empty"><div class="sf-empty-title">Hali dala qo‘shilmagan</div><div class="sf-empty-desc">“Yangi dala” tugmasi orqali birinchi dalangizni qo‘shing.</div></div>`;
          } else {
            box.innerHTML = `<div class="sf-fields-list">${data.fields.slice(0, 4).map((f) => `
              <div class="sf-field-item">
                <div class="sf-field-main">
                  <div class="sf-field-name">${escapeHtml(f.name)}</div>
                  <div class="sf-field-tags">
                    ${f.area ? `<span class="sf-tag">${escapeHtml(f.area)}</span>` : ""}
                    ${f.crop ? `<span class="sf-tag">${escapeHtml(f.crop)}</span>` : ""}
                    ${f.irrigation ? `<span class="sf-tag">${escapeHtml(f.irrigation)}</span>` : ""}
                  </div>
                </div>
                <button type="button" class="sf-btn" data-sf-field-id="${escapeHtml(f.id)}">Tafsilotlar</button>
              </div>
            `).join("")}</div>`;
          }
        }
      }

      if (Array.isArray(data.orders)) {
        const box = root.querySelector("[data-sf-orders-container]");
        if (box) {
          if (!data.orders.length) {
            box.innerHTML = `<div class="sf-empty"><div class="sf-empty-title">Buyurtmalar topilmadi</div><div class="sf-empty-desc">Katalogdan kerakli mahsulotlarni tanlab buyurtma bering.</div></div>`;
          } else {
            box.innerHTML = `
              <div class="sf-orders-wrap">
                <table class="sf-orders-table">
                  <thead><tr><th>Raqam</th><th>Mahsulot</th><th>Summa</th><th>Sana</th><th>Holat</th></tr></thead>
                  <tbody>
                    ${data.orders.slice(0, 5).map((o) => `
                      <tr>
                        <td><strong>${escapeHtml(o.number)}</strong></td>
                        <td>${escapeHtml(o.itemSummary)}</td>
                        <td>${escapeHtml(formatMoneyUzs(o.total))}</td>
                        <td>${escapeHtml(o.date)}</td>
                        <td><span class="sf-status ${escapeHtml(o.statusClass || "")}">${escapeHtml(o.statusLabel)}</span></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>`;
          }
        }
      }

      if (data.weather) {
        const w = data.weather;
        const set = (sel, txt) => {
          const el = root.querySelector(sel);
          if (el && txt !== undefined && txt !== null) el.textContent = String(txt);
        };
        set("[data-sf-hero-temp]", w.tempText);
        set("[data-sf-hero-cond]", w.condition);
        set("[data-sf-w-temp]", w.tempText);
        set("[data-sf-w-desc]", w.condition);
        set("[data-sf-w-wind]", w.wind);
        set("[data-sf-w-humidity]", w.humidity);
        if (w.region) set("[data-sf-weather-region]", w.region);
        if (Array.isArray(w.forecast) && w.forecast.length) {
          const fBox = root.querySelector("[data-sf-w-forecast]");
          if (fBox) {
            fBox.innerHTML = w.forecast.slice(0, 5).map((d) => `
              <div class="sf-forecast-day">
                <div>${escapeHtml(d.day)}</div>
                <strong>${escapeHtml(d.temp)}</strong>
              </div>
            `).join("");
          }
        }
      }

      if (data.calendar) {
        const c = data.calendar;
        ["today", "planned", "done"].forEach((k) => {
          const el = root.querySelector(`[data-sf-cal="${k}"]`);
          if (el && Number.isFinite(Number(c[k]))) el.textContent = String(c[k]);
        });
        if (Array.isArray(c.tasks)) {
          const tBox = root.querySelector("[data-sf-tasks-container]");
          if (tBox) {
            tBox.innerHTML = !c.tasks.length
              ? `<div class="sf-empty" style="padding:18px;"><div class="sf-empty-desc">Bugun uchun rejalashtirilgan agro vazifa yo‘q.</div></div>`
              : c.tasks.slice(0, 4).map((t) => `
                  <div class="sf-task-item">
                    <span>${escapeHtml(t.title)}</span>
                    <span class="sf-tag">${escapeHtml(t.dueLabel || "")}</span>
                  </div>
                `).join("");
          }
        }
      }

      if (Array.isArray(data.products)) {
        const pBox = root.querySelector("[data-sf-products-container]");
        if (pBox && data.products.length) {
          pBox.innerHTML = data.products.slice(0, 4).map((p) => {
            const img = safeUrl(p.imageUrl);
            const href = safeUrl(p.url) || "../index.html";
            const inStock = p.inStock !== false;
            return `
              <article class="sf-product-card">
                ${img ? `<img src="${img}" alt="${escapeHtml(p.name)}" class="sf-product-img" loading="lazy" />` : `<div class="sf-product-img"></div>`}
                <div class="sf-product-body">
                  <span class="sf-stock-badge ${inStock ? "" : "is-out"}">${inStock ? "Mavjud" : "Tugagan"}</span>
                  <h4 class="sf-product-name">${escapeHtml(p.name)}</h4>
                  <div class="sf-product-price">${escapeHtml(formatMoneyUzs(p.price))}</div>
                  <a class="sf-btn" href="${href}">Ko‘rish</a>
                </div>
              </article>`;
          }).join("");
        }
      }

      createIcons(root);
    }

    return { bindHomeData };
  }

  global.BogbonSmartFarmerHome = { init, escapeHtml };
})(window);
