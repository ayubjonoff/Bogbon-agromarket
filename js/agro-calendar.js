// =========================================================================
// BOG'BON AGROMARKET — 46 TA EKINLI AQLLI AGRO-KALENDAR (js/agro-calendar.js)
// Ochiq dala va issiqxona ekinlarining to'liq bazasi + 10 kunlik ob-havo tavsiyalari
// =========================================================================
(function () {
    const FIELDS_STORAGE_KEY = 'bogbon_farmer_fields_v2';
    const DONE_TASKS_STORAGE_KEY = 'bogbon_done_tasks_v2';

    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

    // -------------------------------------------------------------------------
    // 1. O'G'IT KALKULYATORIDAGI BARCHA 46 TA EKIN (OCHIQ DALA VA ISSIQXONA)
    // -------------------------------------------------------------------------
    const ALL_46_CROPS = [
        // DON VA DUKKAKLI EKINLAR
        { id: "kuzgi_bugdoy", name: "Kuzgi bug‘doy", group: "don", env: "Ochiq dala", icon: "fa-wheat-awn", npk: "N180 P90 K60", cycleDays: 245, varieties: "Timiryazevka 150, Yelanchik, Alekseyvich, Graf" },
        { id: "bahorgi_bugdoy", name: "Bahorgi bug‘doy", group: "don", env: "Ochiq dala", icon: "fa-wheat-awn", npk: "N140 P80 K50", cycleDays: 115, varieties: "Sanzar-4, Hazrati Bashir" },
        { id: "arpa", name: "Arpa (kuzgi / bahorgi)", group: "don", env: "Ochiq dala", icon: "fa-wheat-awn", npk: "N120 P70 K45", cycleDays: 210, varieties: "Lalmikor, Qizilqo‘rg‘on" },
        { id: "makkajo_don", name: "Makkajo‘xori (don uchun)", group: "don", env: "Ochiq dala", icon: "fa-wheat-awn", npk: "N200 P100 K80", cycleDays: 125, varieties: "O‘zbekiston-306, Qorasuv-350" },
        { id: "makkajo_silos", name: "Makkajo‘xori (silos uchun)", group: "don", env: "Ochiq dala", icon: "fa-wheat-awn", npk: "N220 P100 K90", cycleDays: 105, varieties: "Vatan, Perejaslavskiy" },
        { id: "sholi", name: "Sholi", group: "don", env: "Ochiq dala", icon: "fa-water", npk: "N180 P90 K90", cycleDays: 120, varieties: "Avangard, Lazurniy, Iskandar" },
        { id: "mosh", name: "Mosh (takroriy va asosiy)", group: "don", env: "Ochiq dala", icon: "fa-seedling", npk: "N40 P70 K50", cycleDays: 75, varieties: "Durdona, Marjon, Zilola" },
        { id: "loviya", name: "Loviya", group: "don", env: "Ochiq dala", icon: "fa-seedling", npk: "N45 P75 K55", cycleDays: 85, varieties: "Ravot, Mahalliy oq" },
        { id: "noxat", name: "No‘xat", group: "don", env: "Ochiq dala", icon: "fa-seedling", npk: "N35 P65 K45", cycleDays: 95, varieties: "Yulduz, Umid" },
        { id: "soya", name: "Soya", group: "don", env: "Ochiq dala", icon: "fa-seedling", npk: "N60 P90 K60", cycleDays: 115, varieties: "Do‘stlik, Orzu, Nafis" },

        // TEXNIK VA MOYLI EKINLAR
        { id: "goza", name: "G‘o‘za (Paxta)", group: "texnik", env: "Ochiq dala", icon: "fa-seedling", npk: "N200 P140 K100", cycleDays: 145, varieties: "S-6524, Buxoro-102, Andijon-36, Porloq-4" },
        { id: "kungaboqar", name: "Kungaboqar", group: "texnik", env: "Ochiq dala", icon: "fa-sun", npk: "N100 P80 K80", cycleDays: 110, varieties: "Jahongir, Rodnik" },
        { id: "qand_lavlagi", name: "Qand lavlagi", group: "texnik", env: "Ochiq dala", icon: "fa-carrot", npk: "N180 P120 K140", cycleDays: 150, varieties: "Bordo, Yaltushkovskaya" },
        { id: "tamaki", name: "Tamaki", group: "texnik", env: "Ochiq dala", icon: "fa-leaf", npk: "N110 P90 K120", cycleDays: 130, varieties: "Dyubek, Izmir" },
        { id: "raps", name: "Raps (moyli)", group: "texnik", env: "Ochiq dala", icon: "fa-seedling", npk: "N150 P80 K70", cycleDays: 220, varieties: "Neman, Loris" },
        { id: "kunjut", name: "Kunjut", group: "texnik", env: "Ochiq dala", icon: "fa-seedling", npk: "N70 P60 K50", cycleDays: 100, varieties: "Toshkent-122, Qora-shahzoda" },

        // OCHIQ DALA SABZAVOTLARI
        { id: "kartoshka", name: "Kartoshka", group: "sabzavot", env: "Ochiq dala", icon: "fa-bowl-food", npk: "N160 P120 K180", cycleDays: 95, varieties: "Gala, Arizona, Pikasso, Sante" },
        { id: "pomidor_dala", name: "Pomidor (ochiq dala)", group: "sabzavot", env: "Ochiq dala", icon: "fa-apple-whole", npk: "N180 P120 K200", cycleDays: 105, varieties: "Bobkat F1, Volgogradskiy, Rio Grande" },
        { id: "bodring_dala", name: "Bodring (ochiq dala)", group: "sabzavot", env: "Ochiq dala", icon: "fa-leaf", npk: "N140 P100 K160", cycleDays: 75, varieties: "O‘zbekiston-740, Orzu F1" },
        { id: "piyoz", name: "Piyoz (bosh piyoz)", group: "sabzavot", env: "Ochiq dala", icon: "fa-circle-dot", npk: "N180 P120 K140", cycleDays: 130, varieties: "Istiqbol, Banko, Manas F1" },
        { id: "sabzi", name: "Sabzi", group: "sabzavot", env: "Ochiq dala", icon: "fa-carrot", npk: "N140 P100 K150", cycleDays: 100, varieties: "Mirzoyi sariq, Mirzoyi qizil, Shantane" },
        { id: "karam", name: "Karam (oq bosh)", group: "sabzavot", env: "Ochiq dala", icon: "fa-leaf", npk: "N200 P120 K180", cycleDays: 110, varieties: "Saratoni, Toshkent-10, Aggressor F1" },
        { id: "gulkaram", name: "Gulkaram va Brokkoli", group: "sabzavot", env: "Ochiq dala", icon: "fa-leaf", npk: "N180 P110 K160", cycleDays: 85, varieties: "Snoubol, Parthenon F1" },
        { id: "baqlajon", name: "Baqlajon", group: "sabzavot", env: "Ochiq dala", icon: "fa-egg", npk: "N170 P110 K180", cycleDays: 110, varieties: "Almaz, Qora shahzoda, Epic F1" },
        { id: "qalampir_shirin", name: "Shirin qalampir (bolgarskiy)", group: "sabzavot", env: "Ochiq dala", icon: "fa-pepper-hot", npk: "N160 P110 K180", cycleDays: 105, varieties: "Zarya, Kalifornia Wonder, Vedrana F1" },
        { id: "qalampir_achchiq", name: "Achchiq qalampir", group: "sabzavot", env: "Ochiq dala", icon: "fa-pepper-hot", npk: "N140 P90 K150", cycleDays: 100, varieties: "Marg‘ilon-330, Uchqun" },
        { id: "sarimsoq", name: "Sarimsoqpiyoz (chesnok)", group: "sabzavot", env: "Ochiq dala", icon: "fa-circle-dot", npk: "N140 P100 K120", cycleDays: 210, varieties: "Janubiy binafsha, Mayskiy" },
        { id: "osh_lavlagi", name: "Osh lavlagi (qizil)", group: "sabzavot", env: "Ochiq dala", icon: "fa-carrot", npk: "N130 P90 K150", cycleDays: 95, varieties: "Bordo-237, Pablo F1" },
        { id: "turp_sholgom", name: "Turp va Sholg‘om", group: "sabzavot", env: "Ochiq dala", icon: "fa-carrot", npk: "N100 P70 K110", cycleDays: 70, varieties: "Marg‘ilon turpi, Namangan sholg‘omi" },
        { id: "kokatlar_dala", name: "Ko‘katlar (ukrop, kashnich, ismaloq)", group: "sabzavot", env: "Ochiq dala", icon: "fa-leaf", npk: "N90 P50 K70", cycleDays: 45, varieties: "Orom, Uzbekskiy-243" },

        // ISSIQXONA EKINLARI
        { id: "pomidor_issiqxona", name: "Pomidor (issiqxona)", group: "issiqxona", env: "Issiqxona", icon: "fa-house-chimney-window", npk: "N280 P150 K360", cycleDays: 160, varieties: "Pink Paradise F1, Alamina F1, Torry F1" },
        { id: "bodring_issiqxona", name: "Bodring (issiqxona)", group: "issiqxona", env: "Issiqxona", icon: "fa-house-chimney-window", npk: "N240 P130 K300", cycleDays: 120, varieties: "Multistar F1, Kuraj F1, Merenga F1" },
        { id: "qulupnay_issiqxona", name: "Qulupnay (issiqxona / ochiq dala)", group: "issiqxona", env: "Issiqxona", icon: "fa-heart", npk: "N140 P90 K180", cycleDays: 110, varieties: "Albion, San Andreas, Murano, Kabrillo" },
        { id: "qalampir_issiqxona", name: "Shirin qalampir (issiqxona)", group: "issiqxona", env: "Issiqxona", icon: "fa-house-chimney-window", npk: "N220 P130 K280", cycleDays: 150, varieties: "Magno F1, Ferrari F1" },
        { id: "salat_issiqxona", name: "Salat bargi va ko‘katlar (issiqxona)", group: "issiqxona", env: "Issiqxona", icon: "fa-house-chimney-window", npk: "N110 P60 K120", cycleDays: 40, varieties: "Lollo Bionda, Aysberg" },

        // POLIZ EKINLARI
        { id: "qovun", name: "Qovun", group: "poliz", env: "Ochiq dala", icon: "fa-sun", npk: "N110 P90 K120", cycleDays: 90, varieties: "Obi novvot, Bo‘rikalla, Ko‘kcha, Amiri" },
        { id: "tarvuz", name: "Tarvuz", group: "poliz", env: "Ochiq dala", icon: "fa-sun", npk: "N120 P90 K130", cycleDays: 85, varieties: "Krimson Svit, Chillaki, Dolbi F1" },
        { id: "qovoq", name: "Qovoq (oshqovoq)", group: "poliz", env: "Ochiq dala", icon: "fa-sun", npk: "N100 P80 K110", cycleDays: 110, varieties: "Ispanskiy-73, Palov kadu" },

        // MEVALI BOG'LAR VA UZUMZORLAR
        { id: "olxori", name: "Olxo‘ri (Vengerka domashnaya)", group: "bog", env: "Bog‘", icon: "fa-tree", npk: "N150 P90 K160", cycleDays: 165, varieties: "Vengerka domashnaya, Stenli, Ispolinskaya" },
        { id: "olma", name: "Olma (intensiv va an’anaviy)", group: "bog", env: "Bog‘", icon: "fa-apple-whole", npk: "N160 P90 K180", cycleDays: 180, varieties: "Golden Delishes, Semerenko, Fuji, Gala" },
        { id: "nok", name: "Nok", group: "bog", env: "Bog‘", icon: "fa-tree", npk: "N140 P85 K150", cycleDays: 175, varieties: "Lesnaya krasavitsa, Konferens" },
        { id: "gilos", name: "Gilos va Olcha", group: "bog", env: "Bog‘", icon: "fa-tree", npk: "N140 P80 K150", cycleDays: 110, varieties: "Valovye serdtse, Bahor, Revershon" },
        { id: "shaftoli_orik", name: "Shaftoli va O‘rik", group: "bog", env: "Bog‘", icon: "fa-tree", npk: "N150 P85 K160", cycleDays: 135, varieties: "Subxoni, Arzami, Elberta, Nektarin" },
        { id: "uzum", name: "Uzum (tokzor)", group: "bog", env: "Bog‘", icon: "fa-wine-glass", npk: "N140 P100 K180", cycleDays: 160, varieties: "Kishmish qora, Husayni, Toyfi, Rizamat" },
        { id: "yongoq_bodom", name: "Yong‘oq va Bodom", group: "bog", env: "Bog‘", icon: "fa-tree", npk: "N160 P100 K140", cycleDays: 180, varieties: "Chandler, Ideal, Bo‘stonliq" },

        // OZUQA EKINLARI
        { id: "beda", name: "Beda (ko‘p yillik ozuqa)", group: "don", env: "Ochiq dala", icon: "fa-clover", npk: "N40 P120 K100", cycleDays: 180, varieties: "Toshkent-1, Xiva, Boygul" }
    ];

    // Ekin guruhiga qarab agrotexnik bosqichlar va oylik tavsiyalar generatori
    function buildCropProtocol(crop) {
        const d = crop.cycleDays || 110;

        if (crop.group === "issiqxona") {
            return {
                stages: [
                    { offsetDays: -7, phase: "Issiqxonani tayyorlash", task: `${crop.name}: tuproqni zararsizlantirish va asosiy o‘g‘itlash`, why: "Ildiz nematodasi va zamburug‘li kasalliklarning oldini olish.", condition: "Tuproq harorati +16...+18°C, tomchilatib sug‘orish lentalari tekshirilgan.", product: "Bioammofos + Kaliy sulfat + Trikhodermin", actionType: "fert" },
                    { offsetDays: 0,  phase: "Ko‘chat ekish", task: "Sog‘lom ko‘chatlarni ekish va ildiz oldirish", why: "Stressni kamaytirish va tez tutashish uchun.", condition: "Issiqxonada kunduzi +22...+25°C, kechasi +15°C dan past bo‘lmasin.", product: "Izabion / Aminomass + Fosforli start o‘g‘it", actionType: "fert" },
                    { offsetDays: Math.round(d * 0.15), phase: "Vegetativ o‘sish", task: "Ipga bog‘lash, bachkilash va Kalsiy-Azot berish", why: "Poya baquvvat bo‘lishi va uchki chirish oldini olish.", condition: "Fertigatsiya orqali kichik dozalarda tez-tez oziqlantirish.", product: "Kalsiy nitrat + Magniy sulfat", actionType: "fert" },
                    { offsetDays: Math.round(d * 0.32), phase: "Gullash – Changlanish", task: "Bor mikroo‘g‘iti berish va oqqanot/trips nazorati", why: "Gullar to‘kilmasligi va to‘liq meva tugishi uchun.", condition: "Issiqxona namligi 65–75% atrofida ushlansin.", product: "Bor xelat + Maxsus insektitsid", actionType: "chem" },
                    { offsetDays: Math.round(d * 0.55), phase: "Meva tugish va quyilish", task: "Kaliyga boy o‘g‘itlash rejimi (K:N = 1.5:1)", why: "Meva yirikligi, ta’mi va qizil/sariq rangga kirishini tezlashtiradi.", condition: "Har 2–3 kunda me’yoriy tomchilatib sug‘orish.", product: "Monokaliy fosfat / Kaliy sulfat", actionType: "irr" },
                    { offsetDays: Math.round(d * 0.80), phase: "Faol hosil terimi", task: "Muntazam terim va o‘simlikni quvvatlash", why: "Yuqori qavatdagi shodalarni ham to‘liq yetiltirish.", condition: "Ertalabki soatlarda terim va shamollatish.", product: "Biostimulyatorlar", actionType: "chem" }
                ],
                seasonalByMonth: {
                    0:  [{ task: "Qishki issiqxona harorat va namlik nazorati", desc: "Kechasi harorat +14°C dan tushmasligi va shudring tushmasligini nazorat qiling." }],
                    1:  [{ task: "Bahorgi mavsum uchun ko‘chat yetishtirish", desc: "Qo‘shimcha yoritish va ildiz tizimini fosfor bilan rivojlantirish." }],
                    2:  [{ task: "Asosiy ko‘chat ekish va fertigatsiya", desc: "Tomchilatib sug‘orish orqali Kalsiy va Mikroelementlar berish." }],
                    3:  [{ task: "Gullash va zamburug‘li kasalliklar profilaktikasi", desc: "Fitoftoroz, un shudring va oqqanotga qarshi himoya." }],
                    4:  [{ task: "Meva quyilish: Kaliy va Magniy rejimi", desc: "Hosil sifatini oshirish uchun kaliyli o‘g‘itlash." }],
                    5:  [{ task: "Issiqxonani soyalash va salqinlatish", desc: "Kunduzgi harorat +32°C dan oshganda soyalash to‘rini tortish." }],
                    8:  [{ task: "Kuz-qishki mavsum ekish tayyorgarligi", desc: "Issiqxonani dezinfeksiya qilish va yangi ko‘chat ekish." }],
                    10: [{ task: "Kuzgi hosil terimi va isitish tizimi nazorati", desc: "Namlik oshib ketishining oldini olish." }]
                }
            };
        }

        if (crop.group === "bog") {
            return {
                stages: [
                    { offsetDays: 0,  phase: "Erta bahor (Kurtak bo‘rtishi)", task: `${crop.name}: shakl berish (kesish) va 1-profilaktik purkash`, why: "Qishlagan zamburug‘ sporalari va zararkunanda tuxumlarini yo‘qotish.", condition: "Kurtak ochilishidan oldin, shamolsiz +5°C dan yuqori kunda.", product: "Mis kuporosi / Bordo suyuqligi + Karbamid", actionType: "chem" },
                    { offsetDays: 22, phase: "G‘unchalash (Gullash oldi)", task: "Shira, barg o‘rovchi va moniliozga qarshi himoya + Bor", why: "Gul kurtaklarini saqlab qolish va changlanishni yaxshilash.", condition: "Gullash boshlanishidan oldin (asalarilarga zarar yetkazmaslik uchun).", product: "Fungitsid + Insektitsid + Bor xelat", actionType: "chem" },
                    { offsetDays: 48, phase: "Meva tugish (No‘xatdek davr)", task: "1-fertigatsiya (Azot-Fosfor) va meva qurtiga qarshi nazorat", why: "Meva to‘kilishini kamaytirish va jadal o‘sishni ta’minlash.", condition: "Kechki salqin soatlarda purkash va tomchilatib sug‘orish.", product: "Ammofos / Karbamid + Meva qurti preparati", actionType: "irr" },
                    { offsetDays: 90, phase: "Meva to‘lishishi", task: "Kaliy va Kalsiy bilan oziqlantirish", why: "Meva yirikligi, shirinligi va saqlanuvchanligini oshirish.", condition: "Tuproq namligini 70–75% atrofida ushlash.", product: "Kaliy sulfat + Kalsiy nitrat", actionType: "fert" },
                    { offsetDays: d,  phase: "Hosil terimi va kuzgi zaxira", task: "Hosilni yig‘ish va kelasi yil kurtaklari uchun oziqlantirish", why: "Daraxtning qishlashga chidamliligini oshirish.", condition: "Quruq ob-havoda terim, terimdan keyin fosfor-kaliy berish.", product: "Ammofos + Kaliy sulfat", actionType: "fert" }
                ],
                seasonalByMonth: {
                    1:  [{ task: "Qishki kesish va bog‘ni tozalash", desc: "Qurigan, kasallangan shoxlarni kesish va daraxt tanasini oqlash." }],
                    2:  [{ task: "Kurtak bo‘rtishidan oldin 1-purkash", desc: "Misli preparatlar va karbamid eritmasi bilan profilaktika." }],
                    3:  [{ task: "Gullash oldi va gullashdan keyingi himoya", desc: "Monilioz, kalmaraz va meva qurtiga qarshi ishlov berish." }],
                    4:  [{ task: "Tomchilatib sug‘orish va 1-fertigatsiya", desc: "Mevalar jadal o‘sish davrida Azot va Mikroelementlar berish." }],
                    5:  [{ task: "Meva to‘lishishi: Kaliy va Kalsiy rejimi", desc: "Issiq kunlarda suv me’yorini oshirish va bargdan oziqlantirish." }],
                    6:  [{ task: "Yozgi sug‘orish va zararkunandalar nazorati", desc: "O‘rgimchakkana va meva qurtining 2-avlodiga qarshi kurash." }],
                    7:  [{ task: "O‘rta va kechpishar navlar hosil terimi", desc: "Hosilni sifatli yig‘ish va saralash." }],
                    9:  [{ task: "Kuzgi asosiy o‘g‘itlash (Fosfor + Kaliy)", desc: "Kelgusi yil hosil kurtaklari shakllanishi uchun." }],
                    10: [{ task: "Xazonrezgidan keyingi purkash va yaxob suvi", desc: "Qishki zaxira namlik to‘plash va bog‘ni qishga tayyorlash." }]
                }
            };
        }

        // Ochiq dala sabzavotlari, poliz, don va texnik ekinlar uchun moslashtirilgan jadval
        return {
            stages: [
                { offsetDays: -10, phase: "Ekish oldidan", task: `${crop.name}: yer tayyorlash va asosiy fosfor-kaliy berish`, why: "Ildiz tizimi kuchli rivojlanishi va tuproq unumdorligi uchun.", condition: "Tuproq namligi 60–70% bo‘lganda tekislash va pushta olish.", product: "Ammofos / Superfosfat + Kaliy", actionType: "fert" },
                { offsetDays: 0,   phase: "Ekish / Ko‘chat o‘tqazish", task: `${crop.name} ekish (tavsiya: ${crop.varieties.split(',')[0]})`, why: "Optimal muddatda ekish hosildorlikni 20–25% ga oshiradi.", condition: "Tuproq harorati ekin talabiga mos va yomg‘irsiz kunda.", product: "Sertifikatlangan urug‘ / Ko‘chatlar", actionType: "seeds" },
                { offsetDays: Math.round(d * 0.16), phase: "Nihollash – Tutashish", task: "Qatqaloqni yumshatish, yagonalash va ildiz biostimulyatori", why: "Bir tekis ko‘chat qalinligi va kuchli ildiz tizimi uchun.", condition: "Yomg‘irdan keyin qatqaloq hosil bo‘lganda darhol yumshatish.", product: "Aminomass / Izabion", actionType: "chem" },
                { offsetDays: Math.round(d * 0.36), phase: "Faol o‘sish – Shonalash", task: "1-kompleks oziqlantirish va begona o‘t/zararkunanda nazorati", why: "Vegetativ massa va hosil organlarini shakllantirish.", condition: "Shamol tezligi 15 km/soatdan past bo‘lgan ertalabki/kechki soatlarda.", product: "Karbamid / Ammiakli selitra + Himoya vositasi", actionType: "fert" },
                { offsetDays: Math.round(d * 0.58), phase: "Gullash – Hosil tugish", task: "Sug‘orish rejimi va Kaliy-Mikroelementlar bilan oziqlantirish", why: "Gul va tugunchalar to‘kilishining oldini olish.", condition: "Tuproq namligini doimiy nazorat qilish (tomchilatib yoki egatlab).", product: "NPK + Xelatli mikroo‘g‘itlar / Sug‘orish tizimi", actionType: "irr" },
                { offsetDays: Math.round(d * 0.82), phase: "Pishish davri", task: "Hosil sifatini oshirish va oxirgi sug‘orishni tartibga solish", why: "Hosilning tovar ko‘rinishi va saqlanuvchanligini yaxshilash.", condition: "Kasalliklarga qarshi kutish muddatiga qat’iy rioya qilish.", product: "Kaliy sulfat / Monokaliy fosfat", actionType: "fert" },
                { offsetDays: d,   phase: "Hosil yig‘im-terimi", task: `${crop.name} hosilini yig‘ib olish va saqlash`, why: "Nobudgarchiliksiz va yuqori sifatda hosilni yig‘ish.", condition: "Quruq va ochiq ob-havo sharoitida.", product: "Qoplar va Q/X jihozlari", actionType: "goods" }
            ],
            seasonalByMonth: {
                1:  [{ task: "Mavsum oldi tayyorgarlik va urug‘ tanlash", desc: `${crop.name} uchun sertifikatlangan urug‘ va o‘g‘it zaxirasini rejalashtirish.` }],
                2:  [{ task: "Erta bahorgi yer tayyorlash", desc: "Tuproqni shudgorlash, tekislash va asosiy fosforli o‘g‘it solish." }],
                3:  [{ task: "Bahorgi ekish mavsumi boshlanishi", desc: "Tuproq harorati yetilganda ekishni boshlash." }],
                4:  [{ task: "Parvarish, kultivatsiya va 1-oziqlantirish", desc: "Nihollarni siyraklashtirish va azotli o‘g‘it berish." }],
                5:  [{ task: "Faol o‘sish: Sug‘orish va kasalliklardan himoya", desc: "Zararkunanda va zamburug‘li kasalliklarga qarshi profilaktika." }],
                6:  [{ task: "Hosil tugish va yozgi sug‘orish rejimi", desc: "Issiq kunlarda namlik va kaliyli oziqlantirishni kuchaytirish." }],
                7:  [{ task: "Yozgi hosil yig‘imi va takroriy ekinlar", desc: "Pishgan hosilni yig‘ish va bo‘shagan maydonni tayyorlash." }],
                8:  [{ task: "Kechki hosil parvarishi va kuzgi tayyorgarlik", desc: "Saqlashga mo‘ljallangan hosilni sifatli yetiltirish." }],
                9:  [{ task: "Asosiy kuzgi yig‘im-terim", desc: "Hosilni yig‘ib olish va omborlarga joylashtirish." }],
                10: [{ task: "Kuzgi shudgor va tuproqni boyitish", desc: "Kelgusi mavsum uchun yerni tayyorlash." }]
            }
        };
    }

    // Barcha 46 ta ekinni tezkor lug'atga yig'ish
    const CROP_MAP = {};
    ALL_46_CROPS.forEach(c => {
        CROP_MAP[c.id] = { ...c, ...buildCropProtocol(c) };
    });

    let calState = {
        activeTab: 'general', // Boshida katalog ko'rinib turishi uchun 'general'
        selectedGroup: 'all', // 'all' | 'issiqxona' | 'sabzavot' | 'don' | 'texnik' | 'poliz' | 'bog'
        cropSearchQuery: '',
        selectedCropId: 'kuzgi_bugdoy',
        viewYear: new Date().getFullYear(),
        viewMonth: new Date().getMonth(),
        selectedDayNum: new Date().getDate(),
        fields: [],
        doneTaskIds: []
    };

    function loadCalendarStorage() {
        try {
            const fRaw = localStorage.getItem(FIELDS_STORAGE_KEY);
            if (fRaw) calState.fields = JSON.parse(fRaw) || [];
            const dRaw = localStorage.getItem(DONE_TASKS_STORAGE_KEY);
            if (dRaw) calState.doneTaskIds = JSON.parse(dRaw) || [];
            if (calState.fields.length > 0) {
                calState.activeTab = 'my_fields';
            }
        } catch (_) {}
    }

    function saveCalendarStorage() {
        try {
            localStorage.setItem(FIELDS_STORAGE_KEY, JSON.stringify(calState.fields));
            localStorage.setItem(DONE_TASKS_STORAGE_KEY, JSON.stringify(calState.doneTaskIds));
        } catch (_) {}
    }

    function addDaysToDate(dateStr, days) {
        const d = new Date(dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return new Date();
        d.setDate(d.getDate() + days);
        return d;
    }

    function formatUzDate(dateObj) {
        return `${dateObj.getDate()}-${MONTHS_UZ[dateObj.getMonth()].toLowerCase()} ${dateObj.getFullYear()}`;
    }

    function buildAllFieldTasks() {
        const tasks = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        calState.fields.forEach(field => {
            const tpl = CROP_MAP[field.cropId] || CROP_MAP.kuzgi_bugdoy;
            tpl.stages.forEach((st, idx) => {
                const taskDate = addDaysToDate(field.plantedDate, st.offsetDays);
                taskDate.setHours(0, 0, 0, 0);
                const taskId = `${field.id}_st_${idx}`;
                const isDone = calState.doneTaskIds.includes(taskId);
                const diffDays = Math.round((taskDate - today) / (1000 * 60 * 60 * 24));

                tasks.push({
                    taskId,
                    fieldId: field.id,
                    fieldName: `${tpl.name} (${field.area} ga)`,
                    variety: field.variety || tpl.varieties.split(',')[0],
                    location: `${field.district}, ${field.region}`,
                    cropId: field.cropId,
                    dateObj: taskDate,
                    dateStr: taskDate.toISOString().slice(0, 10),
                    diffDays,
                    phase: st.phase,
                    task: st.task,
                    why: st.why,
                    condition: st.condition,
                    product: st.product,
                    actionType: st.actionType,
                    isDone
                });
            });
        });

        return tasks.sort((a, b) => a.dateObj - b.dateObj);
    }

    // =========================================================================
    // 1. BOSH SAHIFAGA AGRO-KALENDAR BO'LIMINI JOYLASHTIRISH
    // =========================================================================
    function mountAgroCalendarSection() {
        if (document.getElementById('bogbon-agro-calendar-section')) return;

        const homeView = document.getElementById('homeStageView');
        const quickCardsSection = document.getElementById('quickCategoryCards')?.closest('section');
        if (!homeView || !quickCardsSection) return;

        const section = document.createElement('section');
        section.id = 'bogbon-agro-calendar-section';
        section.className = 'max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-4';
        quickCardsSection.insertAdjacentElement('afterend', section);

        renderAgroCalendarSection();
    }

    function renderAgroCalendarSection() {
        const section = document.getElementById('bogbon-agro-calendar-section');
        if (!section) return;

        const weather = window.BOGBON_WEATHER || {};
        const regionLabel = weather.regionName || "Samarqand viloyati";
        const districtLabel = weather.districtName || "Jomboy tumani";
        const allTasks = buildAllFieldTasks();
        const doneCount = allTasks.filter(t => t.isDone).length;
        const pendingCount = allTasks.length - doneCount;

        // Oylik kalendar
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        const monthTasks = allTasks.filter(t =>
            t.dateObj.getFullYear() === calState.viewYear &&
            t.dateObj.getMonth() === calState.viewMonth
        );

        let calendarGridHtml = WEEKDAYS_SHORT.map(d =>
            `<div class="text-center text-[10px] font-extrabold text-slate-400 py-1">${d}</div>`
        ).join('');

        for (let i = 0; i < startWeekday; i++) {
            calendarGridHtml += `<div></div>`;
        }

        const today = new Date();
        for (let day = 1; day <= daysInMonth; day++) {
            const hasTask = monthTasks.some(t => t.dateObj.getDate() === day);
            const isToday = today.getFullYear() === calState.viewYear && today.getMonth() === calState.viewMonth && today.getDate() === day;
            const isSelected = calState.selectedDayNum === day;

            let btnCls = "bg-[#FBF8F1] hover:bg-[#FFF3E6] text-[#431407] border border-transparent";
            if (isSelected) btnCls = "bg-[#FF6400] text-white font-black shadow-sm";
            else if (isToday) btnCls = "bg-[#FFF3E6] border border-[#FF6400] text-[#FF6400] font-black";

            calendarGridHtml += `
                <button type="button" onclick="window.selectAgroCalendarDay(${day})"
                        class="relative h-9 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition ${btnCls}">
                    <span>${day}</span>
                    ${hasTask ? `<span class="w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-500'} mt-0.5"></span>` : ''}
                </button>
            `;
        }

        let tabContentHtml = '';

        // ---------------------------------------------------------------------
        // TAB 1: UMUMIY KALENDAR (46 TA OCHIQ DALA VA ISSIQXONA EKINLARI KATALOGI)
        // ---------------------------------------------------------------------
        if (calState.activeTab === 'general') {
            const groups = [
                { id: 'all', label: `Barchasi (${ALL_46_CROPS.length})` },
                { id: 'issiqxona', label: 'Issiqxona' },
                { id: 'sabzavot', label: 'Sabzavotlar' },
                { id: 'poliz', label: 'Poliz' },
                { id: 'don', label: 'Don va dukkakli' },
                { id: 'texnik', label: 'Texnik-moyli' },
                { id: 'bog', label: 'Mevali bog‘' }
            ];

            const groupPills = groups.map(g => {
                const active = calState.selectedGroup === g.id;
                return `
                    <button type="button" onclick="window.setAgroCalendarGroup('${g.id}')"
                            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${active ? 'bg-[#431407] text-white' : 'bg-[#FBF8F1] hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
                        ${g.label}
                    </button>
                `;
            }).join('');

            const q = calState.cropSearchQuery.toLowerCase().trim();
            const filteredCrops = ALL_46_CROPS.filter(c => {
                const matchGroup = calState.selectedGroup === 'all' || c.group === calState.selectedGroup;
                const matchText = !q || c.name.toLowerCase().includes(q) || c.varieties.toLowerCase().includes(q) || c.env.toLowerCase().includes(q);
                return matchGroup && matchText;
            });

            // Agar joriy tanlangan ekin filtrda bo'lmasa, birinchisini tanlaymiz
            let activeCrop = CROP_MAP[calState.selectedCropId] || ALL_46_CROPS[0];
            if (filteredCrops.length > 0 && !filteredCrops.some(c => c.id === activeCrop.id)) {
                activeCrop = CROP_MAP[filteredCrops[0].id];
                calState.selectedCropId = activeCrop.id;
            }

            const cropOptionsHtml = filteredCrops.map(c =>
                `<option value="${c.id}" ${c.id === activeCrop.id ? 'selected' : ''}>${c.name} (${c.env})</option>`
            ).join('');

            // Tanlangan ekinning bosqichma-bosqich agrotexnik tavsiyalari
            const stageCardsHtml = activeCrop.stages.map((st, idx) => `
                <div class="p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] hover:border-[#FF6400]/60 transition space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[#FF6400] text-[10px] font-black">
                            ${idx + 1}-bosqich • ${st.phase}
                        </span>
                        <span class="text-[10px] font-bold text-slate-400">
                            ${st.offsetDays === 0 ? 'Ekish kuni' : st.offsetDays < 0 ? Math.abs(st.offsetDays) + ' kun oldin' : st.offsetDays + '-kun'}
                        </span>
                    </div>
                    <h5 class="text-xs sm:text-sm font-black text-[#431407]">${st.task}</h5>
                    <p class="text-[11px] text-slate-600"><strong>Maqsad:</strong> ${st.why}</p>
                    <div class="pt-1.5 border-t border-[#EADCC5]/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span class="text-slate-500"><i class="fa-solid fa-cloud-sun text-sky-600 mr-1"></i>${st.condition}</span>
                        <button type="button" onclick="window.navigateFromAgroTask('${st.actionType}')"
                                class="font-extrabold text-[#FF6400] hover:underline shrink-0">
                            ${st.product} →
                        </button>
                    </div>
                </div>
            `).join('');

            tabContentHtml = `
                <div class="space-y-3.5">
                    <!-- Ekinni tanlash va qidirish paneli -->
                    <div class="bg-[#FBF8F1] p-3.5 rounded-2xl border border-[#EADCC5] space-y-2.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-[11px] font-black uppercase tracking-wider text-[#431407]">
                                <i class="fa-solid fa-sprout text-[#FF6400] mr-1"></i> Ekinni tanlang (46 ta ochiq dala va issiqxona ekinlari):
                            </span>
                            <span class="text-[10px] font-bold text-slate-500">Topildi: ${filteredCrops.length} ta</span>
                        </div>

                        <div class="flex flex-wrap gap-1.5">${groupPills}</div>

                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <div class="sm:col-span-5 relative">
                                <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                <input type="text" value="${calState.cropSearchQuery}" oninput="window.searchAgroCalendarCrop(this.value)"
                                       placeholder="Ekin yoki nav qidirish..."
                                       class="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold outline-none focus:border-[#FF6400]">
                            </div>
                            <div class="sm:col-span-7">
                                <select onchange="window.selectGeneralCalendarCrop(this.value)"
                                        class="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-[#431407] outline-none focus:border-[#FF6400]">
                                    ${cropOptionsHtml || '<option>Ekin topilmadi</option>'}
                                </select>
                            </div>
                        </div>
                    </div>

                    <!-- Tanlangan ekin pasporti va tezkor qo'shish -->
                    <div class="p-3.5 rounded-2xl bg-gradient-to-r from-[#FFF3E6] to-[#FBF8F1] border border-[#FDBA74] flex flex-wrap items-center justify-between gap-3">
                        <div class="space-y-0.5">
                            <div class="flex items-center gap-2 flex-wrap">
                                <span class="text-sm sm:text-base font-black text-[#431407]">
                                    <i class="fa-solid ${activeCrop.icon} text-[#FF6400] mr-1"></i> ${activeCrop.name}
                                </span>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${activeCrop.env === 'Issiqxona' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">
                                    ${activeCrop.env}
                                </span>
                                <span class="px-2 py-0.5 rounded-full bg-white border border-[#EADCC5] text-[10px] font-extrabold text-[#431407]">
                                    NPK me’yori: ${activeCrop.npk} kg/ga
                                </span>
                            </div>
                            <p class="text-[11px] text-slate-600">
                                <strong>Tavsiya etiladigan navlar:</strong> ${activeCrop.varieties} • <strong>Vegetatsiya davri:</strong> ~${activeCrop.cycleDays} kun
                            </p>
                        </div>

                        <button type="button" onclick="window.openAddFieldModal('${activeCrop.id}')"
                                class="spring-btn px-3.5 py-2 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition shrink-0">
                            <i class="fa-solid fa-calendar-plus"></i> Dalaga qo‘shish
                        </button>
                    </div>

                    <!-- Tanlangan ekinning barcha agrotexnik tavsiyalari -->
                    <div class="space-y-2 max-h-[380px] overflow-y-auto custom-scroll pr-1">
                        ${stageCardsHtml}
                    </div>
                </div>
            `;
        }
        // ---------------------------------------------------------------------
        // TAB 2: MENING DALALARIM (FERMERNING INDIVIDUAL REJASI)
        // ---------------------------------------------------------------------
        else if (calState.activeTab === 'my_fields') {
            if (calState.fields.length === 0) {
                tabContentHtml = `
                    <div class="bg-[#FBF8F1] rounded-2xl border border-dashed border-[#FDBA74] p-6 text-center space-y-3">
                        <div class="w-12 h-12 rounded-2xl bg-[#FFF3E6] text-[#FF6400] flex items-center justify-center text-xl mx-auto">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <div class="space-y-1 max-w-md mx-auto">
                            <h4 class="text-sm sm:text-base font-black text-[#431407]">Hali dalangiz kiritilmagan</h4>
                            <p class="text-xs text-slate-600">
                                46 ta ochiq dala yoki issiqxona ekinlaridan birini tanlab, maydon va ekilgan sanani kiriting — tizim individual agro-kalendar tuzadi.
                            </p>
                        </div>
                        <button type="button" onclick="window.openAddFieldModal()"
                                class="spring-btn px-5 py-2.5 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition">
                            <i class="fa-solid fa-plus"></i> Dala va ekin qo‘shish
                        </button>
                    </div>
                `;
            } else {
                const fieldsChips = calState.fields.map(f => {
                    const tpl = CROP_MAP[f.cropId] || CROP_MAP.kuzgi_bugdoy;
                    return `
                        <div class="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-xs">
                            <div class="flex items-center gap-2">
                                <i class="fa-solid ${tpl.icon} text-[#FF6400]"></i>
                                <div>
                                    <span class="font-black text-[#431407]">${tpl.name} • ${f.area} ga</span>
                                    <span class="block text-[10px] text-slate-500">${f.district} • Ekilgan: ${f.plantedDate} ${f.variety ? `(${f.variety})` : ''}</span>
                                </div>
                            </div>
                            <button type="button" onclick="window.deleteFarmerField('${f.id}')" title="O‘chirish"
                                    class="text-slate-400 hover:text-rose-600 p-1 transition">
                                <i class="fa-solid fa-trash-can text-xs"></i>
                            </button>
                        </div>
                    `;
                }).join('');

                const tasksListHtml = allTasks.map(t => {
                    const statusBadge = t.isDone
                        ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">Bajarildi</span>`
                        : t.diffDays < 0
                            ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">Muddati kelgan</span>`
                            : t.diffDays <= 10
                                ? `<span class="px-2 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[10px] font-extrabold">${t.diffDays === 0 ? 'Bugun' : t.diffDays + ' kundan keyin'}</span>`
                                : `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">Rejada</span>`;

                    return `
                        <div class="p-3.5 rounded-2xl border ${t.isDone ? 'bg-slate-50/80 border-slate-200 opacity-80' : 'bg-white border-[#EADCC5] hover:border-[#FF6400]/60'} transition space-y-2">
                            <div class="flex flex-wrap items-start justify-between gap-2">
                                <div class="flex items-start gap-2.5">
                                    <input type="checkbox" ${t.isDone ? 'checked' : ''} onchange="window.toggleAgroTaskDone('${t.taskId}')"
                                           class="mt-1 w-4 h-4 accent-[#FF6400] rounded cursor-pointer">
                                    <div>
                                        <div class="flex items-center gap-2 flex-wrap">
                                            <span class="text-xs font-black text-[#FF6400]">${formatUzDate(t.dateObj)}</span>
                                            <span class="text-[10px] font-bold text-slate-400">• ${t.phase}</span>
                                            ${statusBadge}
                                        </div>
                                        <h5 class="text-xs sm:text-sm font-extrabold text-[#431407] mt-0.5 ${t.isDone ? 'line-through text-slate-500' : ''}">${t.task}</h5>
                                        <p class="text-[11px] text-slate-600 mt-0.5"><strong>Nima uchun:</strong> ${t.why}</p>
                                    </div>
                                </div>

                                <button type="button" onclick="window.open10DayAgroAdviceModal('${t.taskId}')"
                                        class="spring-btn px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[10px] font-extrabold transition shrink-0">
                                    <i class="fa-solid fa-cloud-sun"></i> 10 kunlik tavsiya
                                </button>
                            </div>

                            <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span class="text-slate-500"><i class="fa-solid fa-circle-info text-[#FF6400] mr-1"></i><strong>Sharoit:</strong> ${t.condition}</span>
                                <button type="button" onclick="window.navigateFromAgroTask('${t.actionType}')"
                                        class="font-extrabold text-[#FF6400] hover:underline inline-flex items-center gap-1">
                                    <i class="fa-solid fa-cart-plus"></i> ${t.product} →
                                </button>
                            </div>
                        </div>
                    `;
                }).join('');

                tabContentHtml = `
                    <div class="space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-extrabold text-[#431407]">Kiritilgan dalalar (${calState.fields.length} ta):</span>
                            <button type="button" onclick="window.openAddFieldModal()"
                                    class="spring-btn px-3 py-1.5 rounded-xl bg-[#FFF3E6] hover:bg-[#FF6400] text-[#9A3412] hover:text-white border border-[#FDBA74] text-xs font-extrabold flex items-center gap-1.5 transition">
                                <i class="fa-solid fa-plus"></i> Yangi dala qo‘shish
                            </button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${fieldsChips}</div>
                        <div class="space-y-2.5 max-h-[420px] overflow-y-auto custom-scroll pr-1">${tasksListHtml}</div>
                    </div>
                `;
            }
        }
        // ---------------------------------------------------------------------
        // TAB 3: AGRO-ESLATMALAR
        // ---------------------------------------------------------------------
        else if (calState.activeTab === 'alerts') {
            const weatherAlerts = (weather.alerts || []).map(a => `
                <div class="p-3 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs">
                    <i class="fa-solid ${a.icon} text-sky-600 mt-0.5"></i>
                    <div>
                        <div class="font-black text-[#431407]">${a.title} (${districtLabel})</div>
                        <p class="text-[11px] text-slate-700 mt-0.5">${a.desc}</p>
                    </div>
                </div>
            `).join('');

            const upcomingTasks = allTasks.filter(t => !t.isDone && t.diffDays >= -3 && t.diffDays <= 14);
            const upcomingHtml = upcomingTasks.length > 0
                ? upcomingTasks.map(t => `
                    <div class="p-3 rounded-2xl bg-white border border-[#EADCC5] flex items-center justify-between gap-2 text-xs">
                        <div>
                            <span class="text-[10px] font-extrabold text-[#FF6400]">${formatUzDate(t.dateObj)} • ${t.fieldName}</span>
                            <div class="font-extrabold text-[#431407]">${t.task}</div>
                        </div>
                        <button type="button" onclick="window.open10DayAgroAdviceModal('${t.taskId}')"
                                class="px-2.5 py-1.5 rounded-xl bg-[#FFF3E6] text-[#FF6400] text-[10px] font-extrabold shrink-0">
                            10 kunlik reja →
                        </button>
                    </div>
                `).join('')
                : `<p class="text-xs text-slate-500 p-3 bg-[#FBF8F1] rounded-xl">Yaqin 14 kun ichida kutilayotgan rejadagi ishlar yo‘q. "Umumiy kalendar"dan ekin tanlab dalangizga qo‘shing.</p>`;

            tabContentHtml = `
                <div class="space-y-3">
                    <div class="space-y-2">
                        <span class="text-xs font-black text-[#431407]">Ob-havo asosidagi faol agro-eslatmalar:</span>
                        ${weatherAlerts || '<p class="text-xs text-slate-500">Ob-havo ma’lumotlari yuklanmoqda...</p>'}
                    </div>
                    <div class="space-y-2">
                        <span class="text-xs font-black text-[#431407]">Yaqinlashayotgan dala ishlari:</span>
                        ${upcomingHtml}
                    </div>
                </div>
            `;
        }

        section.innerHTML = `
            <div class="bg-white rounded-3xl border border-[#EADCC5] p-5 sm:p-7 shadow-sm space-y-5">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div class="flex items-start sm:items-center gap-3">
                        <div class="w-11 h-11 rounded-2xl bg-[#FF6400] text-white flex items-center justify-center text-lg shadow-sm shrink-0">
                            <i class="fa-solid fa-calendar-days"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-2 flex-wrap">
                                <h2 class="text-lg sm:text-2xl font-black text-[#431407]">Bog‘bon Agro-Kalendar</h2>
                                <span class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[11px] font-extrabold text-[#9A3412]">
                                    46 ta ekin • ${regionLabel}
                                </span>
                            </div>
                            <p class="text-xs text-slate-500 font-medium mt-0.5">
                                Ochiq dala va issiqxona ekinlari uchun bosqichma-bosqich agrotexnik rejalashtiruvchi
                            </p>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="window.open10DayAgroAdviceModal()"
                                class="spring-btn px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6400] to-[#D95500] text-white text-xs font-extrabold flex items-center gap-2 shadow-sm transition">
                            <i class="fa-solid fa-cloud-sun-rain"></i>
                            <span>10 kunlik ob-havo tavsiyalari</span>
                        </button>
                        <button type="button" onclick="window.openAddFieldModal()"
                                class="spring-btn px-3.5 py-2.5 rounded-xl bg-[#431407] hover:bg-[#7C2D12] text-white text-xs font-extrabold flex items-center gap-1.5 transition">
                            <i class="fa-solid fa-plus"></i> Ekin kiritish
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <!-- Chap ustun: Statistika va Oylik taqvim -->
                    <div class="lg:col-span-4 space-y-4">
                        <div class="grid grid-cols-3 gap-2 text-center">
                            <div class="p-2.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5]">
                                <span class="block text-lg font-black text-[#431407]">${allTasks.length}</span>
                                <span class="text-[10px] font-bold text-slate-500">Jami ishlar</span>
                            </div>
                            <div class="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                                <span class="block text-lg font-black text-emerald-700">${doneCount}</span>
                                <span class="text-[10px] font-bold text-emerald-700">Bajarilgan</span>
                            </div>
                            <div class="p-2.5 rounded-2xl bg-[#FFF3E6] border border-[#FDBA74]">
                                <span class="block text-lg font-black text-[#FF6400]">${pendingCount}</span>
                                <span class="text-[10px] font-bold text-[#9A3412]">Kutilmoqda</span>
                            </div>
                        </div>

                        <div class="bg-white rounded-2xl border border-[#EADCC5] p-3.5 space-y-3">
                            <div class="flex items-center justify-between">
                                <button type="button" onclick="window.shiftAgroCalendarMonth(-1)" class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs">
                                    <i class="fa-solid fa-chevron-left"></i>
                                </button>
                                <span class="text-xs font-black text-[#431407]">${MONTHS_UZ[calState.viewMonth]} ${calState.viewYear}</span>
                                <button type="button" onclick="window.shiftAgroCalendarMonth(1)" class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs">
                                    <i class="fa-solid fa-chevron-right"></i>
                                </button>
                            </div>
                            <div class="grid grid-cols-7 gap-1">${calendarGridHtml}</div>
                            <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                                <span><span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1"></span>Rejalashtirilgan ish</span>
                                <button type="button" onclick="window.open10DayAgroAdviceModal()" class="font-extrabold text-[#FF6400] hover:underline">
                                    10 kunlik prognoz →
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- O'ng ustun: 3 ta bo'lim -->
                    <div class="lg:col-span-8 space-y-4">
                        <div class="grid grid-cols-3 gap-2 bg-[#F6EFE2] p-1 rounded-2xl border border-[#EADCC5]">
                            <button type="button" onclick="window.switchAgroCalendarTab('general')"
                                    class="py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${calState.activeTab === 'general' ? 'bg-[#FF6400] text-white shadow-sm' : 'text-[#431407] hover:bg-white/60'}">
                                <i class="fa-solid fa-calendar-check"></i> <span>Ekinlar katalogi (46)</span>
                            </button>
                            <button type="button" onclick="window.switchAgroCalendarTab('my_fields')"
                                    class="py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${calState.activeTab === 'my_fields' ? 'bg-[#FF6400] text-white shadow-sm' : 'text-[#431407] hover:bg-white/60'}">
                                <i class="fa-solid fa-seedling"></i> <span>Mening dalalarim</span>
                            </button>
                            <button type="button" onclick="window.switchAgroCalendarTab('alerts')"
                                    class="py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${calState.activeTab === 'alerts' ? 'bg-[#FF6400] text-white shadow-sm' : 'text-[#431407] hover:bg-white/60'}">
                                <i class="fa-solid fa-bell"></i> <span>Agro-eslatmalar</span>
                            </button>
                        </div>

                        ${tabContentHtml}
                    </div>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 2. QALQIB CHIQUVCHI OYNA: FERMERLARGA 10 KUNLIK OB-HAVO TAVSIYALARI
    // =========================================================================
    window.open10DayAgroAdviceModal = function (focusTaskId) {
        let modal = document.getElementById('agro10DayAdviceModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'agro10DayAdviceModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5';
            modal.onclick = function (e) {
                if (e.target === modal) window.close10DayAgroAdviceModal();
            };
            document.body.appendChild(modal);
        }
        modal.classList.remove('hidden');

        const weather = window.BOGBON_WEATHER || {};
        const daily = weather.daily;
        const district = weather.districtName || "Jomboy tumani";
        const region = weather.regionName || "Samarqand viloyati";
        const activeCrop = CROP_MAP[calState.selectedCropId] || CROP_MAP.kuzgi_bugdoy;

        const allTasks = buildAllFieldTasks();
        const focusedTask = focusTaskId ? allTasks.find(t => t.taskId === focusTaskId) : null;

        let dailyAdviceCards = '';
        if (daily && Array.isArray(daily.time)) {
            dailyAdviceCards = daily.time.map((dateStr, idx) => {
                const d = new Date(dateStr + 'T00:00:00');
                const label = idx === 0 ? "Bugun" : idx === 1 ? "Ertaga" : `${d.getDate()}-${MONTHS_SHORT[d.getMonth()]}`;
                const wInfo = typeof window.getBogbonWmoInfo === 'function'
                    ? window.getBogbonWmoInfo(daily.weather_code[idx])
                    : { text: "O‘zgaruvchan", icon: "fa-cloud-sun", color: "text-amber-500" };

                const tMax = Math.round(daily.temperature_2m_max[idx]);
                const tMin = Math.round(daily.temperature_2m_min[idx]);
                const rainMm = Number(daily.precipitation_sum[idx] || 0);
                const rainProb = Number(daily.precipitation_probability_max?.[idx] || 0);
                const windMax = Math.round(daily.wind_speed_10m_max[idx] || 0);

                let adviceTitle = "Dala va bog‘ ishlari uchun qulay kun";
                let adviceDesc = `${activeCrop.name} uchun o‘g‘itlash, qator orasiga ishlov berish va bargdan purkash ishlarini bajarish mumkin.`;
                let badgeCls = "bg-emerald-100 text-emerald-800";

                if (tMin <= 1) {
                    adviceTitle = "Sovuq xavfi — Himoya chorasi ko‘ring";
                    adviceDesc = `Tungi harorat ${tMin > 0 ? '+' : ''}${tMin}°C gacha tushadi. Issiqxona isitishini tekshiring, ochiq daladagi nihollarni plyonka bilan himoyalang.`;
                    badgeCls = "bg-rose-100 text-rose-800";
                } else if (rainMm >= 4 || rainProb >= 60) {
                    adviceTitle = "Yog‘ingarchilik — Sug‘orish va purkashni kechiktiring";
                    adviceDesc = `${rainMm.toFixed(1)} mm yomg‘ir kutilmoqda (${rainProb}%). Tabiiy namlik hisobiga sug‘orishni qisqartiring, kontakt dorilarni yomg‘irdan keyinga qoldiring.`;
                    badgeCls = "bg-sky-100 text-sky-800";
                } else if (windMax >= 18) {
                    adviceTitle = "Kuchli shamol — Purkash tavsiya etilmaydi";
                    adviceDesc = `Shamol ${windMax} km/soatgacha kuchayadi. Pestitsid va bargdan oziqlantirish o‘rniga ildizdan o‘g‘itlash yoki texnik ishlarni bajaring.`;
                    badgeCls = "bg-amber-100 text-amber-800";
                } else if (tMax >= 35) {
                    adviceTitle = "Yuqori issiq — Sug‘orishni kechki salqinga o‘tkazing";
                    adviceDesc = `Kunduzi +${tMax}°C issiq bo‘ladi. Kunning o‘rtasida purkash va sug‘orish o‘simlik bargini kuydirishi mumkin.`;
                    badgeCls = "bg-amber-100 text-amber-800";
                }

                const matchingFieldTask = allTasks.find(t => t.dateStr === dateStr && !t.isDone);

                return `
                    <div class="p-3.5 rounded-2xl ${idx === 0 ? 'bg-[#FFF3E6] border-2 border-[#FF6400]/70' : 'bg-white border border-[#EADCC5]'} space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5">
                                <div class="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-base ${wInfo.color} shrink-0">
                                    <i class="fa-solid ${wInfo.icon}"></i>
                                </div>
                                <div>
                                    <div class="flex items-center gap-2 flex-wrap">
                                        <span class="text-xs font-black text-[#431407]">${label}</span>
                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCls}">${adviceTitle}</span>
                                    </div>
                                    <span class="text-[10px] font-semibold text-slate-500">${wInfo.text} • Yomg‘ir: ${rainProb}% (${rainMm.toFixed(1)} mm) • Shamol: ${windMax} km/s</span>
                                </div>
                            </div>
                            <div class="text-right shrink-0">
                                <span class="text-xs sm:text-sm font-black text-[#FF6400]">+${tMax}°</span>
                                <span class="text-slate-300">/</span>
                                <span class="text-xs font-extrabold text-sky-700">${tMin > 0 ? '+' : ''}${tMin}°</span>
                            </div>
                        </div>

                        <p class="text-[11px] text-slate-700 leading-relaxed pl-11">${adviceDesc}</p>

                        ${matchingFieldTask ? `
                            <div class="ml-11 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
                                <i class="fa-solid fa-calendar-check text-emerald-600"></i>
                                <span>Sizning rejangiz: <strong>${matchingFieldTask.task}</strong> (${matchingFieldTask.fieldName})</span>
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('');
        } else {
            dailyAdviceCards = `
                <div class="p-6 text-center space-y-2 bg-white rounded-2xl border border-[#EADCC5]">
                    <p class="text-xs font-bold text-slate-600">Ob-havo ma’lumotlari yuklanmoqda...</p>
                    <button type="button" onclick="if(typeof requestGpsAgroWeather==='function') requestGpsAgroWeather(true);"
                            class="px-4 py-2 rounded-xl bg-[#FF6400] text-white text-xs font-extrabold">
                        Ob-havoni yangilash
                    </button>
                </div>
            `;
        }

        modal.innerHTML = `
            <div class="bg-[#FBF8F1] rounded-3xl max-w-3xl w-full shadow-2xl border-2 border-[#EADCC5] overflow-hidden animate-modal max-h-[92vh] flex flex-col">
                <div class="px-5 py-4 bg-white border-b border-[#EADCC5] flex items-center justify-between gap-2 shrink-0">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-[#FF6400] text-white flex items-center justify-center shadow-sm">
                            <i class="fa-solid fa-cloud-sun-rain text-base"></i>
                        </div>
                        <div>
                            <h3 class="text-base sm:text-lg font-black text-[#431407]">Fermerlar uchun 10 kunlik agro-tavsiyalar</h3>
                            <p class="text-[11px] font-semibold text-slate-500">Hudud: <strong>${district}, ${region}</strong> • Ekin: <strong>${activeCrop.name}</strong></p>
                        </div>
                    </div>
                    <button type="button" onclick="window.close10DayAgroAdviceModal()"
                            class="spring-btn w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 flex items-center justify-center transition">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="p-4 sm:p-5 overflow-y-auto custom-scroll space-y-3">
                    ${focusedTask ? `
                        <div class="p-3.5 rounded-2xl bg-[#431407] text-white space-y-1">
                            <span class="text-[10px] font-extrabold uppercase tracking-wider text-orange-300">Tanlangan agrotexnik vazifa</span>
                            <div class="text-sm font-black">${focusedTask.task} — ${formatUzDate(focusedTask.dateObj)}</div>
                            <p class="text-xs text-orange-100">${focusedTask.condition}</p>
                        </div>
                    ` : ''}

                    ${dailyAdviceCards}
                </div>
            </div>
        `;
    };

    window.close10DayAgroAdviceModal = function () {
        const modal = document.getElementById('agro10DayAdviceModal');
        if (modal) modal.classList.add('hidden');
    };

    // =========================================================================
    // 3. FERMER DALASINI QO'SHISH MODALI (46 TA EKIN BILAN)
    // =========================================================================
    window.openAddFieldModal = function (preselectedCropId) {
        let modal = document.getElementById('addFarmerFieldModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'addFarmerFieldModal';
            modal.className = 'fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4';
            modal.onclick = function (e) {
                if (e.target === modal) window.closeAddFieldModal();
            };
            document.body.appendChild(modal);
        }

        const weather = window.BOGBON_WEATHER || {};
        const defaultRegion = weather.regionName || "Samarqand viloyati";
        const defaultDistrict = weather.districtName || "Jomboy tumani";
        const todayIso = new Date().toISOString().slice(0, 10);
        const targetCropId = preselectedCropId || calState.selectedCropId || 'kuzgi_bugdoy';

        const cropOpts = ALL_46_CROPS.map(c =>
            `<option value="${c.id}" ${c.id === targetCropId ? 'selected' : ''}>${c.name} (${c.env})</option>`
        ).join('');

        const regions = window.BOGBON_UZ_REGIONS || { "Samarqand viloyati": { districts: { "Jomboy tumani": {} } } };
        const regionOpts = Object.keys(regions).map(r =>
            `<option value="${r}" ${r === defaultRegion ? 'selected' : ''}>${r}</option>`
        ).join('');

        const activeReg = regions[defaultRegion] || Object.values(regions)[0];
        const districtOpts = Object.keys(activeReg.districts).map(d =>
            `<option value="${d}" ${d === defaultDistrict ? 'selected' : ''}>${d}</option>`
        ).join('');

        const selectedCropObj = CROP_MAP[targetCropId] || ALL_46_CROPS[0];

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-2 border-[#EADCC5] animate-modal space-y-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div class="flex items-center gap-2.5">
                        <div class="w-10 h-10 rounded-xl bg-[#FF6400] text-white flex items-center justify-center">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <div>
                            <h3 class="text-base font-black text-[#431407]">Dala yoki issiqxona kiritish</h3>
                            <p class="text-[11px] text-slate-500">46 ta ekin asosida individual reja tuzish</p>
                        </div>
                    </div>
                    <button type="button" onclick="window.closeAddFieldModal()" class="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onsubmit="window.submitFarmerFieldForm(event)" class="space-y-3 text-xs">
                    <div>
                        <label class="block font-extrabold text-[#431407] mb-1">1. Ekin turi (46 xil ochiq dala va issiqxona) *</label>
                        <select id="fieldCropInput" onchange="window.onFieldModalCropChange(this.value)" required
                                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                            ${cropOpts}
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-[#431407] mb-1">2. Maydon (gektar) *</label>
                            <input type="number" id="fieldAreaInput" step="0.05" min="0.05" value="5" required
                                   class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                        </div>
                        <div>
                            <label class="block font-extrabold text-[#431407] mb-1">3. Ekilgan sana *</label>
                            <input type="date" id="fieldDateInput" value="${todayIso}" required
                                   class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-[#431407] mb-1">4. Viloyat *</label>
                            <select id="fieldRegionInput" onchange="window.updateFieldModalDistricts(this.value)"
                                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                                ${regionOpts}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold text-[#431407] mb-1">5. Tuman *</label>
                            <select id="fieldDistrictInput"
                                    class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                                ${districtOpts}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block font-extrabold text-[#431407] mb-1">6. Nav nomi (ixtiyoriy)</label>
                        <input type="text" id="fieldVarietyInput" placeholder="Masalan: ${selectedCropObj.varieties.split(',')[0]}"
                               class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-semibold outline-none focus:border-[#FF6400]">
                    </div>

                    <button type="submit" class="spring-btn w-full py-3 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white font-extrabold text-xs sm:text-sm shadow-md transition">
                        <i class="fa-solid fa-calendar-plus mr-1"></i> Individual agro-kalendar tuzish
                    </button>
                </form>
            </div>
        `;
        modal.classList.remove('hidden');
    };

    window.onFieldModalCropChange = function (cropId) {
        const inp = document.getElementById('fieldVarietyInput');
        const obj = CROP_MAP[cropId];
        if (inp && obj) {
            inp.placeholder = `Masalan: ${obj.varieties.split(',')[0]}`;
        }
    };

    window.closeAddFieldModal = function () {
        const modal = document.getElementById('addFarmerFieldModal');
        if (modal) modal.classList.add('hidden');
    };

    window.updateFieldModalDistricts = function (regionName) {
        const distSel = document.getElementById('fieldDistrictInput');
        const regions = window.BOGBON_UZ_REGIONS || {};
        if (!distSel || !regions[regionName]) return;
        distSel.innerHTML = Object.keys(regions[regionName].districts).map(d =>
            `<option value="${d}">${d}</option>`
        ).join('');
    };

    window.submitFarmerFieldForm = function (e) {
        e.preventDefault();
        const cropId = document.getElementById('fieldCropInput').value;
        const area = Number(document.getElementById('fieldAreaInput').value) || 1;
        const plantedDate = document.getElementById('fieldDateInput').value;
        const region = document.getElementById('fieldRegionInput').value;
        const district = document.getElementById('fieldDistrictInput').value;
        const variety = document.getElementById('fieldVarietyInput').value.trim();

        calState.fields.push({
            id: 'fld_' + Date.now(),
            cropId,
            area,
            plantedDate,
            region,
            district,
            variety
        });

        saveCalendarStorage();
        calState.activeTab = 'my_fields';
        calState.selectedCropId = cropId;
        window.closeAddFieldModal();
        renderAgroCalendarSection();

        if (typeof window.showToast === 'function') {
            window.showToast("Individual agro-kalendar muvaffaqiyatli tuzildi!");
        }
    };

    // =========================================================================
    // YORDAMCHI BOSHQARUV FUNKSIYALARI
    // =========================================================================
    window.switchAgroCalendarTab = function (tab) {
        calState.activeTab = tab;
        renderAgroCalendarSection();
    };

    window.setAgroCalendarGroup = function (groupId) {
        calState.selectedGroup = groupId;
        renderAgroCalendarSection();
    };

    window.searchAgroCalendarCrop = function (query) {
        calState.cropSearchQuery = query;
        renderAgroCalendarSection();
    };

    window.selectGeneralCalendarCrop = function (cropId) {
        calState.selectedCropId = cropId;
        renderAgroCalendarSection();
    };

    window.shiftAgroCalendarMonth = function (delta) {
        let m = calState.viewMonth + delta;
        let y = calState.viewYear;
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

    window.deleteFarmerField = function (fieldId) {
        calState.fields = calState.fields.filter(f => f.id !== fieldId);
        saveCalendarStorage();
        renderAgroCalendarSection();
    };

    window.navigateFromAgroTask = function (actionType) {
        if (actionType === 'fert' && typeof window.openCalculatorSection === 'function') {
            window.openCalculatorSection();
        } else if (actionType === 'irr' && typeof window.openCalcModal === 'function') {
            window.openCalcModal();
        } else if (typeof window.switchMainView === 'function') {
            const tabMap = { seeds: 'seeds', chem: 'chem', goods: 'agrogoods', fert: 'fertilizers', irr: 'irrigation' };
            window.switchMainView(tabMap[actionType] || 'fertilizers');
        }
    };

    function initAgroCalendar() {
        loadCalendarStorage();
        mountAgroCalendarSection();
        window.addEventListener('bogbonWeatherUpdated', renderAgroCalendarSection);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAgroCalendar);
    } else {
        initAgroCalendar();
    }
})();
