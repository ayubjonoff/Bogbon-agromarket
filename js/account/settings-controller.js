(function () {
  const PREF_KEY = 'bogbon_notif_prefs_v1';

  function getSb() {
    return window.bogbonSupabase || window.supabaseClient || null;
  }

  async function getToken() {
    const sb = getSb();
    if (sb?.auth?.getSession) {
      const { data } = await sb.auth.getSession();
      if (data?.session?.access_token) return data.session.access_token;
    }
    return localStorage.getItem('bogbon_access_token') || '';
  }

  async function apiSettings(method, payload) {
    const token = await getToken();
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    };
    if (payload) opts.body = JSON.stringify(payload);
    const res = await fetch('/api/account/settings', opts);
    return res.json().catch(() => null);
  }

  function toast(msg, err = false) {
    const el = document.getElementById('settingsToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'settings-toast' + (err ? ' is-error' : ' is-ok');
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 3200);
  }

  async function initBogbonSettings() {
    const host = document.getElementById('settingsCardsGrid');
    if (!host) return;

    const remote = await apiSettings('GET');
    const profile = remote?.profile || { full_name: 'Javlon Kamolov', phone: '+998938898808', email: '', avatar_url: '/assets/default-avatar.png' };
    const localPrefs = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
    const prefs = { ...window.BogbonSettingsNotifications.DEFAULTS, ...(remote?.preferences?.notification_prefs || {}), ...(localPrefs || {}) };

    host.innerHTML = [
      window.BogbonSettingsProfile.renderCard(profile),
      window.BogbonSettingsSecurity.renderCard(),
      window.BogbonSettingsNotifications.renderCard(prefs),
      window.BogbonSettingsAppearance.renderCard(),
      window.BogbonSettingsAccount.renderCard(),
    ].join('');

    const lang = window.BogbonSettingsAppearance.applyLang(localStorage.getItem('bogbon_lang') || remote?.preferences?.lang || 'uz');
    const theme = window.BogbonSettingsAppearance.applyTheme(localStorage.getItem('bogbon_theme') || remote?.preferences?.theme || 'light');
    await apiSettings('POST', { action: 'update_preferences', lang, theme, notification_prefs: prefs });

    const modal = document.getElementById('settingsModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('settingsModalForm');

    const openModal = (mode) => {
      form.dataset.mode = mode;
      if (mode === 'profile') { title.textContent = 'Shaxsiy ma\'lumotlar'; form.innerHTML = window.BogbonSettingsProfile.modalFields(profile); }
      if (mode === 'password') { title.textContent = 'Parolni o‘zgartirish'; form.innerHTML = window.BogbonSettingsSecurity.modalFields(); }
      if (mode === 'delete') { title.textContent = 'Akkauntni o‘chirish so‘rovi'; form.innerHTML = window.BogbonSettingsAccount.modalFields(); }
      modal.hidden = false;
    };

    host.addEventListener('click', async (e) => {
      const mBtn = e.target.closest('[data-open-modal]');
      if (mBtn) return openModal(mBtn.dataset.openModal);

      const langBtn = e.target.closest('#langButtons button');
      if (langBtn) {
        const nextLang = window.BogbonSettingsAppearance.applyLang(langBtn.dataset.lang);
        await apiSettings('POST', { action: 'update_preferences', lang: nextLang });
        return toast('Til saqlandi.');
      }

      const themeBtn = e.target.closest('#themeButtons button');
      if (themeBtn) {
        const nextTheme = window.BogbonSettingsAppearance.applyTheme(themeBtn.dataset.theme);
        await apiSettings('POST', { action: 'update_preferences', theme: nextTheme });
        return toast('Ko‘rinish saqlandi.');
      }

      if (e.target.closest('#btnSaveNotifPrefs')) {
        const next = {};
        document.querySelectorAll('#notifPrefsList input[data-pref]').forEach((i) => { next[i.dataset.pref] = i.checked; });
        localStorage.setItem(PREF_KEY, JSON.stringify(next));
        if (window.BogbonNotifications?.savePrefs) await window.BogbonNotifications.savePrefs(next);
        await apiSettings('POST', { action: 'update_preferences', notification_prefs: next });
        return toast('Bildirishnoma sozlamalari saqlandi.');
      }

      if (e.target.closest('#btnSignOutAll')) {
        await getSb()?.auth?.signOut?.({ scope: 'global' });
        window.location.href = '/login.html';
      }
      if (e.target.closest('#btnLogout')) {
        await getSb()?.auth?.signOut?.({ scope: 'local' });
        window.location.href = '/login.html';
      }
      if (e.target.closest('#btnRequestDelete')) return openModal('delete');
    });

    modal?.addEventListener('click', (e) => { if (e.target.closest('[data-close-modal]')) modal.hidden = true; });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const mode = form.dataset.mode;
      const fd = new FormData(form);
      const sb = getSb();

      if (mode === 'profile') {
        const payload = {
          action: 'update_profile',
          full_name: String(fd.get('full_name') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          avatar_url: String(fd.get('avatar_url') || '').trim() || '/assets/default-avatar.png',
          email: String(fd.get('email') || '').trim(),
        };
        const r = await apiSettings('POST', payload);
        if (!r?.ok) return toast(r?.error || 'Saqlashda xato', true);
        Object.assign(profile, payload);
        document.getElementById('setFullName').textContent = profile.full_name;
        document.getElementById('setPhone').textContent = profile.phone;
        document.getElementById('setEmail').textContent = profile.email || '—';
        document.getElementById('setAvatarPreview').src = profile.avatar_url;
        modal.hidden = true;
        return toast('Ma\'lumotlar yangilandi.');
      }

      if (mode === 'password') {
        const cur = String(fd.get('current_password') || '');
        const next = String(fd.get('new_password') || '');
        const conf = String(fd.get('confirm_password') || '');
        if (next !== conf) return toast('Yangi parollar mos kelmadi.', true);
        if (sb?.auth?.signInWithPassword && profile.email) {
          const { error: reErr } = await sb.auth.signInWithPassword({ email: profile.email, password: cur });
          if (reErr) return toast('Joriy parol noto‘g‘ri.', true);
        }
        const { error: upErr } = await sb.auth.updateUser({ password: next });
        if (upErr) return toast(upErr.message, true);
        modal.hidden = true;
        return toast('Parol o‘zgartirildi.');
      }

      if (mode === 'delete') {
        const r = await apiSettings('POST', { action: 'request_deletion', reason: String(fd.get('reason') || '').trim() });
        if (!r?.ok) return toast(r?.error || 'So‘rov yuborilmadi', true);
        modal.hidden = true;
        return toast('Akkauntni o‘chirish so‘rovi yuborildi.');
      }
    });
  }

  window.initBogbonSettings = initBogbonSettings;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBogbonSettings);
  else initBogbonSettings();
})();
