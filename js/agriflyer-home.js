// Bog'bon Agromarket — AgriFlyer Uslubidagi Yagona Home Page va Katalog (js/agriflyer-home.js)
(function () {
    let activeCat = 'all';
    let searchTerm = '';
    let currentLang = localStorage.getItem('bogbon_lang') || 'UZ';

    const CATEGORIES = [
        { key: 'all',         label: 'Barcha katalog',     icon: 'fa-border-all' },
        { key: 'fertilizers', label: 'Mineral o‘g‘itlar',  icon: 'fa-cubes-stacked' },
        { key: 'chem',        label: 'Himoya vositalari',  icon: 'fa-shield-virus' },
        { key: 'seeds',       label: 'Elita urug‘lar',     icon: 'fa-wheat-awn' },
        { key: 'irrigation',  label: 'Sug‘orish tizimi',   icon: 'fa-droplet' },
        { key: 'flowers',     label: 'Bog‘bon gullari',    icon: 'fa-spa' },
        { key: 'agrogoods',   label: 'Q/X tovarlari',      icon: 'fa-tractor' }
    ];

    const FALLBACK_IMG = "https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=600";

    function collectProducts(catKey) {
        const sources = {
            fertilizers: window.FERTILIZERS_DATA || window.fertilizersData || [],
            chem:        window.CHEMICALS_DATA || window.chemicalsData || [],
            seeds:       window.SEEDS_DATA || window.seedsData || [],
            irrigation:  window.IRRIGATION_DATA || window.irrigationData || [],
            flowers:     window.FLOWERS_DATA || window.flowersData || [],
            agrogoods:   window.AGROGOODS_DATA || window.agrogoodsData || []
        };

        let all = [];
        Object.entries(sources).forEach(([k, arr]) => {
            if (Array.isArray(arr)) {
                arr.forEach(item => all.push({ ...item, _cat: k }));
            }
        });

        if (!all.length) {
            const unified = window.allProducts || window.catalogProducts || window.productsData || [];
            unified.forEach(item => {
                const raw = String(item.category || item.section || item.type || '').toLowerCase();
                let k = 'fertilizers';
                if (raw.includes('chem') || raw.includes('himoya') || raw.includes('fung')) k = 'chem';
                else if (raw.includes('seed') || raw.includes('urug')) k = 'seeds';
                else if (raw.includes('irr') || raw.includes('sug') || raw.includes('tomchi')) k = 'irrigation';
                else if (raw.includes('flow') || raw.includes('gul')) k = 'flowers';
                else if (raw.includes('agro') || raw.includes('jihoz')) k = 'agrogoods';
                all.push({ ...item, _cat: k });
            });
        }

        if (catKey === 'all') return all;
        return all.filter(p => p._cat === catKey);
    }

    function renderAgriFlyerPage() {
        // Eski bo'sh konteynerlarni tozalab, yagona asosiy konteynerga joylaymiz
        const oldHeader = document.getElementById('mainHeader');
        if (oldHeader) oldHeader.style.display = 'none';

        let root = document.getElementById('homeStageView');
        if (!root) {
            root = document.createElement('div');
            root.id = 'homeStageView';
            document.body.prepend(root);
        }
        root.classList.remove('hidden');
        root.style.display = 'block';

        const catStage = document.getElementById('catalogStageView');
        if (catStage) catStage.style.display = 'none';

        root.innerHTML = `
            <!-- 1. SHAFFOF YUQORI NAVIGATSIYA PANELI -->
            <header id="afTopNav" class="af-glass-header fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-[1380px] rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 text-white">
                <!-- Logo -->
                <a href="#afHeroTop" class="flex items-center gap-2.5 shrink-0">
                    <div class="w-9 h-9 rounded-xl bg-[#FF6400] flex items-center justify-center font-black text-white text-lg shadow">B</div>
                    <div class="leading-tight">
                        <span class="block text-sm font-black tracking-wide">BOG‘BON</span>
                        <span class="block text-[9px] font-bold tracking-widest text-orange-300 uppercase">AGROMARKET</span>
                    </div>
                </a>

                <!-- Asosiy bo'limlar (Desktop) -->
                <nav class="hidden xl:flex items-center gap-5 text-xs font-bold text-white/90">
                    <a href="#afCatalogSection" class="hover:text-[#FB923C] transition">Katalog</a>
                    <a href="#afAboutSection" class="hover:text-[#FB923C] transition">Biz haqimizda</a>
                    <a href="#afNewsSection" class="hover:text-[#FB923C] transition">Yangiliklar</a>
                    <a href="#afAddressSection" class="hover:text-[#FB923C] transition">Manzil</a>
                    <a href="#afContactSection" class="hover:text-[#FB923C] transition">Kontakt</a>
                </nav>

                <!-- AI Agronom, Kalkulyator, Til, Savat -->
                <div class="flex items-center gap-1.5 sm:gap-2">
                    <button type="button" onclick="if(typeof openScannerModal==='function') openScannerModal()"
                            class="px-3 py-1.5 rounded-full bg-[#FF6400] hover:bg-[#D95500] text-white text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 shadow transition">
                        <i class="fa-solid fa-robot"></i>
                        <span>AI Agronom</span>
                    </button>

                    <button type="button" onclick="if(typeof openWaterCalculator==='function') openWaterCalculator(); else if(typeof openIrrigationCalc==='function') openIrrigationCalc();"
                            class="hidden sm:flex px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold items-center gap-1.5 transition">
                        <i class="fa-solid fa-droplet text-sky-300"></i>
                        <span>Kalkulyator</span>
                    </button>

                    <!-- Til tanlash -->
                    <div class="hidden md:flex items-center bg-white/15 border border-white/25 rounded-full p-0.5 text-[10px] font-black">
                        ${['UZ', 'RU', 'EN'].map(lang => `
                            <button type="button" onclick="window.setAfLang('${lang}')"
                                    class="px-2 py-1 rounded-full transition ${currentLang === lang ? 'bg-[#FF6400] text-white' : 'text-white/80 hover:text-white'}">
                                ${lang}
                            </button>
                        `).join('')}
                    </div>

                    <!-- Savat -->
                    <button type="button" onclick="if(typeof openCartModal==='function') openCartModal(); else if(typeof toggleCart==='function') toggleCart();"
                            class="px-3 py-1.5 rounded-full bg-white text-[#431407] hover:bg-[#FFF3E6] text-xs font-black flex items-center gap-1.5 shadow transition">
                        <i class="fa-solid fa-cart-shopping text-[#FF6400]"></i>
                        <span class="hidden sm:inline">Savat</span>
                        <span id="afCartCount" class="px-1.5 py-0.2 rounded-full bg-[#FF6400] text-white text-[10px]">0</span>
                    </button>

                    <!-- Mobil menyu tugmasi -->
                    <button type="button" onclick="document.getElementById('afMobileDrawer').classList.toggle('hidden')"
                            class="xl:hidden w-8 h-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-white">
                        <i class="fa-solid fa-bars text-xs"></i>
                    </button>
                </div>
            </header>

            <!-- Mobil menyu -->
            <div id="afMobileDrawer" class="hidden fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md rounded-3xl bg-[#431407]/95 backdrop-blur-xl border border-orange-500/30 p-4 text-white space-y-2 shadow-2xl">
                <div class="grid grid-cols-2 gap-2 text-xs font-bold">
                    <a href="#afCatalogSection" onclick="document.getElementById('afMobileDrawer').classList.add('hidden')" class="p-2.5 rounded-xl bg-white/10">Katalog</a>
                    <button type="button" onclick="document.getElementById('afMobileDrawer').classList.add('hidden'); if(typeof openWaterCalculator==='function') openWaterCalculator();" class="p-2.5 rounded-xl bg-white/10 text-left">Suv kalkulyatori</button>
                    <a href="#afAboutSection" onclick="document.getElementById('afMobileDrawer').classList.add('hidden')" class="p-2.5 rounded-xl bg-white/10">Biz haqimizda</a>
                    <a href="#afNewsSection" onclick="document.getElementById('afMobileDrawer').classList.add('hidden')" class="p-2.5 rounded-xl bg-white/10">Yangiliklar</a>
                    <a href="#afAddressSection" onclick="document.getElementById('afMobileDrawer').classList.add('hidden')" class="p-2.5 rounded-xl bg-white/10">Manzil</a>
                    <a href="#afContactSection" onclick="document.getElementById('afMobileDrawer').classList.add('hidden')" class="p-2.5 rounded-xl bg-white/10">Kontakt</a>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-white/15">
                    <span class="text-[11px] text-orange-200 font-bold">Tilni tanlang:</span>
                    <div class="flex gap-1">
                        ${['UZ', 'RU', 'EN'].map(lang => `
                            <button type="button" onclick="window.setAfLang('${lang}')" class="px-2.5 py-1 rounded-full text-[11px] font-black ${currentLang === lang ? 'bg-[#FF6400] text-white' : 'bg-white/10'}">${lang}</button>
                        `).join('')}
                    </div>
                </div>
            </div>

            <!-- 2. HERO BANNER + MARKAZIY AYLANA KATALOG PORTALI -->
            <section id="afHeroTop" class="af-hero-wrapper">
                <div class="af-hero-card">
                    <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-extrabold text-orange-200 mb-5">
                        <i class="fa-solid fa-seedling text-[#FF6400]"></i> Zamonaviy Agro-Texnologiyalar Markazi • Jomboy
                    </span>

                    <h1 class="text-3xl sm:text-5xl lg:text-6xl font-black text-white max-w-4xl leading-tight tracking-tight drop-shadow-lg">
                        Yangi Avlod Dehqonchiligi va<br class="hidden sm:inline"> Yuqori Hosildorlik Shu Yerda
                    </h1>

                    <p class="mt-4 text-sm sm:text-base text-white/85 max-w-2xl font-medium">
                        Elita urug‘lar, mineral va mikro-o‘g‘itlar, o‘simliklarni himoya qilish vositalari hamda tomchilatib sug‘orish tizimlari — barchasi bitta katalogda.
                    </p>

                    <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <a href="#afCatalogSection" class="px-6 py-3 rounded-full bg-[#FF6400] hover:bg-[#D95500] text-white text-xs sm:text-sm font-black shadow-xl transition">
                            Katalogni ochish <i class="fa-solid fa-arrow-down ml-1.5"></i>
                        </a>
                        <a href="#afContactSection" class="px-6 py-3 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white text-xs sm:text-sm font-extrabold transition">
                            Agronom bilan bog‘lanish
                        </a>
                    </div>

                    <!-- PASTKI O'RTADAGI YARIM-AYLANA O'YIQ VA AYLANUVCHI PORTAL -->
                    <div class="af-notch-arch">
                        <a href="#afCatalogSection" title="Barcha kataloglarni ko‘rish" class="af-circle-portal">
                            <svg viewBox="0 0 120 120" class="af-rotating-svg">
                                <defs>
                                    <path id="afCircleTextPath" d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
                                </defs>
                                <text fill="#FFFFFF" font-size="9.2" font-weight="800" letter-spacing="2.1">
                                    <textPath href="#afCircleTextPath">
                                        BOG‘BON AGROMARKET • KATALOG •
                                    </textPath>
                                </text>
                            </svg>
                            <div class="af-circle-core">
                                <i class="fa-solid fa-grid-2"></i>
                            </div>
                        </a>
                    </div>
                </div>
            </section>

            <!-- 3. HAMKOR BRENDLAR TASMASI (Rasmdagidek) -->
            <section class="max-w-[1320px] mx-auto px-4 pt-8 pb-6 text-center space-y-5">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#EADCC5] text-xs font-extrabold text-[#431407] shadow-2xs">
                    <i class="fa-solid fa-award text-[#FF6400]"></i>
                    <span>Sertifikatlangan Agro-Brendlar va Elita Navlar Hamkori</span>
                </div>

                <div class="flex flex-wrap items-center justify-center gap-6 sm:gap-12 opacity-75 text-xs sm:text-sm font-black uppercase tracking-widest text-[#431407]">
                    <span>TIMIRYAZEVKA 150</span>
                    <span>•</span>
                    <span>YELANCHIK</span>
                    <span>•</span>
                    <span>ALEKSEYEVICH</span>
                    <span>•</span>
                    <span>GRAF ELITA</span>
                    <span>•</span>
                    <span>TURBOPLAST</span>
                    <span>•</span>
                    <span>BIOAMMOFOS</span>
                </div>
            </section>

            <!-- 4. BARCHA KATALOGLAR VA MAHSULOTLAR VITRINASI -->
            <section id="afCatalogSection" class="max-w-[1380px] mx-auto px-4 py-10 space-y-6">
                <div class="bg-white/85 backdrop-blur-md border border-[#EADCC5] rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <span class="text-[11px] font-black uppercase tracking-wider text-[#FF6400]">To‘liq Assortiment</span>
                            <h2 class="text-2xl sm:text-3xl font-black text-[#431407]">Bog‘bon Agromarket Katalogi</h2>
                        </div>

                        <div class="relative w-full sm:w-80">
                            <i class="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                            <input type="text" id="afProductSearch" placeholder="Mahsulot nomi yoki tarkibini yozing..."
                                   class="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FBF8F1] border border-[#EADCC5] text-xs font-bold text-[#431407] outline-none focus:border-[#FF6400]">
                        </div>
                    </div>

                    <!-- 6 ta katalog tugmalari -->
                    <div id="afCategoryTabs" class="flex items-center gap-2 flex-wrap pt-1"></div>
                </div>

                <!-- Mahsulotlar panjarasi -->
                <div id="afProductsGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"></div>
            </section>

            <!-- 5. BIZ HAQIMIZDA -->
            <section id="afAboutSection" class="max-w-[1380px] mx-auto px-4 py-8">
                <div class="bg-white border border-[#EADCC5] rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div class="lg:col-span-7 space-y-4">
                        <span class="inline-block px-3 py-1 rounded-full bg-[#FFF3E6] text-[#FF6400] text-xs font-black uppercase">Biz haqimizda</span>
                        <h3 class="text-2xl sm:text-3xl font-black text-[#431407]">Ilmiy Agrokimyo va Zamonaviy Dehqonchilik Yechimlari</h3>
                        <p class="text-sm text-slate-700 leading-relaxed font-medium">
                            <strong>Bog‘bon Agromarket</strong> Jomboy tumani va butun O‘zbekiston fermerlari hamda tomorqa egalarini yuqori unuvchan elita urug‘lar, muvozanatli mineral o‘g‘itlar, biostimulyatorlar va tomchilatib sug‘orish tizimlari bilan ta’minlaydi.
                        </p>
                        <div class="grid grid-cols-3 gap-3 pt-2">
                            <div class="p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] text-center">
                                <span class="block text-xl sm:text-2xl font-black text-[#FF6400]">200+</span>
                                <span class="text-[11px] font-bold text-slate-600">Agro-mahsulotlar</span>
                            </div>
                            <div class="p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] text-center">
                                <span class="block text-xl sm:text-2xl font-black text-[#FF6400]">100%</span>
                                <span class="text-[11px] font-bold text-slate-600">Sertifikatlangan</span>
                            </div>
                            <div class="p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] text-center">
                                <span class="block text-xl sm:text-2xl font-black text-[#FF6400]">24/7</span>
                                <span class="text-[11px] font-bold text-slate-600">AI Agronom yordami</span>
                            </div>
                        </div>
                    </div>
                    <div class="lg:col-span-5">
                        <img src="https://images.pexels.com/photos/2252584/pexels-photo-2252584.jpeg?auto=compress&cs=tinysrgb&w=900"
                             alt="Bog'bon Agromarket" class="w-full h-72 object-cover rounded-2xl shadow-md">
                    </div>
                </div>
            </section>

            <!-- 6. YANGILIKLAR -->
            <section id="afNewsSection" class="max-w-[1380px] mx-auto px-4 py-6">
                <div class="bg-white border border-[#EADCC5] rounded-3xl p-6 sm:p-8 space-y-5">
                    <div class="flex items-center justify-between">
                        <div>
                            <span class="text-[11px] font-black uppercase text-[#FF6400]">Agro-Blog</span>
                            <h3 class="text-2xl font-black text-[#431407]">Foydali Yangiliklar va Tavsiyalar</h3>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <article class="p-4 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] space-y-2">
                            <span class="text-[10px] font-extrabold text-[#FF6400] uppercase">Elita urug‘lar</span>
                            <h4 class="text-sm font-black text-[#431407]">Timiryazevka 150 va Graf bug‘doy navlarini oziqlantirish sxemasi</h4>
                            <p class="text-xs text-slate-600">Kuzgi va bahorgi vegetatsiya davrida fosfor-kaliy hamda azot nisbatini to‘g‘ri tanlash bo‘yicha agronom tavsiyasi.</p>
                        </article>
                        <article class="p-4 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] space-y-2">
                            <span class="text-[10px] font-extrabold text-[#FF6400] uppercase">Sug‘orish texnologiyasi</span>
                            <h4 class="text-sm font-black text-[#431407]">Tomchilatib sug‘orishda suv va o‘g‘itni 40% gacha tejash</h4>
                            <p class="text-xs text-slate-600">Fertigatsiya tizimi orqali suvda eruvchan o‘g‘itlarni bevosita ildiz zonasiga yetkazish afzalliklari.</p>
                        </article>
                        <article class="p-4 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] space-y-2">
                            <span class="text-[10px] font-extrabold text-[#FF6400] uppercase">AI Diagnostika</span>
                            <h4 class="text-sm font-black text-[#431407]">O‘simlik bargidagi kasalliklarni rasm orqali 5 soniyada aniqlang</h4>
                            <p class="text-xs text-slate-600">Tepadagi AI Agronom tugmasi orqali barg rasmini yuklang va aniq himoya vositasini oling.</p>
                        </article>
                    </div>
                </div>
            </section>

            <!-- 7. MANZIL VA KONTAKT -->
            <section id="afAddressSection" class="max-w-[1380px] mx-auto px-4 pt-4 pb-12">
                <div id="afContactSection" class="bg-white border border-[#EADCC5] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div class="lg:col-span-5 space-y-4">
                        <span class="inline-block px-3 py-1 rounded-full bg-[#FFF3E6] text-[#FF6400] text-xs font-black uppercase">Manzil va Kontakt</span>
                        <h3 class="text-2xl font-black text-[#431407]">Bog‘bon Agrokompleks — Jomboy</h3>
                        <p class="text-xs sm:text-sm text-slate-600 font-medium">
                            Samarqand viloyati, Jomboy tumani. Ulgurji va chakana savdo, agronom maslahati hamda O‘zbekiston bo‘ylab yetkazib berish.
                        </p>
                        <div class="space-y-2 text-xs font-extrabold text-[#431407]">
                            <a href="tel:+998938898808" class="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FBF8F1] hover:bg-[#FFF3E6] border border-[#EADCC5]">
                                <i class="fa-solid fa-phone text-[#FF6400]"></i> +998 93 889 88 08 (Agronom Javlon Kamolov)
                            </a>
                            <a href="tel:+998915582323" class="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FBF8F1] hover:bg-[#FFF3E6] border border-[#EADCC5]">
                                <i class="fa-solid fa-phone text-[#FF6400]"></i> +998 91 558 23 23 (Savdo bo‘limi)
                            </a>
                            <a href="https://t.me/bogbon_agromarket" target="_blank" rel="noopener" class="flex items-center gap-2.5 p-3 rounded-2xl bg-[#FF6400] text-white">
                                <i class="fa-brands fa-telegram text-base"></i> Telegram kanal: @bogbon_agromarket
                            </a>
                        </div>
                    </div>
                    <div class="lg:col-span-7">
                        <iframe title="Bog'bon Agromarket Manzil"
                                src="https://www.google.com/maps?q=Jomboy,+Samarkand,+Uzbekistan&output=embed"
                                class="w-full h-72 rounded-2xl border border-[#EADCC5]" loading="lazy"></iframe>
                    </div>
                </div>
            </section>
        `;

        const searchEl = document.getElementById('afProductSearch');
        if (searchEl) {
            searchEl.addEventListener('input', (e) => {
                searchTerm = e.target.value.trim().toLowerCase();
                renderProductsGrid();
            });
        }

        renderCategoryTabs();
        renderProductsGrid();
        syncCartCounter();
    }

    function renderCategoryTabs() {
        const box = document.getElementById('afCategoryTabs');
        if (!box) return;
        box.innerHTML = CATEGORIES.map(cat => {
            const isAct = activeCat === cat.key;
            return `
                <button type="button" onclick="window.selectAfCategory('${cat.key}')"
                        class="af-cat-pill px-4 py-2 rounded-full text-xs font-extrabold flex items-center gap-2 ${isAct ? 'bg-[#FF6400] text-white shadow-md' : 'bg-[#FBF8F1] hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
                    <i class="fa-solid ${cat.icon} ${isAct ? 'text-white' : 'text-[#FF6400]'}"></i>
                    <span>${cat.label}</span>
                </button>
            `;
        }).join('');
    }

    function renderProductsGrid() {
        const grid = document.getElementById('afProductsGrid');
        if (!grid) return;

        const items = collectProducts(activeCat).filter(item => {
            if (!searchTerm) return true;
            const hay = `${item.name || ''} ${item.description || ''} ${item.composition || ''} ${item.group || ''}`.toLowerCase();
            return hay.includes(searchTerm);
        });

        if (!items.length) {
            grid.innerHTML = `
                <div class="col-span-full bg-white border border-[#EADCC5] rounded-3xl p-10 text-center space-y-2">
                    <i class="fa-solid fa-seedling text-3xl text-[#FF6400]"></i>
                    <p class="text-sm font-black text-[#431407]">Mahsulotlar bazadan yuklanmoqda...</p>
                    <p class="text-xs text-slate-500">Agar bir necha soniyada chiqmasa, sahifani yangilang.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = items.map(item => {
            const img = item.image || item.img || item.image_url || FALLBACK_IMG;
            const price = Number(item.price) > 0 ? `${Number(item.price).toLocaleString('uz-UZ')} so‘m` : 'Kelishiladi';
            const catObj = CATEGORIES.find(c => c.key === item._cat);
            return `
                <div class="af-product-card p-4 flex flex-col justify-between gap-3">
                    <div>
                        <div class="relative h-44 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5]/60 overflow-hidden mb-3 flex items-center justify-center">
                            <img src="${img}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${item.name}"
                                 class="w-full h-full object-cover">
                            <span class="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 text-[10px] font-black text-[#FF6400] shadow-2xs">
                                ${item.group || catObj?.label || 'Katalog'}
                            </span>
                        </div>
                        <h4 class="text-sm font-black text-[#431407] line-clamp-2">${item.name}</h4>
                        <p class="text-xs text-slate-600 mt-1 line-clamp-2">${item.description || item.composition || 'Sertifikatlangan yuqori samarali agro-mahsulot.'}</p>
                    </div>

                    <div class="pt-3 border-t border-[#EADCC5]/70 flex items-center justify-between gap-2">
                        <div>
                            <span class="block text-[10px] text-slate-400 font-bold">${item.unit || 'Narxi'}</span>
                            <span class="text-sm font-black text-[#431407]">${price}</span>
                        </div>
                        <button type="button" onclick="window.addAfToCart('${String(item.id).replace(/'/g, "\\'")}')"
                                class="px-3.5 py-2 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold flex items-center gap-1.5 transition">
                            <i class="fa-solid fa-cart-plus text-[#FB923C]"></i> Savatga
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function syncCartCounter() {
        const badge = document.getElementById('afCartCount');
        if (!badge) return;
        const arr = Array.isArray(window.cart) ? window.cart : [];
        const total = arr.reduce((sum, x) => sum + (Number(x.qty) || 1), 0);
        badge.textContent = total;
    }

    window.selectAfCategory = function (catKey) {
        activeCat = catKey;
        renderCategoryTabs();
        renderProductsGrid();
    };

    window.setAfLang = function (lang) {
        currentLang = lang;
        localStorage.setItem('bogbon_lang', lang);
        if (typeof window.setLanguage === 'function') window.setLanguage(lang);
        renderAgriFlyerPage();
    };

    window.addAfToCart = function (id) {
        if (typeof window.addToCart === 'function') {
            window.addToCart(id);
        } else {
            const all = collectProducts('all');
            const item = all.find(i => String(i.id) === String(id));
            if (item) {
                window.cart = Array.isArray(window.cart) ? window.cart : [];
                const ex = window.cart.find(c => String(c.id) === String(id));
                if (ex) ex.qty = (ex.qty || 1) + 1;
                else window.cart.push({ id: item.id, name: item.name, price: Number(item.price) || 0, qty: 1 });
                if (typeof window.saveCart === 'function') window.saveCart();
            }
        }
        syncCartCounter();
        if (typeof window.showToast === 'function') window.showToast('Mahsulot savatga qo‘shildi!');
    };

    window.addEventListener('scroll', () => {
        const nav = document.getElementById('afTopNav');
        if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 60);
    }, { passive: true });

    // Sahifa yuklanganda va Supabase ma'lumotlari kelganda darhol ishga tushirish
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderAgriFlyerPage);
    } else {
        renderAgriFlyerPage();
    }
    window.addEventListener('load', () => {
        renderAgriFlyerPage();
        setTimeout(renderProductsGrid, 800);
        setTimeout(renderProductsGrid, 2000);
    });
})();
