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

// Rasmni siqib tayyorlash (tez yuklanishi va tarmoq uzilmasligi uchun)
function handleLeafUpload(input) {
  const file = input.files?.[0];
  if (!file) return;

  const fileNameEl = document.getElementById('leafFileName');
  const previewImg = document.getElementById('leafPreviewImg');
  const uploadIcon = document.getElementById('leafUploadIcon');

  if (fileNameEl) fileNameEl.textContent = `Tayyorlanmoqda: ${file.name}...`;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX_WIDTH = 900;
      let width = img.width;
      let height = img.height;

      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width);
        width = MAX_WIDTH;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      uploadedLeafMime = 'image/jpeg';
      uploadedLeafBase64 = canvas.toDataURL('image/jpeg', 0.8);

      if (fileNameEl) fileNameEl.textContent = `Tayyor: ${file.name}`;
      if (previewImg) {
        previewImg.src = uploadedLeafBase64;
        previewImg.classList.remove('hidden');
      }
      if (uploadIcon) uploadIcon.classList.add('hidden');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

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
      <span>200+ kasalliklar bazasi va AI Agronom tahlil qilmoqda...</span>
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

    if (typeof window.renderDiagnosisResult === 'function') {
      window.renderDiagnosisResult(data, output);
    }
  } catch (err) {
    output.innerHTML = `
      <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
        Aloqa xatosi: ${escapeScannerHtml(err.message)}. Internetni tekshirib qayta urinib ko‘ring.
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
