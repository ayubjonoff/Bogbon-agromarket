// Bog'bon Agromarket — Xavfsiz 3D Spatial Glassmorphism Katalog (js/spatial-catalog.js)
(function () {
    let spatialCurrentCat = 'fertilizers';
    let spatialSearchQuery = '';
    let spatialSubCategory = 'all';
    let spatialSelectedId = null;
    let spatialQty = 1;
    let spatialAutoSpin = false;

    const CAT_META = {
        fertilizers: { label: "Mineral o‘g‘itlar", icon: "fa-cubes-stacked" },
        chem:        { label: "Himoya vositalari", icon: "fa-shield-virus" },
        seeds:       { label: "Elita urug‘lar", icon: "fa-wheat-awn" },
        irrigation:  { label: "Sug‘orish", icon: "fa-droplet" },
        flowers:     { label: "Bog‘bon gullari", icon: "fa-spa" },
        agrogoods:   { label: "Q/X tovarlari", icon: "fa-tractor" }
    };

    const FALLBACK_IMG = "https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=600";

    function normalizeCatKey(raw) {
        const s = String(raw || '').toLowerCase();
        if (s.includes('fert') || s.includes('o‘g‘it') || s.includes('ugit')) return 'fertilizers';
        if (s.includes('chem') || s.includes('himoya') || s.includes('fung') || s.includes('insek')) return 'chem';
        if (s.includes('seed') || s.includes('urug')) return 'seeds';
        if (s.includes('irr') || s.includes('sug') || s.includes('tomchi')) return 'irrigation';
        if (s.includes('flow') || s.includes('gul')) return 'flowers';
        if (s.includes('agro') || s.includes('jihoz') || s.includes('tovar')) return 'agrogoods';
        return CAT_META[s] ? s : null;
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
            const unified = window.allProducts || window.catalogProducts || window.productsData || [];
            items = unified.filter(p => normalizeCatKey(p.category || p.section || p.type) === catKey);
        }
        return items;
    }

    function findProductByIdOrName(idOrName) {
        const key = String(idOrName || '').trim();
        for (const catKey of Object.keys(CAT_META)) {
            const list = getAllItemsByCategory(catKey);
            const found = list.find(i => String(i.id) === key || String(i.name) === key);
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
            const rotateY = ((x / rect.width) - 0.5) * 34;
            const rotateX = (0.5 - (y / rect.height)) * 28;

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

    // Mavjud katalog konteynerini topish yoki asosiy kontent ichiga joylashtirish
    function ensureSpatialContainer() {
        let host = document.getElementById('spatialCatalogHost');
        if (host) return host;

        host = document.createElement('section');
        host.id = 'spatialCatalogHost';
        host.className = 'hidden pt-24 pb-12 px-3 sm:px-6';

        // Header dan keyin yoki footer dan oldin joylashtiramiz (hech narsani o'chirmasdan)
        const footer = document.querySelector('footer');
        if (footer && footer.parentNode) {
            footer.parentNode.insertBefore(host, footer);
        } else {
            document.body.appendChild(host);
        }
        return host;
    }

    function buildSpatialShell() {
        const host = ensureSpatialContainer();
        if (document.getElementById('spatialCenterStage')) return;

        host.innerHTML = `
            <div class="max-w-[1440px] mx-auto space-y-4">
                <!-- Yuqori suzuvchi kategoriya va qidiruv paneli -->
                <div class="spatial-glass rounded-3xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-2 flex-wrap">
                        <button type="button" onclick="window.closeSpatialCatalog()" class="spring-btn px-3.5 py-2 rounded-full bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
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
                    <aside class="lg:col-span-3 spatial-glass rounded-3xl p-4 flex flex-col max-h-[820px]">
                        <div class="flex items-center justify-between pb-3 border-b border-[#EADCC5]/80">
                            <span id="spatialListHeading" class="text-xs font-black uppercase tracking-wider text-[#431407]">← Barcha mahsulotlar</span>
                            <span id="spatialListCount" class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[11px] font-black">0</span>
                        </div>
                        <div id="spatialSubFilterRow" class="flex items-center gap-1.5 overflow-x-auto spatial-scroll py-2.5 border-b border-[#EADCC5]/60"></div>
                        <div id="spatialLeftList" class="flex-1 overflow-y-auto spatial-scroll pr-1 pt-2.5 space-y-2"></div>
                    </aside>

                    <section id="spatialCenterStage" class="lg:col-span-6 spatial-glass rounded-3xl p-5 sm:p-7 flex flex-col justify-between min-h-[620px]"></section>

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

                                <a href="#manzil-section" onclick="window.closeSpatialCatalog(); setTimeout(() => { if(typeof scrollToBogbonMap==='function') scrollToBogbonMap(event); }, 150);" class="flex items-center justify-between p-3 rounded-2xl bg-white/85 hover:bg-[#FFF3E6] border border-[#EADCC5] transition group">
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

    // Asosiy sahifani tiklash (agar yashirilgan bo'lsa ham ochib beradi)
    function restoreHomeElements() {
        const home = document.getElementById('homeStageView');
        if (home) {
            home.classList.remove('hidden');
            home.style.removeProperty('display');
        }
    }

    window.openSpatialCatalog = function (catKey, productId) {
        const host = ensureSpatialContainer();
        const home = document.getElementById('homeStageView');
        const oldCat = document.getElementById('catalogStageView');

        if (home) home.classList.add('hidden');
        if (oldCat) oldCat.classList.add('hidden');

        host.classList.remove('hidden');
        host.style.display = 'block';

        if (catKey && CAT_META[catKey]) spatialCurrentCat = catKey;
        if (productId !== undefined && productId !== null) spatialSelectedId = productId;

        renderSpatialCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.closeSpatialCatalog = function () {
        const host = document.getElementById('spatialCatalogHost');
        const oldCat = document.getElementById('catalogStageView');
        if (host) {
            host.classList.add('hidden');
            host.style.display = 'none';
        }
        if (oldCat) {
            oldCat.classList.add('hidden');
        }
        restoreHomeElements();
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

        const subGroups = ['all', ...new Set(rawItems.map(i => i.group || i.subcategory || i.category_uz).filter(Boolean))];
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
            const grp = item.group || item.subcategory || item.category_uz || '';
            const matchGrp = spatialSubCategory === 'all' || grp === spatialSubCategory;
            const text = `${item.name || ''} ${item.description || ''} ${item.composition || ''} ${item.usage || ''} ${grp}`.toLowerCase();
            const matchQuery = !spatialSearchQuery || text.includes(spatialSearchQuery);
            return matchGrp && matchQuery;
        });

        document.getElementById('spatialListHeading').textContent = `← ${CAT_META[spatialCurrentCat]?.label || 'Katalog'}`;
        document.getElementById('spatialListCount').textContent = `${filtered.length} ta`;

        if (!filtered.length) {
            document.getElementById('spatialLeftList').innerHTML = `<p class="text-xs text-slate-500 font-bold py-8 text-center">Mahsulotlar yuklanmoqda yoki topilmadi...</p>`;
            document.getElementById('spatialCenterStage').innerHTML = `
                <div class="m-auto text-center space-y-3 py-12">
                    <i class="fa-solid fa-box-open text-4xl text-[#FF6400]/60"></i>
                    <h3 class="text-base font-black text-[#431407]">Ushbu bo‘limda hozircha mos mahsulot topilmadi</h3>
                    <button type="button" onclick="window.setSpatialCategory('${spatialCurrentCat}')" class="spring-btn px-4 py-2 rounded-full bg-[#FF6400] text-white text-xs font-extrabold">Yangilash</button>
                </div>
            `;
            return;
        }

        let selectedItem = filtered.find(i => String(i.id) === String(spatialSelectedId)) || filtered[0];
        spatialSelectedId = selectedItem.id;

        const leftList = document.getElementById('spatialLeftList');
        leftList.innerHTML = filtered.map(item => {
            const isSel = String(item.id) === String(selectedItem.id);
            const img = item.image || item.img || item.image_url || FALLBACK_IMG;
            const priceTxt = Number(item.price) > 0 ? `${Number(item.price).toLocaleString('uz-UZ')} so‘m` : 'Kelishiladi';
            const subTxt = item.group || item.unit || CAT_META[spatialCurrentCat]?.label || '';
            return `
                <button type="button" onclick="window.selectSpatialProduct('${String(item.id).replace(/'/g, "\\'")}')"
                        class="spatial-list-item ${isSel ? 'is-selected' : ''}">
                    <img src="${img}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${item.name}"
                         class="w-12 h-12 rounded-xl object-cover bg-white border border-[#EADCC5]/70 shrink-0">
                    <div class="min-w-0 flex-1">
                        <p class="text-xs font-black text-[#431407] truncate">${item.name}</p>
                        <p class="text-[10px] font-semibold text-slate-500 truncate">${subTxt}</p>
                    </div>
                    <span class="text-[11px] font-extrabold text-[#FF6400] shrink-0">${priceTxt}</span>
                </button>
            `;
        }).join('');

        const centerStage = document.getElementById('spatialCenterStage');
        const mainImg = selectedItem.image || selectedItem.img || selectedItem.image_url || FALLBACK_IMG;
        const mainPrice = Number(selectedItem.price) > 0
            ? `${Number(selectedItem.price).toLocaleString('uz-UZ')} <span class="text-sm font-bold text-slate-500">so‘m</span>`
            : `<span class="text-xl font-black text-[#FF6400]">Narxi kelishiladi</span>`;
        const desc = selectedItem.description || selectedItem.info || "Sertifikatlangan yuqori samarali agro-mahsulot. Ekin turiga mos qo‘llash me’yorini agronomdan aniqlashingiz mumkin.";
        const composition = selectedItem.composition || selectedItem.active_ingredient || selectedItem.formula || "Maxsus agro-formula";
        const usage = selectedItem.usage || selectedItem.norm || selectedItem.dosage || "Ekin turi va fazasiga qarab belgilanadi";
        const unitLabel = selectedItem.unit || "dona / qadoq";
        const skuCode = selectedItem.code || selectedItem.sku || `BG-${String(selectedItem.id).slice(0, 6).toUpperCase()}`;

        centerStage.innerHTML = `
            <div class="spatial-stage-animate flex flex-col justify-between h-full gap-5">
                <div class="flex flex-wrap items-start justify-between gap-3">
                    <div class="space-y-1 max-w-md">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[10px] font-extrabold uppercase tracking-wider text-[#FF6400]">
                                ${selectedItem.group || CAT_META[spatialCurrentCat]?.label}
                            </span>
                            <span class="px-2.5 py-1 rounded-full bg-white/80 border border-[#EADCC5] text-[10px] font-bold text-slate-500">
                                Kod: ${skuCode}
                            </span>
                        </div>
                        <h2 class="text-2xl sm:text-3xl font-black text-[#431407] leading-tight">${selectedItem.name}</h2>
                    </div>
                    <div class="text-right">
                        <span class="block text-[10px] font-bold uppercase text-slate-400">Narxi (${unitLabel})</span>
                        <div class="text-2xl sm:text-3xl font-black text-[#431407]">${mainPrice}</div>
                    </div>
                </div>

                <!-- 3D INTERAKTIV MAHSULOT SAHNASI -->
                <div class="spatial-3d-viewport flex flex-col items-center justify-center py-2">
                    <div id="spatial3DCard" class="spatial-3d-card w-full max-w-[360px] h-[250px] sm:h-[275px] rounded-[28px] p-5 flex flex-col items-center justify-between">
                        <div id="spatial3DGlare" class="spatial-3d-glare"></div>

                        <div class="w-full flex items-center justify-between z-10">
                            <span class="px-2.5 py-1 rounded-full bg-white/90 border border-[#FDBA74] text-[10px] font-black text-[#FF6400] flex items-center gap-1 shadow-xs">
                                <i class="fa-solid fa-cube"></i> 3D Ko‘rinish
                            </span>
                            <button type="button" onclick="window.toggleSpatial3DView()"
                                    class="px-2.5 py-1 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-[10px] font-extrabold flex items-center gap-1 transition shadow-xs">
                                <i class="fa-solid fa-rotate"></i> Aylantirish
                            </button>
                        </div>

                        <img src="${mainImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${selectedItem.name}"
                             class="max-h-[168px] sm:max-h-[185px] max-w-[82%] object-contain rounded-2xl spatial-3d-img">

                        <div class="spatial-3d-pedestal"></div>
                    </div>
                </div>

                <!-- MAHSULOTNING TO'LIQ MA'LUMOTLARI -->
                <div class="rounded-2xl bg-white/85 border border-[#EADCC5] p-4 space-y-3 shadow-xs">
                    <p class="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">${desc}</p>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#EADCC5]/70">
                        <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/80">
                            <span class="block text-[10px] font-extrabold uppercase text-[#FF6400]">Tarkibi / Xususiyati</span>
                            <p class="text-xs font-bold text-[#431407] mt-0.5 line-clamp-2">${composition}</p>
                        </div>
                        <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/80">
                            <span class="block text-[10px] font-extrabold uppercase text-[#FF6400]">Qo‘llash me’yori</span>
                            <p class="text-xs font-bold text-[#431407] mt-0.5 line-clamp-2">${usage}</p>
                        </div>
                        <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5]/80">
                            <span class="block text-[10px] font-extrabold uppercase text-[#FF6400]">Qadoq / Birlik</span>
                            <p class="text-xs font-bold text-[#431407] mt-0.5">${unitLabel}</p>
                        </div>
                    </div>
                </div>

                <div class="pt-3 border-t border-[#EADCC5]/80 flex flex-wrap items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="flex items-center bg-white rounded-full border border-[#EADCC5] px-2 py-1 shadow-xs">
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
                            const tImg = thumb.image || thumb.img || thumb.image_url || FALLBACK_IMG;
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

        const similarBox = document.getElementById('spatialSimilarBox');
        if (similarBox) {
            const others = filtered.filter(i => String(i.id) !== String(selectedItem.id)).slice(0, 2);
            similarBox.innerHTML = others.length ? `
                <span class="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Sizga ham mos kelishi mumkin</span>
                <div class="grid grid-cols-2 gap-2">
                    ${others.map(o => {
                        const oImg = o.image || o.img || o.image_url || FALLBACK_IMG;
                        return `
                            <button type="button" onclick="window.selectSpatialProduct('${String(o.id).replace(/'/g, "\\'")}')"
                                    class="p-2.5 rounded-2xl bg-white/85 hover:bg-[#FFF3E6] border border-[#EADCC5] text-center transition">
                                <img src="${oImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" class="w-12 h-12 mx-auto rounded-xl object-cover mb-1.5">
                                <p class="text-[11px] font-extrabold text-[#431407] truncate">${o.name}</p>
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

        for (let n = 0; n < spatialQty; n++) {
            if (typeof window.addToCart === 'function') {
                window.addToCart(item.id);
            } else if (Array.isArray(window.cart)) {
                const ex = window.cart.find(c => String(c.id) === String(item.id));
                if (ex) ex.qty = (ex.qty || 1) + 1;
                else window.cart.push({ id: item.id, name: item.name, price: Number(item.price) || 0, qty: 1, unit: item.unit || 'dona' });
                if (typeof window.saveCart === 'function') window.saveCart();
                if (typeof window.updateCartBadge === 'function') window.updateCartBadge();
            }
        }
        if (typeof window.showToast === 'function') {
            window.showToast(`"${item.name}" (${spatialQty} ta) savatga qo‘shildi`);
        }
    };

    function hookAllCatalogEntryPoints() {
        // Sahifa yuklanganda asosiy kontent yashirinib qolmasligini ta'minlash
        const host = document.getElementById('spatialCatalogHost');
        if (!host || host.classList.contains('hidden')) {
            restoreHomeElements();
        }

        const origSwitchMain = window.switchMainView;
        window.switchMainView = function (view) {
            if (view === 'home') {
                window.closeSpatialCatalog();
                if (typeof origSwitchMain === 'function') origSwitchMain('home');
                return;
            }
            const cat = normalizeCatKey(view) || 'fertilizers';
            window.openSpatialCatalog(cat, null);
        };

        const origSwitchTab = window.switchCatalogTab;
        window.switchCatalogTab = function (tab) {
            const cat = normalizeCatKey(tab) || 'fertilizers';
            window.openSpatialCatalog(cat, null);
        };

        ['openProductModal', 'showProductModal', 'openProductDetail', 'viewProductDetails'].forEach(fnName => {
            window[fnName] = function (idOrObj) {
                const searchKey = (idOrObj && typeof idOrObj === 'object') ? (idOrObj.id || idOrObj.name) : idOrObj;
                const found = findProductByIdOrName(searchKey);
                if (found) {
                    window.openSpatialCatalog(found.catKey, found.item.id);
                } else {
                    window.openSpatialCatalog(spatialCurrentCat, null);
                }
            };
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', hookAllCatalogEntryPoints);
    } else {
        hookAllCatalogEntryPoints();
    }
    window.addEventListener('load', hookAllCatalogEntryPoints);
})();
