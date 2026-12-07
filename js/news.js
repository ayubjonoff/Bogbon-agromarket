// =========================================================================
// AGRO YANGILIKLAR MODULI (AVTOMATIK YANGILANUVCHI)
// =========================================================================
let AGRO_NEWS_ITEMS = [];

function formatNewsDate(isoStr) {
    try {
        const d = new Date(isoStr);
        const locale = currentLang === 'ru' ? 'ru-RU' : (currentLang === 'en' ? 'en-US' : 'uz-UZ');
        return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
        return '';
    }
}

async function loadAgroNews(forceRefresh = false) {
    const grid = document.getElementById('agroNewsGrid');
    const statusEl = document.getElementById('newsUpdatedBadge');
    if (!grid) return;

    if (forceRefresh) {
        grid.innerHTML = `<div class="col-span-full text-center py-8 text-xs font-bold text-slate-500"><i class="fa-solid fa-spinner fa-spin text-[#FF6400] mr-1.5"></i> Yangiliklar yuklanmoqda...</div>`;
    }

    try {
        const resp = await fetch(`/api/news${forceRefresh ? '?t=' + Date.now() : ''}`);
        const data = await resp.json();
        AGRO_NEWS_ITEMS = Array.isArray(data.items) ? data.items : [];
        if (statusEl && data.updatedAt) {
            const timeStr = new Date(data.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            statusEl.innerHTML = `<i class="fa-solid fa-circle text-[7px] text-emerald-500 animate-pulse"></i> ${timeStr}`;
        }
        renderAgroNews();
    } catch (err) {
        console.error("Yangiliklarni yuklashda xato:", err);
        grid.innerHTML = `<div class="col-span-full text-center py-6 text-xs font-semibold text-slate-500">Yangiliklarni yuklashda vaqtinchalik uzilish yuz berdi.</div>`;
    }
}

function renderAgroNews() {
    const grid = document.getElementById('agroNewsGrid');
    if (!grid) return;

    const readMoreLabel = currentLang === 'ru' ? 'Читать далее →' : (currentLang === 'en' ? 'Read more →' : 'Batafsil o‘qish →');

    grid.innerHTML = AGRO_NEWS_ITEMS.slice(0, 6).map((item, idx) => `
        <article onclick="openNewsModal(${idx})" class="cursor-pointer bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-lg hover:border-[#FF6400] transition overflow-hidden flex flex-col justify-between group">
            <div>
                <div class="h-44 overflow-hidden relative bg-slate-100">
                    <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" onerror="this.src='https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                    <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md text-white text-[10px] font-extrabold">
                        ${escapeHTML(item.source)}
                    </span>
                </div>
                <div class="p-4 space-y-2">
                    <span class="block text-[11px] font-bold text-slate-400">
                        <i class="fa-regular fa-calendar mr-1 text-[#FF6400]"></i>${escapeHTML(formatNewsDate(item.date))}
                    </span>
                    <h3 class="font-extrabold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-[#FF6400] transition">
                        ${escapeHTML(item.title)}
                    </h3>
                    <p class="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        ${escapeHTML(item.summary)}
                    </p>
                </div>
            </div>
            <div class="px-4 pb-3.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                <span class="text-xs font-extrabold text-[#FF6400] group-hover:translate-x-0.5 transition">${readMoreLabel}</span>
                <i class="fa-solid fa-arrow-up-right-from-square text-[11px] text-slate-400"></i>
            </div>
        </article>
    `).join('');
}

function openNewsModal(idx) {
    const item = AGRO_NEWS_ITEMS[idx];
    if (!item) return;
    const modal = document.getElementById('newsDetailModal');
    const box = document.getElementById('newsDetailContent');
    if (!modal || !box) return;

    const origBtn = currentLang === 'ru' ? 'Источник новости ↗' : (currentLang === 'en' ? 'Original source ↗' : 'Asl manbada o‘qish ↗');

    box.innerHTML = `
        <div class="relative h-56 bg-slate-900">
            <img src="${escapeHTML(item.image)}" alt="" onerror="this.src='https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'" class="w-full h-full object-cover opacity-90">
            <button type="button" onclick="closeNewsModal()" class="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white flex items-center justify-center">
                <i class="fa-solid fa-xmark"></i>
            </button>
            <span class="absolute bottom-4 left-5 px-3 py-1 rounded-lg bg-[#FF6400] text-white text-xs font-extrabold">
                ${escapeHTML(item.source)} • ${escapeHTML(formatNewsDate(item.date))}
            </span>
        </div>
        <div class="p-6 space-y-4">
            <h3 class="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">${escapeHTML(item.title)}</h3>
            <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${escapeHTML(item.summary)}</p>
            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <a href="${escapeHTML(item.url)}" target="_blank" rel="noopener" class="px-4 py-2.5 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition">
                    ${origBtn}
                </a>
                <button type="button" onclick="closeNewsModal(); openAgronomModal();" class="px-4 py-2.5 rounded-xl bg-[#FFF3E6] hover:bg-[#FFEDD5] text-[#9A3412] text-xs font-extrabold transition">
                    <i class="fa-solid fa-user-tie mr-1"></i> Agronom bilan maslahatlashish
                </button>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
}

function closeNewsModal() {
    document.getElementById('newsDetailModal')?.classList.add('hidden');
}

function openNewsListModal(e) {
    if (e) e.preventDefault();
    const modal = document.getElementById('newsListModal');
    if (modal) modal.classList.remove('hidden');
    if (!AGRO_NEWS_ITEMS.length) {
        loadAgroNews(true);
    } else {
        renderAgroNews();
    }
}

function closeNewsListModal() {
    document.getElementById('newsListModal')?.classList.add('hidden');
}
