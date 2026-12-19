window.BogbonSettingsNotifications = {
  DEFAULTS: {
    in_app: true,
    push_mobile: true,
    push_desktop: false,
    sound: true,
    orders: true,
    agro_calendar: true,
    weather: true,
  },
  ITEMS: [
    ['in_app', 'Sayt bildirishnomalari'],
    ['push_mobile', 'Telefonga push-bildirishnomalar'],
    ['push_desktop', 'Kompyuterga push-bildirishnomalar'],
    ['sound', 'Ovozli bildirishnomalar'],
    ['orders', 'Buyurtmalar haqida xabarlar'],
    ['agro_calendar', 'Agro Calendar eslatmalari'],
    ['weather', 'Ob-havo ogohlantirishlari'],
  ],
  renderCard(prefs) {
    const p = { ...this.DEFAULTS, ...(prefs || {}) };
    const rows = this.ITEMS.map(
      ([k, label]) => `<label class="toggle-row"><span>${label}</span><input type="checkbox" data-pref="${k}" ${p[k] ? 'checked' : ''} /></label>`
    ).join('');
    return `
      <article class="settings-card" data-card="notifications">
        <div class="settings-card__head">
          <div><h3>Bildirishnomalar</h3><p>Har bir kanal va ogohlantirishni yoqing yoki o‘chiring</p></div>
          <button type="button" id="btnSaveNotifPrefs" class="btn-primary-sm">Saqlash</button>
        </div>
        <div class="settings-toggles" id="notifPrefsList">${rows}</div>
      </article>`;
  },
};
