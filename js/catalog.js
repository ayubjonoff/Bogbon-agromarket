// =========================================================================
// 3. MAHSULOTLAR BAZASI, SUPABASE SINXRONIZATSIYA, KATALOG, SAVAT VA SEVIMLILAR (js/catalog.js)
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

window.FERTILIZERS_DATA = FERTILIZERS_DATA;
window.CHEMICALS_DATA   = CHEMICALS_DATA;
window.SEEDS_DATA       = SEEDS_DATA;
window.IRRIGATION_DATA  = IRRIGATION_DATA;
window.FLOWERS_DATA     = FLOWERS_DATA;
window.AGROGOODS_DATA   = AGROGOODS_DATA;

const FAVORITES_STORAGE_KEY = 'bogbon_favorites_v1';
const CART_STORAGE_KEY      = 'bogbon_cart_v2';

let catalogTab = 'fertilizers';
let catalogCategory = 'Barchasi';
let catalogSearch = '';
let sortMode = 'default';
let visibleLimit = typeof PAGE_SIZE !== 'undefined' ? PAGE_SIZE : 24;
let cart = readStoredArray(CART_STORAGE_KEY);
let activeCategoryIds = null;
let inactiveCategoryNames = new Set();
let deletedProductIds = new Set();

function readStoredArray(key) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
        return [];
    }
}

function normalizeName(str) {
    return (str || '').toLowerCase().replace(/[^a-z0-9а-яёўқғҳ]+/gi, '');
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

function getAllCatalogGroups() {
    return [
        { tab: 'fertilizers', arr: FERTILIZERS_DATA },
        { tab: 'chem',        arr: CHEMICALS_DATA },
        { tab: 'seeds',       arr: SEEDS_DATA },
        { tab: 'irrigation',  arr: IRRIGATION_DATA },
        { tab: 'flowers',     arr: FLOWERS_DATA },
        { tab: 'agrogoods',   arr: AGROGOODS_DATA }
    ];
}

function findCatalogItem(id, type = catalogTab) {
    const direct = getActiveDataSource(type).find(x => String(x.id) === String(id));
    if (direct) return direct;

    for (const group of getAllCatalogGroups()) {
        const found = group.arr.find(x => String(x.id) === String(id));
        if (found) return found;
    }
    return null;
}

// =========================================================================
// SEVIMLILAR
// =========================================================================
function readCatalogFavorites() {
    return readStoredArray(FAVORITES_STORAGE_KEY);
}

function writeCatalogFavorites(items) {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('bogbon:favorites-changed', { detail: items }));
}

function isCatalogFavorite(id) {
    return readCatalogFavorites().some(x => String(x.id) === String(id));
}

function syncFavoriteHeartsUI() {
    const favIds = new Set(readCatalogFavorites().map(x => String(x.id)));

    document.querySelectorAll('[data-fav-product-id]').forEach(btn => {
        const active = favIds.has(String(btn.dataset.favProductId));
        btn.classList.toggle('text-rose-500', active);
        btn.classList.toggle('text-rose-600', active);
        btn.classList.toggle('border-rose-200', active);
        btn.classList.toggle('border-rose-300', active);
        btn.classList.toggle('bg-rose-50', active);
        btn.classList.toggle('text-slate-500', !active);
        btn.classList.toggle('text-slate-600', !active);

        const icon = btn.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-solid', active);
            icon.classList.toggle('fa-regular', !active);
        }
    });
}

async function toggleCatalogFavorite(id, type = catalogTab, btnEl = null) {
    const item = findCatalogItem(id, type);
    if (!item) return;

    const payload = {
        id: String(item.id),
        name: getLocalizedItemName(item) || item.name,
        price: Number(item.priceNum || item.price || 0),
        unit: item.weight || item.unit || 'dona',
        category: item.category || '',
        image: item.image_url || item.image || '/images/hero-4.webp',
        description: item.desc || item.description || ''
    };

    const current = readCatalogFavorites();
    const exists = current.some(x => String(x.id) === payload.id);
    const next = exists
        ? current.filter(x => String(x.id) !== payload.id)
        : [payload, ...current];

    writeCatalogFavorites(next);
    syncFavoriteHeartsUI();

    if (window.BogbonFavorites && typeof window.BogbonFavorites.toggle === 'function') {
        try {
            await window.BogbonFavorites.toggle(payload);
        } catch (err) {
            console.warn('BogbonFavorites sync warning:', err);
        }
    }

    if (typeof window.renderDashFavorites === 'function') {
        try { window.renderDashFavorites(); } catch (_) {}
    }

    if (btnEl) {
        btnEl.classList.add('scale-110');
        setTimeout(() => btnEl.classList.remove('scale-110'), 180);
    }

    if (typeof showToast === 'function') {
        showToast(exists ? 'Sevimlilardan olib tashlandi' : 'Sevimlilarga qo‘shildi');
    }
}

window.toggleCatalogFavorite = toggleCatalogFavorite;
window.syncFavoriteHeartsUI = syncFavoriteHeartsUI;
window.addEventListener('bogbon:favorites-changed', syncFavoriteHeartsUI);
window.addEventListener('storage', (e) => {
    if (e.key === FAVORITES_STORAGE_KEY) syncFavoriteHeartsUI();
    if (e.key === CART_STORAGE_KEY) {
        cart = readStoredArray(CART_STORAGE_KEY);
        syncCartBadges();
    }
});

// =========================================================================
// SUPABASE SINXRONIZATSIYA
// =========================================================================
function isRowHiddenByAdminState(row) {
    if (!row) return true;
    if (row.id !== undefined && deletedProductIds.has(String(row.id))) return true;
    if (row.is_deleted === true || row.deleted === true) return true;
    if (row.deleted_at || row.archived_at) return true;

    const status = String(row.status || 'active').toLowerCase();
    if (status === 'archived' || status === 'inactive' || status === 'deleted') return true;

    if (row.is_active === false) return true;

    if (activeCategoryIds && row.category_id && !activeCategoryIds.has(String(row.category_id))) {
        return true;
    }

    const catNorm = normalizeName(row.category);
    if (catNorm && inactiveCategoryNames.has(catNorm)) {
        return true;
    }

    return false;
}

function mapSupabaseRowToCatalogItem(row) {
    const dbId = String(row.id || '');
    const dbName = String(row.name || row.title || '').trim();
    const dbNameRu = String(row.name_ru || '').trim();
    const dbNameEn = String(row.name_en || '').trim();
    const dbPrice = parseSupabaseRowPrice(row);
    const dbDesc = row.description || row.desc || '';
    const dbDescRu = row.description_ru || '';
    const dbDescEn = row.description_en || '';
    const dbCat = String(row.category || 'Boshqa').trim();
    const dbBrand = String(row.brand || row.origin || 'Bog‘bon').trim();
    const dbImage = String(row.image_url || row.image || '').trim();
    const dbComp = String(row.composition || row.active_ingredient || '').trim();
    const dbUnit = String(row.unit || row.weight || '').trim();

    return {
        id: dbId || `sb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: dbCat,
        category_id: row.category_id || null,
        status: row.status || 'active',
        name: dbName,
        name_ru: dbNameRu,
        name_en: dbNameEn,
        brand: dbBrand,
        composition: dbComp,
        weight: dbUnit,
        priceNum: dbPrice,
        price: dbPrice,
        desc: dbDesc || "Bog‘bon Agromarketi mahsuloti.",
        desc_ru: dbDescRu,
        desc_en: dbDescEn,
        image_url: dbImage
    };
}

function resolveTargetCatalogArray(row, item) {
    const dbId = String(row.id || '').toLowerCase();
    const dbSection = String(row.section || '').toLowerCase();
    const dbCat = String(item.category || '').toLowerCase();

    if (dbSection.includes('seed') || dbId.startsWith('sd') || dbCat.includes('urug')) return SEEDS_DATA;
    if (dbSection.includes('chem') || dbId.startsWith('ch') || dbCat.includes('gerb') || dbCat.includes('fung') || dbCat.includes('insek') || dbCat.includes('himoya')) return CHEMICALS_DATA;
    if (dbSection.includes('irr') || dbId.startsWith('ir') || dbSection.includes('sug') || dbCat.includes('sug') || dbCat.includes('shlang') || dbCat.includes('lenta')) return IRRIGATION_DATA;
    if (dbSection.includes('flow') || dbId.startsWith('fl') || dbCat.includes('gul')) return FLOWERS_DATA;
    if (dbSection.includes('agro') || dbId.startsWith('ag') || dbCat.includes('jihoz') || dbCat.includes('q/x')) return AGROGOODS_DATA;
    return FERTILIZERS_DATA;
}

function replaceCatalogArraysFromRows(rows) {
    SEEDS_DATA.length = 0;
    FERTILIZERS_DATA.length = 0;
    CHEMICALS_DATA.length = 0;
    IRRIGATION_DATA.length = 0;
    FLOWERS_DATA.length = 0;
    AGROGOODS_DATA.length = 0;

    const seenIds = new Set();

    rows.forEach(row => {
        if (isRowHiddenByAdminState(row)) return;
        const dbName = String(row.name || row.title || '').trim();
        if (!dbName) return;

        const item = mapSupabaseRowToCatalogItem(row);
        if (seenIds.has(String(item.id))) return;
        seenIds.add(String(item.id));

        const targetArr = resolveTargetCatalogArray(row, item);
        targetArr.push(item);
    });

    window.FERTILIZERS_DATA = FERTILIZERS_DATA;
    window.CHEMICALS_DATA   = CHEMICALS_DATA;
    window.SEEDS_DATA       = SEEDS_DATA;
    window.IRRIGATION_DATA  = IRRIGATION_DATA;
    window.FLOWERS_DATA     = FLOWERS_DATA;
    window.AGROGOODS_DATA   = AGROGOODS_DATA;
}

async function syncCategoryStatesFromSupabase(sb) {
    try {
        const { data: cats, error } = await sb.from('categories').select('id,name,is_active');
        if (error || !Array.isArray(cats) || cats.length === 0) {
            activeCategoryIds = null;
            inactiveCategoryNames = new Set();
            return;
        }
        activeCategoryIds = new Set(cats.filter(c => c.is_active !== false).map(c => String(c.id)));
        inactiveCategoryNames = new Set(
            cats.filter(c => c.is_active === false).map(c => normalizeName(c.name)).filter(Boolean)
        );
    } catch (_) {
        activeCategoryIds = null;
        inactiveCategoryNames = new Set();
    }
}

async function syncProductsFromSupabase(notify = false) {
    const badge = document.getElementById('dbSyncBadge');
    try {
        if (!window.supabaseClient) {
            throw new Error("Supabase ulanishi topilmadi (window.supabaseClient yo'q)");
        }

        await syncCategoryStatesFromSupabase(window.supabaseClient);

        const { data, error } = await window.supabaseClient
            .from('products')
            .select('*');

        if (error) throw error;

        if (Array.isArray(data)) {
            const serverIds = new Set(data.map(r => String(r.id)));
            for (const delId of Array.from(deletedProductIds)) {
                if (!serverIds.has(delId)) deletedProductIds.delete(delId);
            }

            replaceCatalogArraysFromRows(data);

            const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : { types_word: "xil" };
            const fertEl = document.getElementById('metricFertCount');
            const chemEl = document.getElementById('metricChemCount');
            const seedsEl = document.getElementById('metricSeedsCount');
            if (fertEl) fertEl.textContent = `${FERTILIZERS_DATA.length} ${dict.types_word}`;
            if (chemEl) chemEl.textContent = `${CHEMICALS_DATA.length} ${dict.types_word}`;
            if (seedsEl) seedsEl.textContent = `${SEEDS_DATA.length} ${dict.types_word}`;

            if (typeof window.injectCatalogProductSchema === 'function') {
                window.injectCatalogProductSchema(data.filter(r => !isRowHiddenByAdminState(r)));
            }

            renderCatalogCategories();
            renderCatalogGrid();

            if (typeof window.refreshSpatialCatalogFromSupabase === 'function') {
                window.refreshSpatialCatalogFromSupabase(data.filter(r => !isRowHiddenByAdminState(r)));
            } else if (typeof window.refreshCatalogAfterAdminMutation === 'function' && window.__bogbonMutatingSync !== true) {
                window.dispatchEvent(new CustomEvent('bogbon:catalog-synced', { detail: data }));
            }
        }

        if (badge) {
            const visibleCount = getAllCatalogGroups().reduce((sum, g) => sum + g.arr.length, 0);
            badge.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> Supabase (${visibleCount})`;
        }
        if (notify && typeof showToast === 'function') showToast("Ma'lumotlar Supabase bazasidan yangilandi!");
    } catch (err) {
        console.error("Supabase sync xatosi:", err);
        if (badge) {
            badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-400"></i> Lokal rejim`;
        }
    }
}

window.syncProductsFromSupabase = syncProductsFromSupabase;

window.refreshCatalogAfterAdminMutation = async function(affectedId = null, options = {}) {
    window.__bogbonMutatingSync = true;
    try {
        if (affectedId !== null && affectedId !== undefined) {
            const targetId = String(affectedId);
            if (options.isDeleted !== false) {
                deletedProductIds.add(targetId);
            }
            for (const group of getAllCatalogGroups()) {
                for (let i = group.arr.length - 1; i >= 0; i--) {
                    if (String(group.arr[i].id) === targetId) {
                        group.arr.splice(i, 1);
                    }
                }
            }
            if (options.removeFromCart !== false) {
                cart = cart.filter(c => String(c.id) !== targetId);
                saveCart();
                syncCartBadges();
            }
        }

        if (options.categoryName) {
            const normCat = normalizeName(options.categoryName);
            for (const group of getAllCatalogGroups()) {
                for (let i = group.arr.length - 1; i >= 0; i--) {
                    if (normalizeName(group.arr[i].category) === normCat) {
                        group.arr.splice(i, 1);
                    }
                }
            }
        }

        await syncProductsFromSupabase(false);
        window.dispatchEvent(new CustomEvent('bogbon:catalog-mutated', { detail: { affectedId, options } }));
    } finally {
        window.__bogbonMutatingSync = false;
    }
};

function getActiveDataSource(tab = catalogTab) {
    const map = {
        fertilizers: FERTILIZERS_DATA,
        chem: CHEMICALS_DATA,
        seeds: SEEDS_DATA,
        irrigation: IRRIGATION_DATA,
        flowers: FLOWERS_DATA,
        agrogoods: AGROGOODS_DATA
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

    const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : {};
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
            ? "px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#FF6400] text-white shadow-sm transition"
            : "px-3 py-1.5 rounded-xl text-xs font-extrabold bg-slate-100 text-slate-700 hover:bg-slate-200 transition";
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
    source.forEach(item => { counts[item.category] = (counts[item.category] || 0) + 1; });

    const cats = ['Barchasi', ...Object.keys(counts)];
    bar.innerHTML = cats.map(cat => {
        const count = cat === 'Barchasi' ? source.length : counts[cat];
        const active = catalogCategory === cat;
        const label = typeof translateCategory === 'function' ? translateCategory(cat) : cat;
        return `
            <button type="button" data-cat="${escapeHTML(cat)}" onclick="selectCatalogCategory(this.dataset.cat)"
                    class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition inline-flex items-center gap-1.5 ${
                        active ? 'bg-[#FF6400] text-white border-[#FF6400]' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#FF6400]'
                    }">
                <span>${escapeHTML(label)}</span>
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
    const clearBtn = document.getElementById('clearSearchBtn');
    if (input) input.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    renderCatalogGrid();
}

function applySortFilter() {
    const sel = document.getElementById('priceFilterSelect');
    if (!sel) return;
    sortMode = sel.value;
    renderCatalogGrid();
}

function resetCatalogFilters() {
    catalogCategory = 'Barchasi';
    catalogSearch = '';
    sortMode = 'default';
    const input = document.getElementById('catalogSearchInput');
    const priceSel = document.getElementById('priceFilterSelect');
    const clearBtn = document.getElementById('clearSearchBtn');
    if (input) input.value = '';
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

    const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : { showing_text: "Ko‘rsatilmoqda", items_word: "ta", add_to_cart: "Savatga qo‘shish" };
    const source = getActiveDataSource();
    let filtered = source.filter(item => {
        const okCat = catalogCategory === 'Barchasi' || item.category === catalogCategory;
        const okSearch = !catalogSearch || window.smartMatchProduct(item, catalogSearch);
        const okPrice = sortMode !== 'priced_only' || item.priceNum > 0;
        return okCat && okSearch && okPrice;
    });

    if (sortMode === 'price_asc') filtered = [...filtered].sort((a, b) => (a.priceNum || 999999999) - (b.priceNum || 999999999));
    else if (sortMode === 'price_desc') filtered = [...filtered].sort((a, b) => b.priceNum - a.priceNum);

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
    const favIds = new Set(readCatalogFavorites().map(x => String(x.id)));

    grid.innerHTML = visibleItems.map((item, idx) => {
        const displayName = getLocalizedItemName(item);
        const displayCat = typeof translateCategory === 'function' ? translateCategory(item.category) : item.category;
        const displayPrice = item.priceNum > 0
            ? `${item.priceNum.toLocaleString('uz-UZ')} so'm`
            : 'Kelishiladi';
        const imgSrc = item.image_url ? escapeHTML(item.image_url) : fallbackImg;
        const ratingVal = (4.7 + ((idx % 3) * 0.1)).toFixed(1);
        const reviewsCount = 120 + ((idx * 37) % 850);
        const isFav = favIds.has(String(item.id));

        return `
            <article class="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-emerald-500 transition-all duration-300 overflow-hidden flex flex-col justify-between group">
                <div onclick="openProductDetail('${escapeHTML(String(item.id))}', '${catalogTab}')" class="cursor-pointer">
                    <div class="relative h-44 sm:h-48 w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center p-3 overflow-hidden">
                        <span class="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shadow-xs truncate max-w-[68%]">
                            ${escapeHTML(displayCat)}
                        </span>
                        <button type="button"
                                data-fav-product-id="${escapeHTML(String(item.id))}"
                                onclick="event.stopPropagation(); toggleCatalogFavorite('${escapeHTML(String(item.id))}', '${catalogTab}', this)"
                                aria-label="Sevimlilarga qo‘shish"
                                class="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full ${isFav ? 'bg-rose-50 text-rose-500 border-rose-200' : 'bg-white/95 text-slate-500 border-slate-200/80'} hover:bg-rose-50 hover:text-rose-500 border flex items-center justify-center shadow-xs transition">
                            <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart text-xs"></i>
                        </button>
                        <img src="${imgSrc}"
                             alt="${escapeHTML(displayName)}"
                             loading="lazy"
                             onerror="this.onerror=null;this.src='${fallbackImg}'"
                             class="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300">
                    </div>

                    <div class="p-3.5 pb-2 space-y-1.5">
                        <h3 class="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-emerald-700 transition">
                            ${escapeHTML(displayName)}
                        </h3>
                        <div class="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                            <i class="fa-solid fa-star text-amber-400"></i>
                            <span class="text-slate-900 font-extrabold">${ratingVal}</span>
                            <span class="text-slate-400">(${reviewsCount})</span>
                        </div>
                        <div class="pt-0.5">
                            <span class="text-sm sm:text-base font-black ${item.priceNum > 0 ? 'text-slate-900' : 'text-[#FF6400]'}">
                                ${escapeHTML(displayPrice)}
                            </span>
                        </div>
                    </div>
                </div>

                <div class="px-3.5 pb-3.5 pt-1">
                    <button type="button" onclick="addItemToCart('${escapeHTML(String(item.id))}', '${catalogTab}')"
                            class="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 shadow-xs">
                        <i class="fa-solid fa-cart-shopping"></i>
                        <span>${escapeHTML(dict.add_to_cart || "Savatga qo‘shish")}</span>
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

function openProductDetail(id, type) {
    const item = findCatalogItem(id, type);
    if (!item) return;

    const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : { comp_label: "Tarkibi:", price_label: "Narxi:", add_to_cart: "Savatga", ask_agronom: "Agronomdan so‘rash" };
    const displayName = getLocalizedItemName(item);
    const displayDesc = getLocalizedItemDesc(item);
    const displayCat = typeof translateCategory === 'function' ? translateCategory(item.category) : item.category;
    const displayPrice = typeof getLocalizedPriceLabel === 'function' ? getLocalizedPriceLabel(item) : (item.priceNum > 0 ? `${item.priceNum.toLocaleString('uz-UZ')} so'm` : 'Kelishiladi');
    const isFav = isCatalogFavorite(item.id);

    const detailImage = item.image_url ? `
        <div class="w-full h-56 bg-white border-b border-slate-100 flex items-center justify-center p-2 overflow-hidden">
            <img src="${escapeHTML(item.image_url)}"
                 alt="${escapeHTML(displayName)}"
                 onerror="this.parentElement.style.display='none'"
                 class="max-h-full max-w-full object-contain scale-125">
        </div>
    ` : '';

    const modal = document.getElementById('productDetailModal');
    const box = document.getElementById('productDetailContent');
    if (!modal || !box) return;

    box.innerHTML = `
        <div class="h-20 bg-gradient-to-r from-[#7C2D12] to-[#FF6400] flex items-center justify-between px-6 text-white">
            <div>
                <span class="text-xs uppercase font-bold text-orange-200">${escapeHTML(item.brand || item.origin || 'Bog‘bon')}</span>
                <h4 class="font-extrabold text-base">${escapeHTML(displayCat)}</h4>
            </div>
            <button type="button" onclick="closeProductDetail()" class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
        </div>
        ${detailImage}
        <div class="p-6 space-y-4">
            <h3 class="text-xl font-extrabold text-slate-900">${escapeHTML(displayName)}</h3>
            ${item.composition ? `<p class="p-3 rounded-xl bg-orange-50 text-xs font-bold text-[#7C2D12]">${escapeHTML(dict.comp_label)} ${escapeHTML(item.composition)}</p>` : ''}
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeHTML(displayDesc)}</p>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span class="text-xs font-bold text-slate-500">${escapeHTML(dict.price_label)}</span>
                <span class="text-base font-extrabold text-[#D95500]">${escapeHTML(displayPrice)}</span>
            </div>
            <div class="grid grid-cols-[1fr_1fr_auto] gap-2.5">
                <button type="button" onclick="addItemToCart('${escapeHTML(String(item.id))}', '${type}'); closeProductDetail();" class="py-3 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-cart-plus"></i> ${escapeHTML(dict.add_to_cart)}
                </button>
                <a href="https://t.me/Mr_kamolov_571?text=${encodeURIComponent(`Assalomu alaykum, Javlon Kamolov! "${item.name}" mahsuloti bo‘yicha ma'lumot olmoqchi edim.`)}" target="_blank" rel="noopener" class="py-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <i class="fa-brands fa-telegram"></i> ${escapeHTML(dict.ask_agronom)}
                </a>
                <button type="button"
                        data-fav-product-id="${escapeHTML(String(item.id))}"
                        onclick="toggleCatalogFavorite('${escapeHTML(String(item.id))}', '${type}', this)"
                        aria-label="Sevimlilarga qo‘shish"
                        class="px-3.5 py-3 rounded-xl border ${isFav ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-slate-200 bg-white text-slate-600'} hover:border-rose-300 hover:text-rose-600 flex items-center justify-center transition">
                    <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                </button>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
}

function closeProductDetail() {
    const modal = document.getElementById('productDetailModal');
    if (modal) modal.classList.add('hidden');
}

// =========================================================================
// SAVAT
// =========================================================================
function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function addItemToCart(id, type) {
    const item = findCatalogItem(id, type);
    if (!item) return;
    const existing = cart.find(c => String(c.id) === String(id));
    if (existing) existing.qty += 1;
    else cart.push({ ...item, qty: 1 });
    saveCart();
    syncCartBadges();
    if (typeof showToast === 'function') showToast(`"${getLocalizedItemName(item)}" +1`);
}

function syncCartBadges() {
    const totalQty = cart.reduce((sum, x) => sum + (Number(x.qty) || 0), 0);
    const countBadge = document.getElementById('cartCountBadge');
    if (countBadge) countBadge.textContent = totalQty;
}

function clearCart() { cart = []; saveCart(); syncCartBadges(); renderCartDrawer(); }
function removeCartItem(idx) { cart.splice(idx, 1); saveCart(); syncCartBadges(); renderCartDrawer(); }
function updateCartQty(idx, delta) {
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart(); syncCartBadges(); renderCartDrawer();
}

function renderCartDrawer() {
    const container = document.getElementById('cartItemsContainer');
    const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : { cart_empty: "Savat bo‘sh" };
    let totalSum = 0, negCount = 0;
    cart.forEach(item => { if (item.priceNum > 0) totalSum += item.priceNum * item.qty; else negCount += item.qty; });

    const pricedTotalEl = document.getElementById('cartPricedTotal');
    const negCountEl = document.getElementById('cartNegotiableCount');
    if (pricedTotalEl) pricedTotalEl.textContent = `${totalSum.toLocaleString('ru-RU')} so'm`;
    if (negCountEl) negCountEl.textContent = `${negCount}`;

    if (!container) return;
    if (cart.length === 0) {
        container.innerHTML = `<div class="text-center py-16 text-slate-400 text-xs font-semibold">${escapeHTML(dict.cart_empty)}</div>`;
        return;
    }
    container.innerHTML = cart.map((item, idx) => `
        <div class="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="min-w-0 flex-1">
                <p class="font-extrabold text-slate-900 text-xs truncate">${escapeHTML(getLocalizedItemName(item))}</p>
                <p class="text-[11px] text-slate-500">${escapeHTML(typeof translateCategory === 'function' ? translateCategory(item.category) : item.category)} • <strong class="text-agro-700">${escapeHTML(typeof getLocalizedPriceLabel === 'function' ? getLocalizedPriceLabel(item) : (item.priceNum > 0 ? `${item.priceNum.toLocaleString('uz-UZ')} so'm` : 'Kelishiladi'))}</strong></p>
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

// =========================================================================
// AQLLI QIDIRUV
// =========================================================================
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
        product.name, product.name_ru, product.name_en, product.category,
        product.sub_category, product.composition, product.active_ingredient,
        product.desc, product.desc_ru, product.description, product.brand, product.origin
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

// =========================================================================
// GOOGLE PRODUCT STRUCTURED DATA (JSON-LD)
// =========================================================================
window.injectCatalogProductSchema = function(products) {
    if (!Array.isArray(products) || products.length === 0) return;

    const oldScript = document.getElementById('dynamicProductSchema');
    if (oldScript) oldScript.remove();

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
                "seller": {
                    "@type": "Organization",
                    "name": "Bog‘bon Agromarketi"
                }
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
// O'G'IT KALKULYATORINI BOGBON_CART_V2 SAVATIGA AVTOMATIK ULASH
// =========================================================================
function mergeExternalItemsToCart(items) {
    if (!Array.isArray(items) || items.length === 0) return;

    items.forEach(item => {
        const cleanName = String(item.name || item.title || item.fertilizer_name || "Mineral o‘g‘it").trim();
        const bagsQty = Math.max(1, Math.round(Number(item.qty || item.bags || item.count || 1)));
        const unitPrice = Number(item.priceNum || item.price || 0);
        const itemId = item.id || ('fert_' + normalizeName(cleanName));

        const catalogMatch = FERTILIZERS_DATA.find(f => normalizeName(f.name) === normalizeName(cleanName));
        const finalPrice = unitPrice > 0 ? unitPrice : (catalogMatch ? catalogMatch.priceNum : 0);

        const labelName = item.kg
            ? `${cleanName} (${bagsQty} qop / ${item.kg} kg)`
            : cleanName;

        const existing = cart.find(c => c.id === itemId || normalizeName(c.name) === normalizeName(labelName));
        if (existing) {
            existing.qty += bagsQty;
        } else {
            cart.push({
                id: itemId,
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
    syncFavoriteHeartsUI();
    setTimeout(() => {
        if (typeof syncProductsFromSupabase === 'function') {
            syncProductsFromSupabase(false);
        }
    }, 300);
});
