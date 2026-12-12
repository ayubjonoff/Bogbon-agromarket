// js/ai-scanner.js — Bog'bon Agromarket AI Agronom Skaner (O'simlik, Sharoit, Maydon, Miqdor Hisobi & Savat)
let uploadedLeafImages = []; // { base64, mimeType, name } (maksimal 4 ta)
window.uploadedLeafImages = uploadedLeafImages;

let lastScannerContext = {
  plantName: '',
  conditionType: 'issiqxona',
  areaValue: 100,
  areaUnit: 'm2',
  areaSqm: 100,
};

function syncImagesFromWindowGlobals() {
  if (Array.isArray(window.bgSelectedPhotos) && window.bgSelectedPhotos.length > 0) {
    uploadedLeafImages.length = 0;
    window.bgSelectedPhotos.slice(0, 4).forEach((p, i) => {
      const src = p.dataUrl || p.base64 || p.imageBase64 || '';
      if (src) {
        uploadedLeafImages.push({
          base64: src,
          mimeType: p.mimeType || 'image/jpeg',
          name: p.name || `rasm_${i + 1}.jpg`,
        });
      }
    });
    return;
  }

  const fallbackImg =
    window.uploadedImageBase64 ||
    window.selectedImageBase64 ||
    window.currentDiagnosisImage ||
    '';

  if (fallbackImg && uploadedLeafImages.length === 0) {
    uploadedLeafImages.push({
      base64: fallbackImg,
      mimeType: 'image/jpeg',
      name: 'rasm_1.jpg',
    });
  }
}

function ensureScannerAgronomyInputs() {
  const modal = document.getElementById('scannerModal');
  if (!modal) return;

  if (document.getElementById('aiScannerFieldPanel')) return;

  const anchor =
    document.getElementById('aiAnalyzeBtn') ||
    modal.querySelector('button[onclick*="analyzePlantAI"]') ||
    document.getElementById('aiDiagnosisOutput');

  const panel = document.createElement('div');
  panel.id = 'aiScannerFieldPanel';
  panel.className =
    'mt-4 mb-3 p-3.5 sm:p-4 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] space-y-3 text-left';

  panel.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-black uppercase tracking-wider text-[#431407] flex items-center gap-1.5">
        <i class="fa-solid fa-seedling text-[#FF6400]"></i>
        <span>Maydon va sharoit ma’lumotlari</span>
      </span>
      <span id="aiAreaSqmPreview" class="px-2.5 py-0.5 rounded-full bg-[#FFF3E6] border border-[#FDBA74] text-[11px] font-black text-[#FF6400]">
        100 m²
      </span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div>
        <label for="aiPlantNameInput" class="block text-[11px] font-extrabold text-[#431407] mb-1">
          1. O‘simlik nomi
        </label>
        <input type="text" id="aiPlantNameInput" placeholder="Masalan: Pomidor, Bodring, Olma..."
               class="w-full px-3 py-2 rounded-xl bg-white border border-[#EADCC5] text-xs font-semibold text-[#431407] outline-none focus:border-[#FF6400]">
      </div>

      <div>
        <label for="aiConditionSelect" class="block text-[11px] font-extrabold text-[#431407] mb-1">
          2. Sharoit
        </label>
        <select id="aiConditionSelect"
                class="w-full px-3 py-2 rounded-xl bg-white border border-[#EADCC5] text-xs font-bold text-[#431407] outline-none focus:border-[#FF6400]">
          <option value="issiqxona" selected>Issiqxona</option>
          <option value="dala">Dala (ochiq maydon)</option>
          <option value="uy">Uy / Tomorqa / Dibek</option>
        </select>
      </div>

      <div>
        <label for="aiAreaValueInput" class="block text-[11px] font-extrabold text-[#431407] mb-1">
          3. Maydon (qo‘lda yozing)
        </label>
        <div class="flex items-center gap-1.5">
          <input type="number" id="aiAreaValueInput" min="0.1" step="any" value="100" placeholder="Maydon"
                 class="w-full px-2.5 py-2 rounded-xl bg-white border border-[#EADCC5] text-xs font-extrabold text-[#431407] outline-none focus:border-[#FF6400]">
          <select id="aiAreaUnitSelect"
                  class="px-2 py-2 rounded-xl bg-white border border-[#EADCC5] text-xs font-extrabold text-[#431407] outline-none focus:border-[#FF6400]">
            <option value="m2" selected>m²</option>
            <option value="sotix">sotix</option>
            <option value="gektar">ga</option>
          </select>
        </div>
      </div>
    </div>
  `;

  if (anchor && anchor.parentElement) {
    anchor.parentElement.insertBefore(panel, anchor);
  } else {
    modal.appendChild(panel);
  }

  const updateSqmBadge = () => {
    const info = getScannerPlotInfo();
    const badge = document.getElementById('aiAreaSqmPreview');
    if (badge) {
      const formattedSqm = Number.isInteger(info.areaSqm)
        ? info.areaSqm.toLocaleString('uz-UZ')
        : info.areaSqm.toLocaleString('uz-UZ', { maximumFractionDigits: 1 });
      badge.textContent = `${formattedSqm} m²`;
    }
  };

  panel.querySelector('#aiAreaValueInput')?.addEventListener('input', updateSqmBadge);
  panel.querySelector('#aiAreaUnitSelect')?.addEventListener('change', updateSqmBadge);
  updateSqmBadge();
}

function getScannerPlotInfo() {
  const customPlant =
    document.getElementById('aiPlantNameInput')?.value.trim() ||
    document.getElementById('aiPlantName')?.value.trim() ||
    '';

  const rawCond = (
    document.getElementById('aiConditionSelect')?.value ||
    document.getElementById('aiGrowingCondition')?.value ||
    'issiqxona'
  ).toLowerCase();

  let conditionType = 'issiqxona';
  let conditionLabel = 'Issiqxona';
  if (rawCond.includes('dala') || rawCond.includes('field') || rawCond.includes('ochiq')) {
    conditionType = 'dala';
    conditionLabel = 'Dala (ochiq maydon)';
  } else if (rawCond.includes('uy') || rawCond.includes('home') || rawCond.includes('tomorqa') || rawCond.includes('dibek')) {
    conditionType = 'uy';
    conditionLabel = 'Uy / Tomorqa';
  }

  const rawArea = parseFloat(
    document.getElementById('aiAreaValueInput')?.value ||
    document.getElementById('aiAreaSize')?.value ||
    '100'
  );
  const areaValue = !isNaN(rawArea) && rawArea > 0 ? rawArea : 100;

  const rawUnit = (
    document.getElementById('aiAreaUnitSelect')?.value ||
    document.getElementById('aiAreaUnit')?.value ||
    'm2'
  ).toLowerCase();

  let areaUnit = 'm2';
  let areaSqm = areaValue;
  if (rawUnit.includes('sot') || rawUnit === 'ar') {
    areaUnit = 'sotix';
    areaSqm = areaValue * 100;
  } else if (rawUnit.includes('ga') || rawUnit.includes('ha') || rawUnit.includes('gektar')) {
    areaUnit = 'gektar';
    areaSqm = areaValue * 10000;
  }

  return {
    plantName: customPlant,
    conditionType,
    conditionLabel,
    areaValue,
    areaUnit,
    areaSqm,
  };
}

function openScannerModal() {
  const modal = document.getElementById('scannerModal');
  if (modal) modal.classList.remove('hidden');
  ensureScannerAgronomyInputs();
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

  dropZone.querySelectorAll('p, span, div, label').forEach((el) => {
    if (el.tagName === 'P' || el.tagName === 'DIV') {
      el.style.maxWidth = '100%';
      el.style.wordBreak = 'normal';
      el.style.overflowWrap = 'break-word';
    }
  });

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

document.addEventListener('DOMContentLoaded', () => {
  ensureScannerAgronomyInputs();
  fixScannerUploadLayout();
});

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

  const singlePreview = document.getElementById('leafPreviewImg');
  if (singlePreview) {
    if (uploadedLeafImages.length > 0) {
      singlePreview.src = uploadedLeafImages[0].base64;
      singlePreview.classList.remove('hidden');
    } else {
      singlePreview.classList.add('hidden');
    }
  }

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
      const priceNum =
        Number(item.priceNum) ||
        parseFloat(String(item.price || item.price_uzs || '0').replace(/[^\d.]/g, '')) ||
        0;
      const unit = item.unit || item.weight || 'dona / qadoq';
      list.push({ id: item.id, name, group, comp, desc, priceNum, unit });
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

function matchCatalogProduct(recName) {
  const catalog = collectBogbonCatalogItems();
  const q = String(recName || '').toLowerCase().trim();
  if (!q) return null;

  return (
    catalog.find((c) => c.name.toLowerCase() === q) ||
    catalog.find((c) => c.name.toLowerCase().includes(q) || q.includes(c.name.toLowerCase())) ||
    catalog.find((c) => {
      const firstWord = q.split(/\s+/)[0];
      return firstWord && firstWord.length >= 4 && c.name.toLowerCase().includes(firstWord);
    }) ||
    null
  );
}

// Maydon (m²) va sharoitga mos preparat miqdori va ishchi eritma sarfini hisoblash
function calculateTreatmentDosage(rec, matchedProduct, areaSqm, conditionType) {
  const text = `${rec?.name || ''} ${rec?.dose || ''} ${rec?.dosage || ''} ${rec?.usage || ''} ${matchedProduct?.comp || ''} ${matchedProduct?.group || ''}`.toLowerCase();

  // 100 m² uchun bazaviy ishchi eritma (litr)
  let waterPer100m2 = 6;
  if (conditionType === 'dala') waterPer100m2 = 4;
  else if (conditionType === 'uy') waterPer100m2 = 3;

  // 100 m² uchun bazaviy preparat miqdori (ml yoki g)
  let dosePer100m2 = 25;
  let unit = 'ml';

  if (text.includes('kg') || text.includes('o‘g‘it') || text.includes('ugit') || text.includes('azot') || text.includes('npk') || text.includes('ammofos')) {
    unit = 'g';
    dosePer100m2 = conditionType === 'dala' ? 350 : 250;
  } else if (text.includes('fung') || text.includes('zamburug') || text.includes('bordo') || text.includes('oltingugurt')) {
    unit = 'g';
    dosePer100m2 = conditionType === 'issiqxona' ? 30 : 25;
  } else if (text.includes('insek') || text.includes('hasharot') || text.includes('oq qanot') || text.includes('shira') || text.includes('kanal')) {
    unit = 'ml';
    dosePer100m2 = conditionType === 'issiqxona' ? 20 : 15;
  } else if (text.includes('biostim') || text.includes('aminokislota') || text.includes('gum')) {
    unit = 'ml';
    dosePer100m2 = 30;
  }

  // Agar matndan aniq ml/100m² yoki g/100m² ko'rsatilgan bo'lsa
  const explicitMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(ml|g|gr|gramm|l|litr|kg)\s*(?:\/\s*100\s*m|100\s*m)/i);
  if (explicitMatch) {
    const parsedNum = parseFloat(explicitMatch[1].replace(',', '.'));
    if (!isNaN(parsedNum) && parsedNum > 0) {
      dosePer100m2 = parsedNum;
      const u = explicitMatch[2].toLowerCase();
      if (u.startsWith('g')) unit = 'g';
      else if (u === 'l' || u === 'litr') unit = 'l';
      else if (u === 'kg') unit = 'kg';
      else unit = 'ml';
    }
  }

  const totalWaterLiters = Math.max(0.5, (areaSqm / 100) * waterPer100m2);
  let totalAmount = (areaSqm / 100) * dosePer100m2;

  if (unit === 'ml' && totalAmount >= 1000) {
    totalAmount = Number((totalAmount / 1000).toFixed(2));
    unit = 'l';
  } else if (unit === 'g' && totalAmount >= 1000) {
    totalAmount = Number((totalAmount / 1000).toFixed(2));
    unit = 'kg';
  } else {
    totalAmount = totalAmount < 10 ? Number(totalAmount.toFixed(1)) : Math.round(totalAmount);
  }

  // Savatga qo'shiladigan qadoq/birlik soni (kamida 1 ta)
  const cartQty = Math.max(1, Math.ceil(areaSqm / 250));

  return {
    amountFormatted: `${totalAmount.toLocaleString('uz-UZ')} ${unit}`,
    waterFormatted: `${totalWaterLiters < 10 ? totalWaterLiters.toFixed(1) : Math.round(totalWaterLiters)} l suv`,
    cartQty,
  };
}

function enhanceDiagnosisWithQuantities(data, containerEl) {
  if (!containerEl) return;
  const info = lastScannerContext || getScannerPlotInfo();

  // Agar avvalgi xulosa ustiga ma'lumot biriktirilmagan bo'lsa, tepasiga maydon/sharoit kartasini qo'shamiz
  if (!containerEl.querySelector('#aiPlotSummaryBanner')) {
    const banner = document.createElement('div');
    banner.id = 'aiPlotSummaryBanner';
    banner.className =
      'mb-3 p-3 rounded-2xl bg-[#FFF3E6] border border-[#FDBA74] flex flex-wrap items-center justify-between gap-2 text-xs';

    const sqmTxt = Number.isInteger(info.areaSqm)
      ? info.areaSqm.toLocaleString('uz-UZ')
      : info.areaSqm.toLocaleString('uz-UZ', { maximumFractionDigits: 1 });

    banner.innerHTML = `
      <div class="flex flex-wrap items-center gap-2 font-bold text-[#431407]">
        <span><i class="fa-solid fa-leaf text-[#FF6400]"></i> O‘simlik: <strong>${escapeScannerHtml(info.plantName || data?.plant || data?.crop || 'Rasmdan aniqlandi')}</strong></span>
        <span>•</span>
        <span><i class="fa-solid fa-house-chimney-window text-[#FF6400]"></i> Sharoit: <strong>${escapeScannerHtml(info.conditionLabel)}</strong></span>
        <span>•</span>
        <span><i class="fa-solid fa-ruler-combined text-[#FF6400]"></i> Maydon: <strong>${escapeScannerHtml(String(info.areaValue))} ${escapeScannerHtml(info.areaUnit)} (${sqmTxt} m²)</strong></span>
      </div>
    `;
    containerEl.prepend(banner);
  }

  // Tavsiya etilgan mahsulotlar blokini topib, har biriga aniq miqdor va Savatga qo'shish tugmasini qo'shamiz
  const recs = Array.isArray(data?.recommendations)
    ? data.recommendations
    : Array.isArray(data?.products)
      ? data.products
      : Array.isArray(data?.treatments)
        ? data.treatments
        : [];

  if (!recs.length || containerEl.querySelector('#aiCalculatedDosageList')) return;

  const listBox = document.createElement('div');
  listBox.id = 'aiCalculatedDosageList';
  listBox.className = 'mt-3 space-y-2.5';

  listBox.innerHTML = `
    <div class="text-xs font-black uppercase tracking-wider text-[#431407] flex items-center gap-1.5">
      <i class="fa-solid fa-calculator text-[#FF6400]"></i>
      <span>Maydon uchun hisoblangan miqdor va savat</span>
    </div>
  `;

  recs.forEach((rec, i) => {
    const recName = typeof rec === 'string' ? rec : rec.name || rec.product || rec.title || `Vosita ${i + 1}`;
    const recNote = typeof rec === 'string' ? '' : rec.reason || rec.desc || rec.how_to_use || rec.usage || '';
    const matched = matchCatalogProduct(recName);
    const calc = calculateTreatmentDosage(rec, matched, info.areaSqm, info.conditionType);
    const unitPrice = matched?.priceNum || 0;
    const estPrice = unitPrice > 0 ? unitPrice * calc.cartQty : 0;

    const card = document.createElement('div');
    card.className =
      'p-3 rounded-2xl bg-white border border-[#EADCC5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs';

    card.innerHTML = `
      <div class="space-y-1 min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs sm:text-sm font-black text-[#431407]">${escapeScannerHtml(matched?.name || recName)}</span>
          <span class="px-2 py-0.5 rounded-full bg-[#FFF3E6] text-[#FF6400] text-[11px] font-black">
            Kerak: ${escapeScannerHtml(calc.amountFormatted)}
          </span>
          <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold">
            ${escapeScannerHtml(calc.waterFormatted)}
          </span>
        </div>
        ${recNote ? `<p class="text-[11px] text-slate-600 leading-snug">${escapeScannerHtml(recNote)}</p>` : ''}
        <div class="text-[11px] font-bold text-slate-500">
          ${estPrice > 0 ? `Taxminiy summa: <strong class="text-[#FF6400]">${estPrice.toLocaleString('uz-UZ')} so‘m</strong>` : 'Narx: menejer bilan kelishiladi'}
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 shrink-0">
        <div class="flex items-center bg-[#FBF8F1] rounded-full border border-[#EADCC5] px-1 py-0.5">
          <button type="button" class="ai-qty-minus w-7 h-7 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">−</button>
          <span class="ai-qty-val px-2.5 text-xs font-black text-[#431407] min-w-[24px] text-center">${calc.cartQty}</span>
          <button type="button" class="ai-qty-plus w-7 h-7 rounded-full hover:bg-[#FFF3E6] text-[#431407] font-black text-sm">+</button>
        </div>

        <button type="button" class="ai-add-cart-btn px-3.5 py-2 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer">
          <i class="fa-solid fa-cart-plus text-[#FB923C]"></i>
          <span>Savatga</span>
        </button>
      </div>
    `;

    let qty = calc.cartQty;
    const qtyEl = card.querySelector('.ai-qty-val');
    const minusBtn = card.querySelector('.ai-qty-minus');
    const plusBtn = card.querySelector('.ai-qty-plus');
    const addBtn = card.querySelector('.ai-add-cart-btn');

    minusBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      qty = Math.max(1, qty - 1);
      if (qtyEl) qtyEl.textContent = String(qty);
    });

    plusBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      qty += 1;
      if (qtyEl) qtyEl.textContent = String(qty);
    });

    addBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      addRecommendedProductToCart(matched, recName, qty, calc.amountFormatted);
    });

    listBox.appendChild(card);
  });

  containerEl.appendChild(listBox);
}

function addRecommendedProductToCart(matched, fallbackName, qty, doseLabel) {
  const count = Math.max(1, Number(qty) || 1);
  const itemId = matched?.id || `ai-${fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const itemName = matched?.name || fallbackName;
  const price = matched?.priceNum || 0;

  if (matched?.id && typeof window.addItemToCart === 'function') {
    for (let i = 0; i < count; i++) {
      window.addItemToCart(matched.id, matched.group);
    }
  } else if (typeof window.addToCart === 'function') {
    for (let i = 0; i < count; i++) {
      window.addToCart(matched?.id || itemName);
    }
  } else {
    if (!Array.isArray(window.cart)) window.cart = [];
    const existing = window.cart.find((c) => String(c.id) === String(itemId) || c.name === itemName);
    if (existing) {
      existing.qty = (existing.qty || 1) + count;
    } else {
      window.cart.push({
        id: itemId,
        name: itemName,
        price,
        priceNum: price,
        qty: count,
        unit: matched?.unit || 'dona',
        note: doseLabel ? `Tavsiya: ${doseLabel}` : undefined,
      });
    }
    if (typeof window.saveCart === 'function') window.saveCart();
    if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
  }

  if (typeof window.showToast === 'function') {
    window.showToast(`"${itemName}" (${count} dona, ${doseLabel}) savatga qo‘shildi`);
  }
}

async function analyzePlantAI() {
  ensureScannerAgronomyInputs();
  syncImagesFromWindowGlobals();

  const btn = document.getElementById('aiAnalyzeBtn');
  const output = document.getElementById('aiDiagnosisOutput');
  const rawNotes = document.getElementById('aiUserNotes')?.value.trim() || '';
  const nameInput = document.getElementById('aiClientName');
  const phoneInput = document.getElementById('aiClientPhone');
  const clientName = nameInput ? nameInput.value.trim() : '';
  const clientPhone = phoneInput ? phoneInput.value.trim() : '';
  const plotInfo = getScannerPlotInfo();
  lastScannerContext = plotInfo;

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

  const enrichedNotes = [
    plotInfo.plantName ? `O'simlik nomi: ${plotInfo.plantName}` : '',
    `Sharoit: ${plotInfo.conditionLabel}`,
    `Maydon: ${plotInfo.areaValue} ${plotInfo.areaUnit} (${plotInfo.areaSqm} m²)`,
    rawNotes ? `Qo'shimcha izoh: ${rawNotes}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Tahlil qilinmoqda...';
  }
  if (output) {
    output.classList.remove('hidden');
    output.innerHTML = `
      <div class="flex items-center justify-center gap-2 py-6 text-slate-600 font-bold">
        <i class="fa-solid fa-microscope fa-bounce text-[#FF6400] text-lg"></i>
        <span>${uploadedLeafImages.length} ta rasm va ${plotInfo.areaSqm} m² maydon asosida AI Agronom hisoblamoqda...</span>
      </div>
    `;
  }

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
        plantName: plotInfo.plantName,
        condition: plotInfo.conditionType,
        conditionLabel: plotInfo.conditionLabel,
        areaValue: plotInfo.areaValue,
        areaUnit: plotInfo.areaUnit,
        areaSqm: plotInfo.areaSqm,
        notes: enrichedNotes,
        clientName: clientName,
        clientPhone: clientPhone,
        catalogItems: availableCatalog,
      }),
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      throw new Error(data.error || 'Server xatosi');
    }

    if (typeof window.renderDiagnosisResult === 'function' && output) {
      window.renderDiagnosisResult(data, output);
      enhanceDiagnosisWithQuantities(data, output);
    }
  } catch (err) {
    if (output) {
      output.innerHTML = `
        <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          Aloqa xatosi: ${escapeScannerHtml(err.message)}. Internetni tekshirib qayta urinib ko‘ring.
        </div>
      `;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> AI Kompleks Tahlil Qilish';
    }
  }
}

function escapeScannerHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
