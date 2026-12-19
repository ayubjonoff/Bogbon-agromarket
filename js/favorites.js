(function () {
  const FAVORITES_KEYS = ['bogbon_favorites_v1', 'bogbon_favorites', 'favorites'];
  const CART_KEY = 'bogbon_cart_v1';

  function readFavorites() {
    for (const key of FAVORITES_KEYS) {
      try {
        const raw = JSON.parse(localStorage.getItem(key) || 'null');
        if (Array.isArray(raw)) return raw;
      } catch (_) {}
    }
    return window.BogbonFavorites?.getAll?.() || [];
  }

  function writeFavorites(items) {
    localStorage.setItem('bogbon_favorites_v1', JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('bogbon:favorites-changed', { detail: items }));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function addItemToCart(item) {
    if (typeof window.addToCart === 'function') {
      window.addToCart(item);
      return;
    }
    try {
      const cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      const idx = cart.findIndex((c) => String(c.id) === String(item.id));
      if (idx >= 0) cart[idx].qty = (Number(cart[idx].qty) || 1) + 1;
      else cart.push({ ...item, qty: 1 });
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent('bogbon:cart-changed', { detail: cart }));
    } catch (_) {}
  }

  async function renderDashFavorites() {
    const listEl = document.getElementById('dashFavoritesList');
    if (!listEl) return;

    if (window.BogbonFavorites?.sync) {
      await window.BogbonFavorites.sync().catch(() => {});
    }

    const items = readFavorites();
    if (!items.length) {
      listEl.innerHTML = `
        <div class="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center space-y-2">
          <div class="w-11 h-11 mx-auto rounded-2xl bg-white text-rose-500 flex items-center justify-center shadow-xs">
            <i class="fa-regular fa-heart text-lg"></i>
          </div>
          <p class="text-sm font-extrabold text-slate-800">Sevimlilar ro‘yxati hozircha bo‘sh</p>
          <p class="text-xs text-slate-500">Katalog yoki mahsulot oynasidagi yurakchani bosib saqlang.</p>
        </div>`;
      return;
    }

    listEl.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        ${items.map((item, i) => {
          const price = Number(item.price) || 0;
          const priceText = price > 0
            ? `${price.toLocaleString('uz-UZ')} so‘m / ${escapeHtml(item.unit || 'dona')}`
            : 'Narxi kelishiladi';
          return `
            <div class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div class="flex items-center gap-3 min-w-0">
                <img src="${escapeHtml(item.image || item.img || '/assets/placeholder-product.png')}"
                     alt="${escapeHtml(item.name)}"
                     class="w-14 h-14 rounded-xl object-contain bg-slate-50 border border-slate-100 p-1 shrink-0">
                <div class="min-w-0">
                  <h3 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(item.name)}</h3>
                  <p class="text-xs font-bold text-[#FF6400] mt-0.5">${priceText}</p>
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-fav-cart="${i}"
                        class="px-3 py-2 rounded-xl bg-[#174C35] hover:bg-[#123c2a] text-white text-xs font-bold transition">
                  Savatga
                </button>
                <button type="button" data-fav-remove="${i}" title="O‘chirish"
                        class="w-9 h-9 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center transition">
                  <i class="fa-solid fa-trash-can text-xs"></i>
                </button>
              </div>
            </div>`;
        }).join('')}
      </div>`;

    listEl.querySelectorAll('[data-fav-cart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = items[Number(btn.dataset.favCart)];
        if (item) addItemToCart(item);
      });
    });

    listEl.querySelectorAll('[data-fav-remove]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = items[Number(btn.dataset.favRemove)];
        if (!item) return;
        if (window.BogbonFavorites?.toggle) {
          await window.BogbonFavorites.toggle(item);
        } else {
          const next = items.filter((_, idx) => idx !== Number(btn.dataset.favRemove));
          writeFavorites(next);
        }
        renderDashFavorites();
      });
    });
  }

  // Sidebar'dagi "Sevimlilar" tab bosilganda darhol yangilash
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-tab="favorites"], [href="#favorites"], #navFavorites');
    if (trigger) setTimeout(renderDashFavorites, 50);
  });

  window.addEventListener('storage', (e) => {
    if (FAVORITES_KEYS.includes(e.key)) renderDashFavorites();
  });
  window.addEventListener('bogbon:favorites-changed', renderDashFavorites);
  document.addEventListener('DOMContentLoaded', renderDashFavorites);
  window.renderDashFavorites = renderDashFavorites;
})();
