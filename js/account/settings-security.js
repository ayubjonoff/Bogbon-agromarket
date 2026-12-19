window.BogbonSettingsSecurity = {
  renderCard() {
    return `
      <article class="settings-card" data-card="security">
        <div class="settings-card__head">
          <div><h3>Xavfsizlik</h3><p>Parolni yangilash va faol sessiyalar</p></div>
          <button type="button" class="btn-edit" data-open-modal="password">Parolni o‘zgartirish</button>
        </div>
        <div class="settings-actions-row">
          <button type="button" id="btnSignOutAll" class="btn-secondary">Barcha qurilmalardan chiqish</button>
        </div>
      </article>`;
  },
  modalFields() {
    return `
      <label class="field"><span>Joriy parol</span><input name="current_password" type="password" required autocomplete="current-password" /></label>
      <label class="field"><span>Yangi parol</span><input name="new_password" type="password" required minlength="6" autocomplete="new-password" /></label>
      <label class="field"><span>Yangi parolni tasdiqlash</span><input name="confirm_password" type="password" required minlength="6" autocomplete="new-password" /></label>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" data-close-modal>Bekor qilish</button>
        <button type="submit" class="btn-primary-sm">Yangilash</button>
      </div>`;
  },
};
