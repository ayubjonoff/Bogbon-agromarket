(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  const STORAGE_KEY = "bogbon_admin_session_v1";

  function readStoredSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.access_token) return parsed;
      }
      // Asosiy sayt Supabase sessiyasidan fallback o'qish
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
          const sb = JSON.parse(localStorage.getItem(k) || "null");
          const token =
            sb?.access_token || sb?.currentSession?.access_token || sb?.session?.access_token;
          if (token) return { access_token: token, refresh_token: sb?.refresh_token || "" };
        }
      }
    } catch (_) {}
    return null;
  }

  function saveSession(session) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch (_) {}
  }

  function clearSession() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  function getAccessToken() {
    const sess = readStoredSession();
    return sess?.access_token || "";
  }

  function openLoginModal(onSuccess) {
    const existing = document.getElementById("bogbonAdminAuthModal");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "bogbonAdminAuthModal";
    backdrop.style.cssText =
      "position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.55);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;";

    backdrop.innerHTML = `
      <div style="width:100%;max-width:400px;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;padding:24px;box-shadow:0 20px 45px rgba(15,23,42,0.2);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="margin:0;font-size:18px;font-weight:800;color:#0f172a;">Administrator kirishi</h3>
          <button id="bgAuthCloseBtn" type="button" style="border:none;background:none;font-size:20px;color:#64748b;cursor:pointer;">&times;</button>
        </div>
        <p style="margin:0 0 16px;font-size:13px;color:#64748b;">
          Bogbon Agromarket boshqaruv paneliga faqat ruxsat etilgan administratorlar kirishi mumkin.
        </p>
        <div id="bgAuthError" style="display:none;margin-bottom:12px;padding:10px 12px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3;color:#be123c;font-size:12.5px;font-weight:600;"></div>
        <form id="bgAuthForm" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:5px;">Email</label>
            <input id="bgAuthEmail" type="email" required placeholder="admin@bogbon.uz" style="width:100%;height:38px;padding:0 12px;border-radius:10px;border:1px solid #e2e8f0;font-size:13px;" />
          </div>
          <div>
            <label style="display:block;font-size:12.5px;font-weight:700;color:#334155;margin-bottom:5px;">Parol</label>
            <input id="bgAuthPass" type="password" required placeholder="••••••••" style="width:100%;height:38px;padding:0 12px;border-radius:10px;border:1px solid #e2e8f0;font-size:13px;" />
          </div>
          <button id="bgAuthSubmit" type="submit" style="height:40px;margin-top:4px;border:none;border-radius:10px;background:#16834a;color:#ffffff;font-size:13.5px;font-weight:700;cursor:pointer;">
            Tizimga kirish
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.querySelector("#bgAuthCloseBtn").addEventListener("click", () => backdrop.remove());
    backdrop.querySelector("#bgAuthForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = backdrop.querySelector("#bgAuthError");
      const btn = backdrop.querySelector("#bgAuthSubmit");
      const email = backdrop.querySelector("#bgAuthEmail").value.trim();
      const password = backdrop.querySelector("#bgAuthPass").value;

      errBox.style.display = "none";
      btn.disabled = true;
      btn.textContent = "Tekshirilmoqda...";

      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          errBox.textContent = data.error || "Kirish amalga oshmadi.";
          errBox.style.display = "block";
          btn.disabled = false;
          btn.textContent = "Tizimga kirish";
          return;
        }

        saveSession(data);
        backdrop.remove();
        if (typeof onSuccess === "function") onSuccess(data);
      } catch (_) {
        errBox.textContent = "Server bilan aloqa o‘rnatilmadi.";
        errBox.style.display = "block";
        btn.disabled = false;
        btn.textContent = "Tizimga kirish";
      }
    });
  }

  global.BogbonAdmin.auth = {
    getAccessToken,
    readStoredSession,
    saveSession,
    clearSession,
    openLoginModal,
  };
})(window);
