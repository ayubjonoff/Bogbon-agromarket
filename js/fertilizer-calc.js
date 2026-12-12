/**
 * BOG'BON AGROMARKET - ILMIY AGROKIMYOVIY O'G'IT KALKULYATORI (js/fertilizer-calc.js)
 * Modal oyna (Suv kalkulyatori uslubida), Hero fon rasmi, 46 ta ekin zonal normativlari
 */
(function () {
  function injectModalAndHeroStyles() {
    if (document.getElementById("bogbon-fert-modal-css")) return;
    const style = document.createElement("style");
    style.id = "bogbon-fert-modal-css";
    style.textContent = `
      .fc-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(15, 23, 42, 0.62);
        backdrop-filter: blur(6px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        overflow-y: auto;
      }
      .fc-modal-backdrop.open { display: flex; }

      .fc-modal-window {
        width: 100%;
        max-width: 1280px;
        max-height: 92vh;
        overflow-y: auto;
        background: #ffffff;
        border-radius: 24px;
        box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.38);
        border: 1px solid #e2e8f0;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        color: #0f172a;
        animation: fcModalPop 0.22s ease-out;
      }
      @keyframes fcModalPop {
        from { opacity: 0; transform: scale(0.96) translateY(10px); }
        to   { opacity: 1; transform: scale(1) translateY(0); }
      }

      /* Modal yuqori sarlavha paneli (Suv kalkulyatori uslubida) */
      .fc-modal-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 22px;
        background: #fffaf5;
        border-bottom: 1px solid #eadcc5;
        position: sticky;
        top: 0;
        z-index: 20;
      }
      .fc-topbar-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .fc-topbar-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: linear-gradient(135deg, #16a34a, #15803d);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        box-shadow: 0 4px 12px rgba(22, 163, 74, 0.25);
      }
      .fc-topbar-kicker {
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        color: #16a34a;
        text-transform: uppercase;
      }
      .fc-topbar-title {
        font-size: 18px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
      }
      .fc-topbar-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .fc-close-pill {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        padding: 7px 14px;
        border-radius: 10px;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .fc-close-pill:hover { background: #f1f5f9; }
      .fc-close-x {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .fc-close-x:hover { background: #fee2e2; color: #b91c1c; border-color: #fecaca; }

      /* Hero fon qismi (2-rasmdagi agronom va o'g'it qoplari o'ngda, forma chapda) */
      .fc-hero-stage {
        position: relative;
        background-image:
          linear-gradient(90deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.93) 46%, rgba(255,255,255,0.35) 72%, rgba(255,255,255,0.05) 100%),
          url('images/fertilizer-hero.webp'),
          linear-gradient(135deg, #ecfdf5 0%, #dcfce7 100%);
        background-size: cover;
        background-position: right center;
        padding: 24px 26px;
      }
      @media (max-width: 960px) {
        .fc-hero-stage {
          background-image:
            linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.92) 100%),
            url('images/fertilizer-hero.webp');
        }
      }

      .fc-stage-grid {
        display: grid;
        grid-template-columns: 52% 48%;
        gap: 20px;
        align-items: start;
      }
      @media (max-width: 960px) {
        .fc-stage-grid { grid-template-columns: 1fr; }
      }

      .fc-badge-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #dcfce7;
        color: #15803d;
        border: 1px solid #86efac;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        margin-bottom: 8px;
      }
      .fc-main-heading {
        font-size: 28px;
        line-height: 1.15;
        font-weight: 900;
        color: #14532d;
        margin: 0 0 6px 0;
        letter-spacing: -0.02em;
      }
      .fc-main-desc {
        font-size: 13.5px;
        color: #334155;
        margin: 0 0 16px 0;
        max-width: 520px;
      }

      /* Chap tarafdagi shaffof oq forma kartochkasi */
      .fc-form-card {
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(10px);
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 18px;
        box-shadow: 0 12px 30px -8px rgba(15, 23, 42, 0.12);
      }
      .fc-f-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 11px;
        margin-bottom: 11px;
      }
      .fc-f-grid-3 {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 9px;
        margin-bottom: 14px;
      }
      @media (max-width: 600px) {
        .fc-f-grid-2, .fc-f-grid-3 { grid-template-columns: 1fr; }
      }
      .fc-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .fc-label {
        font-size: 11.5px;
        font-weight: 700;
        color: #1e293b;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .fc-label i { color: #16a34a; width: 14px; text-align: center; }

      .fc-input, .fc-select {
        width: 100%;
        padding: 9px 11px;
        border: 1.5px solid #cbd5e1;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        color: #0f172a;
        background: #ffffff;
        outline: none;
        box-sizing: border-box;
        transition: border-color 0.15s;
      }
      .fc-input:focus, .fc-select:focus {
        border-color: #16a34a;
        box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.14);
      }

      .fc-btn-row {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 10px;
      }
      .fc-btn-calc {
        background: linear-gradient(135deg, #16a34a 0%, #15803d 100%);
        color: #ffffff;
        border: none;
        border-radius: 11px;
        padding: 12px 16px;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 6px 16px rgba(22, 163, 74, 0.28);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .fc-btn-calc:hover { filter: brightness(1.05); }
      .fc-btn-clear {
        background: #ffffff;
        color: #334155;
        border: 1.5px solid #cbd5e1;
        border-radius: 11px;
        padding: 12px 14px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .fc-btn-clear:hover { background: #f8fafc; }

      /* O'ng tarafdagi natijalar kartochkasi (Hisoblash bosilganda ochiladi) */
      .fc-result-card {
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(12px);
        border: 1px solid #cbd5e1;
        border-radius: 18px;
        padding: 18px;
        box-shadow: 0 15px 35px -10px rgba(15, 23, 42, 0.18);
      }
      .fc-tabs {
        display: flex;
        gap: 6px;
        background: #f1f5f9;
        padding: 4px;
        border-radius: 11px;
        margin-bottom: 14px;
      }
      .fc-tab {
        flex: 1;
        padding: 8px 10px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #475569;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .fc-tab.active {
        background: #ffffff;
        color: #15803d;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
      }

      .fc-npk-cards {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin-bottom: 12px;
      }
      .fc-npk-item {
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid #e2e8f0;
      }
      .fc-npk-item.n { background: #eff6ff; border-top: 3px solid #2563eb; }
      .fc-npk-item.p { background: #fff7ed; border-top: 3px solid #ea580c; }
      .fc-npk-item.k { background: #f5f3ff; border-top: 3px solid #7c3aed; }
      .fc-npk-lbl { font-size: 11px; font-weight: 700; color: #475569; }
      .fc-npk-val { font-size: 17px; font-weight: 900; margin-top: 2px; }
      .fc-npk-sub { font-size: 11px; color: #64748b; font-weight: 600; }

      .fc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
        margin-bottom: 12px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        overflow: hidden;
      }
      .fc-table th {
        background: #f8fafc;
        color: #334155;
        font-weight: 700;
        text-align: left;
        padding: 8px 10px;
        border-bottom: 1px solid #e2e8f0;
      }
      .fc-table td {
        padding: 8px 10px;
        border-bottom: 1px solid #f1f5f9;
      }
      .fc-bag-tag {
        background: #dcfce7;
        color: #15803d;
        padding: 3px 8px;
        border-radius: 6px;
        font-weight: 800;
        font-size: 12px;
      }
      .fc-agro-note {
        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        color: #166534;
        padding: 9px 12px;
        border-radius: 10px;
        font-size: 12px;
        margin-bottom: 12px;
      }
      .fc-warn-note {
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #b91c1c;
        padding: 9px 12px;
        border-radius: 10px;
        font-size: 12px;
        margin-bottom: 10px;
      }
      .fc-actions {
        display: grid;
        grid-template-columns: 1.3fr 1fr;
        gap: 8px;
      }
      .fc-btn-cart {
        background: #FF6400;
        color: #ffffff;
        border: none;
        border-radius: 10px;
        padding: 11px 14px;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .fc-btn-tg {
        background: #0284c7;
        color: #ffffff;
        border: none;
        border-radius: 10px;
        padding: 11px 14px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }

      /* Pastki 4 ta ishonch belgisi */
      .fc-bottom-trust {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
        padding: 12px 24px;
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        font-size: 12.5px;
        font-weight: 700;
        color: #15803d;
      }
      @media (max-width: 768px) {
        .fc-bottom-trust { grid-template-columns: 1fr 1fr; }
      }
      .fc-trust-cell {
        display: flex;
        align-items: center;
        gap: 8px;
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

  function ensureModalContainer() {
    let modal = document.getElementById("fc-modal-backdrop");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "fc-modal-backdrop";
      modal.className = "fc-modal-backdrop";
      modal.innerHTML = `<div class="fc-modal-window" id="fc-modal-window"></div>`;
      document.body.appendChild(modal);

      modal.addEventListener("click", (e) => {
        if (e.target === modal) window.closeCalculatorSection();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("open")) {
          window.closeCalculatorSection();
        }
      });
    }
    return document.getElementById("fc-modal-window");
  }

  async function loadCalculatorData() {
    const win = ensureModalContainer();
    win.innerHTML = `<div style="padding:50px;text-align:center;font-weight:700;color:#15803d;">⏳ Agrokimyoviy baza yuklanmoqda (46 ta ekin)...</div>`;

    const sb = getSupabase();
    if (!sb) {
      win.innerHTML = `<div style="padding:30px;color:#b91c1c;">Supabase ulanishi topilmadi. Sahifani yangilang.</div>`;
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

      renderModalContent(win);
      bindEvents();
    } catch (err) {
      win.innerHTML = `<div style="padding:30px;color:#b91c1c;">Xatolik: ${err.message}</div>`;
    }
  }

  function renderModalContent(win) {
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

    // O'g'it turlarini qat'iy ajratib chiqarish (Azotli, Fosforli, Kaliyli)
    const nFerts = state.fertilizers.filter(f => f.category === "mineral_n" && f.n_pct > 0);
    const pFerts = state.fertilizers.filter(f => (f.category === "mineral_p" || (f.category === "complex" && f.p_pct >= 30)) && f.p_pct > 0);
    const kFerts = state.fertilizers.filter(f => (f.category === "mineral_k" || (f.category === "complex" && f.k_pct >= 30)) && f.k_pct > 0);

    const buildFertOpts = (list, defPrefix) =>
      list.map(f => `<option value="${f.id}" ${f.name_uz.startsWith(defPrefix) ? "selected" : ""}>${f.name_uz} (${f.n_pct}-${f.p_pct}-${f.k_pct})</option>`).join("");

    win.innerHTML = `
      <!-- YUQORI SARLAVHA PANELI (Suv kalkulyatori uslubida) -->
      <div class="fc-modal-topbar">
        <div class="fc-topbar-left">
          <div class="fc-topbar-icon"><i class="fa-solid fa-flask"></i></div>
          <div>
            <div class="fc-topbar-kicker">BOG‘BON AGROMARKET • ILMIY ZONAL NORMATIV</div>
            <h2 class="fc-topbar-title">Ilmiy Agrokimyoviy O‘g‘it Kalkulyatori</h2>
          </div>
        </div>
        <div class="fc-topbar-actions">
          <button type="button" class="fc-close-pill" onclick="closeCalculatorSection()">
            <i class="fa-solid fa-house"></i> Bosh menyu
          </button>
          <button type="button" class="fc-close-x" onclick="closeCalculatorSection()" title="Yopish">✕</button>
        </div>
      </div>

      <!-- ASOSIY HERO FON VA FORMA -->
      <div class="fc-hero-stage">
        <div class="fc-stage-grid">
          <!-- CHAP TARAF: PARAMETRLAR FORMASI -->
          <div>
            <div class="fc-badge-chip"><i class="fa-solid fa-seedling"></i> Dala va Ekin Parametrlari • ${state.crops.length} ta ekin</div>
            <h3 class="fc-main-heading">Ilmiy AgroKimyoviy O‘g‘it Kalkulyatori</h3>
            <p class="fc-main-desc">Ekin turini tanlang, maydon va o‘g‘it markalarini ko‘rsating — O‘zbekiston zonal me'yorlariga asoslangan aniq NPK va qop sonini hisoblab oling.</p>

            <div class="fc-form-card">
              <div class="fc-f-grid-2">
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-wheat-awn"></i> Ekin turini tanlang</label>
                  <select id="fc-crop" class="fc-select">${cropOpts}</select>
                </div>
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-ruler-combined"></i> Maydon o‘lchami</label>
                  <div style="display:flex;gap:6px;">
                    <input type="number" id="fc-area" class="fc-input" value="1" min="0.01" step="0.1">
                    <select id="fc-area-unit" class="fc-select" style="width:100px;">
                      <option value="ha" selected>Gektar</option>
                      <option value="sotix">Sotix</option>
                    </select>
                  </div>
                </div>
              </div>

              <div class="fc-f-grid-3">
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-mound"></i> Tuproq tipi</label>
                  <select id="fc-soil" class="fc-select">${factorOpts("soil_type", "typical_serozem")}</select>
                </div>
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-faucet-drip"></i> Sug‘orish usuli</label>
                  <select id="fc-irrigation" class="fc-select">${factorOpts("irrigation", "furrow")}</select>
                </div>
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-rotate-left"></i> O‘tmishdosh ekin</label>
                  <select id="fc-predecessor" class="fc-select">${factorOpts("predecessor", "cotton_grain")}</select>
                </div>
              </div>

              <!-- ANIQ AJRATILGAN 3 TA O'G'IT TURI -->
              <div class="fc-f-grid-3">
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-atom" style="color:#2563eb;"></i> Azotli o‘g‘it</label>
                  <select id="fc-n-fert" class="fc-select">${buildFertOpts(nFerts, "Karbamid")}</select>
                </div>
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-fire-flame-simple" style="color:#ea580c;"></i> Fosforli o‘g‘it</label>
                  <select id="fc-p-fert" class="fc-select">${buildFertOpts(pFerts, "Ammofos")}</select>
                </div>
                <div class="fc-field">
                  <label class="fc-label"><i class="fa-solid fa-gem" style="color:#7c3aed;"></i> Kaliyli o‘g‘it</label>
                  <select id="fc-k-fert" class="fc-select">${buildFertOpts(kFerts, "Kaliy sulfat")}</select>
                </div>
              </div>

              <div class="fc-btn-row">
                <button type="button" id="fc-submit-btn" class="fc-btn-calc">
                  <i class="fa-solid fa-calculator"></i> Hisoblash
                </button>
                <button type="button" id="fc-reset-btn" class="fc-btn-clear">
                  <i class="fa-solid fa-arrows-rotate"></i> Tozalash
                </button>
              </div>
            </div>
          </div>

          <!-- O'NG TARAF: HISOBLASH BOSILGUNCHA AGRONOM RASMI OCHIQ TURADI, BOSILGANDA NATIJA CHIQADI -->
          <div id="fc-right-result-slot" style="display:none;">
            <div class="fc-result-card">
              <div class="fc-tabs">
                <button type="button" class="fc-tab active" data-tab="smeta">📦 Xarid smetasi</button>
                <button type="button" class="fc-tab" data-tab="schedule">📅 Qo‘llash muddatlari</button>
                <button type="button" class="fc-tab" data-tab="diagnosis">🍃 Barg tashxisi</button>
              </div>
              <div id="fc-tab-content"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- PASTKI ISHONCH PANELI -->
      <div class="fc-bottom-trust">
        <div class="fc-trust-cell"><i class="fa-solid fa-circle-check"></i> Aniq zonal hisob-kitob</div>
        <div class="fc-trust-cell"><i class="fa-solid fa-seedling"></i> Hosildorlikni oshirish</div>
        <div class="fc-trust-cell"><i class="fa-solid fa-shield-halved"></i> Sifatli mahsulotlar</div>
        <div class="fc-trust-cell"><i class="fa-solid fa-handshake"></i> Bog‘bon ishonchi</div>
      </div>
    `;
  }

  function bindEvents() {
    document.getElementById("fc-submit-btn")?.addEventListener("click", runCalculation);
    document.getElementById("fc-reset-btn")?.addEventListener("click", () => {
      document.getElementById("fc-area").value = "1";
      state.lastResult = null;
      const slot = document.getElementById("fc-right-result-slot");
      if (slot) slot.style.display = "none";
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
    const rawArea = parseFloat(document.getElementById("fc-area").value);

    if (!rawArea || rawArea <= 0) {
      alert("Iltimos, maydon o‘lchamini to‘g‘ri kiriting!");
      return;
    }

    const areaHa = document.getElementById("fc-area-unit").value === "sotix" ? rawArea * 0.01 : rawArea;

    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Hisoblanmoqda...`;

    try {
      const { data, error } = await sb.rpc("calculate_fertilizer_plan", {
        p_crop_id: document.getElementById("fc-crop").value,
        p_area_ha: areaHa,
        p_soil_type_code: document.getElementById("fc-soil").value,
        p_predecessor_code: document.getElementById("fc-predecessor").value,
        p_irrigation_code: document.getElementById("fc-irrigation").value,
        p_n_fert_id: document.getElementById("fc-n-fert").value,
        p_p_fert_id: document.getElementById("fc-p-fert").value,
        p_k_fert_id: document.getElementById("fc-k-fert").value
      });

      if (error) throw error;
      state.lastResult = data;

      const slot = document.getElementById("fc-right-result-slot");
      if (slot) slot.style.display = "block";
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
    if (!box || !state.lastResult) return;

    if (state.activeTab === "diagnosis") {
      box.innerHTML = `
        <div style="max-height:360px;overflow-y:auto;">
          <table class="fc-table">
            <thead><tr><th>Element</th><th>Bargdagi belgilar</th><th>Me'yor</th><th>Tavsiya</th></tr></thead>
            <tbody>
              ${state.deficiencies.map(d => `
                <tr>
                  <td><b>${d.element_name_uz} (${d.element_symbol})</b></td>
                  <td>${d.visual_symptoms_uz}</td>
                  <td>${d.leaf_optimal_pct || "-"}</td>
                  <td style="color:#15803d;font-weight:600;">${d.remedy_uz}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    const res = state.lastResult;
    const pureHa = res.pure_nutrients_kg_ha;
    const pureTot = res.pure_nutrients_total_kg || {
      N: Math.round(pureHa.N * res.area_ha * 10) / 10,
      P2O5: Math.round(pureHa.P2O5 * res.area_ha * 10) / 10,
      K2O: Math.round(pureHa.K2O * res.area_ha * 10) / 10
    };

    if (state.activeTab === "schedule") {
      box.innerHTML = `
        ${res.special_agrotech ? `<div class="fc-agro-note"><b>💡 Agrotexnik tavsiya:</b> ${res.special_agrotech}</div>` : ""}
        <div style="max-height:340px;overflow-y:auto;">
          <table class="fc-table">
            <thead><tr><th>Bosqich</th><th>Usul</th><th>N (kg/ga)</th><th>P₂O₅</th><th>K₂O</th></tr></thead>
            <tbody>
              ${(res.application_schedule || []).map(st => `
                <tr>
                  <td><b>${st.stage_name}</b><br><span style="font-size:11px;color:#64748b;">${st.notes || ""}</span></td>
                  <td>${st.method}</td>
                  <td style="color:#2563eb;font-weight:800;">${st.pure_n_kg_ha}</td>
                  <td style="color:#ea580c;font-weight:800;">${st.pure_p_kg_ha}</td>
                  <td style="color:#7c3aed;font-weight:800;">${st.pure_k_kg_ha}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    // XARID SMETASI TAB (Sof oziqa modda kg/ga & jami kg + Fizik o'g'itlar kg & qop)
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
      <div style="font-size:11.5px;font-weight:800;color:#475569;margin-bottom:6px;text-transform:uppercase;">1. Sof ta'sir etuvchi oziqa moddalar (${res.crop_name} — ${res.area_ha} ga)</div>
      <div class="fc-npk-cards">
        <div class="fc-npk-item n">
          <div class="fc-npk-lbl">Sof Azot (N)</div>
          <div class="fc-npk-val" style="color:#2563eb;">${pureHa.N} kg/ga</div>
          <div class="fc-npk-sub">Jami: ${pureTot.N} kg</div>
        </div>
        <div class="fc-npk-item p">
          <div class="fc-npk-lbl">Sof Fosfor (P₂O₅)</div>
          <div class="fc-npk-val" style="color:#ea580c;">${pureHa.P2O5} kg/ga</div>
          <div class="fc-npk-sub">Jami: ${pureTot.P2O5} kg</div>
        </div>
        <div class="fc-npk-item k">
          <div class="fc-npk-lbl">Sof Kaliy (K₂O)</div>
          <div class="fc-npk-val" style="color:#7c3aed;">${pureHa.K2O} kg/ga</div>
          <div class="fc-npk-sub">Jami: ${pureTot.K2O} kg</div>
        </div>
      </div>

      ${chlorineWarning ? `<div class="fc-warn-note">⚠️ <b>Diqqat (Xlorofob ekin):</b> ${res.crop_name} uchun <b>Kaliy xlorid</b> tavsiya etilmaydi. <b>Kaliy sulfat</b> tanlang!</div>` : ""}

      <div style="font-size:11.5px;font-weight:800;color:#475569;margin-bottom:6px;text-transform:uppercase;">2. Fizik o‘g‘it massasi (Tovar og‘irligi va qoplar)</div>
      <table class="fc-table">
        <thead><tr><th>O‘g‘it markasi</th><th>1 ga</th><th>Jami (${res.area_ha} ga)</th><th>Qop</th><th>Summa</th></tr></thead>
        <tbody>
          ${enrichedItems.map(f => `
            <tr>
              <td>
                <b>${f.name}</b>
                ${f.deducted_n_from_complex_kg_ha > 0 ? `<br><span style="font-size:10.5px;color:#15803d;">*Ammofosdan ${f.deducted_n_from_complex_kg_ha} kg/ga N chegirildi</span>` : ""}
              </td>
              <td>${f.kg_per_ha} kg</td>
              <td><b>${f.total_kg_for_area} kg</b></td>
              <td><span class="fc-bag-tag">${f.bags_needed} qop</span></td>
              <td style="font-weight:700;">${f.lineTotal > 0 ? f.lineTotal.toLocaleString("uz-UZ") + " so'm" : "<span style='color:#64748b;font-size:11px;'>Kelishilgan</span>"}</td>
            </tr>`).join("")}
        </tbody>
      </table>

      ${grandTotalUzs > 0 ? `<div style="text-align:right;font-weight:800;font-size:14px;margin-bottom:10px;color:#0f172a;">Taxminiy jami: <span style="color:#16a34a;">${grandTotalUzs.toLocaleString("uz-UZ")} so'm</span></div>` : ""}
      ${res.special_agrotech ? `<div class="fc-agro-note"><b>Agronom eslatmasi:</b> ${res.special_agrotech}</div>` : ""}

      <div class="fc-actions">
        <button type="button" id="fc-add-cart-btn" class="fc-btn-cart"><i class="fa-solid fa-cart-plus"></i> Savatchaga qo‘shish</button>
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
        for (let i = 0; i < item.bags_needed; i++) window.addToCart(prod.id);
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
            image: prod?.image_url || "images/fertilizer-hero.webp"
          });
        }
        localStorage.setItem(key, JSON.stringify(cart));
        addedCount++;
      }
    });

    if (typeof window.updateCartUI === "function") window.updateCartUI();
    if (typeof window.renderCart === "function") window.renderCart();
    alert(`✅ ${addedCount} xil o‘g‘it savatchaga qo‘shildi!`);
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
          pureNPK: r.pure_nutrients_kg_ha,
          items: itemsList,
          totalAmount: state.grandTotalUzs || 0
        })
      });
      if (!resp.ok) throw new Error("Server xatosi");
      alert("✅ Smeta Bog‘bon Agromarket agronomiga yuborildi!");
    } catch (e) {
      alert("Telegramga yuborishda xatolik: " + e.message);
    }
  }

  // Modal oynani ochish va yopish (Suv kalkulyatori kabi qalqib chiqadi)
  window.openCalculatorSection = function () {
    injectModalAndHeroStyles();
    ensureModalContainer();
    const modal = document.getElementById("fc-modal-backdrop");
    if (modal) {
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    if (!state.isLoaded) {
      loadCalculatorData();
    }
  };

  window.closeCalculatorSection = function () {
    const modal = document.getElementById("fc-modal-backdrop");
    if (modal) {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    }
  };
})();
