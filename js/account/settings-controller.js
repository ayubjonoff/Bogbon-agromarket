(function () {
  function getSb() {
    return window.bogbonSupabase || window.supabaseClient || null;
  }

  function isSyntheticEmail(email) {
    return /^bogbon\.\d+@gmail\.com$/i.test(String(email || '').trim());
  }

  function getInitials(name) {
    const clean = String(name || 'JK').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const first = (parts[0]?.[0] || 'J').toUpperCase();
    const second = (parts[1]?.[0] || parts[0]?.[1] || 'K').toUpperCase();
    return first + second;
  }

  function escapeAttr(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderAvatar(profile) {
    const url = String(profile.avatar_url || '').trim();
    const initials = getInitials(profile.full_name);
    if (url && !url.includes('default-avatar.png')) {
      return `<img id="setAvatarPreview" src="${escapeAttr(url)}" alt="" class="settings-avatar" onerror="this.outerHTML='<div id=\\'setAvatarPreview\\' class=\\'settings-avatar-fallback\\'>${initials}</div>'" />`;
    }
    return `<div id="setAvatarPreview" class="settings-avatar-fallback">${initials}</div>`;
  }

  function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Yaroqsiz rasm fayli.'));
        img.onload = () => {
          const max = 180;
          let { width, height } = img;
          if (width > height && width > max) {
            height = Math.round((height * max) / width);
            width = max;
          } else if (height > max) {
            width = Math.round((width * max) / height);
            height = max;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function toast(msg, err = false) {
    const el = document.getElementById('settingsToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'settings-toast' + (err ? ' is-error' : ' is-ok');
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 3500);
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
    const authEmail = String(user?.email || '').trim().toLowerCase();
    const savedContactEmail = String(meta.contact_email || meta.email || '').trim().toLowerCase();
    const profile = {
      full_name: meta.full_name || 'Javlon Kamolov',
      phone: meta.phone || '+998938898808',
      email: savedContactEmail || (isSyntheticEmail(authEmail) ? '' : authEmail),
      avatar_url: meta.avatar_url || '',
    };

    host.innerHTML = `
      ${window.BogbonSettingsProfile.renderCard(profile)}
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
        form.innerHTML = window.BogbonSettingsProfile.modalFields({
          ...profile,
          avatar_url: profile.avatar_url || '',
        });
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
        if (sb?.auth?.updateUser) {
          const { error } = await sb.auth.updateUser({ data: { lang: nextLang } });
          if (error) return toast(error.message, true);
        }
        return toast('Til saqlandi.');
      }

      const themeBtn = e.target.closest('#themeButtons button');
      if (themeBtn) {
        const nextTheme = applyTheme(themeBtn.dataset.theme);
        if (sb?.auth?.updateUser) {
          const { error } = await sb.auth.updateUser({ data: { theme: nextTheme } });
          if (error) return toast(error.message, true);
        }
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

    modal?.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-modal]')) modal.hidden = true;
    });

    form?.addEventListener('click', (e) => {
      // DOM'dan tashqarida yaratiladigan file input — scanner-multi-camera.js uni ushlamaydi
      if (e.target.closest('#btnPickAvatar')) {
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.accept = 'image/png,image/jpeg,image/webp';
        picker.addEventListener('change', async () => {
          const file = picker.files?.[0];
          if (!file) return;
          try {
            const dataUrl = await compressAvatarFile(file);
            const hidden = document.getElementById('inpAvatarHidden');
            const box = document.getElementById('modalAvatarBox');
            if (hidden) hidden.value = dataUrl;
            if (box) {
              box.innerHTML = `<img id="modalAvatarImg" src="${dataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;" />`;
            }
          } catch (err) {
            toast(err.message || 'Rasm yuklashda xato.', true);
          }
        });
        picker.click();
        return;
      }

      if (e.target.closest('#btnClearAvatar')) {
        const hidden = document.getElementById('inpAvatarHidden');
        const box = document.getElementById('modalAvatarBox');
        if (hidden) hidden.value = '';
        if (box) {
          box.innerHTML = `<span id="modalAvatarInitials" style="font-weight:800;color:var(--sf-primary, #174c35);">${getInitials(profile.full_name)}</span>`;
        }
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const mode = form.dataset.mode;
      const fd = new FormData(form);

      if (mode === 'profile') {
        const nextName = String(fd.get('full_name') || '').trim();
        const nextPhone = String(fd.get('phone') || '').trim();
        const nextAvatar = String(fd.get('avatar_url') || '').trim();
        const nextEmail = String(fd.get('email') || '').trim().toLowerCase();

        if (!sb?.auth?.updateUser) {
          return toast('Supabase ulanmagan.', true);
        }

        // 1-qadam: user_metadata (422 bermaydi, contact_email shu yerda saqlanadi)
        const { error: metaErr } = await sb.auth.updateUser({
          data: {
            full_name: nextName,
            phone: nextPhone,
            avatar_url: nextAvatar,
            contact_email: nextEmail,
          },
        });
        if (metaErr) return toast(metaErr.message, true);

        // 2-qadam: user_profiles jadvaliga ham saqlash
        if (user?.id && sb.from) {
          try {
            await sb
              .from('user_profiles')
              .upsert(
                {
                  id: user.id,
                  full_name: nextName,
                  phone: nextPhone,
                  avatar_url: nextAvatar || null,
                },
                { onConflict: 'id' }
              );
          } catch (_) {
            // user_profiles jadvali/RLS bo'lmasa metadata saqlangani saqlanib qoladi
          }
        }

        // 3-qadam: Auth email faqat haqiqiy (ichki bo'lmagan) email bo'lsa o'zgartiriladi
        let emailNote = '';
        if (nextEmail && authEmail && !isSyntheticEmail(authEmail) && nextEmail !== authEmail) {
          const { error: emailErr } = await sb.auth.updateUser({ email: nextEmail });
          if (emailErr) {
            emailNote = ' (Aloqa emaili saqlandi, lekin Auth email o‘zgarmadi: ' + emailErr.message + ')';
          }
        }

        profile.full_name = nextName;
        profile.phone = nextPhone;
        profile.avatar_url = nextAvatar;
        profile.email = nextEmail;

        const nameEl = document.getElementById('setFullName');
        const phoneEl = document.getElementById('setPhone');
        const emailEl = document.getElementById('setEmail');
        if (nameEl) nameEl.textContent = nextName;
        if (phoneEl) phoneEl.textContent = nextPhone;
        if (emailEl) emailEl.textContent = nextEmail || 'Kiritilmagan';

        const oldAv = document.getElementById('setAvatarPreview');
        if (oldAv) oldAv.outerHTML = renderAvatar(profile);

        modal.hidden = true;
        return toast("Ma'lumotlar saqlandi." + emailNote);
      }

      if (mode === 'password') {
        const cur = String(fd.get('current_password') || '');
        const next = String(fd.get('new_password') || '');
        const conf = String(fd.get('confirm_password') || '');
        if (next !== conf) return toast('Yangi parollar mos kelmadi.', true);
        if (sb?.auth?.signInWithPassword && user?.email) {
          const { error: reErr } = await sb.auth.signInWithPassword({ email: user.email, password: cur });
          if (reErr) return toast('Joriy parol noto‘g‘ri.', true);
        }
        const { error: upErr } = await sb.auth.updateUser({ password: next });
        if (upErr) return toast(upErr.message, true);
        modal.hidden = true;
        return toast('Parol o‘zgartirildi.');
      }

      if (mode === 'delete') {
        if (sb?.auth?.updateUser) {
          const { error } = await sb.auth.updateUser({
            data: {
              deletion_requested_at: new Date().toISOString(),
              deletion_reason: String(fd.get('reason') || '').trim(),
            },
          });
          if (error) return toast(error.message, true);
        }
        modal.hidden = true;
        return toast('Akkauntni o‘chirish so‘rovi qabul qilindi.');
      }
    });
  }

  window.initBogbonSettings = initBogbonSettings;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBogbonSettings);
  } else {
    initBogbonSettings();
  }
})();
