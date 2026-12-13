// =========================================================================
// BOG'BON AGROMARKET — 1-GA-1 MAKET DIZAYNI VA AQLLI AGRO-KALENDAR
// (js/agro-calendar.js) — 46 ta ekin + Dinamik dala jadvali + Bildirishnomalar
// =========================================================================
(function () {
    const FIELDS_STORAGE_KEY = 'bogbon_farmer_fields_v4';
    const DONE_TASKS_STORAGE_KEY = 'bogbon_done_tasks_v4';
    const NOTIFY_PREFS_KEY = 'bogbon_notify_prefs_v2';

    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

    // -------------------------------------------------------------------------
    // 1. MAKETDAGI 1-GA-1 RANG-BARANG ILLUSTRATIV SVG IKONKALAR (2-RASM)
    // -------------------------------------------------------------------------
    const SVG_ICONS = {
        bulb: `<svg viewBox="0 0 36 36" class="w-7 h-7 shrink-0" fill="none">
            <path d="M18 3V6M7.5 7.5L9.6 9.6M28.5 7.5L26.4 9.6M4 18H7M29 18H32" stroke="#2E7D32" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M12 18C12 14.686 14.686 12 18 12C21.314 12 24 14.686 24 18C24 20.2 22.8 22.1 21 23.1V25.5H15V23.1C13.2 22.1 12 20.2 12 18Z" fill="#FDE047" stroke="#2E7D32" stroke-width="2"/>
            <rect x="15" y="26.5" width="6" height="2.5" rx="1" fill="#2E7D32"/>
            <path d="M16 30.5H20" stroke="#2E7D32" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,

        rainCloud: `<svg viewBox="0 0 40 36" class="w-8 h-8 shrink-0" fill="none">
            <path d="M11 24H29C32.866 24 36 20.866 36 17C36 13.38 33.25 10.4 29.72 10.04C28.44 6.52 25.07 4 21.1 4C16.18 4 12.16 7.86 11.92 12.72C8.6 13.36 6 16.28 6 19.8C6 22.12 8.24 24 11 24Z" fill="url(#cloudGrad)"/>
            <path d="M13 27L11.5 31M19 27L17.5 32M25 27L23.5 31M30 27L28.5 30.5" stroke="#2196F3" stroke-width="2.3" stroke-linecap="round"/>
            <defs>
                <linearGradient id="cloudGrad" x1="6" y1="4" x2="36" y2="24" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#64B5F6"/>
                    <stop offset="1" stop-color="#1E88E5"/>
                </linearGradient>
            </defs>
        </svg>`,

        thermometer: `<svg viewBox="0 0 36 36" class="w-8 h-8 shrink-0" fill="none">
            <path d="M18 4C15.79 4 14 5.79 14 8V20.54C12.19 21.81 11 23.91 11 26.3C11 30.17 14.13 33.3 18 33.3C21.87 33.3 25 30.17 25 26.3C25 23.91 23.81 21.81 22 20.54V8C22 5.79 20.21 4 18 4Z" fill="#FFF3E0" stroke="#F57C00" stroke-width="2.2"/>
            <circle cx="18" cy="26.3" r="3.6" fill="#F57C00"/>
            <path d="M18 14V24" stroke="#F57C00" stroke-width="2.8" stroke-linecap="round"/>
            <path d="M26 10H29M26 14H28.5M26 18H29" stroke="#F57C00" stroke-width="2" stroke-linecap="round"/>
        </svg>`,

        sproutLeaf: `<svg viewBox="0 0 36 36" class="w-8 h-8 shrink-0" fill="none">
            <path d="M18 31V15" stroke="#2E7D32" stroke-width="2.3" stroke-linecap="round"/>
            <path d="M18 18C18 11.5 23.5 7 30 7C30 13.5 25.5 18 18 18Z" fill="#4CAF50" stroke="#2E7D32" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M18 22C18 16.5 13 12.5 7 12.5C7 18.5 11.5 22 18 22Z" fill="#66BB6A" stroke="#2E7D32" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M18 26C18 22 22 19 27 19C27 23.5 23.5 26 18 26Z" fill="#43A047" stroke="#2E7D32" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>`,

        stageLeafBadge: `<span class="w-6 h-6 rounded-full bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="currentColor">
                <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"/>
            </svg>
        </span>`
    };

    // -------------------------------------------------------------------------
    // 2. BARCHA EKINLAR UCHUN ANIQLANGAN VA ISHONCHLI FOTOSURATLAR
    // -------------------------------------------------------------------------
    const CROP_PHOTOS = {
        wheatSpikes: "https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=800",
        cotton: "https://images.pexels.com/photos/6129010/pexels-photo-6129010.jpeg?auto=compress&cs=tinysrgb&w=800",
        tomato: "https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg?auto=compress&cs=tinysrgb&w=800",
        cucumber: "https://images.pexels.com/photos/2329440/pexels-photo-2329440.jpeg?auto=compress&cs=tinysrgb&w=800",
        greenhouse: "https://images.pexels.com/photos/2886937/pexels-photo-2886937.jpeg?auto=compress&cs=tinysrgb&w=800",
        orchard: "https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg?auto=compress&cs=tinysrgb&w=800",
        vegetable: "https://images.pexels.com/photos/1458694/pexels-photo-1458694.jpeg?auto=compress&cs=tinysrgb&w=800",
        melon: "https://images.pexels.com/photos/1313267/pexels-photo-1313267.jpeg?auto=compress&cs=tinysrgb&w=800",
        heroFarmer: "https://images.pexels.com/photos/2252584/pexels-photo-2252584.jpeg?auto=compress&cs=tinysrgb&w=1600",
        footerTractor: "https://images.pexels.com/photos/2933243/pexels-photo-2933243.jpeg?auto=compress&cs=tinysrgb&w=1600"
    };

    // -------------------------------------------------------------------------
    // 3. O'G'IT KALKULYATORIDAGI BARCHA 46 TA EKIN (OCHIQ DALA VA ISSIQXONA)
    // -------------------------------------------------------------------------
    const ALL_46_CROPS = [
        // DON VA DUKKAKLI EKINLAR
        { id: "kuzgi_bugdoy", name: "Kuzgi bug‘doy", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N180 P90 K60", cycleDays: 245, varieties: "Yumshoq bug‘doy, Timiryazevka 150, Yelanchik, Alekseyvich, Graf" },
        { id: "bahorgi_bugdoy", name: "Bahorgi bug‘doy", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N140 P80 K50", cycleDays: 115, varieties: "Sanzar-4, Hazrati Bashir" },
        { id: "arpa", name: "Arpa (kuzgi / bahorgi)", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N120 P70 K45", cycleDays: 210, varieties: "Lalmikor, Qizilqo‘rg‘on" },
        { id: "makkajo_don", name: "Makkajo‘xori (don uchun)", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N200 P100 K80", cycleDays: 125, varieties: "O‘zbekiston-306, Qorasuv-350" },
        { id: "makkajo_silos", name: "Makkajo‘xori (silos uchun)", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N220 P100 K90", cycleDays: 105, varieties: "Vatan, Perejaslavskiy" },
        { id: "sholi", name: "Sholi", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N180 P90 K90", cycleDays: 120, varieties: "Avangard, Lazurniy, Iskandar" },
        { id: "mosh", name: "Mosh (takroriy va asosiy)", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N40 P70 K50", cycleDays: 75, varieties: "Durdona, Marjon, Zilola" },
        { id: "loviya", name: "Loviya", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N45 P75 K55", cycleDays: 85, varieties: "Ravot, Mahalliy oq" },
        { id: "noxat", name: "No‘xat", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N35 P65 K45", cycleDays: 95, varieties: "Yulduz, Umid" },
        { id: "soya", name: "Soya", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N60 P90 K60", cycleDays: 115, varieties: "Do‘stlik, Orzu, Nafis" },

        // TEXNIK VA MOYLI EKINLAR
        { id: "goza", name: "G‘o‘za (Paxta)", group: "texnik", env: "Ochiq dala", img: CROP_PHOTOS.cotton, npk: "N200 P140 K100", cycleDays: 145, varieties: "S-6524, Buxoro-102, Andijon-36, Porloq-4" },
        { id: "kungaboqar", name: "Kungaboqar", group: "texnik", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N100 P80 K80", cycleDays: 110, varieties: "Jahongir, Rodnik" },
        { id: "qand_lavlagi", name: "Qand lavlagi", group: "texnik", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N180 P120 K140", cycleDays: 150, varieties: "Bordo, Yaltushkovskaya" },
        { id: "tamaki", name: "Tamaki", group: "texnik", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N110 P90 K120", cycleDays: 130, varieties: "Dyubek, Izmir" },
        { id: "raps", name: "Raps (moyli)", group: "texnik", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N150 P80 K70", cycleDays: 220, varieties: "Neman, Loris" },
        { id: "kunjut", name: "Kunjut", group: "texnik", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N70 P60 K50", cycleDays: 100, varieties: "Toshkent-122, Qora-shahzoda" },

        // OCHIQ DALA SABZAVOTLARI
        { id: "kartoshka", name: "Kartoshka", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N160 P120 K180", cycleDays: 95, varieties: "Gala, Arizona, Pikasso, Sante" },
        { id: "pomidor_dala", name: "Pomidor (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.tomato, npk: "N180 P120 K200", cycleDays: 105, varieties: "Bobkat F1, Volgogradskiy, Rio Grande" },
        { id: "bodring_dala", name: "Bodring (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.cucumber, npk: "N140 P100 K160", cycleDays: 75, varieties: "O‘zbekiston-740, Orzu F1" },
        { id: "piyoz", name: "Piyoz (bosh piyoz)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N180 P120 K140", cycleDays: 130, varieties: "Istiqbol, Banko, Manas F1" },
        { id: "sabzi", name: "Sabzi", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N140 P100 K150", cycleDays: 100, varieties: "Mirzoyi sariq, Mirzoyi qizil, Shantane" },
        { id: "karam", name: "Karam (oq bosh)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N200 P120 K180", cycleDays: 110, varieties: "Saratoni, Toshkent-10, Aggressor F1" },
        { id: "gulkaram", name: "Gulkaram va Brokkoli", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N180 P110 K160", cycleDays: 85, varieties: "Snoubol, Parthenon F1" },
        { id: "baqlajon", name: "Baqlajon", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N170 P110 K180", cycleDays: 110, varieties: "Almaz, Qora shahzoda, Epic F1" },
        { id: "qalampir_shirin", name: "Shirin qalampir (bolgarskiy)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N160 P110 K180", cycleDays: 105, varieties: "Zarya, Kalifornia Wonder, Vedrana F1" },
        { id: "qalampir_achchiq", name: "Achchiq qalampir", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N140 P90 K150", cycleDays: 100, varieties: "Marg‘ilon-330, Uchqun" },
        { id: "sarimsoq", name: "Sarimsoqpiyoz (chesnok)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N140 P100 K120", cycleDays: 210, varieties: "Janubiy binafsha, Mayskiy" },
        { id: "osh_lavlagi", name: "Osh lavlagi (qizil)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N130 P90 K150", cycleDays: 95, varieties: "Bordo-237, Pablo F1" },
        { id: "turp_sholgom", name: "Turp va Sholg‘om", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N100 P70 K110", cycleDays: 70, varieties: "Marg‘ilon turpi, Namangan sholg‘omi" },
        { id: "kokatlar_dala", name: "Ko‘katlar (ukrop, kashnich, ismaloq)", group: "sabzavot", env: "Ochiq dala", img: CROP_PHOTOS.vegetable, npk: "N90 P50 K70", cycleDays: 45, varieties: "Orom, Uzbekskiy-243" },

        // ISSIQXONA EKINLARI
        { id: "pomidor_issiqxona", name: "Pomidor (issiqxona)", group: "issiqxona", env: "Issiqxona", img: CROP_PHOTOS.greenhouse, npk: "N280 P150 K360", cycleDays: 160, varieties: "Pink Paradise F1, Alamina F1, Torry F1" },
        { id: "bodring_issiqxona", name: "Bodring (issiqxona)", group: "issiqxona", env: "Issiqxona", img: CROP_PHOTOS.greenhouse, npk: "N240 P130 K300", cycleDays: 120, varieties: "Multistar F1, Kuraj F1, Merenga F1" },
        { id: "qulupnay_issiqxona", name: "Qulupnay (issiqxona / ochiq dala)", group: "issiqxona", env: "Issiqxona", img: CROP_PHOTOS.greenhouse, npk: "N140 P90 K180", cycleDays: 110, varieties: "Albion, San Andreas, Murano, Kabrillo" },
        { id: "qalampir_issiqxona", name: "Shirin qalampir (issiqxona)", group: "issiqxona", env: "Issiqxona", img: CROP_PHOTOS.greenhouse, npk: "N220 P130 K280", cycleDays: 150, varieties: "Magno F1, Ferrari F1" },
        { id: "salat_issiqxona", name: "Salat bargi va ko‘katlar (issiqxona)", group: "issiqxona", env: "Issiqxona", img: CROP_PHOTOS.greenhouse, npk: "N110 P60 K120", cycleDays: 40, varieties: "Lollo Bionda, Aysberg" },

        // POLIZ EKINLARI
        { id: "qovun", name: "Qovun", group: "poliz", env: "Ochiq dala", img: CROP_PHOTOS.melon, npk: "N110 P90 K120", cycleDays: 90, varieties: "Obi novvot, Bo‘rikalla, Ko‘kcha, Amiri" },
        { id: "tarvuz", name: "Tarvuz", group: "poliz", env: "Ochiq dala", img: CROP_PHOTOS.melon, npk: "N120 P90 K130", cycleDays: 85, varieties: "Krimson Svit, Chillaki, Dolbi F1" },
        { id: "qovoq", name: "Qovoq (oshqovoq)", group: "poliz", env: "Ochiq dala", img: CROP_PHOTOS.melon, npk: "N100 P80 K110", cycleDays: 110, varieties: "Ispanskiy-73, Palov kadu" },

        // MEVALI BOG'LAR VA UZUMZORLAR
        { id: "olxori", name: "Olxo‘ri (Vengerka domashnaya)", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N150 P90 K160", cycleDays: 165, varieties: "Vengerka domashnaya, Stenli, Ispolinskaya" },
        { id: "olma", name: "Olma (intensiv va an’anaviy)", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N160 P90 K180", cycleDays: 180, varieties: "Golden Delishes, Semerenko, Fuji, Gala" },
        { id: "nok", name: "Nok", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N140 P85 K150", cycleDays: 175, varieties: "Lesnaya krasavitsa, Konferens" },
        { id: "gilos", name: "Gilos va Olcha", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N140 P80 K150", cycleDays: 110, varieties: "Valovye serdtse, Bahor, Revershon" },
        { id: "shaftoli_orik", name: "Shaftoli va O‘rik", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N150 P85 K160", cycleDays: 135, varieties: "Subxoni, Arzami, Elberta, Nektarin" },
        { id: "uzum", name: "Uzum (tokzor)", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N140 P100 K180", cycleDays: 160, varieties: "Kishmish qora, Husayni, Toyfi, Rizamat" },
        { id: "yongoq_bodom", name: "Yong‘oq va Bodom", group: "bog", env: "Bog‘", img: CROP_PHOTOS.orchard, npk: "N160 P100 K140", cycleDays: 180, varieties: "Chandler, Ideal, Bo‘stonliq" },

        // OZUQA EKINLARI
        { id: "beda", name: "Beda (ko‘p yillik ozuqa)", group: "don", env: "Ochiq dala", img: CROP_PHOTOS.wheatSpikes, npk: "N40 P120 K100", cycleDays: 180, varieties: "Toshkent-1, Xiva, Boygul" }
    ];

    // Ekilgan sanaga qarab aniq sana oralig'ini hisoblash
    function formatRangeUz(baseDateStr, startOffset, endOffset) {
        const d1 = addDaysToDate(baseDateStr, startOffset);
        const d2 = addDaysToDate(baseDateStr, endOffset);
        if (startOffset === endOffset) {
            return `${d1.getDate()}-${MONTHS_SHORT[d1.getMonth()]}`;
        }
        if (d1.getMonth() === d2.getMonth()) {
            return `${d1.getDate()}–${d2.getDate()} ${MONTHS_SHORT[d1.getMonth()]}`;
        }
        return `${MONTHS_UZ[d1.getMonth()]}–${MONTHS_UZ[d2.getMonth()]}`;
    }

    function buildCropStages(crop) {
        const d = crop.cycleDays || 120;
        if (crop.id === "kuzgi_bugdoy") {
            return [
                { startOffset: 0,   endOffset: 15,  phase: "Ekish davri", task: "Yer tayyorlash va urug‘ ekish", condition: "Tuproq namligi 65–70%, Ammofos 150–200 kg/ga bilan", product: "Ammofos + Urug‘lik", actionType: "fert" },
                { startOffset: 16,  endOffset: 28,  phase: "Nihollash", task: "Nihollar holatini tekshirish", condition: "Unib chiqish zichligi va qatqaloqni nazorat qilish", product: "Aminomass / Izabion", actionType: "chem" },
                { startOffset: 35,  endOffset: 105, phase: "Qishki parvarish", task: "Dalani nazorat qilish", condition: "Sovuq kunlarda ildiz holati va namlikni kuzatish", product: "Kaliyli zaxira o‘g‘it", actionType: "fert" },
                { startOffset: 120, endOffset: 145, phase: "Bahorgi uyg‘onish", task: "O‘simlik holatini baholash", condition: "1-azotli oziqlantirish (Ammiakli selitra 150–200 kg/ga)", product: "Ammiakli selitra", actionType: "fert" },
                { startOffset: 146, endOffset: 175, phase: "Tuplanish", task: "Oziqlantirish va sug‘orish", condition: "Begona o‘tlarga qarshi gerbitsid va 2-azotli o‘g‘itlash", product: "Karbamid + Gerbitsid", actionType: "chem" },
                { startOffset: 185, endOffset: 210, phase: "Boshoqlash", task: "Kasalliklarni kuzatish", condition: "Sariq zang va un shudringga qarshi fungitsid + bargdan oziq", product: "Fungitsid + Mikroo‘g‘it", actionType: "chem" },
                { startOffset: 225, endOffset: 245, phase: "Pishish", task: "Hosil yig‘imiga tayyorgarlik", condition: "Don namligi 14% ga tushganda kombayn o‘rimini boshlash", product: "Qoplar va Q/X jihozlari", actionType: "goods" }
            ];
        }

        if (crop.group === "issiqxona") {
            return [
                { startOffset: -7,  endOffset: -1,  phase: "Issiqxona tayyorlash", task: "Tuproqni zararsizlantirish va asosiy o‘g‘it", condition: "Tuproq harorati +16...+18°C, tomchilatib sug‘orish tekshiruvi", product: "Bioammofos + Trikhodermin", actionType: "fert" },
                { startOffset: 0,   endOffset: 5,   phase: "Ko‘chat ekish", task: "Ko‘chatlarni ekish va ildiz oldirish", condition: "Kunduzi +23°C, kechasi +15°C dan past bo‘lmasin", product: "Izabion + Fosforli start", actionType: "fert" },
                { startOffset: Math.round(d * 0.15), endOffset: Math.round(d * 0.28), phase: "Vegetativ o‘sish", task: "Ipga bog‘lash va Kalsiy-Azot berish", condition: "Uchki chirish oldini olish uchun Kalsiy nitrat fertigatsiyasi", product: "Kalsiy nitrat + Magniy", actionType: "fert" },
                { startOffset: Math.round(d * 0.30), endOffset: Math.round(d * 0.48), phase: "Gullash", task: "Bor purkash va oqqanot/trips nazorati", condition: "Issiqxona namligi 65–75% atrofida ushlansin", product: "Bor xelat + Insektitsid", actionType: "chem" },
                { startOffset: Math.round(d * 0.50), endOffset: Math.round(d * 0.78), phase: "Meva quyilish", task: "Kaliyga boy o‘g‘itlash va sug‘orish", condition: "Meva ta’mi va rangi uchun Monokaliy fosfat / Kaliy sulfat", product: "Kaliy sulfat", actionType: "irr" },
                { startOffset: Math.round(d * 0.80), endOffset: d, phase: "Faol hosil terimi", task: "Muntazam terim va shamollatish", condition: "Ertalabki salqin soatlarda terim", product: "Biostimulyatorlar", actionType: "goods" }
            ];
        }

        if (crop.group === "bog") {
            return [
                { startOffset: 0,   endOffset: 15,  phase: "Kurtak bo‘rtishi", task: "Shakl berish va 1-profilaktik purkash", condition: "Kurtak ochilishidan oldin +5°C dan yuqori kunda", product: "Mis kuporosi / Bordo", actionType: "chem" },
                { startOffset: 20,  endOffset: 40,  phase: "G‘unchalash", task: "Monilioz, shira va Bor mikroo‘g‘iti", condition: "Gullash boshlanishidan oldin changlanishni kuchaytirish", product: "Fungitsid + Bor xelat", actionType: "chem" },
                { startOffset: 45,  endOffset: 75,  phase: "Meva tugish", task: "1-fertigatsiya va meva qurtiga qarshi kurash", condition: "Tomchilatib sug‘orish va Azot-Fosfor berish", product: "Ammofos + Karbamid", actionType: "irr" },
                { startOffset: 80,  endOffset: 120, phase: "Meva to‘lishishi", task: "Kaliy va Kalsiy bilan oziqlantirish", condition: "Meva yirikligi, shirinligi va saqlanuvchanligi uchun", product: "Kaliy sulfat + Kalsiy", actionType: "fert" },
                { startOffset: 130, endOffset: d,   phase: "Hosil terimi va kuz", task: "Hosil yig‘imi va kuzgi zaxira o‘g‘it", condition: "Quruq ob-havoda terim va yaxob suvi", product: "Ammofos + Kaliy sulfat", actionType: "goods" }
            ];
        }

        return [
            { startOffset: 0,   endOffset: 10,  phase: "Ekish davri", task: "Yer tayyorlash va urug‘/ko‘chat ekish", condition: "Asosiy fosfor-kaliy o‘g‘itlari bilan ekish", product: "Ammofos + Urug‘lik", actionType: "fert" },
            { startOffset: Math.round(d * 0.12), endOffset: Math.round(d * 0.24), phase: "Nihollash", task: "Nihollar holatini tekshirish va yumshatish", condition: "Bir tekis nihol olish va ildiz tizimini kuchaytirish", product: "Aminomass / Izabion", actionType: "chem" },
            { startOffset: Math.round(d * 0.28), endOffset: Math.round(d * 0.48), phase: "Faol o‘sish", task: "1-kompleks oziqlantirish va kultivatsiya", condition: "Shamol 15 km/s dan past bo‘lgan salqin soatlarda", product: "Karbamid / Selitra", actionType: "fert" },
            { startOffset: Math.round(d * 0.50), endOffset: Math.round(d * 0.72), phase: "Gullash – Hosil tugish", task: "Oziqlantirish va sug‘orish", condition: "Tuproq namligini 70% atrofida saqlash", product: "NPK + Xelat o‘g‘itlar", actionType: "irr" },
            { startOffset: Math.round(d * 0.74), endOffset: Math.round(d * 0.90), phase: "Hosil quyilishi", task: "Kasalliklarni kuzatish va kaliyli oziq", condition: "Hosil sifatini oshirish va kutish muddatiga rioya qilish", product: "Kaliy sulfat", actionType: "fert" },
            { startOffset: Math.round(d * 0.91), endOffset: d, phase: "Pishish", task: "Hosil yig‘imiga tayyorgarlik", condition: "Ochiq va quruq ob-havo kunlarida terim", product: "Qoplar va jihozlar", actionType: "goods" }
        ];
    }

    const CROP_MAP = {};
    ALL_46_CROPS.forEach(c => {
        CROP_MAP[c.id] = { ...c, stages: buildCropStages(c) };
    });

    // -------------------------------------------------------------------------
    // 4. HOLAT (STATE) — BOSHLANISHIDA MENING DALALARIM BO'SH TURADI
    // -------------------------------------------------------------------------
    let calState = {
        activeTab: 'my_fields', // 'my_fields' | 'general' | 'alerts'
        selectedGroup: 'all',
        cropSearch: '',
        selectedCropId: 'kuzgi_bugdoy',
        activeFieldId: null,
        viewYear: new Date().getFullYear(),
        viewMonth: new Date().getMonth(),
        selectedDayNum: new Date().getDate(),
        fields: [], // Boshida bo'sh — dala qo'shilganda barcha parametrlar shunga mos o'zgaradi
        doneTaskIds: [],
        notifyPrefs: {
            browserEnabled: false,
            telegramPhone: '',
            lastNotifiedDate: ''
        }
    };

    function loadCalendarStorage() {
        try {
            const fRaw = localStorage.getItem(FIELDS_STORAGE_KEY);
            if (fRaw) calState.fields = JSON.parse(fRaw) || [];
            if (calState.fields.length > 0) {
                calState.activeFieldId = calState.fields[0].id;
            }
            const dRaw = localStorage.getItem(DONE_TASKS_STORAGE_KEY);
            if (dRaw) calState.doneTaskIds = JSON.parse(dRaw) || [];

            const nRaw = localStorage.getItem(NOTIFY_PREFS_KEY);
            if (nRaw) calState.notifyPrefs = { ...calState.notifyPrefs, ...JSON.parse(nRaw) };
        } catch (_) {}
    }

    function saveCalendarStorage() {
        try {
            localStorage.setItem(FIELDS_STORAGE_KEY, JSON.stringify(calState.fields));
            localStorage.setItem(DONE_TASKS_STORAGE_KEY, JSON.stringify(calState.doneTaskIds));
            localStorage.setItem(NOTIFY_PREFS_KEY, JSON.stringify(calState.notifyPrefs));
        } catch (_) {}
    }

    function addDaysToDate(dateStr, days) {
        const d = new Date(dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return new Date();
        d.setDate(d.getDate() + days);
        return d;
    }

    function formatShortUzDate(dateObj) {
        return `${dateObj.getDate()}-${MONTHS_SHORT[dateObj.getMonth()]}`;
    }

    function formatFullUzDate(dateObj) {
        const dd = String(dateObj.getDate()).padStart(2, '0');
        const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
        return `${dd}.${mm}.${dateObj.getFullYear()}`;
    }

    // Kiritilgan dalalar asosida barcha vazifalar va statistika hisoblanadi
    function buildAllFieldTasks() {
        const tasks = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        calState.fields.forEach(field => {
            const tpl = CROP_MAP[field.cropId] || CROP_MAP.kuzgi_bugdoy;
            tpl.stages.forEach((st, idx) => {
                const taskDate = addDaysToDate(field.plantedDate, st.startOffset);
                taskDate.setHours(0, 0, 0, 0);
                const taskId = `${field.id}_st_${idx}`;
                const isDone = calState.doneTaskIds.includes(taskId);
                const diffDays = Math.round((taskDate - today) / (1000 * 60 * 60 * 24));
                const periodLabel = formatRangeUz(field.plantedDate, st.startOffset, st.endOffset);

                tasks.push({
                    taskId,
                    fieldId: field.id,
                    cropName: tpl.name,
                    area: field.area,
                    variety: field.variety || tpl.varieties.split(',')[0],
                    plantedDate: field.plantedDate,
                    location: `${field.district}, ${field.region}`,
                    cropId: field.cropId,
                    dateObj: taskDate,
                    dateStr: taskDate.toISOString().slice(0, 10),
                    periodLabel,
                    diffDays,
                    phase: st.phase,
                    task: st.task,
                    condition: st.condition,
                    product: st.product,
                    actionType: st.actionType,
                    isDone
                });
            });
        });

        return tasks.sort((a, b) => a.dateObj - b.dateObj);
    }

    // -------------------------------------------------------------------------
    // 5. BILDIRISHNOMA VA TELEGRAM XABAR YUBORISH TIZIMI
    // -------------------------------------------------------------------------
    window.enableAgroBrowserNotifications = async function () {
        if (!('Notification' in window)) {
            if (typeof window.showToast === 'function') window.showToast("Brauzeringiz bildirishnomalarni qo‘llab-quvvatlamaydi");
            return;
        }
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            calState.notifyPrefs.browserEnabled = true;
            saveCalendarStorage();
            renderAgroCalendarSection();
            window.sendTestAgroNotification();
        } else {
            if (typeof window.showToast === 'function') {
                window.showToast("Brauzer sozlamalaridan bildirishnomaga ruxsat bering");
            }
        }
    };

    window.sendTestAgroNotification = function () {
        const weather = window.BOGBON_WEATHER || {};
        const district = weather.districtName || "Jomboy tumani";
        const allTasks = buildAllFieldTasks();
        const nextTask = allTasks.find(t => !t.isDone) || allTasks[0];

        const title = `🌱 Bog‘bon Agro-Kalendar (${district})`;
        const body = nextTask
            ? `${nextTask.cropName} (${nextTask.area} ga): ${nextTask.phase} (${nextTask.periodLabel}) — ${nextTask.task}`
            : `Ekinlaringiz bo‘yicha kunlik agro-bildirishnomalar faollashtirildi!`;

        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, {
                body,
                icon: 'https://cdn-icons-png.flaticon.com/512/628/628283.png'
            });
        }
        if (typeof window.showToast === 'function') {
            window.showToast("Bildirishnoma yuborildi!");
        }
    };

    window.sendAgroScheduleToTelegram = function (e) {
        if (e) e.preventDefault();
        const phoneInp = document.getElementById('agroNotifyPhoneInput');
        const phone = phoneInp ? phoneInp.value.trim() : calState.notifyPrefs.telegramPhone;
        if (!phone) {
            if (typeof window.showToast === 'function') window.showToast("Telefon yoki Telegram username kiriting");
            return;
        }
        calState.notifyPrefs.telegramPhone = phone;
        saveCalendarStorage();

        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0];
        const tpl = CROP_MAP[activeField?.cropId || calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        const baseDate = activeField ? activeField.plantedDate : new Date().toISOString().slice(0, 10);
        const lines = tpl.stages.map((s, i) => `${i + 1}. ${s.phase} (${formatRangeUz(baseDate, s.startOffset, s.endOffset)}): ${s.task}`).join('%0A');
        const text = `🌱 *Bog‘bon Agro-Kalendar Eslatmasi*%0A` +
            `🌾 Ekin: *${tpl.name}* (${activeField ? activeField.area + ' ga' : tpl.env})%0A` +
            `📞 Aloqa: ${encodeURIComponent(phone)}%0A%0A` +
            `📅 *Agrotexnik jadval:*%0A${lines}`;

        window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${text}`, '_blank');
        if (typeof window.showToast === 'function') {
            window.showToast("Agro-kalendar jadvali Telegram’ga yuborishga tayyorlandi!");
        }
    };

    function checkDailyAutoNotification() {
        if (!calState.notifyPrefs.browserEnabled) return;
        if (!('Notification' in window) || Notification.permission !== 'granted') return;

        const todayIso = new Date().toISOString().slice(0, 10);
        if (calState.notifyPrefs.lastNotifiedDate === todayIso) return;

        const dueTasks = buildAllFieldTasks().filter(t => !t.isDone && t.diffDays <= 2);
        if (dueTasks.length > 0) {
            new Notification(`🌱 Bog‘bon Agro-Eslatma (${dueTasks.length} ta ish)`, {
                body: `${dueTasks[0].cropName}: ${dueTasks[0].task} — ${dueTasks[0].condition}`
            });
            calState.notifyPrefs.lastNotifiedDate = todayIso;
            saveCalendarStorage();
        }
    }

    // -------------------------------------------------------------------------
    // 6. ASOSIY UI RENDER (1-GA-1 MAKET DIZAYNI)
    // -------------------------------------------------------------------------
    function mountAgroCalendarSection() {
        if (document.getElementById('bogbon-agro-calendar-section')) return;

        const homeView = document.getElementById('homeStageView');
        const quickCardsSection = document.getElementById('quickCategoryCards')?.closest('section');
        if (!homeView || !quickCardsSection) return;

        const section = document.createElement('section');
        section.id = 'bogbon-agro-calendar-section';
        section.className = 'max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6';
        quickCardsSection.insertAdjacentElement('afterend', section);

        renderAgroCalendarSection();
    }

    function renderAgroCalendarSection() {
        const section = document.getElementById('bogbon-agro-calendar-section');
        if (!section) return;

        const weather = window.BOGBON_WEATHER || {};
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0] || null;
        const regionLabel = activeField?.region || weather.regionName || "Samarqand viloyati";

        const allTasks = buildAllFieldTasks();
        const doneCount = allTasks.filter(t => t.isDone).length;
        const pendingCount = allTasks.length - doneCount;

        // Ob-havo ogohlantirishi (Hero karta ichidagi yashil ogohlantirish)
        const primaryAlert = (weather.alerts && weather.alerts[0]) || {
            title: "Ertaga yomg‘ir kutilmoqda!",
            desc: "Sug‘orish rejasini qayta ko‘rib chiqing."
        };

        // Oylik taqvim kataklari
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        let calendarGridHtml = WEEKDAYS_SHORT.map(d =>
            `<div class="text-center text-[11px] font-bold text-slate-400 py-1">${d}</div>`
        ).join('');
        for (let i = 0; i < startWeekday; i++) calendarGridHtml += `<div></div>`;

        const today = new Date();
        for (let day = 1; day <= daysInMonth; day++) {
            const hasTask = allTasks.some(t =>
                t.dateObj.getFullYear() === calState.viewYear &&
                t.dateObj.getMonth() === calState.viewMonth &&
                t.dateObj.getDate() === day
            );
            const isToday = today.getFullYear() === calState.viewYear && today.getMonth() === calState.viewMonth && today.getDate() === day;
            const isSelected = calState.selectedDayNum === day;

            let cls = "hover:bg-emerald-50 text-slate-700";
            if (isSelected) cls = "bg-[#2E7D32] text-white font-black shadow-sm";
            else if (isToday) cls = "bg-[#FFF3E0] border border-[#F57C00] text-[#E65100] font-black";

            calendarGridHtml += `
                <button type="button" onclick="window.selectAgroCalendarDay(${day})"
                        class="relative h-8 rounded-lg text-xs font-semibold flex flex-col items-center justify-center transition ${cls}">
                    <span>${day}</span>
                    ${hasTask ? `<span class="w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-[#F57C00]'}"></span>` : ''}
                </button>
            `;
        }

        // Viloyatlar selecti
        const regions = window.BOGBON_UZ_REGIONS || { "Samarqand viloyati": {}, "Toshkent viloyati": {} };
        const heroRegionOpts = Object.keys(regions).map(r =>
            `<option value="${r}" ${r === regionLabel ? 'selected' : ''}>${r}</option>`
        ).join('');

        // ---------------------------------------------------------------------
        // MUHIM TAVSIYALAR BLOKI (2-RASMDAGI 1-GA-1 DIZAYN VA SVG IKONKALAR)
        // ---------------------------------------------------------------------
        const importantTipsCardHtml = `
            <div class="bg-[#EFF6EE] rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 flex flex-col justify-between h-full">
                <div class="space-y-1">
                    <div class="flex items-center gap-2.5 pb-3 border-b border-[#DCEAD9]">
                        ${SVG_ICONS.bulb}
                        <h4 class="text-base font-black text-[#1B4D20]">Muhim tavsiyalar</h4>
                    </div>

                    <div class="divide-y divide-[#DCEAD9]">
                        <div class="py-3.5 flex items-center gap-3.5">
                            ${SVG_ICONS.rainCloud}
                            <p class="text-[13px] font-semibold text-slate-800 leading-snug">
                                Yomg‘ir kutilsa, sug‘orishni keyinga qoldiring.
                            </p>
                        </div>

                        <div class="py-3.5 flex items-center gap-3.5">
                            ${SVG_ICONS.thermometer}
                            <p class="text-[13px] font-semibold text-slate-800 leading-snug">
                                Sovuq xavfi bo‘lsa, sezgir ekinlarni himoya qiling.
                            </p>
                        </div>

                        <div class="py-3.5 flex items-center gap-3.5">
                            ${SVG_ICONS.sproutLeaf}
                            <p class="text-[13px] font-semibold text-slate-800 leading-snug">
                                Tuproq namligini nazorat qiling.
                            </p>
                        </div>
                    </div>
                </div>

                <button type="button" onclick="window.open10DayAgroAdviceModal()"
                        class="mt-3 w-full py-2.5 px-4 rounded-full bg-[#F7FBF6] hover:bg-[#2E7D32] text-slate-900 hover:text-white border border-[#CFE2CC] text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-2xs transition">
                    <span>Barcha tavsiyalar</span>
                    <i class="fa-solid fa-arrow-right text-[11px]"></i>
                </button>
            </div>
        `;

        // ---------------------------------------------------------------------
        // ASOSIY TAB KONTENTI
        // ---------------------------------------------------------------------
        let mainBodyHtml = '';

        // TAB 1: MENING DALALARIM (BOSHIDA BO'SH TURADI, DALA QO'SHILGACH JADVAL CHIQADI)
        if (calState.activeTab === 'my_fields') {
            if (calState.fields.length === 0) {
                mainBodyHtml = `
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                        <div class="lg:col-span-9 bg-white rounded-2xl border border-[#DCEAD9] p-7 sm:p-10 flex flex-col items-center justify-center text-center space-y-4 shadow-2xs">
                            <div class="w-16 h-16 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center text-3xl shadow-2xs">
                                <i class="fa-solid fa-seedling"></i>
                            </div>
                            <div class="space-y-1.5 max-w-lg">
                                <h3 class="text-lg sm:text-xl font-black text-slate-900">Hali dalangiz qo‘shilmagan</h3>
                                <p class="text-xs sm:text-sm text-slate-600">
                                    Ekin turini (46 xil ochiq dala va issiqxona ekinlaridan birini), maydon hajmini va ekilgan sanani kiriting — siz uchun individual agro-kalendar jadvali avtomatik tuziladi.
                                </p>
                            </div>
                            <div class="flex flex-wrap items-center justify-center gap-3 pt-1">
                                <button type="button" onclick="window.openAddFieldModal()"
                                        class="spring-btn px-6 py-3 rounded-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md transition">
                                    <i class="fa-solid fa-plus"></i>
                                    <span>Dala qo‘shish</span>
                                </button>
                                <button type="button" onclick="window.switchAgroCalendarTab('general')"
                                        class="px-5 py-3 rounded-full bg-[#EFF6EE] hover:bg-[#E0EFE0] text-[#1B4D20] border border-[#CFE2CC] text-xs sm:text-sm font-extrabold transition">
                                    46 ta ekin katalogini ko‘rish →
                                </button>
                            </div>
                        </div>

                        <div class="lg:col-span-3">
                            ${importantTipsCardHtml}
                        </div>
                    </div>
                `;
            } else {
                const activeCrop = CROP_MAP[activeField.cropId] || CROP_MAP.kuzgi_bugdoy;
                const fieldTasks = allTasks.filter(t => t.fieldId === activeField.id);

                // Bir nechta dala bo'lsa, tepada almashtirish tugmalari
                const fieldSelectorBar = calState.fields.length > 1 ? `
                    <div class="flex flex-wrap items-center gap-2 pb-3 mb-3 border-b border-slate-100">
                        <span class="text-xs font-extrabold text-slate-500">Dalalaringiz:</span>
                        ${calState.fields.map(f => {
                            const cObj = CROP_MAP[f.cropId] || CROP_MAP.kuzgi_bugdoy;
                            const isCur = f.id === activeField.id;
                            return `
                                <button type="button" onclick="window.selectActiveFarmerField('${f.id}')"
                                        class="px-3 py-1 rounded-full text-xs font-extrabold transition ${isCur ? 'bg-[#2E7D32] text-white' : 'bg-[#EFF6EE] text-[#1B4D20] hover:bg-[#DCEAD9]'}">
                                    ${cObj.name} (${f.area} ga)
                                </button>
                            `;
                        }).join('')}
                        <button type="button" onclick="window.openAddFieldModal()"
                                class="px-3 py-1 rounded-full bg-white border border-dashed border-[#2E7D32] text-[#2E7D32] text-xs font-extrabold hover:bg-[#E8F5E9]">
                            + Yana dala qo‘shish
                        </button>
                    </div>
                ` : '';

                // Maketdagi 1-ga-1 vertikal yashil timeline jadvali
                const timelineRowsHtml = fieldTasks.map((t, idx) => {
                    const isCurrentNext = !t.isDone && (idx === 0 || fieldTasks[idx - 1].isDone);
                    return `
                        <div class="relative flex items-center gap-3 py-2.5 border-b border-slate-100 last:border-b-0 group">
                            <!-- Vertikal yashil chiziq va nuqta (maketdagidek) -->
                            <div class="relative flex flex-col items-center justify-center w-5 shrink-0 self-stretch">
                                ${idx !== 0 ? `<span class="w-[2px] flex-1 bg-[#4CAF50]"></span>` : `<span class="flex-1"></span>`}
                                <button type="button" onclick="window.toggleAgroTaskDone('${t.taskId}')" title="Bajarildi deb belgilash"
                                        class="w-3.5 h-3.5 rounded-full flex items-center justify-center transition cursor-pointer z-10 ${t.isDone ? 'bg-[#2E7D32] border-2 border-[#2E7D32]' : isCurrentNext ? 'bg-white border-2 border-[#2E7D32] ring-4 ring-[#C8E6C9]' : 'bg-[#4CAF50] border-2 border-[#4CAF50]'}">
                                    ${isCurrentNext ? `<span class="w-1.5 h-1.5 rounded-full bg-[#2E7D32]"></span>` : ''}
                                </button>
                                ${idx !== fieldTasks.length - 1 ? `<span class="w-[2px] flex-1 bg-[#4CAF50]"></span>` : `<span class="flex-1"></span>`}
                            </div>

                            ${SVG_ICONS.stageLeafBadge}

                            <div class="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2 flex-1 items-center text-xs">
                                <div class="sm:col-span-4 font-extrabold text-slate-900 ${t.isDone ? 'line-through text-slate-400' : ''}">
                                    ${t.phase}
                                </div>
                                <div class="sm:col-span-3 text-[12px] font-semibold text-slate-500">
                                    ${t.periodLabel}
                                </div>
                                <div class="sm:col-span-5 text-[12px] font-medium text-slate-700 flex items-center justify-between gap-2">
                                    <span>${t.task}</span>
                                    <button type="button" onclick="window.open10DayAgroAdviceModal('${t.taskId}')"
                                            class="opacity-0 group-hover:opacity-100 text-[#2E7D32] font-extrabold text-[11px] hover:underline shrink-0 transition">
                                        Batafsil →
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');

                mainBodyHtml = `
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                        <!-- 1-USTUN: EKIN FOTOSURATI VA PASPORTI (1-RASMDAGI CHAP BLOK) -->
                        <div class="lg:col-span-3 bg-white rounded-2xl border border-[#DCEAD9] p-3.5 flex flex-col justify-between shadow-2xs space-y-3">
                            <div class="space-y-3">
                                <div class="relative h-44 rounded-xl overflow-hidden bg-emerald-50">
                                    <img src="${activeCrop.img}" alt="${activeCrop.name}" class="w-full h-full object-cover">
                                    <span class="absolute bottom-2.5 left-2.5 px-3.5 py-1 rounded-full bg-[#2E7D32] text-white text-xs font-extrabold shadow-md">
                                        ${activeCrop.name}
                                    </span>
                                </div>

                                <div class="space-y-2 text-xs px-1 pt-0.5">
                                    <div class="flex items-center gap-2 text-slate-800">
                                        <span class="w-5 h-5 rounded-md bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center text-[10px]">
                                            <i class="fa-solid fa-ruler-combined"></i>
                                        </span>
                                        <span>Maydon: <strong>${activeField.area} ga</strong></span>
                                    </div>
                                    <div class="flex items-center gap-2 text-slate-800">
                                        <span class="w-5 h-5 rounded-md bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center text-[10px]">
                                            <i class="fa-solid fa-check"></i>
                                        </span>
                                        <span>Ekilgan sana: <strong>${formatFullUzDate(new Date(activeField.plantedDate + 'T00:00:00'))}</strong></span>
                                    </div>
                                    <div class="flex items-center gap-2 text-slate-800">
                                        <span class="w-5 h-5 rounded-md bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center text-[10px]">
                                            <i class="fa-solid fa-seedling"></i>
                                        </span>
                                        <span>Nav: <strong>${activeField.variety || activeCrop.varieties.split(',')[0]}</strong></span>
                                    </div>
                                </div>
                            </div>

                            <div class="space-y-1.5">
                                <button type="button" onclick="window.openAddFieldModal('${activeField.id}')"
                                        class="w-full py-2.5 px-3 rounded-xl bg-[#F4F7F4] hover:bg-[#E8F5E9] border border-slate-200 text-slate-900 text-xs font-extrabold inline-flex items-center justify-center gap-2 transition">
                                    <span>Ma’lumotlarni tahrirlash</span>
                                    <i class="fa-solid fa-rotate text-slate-600 text-[11px]"></i>
                                </button>
                                <div class="flex items-center justify-between px-1 text-[11px]">
                                    <button type="button" onclick="window.openAddFieldModal()" class="font-extrabold text-[#2E7D32] hover:underline">
                                        + Yangi dala qo‘shish
                                    </button>
                                    <button type="button" onclick="window.deleteFarmerField('${activeField.id}')" class="font-bold text-slate-400 hover:text-rose-600">
                                        O‘chirish
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- 2-USTUN: SIZNING INDIVIDUAL AGRO-KALENDARINGIZ -->
                        <div class="lg:col-span-6 bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
                            <div>
                                ${fieldSelectorBar}
                                <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                    <h3 class="text-base sm:text-lg font-black text-slate-900">Sizning individual agro-kalendaringiz</h3>
                                    <span class="text-[11px] font-extrabold text-[#2E7D32] bg-[#E8F5E9] px-2.5 py-0.5 rounded-full shrink-0">
                                        ${activeCrop.npk}
                                    </span>
                                </div>
                                <div class="mt-1">
                                    ${timelineRowsHtml}
                                </div>
                            </div>

                            <div class="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                                <span>Yashil nuqtani bosib bajarilgan ishni belgilang</span>
                                <button type="button" onclick="window.navigateFromAgroTask('fert')" class="font-extrabold text-[#2E7D32] hover:underline">
                                    O‘g‘it me’yorini hisoblash →
                                </button>
                            </div>
                        </div>

                        <!-- 3-USTUN: MUHIM TAVSIYALAR (1-GA-1 MAKET DIZAYNI) -->
                        <div class="lg:col-span-3">
                            ${importantTipsCardHtml}
                        </div>
                    </div>
                `;
            }
        }
        // TAB 2: UMUMIY KALENDAR (46 TA EKIN KATALOGI + OYLIK TAQVIM)
        else if (calState.activeTab === 'general') {
            const groups = [
                { id: 'all', label: `Barchasi (${ALL_46_CROPS.length})` },
                { id: 'issiqxona', label: 'Issiqxona' },
                { id: 'sabzavot', label: 'Sabzavotlar' },
                { id: 'poliz', label: 'Poliz' },
                { id: 'don', label: 'Don-dukkakli' },
                { id: 'texnik', label: 'Texnik' },
                { id: 'bog', label: 'Mevali bog‘' }
            ];

            const groupBtns = groups.map(g => `
                <button type="button" onclick="window.setAgroCalendarGroup('${g.id}')"
                        class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${calState.selectedGroup === g.id ? 'bg-[#2E7D32] text-white' : 'bg-[#EFF6EE] text-[#1B4D20] hover:bg-[#DCEAD9]'}">
                    ${g.label}
                </button>
            `).join('');

            const q = calState.cropSearch.toLowerCase().trim();
            const filtered = ALL_46_CROPS.filter(c => {
                const mg = calState.selectedGroup === 'all' || c.group === calState.selectedGroup;
                const mt = !q || c.name.toLowerCase().includes(q) || c.varieties.toLowerCase().includes(q);
                return mg && mt;
            });

            const cropSelOpts = filtered.map(c =>
                `<option value="${c.id}" ${c.id === calState.selectedCropId ? 'selected' : ''}>${c.name} (${c.env})</option>`
            ).join('');

            const selectedCatCrop = CROP_MAP[calState.selectedCropId] || ALL_46_CROPS[0];

            mainBodyHtml = `
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <!-- Oylik taqvim kartasi (Maketdagi o'ng yuqori karta uslubida) -->
                    <div class="lg:col-span-4 bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-3 shadow-2xs">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <span class="w-8 h-8 rounded-xl bg-[#2E7D32] text-white flex items-center justify-center text-xs">
                                    <i class="fa-solid fa-calendar-days"></i>
                                </span>
                                <span class="text-sm font-black text-slate-900">Oylik kalendar</span>
                            </div>
                            <span class="px-2.5 py-0.5 rounded-full bg-[#2E7D32] text-white text-[10px] font-extrabold">2026–2027 yil</span>
                        </div>

                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.shiftAgroCalendarMonth(-1)" class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs">
                                <i class="fa-solid fa-chevron-left"></i>
                            </button>
                            <span class="text-xs font-black text-slate-900">${MONTHS_UZ[calState.viewMonth]} ${calState.viewYear}</span>
                            <button type="button" onclick="window.shiftAgroCalendarMonth(1)" class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs">
                                <i class="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>

                        <div class="grid grid-cols-7 gap-1">${calendarGridHtml}</div>

                        <button type="button" onclick="window.open10DayAgroAdviceModal()"
                                class="w-full py-2.5 rounded-xl bg-[#EFF6EE] hover:bg-[#2E7D32] text-[#1B4D20] hover:text-white text-xs font-extrabold transition">
                            Batafsil reja →
                        </button>
                    </div>

                    <!-- 46 ta ekin tanlash va tavsiyalari -->
                    <div class="lg:col-span-8 bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-3.5 shadow-2xs">
                        <div class="flex flex-wrap gap-1.5">${groupBtns}</div>

                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input type="text" value="${calState.cropSearch}" oninput="window.searchAgroCalendarCrop(this.value)"
                                   placeholder="46 ta ekin ichidan qidirish..."
                                   class="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-[#2E7D32]">
                            <select onchange="window.selectGeneralCalendarCrop(this.value)"
                                    class="sm:col-span-7 px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold text-slate-900 outline-none focus:border-[#2E7D32]">
                                ${cropSelOpts}
                            </select>
                        </div>

                        <div class="p-3 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9] flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-3">
                                <img src="${selectedCatCrop.img}" alt="${selectedCatCrop.name}" class="w-12 h-12 rounded-xl object-cover shrink-0">
                                <div>
                                    <h4 class="text-sm font-black text-slate-900">${selectedCatCrop.name} <span class="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#DCEAD9] text-[#2E7D32]">${selectedCatCrop.env}</span></h4>
                                    <p class="text-[11px] text-slate-600">NPK: <strong>${selectedCatCrop.npk}</strong> • Navlar: ${selectedCatCrop.varieties}</p>
                                </div>
                            </div>
                            <button type="button" onclick="window.openAddFieldModal(null, '${selectedCatCrop.id}')"
                                    class="px-3.5 py-2 rounded-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold transition">
                                + Dalaga qo‘shish
                            </button>
                        </div>

                        <div class="space-y-2 max-h-[300px] overflow-y-auto custom-scroll pr-1">
                            ${selectedCatCrop.stages.map((st, idx) => `
                                <div class="p-3 rounded-xl bg-[#F9FCF8] border border-slate-100 hover:border-[#2E7D32]/40 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                        <span class="text-[10px] font-extrabold text-[#2E7D32]">${idx + 1}-bosqich • ${st.phase}</span>
                                        <div class="font-extrabold text-slate-900">${st.task}</div>
                                        <div class="text-[11px] text-slate-500">${st.condition}</div>
                                    </div>
                                    <button type="button" onclick="window.navigateFromAgroTask('${st.actionType}')"
                                            class="px-2.5 py-1.5 rounded-lg bg-[#E8F5E9] text-[#2E7D32] font-extrabold text-[11px] shrink-0">
                                        ${st.product} →
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        }
        // TAB 3: AGRO-ESLATMALAR VA BILDIRISHNOMA YUBORISH
        else if (calState.activeTab === 'alerts') {
            const notifGranted = ('Notification' in window) && Notification.permission === 'granted' && calState.notifyPrefs.browserEnabled;

            mainBodyHtml = `
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div class="lg:col-span-6 bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 space-y-4 shadow-2xs">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center text-lg">
                                <i class="fa-solid fa-bell"></i>
                            </div>
                            <div>
                                <h4 class="text-sm sm:text-base font-black text-slate-900">Avtomatik agro-bildirishnomalar</h4>
                                <p class="text-[11px] text-slate-500">Sug‘orish, o‘g‘itlash va sovuq/yomg‘ir xavfi haqida xabar yuborish</p>
                            </div>
                        </div>

                        <div class="p-3.5 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9] flex items-center justify-between gap-2">
                            <div class="text-xs">
                                <div class="font-extrabold text-slate-900">1. Telefon / Brauzer Push-xabarlari</div>
                                <div class="text-[11px] text-slate-600">${notifGranted ? '✅ Bildirishnomalar yoqilgan' : 'Muddat kelganda ekranga eslatma keladi'}</div>
                            </div>
                            ${notifGranted
                                ? `<button type="button" onclick="window.sendTestAgroNotification()" class="px-3.5 py-2 rounded-full bg-[#2E7D32] text-white text-xs font-extrabold shrink-0">Sinov xabari yuborish</button>`
                                : `<button type="button" onclick="window.enableAgroBrowserNotifications()" class="px-4 py-2 rounded-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold shrink-0">Yoqish</button>`
                            }
                        </div>

                        <form onsubmit="window.sendAgroScheduleToTelegram(event)" class="p-3.5 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9] space-y-2.5 text-xs">
                            <div class="font-extrabold text-slate-900">2. Telegram’ga kalendar va eslatma yuborish</div>
                            <div class="flex gap-2">
                                <input type="text" id="agroNotifyPhoneInput" value="${calState.notifyPrefs.telegramPhone}"
                                       placeholder="+998 90 123 45 67 yoki @username"
                                       class="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold outline-none focus:border-[#2E7D32]">
                                <button type="submit" class="px-4 py-2 rounded-xl bg-[#0088cc] hover:bg-[#0077b5] text-white font-extrabold shrink-0">
                                    <i class="fa-brands fa-telegram mr-1"></i> Yuborish
                                </button>
                            </div>
                        </form>
                    </div>

                    <div class="lg:col-span-6 bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 space-y-3 shadow-2xs">
                        <h4 class="text-sm font-black text-slate-900">Yaqin ishlar (Mobil va Desktop eslatmalar)</h4>
                        ${allTasks.length === 0
                            ? `<p class="text-xs text-slate-500 p-4 rounded-xl bg-[#EFF6EE]">Hali dala qo‘shilmagan. Dala qo‘shsangiz, yaqinlashayotgan ishlar shu yerda ko‘rinadi.</p>`
                            : `<div class="space-y-2">
                                ${allTasks.slice(0, 5).map(t => `
                                    <div class="p-3 rounded-xl bg-[#F9FCF8] border border-[#DCEAD9] flex items-center justify-between gap-2 text-xs">
                                        <div class="flex items-center gap-2.5">
                                            <span class="px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#2E7D32] font-black text-[11px] shrink-0">
                                                ${formatShortUzDate(t.dateObj)}
                                            </span>
                                            <div>
                                                <div class="font-extrabold text-slate-900">${t.task}</div>
                                                <div class="text-[10px] text-slate-500">${t.cropName} (${t.area} ga) • ${t.periodLabel}</div>
                                            </div>
                                        </div>
                                        <button type="button" onclick="window.toggleAgroTaskDone('${t.taskId}')"
                                                class="w-6 h-6 rounded-full ${t.isDone ? 'bg-[#2E7D32] text-white' : 'bg-white border border-slate-300 text-transparent'} flex items-center justify-center shrink-0">
                                            <i class="fa-solid fa-check text-[10px]"></i>
                                        </button>
                                    </div>
                                `).join('')}
                            </div>`
                        }
                    </div>
                </div>
            `;
        }

        // ---------------------------------------------------------------------
        // TO'LIQ KOMPONENT HTML (1-RASMDAGI KABI HERO + TABS + BODY + TRAKTOR BANNER)
        // ---------------------------------------------------------------------
        section.innerHTML = `
            <div class="bg-[#F6FAF5] rounded-[28px] border border-[#DCEAD9] shadow-md overflow-hidden">
                <!-- 1. HERO BANNER (DALADA PLANSHETLI FERMER RASMI BILAN 1-GA-1) -->
                <div class="relative min-h-[290px] sm:min-h-[320px] flex items-center p-5 sm:p-8 overflow-hidden">
                    <img src="${CROP_PHOTOS.heroFarmer}" alt="Dalada planshet ushlagan fermer"
                         class="absolute inset-0 w-full h-full object-cover object-center">
                    <!-- Chap tomonda yorug'-iliq tonggi nur gradiyenti -->
                    <div class="absolute inset-0 bg-gradient-to-r from-[#F6F9F2]/95 via-[#F6F9F2]/65 to-transparent"></div>

                    <div class="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        <!-- Chap: Bog'bon Agro-kalendar va yashil Boshlash tugmasi -->
                        <div class="lg:col-span-6 space-y-3.5">
                            <h2 class="text-3xl sm:text-[42px] font-black text-[#1E293B] leading-[1.08] tracking-tight">
                                Bog‘bon <br>
                                <span class="text-[#2E7D32]">Agro-kalendar</span>
                            </h2>

                            <p class="text-xs sm:text-sm font-semibold text-slate-700 max-w-sm leading-relaxed">
                                Ekinlaringiz uchun eng yaxshi vaqt va to‘g‘ri tavsiyalar
                            </p>

                            <div class="pt-1">
                                <button type="button" onclick="window.openAddFieldModal()"
                                        class="spring-btn px-6 py-3 rounded-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2.5 shadow-lg transition">
                                    <span>Boshlash</span>
                                    <i class="fa-solid fa-arrow-right"></i>
                                </button>
                            </div>
                        </div>

                        <!-- O'ng: HUD STATISTIKA BLOKI (1-RASMDAGI SHAFQOF KARTA) -->
                        <div class="lg:col-span-6">
                            <div class="bg-white/88 backdrop-blur-md rounded-2xl border border-white/90 p-4 sm:p-5 shadow-xl space-y-3.5 max-w-md ml-auto">
                                <div class="space-y-1">
                                    <span class="block text-[11px] font-semibold text-slate-500">Sizning hududingiz:</span>
                                    <div class="flex items-center gap-1.5 text-sm font-black text-slate-900">
                                        <i class="fa-solid fa-location-dot text-[#2E7D32]"></i>
                                        <select onchange="if(typeof window.changeBogbonWeatherRegion==='function') window.changeBogbonWeatherRegion(this.value);"
                                                class="bg-transparent font-black text-slate-900 outline-none cursor-pointer">
                                            ${heroRegionOpts}
                                        </select>
                                    </div>
                                </div>

                                <div class="grid grid-cols-3 gap-2.5 text-center">
                                    <div class="bg-white rounded-xl p-2.5 border border-slate-100 shadow-2xs">
                                        <div class="w-6 h-6 rounded-lg bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center text-xs mx-auto mb-1">
                                            <i class="fa-solid fa-calendar-check"></i>
                                        </div>
                                        <span class="block text-[10px] font-bold text-slate-500">Jami ishlar</span>
                                        <span class="text-lg font-black text-slate-900">${allTasks.length}</span>
                                    </div>

                                    <div class="bg-white rounded-xl p-2.5 border border-slate-100 shadow-2xs">
                                        <div class="w-6 h-6 rounded-lg bg-[#2E7D32] text-white flex items-center justify-center text-xs mx-auto mb-1">
                                            <i class="fa-solid fa-check"></i>
                                        </div>
                                        <span class="block text-[10px] font-bold text-slate-500">Bajarilgan</span>
                                        <span class="text-lg font-black text-[#2E7D32]">${doneCount}</span>
                                    </div>

                                    <div class="bg-white rounded-xl p-2.5 border border-slate-100 shadow-2xs">
                                        <div class="w-6 h-6 rounded-lg bg-[#FFF3E0] text-[#F57C00] flex items-center justify-center text-xs mx-auto mb-1">
                                            <i class="fa-solid fa-clock"></i>
                                        </div>
                                        <span class="block text-[10px] font-bold text-slate-500">Kutilmoqda</span>
                                        <span class="text-lg font-black text-[#F57C00]">${pendingCount}</span>
                                    </div>
                                </div>

                                <button type="button" onclick="window.open10DayAgroAdviceModal()"
                                        class="w-full p-3 rounded-xl bg-[#E8F5E9] hover:bg-[#DCFCE7] border border-[#C8E6C9] flex items-center justify-between gap-2 text-left transition">
                                    <div class="flex items-center gap-2.5">
                                        <span class="w-8 h-8 rounded-lg bg-[#2E7D32] text-white flex items-center justify-center text-xs shrink-0">
                                            <i class="fa-solid fa-leaf"></i>
                                        </span>
                                        <div>
                                            <div class="text-xs font-black text-slate-900">${primaryAlert.title}</div>
                                            <div class="text-[11px] font-medium text-slate-600">${primaryAlert.desc}</div>
                                        </div>
                                    </div>
                                    <i class="fa-solid fa-chevron-right text-[#2E7D32] text-xs"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 2. UCHTA BO'LIM TUGMALARI (1-RASMDAGI TABLAR) -->
                <div class="px-4 sm:px-6 pt-4">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DCEAD9]">
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="window.switchAgroCalendarTab('my_fields')"
                                    class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${calState.activeTab === 'my_fields' ? 'bg-[#2E7D32] text-white shadow-sm' : 'bg-white text-slate-800 hover:bg-[#E8F5E9] border border-[#DCEAD9]'}">
                                <i class="fa-solid fa-seedling"></i>
                                <span>Mening dalalarim</span>
                            </button>

                            <button type="button" onclick="window.switchAgroCalendarTab('general')"
                                    class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${calState.activeTab === 'general' ? 'bg-[#2E7D32] text-white shadow-sm' : 'bg-white text-slate-800 hover:bg-[#E8F5E9] border border-[#DCEAD9]'}">
                                <i class="fa-solid fa-calendar-days"></i>
                                <span>Umumiy kalendar</span>
                            </button>

                            <button type="button" onclick="window.switchAgroCalendarTab('alerts')"
                                    class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${calState.activeTab === 'alerts' ? 'bg-[#2E7D32] text-white shadow-sm' : 'bg-white text-slate-800 hover:bg-[#E8F5E9] border border-[#DCEAD9]'}">
                                <i class="fa-solid fa-bell"></i>
                                <span>Agro-eslatmalar</span>
                            </button>
                        </div>

                        <button type="button" onclick="window.openAddFieldModal()"
                                class="px-3.5 py-2 rounded-xl bg-[#E8F5E9] hover:bg-[#2E7D32] text-[#2E7D32] hover:text-white border border-[#C8E6C9] text-xs font-extrabold flex items-center gap-1.5 transition">
                            <i class="fa-solid fa-plus"></i>
                            <span>Dala qo‘shish</span>
                        </button>
                    </div>
                </div>

                <!-- 3. ASOSIY ISH MAYDONI -->
                <div class="p-4 sm:p-6">
                    ${mainBodyHtml}
                </div>

                <!-- 4. PASTKI TRAKTORLI AGRO-BANNER (1-RASMDAGI PASTKI QISM) -->
                <div class="relative min-h-[76px] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden border-t border-[#DCEAD9]">
                    <img src="${CROP_PHOTOS.footerTractor}" alt="Daladagi traktor"
                         class="absolute inset-0 w-full h-full object-cover object-center">
                    <div class="absolute inset-0 bg-gradient-to-r from-[#F4F8F2]/95 via-[#F4F8F2]/80 to-transparent"></div>

                    <div class="relative z-10 flex items-center gap-2.5">
                        <span class="w-8 h-8 rounded-full bg-[#2E7D32] text-white flex items-center justify-center text-xs shadow-2xs">
                            <i class="fa-solid fa-leaf"></i>
                        </span>
                        <span class="text-xs sm:text-sm font-black text-slate-900">
                            Bog‘bon — sizning ishonchli agro yordamchingiz!
                        </span>
                    </div>

                    <div class="relative z-10 flex items-center gap-2">
                        <button type="button" onclick="window.switchAgroCalendarTab('alerts')"
                                class="px-4 py-1.5 rounded-full bg-white/95 hover:bg-white text-[#2E7D32] text-xs font-extrabold shadow-sm transition">
                            <i class="fa-solid fa-bell mr-1"></i> Bildirishnomalarni yoqish
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // -------------------------------------------------------------------------
    // 7. 10 KUNLIK OB-HAVO TAVSIYALARI MODALI
    // -------------------------------------------------------------------------
    window.open10DayAgroAdviceModal = function (focusTaskId) {
        let modal = document.getElementById('agro10DayAdviceModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agro10DayAdviceModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';
            modal.onclick = function (e) {
                if (e.target === modal) modal.classList.add('hidden');
            };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');

        const weather = window.BOGBON_WEATHER || {};
        const daily = weather.daily;
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0];
        const district = activeField?.district || weather.districtName || "Jomboy tumani";
        const region = activeField?.region || weather.regionName || "Samarqand viloyati";
        const activeCrop = CROP_MAP[activeField?.cropId || calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;

        let rowsHtml = '';
        if (daily && Array.isArray(daily.time)) {
            rowsHtml = daily.time.map((dateStr, idx) => {
                const d = new Date(dateStr + 'T00:00:00');
                const label = idx === 0 ? "Bugun" : idx === 1 ? "Ertaga" : `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}`;
                const tMax = Math.round(daily.temperature_2m_max[idx]);
                const tMin = Math.round(daily.temperature_2m_min[idx]);
                const rainMm = Number(daily.precipitation_sum[idx] || 0);
                const windMax = Math.round(daily.wind_speed_10m_max[idx] || 0);

                let advice = `${activeCrop.name} uchun sug‘orish va oziqlantirish ishlari uchun qulay sharoit.`;
                let badge = "Qulay kun";
                let badgeCls = "bg-[#E8F5E9] text-[#2E7D32]";

                if (tMin <= 1) {
                    advice = `Tungi harorat ${tMin}°C gacha tushadi. Sovuq xavfi: sezgir ekinlar va issiqxonani himoya qiling.`;
                    badge = "Sovuq xavfi";
                    badgeCls = "bg-rose-100 text-rose-800";
                } else if (rainMm >= 3.5) {
                    advice = `${rainMm.toFixed(1)} mm yomg‘ir kutilmoqda. Sug‘orish va purkashni keyinga qoldiring.`;
                    badge = "Yomg‘ir kutilmoqda";
                    badgeCls = "bg-sky-100 text-sky-800";
                } else if (windMax >= 18) {
                    advice = `Shamol tezligi ${windMax} km/soat. Bargdan purkash o‘rniga ildizdan o‘g‘itlash bajaring.`;
                    badge = "Shamolli";
                    badgeCls = "bg-amber-100 text-amber-800";
                }

                return `
                    <div class="p-3 rounded-xl bg-white border border-[#DCEAD9] flex items-center justify-between gap-3 text-xs">
                        <div class="space-y-0.5">
                            <div class="flex items-center gap-2">
                                <span class="font-black text-slate-900">${label}</span>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCls}">${badge}</span>
                            </div>
                            <p class="text-[11px] text-slate-600">${advice}</p>
                        </div>
                        <div class="text-right shrink-0 font-black">
                            <span class="text-[#2E7D32]">+${tMax}°</span> / <span class="text-sky-700">${tMin}°</span>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            rowsHtml = `<p class="text-xs text-slate-600 p-4 text-center">Ob-havo ma’lumotlari yuklanmoqda...</p>`;
        }

        modal.innerHTML = `
            <div class="bg-[#F6FAF5] rounded-3xl max-w-2xl w-full shadow-2xl border border-[#DCEAD9] overflow-hidden max-h-[90vh] flex flex-col">
                <div class="px-5 py-4 bg-white border-b border-[#DCEAD9] flex items-center justify-between">
                    <div>
                        <h3 class="text-base font-black text-slate-900">10 kunlik ob-havo va agro-tavsiyalar</h3>
                        <p class="text-[11px] text-slate-500">${district}, ${region} • Ekin: <strong>${activeCrop.name}</strong></p>
                    </div>
                    <button type="button" onclick="document.getElementById('agro10DayAdviceModal').classList.add('hidden')"
                            class="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div class="p-4 overflow-y-auto space-y-2">${rowsHtml}</div>
            </div>
        `;
    };

    // -------------------------------------------------------------------------
    // 8. DALA QO'SHISH / TAHRIRLASH MODALI (46 TA EKIN)
    // -------------------------------------------------------------------------
    window.openAddFieldModal = function (editFieldId, preselectedCropId) {
        let modal = document.getElementById('addFarmerFieldModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'addFarmerFieldModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4';
            modal.onclick = function (e) {
                if (e.target === modal) modal.classList.add('hidden');
            };
            document.body.appendChild(modal);
        }

        const editingField = editFieldId ? calState.fields.find(f => f.id === editFieldId) : null;
        const targetCropId = editingField?.cropId || preselectedCropId || 'kuzgi_bugdoy';

        const cropOpts = ALL_46_CROPS.map(c =>
            `<option value="${c.id}" ${c.id === targetCropId ? 'selected' : ''}>${c.name} (${c.env})</option>`
        ).join('');

        const regions = window.BOGBON_UZ_REGIONS || { "Samarqand viloyati": { districts: { "Jomboy tumani": {} } } };
        const defReg = editingField?.region || window.BOGBON_WEATHER?.regionName || "Samarqand viloyati";
        const defDist = editingField?.district || window.BOGBON_WEATHER?.districtName || "Jomboy tumani";

        const regOpts = Object.keys(regions).map(r => `<option value="${r}" ${r === defReg ? 'selected' : ''}>${r}</option>`).join('');
        const distOpts = Object.keys((regions[defReg] || Object.values(regions)[0]).districts).map(d => `<option value="${d}" ${d === defDist ? 'selected' : ''}>${d}</option>`).join('');
        const todayIso = new Date().toISOString().slice(0, 10);

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#DCEAD9] space-y-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div class="flex items-center gap-2.5">
                        <div class="w-9 h-9 rounded-xl bg-[#2E7D32] text-white flex items-center justify-center">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <div>
                            <h3 class="text-base font-black text-slate-900">${editingField ? 'Dala ma’lumotlarini tahrirlash' : 'Yangi dala qo‘shish'}</h3>
                            <p class="text-[11px] text-slate-500">46 ta ochiq dala va issiqxona ekinlari</p>
                        </div>
                    </div>
                    <button type="button" onclick="document.getElementById('addFarmerFieldModal').classList.add('hidden')" class="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onsubmit="window.submitFarmerFieldForm(event, '${editingField ? editingField.id : ''}')" class="space-y-3 text-xs">
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Ekin turi (46 xil) *</label>
                        <select id="fieldCropInput" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#2E7D32]">
                            ${cropOpts}
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Maydon (gektar) *</label>
                            <input type="number" id="fieldAreaInput" step="0.05" min="0.05" value="${editingField?.area || 10}" required
                                   class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#2E7D32]">
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Ekilgan sana *</label>
                            <input type="date" id="fieldDateInput" value="${editingField?.plantedDate || todayIso}" required
                                   class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#2E7D32]">
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Viloyat *</label>
                            <select id="fieldRegionInput" onchange="window.updateFieldModalDistricts(this.value)"
                                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#2E7D32]">
                                ${regOpts}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Tuman *</label>
                            <select id="fieldDistrictInput"
                                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#2E7D32]">
                                ${distOpts}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Nav nomi</label>
                        <input type="text" id="fieldVarietyInput" value="${editingField?.variety || ''}" placeholder="Masalan: Yumshoq bug‘doy"
                               class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-semibold outline-none focus:border-[#2E7D32]">
                    </div>

                    <button type="submit" class="w-full py-3 rounded-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-extrabold text-xs sm:text-sm shadow-md transition">
                        ${editingField ? 'O‘zgarishlarni saqlash' : 'Dala qo‘shish va jadval tuzish'}
                    </button>
                </form>
            </div>
        `;
        modal.classList.remove('hidden');
    };

    window.updateFieldModalDistricts = function (regionName) {
        const distSel = document.getElementById('fieldDistrictInput');
        const regions = window.BOGBON_UZ_REGIONS || {};
        if (!distSel || !regions[regionName]) return;
        distSel.innerHTML = Object.keys(regions[regionName].districts).map(d => `<option value="${d}">${d}</option>`).join('');
    };

    window.submitFarmerFieldForm = function (e, editingId) {
        e.preventDefault();
        const cropId = document.getElementById('fieldCropInput').value;
        const area = Number(document.getElementById('fieldAreaInput').value) || 1;
        const plantedDate = document.getElementById('fieldDateInput').value;
        const region = document.getElementById('fieldRegionInput').value;
        const district = document.getElementById('fieldDistrictInput').value;
        const variety = document.getElementById('fieldVarietyInput').value.trim();

        if (editingId) {
            const idx = calState.fields.findIndex(f => f.id === editingId);
            if (idx >= 0) {
                calState.fields[idx] = { ...calState.fields[idx], cropId, area, plantedDate, region, district, variety };
                calState.activeFieldId = editingId;
            }
        } else {
            const newId = 'fld_' + Date.now();
            calState.fields.push({ id: newId, cropId, area, plantedDate, region, district, variety });
            calState.activeFieldId = newId;
        }

        calState.selectedCropId = cropId;
        calState.activeTab = 'my_fields';
        saveCalendarStorage();
        document.getElementById('addFarmerFieldModal').classList.add('hidden');
        renderAgroCalendarSection();

        if (typeof window.showToast === 'function') {
            window.showToast("Dala qo‘shildi va rejadagi ishlar jadvali tuzildi!");
        }
    };

    // -------------------------------------------------------------------------
    // YORDAMCHI FUNKSIYALAR
    // -------------------------------------------------------------------------
    window.switchAgroCalendarTab = function (tab) { calState.activeTab = tab; renderAgroCalendarSection(); };
    window.setAgroCalendarGroup = function (g) { calState.selectedGroup = g; renderAgroCalendarSection(); };
    window.searchAgroCalendarCrop = function (q) { calState.cropSearch = q; renderAgroCalendarSection(); };
    window.selectGeneralCalendarCrop = function (id) { calState.selectedCropId = id; renderAgroCalendarSection(); };
    window.selectActiveFarmerField = function (id) { calState.activeFieldId = id; renderAgroCalendarSection(); };

    window.deleteFarmerField = function (id) {
        calState.fields = calState.fields.filter(f => f.id !== id);
        calState.activeFieldId = calState.fields[0]?.id || null;
        saveCalendarStorage();
        renderAgroCalendarSection();
    };

    window.shiftAgroCalendarMonth = function (delta) {
        let m = calState.viewMonth + delta, y = calState.viewYear;
        if (m < 0) { m = 11; y--; }
        if (m > 11) { m = 0; y++; }
        calState.viewMonth = m;
        calState.viewYear = y;
        renderAgroCalendarSection();
    };

    window.selectAgroCalendarDay = function (day) {
        calState.selectedDayNum = day;
        renderAgroCalendarSection();
        window.open10DayAgroAdviceModal();
    };

    window.toggleAgroTaskDone = function (taskId) {
        const idx = calState.doneTaskIds.indexOf(taskId);
        if (idx >= 0) calState.doneTaskIds.splice(idx, 1);
        else calState.doneTaskIds.push(taskId);
        saveCalendarStorage();
        renderAgroCalendarSection();
    };

    window.navigateFromAgroTask = function (actionType) {
        if (actionType === 'fert' && typeof window.openCalculatorSection === 'function') window.openCalculatorSection();
        else if (actionType === 'irr' && typeof window.openCalcModal === 'function') window.openCalcModal();
        else if (typeof window.switchMainView === 'function') {
            const map = { seeds: 'seeds', chem: 'chem', goods: 'agrogoods', fert: 'fertilizers', irr: 'irrigation' };
            window.switchMainView(map[actionType] || 'fertilizers');
        }
    };

    function initAgroCalendar() {
        loadCalendarStorage();
        mountAgroCalendarSection();
        checkDailyAutoNotification();
        window.addEventListener('bogbonWeatherUpdated', renderAgroCalendarSection);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAgroCalendar);
    else initAgroCalendar();
})();
