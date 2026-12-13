// =========================================================================
// BOG'BON AGROMARKET — POPUP AGRO-KALENDAR VA LIVE ANIMATSIYALI OB-HAVO
// (js/agro-calendar.js)
// =========================================================================
(function () {
    const STORE_KEYS = {
        LOCATION: 'bogbon_auto_location_v10',
        WEATHER_CACHE: 'bogbon_weather_cache_v10',
        FIELDS: 'bogbon_farmer_fields_v10',
        CUSTOM_EVENTS: 'bogbon_custom_events_v10',
        DONE_TASKS: 'bogbon_done_tasks_v10',
        NOTES: 'bogbon_farmer_notes_v10'
    };

    const CACHE_TTL_MS = 15 * 60 * 1000;
    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
    const WEEKDAYS_UZ_SHORT = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];

    // GitHub images/ papkasiga yuklangan rasmlar + zaxira rasmlar
    const PHOTOS = {
        heroBanner: "images/calendar%20home.png",
        bottomBanner: "images/calendar%20ost.png",
        fallbackHero: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80",
        fallbackBottom: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80",
        wheat: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80",
        soilPlant: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=400&q=80",
        fertilizer: "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=400&q=80",
        irrigation: "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=400&q=80",
        tomato: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=400&q=80",
        orchard: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=400&q=80"
    };

    const UZ_LOCATIONS = {
        "Samarqand viloyati": {
            lat: 39.6542, lon: 66.9597,
            districts: {
                "Jomboy tumani": [39.6989, 67.0933],
                "Ishtixon tumani": [39.9664, 66.4861],
                "Samarqand shahri": [39.6542, 66.9597],
                "Urgut tumani": [39.4022, 67.2431],
                "Pastdarg‘om tumani": [39.6156, 66.6525],
                "Bulung‘ur tumani": [39.7647, 67.2714],
                "Kattaqo‘rg‘on tumani": [39.8989, 66.2561],
                "Oqdaryo tumani": [39.8569, 66.7167],
                "Payariq tumani": [39.9906, 66.8439],
                "Narpay tumani": [39.9261, 65.9486]
            }
        },
        "Toshkent viloyati": { lat: 41.3111, lon: 69.2797, districts: { "Toshkent tumani": [41.39, 69.24], "Zangiota tumani": [41.20, 69.14], "Qibray tumani": [41.38, 69.46], "Yangiyo‘l tumani": [41.11, 69.05], "Bo‘stonliq tumani": [41.58, 69.77] } },
        "Andijon viloyati": { lat: 40.7821, lon: 72.3442, districts: { "Andijon tumani": [40.80, 72.35], "Asaka tumani": [40.64, 72.24], "Shahrixon tumani": [40.71, 72.05] } },
        "Farg‘ona viloyati": { lat: 40.3842, lon: 71.7843, districts: { "Farg‘ona tumani": [40.38, 71.78], "Quva tumani": [40.52, 72.07], "Oltiariq tumani": [40.39, 71.47] } },
        "Namangan viloyati": { lat: 40.9983, lon: 71.6726, districts: { "Namangan tumani": [41.00, 71.67], "Chust tumani": [41.00, 71.23], "To‘raqo‘rg‘on tumani": [40.99, 71.51] } },
        "Buxoro viloyati": { lat: 39.7747, lon: 64.4286, districts: { "Buxoro tumani": [39.77, 64.42], "G‘ijduvon tumani": [40.10, 64.68], "Romitan tumani": [39.93, 64.38] } },
        "Qashqadaryo viloyati": { lat: 38.8606, lon: 65.7891, districts: { "Qarshi tumani": [38.86, 65.78], "Shahrisabz tumani": [39.05, 66.83], "Kitob tumani": [39.12, 66.88] } },
        "Surxondaryo viloyati": { lat: 37.2242, lon: 67.2783, districts: { "Termiz tumani": [37.22, 67.27], "Denov tumani": [38.26, 67.89], "Jarqo‘rg‘on tumani": [37.50, 67.41] } },
        "Jizzax viloyati": { lat: 40.1158, lon: 67.8422, districts: { "Jizzax tumani": [40.11, 67.84], "G‘allaorol tumani": [40.02, 67.59], "Zomin tumani": [39.96, 68.39] } },
        "Sirdaryo viloyati": { lat: 40.4897, lon: 68.7842, districts: { "Guliston tumani": [40.48, 68.78], "Sirdaryo tumani": [40.84, 68.66], "Mirzaobod tumani": [40.50, 68.55] } },
        "Navoiy viloyati": { lat: 40.0844, lon: 65.3792, districts: { "Karmana tumani": [40.13, 65.36], "Qiziltepa tumani": [40.03, 64.85], "Xatirchi tumani": [40.03, 65.96] } },
        "Xorazm viloyati": { lat: 41.5500, lon: 60.6333, districts: { "Urganch tumani": [41.55, 60.63], "Xiva tumani": [41.37, 60.36], "Xonqa tumani": [41.47, 60.78] } },
        "Qoraqalpog‘iston": { lat: 42.4619, lon: 59.6166, districts: { "Nukus tumani": [42.46, 59.61], "To‘rtko‘l tumani": [41.55, 61.00], "Beruniy tumani": [41.69, 60.75] } }
    };

    function findNearestUzLocation(lat, lon) {
        let bestRegion = "Samarqand viloyati";
        let bestDistrict = "Jomboy tumani";
        let minDist = Infinity;
        Object.entries(UZ_LOCATIONS).forEach(([regName, regObj]) => {
            Object.entries(regObj.districts || {}).forEach(([distName, coords]) => {
                const dLat = lat - coords[0];
                const dLon = lon - coords[1];
                const distSq = dLat * dLat + dLon * dLon;
                if (distSq < minDist) {
                    minDist = distSq;
                    bestRegion = regName;
                    bestDistrict = distName;
                }
            });
        });
        return { region: bestRegion, district: bestDistrict };
    }

    // 46 TA EKIN KATALOGI
    const ALL_46_CROPS = [
        { id: "kuzgi_bugdoy", name: "Kuzgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N180 P90 K60", cycleDays: 245, varieties: "Yumshoq bug‘doy, Timiryazevka 150, Yelanchik, Alekseyvich, Graf" },
        { id: "bahorgi_bugdoy", name: "Bahorgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N140 P80 K50", cycleDays: 115, varieties: "Sanzar-4, Hazrati Bashir" },
        { id: "arpa", name: "Arpa (kuzgi / bahorgi)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N120 P70 K45", cycleDays: 210, varieties: "Lalmikor, Qizilqo‘rg‘on" },
        { id: "makkajo_don", name: "Makkajo‘xori (don uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N200 P100 K80", cycleDays: 125, varieties: "O‘zbekiston-306, Qorasuv-350" },
        { id: "makkajo_silos", name: "Makkajo‘xori (silos uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N220 P100 K90", cycleDays: 105, varieties: "Vatan, Perejaslavskiy" },
        { id: "sholi", name: "Sholi", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N180 P90 K90", cycleDays: 120, varieties: "Avangard, Lazurniy, Iskandar" },
        { id: "mosh", name: "Mosh", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N40 P70 K50", cycleDays: 75, varieties: "Durdona, Marjon, Zilola" },
        { id: "loviya", name: "Loviya", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N45 P75 K55", cycleDays: 85, varieties: "Ravot, Mahalliy oq" },
        { id: "noxat", name: "No‘xat", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N35 P65 K45", cycleDays: 95, varieties: "Yulduz, Umid" },
        { id: "soya", name: "Soya", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N60 P90 K60", cycleDays: 115, varieties: "Do‘stlik, Orzu, Nafis" },
        { id: "goza", name: "G‘o‘za (Paxta)", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N200 P140 K100", cycleDays: 145, varieties: "S-6524, Buxoro-102, Andijon-36, Porloq-4" },
        { id: "kungaboqar", name: "Kungaboqar", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N100 P80 K80", cycleDays: 110, varieties: "Jahongir, Rodnik" },
        { id: "qand_lavlagi", name: "Qand lavlagi", group: "texnik", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N180 P120 K140", cycleDays: 150, varieties: "Bordo, Yaltushkovskaya" },
        { id: "tamaki", name: "Tamaki", group: "texnik", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N110 P90 K120", cycleDays: 130, varieties: "Dyubek, Izmir" },
        { id: "raps", name: "Raps (moyli)", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N150 P80 K70", cycleDays: 220, varieties: "Neman, Loris" },
        { id: "kunjut", name: "Kunjut", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N70 P60 K50", cycleDays: 100, varieties: "Toshkent-122, Qora-shahzoda" },
        { id: "kartoshka", name: "Kartoshka", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N160 P120 K180", cycleDays: 95, varieties: "Gala, Arizona, Pikasso, Sante" },
        { id: "pomidor_dala", name: "Pomidor (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.tomato, npk: "N180 P120 K200", cycleDays: 105, varieties: "Bobkat F1, Volgogradskiy, Rio Grande" },
        { id: "bodring_dala", name: "Bodring (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P100 K160", cycleDays: 75, varieties: "O‘zbekiston-740, Orzu F1" },
        { id: "piyoz", name: "Piyoz (bosh piyoz)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N180 P120 K140", cycleDays: 130, varieties: "Istiqbol, Banko, Manas F1" },
        { id: "sabzi", name: "Sabzi", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P100 K150", cycleDays: 100, varieties: "Mirzoyi sariq, Mirzoyi qizil, Shantane" },
        { id: "karam", name: "Karam (oq bosh)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N200 P120 K180", cycleDays: 110, varieties: "Saratoni, Toshkent-10, Aggressor F1" },
        { id: "gulkaram", name: "Gulkaram va Brokkoli", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N180 P110 K160", cycleDays: 85, varieties: "Snoubol, Parthenon F1" },
        { id: "baqlajon", name: "Baqlajon", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N170 P110 K180", cycleDays: 110, varieties: "Almaz, Qora shahzoda, Epic F1" },
        { id: "qalampir_shirin", name: "Shirin qalampir (bolgarskiy)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N160 P110 K180", cycleDays: 105, varieties: "Zarya, Kalifornia Wonder, Vedrana F1" },
        { id: "qalampir_achchiq", name: "Achchiq qalampir", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P90 K150", cycleDays: 100, varieties: "Marg‘ilon-330, Uchqun" },
        { id: "sarimsoq", name: "Sarimsoqpiyoz (chesnok)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P100 K120", cycleDays: 210, varieties: "Janubiy binafsha, Mayskiy" },
        { id: "osh_lavlagi", name: "Osh lavlagi (qizil)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N130 P90 K150", cycleDays: 95, varieties: "Bordo-237, Pablo F1" },
        { id: "turp_sholgom", name: "Turp va Sholg‘om", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N100 P70 K110", cycleDays: 70, varieties: "Marg‘ilon turpi, Namangan sholg‘omi" },
        { id: "kokatlar_dala", name: "Ko‘katlar (ukrop, kashnich, ismaloq)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N90 P50 K70", cycleDays: 45, varieties: "Orom, Uzbekskiy-243" },
        { id: "pomidor_issiqxona", name: "Pomidor (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.tomato, npk: "N280 P150 K360", cycleDays: 160, varieties: "Pink Paradise F1, Alamina F1, Torry F1" },
        { id: "bodring_issiqxona", name: "Bodring (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.soilPlant, npk: "N240 P130 K300", cycleDays: 120, varieties: "Multistar F1, Kuraj F1, Merenga F1" },
        { id: "qulupnay_issiqxona", name: "Qulupnay (issiqxona / ochiq dala)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.tomato, npk: "N140 P90 K180", cycleDays: 110, varieties: "Albion, San Andreas, Murano, Kabrillo" },
        { id: "qalampir_issiqxona", name: "Shirin qalampir (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.soilPlant, npk: "N220 P130 K280", cycleDays: 150, varieties: "Magno F1, Ferrari F1" },
        { id: "salat_issiqxona", name: "Salat bargi va ko‘katlar (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.soilPlant, npk: "N110 P60 K120", cycleDays: 40, varieties: "Lollo Bionda, Aysberg" },
        { id: "qovun", name: "Qovun", group: "poliz", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N110 P90 K120", cycleDays: 90, varieties: "Obi novvot, Bo‘rikalla, Ko‘kcha, Amiri" },
        { id: "tarvuz", name: "Tarvuz", group: "poliz", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N120 P90 K130", cycleDays: 85, varieties: "Krimson Svit, Chillaki, Dolbi F1" },
        { id: "qovoq", name: "Qovoq (oshqovoq)", group: "poliz", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N100 P80 K110", cycleDays: 110, varieties: "Ispanskiy-73, Palov kadu" },
        { id: "olxori", name: "Olxo‘ri (Vengerka domashnaya)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P90 K160", cycleDays: 165, varieties: "Vengerka domashnaya, Stenli, Ispolinskaya" },
        { id: "olma", name: "Olma (intensiv va an’anaviy)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P90 K180", cycleDays: 180, varieties: "Golden Delishes, Semerenko, Fuji, Gala" },
        { id: "nok", name: "Nok", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P85 K150", cycleDays: 175, varieties: "Lesnaya krasavitsa, Konferens" },
        { id: "gilos", name: "Gilos va Olcha", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P80 K150", cycleDays: 110, varieties: "Valovye serdtse, Bahor, Revershon" },
        { id: "shaftoli_orik", name: "Shaftoli va O‘rik", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P85 K160", cycleDays: 135, varieties: "Subxoni, Arzami, Elberta, Nektarin" },
        { id: "uzum", name: "Uzum (tokzor)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P100 K180", cycleDays: 160, varieties: "Kishmish qora, Husayni, Toyfi, Rizamat" },
        { id: "yongoq_bodom", name: "Yong‘oq va Bodom", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P100 K140", cycleDays: 180, varieties: "Chandler, Ideal, Bo‘stonliq" },
        { id: "beda", name: "Beda (ko‘p yillik ozuqa)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N40 P120 K100", cycleDays: 180, varieties: "Toshkent-1, Xiva, Boygul" }
    ];

    function buildIndividualCarePlan(crop) {
        const d = crop.cycleDays || 120;
        return [
            { offsetDays: 0, dayBadge: "1-bosqich (Ekish)", title: "Yer tayyorlash va urug‘/ko‘chat ekish", shortDesc: `${crop.name} uchun asosiy o‘g‘it va ekish`, rowPhoto: PHOTOS.soilPlant, fertNorm: `${crop.npk} (30% asosiy o‘g‘it)`, product: "Ammofos + Urug‘lik", actionType: "fert", detailSteps: [`Dalani tekislang va ${crop.npk} me’yoridagi asosiy fosfor-kaliy o‘g‘itini kiriting.`, `Tavsiya etilgan navlar (${crop.varieties}) urug‘ini optimal chuqurlikka eking.`, `Tuproq namligini 65–70% atrofida saqlang.`] },
            { offsetDays: Math.round(d * 0.15), dayBadge: `${Math.round(d * 0.15)}-kun`, title: "Nihollash va ildizni mustahkamlash", shortDesc: "Nihollar holatini tekshirish va yumshatish", rowPhoto: crop.img, fertNorm: "Biostimulyator + Engil azot", product: "Aminomass / Izabion", actionType: "chem", detailSteps: [`Qator oralig‘idagi qatqaloqni yumshating.`, `Ildiz tizimi tez rivojlanishi uchun biostimulyator qo‘llang.`, `Dastlabki zararkunandalarni tekshiring.`] },
            { offsetDays: Math.round(d * 0.35), dayBadge: `${Math.round(d * 0.35)}-kun`, title: "1-kompleks oziqlantirish va parvarish", shortDesc: "Vegetativ o‘sish va begona o‘tlarga qarshi", rowPhoto: PHOTOS.fertilizer, fertNorm: "Karbamid / Ammiakli selitra", product: "Karbamid / Selitra", actionType: "fert", detailSteps: [`Jadal o‘sish bosqichida 1-azotli o‘g‘itlashni o‘tkazing.`, `Begona o‘tlarga qarshi kultivatsiya yoki gerbitsid qo‘llang.`, `O‘g‘itlashdan keyin me’yorida sug‘oring.`] },
            { offsetDays: Math.round(d * 0.60), dayBadge: `${Math.round(d * 0.60)}-kun`, title: "Gullash – Hosil tugish va sug‘orish", shortDesc: "Hosil tugishni qo‘llab-quvvatlash", rowPhoto: PHOTOS.irrigation, fertNorm: "Kaliy + Fosfor + Mikroelementlar", product: "NPK + Sug‘orish", actionType: "irr", detailSteps: [`Gullash va hosil tugishda namlikni keskin pasaytirib yubormang.`, `Tugunchalar to‘kilishini kamaytirish uchun kaliy va mikroelementlar bering.`, `Kasallik va zararkunandalarni ko‘zdan kechiring.`] },
            { offsetDays: Math.round(d * 0.88), dayBadge: `${Math.round(d * 0.88)}-kun`, title: "Pishish va hosil yig‘im-terimiga tayyorgarlik", shortDesc: "Hosilni nobudgarchiliksiz yig‘ib olish", rowPhoto: PHOTOS.fallbackBottom, fertNorm: "Kaliy sulfat (sifat uchun)", product: "Qoplar va jihozlar", actionType: "goods", detailSteps: [`Hosil pishish arafasida ortiqcha azot berishni to‘xtating.`, `O‘rim-terim texnikasi va qoplarni tayyorlang.`, `Quruq ob-havo kunlarida hosilni yig‘ib oling.`] }
        ];
    }

    const CROP_MAP = {};
    ALL_46_CROPS.forEach(c => { CROP_MAP[c.id] = { ...c, plan: buildIndividualCarePlan(c) }; });

    // =========================================================================
    // 1. OB-HAVO IKONKALARI, ANIMATSIYA TURLARI VA OGOHLANTIRISHLAR
    // =========================================================================
    function windDegToDirUz(deg) {
        const dirs = ["Shimol", "Shimoli-sharq", "Sharq", "Janubi-sharq", "Janub", "Janubi-g‘arb", "G‘arb", "Shimoli-g‘arb"];
        return dirs[Math.round(((deg || 0) % 360) / 45) % 8];
    }

    function wmoCodeToMeta(code, windSpeed = 0) {
        if ([71, 73, 75, 77, 85, 86].includes(code)) {
            return { text: "Qor yog‘ishi", icon: "fa-snowflake", color: "#0284C7", animType: "snow" };
        }
        if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
            return { text: "Yomg‘ir yog‘moqda", icon: "fa-cloud-rain", color: "#0EA5E9", animType: "rain" };
        }
        if (windSpeed >= 18) {
            return { text: "Shamolli havo", icon: "fa-wind", color: "#0D9488", animType: "wind" };
        }
        if (code === 0) {
            return { text: "Ochiq quyoshli", icon: "fa-sun", color: "#F59E0B", animType: "sun" };
        }
        if ([1, 2].includes(code)) {
            return { text: "Qisman bulutli", icon: "fa-cloud-sun", color: "#F59E0B", animType: "partly_cloudy" };
        }
        return { text: "Bulutli", icon: "fa-cloud", color: "#64748B", animType: "cloudy" };
    }

    function renderLiveWeatherAnimationLayer(animType) {
        if (animType === 'rain') {
            const drops = Array.from({ length: 22 }, (_, i) => {
                const left = (i * 4.5 + 2) % 98;
                const delay = (i * 0.13) % 1.4;
                const dur = 0.65 + (i % 4) * 0.12;
                return `<span class="bac-rain-drop" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;"></span>`;
            }).join('');
            return `
                <div class="bac-live-fx bac-fx-rain">
                    <div class="bac-cloud-puff c1"></div>
                    <div class="bac-cloud-puff c2"></div>
                    ${drops}
                </div>
            `;
        }
        if (animType === 'snow') {
            const flakes = Array.from({ length: 18 }, (_, i) => {
                const left = (i * 5.5 + 3) % 96;
                const delay = (i * 0.25) % 2.5;
                const dur = 2.4 + (i % 4) * 0.5;
                return `<span class="bac-snow-flake" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;">❄</span>`;
            }).join('');
            return `<div class="bac-live-fx bac-fx-snow">${flakes}</div>`;
        }
        if (animType === 'sun') {
            return `
                <div class="bac-live-fx bac-fx-sun">
                    <div class="bac-sun-glow"></div>
                    <div class="bac-sun-rays"></div>
                </div>
            `;
        }
        if (animType === 'wind') {
            return `
                <div class="bac-live-fx bac-fx-wind">
                    <span class="bac-wind-line w1"></span>
                    <span class="bac-wind-line w2"></span>
                    <span class="bac-wind-line w3"></span>
                </div>
            `;
        }
        if (animType === 'partly_cloudy') {
            return `
                <div class="bac-live-fx bac-fx-partly">
                    <div class="bac-sun-glow" style="opacity:0.65;"></div>
                    <div class="bac-cloud-puff c1"></div>
                </div>
            `;
        }
        return `
            <div class="bac-live-fx bac-fx-cloudy">
                <div class="bac-cloud-puff c1"></div>
                <div class="bac-cloud-puff c2"></div>
            </div>
        `;
    }

    function generateStrictMax3WeatherAlerts(forecastDays) {
        const days = (forecastDays || []).slice(0, 7);
        const list = [];

        const minusDay = days.find(d => d.tMin < 0);
        if (minusDay) {
            const whenTxt = minusDay.label === "Bugun" ? "Bugun kechasi" : `${minusDay.fullDateLabel} kechasi`;
            list.push({
                type: "frost",
                badge: minusDay.label === "Bugun" ? "Bugun kechasi" : minusDay.dateLabel,
                title: `Harorat minusga (${minusDay.tMin}°C) tushadi!`,
                desc: `${whenTxt} havo harorati ${minusDay.tMin}°C gacha pasayadi. Issiqxona isitish tizimi, ko‘chatlar va ochiq maydondagi ekinlarni sovuqdan himoyalang.`
            });
        } else if (days[0] && days[0].tMin <= 3) {
            list.push({
                type: "frost",
                badge: "Bugun kechasi",
                title: `Kechasi harorat +${days[0].tMin}°C gacha pasayadi`,
                desc: `Kechasi havo salqinlashadi. Nozik ko‘chatlar va issiqxona haroratini nazorat qiling.`
            });
        }

        const precipDay = days.find(d => d.precipMm >= 1 || d.precipProb >= 50);
        if (precipDay) {
            const whenTxt = precipDay.label === "Bugun" ? "Bugun" : precipDay.fullDateLabel;
            list.push({
                type: "rain",
                badge: precipDay.label === "Bugun" ? "Bugun" : precipDay.dateLabel,
                title: precipDay.tMin < 0 ? "Qor va yog‘ingarchilik kutilmoqda" : "Yomg‘ir yog‘ishi kutilmoqda",
                desc: `${whenTxt} kuni ${precipDay.precipMm} mm yog‘in (${precipDay.precipProb}% ehtimol) kutilmoqda. Sug‘orish va bargdan o‘g‘itlash ishlarini qayta ko‘rib chiqing.`
            });
        }

        const windDay = days.find(d => d.windMax >= 15);
        if (windDay) {
            const whenTxt = windDay.label === "Bugun" ? "Bugun" : windDay.fullDateLabel;
            list.push({
                type: "wind",
                badge: windDay.label === "Bugun" ? "Bugun" : windDay.dateLabel,
                title: `Shamol ${windDay.windMax} km/soat gacha kuchayadi`,
                desc: `${whenTxt} shamol tezligi ${windDay.windMax} km/soat (${windDay.windDir}) bo‘ladi. Kimyoviy purkash (dorilash) ishlarini kechiktiring.`
            });
        }

        if (list.length === 0 && days[0]) {
            list.push({
                type: "ok",
                badge: "Bugun",
                title: "Ob-havo agrotexnik ishlar uchun barqaror",
                desc: `Bugun harorat ${days[0].tMax > 0 ? '+' : ''}${days[0].tMax}° / ${days[0].tMin}°C. Rejadagi dala va issiqxona ishlarini bajarishingiz mumkin.`
            });
        }

        return list.slice(0, 3);
    }

    // =========================================================================
    // 2. ANIQ OPEN-METEO WEATHER SERVICE + TANLANGAN KUNNI LIVE KO'RSATISH
    // =========================================================================
    const WeatherService = {
        state: {
            region: "Samarqand viloyati",
            district: "Jomboy tumani",
            lat: 39.6989,
            lon: 67.0933,
            selectedForecastDateStr: null, // null = Bugungi jonli ob-havo, aks holda 10 kunlikdan tanlangan sana
            current: {
                temp: null, tMax: null, tMin: null,
                condText: "Yuklanmoqda...", icon: "fa-cloud-sun", color: "#F59E0B", animType: "partly_cloudy",
                humidity: "--", windSpeed: "--", windDir: "", precipMm: 0,
                sunrise: "07:40", sunset: "17:10"
            },
            days10: [],
            updatedAt: 0
        },

        init() {
            try {
                const savedLoc = JSON.parse(localStorage.getItem(STORE_KEYS.LOCATION) || 'null');
                if (savedLoc && savedLoc.region && savedLoc.lat) {
                    this.state.region = savedLoc.region;
                    this.state.district = savedLoc.district;
                    this.state.lat = Number(savedLoc.lat);
                    this.state.lon = Number(savedLoc.lon);
                }
                const cached = JSON.parse(localStorage.getItem(STORE_KEYS.WEATHER_CACHE) || 'null');
                if (cached && cached.current && cached.current.temp !== null && Array.isArray(cached.days10) && cached.days10.length > 0) {
                    this.state.current = cached.current;
                    this.state.days10 = cached.days10;
                    this.state.updatedAt = cached.updatedAt || 0;
                }
            } catch (_) {}
            this.arrangeHeaderLogoFirstThenWeather();
        },

        // Asosiy ob-havo kartasi va header tugmasi uchun faol ko'rsatkichlarni olish
        getActiveDisplayWeather() {
            const selIso = this.state.selectedForecastDateStr;
            if (selIso) {
                const foundDay = this.state.days10.find(d => d.dateStr === selIso);
                if (foundDay) {
                    return {
                        isForecastPreview: true,
                        dateBadge: foundDay.fullDateLabel,
                        temp: foundDay.tMax,
                        tMax: foundDay.tMax,
                        tMin: foundDay.tMin,
                        condText: foundDay.condText,
                        icon: foundDay.icon,
                        color: foundDay.color,
                        animType: foundDay.animType,
                        humidity: foundDay.humidity,
                        windSpeed: foundDay.windMax,
                        windDir: foundDay.windDir,
                        precipMm: foundDay.precipMm,
                        sunrise: foundDay.sunrise,
                        sunset: foundDay.sunset
                    };
                }
            }
            return {
                isForecastPreview: false,
                dateBadge: "Hozir • Live",
                ...this.state.current
            };
        },

        async autoDetectLocationOnStartup() {
            await this.fetch10DayForecast(true);
            if (!localStorage.getItem(STORE_KEYS.LOCATION)) {
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                        async (pos) => {
                            const nearest = findNearestUzLocation(pos.coords.latitude, pos.coords.longitude);
                            this.state.lat = pos.coords.latitude;
                            this.state.lon = pos.coords.longitude;
                            this.state.region = nearest.region;
                            this.state.district = nearest.district;
                            localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                                region: this.state.region, district: this.state.district,
                                lat: this.state.lat, lon: this.state.lon
                            }));
                            await this.fetch10DayForecast(true);
                        },
                        async () => { await this.detectByIPFallback(); },
                        { timeout: 6000 }
                    );
                } else {
                    await this.detectByIPFallback();
                }
            }
        },

        async detectByIPFallback() {
            try {
                const res = await fetch('https://ipapi.co/json/');
                if (res.ok) {
                    const ipData = await res.json();
                    if (ipData && ipData.latitude && ipData.longitude) {
                        const nearest = findNearestUzLocation(Number(ipData.latitude), Number(ipData.longitude));
                        this.state.lat = Number(ipData.latitude);
                        this.state.lon = Number(ipData.longitude);
                        this.state.region = nearest.region;
                        this.state.district = nearest.district;
                        localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                            region: this.state.region, district: this.state.district,
                            lat: this.state.lat, lon: this.state.lon
                        }));
                        await this.fetch10DayForecast(true);
                    }
                }
            } catch (_) {}
        },

        async fetch10DayForecast(forceRefresh = false) {
            const now = Date.now();
            const cacheKey = `${this.state.lat.toFixed(3)}_${this.state.lon.toFixed(3)}`;
            if (!forceRefresh && this.state.cacheKey === cacheKey && (now - this.state.updatedAt) < CACHE_TTL_MS && this.state.days10.length >= 10) {
                this.arrangeHeaderLogoFirstThenWeather();
                return this.state;
            }

            const url = `https://api.open-meteo.com/v1/forecast?latitude=${this.state.lat}&longitude=${this.state.lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,sunrise,sunset&forecast_days=10&timezone=auto&models=best_match`;

            try {
                const res = await fetch(url, { cache: 'no-store' });
                if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
                const data = await res.json();

                const curWind = Math.round(data.current?.wind_speed_10m ?? 0);
                const curMeta = wmoCodeToMeta(data.current?.weather_code ?? 2, curWind);

                const days10 = (data.daily?.time || []).map((iso, idx) => {
                    const d = new Date(iso + 'T00:00:00');
                    const windMax = Math.round(data.daily.wind_speed_10m_max?.[idx] ?? 0);
                    const m = wmoCodeToMeta(data.daily.weather_code[idx], windMax);
                    const tMax = Math.round(data.daily.temperature_2m_max[idx]);
                    const tMin = Math.round(data.daily.temperature_2m_min[idx]);
                    const precipMm = Math.round(Number(data.daily.precipitation_sum?.[idx] ?? 0) * 10) / 10;
                    const precipProb = Math.round(data.daily.precipitation_probability_max?.[idx] ?? 0);

                    let alertLevel = null;
                    if (tMin < 0) alertLevel = 'frost';
                    else if (precipMm >= 1 || precipProb >= 55) alertLevel = 'rain';
                    else if (windMax >= 16) alertLevel = 'wind';

                    return {
                        dateStr: iso,
                        label: idx === 0 ? "Bugun" : WEEKDAYS_SHORT[(d.getDay() + 6) % 7],
                        dateLabel: `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}`,
                        fullDateLabel: `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}, ${WEEKDAYS_UZ_SHORT[d.getDay()]}`,
                        tMax, tMin, precipProb, precipMm, windMax,
                        windDir: windDegToDirUz(data.daily.wind_direction_10m_dominant?.[idx] ?? 0),
                        humidity: Math.round(data.daily.relative_humidity_2m_mean?.[idx] ?? data.current?.relative_humidity_2m ?? 65),
                        condText: m.text, icon: m.icon, color: m.color, animType: m.animType,
                        sunrise: (data.daily.sunrise?.[idx] || "T07:40").split('T')[1] || "07:40",
                        sunset: (data.daily.sunset?.[idx] || "T17:10").split('T')[1] || "17:10",
                        alertLevel
                    };
                });

                const curTemp = data.current?.temperature_2m !== undefined
                    ? Math.round(data.current.temperature_2m)
                    : (days10[0]?.tMax ?? 0);

                this.state = {
                    ...this.state,
                    cacheKey,
                    updatedAt: now,
                    current: {
                        temp: curTemp,
                        tMax: days10[0]?.tMax ?? curTemp,
                        tMin: days10[0]?.tMin ?? curTemp,
                        condText: curMeta.text,
                        icon: curMeta.icon,
                        color: curMeta.color,
                        animType: curMeta.animType,
                        humidity: Math.round(data.current?.relative_humidity_2m ?? 65),
                        windSpeed: curWind,
                        windDir: windDegToDirUz(data.current?.wind_direction_10m ?? 0),
                        precipMm: Math.round(Number(data.current?.precipitation ?? 0) * 10) / 10,
                        sunrise: days10[0]?.sunrise || "07:40",
                        sunset: days10[0]?.sunset || "17:10"
                    },
                    days10
                };

                localStorage.setItem(STORE_KEYS.WEATHER_CACHE, JSON.stringify(this.state));
            } catch (err) {
                console.warn("Open-Meteo ulanish xatosi:", err);
            }

            rerenderAll();
            return this.state;
        },

        async setRegionAndDistrict(region, district) {
            const regObj = UZ_LOCATIONS[region] || UZ_LOCATIONS["Samarqand viloyati"];
            const distNames = Object.keys(regObj.districts || {});
            const finalDist = (district && regObj.districts[district]) ? district : (distNames[0] || region);
            const coords = regObj.districts[finalDist] || [regObj.lat, regObj.lon];
            this.state.region = region;
            this.state.district = finalDist;
            this.state.lat = coords[0];
            this.state.lon = coords[1];
            this.state.selectedForecastDateStr = null;
            localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                region, district: finalDist, lat: coords[0], lon: coords[1]
            }));
            await this.fetch10DayForecast(true);
        },

        async refreshWeatherAndLocation(useGPS = false) {
            const iconEl = document.getElementById('bacRefreshIcon');
            if (iconEl) iconEl.classList.add('fa-spin');
            this.state.selectedForecastDateStr = null;

            const doneSpin = () => {
                const el = document.getElementById('bacRefreshIcon');
                if (el) el.classList.remove('fa-spin');
            };

            if (useGPS && navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (pos) => {
                        const nearest = findNearestUzLocation(pos.coords.latitude, pos.coords.longitude);
                        this.state.lat = pos.coords.latitude;
                        this.state.lon = pos.coords.longitude;
                        this.state.region = nearest.region;
                        this.state.district = nearest.district;
                        localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                            region: nearest.region, district: nearest.district,
                            lat: this.state.lat, lon: this.state.lon
                        }));
                        await this.fetch10DayForecast(true);
                        doneSpin();
                        if (typeof window.showToast === 'function') window.showToast(`Yangilandi: ${nearest.district}, ${nearest.region}`);
                    },
                    async () => {
                        await this.fetch10DayForecast(true);
                        doneSpin();
                    },
                    { timeout: 6000 }
                );
            } else {
                await this.fetch10DayForecast(true);
                doneSpin();
                if (typeof window.showToast === 'function') window.showToast(`Open-Meteo yangilandi: ${this.state.district}`);
            }
        },

        // Tepa panelda BIRINCHI BOG'BON LOGOTIPI, KEYIN AGRO-KALENDAR + OB-HAVO turishi
        arrangeHeaderLogoFirstThenWeather() {
            const disp = this.getActiveDisplayWeather();
            const tempStr = disp.temp !== null ? `${disp.temp > 0 ? '+' : ''}${disp.temp}°C` : '...';
            const iconCls = disp.icon || 'fa-cloud-sun';
            const iconClr = disp.color || '#F59E0B';

            let pill = document.getElementById('bogbonHeaderAgroWeatherBtn');
            if (!pill) {
                const oldWeatherEl = document.getElementById('headerWeatherBtn')
                    || document.getElementById('weatherWidget')
                    || document.getElementById('headerWeatherTemp')?.closest('button, div, a')
                    || document.querySelector('[data-weather-widget], .weather-widget, .header-weather');

                pill = document.createElement('button');
                pill.id = 'bogbonHeaderAgroWeatherBtn';
                pill.type = 'button';
                pill.onclick = () => window.openAgroCalendarPopup();
                pill.title = "Agro-kalendar va Live Ob-havo oynasini ochish";

                if (oldWeatherEl) oldWeatherEl.remove();

                // Header ichidagi Bog'bon logotipini topamiz va UNING YONIGA (keyin) joylashtiramiz
                const headerEl = document.querySelector('header, nav');
                if (headerEl) {
                    const logoEl = headerEl.querySelector('a[href="/"], a[href="#"], .logo, [data-logo]')
                        || Array.from(headerEl.querySelectorAll('a, div, button')).find(el => /BOG.?BON/i.test(el.textContent || '') && el.offsetWidth > 60 && el.offsetWidth < 340);

                    if (logoEl && logoEl.parentNode) {
                        logoEl.insertAdjacentElement('afterend', pill);
                    } else {
                        const container = headerEl.querySelector('.flex.items-center') || headerEl;
                        container.appendChild(pill);
                    }
                }
            }

          if (pill) {
                injectIsolatedStyles();
                const alerts = generateStrictMax3WeatherAlerts(this.state.days10);
                const hasDanger = alerts.some(a => a.type === 'frost' || a.type === 'rain' || a.type === 'wind');
                const subLabel = disp.isForecastPreview ? disp.dateBadge : this.state.district;

                pill.removeAttribute('style');
                pill.innerHTML = `
                    <span class="bhaw-icon-wrap">
                        <i class="fa-solid ${iconCls}" style="color:${iconClr};font-size:14px;"></i>
                        ${hasDanger ? `<span style="position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:#DC2626;color:#fff;font-size:8px;font-weight:900;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;">!</span>` : ''}
                    </span>
                    <span class="bhaw-text-col">
                        <span style="font-size:12px;font-weight:900;color:#0F172A;display:flex;align-items:center;gap:5px;">
                            <span class="bhaw-temp-val">${tempStr}</span>
                            <span class="bhaw-cal-label" style="color:#16803C;font-size:11px;font-weight:800;">• Agro-kalendar</span>
                        </span>
                        <span class="bhaw-sub-label" style="font-size:10px;font-weight:700;color:#64748B;max-width:135px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            ${subLabel}
                        </span>
                    </span>
                `;
            }
    };

    window.BogbonWeatherService = WeatherService;

    // =========================================================================
    // 3. AGRO-KALENDAR HOLATI VA SAQLASH
    // =========================================================================
    let calState = {
        activeView: 'dashboard',
        cropSearch: '',
        selectedCropId: 'kuzgi_bugdoy',
        activeFieldId: null,
        viewYear: new Date().getFullYear(),
        viewMonth: new Date().getMonth(),
        selectedDayNum: new Date().getDate(),
        selectedDateStr: new Date().toISOString().slice(0, 10),
        fields: [],
        customEvents: [],
        doneTaskIds: []
    };

    function loadCalendarStorage() {
        try {
            calState.fields = JSON.parse(localStorage.getItem(STORE_KEYS.FIELDS) || '[]') || [];
            if (calState.fields.length > 0) calState.activeFieldId = calState.fields[0].id;
            calState.customEvents = JSON.parse(localStorage.getItem(STORE_KEYS.CUSTOM_EVENTS) || '[]') || [];
            calState.doneTaskIds = JSON.parse(localStorage.getItem(STORE_KEYS.DONE_TASKS) || '[]') || [];
        } catch (_) {}
    }

    function saveCalendarStorage() {
        try {
            localStorage.setItem(STORE_KEYS.FIELDS, JSON.stringify(calState.fields));
            localStorage.setItem(STORE_KEYS.CUSTOM_EVENTS, JSON.stringify(calState.customEvents));
            localStorage.setItem(STORE_KEYS.DONE_TASKS, JSON.stringify(calState.doneTaskIds));
        } catch (_) {}
    }

    function addDaysToDate(dateStr, days) {
        const d = new Date(dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return new Date();
        d.setDate(d.getDate() + days);
        return d;
    }

    function buildAllAgroEvents(filterFieldId = null) {
        const events = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        calState.fields.forEach(field => {
            if (filterFieldId && field.id !== filterFieldId) return;
            const tpl = CROP_MAP[field.cropId] || CROP_MAP.kuzgi_bugdoy;
            tpl.plan.forEach((item, idx) => {
                const dateObj = addDaysToDate(field.plantedDate, item.offsetDays);
                dateObj.setHours(0, 0, 0, 0);
                const taskId = `${field.id}_p_${idx}`;
                const isDone = calState.doneTaskIds.includes(taskId);
                const diffDays = Math.round((dateObj - today) / (1000 * 60 * 60 * 24));
                events.push({
                    id: taskId, fieldId: field.id, cropId: field.cropId,
                    cropName: tpl.name, area: field.area,
                    dateObj, dateStr: dateObj.toISOString().slice(0, 10),
                    dayBadge: item.dayBadge, diffDays, title: item.title, shortDesc: item.shortDesc, isDone
                });
            });
        });

        calState.customEvents.forEach(ev => {
            if (filterFieldId && ev.fieldId && ev.fieldId !== filterFieldId) return;
            const dateObj = new Date(ev.dateStr + 'T00:00:00');
            dateObj.setHours(0, 0, 0, 0);
            const tpl = CROP_MAP[ev.cropId] || CROP_MAP.kuzgi_bugdoy;
            const isDone = calState.doneTaskIds.includes(ev.id) || ev.isDone;
            const diffDays = Math.round((dateObj - today) / (1000 * 60 * 60 * 24));
            events.push({
                id: ev.id, fieldId: ev.fieldId || null, cropId: ev.cropId,
                cropName: tpl.name, dateObj, dateStr: ev.dateStr,
                dayBadge: `${dateObj.getDate()}-${MONTHS_SHORT[dateObj.getMonth()]}`, diffDays,
                title: ev.title, shortDesc: ev.desc || "Shaxsiy tadbir", isDone
            });
        });

        return events.sort((a, b) => a.dateObj - b.dateObj);
    }

    // =========================================================================
    // 4. POPUP MODAL VA LIVE OB-HAVO ANIMATSIYA CSS USLUBLARI
    // =========================================================================
    function injectIsolatedStyles() {
        if (document.getElementById('bogbonAgroPopupStyles')) return;
        const style = document.createElement('style');
        style.id = 'bogbonAgroPopupStyles';
        style.textContent = `
            /* HEADER DAGI OB-HAVO VA AGRO-KALENDAR TUGMASI (DESKTOP + MOBIL) */
            #bogbonHeaderAgroWeatherBtn {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 5px 12px;
                margin-left: 8px;
                border-radius: 999px;
                background: #F0FDF4;
                border: 1px solid #BBF7D0;
                cursor: pointer;
                transition: all 0.2s;
                box-shadow: 0 2px 6px rgba(22,128,60,0.08);
                flex-shrink: 0;
            }
            #bogbonHeaderAgroWeatherBtn .bhaw-icon-wrap {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                background: #FFFFFF;
                box-shadow: 0 1px 4px rgba(0,0,0,0.08);
                flex-shrink: 0;
            }
            #bogbonHeaderAgroWeatherBtn .bhaw-text-col {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                line-height: 1.15;
                text-align: left;
            }

            @media (max-width: 640px) {
                #bogbonHeaderAgroWeatherBtn {
                    padding: 4px 8px !important;
                    margin-left: 4px !important;
                    gap: 5px !important;
                }
                #bogbonHeaderAgroWeatherBtn .bhaw-icon-wrap {
                    width: 24px !important;
                    height: 24px !important;
                }
                #bogbonHeaderAgroWeatherBtn .bhaw-icon-wrap i {
                    font-size: 12px !important;
                }
                #bogbonHeaderAgroWeatherBtn .bhaw-cal-label,
                #bogbonHeaderAgroWeatherBtn .bhaw-sub-label {
                    display: none !important;
                }
                #bogbonHeaderAgroWeatherBtn .bhaw-temp-val {
                    font-size: 12px !important;
                }
            }

            /* POPUP MODAL VA KONTENT */
            #bogbonAgroPopupBackdrop {
                position: fixed;
                inset: 0;
                z-index: 9995;
                background: rgba(15, 23, 42, 0.68);
                backdrop-filter: blur(5px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 14px;
                overflow-y: auto;
                overflow-x: hidden;
            }
            #bogbonAgroCalRoot {
                font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
                background: #F4F9F4;
                border: 1px solid #DCEAD9;
                border-radius: 26px;
                padding: 16px;
                width: 100%;
                max-width: 1120px;
                max-height: 92vh;
                overflow-y: auto;
                overflow-x: hidden;
                box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35);
                color: #0F172A;
            }
            #bogbonAgroCalRoot * { box-sizing: border-box; max-width: 100%; }

            .bac-top-grid {
                display: grid;
                grid-template-columns: 1.45fr 1fr;
                gap: 14px;
                margin-bottom: 14px;
            }
            .bac-bottom-grid {
                display: grid;
                grid-template-columns: 1.05fr 1.2fr;
                gap: 14px;
                align-items: stretch;
                margin-bottom: 14px;
            }
            @media (max-width: 960px) {
                .bac-top-grid, .bac-bottom-grid { grid-template-columns: 1fr; }
            }
            .bac-card {
                background: #FFFFFF;
                border: 1px solid #DCEAD9;
                border-radius: 20px;
                padding: 15px;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
                min-width: 0;
            }
            .bac-hero-card {
                position: relative;
                border-radius: 20px;
                overflow: hidden;
                min-height: 225px;
                padding: 24px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                background-size: cover;
                background-position: center right;
                border: 1px solid #C8E6C9;
                min-width: 0;
            }
            .bac-hero-overlay {
                position: absolute;
                inset: 0;
                background: linear-gradient(95deg, rgba(244,250,242,0.96) 0%, rgba(244,250,242,0.82) 48%, rgba(244,250,242,0.12) 100%);
            }
            .bac-btn-green {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                background: #16803C;
                color: #FFFFFF !important;
                font-weight: 800;
                font-size: 13px;
                padding: 10px 18px;
                border-radius: 999px;
                border: none;
                cursor: pointer;
                box-shadow: 0 4px 12px rgba(22, 128, 60, 0.25);
                transition: all 0.2s;
                width: fit-content;
            }
            .bac-btn-green:hover { background: #116530; transform: translateY(-1px); }
            .bac-btn-soft {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                background: #EEF7EE;
                color: #16803C !important;
                font-weight: 800;
                font-size: 11px;
                padding: 6px 11px;
                border-radius: 999px;
                border: 1px solid #C8E6C9;
                cursor: pointer;
                transition: all 0.2s;
            }
            .bac-btn-soft:hover { background: #16803C; color: #FFFFFF !important; }

            .bac-live-weather-card {
                position: relative;
                overflow: hidden;
                border-radius: 20px;
                padding: 16px;
                border: 1px solid #BAE6FD;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                gap: 10px;
                transition: background 0.4s ease;
                min-width: 0;
            }
            .bac-live-weather-card.theme-sun { background: linear-gradient(145deg, #FEF9C3 0%, #FFFBEB 55%, #FFFFFF 100%); border-color: #FDE68A; }
            .bac-live-weather-card.theme-partly_cloudy { background: linear-gradient(145deg, #FEF3C7 0%, #F0F9FF 60%, #FFFFFF 100%); border-color: #BAE6FD; }
            .bac-live-weather-card.theme-rain { background: linear-gradient(145deg, #E0F2FE 0%, #EFF6FF 60%, #FFFFFF 100%); border-color: #93C5FD; }
            .bac-live-weather-card.theme-snow { background: linear-gradient(145deg, #E0F2FE 0%, #F8FAFC 65%, #FFFFFF 100%); border-color: #BAE6FD; }
            .bac-live-weather-card.theme-wind { background: linear-gradient(145deg, #CCFBF1 0%, #F0FDFA 60%, #FFFFFF 100%); border-color: #99F6E4; }
            .bac-live-weather-card.theme-cloudy { background: linear-gradient(145deg, #F1F5F9 0%, #F8FAFC 65%, #FFFFFF 100%); border-color: #CBD5E1; }

            .bac-live-fx {
                position: absolute;
                inset: 0;
                pointer-events: none;
                overflow: hidden;
                z-index: 1;
            }
            .bac-rain-drop {
                position: absolute;
                top: -18px;
                width: 2px;
                height: 15px;
                background: linear-gradient(to bottom, rgba(14,165,233,0.1), rgba(2,132,199,0.75));
                border-radius: 99px;
                animation: bacRainFall linear infinite;
            }
            @keyframes bacRainFall {
                0% { transform: translateY(-10px) translateX(0); opacity: 0; }
                20% { opacity: 1; }
                100% { transform: translateY(240px) translateX(-18px); opacity: 0.2; }
            }
            .bac-snow-flake {
                position: absolute;
                top: -20px;
                color: #38BDF8;
                font-size: 13px;
                animation: bacSnowFall ease-in-out infinite;
            }
            @keyframes bacSnowFall {
                0% { transform: translateY(-10px) translateX(0) rotate(0deg); opacity: 0; }
                20% { opacity: 0.9; }
                50% { transform: translateY(115px) translateX(12px) rotate(180deg); }
                100% { transform: translateY(235px) translateX(-8px) rotate(360deg); opacity: 0.2; }
            }
            .bac-sun-glow {
                position: absolute;
                top: -35px;
                right: -35px;
                width: 145px;
                height: 145px;
                border-radius: 50%;
                background: radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(251,191,36,0) 70%);
                animation: bacSunPulse 3.5s ease-in-out infinite;
            }
            .bac-sun-rays {
                position: absolute;
                top: -25px;
                right: -25px;
                width: 125px;
                height: 125px;
                border-radius: 50%;
                border: 2px dashed rgba(245,158,11,0.35);
                animation: bacSunSpin 18s linear infinite;
            }
            @keyframes bacSunPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.14); } }
            @keyframes bacSunSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

            .bac-cloud-puff {
                position: absolute;
                background: rgba(255, 255, 255, 0.72);
                border-radius: 999px;
                filter: blur(2px);
            }
            .bac-cloud-puff.c1 { width: 95px; height: 28px; top: 18px; right: 24px; animation: bacCloudDrift 7s ease-in-out infinite alternate; }
            .bac-cloud-puff.c2 { width: 70px; height: 22px; top: 44px; right: 65px; animation: bacCloudDrift 9s ease-in-out infinite alternate-reverse; }
            @keyframes bacCloudDrift { from { transform: translateX(-10px); } to { transform: translateX(14px); } }

            .bac-wind-line {
                position: absolute;
                height: 2px;
                border-radius: 99px;
                background: linear-gradient(90deg, rgba(20,184,166,0), rgba(13,148,136,0.55), rgba(20,184,166,0));
                animation: bacWindBlow 2.2s linear infinite;
            }
            .bac-wind-line.w1 { width: 110px; top: 38px; animation-delay: 0s; }
            .bac-wind-line.w2 { width: 140px; top: 82px; animation-delay: 0.7s; }
            .bac-wind-line.w3 { width: 95px; top: 126px; animation-delay: 1.3s; }
            @keyframes bacWindBlow {
                0% { left: -140px; opacity: 0; }
                30% { opacity: 1; }
                100% { left: 105%; opacity: 0; }
            }

            .bac-10day-strip {
                display: flex;
                gap: 6px;
                overflow-x: auto;
                -webkit-overflow-scrolling: touch;
                padding-bottom: 6px;
                width: 100%;
            }
            .bac-day-pill {
                flex: 0 0 60px;
                min-width: 60px;
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 8px 4px;
                border-radius: 14px;
                border: 1px solid #E2E8F0;
                background: #F8FBF8;
                cursor: pointer;
                transition: all 0.15s;
            }
            .bac-day-pill:hover { border-color: #16803C; background: #F0FDF4; }
            .bac-day-pill.active {
                background: #DCFCE7;
                border: 1.5px solid #16803C;
                box-shadow: 0 3px 8px rgba(22, 128, 60, 0.15);
            }

            .bac-cal-colorful-box {
                background: linear-gradient(180deg, #F0FDF4 0%, #EFF6FF 100%);
                border: 1px solid #BBF7D0;
                border-radius: 20px;
                padding: 15px;
                min-width: 0;
            }
            .bac-cal-grid {
                display: grid;
                grid-template-columns: repeat(7, minmax(0, 1fr));
                gap: 5px;
                width: 100%;
            }
            .bac-cal-day {
                position: relative;
                height: 36px;
                min-width: 0;
                padding: 0;
                border-radius: 10px;
                border: 1px solid rgba(226, 232, 240, 0.85);
                background: #FFFFFF;
                font-size: 12px;
                font-weight: 800;
                color: #1E293B;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.15s;
            }
            .bac-cal-day:hover { border-color: #16803C; }
            .bac-cal-day.selected { background: #16803C !important; color: #FFFFFF !important; border-color: #16803C !important; }
            .bac-cal-day.frost-day { background: #FEF2F2; border-color: #FECACA; color: #991B1B; }
            .bac-cal-day.rain-day { background: #EFF6FF; border-color: #BFDBFE; color: #1E40AF; }
            .bac-cal-day.wind-day { background: #FFFBEB; border-color: #FDE68A; color: #92400E; }
            .bac-cal-day.task-day { background: #ECFDF5; border-color: #A7F3D0; color: #065F46; }
            .bac-cal-badge-mini {
                position: absolute;
                top: -4px;
                right: -3px;
                width: 13px;
                height: 13px;
                border-radius: 50%;
                font-size: 8px;
                font-weight: 900;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #FFFFFF;
                border: 1.5px solid #FFFFFF;
            }

            .bac-alerts-box {
                background: linear-gradient(180deg, #FFF5F5 0%, #FFFFFF 100%);
                border: 1.5px solid #FECACA;
                border-radius: 20px;
                padding: 15px;
                min-width: 0;
            }
            .bac-red-alert-item {
                display: flex;
                align-items: flex-start;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 14px;
                background: #FFFFFF;
                border: 1px solid #FECACA;
                margin-bottom: 8px;
            }
            .bac-red-alert-item:last-child { margin-bottom: 0; }
            .bac-red-excl-badge {
                width: 30px;
                height: 30px;
                border-radius: 10px;
                background: #DC2626;
                color: #FFFFFF;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 16px;
                font-weight: 900;
                flex-shrink: 0;
                box-shadow: 0 3px 8px rgba(220, 38, 38, 0.28);
            }

            .bac-full-bottom-banner {
                position: relative;
                border-radius: 20px;
                overflow: hidden;
                min-height: 112px;
                padding: 18px 26px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
                background-size: cover;
                background-position: center;
                border: 1px solid #C8E6C9;
                min-width: 0;
            }
            .bac-bottom-banner-overlay {
                position: absolute;
                inset: 0;
                background: linear-gradient(90deg, rgba(246,251,244,0.95) 0%, rgba(246,251,244,0.75) 45%, rgba(246,251,244,0.12) 100%);
            }

            @media (max-width: 640px) {
                #bogbonAgroPopupBackdrop {
                    align-items: flex-start;
                    padding: 6px;
                }
                #bogbonAgroCalRoot {
                    border-radius: 18px;
                    padding: 10px;
                    max-height: 95vh;
                }
                .bac-top-grid, .bac-bottom-grid {
                    gap: 10px;
                    margin-bottom: 10px;
                }
                .bac-hero-card {
                    min-height: 175px;
                    padding: 15px;
                }
                .bac-hero-card h2 {
                    font-size: 23px !important;
                }
                .bac-live-weather-card,
                .bac-cal-colorful-box,
                .bac-card,
                .bac-alerts-box {
                    padding: 11px;
                    border-radius: 16px;
                }
                .bac-cal-grid {
                    gap: 3px;
                }
                .bac-cal-day {
                    height: 33px;
                    font-size: 11px;
                    border-radius: 8px;
                }
                .bac-cal-badge-mini {
                    width: 11px;
                    height: 11px;
                    font-size: 7px;
                    top: -3px;
                    right: -2px;
                }
                .bac-full-bottom-banner {
                    flex-direction: column;
                    align-items: flex-start;
                    padding: 14px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // =========================================================================
    // 5. POPUP OYNANI OCHISH / YOPISH VA RENDER QILISH
    // =========================================================================
    window.openAgroCalendarPopup = function (viewName = 'dashboard') {
        calState.activeView = viewName;
        injectIsolatedStyles();
        let backdrop = document.getElementById('bogbonAgroPopupBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'bogbonAgroPopupBackdrop';
            backdrop.onclick = function (e) { if (e.target === backdrop) window.closeAgroCalendarPopup(); };
            document.body.appendChild(backdrop);
        }
        backdrop.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        renderAgroCalendarPopup();
    };

    window.closeAgroCalendarPopup = function () {
        const backdrop = document.getElementById('bogbonAgroPopupBackdrop');
        if (backdrop) backdrop.style.display = 'none';
        document.body.style.overflow = '';
    };

    function renderAgroCalendarPopup() {
        const backdrop = document.getElementById('bogbonAgroPopupBackdrop');
        if (!backdrop || backdrop.style.display === 'none') return;

        const w = WeatherService.state;
        const disp = WeatherService.getActiveDisplayWeather();
        const weatherAlertsMax3 = generateStrictMax3WeatherAlerts(w.days10);
        const allEvents = buildAllAgroEvents();

        const regOpts = Object.keys(UZ_LOCATIONS).map(r => `<option value="${r}" ${r === w.region ? 'selected' : ''}>${r}</option>`).join('');
        const distOpts = Object.keys((UZ_LOCATIONS[w.region] || UZ_LOCATIONS["Samarqand viloyati"]).districts).map(d => `<option value="${d}" ${d === w.district ? 'selected' : ''}>${d}</option>`).join('');

        let subTabHtml = '';
        if (calState.activeView === 'my_fields') subTabHtml = renderMyFieldsSubView();
        else if (calState.activeView === 'catalog') subTabHtml = renderCatalogSubView();

        // 10 kunlik ob-havo lentasi (birortasi bosilganda tepa ob-havo kartasi va ikonkasi o'zgaradi)
        const activeDateIso = w.selectedForecastDateStr || w.days10[0]?.dateStr || calState.selectedDateStr;
        const forecastStripHtml = w.days10.length > 0
            ? w.days10.map(d => `
                <button type="button" onclick="window.selectForecastDay('${d.dateStr}')" class="bac-day-pill ${activeDateIso === d.dateStr ? 'active' : ''}">
                    <span style="font-size:11px;font-weight:800;color:#0F172A;">${d.label}</span>
                    <span style="font-size:9px;color:#64748B;">${d.dateLabel}</span>
                    <i class="fa-solid ${d.icon}" style="color:${d.color};font-size:16px;margin:6px 0;"></i>
                    <span style="font-size:11px;font-weight:900;color:#0F172A;">${d.tMax > 0 ? '+' : ''}${d.tMax}°</span>
                    <span style="font-size:10px;font-weight:800;color:${d.tMin < 0 ? '#DC2626' : '#64748B'};">${d.tMin > 0 ? '+' : ''}${d.tMin}°</span>
                    <span style="font-size:9px;font-weight:700;color:#0284C7;margin-top:3px;">💧${d.precipMm} mm</span>
                </button>
            `).join('')
            : `<div style="padding:14px;font-size:12px;color:#64748B;">Open-Meteo dan 10 kunlik prognoz yuklanmoqda...</div>`;

        // Rangli kalendar
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        const monthOpts = MONTHS_UZ.map((m, idx) => `<option value="${idx}" ${idx === calState.viewMonth ? 'selected' : ''}>${m}</option>`).join('');
        const curY = new Date().getFullYear();
        const yearOpts = [curY - 1, curY, curY + 1, curY + 2].map(y => `<option value="${y}" ${y === calState.viewYear ? 'selected' : ''}>${y}</option>`).join('');

        const weatherAlertByDate = {};
        w.days10.forEach(d => { if (d.alertLevel) weatherAlertByDate[d.dateStr] = d; });

        let calCellsHtml = WEEKDAYS_SHORT.map(d => `<div style="text-align:center;font-size:11px;font-weight:800;color:#166534;padding:3px 0;">${d}</div>`).join('');
        for (let i = 0; i < startWeekday; i++) calCellsHtml += `<div></div>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const cellIso = `${calState.viewYear}-${String(calState.viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isSelected = calState.selectedDateStr === cellIso;
            const dayEvs = allEvents.filter(e => e.dateStr === cellIso);
            const wDay = weatherAlertByDate[cellIso];

            let cls = "bac-cal-day";
            let topBadge = "";
            if (wDay) {
                if (wDay.alertLevel === 'frost') { cls += " frost-day"; topBadge = `<span class="bac-cal-badge-mini" style="background:#DC2626;">!</span>`; }
                else if (wDay.alertLevel === 'rain') { cls += " rain-day"; topBadge = `<span class="bac-cal-badge-mini" style="background:#2563EB;">💧</span>`; }
                else if (wDay.alertLevel === 'wind') { cls += " wind-day"; topBadge = `<span class="bac-cal-badge-mini" style="background:#D97706;">💨</span>`; }
            } else if (dayEvs.length > 0) {
                cls += " task-day";
                topBadge = `<span class="bac-cal-badge-mini" style="background:#16803C;">✓</span>`;
            }
            if (isSelected) cls += " selected";
            calCellsHtml += `<button type="button" onclick="window.selectAgroCalendarDate('${cellIso}', ${day})" class="${cls}">${topBadge}<span>${day}</span></button>`;
        }

        backdrop.innerHTML = `
            <div id="bogbonAgroCalRoot">
                <!-- TOP HEADER BAR -->
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid #DCEAD9;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                        <span style="width:36px;height:36px;border-radius:12px;background:#16803C;color:#fff;display:flex;align-items:center;justify-content:center;font-size:16px;">
                            <i class="fa-solid fa-seedling"></i>
                        </span>
                        <div>
                            <div style="font-size:16px;font-weight:900;color:#0F172A;">Bog‘bon Agro-kalendar</div>
                            <div style="font-size:11px;color:#64748B;">Open-Meteo real-time • ${w.district}, ${w.region}</div>
                        </div>
                        <div style="display:flex;gap:6px;margin-left:6px;">
                            <button type="button" onclick="window.switchAgroPopupView('dashboard')" style="padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid #C8E6C9;background:${calState.activeView === 'dashboard' ? '#16803C' : '#fff'};color:${calState.activeView === 'dashboard' ? '#fff' : '#0F172A'};">Asosiy oyna</button>
                            <button type="button" onclick="window.switchAgroPopupView('my_fields')" style="padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid #C8E6C9;background:${calState.activeView === 'my_fields' ? '#16803C' : '#fff'};color:${calState.activeView === 'my_fields' ? '#fff' : '#0F172A'};">🌱 Dalalarim (${calState.fields.length})</button>
                            <button type="button" onclick="window.switchAgroPopupView('catalog')" style="padding:6px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid #C8E6C9;background:${calState.activeView === 'catalog' ? '#16803C' : '#fff'};color:${calState.activeView === 'catalog' ? '#fff' : '#0F172A'};">🌿 46 ta ekin rejasi</button>
                        </div>
                    </div>
                    <button type="button" onclick="window.closeAgroCalendarPopup()" style="width:34px;height:34px;border-radius:12px;border:1px solid #CBD5E1;background:#FFFFFF;font-weight:900;cursor:pointer;">✕</button>
                </div>

                ${calState.activeView !== 'dashboard' ? subTabHtml : `
                    <!-- 1-QATOR: KENGAYTIRILGAN BOG'BON AGRO-KALENDAR (calendar home.png) + LIVE ANIMATSIYALI OB-HAVO (O'NG YUQORI) -->
                    <div class="bac-top-grid">
                        <!-- 1.1 Kengaytirilgan Bog'bon Agro-kalendar Hero kartasi -->
                        <div class="bac-hero-card" style="background-image:url('${PHOTOS.heroBanner}'), url('${PHOTOS.fallbackHero}');">
                            <div class="bac-hero-overlay"></div>
                            <div style="position:relative;z-index:2;max-width:310px;">
                                <span style="display:inline-block;background:#DCFCE7;color:#166534;font-size:10.5px;font-weight:800;padding:3px 10px;border-radius:999px;margin-bottom:8px;">
                                    Bog‘bon Agromarket • Aqlli Taqvim
                                </span>
                                <h2 style="font-size:32px;font-weight:900;line-height:1.08;margin:0 0 10px;color:#0F172A;">
                                    Bog‘bon <br><span style="color:#16803C;">Agro-kalendar</span>
                                </h2>
                                <p style="font-size:13px;font-weight:600;color:#334155;margin:0;line-height:1.45;">
                                    Bog‘bon bilan dehqonchilik yanada samarali. Ekinlaringiz uchun eng yaxshi vaqt va ob-havoga mos tavsiyalar.
                                </p>
                            </div>
                            <div style="position:relative;z-index:2;display:flex;gap:8px;flex-wrap:wrap;padding-top:12px;">
                                <button type="button" onclick="window.switchAgroPopupView('my_fields')" class="bac-btn-green">
                                    <span>Batafsil ko‘rish</span>
                                    <i class="fa-solid fa-arrow-right"></i>
                                </button>
                                <button type="button" onclick="window.switchAgroPopupView('catalog')" class="bac-btn-soft" style="padding:9px 14px;font-size:12px;">46 ekin katalogi</button>
                            </div>
                        </div>

                        <!-- 1.2 O'ng yuqori: LIVE ANIMATSIYALI OB-HAVO KARTASI -->
                        <div class="bac-live-weather-card theme-${disp.animType || 'partly_cloudy'}">
                            ${renderLiveWeatherAnimationLayer(disp.animType || 'partly_cloudy')}

                            <div style="position:relative;z-index:2;display:flex;align-items:flex-start;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                                <div style="display:flex;align-items:center;gap:6px;">
                                    <i class="fa-solid fa-location-dot" style="color:#16803C;font-size:15px;"></i>
                                    <div>
                                        <select onchange="window.BogbonWeatherService.setRegionAndDistrict(this.value)" style="font-size:12.5px;font-weight:900;color:#0F172A;border:none;background:transparent;cursor:pointer;padding:0;display:block;">
                                            ${regOpts}
                                        </select>
                                        <select onchange="window.BogbonWeatherService.setRegionAndDistrict('${w.region}', this.value)" style="font-size:11px;font-weight:800;color:#16803C;border:none;background:transparent;cursor:pointer;padding:0;display:block;">
                                            ${distOpts}
                                        </select>
                                    </div>
                                </div>
                                <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                                    ${disp.isForecastPreview ? `
                                        <button type="button" onclick="window.resetForecastToLiveNow()" class="bac-btn-soft" style="background:#DCFCE7;border-color:#16803C;">
                                            <span>Live (Bugun)</span>
                                        </button>
                                    ` : ''}
                                    <button type="button" onclick="window.BogbonWeatherService.refreshWeatherAndLocation(false)" class="bac-btn-soft" title="Open-Meteo ma'lumotlarini yangilash">
                                        <i id="bacRefreshIcon" class="fa-solid fa-arrows-rotate"></i>
                                        <span>Yangilash</span>
                                    </button>
                                    <button type="button" onclick="window.BogbonWeatherService.refreshWeatherAndLocation(true)" class="bac-btn-soft" title="GPS joylashuv">
                                        <i class="fa-solid fa-crosshairs"></i>
                                    </button>
                                </div>
                            </div>

                            <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                                <div style="display:flex;align-items:center;gap:12px;">
                                    <i class="fa-solid ${disp.icon}" style="color:${disp.color};font-size:40px;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.1));"></i>
                                    <div>
                                        <div style="display:flex;align-items:center;gap:6px;">
                                            <span style="font-size:32px;font-weight:900;line-height:1;color:#0F172A;">
                                                ${disp.temp !== null ? `${disp.temp > 0 ? '+' : ''}${disp.temp}°C` : '...'}
                                            </span>
                                            <span style="font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;background:${disp.isForecastPreview ? '#DBEAFE' : '#DCFCE7'};color:${disp.isForecastPreview ? '#1E40AF' : '#166534'};">
                                                ${disp.dateBadge}
                                            </span>
                                        </div>
                                        <div style="font-size:12.5px;font-weight:800;color:#334155;margin-top:4px;">${disp.condText}</div>
                                    </div>
                                </div>
                                <div style="border-left:1px solid rgba(148,163,184,0.4);padding-left:12px;font-size:12px;font-weight:700;text-align:right;">
                                    <div style="color:#334155;">Yuqori: <strong style="color:#0F172A;">${disp.tMax !== null ? `${disp.tMax > 0 ? '+' : ''}${disp.tMax}°` : '--'}</strong></div>
                                    <div style="color:#64748B;margin-top:2px;">Past: <strong style="color:${(disp.tMin ?? 0) < 0 ? '#DC2626' : '#0F172A'};">${disp.tMin !== null ? `${disp.tMin > 0 ? '+' : ''}${disp.tMin}°` : '--'}</strong></div>
                                </div>
                            </div>

                            <div style="position:relative;z-index:2;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.28);text-align:center;background:rgba(255,255,255,0.65);border-radius:12px;padding-bottom:6px;">
                                <div>
                                    <i class="fa-solid fa-droplet" style="color:#0EA5E9;font-size:12px;"></i>
                                    <div style="font-size:9px;color:#64748B;font-weight:700;">Namlik</div>
                                    <div style="font-size:11px;font-weight:900;">${disp.humidity}%</div>
                                </div>
                                <div>
                                    <i class="fa-solid fa-wind" style="color:#14B8A6;font-size:12px;"></i>
                                    <div style="font-size:9px;color:#64748B;font-weight:700;">Shamol</div>
                                    <div style="font-size:11px;font-weight:900;">${disp.windSpeed} km/s</div>
                                </div>
                                <div>
                                    <i class="fa-solid fa-cloud-rain" style="color:#0284C7;font-size:12px;"></i>
                                    <div style="font-size:9px;color:#64748B;font-weight:700;">Yog‘in</div>
                                    <div style="font-size:11px;font-weight:900;">${disp.precipMm} mm</div>
                                </div>
                                <div>
                                    <i class="fa-solid fa-sun" style="color:#F59E0B;font-size:12px;"></i>
                                    <div style="font-size:9px;color:#64748B;font-weight:700;">Quyosh</div>
                                    <div style="font-size:11px;font-weight:900;">${disp.sunrise}</div>
                                </div>
                                <div>
                                    <i class="fa-solid fa-cloud-sun" style="color:#FB923C;font-size:12px;"></i>
                                    <div style="font-size:9px;color:#64748B;font-weight:700;">Botish</div>
                                    <div style="font-size:11px;font-weight:900;">${disp.sunset}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 2-QATOR: CHAPDA RANGLI KALENDAR, O'NGDA 10 KUNLIK OB-HAVO + PASTGA TUSHIRILGAN QIZIL UNDOVLI OGOHLANTIRISHLAR -->
                    <div class="bac-bottom-grid">
                        <!-- 2.1 Chapda: Rangli Kalendar (Muddat tanlash + belgilar + eng ostida tavsif) -->
                        <div class="bac-cal-colorful-box" style="display:flex;flex-direction:column;justify-content:space-between;">
                            <div>
                                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
                                    <div style="display:flex;align-items:center;gap:6px;">
                                        <i class="fa-solid fa-calendar-check" style="color:#16803C;font-size:15px;"></i>
                                        <strong style="font-size:14px;color:#0F172A;">Agro-kalendar</strong>
                                    </div>
                                    <div style="display:flex;align-items:center;gap:4px;">
                                        <button type="button" onclick="window.shiftAgroCalendarMonth(-1)" style="width:26px;height:26px;border-radius:8px;border:1px solid #C8E6C9;background:#fff;cursor:pointer;font-weight:900;">‹</button>
                                        <select onchange="window.setAgroCalendarMonth(this.value)" style="padding:4px 8px;border-radius:8px;border:1px solid #16803C;background:#16803C;color:#fff;font-size:11px;font-weight:800;cursor:pointer;">${monthOpts}</select>
                                        <select onchange="window.setAgroCalendarYear(this.value)" style="padding:4px 8px;border-radius:8px;border:1px solid #C8E6C9;background:#fff;color:#0F172A;font-size:11px;font-weight:800;cursor:pointer;">${yearOpts}</select>
                                        <button type="button" onclick="window.shiftAgroCalendarMonth(1)" style="width:26px;height:26px;border-radius:8px;border:1px solid #C8E6C9;background:#fff;cursor:pointer;font-weight:900;">›</button>
                                    </div>
                                </div>
                                <div class="bac-cal-grid">${calCellsHtml}</div>
                            </div>

                            <!-- Eng ostida ogohlantirish belgilari tavsifi (kichik qism) -->
                            <div style="margin-top:12px;padding-top:10px;border-top:1px dashed #CBD5E1;">
                                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:10px;font-weight:800;color:#475569;">
                                    <span style="display:inline-flex;align-items:center;gap:4px;">
                                        <span style="width:14px;height:14px;border-radius:50%;background:#DC2626;color:#fff;font-size:9px;display:inline-flex;align-items:center;justify-content:center;">!</span>
                                        Harorat minusga (sovuq) tushadi
                                    </span>
                                    <span style="display:inline-flex;align-items:center;gap:4px;">
                                        <span style="width:14px;height:14px;border-radius:50%;background:#2563EB;color:#fff;font-size:8px;display:inline-flex;align-items:center;justify-content:center;">💧</span>
                                        Yomg‘ir / qor yog‘adi
                                    </span>
                                    <span style="display:inline-flex;align-items:center;gap:4px;">
                                        <span style="width:14px;height:14px;border-radius:50%;background:#D97706;color:#fff;font-size:8px;display:inline-flex;align-items:center;justify-content:center;">💨</span>
                                        Kuchli shamol
                                    </span>
                                    <span style="display:inline-flex;align-items:center;gap:4px;">
                                        <span style="width:14px;height:14px;border-radius:50%;background:#16803C;color:#fff;font-size:8px;display:inline-flex;align-items:center;justify-content:center;">✓</span>
                                        Rejadagi agro-ish
                                    </span>
                                </div>
                            </div>
                        </div>

                        <!-- 2.2 O'ngda: 10 kunlik ob-havo (bosilganda tepaga chiqadi) + Pastga tushirilgan ogohlantirishlar -->
                        <div style="display:flex;flex-direction:column;gap:12px;">
                            <div class="bac-card">
                                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                                    <strong style="font-size:13.5px;color:#0F172A;">10 kunlik ob-havo <span style="font-size:10.5px;font-weight:700;color:#16803C;">(kunni bosing — tepada jonli ko‘rinadi)</span></strong>
                                </div>
                                <div class="bac-10day-strip">${forecastStripHtml}</div>
                            </div>

                            <!-- Pastga tushirilgan Qizil undovli ogohlantirishlar (maks. 3 ta) -->
                            <div class="bac-alerts-box">
                                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                                    <div style="display:flex;align-items:center;gap:7px;">
                                        <span style="width:24px;height:24px;border-radius:7px;background:#DC2626;color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;">!</span>
                                        <strong style="font-size:13.5px;color:#991B1B;">Ob-havo bo‘yicha shoshilinch ogohlantirishlar</strong>
                                    </div>
                                    <span style="font-size:10px;font-weight:800;color:#DC2626;background:#FEE2E2;padding:2px 8px;border-radius:999px;">Maks. 3 ta</span>
                                </div>
                                ${weatherAlertsMax3.map(a => `
                                    <div class="bac-red-alert-item">
                                        <div class="bac-red-excl-badge">!</div>
                                        <div style="flex:1;min-width:0;">
                                            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:2px;">
                                                <span style="font-size:12px;font-weight:900;color:#991B1B;">${a.title}</span>
                                                <span style="background:#FEE2E2;color:#B91C1C;font-size:9.5px;font-weight:800;padding:1px 6px;border-radius:999px;flex-shrink:0;">${a.badge}</span>
                                            </div>
                                            <p style="font-size:11px;color:#334155;line-height:1.35;margin:0;">${a.desc}</p>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- 3-QATOR (ENG OSTKI UZUN BANNER — images/calendar ost.png) -->
                    <div class="bac-full-bottom-banner" style="background-image:url('${PHOTOS.bottomBanner}'), url('${PHOTOS.fallbackBottom}');">
                        <div class="bac-bottom-banner-overlay"></div>
                        <div style="position:relative;z-index:2;max-width:440px;">
                            <div style="font-size:21px;font-weight:900;line-height:1.2;color:#0F172A;">
                                Hosilingiz barqaror bo‘lsin!
                            </div>
                            <div style="font-size:12.5px;color:#334155;font-weight:600;margin-top:4px;">
                                Bog‘bon bilan dehqonchilik yanada samarali. O‘g‘itlar, urug‘lar va himoya vositalari katalogi.
                            </div>
                        </div>
                        <div style="position:relative;z-index:2;">
                            <button type="button" onclick="window.closeAgroCalendarPopup(); if(typeof window.switchMainView==='function') window.switchMainView('fertilizers');" class="bac-btn-green" style="padding:11px 22px;font-size:13.5px;">
                                <span>Agromarket</span>
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                `}
            </div>
        `;
    }

    function renderMyFieldsSubView() {
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0] || null;
        if (calState.fields.length === 0) {
            return `
                <div style="background:#fff;border:1px solid #DCEAD9;border-radius:20px;padding:32px;text-align:center;">
                    <h4 style="font-size:18px;font-weight:900;margin:0 0 6px;">Hali dalangiz qo‘shilmagan</h4>
                    <p style="font-size:13px;color:#475569;margin:0 0 16px;">46 xil ekinlardan birini tanlang va ekish sanasini kiriting.</p>
                    <button type="button" onclick="window.openAddFieldModal()" class="bac-btn-green">+ Yangi dala qo‘shish</button>
                </div>
            `;
        }
        const fieldCrop = CROP_MAP[activeField.cropId] || CROP_MAP.kuzgi_bugdoy;
        const fieldEvents = buildAllAgroEvents(activeField.id);
        return `
            <div style="background:#fff;border:1px solid #DCEAD9;border-radius:20px;padding:18px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
                    <div>
                        <strong style="font-size:16px;">${fieldCrop.name} — ${activeField.area} ga</strong>
                        <div style="font-size:12px;color:#64748B;">Ekilgan: ${activeField.plantedDate} • ${activeField.district}</div>
                    </div>
                    <div style="display:flex;gap:8px;">
                        <button type="button" onclick="window.openAddFieldModal()" class="bac-btn-green">+ Dala</button>
                        <button type="button" onclick="window.deleteFarmerField('${activeField.id}')" style="background:#FFF1F2;color:#E11D48;border:none;border-radius:999px;padding:6px 12px;font-size:11px;font-weight:800;cursor:pointer;">O‘chirish</button>
                    </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${fieldEvents.map(ev => `
                        <div style="padding:10px 12px;border-radius:14px;border:1px solid #DCEAD9;display:flex;align-items:center;justify-content:space-between;">
                            <div style="display:flex;align-items:center;gap:10px;">
                                <input type="checkbox" ${ev.isDone ? 'checked' : ''} onchange="window.toggleAgroTaskDone('${ev.id}')" style="width:17px;height:17px;accent-color:#16803C;">
                                <div>
                                    <div style="font-size:11px;font-weight:800;color:#16803C;">${ev.dateStr} • ${ev.dayBadge}</div>
                                    <div style="font-size:13px;font-weight:900;">${ev.title}</div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function renderCatalogSubView() {
        const q = calState.cropSearch.toLowerCase().trim();
        const filtered = ALL_46_CROPS.filter(c => !q || c.name.toLowerCase().includes(q) || c.varieties.toLowerCase().includes(q));
        const curCrop = CROP_MAP[calState.selectedCropId] || ALL_46_CROPS[0];
        const optsHtml = filtered.map(c => `<option value="${c.id}" ${c.id === curCrop.id ? 'selected' : ''}>${c.name} (${c.env})</option>`).join('');

        return `
            <div style="background:#fff;border:1px solid #DCEAD9;border-radius:20px;padding:18px;">
                <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-bottom:12px;">
                    <input type="text" value="${calState.cropSearch}" oninput="window.searchAgroCalendarCrop(this.value)" placeholder="46 ta ekin ichidan qidirish..." style="padding:9px 12px;border-radius:12px;border:1px solid #C8E6C9;font-size:12px;font-weight:700;">
                    <select onchange="window.selectGeneralCalendarCrop(this.value)" style="padding:9px 12px;border-radius:12px;border:1px solid #C8E6C9;font-size:12px;font-weight:800;">${optsHtml}</select>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:14px;background:#F4F9F4;margin-bottom:12px;">
                    <div>
                        <strong style="font-size:15px;">${curCrop.name}</strong>
                        <div style="font-size:11px;color:#475569;">NPK: ${curCrop.npk} • Navlar: ${curCrop.varieties}</div>
                    </div>
                    <button type="button" onclick="window.openAddFieldModal(null, '${curCrop.id}')" class="bac-btn-green">+ Dalaga qo‘shish</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${curCrop.plan.map((st, i) => `
                        <div style="padding:10px 12px;border-radius:12px;border:1px solid #E2E8F0;">
                            <div style="font-size:11px;font-weight:800;color:#16803C;">${i + 1}-bosqich • ${st.dayBadge}</div>
                            <div style="font-size:13px;font-weight:900;">${st.title}</div>
                            <div style="font-size:11px;color:#64748B;">${st.shortDesc}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    window.openAddFieldModal = function (_, preselectedCropId) {
        let modal = document.getElementById('addFarmerFieldModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'addFarmerFieldModal';
            modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;padding:16px;';
            modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };
            document.body.appendChild(modal);
        }
        const targetCropId = preselectedCropId || calState.selectedCropId || 'kuzgi_bugdoy';
        const cropOpts = ALL_46_CROPS.map(c => `<option value="${c.id}" ${c.id === targetCropId ? 'selected' : ''}>${c.name}</option>`).join('');
        modal.innerHTML = `
            <div style="background:#fff;border-radius:24px;max-width:420px;width:100%;padding:20px;border:1px solid #DCEAD9;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                    <h3 style="font-size:16px;font-weight:900;margin:0;">Yangi dala qo‘shish</h3>
                    <button type="button" onclick="document.getElementById('addFarmerFieldModal').style.display='none'" style="border:none;background:#F1F5F9;width:30px;height:30px;border-radius:8px;cursor:pointer;">✕</button>
                </div>
                <form onsubmit="window.submitFarmerFieldForm(event)" style="display:flex;flex-direction:column;gap:10px;font-size:12px;">
                    <select id="fieldCropInput" style="width:100%;padding:9px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">${cropOpts}</select>
                    <input type="number" id="fieldAreaInput" step="0.1" min="0.1" value="5" required placeholder="Maydon (ga)" style="width:100%;padding:9px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">
                    <input type="date" id="fieldDateInput" value="${new Date().toISOString().slice(0, 10)}" required style="width:100%;padding:9px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">
                    <button type="submit" class="bac-btn-green" style="width:100%;padding:11px;">Saqlash</button>
                </form>
            </div>
        `;
        modal.style.display = 'flex';
    };

    window.submitFarmerFieldForm = function (e) {
        e.preventDefault();
        const cropId = document.getElementById('fieldCropInput').value;
        const area = Number(document.getElementById('fieldAreaInput').value) || 1;
        const plantedDate = document.getElementById('fieldDateInput').value;
        const newId = 'fld_' + Date.now();
        calState.fields.push({ id: newId, cropId, area, plantedDate, region: WeatherService.state.region, district: WeatherService.state.district });
        calState.activeFieldId = newId;
        calState.activeView = 'my_fields';
        saveCalendarStorage();
        document.getElementById('addFarmerFieldModal').style.display = 'none';
        renderAgroCalendarPopup();
    };

    function rerenderAll() {
        WeatherService.arrangeHeaderLogoFirstThenWeather();
        renderAgroCalendarPopup();
    }

    // Global boshqaruv funksiyalari
    window.switchAgroPopupView = function (v) { calState.activeView = v; renderAgroCalendarPopup(); };
    window.searchAgroCalendarCrop = function (q) { calState.cropSearch = q; renderAgroCalendarPopup(); };
    window.selectGeneralCalendarCrop = function (id) { calState.selectedCropId = id; renderAgroCalendarPopup(); };
    window.deleteFarmerField = function (id) { calState.fields = calState.fields.filter(f => f.id !== id); calState.activeFieldId = calState.fields[0]?.id || null; saveCalendarStorage(); renderAgroCalendarPopup(); };
    window.toggleAgroTaskDone = function (id) { const idx = calState.doneTaskIds.indexOf(id); if (idx >= 0) calState.doneTaskIds.splice(idx, 1); else calState.doneTaskIds.push(id); saveCalendarStorage(); renderAgroCalendarPopup(); };
    window.setAgroCalendarMonth = function (m) { calState.viewMonth = Number(m); renderAgroCalendarPopup(); };
    window.setAgroCalendarYear = function (y) { calState.viewYear = Number(y); renderAgroCalendarPopup(); };
    window.shiftAgroCalendarMonth = function (delta) {
        let m = calState.viewMonth + delta, y = calState.viewYear;
        if (m < 0) { m = 11; y--; }
        if (m > 11) { m = 0; y++; }
        calState.viewMonth = m;
        calState.viewYear = y;
        renderAgroCalendarPopup();
    };
    window.selectAgroCalendarDate = function (isoStr, day) {
        calState.selectedDateStr = isoStr;
        calState.selectedDayNum = day;
        if (WeatherService.state.days10.some(d => d.dateStr === isoStr)) {
            WeatherService.state.selectedForecastDateStr = isoStr;
        }
        rerenderAll();
    };
    // 10 kunlik ob-havoda birorta kun bosilganda tepa ob-havo kartasi va ikonkasi jonli yangilanadi
    window.selectForecastDay = function (isoStr) {
        const d = new Date(isoStr + 'T00:00:00');
        calState.selectedDateStr = isoStr;
        calState.viewYear = d.getFullYear();
        calState.viewMonth = d.getMonth();
        calState.selectedDayNum = d.getDate();
        WeatherService.state.selectedForecastDateStr = isoStr;
        rerenderAll();
    };
    window.resetForecastToLiveNow = function () {
        WeatherService.state.selectedForecastDateStr = null;
        rerenderAll();
    };

    function removeOldInlineSectionIfAny() {
        const oldSec = document.getElementById('bogbon-agro-calendar-section');
        if (oldSec) oldSec.remove();
    }

    async function initUnifiedSystem() {
        removeOldInlineSectionIfAny();
        loadCalendarStorage();
        WeatherService.init();
        await WeatherService.autoDetectLocationOnStartup();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUnifiedSystem);
    else initUnifiedSystem();
})();
