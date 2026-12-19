(function () {
  const FAVORITES_KEY = 'bogbon_favorites_v1';
  const FAVORITES_KEYS = ['bogbon_favorites_v1', 'bogbon_favorites', 'favorites'];
  const CART_KEY = 'bogbon_cart_v2';
  const FALLBACK_IMAGE = '/images/hero-4.webp';

  function readFavorites() {
    for (const key of FAVORITES_KEYS) {
      try {
        const raw = JSON.parse(localStorage.getItem(key) || 'null');
        if (Array.isArray(raw)) {
          return raw.map((item) => ({
            ...item,
            id: String(item.id ?? ''),
            price: Number(item.price ?? item.priceNum ?? 0) || 0,
            unit: item.unit || item.weight || 'dona',
            image: item.image || item.image_url || item.img || FALLBACK_IMAGE
          }));
        }
      } catch (_) {}
    }
    const apiItems = window.BogbonFavorites?.getAll?.();
    return Array.isArray(apiItems) ? apiItems : [];
  }

  function writeFavorites(items) {
    const normalized = (Array.isArray(items) ? items : []).map((item) => ({
      ...item,
      id: String(item.id ?? ''),
      price: Number(item.price ?? item.priceNum ?? 0) || 0,
      unit: item.unit || item.weight || 'dona',
      image: item.image || item.image_url || item.img || FALLBACK_IMAGE
    }));
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('bogbon:favorites-changed', { detail: normalized }));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function addItemToCart(item) {
    const payload = {
      id: String(item.id ?? ''),
      name: item.name || 'Mahsulot',
      category: item.category || 'Katalog',
      priceNum: Number(item.price ?? item.priceNum ?? 0) || 0,
      image_url: item.image || item.image_url || item.img || FALLBACK_IMAGE,
      qty: 1
    };

    if (typeof window.addItemToCart === 'function' && payload.id) {
      const added = window.addItemToCart(payload.id);
      if (added !== false) return;
    }

    if (typeof window.addToCart === 'function') {
      window.addToCart(payload);
      return;
    }

    try {
      const cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      const idx = cart.findIndex((c) => String(c.id) === payload.id);
      if (idx >= 0) {
        cart[idx].qty = (Number(cart[idx].qty) || 1) + 1;
      } else {
        cart.push(payload);
      }
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
      if (typeof window.renderCartDrawer === 'function') window.renderCartDrawer();
      window.dispatchEvent(new CustomEvent('bogbon:cart-changed', { detail: cart }));
    } catch (_) {}

    if (typeof window.showToast === 'function') {
      window.showToast(`"${payload.name}" savatga qo‘shildi`);
    }
  }

  function removeFavoriteItem(item, currentItems, removeIndex) {
    const targetId = String(item?.id ?? '');
    const next = targetId
      ? currentItems.filter((x) => String(x.id) !== targetId)
      : currentItems.filter((_, idx) => idx !== removeIndex);
    writeFavorites(next);
    return next;
  }

  async function renderDashFavorites() {
    const listEl = document.getElementById('dashFavoritesList');
    if (!listEl) return;

    if (typeof window.BogbonFavorites?.sync === 'function') {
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
          const price = Number(item.price ?? item.priceNum ?? 0) || 0;
          const priceText = price > 0
            ? `${price.toLocaleString('uz-UZ')} so‘m / ${escapeHtml(item.unit || 'dona')}`
            : 'Narxi kelishiladi';
          const imgSrc = escapeHtml(item.image || item.image_url || item.img || FALLBACK_IMAGE);
          return `
            <div class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div class="flex items-center gap-3 min-w-0">
                <img src="${imgSrc}"
                     alt="${escapeHtml(item.name)}"
                     onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"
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
        const idx = Number(btn.dataset.favRemove);
        const item = items[idx];
        if (!item) return;

        removeFavoriteItem(item, items, idx);
        if (typeof window.BogbonFavorites?.remove === 'function' && item.id) {
          await window.BogbonFavorites.remove(String(item.id)).catch(() => {});
        } else if (typeof window.BogbonFavorites?.toggle === 'function') {
          await window.BogbonFavorites.toggle(item).catch(() => {});
        }
        renderDashFavorites();
      });
    });
  }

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
