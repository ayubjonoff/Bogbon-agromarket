/**
 * BOG'BON AGROMARKET - PREMIUM O'G'IT KALKULYATORI (js/fertilizer-calc.js)
 * Ichki CSS (404 dan himoyalangan), 46 ta ekin, haqiqiy katalog narxlari, savatcha va Telegram smeta
 */
(function () {
  // 1. Ichki CSS uslublarni avtomatik yuklash (tashqi CSS faylga bog'lanmaydi)
  function injectPremiumStyles() {
    if (document.getElementById("bogbon-fert-calc-styles")) return;
    const style = document.createElement("style");
    style.id = "bogbon-fert-calc-styles";
    style.textContent = `
      .fc-app {
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        color: #0f172a;
        background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 45%, #fff7ed 100%);
        border: 1px solid #dcfce7;
        border-radius: 22px;
        padding: 20px;
        box-shadow: 0 10px 30px -10px rgba(22, 163, 74, 0.12);
      }
      .fc-hero-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        background: linear-gradient(120deg, #14532d 0%, #166534 55%, #15803d 100%);
        color: #ffffff;
        padding: 18px 22px;
        border-radius: 16px;
        margin-bottom: 18px;
        position: relative;
        overflow: hidden;
      }
      .fc-hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: rgba(255, 255, 255, 0.16);
        backdrop-filter: blur(6px);
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 700;
        color: #bbf7d0;
        margin-bottom: 6px;
      }
      .fc-hero-title {
        font-size: 22px;
        font-weight: 800;
        margin: 0 0 4px 0;
        letter-spacing: -0.02em;
      }
      .fc-hero-sub {
        font-size: 13px;
        color: #dcfce7;
        margin: 0;
        opacity: 0.92;
      }
      .fc-hero-pills {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .fc-pill {
        background: rgba(255, 255, 255, 0.12);
        border: 1px solid rgba(255, 255, 255, 0.2);
        padding: 7px 12px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .fc-grid {
        display: grid;
        grid-template-columns: 44% 56%;
        gap: 18px;
        align-items: start;
      }
      @media (max-width: 960px) {
        .fc-grid { grid-template-columns: 1fr; }
      }
      .fc-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 20px;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
      }
      .fc-card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
        padding-bottom: 10px;
        border-bottom: 1px solid #f1f5f9;
      }
      .fc-card-title {
        font-size: 15px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .fc-row-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-bottom: 12px;
      }
      .fc-row-3 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 10px;
        margin-bottom: 12px;
      }
      @media (max-width: 600px) {
        .fc-row-2, .fc-row-3 { grid-template-columns: 1fr; }
      }
      .fc-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin-bottom: 12px;
      }
      .fc-label {
        font-size: 12px;
        font-weight: 700;
        color: #334155;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .fc-label i {
        color: #16a34a;
        width: 14px;
        text-align: center;
      }
      .fc-input, .fc-select {
        width: 100%;
        padding: 10px 12px;
        border: 1.5px solid #e2e8f0;
        border-radius: 11px;
        font-size: 13.5px;
        font-weight: 600;
        color: #0f172a;
        background: #f8fafc;
        transition: all 0.15s ease;
        outline: none;
        box-sizing: border-box;
      }
      .fc-input:focus, .fc-select:focus {
        background: #ffffff;
        border-color: #16a34a;
        box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.15);
      }
      .fc-accordion {
        border: 1.5px dashed #cbd5e1;
        border-radius: 12px;
        padding: 10px 14px;
        background: #f8fafc;
        margin-bottom: 14px;
      }
      .fc-accordion summary {
        font-size: 12.5px;
        font-weight: 700;
        color: #15803d;
        cursor: pointer;
        user-select: none;
      }
      .fc-accordion-grid {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 10px;
        margin-top: 12px;
      }
      .fc-btn-group {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 10px;
      }
      .fc-btn-submit {
        background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
        color: #ffffff;
        border: none;
        border-radius: 12px;
        padding: 13px 18px;
        font-size: 14.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 6px 16px rgba(22, 163, 74, 0.25);
        transition: transform 0.12s, box-shadow 0.12s;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .fc-btn-submit:hover {
        transform: translateY(-1px);
        box-shadow: 0 8px 20px rgba(22, 163, 74, 0.32);
      }
      .fc-btn-reset {
        background: #ffffff;
        color: #475569;
        border: 1.5px solid #cbd5e1;
        border-radius: 12px;
        padding: 13px 14px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .fc-btn-reset:hover { background: #f1f5f9; }
      .fc-tabs {
        display: flex;
        gap: 8px;
        background: #f1f5f9;
        padding: 5px;
        border-radius: 12px;
        margin-bottom: 16px;
      }
      .fc-tab {
        flex: 1;
        padding: 9px 12px;
        border: none;
        border-radius: 9px;
        background: transparent;
        color: #475569;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s;
      }
      .fc-tab.active {
        background: #ffffff;
        color: #15803d;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
      }
      .fc-npk-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        margin-bottom: 16px;
      }
      .fc-npk-box {
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
      }
      .fc-npk-box.n { border-top: 4px solid #2563eb; background: #eff6ff; }
      .fc-npk-box.p { border-top: 4px solid #ea580c; background: #fff7ed; }
      .fc-npk-box.k { border-top: 4px solid #7c3aed; background: #f5f3ff; }
      .fc-npk-title { font-size: 11.5px; font-weight: 700; color: #475569; }
      .fc-npk-num { font-size: 20px; font-weight: 900; margin-top: 3px; }
      .fc-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        font-size: 13px;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 14px;
      }
      .fc-table th {
        background: #f8fafc;
        color: #334155;
        font-weight: 700;
        text-align: left;
        padding: 10px 12px;
        border-bottom: 1px solid #e2e8f0;
      }
      .fc-table td {
        padding: 10px 12px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
      }
      .fc-table tr:last-child td { border-bottom: none; }
      .fc-bag-pill {
        display: inline-block;
        background: #dcfce7;
        color: #15803d;
        padding: 4px 10px;
        border-radius: 8px;
        font-weight: 800;
        font-size: 12.5px;
      }
      .fc-note-green {
        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        color: #166534;
        padding: 11px 14px;
        border-radius: 12px;
        font-size: 12.5px;
        line-height: 1.45;
        margin-bottom: 14px;
      }
      .fc-note-red {
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #b91c1c;
        padding: 11px 14px;
        border-radius: 12px;
        font-size: 12.5px;
        margin-bottom: 12px;
      }
      .fc-footer-actions {
        display: grid;
        grid-template-columns: 1.3fr 1fr;
        gap: 10px;
      }
      .fc-btn-cart {
        background: #FF6400;
        color: #ffffff;
        border: none;
        border-radius: 12px;
        padding: 12px 16px;
        font-size: 13.5px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-shadow: 0 4px 14px rgba(255, 100, 0, 0.25);
      }
      .fc-btn-cart:hover { background: #e05800; }
      .fc-btn-tg {
        background: #0284c7;
        color: #ffffff;
        border: none;
        border-radius: 12px;
        padding: 12px 16px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .fc-btn-tg:hover { background: #0369a1; }
      .fc-trust-bar {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px solid #e2e8f0;
        font-size: 12px;
        font-weight: 700;
        color: #15803d;
      }
      @media (max-width: 768px) {
        .fc-trust-bar { grid-template-columns: 1fr 1fr; }
      }
      .fc-trust-item {
        display: flex;
        align-items: center;
        gap: 7px;
        background: #ffffff;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px solid #dcfce7;
      }
    `;
    document.head.appendChild(style);
  }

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
    activeTab: "smeta",
    isLoaded: false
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
    injectPremiumStyles();
    const container = document.getElementById("fertilizer-calculator-root");
    if (!container) return;

    container.innerHTML = `<div class="fc-card" style="text-align:center;padding:40px;font-weight:700;color:#15803d;">⏳ Agrokimyoviy ma'lumotlar bazasi yuklanmoqda...</div>`;
    const sb = getSupabase();
    if (!sb) {
      container.innerHTML = `<div class="fc-note-red">Supabase ulanishi topilmadi. Sahifani yangilab ko'ring.</div>`;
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
      state.isLoaded = true;

      renderUI(container);
      bindEvents();
    } catch (err) {
      container.innerHTML = `<div class="fc-note-red">Ma'lumotlarni yuklashda xatolik: ${err.message}</div>`;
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
      <div class="fc-app">
        <div class="fc-hero-banner">
          <div>
            <div class="fc-hero-badge"><i class="fa-solid fa-seedling"></i> Dala va Ekin Parametrlari • ${state.crops.length} ta ekin</div>
            <h3 class="fc-hero-title">Ilmiy Agrokimyoviy O'g'it Kalkulyatori</h3>
            <p class="fc-hero-sub">Ekin turini tanlang, maydon va tuproq sharoitini ko'rsating — aniq NPK me'yori, qop soni va qo'llash jadvalini oling.</p>
          </div>
          <div class="fc-hero-pills">
            <div class="fc-pill"><i class="fa-solid fa-bag-shopping"></i> Karbamid • Ammofos • Kaliy</div>
            <div class="fc-pill"><i class="fa-solid fa-vial"></i> Agrokimyoviy tahlil</div>
          </div>
        </div>

        <div class="fc-grid">
          <!-- CHAP KARTA: PARAMETRLAR -->
          <div class="fc-card">
            <div class="fc-card-header">
              <h4 class="fc-card-title"><i class="fa-solid fa-sliders" style="color:#16a34a;"></i> Dala va Ekin Parametrlari</h4>
              <span style="font-size:11.5px;background:#dcfce7;color:#15803d;padding:3px 9px;border-radius:8px;font-weight:700;">Ilmiy usul</span>
            </div>

            <div class="fc-field">
              <label class="fc-label"><i class="fa-solid fa-wheat-awn"></i> Ekin turini tanlang</label>
              <select id="fc-crop" class="fc-select">${cropOpts}</select>
            </div>

            <div class="fc-row-2">
              <div class="fc-field" style="margin:0;">
                <label class="fc-label"><i class="fa-solid fa-ruler-combined"></i> Maydon o'lchami</label>
                <div style="display:flex;gap:6px;">
                  <input type="number" id="fc-area" class="fc-input" value="1" min="0.01" step="0.1">
                  <select id="fc-area-unit" class="fc-select" style="width:105px;">
                    <option value="ha" selected>Gektar</option>
                    <option value="sotix">Sotix</option>
                  </select>
                </div>
              </div>
              <div class="fc-field" style="margin:0;">
                <label class="fc-label"><i class="fa-solid fa-chart-line"></i> Rejadagi hosil (sentner/ga)</label>
                <input type="number" id="fc-yield" class="fc-input" value="40" min="1" max="1500">
              </div>
            </div>

            <div class="fc-row-2">
              <div class="fc-field" style="margin:0;">
                <label class="fc-label"><i class="fa-solid fa-mound"></i> Tuproq tipi</label>
                <select id="fc-soil" class="fc-select">${factorOpts("soil_type", "typical_serozem")}</select>
              </div>
              <div class="fc-field" style="margin:0;">
                <label class="fc-label"><i class="fa-solid fa-water"></i> Sho'rlanish darajasi</label>
                <select id="fc-salinity" class="fc-select">${factorOpts("salinity", "non_saline")}</select>
              </div>
            </div>

            <div class="fc-row-2">
              <div class="fc-field" style="margin:0;">
                <label class="fc-label"><i class="fa-solid fa-faucet-drip"></i> Sug'orish usuli</label>
                <select id="fc-irrigation" class="fc-select">${factorOpts("irrigation", "furrow")}</select>
              </div>
              <div class="fc-field" style="margin:0;">
                <label class="fc-label"><i class="fa-solid fa-rotate-left"></i> O'tmishdosh ekin</label>
                <select id="fc-predecessor" class="fc-select">${factorOpts("predecessor", "cotton_grain")}</select>
              </div>
            </div>

            <div class="fc-row-3">
              <div class="fc-field" style="margin:0;">
                <label class="fc-label">Azotli o'g'it</label>
                <select id="fc-n-fert" class="fc-select">${fertOpts(["mineral_n", "complex"], "Karbamid")}</select>
              </div>
              <div class="fc-field" style="margin:0;">
                <label class="fc-label">Fosforli o'g'it</label>
                <select id="fc-p-fert" class="fc-select">${fertOpts(["mineral_p", "complex"], "Ammofos")}</select>
              </div>
              <div class="fc-field" style="margin:0;">
                <label class="fc-label">Kaliyli o'g'it</label>
                <select id="fc-k-fert" class="fc-select">${fertOpts(["mineral_k", "complex"], "Kaliy sulfat")}</select>
              </div>
            </div>

            <details class="fc-accordion">
              <summary>+ Agrokimyoviy xaritanoma (P₂O₅, K₂O) va Go'ng kiritish</summary>
              <div class="fc-accordion-grid">
                <div class="fc-field" style="margin:0;">
                  <label class="fc-label">P₂O₅ (mg/kg)</label>
                  <input type="number" id="fc-soil-p" class="fc-input" placeholder="25">
                </div>
                <div class="fc-field" style="margin:0;">
                  <label class="fc-label">K₂O (mg/kg)</label>
                  <input type="number" id="fc-soil-k" class="fc-input" placeholder="180">
                </div>
                <div class="fc-field" style="margin:0;">
                  <label class="fc-label">Go'ng (t/ga)</label>
                  <input type="number" id="fc-manure" class="fc-input" value="0" min="0">
                </div>
              </div>
            </details>

            <div class="fc-btn-group">
              <button type="button" id="fc-submit-btn" class="fc-btn-submit">
                <i class="fa-solid fa-calculator"></i> Hisoblash
              </button>
              <button type="button" id="fc-reset-btn" class="fc-btn-reset">
                <i class="fa-solid fa-arrows-rotate"></i> Tozalash
              </button>
            </div>
          </div>

          <!-- O'NG KARTA: NATIJALAR -->
          <div class="fc-card">
            <div class="fc-tabs">
              <button type="button" class="fc-tab active" data-tab="smeta">📦 Xarid smetasi</button>
              <button type="button" class="fc-tab" data-tab="schedule">📅 Qo'llash muddatlari</button>
              <button type="button" class="fc-tab" data-tab="diagnosis">🍃 Barg tashxisi</button>
            </div>
            <div id="fc-tab-content">
              <div style="padding:45px 20px;text-align:center;color:#64748b;background:#f8fafc;border-radius:14px;border:1px dashed #cbd5e1;">
                <i class="fa-solid fa-flask" style="font-size:28px;color:#16a34a;margin-bottom:10px;display:block;"></i>
                Chap tomondan ekin va maydonni tanlab <b>"Hisoblash"</b> tugmasini bosing.
              </div>
            </div>
          </div>
        </div>

        <div class="fc-trust-bar">
          <div class="fc-trust-item"><i class="fa-solid fa-circle-check"></i> Aniq ilmiy hisob-kitob</div>
          <div class="fc-trust-item"><i class="fa-solid fa-seedling"></i> Hosildorlikni oshirish</div>
          <div class="fc-trust-item"><i class="fa-solid fa-shield-halved"></i> Sifatli o'g'itlar</div>
          <div class="fc-trust-item"><i class="fa-solid fa-handshake"></i> Bog'bon ishonchi</div>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    document.getElementById("fc-submit-btn")?.addEventListener("click", runCalculation);
    document.getElementById("fc-reset-btn")?.addEventListener("click", () => {
      document.getElementById("fc-area").value = "1";
      document.getElementById("fc-yield").value = "40";
      document.getElementById("fc-soil-p").value = "";
      document.getElementById("fc-soil-k").value = "";
      document.getElementById("fc-manure").value = "0";
      state.lastResult = null;
      renderTabContent();
    });

    document.querySelectorAll(".fc-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".fc-tab").forEach(b => b.classList.remove("active"));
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
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Hisoblanmoqda...`;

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
      btn.innerHTML = `<i class="fa-solid fa-calculator"></i> Hisoblash`;
    }
  }

  function renderTabContent() {
    const box = document.getElementById("fc-tab-content");
    if (!box) return;

    if (state.activeTab === "diagnosis") {
      box.innerHTML = `
        <div style="max-height:420px;overflow-y:auto;">
          <table class="fc-table">
            <thead><tr><th>Element</th><th>Vizual belgilar</th><th>Me'yor</th><th>Tavsiya</th></tr></thead>
            <tbody>
              ${state.deficiencies.map(d => `
                <tr>
                  <td><b>${d.element_name_uz} (${d.element_symbol})</b></td>
                  <td>${d.visual_symptoms_uz}</td>
                  <td style="white-space:nowrap;">${d.leaf_optimal_pct || "-"}</td>
                  <td style="color:#15803d;font-weight:600;">${d.remedy_uz}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    if (!state.lastResult) {
      box.innerHTML = `
        <div style="padding:45px 20px;text-align:center;color:#64748b;background:#f8fafc;border-radius:14px;border:1px dashed #cbd5e1;">
          Chap tomondan ekin va maydonni tanlab <b>"Hisoblash"</b> tugmasini bosing.
        </div>`;
      return;
    }

    const res = state.lastResult;
    const pure = res.pure_nutrients_kg_ha;

    if (state.activeTab === "schedule") {
      box.innerHTML = `
        ${res.special_agrotech ? `<div class="fc-note-green"><b>💡 Maxsus agrotexnika:</b> ${res.special_agrotech}</div>` : ""}
        <table class="fc-table">
          <thead><tr><th>Bosqich</th><th>Usul</th><th>N</th><th>P₂O₅</th><th>K₂O</th></tr></thead>
          <tbody>
            ${(res.application_schedule || []).map(st => `
              <tr>
                <td><b>${st.stage_name}</b><br><span style="font-size:11.5px;color:#64748b;">${st.notes || ""}</span></td>
                <td>${st.method} (${st.depth || ""})</td>
                <td style="color:#2563eb;font-weight:800;">${st.pure_n_kg_ha} kg</td>
                <td style="color:#ea580c;font-weight:800;">${st.pure_p_kg_ha} kg</td>
                <td style="color:#7c3aed;font-weight:800;">${st.pure_k_kg_ha} kg</td>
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
      <div class="fc-npk-grid">
        <div class="fc-npk-box n"><div class="fc-npk-title">Sof Azot (N)</div><div class="fc-npk-num" style="color:#2563eb;">${pure.N} <span style="font-size:12px;">kg/ga</span></div></div>
        <div class="fc-npk-box p"><div class="fc-npk-title">Sof Fosfor (P₂O₅)</div><div class="fc-npk-num" style="color:#ea580c;">${pure.P2O5} <span style="font-size:12px;">kg/ga</span></div></div>
        <div class="fc-npk-box k"><div class="fc-npk-title">Sof Kaliy (K₂O)</div><div class="fc-npk-num" style="color:#7c3aed;">${pure.K2O} <span style="font-size:12px;">kg/ga</span></div></div>
      </div>

      ${chlorineWarning ? `<div class="fc-note-red">⚠️ <b>Diqqat:</b> Bu ekin yoki sho'rlangan yer uchun <b>Kaliy xlorid</b> tavsiya etilmaydi. <b>Kaliy sulfat</b> tanlang!</div>` : ""}

      <table class="fc-table">
        <thead><tr><th>O'g'it nomi</th><th>1 ga</th><th>Jami (${res.area_ha} ga)</th><th>Qop soni</th><th>Summa</th></tr></thead>
        <tbody>
          ${enrichedItems.map(f => `
            <tr>
              <td>
                <b>${f.name}</b>
                ${f.deducted_n_from_complex_kg_ha > 0 ? `<br><span style="font-size:11px;color:#15803d;">*Ammofosdan ${f.deducted_n_from_complex_kg_ha} kg/ga N chegirildi</span>` : ""}
              </td>
              <td>${f.kg_per_ha} kg</td>
              <td><b>${f.total_kg_for_area} kg</b></td>
              <td><span class="fc-bag-pill">${f.bags_needed} qop</span> <span style="font-size:11px;color:#64748b;">(${f.package_weight_kg}kg)</span></td>
              <td style="font-weight:700;">${f.lineTotal > 0 ? f.lineTotal.toLocaleString("uz-UZ") + " so'm" : "<span style='color:#64748b;font-size:11px;'>Kelishilgan</span>"}</td>
            </tr>`).join("")}
        </tbody>
      </table>

      ${grandTotalUzs > 0 ? `<div style="text-align:right;font-weight:800;font-size:15px;margin-bottom:12px;color:#0f172a;">Taxminiy jami smeta: <span style="color:#16a34a;">${grandTotalUzs.toLocaleString("uz-UZ")} so'm</span></div>` : ""}
      ${res.special_agrotech ? `<div class="fc-note-green"><b>Agronom eslatmasi:</b> ${res.special_agrotech}</div>` : ""}

      <div class="fc-footer-actions">
        <button type="button" id="fc-add-cart-btn" class="fc-btn-cart"><i class="fa-solid fa-cart-plus"></i> Savatchaga qo'shish</button>
        <button type="button" id="fc-send-tg-btn" class="fc-btn-tg"><i class="fa-brands fa-telegram"></i> Telegramga smeta</button>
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

      if (typeof window.addToCart === "function" && prod) {
        for (let i = 0; i < item.bags_needed; i++) {
          window.addToCart(prod.id);
        }
        addedCount++;
      } else {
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

  window.openCalculatorSection = function () {
    injectPremiumStyles();
    const calcSec = document.getElementById("calculator-section");
    if (!calcSec) return;
    calcSec.style.display = "block";
    calcSec.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!state.isLoaded) {
      initFertilizerCalculator();
    }
  };

  window.closeCalculatorSection = function () {
    const calcSec = document.getElementById("calculator-section");
    if (calcSec) calcSec.style.display = "none";
  };

  document.addEventListener("DOMContentLoaded", initFertilizerCalculator);
})();
