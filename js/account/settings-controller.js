(function () {
  function getSb() {
    return window.bogbonSupabase || window.supabaseClient || null;
  }

  function isSyntheticEmail(email) {
    return /^bogbon\.\d+@gmail\.com$/i.test(String(email || '').trim());
  }

  function escapeAttr(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getInitials(name) {
    return window.BogbonSettingsProfile.getInitials(name);
  }

  function formatPhone(raw) {
    return window.BogbonSettingsProfile.formatPhone(raw);
  }

  function attachAvatarFallback(imgEl, initials, className) {
    if (!imgEl || imgEl.tagName !== 'IMG') return;
    imgEl.addEventListener('error', () => {
      const div = document.createElement('div');
      if (imgEl.id) div.id = imgEl.id;
      div.className = className;
      div.textContent = initials;
      imgEl.replaceWith(div);
    }, { once: true });
  }

  function syncHeaderProfile(profile) {
    const url = String(profile.avatar_url || '').trim();
    const hasImg = url && !url.includes('default-avatar.png');
    const initials = getInitials(profile.full_name);

    const candidates = new Set([
      ...document.querySelectorAll('.sf-avatar, #headerAvatar, #topAvatar, #navAvatar, #userAvatar'),
    ]);
    document.querySelectorAll('.sf-profile-btn').forEach((btn) => {
      const first = btn.firstElementChild;
      if (first && !first.classList.contains('sf-profile-name') && first.tagName !== 'SVG') {
        candidates.add(first);
      }
    });

    candidates.forEach((el) => {
      if (el.id === 'setAvatarPreview' || el.id === 'modalAvatarBox') return;
      const appliedKey = hasImg ? url : `initials:${initials}`;
      if (
        el.dataset.sfAvatarKey === appliedKey &&
        (!hasImg || el.querySelector('img') || el.tagName === 'IMG')
      ) {
        return;
      }
      el.dataset.sfAvatarKey = appliedKey;

      if (el.tagName === 'IMG') {
        if (hasImg) {
          el.src = url;
          el.addEventListener('error', () => {
            const div = document.createElement('div');
            div.className = el.className;
            div.dataset.sfAvatarKey = `initials:${initials}`;
            div.textContent = initials;
            el.replaceWith(div);
          }, { once: true });
        } else {
          const div = document.createElement('div');
          div.className = el.className;
          div.dataset.sfAvatarKey = appliedKey;
          div.textContent = initials;
          el.replaceWith(div);
        }
        return;
      }

      el.style.overflow = 'hidden';
      if (hasImg) {
        el.innerHTML = `<img src="${escapeAttr(url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;" />`;
        const img = el.querySelector('img');
        if (img) {
          img.addEventListener('error', () => {
            el.dataset.sfAvatarKey = `initials:${initials}`;
            el.textContent = initials;
          }, { once: true });
        }
      } else {
        el.textContent = initials;
      }
    });

    if (profile.full_name) {
      document.querySelectorAll('.sf-profile-name').forEach((el) => {
        if (el.textContent !== profile.full_name) el.textContent = profile.full_name;
      });
    }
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

    // Eski til sozlamasini tozalash — kabinet doim o'zbek tilida
    localStorage.removeItem('bogbon_lang');
    document.documentElement.lang = 'uz';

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
      full_name: meta.full_name || '',
      phone: meta.phone || '',
      email: savedContactEmail || (isSyntheticEmail(authEmail) ? '' : authEmail),
      avatar_url: meta.avatar_url || '',
    };

    host.innerHTML = `
      ${window.BogbonSettingsProfile.renderCard(profile)}
      ${window.BogbonSettingsAppearance.renderCard()}
      ${window.BogbonSettingsSecurity.renderCard()}
    `;

    attachAvatarFallback(
      document.getElementById('setAvatarPreview'),
      getInitials(profile.full_name),
      'settings-avatar-fallback'
    );
    syncHeaderProfile(profile);
    setTimeout(() => syncHeaderProfile(profile), 600);
    setTimeout(() => syncHeaderProfile(profile), 2000);

    const applyTheme = window.BogbonSettingsAppearance.applyTheme;
    applyTheme(localStorage.getItem('bogbon_theme') || meta.theme || 'light');

    const modal = document.getElementById('settingsModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('settingsModalForm');

    const openModal = (mode) => {
      if (!modal || !title || !form) return;
      form.dataset.mode = mode;
      if (mode === 'profile') {
        title.textContent = "Shaxsiy ma'lumotlar";
        form.innerHTML = window.BogbonSettingsProfile.modalFields(profile);
        attachAvatarFallback(
          document.getElementById('modalAvatarImg'),
          getInitials(profile.full_name),
          'modal-avatar-initials'
        );
      } else if (mode === 'password') {
        title.textContent = 'Parolni o‘zgartirish';
        form.innerHTML = window.BogbonSettingsSecurity.modalFields();
      }
      modal.hidden = false;
    };

    if (host.dataset.settingsBound === '1') return;
    host.dataset.settingsBound = '1';

    host.addEventListener('click', async (e) => {
      const mBtn = e.target.closest('[data-open-modal]');
      if (mBtn) return openModal(mBtn.dataset.openModal);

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
        if (sb?.auth?.signOut) {
          const { error } = await sb.auth.signOut({ scope: 'global' });
          if (error) return toast(error.message, true);
        }
        window.location.href = '/login.html';
        return;
      }

      if (e.target.closest('#btnLogout')) {
        if (sb?.auth?.signOut) {
          const { error } = await sb.auth.signOut({ scope: 'local' });
          if (error) return toast(error.message, true);
        }
        window.location.href = '/login.html';
      }
    });

    modal?.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-modal]')) modal.hidden = true;
    });

    form?.addEventListener('click', (e) => {
      // Off-DOM file input — scanner-multi-camera.js uni ushlamaydi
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
              box.innerHTML = `<img id="modalAvatarImg" src="${dataUrl}" alt="" />`;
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
          box.innerHTML = `<span id="modalAvatarInitials" class="modal-avatar-initials">${escapeAttr(getInitials(profile.full_name))}</span>`;
        }
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const mode = form.dataset.mode;
      const fd = new FormData(form);
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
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

          // 2-qadam: user_profiles jadvaliga ham yozish
          if (user?.id && sb.from) {
            try {
              await sb.from('user_profiles').upsert(
                {
                  id: user.id,
                  full_name: nextName,
                  phone: nextPhone,
                  avatar_url: nextAvatar || null,
                },
                { onConflict: 'id' }
              );
            } catch (_) {}
          }

          // 3-qadam: Auth email faqat haqiqiy (ichki bo'lmagan) email bo'lsa yangilanadi
          let emailNote = '';
          if (nextEmail && authEmail && !isSyntheticEmail(authEmail) && nextEmail !== authEmail) {
            const { error: emailErr } = await sb.auth.updateUser({ email: nextEmail });
            if (emailErr) {
              emailNote = ' (Aloqa emaili saqlandi, lekin kirish emaili o‘zgarmadi: ' + emailErr.message + ')';
            }
          }

          profile.full_name = nextName;
          profile.phone = nextPhone;
          profile.avatar_url = nextAvatar;
          profile.email = nextEmail;

          const nameEl = document.getElementById('setFullName');
          const phoneEl = document.getElementById('setPhone');
          const emailEl = document.getElementById('setEmail');
          if (nameEl) nameEl.textContent = nextName || '—';
          if (phoneEl) phoneEl.textContent = formatPhone(nextPhone);
          if (emailEl) emailEl.textContent = nextEmail || 'Kiritilmagan';

          const oldAv = document.getElementById('setAvatarPreview');
          if (oldAv) {
            oldAv.outerHTML = window.BogbonSettingsProfile.renderAvatar(profile);
            attachAvatarFallback(
              document.getElementById('setAvatarPreview'),
              getInitials(profile.full_name),
              'settings-avatar-fallback'
            );
          }
          syncHeaderProfile(profile);

          modal.hidden = true;
          return toast("Ma'lumotlar saqlandi." + emailNote);
        }

        if (mode === 'password') {
          const cur = String(fd.get('current_password') || '');
          const next = String(fd.get('new_password') || '');
          const conf = String(fd.get('confirm_password') || '');
          if (next.length < 6) return toast('Yangi parol kamida 6 ta belgidan iborat bo‘lishi kerak.', true);
          if (next !== conf) return toast('Yangi parollar mos kelmadi.', true);

          if (!sb?.auth?.updateUser) {
            return toast('Supabase ulanmagan.', true);
          }
          if (sb.auth.signInWithPassword && user?.email) {
            const { error: reErr } = await sb.auth.signInWithPassword({ email: user.email, password: cur });
            if (reErr) return toast('Joriy parol noto‘g‘ri.', true);
          }
          const { error: upErr } = await sb.auth.updateUser({ password: next });
          if (upErr) return toast(upErr.message, true);

          modal.hidden = true;
          return toast('Parol o‘zgartirildi.');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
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
