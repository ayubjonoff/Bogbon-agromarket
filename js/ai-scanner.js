// =========================================================================
// 6. AI SCANNER (O'SIMLIK KASALLIKLARI VA OZUQA DIAGNOSTIKASI)
// =========================================================================
let uploadedLeafBase64 = null;

function openScannerModal() { document.getElementById('scannerModal').classList.remove('hidden'); }
function closeScannerModal() { document.getElementById('scannerModal').classList.add('hidden'); }

async function handleLeafUpload(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            uploadedLeafBase64 = e.target.result.split(',')[1];
            const img = document.getElementById('leafPreviewImg');
            img.src = e.target.result;
            img.classList.remove('hidden');
            document.getElementById('leafUploadIcon').classList.add('hidden');
            document.getElementById('leafFileName').textContent = `Tayyor: ${file.name}`;
        };
        reader.readAsDataURL(file);
    }
}

async function analyzePlantAI() {
    const notes = document.getElementById('aiUserNotes').value.trim();
    const clientName = document.getElementById('aiClientName')?.value.trim() || '';
    const clientPhone = document.getElementById('aiClientPhone')?.value.trim() || '';
    const out = document.getElementById('aiDiagnosisOutput');
    if (!clientName) return showToast("Iltimos, ismingizni kiriting!");
    if (clientPhone.length < 7) return showToast("Iltimos, telefon raqamingizni kiriting!");
    if (!uploadedLeafBase64 && !notes) return showToast("Rasm yuklang yoki belgilarni yozing!");
    out.classList.remove('hidden');
    out.innerHTML = `<p class="font-bold text-agro-900"><i class="fa-solid fa-spinner fa-spin mr-2"></i>AI o'simlik holati, oziqlanishi va stress omillarini kompleks tahlil qilmoqda...</p>`;

    try {
        const resp = await fetch(VERCEL_AI_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                prompt: notes,
                imageBase64: uploadedLeafBase64,
                mimeType: "image/jpeg",
                clientName,
                clientPhone,
                lang: currentLang
            })
        });
        const data = await resp.json();
        if (data.error) throw new Error(data.error);

        const t = data.tashxis || data;
        const dastur = data.kompleks_dastur || data.kurash_choralari || {};
        const muammo = t.asosiy_muammo || "Aniqlanmagan muammo";
        const toifa = t.muammo_toifasi || "Kompleks agro-tahlil";
        const qidiruvNom = t.lotincha_nomi || muammo;
        const googleImgUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(qidiruvNom + ' plant symptoms deficiency disease')}`;

        const belgilarHtml = (t.kuzatilgan_belgilar || [])
            .map(b => `<li class="flex items-start gap-1.5"><span class="text-orange-600 font-bold">•</span><span>${escapeHTML(b)}</span></li>`)
            .join('');

        const ugitList = dastur.ugitlash_va_suyuq_ozuqalar || [];
        const ugitHtml = ugitList.map(u => `
            <div class="p-3 rounded-xl bg-white border border-emerald-200 space-y-1">
                <p class="font-extrabold text-emerald-800">${escapeHTML(u.bosqich || 'Mineral va suyuq o‘g‘itlash')}</p>
                <ul class="space-y-1 text-slate-700">
                    ${(u.vositalar || []).map(v => `<li>— ${escapeHTML(v)}</li>`).join('')}
                </ul>
            </div>
        `).join('');

        const himoyaList = dastur.himoya_vositalari || dastur.kimyoviy_ishlov || [];
        const dorilarHtml = himoyaList.map(g => `
            <div class="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                <p class="font-extrabold text-agro-800">${escapeHTML(g.turi || 'Himoya vositasi')}</p>
                <ul class="space-y-1 text-slate-700">
                    ${(g.preparatlar || []).map(p => `<li>— ${escapeHTML(p)}</li>`).join('')}
                </ul>
            </div>
        `).join('');

        const agroList = dastur.agrotexnik_usullar || [];
        const agroHtml = agroList.map(a => `<li class="flex items-start gap-1.5"><span class="text-sky-600 font-bold">✓</span><span>${escapeHTML(a)}</span></li>`).join('');

        out.innerHTML = `
            <div class="space-y-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                        <div class="flex flex-wrap items-center gap-1.5 mb-1">
                            <span class="px-2 py-0.5 rounded-md bg-orange-100 text-agro-800 text-[10px] font-extrabold uppercase">${escapeHTML(t.ekin_turi || 'Ekin')}</span>
                            <span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">${escapeHTML(toifa)}</span>
                        </div>
                        <h4 class="text-sm sm:text-base font-extrabold text-slate-900">${escapeHTML(muammo)}</h4>
                        ${t.lotincha_nomi ? `<p class="text-[11px] italic text-slate-500">${escapeHTML(t.lotincha_nomi)}</p>` : ''}
                    </div>
                    <a href="${googleImgUrl}" target="_blank" rel="noopener"
                       class="px-3 py-1.5 rounded-xl bg-[#FF6400] hover:bg-[#D95500] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5">
                        <i class="fa-solid fa-images"></i> O‘xshash holatlar rasmi
                    </a>
                </div>

                ${(t.sabablar_tahlili || t.kasallik_haqida) ? `
                <div class="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <p class="font-extrabold text-slate-800 mb-1">🔬 Muammoning to‘liq sabablari (Kasallik, oziqlanish va stress omillari):</p>
                    <p>${escapeHTML(t.sabablar_tahlili || t.kasallik_haqida)}</p>
                </div>` : ''}

                ${belgilarHtml ? `
                <div>
                    <p class="font-extrabold text-slate-800 mb-1">🔍 Aniqlangan asosiy belgilar:</p>
                    <ul class="space-y-1 text-slate-700">${belgilarHtml}</ul>
                </div>` : ''}

                ${ugitHtml ? `
                <div class="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                    <p class="font-extrabold text-emerald-900">🌿 1. Mineral o‘g‘itlar va suyuq biostimulyatorlar dasturi:</p>
                    <div class="space-y-2">${ugitHtml}</div>
                </div>` : ''}

                ${dorilarHtml ? `
                <div class="p-3 rounded-xl bg-orange-50/70 border border-orange-200 space-y-2">
                    <p class="font-extrabold text-agro-900">🛡️ 2. Kimyoviy va biologik himoya vositalari:</p>
                    <div class="space-y-2">${dorilarHtml}</div>
                </div>` : ''}

                ${agroHtml ? `
                <div class="p-3 rounded-xl bg-sky-50 border border-sky-200">
                    <p class="font-extrabold text-sky-900 mb-1.5">🚜 3. Agrotexnik usullar va parvarish rejimi:</p>
                    <ul class="space-y-1 text-sky-950">${agroHtml}</ul>
                </div>` : ''}

                ${(dastur.uygunlashtirish_tartibi || dastur.oziqlantirish_va_immunitet) ? `
                <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950">
                    <p class="font-extrabold text-indigo-900 mb-1">⚖️ Uyg‘unlashtirish va qo‘llash ketma-ketligi:</p>
                    <p>${escapeHTML(dastur.uygunlashtirish_tartibi || dastur.oziqlantirish_va_immunitet)}</p>
                </div>` : ''}

                ${(dastur.agronom_xulosasi || dastur.agronom_tavsiyasi) ? `
                <p class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                    👨‍🌾 <b>Agronom Javlon Kamolov xulosasi:</b> ${escapeHTML(dastur.agronom_xulosasi || dastur.agronom_tavsiyasi)}
                </p>` : ''}

                <p class="text-[11px] text-orange-700 font-semibold flex items-center gap-1.5 pt-1">
                    <i class="fa-solid fa-circle-check"></i> Kompleks tashxis Agronom Javlon Kamolovga (+998 93 889 88 08) avtomatik yuborildi.
                </p>
            </div>
        `;
    } catch (e) {
        out.innerHTML = `<p class="text-rose-600 font-bold">Xatolik: ${escapeHTML(e.message)}</p>`;
    }
}
