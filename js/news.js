let AGRO_NEWS_ITEMS = [];
let NEWS_REGION_FILTER = 'all';
let isNewsLoading = false;

const FALLBACK_XML_FEEDS = [
    {
        name: 'The Guardian • Farming',
        region: 'global',
        url: 'https://www.theguardian.com/environment/farming/rss',
        img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
        agroFilter: false
    },
    {
        name: 'AgFunderNews (Global AgTech)',
        region: 'global',
        url: 'https://agfundernews.com/feed',
        img: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80',
        agroFilter: false
    },
    {
        name: 'Modern Farmer',
        region: 'global',
        url: 'https://modernfarmer.com/feed/',
        img: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
        agroFilter: false
    },
    {
        name: 'Kun.uz • O‘zbekiston',
        region: 'uz',
        url: 'https://kun.uz/news/rss',
        img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80',
        agroFilter: true
    },
    {
        name: 'Gazeta.uz • O‘zbekiston',
        region: 'uz',
        url: 'https://www.gazeta.uz/oz/rss/',
        img: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80',
        agroFilter: true
    },
    {
        name: 'Agroinvestor.ru',
        region: 'ru',
        url: 'https://www.agroinvestor.ru/rss/',
        img: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80',
        agroFilter: false
    }
];

async function fetchXmlFallback() {
    const agroRe = /(qishloq|fermer|dehqon|hosil|bug['‘’]doy|g['‘’]alla|paxta|sug['‘’]orish|o['‘’]g['‘’]it|urug['‘’]|bog['‘’]|issiqxona|suv|agro|meva|sabzavot)/i;
    const strip = (s = '') => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    const tasks = FALLBACK_XML_FEEDS.map(async (f) => {
        try {
            const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(f.url)}&_=${Date.now()}`;
            const r = await fetch(proxyUrl);
            if (!r.ok) return [];
            const text = await r.text();
            const doc = new DOMParser().parseFromString(text, 'text/xml');
            const nodes = Array.from(doc.querySelectorAll('item')).slice(0, 25);

            const list = nodes.map((node, idx) => {
                const title = strip(node.querySelector('title')?.textContent || '');
                const link = strip(node.querySelector('link')?.textContent || '');
                const pub = strip(node.querySelector('pubDate')?.textContent || '');
                const desc = strip(node.querySelector('description')?.textContent || title);
                const d = pub ? new Date(pub) : new Date();
                const ts = isNaN(d.getTime()) ? Date.now() - idx * 60000 : d.getTime();
                const media = node.getElementsByTagName('media:content')[0]?.getAttribute('url')
                    || node.querySelector('enclosure')?.getAttribute('url');

                return {
                    id: `xml_${f.region}_${ts}_${idx}`,
                    source: f.name,
                    region: f.region,
                    title,
                    summary: desc.slice(0, 230) + (desc.length > 230 ? '...' : ''),
                    fullText: desc,
                    link,
                    image: (media && media.startsWith('http')) ? media : f.img,
                    publishedAt: new Date(ts).toISOString(),
                    timestamp: ts
                };
            }).filter(x => x.title && x.link);

            if (f.agroFilter) {
                const filtered = list.filter(x => agroRe.test(`${x.title} ${x.summary}`));
                return (filtered.length ? filtered : list).slice(0, 5);
            }
            return list.slice(0, 6);
        } catch {
            return [];
        }
    });

    return (await Promise.all(tasks))
        .flat()
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 28);
}

async function loadAgroNews(force = false) {
    if (isNewsLoading) return;
    isNewsLoading = true;

    const grid = document.getElementById('agroNewsGrid');
    const badge = document.getElementById('newsUpdatedBadge');
    const refreshBtn = document.getElementById('newsRefreshBtn');

    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.innerHTML = `<i class="fa-solid fa-rotate fa-spin"></i> Yangilanmoqda...`;
    }

    if (grid && (!AGRO_NEWS_ITEMS.length || force)) {
        grid.innerHTML = `
            <div class="col-span-full py-12 text-center space-y-3">
                <i class="fa-solid fa-earth-americas fa-spin text-3xl text-[#FF6400]"></i>
                <p class="text-sm font-extrabold text-slate-700">Jahon va O‘zbekiston agro-manbalaridan jonli yangiliklar yuklanmoqda...</p>
                <p class="text-xs text-slate-500">The Guardian Farming • AgFunderNews • Modern Farmer • Kun.uz • Gazeta.uz</p>
            </div>
        `;
    }

    try {
        let items = [];
        try {
            const res = await fetch(`/api/news?t=${Date.now()}`, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data.ok && Array.isArray(data.items) && data.items.length > 0) {
                    items = data.items;
                }
            }
        } catch {}

        if (!items.length) {
            items = await fetchXmlFallback();
        }

        if (items.length > 0) {
            AGRO_NEWS_ITEMS = items;
            const timeStr = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            if (badge) {
                badge.innerHTML = `<i class="fa-solid fa-circle text-[7px] text-emerald-500 animate-pulse"></i> ${timeStr} (${AGRO_NEWS_ITEMS.length} ta)`;
            }
            if (force && typeof showToast === 'function') {
                showToast(`Yangilandi: ${AGRO_NEWS_ITEMS.length} ta so‘nggi agro-xabar`);
            }
        } else if (grid && !AGRO_NEWS_ITEMS.length) {
            grid.innerHTML = `
                <div class="col-span-full py-10 text-center space-y-2">
                    <p class="text-sm font-extrabold text-rose-600">Hozircha yangiliklar oqimidan javob kelmadi.</p>
                    <button type="button" onclick="loadAgroNews(true)" class="px-4 py-2 rounded-xl bg-[#FF6400] text-white text-xs font-extrabold">Qayta urinib ko‘rish</button>
                </div>
            `;
        }
    } finally {
        isNewsLoading = false;
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.innerHTML = `<i class="fa-solid fa-rotate"></i> Yangilash`;
        }
        renderAgroNews();
    }
}

function setNewsRegionFilter(region) {
    NEWS_REGION_FILTER = region;
    ['all', 'global', 'uz', 'ru'].forEach(r => {
        const btn = document.getElementById(`newsFilter_${r}`);
        if (btn) {
            btn.className = r === region
                ? "px-3 py-1.5 rounded-xl bg-[#FF6400] text-white text-xs font-extrabold transition"
                : "px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-[#FF6400] text-xs font-bold transition";
        }
    });
    renderAgroNews();
}

function renderAgroNews() {
    const grid = document.getElementById('agroNewsGrid');
    if (!grid || !AGRO_NEWS_ITEMS.length) return;

    const filtered = NEWS_REGION_FILTER === 'all'
        ? AGRO_NEWS_ITEMS
        : AGRO_NEWS_ITEMS.filter(item => item.region === NEWS_REGION_FILTER);

    if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs font-bold text-slate-500">Ushbu bo‘limda hozircha yangilik topilmadi. "Barchasi" tugmasini bosing.</div>`;
        return;
    }

    grid.innerHTML = filtered.map(item => {
        const dateFormatted = new Date(item.publishedAt).toLocaleString('uz-UZ', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
        const regionBadge = item.region === 'global'
            ? `<span class="px-2 py-0.5 rounded-md bg-sky-600/90 text-white text-[10px] font-extrabold">🌍 JAHON</span>`
            : item.region === 'uz'
                ? `<span class="px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-extrabold">🇺🇿 O‘ZBEKISTON</span>`
                : `<span class="px-2 py-0.5 rounded-md bg-indigo-600/90 text-white text-[10px] font-extrabold">🌐 MINTAQAVIY</span>`;

        return `
            <article class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between group">
                <div>
                    <div class="relative h-40 bg-slate-900 overflow-hidden">
                        <img src="${item.image}" alt="" onerror="this.src='https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80'" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                        <div class="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            ${regionBadge}
                            <span class="px-2 py-0.5 rounded-md bg-slate-950/80 text-white text-[10px] font-bold backdrop-blur-sm">${item.source}</span>
                        </div>
                    </div>
                    <div class="p-4 space-y-2">
                        <div class="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                            <i class="fa-regular fa-clock text-[#FF6400]"></i> ${dateFormatted}
                        </div>
                        <h4 class="font-extrabold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-[#FF6400] transition">${item.title}</h4>
                        <p class="text-xs text-slate-600 line-clamp-3 leading-relaxed">${item.summary}</p>
                    </div>
                </div>
                <div class="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button type="button" onclick="openNewsDetail('${item.id}')" class="text-xs font-extrabold text-[#FF6400] hover:underline flex items-center gap-1">
                        Qisqacha o‘qish <i class="fa-solid fa-eye text-[10px]"></i>
                    </button>
                    <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white text-[11px] font-extrabold transition flex items-center gap-1">
                        Manba <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                    </a>
                </div>
            </article>
        `;
    }).join('');
}

function openNewsDetail(id) {
    const item = AGRO_NEWS_ITEMS.find(x => x.id === id);
    const modal = document.getElementById('newsDetailModal');
    const content = document.getElementById('newsDetailContent');
    if (!item || !modal || !content) return;

    const dateFormatted = new Date(item.publishedAt).toLocaleString('uz-UZ', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    content.innerHTML = `
        <div class="relative h-52 bg-slate-900">
            <img src="${item.image}" alt="" class="w-full h-full object-cover">
            <button type="button" onclick="closeNewsModal()" class="absolute top-3 right-3 w-9 h-9 rounded-xl bg-slate-950/75 text-white hover:bg-slate-950 flex items-center justify-center">
                <i class="fa-solid fa-xmark"></i>
            </button>
            <span class="absolute bottom-3 left-4 px-3 py-1 rounded-lg bg-[#FF6400] text-white text-xs font-extrabold shadow">${item.source}</span>
        </div>
        <div class="p-6 space-y-4">
            <p class="text-xs font-bold text-slate-400"><i class="fa-regular fa-calendar mr-1 text-[#FF6400]"></i> ${dateFormatted}</p>
            <h3 class="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">${item.title}</h3>
            <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">${item.fullText}</p>
            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white text-xs font-extrabold flex items-center gap-2 transition">
                    Asl manbada to‘liq o‘qish <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
                <button type="button" onclick="closeNewsModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold">Yopish</button>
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
    loadAgroNews(true);
}

function closeNewsListModal() {
    document.getElementById('newsListModal')?.classList.add('hidden');
}
