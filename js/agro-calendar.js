// =========================================================================
// BOG'BON AGROMARKET — ASOSIY MAKET (2-RASM) + 46 EKIN KATALOGI + PARVARISH REJASI
// (js/agro-calendar.js)
// =========================================================================
(function () {
    const FIELDS_STORAGE_KEY = 'bogbon_farmer_fields_v5';
    const DONE_TASKS_STORAGE_KEY = 'bogbon_done_tasks_v5';
    const NOTIFY_PREFS_KEY = 'bogbon_notify_prefs_v3';

    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

    const PHOTOS = {
        heroFarmer: "https://images.pexels.com/photos/2252584/pexels-photo-2252584.jpeg?auto=compress&cs=tinysrgb&w=1600",
        sproutCard: "https://images.pexels.com/photos/1072824/pexels-photo-1072824.jpeg?auto=compress&cs=tinysrgb&w=1000",
        wheatSpikes: "https://images.pexels.com/photos/326082/pexels-photo-326082.jpeg?auto=compress&cs=tinysrgb&w=800",
        cotton: "https://images.pexels.com/photos/6129010/pexels-photo-6129010.jpeg?auto=compress&cs=tinysrgb&w=800",
        tomato: "https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg?auto=compress&cs=tinysrgb&w=800",
        cucumber: "https://images.pexels.com/photos/2329440/pexels-photo-2329440.jpeg?auto=compress&cs=tinysrgb&w=800",
        greenhouse: "https://images.pexels.com/photos/2886937/pexels-photo-2886937.jpeg?auto=compress&cs=tinysrgb&w=800",
        orchard: "https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg?auto=compress&cs=tinysrgb&w=800",
        vegetable: "https://images.pexels.com/photos/1458694/pexels-photo-1458694.jpeg?auto=compress&cs=tinysrgb&w=800",
        melon: "https://images.pexels.com/photos/1313267/pexels-photo-1313267.jpeg?auto=compress&cs=tinysrgb&w=800",
        soilSeedling: "https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=600",
        tractor: "https://images.pexels.com/photos/2933243/pexels-photo-2933243.jpeg?auto=compress&cs=tinysrgb&w=600",
        fertilizer: "https://images.pexels.com/photos/7728082/pexels-photo-7728082.jpeg?auto=compress&cs=tinysrgb&w=600",
        irrigation: "https://images.pexels.com/photos/2132227/pexels-photo-2132227.jpeg?auto=compress&cs=tinysrgb&w=600"
    };

    const ALL_46_CROPS = [
        // DON VA DUKKAKLI EKINLAR
        { id: "kuzgi_bugdoy", name: "Kuzgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N180 P90 K60", cycleDays: 245, varieties: "Yumshoq bug‘doy, Timiryazevka 150, Yelanchik, Alekseyvich, Graf" },
        { id: "bahorgi_bugdoy", name: "Bahorgi bug‘doy", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N140 P80 K50", cycleDays: 115, varieties: "Sanzar-4, Hazrati Bashir" },
        { id: "arpa", name: "Arpa (kuzgi / bahorgi)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N120 P70 K45", cycleDays: 210, varieties: "Lalmikor, Qizilqo‘rg‘on" },
        { id: "makkajo_don", name: "Makkajo‘xori (don uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N200 P100 K80", cycleDays: 125, varieties: "O‘zbekiston-306, Qorasuv-350" },
        { id: "makkajo_silos", name: "Makkajo‘xori (silos uchun)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N220 P100 K90", cycleDays: 105, varieties: "Vatan, Perejaslavskiy" },
        { id: "sholi", name: "Sholi", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N180 P90 K90", cycleDays: 120, varieties: "Avangard, Lazurniy, Iskandar" },
        { id: "mosh", name: "Mosh (takroriy va asosiy)", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N40 P70 K50", cycleDays: 75, varieties: "Durdona, Marjon, Zilola" },
        { id: "loviya", name: "Loviya", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N45 P75 K55", cycleDays: 85, varieties: "Ravot, Mahalliy oq" },
        { id: "noxat", name: "No‘xat", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N35 P65 K45", cycleDays: 95, varieties: "Yulduz, Umid" },
        { id: "soya", name: "Soya", group: "don", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N60 P90 K60", cycleDays: 115, varieties: "Do‘stlik, Orzu, Nafis" },

        // TEXNIK VA MOYLI EKINLAR
        { id: "goza", name: "G‘o‘za (Paxta)", group: "texnik", env: "Ochiq dala", img: PHOTOS.cotton, npk: "N200 P140 K100", cycleDays: 145, varieties: "S-6524, Buxoro-102, Andijon-36, Porloq-4" },
        { id: "kungaboqar", name: "Kungaboqar", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N100 P80 K80", cycleDays: 110, varieties: "Jahongir, Rodnik" },
        { id: "qand_lavlagi", name: "Qand lavlagi", group: "texnik", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N180 P120 K140", cycleDays: 150, varieties: "Bordo, Yaltushkovskaya" },
        { id: "tamaki", name: "Tamaki", group: "texnik", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N110 P90 K120", cycleDays: 130, varieties: "Dyubek, Izmir" },
        { id: "raps", name: "Raps (moyli)", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N150 P80 K70", cycleDays: 220, varieties: "Neman, Loris" },
        { id: "kunjut", name: "Kunjut", group: "texnik", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N70 P60 K50", cycleDays: 100, varieties: "Toshkent-122, Qora-shahzoda" },

        // OCHIQ DALA SABZAVOTLARI
        { id: "kartoshka", name: "Kartoshka", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N160 P120 K180", cycleDays: 95, varieties: "Gala, Arizona, Pikasso, Sante" },
        { id: "pomidor_dala", name: "Pomidor (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.tomato, npk: "N180 P120 K200", cycleDays: 105, varieties: "Bobkat F1, Volgogradskiy, Rio Grande" },
        { id: "bodring_dala", name: "Bodring (ochiq dala)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.cucumber, npk: "N140 P100 K160", cycleDays: 75, varieties: "O‘zbekiston-740, Orzu F1" },
        { id: "piyoz", name: "Piyoz (bosh piyoz)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N180 P120 K140", cycleDays: 130, varieties: "Istiqbol, Banko, Manas F1" },
        { id: "sabzi", name: "Sabzi", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N140 P100 K150", cycleDays: 100, varieties: "Mirzoyi sariq, Mirzoyi qizil, Shantane" },
        { id: "karam", name: "Karam (oq bosh)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N200 P120 K180", cycleDays: 110, varieties: "Saratoni, Toshkent-10, Aggressor F1" },
        { id: "gulkaram", name: "Gulkaram va Brokkoli", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N180 P110 K160", cycleDays: 85, varieties: "Snoubol, Parthenon F1" },
        { id: "baqlajon", name: "Baqlajon", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N170 P110 K180", cycleDays: 110, varieties: "Almaz, Qora shahzoda, Epic F1" },
        { id: "qalampir_shirin", name: "Shirin qalampir (bolgarskiy)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N160 P110 K180", cycleDays: 105, varieties: "Zarya, Kalifornia Wonder, Vedrana F1" },
        { id: "qalampir_achchiq", name: "Achchiq qalampir", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N140 P90 K150", cycleDays: 100, varieties: "Marg‘ilon-330, Uchqun" },
        { id: "sarimsoq", name: "Sarimsoqpiyoz (chesnok)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N140 P100 K120", cycleDays: 210, varieties: "Janubiy binafsha, Mayskiy" },
        { id: "osh_lavlagi", name: "Osh lavlagi (qizil)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N130 P90 K150", cycleDays: 95, varieties: "Bordo-237, Pablo F1" },
        { id: "turp_sholgom", name: "Turp va Sholg‘om", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N100 P70 K110", cycleDays: 70, varieties: "Marg‘ilon turpi, Namangan sholg‘omi" },
        { id: "kokatlar_dala", name: "Ko‘katlar (ukrop, kashnich, ismaloq)", group: "sabzavot", env: "Ochiq dala", img: PHOTOS.vegetable, npk: "N90 P50 K70", cycleDays: 45, varieties: "Orom, Uzbekskiy-243" },

        // ISSIQXONA EKINLARI
        { id: "pomidor_issiqxona", name: "Pomidor (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.tomato, npk: "N280 P150 K360", cycleDays: 160, varieties: "Pink Paradise F1, Alamina F1, Torry F1" },
        { id: "bodring_issiqxona", name: "Bodring (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.cucumber, npk: "N240 P130 K300", cycleDays: 120, varieties: "Multistar F1, Kuraj F1, Merenga F1" },
        { id: "qulupnay_issiqxona", name: "Qulupnay (issiqxona / ochiq dala)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.greenhouse, npk: "N140 P90 K180", cycleDays: 110, varieties: "Albion, San Andreas, Murano, Kabrillo" },
        { id: "qalampir_issiqxona", name: "Shirin qalampir (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.greenhouse, npk: "N220 P130 K280", cycleDays: 150, varieties: "Magno F1, Ferrari F1" },
        { id: "salat_issiqxona", name: "Salat bargi va ko‘katlar (issiqxona)", group: "issiqxona", env: "Issiqxona", img: PHOTOS.greenhouse, npk: "N110 P60 K120", cycleDays: 40, varieties: "Lollo Bionda, Aysberg" },

        // POLIZ EKINLARI
        { id: "qovun", name: "Qovun", group: "poliz", env: "Ochiq dala", img: PHOTOS.melon, npk: "N110 P90 K120", cycleDays: 90, varieties: "Obi novvot, Bo‘rikalla, Ko‘kcha, Amiri" },
        { id: "tarvuz", name: "Tarvuz", group: "poliz", env: "Ochiq dala", img: PHOTOS.melon, npk: "N120 P90 K130", cycleDays: 85, varieties: "Krimson Svit, Chillaki, Dolbi F1" },
        { id: "qovoq", name: "Qovoq (oshqovoq)", group: "poliz", env: "Ochiq dala", img: PHOTOS.melon, npk: "N100 P80 K110", cycleDays: 110, varieties: "Ispanskiy-73, Palov kadu" },

        // MEVALI BOG'LAR VA UZUMZORLAR
        { id: "olxori", name: "Olxo‘ri (Vengerka domashnaya)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P90 K160", cycleDays: 165, varieties: "Vengerka domashnaya, Stenli, Ispolinskaya" },
        { id: "olma", name: "Olma (intensiv va an’anaviy)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P90 K180", cycleDays: 180, varieties: "Golden Delishes, Semerenko, Fuji, Gala" },
        { id: "nok", name: "Nok", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P85 K150", cycleDays: 175, varieties: "Lesnaya krasavitsa, Konferens" },
        { id: "gilos", name: "Gilos va Olcha", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P80 K150", cycleDays: 110, varieties: "Valovye serdtse, Bahor, Revershon" },
        { id: "shaftoli_orik", name: "Shaftoli va O‘rik", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N150 P85 K160", cycleDays: 135, varieties: "Subxoni, Arzami, Elberta, Nektarin" },
        { id: "uzum", name: "Uzum (tokzor)", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N140 P100 K180", cycleDays: 160, varieties: "Kishmish qora, Husayni, Toyfi, Rizamat" },
        { id: "yongoq_bodom", name: "Yong‘oq va Bodom", group: "bog", env: "Bog‘", img: PHOTOS.orchard, npk: "N160 P100 K140", cycleDays: 180, varieties: "Chandler, Ideal, Bo‘stonliq" },

        // OZUQA EKINLARI
        { id: "beda", name: "Beda (ko‘p yillik ozuqa)", group: "don", env: "Ochiq dala", img: PHOTOS.wheatSpikes, npk: "N40 P120 K100", cycleDays: 180, varieties: "Toshkent-1, Xiva, Boygul" }
    ];

    // Har bir ekin guruhi va turi bo'yicha bosqichma-bosqich parvarish rejasi (batafsil tavsif bilan)
    function buildIndividualCarePlan(crop) {
        const d = crop.cycleDays || 120;

        if (crop.group === "issiqxona") {
            return [
                {
                    offsetDays: -5,
                    dayBadge: "Ekishdan 5 kun oldin",
                    title: "Issiqxonani tayyorlash va zararsizlantirish",
                    shortDesc: "Tuproqni tayyorlash va asosiy oziqa",
                    rowPhoto: PHOTOS.fertilizer,
                    statusType: "done",
                    statusLabel: "Bajarildi",
                    detailSteps: [
                        `Issiqxona ichidagi o‘simlik qoldiqlarini tozalang va tuproqni +16...+18°C gacha qizdiring.`,
                        `1 gektar (yoki 10 sotox hisobida) asosiy fosfor-kaliy o‘g‘itlari va biologik ildiz himoyachisini soling.`,
                        `Tomchilatib sug‘orish lentalari bosimi va filtrlarni tekshirib, namlikni bir tekis taqsimlang.`
                    ],
                    fertNorm: `${crop.npk} (bazaviy 25–30% qismi)`,
                    product: "Bioammofos + Kaliy sulfat",
                    actionType: "fert"
                },
                {
                    offsetDays: 0,
                    dayBadge: "1-kun (Ekish)",
                    title: "Ko‘chat o‘tqazish va ildiz oldirish",
                    shortDesc: "Sog‘lom ko‘chat ekish va stressni kamaytirish",
                    rowPhoto: PHOTOS.soilSeedling,
                    statusType: "upcoming",
                    statusLabel: "Eslatma",
                    detailSteps: [
                        `${crop.name} (${crop.varieties.split(',')[0]}) ko‘chatlarini ertalabki salqin soatlarda ekib, ildiz bo‘g‘zini chuqur ko‘mib yubormang.`,
                        `Ekishdan so‘ng darhol aminokislotali biostimulyator eritmasi bilan ildizdan sug‘oring.`,
                        `Kunduzgi haroratni +22...+25°C, tungi haroratni +15°C dan tushirmaslikka harakat qiling.`
                    ],
                    fertNorm: "Fosforli start + Aminokislota (1.5–2 l/ga)",
                    product: "Izabion / Aminomass",
                    actionType: "chem"
                },
                {
                    offsetDays: Math.round(d * 0.16),
                    dayBadge: `${Math.round(d * 0.16)}-kun`,
                    title: "Palakka bog‘lash va Kalsiy-Azot berish",
                    shortDesc: "Poya baquvvatligi va uchki chirish oldini olish",
                    rowPhoto: PHOTOS.greenhouse,
                    statusType: "planned",
                    statusLabel: "Ko‘rish",
                    detailSteps: [
                        `O‘simlik poyasini ehtiyotkorlik bilan ipga o‘rang va ortiqcha yon novdalarni (bachkilarni) 5–7 sm uzunlikda olib tashlang.`,
                        `Meva tugish boshlanishida uchki chirish kasalligining oldini olish uchun Kalsiy nitrat bilan fertigatsiya qiling.`,
                        `Issiqxonada havo aylanishini ta’minlab, ortiqcha namlik to‘planishiga yo‘l qo‘ymang.`
                    ],
                    fertNorm: "Kalsiy nitrat + Magniy sulfat",
                    product: "Kalsiy nitrat",
                    actionType: "fert"
                },
                {
                    offsetDays: Math.round(d * 0.35),
                    dayBadge: `${Math.round(d * 0.35)}-kun`,
                    title: "Gullash davri: Bor mikroo‘g‘iti va himoya",
                    shortDesc: "Gul to‘kilmasligi va zararkunandalar nazorati",
                    rowPhoto: PHOTOS.irrigation,
                    statusType: "planned",
                    statusLabel: "Ko‘rish",
                    detailSteps: [
                        `Gullar to‘liq ochilishi va changlanishni kuchaytirish uchun bargdan Bor mikroo‘g‘iti purkang.`,
                        `Yopiq sariq/ko‘k yopishqoq tuzoqlar orqali oqqanot va trips sonini nazorat qiling.`,
                        `Issiqxona ichki namligini 65–75% atrofida ushlab turing.`
                    ],
                    fertNorm: "Bor xelat (0.5–1 kg/ga)",
                    product: "Bor xelat + Himoya vositasi",
                    actionType: "chem"
                },
                {
                    offsetDays: Math.round(d * 0.60),
                    dayBadge: `${Math.round(d * 0.60)}-kun`,
                    title: "Meva quyilish: Kaliyli oziqlantirish va terim",
                    shortDesc: "Hosil salmog‘i, ta’mi va rangini yaxshilash",
                    rowPhoto: PHOTOS.tomato,
                    statusType: "planned",
                    statusLabel: "Ko‘rish",
                    detailSteps: [
                        `Mevalar yiriklashishi va shakar to‘plashi uchun Kaliy ulushini oshiring (K:N nisbatini oshiring).`,
                        `Pishgan hosilni muntazam yig‘ib oling — bu pastki mevalar o‘sishini tezlashtiradi.`,
                        `Kasallik belgilari sezilsa, faqat kutish muddati qisqa bo‘lgan biologik/kontakt preparatlarni qo‘llang.`
                    ],
                    fertNorm: "Kaliy sulfat / Monokaliy fosfat",
                    product: "Kaliy sulfat",
                    actionType: "fert"
                }
            ];
        }

        if (crop.group === "bog") {
            return [
                {
                    offsetDays: 0,
                    dayBadge: "1-bosqich (Bahor)",
                    title: "Shakl berish (kesish) va 1-purkash",
                    shortDesc: "Qishlagan kasallik va zararkunandalarga qarshi",
                    rowPhoto: PHOTOS.orchard,
                    statusType: "done",
                    statusLabel: "Bajarildi",
                    detailSteps: [
                        `Qurigan, singan va shox-shabbani quyosh nurini to‘sayotgan ichki novdalarni kesib tashlang.`,
                        `Kurtaklar bo‘rtishidan oldin shamolsiz, +5°C dan yuqori haroratda misli preparat yoki bordo suyuqligi purkang.`,
                        `Bog‘ atrofidagi o‘simlik qoldiqlarini maydalab yoki chiqarib tashlang.`
                    ],
                    fertNorm: `${crop.npk} (yil davomida taqsimlanadi)`,
                    product: "Mis kuporosi / Bordo",
                    actionType: "chem"
                },
                {
                    offsetDays: 22,
                    dayBadge: "22-kun",
                    title: "G‘unchalash davri: Bor va kasallik nazorati",
                    shortDesc: "Monilioz, kalmaraz va shira profilaktikasi",
                    rowPhoto: PHOTOS.fertilizer,
                    statusType: "upcoming",
                    statusLabel: "Eslatma",
                    detailSteps: [
                        `Gullar ochilishidan oldin gul kurtaklarini mustahkamlash uchun Bor va rux mikroo‘g‘itlari bilan bargdan oziqlantiring.`,
                        `Barg buralishi va shiraga qarshi o‘z vaqtida ishlov bering (gullash vaqtida asalarilarni asrang).`,
                        `Tuproq yuza qatlamini yumshatib, namlikni saqlang.`
                    ],
                    fertNorm: "Bor xelat + Fungitsid",
                    product: "Bor xelat",
                    actionType: "chem"
                },
                {
                    offsetDays: 50,
                    dayBadge: "50-kun",
                    title: "Meva tugish va 1-fertigatsiya",
                    shortDesc: "Tugunchalar to‘kilmasligi va sug‘orish",
                    rowPhoto: PHOTOS.irrigation,
                    statusType: "planned",
                    statusLabel: "Ko‘rish",
                    detailSteps: [
                        `Mevalar no‘xat kattaligiga yetganda Azot va Fosfor bilan oziqlantirib, meva to‘kilishini kamaytiring.`,
                        `Tomchilatib yoki egatlab sug‘orishda ildiz zonasini 50–60 sm chuqurlikkacha namlang.`,
                        `Meva qurtining 1-avlodiga qarshi feromon/himoya choralarini ko‘ring.`
                    ],
                    fertNorm: "Ammofos + Karbamid",
                    product: "Ammofos",
                    actionType: "irr"
                },
                {
                    offsetDays: 95,
                    dayBadge: "95-kun",
                    title: "Meva to‘lishishi: Kaliy va Kalsiy berish",
                    shortDesc: "Meva yirikligi, shirinligi va saqlanuvchanligi",
                    rowPhoto: PHOTOS.orchard,
                    statusType: "planned",
                    statusLabel: "Ko‘rish",
                    detailSteps: [
                        `Mevalar faol to‘lishish davrida Kaliy va Kalsiy bilan oziqlantiring — bu meva po‘stini mustahkamlaydi va yorilishini kamaytiradi.`,
                        `Issiq kunlarda sug‘orish oralig‘ini tuproq namligiga qarab qisqartiring.`,
                        `Hosil yig‘imidan oldin dorilash kutish muddatlariga qat’iy amal qiling.`
                    ],
                    fertNorm: "Kaliy sulfat + Kalsiy nitrat",
                    product: "Kaliy sulfat",
                    actionType: "fert"
                },
                {
                    offsetDays: d,
                    dayBadge: `${d}-kun`,
                    title: "Hosil terimi va kuzgi oziqlantirish",
                    shortDesc: "Yig‘im-terim va kelasi yil kurtaklari tayyorgarligi",
                    rowPhoto: PHOTOS.tractor,
                    statusType: "planned",
                    statusLabel: "Ko‘rish",
                    detailSteps: [
                        `Pishgan mevalarni urmasdan, bandi bilan ehtiyotkorlik bilan terib oling.`,
                        `Hosil yig‘ilgandan so‘ng daraxtning qishlashga chidamliligini oshirish uchun Fosfor va Kaliy bering.`,
                        `Kech kuzda yaxob suvi berish orqali tuproqda qishki namlik zaxirasini yarating.`
                    ],
                    fertNorm: "Fosfor + Kaliy kuzgi me’yori",
                    product: "Ammofos + Kaliy",
                    actionType: "fert"
                }
            ];
        }

        // Ochiq dala sabzavot, poliz, don va texnik ekinlar uchun individual parvarish rejasi
        return [
            {
                offsetDays: 0,
                dayBadge: "1-bosqich (Ekish)",
                title: "Yer tayyorlash va urug‘/ko‘chat ekish",
                shortDesc: `${crop.name} uchun asosiy o‘g‘it va ekish`,
                rowPhoto: PHOTOS.soilSeedling,
                statusType: "done",
                statusLabel: "Bajarildi",
                detailSteps: [
                    `Dalani tekislang, begona o‘tlardan tozalang va ${crop.npk} me’yoridagi asosiy fosfor-kaliy o‘g‘itini kiriting.`,
                    `Tavsiya etiladigan navlar (${crop.varieties}) urug‘i yoki ko‘chatini optimal chuqurlikka eking.`,
                    `Ekishdan keyin tuproq namligini 65–70% atrofida saqlang.`
                ],
                fertNorm: `${crop.npk} (30% asosiy o‘g‘it)`,
                product: "Ammofos + Urug‘lik",
                actionType: "fert"
            },
            {
                offsetDays: Math.round(d * 0.15),
                dayBadge: `${Math.round(d * 0.15)}-kun`,
                title: "Nihollash va ildizni mustahkamlash",
                shortDesc: "Nihollar holatini tekshirish va yumshatish",
                rowPhoto: crop.img,
                statusType: "upcoming",
                statusLabel: "Eslatma",
                detailSteps: [
                    `Nihollar unib chiqqach, qator oralig‘idagi qatqaloqni yumshating va zarur bo‘lsa yagonalang.`,
                    `Ildiz tizimi tez rivojlanishi va stressni yengishi uchun biostimulyator qo‘llang.`,
                    `Dastlabki zararkunandalar (barg bitlari, qandalalar, tuproq zararkunandalari) bor-yo‘qligini tekshiring.`
                ],
                fertNorm: "Biostimulyator + Engil azot",
                product: "Aminomass / Izabion",
                actionType: "chem"
            },
            {
                offsetDays: Math.round(d * 0.35),
                dayBadge: `${Math.round(d * 0.35)}-kun`,
                title: "1-kompleks oziqlantirish va parvarish",
                shortDesc: "Vegetativ o‘sish va begona o‘tlarga qarshi",
                rowPhoto: PHOTOS.fertilizer,
                statusType: "planned",
                statusLabel: "Ko‘rish",
                detailSteps: [
                    `${crop.name} jadal o‘sish bosqichida 1-azotli yoki kompleks o‘g‘itlashni o‘tkazing.`,
                    `Begona o‘tlarga qarshi mexanik kultivatsiya yoki ruxsat etilgan gerbitsid qo‘llang.`,
                    `O‘g‘itlashdan keyin ekinni o‘z me’yorida sug‘orib, oziqa moddalarni ildizga yetkazing.`
                ],
                fertNorm: "Azotli o‘g‘it (Karbamid / Selitra)",
                product: "Karbamid / Ammiakli selitra",
                actionType: "fert"
            },
            {
                offsetDays: Math.round(d * 0.60),
                dayBadge: `${Math.round(d * 0.60)}-kun`,
                title: "Gullash – Hosil tugish va sug‘orish",
                shortDesc: "Hosil tugishni qo‘llab-quvvatlash",
                rowPhoto: PHOTOS.irrigation,
                statusType: "planned",
                statusLabel: "Ko‘rish",
                detailSteps: [
                    `Gullash va hosil tugish davrida o‘simlikning suv va kaliyga bo‘lgan ehtiyoji ortadi — namlikni keskin pasaytirib yubormang.`,
                    `Gul va tugunchalar to‘kilishini kamaytirish uchun kaliy va mikroelementlar bilan oziqlantiring.`,
                    `Kasallik va zararkunandalarni muntazam ko‘zdan kechiring.`
                ],
                fertNorm: "Kaliy + Fosfor + Mikroelementlar",
                product: "NPK + Sug‘orish tizimi",
                actionType: "irr"
            },
            {
                offsetDays: Math.round(d * 0.88),
                dayBadge: `${Math.round(d * 0.88)}-kun`,
                title: "Pishish va hosil yig‘im-terimiga tayyorgarlik",
                shortDesc: "Hosilni nobudgarchiliksiz yig‘ib olish",
                rowPhoto: PHOTOS.tractor,
                statusType: "planned",
                statusLabel: "Ko‘rish",
                detailSteps: [
                    `Hosil pishish arafasida ortiqcha azot berishni to‘xtating va sug‘orishni me’yorlashtiring.`,
                    `O‘rim-terim texnikasi, qoplar yoki saqlash joylarini oldindan tayyorlang.`,
                    `Ob-havo ochiq va quruq kunlarda hosilni yig‘ib oling.`
                ],
                fertNorm: "Kaliy sulfat (sifat uchun)",
                product: "Qoplar va jihozlar",
                actionType: "goods"
            }
        ];
    }

    const CROP_MAP = {};
    ALL_46_CROPS.forEach(c => {
        CROP_MAP[c.id] = { ...c, plan: buildIndividualCarePlan(c) };
    });

    // -------------------------------------------------------------------------
    // HOLAT (STATE)
    // -------------------------------------------------------------------------
    let calState = {
        activeTab: 'monthly', // 'monthly' | 'my_fields' | 'alerts' | 'catalog'
        selectedGroup: 'all',
        cropSearch: '',
        selectedCropId: 'kuzgi_bugdoy',
        activeFieldId: null,
        viewYear: 2026,
        viewMonth: 11, // Dekabr 2026
        selectedDayNum: 13,
        fields: [],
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
            if (calState.fields.length > 0) calState.activeFieldId = calState.fields[0].id;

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

    function formatShortDayMonth(dateObj) {
        return `${dateObj.getDate()}-${MONTHS_SHORT[dateObj.getMonth()]}`;
    }

    function buildAllFieldTasks() {
        const tasks = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        calState.fields.forEach(field => {
            const tpl = CROP_MAP[field.cropId] || CROP_MAP.kuzgi_bugdoy;
            tpl.plan.forEach((item, idx) => {
                const taskDate = addDaysToDate(field.plantedDate, item.offsetDays);
                taskDate.setHours(0, 0, 0, 0);
                const taskId = `${field.id}_p_${idx}`;
                const isDone = calState.doneTaskIds.includes(taskId);
                const diffDays = Math.round((taskDate - today) / (1000 * 60 * 60 * 24));

                tasks.push({
                    taskId,
                    fieldId: field.id,
                    cropId: field.cropId,
                    cropName: tpl.name,
                    area: field.area,
                    variety: field.variety || tpl.varieties.split(',')[0],
                    plantedDate: field.plantedDate,
                    location: `${field.district}, ${field.region}`,
                    dateObj: taskDate,
                    dateStr: taskDate.toISOString().slice(0, 10),
                    dayBadge: item.dayBadge,
                    diffDays,
                    title: item.title,
                    shortDesc: item.shortDesc,
                    rowPhoto: item.rowPhoto || tpl.img,
                    statusType: item.statusType,
                    statusLabel: item.statusLabel,
                    detailSteps: item.detailSteps,
                    fertNorm: item.fertNorm,
                    product: item.product,
                    actionType: item.actionType,
                    isDone
                });
            });
        });

        return tasks.sort((a, b) => a.dateObj - b.dateObj);
    }

    // -------------------------------------------------------------------------
    // BILDIRISHNOMA VA TELEGRAM XABAR YUBORISH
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
            if (typeof window.showToast === 'function') window.showToast("Brauzerdan bildirishnomaga ruxsat bering");
        }
    };

    window.sendTestAgroNotification = function () {
        const allTasks = buildAllFieldTasks();
        const nextTask = allTasks.find(t => !t.isDone) || allTasks[0];
        const crop = CROP_MAP[calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;

        const title = `🌱 Bog‘bon Agro-Kalendar`;
        const body = nextTask
            ? `${nextTask.cropName} (${nextTask.area} ga): ${nextTask.title} — ${nextTask.shortDesc}`
            : `${crop.name} parvarish rejasi bo‘yicha bildirishnomalar faol!`;

        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body });
        }
        if (typeof window.showToast === 'function') window.showToast("Bildirishnoma yuborildi!");
    };

    window.sendAgroScheduleToTelegram = function (e) {
        if (e) e.preventDefault();
        const inp = document.getElementById('agroNotifyPhoneInput');
        const phone = inp ? inp.value.trim() : calState.notifyPrefs.telegramPhone;
        if (!phone) {
            if (typeof window.showToast === 'function') window.showToast("Telefon yoki Telegram username kiriting");
            return;
        }
        calState.notifyPrefs.telegramPhone = phone;
        saveCalendarStorage();

        const crop = CROP_MAP[calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        const lines = crop.plan.map((p, i) => `${i + 1}. ${p.dayBadge}: ${p.title}`).join('%0A');
        const text = `🌱 *Bog‘bon Agro-Kalendar*%0A🌿 Ekin: *${crop.name}* (${crop.npk})%0A📞 Aloqa: ${encodeURIComponent(phone)}%0A%0A${lines}`;
        window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${text}`, '_blank');
        if (typeof window.showToast === 'function') window.showToast("Telegram’ga yuborish oynasi ochildi!");
    };

    // -------------------------------------------------------------------------
    // BATAFSIL PARVARISH TOPSHIRIG'I MODALI (BOSQICH YOKI EKIN UCHUN)
    // -------------------------------------------------------------------------
    window.openTaskDetailModal = function (cropId, stepIndex, taskId) {
        let modal = document.getElementById('agroTaskDetailModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agroTaskDetailModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5';
            modal.onclick = function (e) {
                if (e.target === modal) modal.classList.add('hidden');
            };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');

        let crop = CROP_MAP[cropId] || CROP_MAP[calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
        let step = crop.plan[stepIndex] || crop.plan[0];
        let extraMeta = "";

        if (taskId) {
            const found = buildAllFieldTasks().find(t => t.taskId === taskId);
            if (found) {
                crop = CROP_MAP[found.cropId] || crop;
                step = {
                    dayBadge: `${formatShortDayMonth(found.dateObj)} (${found.dayBadge})`,
                    title: found.title,
                    shortDesc: found.shortDesc,
                    detailSteps: found.detailSteps,
                    fertNorm: found.fertNorm,
                    product: found.product,
                    actionType: found.actionType
                };
                extraMeta = `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#0F6B36] text-[11px] font-extrabold">${found.cropName} • ${found.area} ga • ${found.location}</span>`;
            }
        }

        const stepsHtml = (step.detailSteps || []).map((txt, i) => `
            <li class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <span class="w-5 h-5 rounded-full bg-[#E8F5E9] text-[#0F6B36] font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">${i + 1}</span>
                <span>${txt}</span>
            </li>
        `).join('');

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-[#DCEAD9] overflow-hidden max-h-[90vh] flex flex-col">
                <div class="px-5 py-4 bg-[#F4F9F4] border-b border-[#DCEAD9] flex items-center justify-between gap-2">
                    <div class="space-y-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="px-2.5 py-0.5 rounded-full bg-[#0F6B36] text-white text-[11px] font-extrabold">${step.dayBadge}</span>
                            <span class="text-xs font-extrabold text-[#0F6B36]">${crop.name}</span>
                            ${extraMeta}
                        </div>
                        <h3 class="text-base sm:text-lg font-black text-slate-900">${step.title}</h3>
                    </div>
                    <button type="button" onclick="document.getElementById('agroTaskDetailModal').classList.add('hidden')"
                            class="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="p-5 overflow-y-auto space-y-4">
                    <div class="p-3.5 rounded-2xl bg-[#F9FCF8] border border-[#DCEAD9] space-y-2.5">
                        <div class="text-xs font-black text-slate-900 uppercase tracking-wide">Batafsil nima qilish kerak:</div>
                        <ul class="space-y-2.5">${stepsHtml}</ul>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div class="p-3 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9]">
                            <div class="text-[10px] font-bold text-slate-500">Tavsiya etilgan me’yor</div>
                            <div class="font-black text-slate-900 mt-0.5">${step.fertNorm || crop.npk}</div>
                        </div>
                        <div class="p-3 rounded-xl bg-[#EFF6EE] border border-[#DCEAD9]">
                            <div class="text-[10px] font-bold text-slate-500">Kerakli vosita / mahsulot</div>
                            <div class="font-black text-[#0F6B36] mt-0.5">${step.product || "O‘g‘it va himoya vositasi"}</div>
                        </div>
                    </div>

                    <div class="flex items-center justify-end gap-2 pt-2">
                        <button type="button" onclick="document.getElementById('agroTaskDetailModal').classList.add('hidden')"
                                class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold">
                            Yopish
                        </button>
                        <button type="button" onclick="document.getElementById('agroTaskDetailModal').classList.add('hidden'); window.navigateFromAgroTask('${step.actionType || 'fert'}');"
                                class="px-5 py-2.5 rounded-xl bg-[#0F6B36] hover:bg-[#094E26] text-white text-xs font-extrabold">
                            Katalog / Kalkulyatorga o‘tish →
                        </button>
                    </div>
                </div>
            </div>
        `;
    };

    // -------------------------------------------------------------------------
    // ASOSIY UI RENDER (2-RASMDAGI TUZILISH VA RANGLAR)
    // -------------------------------------------------------------------------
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

        const weather = window.BOGBON_WEATHER || {};
        const activeField = calState.fields.find(f => f.id === calState.activeFieldId) || calState.fields[0] || null;
        const regionLabel = activeField?.region || weather.regionName || "Toshkent viloyati";

        const allTasks = buildAllFieldTasks();
        const doneCount = allTasks.filter(t => t.isDone).length;
        const pendingCount = allTasks.length - doneCount;

        const primaryAlert = (weather.alerts && weather.alerts[0]) || {
            title: "Bugungi ob-havo dala ishlariga qulay sharoit yaratmoqda!"
        };

        // O'ng yuqoridagi TO'Q YASHIL ZUMRAD RANG "10 kunlik ob-havo" vidjeti (2-rasm)
        const curTemp = weather.current ? `${weather.current.temp > 0 ? '+' : ''}${weather.current.temp}°C` : "+12°C";
        const curCond = weather.current?.conditionText || "Qisman bulutli";
        const curHum = weather.current?.humidity ?? 65;
        const curWind = weather.current?.windSpeed ?? 8;
        const curRain = weather.daily?.precipitation_sum?.[0] ?? 0;

        const miniDays = ["Bugun", "Du", "Se", "Ch", "Pa"];
        const miniIcons = ["fa-sun text-amber-300", "fa-cloud-rain text-sky-300", "fa-cloud text-slate-200", "fa-sun text-amber-300", "fa-cloud-sun text-amber-200"];
        const miniHighs = weather.daily?.temperature_2m_max?.slice(0, 5).map(v => `${Math.round(v) > 0 ? '+' : ''}${Math.round(v)}°`) || ["+12°", "+10°", "+11°", "+14°", "+13°"];
        const miniLows = weather.daily?.temperature_2m_min?.slice(0, 5).map(v => `${Math.round(v) > 0 ? '+' : ''}${Math.round(v)}°`) || ["+7°", "+5°", "+6°", "+7°", "+8°"];

        const emeraldWeatherCardHtml = `
            <div class="rounded-2xl p-4 sm:p-5 text-white shadow-lg space-y-4"
                 style="background: linear-gradient(145deg, #16803C 0%, #0D5C2B 55%, #073B1B 100%);">
                <div class="flex items-center justify-between gap-2">
                    <h3 class="text-sm sm:text-base font-black tracking-tight">10 kunlik ob-havo</h3>
                    <button type="button" onclick="window.open10DayAgroAdviceModal()"
                            class="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold transition">
                        Batafsil →
                    </button>
                </div>

                <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-2xl text-amber-300 shrink-0">
                            <i class="fa-solid fa-cloud-sun"></i>
                        </div>
                        <div>
                            <div class="text-2xl sm:text-3xl font-black leading-none">${curTemp}</div>
                            <div class="text-xs font-semibold text-emerald-100 mt-1">${curCond}</div>
                            <div class="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-black/25 text-[10px] font-bold text-emerald-50">
                                <i class="fa-solid fa-location-dot text-emerald-300"></i>
                                <span>${regionLabel}</span>
                            </div>
                        </div>
                    </div>

                    <div class="text-[11px] space-y-1 text-emerald-100 font-semibold border-l border-white/15 pl-3">
                        <div>Namlik: <strong class="text-white">${curHum}%</strong></div>
                        <div>Shamol: <strong class="text-white">${curWind} km/soat</strong></div>
                        <div>Yog‘in: <strong class="text-white">${Number(curRain).toFixed(0)} mm</strong></div>
                    </div>
                </div>

                <div class="grid grid-cols-5 gap-1.5 pt-2 border-t border-white/15 text-center text-[11px]">
                    ${miniDays.map((lbl, idx) => `
                        <div class="rounded-xl py-2 px-1 ${idx === 0 ? 'bg-white/20 font-black' : 'bg-white/5'} space-y-1">
                            <div class="text-[10px] text-emerald-100">${lbl}</div>
                            <i class="fa-solid ${miniIcons[idx]} text-sm"></i>
                            <div class="font-extrabold text-white">${miniHighs[idx]}</div>
                            <div class="text-[10px] text-emerald-200">${miniLows[idx]}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        // O'ng o'rtada: Fermer uchun maslahat kartasi (2-rasm)
        const farmerTipCardHtml = `
            <div class="bg-[#EEF7EE] rounded-2xl border border-[#D4EBD3] p-4 flex items-start gap-3 shadow-2xs">
                <div class="w-8 h-8 rounded-xl bg-amber-100 text-amber-500 flex items-center justify-center text-base shrink-0 mt-0.5">
                    <i class="fa-solid fa-lightbulb"></i>
                </div>
                <div class="space-y-0.5">
                    <h4 class="text-xs sm:text-sm font-black text-slate-900">Fermer uchun maslahat</h4>
                    <p class="text-[11px] sm:text-xs text-slate-700 leading-snug">
                        Yaqin kunlarda yog‘ingarchilik kutilmoqda. Sug‘orish rejasini qayta ko‘rib chiqing.
                    </p>
                </div>
            </div>
        `;

        // O'ng pastda: "Sog‘lom hosil uchun to‘g‘ri agrotexnika!" rasm-kartasi -> bosganda Umumiy kalendar (ekinlarni tanlash) ochiladi
        const healthyCropBannerHtml = `
            <div onclick="window.openCatalogView()" role="button" tabindex="0"
                 class="relative rounded-2xl overflow-hidden min-h-[155px] flex flex-col justify-end p-4 text-white shadow-md cursor-pointer group">
                <img src="${PHOTOS.sproutCard}" alt="Sog‘lom hosil uchun to‘g‘ri agrotexnika"
                     class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500">
                <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent"></div>
                <div class="relative z-10 space-y-2.5">
                    <h4 class="text-sm sm:text-base font-black leading-snug">
                        Sog‘lom hosil uchun <br>to‘g‘ri agrotexnika!
                    </h4>
                    <button type="button" onclick="event.stopPropagation(); window.openCatalogView();"
                            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold shadow-sm transition">
                        <span>Maslahatlarni o‘qish</span>
                        <i class="fa-solid fa-arrow-right text-[10px]"></i>
                    </button>
                </div>
            </div>
        `;

        // Oylik kalendar kataklari (2-rasmdagi kabi bajarilgan/muddati yaqin/kutilmoqda nuqtalari bilan)
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        let calCellsHtml = WEEKDAYS_SHORT.map(d =>
            `<div class="text-center text-[11px] font-bold text-slate-400 py-1">${d}</div>`
        ).join('');
        for (let i = 0; i < startWeekday; i++) calCellsHtml += `<div></div>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const isSelected = calState.selectedDayNum === day;
            const isReminderDay = day === 16;
            const isPlannedDay = day === 20;

            let cls = "hover:bg-emerald-50 text-slate-700 font-semibold";
            let dotHtml = "";

            if (isSelected) {
                cls = "bg-[#16803C] text-white font-black shadow-sm";
            } else if (isReminderDay) {
                cls = "bg-[#FFF8E1] text-slate-900 font-extrabold ring-1 ring-amber-300";
                dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>`;
            } else if (isPlannedDay) {
                cls = "bg-sky-50 text-sky-900 font-bold";
                dotHtml = `<span class="w-1.5 h-1.5 rounded-full bg-sky-500"></span>`;
            }

            calCellsHtml += `
                <button type="button" onclick="window.selectAgroCalendarDay(${day})"
                        class="h-8 rounded-lg text-xs flex flex-col items-center justify-center transition ${cls}">
                    <span>${day}</span>
                    ${dotHtml}
                </button>
            `;
        }

        // ---------------------------------------------------------------------
        // CHAP / MARKAZIY ISH MAYDONI (TABLAR BO'YICHA)
        // ---------------------------------------------------------------------
        let leftMainHtml = '';

        // 1) OYLAR BO'YICHA REJA (2-rasmdagi asosiy ko'rinish)
        if (calState.activeTab === 'monthly') {
            const previewCrop = CROP_MAP[activeField?.cropId || calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;
            const sampleRows = activeField
                ? allTasks.slice(0, 5).map(t => ({
                    dateTxt: formatShortDayMonth(t.dateObj),
                    title: t.title,
                    sub: t.shortDesc,
                    img: t.rowPhoto,
                    dotColor: t.isDone ? "bg-[#16803C]" : t.statusType === "upcoming" ? "bg-amber-400" : "bg-sky-500",
                    badgeText: t.isDone ? "Bajarildi ✓" : t.statusType === "upcoming" ? "Eslatma" : "Ko‘rish",
                    badgeCls: t.isDone
                        ? "bg-[#E8F5E9] text-[#16803C] border border-emerald-200"
                        : t.statusType === "upcoming"
                            ? "bg-[#FFF8E1] text-amber-800 border border-amber-200"
                            : "bg-sky-50 text-sky-700 border border-sky-200",
                    onClick: `window.openTaskDetailModal('${t.cropId}', 0, '${t.taskId}')`
                }))
                : [
                    { dateTxt: "13-dekabr", title: "Bug‘doy holatini kuzatish", sub: "O‘simlik rivojlanishini tekshiring", img: PHOTOS.wheatSpikes, dotColor: "bg-[#16803C]", badgeText: "Bajarildi ✓", badgeCls: "bg-[#E8F5E9] text-[#16803C] border border-emerald-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 0)` },
                    { dateTxt: "16-dekabr", title: "Dala holatini tekshirish", sub: "Tuproq namligini baholang", img: PHOTOS.soilSeedling, dotColor: "bg-amber-400", badgeText: "Eslatma", badgeCls: "bg-[#FFF8E1] text-amber-800 border border-amber-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 1)` },
                    { dateTxt: "20-dekabr", title: "Keyingi agrotexnik ish", sub: "Sharoitga qarab rejalashtiriladi", img: PHOTOS.tractor, dotColor: "bg-sky-500", badgeText: "Ko‘rish", badgeCls: "bg-sky-50 text-sky-700 border border-sky-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 2)` },
                    { dateTxt: "25-dekabr", title: "O‘g‘itlash", sub: "Hosildorlikni oshirish uchun", img: PHOTOS.fertilizer, dotColor: "bg-slate-400", badgeText: "Ko‘rish", badgeCls: "bg-slate-50 text-slate-700 border border-slate-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 3)` },
                    { dateTxt: "28-dekabr", title: "Sug‘orish nazorati", sub: "Tuproq namligini tekshiring", img: PHOTOS.irrigation, dotColor: "bg-slate-400", badgeText: "Ko‘rish", badgeCls: "bg-slate-50 text-slate-700 border border-slate-200", onClick: `window.openTaskDetailModal('kuzgi_bugdoy', 4)` }
                ];

            leftMainHtml = `
                <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <!-- Oylik taqvim -->
                    <div class="md:col-span-5 bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-3 shadow-2xs">
                        <div class="flex items-center justify-between">
                            <button type="button" onclick="window.shiftAgroCalendarMonth(-1)" class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 text-xs">
                                <i class="fa-solid fa-chevron-left"></i>
                            </button>
                            <span class="text-sm font-black text-slate-900">
                                ${MONTHS_UZ[calState.viewMonth]} ${calState.viewYear} <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 ml-0.5"></i>
                            </span>
                            <button type="button" onclick="window.shiftAgroCalendarMonth(1)" class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 text-xs">
                                <i class="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>

                        <div class="grid grid-cols-7 gap-1">${calCellsHtml}</div>

                        <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500">
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-[#16803C]"></span>Bajarilgan</span>
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-400"></span>Muddati yaqin</span>
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-500"></span>Kutilmoqda</span>
                        </div>
                    </div>

                    <!-- Rejalashtirilgan ishlar -->
                    <div class="md:col-span-7 bg-white rounded-2xl border border-[#DCEAD9] p-4 space-y-2.5 shadow-2xs">
                        <div class="flex items-center justify-between pb-1">
                            <h4 class="text-sm sm:text-base font-black text-slate-900">Rejalashtirilgan ishlar</h4>
                            <button type="button" onclick="window.openCatalogView()" class="text-[11px] font-extrabold text-[#16803C] hover:underline">
                                ${previewCrop.name} →
                            </button>
                        </div>

                        <div class="space-y-2">
                            ${sampleRows.map(r => `
                                <div class="flex items-center justify-between gap-2.5 py-2 border-b border-slate-100 last:border-b-0">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <span class="w-2.5 h-2.5 rounded-full ${r.dotColor} shrink-0"></span>
                                        <span class="text-[11px] font-extrabold text-slate-700 w-16 shrink-0">${r.dateTxt}</span>
                                        <img src="${r.img}" alt="${r.title}" class="w-11 h-8 rounded-lg object-cover shrink-0">
                                        <div class="min-w-0">
                                            <div class="text-xs font-extrabold text-slate-900 truncate">${r.title}</div>
                                            <div class="text-[10px] text-slate-500 truncate">${r.sub}</div>
                                        </div>
                                    </div>
                                    <button type="button" onclick="${r.onClick}"
                                            class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold shrink-0 transition ${r.badgeCls}">
                                        ${r.badgeText}
                                    </button>
                                </div>
                            `).join('')}
                        </div>

                        <button type="button" onclick="window.openCatalogView()"
                                class="mt-2 w-full py-2.5 px-4 rounded-xl bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white text-xs font-extrabold flex items-center justify-center gap-2 transition">
                            <i class="fa-solid fa-leaf"></i>
                            <span>Barcha ishlar va tavsiyalarni ko‘rish</span>
                            <i class="fa-solid fa-arrow-right text-[11px]"></i>
                        </button>
                    </div>
                </div>
            `;
        }
        // 2) MENING DALALARIM (DALA QO'SHILGANDA REJADAGI ISHLAR RO'YXATI CHIQADI)
        else if (calState.activeTab === 'my_fields') {
            if (calState.fields.length === 0) {
                leftMainHtml = `
                    <div class="bg-white rounded-2xl border border-[#DCEAD9] p-7 text-center space-y-3 shadow-2xs">
                        <div class="w-12 h-12 rounded-2xl bg-[#E8F5E9] text-[#16803C] flex items-center justify-center text-xl mx-auto">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <h4 class="text-base font-black text-slate-900">Hali dalangiz qo‘shilmagan</h4>
                        <p class="text-xs text-slate-600 max-w-md mx-auto">
                            46 ta ochiq dala va issiqxona ekinlaridan birini tanlab, maydon va ekilgan sanani kiriting — rejadagi ishlar ro‘yxati va barcha ko‘rsatkichlar avtomatik yangilanadi.
                        </p>
                        <div class="flex flex-wrap justify-center gap-2 pt-1">
                            <button type="button" onclick="window.openAddFieldModal()"
                                    class="px-5 py-2.5 rounded-full bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold transition">
                                + Dala qo‘shish
                            </button>
                            <button type="button" onclick="window.openCatalogView()"
                                    class="px-4 py-2.5 rounded-full bg-[#EEF6EE] text-[#16803C] text-xs font-extrabold border border-[#D4EBD3]">
                                O‘simlik tanlash (46 ekin)
                            </button>
                        </div>
                    </div>
                `;
            } else {
                const fieldCrop = CROP_MAP[activeField.cropId] || CROP_MAP.kuzgi_bugdoy;
                const fieldTasks = allTasks.filter(t => t.fieldId === activeField.id);

                leftMainHtml = `
                    <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 space-y-4 shadow-2xs">
                        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                            <div class="flex items-center gap-3">
                                <img src="${fieldCrop.img}" alt="${fieldCrop.name}" class="w-12 h-12 rounded-xl object-cover">
                                <div>
                                    <h4 class="text-sm sm:text-base font-black text-slate-900">${fieldCrop.name} — ${activeField.area} ga</h4>
                                    <p class="text-[11px] text-slate-500">Ekilgan: <strong>${activeField.plantedDate}</strong> • Nav: <strong>${activeField.variety || fieldCrop.varieties.split(',')[0]}</strong> • ${activeField.district}</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                <button type="button" onclick="window.openAddFieldModal()" class="px-3 py-1.5 rounded-xl bg-[#EEF6EE] text-[#16803C] text-xs font-extrabold">+ Dala qo‘shish</button>
                                <button type="button" onclick="window.deleteFarmerField('${activeField.id}')" class="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-400 hover:text-rose-600">O‘chirish</button>
                            </div>
                        </div>

                        <div class="space-y-2">
                            ${fieldTasks.map((t, idx) => `
                                <div class="p-3 rounded-xl border ${t.isDone ? 'bg-slate-50 border-slate-200' : 'bg-[#FAFCFA] border-[#DCEAD9]'} flex items-center justify-between gap-2.5">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <input type="checkbox" ${t.isDone ? 'checked' : ''} onchange="window.toggleAgroTaskDone('${t.taskId}')"
                                               class="w-4 h-4 accent-[#16803C] cursor-pointer shrink-0">
                                        <img src="${t.rowPhoto}" alt="${t.title}" class="w-11 h-9 rounded-lg object-cover shrink-0">
                                        <div class="min-w-0">
                                            <div class="text-[10px] font-extrabold text-[#16803C]">${formatShortDayMonth(t.dateObj)} • ${t.dayBadge}</div>
                                            <div class="text-xs sm:text-sm font-extrabold text-slate-900 truncate ${t.isDone ? 'line-through text-slate-400' : ''}">${t.title}</div>
                                            <div class="text-[11px] text-slate-500 truncate">${t.shortDesc}</div>
                                        </div>
                                    </div>
                                    <button type="button" onclick="window.openTaskDetailModal('${t.cropId}', ${idx}, '${t.taskId}')"
                                            class="px-3 py-1.5 rounded-xl bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white text-xs font-extrabold shrink-0 transition">
                                        Batafsil →
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        }
        // 3) O'SIMLIK TANLASH KATALOGI (3-RASMGA O'XSHASH YASHIL-OQISH FONDA, HAR BIR EKIN UCHUN INDIVIDUAL PARVARISH REJASI)
        else if (calState.activeTab === 'catalog') {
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

            let currentCrop = CROP_MAP[calState.selectedCropId] || ALL_46_CROPS[0];
            if (filtered.length > 0 && !filtered.some(c => c.id === currentCrop.id)) {
                currentCrop = CROP_MAP[filtered[0].id];
                calState.selectedCropId = currentCrop.id;
            }

            const optsHtml = filtered.map(c =>
                `<option value="${c.id}" ${c.id === currentCrop.id ? 'selected' : ''}>${c.name} (${c.env})</option>`
            ).join('');

            leftMainHtml = `
                <div class="rounded-2xl p-4 sm:p-5 space-y-3.5 border border-[#C8E6C9] shadow-2xs"
                     style="background: linear-gradient(180deg, #F2FAF2 0%, #E6F4E6 100%);">
                    <div class="flex flex-wrap gap-1.5">
                        ${groups.map(g => `
                            <button type="button" onclick="window.setAgroCalendarGroup('${g.id}')"
                                    class="px-3 py-1 rounded-full text-[11px] font-extrabold transition ${calState.selectedGroup === g.id ? 'bg-[#16803C] text-white shadow-2xs' : 'bg-white/90 text-[#0F4C24] hover:bg-white border border-[#C8E6C9]'}">
                                ${g.label}
                            </button>
                        `).join('')}
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input type="text" value="${calState.cropSearch}" oninput="window.searchAgroCalendarCrop(this.value)"
                               placeholder="46 ta ekin ichidan qidirish..."
                               class="sm:col-span-5 px-3.5 py-2 rounded-xl bg-white border border-[#C8E6C9] text-xs font-semibold text-slate-900 outline-none focus:border-[#16803C]">
                        <select onchange="window.selectGeneralCalendarCrop(this.value)"
                                class="sm:col-span-7 px-3.5 py-2 rounded-xl bg-white border border-[#C8E6C9] text-xs font-extrabold text-slate-900 outline-none focus:border-[#16803C]">
                            ${optsHtml || '<option>Ekin topilmadi</option>'}
                        </select>
                    </div>

                    <div class="p-3.5 rounded-2xl bg-white/95 border border-[#C8E6C9] flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <img src="${currentCrop.img}" alt="${currentCrop.name}" class="w-12 h-12 rounded-xl object-cover shrink-0">
                            <div>
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="text-sm font-black text-slate-900">${currentCrop.name}</span>
                                    <span class="px-2 py-0.5 rounded-full bg-[#EEF7EE] text-[#16803C] text-[10px] font-extrabold">${currentCrop.env}</span>
                                </div>
                                <p class="text-[11px] text-slate-600 mt-0.5">
                                    NPK: <strong>${currentCrop.npk}</strong> • Navlar: ${currentCrop.varieties}
                                </p>
                            </div>
                        </div>

                        <button type="button" onclick="window.openAddFieldModal(null, '${currentCrop.id}')"
                                class="px-4 py-2 rounded-xl bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold transition shrink-0">
                            + Dalaga qo‘shish
                        </button>
                    </div>

                    <div class="space-y-2 max-h-[340px] overflow-y-auto custom-scroll pr-1">
                        ${currentCrop.plan.map((st, idx) => `
                            <div class="p-3 rounded-xl bg-white/95 border border-[#DCEAD9] hover:border-[#16803C] flex items-center justify-between gap-2.5 transition">
                                <div class="min-w-0">
                                    <div class="text-[10px] font-extrabold text-[#16803C]">${idx + 1}-bosqich • ${st.dayBadge}</div>
                                    <div class="text-xs sm:text-sm font-black text-slate-900">${st.title}</div>
                                    <div class="text-[11px] text-slate-600">${st.shortDesc}</div>
                                </div>
                                <button type="button" onclick="window.openTaskDetailModal('${currentCrop.id}', ${idx})"
                                        class="px-3 py-1.5 rounded-xl bg-[#EEF7EE] hover:bg-[#16803C] text-[#16803C] hover:text-white text-xs font-extrabold shrink-0 transition">
                                    Batafsil →
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        // 4) AGRO-ESLATMALAR VA BILDIRISHNOMA YUBORISH
        else if (calState.activeTab === 'alerts') {
            const notifGranted = ('Notification' in window) && Notification.permission === 'granted' && calState.notifyPrefs.browserEnabled;
            leftMainHtml = `
                <div class="bg-white rounded-2xl border border-[#DCEAD9] p-4 sm:p-5 space-y-4 shadow-2xs">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#16803C] flex items-center justify-center text-lg">
                            <i class="fa-solid fa-bell"></i>
                        </div>
                        <div>
                            <h4 class="text-sm sm:text-base font-black text-slate-900">Agro-bildirishnomalar va eslatmalar</h4>
                            <p class="text-[11px] text-slate-500">Ekin parvarishi va muddati kelgan ishlar bo‘yicha xabar yuborish</p>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl bg-[#F4F9F4] border border-[#DCEAD9] flex items-center justify-between gap-2">
                        <div class="text-xs">
                            <div class="font-extrabold text-slate-900">Telefon / Brauzer Push-bildirishnoma</div>
                            <div class="text-[11px] text-slate-600">${notifGranted ? '✅ Bildirishnomalar faollashtirilgan' : 'Ekranga eslatma xabar yuborishni yoqing'}</div>
                        </div>
                        ${notifGranted
                            ? `<button type="button" onclick="window.sendTestAgroNotification()" class="px-3.5 py-2 rounded-xl bg-[#16803C] text-white text-xs font-extrabold shrink-0">Xabar yuborish</button>`
                            : `<button type="button" onclick="window.enableAgroBrowserNotifications()" class="px-4 py-2 rounded-xl bg-[#16803C] hover:bg-[#116530] text-white text-xs font-extrabold shrink-0">Yoqish</button>`
                        }
                    </div>

                    <form onsubmit="window.sendAgroScheduleToTelegram(event)" class="p-3.5 rounded-xl bg-[#F4F9F4] border border-[#DCEAD9] space-y-2 text-xs">
                        <div class="font-extrabold text-slate-900">Telegram’ga reja yuborish</div>
                        <div class="flex gap-2">
                            <input type="text" id="agroNotifyPhoneInput" value="${calState.notifyPrefs.telegramPhone}"
                                   placeholder="+998 90 123 45 67 yoki @username"
                                   class="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold outline-none focus:border-[#16803C]">
                            <button type="submit" class="px-4 py-2 rounded-xl bg-[#0088cc] hover:bg-[#0077b5] text-white font-extrabold shrink-0">
                                Yuborish
                            </button>
                        </div>
                    </form>
                </div>
            `;
        }

        const regions = window.BOGBON_UZ_REGIONS || { "Toshkent viloyati": {}, "Samarqand viloyati": {} };
        const regOpts = Object.keys(regions).map(r => `<option value="${r}" ${r === regionLabel ? 'selected' : ''}>${r}</option>`).join('');

        section.innerHTML = `
            <div class="bg-[#F6FAF5] rounded-[28px] border border-[#DCEAD9] shadow-md overflow-hidden">
                <!-- 1. YUQORI HERO BANNER + HUD KARTA (2-RASM) -->
                <div class="relative min-h-[270px] sm:min-h-[300px] flex items-center p-5 sm:p-7 overflow-hidden">
                    <img src="${PHOTOS.heroFarmer}" alt="Dalada planshetli fermer"
                         class="absolute inset-0 w-full h-full object-cover object-center">
                    <div class="absolute inset-0 bg-gradient-to-r from-[#F6F9F2]/95 via-[#F6F9F2]/65 to-transparent"></div>

                    <div class="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                        <div class="lg:col-span-6 space-y-3">
                            <h2 class="text-3xl sm:text-[40px] font-black text-slate-900 leading-[1.08]">
                                Bog‘bon <br>
                                <span class="text-[#16803C]">Agro-kalendar</span>
                            </h2>
                            <p class="text-xs sm:text-sm font-semibold text-slate-700 max-w-sm">
                                Ekinlaringiz uchun eng yaxshi vaqt va to‘g‘ri tavsiyalar
                            </p>
                            <div class="pt-1">
                                <button type="button" onclick="window.openCatalogView()"
                                        class="px-5 py-2.5 rounded-full bg-[#16803C] hover:bg-[#116530] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md transition">
                                    <span>Batafsil ko‘rish</span>
                                    <i class="fa-solid fa-arrow-right"></i>
                                </button>
                            </div>
                        </div>

                        <div class="lg:col-span-6">
                            <div class="bg-white/90 backdrop-blur-md rounded-2xl border border-white p-4 shadow-xl space-y-3 max-w-md ml-auto">
                                <div class="flex items-center justify-between gap-2">
                                    <div class="text-xs">
                                        <span class="text-slate-500">Sizning hududingiz:</span>
                                        <select onchange="if(typeof window.changeBogbonWeatherRegion==='function') window.changeBogbonWeatherRegion(this.value);"
                                                class="font-black text-slate-900 bg-transparent outline-none cursor-pointer ml-1">
                                            ${regOpts}
                                        </select>
                                    </div>
                                    <button type="button" onclick="window.openAddFieldModal()"
                                            class="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-[#E8F5E9] text-[11px] font-extrabold text-slate-700">
                                        O‘zgartirish <i class="fa-solid fa-location-dot text-[#16803C] ml-0.5"></i>
                                    </button>
                                </div>

                                <div class="grid grid-cols-3 gap-2 text-center">
                                    <div class="bg-white rounded-xl p-2 border border-slate-100">
                                        <span class="block text-[10px] font-bold text-slate-500">Jami ishlar</span>
                                        <span class="text-lg font-black text-slate-900">${allTasks.length}</span>
                                    </div>
                                    <div class="bg-white rounded-xl p-2 border border-slate-100">
                                        <span class="block text-[10px] font-bold text-slate-500">Bajarilgan</span>
                                        <span class="text-lg font-black text-[#16803C]">${doneCount}</span>
                                    </div>
                                    <div class="bg-white rounded-xl p-2 border border-slate-100">
                                        <span class="block text-[10px] font-bold text-slate-500">Kutilmoqda</span>
                                        <span class="text-lg font-black text-amber-600">${pendingCount}</span>
                                    </div>
                                </div>

                                <div onclick="window.open10DayAgroAdviceModal()" role="button" tabindex="0"
                                     class="p-2.5 rounded-xl bg-[#E8F5E9] hover:bg-[#DCFCE7] border border-[#C8E6C9] flex items-center gap-2.5 cursor-pointer transition">
                                    <span class="w-7 h-7 rounded-lg bg-[#16803C] text-white flex items-center justify-center text-xs shrink-0">
                                        <i class="fa-solid fa-leaf"></i>
                                    </span>
                                    <span class="text-xs font-extrabold text-slate-900 leading-snug">${primaryAlert.title}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 2. ASOSIY 2 QISMLI MAYDON: CHAPDA TABLAR + JADVAL/KATALOG, O'NGDA ZUMRAD OB-HAVO + MASLAHAT + RASM -->
                <div class="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div class="lg:col-span-8 space-y-4">
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="window.switchAgroCalendarTab('monthly')"
                                    class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${calState.activeTab === 'monthly' ? 'bg-[#16803C] text-white shadow-sm' : 'bg-white text-slate-800 hover:bg-[#EEF7EE] border border-[#DCEAD9]'}">
                                <i class="fa-solid fa-calendar-days"></i>
                                <span>Oylar bo‘yicha reja</span>
                            </button>

                            <button type="button" onclick="window.switchAgroCalendarTab('my_fields')"
                                    class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${calState.activeTab === 'my_fields' ? 'bg-[#16803C] text-white shadow-sm' : 'bg-white text-slate-800 hover:bg-[#EEF7EE] border border-[#DCEAD9]'}">
                                <i class="fa-solid fa-seedling"></i>
                                <span>Mening dalalarim</span>
                            </button>

                            <button type="button" onclick="window.switchAgroCalendarTab('alerts')"
                                    class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${calState.activeTab === 'alerts' ? 'bg-[#16803C] text-white shadow-sm' : 'bg-white text-slate-800 hover:bg-[#EEF7EE] border border-[#DCEAD9]'}">
                                <i class="fa-solid fa-bell"></i>
                                <span>Agro-eslatmalar</span>
                            </button>
                        </div>

                        ${leftMainHtml}
                    </div>

                    <div class="lg:col-span-4 space-y-4">
                        ${emeraldWeatherCardHtml}
                        ${farmerTipCardHtml}
                        ${healthyCropBannerHtml}
                    </div>
                </div>
            </div>
        `;
    }

    // -------------------------------------------------------------------------
    // 10 KUNLIK OB-HAVO MODALI VA DALA QO'SHISH MODALI
    // -------------------------------------------------------------------------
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

        const weather = window.BOGBON_WEATHER || {};
        const daily = weather.daily;
        const district = weather.districtName || "Jomboy tumani";
        const region = weather.regionName || "Toshkent viloyati";

        let rowsHtml = '';
        if (daily && Array.isArray(daily.time)) {
            rowsHtml = daily.time.map((dateStr, idx) => {
                const d = new Date(dateStr + 'T00:00:00');
                const label = idx === 0 ? "Bugun" : idx === 1 ? "Ertaga" : `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}`;
                const tMax = Math.round(daily.temperature_2m_max[idx]);
                const tMin = Math.round(daily.temperature_2m_min[idx]);
                const rainMm = Number(daily.precipitation_sum[idx] || 0);
                const windMax = Math.round(daily.wind_speed_10m_max[idx] || 0);

                let note = "Dala ishlari, o‘g‘itlash va sug‘orish uchun qulay kun.";
                if (tMin <= 1) note = `Tungi harorat ${tMin}°C gacha tushadi — sovuqdan himoya qiling.`;
                else if (rainMm >= 3.5) note = `${rainMm.toFixed(1)} mm yog‘in kutilmoqda — sug‘orishni kechiktiring.`;
                else if (windMax >= 18) note = `Shamol ${windMax} km/s — purkashni kamaytiring.`;

                return `
                    <div class="p-3 rounded-xl bg-white border border-[#DCEAD9] flex items-center justify-between gap-2 text-xs">
                        <div>
                            <div class="font-black text-slate-900">${label}</div>
                            <div class="text-[11px] text-slate-600">${note}</div>
                        </div>
                        <div class="font-black text-[#16803C] shrink-0">+${tMax}° / ${tMin}°</div>
                    </div>
                `;
            }).join('');
        } else {
            rowsHtml = `<p class="text-xs text-slate-500 p-4 text-center">Ob-havo ma’lumotlari yuklanmoqda...</p>`;
        }

        modal.innerHTML = `
            <div class="bg-[#F6FAF5] rounded-3xl max-w-2xl w-full shadow-2xl border border-[#DCEAD9] overflow-hidden max-h-[90vh] flex flex-col">
                <div class="px-5 py-4 bg-white border-b border-[#DCEAD9] flex items-center justify-between">
                    <div>
                        <h3 class="text-base font-black text-slate-900">10 kunlik ob-havo prognozi</h3>
                        <p class="text-[11px] text-slate-500">${district}, ${region}</p>
                    </div>
                    <button type="button" onclick="document.getElementById('agro10DayAdviceModal').classList.add('hidden')" class="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div class="p-4 overflow-y-auto space-y-2">${rowsHtml}</div>
            </div>
        `;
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
        const regions = window.BOGBON_UZ_REGIONS || { "Toshkent viloyati": { districts: { "Toshkent tumani": {} } }, "Samarqand viloyati": { districts: { "Jomboy tumani": {} } } };
        const defReg = window.BOGBON_WEATHER?.regionName || "Toshkent viloyati";
        const defDist = window.BOGBON_WEATHER?.districtName || Object.keys((regions[defReg] || Object.values(regions)[0]).districts)[0] || "Toshkent tumani";
        const regOpts = Object.keys(regions).map(r => `<option value="${r}" ${r === defReg ? 'selected' : ''}>${r}</option>`).join('');
        const distOpts = Object.keys((regions[defReg] || Object.values(regions)[0]).districts).map(d => `<option value="${d}" ${d === defDist ? 'selected' : ''}>${d}</option>`).join('');
        const todayIso = new Date().toISOString().slice(0, 10);

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#DCEAD9] space-y-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 class="text-base font-black text-slate-900">Dala qo‘shish (46 ta ekin)</h3>
                    <button type="button" onclick="document.getElementById('addFarmerFieldModal').classList.add('hidden')" class="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onsubmit="window.submitFarmerFieldForm(event)" class="space-y-3 text-xs">
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">O‘simlik / Ekin turi *</label>
                        <select id="fieldCropInput" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                            ${cropOpts}
                        </select>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Maydon (gektar) *</label>
                            <input type="number" id="fieldAreaInput" step="0.05" min="0.05" value="5" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Ekilgan sana *</label>
                            <input type="date" id="fieldDateInput" value="${todayIso}" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Viloyat *</label>
                            <select id="fieldRegionInput" onchange="window.updateFieldModalDistricts(this.value)" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                                ${regOpts}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold text-slate-800 mb-1">Tuman *</label>
                            <select id="fieldDistrictInput" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#16803C]">
                                ${distOpts}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-extrabold text-slate-800 mb-1">Nav nomi</label>
                        <input type="text" id="fieldVarietyInput" placeholder="Masalan: Yumshoq bug‘doy / Pink Paradise F1" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-semibold outline-none focus:border-[#16803C]">
                    </div>
                    <button type="submit" class="w-full py-3 rounded-xl bg-[#16803C] hover:bg-[#116530] text-white font-extrabold text-xs sm:text-sm shadow-md transition">
                        Saqlash va jadvalni ko‘rish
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

    window.submitFarmerFieldForm = function (e) {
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
        calState.activeTab = 'my_fields';
        saveCalendarStorage();
        document.getElementById('addFarmerFieldModal').classList.add('hidden');
        renderAgroCalendarSection();
        if (typeof window.showToast === 'function') window.showToast("Dala qo‘shildi va rejadagi ishlar tuzildi!");
    };

    // -------------------------------------------------------------------------
    // BOSHQARUV FUNKSIYALARI
    // -------------------------------------------------------------------------
    window.switchAgroCalendarTab = function (tab) { calState.activeTab = tab; renderAgroCalendarSection(); };
    window.openCatalogView = function () { calState.activeTab = 'catalog'; renderAgroCalendarSection(); };
    window.setAgroCalendarGroup = function (g) { calState.selectedGroup = g; renderAgroCalendarSection(); };
    window.searchAgroCalendarCrop = function (q) { calState.cropSearch = q; renderAgroCalendarSection(); };
    window.selectGeneralCalendarCrop = function (id) { calState.selectedCropId = id; renderAgroCalendarSection(); };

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
        window.addEventListener('bogbonWeatherUpdated', renderAgroCalendarSection);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAgroCalendar);
    else initAgroCalendar();
})();
