// =========================================================================
// BOG'BON AGROMARKET — 100% IZOLYATSIYALANGAN 3-RASM DIZAYNI (1-GA-1)
// (js/agro-calendar.js) — Barcha tugmalar, rangli ikonkalar, GPS va Modallar
// =========================================================================
(function () {
    const STORE_KEYS = {
        LOCATION: 'bogbon_auto_location_v8',
        WEATHER_CACHE: 'bogbon_weather_cache_v8',
        FIELDS: 'bogbon_farmer_fields_v8',
        CUSTOM_EVENTS: 'bogbon_custom_events_v8',
        DONE_TASKS: 'bogbon_done_tasks_v8',
        NOTES: 'bogbon_farmer_notes_v8',
        NOTIFY: 'bogbon_notify_prefs_v8'
    };

    const CACHE_TTL_MS = 30 * 60 * 1000;
    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
    const WEEKDAYS_UZ_SHORT = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];

    const PHOTOS = {
        heroFarmer: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80",
        sproutHand: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=700&q=80",
        tractorField: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80",
        wheat: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80",
        soilPlant: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=400&q=80",
        fertilizer: "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=400&q=80",
        irrigation: "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=400&q=80",
        tomato: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=400&q=80",
        orchard: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=400&q=80"
    };

    const UZ_LOCATIONS = {
        "Samarqand viloyati": { lat: 39.6542, lon: 66.9597, districts: { "Ishtixon tumani": [39.9664, 66.4861], "Jomboy tumani": [39.6989, 67.0933], "Samarqand shahri": [39.6542, 66.9597], "Urgut tumani": [39.4022, 67.2431], "Pastdarg‘om tumani": [39.6156, 66.6525], "Bulung‘ur tumani": [39.7647, 67.2714], "Kattaqo‘rg‘on tumani": [39.8989, 66.2561], "Oqdaryo tumani": [39.8569, 66.7167] } },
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
        let bestDistrict = "Ishtixon tumani";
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
        { id: "kuzgi_bugdoy", name: "Kuzgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N180 P90 K60", cycleDays: 245, frostSensitive: false, varieties: "Yumshoq bug‘doy, Timiryazevka 150, Yelanchik, Alekseyvich, Graf" },
        { id: "bahorgi_bugdoy", name: "Bahorgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N140 P80 K50", cycleDays: 115, frostSensitive: false, varieties: "Sanzar-4, Hazrati Bashir" },
        { id: "arpa", name: "Arpa (kuzgi / bahorgi)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N120 P70 K45", cycleDays: 210, frostSensitive: false, varieties: "Lalmikor, Qizilqo‘rg‘on" },
        { id: "makkajo_don", name: "Makkajo‘xori (don uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N200 P100 K80", cycleDays: 125, frostSensitive: true, varieties: "O‘zbekiston-306, Qorasuv-350" },
        { id: "makkajo_silos", name: "Makkajo‘xori (silos uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N220 P100 K90", cycleDays: 105, frostSensitive: true, varieties: "Vatan, Perejaslavskiy" },
        { id: "sholi", name: "Sholi", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N180 P90 K90", cycleDays: 120, frostSensitive: true, varieties: "Avangard, Lazurniy, Iskandar" },
        { id: "mosh", name: "Mosh (takroriy va asosiy)", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N40 P70 K50", cycleDays: 75, frostSensitive: true, varieties: "Durdona, Marjon, Zilola" },
        { id: "loviya", name: "Loviya", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N45 P75 K55", cycleDays: 85, frostSensitive: true, varieties: "Ravot, Mahalliy oq" },
        { id: "noxat", name: "No‘xat", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N35 P65 K45", cycleDays: 95, frostSensitive: false, varieties: "Yulduz, Umid" },
        { id: "soya", name: "Soya", group: "don", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N60 P90 K60", cycleDays: 115, frostSensitive: true, varieties: "Do‘stlik, Orzu, Nafis" },
        { id: "goza", name: "G‘o‘za (Paxta)", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N200 P140 K100", cycleDays: 145, frostSensitive: true, varieties: "S-6524, Buxoro-102, Andijon-36, Porloq-4" },
        { id: "kungaboqar", name: "Kungaboqar", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N100 P80 K80", cycleDays: 110, frostSensitive: false, varieties: "Jahongir, Rodnik" },
        { id: "qand_lavlagi", name: "Qand lavlagi", group: "texnik", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N180 P120 K140", cycleDays: 150, frostSensitive: false, varieties: "Bordo, Yaltushkovskaya" },
        { id: "tamaki", name: "Tamaki", group: "texnik", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N110 P90 K120", cycleDays: 130, frostSensitive: true, varieties: "Dyubek, Izmir" },
        { id: "raps", name: "Raps (moyli)", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N150 P80 K70", cycleDays: 220, frostSensitive: false, varieties: "Neman, Loris" },
        { id: "kunjut", name: "Kunjut", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N70 P60 K50", cycleDays: 100, frostSensitive: true, varieties: "Toshkent-122, Qora-shahzoda" },
        { id: "kartoshka", name: "Kartoshka", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N160 P120 K180", cycleDays: 95, frostSensitive: true, varieties: "Gala, Arizona, Pikasso, Sante" },
        { id: "pomidor_dala", name: "Pomidor (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.tomato, npk: "N180 P120 K200", cycleDays: 105, frostSensitive: true, varieties: "Bobkat F1, Volgogradskiy, Rio Grande" },
        { id: "bodring_dala", name: "Bodring (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P100 K160", cycleDays: 75, frostSensitive: true, varieties: "O‘zbekiston-740, Orzu F1" },
        { id: "piyoz", name: "Piyoz (bosh piyoz)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N180 P120 K140", cycleDays: 130, frostSensitive: false, varieties: "Istiqbol, Banko, Manas F1" },
        { id: "sabzi", name: "Sabzi", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P100 K150", cycleDays: 100, frostSensitive: false, varieties: "Mirzoyi sariq, Mirzoyi qizil, Shantane" },
        { id: "karam", name: "Karam (oq bosh)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N200 P120 K180", cycleDays: 110, frostSensitive: false, varieties: "Saratoni, Toshkent-10, Aggressor F1" },
        { id: "gulkaram", name: "Gulkaram va Brokkoli", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N180 P110 K160", cycleDays: 85, frostSensitive: false, varieties: "Snoubol, Parthenon F1" },
        { id: "baqlajon", name: "Baqlajon", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N170 P110 K180", cycleDays: 110, frostSensitive: true, varieties: "Almaz, Qora shahzoda, Epic F1" },
        { id: "qalampir_shirin", name: "Shirin qalampir (bolgarskiy)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N160 P110 K180", cycleDays: 105, frostSensitive: true, varieties: "Zarya, Kalifornia Wonder, Vedrana F1" },
        { id: "qalampir_achchiq", name: "Achchiq qalampir", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P90 K150", cycleDays: 100, frostSensitive: true, varieties: "Marg‘ilon-330, Uchqun" },
        { id: "sarimsoq", name: "Sarimsoqpiyoz (chesnok)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N140 P100 K120", cycleDays: 210, frostSensitive: false, varieties: "Janubiy binafsha, Mayskiy" },
        { id: "osh_lavlagi", name: "Osh lavlagi (qizil)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N130 P90 K150", cycleDays: 95, frostSensitive: false, varieties: "Bordo-237, Pablo F1" },
        { id: "turp_sholgom", name: "Turp va Sholg‘om", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N100 P70 K110", cycleDays: 70, frostSensitive: false, varieties: "Marg‘ilon turpi, Namangan sholg‘omi" },
        { id: "kokatlar_dala", name: "Ko‘katlar (ukrop, kashnich, ismaloq)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N90 P50 K70", cycleDays: 45, frostSensitive: false, varieties: "Orom, Uzbekskiy-243" },
        { id: "pomidor_issiqxona", name: "Pomidor (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.tomato, npk: "N280 P150 K360", cycleDays: 160, frostSensitive: true, varieties: "Pink Paradise F1, Alamina F1, Torry F1" },
        { id: "bodring_issiqxona", name: "Bodring (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.soilPlant, npk: "N240 P130 K300", cycleDays: 120, frostSensitive: true, varieties: "Multistar F1, Kuraj F1, Merenga F1" },
        { id: "qulupnay_issiqxona", name: "Qulupnay (issiqxona / ochiq dala)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.tomato, npk: "N140 P90 K180", cycleDays: 110, frostSensitive: true, varieties: "Albion, San Andreas, Murano, Kabrillo" },
        { id: "qalampir_issiqxona", name: "Shirin qalampir (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.soilPlant, npk: "N220 P130 K280", cycleDays: 150, frostSensitive: true, varieties: "Magno F1, Ferrari F1" },
        { id: "salat_issiqxona", name: "Salat bargi va ko‘katlar (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.soilPlant, npk: "N110 P60 K120", cycleDays: 40, frostSensitive: true, varieties: "Lollo Bionda, Aysberg" },
        { id: "qovun", name: "Qovun", group: "poliz", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N110 P90 K120", cycleDays: 90, frostSensitive: true, varieties: "Obi novvot, Bo‘rikalla, Ko‘kcha, Amiri" },
        { id: "tarvuz", name: "Tarvuz", group: "poliz", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N120 P90 K130", cycleDays: 85, frostSensitive: true, varieties: "Krimson Svit, Chillaki, Dolbi F1" },
        { id: "qovoq", name: "Qovoq (oshqovoq)", group: "poliz", env: "Ochiq dala", img: PHOTOS.soilPlant, npk: "N100 P80 K110", cycleDays: 110, frostSensitive: true, varieties: "Ispanskiy-73, Palov kadu" },
        { id: "olxori", name: "Olxo‘ri (Vengerka domashnaya)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P90 K160", cycleDays: 165, frostSensitive: true, varieties: "Vengerka domashnaya, Stenli, Ispolinskaya" },
        { id: "olma", name: "Olma (intensiv va an’anaviy)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P90 K180", cycleDays: 180, frostSensitive: false, varieties: "Golden Delishes, Semerenko, Fuji, Gala" },
        { id: "nok", name: "Nok", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P85 K150", cycleDays: 175, frostSensitive: false, varieties: "Lesnaya krasavitsa, Konferens" },
        { id: "gilos", name: "Gilos va Olcha", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P80 K150", cycleDays: 110, frostSensitive: true, varieties: "Valovye serdtse, Bahor, Revershon" },
        { id: "shaftoli_orik", name: "Shaftoli va O‘rik", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P85 K160", cycleDays: 135, frostSensitive: true, varieties: "Subxoni, Arzami, Elberta, Nektarin" },
        { id: "uzum", name: "Uzum (tokzor)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P100 K180", cycleDays: 160, frostSensitive: true, varieties: "Kishmish qora, Husayni, Toyfi, Rizamat" },
        { id: "yongoq_bodom", name: "Yong‘oq va Bodom", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P100 K140", cycleDays: 180, frostSensitive: true, varieties: "Chandler, Ideal, Bo‘stonliq" },
        { id: "beda", name: "Beda (ko‘p yillik ozuqa)", group: "don", env: "Ochiq dala", img: PHOTOS.wheat, npk: "N40 P120 K100", cycleDays: 180, frostSensitive: false, varieties: "Toshkent-1, Xiva, Boygul" }
    ];

    function buildIndividualCarePlan(crop) {
        const d = crop.cycleDays || 120;
        return [
            { offsetDays: 0, dayBadge: "1-bosqich (Ekish)", title: "Yer tayyorlash va urug‘/ko‘chat ekish", shortDesc: `${crop.name} uchun asosiy o‘g‘it va ekish`, rowPhoto: PHOTOS.soilPlant, fertNorm: `${crop.npk} (30% asosiy o‘g‘it)`, product: "Ammofos + Urug‘lik", actionType: "fert", detailSteps: [`Dalani tekislang va ${crop.npk} me’yoridagi asosiy fosfor-kaliy o‘g‘itini kiriting.`, `Tavsiya etilgan navlar (${crop.varieties}) urug‘ini optimal chuqurlikka eking.`, `Tuproq namligini 65–70% atrofida saqlang.`] },
            { offsetDays: Math.round(d * 0.15), dayBadge: `${Math.round(d * 0.15)}-kun`, title: "Nihollash va ildizni mustahkamlash", shortDesc: "Nihollar holatini tekshirish va yumshatish", rowPhoto: crop.img, fertNorm: "Biostimulyator + Engil azot", product: "Aminomass / Izabion", actionType: "chem", detailSteps: [`Qator oralig‘idagi qatqaloqni yumshating.`, `Ildiz tizimi tez rivojlanishi uchun biostimulyator qo‘llang.`, `Dastlabki zararkunandalarni tekshiring.`] },
            { offsetDays: Math.round(d * 0.35), dayBadge: `${Math.round(d * 0.35)}-kun`, title: "1-kompleks oziqlantirish va parvarish", shortDesc: "Vegetativ o‘sish va begona o‘tlarga qarshi", rowPhoto: PHOTOS.fertilizer, fertNorm: "Karbamid / Ammiakli selitra", product: "Karbamid / Selitra", actionType: "fert", detailSteps: [`Jadal o‘sish bosqichida 1-azotli o‘g‘itlashni o‘tkazing.`, `Begona o‘tlarga qarshi kultivatsiya yoki gerbitsid qo‘llang.`, `O‘g‘itlashdan keyin me’yorida sug‘oring.`] },
            { offsetDays: Math.round(d * 0.60), dayBadge: `${Math.round(d * 0.60)}-kun`, title: "Gullash – Hosil tugish va sug‘orish", shortDesc: "Hosil tugishni qo‘llab-quvvatlash", rowPhoto: PHOTOS.irrigation, fertNorm: "Kaliy + Fosfor + Mikroelementlar", product: "NPK + Sug‘orish", actionType: "irr", detailSteps: [`Gullash va hosil tugishda namlikni keskin pasaytirib yubormang.`, `Tugunchalar to‘kilishini kamaytirish uchun kaliy va mikroelementlar bering.`, `Kasallik va zararkunandalarni ko‘zdan kechiring.`] },
            { offsetDays: Math.round(d * 0.88), dayBadge: `${Math.round(d * 0.88)}-kun`, title: "Pishish va hosil yig‘im-terimiga tayyorgarlik", shortDesc: "Hosilni nobudgarchiliksiz yig‘ib olish", rowPhoto: PHOTOS.tractorField, fertNorm: "Kaliy sulfat (sifat uchun)", product: "Qoplar va jihozlar", actionType: "goods", detailSteps: [`Hosil pishish arafasida ortiqcha azot berishni to‘xtating.`, `O‘rim-terim texnikasi va qoplarni tayyorlang.`, `Quruq ob-havo kunlarida hosilni yig‘ib oling.`] }
        ];
    }

    const CROP_MAP = {};
    ALL_46_CROPS.forEach(c => { CROP_MAP[c.id] = { ...c, plan: buildIndividualCarePlan(c) }; });

    // =========================================================================
    // 1. RANGLI OB-HAVO IKONKALARI (CSS BILAN KAFOLATLANGAN)
    // =========================================================================
    function windDegToDirUz(deg) {
        const dirs = ["Shimol", "Shimoli-sharq", "Sharq", "Janubi-sharq", "Janub", "Janubi-g‘arb", "G‘arb", "Shimoli-g‘arb"];
        return dirs[Math.round(((deg || 0) % 360) / 45) % 8];
    }

    function wmoCodeToMeta(code) {
        if (code === 0) return { text: "Ochiq quyoshli", icon: "fa-sun", color: "#F59E0B" };
        if ([1, 2].includes(code)) return { text: "Qisman bulutli", icon: "fa-cloud-sun", color: "#F59E0B" };
        if (code === 3 || [45, 48].includes(code)) return { text: "Bulutli", icon: "fa-cloud", color: "#94A3B8" };
        if ([71, 73, 75, 77, 85, 86].includes(code)) return { text: "Qor yog‘ishi", icon: "fa-snowflake", color: "#38BDF8" };
        if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) return { text: "Yomg‘ir kutilmoqda", icon: "fa-cloud-rain", color: "#0EA5E9" };
        return { text: "Qisman bulutli", icon: "fa-cloud-sun", color: "#F59E0B" };
    }

    function generateAgroAlertsFromForecast(forecastDays, activeCrop) {
        const next3 = (forecastDays || []).slice(0, 3);
        const rainDay = next3.find(d => d.precipMm >= 2 || d.precipProb >= 55);
        const windDay = next3.find(d => d.windMax >= 16);
        const frostDay = next3.find(d => d.tMin <= 2);
        const cropContext = activeCrop ? activeCrop.name : "ekinlar";

        return [
            {
                icon: "fa-cloud-rain",
                iconColor: "#0EA5E9",
                bg: "#E0F2FE",
                title: "Yomg‘ir kutilmoqda",
                desc: rainDay
                    ? `${rainDay.label} kuni ${rainDay.precipMm} mm yomg‘ir bo‘lishi mumkin. Sug‘orish rejasini qayta ko‘rib chiqing.`
                    : "Yaqin kunlarda yomg‘ir bo‘lishi mumkin. Sug‘orish rejasini qayta ko‘rib chiqing."
            },
            {
                icon: "fa-wind",
                iconColor: "#F59E0B",
                bg: "#FEF3C7",
                title: "Kuchli shamol",
                desc: windDay
                    ? `${windDay.label} kuni shamol ${windDay.windMax} km/soat (${windDay.windDir}) gacha kuchayadi. Purkash ishlarini kechiktiring.`
                    : "Purkash ishlarini shamol sharoitiga qarab rejalashtiring."
            },
            {
                icon: "fa-snowflake",
                iconColor: "#38BDF8",
                bg: "#E0F2FE",
                title: "Sovuq xavfi",
                desc: frostDay
                    ? `${frostDay.label} kechasi harorat ${frostDay.tMin}°C gacha pasayadi. ${cropContext} va issiqsevar ko‘chatlarni himoyalang.`
                    : "Past harorat sezgir ekinlarga ta’sir qilishi mumkin."
            }
        ];
    }

    // =========================================================================
    // 2. AVTOMATIK JOYLASHUV VA 10 KUNLIK WEATHER SERVICE
    // =========================================================================
    const WeatherService = {
        state: {
            region: "Samarqand viloyati",
            district: "Ishtixon tumani",
            lat: 39.9664,
            lon: 66.4861,
            current: { temp: 12, tMax: 15, tMin: 7, condText: "Qisman bulutli", icon: "fa-cloud-sun", color: "#F59E0B", humidity: 65, windSpeed: 8, windDir: "Shimoli-sharq", precipMm: 0, sunrise: "06:42", sunset: "17:21" },
            days10: [],
            updatedAt: 0
        },

        init() {
            try {
                const savedLoc = JSON.parse(localStorage.getItem(STORE_KEYS.LOCATION) || 'null');
                if (savedLoc && savedLoc.region) Object.assign(this.state, savedLoc);
                const cached = JSON.parse(localStorage.getItem(STORE_KEYS.WEATHER_CACHE) || 'null');
                if (cached && Array.isArray(cached.days10) && cached.days10.length >= 10) Object.assign(this.state, cached);
            } catch (_) {}
            this.buildFallback10DaysIfEmpty();
            this.syncTopHeader();
        },

        buildFallback10DaysIfEmpty() {
            if (this.state.days10.length >= 10) return;
            const base = new Date();
            const highs = [12, 10, 11, 14, 13, 15, 16, 15, 14, 13];
            const lows = [7, 5, 6, 7, 8, 9, 10, 9, 8, 7];
            const codes = [2, 61, 2, 1, 2, 2, 0, 2, 2, 2];
            const precips = [0, 5, 0, 0, 0, 0, 1, 0, 0, 0];
            this.state.days10 = Array.from({ length: 10 }, (_, i) => {
                const d = new Date(base);
                d.setDate(base.getDate() + i);
                const m = wmoCodeToMeta(codes[i]);
                return {
                    dateStr: d.toISOString().slice(0, 10),
                    label: i === 0 ? "Bugun" : WEEKDAYS_SHORT[(d.getDay() + 6) % 7],
                    dateLabel: `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}`,
                    fullDateLabel: `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}, ${WEEKDAYS_UZ_SHORT[d.getDay()]}`,
                    tMax: highs[i], tMin: lows[i], precipProb: precips[i] > 0 ? 75 : 10,
                    precipMm: precips[i], windMax: 8 + (i % 4) * 3, windDir: "Shimoli-sharq",
                    humidity: 60 + (i % 3) * 5, condText: m.text, icon: m.icon, color: m.color,
                    sunrise: "06:42", sunset: "17:21"
                };
            });
        },

        async autoDetectLocationOnStartup() {
            if (localStorage.getItem(STORE_KEYS.LOCATION)) {
                await this.fetch10DayForecast(false);
                return;
            }
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (pos) => {
                        const nearest = findNearestUzLocation(pos.coords.latitude, pos.coords.longitude);
                        this.state.lat = pos.coords.latitude;
                        this.state.lon = pos.coords.longitude;
                        this.state.region = nearest.region;
                        this.state.district = nearest.district;
                        localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({ region: this.state.region, district: this.state.district, lat: this.state.lat, lon: this.state.lon }));
                        await this.fetch10DayForecast(true);
                        rerenderBothViews();
                    },
                    async () => { await this.detectByIPFallback(); },
                    { timeout: 6000 }
                );
            } else {
                await this.detectByIPFallback();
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
                        localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({ region: this.state.region, district: this.state.district, lat: this.state.lat, lon: this.state.lon }));
                    }
                }
            } catch (_) {}
            await this.fetch10DayForecast(true);
            rerenderBothViews();
        },

        async fetch10DayForecast(forceRefresh = false) {
            const now = Date.now();
            const cacheKey = `${this.state.lat.toFixed(2)}_${this.state.lon.toFixed(2)}`;
            if (!forceRefresh && this.state.cacheKey === cacheKey && (now - this.state.updatedAt) < CACHE_TTL_MS && this.state.days10.length >= 10) {
                this.syncTopHeader();
                return this.state;
            }
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${this.state.lat}&longitude=${this.state.lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,sunrise,sunset&forecast_days=10&timezone=auto`;
            try {
                const res = await fetch(url);
                if (!res.ok) throw new Error("API error");
                const data = await res.json();
                const curMeta = wmoCodeToMeta(data.current?.weather_code ?? 2);
                const days10 = (data.daily?.time || []).map((iso, idx) => {
                    const d = new Date(iso + 'T00:00:00');
                    const m = wmoCodeToMeta(data.daily.weather_code[idx]);
                    return {
                        dateStr: iso,
                        label: idx === 0 ? "Bugun" : WEEKDAYS_SHORT[(d.getDay() + 6) % 7],
                        dateLabel: `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}`,
                        fullDateLabel: `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}, ${WEEKDAYS_UZ_SHORT[d.getDay()]}`,
                        tMax: Math.round(data.daily.temperature_2m_max[idx]),
                        tMin: Math.round(data.daily.temperature_2m_min[idx]),
                        precipProb: Math.round(data.daily.precipitation_probability_max?.[idx] ?? 0),
                        precipMm: Math.round(Number(data.daily.precipitation_sum?.[idx] ?? 0)),
                        windMax: Math.round(data.daily.wind_speed_10m_max?.[idx] ?? 0),
                        windDir: windDegToDirUz(data.daily.wind_direction_10m_dominant?.[idx] ?? 0),
                        humidity: Math.round(data.daily.relative_humidity_2m_mean?.[idx] ?? data.current?.relative_humidity_2m ?? 60),
                        condText: m.text, icon: m.icon, color: m.color,
                        sunrise: (data.daily.sunrise?.[idx] || "T06:42").split('T')[1] || "06:42",
                        sunset: (data.daily.sunset?.[idx] || "T17:21").split('T')[1] || "17:21"
                    };
                });
                this.state = {
                    ...this.state, cacheKey, updatedAt: now,
                    current: {
                        temp: Math.round(data.current?.temperature_2m ?? days10[0]?.tMax ?? 12),
                        tMax: days10[0]?.tMax ?? 15, tMin: days10[0]?.tMin ?? 7,
                        condText: curMeta.text, icon: curMeta.icon, color: curMeta.color,
                        humidity: Math.round(data.current?.relative_humidity_2m ?? 65),
                        windSpeed: Math.round(data.current?.wind_speed_10m ?? 8),
                        windDir: windDegToDirUz(data.current?.wind_direction_10m ?? 0),
                        precipMm: Math.round(Number(data.current?.precipitation ?? 0)),
                        sunrise: days10[0]?.sunrise || "06:42", sunset: days10[0]?.sunset || "17:21"
                    },
                    days10
                };
                localStorage.setItem(STORE_KEYS.WEATHER_CACHE, JSON.stringify(this.state));
            } catch (_) {
                this.buildFallback10DaysIfEmpty();
            }
            this.syncTopHeader();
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
            localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({ region, district: finalDist, lat: coords[0], lon: coords[1] }));
            await this.fetch10DayForecast(true);
            rerenderBothViews();
        },

        detectGPSLocation() {
            if (!navigator.geolocation) return;
            if (typeof window.showToast === 'function') window.showToast("Joylashuv aniqlanmoqda...");
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const nearest = findNearestUzLocation(pos.coords.latitude, pos.coords.longitude);
                    this.state.lat = pos.coords.latitude;
                    this.state.lon = pos.coords.longitude;
                    this.state.region = nearest.region;
                    this.state.district = nearest.district;
                    localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({ region: nearest.region, district: nearest.district, lat: this.state.lat, lon: this.state.lon }));
                    await this.fetch10DayForecast(true);
                    rerenderBothViews();
                    if (typeof window.showToast === 'function') window.showToast(`Joylashuv aniqlandi: ${nearest.district}, ${nearest.region}`);
                },
                () => {
                    if (typeof window.showToast === 'function') window.showToast("GPS ruxsati berilmadi — ro‘yxatdan tanlang");
                },
                { timeout: 8000 }
            );
        },

        syncTopHeader() {
            const tempEl = document.getElementById('headerWeatherTemp') || document.querySelector('[data-weather-temp]');
            const regEl = document.getElementById('headerWeatherRegion') || document.querySelector('[data-weather-region]');
            if (tempEl) tempEl.textContent = `${this.state.current.temp > 0 ? '+' : ''}${this.state.current.temp}°C`;
            if (regEl) regEl.textContent = `${this.state.district}, ${this.state.region}`;
        }
    };

    window.BogbonWeatherService = WeatherService;

    // =========================================================================
    // 3. AGRO-KALENDAR HOLATI VA SAQLASH
    // =========================================================================
    let calState = {
        drawerTab: 'my_fields',
        selectedGroup: 'all',
        cropSearch: '',
        selectedCropId: 'kuzgi_bugdoy',
        activeFieldId: null,
        viewYear: new Date().getFullYear(),
        viewMonth: new Date().getMonth(),
        selectedDayNum: new Date().getDate(),
        selectedDateStr: new Date().toISOString().slice(0, 10),
        fields: [],
        customEvents: [],
        doneTaskIds: [],
        notes: [],
        notifyPrefs: { browserEnabled: false }
    };

    function loadCalendarStorage() {
        try {
            calState.fields = JSON.parse(localStorage.getItem(STORE_KEYS.FIELDS) || '[]') || [];
            if (calState.fields.length > 0) calState.activeFieldId = calState.fields[0].id;
            calState.customEvents = JSON.parse(localStorage.getItem(STORE_KEYS.CUSTOM_EVENTS) || '[]') || [];
            calState.doneTaskIds = JSON.parse(localStorage.getItem(STORE_KEYS.DONE_TASKS) || '[]') || [];
            calState.notes = JSON.parse(localStorage.getItem(STORE_KEYS.NOTES) || '[]') || [];
            const np = JSON.parse(localStorage.getItem(STORE_KEYS.NOTIFY) || 'null');
            if (np) calState.notifyPrefs = { ...calState.notifyPrefs, ...np };
        } catch (_) {}
    }

    function saveCalendarStorage() {
        try {
            localStorage.setItem(STORE_KEYS.FIELDS, JSON.stringify(calState.fields));
            localStorage.setItem(STORE_KEYS.CUSTOM_EVENTS, JSON.stringify(calState.customEvents));
            localStorage.setItem(STORE_KEYS.DONE_TASKS, JSON.stringify(calState.doneTaskIds));
            localStorage.setItem(STORE_KEYS.NOTES, JSON.stringify(calState.notes));
            localStorage.setItem(STORE_KEYS.NOTIFY, JSON.stringify(calState.notifyPrefs));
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
                    id: taskId, fieldId: field.id, isCustom: false, cropId: field.cropId,
                    cropName: tpl.name, area: field.area, variety: field.variety || tpl.varieties.split(',')[0],
                    location: `${field.district}, ${field.region}`, dateObj, dateStr: dateObj.toISOString().slice(0, 10),
                    dayBadge: item.dayBadge, diffDays, title: item.title, shortDesc: item.shortDesc,
                    rowPhoto: item.rowPhoto || tpl.img, detailSteps: item.detailSteps,
                    fertNorm: item.fertNorm, product: item.product, actionType: item.actionType, isDone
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
                id: ev.id, fieldId: ev.fieldId || null, isCustom: true, cropId: ev.cropId,
                cropName: tpl.name, dateObj, dateStr: ev.dateStr,
                dayBadge: `${dateObj.getDate()}-${MONTHS_SHORT[dateObj.getMonth()]}`, diffDays,
                title: ev.title, shortDesc: ev.desc || "Shaxsiy agrotexnik tadbir", rowPhoto: tpl.img,
                detailSteps: [ev.desc || ev.title, ev.extraNote || "Ob-havo sharoitiga mos holda bajaring."],
                fertNorm: tpl.npk, product: "Agrotexnik tadbir", actionType: "fert", isDone
            });
        });

        return events.sort((a, b) => a.dateObj - b.dateObj);
    }

    // =========================================================================
    // 4. IZOLYATSIYALANGAN CSS USLUBLAR (TUGMALAR VA IKONKALAR BUZILMASLIGI UCHUN)
    // =========================================================================
    function injectIsolatedStyles() {
        if (document.getElementById('bogbonAgroCalStyles')) return;
        const style = document.createElement('style');
        style.id = 'bogbonAgroCalStyles';
        style.textContent = `
            #bogbonAgroCalRoot {
                font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
                background: #F4F9F4;
                border: 1px solid #DCEAD9;
                border-radius: 28px;
                padding: 18px;
                box-shadow: 0 10px 30px -10px rgba(15, 76, 36, 0.08);
                color: #0F172A;
            }
            #bogbonAgroCalRoot * { box-sizing: border-box; }
            .bac-top-grid {
                display: grid;
                grid-template-columns: 1.25fr 1.15fr 0.85fr;
                gap: 16px;
                margin-bottom: 16px;
            }
            .bac-main-grid {
                display: grid;
                grid-template-columns: 1.05fr 1.25fr 0.85fr;
                gap: 16px;
                align-items: stretch;
            }
            @media (max-width: 1024px) {
                .bac-top-grid, .bac-main-grid { grid-template-columns: 1fr; }
            }
            .bac-card {
                background: #FFFFFF;
                border: 1px solid #DCEAD9;
                border-radius: 22px;
                padding: 16px;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
            }
            .bac-hero-card {
                position: relative;
                border-radius: 22px;
                overflow: hidden;
                min-height: 220px;
                padding: 22px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                background-size: cover;
                background-position: center right;
                border: 1px solid #DCEAD9;
            }
            .bac-hero-overlay {
                position: absolute;
                inset: 0;
                background: linear-gradient(95deg, rgba(246,250,244,0.97) 0%, rgba(246,250,244,0.88) 48%, rgba(246,250,244,0.18) 100%);
            }
            .bac-btn-green {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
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
                gap: 6px;
                background: #EEF7EE;
                color: #16803C !important;
                font-weight: 800;
                font-size: 12px;
                padding: 7px 13px;
                border-radius: 999px;
                border: 1px solid #C8E6C9;
                cursor: pointer;
                transition: all 0.2s;
            }
            .bac-btn-soft:hover { background: #16803C; color: #FFFFFF !important; }
            .bac-advice-card {
                position: relative;
                border-radius: 22px;
                overflow: hidden;
                min-height: 220px;
                padding: 18px;
                color: #FFFFFF;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                background: linear-gradient(155deg, #16803C 0%, #0C5728 60%, #063819 100%);
                box-shadow: 0 6px 18px rgba(12, 87, 40, 0.22);
            }
            .bac-advice-thumb {
                position: absolute;
                right: -6px;
                bottom: -6px;
                width: 135px;
                height: 135px;
                object-fit: cover;
                border-radius: 24px 0 0 0;
                opacity: 0.55;
                pointer-events: none;
            }
            .bac-btn-glass {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: rgba(255,255,255,0.22);
                color: #FFFFFF !important;
                font-weight: 800;
                font-size: 12px;
                padding: 7px 14px;
                border-radius: 999px;
                border: 1px solid rgba(255,255,255,0.25);
                cursor: pointer;
                width: fit-content;
            }
            .bac-btn-glass:hover { background: rgba(255,255,255,0.34); }
            .bac-10day-strip {
                display: grid;
                grid-template-columns: repeat(10, minmax(52px, 1fr));
                gap: 6px;
                overflow-x: auto;
                padding-bottom: 4px;
            }
            .bac-day-pill {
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
            .bac-day-pill.active {
                background: #EEF7EE;
                border-color: #16803C;
            }
            .bac-cal-grid {
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 4px;
            }
            .bac-cal-day {
                height: 32px;
                border-radius: 9px;
                border: none;
                background: transparent;
                font-size: 12px;
                font-weight: 700;
                color: #334155;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                cursor: pointer;
            }
            .bac-cal-day.selected { background: #16803C !important; color: #FFFFFF !important; font-weight: 900; }
            .bac-cal-day.warn { background: #FEF3C7; color: #92400E; }
            .bac-cal-day.future { background: #E0F2FE; color: #075985; }
            .bac-task-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 0;
                border-bottom: 1px solid #F1F5F9;
            }
            .bac-task-row:last-child { border-bottom: none; }
            .bac-footer-banner {
                position: relative;
                border-radius: 22px;
                overflow: hidden;
                min-height: 138px;
                padding: 16px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                background-size: cover;
                background-position: center right;
                border: 1px solid #DCEAD9;
            }
        `;
        document.head.appendChild(style);
    }

    // =========================================================================
    // 5. "BATAFSIL KO'RISH" MODALI (MENING DALALARIM + 46 EKIN + AGRO-ESLATMALAR)
    // =========================================================================
    window.openAgroWorkspaceModal = function (tabName = 'my_fields') {
        calState.drawerTab = tabName;
        let modal = document.getElementById('bogbonAgroWorkspaceModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'bogbonAgroWorkspaceModal';
            modal.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,0.75);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;';
            modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };
            document.body.appendChild(modal);
        }
        modal.style.display = 'flex';
        renderAgroWorkspaceModal();
    };

    function renderAgroWorkspaceModal() {
        const modal = document.getElementById('bogbonAgroWorkspaceModal');
        if (!modal || modal.style.display === 'none') return;

        const w = WeatherService.state;
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0] || null;
        const activeCrop = CROP_MAP[activeField?.cropId || calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        const alerts = generateAgroAlertsFromForecast(w.days10, activeCrop);
        const allEvents = buildAllAgroEvents();

        let bodyHtml = '';

        if (calState.drawerTab === 'my_fields') {
            if (calState.fields.length === 0) {
                bodyHtml = `
                    <div style="background:#fff;border:1px solid #DCEAD9;border-radius:20px;padding:32px;text-align:center;">
                        <div style="width:52px;height:52px;border-radius:16px;background:#E8F5E9;color:#16803C;display:flex;align-items:center;justify-content:center;font-size:22px;margin:0 auto 12px;">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <h4 style="font-size:18px;font-weight:900;color:#0F172A;margin:0 0 6px;">Hali dalangiz qo‘shilmagan</h4>
                        <p style="font-size:13px;color:#475569;max-width:440px;margin:0 auto 16px;">
                            46 xil ochiq dala va issiqxona ekinlaridan birini tanlang, maydon va ekish sanasini kiriting — rejadagi agrotexnik ishlar ro‘yxati avtomatik tuziladi.
                        </p>
                        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
                            <button type="button" onclick="window.openAddFieldModal()" class="bac-btn-green">+ Yangi dala qo‘shish</button>
                            <button type="button" onclick="window.switchAgroWorkspaceTab('catalog')" class="bac-btn-soft">46 ta ekin rejasini ko‘rish</button>
                        </div>
                    </div>
                `;
            } else {
                const fieldCrop = CROP_MAP[activeField.cropId] || CROP_MAP.kuzgi_bugdoy;
                const fieldEvents = buildAllAgroEvents(activeField.id);
                const switchBtns = calState.fields.length > 1
                    ? `<div style="display:flex;flex-wrap:wrap;gap:6px;padding-bottom:12px;border-bottom:1px solid #F1F5F9;margin-bottom:12px;">
                        ${calState.fields.map(f => {
                            const cObj = CROP_MAP[f.cropId] || CROP_MAP.kuzgi_bugdoy;
                            const isCur = f.id === activeField.id;
                            return `<button type="button" onclick="window.selectActiveFarmerField('${f.id}')" style="padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;border:none;cursor:pointer;background:${isCur ? '#16803C' : '#EEF7EE'};color:${isCur ? '#fff' : '#16803C'};">${cObj.name} (${f.area} ga)</button>`;
                        }).join('')}
                       </div>` : '';

                bodyHtml = `
                    <div style="background:#fff;border:1px solid #DCEAD9;border-radius:20px;padding:18px;">
                        ${switchBtns}
                        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:1px solid #F1F5F9;margin-bottom:12px;">
                            <div style="display:flex;align-items:center;gap:12px;">
                                <img src="${fieldCrop.img}" style="width:52px;height:52px;border-radius:12px;object-fit:cover;">
                                <div>
                                    <div style="font-size:16px;font-weight:900;color:#0F172A;">${fieldCrop.name} — ${activeField.area} ga</div>
                                    <div style="font-size:12px;color:#64748B;">Ekilgan: <strong>${activeField.plantedDate}</strong> • Nav: <strong>${activeField.variety || fieldCrop.varieties.split(',')[0]}</strong> • ${activeField.district}</div>
                                </div>
                            </div>
                            <div style="display:flex;gap:8px;">
                                <button type="button" onclick="window.openCustomEventModal()" class="bac-btn-soft">+ Tadbir</button>
                                <button type="button" onclick="window.openAddFieldModal()" class="bac-btn-green">+ Dala</button>
                                <button type="button" onclick="window.deleteFarmerField('${activeField.id}')" style="background:#FFF1F2;color:#E11D48;border:none;border-radius:999px;padding:6px 12px;font-size:11px;font-weight:800;cursor:pointer;">O‘chirish</button>
                            </div>
                        </div>

                        <div style="display:flex;flex-direction:column;gap:8px;">
                            ${fieldEvents.map((ev, idx) => `
                                <div style="padding:10px 12px;border-radius:14px;border:1px solid #DCEAD9;background:${ev.isDone ? '#F8FAFC' : '#FAFCFA'};display:flex;align-items:center;justify-content:space-between;gap:10px;">
                                    <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                                        <input type="checkbox" ${ev.isDone ? 'checked' : ''} onchange="window.toggleAgroTaskDone('${ev.id}')" style="width:17px;height:17px;accent-color:#16803C;cursor:pointer;">
                                        <img src="${ev.rowPhoto}" style="width:44px;height:36px;border-radius:8px;object-fit:cover;">
                                        <div>
                                            <div style="font-size:11px;font-weight:800;color:#16803C;">${ev.dateObj.getDate()}-${MONTHS_SHORT[ev.dateObj.getMonth()]} • ${ev.dayBadge}</div>
                                            <div style="font-size:13px;font-weight:900;color:#0F172A;text-decoration:${ev.isDone ? 'line-through' : 'none'};">${ev.title}</div>
                                            <div style="font-size:11px;color:#64748B;">${ev.shortDesc}</div>
                                        </div>
                                    </div>
                                    <button type="button" onclick="window.openTaskDetailModal('${ev.cropId}', ${idx}, '${ev.id}')" class="bac-btn-soft">Batafsil →</button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        } else if (calState.drawerTab === 'catalog') {
            const groups = [
                { id: 'all', label: `Barchasi (${ALL_46_CROPS.length})` },
                { id: 'issiqxona', label: 'Issiqxona' },
                { id: 'sabzavot', label: 'Sabzavotlar' },
                { id: 'poliz', label: 'Poliz' },
                { id: 'don', label: 'Don-dukkakli' },
                { id: 'texnik', label: 'Texnik' },
                { id: 'bog', label: 'Mevali bog‘' }
            ];
            const q = calState.cropSearch.toLowerCase().trim();
            const filtered = ALL_46_CROPS.filter(c => (calState.selectedGroup === 'all' || c.group === calState.selectedGroup) && (!q || c.name.toLowerCase().includes(q) || c.varieties.toLowerCase().includes(q)));
            let curCrop = CROP_MAP[calState.selectedCropId] || ALL_46_CROPS[0];
            if (filtered.length > 0 && !filtered.some(c => c.id === curCrop.id)) {
                curCrop = CROP_MAP[filtered[0].id];
                calState.selectedCropId = curCrop.id;
            }
            const optsHtml = filtered.map(c => `<option value="${c.id}" ${c.id === curCrop.id ? 'selected' : ''}>${c.name} (${c.env})</option>`).join('');

            bodyHtml = `
                <div style="background:linear-gradient(180deg,#F2FAF2 0%,#E6F4E6 100%);border:1px solid #C8E6C9;border-radius:20px;padding:16px;">
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                        ${groups.map(g => `<button type="button" onclick="window.setAgroCalendarGroup('${g.id}')" style="padding:5px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid #C8E6C9;background:${calState.selectedGroup === g.id ? '#16803C' : '#fff'};color:${calState.selectedGroup === g.id ? '#fff' : '#0F4C24'};">${g.label}</button>`).join('')}
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-bottom:12px;">
                        <input type="text" value="${calState.cropSearch}" oninput="window.searchAgroCalendarCrop(this.value)" placeholder="46 ta ekin ichidan qidirish..." style="padding:9px 12px;border-radius:12px;border:1px solid #C8E6C9;font-size:12px;font-weight:700;background:#fff;">
                        <select onchange="window.selectGeneralCalendarCrop(this.value)" style="padding:9px 12px;border-radius:12px;border:1px solid #C8E6C9;font-size:12px;font-weight:800;background:#fff;">${optsHtml}</select>
                    </div>
                    <div style="background:#fff;border:1px solid #C8E6C9;border-radius:16px;padding:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
                        <div style="display:flex;align-items:center;gap:10px;">
                            <img src="${curCrop.img}" style="width:48px;height:48px;border-radius:12px;object-fit:cover;">
                            <div>
                                <div style="font-size:15px;font-weight:900;color:#0F172A;">${curCrop.name} <span style="background:#EEF7EE;color:#16803C;font-size:10px;padding:2px 8px;border-radius:999px;">${curCrop.env}</span></div>
                                <div style="font-size:11px;color:#475569;margin-top:2px;">NPK: <strong>${curCrop.npk}</strong> • Navlar: ${curCrop.varieties}</div>
                            </div>
                        </div>
                        <button type="button" onclick="window.openAddFieldModal(null, '${curCrop.id}')" class="bac-btn-green">+ Dalaga qo‘shish</button>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;max-height:310px;overflow-y:auto;">
                        ${curCrop.plan.map((st, idx) => `
                            <div style="background:#fff;border:1px solid #DCEAD9;border-radius:14px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                                <div>
                                    <div style="font-size:11px;font-weight:800;color:#16803C;">${idx + 1}-bosqich • ${st.dayBadge}</div>
                                    <div style="font-size:13px;font-weight:900;color:#0F172A;">${st.title}</div>
                                    <div style="font-size:11px;color:#64748B;">${st.shortDesc}</div>
                                </div>
                                <button type="button" onclick="window.openTaskDetailModal('${curCrop.id}', ${idx})" class="bac-btn-soft">Batafsil →</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        } else {
            const notifGranted = ('Notification' in window) && Notification.permission === 'granted' && calState.notifyPrefs.browserEnabled;
            bodyHtml = `
                <div style="background:#fff;border:1px solid #DCEAD9;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
                    <div>
                        <div style="font-size:14px;font-weight:900;margin-bottom:8px;">Ob-havo asosidagi agro-ogohlantirishlar (${w.district}, ${w.region})</div>
                        ${alerts.map(a => `
                            <div style="padding:10px 12px;border-radius:12px;background:#F4F9F4;border:1px solid #DCEAD9;margin-bottom:6px;">
                                <div style="font-size:12px;font-weight:900;color:#16803C;">${a.title}</div>
                                <div style="font-size:11px;color:#475569;">${a.desc}</div>
                            </div>
                        `).join('')}
                    </div>
                    <div style="padding:12px;border-radius:14px;background:#EEF7EE;border:1px solid #C8E6C9;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                        <div>
                            <div style="font-size:12px;font-weight:900;">Brauzer / Telefon bildirishnomalari</div>
                            <div style="font-size:11px;color:#475569;">${notifGranted ? '✅ Bildirishnomalar yoqilgan' : 'Muddati kelgan agro-ishlar haqida eslatma'}</div>
                        </div>
                        ${notifGranted
                            ? `<button type="button" onclick="window.sendTestAgroNotification()" class="bac-btn-green">Sinov xabari</button>`
                            : `<button type="button" onclick="window.enableAgroBrowserNotifications()" class="bac-btn-green">Yoqish</button>`}
                    </div>
                    <form onsubmit="window.saveFarmerQuickNote(event)" style="display:flex;flex-direction:column;gap:8px;">
                        <div style="font-size:12px;font-weight:900;">Fermerning shaxsiy eslatmasi</div>
                        <div style="display:flex;gap:8px;">
                            <input type="text" id="farmerQuickNoteInp" placeholder="Masalan: Ertaga Ammofos va Karbamid olib kelish..." style="flex:1;padding:9px 12px;border-radius:12px;border:1px solid #CBD5E1;font-size:12px;">
                            <button type="submit" class="bac-btn-green">Saqlash</button>
                        </div>
                        ${calState.notes.map(n => `
                            <div style="padding:8px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;display:flex;justify-content:space-between;font-size:12px;">
                                <span>📝 <strong>${n.date}</strong>: ${n.text}</span>
                                <button type="button" onclick="window.deleteFarmerQuickNote('${n.id}')" style="color:#E11D48;border:none;background:none;font-weight:900;cursor:pointer;">✕</button>
                            </div>
                        `).join('')}
                    </form>
                </div>
            `;
        }

        modal.innerHTML = `
            <div style="background:#F4F9F4;border:1px solid #DCEAD9;border-radius:26px;max-width:880px;width:100%;overflow:hidden;box-shadow:0 24px 50px rgba(0,0,0,0.3);">
                <div style="background:#fff;padding:16px 20px;border-bottom:1px solid #DCEAD9;display:flex;align-items:center;justify-content:space-between;">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span style="width:36px;height:36px;border-radius:12px;background:#16803C;color:#fff;display:flex;align-items:center;justify-content:center;">
                            <i class="fa-solid fa-seedling"></i>
                        </span>
                        <div>
                            <div style="font-size:16px;font-weight:900;color:#0F172A;">Bog‘bon Agro-kalendar — Boshqaruv markazi</div>
                            <div style="font-size:11px;color:#64748B;">${w.district}, ${w.region} • Jami tadbirlar: ${allEvents.length}</div>
                        </div>
                    </div>
                    <button type="button" onclick="document.getElementById('bogbonAgroWorkspaceModal').style.display='none'" style="width:32px;height:32px;border-radius:10px;border:1px solid #E2E8F0;background:#F8FAFC;cursor:pointer;">✕</button>
                </div>
                <div style="padding:12px 20px 0;display:flex;flex-wrap:wrap;gap:8px;">
                    <button type="button" onclick="window.switchAgroWorkspaceTab('my_fields')" style="padding:8px 14px;border-radius:12px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid #DCEAD9;background:${calState.drawerTab === 'my_fields' ? '#16803C' : '#fff'};color:${calState.drawerTab === 'my_fields' ? '#fff' : '#0F172A'};">🌱 Mening dalalarim (${calState.fields.length})</button>
                    <button type="button" onclick="window.switchAgroWorkspaceTab('catalog')" style="padding:8px 14px;border-radius:12px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid #DCEAD9;background:${calState.drawerTab === 'catalog' ? '#16803C' : '#fff'};color:${calState.drawerTab === 'catalog' ? '#fff' : '#0F172A'};">🌿 46 ta ekin parvarish rejasi</button>
                    <button type="button" onclick="window.switchAgroWorkspaceTab('alerts')" style="padding:8px 14px;border-radius:12px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid #DCEAD9;background:${calState.drawerTab === 'alerts' ? '#16803C' : '#fff'};color:${calState.drawerTab === 'alerts' ? '#fff' : '#0F172A'};">🔔 Agro-eslatmalar</button>
                </div>
                <div style="padding:16px 20px 20px;max-height:76vh;overflow-y:auto;">${bodyHtml}</div>
            </div>
        `;
    }

    // =========================================================================
    // 6. BATAFSIL TOPSHIRIQ, 10 KUNLIK OB-HAVO, TADBIR VA DALA MODALLARI
    // =========================================================================
    window.openTaskDetailModal = function (cropId, stepIndex, eventId) {
        let modal = document.getElementById('agroTaskDetailModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroTaskDetailModal';
            modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;padding:16px;';
            modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };
            document.body.appendChild(modal);
        }
        modal.style.display = 'flex';

        let crop = CROP_MAP[cropId] || CROP_MAP[calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        let step = crop.plan[stepIndex] || crop.plan[0];
        let foundEvent = eventId ? buildAllAgroEvents().find(ev => ev.id === eventId) : null;
        if (foundEvent) {
            crop = CROP_MAP[foundEvent.cropId] || crop;
            step = { dayBadge: `${foundEvent.dateObj.getDate()}-${MONTHS_SHORT[foundEvent.dateObj.getMonth()]}`, title: foundEvent.title, detailSteps: foundEvent.detailSteps, fertNorm: foundEvent.fertNorm, product: foundEvent.product, actionType: foundEvent.actionType };
        }

        const dayW = WeatherService.state.days10[0];
        modal.innerHTML = `
            <div style="background:#fff;border-radius:24px;max-width:540px;width:100%;overflow:hidden;border:1px solid #DCEAD9;box-shadow:0 20px 45px rgba(0,0,0,0.28);">
                <div style="padding:16px 20px;background:#F4F9F4;border-bottom:1px solid #DCEAD9;display:flex;align-items:center;justify-content:space-between;">
                    <div>
                        <span style="background:#16803C;color:#fff;font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;">${step.dayBadge}</span>
                        <h3 style="font-size:17px;font-weight:900;margin:6px 0 0;color:#0F172A;">${step.title}</h3>
                    </div>
                    <button type="button" onclick="document.getElementById('agroTaskDetailModal').style.display='none'" style="width:32px;height:32px;border-radius:10px;border:1px solid #E2E8F0;background:#fff;cursor:pointer;">✕</button>
                </div>
                <div style="padding:18px 20px;display:flex;flex-direction:column;gap:12px;">
                    ${dayW ? `<div style="padding:10px 12px;border-radius:12px;background:#EEF7EE;border:1px solid #C8E6C9;font-size:12px;"><strong>Ob-havo (${dayW.fullDateLabel}):</strong> +${dayW.tMax}° / ${dayW.tMin}°C • ${dayW.condText} • Shamol: ${dayW.windMax} km/s</div>` : ''}
                    <div style="padding:12px 14px;border-radius:14px;background:#F9FCF8;border:1px solid #DCEAD9;">
                        <div style="font-size:11px;font-weight:900;text-transform:uppercase;margin-bottom:8px;">Batafsil nima qilish kerak:</div>
                        ${(step.detailSteps || []).map((txt, i) => `<div style="display:flex;gap:8px;font-size:13px;color:#334155;margin-bottom:6px;"><strong style="color:#16803C;">${i + 1}.</strong><span>${txt}</span></div>`).join('')}
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:12px;">
                        <div style="padding:10px;border-radius:12px;background:#EFF6EE;"><strong>Me’yor:</strong><br>${step.fertNorm || crop.npk}</div>
                        <div style="padding:10px;border-radius:12px;background:#EFF6EE;"><strong>Vosita:</strong><br><span style="color:#16803C;font-weight:800;">${step.product || "O‘g‘it va himoya"}</span></div>
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
                        <button type="button" onclick="document.getElementById('agroTaskDetailModal').style.display='none'" class="bac-btn-soft">Yopish</button>
                        <button type="button" onclick="document.getElementById('agroTaskDetailModal').style.display='none'; window.navigateFromAgroTask('${step.actionType || 'fert'}');" class="bac-btn-green">Kalkulyator / Katalog →</button>
                    </div>
                </div>
            </div>
        `;
    };

    window.open10DayAgroAdviceModal = function () {
        let modal = document.getElementById('agro10DayAdviceModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agro10DayAdviceModal';
            modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;padding:16px;';
            modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };
            document.body.appendChild(modal);
        }
        modal.style.display = 'flex';
        const w = WeatherService.state;
        modal.innerHTML = `
            <div style="background:#F4F9F4;border-radius:24px;max-width:720px;width:100%;overflow:hidden;border:1px solid #DCEAD9;">
                <div style="padding:16px 20px;background:#16803C;color:#fff;display:flex;align-items:center;justify-content:space-between;">
                    <div>
                        <div style="font-size:16px;font-weight:900;">10 kunlik batafsil ob-havo prognozi</div>
                        <div style="font-size:11px;opacity:0.9;">${w.district}, ${w.region}</div>
                    </div>
                    <button type="button" onclick="document.getElementById('agro10DayAdviceModal').style.display='none'" style="width:32px;height:32px;border-radius:10px;border:none;background:rgba(255,255,255,0.2);color:#fff;cursor:pointer;">✕</button>
                </div>
                <div style="padding:16px;max-height:74vh;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
                    ${w.days10.map(d => `
                        <div style="background:#fff;border:1px solid #DCEAD9;border-radius:14px;padding:10px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12px;">
                            <div style="display:flex;align-items:center;gap:10px;min-width:170px;">
                                <i class="fa-solid ${d.icon}" style="color:${d.color};font-size:18px;width:24px;text-align:center;"></i>
                                <div>
                                    <div style="font-weight:900;color:#0F172A;">${d.fullDateLabel}</div>
                                    <div style="font-size:11px;color:#64748B;">${d.condText} • Quyosh: ${d.sunrise}–${d.sunset}</div>
                                </div>
                            </div>
                            <div style="display:flex;gap:12px;font-size:11px;color:#475569;">
                                <span>💧 ${d.precipMm} mm (${d.precipProb}%)</span>
                                <span>💨 ${d.windMax} km/s (${d.windDir})</span>
                                <span>💦 ${d.humidity}%</span>
                            </div>
                            <div style="font-weight:900;font-size:14px;color:#16803C;">+${d.tMax}° / ${d.tMin}°C</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    };

    window.openCustomEventModal = function () {
        let modal = document.getElementById('agroCustomEventModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroCustomEventModal';
            modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;padding:16px;';
            modal.onclick = function (e) { if (e.target === modal) modal.style.display = 'none'; };
            document.body.appendChild(modal);
        }
        const cropOpts = ALL_46_CROPS.map(c => `<option value="${c.id}" ${c.id === calState.selectedCropId ? 'selected' : ''}>${c.name}</option>`).join('');
        modal.innerHTML = `
            <div style="background:#fff;border-radius:24px;max-width:440px;width:100%;padding:20px;border:1px solid #DCEAD9;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                    <h3 style="font-size:16px;font-weight:900;margin:0;">Yangi ish qo‘shish</h3>
                    <button type="button" onclick="document.getElementById('agroCustomEventModal').style.display='none'" style="border:none;background:#F1F5F9;width:30px;height:30px;border-radius:8px;cursor:pointer;">✕</button>
                </div>
                <form onsubmit="window.saveCustomAgroEvent(event)" style="display:flex;flex-direction:column;gap:10px;font-size:12px;">
                    <div>
                        <label style="font-weight:800;display:block;margin-bottom:4px;">Tadbir nomi *</label>
                        <input type="text" id="evTitleInp" required placeholder="Masalan: O‘g‘itlash yoki Sug‘orish" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label style="font-weight:800;display:block;margin-bottom:4px;">Ekin turi *</label>
                            <select id="evCropInp" style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">${cropOpts}</select>
                        </div>
                        <div>
                            <label style="font-weight:800;display:block;margin-bottom:4px;">Sana *</label>
                            <input type="date" id="evDateInp" value="${calState.selectedDateStr}" required style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">
                        </div>
                    </div>
                    <div>
                        <label style="font-weight:800;display:block;margin-bottom:4px;">Tavsif</label>
                        <textarea id="evDescInp" rows="2" placeholder="Qilinadigan ish..." style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid #CBD5E1;"></textarea>
                    </div>
                    <button type="submit" class="bac-btn-green" style="width:100%;padding:11px;">Saqlash</button>
                </form>
            </div>
        `;
        modal.style.display = 'flex';
    };

    window.saveCustomAgroEvent = function (e) {
        e.preventDefault();
        calState.customEvents.push({
            id: 'cev_' + Date.now(),
            title: document.getElementById('evTitleInp').value.trim(),
            cropId: document.getElementById('evCropInp').value,
            dateStr: document.getElementById('evDateInp').value,
            fieldId: calState.activeFieldId,
            desc: document.getElementById('evDescInp').value.trim(),
            isDone: false
        });
        saveCalendarStorage();
        document.getElementById('agroCustomEventModal').style.display = 'none';
        rerenderBothViews();
        if (typeof window.showToast === 'function') window.showToast("Yangi ish rejadagi ishlar ro‘yxatiga qo‘shildi!");
    };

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
        const cropOpts = ALL_46_CROPS.map(c => `<option value="${c.id}" ${c.id === targetCropId ? 'selected' : ''}>${c.name} (${c.env})</option>`).join('');
        const defReg = UZ_LOCATIONS[WeatherService.state.region] ? WeatherService.state.region : "Samarqand viloyati";
        const regOpts = Object.keys(UZ_LOCATIONS).map(r => `<option value="${r}" ${r === defReg ? 'selected' : ''}>${r}</option>`).join('');
        const distOpts = Object.keys(UZ_LOCATIONS[defReg].districts).map(d => `<option value="${d}" ${d === WeatherService.state.district ? 'selected' : ''}>${d}</option>`).join('');

        modal.innerHTML = `
            <div style="background:#fff;border-radius:24px;max-width:440px;width:100%;padding:20px;border:1px solid #DCEAD9;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                    <h3 style="font-size:16px;font-weight:900;margin:0;">Yangi dala qo‘shish</h3>
                    <button type="button" onclick="document.getElementById('addFarmerFieldModal').style.display='none'" style="border:none;background:#F1F5F9;width:30px;height:30px;border-radius:8px;cursor:pointer;">✕</button>
                </div>
                <form onsubmit="window.submitFarmerFieldForm(event)" style="display:flex;flex-direction:column;gap:10px;font-size:12px;">
                    <div>
                        <label style="font-weight:800;display:block;margin-bottom:4px;">Ekin turi (46 xil) *</label>
                        <select id="fieldCropInput" style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">${cropOpts}</select>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label style="font-weight:800;display:block;margin-bottom:4px;">Maydon (ga) *</label>
                            <input type="number" id="fieldAreaInput" step="0.05" min="0.05" value="5" required style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">
                        </div>
                        <div>
                            <label style="font-weight:800;display:block;margin-bottom:4px;">Ekish sanasi *</label>
                            <input type="date" id="fieldDateInput" value="${new Date().toISOString().slice(0, 10)}" required style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">
                        </div>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label style="font-weight:800;display:block;margin-bottom:4px;">Viloyat *</label>
                            <select id="fieldRegionInput" onchange="window.updateFieldModalDistricts(this.value)" style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">${regOpts}</select>
                        </div>
                        <div>
                            <label style="font-weight:800;display:block;margin-bottom:4px;">Tuman *</label>
                            <select id="fieldDistrictInput" style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;font-weight:700;">${distOpts}</select>
                        </div>
                    </div>
                    <div>
                        <label style="font-weight:800;display:block;margin-bottom:4px;">Ekin navi</label>
                        <input type="text" id="fieldVarietyInput" placeholder="Masalan: Graf / Pink Paradise F1" style="width:100%;padding:9px 10px;border-radius:12px;border:1px solid #CBD5E1;">
                    </div>
                    <button type="submit" class="bac-btn-green" style="width:100%;padding:11px;">Saqlash va jadval tuzish</button>
                </form>
            </div>
        `;
        modal.style.display = 'flex';
    };

    window.updateFieldModalDistricts = function (regionName) {
        const distSel = document.getElementById('fieldDistrictInput');
        if (!distSel || !UZ_LOCATIONS[regionName]) return;
        distSel.innerHTML = Object.keys(UZ_LOCATIONS[regionName].districts).map(d => `<option value="${d}">${d}</option>`).join('');
    };

    window.submitFarmerFieldForm = async function (e) {
        e.preventDefault();
        const cropId = document.getElementById('fieldCropInput').value;
        const area = Number(document.getElementById('fieldAreaInput').value) || 1;
        const plantedDate = document.getElementById('fieldDateInput').value;
        const region = document.getElementById('fieldRegionInput').value;
        const district = document.getElementById('fieldDistrictInput').value;
        const variety = document.getElementById('fieldVarietyInput').value.trim();

        const newId = 'fld_' + Date.now();
        calState.fields.push({ id: newId, cropId, area, plantedDate, region, district, variety });
        calState.activeFieldId = newId;
        calState.selectedCropId = cropId;
        calState.drawerTab = 'my_fields';
        saveCalendarStorage();
        document.getElementById('addFarmerFieldModal').style.display = 'none';
        await WeatherService.setRegionAndDistrict(region, district);
        renderAgroWorkspaceModal();
        if (typeof window.showToast === 'function') window.showToast("Dala qo‘shildi va rejadagi ishlar shakllantirildi!");
    };

    // =========================================================================
    // 7. ASOSIY UI RENDER — 3-RASM BILAN 1-GA-1 BIR XIL (TUGMALAR VA IKONKALAR KAFOLATLANGAN)
    // =========================================================================
    function mountAgroCalendarSection() {
        if (document.getElementById('bogbon-agro-calendar-section')) return;
        const quickCardsSection = document.getElementById('quickCategoryCards')?.closest('section');
        if (!quickCardsSection) return;
        injectIsolatedStyles();
        const section = document.createElement('section');
        section.id = 'bogbon-agro-calendar-section';
        section.className = 'max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6';
        quickCardsSection.insertAdjacentElement('afterend', section);
        renderAgroCalendarSection();
    }

    function renderAgroCalendarSection() {
        const section = document.getElementById('bogbon-agro-calendar-section');
        if (!section) return;

        const w = WeatherService.state;
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0] || null;
        const activeCrop = CROP_MAP[activeField?.cropId || calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        const alerts = generateAgroAlertsFromForecast(w.days10, activeCrop);
        const allEvents = buildAllAgroEvents();
        const regOpts = Object.keys(UZ_LOCATIONS).map(r => `<option value="${r}" ${r === w.region ? 'selected' : ''}>${r}</option>`).join('');

        // 10 kunlik ob-havo
        const forecastStripHtml = w.days10.map((d, idx) => `
            <button type="button" onclick="window.selectForecastDay('${d.dateStr}')" class="bac-day-pill ${idx === 0 ? 'active' : ''}">
                <span style="font-size:11px;font-weight:800;color:#0F172A;">${d.label}</span>
                <span style="font-size:9px;color:#64748B;">${d.dateLabel}</span>
                <i class="fa-solid ${d.icon}" style="color:${d.color};font-size:16px;margin:6px 0;"></i>
                <span style="font-size:11px;font-weight:900;color:#0F172A;">${d.tMax > 0 ? '+' : ''}${d.tMax}°</span>
                <span style="font-size:10px;font-weight:700;color:#64748B;">${d.tMin > 0 ? '+' : ''}${d.tMin}°</span>
                <span style="font-size:9px;font-weight:700;color:#0284C7;margin-top:3px;">💧${d.precipMm} mm</span>
            </button>
        `).join('');

        // Oylik taqvim kataklari
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        let calCellsHtml = WEEKDAYS_SHORT.map(d => `<div style="text-align:center;font-size:11px;font-weight:700;color:#94A3B8;padding:4px 0;">${d}</div>`).join('');
        for (let i = 0; i < startWeekday; i++) calCellsHtml += `<div></div>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const cellIso = `${calState.viewYear}-${String(calState.viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isSelected = calState.selectedDateStr === cellIso;
            const dayEvs = allEvents.filter(e => e.dateStr === cellIso);
            let cls = "bac-cal-day";
            let dot = "";
            if (dayEvs.length > 0) {
                const ev = dayEvs[0];
                if (ev.isDone) dot = `<span style="width:5px;height:5px;border-radius:50%;background:#16803C;"></span>`;
                else if (ev.diffDays <= 3) { cls += " warn"; dot = `<span style="width:5px;height:5px;border-radius:50%;background:#D97706;"></span>`; }
                else { cls += " future"; dot = `<span style="width:5px;height:5px;border-radius:50%;background:#0284C7;"></span>`; }
            } else if (day === 16) {
                cls += " warn"; dot = `<span style="width:5px;height:5px;border-radius:50%;background:#D97706;"></span>`;
            } else if (day === 20) {
                cls += " future"; dot = `<span style="width:5px;height:5px;border-radius:50%;background:#0284C7;"></span>`;
            }
            if (isSelected) cls += " selected";
            calCellsHtml += `<button type="button" onclick="window.selectAgroCalendarDate('${cellIso}', ${day})" class="${cls}"><span>${day}</span>${dot}</button>`;
        }

        const plannedRows = allEvents.length > 0
            ? allEvents.slice(0, 5).map((ev, idx) => ({
                dateTxt: `${ev.dateObj.getDate()}-${MONTHS_SHORT[ev.dateObj.getMonth()]}`,
                weekTxt: `(${WEEKDAYS_UZ_SHORT[ev.dateObj.getDay()]})`,
                title: ev.title,
                sub: `${ev.cropName} • ${ev.shortDesc}`,
                img: ev.rowPhoto,
                dotColor: ev.isDone ? "#16803C" : ev.diffDays <= 3 ? "#F59E0B" : "#0EA5E9",
                btnText: ev.isDone ? "Bajarildi ✓" : ev.diffDays <= 3 ? "Eslatma" : "Ko‘rish",
                btnBg: ev.isDone ? "#E8F5E9" : ev.diffDays <= 3 ? "#FEF3C7" : "#E0F2FE",
                btnColor: ev.isDone ? "#16803C" : ev.diffDays <= 3 ? "#B45309" : "#0369A1",
                onClick: `window.openTaskDetailModal('${ev.cropId}', ${idx}, '${ev.id}')`
            }))
            : [
                { dateTxt: "13-dekabr", weekTxt: "(Yak)", title: "Bug‘doy holatini kuzatish", sub: "O‘simlik rivojlanishini tekshiring", img: PHOTOS.wheat, dotColor: "#16803C", btnText: "Bajarildi ✓", btnBg: "#E8F5E9", btnColor: "#16803C", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 0)` },
                { dateTxt: "16-dekabr", weekTxt: "(Chor)", title: "Dala holatini tekshirish", sub: "Tuproq namligini baholang", img: PHOTOS.soilPlant, dotColor: "#F59E0B", btnText: "Eslatma", btnBg: "#FEF3C7", btnColor: "#B45309", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 1)` },
                { dateTxt: "20-dekabr", weekTxt: "(Yak)", title: "Keyingi agrotexnik ish", sub: "Sharoitga qarab rejalashtiriladi", img: PHOTOS.tractorField, dotColor: "#0EA5E9", btnText: "Ko‘rish", btnBg: "#E0F2FE", btnColor: "#0369A1", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 2)` },
                { dateTxt: "25-dekabr", weekTxt: "(Jum)", title: "O‘g‘itlash", sub: "Hosildorlikni oshirish uchun", img: PHOTOS.fertilizer, dotColor: "#94A3B8", btnText: "Ko‘rish", btnBg: "#F1F5F9", btnColor: "#334155", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 3)` },
                { dateTxt: "28-dekabr", weekTxt: "(Dush)", title: "Sug‘orish nazorati", sub: "Tuproq namligini tekshiring", img: PHOTOS.irrigation, dotColor: "#94A3B8", btnText: "Ko‘rish", btnBg: "#F1F5F9", btnColor: "#334155", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 4)` }
            ];

        section.innerHTML = `
            <div id="bogbonAgroCalRoot">
                <!-- 1-QATOR: HERO + BUGUNGI OB-HAVO + BUGUNGI TAVSIYA -->
                <div class="bac-top-grid">
                    <!-- 1.1 Hero karta -->
                    <div class="bac-hero-card" style="background-image:url('${PHOTOS.heroFarmer}');">
                        <div class="bac-hero-overlay"></div>
                        <div style="position:relative;z-index:2;max-width:250px;">
                            <h2 style="font-size:32px;font-weight:900;line-height:1.08;margin:0 0 8px;color:#0F172A;">
                                Bog‘bon <br><span style="color:#16803C;">Agro-kalendar</span>
                            </h2>
                            <p style="font-size:12.5px;font-weight:600;color:#334155;margin:0;line-height:1.4;">
                                Ekinlaringiz uchun eng yaxshi vaqt va to‘g‘ri tavsiyalar
                            </p>
                        </div>
                        <div style="position:relative;z-index:2;padding-top:12px;">
                            <button type="button" onclick="window.openAgroWorkspaceModal('my_fields')" class="bac-btn-green">
                                <span>Batafsil ko‘rish</span>
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>

                    <!-- 1.2 Bugungi ob-havo asosiy ko'rsatkichlari -->
                    <div class="bac-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                            <div style="display:flex;align-items:center;gap:6px;">
                                <i class="fa-solid fa-location-dot" style="color:#16803C;font-size:15px;"></i>
                                <div>
                                    <div style="font-size:10px;color:#64748B;font-weight:600;">Sizning hududingiz:</div>
                                    <select onchange="window.BogbonWeatherService.setRegionAndDistrict(this.value)" style="font-size:13px;font-weight:900;color:#0F172A;border:none;background:transparent;cursor:pointer;padding:0;">
                                        ${regOpts}
                                    </select>
                                    <div style="font-size:10px;font-weight:800;color:#16803C;">${w.district}</div>
                                </div>
                            </div>
                            <button type="button" onclick="window.BogbonWeatherService.detectGPSLocation()" class="bac-btn-soft" style="font-size:10px;padding:5px 10px;">
                                <i class="fa-solid fa-crosshairs"></i>
                                <span>Joylashuvni o‘zgartirish</span>
                            </button>
                        </div>

                        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                            <div style="display:flex;align-items:center;gap:12px;">
                                <i class="fa-solid ${w.current.icon}" style="color:${w.current.color};font-size:38px;"></i>
                                <div>
                                    <div style="font-size:32px;font-weight:900;line-height:1;color:#0F172A;">${w.current.temp > 0 ? '+' : ''}${w.current.temp}°C</div>
                                    <div style="font-size:12px;font-weight:700;color:#64748B;margin-top:4px;">${w.current.condText}</div>
                                </div>
                            </div>
                            <div style="border-left:1px solid #E2E8F0;padding-left:12px;font-size:12px;font-weight:700;text-align:right;">
                                <div style="color:#334155;">Yuqori: <strong style="color:#0F172A;">+${w.current.tMax}°</strong></div>
                                <div style="color:#64748B;margin-top:2px;">Past: <strong style="color:#0F172A;">${w.current.tMin > 0 ? '+' : ''}${w.current.tMin}°</strong></div>
                            </div>
                        </div>

                        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding-top:10px;border-top:1px solid #F1F5F9;text-align:center;">
                            <div>
                                <i class="fa-solid fa-droplet" style="color:#0EA5E9;font-size:12px;"></i>
                                <div style="font-size:9px;color:#94A3B8;font-weight:700;">Namlik</div>
                                <div style="font-size:11px;font-weight:900;">${w.current.humidity}%</div>
                            </div>
                            <div>
                                <i class="fa-solid fa-wind" style="color:#14B8A6;font-size:12px;"></i>
                                <div style="font-size:9px;color:#94A3B8;font-weight:700;">Shamol</div>
                                <div style="font-size:11px;font-weight:900;">${w.current.windSpeed} km/s</div>
                            </div>
                            <div>
                                <i class="fa-solid fa-cloud-rain" style="color:#0284C7;font-size:12px;"></i>
                                <div style="font-size:9px;color:#94A3B8;font-weight:700;">Yog‘in</div>
                                <div style="font-size:11px;font-weight:900;">${w.current.precipMm} mm</div>
                            </div>
                            <div>
                                <i class="fa-solid fa-sun" style="color:#F59E0B;font-size:12px;"></i>
                                <div style="font-size:9px;color:#94A3B8;font-weight:700;">Quyosh</div>
                                <div style="font-size:11px;font-weight:900;">${w.current.sunrise}</div>
                            </div>
                            <div>
                                <i class="fa-solid fa-cloud-sun" style="color:#FB923C;font-size:12px;"></i>
                                <div style="font-size:9px;color:#94A3B8;font-weight:700;">Botish</div>
                                <div style="font-size:11px;font-weight:900;">${w.current.sunset}</div>
                            </div>
                        </div>
                    </div>

                    <!-- 1.3 Zumrad Bugungi tavsiya kartasi -->
                    <div class="bac-advice-card">
                        <img src="${PHOTOS.sproutHand}" alt="Nihol" class="bac-advice-thumb">
                        <div style="position:relative;z-index:2;">
                            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
                                <span style="width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-size:12px;">
                                    <i class="fa-solid fa-shield-halved"></i>
                                </span>
                                <span style="font-size:15px;font-weight:900;">Bugungi tavsiya</span>
                            </div>
                            <p style="font-size:12.5px;line-height:1.45;color:#ECFDF5;margin:0;max-width:185px;">
                                Tuproq namligini tekshiring va kerak bo‘lsa sug‘oring.
                            </p>
                        </div>
                        <div style="position:relative;z-index:2;">
                            <button type="button" onclick="window.openAgroWorkspaceModal('catalog')" class="bac-btn-glass">
                                <span>Batafsil</span>
                                <i class="fa-solid fa-arrow-right" style="font-size:10px;"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 2-QATOR: CHAPDA 10 KUNLIK OB-HAVO + KALENDAR, MARKAZDA REJALASHTIRILGAN ISHLAR, O'NGDA MUHIM OGOHLANTIRISHLAR -->
                <div class="bac-main-grid">
                    <!-- 2.1 Chap Ustun -->
                    <div style="display:flex;flex-direction:column;gap:16px;">
                        <div class="bac-card">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                                <div style="display:flex;align-items:center;gap:8px;">
                                    <span style="width:26px;height:26px;border-radius:8px;background:#E8F5E9;color:#16803C;display:flex;align-items:center;justify-content:center;font-size:12px;">
                                        <i class="fa-solid fa-calendar-day"></i>
                                    </span>
                                    <strong style="font-size:14px;">10 kunlik ob-havo</strong>
                                </div>
                                <button type="button" onclick="window.open10DayAgroAdviceModal()" style="background:none;border:none;color:#16803C;font-size:11px;font-weight:800;cursor:pointer;">Batafsil prognoz →</button>
                            </div>
                            <div class="bac-10day-strip">${forecastStripHtml}</div>
                        </div>

                        <div class="bac-card" style="flex:1;">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                                <div style="display:flex;align-items:center;gap:6px;">
                                    <i class="fa-solid fa-leaf" style="color:#16803C;"></i>
                                    <strong style="font-size:14px;">Agro-kalendar</strong>
                                </div>
                                <div style="display:flex;align-items:center;gap:4px;">
                                    <span style="background:#16803C;color:#fff;font-size:11px;font-weight:800;padding:4px 10px;border-radius:999px;">${MONTHS_UZ[calState.viewMonth]} ${calState.viewYear}</span>
                                    <button type="button" onclick="window.shiftAgroCalendarMonth(1)" style="width:24px;height:24px;border-radius:50%;border:none;background:#F1F5F9;cursor:pointer;font-size:10px;">›</button>
                                </div>
                            </div>
                            <div class="bac-cal-grid">${calCellsHtml}</div>
                            <div style="display:flex;justify-content:space-between;padding-top:10px;margin-top:8px;border-top:1px solid #F1F5F9;font-size:10px;font-weight:700;color:#64748B;">
                                <span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#16803C;margin-right:4px;"></span>Bajarilgan</span>
                                <span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#F59E0B;margin-right:4px;"></span>Muddati yaqin</span>
                                <span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#0EA5E9;margin-right:4px;"></span>Kutilmoqda</span>
                            </div>
                        </div>
                    </div>

                    <!-- 2.2 Markaziy Ustun: Rejalashtirilgan ishlar -->
                    <div class="bac-card" style="display:flex;flex-direction:column;justify-content:space-between;">
                        <div>
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                                <div style="display:flex;align-items:center;gap:8px;">
                                    <span style="width:24px;height:24px;border-radius:7px;background:#16803C;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;">
                                        <i class="fa-solid fa-check"></i>
                                    </span>
                                    <strong style="font-size:15px;">Rejalashtirilgan ishlar</strong>
                                </div>
                                <button type="button" onclick="window.openCustomEventModal()" class="bac-btn-soft">Yangi ish qo‘shish +</button>
                            </div>

                            <div>
                                ${plannedRows.map(r => `
                                    <div class="bac-task-row">
                                        <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                                            <span style="width:9px;height:9px;border-radius:50%;background:${r.dotColor};flex-shrink:0;"></span>
                                            <div style="width:62px;flex-shrink:0;line-height:1.2;">
                                                <div style="font-size:11px;font-weight:800;color:#1E293B;">${r.dateTxt}</div>
                                                <div style="font-size:10px;color:#94A3B8;font-weight:600;">${r.weekTxt}</div>
                                            </div>
                                            <img src="${r.img}" style="width:46px;height:36px;border-radius:9px;object-fit:cover;flex-shrink:0;">
                                            <div style="min-width:0;">
                                                <div style="font-size:12.5px;font-weight:800;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${r.title}</div>
                                                <div style="font-size:10.5px;color:#64748B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${r.sub}</div>
                                            </div>
                                        </div>
                                        <button type="button" onclick="${r.onClick}" style="background:${r.btnBg};color:${r.btnColor};border:none;border-radius:8px;padding:5px 10px;font-size:10.5px;font-weight:800;cursor:pointer;flex-shrink:0;">
                                            ${r.btnText}
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <button type="button" onclick="window.openAgroWorkspaceModal('my_fields')" class="bac-btn-soft" style="width:100%;border-radius:14px;padding:10px;margin-top:10px;">
                            <i class="fa-solid fa-leaf"></i>
                            <span>Barcha ishlar va tavsiyalarni ko‘rish</span>
                            <i class="fa-solid fa-arrow-right"></i>
                        </button>
                    </div>

                    <!-- 2.3 O'ng Ustun: Muhim ogohlantirishlar + Pastki traktor kartasi -->
                    <div style="display:flex;flex-direction:column;gap:16px;">
                        <div class="bac-card" style="flex:1;">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                                <div style="display:flex;align-items:center;gap:6px;">
                                    <span style="width:22px;height:22px;border-radius:6px;background:#FEF3C7;color:#D97706;display:flex;align-items:center;justify-content:center;font-size:11px;">
                                        <i class="fa-solid fa-triangle-exclamation"></i>
                                    </span>
                                    <strong style="font-size:13.5px;">Muhim ogohlantirishlar</strong>
                                </div>
                                <button type="button" onclick="window.openAgroWorkspaceModal('alerts')" style="background:none;border:none;color:#D97706;font-size:11px;font-weight:800;cursor:pointer;">Barchasi →</button>
                            </div>
                            <div>
                                ${alerts.map(a => `
                                    <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid #F1F5F9;">
                                        <div style="width:32px;height:32px;border-radius:10px;background:${a.bg};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                                            <i class="fa-solid ${a.icon}" style="color:${a.iconColor};font-size:15px;"></i>
                                        </div>
                                        <div>
                                            <div style="font-size:12px;font-weight:900;color:#0F172A;">${a.title}</div>
                                            <div style="font-size:11px;color:#64748B;line-height:1.35;margin-top:2px;">${a.desc}</div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <div class="bac-footer-banner" style="background-image:url('${PHOTOS.tractorField}');">
                            <div class="bac-hero-overlay"></div>
                            <div style="position:relative;z-index:2;max-width:155px;font-size:13.5px;font-weight:900;line-height:1.25;color:#0F172A;">
                                Sizning hosilingiz biz uchun muhim!
                            </div>
                            <div style="position:relative;z-index:2;">
                                <button type="button" onclick="if(typeof window.switchMainView==='function') window.switchMainView('fertilizers');" class="bac-btn-green" style="font-size:11px;padding:7px 14px;">
                                    <span>Agromarket</span>
                                    <i class="fa-solid fa-arrow-right"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function rerenderBothViews() {
        renderAgroCalendarSection();
        renderAgroWorkspaceModal();
    }

    window.switchAgroWorkspaceTab = function (tab) { calState.drawerTab = tab; renderAgroWorkspaceModal(); };
    window.setAgroCalendarGroup = function (g) { calState.selectedGroup = g; renderAgroWorkspaceModal(); };
    window.searchAgroCalendarCrop = function (q) { calState.cropSearch = q; renderAgroWorkspaceModal(); };
    window.selectGeneralCalendarCrop = function (id) { calState.selectedCropId = id; renderAgroWorkspaceModal(); };
    window.selectActiveFarmerField = function (id) { calState.activeFieldId = id; renderAgroWorkspaceModal(); };
    window.deleteFarmerField = function (id) { calState.fields = calState.fields.filter(f => f.id !== id); calState.activeFieldId = calState.fields[0]?.id || null; saveCalendarStorage(); rerenderBothViews(); };
    window.shiftAgroCalendarMonth = function (delta) { let m = calState.viewMonth + delta, y = calState.viewYear; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } calState.viewMonth = m; calState.viewYear = y; renderAgroCalendarSection(); };
    window.selectAgroCalendarDate = function (isoStr, day) { calState.selectedDateStr = isoStr; calState.selectedDayNum = day; renderAgroCalendarSection(); };
    window.selectForecastDay = function (isoStr) { const d = new Date(isoStr + 'T00:00:00'); calState.selectedDateStr = isoStr; calState.viewYear = d.getFullYear(); calState.viewMonth = d.getMonth(); calState.selectedDayNum = d.getDate(); renderAgroCalendarSection(); };
    window.toggleAgroTaskDone = function (id) { const idx = calState.doneTaskIds.indexOf(id); if (idx >= 0) calState.doneTaskIds.splice(idx, 1); else calState.doneTaskIds.push(id); saveCalendarStorage(); rerenderBothViews(); };
    window.saveFarmerQuickNote = function (e) { e.preventDefault(); const inp = document.getElementById('farmerQuickNoteInp'); if (!inp || !inp.value.trim()) return; calState.notes.unshift({ id: 'nt_' + Date.now(), date: calState.selectedDateStr, text: inp.value.trim() }); inp.value = ''; saveCalendarStorage(); renderAgroWorkspaceModal(); };
    window.deleteFarmerQuickNote = function (id) { calState.notes = calState.notes.filter(n => n.id !== id); saveCalendarStorage(); renderAgroWorkspaceModal(); };
    window.enableAgroBrowserNotifications = async function () { if (!('Notification' in window)) return; const p = await Notification.requestPermission(); if (p === 'granted') { calState.notifyPrefs.browserEnabled = true; saveCalendarStorage(); renderAgroWorkspaceModal(); window.sendTestAgroNotification(); } };
    window.sendTestAgroNotification = function () { if ('Notification' in window && Notification.permission === 'granted') new Notification(`🌱 Bog‘bon Agro-Kalendar (${WeatherService.state.district})`, { body: `${WeatherService.state.current.temp}°C, ${WeatherService.state.current.condText}` }); if (typeof window.showToast === 'function') window.showToast("Bildirishnoma yuborildi!"); };
    window.navigateFromAgroTask = function (actionType) { const modal = document.getElementById('bogbonAgroWorkspaceModal'); if (modal) modal.style.display = 'none'; if (actionType === 'fert' && typeof window.openCalculatorSection === 'function') window.openCalculatorSection(); else if (actionType === 'irr' && typeof window.openCalcModal === 'function') window.openCalcModal(); else if (typeof window.switchMainView === 'function') { const map = { seeds: 'seeds', chem: 'chem', goods: 'agrogoods', fert: 'fertilizers', irr: 'irrigation' }; window.switchMainView(map[actionType] || 'fertilizers'); } };
    window.changeBogbonWeatherRegion = function (regionName) { WeatherService.setRegionAndDistrict(regionName); };

    async function initUnifiedSystem() {
        loadCalendarStorage();
        WeatherService.init();
        mountAgroCalendarSection();
        await WeatherService.autoDetectLocationOnStartup();
        rerenderBothViews();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUnifiedSystem);
    else initUnifiedSystem();
})();
