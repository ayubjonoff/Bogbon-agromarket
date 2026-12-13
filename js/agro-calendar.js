// =========================================================================
// BOG'BON AGROMARKET — 3-RASM DIZAYNI (1-GA-1) + AVTO-GPS + AGRO-KALENDAR
// (js/agro-calendar.js)
// =========================================================================
(function () {
    const STORE_KEYS = {
        LOCATION: 'bogbon_auto_location_v7',
        WEATHER_CACHE: 'bogbon_weather_cache_v7',
        FIELDS: 'bogbon_farmer_fields_v7',
        CUSTOM_EVENTS: 'bogbon_custom_events_v7',
        DONE_TASKS: 'bogbon_done_tasks_v7',
        NOTES: 'bogbon_farmer_notes_v7',
        NOTIFY: 'bogbon_notify_prefs_v7'
    };

    const CACHE_TTL_MS = 30 * 60 * 1000;

    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["dek", "yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy"];
    const MONTHS_REAL_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
    const WEEKDAYS_EN_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const WEEKDAYS_UZ_SHORT = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];

    const PHOTOS = {
        heroFarmer: "https://images.pexels.com/photos/2252584/pexels-photo-2252584.jpeg?auto=compress&cs=tinysrgb&w=1600",
        sproutCard: "https://images.pexels.com/photos/1072824/pexels-photo-1072824.jpeg?auto=compress&cs=tinysrgb&w=900",
        footerTractor: "https://images.pexels.com/photos/2933243/pexels-photo-2933243.jpeg?auto=compress&cs=tinysrgb&w=900",
        wheatSpikes: "https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=800",
        cotton: "https://images.pexels.com/photos/6129010/pexels-photo-6129010.jpeg?auto=compress&cs=tinysrgb&w=800",
        tomato: "https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg?auto=compress&cs=tinysrgb&w=800",
        cucumber: "https://images.pexels.com/photos/2329440/pexels-photo-2329440.jpeg?auto=compress&cs=tinysrgb&w=800",
        greenhouse: "https://images.pexels.com/photos/2886937/pexels-photo-2886937.jpeg?auto=compress&cs=tinysrgb&w=800",
        orchard: "https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg?auto=compress&cs=tinysrgb&w=800",
        vegetable: "https://images.pexels.com/photos/1458694/pexels-photo-1458694.jpeg?auto=compress&cs=tinysrgb&w=800",
        melon: "https://images.pexels.com/photos/1313267/pexels-photo-1313267.jpeg?auto=compress&cs=tinysrgb&w=800",
        soilSeedling: "https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=600",
        fertilizer: "https://images.pexels.com/photos/7728082/pexels-photo-7728082.jpeg?auto=compress&cs=tinysrgb&w=600",
        irrigation: "https://images.pexels.com/photos/2132227/pexels-photo-2132227.jpeg?auto=compress&cs=tinysrgb&w=600"
    };

    // O'zbekiston viloyatlari va tumanlari koordinatalari (GPS bo'yicha eng yaqin hududni topish uchun)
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

    // GPS koordinatalaridan eng yaqin tuman va viloyatni aniqlash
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
        { id: "kuzgi_bugdoy", name: "Kuzgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N180 P90 K60", cycleDays: 245, frostSensitive: false, varieties: "Yumshoq bug‘doy, Timiryazevka 150, Yelanchik, Alekseyvich, Graf" },
        { id: "bahorgi_bugdoy", name: "Bahorgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N140 P80 K50", cycleDays: 115, frostSensitive: false, varieties: "Sanzar-4, Hazrati Bashir" },
        { id: "arpa", name: "Arpa (kuzgi / bahorgi)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N120 P70 K45", cycleDays: 210, frostSensitive: false, varieties: "Lalmikor, Qizilqo‘rg‘on" },
        { id: "makkajo_don", name: "Makkajo‘xori (don uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N200 P100 K80", cycleDays: 125, frostSensitive: true, varieties: "O‘zbekiston-306, Qorasuv-350" },
        { id: "makkajo_silos", name: "Makkajo‘xori (silos uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N220 P100 K90", cycleDays: 105, frostSensitive: true, varieties: "Vatan, Perejaslavskiy" },
        { id: "sholi", name: "Sholi", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N180 P90 K90", cycleDays: 120, frostSensitive: true, varieties: "Avangard, Lazurniy, Iskandar" },
        { id: "mosh", name: "Mosh (takroriy va asosiy)", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N40 P70 K50", cycleDays: 75, frostSensitive: true, varieties: "Durdona, Marjon, Zilola" },
        { id: "loviya", name: "Loviya", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N45 P75 K55", cycleDays: 85, frostSensitive: true, varieties: "Ravot, Mahalliy oq" },
        { id: "noxat", name: "No‘xat", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N35 P65 K45", cycleDays: 95, frostSensitive: false, varieties: "Yulduz, Umid" },
        { id: "soya", name: "Soya", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N60 P90 K60", cycleDays: 115, frostSensitive: true, varieties: "Do‘stlik, Orzu, Nafis" },
        { id: "goza", name: "G‘o‘za (Paxta)", group: "texnik", env: "Ochiq dala", img: PHOTOS.cotton, npk: "N200 P140 K100", cycleDays: 145, frostSensitive: true, varieties: "S-6524, Buxoro-102, Andijon-36, Porloq-4" },
        { id: "kungaboqar", name: "Kungaboqar", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N100 P80 K80", cycleDays: 110, frostSensitive: false, varieties: "Jahongir, Rodnik" },
        { id: "qand_lavlagi", name: "Qand lavlagi", group: "texnik", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N180 P120 K140", cycleDays: 150, frostSensitive: false, varieties: "Bordo, Yaltushkovskaya" },
        { id: "tamaki", name: "Tamaki", group: "texnik", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N110 P90 K120", cycleDays: 130, frostSensitive: true, varieties: "Dyubek, Izmir" },
        { id: "raps", name: "Raps (moyli)", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N150 P80 K70", cycleDays: 220, frostSensitive: false, varieties: "Neman, Loris" },
        { id: "kunjut", name: "Kunjut", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N70 P60 K50", cycleDays: 100, frostSensitive: true, varieties: "Toshkent-122, Qora-shahzoda" },
        { id: "kartoshka", name: "Kartoshka", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N160 P120 K180", cycleDays: 95, frostSensitive: true, varieties: "Gala, Arizona, Pikasso, Sante" },
        { id: "pomidor_dala", name: "Pomidor (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.tomato, npk: "N180 P120 K200", cycleDays: 105, frostSensitive: true, varieties: "Bobkat F1, Volgogradskiy, Rio Grande" },
        { id: "bodring_dala", name: "Bodring (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.cucumber, npk: "N140 P100 K160", cycleDays: 75, frostSensitive: true, varieties: "O‘zbekiston-740, Orzu F1" },
        { id: "piyoz", name: "Piyoz (bosh piyoz)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N180 P120 K140", cycleDays: 130, frostSensitive: false, varieties: "Istiqbol, Banko, Manas F1" },
        { id: "sabzi", name: "Sabzi", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N140 P100 K150", cycleDays: 100, frostSensitive: false, varieties: "Mirzoyi sariq, Mirzoyi qizil, Shantane" },
        { id: "karam", name: "Karam (oq bosh)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N200 P120 K180", cycleDays: 110, frostSensitive: false, varieties: "Saratoni, Toshkent-10, Aggressor F1" },
        { id: "gulkaram", name: "Gulkaram va Brokkoli", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N180 P110 K160", cycleDays: 85, frostSensitive: false, varieties: "Snoubol, Parthenon F1" },
        { id: "baqlajon", name: "Baqlajon", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N170 P110 K180", cycleDays: 110, frostSensitive: true, varieties: "Almaz, Qora shahzoda, Epic F1" },
        { id: "qalampir_shirin", name: "Shirin qalampir (bolgarskiy)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N160 P110 K180", cycleDays: 105, frostSensitive: true, varieties: "Zarya, Kalifornia Wonder, Vedrana F1" },
        { id: "qalampir_achchiq", name: "Achchiq qalampir", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N140 P90 K150", cycleDays: 100, frostSensitive: true, varieties: "Marg‘ilon-330, Uchqun" },
        { id: "sarimsoq", name: "Sarimsoqpiyoz (chesnok)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N140 P100 K120", cycleDays: 210, frostSensitive: false, varieties: "Janubiy binafsha, Mayskiy" },
        { id: "osh_lavlagi", name: "Osh lavlagi (qizil)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N130 P90 K150", cycleDays: 95, frostSensitive: false, varieties: "Bordo-237, Pablo F1" },
        { id: "turp_sholgom", name: "Turp va Sholg‘om", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N100 P70 K110", cycleDays: 70, frostSensitive: false, varieties: "Marg‘ilon turpi, Namangan sholg‘omi" },
        { id: "kokatlar_dala", name: "Ko‘katlar (ukrop, kashnich, ismaloq)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N90 P50 K70", cycleDays: 45, frostSensitive: false, varieties: "Orom, Uzbekskiy-243" },
        { id: "pomidor_issiqxona", name: "Pomidor (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.tomato, npk: "N280 P150 K360", cycleDays: 160, frostSensitive: true, varieties: "Pink Paradise F1, Alamina F1, Torry F1" },
        { id: "bodring_issiqxona", name: "Bodring (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.cucumber, npk: "N240 P130 K300", cycleDays: 120, frostSensitive: true, varieties: "Multistar F1, Kuraj F1, Merenga F1" },
        { id: "qulupnay_issiqxona", name: "Qulupnay (issiqxona / ochiq dala)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.greenhouse, npk: "N140 P90 K180", cycleDays: 110, frostSensitive: true, varieties: "Albion, San Andreas, Murano, Kabrillo" },
        { id: "qalampir_issiqxona", name: "Shirin qalampir (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.greenhouse, npk: "N220 P130 K280", cycleDays: 150, frostSensitive: true, varieties: "Magno F1, Ferrari F1" },
        { id: "salat_issiqxona", name: "Salat bargi va ko‘katlar (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.greenhouse, npk: "N110 P60 K120", cycleDays: 40, frostSensitive: true, varieties: "Lollo Bionda, Aysberg" },
        { id: "qovun", name: "Qovun", group: "poliz", env: "Ochiq dala", img: PHOTOS.melon, npk: "N110 P90 K120", cycleDays: 90, frostSensitive: true, varieties: "Obi novvot, Bo‘rikalla, Ko‘kcha, Amiri" },
        { id: "tarvuz", name: "Tarvuz", group: "poliz", env: "Ochiq dala", img: PHOTOS.melon, npk: "N120 P90 K130", cycleDays: 85, frostSensitive: true, varieties: "Krimson Svit, Chillaki, Dolbi F1" },
        { id: "qovoq", name: "Qovoq (oshqovoq)", group: "poliz", env: "Ochiq dala", img: PHOTOS.melon, npk: "N100 P80 K110", cycleDays: 110, frostSensitive: true, varieties: "Ispanskiy-73, Palov kadu" },
        { id: "olxori", name: "Olxo‘ri (Vengerka domashnaya)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P90 K160", cycleDays: 165, frostSensitive: true, varieties: "Vengerka domashnaya, Stenli, Ispolinskaya" },
        { id: "olma", name: "Olma (intensiv va an’anaviy)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P90 K180", cycleDays: 180, frostSensitive: false, varieties: "Golden Delishes, Semerenko, Fuji, Gala" },
        { id: "nok", name: "Nok", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P85 K150", cycleDays: 175, frostSensitive: false, varieties: "Lesnaya krasavitsa, Konferens" },
        { id: "gilos", name: "Gilos va Olcha", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P80 K150", cycleDays: 110, frostSensitive: true, varieties: "Valovye serdtse, Bahor, Revershon" },
        { id: "shaftoli_orik", name: "Shaftoli va O‘rik", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P85 K160", cycleDays: 135, frostSensitive: true, varieties: "Subxoni, Arzami, Elberta, Nektarin" },
        { id: "uzum", name: "Uzum (tokzor)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P100 K180", cycleDays: 160, frostSensitive: true, varieties: "Kishmish qora, Husayni, Toyfi, Rizamat" },
        { id: "yongoq_bodom", name: "Yong‘oq va Bodom", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P100 K140", cycleDays: 180, frostSensitive: true, varieties: "Chandler, Ideal, Bo‘stonliq" },
        { id: "beda", name: "Beda (ko‘p yillik ozuqa)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N40 P120 K100", cycleDays: 180, frostSensitive: false, varieties: "Toshkent-1, Xiva, Boygul" }
    ];

    function buildIndividualCarePlan(crop) {
        const d = crop.cycleDays || 120;
        if (crop.group === "issiqxona") {
            return [
                { offsetDays: -5, dayBadge: "Ekishdan 5 kun oldin", title: "Issiqxonani tayyorlash va zararsizlantirish", shortDesc: "Tuproqni tayyorlash va asosiy oziqa", rowPhoto: PHOTOS.fertilizer, fertNorm: `${crop.npk} (bazaviy 30%)`, product: "Bioammofos + Kaliy sulfat", actionType: "fert", detailSteps: [`Issiqxona ichini tozalang va tuproqni +16...+18°C gacha qizdiring.`, `Asosiy fosfor-kaliy o‘g‘itlari va biologik ildiz himoyachisini soling.`, `Tomchilatib sug‘orish lentalari bosimi va filtrlarni tekshiring.`] },
                { offsetDays: 0, dayBadge: "1-kun (Ekish)", title: "Ko‘chat o‘tqazish va ildiz oldirish", shortDesc: "Sog‘lom ko‘chat ekish va stressni kamaytirish", rowPhoto: PHOTOS.soilSeedling, fertNorm: "Fosforli start + Aminokislota (2 l/ga)", product: "Izabion / Aminomass", actionType: "chem", detailSteps: [`${crop.name} ko‘chatlarini ertalabki salqin soatlarda eking.`, `Ekishdan so‘ng darhol aminokislotali biostimulyator bilan sug‘oring.`, `Tungi haroratni +15°C dan tushirmaslikka harakat qiling.`] },
                { offsetDays: Math.round(d * 0.16), dayBadge: `${Math.round(d * 0.16)}-kun`, title: "Palakka bog‘lash va Kalsiy-Azot berish", shortDesc: "Poya baquvvatligi va uchki chirish oldini olish", rowPhoto: PHOTOS.greenhouse, fertNorm: "Kalsiy nitrat + Magniy sulfat", product: "Kalsiy nitrat", actionType: "fert", detailSteps: [`Poyani ipga o‘rang va ortiqcha yon novdalarni 5–7 sm da olib tashlang.`, `Uchki chirish oldini olish uchun Kalsiy nitrat bilan fertigatsiya qiling.`, `Issiqxonada havo aylanishini ta’minlang.`] },
                { offsetDays: Math.round(d * 0.35), dayBadge: `${Math.round(d * 0.35)}-kun`, title: "Gullash davri: Bor mikroo‘g‘iti va himoya", shortDesc: "Gul to‘kilmasligi va zararkunandalar nazorati", rowPhoto: PHOTOS.irrigation, fertNorm: "Bor xelat (0.5–1 kg/ga)", product: "Bor xelat", actionType: "chem", detailSteps: [`Changlanishni kuchaytirish uchun bargdan Bor mikroo‘g‘iti purkang.`, `Yopishqoq tuzoqlar orqali oqqanot va trips sonini nazorat qiling.`, `Issiqxona namligini 65–75% atrofida ushlang.`] },
                { offsetDays: Math.round(d * 0.60), dayBadge: `${Math.round(d * 0.60)}-kun`, title: "Meva quyilish: Kaliyli oziqlantirish va terim", shortDesc: "Hosil salmog‘i, ta’mi va rangini yaxshilash", rowPhoto: PHOTOS.tomato, fertNorm: "Kaliy sulfat / Monokaliy fosfat", product: "Kaliy sulfat", actionType: "fert", detailSteps: [`Mevalar yiriklashishi va shakar to‘plashi uchun Kaliy ulushini oshiring.`, `Pishgan hosilni muntazam terib oling.`, `Kutish muddati qisqa biologik preparatlardan foydalaning.`] }
            ];
        }
        if (crop.group === "bog") {
            return [
                { offsetDays: 0, dayBadge: "1-bosqich (Bahor)", title: "Shakl berish (kesish) va 1-purkash", shortDesc: "Qishlagan kasallik va zararkunandalarga qarshi", rowPhoto: PHOTOS.orchard, fertNorm: `${crop.npk} (mavsumiy taqsimot)`, product: "Mis kuporosi / Bordo", actionType: "chem", detailSteps: [`Qurigan va shox-shabbani quyosh nurini to‘sayotgan novdalarni kesing.`, `Kurtaklar bo‘rtishidan oldin shamolsiz (+5°C dan yuqori) kunda misli preparat purkang.`, `Bog‘ atrofidagi qoldiqlarni tozalang.`] },
                { offsetDays: 22, dayBadge: "22-kun", title: "G‘unchalash davri: Bor va kasallik nazorati", shortDesc: "Monilioz, kalmaraz va shira profilaktikasi", rowPhoto: PHOTOS.fertilizer, fertNorm: "Bor xelat + Fungitsid", product: "Bor xelat", actionType: "chem", detailSteps: [`Gullar ochilishidan oldin Bor va rux mikroo‘g‘itlari bilan bargdan oziqlantiring.`, `Shiraga qarshi ishlov bering (gullashda asalarilarni asrang).`, `Tuproq yuza qatlamini yumshating.`] },
                { offsetDays: 50, dayBadge: "50-kun", title: "Meva tugish va 1-fertigatsiya", shortDesc: "Tugunchalar to‘kilmasligi va sug‘orish", rowPhoto: PHOTOS.irrigation, fertNorm: "Ammofos + Karbamid", product: "Ammofos", actionType: "irr", detailSteps: [`Mevalar no‘xat kattaligiga yetganda Azot va Fosfor bering.`, `Tomchilatib yoki egatlab sug‘orishda ildiz zonasini 50–60 sm namlang.`, `Meva qurtiga qarshi himoya choralarini ko‘ring.`] },
                { offsetDays: 95, dayBadge: "95-kun", title: "Meva to‘lishishi: Kaliy va Kalsiy berish", shortDesc: "Meva yirikligi, shirinligi va saqlanuvchanligi", rowPhoto: PHOTOS.orchard, fertNorm: "Kaliy sulfat + Kalsiy nitrat", product: "Kaliy sulfat", actionType: "fert", detailSteps: [`Kaliy va Kalsiy bilan oziqlantiring — meva po‘sti mustahkamlanadi.`, `Issiq kunlarda sug‘orish oralig‘ini qisqartiring.`, `Dorilash kutish muddatlariga rioya qiling.`] },
                { offsetDays: d, dayBadge: `${d}-kun`, title: "Hosil terimi va kuzgi oziqlantirish", shortDesc: "Yig‘im-terim va qishki zaxira", rowPhoto: PHOTOS.footerTractor, fertNorm: "Fosfor + Kaliy kuzgi me’yori", product: "Ammofos + Kaliy", actionType: "fert", detailSteps: [`Pishgan mevalarni ehtiyotkorlik bilan terib oling.`, `Hosil yig‘ilgach qishlashga chidamlilik uchun Fosfor va Kaliy bering.`, `Kech kuzda yaxob suvi bering.`] }
            ];
        }
        return [
            { offsetDays: 0, dayBadge: "1-bosqich (Ekish)", title: "Yer tayyorlash va urug‘/ko‘chat ekish", shortDesc: `${crop.name} uchun asosiy o‘g‘it va ekish`, rowPhoto: PHOTOS.soilSeedling, fertNorm: `${crop.npk} (30% asosiy o‘g‘it)`, product: "Ammofos + Urug‘lik", actionType: "fert", detailSteps: [`Dalani tekislang va ${crop.npk} me’yoridagi asosiy fosfor-kaliy o‘g‘itini kiriting.`, `Tavsiya etilgan navlar (${crop.varieties}) urug‘ini optimal chuqurlikka eking.`, `Tuproq namligini 65–70% atrofida saqlang.`] },
            { offsetDays: Math.round(d * 0.15), dayBadge: `${Math.round(d * 0.15)}-kun`, title: "Nihollash va ildizni mustahkamlash", shortDesc: "Nihollar holatini tekshirish va yumshatish", rowPhoto: crop.img, fertNorm: "Biostimulyator + Engil azot", product: "Aminomass / Izabion", actionType: "chem", detailSteps: [`Qator oralig‘idagi qatqaloqni yumshating.`, `Ildiz tizimi tez rivojlanishi uchun biostimulyator qo‘llang.`, `Dastlabki zararkunandalarni tekshiring.`] },
            { offsetDays: Math.round(d * 0.35), dayBadge: `${Math.round(d * 0.35)}-kun`, title: "1-kompleks oziqlantirish va parvarish", shortDesc: "Vegetativ o‘sish va begona o‘tlarga qarshi", rowPhoto: PHOTOS.fertilizer, fertNorm: "Karbamid / Ammiakli selitra", product: "Karbamid / Selitra", actionType: "fert", detailSteps: [`Jadal o‘sish bosqichida 1-azotli o‘g‘itlashni o‘tkazing.`, `Begona o‘tlarga qarshi kultivatsiya yoki gerbitsid qo‘llang.`, `O‘g‘itlashdan keyin me’yorida sug‘oring.`] },
            { offsetDays: Math.round(d * 0.60), dayBadge: `${Math.round(d * 0.60)}-kun`, title: "Gullash – Hosil tugish va sug‘orish", shortDesc: "Hosil tugishni qo‘llab-quvvatlash", rowPhoto: PHOTOS.irrigation, fertNorm: "Kaliy + Fosfor + Mikroelementlar", product: "NPK + Sug‘orish", actionType: "irr", detailSteps: [`Gullash va hosil tugishda namlikni keskin pasaytirib yubormang.`, `Tugunchalar to‘kilishini kamaytirish uchun kaliy va mikroelementlar bering.`, `Kasallik va zararkunandalarni ko‘zdan kechiring.`] },
            { offsetDays: Math.round(d * 0.88), dayBadge: `${Math.round(d * 0.88)}-kun`, title: "Pishish va hosil yig‘im-terimiga tayyorgarlik", shortDesc: "Hosilni nobudgarchiliksiz yig‘ib olish", rowPhoto: PHOTOS.footerTractor, fertNorm: "Kaliy sulfat (sifat uchun)", product: "Qoplar va jihozlar", actionType: "goods", detailSteps: [`Hosil pishish arafasida ortiqcha azot berishni to‘xtating.`, `O‘rim-terim texnikasi va qoplarni tayyorlang.`, `Quruq ob-havo kunlarida hosilni yig‘ib oling.`] }
        ];
    }

    const CROP_MAP = {};
    ALL_46_CROPS.forEach(c => { CROP_MAP[c.id] = { ...c, plan: buildIndividualCarePlan(c) }; });

    // =========================================================================
    // 1. AVTOMATIK JOYLASHUV VA 10 KUNLIK WEATHER SERVICE
    // =========================================================================
    function windDegToDirUz(deg) {
        const dirs = ["Shimol", "Shimoli-sharq", "Sharq", "Janubi-sharq", "Janub", "Janubi-g‘arb", "G‘arb", "Shimoli-g‘arb"];
        return dirs[Math.round(((deg || 0) % 360) / 45) % 8];
    }

    function wmoCodeToMeta(code) {
        if (code === 0) return { text: "Ochiq quyoshli", icon: "fa-sun text-amber-400" };
        if ([1, 2].includes(code)) return { text: "Qisman bulutli", icon: "fa-cloud-sun text-amber-400" };
        if (code === 3 || [45, 48].includes(code)) return { text: "Bulutli", icon: "fa-cloud text-slate-400" };
        if ([71, 73, 75, 77, 85, 86].includes(code)) return { text: "Qor yog‘ishi", icon: "fa-snowflake text-sky-400" };
        if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) return { text: "Yomg‘ir kutilmoqda", icon: "fa-cloud-rain text-sky-500" };
        return { text: "Qisman bulutli", icon: "fa-cloud-sun text-amber-400" };
    }

    function generateAgroAlertsFromForecast(forecastDays, activeCrop) {
        const alerts = [];
        const next3 = (forecastDays || []).slice(0, 3);
        const rainDay = next3.find(d => d.precipMm >= 3.5 || d.precipProb >= 60);
        const windDay = next3.find(d => d.windMax >= 18);
        const frostDay = next3.find(d => d.tMin <= 2);
        const hotDay = next3.find(d => d.tMax >= 34);

        const cropContext = activeCrop ? `${activeCrop.name}` : "ekinlar";

        alerts.push({
            icon: "fa-cloud-rain text-sky-500",
            bg: "bg-sky-50",
            title: "Yomg‘ir kutilmoqda",
            desc: rainDay
                ? `${rainDay.label} kuni ${rainDay.precipMm.toFixed(1)} mm yomg‘ir bo‘lishi mumkin. Sug‘orish rejasini qayta ko‘rib chiqing.`
                : "Yaqin kunlarda yomg‘ir bo‘lishi mumkin. Sug‘orish rejasini qayta ko‘rib chiqing."
        });

        alerts.push({
            icon: "fa-wind text-amber-500",
            bg: "bg-amber-50",
            title: "Kuchli shamol",
            desc: windDay
                ? `${windDay.label} kuni shamol ${windDay.windMax} km/soat (${windDay.windDir}) gacha kuchayadi. Purkash ishlarini kechiktiring.`
                : "Purkash ishlarini shamol sharoitiga qarab rejalashtiring."
        });

        alerts.push({
            icon: "fa-snowflake text-sky-400",
            bg: "bg-sky-50",
            title: "Sovuq xavfi",
            desc: frostDay
                ? `${frostDay.label} kechasi harorat ${frostDay.tMin}°C gacha pasayadi. ${cropContext} va issiqsevar ko‘chatlarni himoyalang.`
                : hotDay
                    ? `${hotDay.label} kuni harorat +${hotDay.tMax}°C ga ko‘tariladi — suv rejimini nazorat qiling.`
                    : "Past harorat sezgir ekinlarga ta’sir qilishi mumkin."
        });

        return alerts;
    }

    const WeatherService = {
        state: {
            region: "Samarqand viloyati",
            district: "Ishtixon tumani",
            lat: 39.9664,
            lon: 66.4861,
            source: "auto",
            current: { temp: 12, tMax: 15, tMin: 7, condText: "Qisman bulutli", icon: "fa-cloud-sun text-amber-400", humidity: 65, windSpeed: 8, windDir: "Shimoli-sharq", precipMm: 0, sunrise: "06:42", sunset: "17:21" },
            days10: [],
            updatedAt: 0
        },

        init() {
            try {
                const savedLoc = JSON.parse(localStorage.getItem(STORE_KEYS.LOCATION) || 'null');
                if (savedLoc && savedLoc.region) {
                    Object.assign(this.state, savedLoc);
                }
                const cached = JSON.parse(localStorage.getItem(STORE_KEYS.WEATHER_CACHE) || 'null');
                if (cached && Array.isArray(cached.days10) && cached.days10.length >= 10) {
                    Object.assign(this.state, cached);
                }
            } catch (_) {}
            this.buildFallback10DaysIfEmpty();
            this.syncGlobalWindowBridge();
        },

        buildFallback10DaysIfEmpty() {
            if (this.state.days10.length >= 10) return;
            const base = new Date();
            const sampleHighs = [12, 10, 11, 14, 13, 15, 16, 15, 14, 13];
            const sampleLows = [7, 5, 6, 7, 8, 9, 10, 9, 8, 7];
            const sampleCodes = [2, 61, 2, 1, 2, 2, 0, 2, 2, 2];
            const samplePrecip = [0, 5, 0, 0, 0, 0, 1, 0, 0, 0];

            this.state.days10 = Array.from({ length: 10 }, (_, i) => {
                const d = new Date(base);
                d.setDate(base.getDate() + i);
                const meta = wmoCodeToMeta(sampleCodes[i]);
                return {
                    dateStr: d.toISOString().slice(0, 10),
                    label: i === 0 ? "Bugun" : WEEKDAYS_SHORT[(d.getDay() + 6) % 7],
                    dateLabel: `${d.getDate()}-${MONTHS_REAL_SHORT[d.getMonth()]}`,
                    fullDateLabel: `${d.getDate()}-${MONTHS_REAL_SHORT[d.getMonth()]}, ${WEEKDAYS_UZ_SHORT[d.getDay()]}`,
                    tMax: sampleHighs[i],
                    tMin: sampleLows[i],
                    precipProb: samplePrecip[i] > 0 ? 75 : 10,
                    precipMm: samplePrecip[i],
                    windMax: 8 + (i % 4) * 2,
                    windDir: "Shimoli-sharq",
                    humidity: 60 + (i % 3) * 5,
                    condText: meta.text,
                    icon: meta.icon,
                    sunrise: "06:42",
                    sunset: "17:21"
                };
            });
        },

        async autoDetectLocationOnStartup() {
            const savedLoc = localStorage.getItem(STORE_KEYS.LOCATION);
            if (savedLoc) {
                await this.fetch10DayForecast(false);
                return;
            }

            // 1-urinish: Brauzer GPS geolokatsiyasi
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (pos) => {
                        const nearest = findNearestUzLocation(pos.coords.latitude, pos.coords.longitude);
                        this.state.lat = pos.coords.latitude;
                        this.state.lon = pos.coords.longitude;
                        this.state.region = nearest.region;
                        this.state.district = nearest.district;
                        this.state.source = "gps";
                        localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                            region: this.state.region,
                            district: this.state.district,
                            lat: this.state.lat,
                            lon: this.state.lon,
                            source: "gps"
                        }));
                        await this.fetch10DayForecast(true);
                        rerenderBothViews();
                    },
                    async () => {
                        // 2-urinish: GPS rad etilsa IP orqali avtomatik joylashuv
                        await this.detectByIPFallback();
                    },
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
                        this.state.source = "ip";
                        localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                            region: this.state.region,
                            district: this.state.district,
                            lat: this.state.lat,
                            lon: this.state.lon,
                            source: "ip"
                        }));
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
                this.syncGlobalWindowBridge();
                return this.state;
            }

            const url = `https://api.open-meteo.com/v1/forecast?latitude=${this.state.lat}&longitude=${this.state.lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,sunrise,sunset&forecast_days=10&timezone=auto`;

            try {
                const res = await fetch(url);
                if (!res.ok) throw new Error("API error");
                const data = await res.json();

                const curCode = data.current?.weather_code ?? 2;
                const curMeta = wmoCodeToMeta(curCode);
                const days10 = (data.daily?.time || []).map((iso, idx) => {
                    const d = new Date(iso + 'T00:00:00');
                    const m = wmoCodeToMeta(data.daily.weather_code[idx]);
                    return {
                        dateStr: iso,
                        label: idx === 0 ? "Bugun" : WEEKDAYS_SHORT[(d.getDay() + 6) % 7],
                        dateLabel: `${d.getDate()}-${MONTHS_REAL_SHORT[d.getMonth()]}`,
                        fullDateLabel: `${d.getDate()}-${MONTHS_REAL_SHORT[d.getMonth()]}, ${WEEKDAYS_UZ_SHORT[d.getDay()]}`,
                        tMax: Math.round(data.daily.temperature_2m_max[idx]),
                        tMin: Math.round(data.daily.temperature_2m_min[idx]),
                        precipProb: Math.round(data.daily.precipitation_probability_max?.[idx] ?? 0),
                        precipMm: Math.round(Number(data.daily.precipitation_sum?.[idx] ?? 0)),
                        windMax: Math.round(data.daily.wind_speed_10m_max?.[idx] ?? 0),
                        windDir: windDegToDirUz(data.daily.wind_direction_10m_dominant?.[idx] ?? 0),
                        humidity: Math.round(data.daily.relative_humidity_2m_mean?.[idx] ?? data.current?.relative_humidity_2m ?? 60),
                        condText: m.text,
                        icon: m.icon,
                        sunrise: (data.daily.sunrise?.[idx] || "T06:42").split('T')[1] || "06:42",
                        sunset: (data.daily.sunset?.[idx] || "T17:21").split('T')[1] || "17:21"
                    };
                });

                this.state = {
                    ...this.state,
                    cacheKey,
                    updatedAt: now,
                    current: {
                        temp: Math.round(data.current?.temperature_2m ?? days10[0]?.tMax ?? 12),
                        tMax: days10[0]?.tMax ?? 15,
                        tMin: days10[0]?.tMin ?? 7,
                        condText: curMeta.text,
                        icon: curMeta.icon,
                        humidity: Math.round(data.current?.relative_humidity_2m ?? 65),
                        windSpeed: Math.round(data.current?.wind_speed_10m ?? 8),
                        windDir: windDegToDirUz(data.current?.wind_direction_10m ?? 0),
                        precipMm: Math.round(Number(data.current?.precipitation ?? 0)),
                        sunrise: days10[0]?.sunrise || "06:42",
                        sunset: days10[0]?.sunset || "17:21"
                    },
                    days10
                };
                localStorage.setItem(STORE_KEYS.WEATHER_CACHE, JSON.stringify(this.state));
            } catch (_) {
                this.buildFallback10DaysIfEmpty();
            }

            this.syncGlobalWindowBridge();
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
            this.state.source = "manual";

            localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                region: this.state.region,
                district: this.state.district,
                lat: this.state.lat,
                lon: this.state.lon,
                source: "manual"
            }));

            await this.fetch10DayForecast(true);
            rerenderBothViews();
        },

        detectGPSLocation() {
            if (!navigator.geolocation) {
                if (typeof window.showToast === 'function') window.showToast("Brauzeringiz GPS joylashuvni qo‘llab-quvvatlamaydi");
                return;
            }
            if (typeof window.showToast === 'function') window.showToast("Joylashuv aniqlanmoqda...");
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const nearest = findNearestUzLocation(pos.coords.latitude, pos.coords.longitude);
                    this.state.lat = pos.coords.latitude;
                    this.state.lon = pos.coords.longitude;
                    this.state.region = nearest.region;
                    this.state.district = nearest.district;
                    this.state.source = "gps";
                    localStorage.setItem(STORE_KEYS.LOCATION, JSON.stringify({
                        region: this.state.region,
                        district: this.state.district,
                        lat: this.state.lat,
                        lon: this.state.lon,
                        source: "gps"
                    }));
                    await this.fetch10DayForecast(true);
                    rerenderBothViews();
                    if (typeof window.showToast === 'function') window.showToast(`Joylashuv aniqlandi: ${nearest.district}, ${nearest.region}`);
                },
                () => {
                    if (typeof window.showToast === 'function') window.showToast("GPS ruxsati rad etildi — viloyatni ro‘yxatdan tanlang");
                },
                { timeout: 8000 }
            );
        },

        syncGlobalWindowBridge() {
            const tempEl = document.getElementById('headerWeatherTemp') || document.querySelector('[data-weather-temp]');
            const regEl = document.getElementById('headerWeatherRegion') || document.querySelector('[data-weather-region]');
            if (tempEl) tempEl.textContent = `${this.state.current.temp > 0 ? '+' : ''}${this.state.current.temp}°C`;
            if (regEl) regEl.textContent = `${this.state.district}, ${this.state.region}`;
        }
    };

    window.BogbonWeatherService = WeatherService;

    // =========================================================================
    // 2. AGRO-KALENDAR VA MENING DALALARIM HOLATI
    // =========================================================================
    let calState = {
        drawerTab: 'my_fields', // 'my_fields' | 'catalog' | 'alerts'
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
        notifyPrefs: { browserEnabled: false, telegramPhone: '' }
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
                    id: taskId,
                    fieldId: field.id,
                    isCustom: false,
                    cropId: field.cropId,
                    cropName: tpl.name,
                    area: field.area,
                    variety: field.variety || tpl.varieties.split(',')[0],
                    location: `${field.district}, ${field.region}`,
                    dateObj,
                    dateStr: dateObj.toISOString().slice(0, 10),
                    dayBadge: item.dayBadge,
                    diffDays,
                    title: item.title,
                    shortDesc: item.shortDesc,
                    rowPhoto: item.rowPhoto || tpl.img,
                    detailSteps: item.detailSteps,
                    fertNorm: item.fertNorm,
                    product: item.product,
                    actionType: item.actionType,
                    isDone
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
                id: ev.id,
                fieldId: ev.fieldId || null,
                isCustom: true,
                cropId: ev.cropId,
                cropName: tpl.name,
                dateObj,
                dateStr: ev.dateStr,
                dayBadge: `${dateObj.getDate()}-${MONTHS_REAL_SHORT[dateObj.getMonth()]}`,
                diffDays,
                title: ev.title,
                shortDesc: ev.desc || "Shaxsiy agrotexnik tadbir",
                rowPhoto: tpl.img,
                detailSteps: [ev.desc || ev.title, ev.extraNote || "Ob-havo sharoitiga mos holda bajaring."],
                fertNorm: tpl.npk,
                product: "Agrotexnik tadbir",
                actionType: "fert",
                isDone
            });
        });

        return events.sort((a, b) => a.dateObj - b.dateObj);
    }

    // =========================================================================
    // 3. "BATAFSIL KO'RISH" BOSILGANDA OCHILADIGAN MENING DALALARIM + AGRO-ESLATMALAR + 46 EKIN MODALI
    // =========================================================================
    window.openAgroWorkspaceModal = function (tabName = 'my_fields') {
        calState.drawerTab = tabName;
        let modal = document.getElementById('bogbonAgroWorkspaceModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'bogbonAgroWorkspaceModal';
            modal.className = 'fixed inset-0 z-[9998] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto';
            modal.onclick = function (e) { if (e.target === modal) modal.classList.add('hidden'); };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');
        renderAgroWorkspaceModal();
    };

    function renderAgroWorkspaceModal() {
        const modal = document.getElementById('bogbonAgroWorkspaceModal');
        if (!modal || modal.classList.contains('hidden')) return;

        const w = WeatherService.state;
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0] || null;
        const activeCrop = CROP_MAP[activeField?.cropId || calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        const alerts = generateAgroAlertsFromForecast(w.days10, activeCrop);
        const allEvents = buildAllAgroEvents();

        let bodyHtml = '';

        // 1) MENING DALALARIM
        if (calState.drawerTab === 'my_fields') {
            if (calState.fields.length === 0) {
                bodyHtml = `
                    <div class="bg-white rounded-2xl border border-[#DCEAD9] p-8 text-center space-y-3.5">
                        <div class="w-14 h-14 rounded-2xl bg-[#E8F5E9] text-[#16803C] flex items-center justify-center text-2xl mx-auto">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <h4 class="text-lg font-black text-slate-900">Hali dalangiz qo‘shilmagan</h4>
                        <p class="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                            O‘simlik turini (46 xil ochiq dala va issiqxona ekinlaridan birini), yer maydonini va ekish sanasini kiriting — rejadagi agrotexnik ishlar ro‘yxati avtomatik tuziladi.
                        </p>
                        <div class="flex flex-wrap justify-center gap-2.5 pt-1">
                            <button type="button" onclick="window.openAddFieldModal()"
                                    class="px-5 py-2.5 rounded-full bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold shadow-sm transition">
                                + Yangi dala qo‘shish
                            </button>
                            <button type="button" onclick="window.switchAgroWorkspaceTab('catalog')"
                                    class="px-5 py-2.5 rounded-full bg-[#EEF7EE] text-[#16803C] border border-[#C8E6C9] text-xs font-extrabold">
                                46 ta ekin parvarish rejasini ko‘rish
                            </button>
                        </div>
                    </div>
                `;
            } else {
                const fieldCrop = CROP_MAP[activeField.cropId] || CROP_MAP.kuzgi_bugdoy;
                const fieldEvents = buildAllAgroEvents(activeField.id);

                const fieldSwitchBar = calState.fields.length > 1 ? `
                    <div class="flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-100">
                        ${calState.fields.map(f => {
                            const cObj = CROP_MAP[f.cropId] || CROP_MAP.kuzgi_bugdoy;
                            const isCur = f.id === activeField.id;
                            return `<button type="button" onclick="window.selectActiveFarmerField('${f.id}')" class="px-3 py-1 rounded-full text-xs font-extrabold ${isCur ? 'bg-[#16803C] text-white' : 'bg-[#EEF7EE] text-[#16803C]'}">${cObj.name} (${f.area} ga)</button>`;
                        }).join('')}
                    </div>
                ` : '';

                bodyHtml = `
                    <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 space-y-4">
                        ${fieldSwitchBar}
                        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div class="flex items-center gap-3">
                                <img src="${fieldCrop.img}" alt="${fieldCrop.name}" class="w-14 h-14 rounded-xl object-cover">
                                <div>
                                    <h4 class="text-base font-black text-slate-900">${fieldCrop.name} — ${activeField.area} ga</h4>
                                    <p class="text-xs text-slate-500">Ekish sanasi: <strong>${activeField.plantedDate}</strong> • Nav: <strong>${activeField.variety || fieldCrop.varieties.split(',')[0]}</strong> • ${activeField.district}, ${activeField.region}</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <button type="button" onclick="window.openCustomEventModal()" class="px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-extrabold">+ Tadbir qo‘shish</button>
                                <button type="button" onclick="window.openAddFieldModal()" class="px-3.5 py-2 rounded-xl bg-[#EEF7EE] text-[#16803C] text-xs font-extrabold">+ Yana dala</button>
                                <button type="button" onclick="window.deleteFarmerField('${activeField.id}')" class="px-2.5 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-rose-600">O‘chirish</button>
                            </div>
                        </div>

                        <div class="space-y-2">
                            ${fieldEvents.map((ev, idx) => `
                                <div class="p-3 rounded-xl border ${ev.isDone ? 'bg-slate-50 border-slate-200' : 'bg-[#FAFCFA] border-[#DCEAD9]'} flex items-center justify-between gap-2.5">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <input type="checkbox" ${ev.isDone ? 'checked' : ''} onchange="window.toggleAgroTaskDone('${ev.id}')" class="w-4 h-4 accent-[#16803C] cursor-pointer shrink-0">
                                        <img src="${ev.rowPhoto}" alt="${ev.title}" class="w-11 h-9 rounded-lg object-cover shrink-0">
                                        <div class="min-w-0">
                                            <div class="text-[11px] font-extrabold text-[#16803C]">${ev.dateObj.getDate()}-${MONTHS_REAL_SHORT[ev.dateObj.getMonth()]} • ${ev.dayBadge}</div>
                                            <div class="text-xs sm:text-sm font-black text-slate-900 truncate ${ev.isDone ? 'line-through text-slate-400' : ''}">${ev.title}</div>
                                            <div class="text-[11px] text-slate-500 truncate">${ev.shortDesc}</div>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-1.5 shrink-0">
                                        ${ev.isCustom ? `
                                            <button type="button" onclick="window.openCustomEventModal('${ev.id}')" class="p-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs"><i class="fa-solid fa-pen"></i></button>
                                            <button type="button" onclick="window.deleteCustomAgroEvent('${ev.id}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs"><i class="fa-solid fa-trash"></i></button>
                                        ` : ''}
                                        <button type="button" onclick="window.openTaskDetailModal('${ev.cropId}', ${idx}, '${ev.id}')"
                                                class="px-3 py-1.5 rounded-xl bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white text-xs font-extrabold transition">
                                            Batafsil →
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        }
        // 2) 46 TA O'SIMLIK PARVARISH REJASI
        else if (calState.drawerTab === 'catalog') {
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
            const filtered = ALL_46_CROPS.filter(c => {
                const mg = calState.selectedGroup === 'all' || c.group === calState.selectedGroup;
                const mt = !q || c.name.toLowerCase().includes(q) || c.varieties.toLowerCase().includes(q);
                return mg && mt;
            });

            let curCrop = CROP_MAP[calState.selectedCropId] || ALL_46_CROPS[0];
            if (filtered.length > 0 && !filtered.some(c => c.id === curCrop.id)) {
                curCrop = CROP_MAP[filtered[0].id];
                calState.selectedCropId = curCrop.id;
            }

            const optsHtml = filtered.map(c => `<option value="${c.id}" ${c.id === curCrop.id ? 'selected' : ''}>${c.name} (${c.env})</option>`).join('');

            bodyHtml = `
                <div class="rounded-2xl p-4 sm:p-5 space-y-3.5 border border-[#C8E6C9]" style="background: linear-gradient(180deg, #F2FAF2 0%, #E6F4E6 100%);">
                    <div class="flex flex-wrap gap-1.5">
                        ${groups.map(g => `
                            <button type="button" onclick="window.setAgroCalendarGroup('${g.id}')"
                                    class="px-3 py-1 rounded-full text-xs font-extrabold transition ${calState.selectedGroup === g.id ? 'bg-[#16803C] text-white' : 'bg-white text-[#0F4C24] border border-[#C8E6C9]'}">
                                ${g.label}
                            </button>
                        `).join('')}
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input type="text" value="${calState.cropSearch}" oninput="window.searchAgroCalendarCrop(this.value)"
                               placeholder="46 ta ekin ichidan qidirish..."
                               class="sm:col-span-5 px-3.5 py-2.5 rounded-xl bg-white border border-[#C8E6C9] text-xs font-semibold outline-none focus:border-[#16803C]">
                        <select onchange="window.selectGeneralCalendarCrop(this.value)"
                                class="sm:col-span-7 px-3.5 py-2.5 rounded-xl bg-white border border-[#C8E6C9] text-xs font-extrabold outline-none focus:border-[#16803C]">
                            ${optsHtml || '<option>Topilmadi</option>'}
                        </select>
                    </div>

                    <div class="p-3.5 rounded-2xl bg-white border border-[#C8E6C9] flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <img src="${curCrop.img}" alt="${curCrop.name}" class="w-12 h-12 rounded-xl object-cover">
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="text-sm font-black text-slate-900">${curCrop.name}</span>
                                    <span class="px-2 py-0.5 rounded-full bg-[#EEF7EE] text-[#16803C] text-[10px] font-extrabold">${curCrop.env}</span>
                                </div>
                                <p class="text-[11px] text-slate-600 mt-0.5">NPK: <strong>${curCrop.npk}</strong> • Navlar: ${curCrop.varieties}</p>
                            </div>
                        </div>
                        <button type="button" onclick="window.openAddFieldModal(null, '${curCrop.id}')"
                                class="px-4 py-2 rounded-xl bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold">
                            + Dalaga qo‘shish
                        </button>
                    </div>

                    <div class="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                        ${curCrop.plan.map((st, idx) => `
                            <div class="p-3 rounded-xl bg-white border border-[#DCEAD9] flex items-center justify-between gap-2.5">
                                <div>
                                    <div class="text-[10px] font-extrabold text-[#16803C]">${idx + 1}-bosqich • ${st.dayBadge}</div>
                                    <div class="text-xs sm:text-sm font-black text-slate-900">${st.title}</div>
                                    <div class="text-[11px] text-slate-600">${st.shortDesc}</div>
                                </div>
                                <button type="button" onclick="window.openTaskDetailModal('${curCrop.id}', ${idx})"
                                        class="px-3 py-1.5 rounded-xl bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white text-xs font-extrabold shrink-0 transition">
                                    Batafsil →
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        // 3) AGRO-ESLATMALAR VA BILDIRISHNOMALAR
        else if (calState.drawerTab === 'alerts') {
            const notifGranted = ('Notification' in window) && Notification.permission === 'granted' && calState.notifyPrefs.browserEnabled;
            bodyHtml = `
                <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 space-y-4">
                    <div class="space-y-2">
                        <h4 class="text-sm font-black text-slate-900">Ob-havo asosidagi real agro-ogohlantirishlar (${w.district}, ${w.region})</h4>
                        ${alerts.map(a => `
                            <div class="p-3 rounded-xl bg-[#F4F9F4] border border-[#DCEAD9] text-xs">
                                <div class="font-black text-[#16803C]">${a.title}</div>
                                <div class="text-slate-600 mt-0.5">${a.desc}</div>
                            </div>
                        `).join('')}
                    </div>

                    <div class="p-3.5 rounded-xl bg-[#EEF7EE] border border-[#DCEAD9] flex items-center justify-between gap-2">
                        <div class="text-xs">
                            <div class="font-extrabold text-slate-900">Brauzer / Telefon bildirishnomalari</div>
                            <div class="text-[11px] text-slate-600">${notifGranted ? '✅ Bildirishnomalar yoqilgan' : 'Muddati kelgan agro-ishlar haqida eslatma'}</div>
                        </div>
                        ${notifGranted
                            ? `<button type="button" onclick="window.sendTestAgroNotification()" class="px-3.5 py-2 rounded-xl bg-[#16803C] text-white text-xs font-extrabold">Sinov xabari</button>`
                            : `<button type="button" onclick="window.enableAgroBrowserNotifications()" class="px-4 py-2 rounded-xl bg-[#16803C] text-white text-xs font-extrabold">Yoqish</button>`
                        }
                    </div>

                    <form onsubmit="window.saveFarmerQuickNote(event)" class="space-y-2 text-xs">
                        <div class="font-extrabold text-slate-900">Fermerning shaxsiy eslatmasi</div>
                        <div class="flex gap-2">
                            <input type="text" id="farmerQuickNoteInp" placeholder="Masalan: Ertaga Ammofos va Karbamid olib kelish..."
                                   class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 font-semibold outline-none focus:border-[#16803C]">
                            <button type="submit" class="px-4 py-2 rounded-xl bg-[#16803C] text-white font-extrabold shrink-0">Saqlash</button>
                        </div>
                        <div class="space-y-1.5 pt-1">
                            ${calState.notes.map(n => `
                                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                                    <span>📝 <strong>${n.date}</strong>: ${n.text}</span>
                                    <button type="button" onclick="window.deleteFarmerQuickNote('${n.id}')" class="text-rose-500 font-bold">✕</button>
                                </div>
                            `).join('')}
                        </div>
                    </form>
                </div>
            `;
        }

        modal.innerHTML = `
            <div class="bg-[#F6FAF5] rounded-3xl max-w-4xl w-full shadow-2xl border border-[#DCEAD9] overflow-hidden my-auto">
                <div class="px-5 py-4 bg-white border-b border-[#DCEAD9] flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                        <span class="w-9 h-9 rounded-xl bg-[#16803C] text-white flex items-center justify-center">
                            <i class="fa-solid fa-seedling"></i>
                        </span>
                        <div>
                            <h3 class="text-base font-black text-slate-900">Bog‘bon Agro-kalendar — Boshqaruv markazi</h3>
                            <p class="text-[11px] text-slate-500">${w.district}, ${w.region} • Jami tadbirlar: ${allEvents.length}</p>
                        </div>
                    </div>
                    <button type="button" onclick="document.getElementById('bogbonAgroWorkspaceModal').classList.add('hidden')"
                            class="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="px-5 pt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onclick="window.switchAgroWorkspaceTab('my_fields')"
                            class="px-4 py-2 rounded-xl text-xs font-extrabold transition ${calState.drawerTab === 'my_fields' ? 'bg-[#16803C] text-white' : 'bg-white text-slate-800 border border-[#DCEAD9]'}">
                        <i class="fa-solid fa-seedling mr-1"></i> Mening dalalarim (${calState.fields.length})
                    </button>
                    <button type="button" onclick="window.switchAgroWorkspaceTab('catalog')"
                            class="px-4 py-2 rounded-xl text-xs font-extrabold transition ${calState.drawerTab === 'catalog' ? 'bg-[#16803C] text-white' : 'bg-white text-slate-800 border border-[#DCEAD9]'}">
                        <i class="fa-solid fa-leaf mr-1"></i> 46 ta ekin parvarish rejasi
                    </button>
                    <button type="button" onclick="window.switchAgroWorkspaceTab('alerts')"
                            class="px-4 py-2 rounded-xl text-xs font-extrabold transition ${calState.drawerTab === 'alerts' ? 'bg-[#16803C] text-white' : 'bg-white text-slate-800 border border-[#DCEAD9]'}">
                        <i class="fa-solid fa-bell mr-1"></i> Agro-eslatmalar
                    </button>
                </div>

                <div class="p-4 sm:p-5 max-h-[78vh] overflow-y-auto">${bodyHtml}</div>
            </div>
        `;
    }

    // =========================================================================
    // 4. BATAFSIL TOPSHIRIQ, 10 KUNLIK OB-HAVO, TADBIR VA DALA MODALLARI
    // =========================================================================
    window.openTaskDetailModal = function (cropId, stepIndex, eventId) {
        let modal = document.getElementById('agroTaskDetailModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroTaskDetailModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5';
            modal.onclick = function (e) { if (e.target === modal) modal.classList.add('hidden'); };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');

        let crop = CROP_MAP[cropId] || CROP_MAP[calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        let step = crop.plan[stepIndex] || crop.plan[0];
        let foundEvent = eventId ? buildAllAgroEvents().find(ev => ev.id === eventId) : null;

        if (foundEvent) {
            crop = CROP_MAP[foundEvent.cropId] || crop;
            step = {
                dayBadge: `${foundEvent.dateObj.getDate()}-${MONTHS_REAL_SHORT[foundEvent.dateObj.getMonth()]} (${foundEvent.dayBadge})`,
                title: foundEvent.title,
                detailSteps: foundEvent.detailSteps,
                fertNorm: foundEvent.fertNorm,
                product: foundEvent.product,
                actionType: foundEvent.actionType
            };
        }

        const targetIso = foundEvent ? foundEvent.dateStr : calState.selectedDateStr;
        const dayW = WeatherService.state.days10.find(d => d.dateStr === targetIso) || WeatherService.state.days10[0];
        const weatherBanner = dayW ? `
            <div class="p-3 rounded-xl bg-[#EEF7EE] border border-[#C8E6C9] flex items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2.5">
                    <i class="fa-solid ${dayW.icon} text-lg"></i>
                    <div>
                        <div class="font-extrabold text-slate-900">Ob-havo (${dayW.fullDateLabel}): +${dayW.tMax}° / ${dayW.tMin}°C</div>
                        <div class="text-[11px] text-slate-600">${dayW.condText} • Yog‘in: ${dayW.precipMm} mm • Shamol: ${dayW.windMax} km/s (${dayW.windDir})</div>
                    </div>
                </div>
            </div>
        ` : '';

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-[#DCEAD9] overflow-hidden max-h-[90vh] flex flex-col">
                <div class="px-5 py-4 bg-[#F4F9F4] border-b border-[#DCEAD9] flex items-center justify-between gap-2">
                    <div>
                        <span class="px-2.5 py-0.5 rounded-full bg-[#16803C] text-white text-[11px] font-extrabold">${step.dayBadge}</span>
                        <h3 class="text-base sm:text-lg font-black text-slate-900 mt-1">${step.title}</h3>
                    </div>
                    <button type="button" onclick="document.getElementById('agroTaskDetailModal').classList.add('hidden')" class="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="p-5 overflow-y-auto space-y-3.5">
                    ${weatherBanner}
                    <div class="p-3.5 rounded-2xl bg-[#F9FCF8] border border-[#DCEAD9] space-y-2">
                        <div class="text-xs font-black text-slate-900 uppercase">Batafsil nima qilish kerak:</div>
                        <ul class="space-y-2">
                            ${(step.detailSteps || []).map((txt, i) => `
                                <li class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                                    <span class="w-5 h-5 rounded-full bg-[#E8F5E9] text-[#16803C] font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">${i + 1}</span>
                                    <span>${txt}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5 text-xs">
                        <div class="p-3 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9]">
                            <div class="text-[10px] font-bold text-slate-500">Me’yor</div>
                            <div class="font-black text-slate-900 mt-0.5">${step.fertNorm || crop.npk}</div>
                        </div>
                        <div class="p-3 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9]">
                            <div class="text-[10px] font-bold text-slate-500">Kerakli vosita</div>
                            <div class="font-black text-[#16803C] mt-0.5">${step.product || "O‘g‘it va himoya vositasi"}</div>
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 pt-1">
                        <button type="button" onclick="document.getElementById('agroTaskDetailModal').classList.add('hidden')" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold">Yopish</button>
                        <button type="button" onclick="document.getElementById('agroTaskDetailModal').classList.add('hidden'); window.navigateFromAgroTask('${step.actionType || 'fert'}');" class="px-4 py-2 rounded-xl bg-[#16803C] text-white text-xs font-extrabold">Kalkulyator / Katalog →</button>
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
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';
            modal.onclick = function (e) { if (e.target === modal) modal.classList.add('hidden'); };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');

        const w = WeatherService.state;
        modal.innerHTML = `
            <div class="bg-[#F6FAF5] rounded-3xl max-w-3xl w-full shadow-2xl border border-[#DCEAD9] overflow-hidden max-h-[90vh] flex flex-col">
                <div class="px-5 py-4 bg-[#16803C] text-white flex items-center justify-between">
                    <div>
                        <h3 class="text-base font-black">10 kunlik batafsil ob-havo prognozi</h3>
                        <p class="text-[11px] text-emerald-100">${w.district}, ${w.region}</p>
                    </div>
                    <button type="button" onclick="document.getElementById('agro10DayAdviceModal').classList.add('hidden')" class="w-8 h-8 rounded-xl bg-white/15 text-white flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div class="p-4 overflow-y-auto space-y-2">
                    ${w.days10.map(d => `
                        <div class="p-3 rounded-xl bg-white border border-[#DCEAD9] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div class="flex items-center gap-2.5 min-w-[175px]">
                                <i class="fa-solid ${d.icon} text-lg w-6 text-center"></i>
                                <div>
                                    <div class="font-black text-slate-900">${d.fullDateLabel}</div>
                                    <div class="text-[11px] text-slate-500">${d.condText} • Quyosh: ${d.sunrise}–${d.sunset}</div>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 font-semibold">
                                <span>💧 Yog‘in: <strong>${d.precipMm} mm (${d.precipProb}%)</strong></span>
                                <span>💨 Shamol: <strong>${d.windMax} km/s (${d.windDir})</strong></span>
                                <span>💦 Namlik: <strong>${d.humidity}%</strong></span>
                            </div>
                            <div class="font-black text-sm text-[#16803C]">+${d.tMax}° / ${d.tMin}°C</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    };

    window.openCustomEventModal = function (editEventId = null) {
        let modal = document.getElementById('agroCustomEventModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroCustomEventModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4';
            modal.onclick = function (e) { if (e.target === modal) modal.classList.add('hidden'); };
            document.body.appendChild(modal);
        }

        const editing = editEventId ? calState.customEvents.find(e => e.id === editEventId) : null;
        const cropOpts = ALL_46_CROPS.map(c => `<option value="${c.id}" ${c.id === (editing?.cropId || calState.selectedCropId) ? 'selected' : ''}>${c.name}</option>`).join('');

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#DCEAD9] space-y-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 class="text-base font-black text-slate-900">${editing ? 'Tadbirni tahrirlash' : 'Yangi agrotexnik tadbir qo‘shish'}</h3>
                    <button type="button" onclick="document.getElementById('agroCustomEventModal').classList.add('hidden')" class="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onsubmit="window.saveCustomAgroEvent(event, '${editing ? editing.id : ''}')" class="space-y-3 text-xs">
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Tadbir nomi *</label>
                        <input type="text" id="evTitleInp" value="${editing?.title || ''}" required placeholder="Masalan: O‘g‘itlash yoki Sug‘orish nazorati"
                               class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Ekin turi *</label>
                            <select id="evCropInp" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">${cropOpts}</select>
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Sana *</label>
                            <input type="date" id="evDateInp" value="${editing?.dateStr || calState.selectedDateStr}" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                        </div>
                    </div>
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Tavsif</label>
                        <textarea id="evDescInp" rows="2" placeholder="Qilinadigan ish tafsiloti..." class="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-semibold outline-none focus:border-[#16803C]">${editing?.desc || ''}</textarea>
                    </div>
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Qo‘shimcha izoh</label>
                        <input type="text" id="evNoteInp" value="${editing?.extraNote || ''}" placeholder="Masalan: Shamolsiz kunda bajarish" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-semibold outline-none focus:border-[#16803C]">
                    </div>
                    <button type="submit" class="w-full py-3 rounded-xl bg-[#16803C] hover:bg-[#116530] text-white font-extrabold text-xs sm:text-sm shadow-md transition">Saqlash</button>
                </form>
            </div>
        `;
        modal.classList.remove('hidden');
    };

    window.saveCustomAgroEvent = function (e, editingId) {
        e.preventDefault();
        const title = document.getElementById('evTitleInp').value.trim();
        const cropId = document.getElementById('evCropInp').value;
        const dateStr = document.getElementById('evDateInp').value;
        const desc = document.getElementById('evDescInp').value.trim();
        const extraNote = document.getElementById('evNoteInp').value.trim();

        if (editingId) {
            const idx = calState.customEvents.findIndex(x => x.id === editingId);
            if (idx >= 0) calState.customEvents[idx] = { ...calState.customEvents[idx], title, cropId, dateStr, desc, extraNote };
        } else {
            calState.customEvents.push({ id: 'cev_' + Date.now(), title, cropId, dateStr, fieldId: calState.activeFieldId, desc, extraNote, isDone: false });
        }

        saveCalendarStorage();
        document.getElementById('agroCustomEventModal').classList.add('hidden');
        rerenderBothViews();
        if (typeof window.showToast === 'function') window.showToast("Yangi ish rejadagi ishlar ro‘yxatiga qo‘shildi!");
    };

    window.deleteCustomAgroEvent = function (id) {
        calState.customEvents = calState.customEvents.filter(x => x.id !== id);
        saveCalendarStorage();
        rerenderBothViews();
    };

    window.openAddFieldModal = function (_, preselectedCropId) {
        let modal = document.getElementById('addFarmerFieldModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'addFarmerFieldModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4';
            modal.onclick = function (e) { if (e.target === modal) modal.classList.add('hidden'); };
            document.body.appendChild(modal);
        }

        const targetCropId = preselectedCropId || calState.selectedCropId || 'kuzgi_bugdoy';
        const cropOpts = ALL_46_CROPS.map(c => `<option value="${c.id}" ${c.id === targetCropId ? 'selected' : ''}>${c.name} (${c.env})</option>`).join('');
        const defReg = UZ_LOCATIONS[WeatherService.state.region] ? WeatherService.state.region : "Samarqand viloyati";
        const defDist = WeatherService.state.district;
        const regOpts = Object.keys(UZ_LOCATIONS).map(r => `<option value="${r}" ${r === defReg ? 'selected' : ''}>${r}</option>`).join('');
        const distOpts = Object.keys(UZ_LOCATIONS[defReg].districts).map(d => `<option value="${d}" ${d === defDist ? 'selected' : ''}>${d}</option>`).join('');
        const todayIso = new Date().toISOString().slice(0, 10);

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#DCEAD9] space-y-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 class="text-base font-black text-slate-900">Yangi dala qo‘shish</h3>
                    <button type="button" onclick="document.getElementById('addFarmerFieldModal').classList.add('hidden')" class="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onsubmit="window.submitFarmerFieldForm(event)" class="space-y-3 text-xs">
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">O‘simlik / Ekin turi (46 xil) *</label>
                        <select id="fieldCropInput" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">${cropOpts}</select>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Yer maydoni (ga) *</label>
                            <input type="number" id="fieldAreaInput" step="0.05" min="0.05" value="5" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Ekish sanasi *</label>
                            <input type="date" id="fieldDateInput" value="${todayIso}" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Viloyat *</label>
                            <select id="fieldRegionInput" onchange="window.updateFieldModalDistricts(this.value)" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">${regOpts}</select>
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Tuman *</label>
                            <select id="fieldDistrictInput" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">${distOpts}</select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Ekin navi (ixtiyoriy)</label>
                        <input type="text" id="fieldVarietyInput" placeholder="Masalan: Graf / Pink Paradise F1" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-semibold outline-none focus:border-[#16803C]">
                    </div>
                    <button type="submit" class="w-full py-3 rounded-xl bg-[#16803C] hover:bg-[#116530] text-white font-extrabold text-xs sm:text-sm shadow-md transition">
                        Saqlash va jadval tuzish
                    </button>
                </form>
            </div>
        `;
        modal.classList.remove('hidden');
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
        document.getElementById('addFarmerFieldModal').classList.add('hidden');
        await WeatherService.setRegionAndDistrict(region, district);
        renderAgroWorkspaceModal();
        if (typeof window.showToast === 'function') window.showToast("Dala qo‘shildi va rejadagi ishlar shakllantirildi!");
    };

    // =========================================================================
    // 5. ASOSIY UI RENDER — 3-RASM BILAN 1-GA-1 BIRLASHTIRILGAN KO'RINISH
    // =========================================================================
    function mountAgroCalendarSection() {
        if (document.getElementById('bogbon-agro-calendar-section')) return;
        const quickCardsSection = document.getElementById('quickCategoryCards')?.closest('section');
        if (!quickCardsSection) return;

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

        // 10 KUNLIK OB-HAVO GORIZONTAL QATORI (3-RASM CHAP O'RTA BLOK)
        const forecastStripHtml = w.days10.map((d, idx) => `
            <button type="button" onclick="window.selectForecastDay('${d.dateStr}')"
                    class="flex flex-col items-center justify-between py-2.5 px-1.5 rounded-xl border transition min-w-[54px] ${idx === 0 ? 'bg-[#EEF7EE] border-[#A7D7B5]' : 'bg-[#F8FBF8] border-slate-100 hover:border-[#16803C]/40'}">
                <span class="text-[11px] font-extrabold text-slate-800">${d.label}</span>
                <span class="text-[9px] font-semibold text-slate-400">${d.dateLabel}</span>
                <i class="fa-solid ${d.icon} text-base my-1.5"></i>
                <span class="text-[11px] font-black text-slate-900">${d.tMax > 0 ? '+' : ''}${d.tMax}°</span>
                <span class="text-[10px] font-bold text-slate-400">${d.tMin > 0 ? '+' : ''}${d.tMin}°</span>
                <span class="mt-1 text-[9px] font-bold text-sky-600 flex items-center gap-0.5">
                    <i class="fa-solid fa-droplet text-[8px]"></i>${d.precipMm} mm
                </span>
            </button>
        `).join('');

        // OYLIK AGRO-KALENDAR KATAKLARI (3-RASM CHAP PASTKI BLOK)
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        let calCellsHtml = WEEKDAYS_SHORT.map(d => `<div class="text-center text-[11px] font-bold text-slate-400 py-1">${d}</div>`).join('');
        for (let i = 0; i < startWeekday; i++) calCellsHtml += `<div></div>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const cellIso = `${calState.viewYear}-${String(calState.viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isSelected = calState.selectedDateStr === cellIso;
            const dayEvs = allEvents.filter(e => e.dateStr === cellIso);

            let cls = "hover:bg-emerald-50 text-slate-700 font-semibold";
            let dotHtml = "";

            if (dayEvs.length > 0) {
                const ev = dayEvs[0];
                if (ev.isDone) dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-[#16803C]"></span>`;
                else if (ev.diffDays < 0) dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>`;
                else if (ev.diffDays <= 3) {
                    cls = "bg-[#FFF8E1] text-slate-900 font-extrabold ring-1 ring-amber-300";
                    dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>`;
                } else {
                    cls = "bg-sky-50 text-sky-900 font-bold";
                    dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-sky-500"></span>`;
                }
            } else if (day === 16) {
                cls = "bg-[#FFF8E1] text-slate-900 font-extrabold ring-1 ring-amber-300";
                dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>`;
            } else if (day === 20) {
                cls = "bg-sky-50 text-sky-900 font-bold";
                dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-sky-500"></span>`;
            }

            if (isSelected) cls = "bg-[#16803C] text-white font-black shadow-sm";

            calCellsHtml += `
                <button type="button" onclick="window.selectAgroCalendarDate('${cellIso}', ${day})"
                        class="h-8 rounded-lg text-xs flex flex-col items-center justify-center transition ${cls}">
                    <span>${day}</span>
                    ${dotHtml}
                </button>
            `;
        }

        // MARKAZIY USTUN: REJALASHTIRILGAN ISHLAR (3-RASM MARKAZ)
        const plannedRows = allEvents.length > 0
            ? allEvents.slice(0, 5).map((ev, idx) => ({
                dateTxt: `${ev.dateObj.getDate()}-${MONTHS_REAL_SHORT[ev.dateObj.getMonth()]}`,
                weekTxt: `(${WEEKDAYS_EN_SHORT[ev.dateObj.getDay()]})`,
                title: ev.title,
                sub: `${ev.cropName} • ${ev.shortDesc}`,
                img: ev.rowPhoto,
                dotColor: ev.isDone ? "bg-[#16803C]" : ev.diffDays < 0 ? "bg-rose-500" : ev.diffDays <= 3 ? "bg-amber-400" : "bg-sky-500",
                btnText: ev.isDone ? "Bajarildi ✓" : ev.diffDays <= 3 ? "Eslatma" : "Ko‘rish",
                btnCls: ev.isDone
                    ? "bg-[#E8F5E9] text-[#16803C] border border-emerald-200"
                    : ev.diffDays <= 3
                        ? "bg-[#FFF8E1] text-amber-800 border border-amber-200"
                        : "bg-sky-50 text-sky-700 border border-sky-200",
                onClick: `window.openTaskDetailModal('${ev.cropId}', ${idx}, '${ev.id}')`
            }))
            : [
                { dateTxt: "13-dekabr", weekTxt: "(Sun)", title: "Bug‘doy holatini kuzatish", sub: "O‘simlik rivojlanishini tekshiring", img: PHOTOS.wheatSpikes, dotColor: "bg-[#16803C]", btnText: "Bajarildi ✓", btnCls: "bg-[#E8F5E9] text-[#16803C] border border-emerald-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 0)` },
                { dateTxt: "16-dekabr", weekTxt: "(Chor)", title: "Dala holatini tekshirish", sub: "Tuproq namligini baholang", img: PHOTOS.soilSeedling, dotColor: "bg-amber-400", btnText: "Eslatma", btnCls: "bg-[#FFF8E1] text-amber-800 border border-amber-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 1)` },
                { dateTxt: "20-dekabr", weekTxt: "(Yak)", title: "Keyingi agrotexnik ish", sub: "Sharoitga qarab rejalashtiriladi", img: PHOTOS.footerTractor, dotColor: "bg-sky-500", btnText: "Ko‘rish", btnCls: "bg-sky-50 text-sky-700 border border-sky-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 2)` },
                { dateTxt: "25-dekabr", weekTxt: "(Jum)", title: "O‘g‘itlash", sub: "Hosildorlikni oshirish uchun", img: PHOTOS.fertilizer, dotColor: "bg-slate-400", btnText: "Ko‘rish", btnCls: "bg-slate-50 text-slate-700 border border-slate-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 3)` },
                { dateTxt: "28-dekabr", weekTxt: "(Dush)", title: "Sug‘orish nazorati", sub: "Tuproq namligini tekshiring", img: PHOTOS.irrigation, dotColor: "bg-slate-400", btnText: "Ko‘rish", btnCls: "bg-slate-50 text-slate-700 border border-slate-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 4)` }
            ];

        section.innerHTML = `
            <div class="bg-[#F4F9F4] rounded-[28px] border border-[#DCEAD9] p-4 sm:p-5 shadow-md space-y-4">
                <!-- 1-QATOR: HERO KARTA + BUGUNGI OB-HAVO KO'RSATKICHLARI + BUGUNGI TAVSIYA (3-RASM) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <!-- 1.1 Chap Hero Banner -->
                    <div class="lg:col-span-5 relative rounded-2xl overflow-hidden min-h-[215px] p-5 flex flex-col justify-between shadow-2xs">
                        <img src="${PHOTOS.heroFarmer}" alt="Dalada fermer" class="absolute inset-0 w-full h-full object-cover object-center">
                        <div class="absolute inset-0 bg-gradient-to-r from-[#F6F9F2]/95 via-[#F6F9F2]/75 to-transparent"></div>

                        <div class="relative z-10 space-y-2 max-w-[240px]">
                            <h2 class="text-2xl sm:text-[30px] font-black text-slate-900 leading-[1.1]">
                                Bog‘bon <br>
                                <span class="text-[#16803C]">Agro-kalendar</span>
                            </h2>
                            <p class="text-xs font-semibold text-slate-700 leading-snug">
                                Ekinlaringiz uchun eng yaxshi vaqt va to‘g‘ri tavsiyalar
                            </p>
                        </div>

                        <div class="relative z-10 pt-2">
                            <button type="button" onclick="window.openAgroWorkspaceModal('my_fields')"
                                    class="px-4 py-2 rounded-full bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-md transition">
                                <span>Batafsil ko‘rish</span>
                                <i class="fa-solid fa-arrow-right text-[11px]"></i>
                            </button>
                        </div>
                    </div>

                    <!-- 1.2 O'rta Bugungi Ob-havo Asosiy Ko'rsatkichlari -->
                    <div class="lg:col-span-4 bg-white rounded-2xl border border-[#DCEAD9] p-4 flex flex-col justify-between shadow-2xs space-y-3">
                        <div class="flex items-start justify-between gap-2">
                            <div class="flex items-center gap-1.5 text-xs">
                                <i class="fa-solid fa-location-dot text-[#16803C] text-sm"></i>
                                <div>
                                    <span class="block text-[10px] font-semibold text-slate-400">Sizning hududingiz:</span>
                                    <select onchange="window.BogbonWeatherService.setRegionAndDistrict(this.value)"
                                            class="font-black text-slate-900 bg-transparent outline-none cursor-pointer text-xs">
                                        ${regOpts}
                                    </select>
                                    <span class="block text-[10px] font-bold text-[#16803C]">${w.district}</span>
                                </div>
                            </div>

                            <button type="button" onclick="window.BogbonWeatherService.detectGPSLocation()"
                                    class="px-2.5 py-1 rounded-full bg-[#F4F9F4] hover:bg-[#E8F5E9] border border-[#DCEAD9] text-[10px] font-extrabold text-slate-700 inline-flex items-center gap-1 shrink-0 transition">
                                <i class="fa-solid fa-crosshairs text-[#16803C]"></i>
                                <span>Joylashuvni o‘zgartirish</span>
                            </button>
                        </div>

                        <div class="flex items-center justify-between gap-3 py-1">
                            <div class="flex items-center gap-3">
                                <i class="fa-solid ${w.current.icon} text-4xl"></i>
                                <div>
                                    <div class="text-3xl font-black text-slate-900 leading-none">${w.current.temp > 0 ? '+' : ''}${w.current.temp}°C</div>
                                    <div class="text-xs font-bold text-slate-500 mt-1">${w.current.condText}</div>
                                </div>
                            </div>

                            <div class="text-right text-xs border-l border-slate-100 pl-3 space-y-0.5 font-bold">
                                <div class="text-slate-700">Yuqori: <span class="text-slate-900 font-black">+${w.current.tMax}°</span></div>
                                <div class="text-slate-500">Past: <span class="text-slate-800 font-black">${w.current.tMin > 0 ? '+' : ''}${w.current.tMin}°</span></div>
                            </div>
                        </div>

                        <div class="grid grid-cols-5 gap-1 pt-2.5 border-t border-slate-100 text-center">
                            <div>
                                <i class="fa-solid fa-droplet text-sky-500 text-xs"></i>
                                <span class="block text-[9px] text-slate-400 font-bold mt-0.5">Namlik</span>
                                <span class="text-[11px] font-black text-slate-800">${w.current.humidity}%</span>
                            </div>
                            <div>
                                <i class="fa-solid fa-wind text-teal-600 text-xs"></i>
                                <span class="block text-[9px] text-slate-400 font-bold mt-0.5">Shamol</span>
                                <span class="text-[11px] font-black text-slate-800">${w.current.windSpeed} km/s</span>
                            </div>
                            <div>
                                <i class="fa-solid fa-cloud-rain text-sky-500 text-xs"></i>
                                <span class="block text-[9px] text-slate-400 font-bold mt-0.5">Yog‘in</span>
                                <span class="text-[11px] font-black text-slate-800">${w.current.precipMm} mm</span>
                            </div>
                            <div>
                                <i class="fa-solid fa-sun text-amber-400 text-xs"></i>
                                <span class="block text-[9px] text-slate-400 font-bold mt-0.5">Quyosh</span>
                                <span class="text-[11px] font-black text-slate-800">${w.current.sunrise}</span>
                            </div>
                            <div>
                                <i class="fa-solid fa-cloud-sun text-orange-400 text-xs"></i>
                                <span class="block text-[9px] text-slate-400 font-bold mt-0.5">Botish</span>
                                <span class="text-[11px] font-black text-slate-800">${w.current.sunset}</span>
                            </div>
                        </div>
                    </div>

                    <!-- 1.3 O'ng Zumrad "Bugungi tavsiya" Kartasi -->
                    <div class="lg:col-span-3 relative rounded-2xl overflow-hidden min-h-[215px] p-4 text-white flex flex-col justify-between shadow-md"
                         style="background: linear-gradient(155deg, #16803C 0%, #0C5728 60%, #063819 100%);">
                        <img src="${PHOTOS.sproutCard}" alt="Bugungi tavsiya" class="absolute right-0 bottom-0 w-36 h-36 object-cover opacity-45 rounded-tl-3xl pointer-events-none">

                        <div class="relative z-10 space-y-2">
                            <div class="flex items-center gap-2">
                                <span class="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-xs">
                                    <i class="fa-solid fa-shield-halved"></i>
                                </span>
                                <h3 class="text-sm font-black">Bugungi tavsiya</h3>
                            </div>
                            <p class="text-xs text-emerald-50 font-semibold leading-relaxed max-w-[180px]">
                                Tuproq namligini tekshiring va kerak bo‘lsa sug‘oring.
                            </p>
                        </div>

                        <div class="relative z-10">
                            <button type="button" onclick="window.openAgroWorkspaceModal('catalog')"
                                    class="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition">
                                <span>Batafsil</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 2-QATOR: CHAPDA 10 KUNLIK OB-HAVO + KALENDAR, MARKAZDA REJALASHTIRILGAN ISHLAR, O'NGDA MUHIM OGOHLANTIRISHLAR -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <!-- 2.1 Chap Ustun (4 col): 10 kunlik ob-havo + Oylik Agro-kalendar -->
                    <div class="lg:col-span-4 space-y-4 flex flex-col justify-between">
                        <!-- 10 kunlik ob-havo -->
                        <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-3 shadow-2xs">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-center gap-2">
                                    <span class="w-6 h-6 rounded-lg bg-[#E8F5E9] text-[#16803C] flex items-center justify-center text-xs">
                                        <i class="fa-solid fa-calendar-day"></i>
                                    </span>
                                    <h4 class="text-xs sm:text-sm font-black text-slate-900">10 kunlik ob-havo</h4>
                                </div>
                                <button type="button" onclick="window.open10DayAgroAdviceModal()" class="text-[11px] font-extrabold text-[#16803C] hover:underline">
                                    Batafsil prognoz →
                                </button>
                            </div>

                            <div class="flex items-stretch gap-1.5 overflow-x-auto pb-1 custom-scroll">
                                ${forecastStripHtml}
                            </div>
                        </div>

                        <!-- Oylik Agro-kalendar -->
                        <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-3 shadow-2xs flex-1">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-center gap-2">
                                    <i class="fa-solid fa-leaf text-[#16803C]"></i>
                                    <h4 class="text-xs sm:text-sm font-black text-slate-900">Agro-kalendar</h4>
                                </div>

                                <div class="flex items-center gap-1">
                                    <span class="px-2.5 py-1 rounded-full bg-[#16803C] text-white text-[11px] font-extrabold">
                                        ${MONTHS_UZ[calState.viewMonth]} ${calState.viewYear}
                                    </span>
                                    <button type="button" onclick="window.shiftAgroCalendarMonth(1)" class="w-6 h-6 rounded-full hover:bg-slate-100 text-slate-600 text-[10px]">
                                        <i class="fa-solid fa-chevron-right"></i>
                                    </button>
                                </div>
                            </div>

                            <div class="grid grid-cols-7 gap-1">${calCellsHtml}</div>

                            <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500">
                                <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#16803C]"></span>Bajarilgan</span>
                                <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-400"></span>Muddati yaqin</span>
                                <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-500"></span>Kutilmoqda</span>
                            </div>
                        </div>
                    </div>

                    <!-- 2.2 Markaziy Ustun (5 col): Rejalashtirilgan ishlar -->
                    <div class="lg:col-span-5 bg-white rounded-2xl border border-[#DCEAD9] p-4 flex flex-col justify-between shadow-2xs space-y-3">
                        <div class="space-y-3">
                            <div class="flex items-center justify-between gap-2 pb-1">
                                <div class="flex items-center gap-2">
                                    <span class="w-6 h-6 rounded-lg bg-[#16803C] text-white flex items-center justify-center text-xs">
                                        <i class="fa-solid fa-check"></i>
                                    </span>
                                    <h4 class="text-sm sm:text-base font-black text-slate-900">Rejalashtirilgan ishlar</h4>
                                </div>
                                <button type="button" onclick="window.openCustomEventModal()"
                                        class="px-3 py-1 rounded-full bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white border border-[#C8E6C9] text-[11px] font-extrabold transition">
                                    Yangi ish qo‘shish +
                                </button>
                            </div>

                            <div class="divide-y divide-slate-100">
                                ${plannedRows.map(r => `
                                    <div class="py-2.5 flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-2.5 min-w-0">
                                            <span class="w-2.5 h-2.5 rounded-full ${r.dotColor} shrink-0"></span>
                                            <div class="w-16 shrink-0 leading-tight">
                                                <div class="text-[11px] font-extrabold text-slate-800">${r.dateTxt}</div>
                                                <div class="text-[10px] text-slate-400 font-semibold">${r.weekTxt}</div>
                                            </div>
                                            <img src="${r.img}" alt="${r.title}" class="w-12 h-9 rounded-lg object-cover shrink-0">
                                            <div class="min-w-0">
                                                <div class="text-xs font-extrabold text-slate-900 truncate">${r.title}</div>
                                                <div class="text-[10px] text-slate-500 truncate">${r.sub}</div>
                                            </div>
                                        </div>

                                        <button type="button" onclick="${r.onClick}"
                                                class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold shrink-0 transition ${r.btnCls}">
                                            ${r.btnText}
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <button type="button" onclick="window.openAgroWorkspaceModal('my_fields')"
                                class="w-full py-2.5 px-4 rounded-xl bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white text-xs font-extrabold flex items-center justify-center gap-2 transition">
                            <i class="fa-solid fa-leaf"></i>
                            <span>Barcha ishlar va tavsiyalarni ko‘rish</span>
                            <i class="fa-solid fa-arrow-right text-[11px]"></i>
                        </button>
                    </div>

                    <!-- 2.3 O'ng Ustun (3 col): Muhim ogohlantirishlar + Pastki traktor kartasi -->
                    <div class="lg:col-span-3 flex flex-col justify-between gap-4">
                        <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-3 shadow-2xs flex-1">
                            <div class="flex items-center justify-between gap-2 pb-1">
                                <div class="flex items-center gap-2">
                                    <span class="w-5 h-5 rounded-md bg-amber-100 text-amber-600 flex items-center justify-center text-[11px]">
                                        <i class="fa-solid fa-triangle-exclamation"></i>
                                    </span>
                                    <h4 class="text-xs sm:text-sm font-black text-slate-900">Muhim ogohlantirishlar</h4>
                                </div>
                                <button type="button" onclick="window.openAgroWorkspaceModal('alerts')" class="text-[11px] font-extrabold text-amber-600 hover:underline">
                                    Barchasi →
                                </button>
                            </div>

                            <div class="divide-y divide-slate-100">
                                ${alerts.map(a => `
                                    <div class="py-3 flex items-start gap-2.5">
                                        <div class="w-8 h-8 rounded-xl ${a.bg} flex items-center justify-center text-base shrink-0 mt-0.5">
                                            <i class="fa-solid ${a.icon}"></i>
                                        </div>
                                        <div class="space-y-0.5">
                                            <div class="text-xs font-black text-slate-900">${a.title}</div>
                                            <p class="text-[11px] text-slate-500 leading-snug">${a.desc}</p>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <!-- O'ng pastki traktorli "Sizning hosilingiz biz uchun muhim!" kartasi -->
                        <div class="relative rounded-2xl overflow-hidden min-h-[135px] p-4 flex flex-col justify-between shadow-md">
                            <img src="${PHOTOS.footerTractor}" alt="Traktor dalada" class="absolute inset-0 w-full h-full object-cover object-center">
                            <div class="absolute inset-0 bg-gradient-to-r from-[#F4F9F2]/95 via-[#F4F9F2]/75 to-transparent"></div>

                            <div class="relative z-10 max-w-[155px]">
                                <h4 class="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                                    Sizning hosilingiz biz uchun muhim!
                                </h4>
                            </div>

                            <div class="relative z-10">
                                <button type="button" onclick="if(typeof window.switchMainView==='function') window.switchMainView('fertilizers');"
                                        class="px-3.5 py-1.5 rounded-full bg-[#16803C] hover:bg-[#116530] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-sm transition">
                                    <span>Agromarket</span>
                                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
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

    // =========================================================================
    // BOSHQARUV FUNKSIYALARI
    // =========================================================================
    window.switchAgroWorkspaceTab = function (tab) { calState.drawerTab = tab; renderAgroWorkspaceModal(); };
    window.setAgroCalendarGroup = function (g) { calState.selectedGroup = g; renderAgroWorkspaceModal(); };
    window.searchAgroCalendarCrop = function (q) { calState.cropSearch = q; renderAgroWorkspaceModal(); };
    window.selectGeneralCalendarCrop = function (id) { calState.selectedCropId = id; renderAgroWorkspaceModal(); };
    window.selectActiveFarmerField = function (id) { calState.activeFieldId = id; renderAgroWorkspaceModal(); };

    window.deleteFarmerField = function (id) {
        calState.fields = calState.fields.filter(f => f.id !== id);
        calState.activeFieldId = calState.fields[0]?.id || null;
        saveCalendarStorage();
        rerenderBothViews();
    };

    window.shiftAgroCalendarMonth = function (delta) {
        let m = calState.viewMonth + delta, y = calState.viewYear;
        if (m < 0) { m = 11; y--; }
        if (m > 11) { m = 0; y++; }
        calState.viewMonth = m;
        calState.viewYear = y;
        renderAgroCalendarSection();
    };

    window.selectAgroCalendarDate = function (isoStr, day) {
        calState.selectedDateStr = isoStr;
        calState.selectedDayNum = day;
        renderAgroCalendarSection();
    };

    window.selectForecastDay = function (isoStr) {
        const d = new Date(isoStr + 'T00:00:00');
        calState.selectedDateStr = isoStr;
        calState.viewYear = d.getFullYear();
        calState.viewMonth = d.getMonth();
        calState.selectedDayNum = d.getDate();
        renderAgroCalendarSection();
    };

    window.toggleAgroTaskDone = function (id) {
        const idx = calState.doneTaskIds.indexOf(id);
        if (idx >= 0) calState.doneTaskIds.splice(idx, 1);
        else calState.doneTaskIds.push(id);
        saveCalendarStorage();
        rerenderBothViews();
    };

    window.saveFarmerQuickNote = function (e) {
        e.preventDefault();
        const inp = document.getElementById('farmerQuickNoteInp');
        if (!inp || !inp.value.trim()) return;
        calState.notes.unshift({ id: 'nt_' + Date.now(), date: calState.selectedDateStr, text: inp.value.trim() });
        inp.value = '';
        saveCalendarStorage();
        renderAgroWorkspaceModal();
    };

    window.deleteFarmerQuickNote = function (id) {
        calState.notes = calState.notes.filter(n => n.id !== id);
        saveCalendarStorage();
        renderAgroWorkspaceModal();
    };

    window.enableAgroBrowserNotifications = async function () {
        if (!('Notification' in window)) return;
        const p = await Notification.requestPermission();
        if (p === 'granted') {
            calState.notifyPrefs.browserEnabled = true;
            saveCalendarStorage();
            renderAgroWorkspaceModal();
            window.sendTestAgroNotification();
        }
    };

    window.sendTestAgroNotification = function () {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`🌱 Bog‘bon Agro-Kalendar (${WeatherService.state.district})`, {
                body: `${WeatherService.state.current.temp}°C, ${WeatherService.state.current.condText}`
            });
        }
        if (typeof window.showToast === 'function') window.showToast("Bildirishnoma yuborildi!");
    };

    window.navigateFromAgroTask = function (actionType) {
        const modal = document.getElementById('bogbonAgroWorkspaceModal');
        if (modal) modal.classList.add('hidden');
        if (actionType === 'fert' && typeof window.openCalculatorSection === 'function') window.openCalculatorSection();
        else if (actionType === 'irr' && typeof window.openCalcModal === 'function') window.openCalcModal();
        else if (typeof window.switchMainView === 'function') {
            const map = { seeds: 'seeds', chem: 'chem', goods: 'agrogoods', fert: 'fertilizers', irr: 'irrigation' };
            window.switchMainView(map[actionType] || 'fertilizers');
        }
    };

    window.changeBogbonWeatherRegion = function (regionName) {
        WeatherService.setRegionAndDistrict(regionName);
    };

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
