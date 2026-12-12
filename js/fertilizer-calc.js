/**
 * BOG'BON AGROMARKET - O'G'IT KALKULYATORI (js/fertilizer-calc.js)
 * Supabase products narxlari, asosiy savatcha va /api/diagnose Telegram smeta integratsiyasi
 */
(function () {
  const CATEGORY_NAMES = {
    donli: "Donli ekinlar",
    dukkakli: "Dukkakli-don ekinlari",
    texnik: "Tolali va texnik ekinlar",
    ozuqa: "Ozuqabop ekinlar",
    sabzavot: "Kartoshka va sabzavotlar",
    poliz: "Poliz ekinlari",
    mevali: "Mevali bog'lar, tok va tut",
    rezavor: "Rezavor mevalar",
    yongoq: "Yong'oq mevalilar",
    subtropik: "Subtropik ekinlar",
    sitrus: "Sitrus mevalar"
  };

  let state = {
    crops: [],
    factors: [],
    fertilizers: [],
    deficiencies: [],
    catalogProducts: [],
    lastResult: null,
    activeTab: "smeta"
  };

  function getSupabase() {
    if (window.supabaseClient) return window.supabaseClient;
    if (window.sb) return window.sb;
    if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
      window.supabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      return window.supabaseClient;
    }
    return null;
  }

  function matchCatalogProduct(fertName) {
    const clean = fertName.split("(")[0].trim().toLowerCase();
    return state.catalogProducts.find(p => {
      const pName = (p.name || p.title || "").toLowerCase();
      return pName.includes(clean) || clean.includes(pName);
    }) || null;
  }

  async function initFertilizerCalculator() {
    const container = document.getElementById("fertilizer-calculator-root");
    if (!container) return;

    container.innerHTML = `<div class="calc-panel" style="text-align:center;padding:30px;">O'g'it kalkulyatori yuklanmoqda (46 ta ekin)...</div>`;
    const sb = getSupabase();
    if (!sb) {
      container.innerHTML = `<div class="fert-warning-box">Supabase ulanishi topilmadi. <code>js/config.js</code> ulanganligini tekshiring.</div>`;
      return;
    }

    try {
      const [cropsRes, factorsRes, fertsRes, defRes, prodRes] = await Promise.all([
        sb.from("crops").select("*").order("category").order("name_uz"),
        sb.from("soil_correction_factors").select("*"),
        sb.from("fertilizers").select("*").order("name_uz"),
        sb.from("nutrient_deficiency_guide").select("*").order("id"),
        sb.from("products").select("*")
      ]);

      state.crops = cropsRes.data || [];
      state.factors = factorsRes.data || [];
      state.fertilizers = fertsRes.data || [];
      state.deficiencies = defRes.data || [];
      state.catalogProducts = prodRes.data || [];

      renderUI(container);
      bindEvents();
    } catch (err) {
      container.innerHTML = `<div class="fert-warning-box">Xatolik: ${err.message}</div>`;
    }
  }

  function renderUI(container) {
    const grouped = {};
    state.crops.forEach(c => {
      const label = CATEGORY_NAMES[c.category] || c.category;
      if (!grouped[label]) grouped[label] = [];
      grouped[label].push(c);
    });

    const cropOpts = Object.entries(grouped).map(([label, items]) =>
      `<optgroup label="${label}">${items.map(c => `<option value="${c.id}">${c.name_uz}</option>`).join("")}</optgroup>`
    ).join("");

    const factorOpts = (type, defCode) =>
      state.factors.filter(f => f.factor_type === type)
        .map(f => `<option value="${f.code}" ${f.code === defCode ? "selected" : ""}>${f.name_uz}</option>`).join("");

    const fertOpts = (cats, defPrefix) =>
      state.fertilizers.filter(f => cats.includes(f.category))
        .map(f => `<option value="${f.id}" ${f.name_uz.startsWith(defPrefix) ? "selected" : ""}>${f.name_uz} (${f.n_pct}-${f.p_pct}-${f.k_pct})</option>`).join("");

    container.innerHTML = `
      <div class="fert-calc-wrapper">
        <div class="fert-calc-grid">
          <div class="calc-panel">
            <h3 class="calc-panel-title">
              <span>🌱 Dala va Ekin Parametrlari</span>
              <span style="font-size:11px;background:#dcfce7;color:#15803d;padding:3px 8px;border-radius:6px;">46 ta ekin</span>
            </h3>

            <div class="calc-field">
              <label>Ekin turini tanlang</label>
              <select id="fc-crop" class="calc-select">${cropOpts}</select>
            </div>

            <div class="calc-form-row">
              <div class="calc-field" style="margin:0;">
                <label>Maydon o'lchami</label>
                <div style="display:flex;gap:6px;">
                  <input type="number" id="fc-area" class="calc-input" value="1" min="0.01" step="0.1">
                  <select id="fc-area-unit" class="calc-select" style="width:92px;">
                    <option value="ha" selected>Gektar</option>
                    <option value="sotix">Sotix</option>
                  </select>
                </div>
              </div>
              <div class="calc-field" style="margin:0;">
                <label>Rejadagi hosil (sentner/ga)</label>
                <input type="number" id="fc-yield" class="calc-input" value="40" min="1" max="1500">
              </div>
            </div>

            <div class="calc-form-row">
              <div class="calc-field" style="margin:0;">
                <label>Tuproq tipi</label>
                <select id="fc-soil" class="calc-select">${factorOpts("soil_type", "typical_serozem")}</select>
              </div>
              <div class="calc-field" style="margin:0;">
                <label>Sho'rlanish darajasi</label>
                <select id="fc-salinity" class="calc-select">${factorOpts("salinity", "non_saline")}</select>
              </div>
            </div>

            <div class="calc-form-row">
              <div class="calc-field" style="margin:0;">
                <label>Sug'orish usuli</label>
                <select id="fc-irrigation" class="calc-select">${factorOpts("irrigation", "furrow")}</select>
              </div>
              <div class="calc-field" style="margin:0;">
                <label>O'tmishdosh ekin</label>
                <select id="fc-predecessor" class="calc-select">${factorOpts("predecessor", "cotton_grain")}</select>
              </div>
            </div>

            <div class="calc-form-row" style="grid-template-columns:1fr 1fr 1fr;">
              <div class="calc-field" style="margin:0;">
                <label>Azotli o'g'it</label>
                <select id="fc-n-fert" class="calc-select">${fertOpts(["mineral_n", "complex"], "Karbamid")}</select>
              </div>
              <div class="calc-field" style="margin:0;">
                <label>Fosforli o'g'it</label>
                <select id="fc-p-fert" class="calc-select">${fertOpts(["mineral_p", "complex"], "Ammofos")}</select>
              </div>
              <div class="calc-field" style="margin:0;">
                <label>Kaliyli o'g'it</label>
                <select id="fc-k-fert" class="calc-select">${fertOpts(["mineral_k", "complex"], "Kaliy sulfat")}</select>
              </div>
            </div>

            <details class="calc-accordion">
              <summary>+ Agrokimyoviy xaritanoma (P₂O₅, K₂O) va Go'ng</summary>
              <div class="calc-accordion-body">
                <div class="calc-field" style="margin:0;">
                  <label>P₂O₅ (mg/kg)</label>
                  <input type="number" id="fc-soil-p" class="calc-input" placeholder="25">
                </div>
                <div class="calc-field" style="margin:0;">
                  <label>K₂O (mg/kg)</label>
                  <input type="number" id="fc-soil-k" class="calc-input" placeholder="180">
                </div>
                <div class="calc-field" style="margin:0;">
                  <label>Go'ng (t/ga)</label>
                  <input type="number" id="fc-manure" class="calc-input" value="0" min="0">
                </div>
              </div>
            </details>

            <button type="button" id="fc-submit-btn" class="btn-calc-primary">O'g'it me'yorini hisoblash</button>
          </div>

          <div class="calc-panel">
            <div class="calc-tabs">
              <button type="button" class="calc-tab-btn active" data-tab="smeta">📦 Xarid smetasi</button>
              <button type="button" class="calc-tab-btn" data-tab="schedule">📅 Qo'llash muddatlari</button>
              <button type="button" class="calc-tab-btn" data-tab="diagnosis">🍃 Barg tashxisi</button>
            </div>
            <div id="fc-tab-content">
              <div style="padding:35px 15px;text-align:center;color:#64748b;font-size:13.5px;">
                Parametrlarni tanlab <b>"O'g'it me'yorini hisoblash"</b> tugmasini bosing.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    document.getElementById("fc-submit-btn")?.addEventListener("click", runCalculation);
    document.querySelectorAll(".calc-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".calc-tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.activeTab = btn.dataset.tab;
        renderTabContent();
      });
    });
  }

  async function runCalculation() {
    const sb = getSupabase();
    const btn = document.getElementById("fc-submit-btn");
    const rawArea = parseFloat(document.getElementById("fc-area").value) || 1;
    const areaHa = document.getElementById("fc-area-unit").value === "sotix" ? rawArea * 0.01 : rawArea;
    const soilP = document.getElementById("fc-soil-p").value;
    const soilK = document.getElementById("fc-soil-k").value;

    btn.disabled = true;
    btn.textContent = "Hisoblanmoqda...";

    try {
      const { data, error } = await sb.rpc("calculate_fertilizer_plan", {
        p_crop_id: document.getElementById("fc-crop").value,
        p_area_ha: areaHa,
        p_target_yield_sentner: parseFloat(document.getElementById("fc-yield").value) || 30,
        p_soil_type_code: document.getElementById("fc-soil").value,
        p_salinity_code: document.getElementById("fc-salinity").value,
        p_texture_code: "medium_loam",
        p_predecessor_code: document.getElementById("fc-predecessor").value,
        p_irrigation_code: document.getElementById("fc-irrigation").value,
        p_soil_p_mg_kg: soilP ? parseFloat(soilP) : null,
        p_soil_k_mg_kg: soilK ? parseFloat(soilK) : null,
        p_manure_tons_ha: parseFloat(document.getElementById("fc-manure").value) || 0,
        p_n_fert_id: document.getElementById("fc-n-fert").value,
        p_p_fert_id: document.getElementById("fc-p-fert").value,
        p_k_fert_id: document.getElementById("fc-k-fert").value
      });

      if (error) throw error;
      state.lastResult = data;
      renderTabContent();
    } catch (err) {
      alert("Hisoblashda xatolik: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "O'g'it me'yorini hisoblash";
    }
  }

  function renderTabContent() {
    const box = document.getElementById("fc-tab-content");
    if (!box) return;

    if (state.activeTab === "diagnosis") {
      box.innerHTML = `
        <div style="max-height:420px;overflow-y:auto;">
          <table class="fert-table">
            <thead><tr><th>Element</th><th>Vizual belgilar</th><th>Me'yor</th><th>Tavsiya</th></tr></thead>
            <tbody>
              ${state.deficiencies.map(d => `
                <tr>
                  <td><b>${d.element_name_uz} (${d.element_symbol})</b></td>
                  <td>${d.visual_symptoms_uz}</td>
                  <td>${d.leaf_optimal_pct || "-"}</td>
                  <td style="color:#15803d;">${d.remedy_uz}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    if (!state.lastResult) return;
    const res = state.lastResult;
    const pure = res.pure_nutrients_kg_ha;

    if (state.activeTab === "schedule") {
      box.innerHTML = `
        ${res.special_agrotech ? `<div class="fert-agrotech-box"><b>💡 Maxsus agrotexnika:</b> ${res.special_agrotech}</div>` : ""}
        <table class="fert-table">
          <thead><tr><th>Bosqich</th><th>Usul</th><th>N</th><th>P₂O₅</th><th>K₂O</th></tr></thead>
          <tbody>
            ${(res.application_schedule || []).map(st => `
              <tr>
                <td><b>${st.stage_name}</b><br><span style="font-size:11.5px;color:#64748b;">${st.notes || ""}</span></td>
                <td>${st.method} (${st.depth || ""})</td>
                <td style="color:#2563eb;font-weight:700;">${st.pure_n_kg_ha} kg</td>
                <td style="color:#ea580c;font-weight:700;">${st.pure_p_kg_ha} kg</td>
                <td style="color:#7c3aed;font-weight:700;">${st.pure_k_kg_ha} kg</td>
              </tr>`).join("")}
          </tbody>
        </table>`;
      return;
    }

    let grandTotalUzs = 0;
    const enrichedItems = (res.physical_fertilizers || []).map(f => {
      const matched = matchCatalogProduct(f.name);
      const unitPrice = matched ? Number(matched.price || 0) : 0;
      const lineTotal = unitPrice * f.bags_needed;
      grandTotalUzs += lineTotal;
      return { ...f, matchedProduct: matched, unitPrice, lineTotal };
    });
    state.enrichedItems = enrichedItems;
    state.grandTotalUzs = grandTotalUzs;

    const chlorineWarning = enrichedItems.find(f => f.chlorine_warning);

    box.innerHTML = `
      <div class="npk-summary-bar">
        <div class="npk-badge-card n-card"><div class="npk-label">Sof Azot (N)</div><div class="npk-val" style="color:#2563eb;">${pure.N} kg/ga</div></div>
        <div class="npk-badge-card p-card"><div class="npk-label">Sof Fosfor (P₂O₅)</div><div class="npk-val" style="color:#ea580c;">${pure.P2O5} kg/ga</div></div>
        <div class="npk-badge-card k-card"><div class="npk-label">Sof Kaliy (K₂O)</div><div class="npk-val" style="color:#7c3aed;">${pure.K2O} kg/ga</div></div>
      </div>

      ${chlorineWarning ? `<div class="fert-warning-box">⚠️ <b>Diqqat:</b> Bu ekin yoki sho'rlangan yer uchun <b>Kaliy xlorid</b> tavsiya etilmaydi. <b>Kaliy sulfat</b> tanlang!</div>` : ""}

      <table class="fert-table">
        <thead><tr><th>O'g'it nomi</th><th>1 ga</th><th>Jami (${res.area_ha} ga)</th><th>Qop</th><th>Summa</th></tr></thead>
        <tbody>
          ${enrichedItems.map(f => `
            <tr>
              <td>
                <b>${f.name}</b>
                ${f.deducted_n_from_complex_kg_ha > 0 ? `<br><span style="font-size:11px;color:#15803d;">*Ammofosdan ${f.deducted_n_from_complex_kg_ha} kg/ga N chegirildi</span>` : ""}
              </td>
              <td>${f.kg_per_ha} kg</td>
              <td><b>${f.total_kg_for_area} kg</b></td>
              <td><b>${f.bags_needed}</b> × ${f.package_weight_kg}kg</td>
              <td>${f.lineTotal > 0 ? f.lineTotal.toLocaleString("uz-UZ") + " so'm" : "<span style='color:#64748b;font-size:11px;'>Kelishilgan</span>"}</td>
            </tr>`).join("")}
        </tbody>
      </table>

      ${grandTotalUzs > 0 ? `<div style="text-align:right;font-weight:800;font-size:15px;margin-bottom:10px;color:#0f172a;">Taxminiy jami smeta: <span style="color:#16a34a;">${grandTotalUzs.toLocaleString("uz-UZ")} so'm</span></div>` : ""}
      ${res.special_agrotech ? `<div class="fert-agrotech-box"><b>Agronom eslatmasi:</b> ${res.special_agrotech}</div>` : ""}

      <div class="calc-actions-footer">
        <button type="button" id="fc-add-cart-btn" class="btn-add-cart-all">🛒 Savatchaga qo'shish</button>
        <button type="button" id="fc-send-tg-btn" class="btn-tg-smeta">✈️ Telegramga smeta yuborish</button>
      </div>
    `;

    document.getElementById("fc-add-cart-btn")?.addEventListener("click", addItemsToMainCart);
    document.getElementById("fc-send-tg-btn")?.addEventListener("click", sendSmetaToTelegram);
  }

  function addItemsToMainCart() {
    if (!state.enrichedItems) return;
    let addedCount = 0;

    state.enrichedItems.forEach(item => {
      if (item.bags_needed <= 0) return;
      const prod = item.matchedProduct;

      // Saytning asosiy addToCart funksiyasi mavjud bo'lsa o'shani ishlatamiz
      if (typeof window.addToCart === "function" && prod) {
        for (let i = 0; i < item.bags_needed; i++) {
          window.addToCart(prod.id);
        }
        addedCount++;
      } else {
        // Aks holda localStorage savatchaga qo'shamiz
        const key = localStorage.getItem("cart") ? "cart" : "bogbon_cart";
        const cart = JSON.parse(localStorage.getItem(key) || "[]");
        const pid = prod ? prod.id : "calc-" + item.name;
        const existing = cart.find(c => c.id === pid);
        if (existing) {
          existing.quantity = (existing.quantity || existing.qty || 1) + item.bags_needed;
        } else {
          cart.push({
            id: pid,
            name: prod ? (prod.name || prod.title) : `${item.name} (${item.package_weight_kg} kg)`,
            price: item.unitPrice,
            quantity: item.bags_needed,
            image: prod?.image_url || "images/hero-1.webp"
          });
        }
        localStorage.setItem(key, JSON.stringify(cart));
        addedCount++;
      }
    });

    if (typeof window.updateCartUI === "function") window.updateCartUI();
    if (typeof window.renderCart === "function") window.renderCart();
    alert(`✅ ${addedCount} xil o'g'it savatchaga qo'shildi!`);
  }

  async function sendSmetaToTelegram() {
    if (!state.lastResult) return;
    const customerName = prompt("Ismingizni kiriting:");
    if (!customerName) return;
    const customerPhone = prompt("Telefon raqamingiz (+998...):");
    if (!customerPhone) return;

    const r = state.lastResult;
    const itemsList = (state.enrichedItems || []).map(f => ({
      name: `${f.name} (${f.package_weight_kg} kg)`,
      qty: f.bags_needed,
      totalKg: f.total_kg_for_area,
      price: f.lineTotal
    }));

    try {
      const resp = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "smeta_order",
          source: "O'g'it Kalkulyatori",
          customerName,
          customerPhone,
          cropName: r.crop_name,
          areaHa: r.area_ha,
          targetYield: r.target_yield_sentner,
          pureNPK: r.pure_nutrients_kg_ha,
          items: itemsList,
          totalAmount: state.grandTotalUzs || 0
        })
      });
      if (!resp.ok) throw new Error("Server xatosi");
      alert("✅ Smeta Bog'bon Agromarket agronomiga yuborildi!");
    } catch (e) {
      alert("Telegramga yuborishda xatolik: " + e.message);
    }
  }
// index.html ichida kalkulyator bo'limini silliq ochish va yopish
  window.openCalculatorSection = function () {
    const calcSec = document.getElementById("calculator-section");
    if (!calcSec) return;

    // Boshqa asosiy bo'limlarni vaqtincha yashirish (single-screen rejim)
    document.querySelectorAll("main > section, .app-section").forEach(sec => {
      if (sec.id !== "calculator-section") {
        sec.dataset.prevDisplay = sec.style.display || "";
        sec.style.display = "none";
      }
    });

    calcSec.style.display = "block";
    calcSec.scrollIntoView({ behavior: "smooth", block: "start" });

    // Agar hali yuklanmagan bo'lsa, darhol yuklash
    const root = document.getElementById("fertilizer-calculator-root");
    if (root && !root.innerHTML.trim()) {
      initFertilizerCalculator();
    }
  };

  window.closeCalculatorSection = function () {
    const calcSec = document.getElementById("calculator-section");
    if (calcSec) calcSec.style.display = "none";

    document.querySelectorAll("main > section, .app-section").forEach(sec => {
      if (sec.id !== "calculator-section") {
        sec.style.display = sec.dataset.prevDisplay || "";
      }
    });
  };
  document.addEventListener("DOMContentLoaded", initFertilizerCalculator);
})();
