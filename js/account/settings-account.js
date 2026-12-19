window.BogbonSettingsAccount = {
  renderCard() {
    return `
      <article class="settings-card" data-card="account">
        <div class="settings-card__head"><div><h3>Akkaunt</h3><p>Sessiyani yakunlash yoki o‘chirish so‘rovi</p></div></div>
        <div class="settings-actions-row">
          <button type="button" id="btnLogout" class="btn-secondary">Akkauntdan chiqish</button>
          <button type="button" id="btnRequestDelete" class="btn-danger-outline">Akkauntni o‘chirish uchun so‘rov yuborish</button>
        </div>
      </article>`;
  },
  modalFields() {
    return `
      <p class="modal-note">So‘rov yuborilgach, akkaunt o‘chirish jarayoni ko‘rib chiqiladi va bildirishnoma yuboriladi.</p>
      <label class="field"><span>Sabab (ixtiyoriy)</span><textarea name="reason" rows="3" placeholder="Qisqacha izoh..."></textarea></label>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" data-close-modal>Bekor qilish</button>
        <button type="submit" class="btn-danger">So‘rov yuborish</button>
      </div>`;
  },
};
