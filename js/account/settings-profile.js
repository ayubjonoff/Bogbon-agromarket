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
    const parts = String(name || 'JK').trim().split(/\s+/).filter(Boolean);
    const first = (parts[0]?.[0] || 'J').toUpperCase();
    const second = (parts[1]?.[0] || parts[0]?.[1] || 'K').toUpperCase();
    return first + second;
  }

  function renderAvatar(profile) {
    const url = String(profile?.avatar_url || '').trim();
    const initials = getInitials(profile?.full_name);
    if (url && !url.includes('default-avatar.png')) {
      return `<img id="setAvatarPreview" src="${esc(url)}" alt="" class="settings-avatar" onerror="this.outerHTML='<div id=\\'setAvatarPreview\\' class=\\'settings-avatar-fallback\\'>${initials}</div>'" />`;
    }
    return `<div id="setAvatarPreview" class="settings-avatar-fallback">${initials}</div>`;
  }

  window.BogbonSettingsProfile = {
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
              <div><dt>Telefon raqami</dt><dd id="setPhone">${esc(profile.phone) || '—'}</dd></div>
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
          <div style="display:flex;align-items:center;gap:12px;">
            <div id="modalAvatarBox" style="width:56px;height:56px;border-radius:14px;overflow:hidden;border:1px solid var(--sf-border-strong, rgba(23,76,53,0.18));background:var(--sf-light, #e6f0e8);display:grid;place-items:center;flex-shrink:0;">
              ${hasImg
                ? `<img id="modalAvatarImg" src="${esc(url)}" alt="" style="width:100%;height:100%;object-fit:cover;" />`
                : `<span id="modalAvatarInitials" style="font-weight:800;color:var(--sf-primary, #174c35);">${initials}</span>`
              }
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label for="inpAvatarFile" class="btn-secondary" style="cursor:pointer;">Rasm tanlash</label>
              <input id="inpAvatarFile" type="file" accept="image/png,image/jpeg,image/webp" hidden />
              <button type="button" id="btnClearAvatar" class="btn-danger-outline" style="height:38px;">O‘chirish</button>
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
