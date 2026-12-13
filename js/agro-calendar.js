// =========================================================================
// BOG'BON AGROMARKET — AQLLI AGRO-KALENDAR VA 10 KUNLIK TAVSIYALAR (js/agro-calendar.js)
// =========================================================================
(function () {
    const FIELDS_STORAGE_KEY = 'bogbon_farmer_fields_v1';
    const DONE_TASKS_STORAGE_KEY = 'bogbon_done_tasks_v1';

    const MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    const MONTHS_SHORT = ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"];
    const WEEKDAYS_SHORT = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

    // Ekinlar bo'yicha agrotexnik bosqichlar (ekilgan sanadan kunlar hisobida + oylik mavsumiy reja)
    const CROP_TEMPLATES = {
        wheat: {
            id: "wheat",
            name: "Kuzgi bug‘doy",
            icon: "fa-wheat-awn",
            varieties: ["Timiryazevka 150", "Yelanchik", "Alekseyvich", "Graf", "Grom"],
            stages: [
                { offsetDays: -10, phase: "Ekish oldidan", task: "Yer tayyorlash va fosforli asosiy o‘g‘itlash", why: "Ildiz tizimi baquvvat rivojlanishi va qishlashga chidamlilik uchun.", condition: "Tuproq namligi 60–70% bo‘lganda shudgorlash va tekislash.", product: "Ammofos / Superfosfat", actionType: "fert" },
                { offsetDays: 0,   phase: "Ekish davri", task: "Sertifikatlangan elita urug‘ ekish", why: "Bir tekis ko‘chat qalinligi va yuqori hosil poydevori.", condition: "Tuproq harorati +12...+16°C, ekish chuqurligi 4–5 sm.", product: "Elita bug‘doy urug‘lari", actionType: "seeds" },
                { offsetDays: 14,  phase: "Nihollash", task: "Nihollar unib chiqishi va qalinligini tekshirish", why: "Siqilgan yoki siyrak joylarni erta aniqlash.", condition: "1 m² da 400–450 ta sog‘lom nihol bo‘lishi maqsadga muvofiq.", product: "Biostimulyator (Izabion / Aminomass)", actionType: "chem" },
                { offsetDays: 45,  phase: "Kuzgi rivojlanish", task: "Kuzgi tuplanish va ildiz holatini baholash", why: "Qishki sovuqlarga kirishdan oldin o‘simlik 3–4 poya hosil qilishi kerak.", condition: "Kechki kuzgi vegetatsiya davrida kuzatuv.", product: "Kaliy sulfat / Monokaliy fosfat", actionType: "fert" },
                { offsetDays: 135, phase: "Bahorgi uyg‘onish", task: "Bahorgi 1-azotli oziqlantirish va begona o‘tlarga qarshi kurash", why: "Vegetatsiya tiklanganda faol poya hosil qilishni tezlashtiradi.", condition: "Havo harorati +8°C dan oshganda, shamolsiz kunda.", product: "Ammiakli selitra / Karbamid + Gerbitsid", actionType: "fert" },
                { offsetDays: 165, phase: "Tuplanish – Naychalash", task: "2-oziqlantirish va suv rejasini yo‘lga qo‘yish", why: "Boshoq elementlari shakllanadigan eng muhim kritik davr.", condition: "Tuproq namligi 70% dan tushmasligi kerak.", product: "Karbamid + Xelatli mikroo‘g‘itlar", actionType: "irr" },
                { offsetDays: 195, phase: "Boshoqlash", task: "Zang kasalligi, shira va xasva zararkunandalarini kuzatish", why: "Barg va boshoqni saqlab qolish hosil sifatini 25–30% oshiradi.", condition: "Shamol tezligi 15 km/soatdan past bo‘lgan ertalabki/kechki soatlarda.", product: "Fungitsid va Insektitsidlar", actionType: "chem" },
                { offsetDays: 225, phase: "Pishish", task: "Sut-mum pishish davrida oxirgi sug‘orishni to‘xtatish", why: "Don to‘lishishi va yotib qolishining oldini olish.", condition: "Kombaуn va omborxonalarni tayyorlash.", product: "Qoplar va saqlash jihozlari", actionType: "goods" },
                { offsetDays: 245, phase: "O‘rim-yig‘im", task: "Hosilni qisqa muddatda va nobudgarchiliksiz yig‘ish", why: "Don namligi 13–14% bo‘lganda sifatli saqlanadi.", condition: "Quruq va ochiq ob-havo sharoitida.", product: "Q/X texnika va jihozlar", actionType: "goods" }
            ],
            seasonalByMonth: {
                0: [{ task: "Qishki tinim davri nazorati", desc: "Dalada suv to‘planib qolmasligi va muz qatlamini tekshirish." }],
                1: [{ task: "Bahorgi uyg‘onishga tayyorgarlik", desc: "Azotli o‘g‘itlar zaxirasini shakllantirish va dalani ko‘rikdan o‘tkazish." }],
                2: [{ task: "1-azotli oziqlantirish va begona o‘t nazorati", desc: "Ammiakli selitra berish va gerbitsid sepishni rejalashtirish." }],
                3: [{ task: "Naychalash davri: 2-oziqlantirish va sug‘orish", desc: "NPK va bargdan mikroo‘g‘itlar bilan oziqlantirish." }],
                4: [{ task: "Boshoqlash: Kasallik va zararkunandalarga qarshi himoya", desc: "Zang, un shudring va zararli xasvaga qarshi ishlov berish." }],
                5: [{ task: "O‘rim-yig‘im mavsumi", desc: "Don pishishini nazorat qilish va hosilni yig‘ib olish." }],
                6: [{ task: "Somon yig‘ish va yerni shudgorlash", desc: "Takroriy ekin yoki kuzgi shudgor uchun yerni tayyorlash." }],
                7: [{ task: "Yer tekislash va fosforli o‘g‘it solish", desc: "Yangi mavsum uchun tuproq unumdorligini tiklash." }],
                8: [{ task: "Kuzgi ekish oldi tayyorgarlik", desc: "Elita urug‘larni dorilash va ekish texnikasini sozlash." }],
                9: [{ task: "Asosiy kuzgi bug‘doy ekish davri", desc: "Optimal muddatda sertifikatlangan urug‘larni ekish." }],
                10: [{ task: "Nihollar unib chiqishini nazorat qilish", desc: "Ko‘chat qalinligi va kuzgi sug‘orishni tekshirish." }],
                11: [{ task: "Kuzgi tuplanish va tuproq namligini baholash", desc: "O‘simlikning qishlashga tayyorlik holatini kuzatish." }]
            }
        },
        cotton: {
            id: "cotton",
            name: "G‘o‘za (Paxta)",
            icon: "fa-seedling",
            varieties: ["S-6524", "Buxoro-102", "Andijon-36", "Porloq-4"],
            stages: [
                { offsetDays: -12, phase: "Ekish oldidan", task: "Chigit ekish oldi yer tayyorlash va pushta olish", why: "Tuproq harorati tez ko‘tarilishi va namlik saqlanishi uchun.", condition: "Tuproq 10 sm chuqurlikda +14°C ga yetganda.", product: "Ammofos / Kaliy xlorid", actionType: "fert" },
                { offsetDays: 0,   phase: "Ekish davri", task: "Dorilangan chigit ekish", why: "Ildiz chirish kasalliklari va tuproq zararkunandalaridan himoya.", condition: "Yomg‘irsiz, iliq bahor kunlarida.", product: "Urug‘ dorilagich preparatlar", actionType: "chem" },
                { offsetDays: 15,  phase: "Nihollash", task: "Qatqaloqni yumshatish va yagonalash", why: "Nihollar nafas olishi va bir tekis o‘sishi uchun.", condition: "Yomg‘irdan keyin qatqaloq hosil bo‘lganda darhol.", product: "Biostimulyatorlar", actionType: "chem" },
                { offsetDays: 45,  phase: "Shonalash", task: "1-kultivatsiya, oziqlantirish va shira/trips nazorati", why: "Hosil shoxlari sonini ko‘paytirish.", condition: "Shamol tezligi 15 km/soatdan past bo‘lganda purkash.", product: "Karbamid + Insektitsid", actionType: "fert" },
                { offsetDays: 75,  phase: "Gullash – Tugish", task: "Tomchilatib yoki egatlab sug‘orish va NPK berish", why: "Ko‘sak to‘kilishining oldini olish.", condition: "Issiq kunlarda kechki soatlarda sug‘orish.", product: "Tomchilatib sug‘orish tizimi / NPK", actionType: "irr" },
                { offsetDays: 110, phase: "Ko‘sak to‘lishi", task: "Chilpish (chekanka) va ko‘sak qurtiga qarshi nazorat", why: "Oziqa moddalarni ko‘saklar yetilishiga yo‘naltirish.", condition: "Har bir tupda 14–16 ta hosil shoxi shakllanganda.", product: "Maxsus insektitsidlar", actionType: "chem" },
                { offsetDays: 145, phase: "Pishish – Terim", task: "Defoliatsiya va paxta terimiga tayyorgarlik", why: "Ko‘saklar bir tekis ochilishi va toza hosil olish uchun.", condition: "Ko‘saklarning 50–60% ochilganda, havo harorati +18°C dan yuqori bo‘lganda.", product: "Defoliantlar", actionType: "chem" }
            ],
            seasonalByMonth: {
                3: [{ task: "Chigit ekish va qatqaloqqa qarshi kurash", desc: "Tuproq haroratini kuzatib ekishni boshlash." }],
                4: [{ task: "Yagonalash va 1-kompleks oziqlantirish", desc: "Shonalash davriga tayyorgarlik va zararkunandalar nazorati." }],
                5: [{ task: "Gullash davri: Sug‘orish va bargdan oziqlantirish", desc: "Azot-fosfor-kaliy muvozanatini saqlash." }],
                6: [{ task: "Ko‘sak to‘plash va chilpish (chekanka)", desc: "Ko‘sak qurti va o‘rgimchakkanaga qarshi himoya." }],
                7: [{ task: "Ko‘sak yetilishi va oxirgi sug‘orishlar", desc: "Hosilni to‘kishning oldini olish." }],
                8: [{ task: "Defoliatsiya va terim mavsumi", desc: "Ob-havo ochiq kunlarida terimni tashkil etish." }]
            }
        },
        tomato: {
            id: "tomato",
            name: "Pomidor (Ochiq dala / Issiqxona)",
            icon: "fa-apple-whole",
            varieties: ["Pink Paradise", "Bobkat F1", "Volgogradskiy", "Liana"],
            stages: [
                { offsetDays: 0,   phase: "Ko‘chat ekish", task: "Ko‘chatlarni doimiy joyga o‘tqazish va ildiz oldirish", why: "Stressni kamaytirish va ildiz tizimini tez tutashtirish.", condition: "Tungi harorat +10°C dan yuqori bo‘lganda.", product: "Fosforli start o‘g‘it + Aminokislota", actionType: "fert" },
                { offsetDays: 18,  phase: "Vegetativ o‘sish", task: "Birinchi chopiq, bog‘lash va azot-kalsiy berish", why: "Poya mustahkamligi va uchki chirish (vershinnaya gnil) oldini olish.", condition: "Tomchilatib sug‘orish orqali fertigatsiya.", product: "Kalsiy nitrat", actionType: "fert" },
                { offsetDays: 38,  phase: "Gullash", task: "Changlanishni yaxshilash va fitoftoroz profilaktikasi", why: "Gul to‘kilmasligi va meva tugishi uchun.", condition: "Namlik yuqori bo‘lsa profilaktik fungitsid.", product: "Bor + Mikroo‘g‘itlar / Fungitsid", actionType: "chem" },
                { offsetDays: 60,  phase: "Meva tugish", task: "Kaliyga boy o‘g‘itlash va muntazam sug‘orish", why: "Meva vazni, rangi va qanddorligini oshirish.", condition: "Tuproq namligini bir me’yorda ushlash (yorilish oldini olish).", product: "Kaliy sulfat / Monokaliy fosfat", actionType: "irr" },
                { offsetDays: 85,  phase: "Hosil terimi", task: "Bosqichma-bosqich terim va o‘simlikni quvvatlash", why: "Yuqori shodalardagi mevalar ham to‘liq yetilishi uchun.", condition: "Ertalabki salqin soatlarda terim.", product: "Biostimulyatorlar", actionType: "chem" }
            ],
            seasonalByMonth: {
                2: [{ task: "Issiqxonada ko‘chat yetishtirish", desc: "Harorat va yorug‘lik rejimini nazorat qilish." }],
                3: [{ task: "Ochiq dalaga ko‘chat ekishga tayyorgarlik", desc: "Tuproqni o‘g‘itlash va tomchilatib sug‘orish lentalarini yotqizish." }],
                4: [{ task: "Ko‘chat ekish va dastlabki oziqlantirish", desc: "Sovuq urish xavfidan himoya qilish." }],
                5: [{ task: "Gullash va kasalliklarga qarshi himoya", desc: "Fitoftoroz va oqqanotga qarshi profilaktika." }],
                6: [{ task: "Meva yetilishi: Kaliy va Kalsiy rejimi", desc: "Muntazam sug‘orish va hosil terimi." }]
            }
        },
        orchard: {
            id: "orchard",
            name: "Mevali bog‘ (Olxo‘ri, Olma, Gilos)",
            icon: "fa-tree",
            varieties: ["Vengerka domashnaya", "Golden Delishes", "Semerenko", "Valovye serdtse"],
            stages: [
                { offsetDays: 0,   phase: "Erta bahor (Kurtak yozish oldi)", task: "Shakl berish (kesish) va 1-profilaktik purkash", why: "Qishlagan zararkunanda va zamburug‘ sporalarini yo‘qotish.", condition: "Kurtak bo‘rtishidan oldin, shamolsiz +5°C dan yuqori kunda.", product: "Mis kuporosi / Bordo suyuqligi / Karbamid", actionType: "chem" },
                { offsetDays: 25,  phase: "G‘unchalash", task: "Shira va barg o‘rovchilarga qarshi himoya", why: "Gul kurtaklarini zararkunandalardan saqlash.", condition: "Gullash boshlanishidan oldin (asalarilarga zarar yetkazmaslik uchun).", product: "Insektitsid + Bor mikroo‘g‘iti", actionType: "chem" },
                { offsetDays: 50,  phase: "Meva tugish", task: "Fertigatsiya (tomchilatib o‘g‘itlash) va meva qurti nazorati", why: "Meva to‘kilishini kamaytirish va yirik meva shakllantirish.", condition: "Kechki salqin soatlarda purkash.", product: "NPK + Kalsiy nitrat", actionType: "irr" },
                { offsetDays: 95,  phase: "Meva to‘lishishi", task: "Kaliy va mikroelementlar bilan oziqlantirish", why: "Meva ta’mi, rangi va saqlanuvchanligini oshirish.", condition: "Sug‘orish me’yorini tuproq namligiga moslash.", product: "Kaliy sulfat / Xelatlar", actionType: "fert" },
                { offsetDays: 140, phase: "Hosil terimi va kuzgi oziqlantirish", task: "Hosilni yig‘ish va kelasi yil kurtaklari uchun oziqlantirish", why: "Daraxtning qishlashga kuch to‘plashi uchun.", condition: "Quruq ob-havoda terim.", product: "Ammofos + Kaliy sulfat", actionType: "fert" }
            ],
            seasonalByMonth: {
                1: [{ task: "Qishki kesish va bog‘ni tozalash", desc: "Qurigan shoxlarni olib tashlash va shakl berish." }],
                2: [{ task: "Kurtak yozish oldi 1-purkash", desc: "Zamburug‘ va shira tuxumlariga qarshi ishlov." }],
                3: [{ task: "Gullash oldi va gullashdan keyingi himoya", desc: "Meva qurti va un shudringga qarshi kurash." }],
                4: [{ task: "Tomchilatib sug‘orish va fertigatsiya", desc: "Mevalar jadal o‘sish davrida oziqlantirish." }],
                5: [{ task: "Yozgi sug‘orish va bargdan oziqlantirish", desc: "Issiq kunlarda namlikni saqlash." }],
                9: [{ task: "Kuzgi asosiy o‘g‘itlash va yaxob suvi", desc: "Kelgusi yil hosili uchun poydevor." }]
            }
        }
    };

    let calState = {
        activeTab: 'my_fields', // 'general' | 'my_fields' | 'alerts'
        selectedCropId: 'wheat',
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

    function formatUzShortDate(dateObj) {
        return `${dateObj.getDate()}-${MONTHS_SHORT[dateObj.getMonth()]}`;
    }

    // Fermerning barcha dalalaridan rejalashtirilgan ishlarni generatsiya qilish
    function buildAllFieldTasks() {
        const tasks = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        calState.fields.forEach(field => {
            const tpl = CROP_TEMPLATES[field.cropId] || CROP_TEMPLATES.wheat;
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
                    variety: field.variety || "Standart",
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

        // Oylik kalendar katakchalari
        const firstDay = new Date(calState.viewYear, calState.viewMonth, 1);
        const daysInMonth = new Date(calState.viewYear, calState.viewMonth + 1, 0).getDate();
        let startWeekday = firstDay.getDay() - 1; // Dushanbadan boshlash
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

        // 3 ta tab kontenti
        let tabContentHtml = '';

        if (calState.activeTab === 'my_fields') {
            if (calState.fields.length === 0) {
                tabContentHtml = `
                    <div class="bg-[#FBF8F1] rounded-2xl border border-dashed border-[#FDBA74] p-6 text-center space-y-3">
                        <div class="w-12 h-12 rounded-2xl bg-[#FFF3E6] text-[#FF6400] flex items-center justify-center text-xl mx-auto">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <div class="space-y-1 max-w-md mx-auto">
                            <h4 class="text-sm sm:text-base font-black text-[#431407]">Hali dalangiz kiritilmagan</h4>
                            <p class="text-xs text-slate-600">
                                Ekiningiz turi, maydoni va ekilgan sanasini kiriting — tizim sizga ekishdan hosil yig‘imigacha bo‘lgan individual agro-kalendarni tuzib beradi.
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
                    const tpl = CROP_TEMPLATES[f.cropId] || CROP_TEMPLATES.wheat;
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
        } else if (calState.activeTab === 'general') {
            const cropButtons = Object.values(CROP_TEMPLATES).map(c => {
                const active = c.id === calState.selectedCropId;
                return `
                    <button type="button" onclick="window.selectGeneralCalendarCrop('${c.id}')"
                            class="px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${active ? 'bg-[#FF6400] text-white shadow-2xs' : 'bg-[#FBF8F1] hover:bg-[#FFF3E6] text-[#431407] border border-[#EADCC5]'}">
                        <i class="fa-solid ${c.icon}"></i> ${c.name}
                    </button>
                `;
            }).join('');

            const activeCrop = CROP_TEMPLATES[calState.selectedCropId] || CROP_TEMPLATES.wheat;
            const monthlyCards = Object.entries(activeCrop.seasonalByMonth).map(([mIdx, items]) => `
                <div class="p-3 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] space-y-1">
                    <span class="inline-block px-2 py-0.5 rounded-lg bg-[#FFF3E6] text-[#FF6400] text-[10px] font-black">${MONTHS_UZ[Number(mIdx)]}</span>
                    ${items.map(it => `
                        <div class="text-xs font-extrabold text-[#431407]">${it.task}</div>
                        <p class="text-[11px] text-slate-600">${it.desc}</p>
                    `).join('')}
                </div>
            `).join('');

            tabContentHtml = `
                <div class="space-y-3">
                    <div class="flex flex-wrap gap-1.5">${cropButtons}</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[390px] overflow-y-auto custom-scroll pr-1">
                        ${monthlyCards}
                    </div>
                </div>
            `;
        } else if (calState.activeTab === 'alerts') {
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
                : `<p class="text-xs text-slate-500 p-3 bg-[#FBF8F1] rounded-xl">Yaqin 14 kun ichida kutilayotgan rejadagi ishlar yo‘q yoki barchasi bajarilgan.</p>`;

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
                <!-- Yuqori sarlavha va 10 kunlik tavsiyalar tugmasi -->
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div class="flex items-start sm:items-center gap-3">
                        <div class="w-11 h-11 rounded-2xl bg-[#FF6400] text-white flex items-center justify-center text-lg shadow-sm shrink-0">
                            <i class="fa-solid fa-calendar-days"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-2 flex-wrap">
                                <h2 class="text-lg sm:text-2xl font-black text-[#431407]">Bog‘bon Agro-Kalendar</h2>
                                <span class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[11px] font-extrabold text-[#9A3412]">
                                    ${calState.viewYear}–${calState.viewYear + 1} • ${regionLabel}
                                </span>
                            </div>
                            <p class="text-xs text-slate-500 font-medium mt-0.5">
                                Ekin ekishdan hosil yig‘imigacha bo‘lgan aqlli agrotexnik rejalashtiruvchi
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

                <!-- Asosiy 2 ustunli tuzilma: Chapda Oylik Taqvim + Statistika, O'ngda 3 ta bo'lim -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <!-- Chap ustun: Statistika va Oylik kalendar -->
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
                            <div class="grid grid-cols-7 gap-1">
                                ${calendarGridHtml}
                            </div>
                            <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                                <span><span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1"></span>Rejalashtirilgan ish</span>
                                <button type="button" onclick="window.open10DayAgroAdviceModal()" class="font-extrabold text-[#FF6400] hover:underline">
                                    10 kunlik prognoz →
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- O'ng ustun: 3 ta funksional bo'lim -->
                    <div class="lg:col-span-8 space-y-4">
                        <div class="grid grid-cols-3 gap-2 bg-[#F6EFE2] p-1 rounded-2xl border border-[#EADCC5]">
                            <button type="button" onclick="window.switchAgroCalendarTab('my_fields')"
                                    class="py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${calState.activeTab === 'my_fields' ? 'bg-[#FF6400] text-white shadow-sm' : 'text-[#431407] hover:bg-white/60'}">
                                <i class="fa-solid fa-seedling"></i> <span>Mening dalalarim</span>
                            </button>
                            <button type="button" onclick="window.switchAgroCalendarTab('general')"
                                    class="py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${calState.activeTab === 'general' ? 'bg-[#FF6400] text-white shadow-sm' : 'text-[#431407] hover:bg-white/60'}">
                                <i class="fa-solid fa-calendar-check"></i> <span>Umumiy kalendar</span>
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

                // Fermer uchun kundalik aniq agro-tavsiya generatsiyasi
                let adviceTitle = "Dala ishlari uchun qulay kun";
                let adviceDesc = "O‘g‘itlash, qator orasiga ishlov berish va bargdan purkash ishlarini bajarish mumkin.";
                let badgeCls = "bg-emerald-100 text-emerald-800";

                if (tMin <= 1) {
                    adviceTitle = "Sovuq xavfi — Himoya chorasi ko‘ring";
                    adviceDesc = `Tungi harorat ${tMin > 0 ? '+' : ''}${tMin}°C gacha tushadi. Issiqsevar ko‘chatlarni yoping va kechki sug‘orishni to‘xtating.`;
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

                // Shu kunga to'g'ri kelgan fermerning rejadagi ishi bormi?
                const matchingFieldTask = allTasks.find(t => t.dateStr === dateStr && !t.isDone);

                return `
                    <div class="p-3.5 rounded-2xl ${idx === 0 ? 'bg-[#FFF3E6] border-2 border-[#FF6400]/70' : 'bg-white border border-[#EADCC5]'} space-y-2">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5">
                                <div class="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-base ${wInfo.color} shrink-0">
                                    <i class="fa-solid ${wInfo.icon}"></i>
                                </div>
                                <div>
                                    <div class="flex items-center gap-2">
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
                            <p class="text-[11px] font-semibold text-slate-500">Hudud: <strong>${district}, ${region}</strong> • Real ob-havo prognozi asosida</p>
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

                    <p class="text-[10px] text-slate-400 text-center pt-1">
                        Tavsiyalar ob-havo prognozi asosida shakllantirilgan. Yakuniy agrotexnik qarorni ekin holati va tuproq sharoitiga qarab qabul qiling.
                    </p>
                </div>
            </div>
        `;
    };

    window.close10DayAgroAdviceModal = function () {
        const modal = document.getElementById('agro10DayAdviceModal');
        if (modal) modal.classList.add('hidden');
    };

    // =========================================================================
    // 3. FERMER DALASINI QO'SHISH MODALI
    // =========================================================================
    window.openAddFieldModal = function () {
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

        const cropOpts = Object.values(CROP_TEMPLATES).map(c =>
            `<option value="${c.id}">${c.name}</option>`
        ).join('');

        const regions = window.BOGBON_UZ_REGIONS || { "Samarqand viloyati": { districts: { "Jomboy tumani": {} } } };
        const regionOpts = Object.keys(regions).map(r =>
            `<option value="${r}" ${r === defaultRegion ? 'selected' : ''}>${r}</option>`
        ).join('');

        const activeReg = regions[defaultRegion] || Object.values(regions)[0];
        const districtOpts = Object.keys(activeReg.districts).map(d =>
            `<option value="${d}" ${d === defaultDistrict ? 'selected' : ''}>${d}</option>`
        ).join('');

        modal.innerHTML = `
            <div class="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border-2 border-[#EADCC5] animate-modal space-y-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div class="flex items-center gap-2.5">
                        <div class="w-10 h-10 rounded-xl bg-[#FF6400] text-white flex items-center justify-center">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <div>
                            <h3 class="text-base font-black text-[#431407]">Dala va ekin kiritish</h3>
                            <p class="text-[11px] text-slate-500">Individual agro-kalendar tuzish uchun</p>
                        </div>
                    </div>
                    <button type="button" onclick="window.closeAddFieldModal()" class="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onsubmit="window.submitFarmerFieldForm(event)" class="space-y-3 text-xs">
                    <div>
                        <label class="block font-extrabold text-[#431407] mb-1">1. Ekin turi *</label>
                        <select id="fieldCropInput" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                            ${cropOpts}
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold text-[#431407] mb-1">2. Maydon (gektar) *</label>
                            <input type="number" id="fieldAreaInput" step="0.1" min="0.1" value="10" required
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
                                    class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                                ${regionOpts}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold text-[#431407] mb-1">5. Tuman *</label>
                            <select id="fieldDistrictInput"
                                    class="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold outline-none focus:border-[#FF6400]">
                                ${districtOpts}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block font-extrabold text-[#431407] mb-1">6. Nav nomi (ixtiyoriy)</label>
                        <input type="text" id="fieldVarietyInput" placeholder="Masalan: Timiryazevka 150 yoki Alekseyvich"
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
