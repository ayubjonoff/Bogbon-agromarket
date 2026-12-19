window.BogbonSettingsAppearance = {
  applyLang(lang) {
    const v = ['uz', 'ru', 'en'].includes(lang) ? lang : 'uz';
    localStorage.setItem('bogbon_lang', v);
    document.documentElement.setAttribute('lang', v);
    document.querySelectorAll('#langButtons button').forEach((b) => b.classList.toggle('is-active', b.dataset.lang === v));
    return v;
  },
  applyTheme(theme) {
    const v = ['light', 'dark', 'system'].includes(theme) ? theme : 'light';
    localStorage.setItem('bogbon_theme', v);
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', v === 'system' ? (dark ? 'dark' : 'light') : v);
    document.querySelectorAll('#themeButtons button').forEach((b) => b.classList.toggle('is-active', b.dataset.theme === v));
    return v;
  },
  renderCard() {
    return `
      <article class="settings-card" data-card="appearance">
        <div class="settings-card__head"><div><h3>Til va ko‘rinish</h3><p>Interfeys tili va mavzu rejimi</p></div></div>
        <div class="settings-seg-group">
          <div class="seg-label">Til</div>
          <div class="seg-buttons" id="langButtons">
            <button type="button" data-lang="uz">O‘zbekcha</button>
            <button type="button" data-lang="ru">Русский</button>
            <button type="button" data-lang="en">English</button>
          </div>
        </div>
        <div class="settings-seg-group">
          <div class="seg-label">Ko‘rinish</div>
          <div class="seg-buttons" id="themeButtons">
            <button type="button" data-theme="light">Yorug‘ rejim</button>
            <button type="button" data-theme="dark">Qorong‘i rejim</button>
            <button type="button" data-theme="system">Tizim rejimi</button>
          </div>
        </div>
      </article>`;
  },
};
