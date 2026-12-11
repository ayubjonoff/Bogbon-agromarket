// =========================================================================
// O'ZBEKISTON QISHLOQ XO'JALIGI YANGILIKLARI (js/news.js)
// =========================================================================
let cachedAgroNews = [];
let isNewsLoading = false;

const FALLBACK_AGRO_NEWS = [
    {
        title: "O‘zbekistonda suv tejovchi texnologiyalarni joriy etgan fermerlarga subsidiyalar ajratilmoqda",
        link: "https://t.me/bogbon_agromarket",
        pubDate: "2026-12-10",
        description: "Tomchilatib va yomg‘irlatib sug‘orish tizimlarini o‘rnatgan xo‘jaliklarga davlat tomonidan imtiyozli kredit va subsidiyalar beriladi.",
        image: "https://images.pexels.com/photos/2132250/pexels-photo-2132250.jpeg?auto=compress&cs=tinysrgb&w=600",
        source: "Agro-Xabar"
    },
    {
        title: "Kuzgi elita bug‘doy navlarini mineral o‘g‘itlar bilan oziqlantirish bo‘yicha agronom tavsiyasi",
        link: "https://t.me/bogbon_agromarket",
        pubDate: "2026-12-09",
        description: "Timiryazevka 150, Alekseyvich va Graf navlarida ildiz tizimini mustahkamlash uchun fosforli va mikroelementli o‘g‘itlash me'yorlari.",
        image: "https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=600",
        source: "Bog‘bon Agromarket"
    },
    {
        title: "Issiqxona ekinlarini zamburug‘li kasalliklar va zararkunandalardan himoya qilish",
        link: "https://t.me/bogbon_agromarket",
        pubDate: "2026-12-08",
        description: "Pomidor va bodring yetishtirishda oqqanot, shira hamda un-shudringga qarshi zamonaviy preparatlarni qo‘llash sxemasi.",
        image: "https://images.pexels.com/photos/2886937/pexels-photo-2886937.jpeg?auto=compress&cs=tinysrgb&w=600",
        source: "Agro-Ilm"
    }
];

async function fetchRssViaJson(rssUrl, sourceName) {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`, {
            signal: controller.signal
        });
        clearTimeout(timer);
        if (!res.ok) return [];
        const data = await res.json();
        if (data.status !== 'ok' || !Array.isArray(data.items)) return [];

        return data.items.slice(0, 4).map(item => ({
            title: item.title || '',
            link: item.link || '#',
            pubDate: (item.pubDate || '').split(' ')[0],
            description: (item.description || '').replace(/<[^>]*>?/gm, '').trim().slice(0, 150),
            image: item.thumbnail || (item.enclosure && item.enclosure.link) || 'https://images.pexels.com/photos/2132250/pexels-photo-2132250.jpeg?auto=compress&cs=tinysrgb&w=600',
            source: sourceName
        }));
    } catch (_) {
        return [];
    }
}

function renderAgroNewsGrid(list) {
    const grid = document.getElementById('agroNewsGrid');
    if (!grid) return;

    grid.innerHTML = list.map((item, idx) => `
        <article class="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between">
            <div>
                <div class="relative h-40 bg-slate-100 overflow-hidden">
                    <img src="${item.image}" alt="${item.title}" loading="lazy"
                         onerror="this.src='https://images.pexels.com/photos/2132250/pexels-photo-2132250.jpeg?auto=compress&cs=tinysrgb&w=600'"
                         class="w-full h-full object-cover">
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#FF6400] text-white text-[10px] font-extrabold">${item.source}</span>
                </div>
                <div class="p-4 space-y-2">
                    <span class="text-[11px] font-bold text-slate-400">${item.pubDate}</span>
                    <h4 class="font-extrabold text-sm text-slate-900 leading-snug line-clamp-2">${item.title}</h4>
                    <p class="text-xs text-slate-600 line-clamp-3">${item.description}</p>
                </div>
            </div>
            <div class="px-4 pb-4 pt-2 flex items-center justify-between border-t border-slate-100">
                <button type="button" onclick="openNewsDetailByIndex(${idx})" class="text-xs font-extrabold text-[#FF6400] hover:underline">Batafsil o‘qish →</button>
                <a href="${item.link}" target="_blank" rel="noopener" class="text-[11px] font-bold text-slate-400 hover:text-slate-700"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
            </div>
        </article>
    `).join('');
}

async function loadAgroNews(force = false) {
    if (isNewsLoading) return;
    if (!force && cachedAgroNews.length > 0) {
        renderAgroNewsGrid(cachedAgroNews);
        return;
    }

    isNewsLoading = true;
    const badge = document.getElementById('newsUpdatedBadge');
    if (badge) badge.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-[#FF6400]"></i> Yuklanmoqda...`;

    const feeds = [
        { url: 'https://kun.uz/news/rss', name: 'Kun.uz' },
        { url: 'https://daryo.uz/feed/', name: 'Daryo.uz' }
    ];

    const results = await Promise.all(feeds.map(f => fetchRssViaJson(f.url, f.name)));
    const combined = results.flat().filter(x => x.title);

    cachedAgroNews = combined.length > 0 ? combined : FALLBACK_AGRO_NEWS;
    renderAgroNewsGrid(cachedAgroNews);

    if (badge) {
        badge.innerHTML = `<i class="fa-solid fa-circle text-[7px] text-emerald-500"></i> Yangilandi`;
    }
    isNewsLoading = false;
}

function openNewsListModal(e) {
    if (e) e.preventDefault();
    const modal = document.getElementById('newsListModal');
    if (modal) modal.classList.remove('hidden');
    loadAgroNews(false);
}

function closeNewsListModal() {
    const modal = document.getElementById('newsListModal');
    if (modal) modal.classList.add('hidden');
}

function openNewsDetailByIndex(idx) {
    const item = cachedAgroNews[idx] || FALLBACK_AGRO_NEWS[0];
    const modal = document.getElementById('newsDetailModal');
    const box = document.getElementById('newsDetailContent');
    if (!modal || !box) return;

    box.innerHTML = `
        <div class="relative h-52 bg-slate-900">
            <img src="${item.image}" class="w-full h-full object-cover opacity-85" alt="${item.title}">
            <button type="button" onclick="closeNewsModal()" class="absolute top-3 right-3 w-9 h-9 rounded-xl bg-black/60 text-white flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
            <span class="absolute bottom-3 left-4 px-3 py-1 rounded-lg bg-[#FF6400] text-white text-xs font-extrabold">${item.source} • ${item.pubDate}</span>
        </div>
        <div class="p-6 space-y-4">
            <h3 class="text-lg font-extrabold text-slate-900 leading-snug">${item.title}</h3>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${item.description}</p>
            <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeNewsModal()" class="px-4 py-2 rounded-xl bg-slate-100 text-xs font-extrabold text-slate-700">Yopish</button>
                <a href="${item.link}" target="_blank" rel="noopener" class="px-4 py-2 rounded-xl bg-[#FF6400] text-white text-xs font-extrabold">Asl manbada o‘qish</a>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
}

function closeNewsModal() {
    const modal = document.getElementById('newsDetailModal');
    if (modal) modal.classList.add('hidden');
}
