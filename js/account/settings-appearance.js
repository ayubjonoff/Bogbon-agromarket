(function () {
  const VALID_THEMES = ['light', 'dark', 'system'];
  const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getTheme() {
    const saved = localStorage.getItem('bogbon_theme');
    return VALID_THEMES.includes(saved) ? saved : 'light';
  }

  function resolveTheme(theme) {
    if (theme === 'system') {
      return media && media.matches ? 'dark' : 'light';
    }
    return theme;
  }

  function applyTheme(theme) {
    const valid = VALID_THEMES.includes(theme) ? theme : 'light';
    localStorage.setItem('bogbon_theme', valid);
    document.documentElement.setAttribute('data-theme', resolveTheme(valid));
    document.querySelectorAll('#themeButtons button').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.theme === valid);
    });
    return valid;
  }

  if (media && typeof media.addEventListener === 'function') {
    media.addEventListener('change', () => {
      if (getTheme() === 'system') {
        document.documentElement.setAttribute('data-theme', resolveTheme('system'));
      }
    });
  }

  window.BogbonSettingsAppearance = {
    getTheme,
    applyTheme,
    renderCard() {
      return `
        <article class="settings-card" data-card="appearance">
          <div class="settings-card__head">
            <div>
              <h3>Ko‘rinish</h3>
              <p>Kabinet mavzu rejimini tanlang</p>
            </div>
          </div>
          <div class="seg-label">Mavzu rejimi</div>
          <div class="seg-buttons" id="themeButtons">
            <button type="button" data-theme="light">Yorug‘ rejim</button>
            <button type="button" data-theme="dark">Qorong‘i rejim</button>
            <button type="button" data-theme="system">Tizim rejimi</button>
          </div>
        </article>`;
    },
  };
})();
