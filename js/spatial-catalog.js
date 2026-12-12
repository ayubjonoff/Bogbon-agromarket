// Bog'bon Agromarket — 50/50 Split Katalog (Katta Rasm + 6 talik Aniq Setka — js/spatial-catalog.js)
(function () {
    let spatialCurrentCat = 'fertilizers';
    let spatialSearchQuery = '';
    let spatialSubCategory = 'all';
    let spatialSelectedId = null;
    let spatialQty = 1;
    let spatialPage = 1;
    const ITEMS_P// Bog'bon Agromarket — 50/50 Split Katalog (Katta Rasm + 6 talik Aniq Setka — js/spatial-catalog.js)
(function () {
    let spatialCurrentCat = 'fertilizers';
    let spatialSearchQuery = '';
    let spatialSubCategory = 'all';
    let spatialSelectedId = null;
    let spatialQty = 1;
    let spatialPage = 1;
    const ITEMS_PER_PAGE = 6;
    let spatialInitialized = false;
    let cachedSupabaseItems = [];
    let isFetchingFromDb = false;

    const CAT_META = {
        fertilizers: { label: "Mineral o‘g‘itlar", icon: "fa-cubes-stacked" },
        chem:        { label: "Himoya vositalari", icon: "fa-shield-virus" },
        seeds:       { label: "Elita urug‘lar", icon: "fa-wheat-awn" },
        irrigation:  { label: "Sug‘orish", icon: "fa-droplet" },
        flowers:     { label: "Bog‘bon gullari", icon: "fa-spa" },
        agrogoods:   { label: "Q/X tovarlari", icon: "fa-tractor" }
    };

    const FALLBACK_IMG = "https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=600";

    function isMobileView() {
        return window.innerWidth <= 768;
    }

    function setHeaderHiddenMobileOnly(hidden) {
        const mainHeader = document.getElementById('mainHeader');
        if (!mainHeader) return;

        // Desktop versiyada tepa panelga tegilmaydi
        if (!isMobileView()) {
            mainHeader.classList.remove('header-hidden');
            mainHeader.style.removeProperty('transform');
            mainHeader.style.removeProperty('opacity');
            mainHeader.style.removeProperty('pointer-events');
            return;
        }

        if (hidden) {
            mainHeader.classList.add('header-hidden');
            mainHeader.style.setProperty('transform', 'translateY(-120%)', 'important');
            mainHeader.style.setProperty('opacity', '0', 'important');
            mainHeader.style.setProperty('pointer-events', 'none', 'important');
        } else {
            mainHeader.classList.remove('header-hidden');
            mainHeader.style.removeProperty('transform');
            mainHeader.style.removeProperty('opacity');
            mainHeader.style.removeProperty('pointer-events');
        }
    }

    function hideHeroCatalogPopover() {
        const popover = document.getElementById('heroCatalogPopover');
        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        if (popover) popover.classList.add('hidden');
        if (toggleBtn) toggleBtn.classList.remove('is-open');
    }

    function positionPopoverForViewport(popover) {
        if (!popover) return;
        if (isMobileView()) {
            popover.style.position = 'fixed';
            popover.style.left = '50%';
            popover.style.right = 'auto';
            popover.style.top = '50%';
            popover.style.transform = 'translate(-50%, -50%)';
            popover.style.width = 'min(92vw, 360px)';
            popover.style.maxHeight = '65vh';
            popover.style.overflowY = 'auto';
            popover.style.zIndex = '9999';
        } else {
            popover.style.position = '';
            popover.style.left = '';
            popover.style.right = '';
            popover.style.top = '';
            popover.style.transform = '';
            popover.style.width = '';
            popover.style.maxHeight = '';
            popover.style.overflowY = '';
            popover.style.zIndex = '';
        }
    }

    function setPanelVisibility(el, visible) {
        if (!el) return;
        if (visible) {
            el.classList.remove('hidden');
            el.classList.add('is-visible');
            el.style.setProperty('display', 'block', 'important');
        } else {
            el.classList.add('hidden');
            el.classList.remove('is-visible');
            el.style.setProperty('display', 'none', 'important');
        }
    }

    function extractNumericPrice(item) {
        if (!item || typeof item !== 'object') return 0;
        const candidates = [
            item.priceNum, item.price, item.price_uzs, item.narxi, item.narx,
            item.retail_price, item.price_retail, item.cost, item.amount, item.summa
        ];
        for (const val of candidates) {
            if (val === null || val === undefined || val === '') continue;
            if (typeof val === 'number' && val > 0) return val;
            const cleaned = String(val).replace(/\s+/g, '').replace(/[^\d.]/g, '');
            const num = parseFloat(cleaned);
            if (!isNaN(num) && num > 0) return num;
        }
        return 0;
    }

    function pickField(item, keys, fallback) {
        if (!item || typeof item !== 'object') return fallback;
        for (const k of keys) {
            if (item[k] !== null && item[k] !== undefined && String(item[k]).trim() !== '') {
                return String(item[k]).trim();
            }
        }
        return fallback;
    }

    function normalizeCatKey(raw) {
        const s = String(raw || '').toLowerCase();
        if (s.includes('fert') || s.includes('o‘g‘it') || s.includes('ugit') || s.includes('mineral') || s.includes('mikro')) return 'fertilizers';
        if (s.includes('chem') || s.includes('himoya') || s.includes('fung') || s.includes('insek') || s.includes('gerb')) return 'chem';
        if (s.includes('seed') || s.includes('urug') || s.includes('bug‘doy') || s.includes('bugdoy')) return 'seeds';
        if (s.includes('irr') || s.includes('sug') || s.includes('tomchi') || s.includes('shlang') || s.includes('fiting') || s.includes('layflet')) return 'irrigation';
        if (s.includes('flow') || s.includes('gul') || s.includes('torf') || s.includes('grunt')) return 'flowers';
        if (s.includes('agro') || s.includes('jihoz') || s.includes('tovar') || s.includes('asbob')) return 'agrogoods';
        return CAT_META[s] ? s : null;
    }

    async function ensureSupabaseProductsLoaded() {
        if (isFetchingFromDb || cachedSupabaseItems.length > 0) return;
        isFetchingFromDb = true;
        try {
            const client = window.supabaseClient || window._supabase || window.sb;
            if (client && typeof client.from === 'function') {
                const { data, error } = await client.from('products').select('*').order('id', { ascending: true });
                if (!error && Array.isArray(data) && data.length) {
                    cachedSupabaseItems = data;
                    const stage = document.getElementById('catalogStageView');
                    if (stage && !stage.classList.contains('hidden')) renderSpatialCatalog();
                    isFetchingFromDb = false;
                    return;
                }
            }

            const url = window.SUPABASE_URL || (window.CONFIG && window.CONFIG.SUPABASE_URL);
            const key = window.SUPABASE_ANON_KEY || window.SUPABASE_KEY || (window.CONFIG && window.CONFIG.SUPABASE_ANON_KEY);
            if (url && key) {
                const res = await fetch(`${url}/rest/v1/products?select=*&order=id.asc`, {
                    headers: { apikey: key, Authorization: `Bearer ${key}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data) && data.length) {
                        cachedSupabaseItems = data;
                        const stage = document.getElementById('catalogStageView');
                        if (stage && !stage.classList.contains('hidden')) renderSpatialCatalog();
                    }
                }
            }
        } catch (err) {
            console.warn('Supabase fallback fetch xatosi:', err);
        } finally {
            isFetchingFromDb = false;
        }
    }

    function getAllItemsByCategory(catKey) {
        const map = {
            fertilizers: window.FERTILIZERS_DATA || window.fertilizersData || [],
            chem:        window.CHEMICALS_DATA || window.chemicalsData || [],
            seeds:       window.SEEDS_DATA || window.seedsData || [],
            irrigation:  window.IRRIGATION_DATA || window.irrigationData || [],
            flowers:     window.FLOWERS_DATA || window.flowersData || [],
            agrogoods:   window.AGROGOODS_DATA || window.agrogoodsData || []
        };

        let items = Array.isArray(map[catKey]) && map[catKey].length ? map[catKey] : [];

        if (!items.length) {
            const unified = (window.allProducts && window.allProducts.length ? window.allProducts : null)
                || (window.catalogProducts && window.catalogProducts.length ? window.catalogProducts : null)
                || (window.productsData && window.productsData.length ? window.productsData : null)
                || cachedSupabaseItems;

            items = unified.filter(p => {
                const detected = normalizeCatKey(p.category || p.section || p.type || p.group);
                return detected === catKey || (!detected && catKey === 'fertilizers');
            });
        }

        if (!items.length && !cachedSupabaseItems.length) {
            ensureSupabaseProductsLoaded();
        }
        return items;
    }

    function findProductByIdOrName(idOrName) {
        const key = String(idOrName || '').trim();
        for (const catKey of Object.keys(CAT_META)) {
            const list = getAllItemsByCategory(catKey);
            const found = list.find(i => String(i.id) === key || String(i.name || i.name_uz || i.title) === key);
            if (found) return { catKey, item: found };
        }
        return null;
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

        stage.className = `page-panel ${isMobileView() ? 'pt-6' : 'pt-20'} pb-8 px-3 sm:px-5`;
        stage.innerHTML = `
            <div class="max-w-[1520px] mx-auto space-y-3">
                <div class="spatial-glass rounded-2xl px-3 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <button type="button" onclick="window.closeSpatialCatalogToHome()" class="spring-btn px-3 py-1.5 rounded-full bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-arrow-left text-[#FB923C]"></i> Bosh sahifa
                        </button>
                        <div id="spatialCatPills" class="flex items-center gap-1 flex-wrap"></div>
                    </div>

                    <div class="relative w-full xl:w-64 shrink-0">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input type="text" id="spatialSearchInput" placeholder="Mahsulotni qidiring..."
                               class="w-full pl-8 pr-3 py-1.5 rounded-full bg-white/95 border border-[#EADCC5] text-xs font-semibold text-[#431407] outline-none focus:border-[#FF6400]">
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <section id="spatialLeftDetailStage" class="lg:col-span-6 spatial-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between min-h-[600px]"></section>

                    <aside class="lg:col-span-6 spatial-glass rounded-3xl p-4 flex flex-col justify-between min-h-[600px]">
                        <div class="space-y-2 pb-2.5 border-b border-[#EADCC5]/80">
                            <div class="flex items-center justify-between">
                                <span id="spatialListHeading" class="text-xs font-black uppercase tracking-wider text-[#431407]">Katalog</span>
                                <span id="spatialListCount" class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[11px] font-black">0 ta</span>
                            </div>
                            <div id="spatialSubFilterRow" class="flex items-center gap-1.5 overflow-x-auto spatial-scroll pb-0.5"></div>
                        </div>

                        <div id="spatialRightGrid" class="flex-1 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3 content-stretch"></div>
                        <div id="spatialPaginationBar" class="pt-2.5 border-t border-[#EADCC5]/80 flex items-center justify-between"></div>
                    </aside>
                </div>
            </div>
        `;

        const searchInput = document.getElementById('spatialSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                spatialSearchQuery = e.target.value.trim().toLowerCase();
                spatialSelectedId = null;
                spatialPage = 1;
                renderSpatialCatalog();
            });
        }
    }

    function openSpatialView(catKey, productId) {
        const home = document.getElementById('homeStageView');
        const stage = getOrCreateStage();

        hideHeroCatalogPopover();
        setHeaderHiddenMobileOnly(true);
        setPanelVisibility(home, false);
        setPanelVisibility(stage, true);

        if (catKey && CAT_META[catKey]) spatialCurrentCat = catKey;
        if (productId !== undefined && productId !== null) spatialSelectedId = productId;
        spatialPage = 1;

        renderSpatialCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    window.closeSpatialCatalogToHome = function () {
        const home = document.getElementById('homeStageView');
        const stage = document.getElementById('catalogStageView');

        hideHeroCatalogPopover();
        setHeaderHiddenMobileOnly(false);
        setPanelVisibility(stage, false);
        setPanelVisibility(home, true);
        injectHeroGlassCatalogButton();

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    function renderSpatialCatalog() {
        buildSpatialShell();

        const stage = document.getElementById('catalogStageView');
        if (stage) {
            stage.classList.toggle('pt-6', isMobileView());
            stage.classList.toggle('pt-20', !isMobileView());
        }

        const pillsBox = document.getElementById('spatialCatPills');
        if (pillsBox) {
            pillsBox.innerHTML = Object.entries(CAT_META).map(([key, meta]) => {
                const active = key === spatialCurrentCat;
                return `
                    <button type="button" onclick="window.setSpatialCategory('${key}')"
                            class="spring-btn px-3 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1.5 transition ${active ? 'bg-[#FF6400] text-white shadow-sm' : 'bg-white/90 hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
                        <i class="fa-solid ${meta.icon} ${active ? 'text-white' : 'text-[#FF6400]'}"></i>
                        <span>${meta.label}</span>
                    </button>
                `;
            }).join('');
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
                        <button type="button" onclick="window.setSpatialSubCategory('${String(grp).replace(/'/g, "\\'")}')"
                                class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${active ? 'bg-[#431407] text-white' : 'bg-white/90 text-slate-700 hover:bg-[#FFF3E6] border border-[#EADCC5]/70'}">
                            ${label}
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
            const matchQuery = !spatialSearchQuery || text.includes(spatialSearchQuery);
            return matchGrp && matchQuery;
        });

        const listHeading = document.getElementById('spatialListHeading');
        const listCount = document.getElementById('spatialListCount');
        if (listHeading) listHeading.textContent = `${CAT_META[spatialCurrentCat]?.label || 'Katalog'}`;
        if (listCount) listCount.textContent = `Jami: ${filtered.length} ta`;

        const leftDetailEl = document.getElementById('spatialLeftDetailStage');
        const rightGridEl = document.getElementById('spatialRightGrid');
        const paginationEl = document.getElementById('spatialPaginationBar');

        if (!filtered.length) {
            if (rightGridEl) {
                rightGridEl.innerHTML = `<p class="col-span-2 text-xs text-slate-500 font-bold py-12 text-center">Mahsulotlar yuklanmoqda yoki topilmadi...</p>`;
            }
            if (paginationEl) paginationEl.innerHTML = '';
            if (leftDetailEl) {
                leftDetailEl.innerHTML = `
                    <div class="m-auto text-center space-y-3 py-12">
                        <i class="fa-solid fa-box-open text-4xl text-[#FF6400]/60"></i>
                        <h3 class="text-base font-black text-[#431407]">Ushbu bo‘limda mos mahsulot topilmadi</h3>
                        <button type="button" onclick="window.setSpatialCategory('${spatialCurrentCat}')" class="spring-btn px-4 py-2 rounded-full bg-[#FF6400] text-white text-xs font-extrabold">Yangilash</button>
                    </div>
                `;
            }
            return;
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
        if (spatialPage > totalPages) spatialPage = totalPages;
        if (spatialPage < 1) spatialPage = 1;

        const startIdx = (spatialPage - 1) * ITEMS_PER_PAGE;
        const pageItems = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

        let selectedItem = filtered.find(i => String(i.id) === String(spatialSelectedId)) || pageItems[0] || filtered[0];
        spatialSelectedId = selectedItem.id;

        const defaultUnit = spatialCurrentCat === 'irrigation' ? 'metr' : 'dona / qadoq';

        if (leftDetailEl) {
            const mainName = pickField(selectedItem, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
            const mainImg = pickField(selectedItem, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
            const mainNumPrice = extractNumericPrice(selectedItem);
            const unitLabel = pickField(selectedItem, ['weight', 'unit', 'unit_uz', 'birlik', 'package', 'qadoq', 'volume'], defaultUnit);

            const mainPrice = mainNumPrice > 0
                ? `${mainNumPrice.toLocaleString('uz-UZ')} <span class="text-sm font-bold text-slate-500">so‘m / ${unitLabel}</span>`
                : `<span class="text-lg font-black text-[#FF6400]">Narxi kelishiladi</span>`;

            const desc = pickField(selectedItem, [
                'desc', 'description', 'description_uz', 'tavsif', 'info', 'info_uz', 'details', 'note'
            ], "Sertifikatlangan yuqori sifatli agro-mahsulot. Qo‘llash va o‘rnatish bo‘yicha mutaxassis maslahati mavjud.");

            const specValue = pickField(selectedItem, [
                'composition', 'composition_uz', 'tarkibi', 'active_ingredient', 'formula', 'material', 'brand', 'origin'
            ], CAT_META[spatialCurrentCat]?.label || "Original");

            const skuCode = pickField(selectedItem, ['code', 'sku', 'artikul'], `BG-${String(selectedItem.id).slice(0, 6).toUpperCase()}`);

            leftDetailEl.innerHTML = `
                <div class="flex flex-col justify-between h-full gap-3.5">
                    <div class="relative w-full h-[290px] sm:h-[325px] rounded-[26px] bg-white border border-[#EADCC5] p-4 flex items-center justify-center shadow-xs overflow-hidden">
                        <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[11px] font-black text-[#FF6400]">
                            ${pickField(selectedItem, ['category', 'group', 'subcategory'], CAT_META[spatialCurrentCat]?.label)}
                        </span>
                        <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-extrabold text-slate-600">
                            ${skuCode}
                        </span>

                        <img src="${mainImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${mainName}"
                             class="w-full h-full max-h-[265px] sm:max-h-[295px] object-contain">
                    </div>

                    <div class="space-y-2 bg-white/95 rounded-2xl p-4 border border-[#EADCC5]">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <h2 class="text-lg sm:text-xl font-black text-[#431407] leading-snug flex-1">${mainName}</h2>
                            <div class="text-right shrink-0">
                                <span class="block text-[9px] font-extrabold uppercase text-slate-400">Narxi</span>
                                <div class="text-xl sm:text-2xl font-black text-[#FF6400]">${mainPrice}</div>
                            </div>
                        </div>

                        <p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${desc}</p>

                        <div class="flex flex-wrap items-center gap-2 pt-0.5">
                            <span class="px-2.5 py-1 rounded-lg bg-[#FBF8F1] border border-[#EADCC5] text-[11px] font-bold text-[#431407]">
                                <strong class="text-[#FF6400]">Xususiyati:</strong> ${specValue}
                            </span>
                            <span class="px-2.5 py-1 rounded-lg bg-[#FBF8F1] border border-[#EADCC5] text-[11px] font-bold text-[#431407]">
                                <strong class="text-[#FF6400]">Birlik:</strong> ${unitLabel}
                            </span>
                        </div>
                    </div>

                    <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center bg-white rounded-full border border-[#EADCC5] px-2 py-1 shadow-2xs">
                            <button type="button" onclick="window.changeSpatialQty(-1)" class="w-8 h-8 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">−</button>
                            <span id="spatialQtyVal" class="px-3.5 text-sm font-black text-[#431407]">${spatialQty}</span>
                            <button type="button" onclick="window.changeSpatialQty(1)" class="w-8 h-8 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">+</button>
                        </div>

                        <button type="button" onclick="window.addSpatialSelectedToCart()"
                                class="spring-btn flex-1 py-3 px-5 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition">
                            <i class="fa-solid fa-cart-plus text-[#FB923C]"></i>
                            <span>Savatga qo‘shish</span>
                        </button>
                    </div>
                </div>
            `;
        }

        if (rightGridEl) {
            rightGridEl.innerHTML = pageItems.map(item => {
                const isSel = String(item.id) === String(selectedItem.id);
                const img = pickField(item, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
                const pName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
                const numPrice = extractNumericPrice(item);
                const unitTxt = pickField(item, ['weight', 'unit', 'unit_uz', 'birlik'], spatialCurrentCat === 'irrigation' ? 'm' : '');
                const priceTxt = numPrice > 0
                    ? `${numPrice.toLocaleString('uz-UZ')} so‘m${unitTxt ? ' / ' + unitTxt : ''}`
                    : 'Kelishiladi';
                const subTxt = pickField(item, ['category', 'group', 'subcategory'], CAT_META[spatialCurrentCat]?.label || '');

                return `
                    <button type="button" onclick="window.selectSpatialProduct('${String(item.id).replace(/'/g, "\\'")}')"
                            class="text-left p-3.5 rounded-2xl border-2 transition flex items-center gap-3.5 bg-white hover:bg-[#FFF3E6] min-h-[126px] shadow-2xs ${isSel ? 'border-[#FF6400] bg-[#FFF3E6]/90 shadow-md' : 'border-[#EADCC5]'}">
                        <div class="w-24 h-24 rounded-2xl bg-white border border-[#EADCC5]/70 p-1.5 flex items-center justify-center shrink-0">
                            <img src="${img}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${pName}"
                                 class="w-full h-full object-contain">
                        </div>
                        <div class="min-w-0 flex-1 space-y-1.5">
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 truncate">${subTxt}</span>
                            <p class="text-sm font-black text-[#431407] leading-snug line-clamp-2">${pName}</p>
                            <span class="inline-block text-sm font-extrabold text-[#FF6400]">${priceTxt}</span>
                        </div>
                    </button>
                `;
            }).join('');
        }

        if (paginationEl) {
            paginationEl.innerHTML = `
                <span class="text-xs font-bold text-slate-500">
                    Ko‘rsatilmoqda: <strong class="text-[#431407]">${startIdx + 1}–${Math.min(startIdx + ITEMS_PER_PAGE, filtered.length)}</strong> / ${filtered.length}
                </span>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="window.changeSpatialPage(-1)" ${spatialPage <= 1 ? 'disabled' : ''}
                            class="px-3.5 py-1.5 rounded-full text-xs font-extrabold border border-[#EADCC5] transition ${spatialPage <= 1 ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white hover:bg-[#FFF3E6] text-[#431407]'}">
                        <i class="fa-solid fa-chevron-left mr-1"></i> Oldingi
                    </button>
                    <span class="px-3 py-1 rounded-full bg-[#431407] text-white text-xs font-black">
                        ${spatialPage} / ${totalPages}
                    </span>
                    <button type="button" onclick="window.changeSpatialPage(1)" ${spatialPage >= totalPages ? 'disabled' : ''}
                            class="px-3.5 py-1.5 rounded-full text-xs font-extrabold border border-[#EADCC5] transition ${spatialPage >= totalPages ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white hover:bg-[#FFF3E6] text-[#431407]'}">
                        Keyingi <i class="fa-solid fa-chevron-right ml-1"></i>
                    </button>
                </div>
            `;
        }
    }

    window.changeSpatialPage = function (delta) {
        spatialPage += delta;
        renderSpatialCatalog();
    };

    window.setSpatialCategory = function (catKey) {
        spatialCurrentCat = catKey;
        spatialSubCategory = 'all';
        spatialSelectedId = null;
        spatialPage = 1;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.setSpatialSubCategory = function (grp) {
        spatialSubCategory = grp;
        spatialSelectedId = null;
        spatialPage = 1;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.selectSpatialProduct = function (id) {
        spatialSelectedId = id;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.changeSpatialQty = function (delta) {
        spatialQty = Math.max(1, spatialQty + delta);
        const el = document.getElementById('spatialQtyVal');
        if (el) el.textContent = spatialQty;
    };

    window.addSpatialSelectedToCart = function () {
        const items = getAllItemsByCategory(spatialCurrentCat);
        const item = items.find(i => String(i.id) === String(spatialSelectedId));
        if (!item) return;

        const pName = pickField(item, ['name', 'name_uz', 'title'], 'Mahsulot');
        const pPrice = extractNumericPrice(item);

        for (let n = 0; n < spatialQty; n++) {
            if (typeof window.addItemToCart === 'function') {
                window.addItemToCart(item.id, spatialCurrentCat);
            } else if (typeof window.addToCart === 'function') {
                window.addToCart(item.id);
            } else if (Array.isArray(window.cart)) {
                const ex = window.cart.find(c => String(c.id) === String(item.id));
                if (ex) ex.qty = (ex.qty || 1) + 1;
                else window.cart.push({ id: item.id, name: pName, price: pPrice, priceNum: pPrice, qty: 1, unit: item.weight || item.unit || 'dona' });
                if (typeof window.saveCart === 'function') window.saveCart();
                if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
            }
        }
        if (typeof window.showToast === 'function') {
            window.showToast(`"${pName}" (${spatialQty} ta) savatga qo‘shildi`);
        }
    };

    window.refreshSpatialCatalogFromSupabase = function () {
        cachedSupabaseItems = [];
        const stage = document.getElementById('catalogStageView');
        if (stage && !stage.classList.contains('hidden')) {
            renderSpatialCatalog();
        }
    };

    function syncVisibleStageState() {
        const home = document.getElementById('homeStageView');
        const stage = document.getElementById('catalogStageView');

        const stageIsActive = stage && !stage.classList.contains('hidden') && stage.style.display !== 'none';
        if (stageIsActive) {
            hideHeroCatalogPopover();
            setHeaderHiddenMobileOnly(true);
            setPanelVisibility(stage, true);
            setPanelVisibility(home, false);
            renderSpatialCatalog();
        } else if (home) {
            setHeaderHiddenMobileOnly(false);
            setPanelVisibility(home, true);
            if (stage) setPanelVisibility(stage, false);
        }
    }

    function injectHeroGlassCatalogButton() {
        const homeEl = document.getElementById('homeStageView');
        if (!homeEl || homeEl.classList.contains('hidden')) return;

        const quickGrid = document.getElementById('quickCategoryCards');
        if (quickGrid && quickGrid.style.display !== 'none') {
            quickGrid.style.setProperty('display', 'none', 'important');
        }

        const heroBtns = Array.from(homeEl.querySelectorAll('button, a')).filter(el => {
            if (el.closest('#mainHeader') || el.closest('#heroCatalogDropdownWrap')) return false;
            return /ai\s*agronom|ии\s*агроном/i.test((el.textContent || '').trim());
        });

        const aiBtn = heroBtns.find(b => b.offsetParent !== null) || heroBtns[0];
        if (!aiBtn || !aiBtn.parentElement) return;

        if (aiBtn.parentElement.querySelector('#heroCatalogDropdownWrap')) return;

        const staleWrap = document.getElementById('heroCatalogDropdownWrap');
        if (staleWrap) staleWrap.remove();

        const btnRow = aiBtn.parentElement;
        btnRow.style.flexWrap = 'wrap';
        btnRow.style.overflow = 'visible';

        let p = btnRow.parentElement;
        for (let i = 0; i < 5 && p && p !== homeEl; i++) {
            p.style.overflow = 'visible';
            p = p.parentElement;
        }

        const menuItems = [
            { key: 'fertilizers', icon: 'fa-cubes-stacked', title: 'Mineral o‘g‘itlar',   sub: 'O‘g‘it va biostimulyator' },
            { key: 'chem',        icon: 'fa-shield-virus',  title: 'Himoya vositalari', sub: 'Gerbitsid va fungitsid' },
            { key: 'seeds',       icon: 'fa-wheat-awn',     title: 'Elita urug‘lar',     sub: 'Sabzavot va don urug‘lari' },
            { key: 'irrigation',  icon: 'fa-droplet',       title: 'Sug‘orish',          sub: 'Tizimlar va shlanglar' },
            { key: 'flowers',     icon: 'fa-spa',           title: 'Bog‘bon gullari',    sub: 'Gullar va ko‘chatlar' },
            { key: 'agrogoods',   icon: 'fa-tractor',       title: 'Q/X tovarlari',      sub: 'Jihoz va asboblar' }
        ];

        const wrap = document.createElement('div');
        wrap.id = 'heroCatalogDropdownWrap';
        wrap.className = 'hero-catalog-dropdown-wrap';

        wrap.innerHTML = `
            <button type="button" id="heroGlassCatalogBtn" class="hero-glass-catalog-btn">
                <i class="fa-solid fa-layer-group"></i>
                <span>Katalog</span>
                <i class="fa-solid fa-chevron-down text-xs opacity-80"></i>
            </button>
            <div id="heroCatalogPopover" class="hero-catalog-popover hidden">
                ${menuItems.map(m => `
                    <button type="button" data-cat-key="${m.key}" class="hero-cat-menu-item">
                        <div class="cat-icon-box"><i class="fa-solid ${m.icon}"></i></div>
                        <div class="min-w-0">
                            <div class="cat-title truncate">${m.title}</div>
                            <div class="cat-sub truncate">${m.sub}</div>
                        </div>
                    </button>
                `).join('')}
            </div>
        `;

        aiBtn.insertAdjacentElement('afterend', wrap);

        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        const popover = document.getElementById('heroCatalogPopover');

        toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const willOpen = popover.classList.contains('hidden');
            if (willOpen) {
                positionPopoverForViewport(popover);
            }
            popover.classList.toggle('hidden', !willOpen);
            toggleBtn.classList.toggle('is-open', willOpen);
        });

        popover.querySelectorAll('.hero-cat-menu-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const selectedCat = btn.getAttribute('data-cat-key') || 'fertilizers';
                hideHeroCatalogPopover();
                openSpatialView(selectedCat, null);
            });
        });
    }

    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('heroCatalogDropdownWrap');
        const popover = document.getElementById('heroCatalogPopover');
        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        if (wrap && popover && !wrap.contains(e.target)) {
            popover.classList.add('hidden');
            if (toggleBtn) toggleBtn.classList.remove('is-open');
        }
    });

    window.addEventListener('resize', () => {
        const popover = document.getElementById('heroCatalogPopover');
        if (popover && !popover.classList.contains('hidden')) {
            positionPopoverForViewport(popover);
        }
        const stage = document.getElementById('catalogStageView');
        const stageIsActive = stage && !stage.classList.contains('hidden') && stage.style.display !== 'none';
        if (stageIsActive) {
            setHeaderHiddenMobileOnly(true);
        }
    });

    let heroWatcherStarted = false;
    function startHeroCatalogWatcher() {
        if (heroWatcherStarted) return;
        heroWatcherStarted = true;

        ['nextSlide', 'prevSlide', 'goToSlide', 'renderHeroSlide', 'setLanguage'].forEach(fnName => {
            const origFn = window[fnName];
            if (typeof origFn === 'function') {
                window[fnName] = function (...args) {
                    const res = origFn.apply(this, args);
                    injectHeroGlassCatalogButton();
                    return res;
                };
            }
        });

        setInterval(() => {
            const home = document.getElementById('homeStageView');
            if (home && !home.classList.contains('hidden') && !document.getElementById('heroCatalogDropdownWrap')) {
                injectHeroGlassCatalogButton();
            }
        }, 250);
    }

    function hookAllCatalogEntryPoints() {
        syncVisibleStageState();
        ensureSupabaseProductsLoaded();
        injectHeroGlassCatalogButton();
        startHeroCatalogWatcher();

        const origSwitchMain = window.switchMainView;
        window.switchMainView = function (view) {
            if (view === 'home') {
                window.closeSpatialCatalogToHome();
                if (typeof origSwitchMain === 'function') origSwitchMain('home');
                return;
            }
            const cat = normalizeCatKey(view) || 'fertilizers';
            openSpatialView(cat, null);
        };

        const origSwitchTab = window.switchCatalogTab;
        window.switchCatalogTab = function (tab) {
            const cat = normalizeCatKey(tab) || 'fertilizers';
            openSpatialView(cat, null);
        };

        ['openProductModal', 'showProductModal', 'openProductDetail', 'viewProductDetails'].forEach(fnName => {
            window[fnName] = function (idOrObj) {
                const searchKey = (idOrObj && typeof idOrObj === 'object') ? (idOrObj.id || idOrObj.name) : idOrObj;
                const found = findProductByIdOrName(searchKey);
                if (found) {
                    openSpatialView(found.catKey, found.item.id);
                } else {
                    openSpatialView(spatialCurrentCat, null);
                }
            };
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hookAllCatalogEntryPoints);
    } else {
        hookAllCatalogEntryPoints();
    }

    window.addEventListener('load', () => {
        hookAllCatalogEntryPoints();
        setTimeout(() => {
            syncVisibleStageState();
            injectHeroGlassCatalogButton();
        }, 400);
    });
})();ER_PAGE = 6;
    let spatialInitialized = false;
    let cachedSupabaseItems = [];
    let isFetchingFromDb = false;

    const CAT_META = {
        fertilizers: { label: "Mineral o‘g‘itlar", icon: "fa-cubes-stacked" },
        chem:        { label: "Himoya vositalari", icon: "fa-shield-virus" },
        seeds:       { label: "Elita urug‘lar", icon: "fa-wheat-awn" },
        irrigation:  { label: "Sug‘orish", icon: "fa-droplet" },
        flowers:     { label: "Bog‘bon gullari", icon: "fa-spa" },
        agrogoods:   { label: "Q/X tovarlari", icon: "fa-tractor" }
    };

    const FALLBACK_IMG = "https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=600";

    function setPanelVisibility(el, visible) {
        if (!el) return;
        if (visible) {
            el.classList.remove('hidden');
            el.classList.add('is-visible');
            el.style.setProperty('display', 'block', 'important');
        } else {
            el.classList.add('hidden');
            el.classList.remove('is-visible');
            el.style.setProperty('display', 'none', 'important');
        }
    }

    function extractNumericPrice(item) {
        if (!item || typeof item !== 'object') return 0;
        const candidates = [
            item.priceNum, item.price, item.price_uzs, item.narxi, item.narx,
            item.retail_price, item.price_retail, item.cost, item.amount, item.summa
        ];
        for (const val of candidates) {
            if (val === null || val === undefined || val === '') continue;
            if (typeof val === 'number' && val > 0) return val;
            const cleaned = String(val).replace(/\s+/g, '').replace(/[^\d.]/g, '');
            const num = parseFloat(cleaned);
            if (!isNaN(num) && num > 0) return num;
        }
        return 0;
    }

    function pickField(item, keys, fallback) {
        if (!item || typeof item !== 'object') return fallback;
        for (const k of keys) {
            if (item[k] !== null && item[k] !== undefined && String(item[k]).trim() !== '') {
                return String(item[k]).trim();
            }
        }
        return fallback;
    }

    function normalizeCatKey(raw) {
        const s = String(raw || '').toLowerCase();
        if (s.includes('fert') || s.includes('o‘g‘it') || s.includes('ugit') || s.includes('mineral') || s.includes('mikro')) return 'fertilizers';
        if (s.includes('chem') || s.includes('himoya') || s.includes('fung') || s.includes('insek') || s.includes('gerb')) return 'chem';
        if (s.includes('seed') || s.includes('urug') || s.includes('bug‘doy') || s.includes('bugdoy')) return 'seeds';
        if (s.includes('irr') || s.includes('sug') || s.includes('tomchi') || s.includes('shlang') || s.includes('fiting') || s.includes('layflet')) return 'irrigation';
        if (s.includes('flow') || s.includes('gul') || s.includes('torf') || s.includes('grunt')) return 'flowers';
        if (s.includes('agro') || s.includes('jihoz') || s.includes('tovar') || s.includes('asbob')) return 'agrogoods';
        return CAT_META[s] ? s : null;
    }

    async function ensureSupabaseProductsLoaded() {
        if (isFetchingFromDb || cachedSupabaseItems.length > 0) return;
        isFetchingFromDb = true;
        try {
            const client = window.supabaseClient || window._supabase || window.sb;
            if (client && typeof client.from === 'function') {
                const { data, error } = await client.from('products').select('*').order('id', { ascending: true });
                if (!error && Array.isArray(data) && data.length) {
                    cachedSupabaseItems = data;
                    const stage = document.getElementById('catalogStageView');
                    if (stage && !stage.classList.contains('hidden')) renderSpatialCatalog();
                    isFetchingFromDb = false;
                    return;
                }
            }

            const url = window.SUPABASE_URL || (window.CONFIG && window.CONFIG.SUPABASE_URL);
            const key = window.SUPABASE_ANON_KEY || window.SUPABASE_KEY || (window.CONFIG && window.CONFIG.SUPABASE_ANON_KEY);
            if (url && key) {
                const res = await fetch(`${url}/rest/v1/products?select=*&order=id.asc`, {
                    headers: { apikey: key, Authorization: `Bearer ${key}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data) && data.length) {
                        cachedSupabaseItems = data;
                        const stage = document.getElementById('catalogStageView');
                        if (stage && !stage.classList.contains('hidden')) renderSpatialCatalog();
                    }
                }
            }
        } catch (err) {
            console.warn('Supabase fallback fetch xatosi:', err);
        } finally {
            isFetchingFromDb = false;
        }
    }

    function getAllItemsByCategory(catKey) {
        const map = {
            fertilizers: window.FERTILIZERS_DATA || window.fertilizersData || [],
            chem:        window.CHEMICALS_DATA || window.chemicalsData || [],
            seeds:       window.SEEDS_DATA || window.seedsData || [],
            irrigation:  window.IRRIGATION_DATA || window.irrigationData || [],
            flowers:     window.FLOWERS_DATA || window.flowersData || [],
            agrogoods:   window.AGROGOODS_DATA || window.agrogoodsData || []
        };

        let items = Array.isArray(map[catKey]) && map[catKey].length ? map[catKey] : [];

        if (!items.length) {
            const unified = (window.allProducts && window.allProducts.length ? window.allProducts : null)
                || (window.catalogProducts && window.catalogProducts.length ? window.catalogProducts : null)
                || (window.productsData && window.productsData.length ? window.productsData : null)
                || cachedSupabaseItems;

            items = unified.filter(p => {
                const detected = normalizeCatKey(p.category || p.section || p.type || p.group);
                return detected === catKey || (!detected && catKey === 'fertilizers');
            });
        }

        if (!items.length && !cachedSupabaseItems.length) {
            ensureSupabaseProductsLoaded();
        }
        return items;
    }

    function findProductByIdOrName(idOrName) {
        const key = String(idOrName || '').trim();
        for (const catKey of Object.keys(CAT_META)) {
            const list = getAllItemsByCategory(catKey);
            const found = list.find(i => String(i.id) === key || String(i.name || i.name_uz || i.title) === key);
            if (found) return { catKey, item: found };
        }
        return null;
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

        stage.className = 'page-panel pt-20 pb-8 px-3 sm:px-5';
        stage.innerHTML = `
            <div class="max-w-[1520px] mx-auto space-y-3">
                <!-- Yuqori ixcham kategoriya va qidiruv paneli -->
                <div class="spatial-glass rounded-2xl px-3 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <button type="button" onclick="window.closeSpatialCatalogToHome()" class="spring-btn px-3 py-1.5 rounded-full bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-arrow-left text-[#FB923C]"></i> Bosh sahifa
                        </button>
                        <div id="spatialCatPills" class="flex items-center gap-1 flex-wrap"></div>
                    </div>

                    <div class="relative w-full xl:w-64 shrink-0">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input type="text" id="spatialSearchInput" placeholder="Mahsulotni qidiring..."
                               class="w-full pl-8 pr-3 py-1.5 rounded-full bg-white/95 border border-[#EADCC5] text-xs font-semibold text-[#431407] outline-none focus:border-[#FF6400]">
                    </div>
                </div>

                <!-- EKRAN 2 TENGGINA QISMGA BO'LINGAN (50% CHAP / 50% O'NG) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">

                    <!-- CHAP YARMI (6 ustun): YIRIK RASM (3D AYLANISHLARSIZ) + OSTIDA MA'LUMOT VA NARXI -->
                    <section id="spatialLeftDetailStage" class="lg:col-span-6 spatial-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between min-h-[600px]"></section>

                    <!-- O'NG YARMI (6 ustun): ANIQ 6 TA KATTA MAHSULOT SETKASI (2x3) -->
                    <aside class="lg:col-span-6 spatial-glass rounded-3xl p-4 flex flex-col justify-between min-h-[600px]">
                        <div class="space-y-2 pb-2.5 border-b border-[#EADCC5]/80">
                            <div class="flex items-center justify-between">
                                <span id="spatialListHeading" class="text-xs font-black uppercase tracking-wider text-[#431407]">Katalog</span>
                                <span id="spatialListCount" class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[11px] font-black">0 ta</span>
                            </div>
                            <div id="spatialSubFilterRow" class="flex items-center gap-1.5 overflow-x-auto spatial-scroll pb-0.5"></div>
                        </div>

                        <!-- 2 ustun x 3 qator = aniq 6 ta katta mahsulot kartochkasi -->
                        <div id="spatialRightGrid" class="flex-1 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3 content-stretch"></div>

                        <!-- Sahifalash paneli (6 talik sahifalar o'rtasida o'tish) -->
                        <div id="spatialPaginationBar" class="pt-2.5 border-t border-[#EADCC5]/80 flex items-center justify-between"></div>
                    </aside>

                </div>
            </div>
        `;

        const searchInput = document.getElementById('spatialSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                spatialSearchQuery = e.target.value.trim().toLowerCase();
                spatialSelectedId = null;
                spatialPage = 1;
                renderSpatialCatalog();
            });
        }
    }

    function openSpatialView(catKey, productId) {
        const home = document.getElementById('homeStageView');
        const stage = getOrCreateStage();

        setPanelVisibility(home, false);
        setPanelVisibility(stage, true);

        if (catKey && CAT_META[catKey]) spatialCurrentCat = catKey;
        if (productId !== undefined && productId !== null) spatialSelectedId = productId;
        spatialPage = 1;

        renderSpatialCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    window.closeSpatialCatalogToHome = function () {
        const home = document.getElementById('homeStageView');
        const stage = document.getElementById('catalogStageView');

        setPanelVisibility(stage, false);
        setPanelVisibility(home, true);
        injectHeroGlassCatalogButton();

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    function renderSpatialCatalog() {
        buildSpatialShell();

        const pillsBox = document.getElementById('spatialCatPills');
        if (pillsBox) {
            pillsBox.innerHTML = Object.entries(CAT_META).map(([key, meta]) => {
                const active = key === spatialCurrentCat;
                return `
                    <button type="button" onclick="window.setSpatialCategory('${key}')"
                            class="spring-btn px-3 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1.5 transition ${active ? 'bg-[#FF6400] text-white shadow-sm' : 'bg-white/90 hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
                        <i class="fa-solid ${meta.icon} ${active ? 'text-white' : 'text-[#FF6400]'}"></i>
                        <span>${meta.label}</span>
                    </button>
                `;
            }).join('');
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
                        <button type="button" onclick="window.setSpatialSubCategory('${String(grp).replace(/'/g, "\\'")}')"
                                class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${active ? 'bg-[#431407] text-white' : 'bg-white/90 text-slate-700 hover:bg-[#FFF3E6] border border-[#EADCC5]/70'}">
                            ${label}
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
            const matchQuery = !spatialSearchQuery || text.includes(spatialSearchQuery);
            return matchGrp && matchQuery;
        });

        const listHeading = document.getElementById('spatialListHeading');
        const listCount = document.getElementById('spatialListCount');
        if (listHeading) listHeading.textContent = `${CAT_META[spatialCurrentCat]?.label || 'Katalog'}`;
        if (listCount) listCount.textContent = `Jami: ${filtered.length} ta`;

        const leftDetailEl = document.getElementById('spatialLeftDetailStage');
        const rightGridEl = document.getElementById('spatialRightGrid');
        const paginationEl = document.getElementById('spatialPaginationBar');

        if (!filtered.length) {
            if (rightGridEl) {
                rightGridEl.innerHTML = `<p class="col-span-2 text-xs text-slate-500 font-bold py-12 text-center">Mahsulotlar yuklanmoqda yoki topilmadi...</p>`;
            }
            if (paginationEl) paginationEl.innerHTML = '';
            if (leftDetailEl) {
                leftDetailEl.innerHTML = `
                    <div class="m-auto text-center space-y-3 py-12">
                        <i class="fa-solid fa-box-open text-4xl text-[#FF6400]/60"></i>
                        <h3 class="text-base font-black text-[#431407]">Ushbu bo‘limda mos mahsulot topilmadi</h3>
                        <button type="button" onclick="window.setSpatialCategory('${spatialCurrentCat}')" class="spring-btn px-4 py-2 rounded-full bg-[#FF6400] text-white text-xs font-extrabold">Yangilash</button>
                    </div>
                `;
            }
            return;
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
        if (spatialPage > totalPages) spatialPage = totalPages;
        if (spatialPage < 1) spatialPage = 1;

        const startIdx = (spatialPage - 1) * ITEMS_PER_PAGE;
        const pageItems = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

        let selectedItem = filtered.find(i => String(i.id) === String(spatialSelectedId)) || pageItems[0] || filtered[0];
        spatialSelectedId = selectedItem.id;

        const defaultUnit = spatialCurrentCat === 'irrigation' ? 'metr' : 'dona / qadoq';

        // 1. CHAP YARMI: KATTA, TINIQ MAHSULOT RASMI (3D EFFEKTSIZ) + OSTIDA MA'LUMOT VA NARXI
        if (leftDetailEl) {
            const mainName = pickField(selectedItem, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
            const mainImg = pickField(selectedItem, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
            const mainNumPrice = extractNumericPrice(selectedItem);
            const unitLabel = pickField(selectedItem, ['weight', 'unit', 'unit_uz', 'birlik', 'package', 'qadoq', 'volume'], defaultUnit);

            const mainPrice = mainNumPrice > 0
                ? `${mainNumPrice.toLocaleString('uz-UZ')} <span class="text-sm font-bold text-slate-500">so‘m / ${unitLabel}</span>`
                : `<span class="text-lg font-black text-[#FF6400]">Narxi kelishiladi</span>`;

            const desc = pickField(selectedItem, [
                'desc', 'description', 'description_uz', 'tavsif', 'info', 'info_uz', 'details', 'note'
            ], "Sertifikatlangan yuqori sifatli agro-mahsulot. Qo‘llash va o‘rnatish bo‘yicha mutaxassis maslahati mavjud.");

            const specValue = pickField(selectedItem, [
                'composition', 'composition_uz', 'tarkibi', 'active_ingredient', 'formula', 'material', 'brand', 'origin'
            ], CAT_META[spatialCurrentCat]?.label || "Original");

            const skuCode = pickField(selectedItem, ['code', 'sku', 'artikul'], `BG-${String(selectedItem.id).slice(0, 6).toUpperCase()}`);

            leftDetailEl.innerHTML = `
                <div class="flex flex-col justify-between h-full gap-3.5">
                    <!-- TEPADA: KATTA, STATIK VA YORQIN RASM KONTEYNERI -->
                    <div class="relative w-full h-[290px] sm:h-[325px] rounded-[26px] bg-white border border-[#EADCC5] p-4 flex items-center justify-center shadow-xs overflow-hidden">
                        <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[11px] font-black text-[#FF6400]">
                            ${pickField(selectedItem, ['category', 'group', 'subcategory'], CAT_META[spatialCurrentCat]?.label)}
                        </span>
                        <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-extrabold text-slate-600">
                            ${skuCode}
                        </span>

                        <img src="${mainImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${mainName}"
                             class="w-full h-full max-h-[265px] sm:max-h-[295px] object-contain">
                    </div>

                    <!-- OSTIDA: NOMI, TAVSIFI VA NARXI -->
                    <div class="space-y-2 bg-white/95 rounded-2xl p-4 border border-[#EADCC5]">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <h2 class="text-lg sm:text-xl font-black text-[#431407] leading-snug flex-1">${mainName}</h2>
                            <div class="text-right shrink-0">
                                <span class="block text-[9px] font-extrabold uppercase text-slate-400">Narxi</span>
                                <div class="text-xl sm:text-2xl font-black text-[#FF6400]">${mainPrice}</div>
                            </div>
                        </div>

                        <p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${desc}</p>

                        <div class="flex flex-wrap items-center gap-2 pt-0.5">
                            <span class="px-2.5 py-1 rounded-lg bg-[#FBF8F1] border border-[#EADCC5] text-[11px] font-bold text-[#431407]">
                                <strong class="text-[#FF6400]">Xususiyati:</strong> ${specValue}
                            </span>
                            <span class="px-2.5 py-1 rounded-lg bg-[#FBF8F1] border border-[#EADCC5] text-[11px] font-bold text-[#431407]">
                                <strong class="text-[#FF6400]">Birlik:</strong> ${unitLabel}
                            </span>
                        </div>
                    </div>

                    <!-- ENG PASTDA: MIQDOR VA SAVATGA QO'SHISH TUGMASI -->
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center bg-white rounded-full border border-[#EADCC5] px-2 py-1 shadow-2xs">
                            <button type="button" onclick="window.changeSpatialQty(-1)" class="w-8 h-8 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">−</button>
                            <span id="spatialQtyVal" class="px-3.5 text-sm font-black text-[#431407]">${spatialQty}</span>
                            <button type="button" onclick="window.changeSpatialQty(1)" class="w-8 h-8 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">+</button>
                        </div>

                        <button type="button" onclick="window.addSpatialSelectedToCart()"
                                class="spring-btn flex-1 py-3 px-5 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition">
                            <i class="fa-solid fa-cart-plus text-[#FB923C]"></i>
                            <span>Savatga qo‘shish</span>
                        </button>
                    </div>
                </div>
            `;
        }

        // 2. O'NG YARMI: ANIQ 6 TA KATTA MAHSULOT KARTOCHKASI (2x3 SETKA)
        if (rightGridEl) {
            rightGridEl.innerHTML = pageItems.map(item => {
                const isSel = String(item.id) === String(selectedItem.id);
                const img = pickField(item, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
                const pName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
                const numPrice = extractNumericPrice(item);
                const unitTxt = pickField(item, ['weight', 'unit', 'unit_uz', 'birlik'], spatialCurrentCat === 'irrigation' ? 'm' : '');
                const priceTxt = numPrice > 0
                    ? `${numPrice.toLocaleString('uz-UZ')} so‘m${unitTxt ? ' / ' + unitTxt : ''}`
                    : 'Kelishiladi';
                const subTxt = pickField(item, ['category', 'group', 'subcategory'], CAT_META[spatialCurrentCat]?.label || '');

                return `
                    <button type="button" onclick="window.selectSpatialProduct('${String(item.id).replace(/'/g, "\\'")}')"
                            class="text-left p-3.5 rounded-2xl border-2 transition flex items-center gap-3.5 bg-white hover:bg-[#FFF3E6] min-h-[126px] shadow-2xs ${isSel ? 'border-[#FF6400] bg-[#FFF3E6]/90 shadow-md' : 'border-[#EADCC5]'}">
                        <div class="w-24 h-24 rounded-2xl bg-white border border-[#EADCC5]/70 p-1.5 flex items-center justify-center shrink-0">
                            <img src="${img}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${pName}"
                                 class="w-full h-full object-contain">
                        </div>
                        <div class="min-w-0 flex-1 space-y-1.5">
                            <span class="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 truncate">${subTxt}</span>
                            <p class="text-sm font-black text-[#431407] leading-snug line-clamp-2">${pName}</p>
                            <span class="inline-block text-sm font-extrabold text-[#FF6400]">${priceTxt}</span>
                        </div>
                    </button>
                `;
            }).join('');
        }

        // 3. O'NG YARMI PASTIDA SAHIFALASH (6 talik sahifalar o'rtasida qulay o'tish)
        if (paginationEl) {
            paginationEl.innerHTML = `
                <span class="text-xs font-bold text-slate-500">
                    Ko‘rsatilmoqda: <strong class="text-[#431407]">${startIdx + 1}–${Math.min(startIdx + ITEMS_PER_PAGE, filtered.length)}</strong> / ${filtered.length}
                </span>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="window.changeSpatialPage(-1)" ${spatialPage <= 1 ? 'disabled' : ''}
                            class="px-3.5 py-1.5 rounded-full text-xs font-extrabold border border-[#EADCC5] transition ${spatialPage <= 1 ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white hover:bg-[#FFF3E6] text-[#431407]'}">
                        <i class="fa-solid fa-chevron-left mr-1"></i> Oldingi
                    </button>
                    <span class="px-3 py-1 rounded-full bg-[#431407] text-white text-xs font-black">
                        ${spatialPage} / ${totalPages}
                    </span>
                    <button type="button" onclick="window.changeSpatialPage(1)" ${spatialPage >= totalPages ? 'disabled' : ''}
                            class="px-3.5 py-1.5 rounded-full text-xs font-extrabold border border-[#EADCC5] transition ${spatialPage >= totalPages ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white hover:bg-[#FFF3E6] text-[#431407]'}">
                        Keyingi <i class="fa-solid fa-chevron-right ml-1"></i>
                    </button>
                </div>
            `;
        }
    }

    window.changeSpatialPage = function (delta) {
        spatialPage += delta;
        renderSpatialCatalog();
    };

    window.setSpatialCategory = function (catKey) {
        spatialCurrentCat = catKey;
        spatialSubCategory = 'all';
        spatialSelectedId = null;
        spatialPage = 1;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.setSpatialSubCategory = function (grp) {
        spatialSubCategory = grp;
        spatialSelectedId = null;
        spatialPage = 1;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.selectSpatialProduct = function (id) {
        spatialSelectedId = id;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.changeSpatialQty = function (delta) {
        spatialQty = Math.max(1, spatialQty + delta);
        const el = document.getElementById('spatialQtyVal');
        if (el) el.textContent = spatialQty;
    };

    window.addSpatialSelectedToCart = function () {
        const items = getAllItemsByCategory(spatialCurrentCat);
        const item = items.find(i => String(i.id) === String(spatialSelectedId));
        if (!item) return;

        const pName = pickField(item, ['name', 'name_uz', 'title'], 'Mahsulot');
        const pPrice = extractNumericPrice(item);

        for (let n = 0; n < spatialQty; n++) {
            if (typeof window.addItemToCart === 'function') {
                window.addItemToCart(item.id, spatialCurrentCat);
            } else if (typeof window.addToCart === 'function') {
                window.addToCart(item.id);
            } else if (Array.isArray(window.cart)) {
                const ex = window.cart.find(c => String(c.id) === String(item.id));
                if (ex) ex.qty = (ex.qty || 1) + 1;
                else window.cart.push({ id: item.id, name: pName, price: pPrice, priceNum: pPrice, qty: 1, unit: item.weight || item.unit || 'dona' });
                if (typeof window.saveCart === 'function') window.saveCart();
                if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
            }
        }
        if (typeof window.showToast === 'function') {
            window.showToast(`"${pName}" (${spatialQty} ta) savatga qo‘shildi`);
        }
    };

    window.refreshSpatialCatalogFromSupabase = function () {
        cachedSupabaseItems = [];
        const stage = document.getElementById('catalogStageView');
        if (stage && !stage.classList.contains('hidden')) {
            renderSpatialCatalog();
        }
    };

    function syncVisibleStageState() {
        const home = document.getElementById('homeStageView');
        const stage = document.getElementById('catalogStageView');

        const stageIsActive = stage && !stage.classList.contains('hidden') && stage.style.display !== 'none';
        if (stageIsActive) {
            setPanelVisibility(stage, true);
            setPanelVisibility(home, false);
            renderSpatialCatalog();
        } else if (home) {
            setPanelVisibility(home, true);
            if (stage) setPanelVisibility(stage, false);
        }
    }

    function injectHeroGlassCatalogButton() {
        const homeEl = document.getElementById('homeStageView');
        if (!homeEl || homeEl.classList.contains('hidden')) return;

        const quickGrid = document.getElementById('quickCategoryCards');
        if (quickGrid && quickGrid.style.display !== 'none') {
            quickGrid.style.setProperty('display', 'none', 'important');
        }

        const heroBtns = Array.from(homeEl.querySelectorAll('button, a')).filter(el => {
            if (el.closest('#mainHeader') || el.closest('#heroCatalogDropdownWrap')) return false;
            return /ai\s*agronom|ии\s*агроном/i.test((el.textContent || '').trim());
        });

        const aiBtn = heroBtns.find(b => b.offsetParent !== null) || heroBtns[0];
        if (!aiBtn || !aiBtn.parentElement) return;

        if (aiBtn.parentElement.querySelector('#heroCatalogDropdownWrap')) return;

        const staleWrap = document.getElementById('heroCatalogDropdownWrap');
        if (staleWrap) staleWrap.remove();

        const btnRow = aiBtn.parentElement;
        btnRow.style.flexWrap = 'wrap';
        btnRow.style.overflow = 'visible';

        let p = btnRow.parentElement;
        for (let i = 0; i < 5 && p && p !== homeEl; i++) {
            p.style.overflow = 'visible';
            p = p.parentElement;
        }

        const menuItems = [
            { key: 'fertilizers', icon: 'fa-cubes-stacked', title: 'Mineral o‘g‘itlar',   sub: 'O‘g‘it va biostimulyator' },
            { key: 'chem',        icon: 'fa-shield-virus',  title: 'Himoya vositalari', sub: 'Gerbitsid va fungitsid' },
            { key: 'seeds',       icon: 'fa-wheat-awn',     title: 'Elita urug‘lar',     sub: 'Sabzavot va don urug‘lari' },
            { key: 'irrigation',  icon: 'fa-droplet',       title: 'Sug‘orish',          sub: 'Tizimlar va shlanglar' },
            { key: 'flowers',     icon: 'fa-spa',           title: 'Bog‘bon gullari',    sub: 'Gullar va ko‘chatlar' },
            { key: 'agrogoods',   icon: 'fa-tractor',       title: 'Q/X tovarlari',      sub: 'Jihoz va asboblar' }
        ];

        const wrap = document.createElement('div');
        wrap.id = 'heroCatalogDropdownWrap';
        wrap.className = 'hero-catalog-dropdown-wrap';

        wrap.innerHTML = `
            <button type="button" id="heroGlassCatalogBtn" class="hero-glass-catalog-btn">
                <i class="fa-solid fa-layer-group"></i>
                <span>Katalog</span>
                <i class="fa-solid fa-chevron-down text-xs opacity-80"></i>
            </button>
            <div id="heroCatalogPopover" class="hero-catalog-popover hidden">
                ${menuItems.map(m => `
                    <button type="button" data-cat-key="${m.key}" class="hero-cat-menu-item">
                        <div class="cat-icon-box"><i class="fa-solid ${m.icon}"></i></div>
                        <div class="min-w-0">
                            <div class="cat-title truncate">${m.title}</div>
                            <div class="cat-sub truncate">${m.sub}</div>
                        </div>
                    </button>
                `).join('')}
            </div>
        `;

        aiBtn.insertAdjacentElement('afterend', wrap);

        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        const popover = document.getElementById('heroCatalogPopover');

        toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const willOpen = popover.classList.contains('hidden');
            popover.classList.toggle('hidden', !willOpen);
            toggleBtn.classList.toggle('is-open', willOpen);
        });

        popover.querySelectorAll('.hero-cat-menu-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const selectedCat = btn.getAttribute('data-cat-key') || 'fertilizers';
                popover.classList.add('hidden');
                toggleBtn.classList.remove('is-open');
                openSpatialView(selectedCat, null);
            });
        });
    }

    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('heroCatalogDropdownWrap');
        const popover = document.getElementById('heroCatalogPopover');
        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        if (wrap && popover && !wrap.contains(e.target)) {
            popover.classList.add('hidden');
            if (toggleBtn) toggleBtn.classList.remove('is-open');
        }
    });

    let heroWatcherStarted = false;
    function startHeroCatalogWatcher() {
        if (heroWatcherStarted) return;
        heroWatcherStarted = true;

        ['nextSlide', 'prevSlide', 'goToSlide', 'renderHeroSlide', 'setLanguage'].forEach(fnName => {
            const origFn = window[fnName];
            if (typeof origFn === 'function') {
                window[fnName] = function (...args) {
                    const res = origFn.apply(this, args);
                    injectHeroGlassCatalogButton();
                    return res;
                };
            }
        });

        setInterval(() => {
            const home = document.getElementById('homeStageView');
            if (home && !home.classList.contains('hidden') && !document.getElementById('heroCatalogDropdownWrap')) {
                injectHeroGlassCatalogButton();
            }
        }, 250);
    }

    function hookAllCatalogEntryPoints() {
        syncVisibleStageState();
        ensureSupabaseProductsLoaded();
        injectHeroGlassCatalogButton();
        startHeroCatalogWatcher();

        const origSwitchMain = window.switchMainView;
        window.switchMainView = function (view) {
            if (view === 'home') {
                window.closeSpatialCatalogToHome();
                if (typeof origSwitchMain === 'function') origSwitchMain('home');
                return;
            }
            const cat = normalizeCatKey(view) || 'fertilizers';
            openSpatialView(cat, null);
        };

        const origSwitchTab = window.switchCatalogTab;
        window.switchCatalogTab = function (tab) {
            const cat = normalizeCatKey(tab) || 'fertilizers';
            openSpatialView(cat, null);
        };

        ['openProductModal', 'showProductModal', 'openProductDetail', 'viewProductDetails'].forEach(fnName => {
            window[fnName] = function (idOrObj) {
                const searchKey = (idOrObj && typeof idOrObj === 'object') ? (idOrObj.id || idOrObj.name) : idOrObj;
                const found = findProductByIdOrName(searchKey);
                if (found) {
                    openSpatialView(found.catKey, found.item.id);
                } else {
                    openSpatialView(spatialCurrentCat, null);
                }
            };
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hookAllCatalogEntryPoints);
    } else {
        hookAllCatalogEntryPoints();
    }

    window.addEventListener('load', () => {
        hookAllCatalogEntryPoints();
        setTimeout(() => {
            syncVisibleStageState();
            injectHeroGlassCatalogButton();
        }, 400);
    });
})();
