window.BogbonSettingsProfile = {
  renderCard(profile) {
    return `
      <article class="settings-card" data-card="profile">
        <div class="settings-card__head">
          <div><h3>Shaxsiy ma'lumotlar</h3><p>Profil rasmi, ism-familiya, telefon va email</p></div>
          <button type="button" class="btn-edit" data-open-modal="profile">Tahrirlash</button>
        </div>
        <div class="settings-profile-summary">
          <img id="setAvatarPreview" src="${profile.avatar_url || '/assets/default-avatar.png'}" alt="Profil rasmi" class="settings-avatar" />
          <dl class="settings-kv">
            <div><dt>Ism va familiya</dt><dd id="setFullName">${profile.full_name || '—'}</dd></div>
            <div><dt>Telefon raqami</dt><dd id="setPhone">${profile.phone || '—'}</dd></div>
            <div><dt>Email</dt><dd id="setEmail">${profile.email || '—'}</dd></div>
          </dl>
        </div>
      </article>`;
  },
  modalFields(profile) {
    return `
      <label class="field"><span>Profil rasmi (URL)</span><input name="avatar_url" type="url" value="${profile.avatar_url === '/assets/default-avatar.png' ? '' : (profile.avatar_url || '')}" placeholder="https://..." /></label>
      <label class="field"><span>Ism va familiya</span><input name="full_name" type="text" required value="${profile.full_name || ''}" /></label>
      <label class="field"><span>Telefon raqami</span><input name="phone" type="tel" required value="${profile.phone || ''}" /></label>
      <label class="field"><span>Email</span><input name="email" type="email" value="${profile.email || ''}" /></label>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" data-close-modal>Bekor qilish</button>
        <button type="submit" class="btn-primary-sm">Saqlash</button>
      </div>`;
  },
};
