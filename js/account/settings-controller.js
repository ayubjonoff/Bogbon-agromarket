(function () {
  function getSb() {
    return window.bogbonSupabase || window.supabaseClient || null;
  }

  function getInitials(name) {
    const parts = String(name || 'JK').trim().split(/\s+/);
    return (parts[0]?.[0] || 'J').toUpperCase() + (parts[1]?.[0] || parts[0]?.[1] || 'K').toUpperCase();
  }

  function renderAvatar(profile) {
    const url = profile.avatar_url;
    if (url && !url.includes('default-avatar.png')) {
      return `<img id="setAvatarPreview" src="${url}" alt="" class="settings-avatar" onerror="this.outerHTML='<div id=\\'setAvatarPreview\\' class=\\'settings-avatar-fallback\\'>${getInitials(profile.full_name)}</div>'" />`;
    }
    return `<div id="setAvatarPreview" class="settings-avatar-fallback">${getInitials(profile.full_name)}</div>`;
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

    const sb = getSb();
    let user = null;
    if (sb?.auth?.getUser) {
      const { data } = await sb.auth.getUser();
      user = data?.user || null;
    }
    const meta = user?.user_metadata || {};
    const profile = {
      full_name: meta.full_name || 'Javlon Kamolov',
      phone: meta.phone || '+998938898808',
      email: user?.email || meta.email || '',
      avatar_url: meta.avatar_url || '',
    };

    host.innerHTML = `
      <article class="settings-card" data-card="profile">
        <div class="settings-card__head">
          <div><h3>Shaxsiy ma'lumotlar</h3><p>Profil rasmi, ism-familiya, telefon va email</p></div>
          <button type="button" class="btn-edit" data-open-modal="profile">Tahrirlash</button>
        </div>
        <div class="settings-profile-summary">
          ${renderAvatar(profile)}
          <dl class="settings-kv">
            <div><dt>Ism va familiya</dt><dd id="setFullName">${profile.full_name}</dd></div>
            <div><dt>Telefon raqami</dt><dd id="setPhone">${profile.phone}</dd></div>
            <div><dt>Email</dt><dd id="setEmail">${profile.email || 'Kiritilmagan'}</dd></div>
          </dl>
        </div>
      </article>
      ${window.BogbonSettingsSecurity.renderCard()}
      ${window.BogbonSettingsAppearance.renderCard()}
      ${window.BogbonSettingsAccount.renderCard()}
    `;

    const applyLang = window.BogbonSettingsAppearance.applyLang;
    const applyTheme = window.BogbonSettingsAppearance.applyTheme;
    applyLang(localStorage.getItem('bogbon_lang') || meta.lang || 'uz');
    applyTheme(localStorage.getItem('bogbon_theme') || meta.theme || 'light');

    const modal = document.getElementById('settingsModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('settingsModalForm');

    const openModal = (mode) => {
      form.dataset.mode = mode;
      if (mode === 'profile') {
        title.textContent = "Shaxsiy ma'lumotlar";
        form.innerHTML = window.BogbonSettingsProfile.modalFields({ ...profile, avatar_url: profile.avatar_url || '' });
      } else if (mode === 'password') {
        title.textContent = "Parolni o‘zgartirish";
        form.innerHTML = window.BogbonSettingsSecurity.modalFields();
      } else if (mode === 'delete') {
        title.textContent = "Akkauntni o‘chirish so‘rovi";
        form.innerHTML = window.BogbonSettingsAccount.modalFields();
      }
      modal.hidden = false;
    };

    host.addEventListener('click', async (e) => {
      const mBtn = e.target.closest('[data-open-modal]');
      if (mBtn) return openModal(mBtn.dataset.openModal);

      const langBtn = e.target.closest('#langButtons button');
      if (langBtn) {
        const nextLang = applyLang(langBtn.dataset.lang);
        if (sb?.auth?.updateUser) await sb.auth.updateUser({ data: { lang: nextLang } });
        return toast('Til saqlandi. To‘liq tarjima uchun sahifa tayyorlanmoqda.');
      }

      const themeBtn = e.target.closest('#themeButtons button');
      if (themeBtn) {
        const nextTheme = applyTheme(themeBtn.dataset.theme);
        if (sb?.auth?.updateUser) await sb.auth.updateUser({ data: { theme: nextTheme } });
        return toast('Ko‘rinish rejimi butun kabinetga qo‘llandi.');
      }

      if (e.target.closest('#btnSignOutAll')) {
        await sb?.auth?.signOut?.({ scope: 'global' });
        window.location.href = '/login.html';
      }
      if (e.target.closest('#btnLogout')) {
        await sb?.auth?.signOut?.({ scope: 'local' });
        window.location.href = '/login.html';
      }
      if (e.target.closest('#btnRequestDelete')) return openModal('delete');
    });

    modal?.addEventListener('click', (e) => { if (e.target.closest('[data-close-modal]')) modal.hidden = true; });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const mode = form.dataset.mode;
      const fd = new FormData(form);

      if (mode === 'profile') {
        const nextName = String(fd.get('full_name') || '').trim();
        const nextPhone = String(fd.get('phone') || '').trim();
        const nextAvatar = String(fd.get('avatar_url') || '').trim();
        const nextEmail = String(fd.get('email') || '').trim();
        const payload = { data: { full_name: nextName, phone: nextPhone, avatar_url: nextAvatar, email: nextEmail } };
        if (nextEmail && nextEmail !== user?.email) payload.email = nextEmail;

        if (sb?.auth?.updateUser) {
          const { error } = await sb.auth.updateUser(payload);
          if (error) return toast(error.message, true);
        }
        profile.full_name = nextName;
        profile.phone = nextPhone;
        profile.avatar_url = nextAvatar;
        profile.email = nextEmail;
        document.getElementById('setFullName').textContent = nextName;
        document.getElementById('setPhone').textContent = nextPhone;
        document.getElementById('setEmail').textContent = nextEmail || 'Kiritilmagan';
        const oldAv = document.getElementById('setAvatarPreview');
        if (oldAv) oldAv.outerHTML = renderAvatar(profile);
        modal.hidden = true;
        return toast("Ma'lumotlar Supabase’ga saqlandi.");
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
        if (sb?.auth?.updateUser) {
          await sb.auth.updateUser({
            data: { deletion_requested_at: new Date().toISOString(), deletion_reason: String(fd.get('reason') || '').trim() },
          });
        }
        modal.hidden = true;
        return toast('Akkauntni o‘chirish so‘rovi qabul qilindi.');
      }
    });
  }

  window.initBogbonSettings = initBogbonSettings;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBogbonSettings);
  else initBogbonSettings();
})();
