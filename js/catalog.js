// =========================================================================
// 3. MAHSULOTLAR BAZASI, SUPABASE SINXRONIZATSIYA, KATALOG VA SAVAT (js/catalog.js)
// =========================================================================
const SEEDS_DATA = [
    { id: "sd1", category: "Karam", name: "Aggressor F1", origin: "Syngenta", weight: "2500 urug‘", priceNum: 0, desc: "Fuzariozga chidamli, har qanday ob-havoda yuqori hosil beruvchi oqbosh karam." },
    { id: "sd18", category: "Pomidor", name: "Madera / Modera (Uniseed)", origin: "Uniseed", weight: "100 gr banka", priceNum: 250000, desc: "Yumaloq-qizil, zich etli, uzoq masofaga tashishga chidamli pomidor navi." },
    { id: "sd45", category: "Piyoz", name: "Champion (Bioseeds)", origin: "Italiya", weight: "1 kg", priceNum: 1450000, desc: "Italiya gibrid piyoz urug‘i, unuvchanligi 85%, tozaligi 99%." },
    { id: "sd89", category: "Bug‘doy va don", name: "Graf (Elita kuzgi bug‘doy)", origin: "Rossiya (Krasnodar)", weight: "Elita urug‘", priceNum: 0, desc: "Yuqori kleykovinali kuchli bug‘doy, hosildorligi 80-95 s/ga." },
    { id: "sd90", category: "Bug‘doy va don", name: "Alekseyvich (Elita kuzgi bug‘doy)", origin: "Rossiya (Lukyanenko)", weight: "Elita urug‘", priceNum: 0, desc: "Qurg‘oqchilik va sovuqqa o‘ta chidamli, 90-100 s/ga gacha hosil beruvchi nav." },
    { id: "sd91", category: "Bug‘doy va don", name: "Yelanchik (Elita kuzgi bug‘doy)", origin: "Rossiya (Elita)", weight: "Elita urug‘", priceNum: 0, desc: "Yuqori don sifati va unuvchanlikka ega elita kuzgi bug‘doy." },
    { id: "sd92", category: "Bug‘doy va don", name: "Timiryazevka 150 (Elita kuzgi bug‘doy)", origin: "Rossiya (Krasnodar)", weight: "Elita urug‘", priceNum: 0, desc: "Erta-o‘rta pishar, yuqori oqsil va kleykovinali intensiv elita bug‘doy navi." }
];

const FERTILIZERS_DATA = [
    { id: "ft_min_1", category: "Mineral o‘g‘itlar", name: "Ammofos", composition: "11% N + 52% P₂O₅", brand: "Mineral o‘g‘it", priceNum: 0, desc: "Ildiz tizimi va dastlabki o‘sishni rivojlantiruvchi azot-fosforli o‘g‘it." },
    { id: "ft_min_3", category: "Mineral o‘g‘itlar", name: "Monokaliy fosfat (MKP)", composition: "0-52-34 (N-P₂O₅-K₂O)", brand: "Suvda eruvchan", priceNum: 0, desc: "Gullash, meva tugish va hosil sifatini oshiruvchi suvda eruvchan o‘g‘it." },
    { id: "ft_min_4", category: "Mineral o‘g‘itlar", name: "Monoammoniy fosfat (MAP)", composition: "12% N + 61% P₂O₅", brand: "Suvda eruvchan", priceNum: 0, desc: "Tomchilatib sug‘orish va ildiz oziqlanishi uchun yuqori konsentratsiyali fosforli o‘g‘it." },
    { id: "ft_liq_1", category: "Suyuq o‘g‘itlar", name: "IZABION (Syngenta, 5 litr)", composition: "62,5% aminokislotalar va peptidlar", brand: "Syngenta", priceNum: 0, desc: "O‘simlikning fiziologik faolligi va stressdan tiklanishini tezlashtiruvchi biostimulyator." }
];

const CHEMICALS_DATA = [
    { id: "ch_granat_main", name: "Granat VDG (750 g/kg)", category: "Gerbitsid", brand: "Shchelkovo Agrohim", priceNum: 574000, desc: "Kuzgi bug‘doydagi keng bargli begona o‘tlarga qarshi samarali gerbitsid." },
    { id: "ch_fego_main", name: "Fego 15%", category: "Insektitsid", brand: "Shchelkovo Agrohim", priceNum: 700000, desc: "Zararli hasharotlarga qarshi yuqori samarali insektitsid preparati." }
];

const IRRIGATION_DATA = [];

const FLOWERS_DATA = [
    { id: "fl_1", category: "Xona va manzarali gullar", name: "Orxideya Phalaenopsis (Elita nav)", brand: "Bog‘bon Gullari", priceNum: 0, desc: "Uzoq muddat gullab turuvchi nafis va chidamli xona guli." },
    { id: "fl_3", category: "Ko‘chatlar va butalar", name: "Gollandiya atirgullari (Turli ranglar)", brand: "Bog‘bon Gullari", priceNum: 0, desc: "Hovli va gulzorlar uchun xushbo‘y va sovuqqa chidamli atirgul ko‘chatlari." }
];

const AGROGOODS_DATA = [
    { id: "ag_1", category: "Bog‘dorchilik asboblari", name: "Professional bog‘ sekatori (Po‘lat tig‘li)", brand: "Bog‘bon Agro-jihoz", priceNum: 0, desc: "Mevali daraxt va uzum novdalarini tekis kesish uchun ergonomik sekator." },
    { id: "ag_3", category: "Purkagichlar va jihozlar", name: "Akkumulyatorli yelka purkagich (16 L / 20 L)", brand: "Bog‘bon Agro-jihoz", priceNum: 0, desc: "O‘simliklarga dori va barg o‘g‘itlarini mayda tuman qilib sepuvchi zamonaviy purkagich." }
];

// Global oynaga boshlang'ich ulash
window.FERTILIZERS_DATA = FERTILIZERS_DATA;
window.CHEMICALS_DATA   = CHEMICALS_DATA;
window.SEEDS_DATA       = SEEDS_DATA;
window.IRRIGATION_DATA  = IRRIGATION_DATA;
window.FLOWERS_DATA     = FLOWERS_DATA;
window.AGROGOODS_DATA   = AGROGOODS_DATA;

let catalogTab = 'fertilizers';
let DB_CATEGORIES = [];
window.DB_CATEGORIES = DB_CATEGORIES;

let catalogCategory = 'Barchasi';
let catalogSearch = '';
let sortMode = 'default';
let visibleLimit = typeof PAGE_SIZE !== 'undefined' ? PAGE_SIZE : 24;
let cart = JSON.parse(localStorage.getItem('bogbon_cart_v2') || '[]');

function normalizeName(str) {
    return (str || '').toLowerCase().replace(/[^a-z0-9а-яёўқғҳ]+/gi, '');
}

function safeEscapeHTML(str) {
    if (typeof escapeHTML === 'function') return escapeHTML(str);
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatPriceLabel(item) {
    if (typeof getLocalizedPriceLabel === 'function') return getLocalizedPriceLabel(item);
    const num = Number(item?.priceNum ?? item?.price ?? 0);
    return num > 0 ? `${num.toLocaleString('uz-UZ')} so'm` : 'Kelishiladi';
}

function parseSupabaseRowPrice(row) {
    const candidates = [row.price, row.priceNum, row.price_uzs, row.narxi, row.retail_price, row.cost];
    for (const val of candidates) {
        if (val === null || val === undefined || val === '') continue;
        if (typeof val === 'number' && val > 0) return val;
        const cleaned = String(val).replace(/\s+/g, '').replace(/[^\d.]/g, '');
        const num = parseFloat(cleaned);
        if (!isNaN(num) && num > 0) return num;
    }
    return 0;
}

function mapCategoryToTab(cat) {
    const text = normalizeName([cat.name, cat.slug, cat.description].filter(Boolean).join(' '));
    if (text.includes('sugor') || text.includes('irrig') || text.includes('pvc') || text.includes('quvur') || text.includes('lenta') || text.includes('mandal')) return 'irrigation';
    if (text.includes('urug') || text.includes('seed') || text.includes('bugdoy') || text.includes('sabzavot')) return 'seeds';
    if (text.includes('gerb') || text.includes('fung') || text.includes('insek') || text.includes('himoya') || text.includes('dori')) return 'chem';
    if (text.includes('gul') || text.includes('kochat') || text.includes('flow')) return 'flowers';
    if (text.includes('jihoz') || text.includes('asbob') || text.includes('purkagich') || text.includes('agro')) return 'agrogoods';
    return 'fertilizers';
}

async function syncProductsFromSupabase(notify = false) {
    const badge = document.getElementById('dbSyncBadge');
    try {
        if (!window.supabaseClient) {
            throw new Error("Supabase ulanishi topilmadi (window.supabaseClient yo'q)");
        }

        const { data, error } = await window.supabaseClient
            .from('products')
            .select('*');

        if (error) throw error;

        const { data: catRows, error: catError } = await window.supabaseClient
            .from('categories')
            .select('*')
            .order('sort_order', { ascending: true });

        if (!catError && Array.isArray(catRows)) {
            DB_CATEGORIES = catRows.filter(c => c.is_active !== false);
            window.DB_CATEGORIES = DB_CATEGORIES;
        }

        if (Array.isArray(data) && data.length > 0) {
            const allLocalArrays = [
                { key: 'fertilizers', arr: FERTILIZERS_DATA },
                { key: 'chem', arr: CHEMICALS_DATA },
                { key: 'seeds', arr: SEEDS_DATA },
                { key: 'irrigation', arr: IRRIGATION_DATA },
                { key: 'flowers', arr: FLOWERS_DATA },
                { key: 'agrogoods', arr: AGROGOODS_DATA }
            ];

            data.forEach(row => {
                const dbId = String(row.id || '');
                const dbName = String(row.name || row.title || '').trim();
                const dbNameRu = String(row.name_ru || '').trim();
                const dbNameEn = String(row.name_en || '').trim();
                const dbPrice = parseSupabaseRowPrice(row);
                const dbDesc = row.description || row.desc || '';
                const dbDescRu = row.description_ru || '';
                const dbDescEn = row.description_en || '';
                const dbCat = row.category || '';
                const dbBrand = row.brand || row.origin || '';
                const dbSection = String(row.section || '').toLowerCase();
                const dbImage = String(row.image_url || row.image || '').trim();
                const dbComp = String(row.composition || row.active_ingredient || '').trim();
                const dbUnit = String(row.unit || row.weight || '').trim();

                let matched = false;
                for (const group of allLocalArrays) {
                    const found = group.arr.find(item =>
                        (dbId && String(item.id) === dbId) ||
                        (dbName && normalizeName(item.name) === normalizeName(dbName))
                    );
                    if (found) {
                        found.priceNum = dbPrice;
                        found.price = dbPrice;
                        if (dbNameRu) found.name_ru = dbNameRu;
                        if (dbNameEn) found.name_en = dbNameEn;
                        if (dbDesc) found.desc = dbDesc;
                        if (dbDescRu) found.desc_ru = dbDescRu;
                        if (dbDescEn) found.desc_en = dbDescEn;
                        if (dbBrand) found.brand = dbBrand;
                        if (dbCat) found.category = dbCat;
                        if (dbImage) found.image_url = dbImage;
                        if (dbComp) found.composition = dbComp;
                        if (dbUnit) found.weight = dbUnit;
                        matched = true;
                    }
                }

                if (!matched && dbName) {
                    let targetArr = FERTILIZERS_DATA;
                    if (dbSection.includes('seed') || dbId.startsWith('sd') || dbCat.toLowerCase().includes('urug')) targetArr = SEEDS_DATA;
                    else if (dbSection.includes('chem') || dbId.startsWith('ch') || dbCat.toLowerCase().includes('gerb') || dbCat.toLowerCase().includes('fung') || dbCat.toLowerCase().includes('insek')) targetArr = CHEMICALS_DATA;
                    else if (dbSection.includes('irr') || dbId.startsWith('ir') || dbSection.includes('sug') || dbCat.toLowerCase().includes('sug') || dbCat.toLowerCase().includes('mandal')) targetArr = IRRIGATION_DATA;
                    else if (dbSection.includes('flow') || dbId.startsWith('fl') || dbCat.toLowerCase().includes('gul')) targetArr = FLOWERS_DATA;
                    else if (dbSection.includes('agro') || dbId.startsWith('ag') || dbCat.toLowerCase().includes('jihoz')) targetArr = AGROGOODS_DATA;

                    targetArr.push({
                        id: dbId || `sb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        category: dbCat || "Boshqa",
                        name: dbName,
                        name_ru: dbNameRu,
                        name_en: dbNameEn,
                        brand: dbBrand || "Bog‘bon",
                        composition: dbComp,
                        weight: dbUnit,
                        priceNum: dbPrice,
                        price: dbPrice,
                        desc: dbDesc || "Bog‘bon Agromarketi mahsuloti.",
                        desc_ru: dbDescRu,
                        desc_en: dbDescEn,
                        image_url: dbImage
                    });
                }
            });

            window.FERTILIZERS_DATA = FERTILIZERS_DATA;
            window.CHEMICALS_DATA   = CHEMICALS_DATA;
            window.SEEDS_DATA       = SEEDS_DATA;
            window.IRRIGATION_DATA  = IRRIGATION_DATA;
            window.FLOWERS_DATA     = FLOWERS_DATA;
            window.AGROGOODS_DATA   = AGROGOODS_DATA;

            const dict = (typeof I18N !== 'undefined' && typeof currentLang !== 'undefined' && I18N[currentLang])
                ? I18N[currentLang]
                : { types_word: "xil" };
            const fertEl = document.getElementById('metricFertCount');
            const chemEl = document.getElementById('metricChemCount');
            const seedsEl = document.getElementById('metricSeedsCount');
            if (fertEl) fertEl.textContent = `${FERTILIZERS_DATA.length} ${dict.types_word}`;
            if (chemEl) chemEl.textContent = `${CHEMICALS_DATA.length} ${dict.types_word}`;
            if (seedsEl) seedsEl.textContent = `${SEEDS_DATA.length} ${dict.types_word}`;

            if (typeof window.injectCatalogProductSchema === 'function') {
                window.injectCatalogProductSchema(data);
            }
        }

        renderCatalogCategories();
        renderCatalogGrid();

        if (typeof window.refreshSpatialCatalogFromSupabase === 'function') {
            window.refreshSpatialCatalogFromSupabase();
        }

        if (badge) {
            badge.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> Supabase (${data ? data.length : 0})`;
        }
        if (notify && typeof showToast === 'function') showToast("Ma'lumotlar Supabase bazasidan yangilandi!");
    } catch (err) {
        console.error("Supabase sync xatosi:", err);
        if (badge) {
            badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-400"></i> Lokal rejim`;
        }
        renderCatalogCategories();
        renderCatalogGrid();
    }
}

function getActiveDataSource(tab = catalogTab) {
    const map = {
        fertilizers: window.FERTILIZERS_DATA || FERTILIZERS_DATA,
        chem: window.CHEMICALS_DATA || CHEMICALS_DATA,
        seeds: window.SEEDS_DATA || SEEDS_DATA,
        irrigation: window.IRRIGATION_DATA || IRRIGATION_DATA,
        flowers: window.FLOWERS_DATA || FLOWERS_DATA,
        agrogoods: window.AGROGOODS_DATA || AGROGOODS_DATA
    };
    return map[tab] || FERTILIZERS_DATA;
}

function getLocalizedItemName(item) {
    if (typeof currentLang !== 'undefined') {
        if (currentLang === 'ru' && item.name_ru) return item.name_ru;
        if (currentLang === 'en' && item.name_en) return item.name_en;
    }
    return item.name;
}

function getLocalizedItemDesc(item) {
    if (typeof currentLang !== 'undefined') {
        if (currentLang === 'ru' && item.desc_ru) return item.desc_ru;
        if (currentLang === 'en' && item.desc_en) return item.desc_en;
    }
    return item.desc;
}

function switchCatalogTab(tab, subCategory = 'Barchasi') {
    catalogTab = tab;
    catalogCategory = subCategory;
    visibleLimit = typeof PAGE_SIZE !== 'undefined' ? PAGE_SIZE : 24;

    const dict = (typeof I18N !== 'undefined' && typeof currentLang !== 'undefined' && I18N[currentLang])
        ? I18N[currentLang]
        : {};
    const titleEl = document.getElementById('catalogViewTitle');
    if (titleEl) titleEl.textContent = dict[`title_${tab}`] || "Katalog";

    const tabBtns = {
        fertilizers: 'tabBtnFert', chem: 'tabBtnChem', seeds: 'tabBtnSeeds',
        irrigation: 'tabBtnIrr', flowers: 'tabBtnFlow', agrogoods: 'tabBtnGoods'
    };
    Object.entries(tabBtns).forEach(([key, btnId]) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        btn.className = key === tab
            ? "px-3.5 py-2 rounded-full text-xs font-extrabold bg-[#16A34A] text-white shadow-sm transition shrink-0"
            : "px-3.5 py-2 rounded-full text-xs font-extrabold bg-white text-slate-700 border border-slate-200 hover:border-[#16A34A] transition shrink-0";
    });

    renderCatalogCategories();
    renderCatalogGrid();
}

function renderCatalogCategories() {
    const bar = document.getElementById('catalogCategoryBar');
    if (!bar) return;
    bar.className = "flex flex-wrap items-center gap-1.5 pt-1";

    const source = getActiveDataSource();
    const counts = {};
    const normalizedExisting = new Set();

    source.forEach(item => {
        const key = item.category || 'Boshqa';
        counts[key] = (counts[key] || 0) + 1;
        normalizedExisting.add(normalizeName(key));
    });

    // Dublikat (apostrof/bo'shliq farqli) kategoriyalarni qo'shmaslik
    const extraCats = [];
    const seenExtraNorm = new Set();
    if (Array.isArray(DB_CATEGORIES) && DB_CATEGORIES.length > 0) {
        const byId = new Map(DB_CATEGORIES.map(c => [String(c.id), c]));
        DB_CATEGORIES.forEach(cat => {
            if (!cat.name) return;
            const norm = normalizeName(cat.name);
            if (!norm || normalizedExisting.has(norm) || seenExtraNorm.has(norm)) return;
            const parent = cat.parent_id ? byId.get(String(cat.parent_id)) : null;
            if (mapCategoryToTab(parent || cat) === catalogTab) {
                seenExtraNorm.add(norm);
                extraCats.push(cat.name);
            }
        });
    }

    const cats = ['Barchasi', ...Object.keys(counts), ...extraCats];
    bar.innerHTML = cats.map(cat => {
        const count = cat === 'Barchasi' ? source.length : (counts[cat] || 0);
        const active = catalogCategory === cat;
        const label = typeof translateCategory === 'function' ? translateCategory(cat) : cat;
        return `
            <button type="button" data-cat="${safeEscapeHTML(cat)}" onclick="selectCatalogCategory(this.dataset.cat)"
                    class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition inline-flex items-center gap-1.5 ${
                        active ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#16A34A]'
                    }">
                <span>${safeEscapeHTML(label)}</span>
                <span class="px-1.5 py-0.5 rounded-md text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}">${count}</span>
            </button>
        `;
    }).join('');
}

function selectCatalogCategory(cat) {
    catalogCategory = cat;
    visibleLimit = typeof PAGE_SIZE !== 'undefined' ? PAGE_SIZE : 24;
    renderCatalogCategories();
    renderCatalogGrid();
}

function clearSearch() {
    catalogSearch = '';
    const input = document.getElementById('catalogSearchInput');
    const topInput = document.getElementById('topNavbarSearchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    if (input) input.value = '';
    if (topInput) topInput.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    renderCatalogGrid();
}

function applySortFilter() {
    const sel = document.getElementById('priceFilterSelect');
    sortMode = sel ? sel.value : 'default';
    renderCatalogGrid();
}

function resetCatalogFilters() {
    catalogCategory = 'Barchasi';
    catalogSearch = '';
    sortMode = 'default';
    const input = document.getElementById('catalogSearchInput');
    const topInput = document.getElementById('topNavbarSearchInput');
    const priceSel = document.getElementById('priceFilterSelect');
    const clearBtn = document.getElementById('clearSearchBtn');
    if (input) input.value = '';
    if (topInput) topInput.value = '';
    if (priceSel) priceSel.value = 'default';
    if (clearBtn) clearBtn.classList.add('hidden');
    renderCatalogCategories();
    renderCatalogGrid();
}

function loadMoreProducts() {
    visibleLimit += (typeof PAGE_SIZE !== 'undefined' ? PAGE_SIZE : 24);
    renderCatalogGrid();
}

function renderCatalogGrid() {
    const grid = document.getElementById('catalogProductGrid');
    const empty = document.getElementById('catalogEmptyState');
    const counter = document.getElementById('resultCounterText');
    const resetLink = document.getElementById('resetFilterLink');
    const loadMoreWrap = document.getElementById('loadMoreWrapper');
    if (!grid) return;

    const dict = (typeof I18N !== 'undefined' && typeof currentLang !== 'undefined' && I18N[currentLang])
        ? I18N[currentLang]
        : { showing_text: "Ko‘rsatilmoqda", items_word: "ta" };

    const source = getActiveDataSource();
    const catNorm = normalizeName(catalogCategory);

    let filtered = source.filter(item => {
        const okCat = catalogCategory === 'Barchasi' || normalizeName(item.category) === catNorm;
        const okSearch = !catalogSearch || (typeof window.smartMatchProduct === 'function' ? window.smartMatchProduct(item, catalogSearch) : true);
        const okPrice = sortMode !== 'priced_only' || Number(item.priceNum || 0) > 0;
        return okCat && okSearch && okPrice;
    });

    if (sortMode === 'price_asc') filtered = [...filtered].sort((a, b) => (Number(a.priceNum) || 999999999) - (Number(b.priceNum) || 999999999));
    else if (sortMode === 'price_desc') filtered = [...filtered].sort((a, b) => (Number(b.priceNum) || 0) - (Number(a.priceNum) || 0));

    if (resetLink) resetLink.classList.toggle('hidden', catalogCategory === 'Barchasi' && !catalogSearch && sortMode === 'default');

    const visibleItems = filtered.slice(0, visibleLimit);
    const remaining = filtered.length - visibleItems.length;
    if (counter) counter.textContent = `${dict.showing_text}: ${visibleItems.length} / ${filtered.length} ${dict.items_word}`;

    if (loadMoreWrap) {
        if (remaining > 0) {
            loadMoreWrap.classList.remove('hidden');
            const remText = document.getElementById('remainingCountText');
            if (remText) remText.textContent = remaining;
        } else {
            loadMoreWrap.classList.add('hidden');
        }
    }

    if (filtered.length === 0) {
        grid.innerHTML = '';
        if (empty) empty.classList.remove('hidden');
        return;
    }
    if (empty) empty.classList.add('hidden');

    const fallbackImg = "/images/hero-4.webp";

    grid.innerHTML = visibleItems.map((item, idx) => {
        const displayName = getLocalizedItemName(item);
        const displayCat = typeof translateCategory === 'function' ? translateCategory(item.category) : item.category;
        const priceNum = Number(item.priceNum || 0);
        const displayPrice = priceNum > 0 ? `${priceNum.toLocaleString('uz-UZ')} so'm` : 'Kelishiladi';
        const imgSrc = item.image_url ? safeEscapeHTML(item.image_url) : fallbackImg;
        const ratingVal = (4.7 + ((idx % 3) * 0.1)).toFixed(1);
        const reviewsCount = 120 + ((idx * 37) % 850);

        return `
            <article class="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-emerald-500 transition-all duration-300 overflow-hidden flex flex-col justify-between group">
                <div onclick="openProductDetail('${safeEscapeHTML(item.id)}', '${catalogTab}')" class="cursor-pointer">
                    <div class="relative h-44 sm:h-48 w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center p-3 overflow-hidden">
                        <span class="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shadow-xs truncate max-w-[68%]">
                            ${safeEscapeHTML(displayCat)}
                        </span>
                        <button type="button" onclick="event.stopPropagation(); showToast('Istaklarga qo‘shildi')" aria-label="Istaklarga"
                                class="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-rose-50 text-slate-500 hover:text-rose-500 border border-slate-200/80 flex items-center justify-center shadow-xs transition">
                            <i class="fa-regular fa-heart text-xs"></i>
                        </button>
                        <img src="${imgSrc}"
                             alt="${safeEscapeHTML(displayName)}"
                             loading="lazy"
                             onerror="this.onerror=null;this.src='${fallbackImg}'"
                             class="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300">
                    </div>

                    <div class="p-3.5 pb-2 space-y-1.5">
                        <h3 class="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-emerald-700 transition">
                            ${safeEscapeHTML(displayName)}
                        </h3>
                        <div class="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                            <i class="fa-solid fa-star text-amber-400"></i>
                            <span class="text-slate-900 font-extrabold">${ratingVal}</span>
                            <span class="text-slate-400">(${reviewsCount})</span>
                        </div>
                        <div class="pt-0.5">
                            <span class="text-sm sm:text-base font-black ${priceNum > 0 ? 'text-slate-900' : 'text-emerald-700'}">
                                ${safeEscapeHTML(displayPrice)}
                            </span>
                        </div>
                    </div>
                </div>

                <div class="px-3.5 pb-3.5 pt-1">
                    <button type="button" onclick="addItemToCart('${safeEscapeHTML(item.id)}', '${catalogTab}')"
                            class="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 shadow-xs">
                        <i class="fa-solid fa-cart-shopping"></i>
                        <span>Savatga qo‘shish</span>
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

function openProductDetail(id, type) {
    const item = getActiveDataSource(type).find(x => String(x.id) === String(id));
    if (!item) return;
    const dict = (typeof I18N !== 'undefined' && typeof currentLang !== 'undefined' && I18N[currentLang])
        ? I18N[currentLang]
        : { comp_label: "Tarkibi:", price_label: "Narxi:", add_to_cart: "Savatga", ask_agronom: "Agronomdan so‘rash" };
    const displayName = getLocalizedItemName(item);
    const displayDesc = getLocalizedItemDesc(item);
    const displayCat = typeof translateCategory === 'function' ? translateCategory(item.category) : item.category;
    const displayPrice = formatPriceLabel(item);
    const detailImage = item.image_url ? `
        <div class="w-full h-56 bg-white border-b border-slate-100 flex items-center justify-center p-2 overflow-hidden">
            <img src="${safeEscapeHTML(item.image_url)}"
                 alt="${safeEscapeHTML(displayName)}"
                 onerror="this.parentElement.style.display='none'"
                 class="max-h-full max-w-full object-contain scale-125">
        </div>
    ` : '';

    const modal = document.getElementById('productDetailModal');
    const box = document.getElementById('productDetailContent');
    if (!modal || !box) return;
    box.innerHTML = `
        <div class="h-20 bg-gradient-to-r from-[#14532D] to-[#16A34A] flex items-center justify-between px-6 text-white">
            <div>
                <span class="text-xs uppercase font-bold text-emerald-100">${safeEscapeHTML(item.brand || item.origin || 'Bog‘bon')}</span>
                <h4 class="font-extrabold text-base">${safeEscapeHTML(displayCat)}</h4>
            </div>
            <button type="button" onclick="closeProductDetail()" class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
        </div>
        ${detailImage}
        <div class="p-6 space-y-4">
            <h3 class="text-xl font-extrabold text-slate-900">${safeEscapeHTML(displayName)}</h3>
            ${item.composition ? `<p class="p-3 rounded-xl bg-emerald-50 text-xs font-bold text-[#14532D]">${safeEscapeHTML(dict.comp_label)} ${safeEscapeHTML(item.composition)}</p>` : ''}
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${safeEscapeHTML(displayDesc)}</p>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span class="text-xs font-bold text-slate-500">${safeEscapeHTML(dict.price_label)}</span>
                <span class="text-base font-extrabold text-[#16A34A]">${safeEscapeHTML(displayPrice)}</span>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
                <button type="button" onclick="addItemToCart('${safeEscapeHTML(item.id)}', '${type}'); closeProductDetail();" class="py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-cart-plus"></i> ${safeEscapeHTML(dict.add_to_cart)}
                </button>
                <a href="https://t.me/Mr_kamolov_571?text=${encodeURIComponent(`Assalomu alaykum, Javlon Kamolov! "${item.name}" mahsuloti bo‘yicha ma'lumot olmoqchi edim.`)}" target="_blank" rel="noopener" class="py-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <i class="fa-brands fa-telegram"></i> ${safeEscapeHTML(dict.ask_agronom)}
                </a>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
}
function closeProductDetail() { document.getElementById('productDetailModal')?.classList.add('hidden'); }

function saveCart() { localStorage.setItem('bogbon_cart_v2', JSON.stringify(cart)); }
function addItemToCart(id, type) {
    const item = getActiveDataSource(type).find(x => String(x.id) === String(id));
    if (!item) return;
    const existing = cart.find(c => String(c.id) === String(id) && (c._tab || '') === (type || ''));
    if (existing) existing.qty += 1;
    else cart.push({ ...item, _tab: type || '', priceNum: Number(item.priceNum || item.price || 0), qty: 1 });
    saveCart();
    syncCartBadges();
    if (typeof showToast === 'function') showToast(`"${getLocalizedItemName(item)}" +1`);
}
function syncCartBadges() {
    const totalQty = cart.reduce((sum, x) => sum + Number(x.qty || 0), 0);
    const countBadge = document.getElementById('cartCountBadge');
    if (countBadge) countBadge.textContent = totalQty;
}
function clearCart() { cart = []; saveCart(); syncCartBadges(); renderCartDrawer(); }
function removeCartItem(idx) { cart.splice(idx, 1); saveCart(); syncCartBadges(); renderCartDrawer(); }
function updateCartQty(idx, delta) {
    if (!cart[idx]) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart(); syncCartBadges(); renderCartDrawer();
}
function renderCartDrawer() {
    const container = document.getElementById('cartItemsContainer');
    const dict = (typeof I18N !== 'undefined' && typeof currentLang !== 'undefined' && I18N[currentLang])
        ? I18N[currentLang]
        : { cart_empty: "Savat bo‘sh" };
    let totalSum = 0, negCount = 0;
    cart.forEach(item => {
        const p = Number(item.priceNum || item.price || 0);
        if (p > 0) totalSum += p * Number(item.qty || 1);
        else negCount += Number(item.qty || 1);
    });

    const pricedTotalEl = document.getElementById('cartPricedTotal');
    const negCountEl = document.getElementById('cartNegotiableCount');
    if (pricedTotalEl) pricedTotalEl.textContent = `${totalSum.toLocaleString('uz-UZ')} so'm`;
    if (negCountEl) negCountEl.textContent = `${negCount}`;

    if (!container) return;
    if (cart.length === 0) {
        container.innerHTML = `<div class="text-center py-16 text-slate-400 text-xs font-semibold">${safeEscapeHTML(dict.cart_empty)}</div>`;
        return;
    }
    container.innerHTML = cart.map((item, idx) => `
        <div class="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="min-w-0 flex-1">
                <p class="font-extrabold text-slate-900 text-xs truncate">${safeEscapeHTML(getLocalizedItemName(item))}</p>
                <p class="text-[11px] text-slate-500">${safeEscapeHTML(typeof translateCategory === 'function' ? translateCategory(item.category) : item.category)} • <strong class="text-emerald-700">${safeEscapeHTML(formatPriceLabel(item))}</strong></p>
            </div>
            <div class="flex items-center gap-1">
                <button type="button" onclick="updateCartQty(${idx}, -1)" class="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-xs">-</button>
                <span class="w-5 text-center text-xs font-extrabold">${item.qty}</span>
                <button type="button" onclick="updateCartQty(${idx}, 1)" class="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-xs">+</button>
                <button type="button" onclick="removeCartItem(${idx})" class="ml-1 w-7 h-7 rounded-lg bg-rose-50 text-rose-600 text-xs flex items-center justify-center"><i class="fa-solid fa-trash-can"></i></button>
            </div>
        </div>
    `).join('');
}
function checkoutTelegram() {
    if (cart.length === 0) return typeof showToast === 'function' ? showToast("Avval savatga mahsulot qo‘shing") : null;
    const name = document.getElementById('custName')?.value.trim() || "Mijoz";
    const phone = document.getElementById('custPhone')?.value.trim() || "Ko‘rsatilmagan";
    const itemsText = cart.map((x, i) => `${i + 1}. ${x.name} (${x.category}) — ${x.qty} dona`).join('\n');
    const msg = `Assalomu alaykum, Javlon Kamolov!\nBog‘bon Agromarket saytidan yangi buyurtma:\nMijoz: ${name}\nTelefon: ${phone}\n\nMahsulotlar:\n${itemsText}`;
    window.open(`https://t.me/Mr_kamolov_571?text=${encodeURIComponent(msg)}`, '_blank');
}
function openCartModal() { renderCartDrawer(); document.getElementById('cartModal')?.classList.remove('hidden'); }
function closeCartModal() { document.getElementById('cartModal')?.classList.add('hidden'); }

// ==========================================================================
// AQLLI QIDIRUV (KASALLIK, EKIN, KIRILL/LOTIN)
// ==========================================================================
function normalizeSearchQuery(str) {
    if (!str) return '';
    const cyrToLat = {
        'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z',
        'и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r',
        'с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'ts','ч':'ch','ш':'sh','щ':'sh',
        'ъ':'','ы':'i','ь':'','э':'e','ю':'yu','я':'ya','ў':'o','қ':'q','ғ':'g','ҳ':'h'
    };
    return String(str)
        .toLowerCase()
        .replace(/[‘’`']/g, '')
        .split('')
        .map(ch => cyrToLat[ch] || ch)
        .join('')
        .trim();
}

const AGRO_PROBLEM_SYNONYMS = {
    'zang': ['fungitsid', 'tebukonazol', 'propikonazol', 'azoksistrobin', 'triadimefon', 'granat', 'bugdoy', 'kasallik', 'zamburug'],
    'un shudring': ['fungitsid', 'oltingugurt', 'sera', 'topaz', 'tebukonazol', 'difenokonazol', 'zamburug'],
    'shira': ['insektitsid', 'imidakloprid', 'asetamiprid', 'tiametoksam', 'lambda', 'karate', 'konfidor', 'fego', 'hasharot'],
    'oqqanot': ['insektitsid', 'asetamiprid', 'piriproksifen', 'spiromesifen', 'tiametoksam', 'teppeki', 'fego', 'hasharot'],
    'kana': ['akaritsid', 'abamektin', 'vertimek', 'propargit', 'oltingugurt', 'gexsitiazoks'],
    'qurt': ['insektitsid', 'emamektin', 'benzoat', 'indoksakarb', 'xlorpirifos', 'prokleym', 'fego', 'hasharot'],
    'begona ot': ['gerbitsid', 'glifosat', '2,4-d', 'tribenuron', 'granstar', 'uragan', 'granat'],
    'ildiz': ['fosfor', 'ammofos', 'map', 'monokaliy', 'gumat', 'izabion', 'aminomass', 'radifarm'],
    'sargayish': ['azot', 'karbamid', 'selitra', 'temir', 'xelat', 'magniy', 'mikroelement'],
    'meva': ['kaliy', 'kalsiy', 'bor', 'sulfat', 'monokaliy', 'star extra'],
    'lenta': ['tomchilatib', 'shlang', 'layflat', 'kran', 'fiting', 'sugorish']
};

window.smartMatchProduct = function(product, rawQuery) {
    const q = normalizeSearchQuery(rawQuery);
    if (!q) return true;

    const haystack = normalizeSearchQuery([
        product.name,
        product.name_ru,
        product.name_en,
        product.category,
        product.sub_category,
        product.composition,
        product.active_ingredient,
        product.desc,
        product.desc_ru,
        product.description,
        product.brand,
        product.origin
    ].filter(Boolean).join(' '));

    if (haystack.includes(q)) return true;

    for (const [problemKey, relatedTerms] of Object.entries(AGRO_PROBLEM_SYNONYMS)) {
        if (q.includes(problemKey) || problemKey.includes(q)) {
            if (relatedTerms.some(term => haystack.includes(term))) return true;
        }
    }

    const words = q.split(/\s+/).filter(w => w.length > 2);
    if (words.length > 1) {
        return words.some(w => {
            if (haystack.includes(w)) return true;
            for (const [pKey, terms] of Object.entries(AGRO_PROBLEM_SYNONYMS)) {
                if (w.includes(pKey) && terms.some(t => haystack.includes(t))) return true;
            }
            return false;
        });
    }

    return false;
};

// ==========================================================================
// GOOGLE PRODUCT STRUCTURED DATA (JSON-LD) GENERATOR
// ==========================================================================
window.injectCatalogProductSchema = function(products) {
    if (!Array.isArray(products) || products.length === 0) return;

    document.getElementById('dynamicProductSchema')?.remove();

    const itemList = products.slice(0, 30).map((p, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": {
            "@type": "Product",
            "name": p.name || "Agro mahsulot",
            "description": p.description || p.desc || `${p.name} — Bog‘bon Agromarketi (Samarqand, Jomboy)`,
            "category": p.category || "Qishloq xo‘jaligi mahsuloti",
            "offers": {
                "@type": "Offer",
                "priceCurrency": "UZS",
                "price": Number(p.price) > 0 ? Number(p.price) : 0,
                "availability": "https://schema.org/InStock",
                "seller": { "@type": "Organization", "name": "Bog‘bon Agromarketi" }
            }
        }
    }));

    const schemaScript = document.createElement('script');
    schemaScript.id = 'dynamicProductSchema';
    schemaScript.type = 'application/ld+json';
    schemaScript.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Bog‘bon Agromarketi Katalogi",
        "itemListElement": itemList
    });

    document.head.appendChild(schemaScript);
};

// =========================================================================
// O'G'IT KALKULYATORINI BOGBON_CART_V2 SAVATIGA ULASH
// =========================================================================
function mergeExternalItemsToCart(items) {
    if (!Array.isArray(items) || items.length === 0) return;

    items.forEach(item => {
        const cleanName = String(item.name || item.title || item.fertilizer_name || "Mineral o‘g‘it").trim();
        const bagsQty = Math.max(1, Math.round(Number(item.qty || item.bags || item.count || 1)));
        const unitPrice = Number(item.priceNum || item.price || 0);
        const itemId = item.id || ('fert_' + normalizeName(cleanName));

        const catalogMatch = FERTILIZERS_DATA.find(f => normalizeName(f.name) === normalizeName(cleanName));
        const finalPrice = unitPrice > 0 ? unitPrice : (catalogMatch ? Number(catalogMatch.priceNum || 0) : 0);

        const labelName = item.kg ? `${cleanName} (${bagsQty} qop / ${item.kg} kg)` : cleanName;
        const existing = cart.find(c => String(c.id) === String(itemId) || normalizeName(c.name) === normalizeName(labelName));
        if (existing) {
            existing.qty += bagsQty;
        } else {
            cart.push({
                id: itemId,
                _tab: 'fertilizers',
                category: "Mineral o‘g‘itlar",
                name: labelName,
                priceNum: finalPrice,
                qty: bagsQty
            });
        }
    });

    saveCart();
    syncCartBadges();
    renderCartDrawer();
}

window.addFertilizerPlanToCart = mergeExternalItemsToCart;

(function interceptLegacyCartWrites() {
    const origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function(key, value) {
        origSetItem(key, value);
        if (key === 'bogbon_cart' || key === 'cart' || key === 'fertilizer_cart') {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    mergeExternalItemsToCart(parsed);
                    localStorage.removeItem(key);
                }
            } catch (_) {}
        }
    };
})();

document.addEventListener('DOMContentLoaded', () => {
    syncCartBadges();
    setTimeout(() => {
        if (typeof syncProductsFromSupabase === 'function') {
            syncProductsFromSupabase(false);
        }
    }, 300);
});
