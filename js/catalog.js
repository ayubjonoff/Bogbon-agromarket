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
let _syncInFlight = null;

function safeEscape(val) {
    if (typeof window.escapeHTML === 'function') return window.escapeHTML(String(val ?? ''));
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatPriceUz(num) {
    const n = Number(num) || 0;
    return `${Math.round(n).toLocaleString('ru-RU')} so'm`;
}

function loadCartSafe() {
    try {
        const parsed = JSON.parse(localStorage.getItem('bogbon_cart_v2') || '[]');
        return Array.isArray(parsed) ? parsed.filter(x => x && typeof x === 'object') : [];
    } catch (_) {
        return [];
    }
}

function loadWishlistSafe() {
    try {
        const parsed = JSON.parse(localStorage.getItem('bogbon_wishlist_v1') || '[]');
        return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (_) {
        return [];
    }
}

let cart = loadCartSafe();
let wishlistIds = loadWishlistSafe();

function saveWishlist() {
    try {
        localStorage.setItem('bogbon_wishlist_v1', JSON.stringify(wishlistIds));
    } catch (_) {}
}

function toggleWishlist(id, btnEl) {
    const key = String(id || '');
    if (!key) return;
    const idx = wishlistIds.indexOf(key);
    const added = idx === -1;
    if (added) wishlistIds.push(key);
    else wishlistIds.splice(idx, 1);
    saveWishlist();

    if (btnEl) {
        const icon = btnEl.querySelector('i');
        if (icon) icon.className = added ? 'fa-solid fa-heart text-xs text-rose-500' : 'fa-regular fa-heart text-xs';
        btnEl.classList.toggle('text-rose-500', added);
        btnEl.classList.toggle('text-slate-500', !added);
    }
    if (typeof showToast === 'function') {
        showToast(added ? 'Sevimlilarga qo‘shildi' : 'Sevimlilardan olib tashlandi');
    }
}

function normalizeName(str) {
    return String(str || '').toLowerCase().replace(/[^a-z0-9а-яёўқғҳ]+/gi, '');
}

/* ==========================================================================
   BOG'BON AGROMARKET — AQLLI QIDIRUV VA KIRILL/LOTIN NORMALIZATSIYA
   ========================================================================== */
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
        .replace(/[‘’`'\u02BB\u02BC\u00B4\u02C8]/g, '')
        .split('')
        .map(ch => cyrToLat[ch] || ch)
        .join('')
        .trim();
}

function parseSupabaseRowPrice(row) {
    if (!row || typeof row !== 'object') return 0;
    const candidates = [row.price, row.priceNum, row.price_uzs, row.narxi, row.retail_price, row.cost];
    for (const val of candidates) {
        if (val === null || val === undefined || val === '') continue;
        if (typeof val === 'number' && isFinite(val) && val > 0) return Math.round(val);
        let s = String(val).replace(/[^\d.,]/g, '');
        if (!s) continue;
        const lastDot = s.lastIndexOf('.');
        const lastComma = s.lastIndexOf(',');
        const lastSep = Math.max(lastDot, lastComma);
        if (lastSep !== -1) {
            const digitsAfter = s.length - lastSep - 1;
            if (digitsAfter === 2 || digitsAfter === 1) {
                s = s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1);
            } else {
                s = s.replace(/[.,]/g, '');
            }
        }
        const num = parseFloat(s);
        if (!isNaN(num) && isFinite(num) && num > 0) return Math.round(num);
    }
    return 0;
}

function getRootCategory(cat, byId) {
    let cur = cat;
    const visited = new Set();
    while (cur && cur.parent_id && byId.has(String(cur.parent_id)) && !visited.has(String(cur.id))) {
        visited.add(String(cur.id));
        cur = byId.get(String(cur.parent_id));
    }
    return cur || cat;
}

function mapCategoryToTab(cat) {
    const raw = normalizeSearchQuery([cat?.name, cat?.slug, cat?.description].filter(Boolean).join(' '));
    const text = raw.replace(/[^a-z0-9\s]+/g, ' ');
    if (/(sugor|irrig|pvc|quvur|lenta|tomchilat|tomizg|layflat|layflet|poliflet|shlang|fit+ing|mandal|salnik|kran)/.test(text)) return 'irrigation';
    if (/(urug|seed|bugdoy|sabzavot|karam|pomidor|piyoz|bodring|poliz)/.test(text)) return 'seeds';
    if (/(gerb|fung|insek|akarit|pestis|himoya|dori|chem|biopreparat)/.test(text)) return 'chem';
    if (/(^|\s)(gul|gullar|atirgul|orxideya|kochat|flow)/.test(text)) return 'flowers';
    if (/(jihoz|asbob|purkagich|opriskiv|sekator|agro\s*goods|agrojihoz)/.test(text)) return 'agrogoods';
    return 'fertilizers';
}

function resolveTabForRow(row, catById, dbCatName) {
    const secNorm = normalizeSearchQuery(row.section || '');
    if (secNorm) {
        if (/(seed|urug)/.test(secNorm)) return 'seeds';
        if (/(chem|himoya|gerb|fung|insek|pest)/.test(secNorm)) return 'chem';
        if (/(irr|sugor|tomch|shlang|lenta)/.test(secNorm)) return 'irrigation';
        if (/(flow|gul|kochat)/.test(secNorm)) return 'flowers';
        if (/(agro|jihoz|asbob|purkag|goods)/.test(secNorm)) return 'agrogoods';
        if (/(fert|ogit|mineral|suyuq|mikro)/.test(secNorm)) return 'fertilizers';
    }

    if (row.category_id && catById.has(String(row.category_id))) {
        const root = getRootCategory(catById.get(String(row.category_id)), catById);
        return mapCategoryToTab(root);
    }

    if (dbCatName) {
        const catNorm = normalizeSearchQuery(dbCatName);
        if (/(urug|seed|bugdoy|sabzavot|karam|pomidor|piyoz|bodring)/.test(catNorm)) return 'seeds';
        if (/(gerb|fung|insek|akarit|pest|himoya)/.test(catNorm)) return 'chem';
        if (/(sugor|tomch|tomizg|layflat|layflet|poliflet|shlang|fit+ing|mandal|salnik|kran|quvur|lenta|irrig)/.test(catNorm)) return 'irrigation';
        if (/(^|\s)(gul|gullar|atirgul|orxideya|kochat|flow)/.test(catNorm)) return 'flowers';
        if (/(jihoz|asbob|purkagich|sekator)/.test(catNorm)) return 'agrogoods';
    }

    const dbId = String(row.id || '');
    if (dbId.startsWith('sd')) return 'seeds';
    if (dbId.startsWith('ch')) return 'chem';
    if (dbId.startsWith('ir')) return 'irrigation';
    if (dbId.startsWith('fl')) return 'flowers';
    if (dbId.startsWith('ag')) return 'agrogoods';
    return 'fertilizers';
}

function getAllGroups() {
    return [
        { key: 'fertilizers', arr: FERTILIZERS_DATA },
        { key: 'chem', arr: CHEMICALS_DATA },
        { key: 'seeds', arr: SEEDS_DATA },
        { key: 'irrigation', arr: IRRIGATION_DATA },
        { key: 'flowers', arr: FLOWERS_DATA },
        { key: 'agrogoods', arr: AGROGOODS_DATA }
    ];
}

function findProductAcrossAll(id, preferredTab) {
    const groups = getAllGroups();
    if (preferredTab) {
        const pref = groups.find(g => g.key === preferredTab);
        const foundPref = pref ? pref.arr.find(x => String(x.id) === String(id)) : null;
        if (foundPref) return { item: foundPref, tab: pref.key };
    }
    for (const g of groups) {
        const found = g.arr.find(x => String(x.id) === String(id));
        if (found) return { item: found, tab: g.key };
    }
    return null;
}

async function syncProductsFromSupabase(notify = false) {
    if (_syncInFlight) return _syncInFlight;

    _syncInFlight = (async () => {
        const badge = document.getElementById('dbSyncBadge');
        try {
            if (!window.supabaseClient) {
                throw new Error("Supabase ulanishi topilmadi (window.supabaseClient yo'q)");
            }

            const [prodRes, catRes] = await Promise.all([
                window.supabaseClient.from('products').select('*'),
                window.supabaseClient.from('categories').select('*').order('sort_order', { ascending: true })
            ]);

            if (prodRes.error) throw prodRes.error;
            const data = Array.isArray(prodRes.data) ? prodRes.data : [];

            if (!catRes.error && Array.isArray(catRes.data)) {
                DB_CATEGORIES = catRes.data.filter(c => c.is_active !== false);
                window.DB_CATEGORIES = DB_CATEGORIES;
            }
            const catById = new Map(DB_CATEGORIES.map(c => [String(c.id), c]));

            const activeRows = data.filter(row => row && row.is_active !== false);

            if (activeRows.length > 0) {
                const groups = getAllGroups();
                const groupMap = Object.fromEntries(groups.map(g => [g.key, g.arr]));

                activeRows.forEach(row => {
                    const dbId = String(row.id || '');
                    const dbName = String(row.name || row.title || '').trim();
                    const dbNameRu = String(row.name_ru || '').trim();
                    const dbNameEn = String(row.name_en || '').trim();
                    const dbPrice = parseSupabaseRowPrice(row);
                    const dbDesc = row.description || row.desc || '';
                    const dbDescRu = row.description_ru || '';
                    const dbDescEn = row.description_en || '';
                    const catFromId = row.category_id && catById.has(String(row.category_id))
                        ? String(catById.get(String(row.category_id)).name || '')
                        : '';
                    const dbCat = String(row.category || catFromId || '').trim();
                    const dbBrand = String(row.brand || row.origin || '').trim();
                    const dbImage = String(row.image_url || row.image || '').trim();
                    const dbComp = String(row.composition || row.active_ingredient || '').trim();
                    const dbUnit = String(row.unit || row.weight || '').trim();
                    const normDbName = normalizeSearchQuery(dbName);
                    const hasExplicitSection = Boolean(String(row.section || '').trim());
                    const targetKey = resolveTabForRow(row, catById, dbCat);

                    let matched = false;
                    for (const group of groups) {
                        const foundIdx = group.arr.findIndex(item =>
                            (dbId && (String(item.id) === dbId || String(item.dbId || '') === dbId)) ||
                            (normDbName && normalizeSearchQuery(item.name) === normDbName)
                        );
                        if (foundIdx !== -1) {
                            const found = group.arr[foundIdx];
                            if (dbId) found.dbId = dbId;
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

                            if (hasExplicitSection && group.key !== targetKey && groupMap[targetKey]) {
                                group.arr.splice(foundIdx, 1);
                                groupMap[targetKey].push(found);
                            }
                            matched = true;
                            break;
                        }
                    }

                    if (!matched && dbName) {
                        const targetArr = groupMap[targetKey] || FERTILIZERS_DATA;
                        targetArr.push({
                            id: dbId || `sb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                            dbId: dbId || undefined,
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

                // Global massivlarni qayta sinxronlash
                window.FERTILIZERS_DATA = FERTILIZERS_DATA;
                window.CHEMICALS_DATA   = CHEMICALS_DATA;
                window.SEEDS_DATA       = SEEDS_DATA;
                window.IRRIGATION_DATA  = IRRIGATION_DATA;
                window.FLOWERS_DATA     = FLOWERS_DATA;
                window.AGROGOODS_DATA   = AGROGOODS_DATA;

                // Savatdagi mos mahsulot narxlarini yangilash
                let cartUpdated = false;
                cart.forEach(cItem => {
                    const hit = findProductAcrossAll(cItem.id);
                    if (hit && hit.item.priceNum > 0 && cItem.priceNum !== hit.item.priceNum && !String(cItem.id).startsWith('fert_')) {
                        cItem.priceNum = hit.item.priceNum;
                        cartUpdated = true;
                    }
                });
                if (cartUpdated) {
                    saveCart();
                    renderCartDrawer();
                }

                const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : { types_word: "xil" };
                const metricMap = {
                    metricFertCount: FERTILIZERS_DATA.length,
                    metricChemCount: CHEMICALS_DATA.length,
                    metricSeedsCount: SEEDS_DATA.length,
                    metricIrrCount: IRRIGATION_DATA.length,
                    metricFlowCount: FLOWERS_DATA.length,
                    metricGoodsCount: AGROGOODS_DATA.length
                };
                Object.entries(metricMap).forEach(([elId, count]) => {
                    const el = document.getElementById(elId);
                    if (el) el.textContent = `${count} ${dict.types_word}`;
                });

                if (typeof window.injectCatalogProductSchema === 'function') {
                    window.injectCatalogProductSchema(activeRows);
                }
            }

            renderCatalogCategories();
            renderCatalogGrid();

            if (typeof window.refreshSpatialCatalogFromSupabase === 'function') {
                window.refreshSpatialCatalogFromSupabase();
            }

            if (badge) {
                badge.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> Supabase (${activeRows.length})`;
            }
            if (notify && typeof showToast === 'function') showToast("Ma'lumotlar Supabase bazasidan yangilandi!");
        } catch (err) {
            console.error("Supabase sync xatosi:", err);
            if (badge) {
                badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-400"></i> Lokal rejim`;
            }
        } finally {
            _syncInFlight = null;
        }
    })();

    return _syncInFlight;
}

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

function getPriceLabel(item) {
    if (typeof getLocalizedPriceLabel === 'function') return getLocalizedPriceLabel(item);
    return item.priceNum > 0 ? formatPriceUz(item.priceNum) : 'Kelishiladi';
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

    const buckets = new Map();
    source.forEach(item => {
        const rawLabel = item.category || 'Boshqa';
        const key = normalizeSearchQuery(rawLabel) || 'boshqa';
        if (!buckets.has(key)) buckets.set(key, { label: rawLabel, count: 0 });
        buckets.get(key).count += 1;
    });

    if (Array.isArray(DB_CATEGORIES) && DB_CATEGORIES.length > 0) {
        const byId = new Map(DB_CATEGORIES.map(c => [String(c.id), c]));
        DB_CATEGORIES.forEach(cat => {
            if (!cat.name) return;
            const root = getRootCategory(cat, byId);
            if (mapCategoryToTab(root) === catalogTab) {
                const key = normalizeSearchQuery(cat.name);
                if (key && !buckets.has(key)) {
                    buckets.set(key, { label: cat.name, count: 0 });
                }
            }
        });
    }

    const activeCatNorm = normalizeSearchQuery(catalogCategory);
    const items = [
        { label: 'Barchasi', norm: 'barchasi', count: source.length },
        ...Array.from(buckets.entries()).map(([norm, obj]) => ({ label: obj.label, norm, count: obj.count }))
    ];

    bar.innerHTML = items.map(entry => {
        const active = activeCatNorm === entry.norm;
        const displayLabel = typeof translateCategory === 'function' ? translateCategory(entry.label) : entry.label;
        return `
            <button type="button" data-cat="${safeEscape(entry.label)}" onclick="selectCatalogCategory(this.dataset.cat)"
                    class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition inline-flex items-center gap-1.5 ${
                        active ? 'bg-[#FF6400] text-white border-[#FF6400]' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#FF6400]'
                    }">
                <span>${safeEscape(displayLabel)}</span>
                <span class="px-1.5 py-0.5 rounded-md text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}">${entry.count}</span>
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

    const dict = (typeof I18N !== 'undefined' && I18N[currentLang])
        ? I18N[currentLang]
        : { showing_text: "Ko‘rsatilmoqda", items_word: "ta", add_to_cart: "Savatga qo‘shish" };

    const source = getActiveDataSource();
    const activeCatNorm = normalizeSearchQuery(catalogCategory);

    let filtered = source.filter(item => {
        const okCat = catalogCategory === 'Barchasi' || normalizeSearchQuery(item.category || 'Boshqa') === activeCatNorm;
        const okSearch = !catalogSearch || window.smartMatchProduct(item, catalogSearch);
        const okPrice = sortMode !== 'priced_only' || item.priceNum > 0;
        return okCat && okSearch && okPrice;
    });

    if (sortMode === 'price_asc') {
        filtered = [...filtered].sort((a, b) => {
            const pa = a.priceNum > 0 ? a.priceNum : Number.MAX_SAFE_INTEGER;
            const pb = b.priceNum > 0 ? b.priceNum : Number.MAX_SAFE_INTEGER;
            return pa - pb;
        });
    } else if (sortMode === 'price_desc') {
        filtered = [...filtered].sort((a, b) => (b.priceNum || 0) - (a.priceNum || 0));
    }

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

    grid.innerHTML = visibleItems.map(item => {
        const displayName = getLocalizedItemName(item);
        const displayCat = typeof translateCategory === 'function' ? translateCategory(item.category) : item.category;
        const displayPrice = getPriceLabel(item);
        const imgSrc = item.image_url ? safeEscape(item.image_url) : fallbackImg;
        const metaText = item.composition || item.weight || item.brand || item.origin || '';
        const isWished = wishlistIds.includes(String(item.id));
        const btnLabel = dict.add_to_cart || "Savatga qo‘shish";

        return `
            <article class="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-emerald-500 transition-all duration-300 overflow-hidden flex flex-col justify-between group">
                <div data-id="${safeEscape(item.id)}" data-tab="${safeEscape(catalogTab)}" onclick="openProductDetail(this.dataset.id, this.dataset.tab)" class="cursor-pointer">
                    <div class="relative h-44 sm:h-48 w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center p-3 overflow-hidden">
                        <span class="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold shadow-xs truncate max-w-[68%]">
                            ${safeEscape(displayCat)}
                        </span>
                        <button type="button" data-id="${safeEscape(item.id)}" onclick="event.stopPropagation(); toggleWishlist(this.dataset.id, this)" aria-label="Sevimlilarga"
                                class="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-rose-50 ${isWished ? 'text-rose-500' : 'text-slate-500'} hover:text-rose-500 border border-slate-200/80 flex items-center justify-center shadow-xs transition">
                            <i class="${isWished ? 'fa-solid text-rose-500' : 'fa-regular'} fa-heart text-xs"></i>
                        </button>
                        <img src="${imgSrc}"
                             alt="${safeEscape(displayName)}"
                             loading="lazy"
                             onerror="this.onerror=null;this.src='${fallbackImg}'"
                             class="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300">
                    </div>

                    <div class="p-3.5 pb-2 space-y-1.5">
                        <h3 class="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-emerald-700 transition">
                            ${safeEscape(displayName)}
                        </h3>
                        ${metaText ? `<div class="text-[11px] font-semibold text-slate-500 truncate">${safeEscape(metaText)}</div>` : `<div class="h-4"></div>`}
                        <div class="pt-0.5">
                            <span class="text-sm sm:text-base font-black ${item.priceNum > 0 ? 'text-slate-900' : 'text-[#FF6400]'}">
                                ${safeEscape(displayPrice)}
                            </span>
                        </div>
                    </div>
                </div>

                <div class="px-3.5 pb-3.5 pt-1">
                    <button type="button" data-id="${safeEscape(item.id)}" data-tab="${safeEscape(catalogTab)}" onclick="addItemToCart(this.dataset.id, this.dataset.tab)"
                            class="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 shadow-xs">
                        <i class="fa-solid fa-cart-shopping"></i>
                        <span>${safeEscape(btnLabel)}</span>
                    </button>
                </div>
            </article>
        `;
    }).join('');
}

function openProductDetail(id, type) {
    const found = findProductAcrossAll(id, type);
    if (!found) return;
    const item = found.item;
    const resolvedType = found.tab;

    const modal = document.getElementById('productDetailModal');
    const box = document.getElementById('productDetailContent');
    if (!modal || !box) return;

    const dict = (typeof I18N !== 'undefined' && I18N[currentLang])
        ? I18N[currentLang]
        : { comp_label: "Tarkibi:", price_label: "Narxi:", add_to_cart: "Savatga", ask_agronom: "Agronomdan so‘rash" };

    const displayName = getLocalizedItemName(item);
    const displayDesc = getLocalizedItemDesc(item);
    const displayCat = typeof translateCategory === 'function' ? translateCategory(item.category) : item.category;
    const displayPrice = getPriceLabel(item);
    const detailImage = item.image_url ? `
        <div class="w-full h-56 bg-white border-b border-slate-100 flex items-center justify-center p-4 overflow-hidden">
            <img src="${safeEscape(item.image_url)}"
                 alt="${safeEscape(displayName)}"
                 onerror="this.parentElement.style.display='none'"
                 class="max-h-full max-w-full object-contain">
        </div>
    ` : '';

    box.innerHTML = `
        <div class="h-20 bg-gradient-to-r from-[#7C2D12] to-[#FF6400] flex items-center justify-between px-6 text-white">
            <div>
                <span class="text-xs uppercase font-bold text-orange-200">${safeEscape(item.brand || item.origin || 'Bog‘bon')}</span>
                <h4 class="font-extrabold text-base">${safeEscape(displayCat)}</h4>
            </div>
            <button type="button" onclick="closeProductDetail()" class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
        </div>
        ${detailImage}
        <div class="p-6 space-y-4">
            <h3 class="text-xl font-extrabold text-slate-900">${safeEscape(displayName)}</h3>
            ${item.composition ? `<p class="p-3 rounded-xl bg-orange-50 text-xs font-bold text-[#7C2D12]">${safeEscape(dict.comp_label)} ${safeEscape(item.composition)}</p>` : ''}
            ${item.weight ? `<p class="text-xs font-bold text-slate-500">Qadoq / vazn: <span class="text-slate-800">${safeEscape(item.weight)}</span></p>` : ''}
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${safeEscape(displayDesc)}</p>
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span class="text-xs font-bold text-slate-500">${safeEscape(dict.price_label)}</span>
                <span class="text-base font-extrabold text-[#D95500]">${safeEscape(displayPrice)}</span>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
                <button type="button" data-id="${safeEscape(item.id)}" data-tab="${safeEscape(resolvedType)}" onclick="addItemToCart(this.dataset.id, this.dataset.tab); closeProductDetail();" class="py-3 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <i class="fa-solid fa-cart-plus"></i> ${safeEscape(dict.add_to_cart)}
                </button>
                <a href="https://t.me/Mr_kamolov_571?text=${encodeURIComponent(`Assalomu alaykum, Javlon Kamolov! "${item.name}" mahsuloti bo‘yicha ma'lumot olmoqchi edim.`)}" target="_blank" rel="noopener noreferrer" class="py-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5">
                    <i class="fa-brands fa-telegram"></i> ${safeEscape(dict.ask_agronom)}
                </a>
            </div>
        </div>
    `;
    modal.classList.remove('hidden');
}

function closeProductDetail() {
    document.getElementById('productDetailModal')?.classList.add('hidden');
}

function saveCart() {
    try {
        localStorage.setItem('bogbon_cart_v2', JSON.stringify(cart));
    } catch (_) {}
}

function addItemToCart(id, type) {
    const found = findProductAcrossAll(id, type);
    if (!found) return;
    const item = found.item;
    const existing = cart.find(c => String(c.id) === String(item.id));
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

function clearCart() {
    cart = [];
    saveCart();
    syncCartBadges();
    renderCartDrawer();
}

function removeCartItem(idx) {
    if (!cart[idx]) return;
    cart.splice(idx, 1);
    saveCart();
    syncCartBadges();
    renderCartDrawer();
}

function updateCartQty(idx, delta) {
    if (!cart[idx]) return;
    cart[idx].qty = (Number(cart[idx].qty) || 0) + delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart();
    syncCartBadges();
    renderCartDrawer();
}

function renderCartDrawer() {
    const container = document.getElementById('cartItemsContainer');
    const dict = (typeof I18N !== 'undefined' && I18N[currentLang]) ? I18N[currentLang] : { cart_empty: "Savat bo‘sh" };
    let totalSum = 0, negCount = 0;
    cart.forEach(item => {
        const q = Number(item.qty) || 0;
        const p = Number(item.priceNum) || 0;
        if (p > 0) totalSum += p * q;
        else negCount += q;
    });

    const pricedTotalEl = document.getElementById('cartPricedTotal');
    const negCountEl = document.getElementById('cartNegotiableCount');
    if (pricedTotalEl) pricedTotalEl.textContent = formatPriceUz(totalSum);
    if (negCountEl) negCountEl.textContent = `${negCount}`;

    if (!container) return;
    if (cart.length === 0) {
        container.innerHTML = `<div class="text-center py-16 text-slate-400 text-xs font-semibold">${safeEscape(dict.cart_empty)}</div>`;
        return;
    }
    container.innerHTML = cart.map((item, idx) => `
        <div class="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="min-w-0 flex-1">
                <p class="font-extrabold text-slate-900 text-xs truncate">${safeEscape(getLocalizedItemName(item))}</p>
                <p class="text-[11px] text-slate-500">${safeEscape(typeof translateCategory === 'function' ? translateCategory(item.category) : item.category)} • <strong class="text-agro-700">${safeEscape(getPriceLabel(item))}</strong></p>
            </div>
            <div class="flex items-center gap-1">
                <button type="button" onclick="updateCartQty(${idx}, -1)" class="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-xs">-</button>
                <span class="w-5 text-center text-xs font-extrabold">${Number(item.qty) || 0}</span>
                <button type="button" onclick="updateCartQty(${idx}, 1)" class="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-xs">+</button>
                <button type="button" onclick="removeCartItem(${idx})" class="ml-1 w-7 h-7 rounded-lg bg-rose-50 text-rose-600 text-xs flex items-center justify-center"><i class="fa-solid fa-trash-can"></i></button>
            </div>
        </div>
    `).join('');
}

function checkoutTelegram() {
    if (cart.length === 0) return typeof showToast === 'function' ? showToast("Avval savatga mahsulot qo‘shing") : null;
    const name = document.getElementById('custName')?.value?.trim() || "Mijoz";
    const phone = document.getElementById('custPhone')?.value?.trim() || "Ko‘rsatilmagan";

    let totalSum = 0;
    let negCount = 0;
    const itemsText = cart.map((x, i) => {
        const qty = Number(x.qty) || 0;
        const price = Number(x.priceNum) || 0;
        if (price > 0) {
            totalSum += price * qty;
            return `${i + 1}. ${x.name} (${x.category}) — ${qty} dona × ${formatPriceUz(price)}`;
        }
        negCount += qty;
        return `${i + 1}. ${x.name} (${x.category}) — ${qty} dona (Kelishiladi)`;
    }).join('\n');

    let summaryLine = '';
    if (totalSum > 0) summaryLine += `\nJami (narxi ma'lum): ${formatPriceUz(totalSum)}`;
    if (negCount > 0) summaryLine += `\nNarxi kelishiladigan: ${negCount} dona`;

    const msg = `Assalomu alaykum, Javlon Kamolov!\nBog‘bon Agromarket saytidan yangi buyurtma:\nMijoz: ${name}\nTelefon: ${phone}\n\nMahsulotlar:\n${itemsText}${summaryLine}`;
    window.open(`https://t.me/Mr_kamolov_571?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
}

function openCartModal() {
    renderCartDrawer();
    document.getElementById('cartModal')?.classList.remove('hidden');
}

function closeCartModal() {
    document.getElementById('cartModal')?.classList.add('hidden');
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const pd = document.getElementById('productDetailModal');
    const cm = document.getElementById('cartModal');
    if (pd && !pd.classList.contains('hidden')) closeProductDetail();
    else if (cm && !cm.classList.contains('hidden')) closeCartModal();
});

const AGRO_PROBLEM_SYNONYMS = {
    'zang': ['fungitsid', 'tebukonazol', 'propikonazol', 'azoksistrobin', 'triadimefon', 'epoksikonazol', 'zamburug'],
    'un shudring': ['fungitsid', 'oltingugurt', 'sera', 'topaz', 'penkonazol', 'tebukonazol', 'difenokonazol', 'zamburug'],
    'shira': ['insektitsid', 'imidakloprid', 'asetamiprid', 'tiametoksam', 'lambda', 'karate', 'konfidor', 'fego', 'hasharot'],
    'oqqanot': ['insektitsid', 'asetamiprid', 'piriproksifen', 'spiromesifen', 'tiametoksam', 'teppeki', 'fego', 'hasharot'],
    'kana': ['akaritsid', 'abamektin', 'vertimek', 'propargit', 'oltingugurt', 'gexsitiazoks'],
    'qurt': ['insektitsid', 'emamektin', 'benzoat', 'indoksakarb', 'xlorpirifos', 'prokleym', 'fego', 'hasharot'],
    'begona ot': ['gerbitsid', 'glifosat', '2,4-d', 'tribenuron', 'granstar', 'uragan', 'granat'],
    'ildiz': ['fosfor', 'ammofos', 'map', 'monokaliy', 'gumat', 'izabion', 'aminomass', 'radifarm'],
    'sargayish': ['azot', 'karbamid', 'selitra', 'temir', 'xelat', 'magniy', 'mikroelement'],
    'meva': ['kaliy', 'kalsiy', 'bor', 'sulfat', 'monokaliy', 'star extra'],
    'lenta': ['tomchilatib', 'shlang', 'layflat', 'layflet', 'kran', 'fiting', 'sugorish']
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
        product.desc_en,
        product.description,
        product.brand,
        product.origin
    ].filter(Boolean).join(' '));

    if (haystack.includes(q)) return true;

    for (const [problemKey, relatedTerms] of Object.entries(AGRO_PROBLEM_SYNONYMS)) {
        if (q.includes(problemKey) || (q.length >= 4 && problemKey.includes(q))) {
            if (relatedTerms.some(term => haystack.includes(term))) {
                return true;
            }
        }
    }

    const words = q.split(/\s+/).filter(w => w.length >= 2);
    if (words.length > 1) {
        return words.every(w => {
            if (haystack.includes(w)) return true;
            for (const [pKey, terms] of Object.entries(AGRO_PROBLEM_SYNONYMS)) {
                if ((w.includes(pKey) || (w.length >= 4 && pKey.includes(w))) && terms.some(t => haystack.includes(t))) {
                    return true;
                }
            }
            return false;
        });
    }

    return false;
};

/* ==========================================================================
   GOOGLE PRODUCT STRUCTURED DATA (JSON-LD) GENERATOR
   ========================================================================== */
window.injectCatalogProductSchema = function(products) {
    if (!Array.isArray(products) || products.length === 0) return;

    const oldScript = document.getElementById('dynamicProductSchema');
    if (oldScript) oldScript.remove();

    const itemList = products.slice(0, 30).map((p, index) => {
        const price = parseSupabaseRowPrice(p);
        const itemObj = {
            "@type": "Product",
            "name": p.name || "Agro mahsulot",
            "description": p.description || p.desc || `${p.name} — Bog‘bon Agromarketi (Samarqand, Jomboy)`,
            "category": p.category || "Qishloq xo‘jaligi mahsuloti"
        };
        if (p.image_url || p.image) {
            itemObj.image = String(p.image_url || p.image);
        }
        if (price > 0) {
            itemObj.offers = {
                "@type": "Offer",
                "priceCurrency": "UZS",
                "price": price,
                "availability": "https://schema.org/InStock",
                "seller": {
                    "@type": "Organization",
                    "name": "Bog‘bon Agromarketi"
                }
            };
        }
        return {
            "@type": "ListItem",
            "position": index + 1,
            "item": itemObj
        };
    });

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

// Sahifa yuklanganda badge va Supabase sinxronizatsiyani boshlash
document.addEventListener('DOMContentLoaded', () => {
    syncCartBadges();
    setTimeout(() => {
        if (typeof syncProductsFromSupabase === 'function') {
            syncProductsFromSupabase(false);
        }
    }, 300);
});

// =========================================================================
// O'G'IT KALKULYATORINI BOGBON_CART_V2 SAVATIGA AVTOMATIK ULASH (UNIVERSAL)
// =========================================================================
function mergeExternalItemsToCart(items) {
    if (!Array.isArray(items) || items.length === 0) return;

    items.forEach(item => {
        if (!item || typeof item !== 'object') return;
        const cleanName = String(item.name || item.title || item.fertilizer_name || "Mineral o‘g‘it").trim();
        const normClean = normalizeSearchQuery(cleanName);
        const bagsQty = Math.max(1, Math.round(Number(item.qty || item.bags || item.count || 1)));
        const kgTotal = Number(item.kg || 0);
        const unitKg = kgTotal > 0 ? Math.round((kgTotal / bagsQty) * 10) / 10 : 0;

        const unitPrice = Number(item.priceNum || item.price || 0);
        const catalogMatch = FERTILIZERS_DATA.find(f => {
            const normF = normalizeSearchQuery(f.name);
            return normF === normClean || (normClean.length >= 4 && (normF.includes(normClean) || normClean.includes(normF)));
        });
        const finalPrice = unitPrice > 0 ? unitPrice : (catalogMatch ? catalogMatch.priceNum : 0);

        const slug = normClean.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'ogit';
        const itemId = item.id || (`fert_${slug}` + (unitKg > 0 ? `_${unitKg}kg` : ''));
        const labelName = (unitKg > 0 && !/kg/i.test(cleanName))
            ? `${cleanName} (${unitKg} kg qop)`
            : cleanName;

        const existing = cart.find(c =>
            String(c.id) === String(itemId) ||
            normalizeSearchQuery(c.name) === normalizeSearchQuery(labelName)
        );
        if (existing) {
            existing.qty = (Number(existing.qty) || 0) + bagsQty;
            if (finalPrice > 0 && !existing.priceNum) existing.priceNum = finalPrice;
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
window.syncProductsFromSupabase = syncProductsFromSupabase;
window.switchCatalogTab = switchCatalogTab;

// Legacy savat kalitlarini (bogbon_cart / cart / fertilizer_cart) bogbon_cart_v2 ga o'tkazish
(function interceptLegacyCartWrites() {
    if (localStorage.setItem.__bogbonWrapped) return;
    const origSetItem = localStorage.setItem.bind(localStorage);
    let isMerging = false;

    const wrappedSetItem = function(key, value) {
        origSetItem(key, value);
        if (isMerging) return;
        if (key === 'bogbon_cart' || key === 'cart' || key === 'fertilizer_cart') {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    isMerging = true;
                    mergeExternalItemsToCart(parsed);
                    localStorage.removeItem(key);
                }
            } catch (_) {
            } finally {
                isMerging = false;
            }
        }
    };
    wrappedSetItem.__bogbonWrapped = true;
    localStorage.setItem = wrappedSetItem;
})();
