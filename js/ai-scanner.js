// js/ai-scanner.js
let uploadedLeafBase64 = '';
let uploadedLeafMime = 'image/jpeg';

function openScannerModal() {
  const modal = document.getElementById('scannerModal');
  if (modal) modal.classList.remove('hidden');
}

function closeScannerModal() {
  const modal = document.getElementById('scannerModal');
  if (modal) modal.classList.add('hidden');
}

function handleLeafUpload(input) {
  const file = input.files?.[0];
  if (!file) return;

  uploadedLeafMime = file.type || 'image/jpeg';
  const fileNameEl = document.getElementById('leafFileName');
  const previewImg = document.getElementById('leafPreviewImg');
  const uploadIcon = document.getElementById('leafUploadIcon');

  if (fileNameEl) fileNameEl.textContent = `Tayyor: ${file.name}`;

  const reader = new FileReader();
  reader.onload = (e) => {
    uploadedLeafBase64 = e.target.result;
    if (previewImg) {
      previewImg.src = uploadedLeafBase64;
      previewImg.classList.remove('hidden');
    }
    if (uploadIcon) uploadIcon.classList.add('hidden');
  };
  reader.readAsDataURL(file);
}

// Saytga yuklangan barcha Supabase katalog ma'lumotlarini yig'ish
function collectBogbonCatalogItems() {
  const list = [];
  const addItems = (arr, defaultSection) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((item) => {
      const name = item.name || item.title || '';
      if (!name) return;
      const group = item.subCategory || item.subcategory || item.group || item.category || defaultSection;
      const comp = item.composition || item.active_ingredient || '';
      const desc = item.description || item.desc || item.usage || '';
      list.push({ name, group, comp, desc });
    });
  };

  if (typeof CHEMICALS_DATA !== 'undefined') addItems(CHEMICALS_DATA, 'Himoya vositalari');
  if (typeof FERTILIZERS_DATA !== 'undefined') addItems(FERTILIZERS_DATA, 'Mineral o‘g‘it');
  if (typeof SEEDS_DATA !== 'undefined') addItems(SEEDS_DATA, 'Urug‘lar');
  if (typeof IRRIGATION_DATA !== 'undefined') addItems(IRRIGATION_DATA, 'Sug‘orish');
  if (typeof FLOWERS_DATA !== 'undefined') addItems(FLOWERS_DATA, 'Bog‘bon gullari');
  if (typeof AGROGOODS_DATA !== 'undefined') addItems(AGROGOODS_DATA, 'Q/X tovarlari');

  return list;
}

async function analyzePlantAI() {
  const btn = document.getElementById('aiAnalyzeBtn');
  const output = document.getElementById('aiDiagnosisOutput');
  const notes = document.getElementById('aiUserNotes')?.value.trim() || '';
  const nameInput = document.getElementById('aiClientName');
  const phoneInput = document.getElementById('aiClientPhone');
  const clientName = nameInput ? nameInput.value.trim() : '';
  const clientPhone = phoneInput ? phoneInput.value.trim() : '';

  // 1. Ismni majburiy tekshirish
  if (!clientName || clientName.length < 2) {
    if (typeof showToast === 'function') showToast('Iltimos, avval ismingizni kiriting!');
    else alert('Iltimos, avval ismingizni kiriting!');
    if (nameInput) {
      nameInput.classList.add('border-rose-500', 'ring-2', 'ring-rose-200');
      nameInput.focus();
    }
    return;
  } else if (nameInput) {
    nameInput.classList.remove('border-rose-500', 'ring-2', 'ring-rose-200');
  }

  // 2. Telefon raqamini majburiy tekshirish
  const phoneDigits = clientPhone.replace(/[^0-9]/g, '');
  if (!clientPhone || phoneDigits.length < 9) {
    if (typeof showToast === 'function') showToast('Iltimos, telefon raqamingizni to‘liq kiriting!');
    else alert('Iltimos, telefon raqamingizni to‘liq kiriting!');
    if (phoneInput) {
      phoneInput.classList.add('border-rose-500', 'ring-2', 'ring-rose-200');
      phoneInput.focus();
    }
    return;
  } else if (phoneInput) {
    phoneInput.classList.remove('border-rose-500', 'ring-2', 'ring-rose-200');
  }

  // 3. Rasm yuklanganini tekshirish
  if (!uploadedLeafBase64) {
    if (typeof showToast === 'function') showToast('Iltimos, avval o‘simlik rasmini yuklang!');
    else alert('Iltimos, avval o‘simlik rasmini yuklang!');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Tahlil qilinmoqda...';
  output.classList.remove('hidden');
  output.innerHTML = `
    <div class="flex items-center justify-center gap-2 py-6 text-slate-600 font-bold">
      <i class="fa-solid fa-microscope fa-bounce text-[#FF6400] text-lg"></i>
      <span>AI Agronom rasmni va Bog‘bon omboridagi mahsulotlarni tekshirmoqda...</span>
    </div>
  `;

  try {
    const availableCatalog = collectBogbonCatalogItems();

    const res = await fetch('/api/diagnose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: uploadedLeafBase64,
        mimeType: uploadedLeafMime,
        notes: notes,
        clientName: clientName,
        clientPhone: clientPhone,
        catalogItems: availableCatalog,
      }),
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      throw new Error(data.error || 'Server xatosi');
    }

    // Savatga qo'shish tugmasi bor zamonaviy kartochka orqali chiqarish
    if (typeof window.renderDiagnosisResult === 'function') {
      window.renderDiagnosisResult(data, output);
    } else {
      const cropName = data.crop || 'Aniqlangan o‘simlik';
      const problemTitle = data.problem || 'Agro-diagnostika xulosasi';
      const causesText = data.causes || '';
      const treatmentText = data.treatment || '';
      const products = Array.isArray(data.products) ? data.products : [];

      const productsHtml =
        products.length > 0
          ? products
              .map(
                (p, idx) => `
            <div class="p-3.5 rounded-2xl bg-white border-2 border-[#FDBA74] shadow-sm space-y-1.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-xs sm:text-sm font-black text-[#431407]">${idx + 1}. ${escapeScannerHtml(p.name)}</span>
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold">
                    ${escapeScannerHtml(p.group || 'Agropreparat')}
                  </span>
                </div>
                <span class="px-2 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[10px] font-extrabold shrink-0">Bog‘bon omborida bor</span>
              </div>
              ${p.reason ? `<p class="text-[11px] text-slate-700"><strong>Nima uchun tanlandi:</strong> ${escapeScannerHtml(p.reason)}</p>` : ''}
              ${p.mechanism ? `<p class="text-[11px] text-slate-700"><strong>Ta’sir mexanizmi:</strong> ${escapeScannerHtml(p.mechanism)}</p>` : ''}
              ${p.dosage ? `<p class="text-[11px] font-bold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-lg inline-block"><strong>Qo‘llash me’yori:</strong> ${escapeScannerHtml(p.dosage)}</p>` : ''}
            </div>
          `
              )
              .join('')
          : `<p class="text-xs text-slate-500">Mos mahsulotlar bo‘yicha +998 93 889 88 08 raqamiga murojaat qiling.</p>`;

      output.innerHTML = `
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="px-2.5 py-1 rounded-lg bg-[#FFF3E6] text-[#9A3412] text-[11px] font-extrabold uppercase">${escapeScannerHtml(cropName)}</span>
              <span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold">${escapeScannerHtml(data.source || 'Kompleks agro-tahlil')}</span>
            </div>
          </div>

          <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200">
            <span class="block text-[10px] font-extrabold uppercase text-rose-600">Aniqlangan muammo / Tashxis</span>
            <h4 class="text-sm sm:text-base font-black text-slate-900 mt-0.5">${escapeScannerHtml(problemTitle)}</h4>
          </div>

          ${
            causesText
              ? `<div class="p-3.5 rounded-2xl bg-white border border-slate-200">
                  <span class="block text-[10px] font-extrabold uppercase text-amber-600 mb-1">⚠️ Kelib chiqish sabablari</span>
                  <p class="text-xs text-slate-700 leading-relaxed">${escapeScannerHtml(causesText)}</p>
                </div>`
              : ''
          }

          <div class="space-y-2">
            <span class="block text-xs font-black text-[#431407] uppercase tracking-wide">
              🛒 Bog‘bon Agromarket omboridan tavsiya etiladigan yechimlar:
            </span>
            ${productsHtml}
          </div>

          ${
            treatmentText
              ? `<div class="p-3.5 rounded-2xl bg-sky-50 border border-sky-200">
                  <span class="block text-[10px] font-extrabold uppercase text-sky-700 mb-1">💊 Parvarish va qo‘llash tartibi</span>
                  <p class="text-xs text-slate-700 leading-relaxed">${escapeScannerHtml(treatmentText)}</p>
                </div>`
              : ''
          }
        </div>
      `;
    }
  } catch (err) {
    output.innerHTML = `
      <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
        Xatolik yuz berdi: ${escapeScannerHtml(err.message)}. Iltimos, qayta urinib ko‘ring.
      </div>
    `;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> AI Kompleks Tahlil Qilish';
  }
}

function escapeScannerHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
