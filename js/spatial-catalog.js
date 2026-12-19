// Bog'bon Agromarket — 50/50 Split Katalog (Desktop + Mobil Modal, Live Qidiruv va Barqaror Sinxronizatsiya — js/spatial-catalog.js)
(function () {
    let spatialCurrentCat = 'fertilizers';
    let spatialSearchQuery = '';
    let spatialSubCategory = 'all';
    let spatialSelectedId = null;
    let spatialQty = 1;
    let spatialInitialized = false;

    let cachedSupabaseItems = [];
    let isFetchingFromDb = false;
    let lastDbFetchAt = 0;
    let lastLocalSignature = '';

    let documentSearchClickBound = false;
    let watchTimer = null;
    let watchTries = 0;

    const CART_KEY = 'bogbon_cart_v2';
    const CART_KEYS = ['bogbon_cart_v2', 'bogbon_cart', 'cart', 'bogbonCart'];
    const FAVORITES_KEY = 'bogbon_favorites_v1';
    const FALLBACK_IMG = '/images/hero-4.webp';
    const DB_SYNC_COOLDOWN_MS = 5000;
    const DB_PAGE_SIZE = 1000;
    const DB_MAX_PAGES = 5;

    const CAT_META = {
        fertilizers: { label: "Mineral o‘g‘itlar", icon: "fa-cubes-stacked" },
        chem:        { label: "Himoya vositalari", icon: "fa-shield-virus" },
        seeds:       { label: "Elita urug‘lar", icon: "fa-wheat-awn" },
        irrigation:  { label: "Sug‘orish", icon: "fa-droplet" },
        flowers:     { label: "Bog‘bon gullari", icon: "fa-spa" },
        agrogoods:   { label: "Q/X tovarlari", icon: "fa-tractor" }
    };

    const IMG_FIELDS = [
        'image_url', 'image', 'img', 'photo',
        'img_url', 'imageUrl', 'photo_url',
        'rasm', 'rasm_url', 'picture', 'thumbnail', 'thumb', 'src',
        'images', 'gallery'
    ];

    function isMobileView() {
        return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
    }

    function escapeStr(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeApostrophes(str) {
        return String(str ?? '').replace(/[’‘ʻʼ`´']/g, "'");
    }

    function getItemId(item) {
        if (!item || typeof item !== 'object') return '';
        const raw = item.product_id ?? item.id ?? '';
        return String(raw).trim();
    }

    function isFallbackImg(url) {
        const s = String(url || '').trim();
        if (!s) return true;
        return s === FALLBACK_IMG || /(^|\/)images\/hero-4\.webp(\?.*)?$/i.test(s);
    }

    function safeImgUrl(url) {
        if (url === null || url === undefined) return FALLBACK_IMG;

        if (typeof url === 'string') {
            const trimmed = url.trim();
            if (trimmed.startsWith('[')) {
                try {
                    const parsed = JSON.parse(trimmed);
                    if (Array.isArray(parsed)) url = parsed[0];
                } catch (_) {}
            } else if (trimmed.startsWith('{')) {
                try {
                    const parsed = JSON.parse(trimmed);
                    if (parsed && typeof parsed === 'object') url = parsed;
                } catch (_) {}
            }
        }

        if (Array.isArray(url)) url = url[0];
        if (url && typeof url === 'object') {
            url = url.url || url.src || url.image_url || url.path || '';
        }

        let s = String(url || '').trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/');
        if (!s) return FALLBACK_IMG;
        if (/^(javascript|vbscript):/i.test(s)) return FALLBACK_IMG;
        if (/^data:/i.test(s)) {
            return /^data:image\/(png|jpe?g|webp|gif|avif);base64,/i.test(s) ? s : FALLBACK_IMG;
        }
        if (/^\/\//.test(s)) return 'https:' + s.replace(/ /g, '%20');
        if (/^(https?:\/\/|\/)/i.test(s)) return s.replace(/ /g, '%20');
        if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) {
            const clean = s.replace(/^(\.\.?\/)+/, '').replace(/^\/+/, '').replace(/ /g, '%20');
            if (!clean) return FALLBACK_IMG;
            return window.location.protocol === 'file:' ? s : '/' + clean;
        }
        return FALLBACK_IMG;
    }

    function extractImgUrl(item) {
        if (!item || typeof item !== 'object') return FALLBACK_IMG;
        for (const k of IMG_FIELDS) {
            const raw = item[k];
            if (raw === null || raw === undefined || raw === '') continue;
            const candidate = safeImgUrl(raw);
            if (!isFallbackImg(candidate)) return candidate;
        }
        return FALLBACK_IMG;
    }

    function parseSmartPrice(val) {
        if (val === null || val === undefined || val === '') return 0;
        if (typeof val === 'number') return Number.isFinite(val) && val > 0 ? val : 0;
        let s = String(val).replace(/[^\d.,]/g, '');
        if (!s) return 0;
        const lastDot = s.lastIndexOf('.');
        const lastComma = s.lastIndexOf(',');
        if (lastDot !== -1 && lastComma !== -1) {
            s = lastComma > lastDot
                ? s.replace(/\./g, '').replace(',', '.')
                : s.replace(/,/g, '');
        } else if (lastComma !== -1) {
            const parts = s.split(',');
            s = parts.length > 2 || (parts[1].length === 3 && parts[0] !== '0')
                ? s.replace(/,/g, '')
                : s.replace(',', '.');
        } else if (lastDot !== -1) {
            const parts = s.split('.');
            s = parts.length > 2 || (parts[1].length === 3 && parts[0] !== '0')
                ? s.replace(/\./g, '')
                : s;
        }
        const num = parseFloat(s);
        return Number.isFinite(num) && num > 0 ? num : 0;
    }

    function extractNumericPrice(item) {
        if (!item || typeof item !== 'object') return 0;
        const candidates = [
            item.discount_price, item.priceNum, item.price, item.price_uzs,
            item.narxi, item.narx, item.retail_price, item.price_retail,
            item.cost, item.amount, item.summa
        ];
        for (const val of candidates) {
            const num = parseSmartPrice(val);
            if (num > 0) return num;
        }
        return 0;
    }

    function pickField(item, keys, fallback) {
        if (!item || typeof item !== 'object') return fallback;
        for (const k of keys) {
            const val = item[k];
            if (val !== null && val !== undefined && String(val).trim() !== '') {
                return String(val).trim();
            }
        }
        return fallback;
    }

    function normalizeCatKey(raw) {
        const s = normalizeApostrophes(raw).toLowerCase().trim();
        if (!s) return null;
        if (CAT_META[s]) return s;

        if (
            s.includes('irr') || s.includes("sug'or") || s.includes('sugor') ||
            s.includes('tomchi') || s.includes('shlang') || s.includes('fiting') ||
            s.includes('layflet') || s.includes('layflat') || s.includes('poliflet') ||
            s.includes('polyflat') || s.includes('drip') || s.includes('sprink') ||
            s.includes('полив') || s.includes('капельн') || s.includes('орошен') ||
            s.includes('суғор') || s.includes('сугор') || s.includes('томчи') ||
            s.includes('шланг') || s.includes('фитинг') || s.includes('фиттинг') ||
            s.includes('лайфлет') || s.includes('лейфлет') || s.includes('полифлет') ||
            s.includes('кран') || s.includes('улагич') || s.includes('сальник') ||
            s.includes('томизғ') || s.includes('томизг') || s.includes('спринклер')
        ) return 'irrigation';

        if (
            s.includes('fert') || s.includes("o'g'it") || s.includes('ugit') ||
            s.includes('ogit') || s.includes('mineral') || s.includes('mikro') ||
            s.includes('biostim') || s.includes('npk') ||
            s.includes('удобрен') || s.includes('ўғит') || s.includes('угит') ||
            s.includes('минерал') || s.includes('микро')
        ) return 'fertilizers';

        if (
            s.includes('chem') || s.includes('himoya') || s.includes('fung') ||
            s.includes('insek') || s.includes('gerb') || s.includes('akar') ||
            s.includes('pest') || s.includes('защит') || s.includes('гербиц') ||
            s.includes('фунгиц') || s.includes('инсект') || s.includes('акариц') ||
            s.includes('пестиц') || s.includes('ҳимоя') || s.includes('химоя') ||
            s.includes('дори')
        ) return 'chem';

        if (
            s.includes('seed') || s.includes('urug') || s.includes("bug'doy") ||
            s.includes('bugdoy') || s.includes('elita') ||
            s.includes('семен') || s.includes('уруғ') || s.includes('уруг') ||
            s.includes('буғдой') || s.includes('бугдой') || s.includes('элита')
        ) return 'seeds';

        if (
            s.includes('flow') || s.includes('gul') || s.includes('torf') ||
            s.includes('grunt') || s.includes('цвет') || s.includes('гул') ||
            s.includes('торф') || s.includes('грунт') || s.includes('субстрат')
        ) return 'flowers';

        if (
            s.includes('agro') || s.includes('jihoz') || s.includes('tovar') ||
            s.includes('asbob') || s.includes('texnika') ||
            s.includes('товар') || s.includes('жиҳоз') || s.includes('жихоз') ||
            s.includes('асбоб') || s.includes('инструмент') || s.includes('сельхоз')
        ) return 'agrogoods';

        return null;
    }

    function detectProductCatKey(item) {
        if (!item || typeof item !== 'object') return null;
        if (item._catKey && CAT_META[item._catKey]) return item._catKey;
        const fields = [
            item.section, item.main_category, item.cat_key,
            item.type, item.category_key, item.group,
            item.category, item.category_uz, item.subcategory, item.sub_category
        ];
        for (const f of fields) {
            const k = normalizeCatKey(f);
            if (k) return k;
        }
        return null;
    }

    function getSupabaseClient() {
        return (
            window.supabaseClient ||
            window.sb ||
            window._supabase ||
            window.BogbonAuth?.getClient?.() ||
            null
        );
    }

    function buildFavoritePayload(item, activeCatForItem) {
        const defaultUnit = activeCatForItem === 'irrigation' ? 'metr' : 'dona / qadoq';
        const price = extractNumericPrice(item);
        const img = extractImgUrl(item);
        const idStr = getItemId(item);
        return {
            id: idStr,
            product_id: idStr,
            name: pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot'),
            category: pickField(item, ['category', 'group', 'subcategory'], CAT_META[activeCatForItem]?.label || 'Katalog'),
            catKey: activeCatForItem || 'fertilizers',
            price,
            priceNum: price,
            unit: pickField(item, ['weight', 'unit', 'unit_uz', 'birlik', 'package', 'qadoq', 'volume'], defaultUnit),
            image: img,
            image_url: img
        };
    }

    function mergeProductRecords(localItem, dbItem, catKey) {
        const base = localItem && typeof localItem === 'object' ? { ...localItem } : {};
        const overlay = dbItem && typeof dbItem === 'object' ? dbItem : {};
        const merged = { ...base };

        Object.keys(overlay).forEach((k) => {
            const val = overlay[k];
            if (val === null || val === undefined) return;
            if (typeof val === 'string' && val.trim() === '') return;
            if (Array.isArray(val) && val.length === 0) return;
            merged[k] = val;
        });

        const dbImg = extractImgUrl(overlay);
        const localImg = extractImgUrl(base);
        const bestImg = !isFallbackImg(dbImg) ? dbImg : (!isFallbackImg(localImg) ? localImg : FALLBACK_IMG);
        merged.image_url = bestImg;
        if (!isFallbackImg(bestImg)) {
            merged.image = bestImg;
            merged.img = bestImg;
        }

        const dbPrice = extractNumericPrice(overlay);
        const localPrice = extractNumericPrice(base);
        const bestPrice = dbPrice > 0 ? dbPrice : localPrice;
        if (bestPrice > 0) {
            merged.priceNum = bestPrice;
            if (!(parseSmartPrice(merged.price) > 0)) {
                merged.price = bestPrice;
            }
        }

        merged._catKey = detectProductCatKey(overlay) || detectProductCatKey(base) || catKey || 'fertilizers';
        return merged;
    }

    function getRawLocalMap() {
        return {
            fertilizers: Array.isArray(window.FERTILIZERS_DATA) ? window.FERTILIZERS_DATA : (Array.isArray(window.fertilizersData) ? window.fertilizersData : []),
            chem:        Array.isArray(window.CHEMICALS_DATA) ? window.CHEMICALS_DATA : (Array.isArray(window.chemicalsData) ? window.chemicalsData : []),
            seeds:       Array.isArray(window.SEEDS_DATA) ? window.SEEDS_DATA : (Array.isArray(window.seedsData) ? window.seedsData : []),
            irrigation:  Array.isArray(window.IRRIGATION_DATA) ? window.IRRIGATION_DATA : (Array.isArray(window.irrigationData) ? window.irrigationData : []),
            flowers:     Array.isArray(window.FLOWERS_DATA) ? window.FLOWERS_DATA : (Array.isArray(window.flowersData) ? window.flowersData : []),
            agrogoods:   Array.isArray(window.AGROGOODS_DATA) ? window.AGROGOODS_DATA : (Array.isArray(window.agrogoodsData) ? window.agrogoodsData : [])
        };
    }

    function computeLocalSignature() {
        const map = getRawLocalMap();
        const unified = (window.allProducts && window.allProducts.length ? window.allProducts : null)
            || (window.catalogProducts && window.catalogProducts.length ? window.catalogProducts : null)
            || (window.productsData && window.productsData.length ? window.productsData : null)
            || [];

        const parts = Object.entries(map).map(([k, arr]) => {
            const sample = arr[0] ? `${getItemId(arr[0])}:${extractImgUrl(arr[0])}:${extractNumericPrice(arr[0])}` : '';
            const last = arr.length > 1 ? `${getItemId(arr[arr.length - 1])}:${extractImgUrl(arr[arr.length - 1])}` : '';
            return `${k}=${arr.length}|${sample}|${last}`;
        });
        parts.push(`u=${unified.length}|${unified[0] ? extractImgUrl(unified[0]) : ''}`);
        return parts.join(';');
    }

    async function ensureSupabaseProductsLoaded(force = false) {
        if (isFetchingFromDb) return cachedSupabaseItems;
        if (!force && cachedSupabaseItems.length > 0 && Date.now() - lastDbFetchAt < DB_SYNC_COOLDOWN_MS) {
            return cachedSupabaseItems;
        }
        if (!force && Date.now() - lastDbFetchAt < DB_SYNC_COOLDOWN_MS) {
            return cachedSupabaseItems;
        }

        const client = getSupabaseClient();
        const url = window.SUPABASE_URL || (window.CONFIG && window.CONFIG.SUPABASE_URL);
        const key = window.SUPABASE_ANON_KEY || window.SUPABASE_KEY || (window.CONFIG && window.CONFIG.SUPABASE_ANON_KEY);

        if (!client?.from && (!url || !key)) return cachedSupabaseItems;

        isFetchingFromDb = true;
        lastDbFetchAt = Date.now();

        try {
            let collected = [];

            if (client && typeof client.from === 'function') {
                let ok = true;
                for (let page = 0; page < DB_MAX_PAGES; page++) {
                    const from = page * DB_PAGE_SIZE;
                    const to = from + DB_PAGE_SIZE - 1;
                    const { data, error } = await client
                        .from('products')
                        .select('*')
                        .order('id', { ascending: true })
                        .range(from, to);

                    if (error || !Array.isArray(data)) {
                        if (page === 0) ok = false;
                        break;
                    }
                    collected = collected.concat(data);
                    if (data.length < DB_PAGE_SIZE) break;
                }
                if (ok && collected.length > 0) {
                    cachedSupabaseItems = collected;
                    renderSpatialCatalog();
                    window.dispatchEvent(new CustomEvent('bogbon:spatial-synced', { detail: { count: collected.length } }));
                    return cachedSupabaseItems;
                }
            }

            if (url && key) {
                collected = [];
                for (let page = 0; page < DB_MAX_PAGES; page++) {
                    const offset = page * DB_PAGE_SIZE;
                    const res = await fetch(`${url}/rest/v1/products?select=*&order=id.asc&limit=${DB_PAGE_SIZE}&offset=${offset}`, {
                        headers: { apikey: key, Authorization: `Bearer ${key}` }
                    });
                    if (!res.ok) break;
                    const data = await res.json();
                    if (!Array.isArray(data) || !data.length) break;
                    collected = collected.concat(data);
                    if (data.length < DB_PAGE_SIZE) break;
                }
                if (collected.length > 0) {
                    cachedSupabaseItems = collected;
                    renderSpatialCatalog();
                    window.dispatchEvent(new CustomEvent('bogbon:spatial-synced', { detail: { count: collected.length } }));
                }
            }
        } catch (err) {
            console.warn('[SpatialCatalog] Supabase sinxronizatsiya xatosi:', err);
        } finally {
            isFetchingFromDb = false;
        }
        return cachedSupabaseItems;
    }

    function getLocalCategoryItems(catKey) {
        const map = getRawLocalMap();
        let localItems = Array.isArray(map[catKey]) ? map[catKey] : [];

        if (!localItems.length) {
            const unified = (window.allProducts && window.allProducts.length ? window.allProducts : null)
                || (window.catalogProducts && window.catalogProducts.length ? window.catalogProducts : null)
                || (window.productsData && window.productsData.length ? window.productsData : null)
                || [];

            localItems = unified.filter(p => {
                const detected = detectProductCatKey(p);
                return detected === catKey || (!detected && catKey === 'fertilizers');
            });
        }

        return localItems.map(item => ({ ...item, _catKey: catKey }));
    }

    function getDbCategoryItems(catKey) {
        if (!cachedSupabaseItems.length) return [];
        return cachedSupabaseItems
            .filter(p => {
                const detected = detectProductCatKey(p);
                return detected === catKey || (!detected && catKey === 'fertilizers');
            })
            .map(p => ({ ...p, _catKey: catKey }));
    }

    function mergeCategoryLists(localItems, dbItems, catKey) {
        if (!dbItems.length) return localItems;
        if (!localItems.length) {
            return dbItems.map(dbItem => mergeProductRecords(null, dbItem, catKey));
        }

        const localById = new Map();
        const localByName = new Map();
        localItems.forEach(item => {
            const id = getItemId(item);
            if (id) localById.set(id, item);
            const nm = pickField(item, ['name', 'name_uz', 'title', 'product_name'], '').toLowerCase();
            if (nm && !localByName.has(nm)) localByName.set(nm, item);
        });

        return dbItems.map(dbItem => {
            const dbId = getItemId(dbItem);
            const dbName = pickField(dbItem, ['name', 'name_uz', 'title', 'product_name'], '').toLowerCase();
            const match = (dbId && localById.get(dbId)) || (dbName && localByName.get(dbName)) || null;
            return mergeProductRecords(match, dbItem, catKey);
        });
    }

    function getAllItemsByCategory(catKey) {
        if (catKey === 'all') {
            const seen = new Set();
            const merged = [];
            Object.keys(CAT_META).forEach(k => {
                getAllItemsByCategory(k).forEach(item => {
                    const uniq = `${k}:${getItemId(item) || pickField(item, ['name', 'name_uz', 'title'], '')}`;
                    if (!seen.has(uniq)) {
                        seen.add(uniq);
                        merged.push(item);
                    }
                });
            });
            return merged;
        }

        const localItems = getLocalCategoryItems(catKey);
        const dbItems = getDbCategoryItems(catKey);
        const result = mergeCategoryLists(localItems, dbItems, catKey);

        if (!cachedSupabaseItems.length && !isFetchingFromDb) {
            ensureSupabaseProductsLoaded(false);
        }
        return result;
    }

    function getAllProductsFlat() {
        const all = [];
        Object.entries(CAT_META).forEach(([k, meta]) => {
            getAllItemsByCategory(k).forEach(item => {
                all.push({ ...item, _catKey: k, _catLabel: meta.label });
            });
        });
        return all;
    }

    function getOrCreateStage() {
        let stage = document.getElementById('catalogStageView');
        if (!stage) {
            stage = document.createElement('section');
            stage.id = 'catalogStageView';
            const mainEl = document.querySelector('main') || document.body;
            mainEl.appendChild(stage);
        }
        return stage;
    }

    function buildSpatialShell() {
        const stage = getOrCreateStage();
        if (spatialInitialized && document.getElementById('spatialLeftDetailStage')) return;
        spatialInitialized = true;

        stage.className = 'page-panel is-visible pt-4 pb-10 px-3 sm:px-6';
        stage.style.setProperty('display', 'block', 'important');
        stage.innerHTML = `
            <div class="max-w-[1520px] mx-auto space-y-4">
                <div id="spatialTopToolbar" class="bg-white/95 backdrop-blur-md border border-[#EADCC5] rounded-full px-3 py-2 shadow-sm flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <button type="button" id="spatialBackHomeBtn"
                                class="px-3.5 py-2 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer">
                            <i class="fa-solid fa-arrow-left text-[#FB923C]"></i>
                            <span>Bosh sahifa</span>
                        </button>
                        <div id="spatialCatPills" class="flex items-center gap-1.5 flex-wrap"></div>
                    </div>

                    <div class="relative w-full xl:w-64 shrink-0">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input type="text" id="spatialSearchInput" placeholder="Mahsulotni qidiring..."
                               class="w-full pl-9 pr-3.5 py-2 rounded-full bg-[#FBF8F1] border border-[#EADCC5] text-xs font-semibold text-[#431407] outline-none focus:border-[#FF6400] focus:bg-white transition">
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <section id="spatialLeftDetailStage" class="lg:col-span-6 bg-white rounded-[28px] border border-[#EADCC5] p-5 flex flex-col justify-between shadow-sm"></section>

                    <aside class="lg:col-span-6 bg-white/90 rounded-[28px] border border-[#EADCC5] p-5 flex flex-col shadow-sm">
                        <div class="space-y-2.5 pb-3 border-b border-[#EADCC5]/80 shrink-0">
                            <div class="flex items-center justify-between">
                                <span id="spatialListHeading" class="text-sm font-black uppercase tracking-wider text-[#431407]">Katalog</span>
                                <span id="spatialListCount" class="px-3 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-xs font-black">0 ta</span>
                            </div>
                            <div id="spatialSubFilterRow" class="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5"></div>
                        </div>

                        <div id="spatialRightGrid" class="flex-1 pt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto custom-scroll pr-1 content-start"></div>
                    </aside>
                </div>
            </div>
        `;

        document.getElementById('spatialBackHomeBtn')?.addEventListener('click', window.closeSpatialCatalogToHome);

        document.getElementById('spatialCatPills')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-cat-key]');
            if (btn) window.setSpatialCategory(btn.dataset.catKey);
        });

        document.getElementById('spatialSubFilterRow')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-subcat]');
            if (btn) window.setSpatialSubCategory(btn.dataset.subcat);
        });

        document.getElementById('spatialRightGrid')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-prod-id]');
            if (btn) window.selectSpatialProduct(btn.dataset.prodId);
        });

        document.getElementById('spatialLeftDetailStage')?.addEventListener('click', (e) => {
            if (e.target.closest('[data-qty-minus]')) {
                window.changeSpatialQty(-1);
            } else if (e.target.closest('[data-qty-plus]')) {
                window.changeSpatialQty(1);
            } else if (e.target.closest('[data-add-cart]')) {
                window.addSpatialSelectedToCart();
            } else if (e.target.closest('[data-fav-btn]')) {
                window.toggleSpatialFavorite();
            } else if (e.target.closest('[data-reset-cat]')) {
                window.setSpatialCategory('all');
            }
        });

        const searchInput = document.getElementById('spatialSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                spatialSearchQuery = e.target.value.trim().toLowerCase();
                spatialSelectedId = null;
                renderSpatialCatalog();
            });
        }
    }

    function openSpatialView(catKey, productId) {
        const stage = getOrCreateStage();
        stage.classList.remove('hidden');
        stage.classList.add('is-visible');
        stage.style.setProperty('display', 'block', 'important');

        if (catKey === 'all' || (catKey && CAT_META[catKey])) {
            spatialCurrentCat = catKey;
        }
        spatialSubCategory = 'all';
        spatialSelectedId = productId !== undefined && productId !== null ? String(productId) : null;
        spatialQty = 1;

        renderSpatialCatalog();
        const rightGrid = document.getElementById('spatialRightGrid');
        if (rightGrid && productId === null) rightGrid.scrollTop = 0;
    }

    window.closeSpatialCatalogToHome = function () {
        spatialCurrentCat = 'fertilizers';
        spatialSubCategory = 'all';
        spatialSearchQuery = '';
        spatialSelectedId = null;
        spatialQty = 1;
        const sInput = document.getElementById('spatialSearchInput');
        if (sInput) sInput.value = '';
        renderSpatialCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    function syncSpatialHeartUI() {
        const favApi = window.BogbonFavorites;
        if (!favApi) return;

        if (typeof favApi.updateHeartButtons === 'function') {
            favApi.updateHeartButtons();
        }

        const rightGridEl = document.getElementById('spatialRightGrid');
        if (rightGridEl) {
            rightGridEl.querySelectorAll('[data-card-fav-dot]').forEach((dot) => {
                const isFav = Boolean(favApi.has?.(dot.dataset.cardFavDot));
                dot.classList.toggle('hidden', !isFav);
            });
        }
    }

    function renderSpatialCatalog() {
        buildSpatialShell();
        lastLocalSignature = computeLocalSignature();

        const pillsBox = document.getElementById('spatialCatPills');
        if (pillsBox) {
            const allActive = spatialCurrentCat === 'all';
            const allBtnHtml = `
                <button type="button" data-cat-key="all"
                        class="px-3.5 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${allActive ? 'bg-emerald-600 text-white shadow-sm' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'}">
                    <i class="fa-solid fa-leaf ${allActive ? 'text-white' : 'text-emerald-600'}"></i>
                    <span>Barchasi</span>
                </button>
            `;

            const catBtnsHtml = Object.entries(CAT_META).map(([key, meta]) => {
                const active = key === spatialCurrentCat;
                return `
                    <button type="button" data-cat-key="${key}"
                            class="px-3.5 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${active ? 'bg-[#FF6400] text-white shadow-sm' : 'bg-[#FFFDF9] hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
                        <i class="fa-solid ${meta.icon} ${active ? 'text-white' : 'text-[#FF6400]'}"></i>
                        <span>${meta.label}</span>
                    </button>
                `;
            }).join('');

            pillsBox.innerHTML = allBtnHtml + catBtnsHtml;
        }

        const rawItems = getAllItemsByCategory(spatialCurrentCat);

        const subGroups = ['all', ...new Set(rawItems.map(i => pickField(i, ['category', 'group', 'subcategory', 'category_uz', 'sub_category'], '')).filter(Boolean))];
        const subRow = document.getElementById('spatialSubFilterRow');
        if (subRow) {
            if (subGroups.length > 1) {
                subRow.classList.remove('hidden');
                subRow.innerHTML = subGroups.map(grp => {
                    const active = spatialSubCategory === grp;
                    const label = grp === 'all' ? 'Barchasi' : grp;
                    return `
                        <button type="button" data-subcat="${escapeStr(grp)}"
                                class="shrink-0 px-3 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${active ? 'bg-emerald-700 text-white' : 'bg-[#FBF8F1] text-slate-700 hover:bg-[#FFF3E6] border border-[#EADCC5]'}">
                            ${escapeStr(label)}
                        </button>
                    `;
                }).join('');
            } else {
                subRow.classList.add('hidden');
            }
        }

        const filtered = rawItems.filter(item => {
            const grp = pickField(item, ['category', 'group', 'subcategory', 'category_uz', 'sub_category'], '');
            const matchGrp = spatialSubCategory === 'all' || grp === spatialSubCategory;
            const pName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], '');
            const pDesc = pickField(item, ['desc', 'description', 'description_uz', 'tavsif', 'info', 'composition', 'composition_uz'], '');
            const text = `${pName} ${pDesc} ${grp}`.toLowerCase();
            return matchGrp && (!spatialSearchQuery || text.includes(spatialSearchQuery));
        });

        const listHeading = document.getElementById('spatialListHeading');
        const listCount = document.getElementById('spatialListCount');
        if (listHeading) {
            listHeading.textContent = spatialCurrentCat === 'all'
                ? 'BARCHA MAHSULOTLAR'
                : (CAT_META[spatialCurrentCat]?.label || 'KATALOG');
        }
        if (listCount) listCount.textContent = `Jami: ${filtered.length} ta`;

        const leftDetailEl = document.getElementById('spatialLeftDetailStage');
        const rightGridEl = document.getElementById('spatialRightGrid');

        if (!filtered.length) {
            if (rightGridEl) {
                rightGridEl.innerHTML = `<p class="col-span-2 text-xs text-slate-500 font-bold py-12 text-center">Mahsulotlar topilmadi...</p>`;
            }
            if (leftDetailEl) {
                leftDetailEl.innerHTML = `
                    <div class="m-auto text-center space-y-3 py-12">
                        <i class="fa-solid fa-box-open text-4xl text-[#FF6400]/60"></i>
                        <h3 class="text-base font-black text-[#431407]">Ushbu bo‘limda mos mahsulot topilmadi</h3>
                        <button type="button" data-reset-cat="1" class="px-4 py-2 rounded-full bg-[#FF6400] text-white text-xs font-extrabold cursor-pointer">Barchasini ko‘rish</button>
                    </div>
                `;
            }
            return;
        }

        const selectedItem = filtered.find(i => getItemId(i) === String(spatialSelectedId)) || filtered[0];
        const selectedIdStr = getItemId(selectedItem);
        spatialSelectedId = selectedIdStr;

        const activeCatForItem = selectedItem._catKey || (spatialCurrentCat === 'all' ? 'fertilizers' : spatialCurrentCat);
        const defaultUnit = activeCatForItem === 'irrigation' ? 'metr' : 'dona / qadoq';
        const isFav = Boolean(window.BogbonFavorites?.has?.(selectedIdStr));

        if (leftDetailEl) {
            const mainName = pickField(selectedItem, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
            const mainImg = extractImgUrl(selectedItem);
            const mainNumPrice = extractNumericPrice(selectedItem);
            const unitLabel = pickField(selectedItem, ['weight', 'unit', 'unit_uz', 'birlik', 'package', 'qadoq', 'volume'], defaultUnit);

            const mainPrice = mainNumPrice > 0
                ? `${mainNumPrice.toLocaleString('uz-UZ')} <span class="text-xs font-bold text-slate-500">so‘m / ${escapeStr(unitLabel)}</span>`
                : `<span class="text-lg font-black text-[#FF6400]">Narxi kelishiladi</span>`;

            const desc = pickField(selectedItem, [
                'desc', 'description', 'description_uz', 'tavsif', 'info', 'info_uz', 'details', 'note'
            ], "Sertifikatlangan yuqori sifatli agro-mahsulot. Qo‘llash tartibi bo‘yicha agronomga murojaat qiling.");

            const specValue = pickField(selectedItem, [
                'composition', 'composition_uz', 'tarkibi', 'active_ingredient', 'formula', 'material', 'brand', 'origin'
            ], CAT_META[activeCatForItem]?.label || "Original");

            const skuCode = pickField(selectedItem, ['code', 'sku', 'artikul'], `BG-${selectedIdStr.slice(0, 7).toUpperCase()}`);
            const badgeLabel = pickField(selectedItem, ['category', 'group', 'subcategory'], CAT_META[activeCatForItem]?.label || '');
            const favIdAttr = escapeStr(selectedIdStr);

            leftDetailEl.innerHTML = `
                <div class="flex flex-col justify-between h-full gap-4">
                    <div class="relative w-full h-[280px] sm:h-[310px] rounded-2xl bg-[#FBF8F1] border border-[#EADCC5]/80 p-4 flex items-center justify-center overflow-hidden">
                        <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#FF6400] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-xs">
                            <i class="fa-solid fa-leaf text-[10px]"></i>
                            ${escapeStr(badgeLabel)}
                        </span>
                        <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 border border-slate-200 text-[10px] font-extrabold text-slate-600">
                            ${escapeStr(skuCode)}
                        </span>

                        <img src="${escapeStr(mainImg)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${escapeStr(mainName)}"
                             class="w-full h-full max-h-[260px] object-contain">
                    </div>

                    <div class="space-y-2.5">
                        <div class="flex flex-wrap items-baseline justify-between gap-2">
                            <h2 class="text-lg sm:text-xl font-black text-slate-900 leading-snug">${escapeStr(mainName)}</h2>
                            <div class="text-xl sm:text-2xl font-black text-[#FF6400]">${mainPrice}</div>
                        </div>

                        <p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${escapeStr(desc)}</p>

                        <div class="flex flex-wrap items-center gap-2 pt-0.5">
                            <span class="px-3 py-1 rounded-full bg-[#FFF3E6] border border-[#FDBA74]/70 text-[11px] font-bold text-[#431407] inline-flex items-center gap-1.5">
                                <i class="fa-solid fa-certificate text-[#FF6400]"></i>
                                <span>Xususiyati: <strong>${escapeStr(specValue)}</strong></span>
                            </span>
                            <span class="px-3 py-1 rounded-full bg-[#FFF3E6] border border-[#FDBA74]/70 text-[11px] font-bold text-[#431407] inline-flex items-center gap-1.5">
                                <i class="fa-solid fa-box text-[#FF6400]"></i>
                                <span>Birlik: <strong>${escapeStr(unitLabel)}</strong></span>
                            </span>
                        </div>
                    </div>

                    <div class="space-y-3 pt-1">
                        <div class="flex items-center gap-2.5">
                            <div class="flex items-center bg-[#FBF8F1] rounded-full border border-[#EADCC5] px-1.5 py-1">
                                <button type="button" data-qty-minus="1" class="w-8 h-8 rounded-full hover:bg-white text-slate-700 font-black text-sm cursor-pointer">−</button>
                                <span id="spatialQtyVal" class="px-3.5 text-sm font-black text-slate-900">${spatialQty}</span>
                                <button type="button" data-qty-plus="1" class="w-8 h-8 rounded-full hover:bg-white text-slate-700 font-black text-sm cursor-pointer">+</button>
                            </div>

                            <button type="button" data-add-cart="1"
                                    class="flex-1 py-3 px-5 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition cursor-pointer">
                                <i class="fa-solid fa-cart-shopping"></i>
                                <span>Savatga qo‘shish</span>
                            </button>

                            <button type="button" data-fav-btn="${favIdAttr}" aria-label="Istaklarga" aria-pressed="${isFav ? 'true' : 'false'}"
                                    class="w-11 h-11 rounded-full ${isFav ? 'bg-rose-50 border-rose-300 text-rose-500' : 'bg-[#FBF8F1] border-[#EADCC5] text-slate-600'} hover:bg-rose-50 hover:text-rose-500 border flex items-center justify-center transition cursor-pointer shrink-0">
                                <i class="${isFav ? 'fa-solid text-rose-500' : 'fa-regular'} fa-heart text-sm"></i>
                            </button>
                        </div>

                        <div class="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#EADCC5]/80 text-[11px] font-bold text-slate-600">
                            <div class="flex items-center gap-1.5">
                                <i class="fa-solid fa-shield-halved text-emerald-600"></i>
                                <span class="truncate">Sifat kafolati</span>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <i class="fa-solid fa-seedling text-emerald-600"></i>
                                <span class="truncate">Agronom maslahati</span>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <i class="fa-solid fa-headset text-emerald-600"></i>
                                <span class="truncate">Biz bilan bog‘lanish</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        if (rightGridEl) {
            const prevScroll = rightGridEl.scrollTop;
            rightGridEl.innerHTML = filtered.map(item => {
                const itemIdStr = getItemId(item);
                const isSel = itemIdStr === selectedIdStr;
                const isCardFav = Boolean(window.BogbonFavorites?.has?.(itemIdStr));
                const img = extractImgUrl(item);
                const pName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
                const numPrice = extractNumericPrice(item);
                const unitTxt = pickField(item, ['weight', 'unit', 'unit_uz', 'birlik'], '');
                const priceTxt = numPrice > 0
                    ? `${numPrice.toLocaleString('uz-UZ')} so‘m${unitTxt ? ' / ' + unitTxt : ''}`
                    : 'Kelishiladi';
                const catFallback = CAT_META[item._catKey]?.label || CAT_META[spatialCurrentCat]?.label || '';
                const subTxt = pickField(item, ['category', 'group', 'subcategory'], catFallback);

                return `
                    <button type="button" data-prod-id="${escapeStr(itemIdStr)}"
                            class="relative text-left p-3 rounded-2xl border-2 transition flex items-center gap-3 bg-white hover:bg-[#FFF3E6]/70 min-h-[112px] cursor-pointer ${isSel ? 'border-[#FF6400] bg-[#FFF3E6]/60 shadow-sm' : 'border-[#EADCC5]/80'}">
                        <span data-card-fav-dot="${escapeStr(itemIdStr)}" class="${isCardFav ? '' : 'hidden'} absolute top-2 right-2 text-rose-500 text-xs" title="Sevimlilarda">
                            <i class="fa-solid fa-heart"></i>
                        </span>
                        <div class="w-20 h-20 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/60 p-1.5 flex items-center justify-center shrink-0">
                            <img src="${escapeStr(img)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${escapeStr(pName)}"
                                 class="w-full h-full object-contain">
                        </div>
                        <div class="min-w-0 flex-1 space-y-1">
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 truncate">${escapeStr(subTxt)}</span>
                            <p class="text-xs sm:text-sm font-black text-slate-900 leading-snug line-clamp-2">${escapeStr(pName)}</p>
                            <span class="inline-block text-xs sm:text-sm font-extrabold text-[#FF6400]">${escapeStr(priceTxt)}</span>
                        </div>
                    </button>
                `;
            }).join('');
            rightGridEl.scrollTop = prevScroll;
        }
    }

    window.setSpatialCategory = function (catKey) {
        spatialCurrentCat = catKey;
        spatialSubCategory = 'all';
        spatialSelectedId = null;
        spatialQty = 1;
        renderSpatialCatalog();
        const rightGrid = document.getElementById('spatialRightGrid');
        if (rightGrid) rightGrid.scrollTop = 0;
    };

    window.setSpatialSubCategory = function (grp) {
        spatialSubCategory = grp;
        spatialSelectedId = null;
        spatialQty = 1;
        renderSpatialCatalog();
        const rightGrid = document.getElementById('spatialRightGrid');
        if (rightGrid) rightGrid.scrollTop = 0;
    };

    window.selectSpatialProduct = function (id) {
        spatialSelectedId = String(id ?? '');
        spatialQty = 1;
        renderSpatialCatalog();
        if (isMobileView()) {
            const leftEl = document.getElementById('spatialLeftDetailStage');
            if (leftEl) leftEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    };

    window.changeSpatialQty = function (delta) {
        spatialQty = Math.max(1, (Number(spatialQty) || 1) + (Number(delta) || 0));
        const el = document.getElementById('spatialQtyVal');
        if (el) el.textContent = String(spatialQty);
    };

    window.toggleSpatialFavorite = async function () {
        const items = getAllItemsByCategory(spatialCurrentCat);
        const item = items.find(i => getItemId(i) === String(spatialSelectedId));
        if (!item) return;

        if (!window.BogbonFavorites?.toggle) {
            if (typeof window.showToast === 'function') {
                window.showToast('Sevimlilar moduli hali yuklanmagan. Sahifani yangilang.');
            }
            return;
        }

        const activeCat = item._catKey || (spatialCurrentCat === 'all' ? 'fertilizers' : spatialCurrentCat);
        const payload = buildFavoritePayload(item, activeCat);
        const res = await window.BogbonFavorites.toggle(payload);
        syncSpatialHeartUI();

        if (typeof window.showToast === 'function') {
            window.showToast(res.added
                ? `"${payload.name}" istaklar ro‘yxatiga qo‘shildi`
                : `"${payload.name}" istaklardan olib tashlandi`);
        }
    };

    function getCartTotalQty() {
        let maxQty = 0;
        if (Array.isArray(window.cart)) {
            maxQty = Math.max(maxQty, window.cart.reduce((s, c) => s + (Number(c?.qty ?? c?.quantity ?? 1) || 0), 0));
        }
        CART_KEYS.forEach((key) => {
            try {
                const saved = JSON.parse(localStorage.getItem(key) || '[]');
                if (Array.isArray(saved)) {
                    const sum = saved.reduce((s, c) => s + (Number(c?.qty ?? c?.quantity ?? 1) || 0), 0);
                    maxQty = Math.max(maxQty, sum);
                }
            } catch (_) {}
        });
        return maxQty;
    }

    window.addSpatialSelectedToCart = function () {
        const items = getAllItemsByCategory(spatialCurrentCat);
        const item = items.find(i => getItemId(i) === String(spatialSelectedId));
        if (!item) return;

        const targetCat = item._catKey || (spatialCurrentCat === 'all' ? 'fertilizers' : spatialCurrentCat);
        const idStr = getItemId(item);
        const pName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
        const pPrice = extractNumericPrice(item);
        const pUnit = pickField(item, ['weight', 'unit', 'unit_uz', 'birlik'], targetCat === 'irrigation' ? 'metr' : 'dona');
        const pImg = extractImgUrl(item);
        const qtyToAdd = Math.max(1, Number(spatialQty) || 1);

        let addedViaApi = false;
        if (typeof window.addItemToCart === 'function') {
            const before = getCartTotalQty();
            for (let n = 0; n < qtyToAdd; n++) {
                try {
                    window.addItemToCart(item.id, targetCat);
                } catch (_) {}
            }
            if (getCartTotalQty() > before) addedViaApi = true;
        }

        if (!addedViaApi) {
            try {
                const rawCart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
                const list = Array.isArray(rawCart) ? rawCart : [];
                const ex = list.find(c => String(c.product_id ?? c.id ?? '') === idStr);
                if (ex) {
                    ex.qty = (Number(ex.qty ?? ex.quantity) || 1) + qtyToAdd;
                } else {
                    list.push({
                        id: idStr,
                        product_id: idStr,
                        name: pName,
                        category: pickField(item, ['category', 'group'], CAT_META[targetCat]?.label || 'Katalog'),
                        price: pPrice,
                        priceNum: pPrice,
                        qty: qtyToAdd,
                        unit: pUnit,
                        image_url: pImg
                    });
                }
                localStorage.setItem(CART_KEY, JSON.stringify(list));
                if (Array.isArray(window.cart)) window.cart = list;
                if (typeof window.saveCart === 'function') window.saveCart();
                if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
                if (typeof window.renderCartDrawer === 'function') window.renderCartDrawer();
                window.dispatchEvent(new CustomEvent('bogbon:cart-changed', { detail: list }));
            } catch (_) {}
        }

        if (typeof window.showToast === 'function') {
            window.showToast(`"${pName}" (${qtyToAdd} ta) savatga qo‘shildi`);
        }
    };

    window.openSpatialCatalogModal = function (catKey) {
        const cat = normalizeCatKey(catKey) || 'fertilizers';
        openSpatialView(cat, null);
        const stage = document.getElementById('catalogStageView');
        if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    window.refreshSpatialCatalog = function () {
        renderSpatialCatalog();
    };

    window.syncSpatialCatalogFromSupabase = function (force = true) {
        return ensureSupabaseProductsLoaded(Boolean(force));
    };

    function initHeaderLiveSearchPopup() {
        let dropdown = document.getElementById('headerLiveSearchDropdown');
        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.id = 'headerLiveSearchDropdown';
            dropdown.className = 'hidden custom-scroll';
            document.body.appendChild(dropdown);
        }

        if (!documentSearchClickBound) {
            documentSearchClickBound = true;
            document.addEventListener('click', (e) => {
                const dd = document.getElementById('headerLiveSearchDropdown');
                if (dd && !dd.contains(e.target) && !e.target.closest('#mainHeader')) {
                    dd.classList.add('hidden');
                }
            });
        }

        const inputs = document.querySelectorAll('#mainHeader input[type="text"], #mainHeader input[type="search"], #globalHeaderSearch');
        if (!inputs.length) return false;

        function renderPopupResults(rawQuery, anchorInput) {
            const q = (rawQuery || '').trim().toLowerCase();
            if (!q) {
                dropdown.classList.add('hidden');
                return;
            }

            const rect = anchorInput.getBoundingClientRect();
            if (rect.width > 120) {
                dropdown.style.top = `${rect.bottom + 8}px`;
                dropdown.style.left = `${rect.left + rect.width / 2}px`;
                dropdown.style.width = `${Math.max(rect.width, 360)}px`;
            }

            const all = getAllProductsFlat();
            const matches = all.filter(it => {
                const text = `${it.name || ''} ${it.name_ru || ''} ${it.category || ''} ${it.composition || ''} ${it.brand || ''} ${it.desc || ''}`.toLowerCase();
                return text.includes(q);
            }).slice(0, 14);

            if (matches.length === 0) {
                dropdown.innerHTML = `<div class="py-6 text-center text-xs font-bold text-slate-500">“${escapeStr(rawQuery)}” bo‘yicha mahsulot topilmadi</div>`;
                dropdown.classList.remove('hidden');
                return;
            }

            dropdown.innerHTML = matches.map(it => {
                const numP = extractNumericPrice(it);
                const priceText = numP > 0 ? `${numP.toLocaleString('uz-UZ')} so‘m` : 'Kelishiladi';
                const img = extractImgUrl(it);
                return `
                    <div class="live-search-row" data-cat="${escapeStr(it._catKey)}" data-id="${escapeStr(getItemId(it))}">
                        <img src="${escapeStr(img)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" class="w-11 h-11 rounded-xl object-contain bg-[#FBF8F1] border border-[#EADCC5] p-1 shrink-0">
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-extrabold text-slate-900 truncate">${escapeStr(it.name)}</div>
                            <div class="text-[11px] font-semibold text-slate-500 truncate">${escapeStr(it._catLabel)} • ${escapeStr(it.category || '')}</div>
                        </div>
                        <div class="text-xs font-black text-[#FF6400] whitespace-nowrap">${priceText}</div>
                    </div>
                `;
            }).join('');

            dropdown.classList.remove('hidden');

            dropdown.querySelectorAll('.live-search-row').forEach(row => {
                row.addEventListener('click', () => {
                    const catKey = row.dataset.cat;
                    const prodId = row.dataset.id;
                    dropdown.classList.add('hidden');
                    openSpatialView(catKey, prodId);
                    const stage = document.getElementById('catalogStageView');
                    if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            });
        }

        inputs.forEach(inp => {
            if (inp.dataset.livePopupBound) return;
            inp.dataset.livePopupBound = '1';

            inp.addEventListener('input', function () {
                renderPopupResults(this.value, this);
            });
            inp.addEventListener('focus', function () {
                if (this.value.trim().length > 0) renderPopupResults(this.value, this);
            });
        });

        return true;
    }

    function startBoundedSyncWatch() {
        if (watchTimer) return;
        watchTimer = setInterval(() => {
            watchTries += 1;

            const searchBound = initHeaderLiveSearchPopup();
            const sig = computeLocalSignature();
            if (sig !== lastLocalSignature) {
                renderSpatialCatalog();
            }
            if (!cachedSupabaseItems.length && !isFetchingFromDb && getSupabaseClient()) {
                ensureSupabaseProductsLoaded(false);
            }

            if ((searchBound && cachedSupabaseItems.length > 0 && watchTries >= 5) || watchTries >= 18) {
                clearInterval(watchTimer);
                watchTimer = null;
            }
        }, 800);
    }

    function bootSpatialCatalog() {
        renderSpatialCatalog();
        initHeaderLiveSearchPopup();
        ensureSupabaseProductsLoaded(false);
        startBoundedSyncWatch();
    }

    window.addEventListener('bogbon:favorites-changed', syncSpatialHeartUI);
    window.addEventListener('bogbon:products-updated', () => {
        ensureSupabaseProductsLoaded(true);
        renderSpatialCatalog();
    });
    window.addEventListener('bogbon:catalog-updated', renderSpatialCatalog);
    window.addEventListener('storage', (e) => {
        if (e.key === FAVORITES_KEY) syncSpatialHeartUI();
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootSpatialCatalog);
    } else {
        bootSpatialCatalog();
    }
})();
