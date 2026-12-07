let AGRO_NEWS_ITEMS = [];
let NEWS_REGION_FILTER = 'all';
let isNewsLoading = false;

const UZ_CURATED_NEWS = [
    {
        id: 'uz_2026_1',
        source: 'O‘zbekiston Agro-Xabarlar',
        region: 'uz',
        title: '2027-yil hosili uchun paxta va g‘alla yetishtirishga 22 trillion so‘m ajratiladi',
        summary: 'O‘zbekistonda fermer xo‘jaliklari va klasterlarni moliyaviy qo‘llab-quvvatlash maqsadida kelgusi mavsum uchun 22 trillion so‘m imtiyozli mablag‘ yo‘naltirilishi belgilandi.',
        fullText: 'O‘zbekistonda fermer xo‘jaliklari va klasterlarni moliyaviy qo‘llab-quvvatlash, mineral o‘g‘itlar, elita urug‘lik va yoqilg‘i-moylash materiallari bilan o‘z vaqtida ta’minlash maqsadida 2027-yil hosili uchun 22 trillion so‘m mablag‘ yo‘naltirilishi belgilandi.',
        link: 'https://www.agro.uz',
        image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-07T18:30:00+05:00',
        timestamp: Date.parse('2026-12-07T18:30:00+05:00')
    },
    {
        id: 'uz_2026_2',
        source: 'Qishloq xo‘jaligi vazirligi',
        region: 'uz',
        title: 'Yuqori hosil olgan paxtakor fermerlarga imtiyozli kredit stavkasi 5 foizga tushiriladi',
        summary: 'Har gektardan 16 million so‘mdan imtiyozli kredit ajratiladi, hosildorlikni 80 sentnerdan oshirgan fermerlar uchun kredit stavkasi 10 foizdan 5 foizgacha pasaytiriladi.',
        fullText: 'Yangi moliyaviy rag‘batlantirish tizimiga ko‘ra, har gektar paxta maydoniga 16 million so‘mdan imtiyozli kredit ajratiladi. Paxta hosildorligini 80 sentnerdan oshirgan ilg‘or fermer xo‘jaliklari uchun kredit stavkasi amaldagi 10 foizdan 5 foizgacha tushiriladi.',
        link: 'https://www.agro.uz',
        image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-07T17:15:00+05:00',
        timestamp: Date.parse('2026-12-07T17:15:00+05:00')
    },
    {
        id: 'uz_2026_3',
        source: 'Kun.uz • Agrosanoat',
        region: 'uz',
        title: 'O‘zbekistonning qishloq xo‘jaligi mahsulotlari eksporti 3 milliard dollardan oshdi',
        summary: 'Qishloq va suv xo‘jaligi vakillari bilan uchrashuvda mamlakat agrar sohasi eksport hajmi ilk bor 3 milliard dollarlik marradan o‘tgani ma’lum qilindi.',
        fullText: 'Qishloq va suv xo‘jaligi vakillari bilan o‘tkazilgan uchrashuvda O‘zbekistonning meva-sabzavot, poliz va qayta ishlangan qishloq xo‘jaligi mahsulotlari eksporti hajmi tarixda ilk bor 3 milliard dollarlik marradan o‘tgani qayd etildi.',
        link: 'https://kun.uz',
        image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-07T16:00:00+05:00',
        timestamp: Date.parse('2026-12-07T16:00:00+05:00')
    },
    {
        id: 'uz_2026_4',
        source: 'Gazeta.uz • Agro',
        region: 'uz',
        title: 'O‘zbekistonda 35 yil ichida ilk bor 5 million tonnadan ziyod paxta xirmoni yig‘ib olindi',
        summary: '2026-yilgi mavsum yakunlariga ko‘ra fermer va dehqon xo‘jaliklari rekord natijaga erishib, 5 million tonnadan ortiq paxta xomashyosi yetishtirdi.',
        fullText: 'Zamonaviy agrotexnologiyalar, suv tejovchi sug‘orish va intensiv oziqlantirish usullari joriy etilishi natijasida O‘zbekiston fermerlari 35 yil ichida ilk bor 5 million tonnadan ziyod paxta xirmoni yig‘ib olishga erishdi.',
        link: 'https://www.gazeta.uz',
        image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-07T14:40:00+05:00',
        timestamp: Date.parse('2026-12-07T14:40:00+05:00')
    },
    {
        id: 'uz_2026_5',
        source: 'O‘zbekiston Agro-Xabarlar',
        region: 'uz',
        title: '2027-yildan paxta terimida qo‘lda yig‘ishdan to‘liq voz kechish rejalashtirilmoqda',
        summary: 'Qishloq xo‘jaligi vazirligi ma’lumotiga ko‘ra, kelgusi mavsumdan boshlab paxta hosilini to‘liq zamonaviy terim mashinalari yordamida yig‘ib olish tizimiga o‘tiladi.',
        fullText: 'Qishloq xo‘jaligi vazirligi ma’lumotiga ko‘ra, fermer xo‘jaliklarining xarajatlarini kamaytirish va hosilni qisqa muddatda nes-nobud qilmay yig‘ib olish uchun 2027-yildan paxta terimini to‘liq mexanizatsiyalashgan usulga o‘tkazish rejalashtirilmoqda.',
        link: 'https://www.agro.uz',
        image: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-06T18:10:00+05:00',
        timestamp: Date.parse('2026-12-06T18:10:00+05:00')
    },
    {
        id: 'uz_2026_6',
        source: 'Suv xo‘jaligi • Farmon PF-68',
        region: 'uz',
        title: '2027-yildan sholi faqat lazerli tekislangan yerlarga zamonaviy usulda ekiladi',
        summary: 'PF-68-son Farmonga muvofiq, an’anaviy sepma usuldan voz kechilib, sholini lazerli tekislangan maydonlarga ko‘chat va zamonaviy seyalkalar orqali ekish tartibi joriy etiladi.',
        fullText: 'Suv resurslaridan oqilona foydalanish maqsadida PF-68-son Farmonga muvofiq, 2027-yildan boshlab sholi ekinlari faqat lazerli tekislangan yerlarga ko‘chat usulida hamda zamonaviy don ekish seyalkalari yordamida ekiladi.',
        link: 'https://lex.uz',
        image: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-06T15:20:00+05:00',
        timestamp: Date.parse('2026-12-06T15:20:00+05:00')
    },
    {
        id: 'uz_2026_7',
        source: 'Agrar Islohotlar',
        region: 'uz',
        title: 'Agrar subsidiyalar endi loyiha natijadorligiga bog‘lanadi va agrosug‘urta raqamlashtiriladi',
        summary: 'Davlat tomonidan ajratiladigan subsidiyalar fermer xo‘jaliklarining amaldagi hosildorlik va suv tejash samaradorligi ko‘rsatkichlariga qarab beriladi.',
        fullText: 'Agrar sohada davlat ko‘magi samaradorligini oshirish maqsadida subsidiyalar endilikda loyihalarning amaldagi natijadorligi va hosildorlik ko‘rsatkichlariga bog‘lanadi, agrosug‘urta tizimi esa to‘liq raqamlashtiriladi.',
        link: 'https://www.agro.uz',
        image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-05T17:00:00+05:00',
        timestamp: Date.parse('2026-12-05T17:00:00+05:00')
    },
    {
        id: 'uz_2026_8',
        source: 'Agrar to‘lovlar agentligi • PF-82',
        region: 'uz',
        title: 'Paxta va bug‘doy yetishtiruvchilarga kredit foizlari kompensatsiya qilinadi',
        summary: 'PF-82-son Farmon asosida imtiyozli kreditlarni muddatida qaytargan fermerlarga to‘langan foiz to‘lovlarining 5 foizlik punkti qoplab beriladi.',
        fullText: 'PF-82-son Farmon ijrosi doirasida paxta va boshoqli don yetishtirish uchun olingan imtiyozli kreditlarni o‘z vaqtida qaytargan fermer xo‘jaliklariga foiz to‘lovlarining 5 foizlik punkti Agrar sohada to‘lovlar agentligi tomonidan kompensatsiya qilinadi.',
        link: 'https://lex.uz',
        image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-05T12:30:00+05:00',
        timestamp: Date.parse('2026-12-05T12:30:00+05:00')
    },
    {
        id: 'uz_2026_9',
        source: 'O‘zgidromet & Agro',
        region: 'uz',
        title: 'Respublikada 20 ta yangi agrometeorologik stansiya o‘rnatiladi',
        summary: 'Fermerlarni ob-havo o‘zgarishlari, sovuq urishi va qurg‘oqchilik xavfidan oldindan ogohlantirish maqsadida 20 ta zamonaviy agrometeostansiya ishga tushiriladi.',
        fullText: 'Qishloq xo‘jaligi ekinlarini keskin ob-havo o‘zgarishlari, bahorgi sovuq urishi va zararkunandalar xavfidan o‘z vaqtida himoya qilish uchun hududlarda 20 ta avtomatlashtirilgan agrometeorologik stansiya o‘rnatiladi.',
        link: 'https://www.agro.uz',
        image: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-04T16:45:00+05:00',
        timestamp: Date.parse('2026-12-04T16:45:00+05:00')
    },
    {
        id: 'uz_2026_10',
        source: 'O‘zkimyosanoat & Agro',
        region: 'uz',
        title: '2030-yilgacha mineral o‘g‘itlar ishlab chiqarishda 2,8 milliard dollarlik 42 ta loyiha amalga oshiriladi',
        summary: 'Ichki bozorni mahalliy azotli, fosforli va kaliyli o‘g‘itlar bilan uzluksiz ta’minlash uchun yirik kimyo-agrar loyihalar dasturi tasdiqlandi.',
        fullText: 'Fermer va dehqon xo‘jaliklarini yuqori sifatli mahalliy azotli, fosforli, kaliyli hamda kompleks NPK mineral o‘g‘itlar bilan arzon va barqaror ta’minlash maqsadida 2030-yilgacha qiymati 2,8 milliard dollarlik 42 ta investitsiya loyihasi amalga oshiriladi.',
        link: 'https://www.agro.uz',
        image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
        publishedAt: '2026-12-04T11:10:00+05:00',
        timestamp: Date.parse('2026-12-04T11:10:00+05:00')
    }
];

const FALLBACK_XML_FEEDS = [
    {
        name: 'The Guardian • Farming',
        region: 'global',
        url: 'https://www.theguardian.com/environment/farming/rss',
        img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80'
    },
    {
        name: 'AgFunderNews (Global AgTech)',
        region: 'global',
        url: 'https://agfundernews.com/feed',
        img: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80'
    },
    {
        name: 'Modern Farmer',
        region: 'global',
        url: 'https://modernfarmer.com/feed/',
        img: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80'
    },
    {
        name: 'Agroinvestor.ru',
        region: 'ru',
        url: 'https://www.agroinvestor.ru/rss/',
        img: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80'
    }
];

async function fetchXmlFallback() {
    const strip = (s = '') => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    const tasks = FALLBACK_XML_FEEDS.map(async (f) => {
        try {
            const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(f.url)}&_=${Date.now()}`;
            const r = await fetch(proxyUrl);
            if (!r.ok) return [];
            const text = await r.text();
            const doc = new DOMParser().parseFromString(text, 'text/xml');
            const nodes = Array.from(doc.querySelectorAll('item')).slice(0, 8);

            return nodes.map((node, idx) => {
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
        } catch {
            return [];
        }
    });

    return (await Promise.all(tasks)).flat();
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
                <p class="text-sm font-extrabold text-slate-700">Jahon va O‘zbekiston agro-manbalaridan yangiliklar yuklanmoqda...</p>
            </div>
        `;
    }

    try {
        let remoteItems = [];
        try {
            const res = await fetch(`/api/news?t=${Date.now()}`, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data.ok && Array.isArray(data.items) && data.items.length > 0) {
                    remoteItems = data.items;
                }
            }
        } catch {}

        if (!remoteItems.length) {
            remoteItems = await fetchXmlFallback();
        }

        const seen = new Set();
        const combined = [...UZ_CURATED_NEWS, ...remoteItems]
            .filter(item => {
                const key = item.title.toLowerCase().slice(0, 55);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .sort((a, b) => b.timestamp - a.timestamp);

        AGRO_NEWS_ITEMS = combined;

        const timeStr = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        if (badge) {
            badge.innerHTML = `<i class="fa-solid fa-circle text-[7px] text-emerald-500 animate-pulse"></i> ${timeStr} (${AGRO_NEWS_ITEMS.length} ta)`;
        }
        if (force && typeof showToast === 'function') {
            showToast(`Yangilandi: ${AGRO_NEWS_ITEMS.length} ta agro-yangilik`);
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
    if (!grid) return;

    const list = AGRO_NEWS_ITEMS.length ? AGRO_NEWS_ITEMS : UZ_CURATED_NEWS;
    const filtered = NEWS_REGION_FILTER === 'all'
        ? list
        : list.filter(item => item.region === NEWS_REGION_FILTER);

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
    const list = AGRO_NEWS_ITEMS.length ? AGRO_NEWS_ITEMS : UZ_CURATED_NEWS;
    const item = list.find(x => x.id === id);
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
