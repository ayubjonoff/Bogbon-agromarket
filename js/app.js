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
        image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=85"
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
        image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1600&q=85"
    },
    {
        badge: "TOMCHILATIB VA YOMG‘IRLATIB SUG‘ORISH TIZIMLARI",
        slogan: {
            uz: "Suv tejovchi zamonaviy texnologiyalar bilan xarajatlarni kamaytiring!",
            ru: "Снижайте затраты с современными водосберегающими технологиями!",
            en: "Reduce costs with modern water-saving irrigation systems!"
        },
        ctaLabel: { uz: "Sug‘orish tizimlari katalogi", ru: "Каталог систем орошения", en: "Irrigation Catalog" },
        ctaTab: "irrigation",
        ctaIcon: "fa-droplet",
        image: "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=1600&q=85"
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
        image: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=1600&q=85"
    }
];
let currentSlideIdx = 0;
let slideInterval = null;

function initHeroCarousel() {
    const wrapper = document.getElementById('heroSlidesWrapper');
    const dots = document.getElementById('heroDots');
    if (!wrapper || !dots) return;

    wrapper.innerHTML = HERO_SLIDES.map((s, i) => `
        <div class="hero-slide absolute inset-0 transition-opacity duration-1000 ease-in-out ${i === 0 ? 'opacity-100' : 'opacity-0'}">
            <img src="${s.image}" alt="Bog'bon Agromarket" class="hero-img w-full h-full object-cover ${i === 0 ? 'animate-ken-burns' : ''}">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/30"></div>
        </div>
    `).join('');

    dots.innerHTML = HERO_SLIDES.map((_, i) => `
        <button type="button" onclick="goToSlide(${i})" class="hero-dot h-2.5 rounded-full transition-all duration-300 ${i === 0 ? 'w-10 bg-orange-400' : 'w-2.5 bg-white/40 hover:bg-white/75'}"></button>
    `).join('');

    renderHeroText();
    startSlideTimer();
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
// 2. SUG'ORISH KALKULYATORI (MODAL)
// =========================================================================
const CALC_DATA = {
    tomchilatib: {
        label: "Tomchilatib sug'orish",
        crops: {
            bog: { name: "Bog'dorchilik (olxo'ri, olma, uzum, gilos)", rate: 24500000, eq: ["Magistral va tarqatuvchi PE/PVX quvurlar", "Ko'p yillik tomizg'ichli shlanglar (16 mm)", "Diskli va gidrotsiklon filtr stansiyasi", "O'g'itlash tuguni (Venturi injektori)", "Bosim regulyatorlari va krantlar"] },
            sabzavot: { name: "Sabzavot va poliz (pomidor, bodring, qovun)", rate: 16800000, eq: ["Layflat egiluvchan magistral shlang", "Mavsumiy tomizg'ichli lenta (drip tape)", "Qum-shag'al va diskli filtr bloki", "Mini-krantlar va ulagichlar to'plami", "O'g'it eritish idishi va injektor"] },
            galla: { name: "G'alla va texnik ekinlar (bug'doy, paxta, makkajo'xori)", rate: 19200000, eq: ["Magistral quvurlar tarmog'i", "Qalin devorli tomizg'ichli lenta", "Avtomatik yuviluvchi filtr tizimi", "Bosim nazorat datchiklari"] }
        }
    },
    yomgirlatib: {
        label: "Yomg'irlatib sug'orish",
        crops: {
            bog: { name: "Ko'chatzor va intensiv bog'lar (mikro-sprinkler)", rate: 26500000, eq: ["Mikro-yomg'irlatgich (mikro-sprinkler) purkagichlar", "Bosim kompensatsiyali klapanlar", "Ikki bosqichli filtr va o'g'itlash tuguni"] },
            sabzavot: { name: "Sabzavot va kartoshka maydonlari", rate: 23000000, eq: ["Mayda dispersiyali sprinkler nasadkalar", "Yuqori bosimli magistral quvurlar", "Filtr stansiyasi va bosim manometrlari"] },
            galla: { name: "Boshoqli don ekinlari (bug'doy, arpa) va beda", rate: 21500000, eq: ["Yuqori bosimli magistral quvurlar", "Aylanuvchi sprinkler purkagichlar va shtativlar", "Bosimni barqarorlashtiruvchi klapanlar", "Filtrlash bloki"] }
        }
    }
};

let calcSystem = 'tomchilatib';

function openCalcModal() {
    recalculateIrrigation();
    document.getElementById('calcModal').classList.remove('hidden');
}
function closeCalcModal() {
    document.getElementById('calcModal').classList.add('hidden');
}

function setCalcSystem(sys) {
    calcSystem = sys;
    const bTomchi = document.getElementById('calcBtnTomchi');
    const bYomgir = document.getElementById('calcBtnYomgir');
    if (sys === 'tomchilatib') {
        bTomchi.className = "p-3.5 rounded-2xl border-2 border-agro-600 bg-agro-50/70 text-left transition";
        bYomgir.className = "p-3.5 rounded-2xl border-2 border-slate-200 hover:border-slate-300 bg-white text-left transition";
    } else {
        bYomgir.className = "p-3.5 rounded-2xl border-2 border-sky-600 bg-sky-50/70 text-left transition";
        bTomchi.className = "p-3.5 rounded-2xl border-2 border-slate-200 hover:border-slate-300 bg-white text-left transition";
    }
    recalculateIrrigation();
}

function syncCalcHectares(val) {
    const num = Math.max(0.5, Number(val) || 1);
    document.getElementById('calcHectareRange').value = Math.min(100, num);
    document.getElementById('calcHectareInput').value = num;
    document.getElementById('calcHectareBadge').textContent = `${num} ga`;
    recalculateIrrigation();
}

function recalculateIrrigation() {
    const cropKey = document.getElementById('calcCropSelect').value;
    const ha = Math.max(0.5, Number(document.getElementById('calcHectareInput').value) || 1);
    const info = CALC_DATA[calcSystem].crops[cropKey];
    const total = Math.round(info.rate * ha);

    document.getElementById('calcTotalOutput').textContent = `${total.toLocaleString('ru-RU')} so'm`;
    document.getElementById('calcPerHaOutput').textContent = `1 gektar uchun o‘rtacha: ${info.rate.toLocaleString('ru-RU')} so'm`;
    document.getElementById('calcEquipmentList').innerHTML = info.eq.map(item => `
        <li class="flex items-start gap-2"><i class="fa-solid fa-circle-check text-agro-600 mt-0.5"></i><span>${item}</span></li>
    `).join('');
}

function sendCalcToTelegram() {
    const cropKey = document.getElementById('calcCropSelect').value;
    const ha = Math.max(0.5, Number(document.getElementById('calcHectareInput').value) || 1);
    const info = CALC_DATA[calcSystem].crops[cropKey];
    const total = Math.round(info.rate * ha);
    const msg = `Assalomu alaykum, Javlon Kamolov!\nSug‘orish kalkulyatori orqali hisob-kitob:\n• Texnologiya: ${CALC_DATA[calcSystem].label}\n• Ekin turi: ${info.name}\n• Maydon: ${ha} gektar\n• Taxminiy smeta: ${total.toLocaleString('ru-RU')} so'm\n\nAniq loyiha va narxlar bo‘yicha maslahat olmoqchi edim.`;
    window.open(`https://t.me/Mr_kamolov_571?text=${encodeURIComponent(msg)}`, '_blank');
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
    if (!homePanel || !catPanel) return;

    if (view === 'home') {
        catPanel.classList.remove('is-visible');
        homePanel.classList.add('is-visible');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => { if (bogbonMapInstance) bogbonMapInstance.invalidateSize(); }, 300);
    } else {
        homePanel.classList.remove('is-visible');
        catPanel.classList.add('is-visible');
        switchCatalogTab(view, subCategory);
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
            btnStreet.className = "px-2.5 py-1 rounded-lg bg-[#FF6400] text-white text-[11px] font-extrabold";
            btnSat.className = "px-2.5 py-1 rounded-lg text-white text-[11px] font-bold";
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
    recalculateIrrigation();
    syncCartBadges();
    initBogbonMap();
    syncProductsFromSupabase(false);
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

window.addEventListener('load', () => {
    setTimeout(initBogbonMap, 350);
});
