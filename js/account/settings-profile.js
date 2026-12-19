(function () {
  function esc(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getInitials(name) {
    const clean = String(name || 'F').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const first = (parts[0]?.[0] || 'F').toUpperCase();
    const second = (parts[1]?.[0] || parts[0]?.[1] || '').toUpperCase();
    return first + second;
  }

  function formatPhone(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('998')) {
      return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
    }
    return String(raw || '').trim() || '—';
  }

  function renderAvatar(profile) {
    const url = String(profile?.avatar_url || '').trim();
    const initials = getInitials(profile?.full_name);
    if (url && !url.includes('default-avatar.png')) {
      return `<img id="setAvatarPreview" src="${esc(url)}" data-initials="${esc(initials)}" alt="" class="settings-avatar" />`;
    }
    return `<div id="setAvatarPreview" class="settings-avatar-fallback">${esc(initials)}</div>`;
  }

  window.BogbonSettingsProfile = {
    getInitials,
    formatPhone,
    renderAvatar,

    renderCard(profile = {}) {
      return `
        <article class="settings-card" data-card="profile">
          <div class="settings-card__head">
            <div>
              <h3>Shaxsiy ma'lumotlar</h3>
              <p>Profil rasmi, ism-familiya, telefon va email</p>
            </div>
            <button type="button" class="btn-edit" data-open-modal="profile">Tahrirlash</button>
          </div>
          <div class="settings-profile-summary">
            ${renderAvatar(profile)}
            <dl class="settings-kv">
              <div><dt>Ism va familiya</dt><dd id="setFullName">${esc(profile.full_name) || '—'}</dd></div>
              <div><dt>Telefon raqami</dt><dd id="setPhone">${esc(formatPhone(profile.phone))}</dd></div>
              <div><dt>Email</dt><dd id="setEmail">${esc(profile.email) || 'Kiritilmagan'}</dd></div>
            </dl>
          </div>
        </article>`;
    },

    modalFields(profile = {}) {
      const url = String(profile.avatar_url || '').trim();
      const hasImg = url && !url.includes('default-avatar.png');
      const initials = getInitials(profile.full_name);

      return `
        <div class="field">
          <span>Profil rasmi</span>
          <div class="modal-avatar-row">
            <div id="modalAvatarBox" class="modal-avatar-box">
              ${hasImg
                ? `<img id="modalAvatarImg" src="${esc(url)}" data-initials="${esc(initials)}" alt="" />`
                : `<span id="modalAvatarInitials" class="modal-avatar-initials">${esc(initials)}</span>`
              }
            </div>
            <div class="modal-avatar-actions">
              <button type="button" id="btnPickAvatar" class="btn-secondary">Rasm tanlash</button>
              <button type="button" id="btnClearAvatar" class="btn-danger-outline">O‘chirish</button>
            </div>
          </div>
          <input type="hidden" name="avatar_url" id="inpAvatarHidden" value="${esc(hasImg ? url : '')}" />
        </div>

        <label class="field">
          <span>Ism va familiya</span>
          <input name="full_name" type="text" required value="${esc(profile.full_name || '')}" />
        </label>

        <label class="field">
          <span>Telefon raqami</span>
          <input name="phone" type="tel" required value="${esc(profile.phone || '')}" />
        </label>

        <label class="field">
          <span>Email</span>
          <input name="email" type="email" placeholder="example@gmail.com" value="${esc(profile.email || '')}" />
        </label>

        <div class="modal-actions">
          <button type="button" class="btn-secondary" data-close-modal>Bekor qilish</button>
          <button type="submit" class="btn-primary-sm">Saqlash</button>
        </div>`;
    },
  };
})();
