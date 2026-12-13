// =========================================================================
// BOG'BON AGROMARKET — 10 KUNLIK AGRO-OB-HAVO MARKAZI (js/weather-widget.js)
// 1-bosqich: Header vidjeti, GPS + Viloyat/Tuman tanlash, LocalStorage kesh, 10 kunlik prognoz
// 2-bosqich: Real API chegaralariga asoslangan Agro-ogohlantirishlar
// 3-bosqich: Suv va O'g'it kalkulyatorlari bilan to'g'ridan-to'g'ri integratsiya
// =========================================================================
(function () {
    const STORAGE_KEY = 'bogbon_agro_weather_v2';
    const CACHE_TTL_MS = 30 * 60 * 1000; // 30 daqiqa kesh

    // O'zbekiston viloyatlari va tumanlari ma'lumotnomasi (GPS o'chirilganda qo'lda tanlash uchun)
    const UZ_REGIONS = {
        "Samarqand viloyati": {
            lat: 39.6542, lon: 66.9597,
            districts: {
                "Jomboy tumani": { lat: 39.7069, lon: 67.0814 },
                "Samarqand shahri": { lat: 39.6542, lon: 66.9597 },
                "Bulung‘ur tumani": { lat: 39.7647, lon: 67.2714 },
                "Ishtixon tumani": { lat: 39.9664, lon: 66.4861 },
                "Kattaqo‘rg‘on tumani": { lat: 39.8989, lon: 66.2561 },
                "Narpay tumani": { lat: 39.9333, lon: 65.9500 },
                "Nurobod tumani": { lat: 39.6083, lon: 66.2861 },
                "Oqdaryo tumani": { lat: 39.8500, lon: 66.7167 },
                "Payariq tumani": { lat: 39.9917, lon: 66.8500 },
                "Pastdarg‘om tumani": { lat: 39.6167, lon: 66.6667 },
                "Paxtachi tumani": { lat: 39.9167, lon: 65.6667 },
                "Qo‘shrabot tumani": { lat: 40.2667, lon: 66.6833 },
                "Tayloq tumani": { lat: 39.6000, lon: 67.1167 },
                "Urgut tumani": { lat: 39.4022, lon: 67.2431 }
            }
        },
        "Toshkent viloyati": {
            lat: 41.2995, lon: 69.2401,
            districts: {
                "Toshkent shahri": { lat: 41.2995, lon: 69.2401 },
                "Qibray tumani": { lat: 41.3897, lon: 69.4650 },
                "Zangiota tumani": { lat: 41.2000, lon: 69.1333 },
                "Yangiyo‘l tumani": { lat: 41.1120, lon: 69.0471 },
                "Chinoz tumani": { lat: 40.9364, lon: 68.7611 },
                "Oqqo‘rg‘on tumani": { lat: 40.8833, lon: 69.0500 },
                "Bo‘ka tumani": { lat: 40.8111, lon: 69.1942 },
                "Piskent tumani": { lat: 40.8972, lon: 69.3500 },
                "Parkent tumani": { lat: 41.2944, lon: 69.6764 },
                "Yuqori Chirchiq": { lat: 41.2667, lon: 69.5333 },
                "O‘rta Chirchiq": { lat: 41.0333, lon: 69.3000 },
                "Quyi Chirchiq": { lat: 40.9500, lon: 69.0000 },
                "Bekobod tumani": { lat: 40.2208, lon: 69.2697 }
            }
        },
        "Farg‘ona viloyati": {
            lat: 40.3842, lon: 71.7843,
            districts: {
                "Farg‘ona shahri": { lat: 40.3842, lon: 71.7843 },
                "Qo‘qon shahri": { lat: 40.5286, lon: 70.9425 },
                "Oltiariq tumani": { lat: 40.3919, lon: 71.4742 },
                "Quva tumani": { lat: 40.5220, lon: 72.0729 },
                "Rishton tumani": { lat: 40.3567, lon: 71.2847 },
                "Beshariq tumani": { lat: 40.4358, lon: 70.6103 },
                "Bag‘dod tumani": { lat: 40.4667, lon: 71.2000 },
                "Uchko‘prik tumani": { lat: 40.5417, lon: 71.0583 }
            }
        },
        "Andijon viloyati": {
            lat: 40.7821, lon: 72.3442,
            districts: {
                "Andijon shahri": { lat: 40.7821, lon: 72.3442 },
                "Asaka tumani": { lat: 40.6415, lon: 72.2387 },
                "Shahrixon tumani": { lat: 40.7133, lon: 72.0571 },
                "Baliqchi tumani": { lat: 40.9000, lon: 71.8500 },
                "Qo‘rg‘ontepa tumani": { lat: 40.7333, lon: 72.7667 },
                "Marhamat tumani": { lat: 40.4833, lon: 72.3167 }
            }
        },
        "Namangan viloyati": {
            lat: 40.9983, lon: 71.6726,
            districts: {
                "Namangan shahri": { lat: 40.9983, lon: 71.6726 },
                "Chust tumani": { lat: 41.0033, lon: 71.2378 },
                "Pop tumani": { lat: 40.8736, lon: 71.1089 },
                "To‘raqo‘rg‘on tumani": { lat: 40.9997, lon: 71.5117 },
                "Uchqo‘rg‘on tumani": { lat: 41.1136, lon: 72.0792 },
                "Kosonsoy tumani": { lat: 41.2500, lon: 71.5500 }
            }
        },
        "Qashqadaryo viloyati": {
            lat: 38.8606, lon: 65.7891,
            districts: {
                "Qarshi shahri": { lat: 38.8606, lon: 65.7891 },
                "Shahrisabz tumani": { lat: 39.0578, lon: 66.8342 },
                "Kitob tumani": { lat: 39.1167, lon: 66.8833 },
                "Koson tumani": { lat: 39.0375, lon: 65.5850 },
                "G‘uzor tumani": { lat: 38.6208, lon: 66.2481 },
                "Chiroqchi tumani": { lat: 39.0333, lon: 66.5667 },
                "Kasbi tumani": { lat: 38.9500, lon: 65.4167 }
            }
        },
        "Surxondaryo viloyati": {
            lat: 37.2242, lon: 67.2783,
            districts: {
                "Termiz shahri": { lat: 37.2242, lon: 67.2783 },
                "Denov tumani": { lat: 38.2675, lon: 67.8989 },
                "Sherobod tumani": { lat: 37.6681, lon: 67.0089 },
                "Jarqo‘rg‘on tumani": { lat: 37.5086, lon: 67.4189 },
                "Qumqo‘rg‘on tumani": { lat: 37.8281, lon: 67.5703 },
                "Sho‘rchi tumani": { lat: 37.9997, lon: 67.7875 }
            }
        },
        "Buxoro viloyati": {
            lat: 39.7747, lon: 64.4286,
            districts: {
                "Buxoro shahri": { lat: 39.7747, lon: 64.4286 },
                "G‘ijduvon tumani": { lat: 40.1000, lon: 64.6833 },
                "Kogon tumani": { lat: 39.7228, lon: 64.5517 },
                "Romitan tumani": { lat: 39.9294, lon: 64.3794 },
                "Vobkent tumani": { lat: 40.0303, lon: 64.5150 },
                "Qorako‘l tumani": { lat: 39.5333, lon: 63.8333 }
            }
        },
        "Navoiy viloyati": {
            lat: 40.0844, lon: 65.3792,
            districts: {
                "Navoiy shahri": { lat: 40.0844, lon: 65.3792 },
                "Karmana tumani": { lat: 40.1333, lon: 65.3667 },
                "Qiziltepa tumani": { lat: 40.0331, lon: 64.8500 },
                "Xatirchi tumani": { lat: 40.0333, lon: 65.9667 },
                "Nurota tumani": { lat: 40.5614, lon: 65.6886 }
            }
        },
        "Jizzax viloyati": {
            lat: 40.1158, lon: 67.8422,
            districts: {
                "Jizzax shahri": { lat: 40.1158, lon: 67.8422 },
                "G‘allaorol tumani": { lat: 40.0258, lon: 67.5964 },
                "Zomin tumani": { lat: 39.9606, lon: 68.3958 },
                "Paxtakor tumani": { lat: 40.3153, lon: 67.9544 },
                "Do‘stlik tumani": { lat: 40.5247, lon: 68.0358 },
                "Baxmal tumani": { lat: 39.7333, lon: 67.9167 }
            }
        },
        "Sirdaryo viloyati": {
            lat: 40.4897, lon: 68.7842,
            districts: {
                "Guliston shahri": { lat: 40.4897, lon: 68.7842 },
                "Sirdaryo tumani": { lat: 40.8436, lon: 68.6617 },
                "Boyovut tumani": { lat: 40.3333, lon: 69.0167 },
                "Mirzaobod tumani": { lat: 40.5167, lon: 68.5833 },
                "Oqoltin tumani": { lat: 40.5667, lon: 68.3333 }
            }
        },
        "Xorazm viloyati": {
            lat: 41.5500, lon: 60.6333,
            districts: {
                "Urganch shahri": { lat: 41.5500, lon: 60.6333 },
                "Xiva tumani": { lat: 41.3783, lon: 60.3639 },
                "Xonqa tumani": { lat: 41.4667, lon: 60.7833 },
                "Hazorasp tumani": { lat: 41.3194, lon: 61.0742 },
                "Shovot tumani": { lat: 41.6558, lon: 60.3025 }
            }
        },
        "Qoraqalpog‘iston Resp.": {
            lat: 42.4619, lon: 59.6166,
            districts: {
                "Nukus shahri": { lat: 42.4619, lon: 59.6166 },
                "Beruniy tumani": { lat: 41.6911, lon: 60.7525 },
                "To‘rtko‘l tumani": { lat: 41.5500, lon: 61.0000 },
                "Qo‘ng‘irot tumani": { lat: 43.0425, lon: 58.8503 },
                "Amudaryo tumani": { lat: 42.1167, lon: 60.0500 }
            }
        }
    };

    const WMO_CODES = {
        0:  { text: "Ochiq osmon", icon: "fa-sun", color: "text-amber-500" },
        1:  { text: "Asosan ochiq", icon: "fa-sun", color: "text-amber-500" },
        2:  { text: "Qisman bulutli", icon: "fa-cloud-sun", color: "text-amber-500" },
        3:  { text: "Bulutli", icon: "fa-cloud", color: "text-slate-500" },
        45: { text: "Tuman", icon: "fa-smog", color: "text-slate-400" },
        48: { text: "Qirovli tuman", icon: "fa-smog", color: "text-sky-400" },
        51: { text: "Yengil shivalama", icon: "fa-cloud-rain", color: "text-sky-500" },
        53: { text: "O‘rtacha shivalama", icon: "fa-cloud-rain", color: "text-sky-600" },
        55: { text: "Kuchli shivalama", icon: "fa-cloud-showers-heavy", color: "text-blue-600" },
        61: { text: "Yengil yomg‘ir", icon: "fa-cloud-rain", color: "text-sky-500" },
        63: { text: "Yomg‘ir", icon: "fa-cloud-showers-heavy", color: "text-blue-600" },
        65: { text: "Kuchli yomg‘ir", icon: "fa-cloud-showers-heavy", color: "text-blue-700" },
        71: { text: "Yengil qor", icon: "fa-snowflake", color: "text-cyan-500" },
        73: { text: "Qor", icon: "fa-snowflake", color: "text-cyan-600" },
        75: { text: "Kuchli qor", icon: "fa-snowflake", color: "text-blue-500" },
        80: { text: "Qisqa yomg‘ir", icon: "fa-cloud-sun-rain", color: "text-sky-500" },
        81: { text: "Jala", icon: "fa-cloud-showers-heavy", color: "text-blue-600" },
        82: { text: "Kuchli jala", icon: "fa-cloud-showers-heavy", color: "text-indigo-600" },
        95: { text: "Momaqaldiroq", icon: "fa-cloud-bolt", color: "text-purple-600" }
    };

    const WEEKDAYS_UZ = ["Yak", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
    const MONTHS_UZ = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];

    let state = {
        lat: 39.7069,
        lon: 67.0814,
        regionName: "Samarqand viloyati",
        districtName: "Jomboy tumani",
        source: "default", // 'gps' | 'manual' | 'default'
        fetchedAt: 0,
        current: null,
        daily: null,
        alerts: [],
        metrics: null
    };

    // Global obyekt: 3-bosqich (Suv va O'g'it kalkulyatorlari) foydalanishi uchun
    window.BOGBON_WEATHER = state;

    function getWmoInfo(code) {
        return WMO_CODES[code] || { text: "O‘zgaruvchan", icon: "fa-cloud-sun", color: "text-amber-500" };
    }

    // Shamol yo'nalishini gradusdan o'zbekcha matnga o'tkazish
    function formatWindDirection(deg) {
        if (deg === null || deg === undefined || isNaN(deg)) return "—";
        const dirs = ["Shimol", "Shimoli-sharq", "Sharq", "Janubi-sharq", "Janub", "Janubi-g‘arb", "G‘arb", "Shimoli-g‘arb"];
        const idx = Math.round(((deg % 360) / 45)) % 8;
        return dirs[idx];
    }

    function formatSunTime(isoStr) {
        if (!isoStr || !isoStr.includes('T')) return "—";
        return isoStr.split('T')[1].slice(0, 5);
    }

    // =========================================================================
    // PROVAYDER SERVIS QATLAMI (Kelajakda API provayderni oson almashtirish uchun)
    // =========================================================================
    const WeatherProviderService = {
        async fetch10DayForecast(lat, lon) {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
                `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m` +
                `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,et0_fao_evapotranspiration` +
                `&timezone=auto&forecast_days=10`;

            const res = await fetch(url);
            if (!res.ok) throw new Error("Ob-havo API javob bermadi");
            return await res.json();
        },

        async reverseGeocode(lat, lon) {
            try {
                const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=uz`;
                const res = await fetch(url);
                if (!res.ok) return null;
                const data = await res.json();
                const district = (data.locality || data.city || "").trim();
                const region = (data.principalSubdivision || "").trim();
                return { district, region };
            } catch (_) {
                return null;
            }
        }
    };

    // =========================================================================
    // 2-BOSQICH: REAL API QIYMATLARIGA ASOSLANGAN AGRO-OGOHLANTIRISHLAR
    // =========================================================================
    function analyzeAgroConditions(current, daily) {
        const alerts = [];
        if (!current || !daily) return { alerts, metrics: null };

        const curWind = Number(current.wind_speed_10m || 0);
        const curHumidity = Number(current.relative_humidity_2m || 0);
        const todayRain = Number(daily.precipitation_sum?.[0] || 0);
        const tomorrowRain = Number(daily.precipitation_sum?.[1] || 0);
        const next3DaysRain = (daily.precipitation_sum || []).slice(0, 3).reduce((a, b) => a + Number(b || 0), 0);
        const maxProb3Days = Math.max(...(daily.precipitation_probability_max || [0]).slice(0, 3).map(Number));
        const minTemp3Days = Math.min(...(daily.temperature_2m_min || [10]).slice(0, 3).map(Number));
        const maxTemp3Days = Math.max(...(daily.temperature_2m_max || [20]).slice(0, 3).map(Number));
        const todayEt0 = Number(daily.et0_fao_evapotranspiration?.[0] || 0);

        // 1. Sovuq xavfi (<= +1°C)
        if (minTemp3Days <= 1) {
            alerts.push({
                level: 'danger',
                icon: 'fa-temperature-arrow-down',
                title: 'Sovuq urish xavfi',
                desc: `Yaqin 3 kunda tungi harorat ${minTemp3Days > 0 ? '+' : ''}${Math.round(minTemp3Days)}°C gacha pasayadi. Issiqsevar ekinlar va ko‘chatlarni himoyalang.`
            });
        }

        // 2. Kuchli shamol (>= 18 km/soat) — Purkash cheklovi
        if (curWind >= 18) {
            alerts.push({
                level: 'warning',
                icon: 'fa-wind',
                title: 'Kuchli shamol — Purkashni kechiktiring',
                desc: `Shamol tezligi ${Math.round(curWind)} km/soat (${formatWindDirection(current.wind_direction_10m)}). Pestitsid va bargdan oziqlantirish samaradorligi pasayadi.`
            });
        }

        // 3. Sezilarli yog'ingarchilik (3 kunda >= 4 mm yoki ehtimol >= 60%)
        if (next3DaysRain >= 4 || maxProb3Days >= 60) {
            alerts.push({
                level: 'info',
                icon: 'fa-cloud-showers-heavy',
                title: 'Yog‘ingarchilik kutilmoqda',
                desc: `Yaqin 3 kunda jami ~${next3DaysRain.toFixed(1)} mm yomg‘ir (ehtimol ${maxProb3Days}%). Sug‘orish rejasini qisqartiring va yuvilib ketuvchi dorilarni sepmang.`
            });
        }

        // 4. Yuqori issiq stressi (>= 36°C)
        if (maxTemp3Days >= 36) {
            alerts.push({
                level: 'warning',
                icon: 'fa-temperature-arrow-up',
                title: 'Yuqori harorat va bug‘lanish',
                desc: `Kunduzgi harorat +${Math.round(maxTemp3Days)}°C gacha ko‘tariladi. Sug‘orishni kechki yoki erta tonggi soatlarga o‘tkazing.`
            });
        }

        // 5. Yuqori namlik (>= 82%) — Zamburug'li kasalliklar xavfi
        if (curHumidity >= 82) {
            alerts.push({
                level: 'info',
                icon: 'fa-bacterium',
                title: 'Yuqori havo namligi',
                desc: `Namlik ${Math.round(curHumidity)}%. Issiqxona va zich ekilgan ekinlarda zamburug‘li kasalliklar (un shudring, fitoftoroz) rivojlanishini kuzating.`
            });
        }

        // Agar xavfli ko'rsatkich bo'lmasa — qulay holat
        if (alerts.length === 0) {
            alerts.push({
                level: 'success',
                icon: 'fa-circle-check',
                title: 'Agrotexnik ishlar uchun qulay sharoit',
                desc: `Shamol mo‘tadil (${Math.round(curWind)} km/soat), yaqin soatlarda kuchli yog‘ingarchilik kutilmaydi. Purkash va o‘g‘itlash ishlari uchun qulay.`
            });
        }

        const metrics = {
            curWind,
            curHumidity,
            todayRain,
            tomorrowRain,
            next3DaysRain: Number(next3DaysRain.toFixed(1)),
            maxProb3Days,
            minTemp3Days,
            maxTemp3Days,
            todayEt0: Number(todayEt0.toFixed(1)),
            isSpraySafe: curWind < 18 && todayRain < 2,
            isRainExpected: next3DaysRain >= 4 || maxProb3Days >= 60
        };

        return { alerts, metrics };
    }

    // =========================================================================
    // KESH BILAN ISHLASH (LocalStorage)
    // =========================================================================
    function loadFromStorage() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.lat && parsed.lon) {
                state = { ...state, ...parsed };
                window.BOGBON_WEATHER = state;
                return true;
            }
        } catch (_) {}
        return false;
    }

    function saveToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            window.BOGBON_WEATHER = state;
        } catch (_) {}
    }

    async function refreshWeatherData(forceFetch) {
        const now = Date.now();
        if (!forceFetch && state.daily && state.current && (now - state.fetchedAt < CACHE_TTL_MS)) {
            updateHeaderPillUI();
            renderModalIfOpen();
            injectCalculatorWeatherBanners();
            return;
        }

        try {
            const data = await WeatherProviderService.fetch10DayForecast(state.lat, state.lon);
            state.current = data.current;
            state.daily = data.daily;
            state.fetchedAt = Date.now();

            const analyzed = analyzeAgroConditions(state.current, state.daily);
            state.alerts = analyzed.alerts;
            state.metrics = analyzed.metrics;

            saveToStorage();
            updateHeaderPillUI();
            renderModalIfOpen();
            injectCalculatorWeatherBanners();
        } catch (err) {
            console.warn("Ob-havo API xatosi:", err);
        }
    }

    // =========================================================================
    // 1. HEADER LOGOTIP YONIGA VIDJET JOYLASHTIRISH (Desktop + Mobil moslashuv)
    // =========================================================================
    function mountHeaderWeatherWidget() {
        const mainHeader = document.getElementById('mainHeader');
        if (!mainHeader || document.getElementById('bogbonWeatherPill')) return;

        const logoLink = mainHeader.querySelector('a[onclick*="switchMainView(\'home\')"]');
        if (!logoLink || !logoLink.parentElement) return;

        const wrap = logoLink.parentElement;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'bogbonWeatherPill';
        btn.title = "10 kunlik Agro-Ob-havo Markazi";
        btn.onclick = function (e) {
            e.preventDefault();
            e.stopPropagation();
            window.openAgroWeatherModal();
        };

        btn.className = "spring-btn inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-sky-50/95 hover:bg-sky-100 border border-sky-200 text-[#431407] shadow-2xs transition cursor-pointer shrink-0";
        btn.innerHTML = `
            <span id="weatherPillIcon" class="w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-white flex items-center justify-center shadow-2xs text-amber-500 text-[11px] sm:text-sm shrink-0">
                <i class="fa-solid fa-cloud-sun"></i>
            </span>
            <span class="leading-tight text-left">
                <span class="flex items-center gap-1">
                    <span id="weatherPillTemp" class="text-[11px] sm:text-xs font-black text-[#431407]">...°C</span>
                    <span id="weatherPillAlertDot" class="hidden w-1.5 h-1.5 rounded-full bg-[#FF6400]" title="Agro-ogohlantirish mavjud"></span>
                </span>
                <span id="weatherPillCity" class="block text-[9px] sm:text-[10px] font-bold text-slate-600 max-w-[68px] sm:max-w-[95px] truncate">Jomboy</span>
            </span>
        `;

        wrap.appendChild(btn);
    }

    function updateHeaderPillUI() {
        const tempEl = document.getElementById('weatherPillTemp');
        const cityEl = document.getElementById('weatherPillCity');
        const iconEl = document.getElementById('weatherPillIcon');
        const alertDot = document.getElementById('weatherPillAlertDot');

        if (tempEl && state.current) {
            const t = Math.round(state.current.temperature_2m);
            tempEl.textContent = `${t > 0 ? '+' : ''}${t}°C`;
        }
        if (cityEl) {
            cityEl.textContent = (state.districtName || state.regionName).replace(/tumani|shahri|viloyati/gi, '').trim();
        }
        if (iconEl && state.current) {
            const info = getWmoInfo(state.current.weather_code);
            iconEl.innerHTML = `<i class="fa-solid ${info.icon} ${info.color}"></i>`;
        }
        if (alertDot) {
            const hasWarning = (state.alerts || []).some(a => a.level === 'danger' || a.level === 'warning');
            alertDot.classList.toggle('hidden', !hasWarning);
        }
    }

    // =========================================================================
    // GPS GEOLOKATSIYA VA QO'LDA HUDUD TANLASH
    // =========================================================================
    window.requestGpsAgroWeather = function (showFeedback) {
        if (!navigator.geolocation) {
            if (showFeedback && typeof window.showToast === 'function') {
                window.showToast("Brauzeringiz GPS joylashuvni qo‘llab-quvvatlamaydi");
            }
            refreshWeatherData(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const newLat = Number(pos.coords.latitude.toFixed(4));
                const newLon = Number(pos.coords.longitude.toFixed(4));
                state.lat = newLat;
                state.lon = newLon;
                state.source = 'gps';

                const geo = await WeatherProviderService.reverseGeocode(newLat, newLon);
                if (geo) {
                    if (geo.district) state.districtName = geo.district;
                    if (geo.region) state.regionName = geo.region;
                }

                await refreshWeatherData(true);
                if (showFeedback && typeof window.showToast === 'function') {
                    window.showToast(`GPS aniqlandi: ${state.districtName}`);
                }
            },
            () => {
                refreshWeatherData(false);
                if (showFeedback && typeof window.showToast === 'function') {
                    window.showToast("GPS ruxsati berilmadi. Quyidan viloyat va tumanni tanlang.");
                }
            },
            { timeout: 7000, maximumAge: 600000 }
        );
    };

    window.onAgroWeatherRegionChange = function (regionName) {
        const regObj = UZ_REGIONS[regionName];
        if (!regObj) return;
        const firstDistrict = Object.keys(regObj.districts)[0];
        const coords = regObj.districts[firstDistrict];

        state.regionName = regionName;
        state.districtName = firstDistrict;
        state.lat = coords.lat;
        state.lon = coords.lon;
        state.source = 'manual';

        refreshWeatherData(true);
    };

    window.onAgroWeatherDistrictChange = function (districtName) {
        const regObj = UZ_REGIONS[state.regionName];
        if (!regObj || !regObj.districts[districtName]) return;
        const coords = regObj.districts[districtName];

        state.districtName = districtName;
        state.lat = coords.lat;
        state.lon = coords.lon;
        state.source = 'manual';

        refreshWeatherData(true);
    };

    // =========================================================================
    // KENGAYTIRILGAN 10 KUNLIK AGRO-OB-HAVO MARKAZI (MODAL)
    // =========================================================================
    window.openAgroWeatherModal = function () {
        let modal = document.getElementById('agroWeatherCenterModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroWeatherCenterModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5';
            modal.onclick = function (e) {
                if (e.target === modal) window.closeAgroWeatherModal();
            };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');
        renderModalIfOpen();

        if (!state.daily) {
            refreshWeatherData(true);
        }
    };

    window.closeAgroWeatherModal = function () {
        const modal = document.getElementById('agroWeatherCenterModal');
        if (modal) modal.classList.add('hidden');
    };

    function renderModalIfOpen() {
        const modal = document.getElementById('agroWeatherCenterModal');
        if (!modal || modal.classList.contains('hidden')) return;

        const cur = state.current;
        const daily = state.daily;
        const curInfo = cur ? getWmoInfo(cur.weather_code) : { text: "Yuklanmoqda", icon: "fa-sun", color: "text-amber-500" };
        const updatedTimeStr = state.fetchedAt
            ? new Date(state.fetchedAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
            : '—';

        // Viloyat va tuman select opsiyalari
        const regionOptions = Object.keys(UZ_REGIONS).map(reg =>
            `<option value="${reg}" ${reg === state.regionName ? 'selected' : ''}>${reg}</option>`
        ).join('');

        const activeRegionObj = UZ_REGIONS[state.regionName] || UZ_REGIONS["Samarqand viloyati"];
        const districtOptions = Object.keys(activeRegionObj.districts).map(dist =>
            `<option value="${dist}" ${dist === state.districtName ? 'selected' : ''}>${dist}</option>`
        ).join('');

        // Agro-ogohlantirishlar HTML
        const alertStyles = {
            danger:  "bg-rose-50 border-rose-200 text-rose-950 icon-rose-600",
            warning: "bg-amber-50 border-amber-200 text-amber-950 icon-amber-600",
            info:    "bg-sky-50 border-sky-200 text-sky-950 icon-sky-600",
            success: "bg-emerald-50 border-emerald-200 text-emerald-950 icon-emerald-600"
        };

        const alertsHtml = (state.alerts || []).map(a => {
            const st = alertStyles[a.level] || alertStyles.info;
            const iconColor = a.level === 'danger' ? 'text-rose-600' : a.level === 'warning' ? 'text-amber-600' : a.level === 'success' ? 'text-emerald-600' : 'text-sky-600';
            return `
                <div class="p-3 rounded-2xl border ${st} flex items-start gap-2.5">
                    <i class="fa-solid ${a.icon} ${iconColor} text-sm mt-0.5 shrink-0"></i>
                    <div class="space-y-0.5">
                        <div class="text-xs font-black">${a.title}</div>
                        <p class="text-[11px] leading-relaxed opacity-90">${a.desc}</p>
                    </div>
                </div>
            `;
        }).join('');

        // 10 kunlik jadval HTML
        let forecastRowsHtml = '';
        if (daily && Array.isArray(daily.time)) {
            forecastRowsHtml = daily.time.map((dateStr, idx) => {
                const d = new Date(dateStr + 'T00:00:00');
                const dayTitle = idx === 0 ? "Bugun" : idx === 1 ? "Ertaga" : `${d.getDate()}-${MONTHS_UZ[d.getMonth()]} (${WEEKDAYS_UZ[d.getDay()]})`;
                const wInfo = getWmoInfo(daily.weather_code[idx]);
                const tMax = Math.round(daily.temperature_2m_max[idx]);
                const tMin = Math.round(daily.temperature_2m_min[idx]);
                const rainMm = Number(daily.precipitation_sum[idx] || 0).toFixed(1);
                const rainProb = daily.precipitation_probability_max ? daily.precipitation_probability_max[idx] : 0;
                const windMax = Math.round(daily.wind_speed_10m_max[idx] || 0);
                const windDir = formatWindDirection(daily.wind_direction_10m_dominant?.[idx]);
                const et0Val = Number(daily.et0_fao_evapotranspiration?.[idx] || 0).toFixed(1);
                const sunrise = formatSunTime(daily.sunrise?.[idx]);
                const sunset = formatSunTime(daily.sunset?.[idx]);

                return `
                    <div class="p-3 rounded-2xl ${idx === 0 ? 'bg-[#FFF3E6] border-2 border-[#FF6400]/70' : 'bg-white border border-[#EADCC5]'} space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5 min-w-[130px]">
                                <div class="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-base ${wInfo.color} shrink-0">
                                    <i class="fa-solid ${wInfo.icon}"></i>
                                </div>
                                <div>
                                    <div class="text-xs font-black text-[#431407]">${dayTitle}</div>
                                    <div class="text-[10px] font-semibold text-slate-500">${wInfo.text}</div>
                                </div>
                            </div>

                            <div class="flex items-center gap-3 text-[11px] font-bold">
                                <span class="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700" title="Yog‘ingarchilik ehtimoli va miqdori">
                                    <i class="fa-solid fa-droplet text-[10px]"></i> ${rainProb}% • ${rainMm} mm
                                </span>
                                <span class="hidden md:inline-flex items-center gap-1 text-slate-600" title="Shamol tezligi va yo‘nalishi">
                                    <i class="fa-solid fa-wind text-[10px]"></i> ${windMax} km/s (${windDir})
                                </span>
                            </div>

                            <div class="text-right shrink-0">
                                <span class="text-xs sm:text-sm font-black text-[#FF6400]">${tMax > 0 ? '+' : ''}${tMax}°</span>
                                <span class="text-slate-300 mx-0.5">/</span>
                                <span class="text-xs font-extrabold text-sky-700">${tMin > 0 ? '+' : ''}${tMin}°</span>
                            </div>
                        </div>

                        <div class="pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold text-slate-500">
                            <span class="md:hidden"><i class="fa-solid fa-wind text-slate-400"></i> Shamol: ${windMax} km/s (${windDir})</span>
                            <span><i class="fa-solid fa-sun text-amber-400"></i> Quyosh: ${sunrise} — ${sunset}</span>
                            <span title="Tuproq va o‘simlikdan kunlik bug‘lanish"><i class="fa-solid fa-water text-emerald-500"></i> Bug‘lanish (ET₀): <strong>${et0Val} mm</strong></span>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            forecastRowsHtml = `<div class="py-10 text-center text-xs font-bold text-slate-500">10 kunlik prognoz ma’lumotlari yuklanmoqda...</div>`;
        }

        const sourceBadge = state.source === 'gps'
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold"><i class="fa-solid fa-location-dot"></i> GPS orqali</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold"><i class="fa-solid fa-map-pin"></i> Tanlangan hudud</span>`;

        modal.innerHTML = `
            <div class="bg-[#FBF8F1] rounded-3xl max-w-3xl w-full shadow-2xl border-2 border-[#EADCC5] overflow-hidden animate-modal max-h-[92vh] flex flex-col">
                <!-- Sarlavha -->
                <div class="px-5 py-4 bg-white border-b border-[#EADCC5] flex items-center justify-between gap-2 shrink-0">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-[#FF6400] text-white flex items-center justify-center shadow-sm">
                            <i class="fa-solid fa-cloud-sun-rain text-base"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-2 flex-wrap">
                                <h3 class="text-base sm:text-lg font-black text-[#431407]">Ob-havo va Agroprognoz</h3>
                                ${sourceBadge}
                            </div>
                            <p class="text-[11px] font-semibold text-slate-500">10 kunlik prognoz • Oxirgi yangilanish: ${updatedTimeStr}</p>
                        </div>
                    </div>
                    <button type="button" onclick="window.closeAgroWeatherModal()"
                            class="spring-btn w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 flex items-center justify-center transition">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <!-- Ichki kontent -->
                <div class="p-4 sm:p-5 overflow-y-auto custom-scroll space-y-4">
                    <!-- Hududni tanlash paneli (GPS + Viloyat -> Tuman) -->
                    <div class="bg-white rounded-2xl p-3 border border-[#EADCC5] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div class="sm:col-span-4">
                            <select onchange="window.onAgroWeatherRegionChange(this.value)"
                                    class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#431407] outline-none focus:border-[#FF6400]">
                                ${regionOptions}
                            </select>
                        </div>
                        <div class="sm:col-span-4">
                            <select onchange="window.onAgroWeatherDistrictChange(this.value)"
                                    class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#431407] outline-none focus:border-[#FF6400]">
                                ${districtOptions}
                            </select>
                        </div>
                        <div class="sm:col-span-4">
                            <button type="button" onclick="window.requestGpsAgroWeather(true)"
                                    class="spring-btn w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-2xs transition">
                                <i class="fa-solid fa-location-crosshairs"></i> GPS aniqlash
                            </button>
                        </div>
                    </div>

                    <!-- Bugungi joriy ob-havo kartasi -->
                    ${cur && daily ? `
                    <div class="bg-gradient-to-r from-[#431407] to-[#7C2D12] text-white rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                        <div class="flex items-center gap-3.5">
                            <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-3xl text-amber-300">
                                <i class="fa-solid ${curInfo.icon}"></i>
                            </div>
                            <div>
                                <span class="text-[11px] font-bold text-orange-200 block">${state.districtName}, ${state.regionName}</span>
                                <div class="text-2xl sm:text-3xl font-black">${Math.round(cur.temperature_2m) > 0 ? '+' : ''}${Math.round(cur.temperature_2m)}°C</div>
                                <span class="text-xs font-semibold text-white/90">${curInfo.text} • Yuqori: +${Math.round(daily.temperature_2m_max[0])}° / Past: ${Math.round(daily.temperature_2m_min[0])}°</span>
                            </div>
                        </div>

                        <div class="grid grid-cols-3 gap-2 text-center">
                            <div class="bg-white/10 px-3 py-2 rounded-xl">
                                <span class="block text-[10px] text-orange-200">Namlik</span>
                                <span class="text-xs sm:text-sm font-black">${cur.relative_humidity_2m}%</span>
                            </div>
                            <div class="bg-white/10 px-3 py-2 rounded-xl">
                                <span class="block text-[10px] text-orange-200">Shamol</span>
                                <span class="text-xs sm:text-sm font-black">${Math.round(cur.wind_speed_10m)} km/s</span>
                            </div>
                            <div class="bg-white/10 px-3 py-2 rounded-xl">
                                <span class="block text-[10px] text-orange-200">ET₀ bug‘l.</span>
                                <span class="text-xs sm:text-sm font-black">${Number(daily.et0_fao_evapotranspiration?.[0] || 0).toFixed(1)} mm</span>
                            </div>
                        </div>
                    </div>
                    ` : ''}

                    <!-- 2-bosqich: Agro-ogohlantirishlar -->
                    <div class="space-y-2">
                        ${alertsHtml}
                    </div>

                    <!-- 10 kunlik prognoz ro'yxati -->
                    <div class="space-y-2">
                        <div class="flex items-center justify-between px-1">
                            <span class="text-xs font-black uppercase tracking-wider text-[#431407]">10 kunlik batafsil agroprognoz</span>
                            <span class="text-[10px] font-bold text-slate-400">Kunduz / Tun</span>
                        </div>
                        <div class="space-y-2">
                            ${forecastRowsHtml}
                        </div>
                    </div>

                    <!-- 3-bosqich: Kalkulyatorlarga tezkor o'tish tugmalari -->
                    <div class="pt-2 border-t border-[#EADCC5] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button type="button" onclick="window.closeAgroWeatherModal(); if(typeof openCalcModal==='function') openCalcModal();"
                                class="spring-btn py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition">
                            <i class="fa-solid fa-droplet"></i> Ob-havoga mos sug‘orish hisobi
                        </button>
                        <button type="button" onclick="window.closeAgroWeatherModal(); if(typeof openCalculatorSection==='function') openCalculatorSection();"
                                class="spring-btn py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition">
                            <i class="fa-solid fa-flask"></i> O‘g‘itlash me’yorini hisoblash
                        </button>
                    </div>

                    <p class="text-[10px] text-slate-400 text-center">
                        Eslatma: 10 kunlik prognozning keyingi kunlari taxminiy xarakterga ega. Yakuniy agrotexnik qaror ekin turi va tuproq sharoitiga qarab qabul qilinadi.
                    </p>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 3-BOSQICH: SUV VA O'G'IT KALKULYATORLARI BILAN OB-HAVO INTEGRATSIYASI
    // =========================================================================
    function injectCalculatorWeatherBanners() {
        if (!state.metrics || !state.current) return;
        const m = state.metrics;

        // 1) O'g'it kalkulyatori ichiga ob-havo tavsiyasini qo'shish
        const fertRoot = document.getElementById('fertilizer-calculator-root');
        if (fertRoot && !document.getElementById('fertWeatherAdviceBox')) {
            const fertBanner = document.createElement('div');
            fertBanner.id = 'fertWeatherAdviceBox';
            fertBanner.className = 'mb-4 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs';
            fertBanner.innerHTML = `
                <div class="flex items-start gap-2.5">
                    <i class="fa-solid fa-cloud-sun text-sky-600 text-base mt-0.5"></i>
                    <div>
                        <strong class="text-[#431407]">${state.districtName} ob-havosi (${Math.round(state.current.temperature_2m)}°C):</strong>
                        <span class="text-slate-700">
                            ${m.isRainExpected
                                ? `Yaqin 3 kunda ~${m.next3DaysRain} mm yomg‘ir kutilmoqda — ildizdan oziqlantirish uchun qulay, lekin bargdan purkashni yomg‘irdan keyinga qoldiring.`
                                : m.isSpraySafe
                                    ? `Shamol mo‘tadil (${Math.round(m.curWind)} km/soat) — bargdan (suspenziya/xelat) va ildizdan oziqlantirish uchun qulay.`
                                    : `Shamol tezligi ${Math.round(m.curWind)} km/soat — bargdan purkash o‘rniga ildizdan (fertigatsiya) oziqlantirish tavsiya etiladi.`}
                        </span>
                    </div>
                </div>
                <button type="button" onclick="window.openAgroWeatherModal()" class="text-[11px] font-extrabold text-sky-700 hover:underline shrink-0">
                    10 kunlik prognoz →
                </button>
            `;
            fertRoot.insertAdjacentElement('beforebegin', fertBanner);
        }

        // 2) Suv kalkulyatori oynasi ochilganda ET0 va yomg'ir ko'rsatkichini ko'rsatish
        const calcStage = document.getElementById('calcStageBody');
        if (calcStage && !document.getElementById('waterCalcWeatherBanner')) {
            const waterBanner = document.createElement('div');
            waterBanner.id = 'waterCalcWeatherBanner';
            waterBanner.className = 'p-3.5 rounded-2xl bg-[#FFF3E6] border border-[#FDBA74] flex flex-wrap items-center justify-between gap-2 text-xs';
            waterBanner.innerHTML = `
                <div class="flex items-start gap-2.5">
                    <i class="fa-solid fa-droplet text-[#FF6400] text-base mt-0.5"></i>
                    <div>
                        <strong class="text-[#431407]">${state.districtName} agro-namlik ko‘rsatkichi:</strong>
                        <span class="text-slate-700">
                            Kunlik bug‘lanish (ET₀): <strong>${m.todayEt0} mm</strong> • Yaqin 3 kunlik yomg‘ir: <strong>${m.next3DaysRain} mm</strong>.
                            ${m.isRainExpected ? "Kutilayotgan yog‘ingarchilik hisobiga sug‘orish me’yorini 20–30% ga kamaytirish mumkin." : "Yog‘ingarchilik kutilmayapti, to‘liq sug‘orish me’yori tavsiya etiladi."}
                        </span>
                    </div>
                </div>
                <button type="button" onclick="window.openAgroWeatherModal()" class="text-[11px] font-extrabold text-[#FF6400] hover:underline shrink-0">
                    Batafsil →
                </button>
            `;
            calcStage.insertAdjacentElement('afterbegin', waterBanner);
        }
    }

    // Kalkulyatorlar ochilganda bannerni avtomatik ulash
    function hookCalculators() {
        const origOpenCalc = window.openCalcModal;
        if (typeof origOpenCalc === 'function') {
            window.openCalcModal = function (...args) {
                const res = origOpenCalc.apply(this, args);
                setTimeout(injectCalculatorWeatherBanners, 100);
                return res;
            };
        }

        const origOpenFert = window.openCalculatorSection;
        if (typeof origOpenFert === 'function') {
            window.openCalculatorSection = function (...args) {
                const res = origOpenFert.apply(this, args);
                setTimeout(injectCalculatorWeatherBanners, 100);
                return res;
            };
        }
    }

    function init() {
        mountHeaderWeatherWidget();
        hookCalculators();

        const hasCachedLocation = loadFromStorage();
        if (hasCachedLocation) {
            updateHeaderPillUI();
            refreshWeatherData(false);
        } else {
            // Birinchi marta kirganda GPS so'raydi, ruxsat berilmasa Jomboy ko'rsatiladi
            window.requestGpsAgroWeather(false);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
