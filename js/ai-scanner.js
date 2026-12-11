function fixScannerUploadLayout() {
  if (!document.getElementById('bogbonScannerFixStyle')) {
    const style = document.createElement('style');
    style.id = 'bogbonScannerFixStyle';
    style.textContent = `
      #scannerModal [class*="border-dashed"],
      #leafDropZone {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        width: 100% !important;
        max-width: 100% !important;
        padding: 24px 16px !important;
        box-sizing: border-box !important;
      }
      #scannerModal [class*="border-dashed"] > *,
      #leafDropZone > * {
        width: 100% !important;
        max-width: 520px !important;
        text-align: center !important;
        white-space: normal !important;
        word-break: normal !important;
        overflow-wrap: break-word !important;
      }
      #scannerModal [class*="border-dashed"] button,
      #scannerModal [class*="border-dashed"] label[for],
      #leafDropZone button,
      #leafDropZone label[for] {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 8px !important;
        width: auto !important;
        min-width: 145px !important;
        max-width: none !important;
        white-space: nowrap !important;
        padding: 10px 20px !important;
        margin: 4px !important;
        position: static !important;
      }
    `;
    document.head.appendChild(style);
  }
}
// js/ai-scanner.js
let uploadedLeafImages = []; // { base64, mimeType, name } (maksimal 4 ta)

function openScannerModal() {
  const modal = document.getElementById('scannerModal');
  if (modal) modal.classList.remove('hidden');
  fixScannerUploadLayout();
}

function closeScannerModal() {
  const modal = document.getElementById('scannerModal');
  if (modal) modal.classList.add('hidden');
}

// Yuklash maydoni tor ustunga siqilib qolmasligi uchun avtomatik tuzatish
function fixScannerUploadLayout() {
  const dropZone =
    document.getElementById('leafDropZone') ||
    document.querySelector('#scannerModal [class*="border-dashed"]');

  if (!dropZone) return;

  dropZone.style.display = 'flex';
  dropZone.style.flexDirection = 'column';
  dropZone.style.alignItems = 'center';
  dropZone.style.justifyContent = 'center';
  dropZone.style.width = '100%';
  dropZone.style.textAlign = 'center';
  dropZone.style.padding = '24px 16px';

  // Ichidagi barcha matn bloklariga to'liq kenglik berish
  dropZone.querySelectorAll('p, span, div, label').forEach((el) => {
    if (el.tagName === 'P' || el.tagName === 'DIV') {
      el.style.maxWidth = '100%';
      el.style.wordBreak = 'normal';
      el.style.overflowWrap = 'break-word';
    }
  });

  // Kamera va Fayl yuklash tugmalari ustma-ust chiqmasligi uchun
  const buttons = dropZone.querySelectorAll('button, label[for]');
  if (buttons.length >= 2) {
    const parent = buttons[0].parentElement;
    if (parent) {
      parent.style.display = 'flex';
      parent.style.flexWrap = 'wrap';
      parent.style.alignItems = 'center';
      parent.style.justifyContent = 'center';
      parent.style.gap = '12px';
      parent.style.width = '100%';
      parent.style.margin = '12px 0';
    }
    buttons.forEach((b) => {
      b.style.whiteSpace = 'nowrap';
      b.style.width = 'auto';
      b.style.minWidth = '140px';
      b.style.display = 'inline-flex';
      b.style.alignItems = 'center';
      b.style.justifyContent = 'center';
      b.style.gap = '8px';
      b.style.padding = '10px 18px';
    });
  }
}

document.addEventListener('DOMContentLoaded', fixScannerUploadLayout);

// 1 tadan 4 tagacha rasmni siqib tayyorlash
function handleLeafUpload(input) {
  const files = Array.from(input?.files || []);
  if (!files.length) return;

  const remainingSlots = 4 - uploadedLeafImages.length;
  if (remainingSlots <= 0) {
    if (typeof showToast === 'function') showToast('Maksimal 4 ta rasm yuklash mumkin!');
    else alert('Maksimal 4 ta rasm yuklash mumkin!');
    input.value = '';
    return;
  }

  const selectedFiles = files.slice(0, remainingSlots);
  const fileNameEl = document.getElementById('leafFileName');
  if (fileNameEl) fileNameEl.textContent = `Tayyorlanmoqda (${selectedFiles.length} ta rasm)...`;

  selectedFiles.forEach((file) => {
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

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
        if (uploadedLeafImages.length < 4) {
          uploadedLeafImages.push({
            base64: compressedBase64,
            mimeType: 'image/jpeg',
            name: file.name,
          });
        }
        renderUploadedLeafPreviews();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

  input.value = '';
}

function removeLeafImage(index) {
  uploadedLeafImages.splice(index, 1);
  renderUploadedLeafPreviews();
}

function renderUploadedLeafPreviews() {
  const countBadge = document.getElementById('leafImageCount') || document.getElementById('leafCountBadge');
  if (countBadge) {
    countBadge.textContent = `${uploadedLeafImages.length} / 4 ta rasm`;
  }

  const fileNameEl = document.getElementById('leafFileName');
  if (fileNameEl) {
    fileNameEl.textContent =
      uploadedLeafImages.length > 0
        ? `${uploadedLeafImages.length} / 4 ta rasm tayyor`
        : '';
  }

  // Eski bitta previewImg bo'lsa moslashtiramiz
  const singlePreview = document.getElementById('leafPreviewImg');
  if (singlePreview) {
    if (uploadedLeafImages.length > 0) {
      singlePreview.src = uploadedLeafImages[0].base64;
      singlePreview.classList.remove('hidden');
    } else {
      singlePreview.classList.add('hidden');
    }
  }

  // 4 talik galereya konteynerini topamiz yoki yaratamiz
  let grid = document.getElementById('leafPreviewGrid');
  if (!grid) {
    const dropZone =
      document.getElementById('leafDropZone') ||
      document.querySelector('#scannerModal [class*="border-dashed"]');
    if (dropZone) {
      grid = document.createElement('div');
      grid.id = 'leafPreviewGrid';
      grid.className = 'grid grid-cols-2 sm:grid-cols-4 gap-3 w-full mt-4';
      dropZone.appendChild(grid);
    }
  }

  if (!grid) return;

  if (uploadedLeafImages.length === 0) {
    grid.innerHTML = '';
    return;
  }

  grid.innerHTML = uploadedLeafImages
    .map(
      (item, idx) => `
      <div class="relative rounded-xl overflow-hidden border-2 border-[#FF6400]/40 bg-slate-100 aspect-square shadow-sm">
        <img src="${item.base64}" alt="Rasm ${idx + 1}" class="w-full h-full object-cover">
        <span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-extrabold">${idx + 1}</span>
        <button type="button" onclick="event.stopPropagation(); removeLeafImage(${idx})"
                class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center shadow">
          ×
        </button>
      </div>
    `
    )
    .join('');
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

  if (uploadedLeafImages.length === 0) {
    if (typeof showToast === 'function') showToast('Iltimos, kamida 1 ta o‘simlik rasmini yuklang!');
    else alert('Iltimos, kamida 1 ta o‘simlik rasmini yuklang!');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Tahlil qilinmoqda...';
  output.classList.remove('hidden');
  output.innerHTML = `
    <div class="flex items-center justify-center gap-2 py-6 text-slate-600 font-bold">
      <i class="fa-solid fa-microscope fa-bounce text-[#FF6400] text-lg"></i>
      <span>${uploadedLeafImages.length} ta rasm asosida AI Agronom tahlil qilmoqda...</span>
    </div>
  `;

  try {
    const availableCatalog = collectBogbonCatalogItems();

    const res = await fetch('/api/diagnose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: uploadedLeafImages[0].base64,
        mimeType: uploadedLeafImages[0].mimeType,
        images: uploadedLeafImages.map((img) => ({
          imageBase64: img.base64,
          mimeType: img.mimeType,
        })),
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
