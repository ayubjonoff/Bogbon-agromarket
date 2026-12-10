// Bog'bon Agromarket — 3D Spatial Glassmorphism Katalog (js/spatial-catalog.js)
(function () {
    let spatialCurrentCat = 'fertilizers';
    let spatialSearchQuery = '';
    let spatialSubCategory = 'all';
    let spatialSelectedId = null;
    let spatialQty = 1;
    let spatialInitialized = false;
    let spatialAutoSpin = false;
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

    // Majburiy ko'rsatish / yashirish yordamchisi (CSS .page-panel va .hidden ziddiyatini hal qiladi)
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

    // Supabase va catalog.js ustunlaridan narxni aniq ajratib olish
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

    // Supabase ustunlaridan matnli maydonlarni olish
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

    // Agar global massivlar bo'sh bo'lsa, to'g'ridan-to'g'ri Supabase'dan yuklash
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
                    headers: {
                        apikey: key,
                        Authorization: `Bearer ${key}`
                    }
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

    function bind3DStageInteraction() {
        const card = document.getElementById('spatial3DCard');
        const glare = document.getElementById('spatial3DGlare');
        if (!card) return;

        const updateTilt = (clientX, clientY) => {
            const rect = card.getBoundingClientRect();
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const pctX = (x / rect.width) * 100;
            const pctY = (y / rect.height) * 100;
            const rotateY = ((x / rect.width) - 0.5) * 32;
            const rotateX = (0.5 - (y / rect.height)) * 26;

            card.style.transform = `rotateX(${rotateX.toFixed(1)}deg) rotateY(${rotateY.toFixed(1)}deg)`;
            if (glare) {
                glare.style.setProperty('--mx', `${pctX.toFixed(0)}%`);
                glare.style.setProperty('--my', `${pctY.toFixed(0)}%`);
            }
        };

        card.addEventListener('mousemove', (e) => {
            spatialAutoSpin = false;
            updateTilt(e.clientX, e.clientY);
        });

        card.addEventListener('touchmove', (e) => {
            if (e.touches && e.touches[0]) {
                spatialAutoSpin = false;
                updateTilt(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'rotateX(0deg) rotateY(0deg)';
        });

        card.addEventListener('touchend', () => {
            card.style.transform = 'rotateX(0deg) rotateY(0deg)';
        });
    }

    window.toggleSpatial3DView = function () {
        const card = document.getElementById('spatial3DCard');
        if (!card) return;
        spatialAutoSpin = !spatialAutoSpin;
        if (spatialAutoSpin) {
            card.style.transition = 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)';
            card.style.transform = 'rotateX(8deg) rotateY(-18deg) scale(1.04)';
            setTimeout(() => {
                if (spatialAutoSpin && card) card.style.transform = 'rotateX(-6deg) rotateY(18deg) scale(1.04)';
            }, 850);
            setTimeout(() => {
                if (card) {
                    card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
                    card.style.transition = 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease';
                }
                spatialAutoSpin = false;
            }, 1750);
        } else {
            card.style.transform = 'rotateX(0deg) rotateY(0deg)';
        }
    };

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
        if (spatialInitialized && document.getElementById('spatialCenterStage')) return;
        spatialInitialized = true;

        stage.className = 'page-panel pt-24 pb-12 px-3 sm:px-6';
        stage.innerHTML = `
            <div class="max-w-[1520px] mx-auto space-y-4">
                <!-- Yuqori kategoriya va qidiruv paneli -->
                <div class="spatial-glass rounded-3xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-2 flex-wrap">
                        <button type="button" onclick="window.closeSpatialCatalogToHome()" class="spring-btn px-3.5 py-2 rounded-full bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-arrow-left text-[#FB923C]"></i> Bosh sahifa
                        </button>
                        <div id="spatialCatPills" class="flex items-center gap-1.5 flex-wrap"></div>
                    </div>

                    <div class="relative w-full sm:w-72">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input type="text" id="spatialSearchInput" placeholder="Mahsulot yoki tarkibni qidiring..."
                               class="w-full pl-9 pr-4 py-2 rounded-full bg-white/90 border border-[#EADCC5] text-xs font-semibold text-[#431407] outline-none focus:border-[#FF6400]">
                    </div>
                </div>

                <!-- 3 USTUNLI ASOSIY SPATIAL VITRINA -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <!-- 1-USTUN (CHAP): Barcha mahsulotlar ro'yxati -->
                    <aside class="lg:col-span-3 spatial-glass rounded-3xl p-4 flex flex-col max-h-[820px]">
                        <div class="flex items-center justify-between pb-3 border-b border-[#EADCC5]/80">
                            <span id="spatialListHeading" class="text-xs font-black uppercase tracking-wider text-[#431407]">← Barcha mahsulotlar</span>
                            <span id="spatialListCount" class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[11px] font-black">0</span>
                        </div>
                        <div id="spatialSubFilterRow" class="flex items-center gap-1.5 overflow-x-auto spatial-scroll py-2.5 border-b border-[#EADCC5]/60"></div>
                        <div id="spatialLeftList" class="flex-1 overflow-y-auto spatial-scroll pr-1 pt-2.5 space-y-2"></div>
                    </aside>

                    <!-- 2-USTUN (MARKAZ): Chapda ma'lumotlar + O'ngda YIRIK 3D Rasm -->
                    <section id="spatialCenterStage" class="lg:col-span-6 spatial-glass rounded-3xl p-5 sm:p-7 flex flex-col justify-between min-h-[620px]"></section>

                    <!-- 3-USTUN (O'NG): Agronom maslahati, Kafolat va Yetkazib berish -->
                    <aside class="lg:col-span-3 flex flex-col gap-4">
                        <div class="spatial-glass rounded-3xl p-5 text-center space-y-3">
                            <span class="block text-[11px] font-bold text-slate-500">Mahsulot bo‘yicha istalgan savolingizni bering</span>
                            <div class="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-[#FF6400] to-[#D95500] text-white flex items-center justify-center text-3xl font-black shadow-lg border-2 border-white">
                                JK
                            </div>
                            <div>
                                <h4 class="text-base font-black text-[#431407]">Javlon Kamolov</h4>
                                <p class="text-xs font-bold text-[#FF6400]">Bosh Agronom • Bog‘bon Agromarket</p>
                            </div>
                            <div class="grid grid-cols-2 gap-2 pt-1">
                                <button type="button" onclick="if(typeof openScannerModal==='function') openScannerModal()" class="spring-btn py-2 px-3 rounded-full bg-[#FF6400] hover:bg-[#D95500] text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm">
                                    <i class="fa-solid fa-robot"></i> AI Agronom
                                </button>
                                <a href="tel:+998938898808" class="spring-btn py-2 px-3 rounded-full bg-[#431407] hover:bg-[#7C2D12] text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-phone text-[#FB923C]"></i> Qo‘ng‘iroq
                                </a>
                            </div>
                        </div>

                        <div class="spatial-glass-warm rounded-3xl p-4 flex items-center gap-3">
                            <div class="w-10 h-10 rounded-2xl bg-[#FF6400] text-white flex items-center justify-center shrink-0">
                                <i class="fa-solid fa-certificate"></i>
                            </div>
                            <div>
                                <p class="text-xs font-black text-[#431407]">Sertifikatlangan Agro-Mahsulot</p>
                                <p class="text-[11px] text-slate-600 font-semibold">Sifat va saqlash sharoiti kafolatlanadi</p>
                            </div>
                        </div>

                        <div class="spatial-glass rounded-3xl p-5 space-y-3 flex-1 flex flex-col justify-between">
                            <div class="space-y-3">
                                <span class="block text-xs font-black uppercase tracking-wider text-slate-500">Qanday xarid qilinadi?</span>
                                <a href="https://t.me/bogbon_agromarket" target="_blank" rel="noopener" class="flex items-center justify-between p-3 rounded-2xl bg-white/85 hover:bg-[#FFF3E6] border border-[#EADCC5] transition group">
                                    <div class="flex items-center gap-3">
                                        <i class="fa-solid fa-truck-fast text-[#FF6400] text-base"></i>
                                        <div>
                                            <p class="text-xs font-extrabold text-[#431407]">Yetkazib berish</p>
                                            <p class="text-[11px] text-slate-500 font-semibold">O‘zbekiston bo‘ylab tezkor jo‘natma</p>
                                        </div>
                                    </div>
                                    <i class="fa-solid fa-arrow-right text-xs text-slate-400 group-hover:text-[#FF6400]"></i>
                                </a>

                                <a href="#manzil-section" onclick="window.closeSpatialCatalogToHome(); setTimeout(() => { if(typeof scrollToBogbonMap==='function') scrollToBogbonMap(event); }, 150);" class="flex items-center justify-between p-3 rounded-2xl bg-white/85 hover:bg-[#FFF3E6] border border-[#EADCC5] transition group">
                                    <div class="flex items-center gap-3">
                                        <i class="fa-solid fa-store text-[#FF6400] text-base"></i>
                                        <div>
                                            <p class="text-xs font-extrabold text-[#431407]">Do‘kondan olib ketish</p>
                                            <p class="text-[11px] text-slate-500 font-semibold">Jomboy, Bogbon Agrokompleks</p>
                                        </div>
                                    </div>
                                    <i class="fa-solid fa-arrow-right text-xs text-slate-400 group-hover:text-[#FF6400]"></i>
                                </a>
                            </div>

                            <div id="spatialSimilarBox" class="pt-3 border-t border-[#EADCC5]/80"></div>
                        </div>
                    </aside>
                </div>
            </div>
        `;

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
        const home = document.getElementById('homeStageView');
        const stage = getOrCreateStage();

        setPanelVisibility(home, false);
        setPanelVisibility(stage, true);

        if (catKey && CAT_META[catKey]) spatialCurrentCat = catKey;
        if (productId !== undefined && productId !== null) spatialSelectedId = productId;

        renderSpatialCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    window.closeSpatialCatalogToHome = function () {
        const home = document.getElementById('homeStageView');
        const stage = document.getElementById('catalogStageView');

        setPanelVisibility(stage, false);
        setPanelVisibility(home, true);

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
                            class="spring-btn px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition ${active ? 'bg-[#FF6400] text-white shadow-md' : 'bg-white/85 hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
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
                                class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${active ? 'bg-[#431407] text-white' : 'bg-white/85 text-slate-700 hover:bg-[#FFF3E6]'}">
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
        if (listHeading) listHeading.textContent = `← ${CAT_META[spatialCurrentCat]?.label || 'Katalog'}`;
        if (listCount) listCount.textContent = `${filtered.length} ta`;

        if (!filtered.length) {
            const leftEl = document.getElementById('spatialLeftList');
            const centerEl = document.getElementById('spatialCenterStage');
            if (leftEl) {
                leftEl.innerHTML = `<p class="text-xs text-slate-500 font-bold py-8 text-center">Mahsulotlar yuklanmoqda yoki topilmadi...</p>`;
            }
            if (centerEl) {
                centerEl.innerHTML = `
                    <div class="m-auto text-center space-y-3 py-12">
                        <i class="fa-solid fa-box-open text-4xl text-[#FF6400]/60"></i>
                        <h3 class="text-base font-black text-[#431407]">Ushbu bo‘limda hozircha mos mahsulot topilmadi</h3>
                        <button type="button" onclick="window.setSpatialCategory('${spatialCurrentCat}')" class="spring-btn px-4 py-2 rounded-full bg-[#FF6400] text-white text-xs font-extrabold">Yangilash</button>
                    </div>
                `;
            }
            return;
        }

        let selectedItem = filtered.find(i => String(i.id) === String(spatialSelectedId)) || filtered[0];
        spatialSelectedId = selectedItem.id;

        // 1. CHAP USTUN RO'YXATI (Narxlari bilan)
        const leftList = document.getElementById('spatialLeftList');
        if (leftList) {
            leftList.innerHTML = filtered.map(item => {
                const isSel = String(item.id) === String(selectedItem.id);
                const img = pickField(item, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
                const pName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
                const numPrice = extractNumericPrice(item);
                const priceTxt = numPrice > 0 ? `${numPrice.toLocaleString('uz-UZ')} so‘m` : 'Kelishiladi';
                const subTxt = pickField(item, ['category', 'group', 'subcategory', 'weight', 'unit'], CAT_META[spatialCurrentCat]?.label || '');
                return `
                    <button type="button" onclick="window.selectSpatialProduct('${String(item.id).replace(/'/g, "\\'")}')"
                            class="spatial-list-item ${isSel ? 'is-selected' : ''}">
                        <img src="${img}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${pName}"
                             class="w-12 h-12 rounded-xl object-cover bg-white border border-[#EADCC5]/70 shrink-0">
                        <div class="min-w-0 flex-1">
                            <p class="text-xs font-black text-[#431407] truncate">${pName}</p>
                            <p class="text-[10px] font-semibold text-slate-500 truncate">${subTxt}</p>
                        </div>
                        <span class="text-[11px] font-extrabold text-[#FF6400] shrink-0">${priceTxt}</span>
                    </button>
                `;
            }).join('');
        }

        // 2. MARKAZIY OYNA: CHAPDA MA'LUMOTLAR, O'NGDA YIRIK 3D RASM
        const centerStage = document.getElementById('spatialCenterStage');
        if (!centerStage) return;

        const mainName = pickField(selectedItem, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
        const mainImg = pickField(selectedItem, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
        const mainNumPrice = extractNumericPrice(selectedItem);
        const mainPrice = mainNumPrice > 0
            ? `${mainNumPrice.toLocaleString('uz-UZ')} <span class="text-base font-bold text-slate-500">so‘m</span>`
            : `<span class="text-xl font-black text-[#FF6400]">Narxi kelishiladi</span>`;

        const desc = pickField(selectedItem, [
            'desc', 'description', 'description_uz', 'tavsif', 'info', 'info_uz', 'details', 'note'
        ], "Sertifikatlangan yuqori samarali agro-mahsulot. Ekin turiga mos qo‘llash me’yorini agronomdan aniqlashingiz mumkin.");

        const composition = pickField(selectedItem, [
            'composition', 'composition_uz', 'tarkibi', 'active_ingredient', 'formula', 'material', 'brand', 'origin'
        ], "Maxsus agro-formula");

        const usage = pickField(selectedItem, [
            'usage', 'usage_uz', 'norm', 'norma', 'dosage', 'application', 'qollash'
        ], "Ekin turi va fazasiga qarab belgilanadi");

        const unitLabel = pickField(selectedItem, [
            'weight', 'unit', 'unit_uz', 'birlik', 'package', 'qadoq', 'volume'
        ], "dona / qadoq");

        const skuCode = pickField(selectedItem, ['code', 'sku', 'artikul'], `BG-${String(selectedItem.id).slice(0, 6).toUpperCase()}`);

        centerStage.innerHTML = `
            <div class="spatial-stage-animate flex flex-col justify-between h-full gap-5">
                <!-- Yuqori sarlavha va narx -->
                <div class="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#EADCC5]/70">
                    <div class="space-y-1 max-w-md">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[10px] font-extrabold uppercase tracking-wider text-[#FF6400]">
                                ${pickField(selectedItem, ['category', 'group', 'subcategory'], CAT_META[spatialCurrentCat]?.label)}
                            </span>
                            <span class="px-2.5 py-1 rounded-full bg-white/80 border border-[#EADCC5] text-[10px] font-bold text-slate-500">
                                Kod: ${skuCode}
                            </span>
                        </div>
                        <h2 class="text-xl sm:text-2xl font-black text-[#431407] leading-snug">${mainName}</h2>
                    </div>
                    <div class="text-right">
                        <span class="block text-[10px] font-bold uppercase text-slate-400">Narxi (${unitLabel})</span>
                        <div class="text-2xl sm:text-3xl font-black text-[#431407]">${mainPrice}</div>
                    </div>
                </div>

                <!-- ASOSIY QISM: CHAPDA MA'LUMOTLAR + O'NGDA YIRIK 3D RASM -->
                <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-center my-auto">
                    <!-- Chap taraf (5 ustun): Mahsulot haqida ma'lumotlar -->
                    <div class="md:col-span-5 space-y-3">
                        <div class="p-3.5 rounded-2xl bg-white/90 border border-[#EADCC5] space-y-2.5 shadow-2xs">
                            <span class="block text-[10px] font-black uppercase tracking-wider text-[#FF6400]">Mahsulot haqida</span>
                            <p class="text-xs text-slate-700 leading-relaxed font-medium">${desc}</p>
                        </div>

                        <div class="space-y-2">
                            <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/80">
                                <span class="block text-[10px] font-extrabold uppercase text-[#FF6400]">Tarkibi / Brend</span>
                                <p class="text-xs font-bold text-[#431407] mt-0.5">${composition}</p>
                            </div>
                            <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/80">
                                <span class="block text-[10px] font-extrabold uppercase text-[#FF6400]">Qo‘llash me’yori</span>
                                <p class="text-xs font-bold text-[#431407] mt-0.5">${usage}</p>
                            </div>
                            <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/80 flex items-center justify-between">
                                <span class="text-[10px] font-extrabold uppercase text-[#FF6400]">O‘lchov birligi:</span>
                                <span class="text-xs font-black text-[#431407]">${unitLabel}</span>
                            </div>
                        </div>
                    </div>

                    <!-- O'ng taraf (7 ustun): YIRIK 3D MAHSULOT RASMI -->
                    <div class="md:col-span-7 spatial-3d-viewport flex flex-col items-center justify-center">
                        <div id="spatial3DCard" class="spatial-3d-card w-full h-[330px] sm:h-[380px] rounded-[30px] p-5 flex flex-col items-center justify-between">
                            <div id="spatial3DGlare" class="spatial-3d-glare"></div>

                            <div class="w-full flex items-center justify-between z-10">
                                <span class="px-2.5 py-1 rounded-full bg-white/90 border border-[#FDBA74] text-[10px] font-black text-[#FF6400] flex items-center gap-1 shadow-2xs">
                                    <i class="fa-solid fa-cube"></i> 3D Ko‘rinish
                                </span>
                                <button type="button" onclick="window.toggleSpatial3DView()"
                                        class="px-2.5 py-1 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-[10px] font-extrabold flex items-center gap-1 transition shadow-2xs">
                                    <i class="fa-solid fa-rotate"></i> Aylantirish
                                </button>
                            </div>

                            <img src="${mainImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${mainName}"
                                 class="max-h-[245px] sm:max-h-[285px] max-w-[90%] object-contain rounded-2xl spatial-3d-img">

                            <div class="spatial-3d-pedestal"></div>
                        </div>
                    </div>
                </div>

                <!-- Pastki boshqaruv: Miqdor (- 1 +), Savatga qo'shish va Eskizlar -->
                <div class="pt-3 border-t border-[#EADCC5]/80 flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="flex items-center bg-white rounded-full border border-[#EADCC5] px-2 py-1 shadow-2xs">
                            <button type="button" onclick="window.changeSpatialQty(-1)" class="w-8 h-8 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">−</button>
                            <span id="spatialQtyVal" class="px-3 text-sm font-black text-[#431407]">${spatialQty}</span>
                            <button type="button" onclick="window.changeSpatialQty(1)" class="w-8 h-8 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">+</button>
                        </div>

                        <button type="button" onclick="window.addSpatialSelectedToCart()"
                                class="spring-btn px-6 py-3 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-lg transition">
                            <i class="fa-solid fa-cart-plus text-[#FB923C]"></i>
                            <span>Savatga qo‘shish</span>
                        </button>
                    </div>

                    <div class="flex items-center gap-2">
                        ${filtered.slice(0, 4).map(thumb => {
                            const tImg = pickField(thumb, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
                            const activeThumb = String(thumb.id) === String(selectedItem.id);
                            return `
                                <button type="button" onclick="window.selectSpatialProduct('${String(thumb.id).replace(/'/g, "\\'")}')"
                                        class="w-11 h-11 rounded-xl overflow-hidden border-2 transition ${activeThumb ? 'border-[#FF6400] scale-105 shadow' : 'border-white/80 opacity-75 hover:opacity-100'}">
                                    <img src="${tImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover bg-white">
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;

        bind3DStageInteraction();

        // 3. O'ng ustun pastidagi o'xshash 2 ta mahsulot
        const similarBox = document.getElementById('spatialSimilarBox');
        if (similarBox) {
            const others = filtered.filter(i => String(i.id) !== String(selectedItem.id)).slice(0, 2);
            similarBox.innerHTML = others.length ? `
                <span class="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Sizga ham mos kelishi mumkin</span>
                <div class="grid grid-cols-2 gap-2">
                    ${others.map(o => {
                        const oImg = pickField(o, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
                        const oName = pickField(o, ['name', 'name_uz', 'title'], 'Mahsulot');
                        return `
                            <button type="button" onclick="window.selectSpatialProduct('${String(o.id).replace(/'/g, "\\'")}')"
                                    class="p-2.5 rounded-2xl bg-white/85 hover:bg-[#FFF3E6] border border-[#EADCC5] text-center transition">
                                <img src="${oImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" class="w-12 h-12 mx-auto rounded-xl object-cover mb-1.5">
                                <p class="text-[11px] font-extrabold text-[#431407] truncate">${oName}</p>
                            </button>
                        `;
                    }).join('')}
                </div>
            ` : '';
        }
    }

    window.setSpatialCategory = function (catKey) {
        spatialCurrentCat = catKey;
        spatialSubCategory = 'all';
        spatialSelectedId = null;
        spatialQty = 1;
        renderSpatialCatalog();
    };

    window.setSpatialSubCategory = function (grp) {
        spatialSubCategory = grp;
        spatialSelectedId = null;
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

    // catalog.js Supabase'dan ma'lumot yuklaganda avtomatik chaqiriladi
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
        if (!homeEl) return;

        const buttons = Array.from(homeEl.querySelectorAll('button, a'));

        // AI Agronom tugmasi yoniga bitta shaffof Katalog tugmasini qo'shish
        if (!document.getElementById('heroGlassCatalogBtn')) {
            const aiBtn = buttons.find(b => /ai\s*agronom/i.test(b.textContent || ''));
            if (aiBtn && aiBtn.parentElement) {
                aiBtn.style.fontSize = '15px';
                aiBtn.style.padding = '13px 24px';

                const catBtn = document.createElement('button');
                catBtn.type = 'button';
                catBtn.id = 'heroGlassCatalogBtn';
                catBtn.className = 'hero-glass-catalog-btn';
                catBtn.innerHTML = `<i class="fa-solid fa-layer-group text-[#FB923C]"></i> <span>Katalog</span>`;
                catBtn.onclick = function () {
                    openSpatialView('fertilizers', null);
                };
                aiBtn.parentElement.insertBefore(catBtn, aiBtn.nextSibling);
            }
        }

        // Pastdagi alohida kategoriya tugmalari qatorini yashirish
        const catBtns = buttons.filter(b => /mineral\s*o['‘]g['‘]it|himoya\s*vosita|elita\s*urug/i.test(b.textContent || ''));
        if (catBtns.length >= 2 && catBtns[0].parentElement) {
            catBtns[0].parentElement.style.display = 'none';
        }
    }
function injectHeroGlassCatalogButton() {
        const homeEl = document.getElementById('homeStageView');
        if (!homeEl) return;

        // 1. Pastdagi 6 talik kategoriya kartochkalarini topib yashirish
        const oldCards = Array.from(homeEl.querySelectorAll('button, a, div[onclick]')).filter(el => {
            if (el.closest('#heroCatalogDropdownWrap')) return false;
            const txt = (el.textContent || '').trim();
            return /Mineral o‘g‘itlar\s*→|Himoya vositalari\s*→|Elita urug‘lar\s*→|Tizimlar & Kalkulyator|Gullar & Ko‘chatlar|Jihoz va asboblar/i.test(txt);
        });

        if (oldCards.length >= 2) {
            const cardsContainer = oldCards[0].closest('.grid') || oldCards[0].parentElement;
            if (cardsContainer && cardsContainer.id !== 'homeStageView') {
                cardsContainer.style.setProperty('display', 'none', 'important');
            }
        }

        // 2. O'rta qismdagi AI Agronom tugmasini topib, yoniga shaffof Katalog tugmasini joylash
        if (document.getElementById('heroCatalogDropdownWrap')) return;

        const heroBtns = Array.from(homeEl.querySelectorAll('button, a')).filter(el => !el.closest('#mainHeader'));
        const aiBtn = heroBtns.find(b => /ai\s*agronom|ии\s*агроном/i.test((b.textContent || '').trim()));

        if (aiBtn && aiBtn.parentElement) {
            const btnRow = aiBtn.parentElement;
            btnRow.style.flexWrap = 'wrap';
            btnRow.style.overflow = 'visible';

            // Ota konteynerlarda menyu kesilib qolmasligi uchun
            let p = btnRow.parentElement;
            for (let i = 0; i < 4 && p && p !== homeEl; i++) {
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

            document.addEventListener('click', (e) => {
                if (!wrap.contains(e.target)) {
                    popover.classList.add('hidden');
                    toggleBtn.classList.remove('is-open');
                }
            });
        }
    }

    function injectHeroGlassCatalogButton() {
        const homeEl = document.getElementById('homeStageView');
        if (!homeEl) return;

        // 1. Pastdagi 6 talik kategoriya kartochkalarini doim yashirib turish
        const oldCards = Array.from(homeEl.querySelectorAll('button, a, div[onclick]')).filter(el => {
            if (el.closest('#heroCatalogDropdownWrap')) return false;
            const txt = (el.textContent || '').trim();
            return /Mineral o‘g‘itlar\s*→|Himoya vositalari\s*→|Elita urug‘lar\s*→|Tizimlar & Kalkulyator|Gullar & Ko‘chatlar|Jihoz va asboblar/i.test(txt);
        });

        if (oldCards.length >= 2) {
            const cardsContainer = oldCards[0].closest('.grid') || oldCards[0].parentElement;
            if (cardsContainer && cardsContainer.id !== 'homeStageView') {
                cardsContainer.style.setProperty('display', 'none', 'important');
            }
        }

        // 2. Hozir ko'rinib turgan slayddagi AI Agronom tugmasini topish
        const heroBtns = Array.from(homeEl.querySelectorAll('button, a')).filter(el => {
            if (el.closest('#mainHeader') || el.closest('#heroCatalogDropdownWrap')) return false;
            return /ai\s*agronom|ии\s*агроном/i.test((el.textContent || '').trim());
        });

        const aiBtn = heroBtns.find(b => b.offsetParent !== null) || heroBtns[0];
        if (!aiBtn || !aiBtn.parentElement) return;

        // Agar bu slaydda allaqachon Katalog tugmasi turgan bo'lsa, qayta yaratmaymiz
        if (aiBtn.parentElement.querySelector('#heroCatalogDropdownWrap')) return;

        // Boshqa slaydda qolib ketgan eski tugma bo'lsa olib tashlaymiz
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

    // Tashqariga bosilganda Katalog menyusini yopish (1 marta ulanadi)
    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('heroCatalogDropdownWrap');
        const popover = document.getElementById('heroCatalogPopover');
        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        if (wrap && popover && !wrap.contains(e.target)) {
            popover.classList.add('hidden');
            if (toggleBtn) toggleBtn.classList.remove('is-open');
        }
    });

    // Slayder har safar slayd almashtirganda Katalog tugmasini darhol qayta ulash
    let heroObserverStarted = false;
    function startHeroCatalogObserver() {
        if (heroObserverStarted) return;
        const homeEl = document.getElementById('homeStageView');
        if (!homeEl) return;
        heroObserverStarted = true;

        const observer = new MutationObserver(() => {
            injectHeroGlassCatalogButton();
        });
        observer.observe(homeEl, { childList: true, subtree: true });
    }

    function hookAllCatalogEntryPoints() {
        syncVisibleStageState();
        ensureSupabaseProductsLoaded();
        injectHeroGlassCatalogButton();
        startHeroCatalogObserver();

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
