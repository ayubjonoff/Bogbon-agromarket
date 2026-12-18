// =========================================================================
// 1. HERO CAROUSEL, SUV KALKULYATORI, XARITA VA UMUMIY BOSHQARUV
// =========================================================================
const HERO_SLIDES = [
    {
        badge: "MINERAL O‘G‘ITLAR • HIMOYA VOSITALARI • ELITA URUG‘LAR",
        slogan: {
            uz: "O‘simliklaringiz uchun to‘g‘ri oziqlantirish va samarali parvarish!",
            ru: "Правильное питание и эффективная защита для ваших растений!",
            en: "Proper nutrition and effective crop care for maximum yield!"
        },
        ctaLabel: { uz: "Mineral o‘g‘itlar katalogi", ru: "Каталог удобрений", en: "Fertilizers Catalog" },
        ctaTab: "fertilizers",
        ctaIcon: "fa-cubes-stacked",
        image: "/images/hero-4.webp"
    },
    {
        badge: "TIMIRYAZEVKA 150 • GRAF • ALEKSEYVICH • YELANCHIK",
        slogan: {
            uz: "Mo‘l hosil sari ishonchli qadam — Bog‘bon Agromarket bilan!",
            ru: "Надёжный шаг к богатому урожаю вместе с Bog‘bon Agromarket!",
            en: "A reliable step toward abundant harvest with Bog‘bon Agromarket!"
        },
        ctaLabel: { uz: "Elita urug‘lar katalogi", ru: "Каталог элитных семян", en: "Elite Seeds Catalog" },
        ctaTab: "seeds",
        ctaIcon: "fa-wheat-awn",
        image: "/images/hero-2.webp"
    },
    {
        badge: "TOMCHILATIB VA YOMG‘IRLATIB SUG‘ORISH TIZIMLARI",
        slogan: {
            uz: "Suv tejovchi zamonaviy texnologiyalar bilan xarajatlarni kamaytiring!",
            ru: "Снижайте затраты с современными водосберегающими технологиями!",
            en: "Reduce costs with modern water-saving irrigation systems!"
        },
        ctaLabel: { uz: "Suv kalkulyatori", ru: "Калькулятор полива", en: "Irrigation Calculator" },
        ctaAction: "calculator",
        ctaIcon: "fa-droplet",
        image: "/images/hero-1.jpg"
    },
    {
        badge: "BOG‘BON GULLARI VA QISHLOQ XO‘JALIGI TOVARLARI",
        slogan: {
            uz: "Bog‘ingiz va xonadoningiz uchun eng sara gul ko‘chatlari va agro-jihozlar!",
            ru: "Лучшие саженцы цветов и агро-инвентарь для вашего сада и дома!",
            en: "Finest flower seedlings and agricultural tools for your garden!"
        },
        ctaLabel: { uz: "Bog‘bon gullari", ru: "Цветы Bog'bon", en: "Bog'bon Flowers" },
        ctaTab: "flowers",
        ctaIcon: "fa-spa",
        image: "/images/hero-3..webp"
    }
];
let currentSlideIdx = 0;
let slideInterval = null;

function isMobileViewport() {
    return window.innerWidth <= 768;
}

function isCatalogStageActive() {
    const catPanel = document.getElementById('catalogStageView');
    if (!catPanel) return false;
    return catPanel.classList.contains('is-visible') || (!catPanel.classList.contains('hidden') && catPanel.style.display !== 'none');
}

function syncMainHeaderState() {
    const mainHeader = document.getElementById('mainHeader');
    if (!mainHeader) return;

    if (isMobileViewport() && isCatalogStageActive()) {
        mainHeader.classList.add('header-hidden');
        mainHeader.style.setProperty('display', 'none', 'important');
    } else {
        mainHeader.style.removeProperty('display');
    }
}

function initHeroCarousel() {
    const wrapper = document.getElementById('heroSlidesWrapper');
    const dots = document.getElementById('heroDots');
    if (!wrapper || !dots) return;

    wrapper.innerHTML = HERO_SLIDES.map((s, i) => `
        <div class="hero-slide absolute inset-0 transition-opacity duration-700 ease-in-out ${i === 0 ? 'opacity-100 z-[2]' : 'opacity-0 z-[1] pointer-events-none'}">
            <img ${i === 0 ? `src="${s.image}" fetchpriority="high" loading="eager"` : `data-src="${s.image}" loading="lazy"`}
                 alt="Bog'bon Agromarket"
                 class="hero-img w-full h-full object-cover ${i === 0 ? 'animate-ken-burns' : ''}">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-slate-950/25"></div>
        </div>
    `).join('');

    dots.innerHTML = HERO_SLIDES.map((_, i) => `
        <button type="button" onclick="goToSlide(${i})" class="hero-dot h-2.5 rounded-full transition-all duration-300 ${i === 0 ? 'w-10 bg-orange-400' : 'w-2.5 bg-white/40 hover:bg-white/75'}"></button>
    `).join('');

    renderHeroText();
    startSlideTimer();

    setTimeout(() => {
        wrapper.querySelectorAll('img[data-src]').forEach(img => {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
        });
    }, 2500);
}

function renderHeroText() {
    const s = HERO_SLIDES[currentSlideIdx];
    const container = document.getElementById('heroTextContainer');
    if (!container) return;
    const btnAction = s.ctaAction === 'calculator' ? `openCalcModal()` : `switchMainView('${s.ctaTab}')`;
    const sloganText = s.slogan[currentLang] || s.slogan.uz;
    const labelText = s.ctaLabel[currentLang] || s.ctaLabel.uz;
    const aiBtnLabel = I18N[currentLang]?.nav_ai || "AI Agronom";

    container.innerHTML = `
        <div class="animate-hero-text space-y-4 sm:space-y-5">
            <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FF6400]/30 backdrop-blur-md text-orange-200 text-xs font-extrabold uppercase tracking-widest border border-orange-400/40">
                <i class="fa-solid fa-leaf"></i> ${s.badge}
            </span>
            <h1 class="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.12] tracking-tight drop-shadow-xl">
                “${sloganText}”
            </h1>
            <div class="pt-2 flex flex-wrap items-center gap-3">
                <button type="button" onclick="${btnAction}" class="px-6 sm:px-8 py-3.5 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-extrabold text-sm sm:text-base transition shadow-xl flex items-center gap-2">
                    <i class="fa-solid ${s.ctaIcon}"></i> ${labelText}
                </button>
                <button type="button" onclick="openScannerModal()" class="px-6 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-extrabold text-sm sm:text-base transition border border-white/30 flex items-center gap-2">
                    <i class="fa-solid fa-microscope text-amber-400"></i> ${aiBtnLabel}
                </button>
            </div>
        </div>
    `;
}

function startSlideTimer() { clearInterval(slideInterval); slideInterval = setInterval(nextSlide, 5500); }
function nextSlide() { currentSlideIdx = (currentSlideIdx + 1) % HERO_SLIDES.length; updateHeroSlide(); }
function prevSlide() { currentSlideIdx = (currentSlideIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length; updateHeroSlide(); }
function goToSlide(idx) { currentSlideIdx = idx; updateHeroSlide(); startSlideTimer(); }
function updateHeroSlide() {
    const slides = document.querySelectorAll('.hero-slide');
    const imgs = document.querySelectorAll('.hero-img');
    const dots = document.querySelectorAll('.hero-dot');
    slides.forEach((el, i) => {
        el.classList.toggle('opacity-100', i === currentSlideIdx);
        el.classList.toggle('opacity-0', i !== currentSlideIdx);
        if (i === currentSlideIdx && imgs[i]) {
            imgs[i].classList.remove('animate-ken-burns');
            void imgs[i].offsetWidth;
            imgs[i].classList.add('animate-ken-burns');
        }
    });
    dots.forEach((d, i) => {
        d.className = `hero-dot h-2.5 rounded-full transition-all duration-300 ${i === currentSlideIdx ? 'w-10 bg-orange-400' : 'w-2.5 bg-white/40 hover:bg-white/75'}`;
    });
    renderHeroText();
}

// =========================================================================
// 1.5 SUG'ORISH BO'LIMI TANLOV MODALI (MAHSULOTLAR YOKI KALKULYATOR)
// =========================================================================
function openIrrigationHubModal() {
    const modal = document.getElementById('irrigationHubModal');
    if (!modal) return;

    const badge = document.getElementById('irrHubCountBadge');
    if (badge) {
        let irrCount = 0;
        if (typeof IRRIGATION_DATA !== 'undefined' && Array.isArray(IRRIGATION_DATA)) {
            irrCount = IRRIGATION_DATA.length;
        } else if (typeof ALL_PRODUCTS !== 'undefined' && Array.isArray(ALL_PRODUCTS)) {
            irrCount = ALL_PRODUCTS.filter(p => p.section === 'irrigation').length;
        }
        badge.textContent = irrCount > 0 ? `${irrCount} xil` : 'Katalog';
    }

    modal.classList.remove('hidden');
}

function closeIrrigationHubModal() {
    document.getElementById('irrigationHubModal')?.classList.add('hidden');
}

// =========================================================================
// 2. KO'P BOSQICHLI SUG'ORISH VA HOVUZ KALKULYATORI (MODAL)
// =========================================================================
const CALC_STATE = {
    view: 'menu',
    history: [],
    selectedMethod: null,
    selectedCrop: null,
    hectares: 1,
    lastDripCalc: null,
    lastSprinklerCalc: null,
    lastSimpleCalc: null,
    pond: {
        length: 12,
        width: 10,
        depth: 2,
        topL: '12.0',
        botL: '9.6',
        topW: '10.0',
        botW: '7.6',
        geoPrice: 15000,
        textilePrice: 17000,
        calculated: false,
        geoArea: 0,
        concreteVolume: 0,
        waterVolume: 0,
        geoCost: 0,
        textileCost: 0,
        totalCost: 0
    }
};

const CALC_METHODS = [
    {
        id: 'tomchilatib',
        title: 'Tomchilatib sug‘orish tizimi',
        badge: '45–55% suv tejaladi',
        desc: 'Tomchilatgichli lenta va quvurlar orqali ildiz zonasiga aniq namlik va oziqa yetkazish.',
        image: '/images/tomchilatib sugorish home.png'
    },
    {
        id: 'yomgirlatib',
        title: 'Yomg‘irlatib sug‘orish tizimi',
        badge: '35–45% suv tejaladi',
        desc: 'Sprinkler va yomg‘irlatish moslamalari yordamida dalani tabiiy yomg‘ir kabi sug‘orish.',
        image: '/images/yomgirlatib sugorish home.jpg'
    },
    {
        id: 'egiluvchan',
        title: 'Egiluvchan quvur orqali sug‘orish',
        badge: 'Tezkor o‘tkazish',
        desc: 'Yengil yig‘iladigan egiluvchan quvurlar (layflat) bilan suvni dala bo‘ylab yo‘naltirish.',
        image: '/images/egiluvchan quvur bilan sugorish home.jpg'
    },
    {
        id: 'plyonka',
        title: 'Plyonka to‘shab sug‘orish tizimi',
        badge: 'Namlik va harorat nazorati',
        desc: 'Mulchalovchi plyonka ostida sug‘orish orqali begona o‘t o‘sishi va bug‘lanishni kamaytirish.',
        image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80'
    },
    {
        id: 'suv_tejash',
        title: 'Suv tejash va ildiz namligi',
        badge: 'Agro-tejamkorlik',
        desc: 'Ildiz tizimi chuqurligi va tuproq namligiga mos sug‘orish me’yorlarini rejalashtirish.',
        image: '/images/gidrogel home.png'
    },
    {
        id: 'hovuz',
        title: 'Hovuz qurish va hisob-kitob',
        badge: 'Geomembrana • Beton • Hajm',
        desc: 'Suv zaxira hovuzi o‘lchamlari (A, A1, B, B1), hajmi, geomembrana va geotekstil smetasi.',
        image: '/images/xovuz home.jpg'
    }
];

const DRIP_CROPS = [
    {
        id: 'paxta',
        name: 'Texnik ekinlar (Paxta)',
        ratePerHa: 18965610,
        pipes: 1899450,
        hoses: 3885000,
        collectorPipes: 114000,
        headworks: 3500000,
        construction: 8429160,
        otherCosts: 1138000,
        image: '/images/paxta. tomchilatib.jpg'
    },
    {
        id: 'ozuqabop_drip',
        name: 'Ozuqabop ekinlar',
        ratePerHa: 17450000,
        pipes: 1750000,
        hoses: 3420000,
        collectorPipes: 120000,
        headworks: 3400000,
        construction: 7780000,
        otherCosts: 1000000,
        image: '/images/ozuqa bob ekin tomchilatib.png'
    },
    {
        id: 'poliz_drip',
        name: 'Poliz ekinlari (Qovun, Tarvuz)',
        ratePerHa: 16800000,
        pipes: 1620000,
        hoses: 3250000,
        collectorPipes: 110000,
        headworks: 3300000,
        construction: 7570000,
        otherCosts: 950000,
        image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=80'
    },
    {
        id: 'sabzavot_drip',
        name: 'Sabzavot ekinlari',
        ratePerHa: 19600000,
        pipes: 1950000,
        hoses: 4100000,
        collectorPipes: 130000,
        headworks: 3600000,
        construction: 8620000,
        otherCosts: 1200000,
        image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80'
    },
    {
        id: 'bog_drip',
        name: 'Mevali bog‘ (Olxo‘ri, Olma, Uzum)',
        ratePerHa: 22400000,
        pipes: 2450000,
        hoses: 4650000,
        collectorPipes: 160000,
        headworks: 4100000,
        construction: 9740000,
        otherCosts: 1300000,
        image: 'https://images.unsplash.com/photo-1559181567-c3190ca9959b?auto=format&fit=crop&w=900&q=80'
    }
];

const SPRINKLER_CATS = [
    {
        id: 'donli',
        name: 'Donli ekinlar',
        ratePerHa: 26500000,
        pipes: 4200000,
        fittings: 340000,
        sprinklers: 4800000,
        headworks: 5600000,
        construction: 10760000,
        otherCosts: 800000,
        image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80'
    },
    {
        id: 'ozuqabop_spr',
        name: 'Ozuqabop ekinlar',
        ratePerHa: 25800000,
        pipes: 4050000,
        fittings: 320000,
        sprinklers: 4650000,
        headworks: 5480000,
        construction: 10520000,
        otherCosts: 780000,
        image: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80'
    },
    {
        id: 'sabzavot_spr',
        name: 'Sabzavot',
        ratePerHa: 30329280,
        pipes: 4600000,
        fittings: 364000,
        sprinklers: 5040000,
        headworks: 6000000,
        construction: 13479680,
        otherCosts: 845600,
        image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80'
    }
];

const SPRINKLER_VEGGIES = [
    { id: 'achchiq_qalampir', name: 'Achchiq qalampir', image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80' },
    { id: 'bulgar_qalampir', name: 'Bulgar qalampir', image: 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=800&q=80' },
    { id: 'baqlajon', name: 'Baqlajon', image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80' },
    { id: 'turp', name: 'Turp', image: 'https://images.unsplash.com/photo-1590868309235-ea34bed7bd7f?auto=format&fit=crop&w=800&q=80' },
    { id: 'sholgom', name: 'Sholg‘om', image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80' },
    { id: 'piyoz', name: 'Piyoz', image: 'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=800&q=80' },
    { id: 'kartoshka', name: 'Kartoshka', image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80' },
    { id: 'sabzi', name: 'Sabzi', image: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80' }
];

function formatSum(num) {
    const n = Math.round(Number(num) || 0);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
}

function openCalcModal(presetView = 'menu') {
    const modal = document.getElementById('calcModal');
    if (!modal) return;
    CALC_STATE.history = [];
    CALC_STATE.view = presetView;
    modal.classList.remove('hidden');
    renderCalcStage();
}

function closeCalcModal() {
    document.getElementById('calcModal')?.classList.add('hidden');
}

function calcNavigateTo(nextView) {
    CALC_STATE.history.push(CALC_STATE.view);
    CALC_STATE.view = nextView;
    renderCalcStage();
}

function calcGoBack() {
    if (CALC_STATE.history.length > 0) {
        CALC_STATE.view = CALC_STATE.history.pop();
        renderCalcStage();
    } else {
        calcResetToMenu();
    }
}

function calcResetToMenu() {
    CALC_STATE.history = [];
    CALC_STATE.view = 'menu';
    renderCalcStage();
}

function calcSelectMethod(methodId) {
    const method = CALC_METHODS.find(m => m.id === methodId);
    if (!method) return;
    CALC_STATE.selectedMethod = method;

    if (methodId === 'tomchilatib') {
        calcNavigateTo('drip_crops');
    } else if (methodId === 'yomgirlatib') {
        calcNavigateTo('sprinkler_cats');
    } else if (methodId === 'hovuz') {
        calcNavigateTo('pond_form');
    } else {
        CALC_STATE.selectedCrop = {
            id: method.id,
            name: method.title,
            category: method.badge,
            ratePerHa: methodId === 'egiluvchan' ? 11500000 : methodId === 'plyonka' ? 14200000 : 9800000,
            image: method.image
        };
        calcNavigateTo('simple_form');
    }
}

function calcSelectDripCrop(cropId) {
    const crop = DRIP_CROPS.find(c => c.id === cropId);
    if (!crop) return;
    CALC_STATE.selectedCrop = crop;
    calcNavigateTo('drip_form');
}

function calcComputeDrip() {
    const inputEl = document.getElementById('dripHectaresInput');
    const ha = parseFloat(inputEl ? inputEl.value : CALC_STATE.hectares);
    if (!ha || ha <= 0) {
        if (typeof showToast === 'function') showToast('Iltimos, maydonni (gektarda) kiriting!');
        inputEl?.focus();
        return;
    }
    CALC_STATE.hectares = ha;
    const c = CALC_STATE.selectedCrop;
    const pipes = Math.round(c.pipes * ha);
    const hoses = Math.round(c.hoses * ha);
    const collectorPipes = Math.round(c.collectorPipes * ha);
    const headworks = Math.round(c.headworks * ha);
    const construction = Math.round(c.construction * ha);
    const otherCosts = Math.round(c.otherCosts * ha);
    const total = pipes + hoses + collectorPipes + headworks + construction + otherCosts;

    CALC_STATE.lastDripCalc = {
        cropName: c.name,
        ha,
        pipes,
        hoses,
        collectorPipes,
        headworks,
        construction,
        otherCosts,
        total,
        subsidyInfo: null
    };
    calcNavigateTo('drip_result');
}

function calcShowDripSubsidy() {
    if (!CALC_STATE.lastDripCalc) return;
    const subAmount = Math.round(CALC_STATE.lastDripCalc.total * 0.25);
    CALC_STATE.lastDripCalc.subsidyInfo = `Davlat subsidiyasi (taxminan 25%): ${formatSum(subAmount)} gacha (maydon va tasdiqlangan loyiha hujjatlariga muvofiq).`;
    renderCalcStage();
}

function calcSelectSprinklerCat(catId) {
    const cat = SPRINKLER_CATS.find(c => c.id === catId);
    if (!cat) return;
    CALC_STATE.selectedCrop = cat;
    if (catId === 'sabzavot_spr') {
        calcNavigateTo('sprinkler_veggies');
    } else {
        calcNavigateTo('sprinkler_form');
    }
}

function calcSelectSprinklerVeggie(veggieId) {
    const veg = SPRINKLER_VEGGIES.find(v => v.id === veggieId);
    const base = SPRINKLER_CATS.find(c => c.id === 'sabzavot_spr');
    if (!veg || !base) return;
    CALC_STATE.selectedCrop = {
        ...base,
        name: `${veg.name} (Sabzavot)`,
        image: veg.image
    };
    calcNavigateTo('sprinkler_form');
}

function calcComputeSprinkler() {
    const inputEl = document.getElementById('sprinklerHectaresInput');
    const ha = parseFloat(inputEl ? inputEl.value : CALC_STATE.hectares);
    if (!ha || ha <= 0) {
        if (typeof showToast === 'function') showToast('Iltimos, maydonni (gektarda) kiriting!');
        inputEl?.focus();
        return;
    }
    CALC_STATE.hectares = ha;
    const c = CALC_STATE.selectedCrop;
    const pipes = Math.round(c.pipes * ha);
    const fittings = Math.round(c.fittings * ha);
    const sprinklers = Math.round(c.sprinklers * ha);
    const headworks = Math.round(c.headworks * ha);
    const construction = Math.round(c.construction * ha);
    const otherCosts = Math.round(c.otherCosts * ha);
    const total = pipes + fittings + sprinklers + headworks + construction + otherCosts;

    CALC_STATE.lastSprinklerCalc = {
        cropName: c.name,
        ha,
        pipes,
        fittings,
        sprinklers,
        headworks,
        construction,
        otherCosts,
        total,
        subsidyText: null
    };
    calcNavigateTo('sprinkler_result');
}

function calcShowSprinklerSubsidy(type) {
    if (!CALC_STATE.lastSprinklerCalc) return;
    const t = CALC_STATE.lastSprinklerCalc.total;
    if (type === 'comprehensive') {
        CALC_STATE.lastSprinklerCalc.subsidyText = `Keng qamrovli subsidiya: ${formatSum(t * 0.25)} gacha.`;
    } else if (type === 'sprinkler') {
        CALC_STATE.lastSprinklerCalc.subsidyText = `Sprinkler uskunasi subsidiyasi: ${formatSum(t * 0.20)} gacha.`;
    } else {
        CALC_STATE.lastSprinklerCalc.subsidyText = `Mobil sug‘orish subsidiyasi: ${formatSum(t * 0.15)} gacha.`;
    }
    renderCalcStage();
}

function calcComputeSimple() {
    const inputEl = document.getElementById('simpleHectaresInput');
    const ha = parseFloat(inputEl ? inputEl.value : CALC_STATE.hectares);
    if (!ha || ha <= 0) {
        if (typeof showToast === 'function') showToast('Iltimos, maydonni (gektarda) kiriting!');
        inputEl?.focus();
        return;
    }
    CALC_STATE.hectares = ha;
    const item = CALC_STATE.selectedCrop;
    const total = Math.round(item.ratePerHa * ha);
    CALC_STATE.lastSimpleCalc = {
        methodTitle: item.name,
        ha,
        total
    };
    calcNavigateTo('simple_result');
}

function calcComputePondGeometry() {
    const L = parseFloat(document.getElementById('pondLengthInput')?.value);
    const W = parseFloat(document.getElementById('pondWidthInput')?.value);
    const H = parseFloat(document.getElementById('pondDepthInput')?.value);

    if (!L || !W || !H || L <= 0 || W <= 0 || H <= 0) {
        if (typeof showToast === 'function') showToast('Hovuz uzunligi, kengligi va chuqurligini kiriting!');
        return;
    }

    const slopeInset = Math.min(H * 1.2, L * 0.25, W * 0.25);
    const topL = L;
    const topW = W;
    const botL = Math.max(1, L - slopeInset * 2);
    const botW = Math.max(1, W - slopeInset * 2);

    const topArea = topL * topW;
    const botArea = botL * botW;
    const waterVolume = Math.round(((topArea + botArea + Math.sqrt(topArea * botArea)) / 3) * H * 10) / 10;

    const sideSlope = Math.sqrt(Math.pow(slopeInset, 2) + Math.pow(H, 2));
    const avgPerim = (topL + topW + botL + botW);
    const geoArea = Math.round(botArea + (avgPerim / 2) * sideSlope + avgPerim * 0.5);
    const concreteVolume = Math.round((botArea + (avgPerim / 2) * sideSlope) * 0.14 * 10) / 10;

    CALC_STATE.pond.length = L;
    CALC_STATE.pond.width = W;
    CALC_STATE.pond.depth = H;
    CALC_STATE.pond.topL = topL.toFixed(1);
    CALC_STATE.pond.botL = botL.toFixed(1);
    CALC_STATE.pond.topW = topW.toFixed(1);
    CALC_STATE.pond.botW = botW.toFixed(1);
    CALC_STATE.pond.geoArea = geoArea;
    CALC_STATE.pond.concreteVolume = concreteVolume;
    CALC_STATE.pond.waterVolume = waterVolume;
    CALC_STATE.pond.calculated = true;

    calcComputePondPrices(false);
}

function calcComputePondPrices(showMsg = true) {
    if (!CALC_STATE.pond.calculated) {
        calcComputePondGeometry();
        return;
    }
    const geoPrice = parseFloat(document.getElementById('pondGeoPriceInput')?.value ?? CALC_STATE.pond.geoPrice) || 0;
    const textilePrice = parseFloat(document.getElementById('pondTextilePriceInput')?.value ?? CALC_STATE.pond.textilePrice) || 0;

    CALC_STATE.pond.geoPrice = geoPrice;
    CALC_STATE.pond.textilePrice = textilePrice;
    CALC_STATE.pond.geoCost = Math.round(CALC_STATE.pond.geoArea * geoPrice);
    CALC_STATE.pond.textileCost = Math.round(CALC_STATE.pond.geoArea * textilePrice);
    CALC_STATE.pond.totalCost = CALC_STATE.pond.geoCost + CALC_STATE.pond.textileCost;

    renderCalcStage();
    if (showMsg && typeof showToast === 'function') {
        showToast('Hovuz smetasi yangilandi!');
    }
}

function calcSendEstimateToTelegram(summaryText) {
    const phone = '+998938898808';
    const text = encodeURIComponent(
        `Assalomu alaykum! Bog‘bon Agromarket kalkulyatori orqali hisob-kitob:\n\n${summaryText}\n\nAgronom: Javlon Kamolov (${phone})`
    );
    window.open(`https://t.me/Mr_kamolov_571?text=${text}`, '_blank', 'noopener');
}

function renderCalcStage() {
    const body = document.getElementById('calcStageBody');
    const backBtn = document.getElementById('calcBackBtn');
    const stepBadge = document.getElementById('calcStepBadge');
    const titleEl = document.getElementById('calcModalTitle');
    if (!body) return;

    const v = CALC_STATE.view;
    if (backBtn) {
        backBtn.classList.toggle('hidden', v === 'menu');
    }

    const imgFallback = "this.onerror=null;this.src='/images/hero-4.webp'";

    if (v === 'menu') {
        if (stepBadge) stepBadge.textContent = 'Bog‘bon Agromarket • 1-bosqich';
        if (titleEl) titleEl.textContent = 'Sug‘orish va hovuz kalkulyatori';

        body.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                ${CALC_METHODS.map(m => `
                    <button type="button" onclick="calcSelectMethod('${m.id}')" class="group text-left bg-white rounded-2xl border-2 border-[#EADCC5] hover:border-[#FF6400] overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col">
                        <div class="relative h-36 w-full bg-slate-900 overflow-hidden">
                            <img src="${m.image}" alt="${m.title}" onerror="${imgFallback}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                            <span class="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-[#431407]/90 text-[#FDBA74] text-[10px] font-extrabold backdrop-blur-sm">${m.badge}</span>
                        </div>
                        <div class="p-4 flex-1 flex flex-col justify-between">
                            <div>
                                <h3 class="font-black text-[#431407] group-hover:text-[#FF6400] text-sm sm:text-base leading-snug transition">${m.title}</h3>
                                <p class="text-xs text-slate-600 mt-1 line-clamp-2">${m.desc}</p>
                            </div>
                            <span class="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FF6400]">
                                Tanlash <i class="fa-solid fa-arrow-right text-[11px] group-hover:translate-x-1 transition"></i>
                            </span>
                        </div>
                    </button>
                `).join('')}
            </div>
        `;
        return;
    }

    if (v === 'drip_crops') {
        if (stepBadge) stepBadge.textContent = 'Tomchilatib sug‘orish • 2-bosqich';
        if (titleEl) titleEl.textContent = 'Ekin turini tanlang';

        body.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                ${DRIP_CROPS.map(c => `
                    <button type="button" onclick="calcSelectDripCrop('${c.id}')" class="group text-left bg-white rounded-2xl border-2 border-[#EADCC5] hover:border-[#FF6400] overflow-hidden shadow-sm hover:shadow-lg transition">
                        <div class="relative h-36 w-full bg-slate-900 overflow-hidden">
                            <img src="${c.image}" alt="${c.name}" onerror="${imgFallback}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                        </div>
                        <div class="p-3.5">
                            <h4 class="font-extrabold text-[#431407] group-hover:text-[#FF6400] text-sm leading-snug">${c.name}</h4>
                            <p class="text-[11px] font-bold text-[#9A3412] mt-1">1 ga taxminiy: ${formatSum(c.ratePerHa)}</p>
                        </div>
                    </button>
                `).join('')}
            </div>
        `;
        return;
    }

    if (v === 'drip_form') {
        const c = CALC_STATE.selectedCrop || DRIP_CROPS[0];
        if (stepBadge) stepBadge.textContent = 'Tomchilatib sug‘orish • 3-bosqich';
        if (titleEl) titleEl.textContent = 'Maydon o‘lchamini kiriting';

        body.innerHTML = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-5">
                <div class="w-full py-2.5 px-4 rounded-2xl bg-[#FF6400] text-white text-center font-extrabold text-sm shadow-sm">
                    Tomchilatib sug‘orish tizimi
                </div>
                <div class="flex items-center justify-between gap-3 bg-[#FFF3E6] p-3.5 rounded-2xl border border-[#FDBA74]">
                    <div>
                        <span class="text-[11px] font-bold uppercase text-[#9A3412]">Ekin turi:</span>
                        <p class="text-base font-black text-[#431407]">${c.name}</p>
                    </div>
                    <img src="${c.image}" alt="${c.name}" onerror="${imgFallback}" class="w-16 h-16 rounded-xl object-cover border border-[#FF6400]/30 shrink-0">
                </div>
                <div>
                    <label for="dripHectaresInput" class="block text-xs font-extrabold uppercase text-[#431407] mb-2">
                        Ekin maydoni (GA)
                    </label>
                    <input id="dripHectaresInput" type="number" min="0.1" step="0.1" value="${CALC_STATE.hectares}" placeholder="Gektarni kiriting"
                           class="w-full px-4 py-3.5 rounded-2xl border-2 border-[#EADCC5] focus:border-[#FF6400] bg-[#FBF8F1] focus:bg-white text-base font-extrabold text-[#431407] outline-none transition">
                </div>
                <button type="button" onclick="calcComputeDrip()" class="w-full py-3.5 px-5 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-calculator"></i> Hisoblash
                </button>
                <div class="rounded-2xl overflow-hidden border border-[#EADCC5] h-44 bg-slate-900">
                    <img src="${c.image}" alt="${c.name}" onerror="${imgFallback}" class="w-full h-full object-cover">
                </div>
            </div>
        `;
        return;
    }

    if (v === 'drip_result' && CALC_STATE.lastDripCalc) {
        const r = CALC_STATE.lastDripCalc;
        if (stepBadge) stepBadge.textContent = 'Tomchilatib sug‘orish • Natija';
        if (titleEl) titleEl.textContent = 'Hisoblash natijalari';

        const summary = `Usul: Tomchilatib sug‘orish\nEkin turi: ${r.cropName}\nMaydon yuzasi (ga): ${r.ha.toFixed(1)} GA\nQuvurlar: ${formatSum(r.pipes)}\nShlanglar: ${formatSum(r.hoses)}\nUlovchi quvurlar: ${formatSum(r.collectorPipes)}\nBosh inshootlar: ${formatSum(r.headworks)}\nQurilish xarajatlari: ${formatSum(r.construction)}\nBoshqa xarajatlar: ${formatSum(r.otherCosts)}\nUmumiy narx: ${formatSum(r.total)}`;

        body.innerHTML = `
            <div class="max-w-2xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-4">
                <div class="w-full py-2.5 px-4 rounded-2xl bg-[#FF6400] text-white text-center font-black text-sm sm:text-base">
                    Hisoblash natijalari
                </div>

                <div class="divide-y divide-[#EADCC5] border border-[#EADCC5] rounded-2xl overflow-hidden text-xs sm:text-sm">
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Ekin turi:</span>
                        <strong class="font-black text-[#431407]">${r.cropName}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Maydon yuzasi (ga):</span>
                        <strong class="font-black text-[#431407]">${r.ha.toFixed(1)} GA</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Quvurlar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.pipes)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Shlanglar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.hoses)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Ulovchi quvurlar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.collectorPipes)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Bosh inshootlar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.headworks)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Qurilish xarajatlari:</span>
                        <strong class="font-extrabold text-[#431407]">${formatSum(r.construction)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Boshqa xarajatlar:</span>
                        <strong class="font-extrabold text-[#431407]">${formatSum(r.otherCosts)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3.5 bg-[#FFF3E6]">
                        <span class="font-black text-[#431407]">Umumiy narx:</span>
                        <strong class="font-black text-[#FF6400] text-sm sm:text-base">${formatSum(r.total)}</strong>
                    </div>
                </div>

                <button type="button" onclick="calcShowDripSubsidy()" class="w-full py-3 px-4 rounded-2xl bg-[#431407] hover:bg-[#7C2D12] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition">
                    <i class="fa-solid fa-percent text-[#FB923C]"></i> Subsidiya miqdorini hisoblash
                </button>

                ${r.subsidyInfo ? `
                    <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-900">
                        ${r.subsidyInfo}
                    </div>
                ` : ''}

                <p class="text-xs text-slate-600 leading-relaxed bg-[#FBF8F1] p-3.5 rounded-2xl border border-[#EADCC5]">
                    Bundan tashqari kredit foizining bir qismi davlat jamg‘armasi shartlarida qoplanishi mumkin. Ishlab chiqaruvchi va quruvchilarning real loyiha smetasi asosida aniqlashtiriladi. Batafsil maslahat uchun <strong>Bog‘bon Agromarketi</strong> agronomiga murojaat qiling.
                </p>

                <button type="button" onclick="calcSendEstimateToTelegram(\`${summary.replace(/`/g, '')}\`)" class="w-full py-3.5 px-4 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition">
                    <i class="fa-brands fa-telegram text-base"></i> Aniq smeta uchun agronomga yuborish
                </button>
            </div>
        `;
        return;
    }

    if (v === 'sprinkler_cats') {
        if (stepBadge) stepBadge.textContent = 'Yomg‘irlatib sug‘orish • 2-bosqich';
        if (titleEl) titleEl.textContent = 'Ekin yo‘nalishini tanlang';

        body.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                ${SPRINKLER_CATS.map(cat => `
                    <button type="button" onclick="calcSelectSprinklerCat('${cat.id}')" class="group text-left bg-white rounded-2xl border-2 border-[#EADCC5] hover:border-[#FF6400] overflow-hidden shadow-sm hover:shadow-lg transition">
                        <div class="relative h-36 w-full bg-slate-900 overflow-hidden">
                            <img src="${cat.image}" alt="${cat.name}" onerror="${imgFallback}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                        </div>
                        <div class="p-3.5">
                            <h4 class="font-extrabold text-[#431407] group-hover:text-[#FF6400] text-sm">${cat.name}</h4>
                            <p class="text-[11px] font-bold text-[#9A3412] mt-1">1 ga taxminiy: ${formatSum(cat.ratePerHa)}</p>
                        </div>
                    </button>
                `).join('')}
            </div>
        `;
        return;
    }

    if (v === 'sprinkler_veggies') {
        if (stepBadge) stepBadge.textContent = 'Yomg‘irlatib sug‘orish • Sabzavotlar';
        if (titleEl) titleEl.textContent = 'Sabzavot turini tanlang';

        body.innerHTML = `
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                ${SPRINKLER_VEGGIES.map(veg => `
                    <button type="button" onclick="calcSelectSprinklerVeggie('${veg.id}')" class="group text-left bg-white rounded-2xl border-2 border-[#EADCC5] hover:border-[#FF6400] overflow-hidden shadow-sm hover:shadow-lg transition">
                        <div class="relative h-32 w-full bg-slate-900 overflow-hidden">
                            <img src="${veg.image}" alt="${veg.name}" onerror="${imgFallback}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                        </div>
                        <div class="p-3 text-center">
                            <h4 class="font-extrabold text-[#431407] group-hover:text-[#FF6400] text-xs sm:text-sm">${veg.name}</h4>
                        </div>
                    </button>
                `).join('')}
            </div>
        `;
        return;
    }

    if (v === 'sprinkler_form') {
        const c = CALC_STATE.selectedCrop || SPRINKLER_CATS[2];
        if (stepBadge) stepBadge.textContent = 'Yomg‘irlatib sug‘orish • Maydon';
        if (titleEl) titleEl.textContent = 'Maydon o‘lchamini kiriting';

        body.innerHTML = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-5">
                <div class="w-full py-2.5 px-4 rounded-2xl bg-[#FF6400] text-white text-center font-extrabold text-sm">
                    Yomg‘irlatib sug‘orish tizimi
                </div>
                <div class="flex items-center justify-between gap-3 bg-[#FFF3E6] p-3.5 rounded-2xl border border-[#FDBA74]">
                    <div>
                        <span class="text-[11px] font-bold uppercase text-[#9A3412]">Ekin turi:</span>
                        <p class="text-base font-black text-[#431407]">${c.name}</p>
                    </div>
                    <img src="${c.image}" alt="${c.name}" onerror="${imgFallback}" class="w-16 h-16 rounded-xl object-cover border border-[#FF6400]/30 shrink-0">
                </div>
                <div>
                    <label for="sprinklerHectaresInput" class="block text-xs font-extrabold uppercase text-[#431407] mb-2">
                        Ekin maydoni (GA)
                    </label>
                    <input id="sprinklerHectaresInput" type="number" min="0.1" step="0.1" value="${CALC_STATE.hectares}" placeholder="Gektarni kiriting"
                           class="w-full px-4 py-3.5 rounded-2xl border-2 border-[#EADCC5] focus:border-[#FF6400] bg-[#FBF8F1] focus:bg-white text-base font-extrabold text-[#431407] outline-none transition">
                </div>
                <button type="button" onclick="calcComputeSprinkler()" class="w-full py-3.5 px-5 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-calculator"></i> Hisoblash
                </button>
            </div>
        `;
        return;
    }

    if (v === 'sprinkler_result' && CALC_STATE.lastSprinklerCalc) {
        const r = CALC_STATE.lastSprinklerCalc;
        if (stepBadge) stepBadge.textContent = 'Yomg‘irlatib sug‘orish • Natija';
        if (titleEl) titleEl.textContent = 'Hisoblash natijalari';

        const summary = `Usul: Yomg‘irlatib sug‘orish\nEkin turi: ${r.cropName}\nMaydon yuzasi (ga): ${r.ha.toFixed(1)} GA\nQuvurlar: ${formatSum(r.pipes)}\nUlovchi qismlar: ${formatSum(r.fittings)}\nYomg‘irlatish moslamasi: ${formatSum(r.sprinklers)}\nBosh inshootlar: ${formatSum(r.headworks)}\nQurilish xarajatlari: ${formatSum(r.construction)}\nBoshqa xarajatlar: ${formatSum(r.otherCosts)}\nUmumiy narx: ${formatSum(r.total)}`;

        body.innerHTML = `
            <div class="max-w-2xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-4">
                <div class="w-full py-2.5 px-4 rounded-2xl bg-[#FF6400] text-white text-center font-black text-sm sm:text-base">
                    Hisoblash natijalari
                </div>

                <div class="divide-y divide-[#EADCC5] border border-[#EADCC5] rounded-2xl overflow-hidden text-xs sm:text-sm">
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Ekin turi:</span>
                        <strong class="font-black text-[#431407]">${r.cropName}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Maydon yuzasi (ga):</span>
                        <strong class="font-black text-[#431407]">${r.ha.toFixed(1)} GA</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Quvurlar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.pipes)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Ulovchi qismlar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.fittings)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Yomg‘irlatish moslamasi:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.sprinklers)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Bosh inshootlar:</span>
                        <strong class="font-extrabold text-[#9A3412]">${formatSum(r.headworks)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Qurilish xarajatlari:</span>
                        <strong class="font-extrabold text-[#431407]">${formatSum(r.construction)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3 bg-white">
                        <span class="font-bold text-slate-600">Boshqa xarajatlar:</span>
                        <strong class="font-extrabold text-[#431407]">${formatSum(r.otherCosts)}</strong>
                    </div>
                    <div class="flex justify-between items-center p-3.5 bg-[#FFF3E6]">
                        <span class="font-black text-[#431407]">Umumiy narx:</span>
                        <strong class="font-black text-[#FF6400] text-sm sm:text-base">${formatSum(r.total)}</strong>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button type="button" onclick="calcShowSprinklerSubsidy('comprehensive')" class="py-2.5 px-3 rounded-xl bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold transition">
                        Keng qamrovli subsidiya
                    </button>
                    <button type="button" onclick="calcShowSprinklerSubsidy('sprinkler')" class="py-2.5 px-3 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white text-xs font-extrabold transition">
                        Sprinkler subsidiya
                    </button>
                    <button type="button" onclick="calcShowSprinklerSubsidy('mobile')" class="py-2.5 px-3 rounded-xl bg-[#9A3412] hover:bg-[#7C2D12] text-white text-xs font-extrabold transition">
                        Mobil subsidiya
                    </button>
                </div>

                ${r.subsidyText ? `
                    <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-900">
                        ${r.subsidyText}
                    </div>
                ` : ''}

                <p class="text-xs text-slate-600 leading-relaxed bg-[#FBF8F1] p-3.5 rounded-2xl border border-[#EADCC5]">
                    Bundan tashqari kredit foizining bir qismi davlat jamg‘armasi shartlarida qoplanishi mumkin. Real xarajatlar loyiha-smeta hujjatlari asosida aniqlanadi.
                </p>

                <button type="button" onclick="calcSendEstimateToTelegram(\`${summary.replace(/`/g, '')}\`)" class="w-full py-3.5 px-4 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition">
                    <i class="fa-brands fa-telegram text-base"></i> Smetani agronomga yuborish
                </button>
            </div>
        `;
        return;
    }

    if (v === 'simple_form') {
        const item = CALC_STATE.selectedCrop;
        if (stepBadge) stepBadge.textContent = `${item.name} • Maydon`;
        if (titleEl) titleEl.textContent = 'Maydon o‘lchamini kiriting';

        body.innerHTML = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-5">
                <div class="w-full py-2.5 px-4 rounded-2xl bg-[#FF6400] text-white text-center font-extrabold text-sm">
                    ${item.name}
                </div>
                <div class="rounded-2xl overflow-hidden border border-[#EADCC5] h-40 bg-slate-900">
                    <img src="${item.image}" alt="${item.name}" onerror="${imgFallback}" class="w-full h-full object-cover">
                </div>
                <div>
                    <label for="simpleHectaresInput" class="block text-xs font-extrabold uppercase text-[#431407] mb-2">
                        Ekin maydoni (GA)
                    </label>
                    <input id="simpleHectaresInput" type="number" min="0.1" step="0.1" value="${CALC_STATE.hectares}" placeholder="Gektarni kiriting"
                           class="w-full px-4 py-3.5 rounded-2xl border-2 border-[#EADCC5] focus:border-[#FF6400] bg-[#FBF8F1] focus:bg-white text-base font-extrabold text-[#431407] outline-none transition">
                </div>
                <button type="button" onclick="calcComputeSimple()" class="w-full py-3.5 px-5 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-calculator"></i> Hisoblash
                </button>
            </div>
        `;
        return;
    }

    if (v === 'simple_result' && CALC_STATE.lastSimpleCalc) {
        const r = CALC_STATE.lastSimpleCalc;
        if (stepBadge) stepBadge.textContent = 'Hisob-kitob • Natija';
        if (titleEl) titleEl.textContent = 'Hisoblash natijalari';

        const summary = `Usul: ${r.methodTitle}\nMaydon yuzasi (ga): ${r.ha.toFixed(1)} GA\nTaxminiy umumiy narx: ${formatSum(r.total)}`;

        body.innerHTML = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-4">
                <div class="w-full py-2.5 px-4 rounded-2xl bg-[#FF6400] text-white text-center font-black text-sm">
                    Hisoblash natijalari
                </div>
                <div class="divide-y divide-[#EADCC5] border border-[#EADCC5] rounded-2xl overflow-hidden text-xs sm:text-sm">
                    <div class="flex justify-between p-3 bg-[#FBF8F1]">
                        <span class="font-bold text-slate-600">Tanlangan usul:</span>
                        <strong class="font-black text-[#431407]">${r.methodTitle}</strong>
                    </div>
                    <div class="flex justify-between p-3 bg-white">
                        <span class="font-bold text-slate-600">Maydon yuzasi (ga):</span>
                        <strong class="font-black text-[#431407]">${r.ha.toFixed(1)} GA</strong>
                    </div>
                    <div class="flex justify-between p-3.5 bg-[#FFF3E6]">
                        <span class="font-black text-[#431407]">Taxminiy umumiy narx:</span>
                        <strong class="font-black text-[#FF6400] text-base">${formatSum(r.total)}</strong>
                    </div>
                </div>
                <button type="button" onclick="calcSendEstimateToTelegram(\`${summary.replace(/`/g, '')}\`)" class="w-full py-3.5 px-4 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition">
                    <i class="fa-brands fa-telegram text-base"></i> Agronomga yuborish
                </button>
            </div>
        `;
        return;
    }

    if (v === 'pond_form' || v === 'pond_result') {
        const p = CALC_STATE.pond;
        if (stepBadge) stepBadge.textContent = 'Hovuz kalkulyatori • Geometrik va moliyaviy smeta';
        if (titleEl) titleEl.textContent = 'Hovuz hajmi va material hisob-kitobi';

        const pondSummary = `Hovuz o‘lchamlari: ${p.length}m x ${p.width}m x chuqurlik ${p.depth}m\nGeomembrana miqdori: ${p.geoArea} m²\nBeton hajmi: ${p.concreteVolume} m³\nHovuz hajmi: ${p.waterVolume} m³\nGeomembrana summasi: ${formatSum(p.geoCost)}\nGeotekstil summasi: ${formatSum(p.textileCost)}\nUmumiy summa: ${formatSum(p.totalCost)}`;

        body.innerHTML = `
            <div class="max-w-2xl mx-auto bg-white rounded-3xl border-2 border-[#EADCC5] p-5 sm:p-6 shadow-sm space-y-5">
                <div class="bg-[#FBF8F1] rounded-2xl border border-[#EADCC5] p-4 space-y-3">
                    <div class="flex items-center justify-between text-xs font-extrabold text-[#431407]">
                        <span>Hovuz kesim va yuza sxemasi</span>
                        <span class="text-[#FF6400]">L=${p.length}m • W=${p.width}m • H=${p.depth}m</span>
                    </div>
                    <svg viewBox="0 0 420 190" class="w-full h-40 bg-white rounded-xl border border-[#EADCC5]">
                        <rect x="40" y="24" width="340" height="142" rx="6" fill="#FFF3E6" stroke="#431407" stroke-width="3"/>
                        <rect x="85" y="52" width="250" height="86" rx="4" fill="#FFEDD5" stroke="#FF6400" stroke-width="2.5"/>
                        <line x1="40" y1="24" x2="85" y2="52" stroke="#9A3412" stroke-width="1.8" stroke-dasharray="4 3"/>
                        <line x1="380" y1="24" x2="335" y2="52" stroke="#9A3412" stroke-width="1.8" stroke-dasharray="4 3"/>
                        <line x1="40" y1="166" x2="85" y2="138" stroke="#9A3412" stroke-width="1.8" stroke-dasharray="4 3"/>
                        <line x1="380" y1="166" x2="335" y2="138" stroke="#9A3412" stroke-width="1.8" stroke-dasharray="4 3"/>

                        <circle cx="210" cy="14" r="10" fill="#FF6400"/>
                        <text x="210" y="18" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">A</text>

                        <circle cx="210" cy="42" r="9" fill="#0284C7"/>
                        <text x="210" y="45" text-anchor="middle" fill="#fff" font-size="10" font-weight="bold">A1</text>

                        <circle cx="396" cy="95" r="10" fill="#431407"/>
                        <text x="396" y="99" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">B</text>

                        <circle cx="352" cy="95" r="9" fill="#059669"/>
                        <text x="352" y="98" text-anchor="middle" fill="#fff" font-size="10" font-weight="bold">B1</text>
                    </svg>

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                        <div class="p-2 rounded-xl bg-white border border-[#EADCC5]">
                            <span class="inline-block w-4 h-4 rounded-full bg-[#FF6400] text-white text-[10px] font-black">A</span>
                            <strong class="ml-1 text-[#431407]">${p.topL} m</strong>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#EADCC5]">
                            <span class="inline-block px-1.5 h-4 rounded-full bg-sky-600 text-white text-[10px] font-black">A1</span>
                            <strong class="ml-1 text-[#431407]">${p.botL} m</strong>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#EADCC5]">
                            <span class="inline-block w-4 h-4 rounded-full bg-[#431407] text-white text-[10px] font-black">B</span>
                            <strong class="ml-1 text-[#431407]">${p.topW} m</strong>
                        </div>
                        <div class="p-2 rounded-xl bg-white border border-[#EADCC5]">
                            <span class="inline-block px-1.5 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black">B1</span>
                            <strong class="ml-1 text-[#431407]">${p.botW} m</strong>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label class="block text-[11px] font-extrabold text-[#431407] mb-1">Hovuz uzunligi (metr)</label>
                        <input id="pondLengthInput" type="number" min="1" step="0.5" value="${p.length}" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#EADCC5] focus:border-[#FF6400] text-sm font-extrabold text-[#431407] outline-none">
                    </div>
                    <div>
                        <label class="block text-[11px] font-extrabold text-[#431407] mb-1">Hovuz kengligi (metr)</label>
                        <input id="pondWidthInput" type="number" min="1" step="0.5" value="${p.width}" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#EADCC5] focus:border-[#FF6400] text-sm font-extrabold text-[#431407] outline-none">
                    </div>
                    <div>
                        <label class="block text-[11px] font-extrabold text-[#431407] mb-1">Hovuz chuqurligi (metr)</label>
                        <input id="pondDepthInput" type="number" min="0.5" step="0.2" value="${p.depth}" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#EADCC5] focus:border-[#FF6400] text-sm font-extrabold text-[#431407] outline-none">
                    </div>
                </div>

                <button type="button" onclick="calcComputePondGeometry()" class="w-full py-3 px-4 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2">
                    <i class="fa-solid fa-ruler-combined"></i> Hisoblash
                </button>

                ${p.calculated ? `
                    <div class="divide-y divide-[#EADCC5] border-2 border-[#EADCC5] rounded-2xl overflow-hidden text-xs sm:text-sm">
                        <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                            <span class="font-bold text-slate-600">Geomembrana miqdori:</span>
                            <strong class="font-black text-[#431407]">${p.geoArea} m²</strong>
                        </div>
                        <div class="flex justify-between items-center p-3 bg-white">
                            <span class="font-bold text-slate-600">Beton hajmi:</span>
                            <strong class="font-black text-[#431407]">${p.concreteVolume} m³</strong>
                        </div>
                        <div class="flex justify-between items-center p-3 bg-[#FFF3E6]">
                            <span class="font-extrabold text-[#9A3412]">Hovuz hajmi:</span>
                            <strong class="font-black text-[#FF6400]">${p.waterVolume} m³</strong>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                            <label class="block text-[11px] font-extrabold text-[#431407] mb-1">Geomembrana narxi (m²)</label>
                            <input id="pondGeoPriceInput" type="number" min="0" step="500" value="${p.geoPrice}" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#EADCC5] focus:border-[#FF6400] text-sm font-extrabold text-[#431407] outline-none">
                        </div>
                        <div>
                            <label class="block text-[11px] font-extrabold text-[#431407] mb-1">Geotekstil narxi (m²)</label>
                            <input id="pondTextilePriceInput" type="number" min="0" step="500" value="${p.textilePrice}" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#EADCC5] focus:border-[#FF6400] text-sm font-extrabold text-[#431407] outline-none">
                        </div>
                    </div>

                    <button type="button" onclick="calcComputePondPrices(true)" class="w-full py-3 px-4 rounded-2xl bg-[#431407] hover:bg-[#7C2D12] text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2">
                        <i class="fa-solid fa-coins text-[#FB923C]"></i> Summa
                    </button>

                    ${p.totalCost > 0 ? `
                        <div class="divide-y divide-[#EADCC5] border-2 border-[#FF6400]/50 rounded-2xl overflow-hidden text-xs sm:text-sm">
                            <div class="flex justify-between items-center p-3 bg-white">
                                <span class="font-bold text-slate-600">Geomembrana summasi:</span>
                                <strong class="font-extrabold text-[#431407]">${formatSum(p.geoCost)}</strong>
                            </div>
                            <div class="flex justify-between items-center p-3 bg-[#FBF8F1]">
                                <span class="font-bold text-slate-600">Geotekstil summasi:</span>
                                <strong class="font-extrabold text-[#431407]">${formatSum(p.textileCost)}</strong>
                            </div>
                            <div class="flex justify-between items-center p-3.5 bg-[#FFF3E6]">
                                <span class="font-black text-[#431407]">Umumiy summa:</span>
                                <strong class="font-black text-[#FF6400] text-base">${formatSum(p.totalCost)}</strong>
                            </div>
                        </div>

                        <button type="button" onclick="calcSendEstimateToTelegram(\`${pondSummary.replace(/`/g, '')}\`)" class="w-full py-3.5 px-4 rounded-2xl bg-[#FF6400] hover:bg-[#D95500] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition">
                            <i class="fa-brands fa-telegram text-base"></i> Hovuz smetasini agronomga yuborish
                        </button>
                    ` : ''}
                ` : ''}
            </div>
        `;
    }
}

function scrollToAboutSection(e) {
    if (e) e.preventDefault();
    switchMainView('home');
    setTimeout(() => {
        document.getElementById('biz-haqimizda-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
}

function switchMainView(view, subCategory = 'Barchasi') {
    const homePanel = document.getElementById('homeStageView');
    const catPanel = document.getElementById('catalogStageView');
    const mainHeader = document.getElementById('mainHeader');
    if (!homePanel || !catPanel) return;

    // Bosh sahifa ham, katalog vitrinasi ham doim ochiq turadi
    homePanel.classList.add('is-visible');
    homePanel.classList.remove('hidden');
    homePanel.style.setProperty('display', 'block', 'important');

    catPanel.classList.add('is-visible');
    catPanel.classList.remove('hidden');
    catPanel.style.setProperty('display', 'block', 'important');

    if (mainHeader) {
        mainHeader.classList.remove('header-hidden');
        mainHeader.style.removeProperty('display');
    }

    if (view === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => { if (bogbonMapInstance) bogbonMapInstance.invalidateSize(); }, 300);
    } else {
        switchCatalogTab(view, subCategory);
        catPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function openAgronomModal() { document.getElementById('agronomContactModal').classList.remove('hidden'); }
function closeAgronomModal() { document.getElementById('agronomContactModal').classList.add('hidden'); }
function sendDirectAgronomMessage() {
    const name = document.getElementById('agroMsgName').value.trim() || "Mijoz";
    const phone = document.getElementById('agroMsgPhone').value.trim() || "Ko‘rsatilmagan";
    const text = document.getElementById('agroMsgText').value.trim();
    if (!text) return showToast("Iltimos, xabar matnini yozing!");
    const msg = `Assalomu alaykum, Javlon Kamolov!\nSayt orqali agronomga murojaat:\n• Ism: ${name}\n• Tel: ${phone}\n• Savol: ${text}`;
    window.open(`https://t.me/Mr_kamolov_571?text=${encodeURIComponent(msg)}`, '_blank');
    closeAgronomModal();
}

// =========================================================================
// 5. BOGBON AGROKOMPLEKS SUN'IY YO'LDOSH XARITASI
// =========================================================================
const BOGBON_GOOGLE_MAPS_URL = "https://www.bing.com/maps?&mepi=0~~Embedded~Address_Link&ty=18&q=Bogbon%20Agrokompleks&ss=ypid.YN1CCB56ADC3D41D1C&ppois=39.706947326660156_67.08136749267578_Bogbon%20Agrokompleks_YN1CCB56ADC3D41D1C~&cp=39.706947~67.081367&v=2&sV=1&FORM=MPSRPL";
const BOGBON_EXACT_COORDS = [39.706947326660156, 67.08136749267578];

let bogbonMapInstance = null, satelliteTileLayer = null, streetTileLayer = null, bogbonMarker = null;

function initBogbonMap() {
    const mapContainer = document.getElementById('bogbonMap');
    if (!mapContainer || typeof L === 'undefined') return;

    if (bogbonMapInstance) {
        setTimeout(() => bogbonMapInstance.invalidateSize(), 200);
        return;
    }

    bogbonMapInstance = L.map('bogbonMap', {
        center: BOGBON_EXACT_COORDS,
        zoom: 17,
        maxZoom: 19,
        zoomControl: false
    });
    L.control.zoom({ position: 'bottomright' }).addTo(bogbonMapInstance);

    satelliteTileLayer = L.layerGroup([
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19,
            attribution: 'Esri Satellite'
        }),
        L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
            maxZoom: 19
        })
    ]);
    streetTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: 'OpenStreetMap'
    });

    satelliteTileLayer.addTo(bogbonMapInstance);

    const icon = L.divIcon({
        className: 'custom-bogbon-marker',
        html: '<div class="bogbon-pin-wrapper"><div class="bogbon-pin-pulse"></div><div class="bogbon-pin-core">B</div></div>',
        iconSize: [44, 44],
        iconAnchor: [22, 22]
    });

    bogbonMarker = L.marker(BOGBON_EXACT_COORDS, { icon }).addTo(bogbonMapInstance);
    bogbonMarker.bindPopup(
        '<div style="text-align:center; padding:2px;">' +
            '<strong style="font-size:13px;">Bogbon Agrokompleks</strong><br>' +
            '<span style="font-size:11px; color:#475569;">Agronom: Javlon Kamolov</span><br>' +
            '<a href="' + BOGBON_GOOGLE_MAPS_URL + '" target="_blank" rel="noopener" ' +
               'style="display:inline-block;margin-top:6px;padding:5px 12px;background:#FF6400;color:#fff;border-radius:8px;font-weight:700;font-size:11px;text-decoration:none;">' +
               'Xaritada ochish ↗' +
            '</a>' +
        '</div>'
    ).openPopup();

    setTimeout(() => bogbonMapInstance.invalidateSize(), 300);
    setTimeout(() => bogbonMapInstance.invalidateSize(), 1000);
}

window.scrollToBogbonMap = function(e) {
    if (e) e.preventDefault();
    switchMainView('home');
    const section = document.getElementById('manzil-section');
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
        zoomToBogbonSatellite();
    }, 450);
};

window.zoomToBogbonSatellite = function() {
    initBogbonMap();
    setMapLayer('satellite');
    if (bogbonMapInstance) {
        bogbonMapInstance.invalidateSize();
        bogbonMapInstance.flyTo(BOGBON_EXACT_COORDS, 18, { animate: true, duration: 1.5 });
        setTimeout(() => bogbonMarker && bogbonMarker.openPopup(), 1200);
    }
};

window.setMapLayer = function(mode) {
    if (!bogbonMapInstance) return;
    const btnSat = document.getElementById('btnMapSat');
    const btnStreet = document.getElementById('btnMapStreet');
    if (mode === 'satellite') {
        bogbonMapInstance.removeLayer(streetTileLayer);
        satelliteTileLayer.addTo(bogbonMapInstance);
        if (btnSat && btnStreet) {
            btnSat.className = "px-2.5 py-1 rounded-lg bg-[#FF6400] text-white text-[11px] font-extrabold";
            btnStreet.className = "px-2.5 py-1 rounded-lg text-white text-[11px] font-bold";
        }
    } else {
        bogbonMapInstance.removeLayer(satelliteTileLayer);
        streetTileLayer.addTo(bogbonMapInstance);
        if (btnSat && btnStreet) {
            btnSat.className = "px-2.5 py-1 rounded-lg bg-[#FF6400] text-white text-[11px] font-extrabold";
            btnStreet.className = "px-2.5 py-1 rounded-lg text-white text-[11px] font-bold";
        }
    }
};

function setLanguage(lang) {
    if (!I18N[lang]) return;
    currentLang = lang;
    localStorage.setItem('bogbon_lang', lang);

    ['uz', 'ru', 'en'].forEach(code => {
        const btn = document.getElementById(`langBtn${code.charAt(0).toUpperCase() + code.slice(1)}`);
        if (btn) {
            btn.className = code === lang
                ? "px-2 py-1 rounded-lg text-[11px] font-extrabold bg-[#FF6400] text-white transition"
                : "px-2 py-1 rounded-lg text-[11px] font-extrabold text-slate-600 hover:text-slate-900 transition";
        }
    });

    const dict = I18N[lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) el.textContent = dict[key];
    });

    const searchInput = document.getElementById('catalogSearchInput');
    if (searchInput && dict.search_placeholder) searchInput.placeholder = dict.search_placeholder;

    const titleEl = document.getElementById('catalogViewTitle');
    if (titleEl && dict[`title_${catalogTab}`]) {
        titleEl.textContent = dict[`title_${catalogTab}`];
    }

    const fertEl = document.getElementById('metricFertCount');
    const chemEl = document.getElementById('metricChemCount');
    const seedsEl = document.getElementById('metricSeedsCount');
    if (fertEl) fertEl.textContent = `${FERTILIZERS_DATA.length} ${dict.types_word}`;
    if (chemEl) chemEl.textContent = `${CHEMICALS_DATA.length} ${dict.types_word}`;
    if (seedsEl) seedsEl.textContent = `${SEEDS_DATA.length} ${dict.types_word}`;

    renderHeroText();
    renderCatalogCategories();
    renderCatalogGrid();
    renderCartDrawer();
    if (typeof renderAgroNews === 'function') renderAgroNews();
}

document.addEventListener('DOMContentLoaded', () => {
    setLanguage(currentLang);
    initHeroCarousel();
    renderCalcStage();
    syncCartBadges();
    initBogbonMap();
    syncProductsFromSupabase(false);
    syncMainHeaderState();
    if (typeof loadAgroNews === 'function') loadAgroNews();
    const searchInput = document.getElementById('catalogSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            catalogSearch = e.target.value.trim().toLowerCase();
            document.getElementById('clearSearchBtn').classList.toggle('hidden', !catalogSearch);
            renderCatalogGrid();
        });
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeIrrigationHubModal();
    }
});

window.addEventListener('load', () => {
    setTimeout(initBogbonMap, 350);
    syncMainHeaderState();
});

window.addEventListener('resize', syncMainHeaderState);

let lastScrollY = window.scrollY;
window.addEventListener('scroll', () => {
    const mainHeader = document.getElementById('mainHeader');
    if (!mainHeader) return;

    if (isMobileViewport() && isCatalogStageActive()) {
        mainHeader.classList.add('header-hidden');
        mainHeader.style.setProperty('display', 'none', 'important');
        return;
    }

    mainHeader.style.removeProperty('display');
    const currentY = window.scrollY;
    if (currentY > 120 && currentY > lastScrollY) {
        mainHeader.classList.add('header-hidden');
    } else if (currentY < lastScrollY || currentY <= 60) {
        mainHeader.classList.remove('header-hidden');
    }
    lastScrollY = currentY;
}, { passive: true });
// =========================================================================
// =========================================================================
// AI AGRONOM MARKAZI (AI Agronom + Suv Kalkulyatori + O'g'it Kalkulyatori)
// =========================================================================
(function () {
    function showModalElement(el, mode = 'flex') {
        if (!el) return false;
        el.classList.remove('hidden', 'is-hidden', 'opacity-0', 'pointer-events-none');
        if (el.id === 'fc-modal-backdrop') {
            el.classList.add('open');
        }
        el.style.display = mode;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.zIndex = '10040';
        document.body.style.overflow = 'hidden';
        return true;
    }

    function hideModalElement(el) {
        if (!el) return;
        if (el.id === 'fc-modal-backdrop') {
            el.classList.remove('open');
        }
        el.classList.add('hidden');
        el.style.display = 'none';
    }

    function syncBodyScroll() {
        const hub = document.getElementById('agroAssistantHubModal');
        const water = document.getElementById('calcModal');
        const fert = document.getElementById('fc-modal-backdrop');
        const scan = document.getElementById('aiScannerModal') || document.getElementById('scannerModal');

        const anyOpen = [hub, water, fert, scan].some(el => {
            if (!el) return false;
            if (el.id === 'fc-modal-backdrop') return el.classList.contains('open');
            return !el.classList.contains('hidden') && el.style.display !== 'none';
        });

        document.body.style.overflow = anyOpen ? 'hidden' : '';
    }

    window.openAgroAssistantHub = function () {
        let modal = document.getElementById('agroAssistantHubModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroAssistantHubModal';
            modal.style.cssText = 'position:fixed;inset:0;z-index:9996;background:rgba(15,23,42,0.68);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:14px;overflow-y:auto;';
            modal.onclick = function (e) {
                if (e.target === modal) window.closeAgroAssistantHub();
            };
            document.body.appendChild(modal);
        }

        if (!document.getElementById('bogbonAiHubStyles')) {
            const st = document.createElement('style');
            st.id = 'bogbonAiHubStyles';
            st.textContent = `
                #bogbonAiHubCard {
                    font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
                    background: #FFFFFF;
                    border-radius: 28px;
                    width: 100%;
                    max-width: 980px;
                    overflow: hidden;
                    box-shadow: 0 28px 70px rgba(15, 23, 42, 0.35);
                    border: 1px solid #E2E8F0;
                    animation: bahPopIn 0.22s ease-out;
                }
                @keyframes bahPopIn {
                    from { opacity: 0; transform: scale(0.96) translateY(8px); }
                    to { opacity: 1; transform: scale(1) translateY(0); }
                }
                .bah-body-grid {
                    display: grid;
                    grid-template-columns: 275px 1fr;
                    gap: 18px;
                    padding: 18px 22px 22px;
                    background: #F8FAFC;
                }
                .bah-cards-3 {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 14px;
                }
                @media (max-width: 880px) {
                    .bah-body-grid { grid-template-columns: 1fr; }
                    .bah-left-banner { min-height: 230px !important; }
                }
                @media (max-width: 680px) {
                    .bah-cards-3 { grid-template-columns: 1fr; }
                }
                .bah-tool-card {
                    position: relative;
                    background: #FFFFFF;
                    border: 1.5px solid #E2E8F0;
                    border-radius: 22px;
                    padding: 18px 14px 14px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    text-align: center;
                    justify-content: space-between;
                    transition: all 0.2s ease;
                    cursor: pointer;
                }
                .bah-tool-card:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 12px 26px rgba(15, 23, 42, 0.08);
                }
                .bah-tool-card.featured {
                    border: 2px solid #22C55E;
                    background: linear-gradient(180deg, #FFFDF7 0%, #FFFFFF 45%);
                }
                .bah-popular-pill {
                    position: absolute;
                    top: -12px;
                    left: 50%;
                    transform: translateX(-50%);
                    background: #16A34A;
                    color: #FFFFFF;
                    font-size: 10.5px;
                    font-weight: 800;
                    padding: 3px 12px;
                    border-radius: 999px;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    white-space: nowrap;
                    box-shadow: 0 4px 10px rgba(22, 163, 74, 0.28);
                }
                .bah-thumb-wrap {
                    position: relative;
                    width: 100%;
                    height: 112px;
                    border-radius: 14px;
                    overflow: hidden;
                    margin: 12px 0 14px;
                    border: 1px solid #E2E8F0;
                    background: #F1F5F9;
                }
                .bah-thumb-wrap img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }
                .bah-action-btn {
                    width: 100%;
                    padding: 10px 14px;
                    border-radius: 999px;
                    border: none;
                    color: #FFFFFF;
                    font-size: 12.5px;
                    font-weight: 800;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 7px;
                    cursor: pointer;
                    transition: all 0.2s;
                }
                .bah-action-btn.green {
                    background: linear-gradient(135deg, #22C55E 0%, #15803D 100%);
                    box-shadow: 0 4px 12px rgba(22, 163, 74, 0.28);
                }
                .bah-action-btn.green:hover { filter: brightness(1.06); }
                .bah-action-btn.blue {
                    background: linear-gradient(135deg, #0EA5E9 0%, #0369A1 100%);
                    box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25);
                }
                .bah-action-btn.blue:hover { filter: brightness(1.06); }
            `;
            document.head.appendChild(st);
        }

        modal.innerHTML = `
            <div id="bogbonAiHubCard">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px;background:#FFFFFF;border-bottom:1px solid #E2E8F0;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
                        <div style="display:flex;align-items:center;gap:9px;padding-right:16px;border-right:1.5px solid #E2E8F0;">
                            <span style="width:36px;height:36px;border-radius:11px;background:#ECFDF5;color:#16A34A;display:flex;align-items:center;justify-content:center;font-size:18px;">
                                <i class="fa-solid fa-leaf"></i>
                            </span>
                            <div style="line-height:1.1;">
                                <div style="font-size:15px;font-weight:900;color:#15803D;letter-spacing:0.3px;">BOG‘BON</div>
                                <div style="font-size:11px;font-weight:700;color:#475569;">Agromarket</div>
                            </div>
                        </div>

                        <div style="display:flex;align-items:center;gap:12px;">
                            <span style="width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#F97316,#EA580C);color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:19px;box-shadow:0 4px 12px rgba(249,115,22,0.3);">
                                <i class="fa-solid fa-robot"></i>
                            </span>
                            <div>
                                <h3 style="margin:0;font-size:18px;font-weight:900;color:#0F172A;line-height:1.2;">AI Agronom Markazi</h3>
                                <div style="font-size:11.5px;font-weight:600;color:#64748B;margin-top:2px;">
                                    Jonli maslahat chati &bull; Kasallik diagnostikasi &bull; O‘g‘itlash va sug‘orish dasturi
                                </div>
                            </div>
                        </div>
                    </div>

                    <button type="button" onclick="window.closeAgroAssistantHub()" style="width:36px;height:36px;border-radius:50%;border:1px solid #E2E8F0;background:#F8FAFC;color:#334155;font-size:15px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;">
                        ✕
                    </button>
                </div>

                <div class="bah-body-grid">
                    <div class="bah-left-banner" style="position:relative;border-radius:22px;overflow:hidden;min-height:390px;padding:22px 18px 16px;display:flex;flex-direction:column;justify-content:space-between;background-image:url('/images/calendar%20home.png');background-size:cover;background-position:center bottom;border:1px solid #BBF7D0;">
                        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(240,249,255,0.95) 0%, rgba(240,253,244,0.82) 44%, rgba(15,23,42,0.12) 100%);"></div>

                        <div style="position:relative;z-index:2;">
                            <h4 style="margin:0 0 8px;font-size:21px;font-weight:900;color:#14532D;line-height:1.2;">
                                Fermerning<br>aqlli yordamchisi
                            </h4>
                            <p style="margin:0 0 12px;font-size:12.5px;font-weight:600;color:#334155;line-height:1.45;">
                                Ekinlaringiz uchun eng yaxshi yechimlarni bir joyda oling!
                            </p>
                            <div style="width:34px;height:3.5px;border-radius:99px;background:#16A34A;"></div>
                        </div>

                        <div style="position:relative;z-index:2;background:rgba(255,255,255,0.94);backdrop-filter:blur(6px);border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 6px 18px rgba(15,23,42,0.12);border:1px solid #DCFCE7;">
                            <span style="width:30px;height:30px;border-radius:10px;background:#16A34A;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">
                                <i class="fa-solid fa-check"></i>
                            </span>
                            <span style="font-size:11px;font-weight:800;color:#1E293B;line-height:1.3;">
                                Tajriba, bilim va zamonaviy texnologiyalar birlashtirilgan
                            </span>
                        </div>
                    </div>

                    <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                        <div class="bah-cards-3" style="padding-top:6px;">
                            <div class="bah-tool-card featured" onclick="window.launchHubTool('scanner', event)">
                                <span class="bah-popular-pill">
                                    <i class="fa-solid fa-star" style="color:#FDE047;font-size:9px;"></i>
                                    Eng mashhur
                                </span>
                                <div style="width:100%;display:flex;flex-direction:column;align-items:center;">
                                    <span style="width:46px;height:46px;border-radius:14px;background:#FFEDD5;color:#EA580C;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:10px;">
                                        <i class="fa-solid fa-robot"></i>
                                    </span>
                                    <div style="font-size:16px;font-weight:900;color:#0F172A;margin-bottom:6px;">AI Agronom</div>
                                    <p style="margin:0;font-size:11.5px;color:#475569;line-height:1.4;min-height:48px;">
                                        O‘simlik kasalliklarini rasm orqali aniqlash va jonli agronom maslahat chati.
                                    </p>
                                    <div class="bah-thumb-wrap">
                                        <img src="/images/ai%20agranom.png" onerror="this.onerror=null;this.src='images/ai%20agranom.png';" alt="AI Agronom">
                                    </div>
                                </div>
                                <button type="button" class="bah-action-btn green" onclick="window.launchHubTool('scanner', event)">
                                    <i class="fa-solid fa-comment-dots"></i>
                                    <span>Boshlash &rarr;</span>
                                </button>
                            </div>

                            <div class="bah-tool-card" onclick="window.launchHubTool('water', event)">
                                <div style="width:100%;display:flex;flex-direction:column;align-items:center;">
                                    <span style="width:46px;height:46px;border-radius:14px;background:#E0F2FE;color:#0284C7;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:10px;">
                                        <i class="fa-solid fa-droplet"></i>
                                    </span>
                                    <div style="font-size:16px;font-weight:900;color:#0F172A;margin-bottom:6px;">Suv kalkulyatori</div>
                                    <p style="margin:0;font-size:11.5px;color:#475569;line-height:1.4;min-height:48px;">
                                        Tomchilatib, yomg‘irlatib sug‘orish va hovuz smetasini hisoblash.
                                    </p>
                                    <div class="bah-thumb-wrap">
                                        <img src="/images/tomchilatib%20sugorish%20home.png" onerror="this.onerror=null;this.src='images/tomchilatib%20sugorish%20home.png';" alt="Suv kalkulyatori">
                                    </div>
                                </div>
                                <button type="button" class="bah-action-btn blue" onclick="window.launchHubTool('water', event)">
                                    <i class="fa-solid fa-calculator"></i>
                                    <span>Hisoblash &rarr;</span>
                                </button>
                            </div>

                            <div class="bah-tool-card" onclick="window.launchHubTool('fertilizer', event)">
                                <div style="width:100%;display:flex;flex-direction:column;align-items:center;">
                                    <span style="width:46px;height:46px;border-radius:14px;background:#DCFCE7;color:#16A34A;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:10px;">
                                        <i class="fa-solid fa-flask"></i>
                                    </span>
                                    <div style="font-size:16px;font-weight:900;color:#0F172A;margin-bottom:6px;">O‘g‘it kalkulyatori</div>
                                    <p style="margin:0;font-size:11.5px;color:#475569;line-height:1.4;min-height:48px;">
                                        46 ta ekin uchun sof NPK me’yor va fizik qop sonini aniqlash.
                                    </p>
                                    <div class="bah-thumb-wrap">
                                        <img src="/images/mineral-ugitlar.jpg" onerror="this.onerror=null;this.src='images/mineral-ugitlar.jpg';" alt="O'g'it kalkulyatori">
                                    </div>
                                </div>
                                <button type="button" class="bah-action-btn green" onclick="window.launchHubTool('fertilizer', event)">
                                    <i class="fa-solid fa-calculator"></i>
                                    <span>Hisoblash &rarr;</span>
                                </button>
                            </div>
                        </div>

                        <div style="position:relative;overflow:hidden;background:linear-gradient(90deg, #FFFFFF 0%, #F0FDF4 65%, #DCFCE7 100%);border:1px solid #BBF7D0;border-radius:18px;padding:12px 16px;display:flex;align-items:center;gap:12px;">
                            <span style="width:38px;height:38px;border-radius:12px;background:#FEF9C3;color:#EAB308;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;border:1px solid #FDE047;">
                                <i class="fa-solid fa-lightbulb"></i>
                            </span>
                            <div style="position:relative;z-index:2;">
                                <div style="font-size:13px;font-weight:900;color:#0F172A;margin-bottom:4px;">Nega AI Agronom Markazi?</div>
                                <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:11.5px;font-weight:700;color:#334155;">
                                    <span style="display:inline-flex;align-items:center;gap:5px;">
                                        <i class="fa-regular fa-circle-check" style="color:#16A34A;"></i> Tez va aniq maslahat
                                    </span>
                                    <span style="display:inline-flex;align-items:center;gap:5px;">
                                        <i class="fa-regular fa-circle-check" style="color:#16A34A;"></i> Amaliy tavsiyalar
                                    </span>
                                    <span style="display:inline-flex;align-items:center;gap:5px;">
                                        <i class="fa-regular fa-circle-check" style="color:#16A34A;"></i> Fermerlar uchun qulay
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    };

    window.closeAgroAssistantHub = function () {
        hideModalElement(document.getElementById('agroAssistantHubModal'));
        syncBodyScroll();
    };

    window.returnToAgroHub = function () {
        hideModalElement(document.getElementById('fc-modal-backdrop'));
        if (typeof window.closeCalculatorSection === 'function') {
            try { window.closeCalculatorSection(); } catch (_) {}
        }

        hideModalElement(document.getElementById('calcModal'));
        if (typeof window.closeCalcModal === 'function') {
            try { window.closeCalcModal(); } catch (_) {}
        }

        const scanModal = document.getElementById('aiScannerModal') || document.getElementById('scannerModal');
        hideModalElement(scanModal);
        if (typeof window.closeScannerModal === 'function') {
            try { window.closeScannerModal(); } catch (_) {}
        }

        window.openAgroAssistantHub();
    };

    window.attachHubBackButtonToModal = function (modalEl) {
        if (!modalEl) return;

        const topbarActions = modalEl.querySelector('.fc-topbar-actions');
        if (topbarActions) {
            if (!topbarActions.querySelector('.bah-back-to-hub-btn')) {
                const backBtn = document.createElement('button');
                backBtn.type = 'button';
                backBtn.className = 'bah-back-to-hub-btn';
                backBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> <span>Markazga qaytish</span>';
                backBtn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:12px;border:1px solid #BBF7D0;background:#ECFDF5;color:#15803D;font-size:13px;font-weight:800;cursor:pointer;transition:all 0.15s;';
                backBtn.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    window.returnToAgroHub();
                };
                topbarActions.insertBefore(backBtn, topbarActions.firstChild);
            }
            topbarActions.querySelectorAll('button:not(.bah-back-to-hub-btn)').forEach(btn => {
                if (btn.dataset.bahCloseBound) return;
                btn.dataset.bahCloseBound = '1';
                btn.addEventListener('click', () => {
                    setTimeout(syncBodyScroll, 40);
                });
            });
            return;
        }

        if (modalEl.querySelector('.bah-back-to-hub-btn')) return;

        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'bah-back-to-hub-btn';
        backBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> <span>Markazga qaytish</span>';
        backBtn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:10px;border:1px solid #BBF7D0;background:#ECFDF5;color:#15803D;font-size:12.5px;font-weight:800;cursor:pointer;margin-right:8px;z-index:50;';
        backBtn.onclick = function (e) {
            e.preventDefault();
            e.stopPropagation();
            window.returnToAgroHub();
        };

        const closeBtn = modalEl.querySelector('button[onclick*="close"], button[onclick*="Close"], #calcBackBtn');
        if (closeBtn && closeBtn.parentElement) {
            closeBtn.parentElement.insertBefore(backBtn, closeBtn);
        } else {
            const innerCard = modalEl.firstElementChild || modalEl;
            backBtn.style.margin = '10px 0 6px 14px';
            innerCard.insertBefore(backBtn, innerCard.firstChild);
        }
    };

    function openToolWithRetry(toolType, attempt = 0) {
        if (toolType === 'scanner') {
            if (attempt === 0 && typeof window.openScannerModal === 'function') {
                try { window.openScannerModal(); } catch (_) {}
            }
            const scanModal = document.getElementById('aiScannerModal')
                || document.getElementById('scannerModal')
                || Array.from(document.querySelectorAll('[id*="scanner" i]')).find(el => el.classList.contains('hidden') || el.style.display === 'flex');

            if (showModalElement(scanModal, 'flex')) {
                window.attachHubBackButtonToModal(scanModal);
                return;
            }
        } else if (toolType === 'water') {
            if (attempt === 0 && typeof window.openCalcModal === 'function') {
                try { window.openCalcModal('menu'); } catch (_) {}
            }
            const waterModal = document.getElementById('calcModal');
            if (showModalElement(waterModal, 'flex')) {
                if (typeof window.renderCalcStage === 'function') window.renderCalcStage();
                window.attachHubBackButtonToModal(waterModal);
                return;
            }
        } else if (toolType === 'fertilizer') {
            if (attempt === 0 && typeof window.openCalculatorSection === 'function') {
                try { window.openCalculatorSection(); } catch (_) {}
            }
            const fcModal = document.getElementById('fc-modal-backdrop');
            if (showModalElement(fcModal, 'flex')) {
                window.attachHubBackButtonToModal(fcModal);
                return;
            }
        }

        if (attempt < 6) {
            setTimeout(() => openToolWithRetry(toolType, attempt + 1), 90);
        } else {
            window.openAgroAssistantHub();
            if (typeof window.showToast === 'function') {
                window.showToast('Bu modul ushbu sahifada topilmadi.');
            }
        }
    }

    window.launchHubTool = function (toolType, e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        hideModalElement(document.getElementById('agroAssistantHubModal'));
        openToolWithRetry(toolType, 0);
    };
})();
