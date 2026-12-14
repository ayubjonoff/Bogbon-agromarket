// Bog'bon Agromarket — 50/50 Split Katalog (Desktop + Mobil Modal Oyna & Ichki Skrol — js/spatial-catalog.js)
(function () {
    let spatialCurrentCat = 'fertilizers';
    let spatialSearchQuery = '';
    let spatialSubCategory = 'all';
    let spatialSelectedId = null;
    let spatialQty = 1;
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
        return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
    }

    function isCatalogStageVisible() {
        const stage = document.getElementById('catalogStageView');
        return Boolean(stage && !stage.classList.contains('hidden') && stage.style.display !== 'none');
    }

    function syncQuickCategoryCards() {
        const quickGrid = document.getElementById('quickCategoryCards');
        if (!quickGrid) return;
        if (isMobileView()) {
            quickGrid.style.setProperty('display', 'grid', 'important');
        } else {
            quickGrid.style.removeProperty('display');
        }
    }

    function hideHeroTopBadge() {
        const home = document.getElementById('homeStageView');
        if (!home) return;

        home.querySelectorAll('span, div, p').forEach(el => {
            if (el.closest('button') || el.closest('a') || el.closest('h1') || el.closest('h2')) return;
            const txt = (el.textContent || '').trim();
            const cls = typeof el.className === 'string' ? el.className : '';
            const isSmallBadge =
                (cls.includes('rounded-full') && (cls.includes('bg-amber') || cls.includes('bg-orange') || cls.includes('bg-[#') || cls.includes('uppercase') || el.querySelector('i.fa-leaf'))) ||
                (cls.includes('uppercase') && txt.length > 0 && txt.length < 80 && !el.querySelector('h1, h2, button, a'));

            if (isSmallBadge) {
                el.style.setProperty('display', 'none', 'important');
            }
        });
    }

    function applyAdaptiveCatalogStyles() {
        let styleEl = document.getElementById('mobileOnlyCatalogStyle');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'mobileOnlyCatalogStyle';
            document.head.appendChild(styleEl);
        }

        styleEl.textContent = `
            #homeStageView .inline-flex.items-center.rounded-full,
            #homeStageView span.rounded-full.uppercase,
            #homeStageView div.rounded-full.uppercase {
                display: none !important;
            }

            .hero-catalog-dropdown-wrap {
                position: relative;
                display: inline-flex;
                align-items: center;
                z-index: 40;
            }
            .hero-glass-catalog-btn {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 12px 22px;
                border-radius: 9999px;
                background: rgba(255, 255, 255, 0.16);
                backdrop-filter: blur(14px);
                -webkit-backdrop-filter: blur(14px);
                border: 1px solid rgba(255, 255, 255, 0.35);
                color: #ffffff;
                font-size: 14px;
                font-weight: 800;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
                transition: all 0.2s ease;
                cursor: pointer;
            }
            .hero-glass-catalog-btn:hover,
            .hero-glass-catalog-btn.is-open {
                background: #FF6400;
                border-color: #FDBA74;
                transform: translateY(-1px);
            }
            .hero-catalog-popover {
                position: absolute;
                top: calc(100% + 10px);
                left: 0;
                width: 280px;
                background: rgba(255, 255, 255, 0.98);
                backdrop-filter: blur(16px);
                border: 1px solid #EADCC5;
                border-radius: 20px;
                padding: 8px;
                box-shadow: 0 20px 50px rgba(67, 20, 7, 0.25);
                z-index: 9999;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .hero-catalog-popover.hidden {
                display: none !important;
            }

            #spatialRightGrid {
                max-height: 515px;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding-right: 4px;
                align-content: start;
            }
            #spatialRightGrid::-webkit-scrollbar {
                width: 6px;
            }
            #spatialRightGrid::-webkit-scrollbar-track {
                background: rgba(234, 220, 197, 0.35);
                border-radius: 9999px;
            }
            #spatialRightGrid::-webkit-scrollbar-thumb {
                background: rgba(255, 100, 0, 0.45);
                border-radius: 9999px;
            }
            #spatialRightGrid::-webkit-scrollbar-thumb:hover {
                background: rgba(255, 100, 0, 0.75);
            }

            #headerMobileCatalogWrap,
            #mobileStageCatDropdownWrap,
            #mobileCatBackdrop,
            #mobileProductModalBackdrop,
            #mobileProductModal {
                display: none;
            }

            @media (max-width: 768px) {
                #heroCatalogDropdownWrap,
                .hero-catalog-dropdown-wrap,
                #heroGlassCatalogBtn,
                #spatialLeftDetailStage {
                    display: none !important;
                }

                #homeStageView h1 {
                    font-size: 22px !important;
                    line-height: 1.2 !important;
                }
                #homeStageView h2 {
                    font-size: 18px !important;
                    line-height: 1.25 !important;
                }
                #homeStageView p {
                    font-size: 12.5px !important;
                    line-height: 1.45 !important;
                }
                #homeStageView a.spring-btn,
                #homeStageView button.spring-btn {
                    padding: 8px 14px !important;
                    font-size: 12px !important;
                }

                #quickCategoryCards {
                    display: grid !important;
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                    gap: 8px !important;
                    padding-left: 10px !important;
                    padding-right: 10px !important;
                    margin-top: 10px !important;
                }
                #quickCategoryCards > a,
                #quickCategoryCards > button,
                #quickCategoryCards > div {
                    padding: 8px 6px !important;
                    border-radius: 14px !important;
                    min-height: auto !important;
                    gap: 4px !important;
                    display: flex !important;
                    flex-direction: column !important;
                    align-items: center !important;
                    justify-content: center !important;
                    text-align: center !important;
                }
                #quickCategoryCards > a > div:first-child,
                #quickCategoryCards > button > div:first-child,
                #quickCategoryCards > div > div:first-child {
                    width: 30px !important;
                    height: 30px !important;
                    border-radius: 10px !important;
                    font-size: 13px !important;
                }
                #quickCategoryCards span,
                #quickCategoryCards p {
                    font-size: 10.5px !important;
                    line-height: 1.2 !important;
                }

                #mainHeader {
                    top: 6px !important;
                    padding-left: 8px !important;
                    padding-right: 8px !important;
                }
                #mainHeader > div {
                    border-radius: 9999px !important;
                    padding: 5px 8px !important;
                }
                #mainHeader > div > div {
                    flex-wrap: nowrap !important;
                    gap: 4px !important;
                    align-items: center !important;
                }

                #mainHeader a[onclick*="switchMainView('home')"] {
                    padding: 2px 6px 2px 2px !important;
                    gap: 5px !important;
                }
                #mainHeader a[onclick*="switchMainView('home')"] > div:first-child {
                    width: 26px !important;
                    height: 26px !important;
                }
                #mainHeader a[onclick*="switchMainView('home')"] span.block.text-xs {
                    font-size: 10px !important;
                    line-height: 1.05 !important;
                }
                #mainHeader a[onclick*="switchMainView('home')"] span.block.text-\\[8px\\] {
                    display: none !important;
                }

                #mainHeader > div > div > div:last-child {
                    flex-wrap: nowrap !important;
                    gap: 4px !important;
                    overflow-x: auto !important;
                    scrollbar-width: none !important;
                }
                #mainHeader > div > div > div:last-child::-webkit-scrollbar {
                    display: none !important;
                }

                #mainHeader button[onclick*="openCalcModal"],
                #mainHeader > div > div > div:last-child > div.flex.items-center.bg-white\\/80 {
                    display: none !important;
                }

                #mainHeader button[onclick*="openScannerModal"],
                #headerMobileCatalogBtn,
                #mainHeader button[onclick*="openCartModal"],
                #mainHeader button[aria-label="Menyu"] {
                    height: 26px !important;
                    padding: 0 7px !important;
                    font-size: 10px !important;
                    border-radius: 9999px !important;
                    white-space: nowrap !important;
                    flex-shrink: 0 !important;
                }
                #mainHeader button[aria-label="Menyu"] {
                    width: 26px !important;
                    padding: 0 !important;
                }
                #cartCountBadge {
                    font-size: 9px !important;
                    padding: 1px 4px !important;
                }

                #headerMobileCatalogWrap {
                    display: inline-flex !important;
                    align-items: center;
                    position: relative !important;
                    flex-shrink: 0 !important;
                }
                #headerMobileCatalogBtn {
                    display: inline-flex !important;
                    align-items: center;
                    justify-content: center;
                    gap: 4px;
                    background: linear-gradient(135deg, #FF6400, #FB923C);
                    color: #ffffff;
                    font-weight: 800;
                    box-shadow: 0 2px 8px rgba(255, 100, 0, 0.25);
                    border: 1px solid rgba(255, 255, 255, 0.45);
                }

                #mainHeader.mobile-catalog-header-hidden {
                    display: none !important;
                }

                #spatialCatPills {
                    display: none !important;
                }
                #mobileStageCatDropdownWrap {
                    display: inline-flex !important;
                    position: relative !important;
                    flex-shrink: 0 !important;
                }
                #mobileStageCatToggleBtn {
                    height: 28px !important;
                    padding: 0 9px !important;
                    font-size: 10.5px !important;
                    border-radius: 9999px !important;
                }

                #catalogStageView {
                    padding-top: 8px !important;
                    padding-bottom: 84px !important;
                }
                #spatialTopToolbar {
                    padding: 6px 8px !important;
                    gap: 6px !important;
                    border-radius: 16px !important;
                }
                #spatialTopToolbar button[onclick*="closeSpatialCatalogToHome"] {
                    height: 28px !important;
                    padding: 0 9px !important;
                    font-size: 10.5px !important;
                }
                #spatialSearchInput {
                    padding-top: 5px !important;
                    padding-bottom: 5px !important;
                    font-size: 11.5px !important;
                }

                #mobileCatBackdrop {
                    display: block !important;
                    position: fixed !important;
                    inset: 0 !important;
                    background: rgba(15, 23, 42, 0.45) !important;
                    z-index: 2147483640 !important;
                    opacity: 0;
                    pointer-events: none;
                    transition: opacity 0.18s ease;
                }
                #mobileCatBackdrop.is-open {
                    opacity: 1 !important;
                    pointer-events: auto !important;
                }

                .mobile-floating-cat-menu {
                    display: block !important;
                    position: fixed !important;
                    left: 50% !important;
                    top: 50% !important;
                    right: auto !important;
                    bottom: auto !important;
                    transform: translate(-50%, -46%) scale(0.96) !important;
                    opacity: 0;
                    pointer-events: none;
                    width: min(90vw, 340px) !important;
                    max-height: 76vh !important;
                    overflow-y: auto !important;
                    background: #ffffff !important;
                    border: 1px solid #EADCC5 !important;
                    border-radius: 22px !important;
                    padding: 10px !important;
                    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35) !important;
                    z-index: 2147483647 !important;
                    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
                }
                .mobile-floating-cat-menu.is-visible-smooth {
                    transform: translate(-50%, -50%) scale(1) !important;
                    opacity: 1 !important;
                    pointer-events: auto !important;
                }

                #mobileProductModalBackdrop {
                    display: block !important;
                    position: fixed !important;
                    inset: 0 !important;
                    background: rgba(15, 23, 42, 0.55) !important;
                    z-index: 2147483642 !important;
                    opacity: 0;
                    pointer-events: none;
                    transition: opacity 0.2s ease;
                }
                #mobileProductModalBackdrop.is-open {
                    opacity: 1 !important;
                    pointer-events: auto !important;
                }
                #mobileProductModal {
                    display: block !important;
                    position: fixed !important;
                    left: 50% !important;
                    top: 50% !important;
                    transform: translate(-50%, -46%) scale(0.96) !important;
                    opacity: 0;
                    pointer-events: none;
                    width: min(92vw, 390px) !important;
                    max-height: 85vh !important;
                    overflow-y: auto !important;
                    background: #FBF8F1 !important;
                    border: 1px solid #EADCC5 !important;
                    border-radius: 24px !important;
                    padding: 14px !important;
                    box-shadow: 0 24px 64px rgba(15, 23, 42, 0.4) !important;
                    z-index: 2147483647 !important;
                    touch-action: manipulation;
                    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
                }
                #mobileProductModal.is-open {
                    transform: translate(-50%, -50%) scale(1) !important;
                    opacity: 1 !important;
                    pointer-events: auto !important;
                }
                #mobileProductModal button {
                    touch-action: manipulation;
                    user-select: none;
                    -webkit-tap-highlight-color: rgba(255, 100, 0, 0.2);
                }

                #catalogStageView aside.spatial-glass {
                    min-height: auto !important;
                }

                #catalogGrid,
                #spatialRightGrid {
                    display: grid !important;
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                    gap: 10px !important;
                    max-height: 460px !important;
                    overflow-y: auto !important;
                    align-items: stretch !important;
                    transition: opacity 0.24s ease, transform 0.24s ease;
                }
                #catalogGrid > div,
                #catalogGrid > article,
                #catalogGrid > button,
                #spatialRightGrid > button {
                    min-width: 0 !important;
                    width: 100% !important;
                    min-height: auto !important;
                    padding: 8px !important;
                    border-radius: 14px !important;
                    display: flex !important;
                    flex-direction: column !important;
                    justify-content: space-between !important;
                    align-items: stretch !important;
                    gap: 6px !important;
                }
                #catalogGrid img,
                #spatialRightGrid img {
                    width: 100% !important;
                    height: 96px !important;
                    max-height: 96px !important;
                    object-fit: cover !important;
                    border-radius: 10px !important;
                }
                #spatialRightGrid > button > div:first-child {
                    width: 100% !important;
                    height: 96px !important;
                    padding: 0 !important;
                }
                #catalogGrid h3,
                #catalogGrid h4,
                #spatialRightGrid p {
                    font-size: 12px !important;
                    line-height: 1.25 !important;
                }
                #catalogGrid p.line-clamp-2,
                #catalogGrid p.line-clamp-3 {
                    display: none !important;
                }
            }
        `;
    }

    function ensureMobileBackdrop() {
        let backdrop = document.getElementById('mobileCatBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'mobileCatBackdrop';
            backdrop.addEventListener('click', () => closeAllFloatingMenus());
            document.body.appendChild(backdrop);
        }
        return backdrop;
    }

    function ensureMobileProductModal() {
        let backdrop = document.getElementById('mobileProductModalBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'mobileProductModalBackdrop';
            backdrop.addEventListener('click', () => window.closeMobileProductModal());
            document.body.appendChild(backdrop);
        }

        let modal = document.getElementById('mobileProductModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'mobileProductModal';
            modal.addEventListener('click', (e) => e.stopPropagation());
            document.body.appendChild(modal);
        }
        return { backdrop, modal };
    }

    window.closeMobileProductModal = function () {
        const backdrop = document.getElementById('mobileProductModalBackdrop');
        const modal = document.getElementById('mobileProductModal');
        if (backdrop) backdrop.classList.remove('is-open');
        if (modal) modal.classList.remove('is-open');
    };

    function syncAllQtyDisplays() {
        const modalQtyEl = document.getElementById('mobileModalQtyVal');
        if (modalQtyEl) modalQtyEl.textContent = String(spatialQty);

        const desktopQtyEl = document.getElementById('spatialQtyVal');
        if (desktopQtyEl) desktopQtyEl.textContent = String(spatialQty);
    }

    function openMobileProductModal(item) {
        if (!item || !isMobileView()) return;
        const { backdrop, modal } = ensureMobileProductModal();

        const defaultUnit = spatialCurrentCat === 'irrigation' ? 'metr' : 'dona / qadoq';
        const mainName = pickField(item, ['name', 'name_uz', 'title', 'product_name'], 'Mahsulot');
        const mainImg = pickField(item, ['image_url', 'image', 'img', 'photo'], FALLBACK_IMG);
        const mainNumPrice = extractNumericPrice(item);
        const unitLabel = pickField(item, ['weight', 'unit', 'unit_uz', 'birlik', 'package', 'qadoq', 'volume'], defaultUnit);

        const mainPrice = mainNumPrice > 0
            ? `${mainNumPrice.toLocaleString('uz-UZ')} <span class="text-xs font-bold text-slate-500">so‘m / ${unitLabel}</span>`
            : `<span class="text-base font-black text-[#FF6400]">Narxi kelishiladi</span>`;

        const desc = pickField(item, [
            'desc', 'description', 'description_uz', 'tavsif', 'info', 'info_uz', 'details', 'note'
        ], "Sertifikatlangan yuqori sifatli agro-mahsulot. Qo‘llash va o‘rnatish bo‘yicha mutaxassis maslahati mavjud.");

        const specValue = pickField(item, [
            'composition', 'composition_uz', 'tarkibi', 'active_ingredient', 'formula', 'material', 'brand', 'origin'
        ], CAT_META[spatialCurrentCat]?.label || "Original");

        const skuCode = pickField(item, ['code', 'sku', 'artikul'], `BG-${String(item.id).slice(0, 6).toUpperCase()}`);
        const catBadge = pickField(item, ['category', 'group', 'subcategory'], CAT_META[spatialCurrentCat]?.label);

        modal.innerHTML = `
            <div class="space-y-3">
                <div class="relative w-full h-48 rounded-2xl bg-white border border-[#EADCC5] p-3 flex items-center justify-center overflow-hidden">
                    <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[10px] font-black text-[#FF6400]">
                        ${catBadge}
                    </span>
                    <span class="absolute top-2.5 right-9 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[9px] font-extrabold text-slate-600">
                        ${skuCode}
                    </span>
                    <button type="button" id="mobileModalCloseBtn" aria-label="Yopish"
                            class="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-100 hover:bg-[#FFF3E6] text-[#431407] flex items-center justify-center text-xs font-black">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                    <img src="${mainImg}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${mainName}"
                         class="w-full h-full max-h-40 object-contain">
                </div>

                <div class="space-y-2 bg-white rounded-2xl p-3 border border-[#EADCC5]">
                    <div class="flex items-start justify-between gap-2">
                        <h3 class="text-base font-black text-[#431407] leading-snug flex-1">${mainName}</h3>
                        <div class="text-right shrink-0">
                            <span class="block text-[9px] font-extrabold uppercase text-slate-400">Narxi</span>
                            <div class="text-base font-black text-[#FF6400]">${mainPrice}</div>
                        </div>
                    </div>

                    <p class="text-xs text-slate-600 leading-relaxed">${desc}</p>

                    <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span class="px-2 py-0.5 rounded-lg bg-[#FBF8F1] border border-[#EADCC5] text-[10px] font-bold text-[#431407]">
                            <strong class="text-[#FF6400]">Xususiyati:</strong> ${specValue}
                        </span>
                        <span class="px-2 py-0.5 rounded-lg bg-[#FBF8F1] border border-[#EADCC5] text-[10px] font-bold text-[#431407]">
                            <strong class="text-[#FF6400]">Birlik:</strong> ${unitLabel}
                        </span>
                    </div>
                </div>

                <div class="flex items-center justify-between gap-2.5">
                    <div class="flex items-center bg-white rounded-full border border-[#EADCC5] px-1.5 py-0.5">
                        <button type="button" id="mobileModalMinusBtn" aria-label="Kamaytirish"
                                class="w-8 h-8 rounded-full active:bg-[#FFF3E6] hover:bg-[#FFF3E6] text-[#431407] font-black text-base flex items-center justify-center">−</button>
                        <span id="mobileModalQtyVal" class="px-3 text-xs font-black text-[#431407] min-w-[28px] text-center">${spatialQty}</span>
                        <button type="button" id="mobileModalPlusBtn" aria-label="Ko‘paytirish"
                                class="w-8 h-8 rounded-full active:bg-[#FFF3E6] hover:bg-[#FFF3E6] text-[#431407] font-black text-base flex items-center justify-center">+</button>
                    </div>

                    <button type="button" id="mobileModalAddCartBtn"
                            class="flex-1 py-2.5 px-4 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition">
                        <i class="fa-solid fa-cart-plus text-[#FB923C]"></i>
                        <span>Savatga qo‘shish</span>
                    </button>
                </div>
            </div>
        `;

        const closeBtn = modal.querySelector('#mobileModalCloseBtn');
        const minusBtn = modal.querySelector('#mobileModalMinusBtn');
        const plusBtn = modal.querySelector('#mobileModalPlusBtn');
        const addCartBtn = modal.querySelector('#mobileModalAddCartBtn');

        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.closeMobileProductModal();
            });
        }
        if (minusBtn) {
            minusBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.changeSpatialQty(-1);
            });
        }
        if (plusBtn) {
            plusBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.changeSpatialQty(1);
            });
        }
        if (addCartBtn) {
            addCartBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.addSpatialSelectedToCart();
                window.closeMobileProductModal();
            });
        }

        closeAllFloatingMenus();
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                backdrop.classList.add('is-open');
                modal.classList.add('is-open');
            });
        });
    }

    function syncHeaderVisibilityForMobileCatalog() {
        const mainHeader = document.getElementById('mainHeader');
        if (!mainHeader) return;

        if (!isMobileView()) {
            mainHeader.classList.remove('mobile-catalog-header-hidden', 'header-hidden');
            mainHeader.style.removeProperty('display');
            mainHeader.style.removeProperty('transform');
            mainHeader.style.removeProperty('opacity');
            mainHeader.style.removeProperty('pointer-events');
            return;
        }

        if (isCatalogStageVisible()) {
            mainHeader.classList.add('mobile-catalog-header-hidden');
            mainHeader.style.setProperty('display', 'none', 'important');
        } else {
            mainHeader.classList.remove('mobile-catalog-header-hidden', 'header-hidden');
            mainHeader.style.removeProperty('display');
            mainHeader.style.removeProperty('transform');
            mainHeader.style.removeProperty('opacity');
            mainHeader.style.removeProperty('pointer-events');
        }
    }

    function closeAllFloatingMenus() {
        ['heroCatalogPopover', 'headerMobileCatalogPopover', 'mobileStageCatPopover'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.classList.remove('is-visible-smooth');
                el.classList.add('hidden');
                el.classList.remove('mobile-floating-cat-menu');
            }
        });
        const backdrop = document.getElementById('mobileCatBackdrop');
        if (backdrop) backdrop.classList.remove('is-open');
        const heroBtn = document.getElementById('heroGlassCatalogBtn');
        if (heroBtn) heroBtn.classList.remove('is-open');
    }

    function openFloatingMenu(popover) {
        if (!popover) return;
        closeAllFloatingMenus();
        popover.classList.remove('hidden');
        if (isMobileView()) {
            if (popover.parentElement !== document.body) {
                document.body.appendChild(popover);
            }
            popover.classList.add('mobile-floating-cat-menu');
            const backdrop = ensureMobileBackdrop();
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    backdrop.classList.add('is-open');
                    popover.classList.add('is-visible-smooth');
                });
            });
        }
    }

    function smoothTransitionCatalogContent(callback) {
        const leftEl = document.getElementById('spatialLeftDetailStage');
        const rightEl = document.getElementById('spatialRightGrid');
        if (!isMobileView() || (!leftEl && !rightEl)) {
            callback();
            return;
        }
        if (leftEl) {
            leftEl.style.opacity = '0.25';
            leftEl.style.transform = 'translateY(6px)';
        }
        if (rightEl) {
            rightEl.style.opacity = '0.25';
            rightEl.style.transform = 'translateY(6px)';
        }

        setTimeout(() => {
            callback();
            requestAnimationFrame(() => {
                if (leftEl) {
                    leftEl.style.opacity = '1';
                    leftEl.style.transform = 'translateY(0)';
                }
                if (rightEl) {
                    rightEl.style.opacity = '1';
                    rightEl.style.transform = 'translateY(0)';
                }
            });
        }, 120);
    }

    function buildMenuItemsHtml() {
        const menuItems = [
            { key: 'fertilizers', icon: 'fa-cubes-stacked', title: 'Mineral o‘g‘itlar',   sub: 'O‘g‘it va biostimulyator' },
            { key: 'chem',        icon: 'fa-shield-virus',  title: 'Himoya vositalari', sub: 'Gerbitsid va fungitsid' },
            { key: 'seeds',       icon: 'fa-wheat-awn',     title: 'Elita urug‘lar',     sub: 'Sabzavot va don urug‘lari' },
            { key: 'irrigation',  icon: 'fa-droplet',       title: 'Sug‘orish',          sub: 'Tizimlar va shlanglar' },
            { key: 'flowers',     icon: 'fa-spa',           title: 'Bog‘bon gullari',    sub: 'Gullar va ko‘chatlar' },
            { key: 'agrogoods',   icon: 'fa-tractor',       title: 'Q/X tovarlari',      sub: 'Jihoz va asboblar' }
        ];
        return menuItems.map(m => `
            <button type="button" data-cat-key="${m.key}" class="hero-cat-menu-item w-full text-left flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#FFF3E6] transition">
                <div class="cat-icon-box w-8 h-8 rounded-lg bg-[#FFF3E6] text-[#FF6400] flex items-center justify-center shrink-0">
                    <i class="fa-solid ${m.icon}"></i>
                </div>
                <div class="min-w-0 flex-1">
                    <div class="cat-title text-xs font-black text-[#431407] truncate">${m.title}</div>
                    <div class="cat-sub text-[10px] text-slate-500 truncate">${m.sub}</div>
                </div>
            </button>
        `).join('');
    }

    function bindPopoverCategoryClicks(popover) {
        if (!popover) return;
        popover.querySelectorAll('[data-cat-key]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const selectedCat = btn.getAttribute('data-cat-key') || 'fertilizers';
                closeAllFloatingMenus();
                openSpatialView(selectedCat, null);
            });
        });
    }

    function injectHeaderMobileCatalogIcon() {
        const mainHeader = document.getElementById('mainHeader');
        if (!mainHeader) return;

        const aiHeaderBtn = Array.from(mainHeader.querySelectorAll('button, a')).find(el => {
            if (el.closest('#headerMobileCatalogWrap')) return false;
            return /ai\s*agronom|ии\s*агроном/i.test((el.textContent || '').trim());
        });

        if (!aiHeaderBtn || !aiHeaderBtn.parentElement) return;
        if (aiHeaderBtn.parentElement.querySelector('#headerMobileCatalogWrap')) return;

        const wrap = document.createElement('div');
        wrap.id = 'headerMobileCatalogWrap';
        wrap.innerHTML = `
            <button type="button" id="headerMobileCatalogBtn" title="Katalog">
                <i class="fa-solid fa-layer-group"></i>
                <span>Katalog</span>
            </button>
            <div id="headerMobileCatalogPopover" class="hidden space-y-1">
                ${buildMenuItemsHtml()}
            </div>
        `;

        aiHeaderBtn.insertAdjacentElement('afterend', wrap);

        const toggleBtn = document.getElementById('headerMobileCatalogBtn');
        const popover = document.getElementById('headerMobileCatalogPopover');
        bindPopoverCategoryClicks(popover);

        toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const pop = document.getElementById('headerMobileCatalogPopover');
            if (pop && pop.classList.contains('hidden')) {
                openFloatingMenu(pop);
            } else {
                closeAllFloatingMenus();
            }
        });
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

    function buildSpatialShell() {
        const stage = getOrCreateStage();
        if (spatialInitialized && document.getElementById('spatialLeftDetailStage')) return;
        spatialInitialized = true;

        stage.className = 'page-panel pt-20 pb-8 px-3 sm:px-5';
        stage.innerHTML = `
            <div class="max-w-[1520px] mx-auto space-y-3">
                <div id="spatialTopToolbar" class="spatial-glass rounded-2xl px-3 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <button type="button" onclick="window.closeSpatialCatalogToHome()" class="spring-btn px-3 py-1.5 rounded-full bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-arrow-left text-[#FB923C]"></i> Bosh sahifa
                        </button>
                        <div id="spatialCatPills" class="flex items-center gap-1 flex-wrap"></div>
                        <div id="mobileStageCatDropdownWrap"></div>
                    </div>

                    <div class="relative w-full xl:w-64 shrink-0">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input type="text" id="spatialSearchInput" placeholder="Mahsulotni qidiring..."
                               class="w-full pl-8 pr-3 py-1.5 rounded-full bg-white/95 border border-[#EADCC5] text-xs font-semibold text-[#431407] outline-none focus:border-[#FF6400]">
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <section id="spatialLeftDetailStage" class="lg:col-span-6 spatial-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between min-h-[600px]"></section>

                    <aside class="lg:col-span-6 spatial-glass rounded-3xl p-4 flex flex-col min-h-[600px]">
                        <div class="space-y-2 pb-2.5 border-b border-[#EADCC5]/80 shrink-0">
                            <div class="flex items-center justify-between">
                                <span id="spatialListHeading" class="text-xs font-black uppercase tracking-wider text-[#431407]">Katalog</span>
                                <span id="spatialListCount" class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[11px] font-black">0 ta</span>
                            </div>
                            <div id="spatialSubFilterRow" class="flex items-center gap-1.5 overflow-x-auto spatial-scroll pb-0.5"></div>
                        </div>

                        <div id="spatialRightGrid" class="flex-1 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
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

        closeAllFloatingMenus();
        window.closeMobileProductModal();
        setPanelVisibility(home, false);
        setPanelVisibility(stage, true);
        syncHeaderVisibilityForMobileCatalog();

        if (catKey && CAT_META[catKey]) spatialCurrentCat = catKey;
        if (productId !== undefined && productId !== null) spatialSelectedId = productId;

        smoothTransitionCatalogContent(() => {
            renderSpatialCatalog();
            const rightGrid = document.getElementById('spatialRightGrid');
            if (rightGrid && productId === null) rightGrid.scrollTop = 0;
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    window.closeSpatialCatalogToHome = function () {
        const home = document.getElementById('homeStageView');
        const stage = document.getElementById('catalogStageView');

        closeAllFloatingMenus();
        window.closeMobileProductModal();
        setPanelVisibility(stage, false);
        setPanelVisibility(home, true);
        syncHeaderVisibilityForMobileCatalog();
        syncQuickCategoryCards();
        hideHeroTopBadge();
        injectHeroGlassCatalogButton();

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    function renderSpatialCatalog() {
        buildSpatialShell();
        applyAdaptiveCatalogStyles();
        injectHeaderMobileCatalogIcon();
        syncHeaderVisibilityForMobileCatalog();
        syncQuickCategoryCards();
        hideHeroTopBadge();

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

        const mobileDropdownWrap = document.getElementById('mobileStageCatDropdownWrap');
        if (mobileDropdownWrap) {
            const curMeta = CAT_META[spatialCurrentCat] || CAT_META.fertilizers;
            let stagePopover = document.getElementById('mobileStageCatPopover');
            if (!stagePopover) {
                stagePopover = document.createElement('div');
                stagePopover.id = 'mobileStageCatPopover';
                stagePopover.className = 'hidden space-y-1';
                stagePopover.innerHTML = buildMenuItemsHtml();
                bindPopoverCategoryClicks(stagePopover);
            }

            mobileDropdownWrap.innerHTML = `
                <button type="button" id="mobileStageCatToggleBtn"
                        class="px-3 py-1.5 rounded-full bg-[#FF6400] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                    <i class="fa-solid ${curMeta.icon}"></i>
                    <span>${curMeta.label}</span>
                    <i class="fa-solid fa-chevron-down text-[10px]"></i>
                </button>
            `;
            mobileDropdownWrap.appendChild(stagePopover);

            const mToggle = document.getElementById('mobileStageCatToggleBtn');
            if (mToggle) {
                mToggle.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const pop = document.getElementById('mobileStageCatPopover');
                    if (pop && pop.classList.contains('hidden')) {
                        openFloatingMenu(pop);
                    } else {
                        closeAllFloatingMenus();
                    }
                });
            }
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

        if (!filtered.length) {
            if (rightGridEl) {
                rightGridEl.innerHTML = `<p class="col-span-2 text-xs text-slate-500 font-bold py-12 text-center">Mahsulotlar yuklanmoqda yoki topilmadi...</p>`;
            }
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

        let selectedItem = filtered.find(i => String(i.id) === String(spatialSelectedId)) || filtered[0];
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
            const prevScroll = rightGridEl.scrollTop;
            rightGridEl.innerHTML = filtered.map(item => {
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
            rightGridEl.scrollTop = prevScroll;
        }
    }

    window.setSpatialCategory = function (catKey) {
        spatialCurrentCat = catKey;
        spatialSubCategory = 'all';
        spatialSelectedId = null;
        spatialQty = 1;
        smoothTransitionCatalogContent(() => {
            renderSpatialCatalog();
            const rightGrid = document.getElementById('spatialRightGrid');
            if (rightGrid) rightGrid.scrollTop = 0;
        });
    };

    window.setSpatialSubCategory = function (grp) {
        spatialSubCategory = grp;
        spatialSelectedId = null;
        spatialQty = 1;
        smoothTransitionCatalogContent(() => {
            renderSpatialCatalog();
            const rightGrid = document.getElementById('spatialRightGrid');
            if (rightGrid) rightGrid.scrollTop = 0;
        });
    };

    window.selectSpatialProduct = function (id) {
        spatialSelectedId = id;
        spatialQty = 1;
        if (isMobileView()) {
            const found = findProductByIdOrName(id) || {
                item: getAllItemsByCategory(spatialCurrentCat).find(i => String(i.id) === String(id))
            };
            renderSpatialCatalog();
            if (found && found.item) {
                openMobileProductModal(found.item);
            }
            return;
        }
        smoothTransitionCatalogContent(() => renderSpatialCatalog());
    };

    window.changeSpatialQty = function (delta) {
        const step = Number(delta) || 0;
        spatialQty = Math.max(1, (Number(spatialQty) || 1) + step);
        syncAllQtyDisplays();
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

        if (isCatalogStageVisible()) {
            closeAllFloatingMenus();
            setPanelVisibility(stage, true);
            setPanelVisibility(home, false);
            syncHeaderVisibilityForMobileCatalog();
            renderSpatialCatalog();
        } else if (home) {
            setPanelVisibility(home, true);
            if (stage) setPanelVisibility(stage, false);
            syncHeaderVisibilityForMobileCatalog();
            syncQuickCategoryCards();
            hideHeroTopBadge();
            injectHeroGlassCatalogButton();
        }
    }

    function injectHeroGlassCatalogButton() {
        if (isMobileView()) {
            const staleWrap = document.getElementById('heroCatalogDropdownWrap');
            if (staleWrap) staleWrap.remove();
            return;
        }

        const homeEl = document.getElementById('homeStageView');
        if (!homeEl || homeEl.classList.contains('hidden') || homeEl.style.display === 'none') return;

        syncQuickCategoryCards();
        hideHeroTopBadge();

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
                ${buildMenuItemsHtml()}
            </div>
        `;

        aiBtn.insertAdjacentElement('afterend', wrap);

        const toggleBtn = document.getElementById('heroGlassCatalogBtn');
        const popover = document.getElementById('heroCatalogPopover');
        bindPopoverCategoryClicks(popover);

        toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (popover.classList.contains('hidden')) {
                openFloatingMenu(popover);
                toggleBtn.classList.add('is-open');
            } else {
                closeAllFloatingMenus();
            }
        });
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#heroCatalogDropdownWrap') &&
            !e.target.closest('#headerMobileCatalogWrap') &&
            !e.target.closest('#mobileStageCatDropdownWrap') &&
            !e.target.closest('.mobile-floating-cat-menu') &&
            !e.target.closest('#mobileProductModal')) {
            closeAllFloatingMenus();
        }
    });

    window.addEventListener('resize', () => {
        applyAdaptiveCatalogStyles();
        injectHeaderMobileCatalogIcon();
        syncHeaderVisibilityForMobileCatalog();
        syncQuickCategoryCards();
        hideHeroTopBadge();
        injectHeroGlassCatalogButton();
    });

    let heroWatcherStarted = false;
    function startHeroCatalogWatcher() {
        if (heroWatcherStarted) return;
        heroWatcherStarted = true;

        ['nextSlide', 'prevSlide', 'goToSlide', 'renderHeroSlide', 'renderHeroText', 'setLanguage'].forEach(fnName => {
            const origFn = window[fnName];
            if (typeof origFn === 'function') {
                window[fnName] = function (...args) {
                    const res = origFn.apply(this, args);
                    injectHeroGlassCatalogButton();
                    injectHeaderMobileCatalogIcon();
                    syncHeaderVisibilityForMobileCatalog();
                    syncQuickCategoryCards();
                    hideHeroTopBadge();
                    return res;
                };
            }
        });

        setInterval(() => {
            injectHeaderMobileCatalogIcon();
            syncHeaderVisibilityForMobileCatalog();
            syncQuickCategoryCards();
            hideHeroTopBadge();
            const home = document.getElementById('homeStageView');
            if (home && !home.classList.contains('hidden') && home.style.display !== 'none' && !document.getElementById('heroCatalogDropdownWrap')) {
                injectHeroGlassCatalogButton();
            }
        }, 250);
    }
// Bosh sahifadagi "Tavsiya etamiz" katalogini buzmaslik uchun spatial-catalog avtomatik ulanmaydi
    window.openSpatialCatalogModal = function (catKey) {
        const cat = normalizeCatKey(catKey) || 'fertilizers';
        openSpatialView(cat, null);
    };
    // =========================================================================
    // TEPA QIDIRUV PANELINI BIRINCHI HARFDAN PASTDAGI KATALOG BILAN BOG'LASH
    // =========================================================================
    function bindHeaderSearchToSpatialCatalog() {
        const headerInputs = document.querySelectorAll('#mainHeader input[type="text"], #mainHeader input[type="search"], #globalHeaderSearch');
        headerInputs.forEach(input => {
            if (input.dataset.spatialBound) return;
            input.dataset.spatialBound = '1';

            input.addEventListener('input', function () {
                const val = this.value || '';
                const q = val.trim().toLowerCase();

                // Agar yozilgan so'z joriy bo'limda topilmasa, barcha 6 bo'limdan izlab o'sha bo'limga o'tish
                if (q.length >= 1) {
                    const currentItems = getItemsByCat(state.category);
                    const foundInCurrent = currentItems.some(it =>
                        `${it.name || ''} ${it.category || ''} ${it.composition || ''} ${it.desc || ''}`.toLowerCase().includes(q)
                    );

                    if (!foundInCurrent) {
                        for (const catKey of Object.keys(CAT_META)) {
                            const items = getItemsByCat(catKey);
                            if (items.some(it => `${it.name || ''} ${it.category || ''} ${it.composition || ''} ${it.desc || ''}`.toLowerCase().includes(q))) {
                                state.category = catKey;
                                state.subCategory = 'Barchasi';
                                break;
                            }
                        }
                    }
                }

                state.search = val;
                const spatialInput = document.getElementById('spatialSearchInput');
                if (spatialInput && spatialInput.value !== val) {
                    spatialInput.value = val;
                }

                // Katalog oynasini yangilash
                const stage = document.getElementById('catalogStageView');
                if (stage) {
                    stage.classList.add('is-visible');
                    stage.classList.remove('hidden');
                    renderSpatialStage(true);
                }
            });

            // Enter bosilganda pastdagi katalogga silliq tushirish
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const stage = document.getElementById('catalogStageView');
                    if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindHeaderSearchToSpatialCatalog);
    } else {
        bindHeaderSearchToSpatialCatalog();
    }
    setInterval(bindHeaderSearchToSpatialCatalog, 800);
    // =========================================================================
    // TEPA QIDIRUV UCHUN QALQIB CHIQUVCHI (LIVE DROPDOWN) OYNA
    // =========================================================================
    function initHeaderLiveSearchPopup() {
        const inputs = document.querySelectorAll('#mainHeader input[type="text"], #mainHeader input[type="search"], #globalHeaderSearch');
        if (!inputs.length) return;

        let dropdown = document.getElementById('headerLiveSearchDropdown');
        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.id = 'headerLiveSearchDropdown';
            dropdown.className = 'hidden custom-scroll';
            document.body.appendChild(dropdown);
        }

        function getAllCatalogProducts() {
            const groups = [
                { key: 'fertilizers', label: 'Mineral o‘g‘itlar', list: window.FERTILIZERS_DATA || [] },
                { key: 'chem', label: 'Himoya vositalari', list: window.CHEMICALS_DATA || [] },
                { key: 'seeds', label: 'Elita urug‘lar', list: window.SEEDS_DATA || [] },
                { key: 'irrigation', label: 'Sug‘orish', list: window.IRRIGATION_DATA || [] },
                { key: 'flowers', label: 'Bog‘bon gullari', list: window.FLOWERS_DATA || [] },
                { key: 'agrogoods', label: 'Q/X tovarlari', list: window.AGROGOODS_DATA || [] }
            ];
            const all = [];
            groups.forEach(g => {
                g.list.forEach(item => all.push({ ...item, _catKey: g.key, _catLabel: g.label }));
            });
            return all;
        }

        function renderPopupResults(rawQuery, anchorInput) {
            const q = (rawQuery || '').trim().toLowerCase();
            if (!q) {
                dropdown.classList.add('hidden');
                return;
            }

            // Input ostiga aniq joylashtirish
            const rect = anchorInput.getBoundingClientRect();
            if (rect.width > 120) {
                dropdown.style.top = `${rect.bottom + 8}px`;
                dropdown.style.left = `${rect.left + rect.width / 2}px`;
                dropdown.style.width = `${Math.max(rect.width, 340)}px`;
            }

            const all = getAllCatalogProducts();
            const matches = all.filter(it => {
                const text = `${it.name || ''} ${it.name_ru || ''} ${it.category || ''} ${it.composition || ''} ${it.brand || ''} ${it.desc || ''}`.toLowerCase();
                return text.includes(q);
            }).slice(0, 12);

            if (matches.length === 0) {
                dropdown.innerHTML = `<div class="py-6 text-center text-xs font-bold text-slate-500">“${escapeHTML(rawQuery)}” bo‘yicha mahsulot topilmadi</div>`;
                dropdown.classList.remove('hidden');
                return;
            }

            dropdown.innerHTML = matches.map(it => {
                const priceText = Number(it.priceNum) > 0
                    ? `${Number(it.priceNum).toLocaleString('uz-UZ')} so‘m`
                    : 'Kelishiladi';
                const img = it.image_url || '/images/hero-4.webp';
                return `
                    <div class="live-search-row" data-cat="${it._catKey}" data-id="${it.id}">
                        <img src="${escapeHTML(img)}" onerror="this.src='/images/hero-4.webp'" class="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0">
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-extrabold text-slate-900 truncate">${escapeHTML(it.name)}</div>
                            <div class="text-[11px] font-semibold text-slate-500 truncate">${escapeHTML(it._catLabel)} • ${escapeHTML(it.category || '')}</div>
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
                if (this.value.trim().length > 0) {
                    renderPopupResults(this.value, this);
                }
            });
        });

        // Tashqariga bosilganda qalqib chiquvchi oynani yopish
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target) && !e.target.closest('#mainHeader')) {
                dropdown.classList.add('hidden');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHeaderLiveSearchPopup);
    } else {
        initHeaderLiveSearchPopup();
    }
    setInterval(initHeaderLiveSearchPopup, 1000);
})();
