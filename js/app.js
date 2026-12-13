// =========================================================================
// AI AGRONOM MARKAZI (AI Agronom + Suv Kalkulyatori + O'g'it Kalkulyatori)
// =========================================================================
window.openAgroAssistantHub = function () {
    let modal = document.getElementById('agroAssistantHubModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'agroAssistantHubModal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:9996;background:rgba(15,23,42,0.68);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:14px;overflow-y:auto;';
        modal.onclick = function (e) {
            if (e.target === modal) window.closeAgroAssistantHub();
        };
        document.body.appendChild(modal);
    }

    if (!document.getElementById('bogbonAiHubStyles')) {
        const st = document.createElement('style');
        st.id = 'bogbonAiHubStyles';
        st.textContent = `
            #bogbonAiHubCard {
                font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
                background: #FFFFFF;
                border-radius: 28px;
                width: 100%;
                max-width: 980px;
                overflow: hidden;
                box-shadow: 0 28px 70px rgba(15, 23, 42, 0.35);
                border: 1px solid #E2E8F0;
                animation: bahPopIn 0.22s ease-out;
            }
            @keyframes bahPopIn {
                from { opacity: 0; transform: scale(0.96) translateY(8px); }
                to { opacity: 1; transform: scale(1) translateY(0); }
            }
            .bah-body-grid {
                display: grid;
                grid-template-columns: 275px 1fr;
                gap: 18px;
                padding: 18px 22px 22px;
                background: #F8FAFC;
            }
            .bah-cards-3 {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 14px;
            }
            @media (max-width: 880px) {
                .bah-body-grid { grid-template-columns: 1fr; }
                .bah-left-banner { min-height: 230px !important; }
            }
            @media (max-width: 680px) {
                .bah-cards-3 { grid-template-columns: 1fr; }
            }
            .bah-tool-card {
                position: relative;
                background: #FFFFFF;
                border: 1.5px solid #E2E8F0;
                border-radius: 22px;
                padding: 18px 14px 14px;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                justify-content: space-between;
                transition: all 0.2s ease;
                cursor: pointer;
            }
            .bah-tool-card:hover {
                transform: translateY(-3px);
                box-shadow: 0 12px 26px rgba(15, 23, 42, 0.08);
            }
            .bah-tool-card.featured {
                border: 2px solid #22C55E;
                background: linear-gradient(180deg, #FFFDF7 0%, #FFFFFF 45%);
            }
            .bah-popular-pill {
                position: absolute;
                top: -12px;
                left: 50%;
                transform: translateX(-50%);
                background: #16A34A;
                color: #FFFFFF;
                font-size: 10.5px;
                font-weight: 800;
                padding: 3px 12px;
                border-radius: 999px;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                white-space: nowrap;
                box-shadow: 0 4px 10px rgba(22, 163, 74, 0.28);
            }
            .bah-thumb-wrap {
                position: relative;
                width: 100%;
                height: 112px;
                border-radius: 14px;
                overflow: hidden;
                margin: 12px 0 14px;
                border: 1px solid #E2E8F0;
                background: #F1F5F9;
            }
            .bah-thumb-wrap img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
            }
            .bah-action-btn {
                width: 100%;
                padding: 10px 14px;
                border-radius: 999px;
                border: none;
                color: #FFFFFF;
                font-size: 12.5px;
                font-weight: 800;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                cursor: pointer;
                transition: all 0.2s;
            }
            .bah-action-btn.green {
                background: linear-gradient(135deg, #22C55E 0%, #15803D 100%);
                box-shadow: 0 4px 12px rgba(22, 163, 74, 0.28);
            }
            .bah-action-btn.green:hover { filter: brightness(1.06); }
            .bah-action-btn.blue {
                background: linear-gradient(135deg, #0EA5E9 0%, #0369A1 100%);
                box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25);
            }
            .bah-action-btn.blue:hover { filter: brightness(1.06); }
        `;
        document.head.appendChild(st);
    }

    modal.innerHTML = `
        <div id="bogbonAiHubCard">
            <!-- TOP HEADER BAR -->
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px;background:#FFFFFF;border-bottom:1px solid #E2E8F0;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:9px;padding-right:16px;border-right:1.5px solid #E2E8F0;">
                        <span style="width:36px;height:36px;border-radius:11px;background:#ECFDF5;color:#16A34A;display:flex;align-items:center;justify-content:center;font-size:18px;">
                            <i class="fa-solid fa-leaf"></i>
                        </span>
                        <div style="line-height:1.1;">
                            <div style="font-size:15px;font-weight:900;color:#15803D;letter-spacing:0.3px;">BOG‘BON</div>
                            <div style="font-size:11px;font-weight:700;color:#475569;">Agromarket</div>
                        </div>
                    </div>

                    <div style="display:flex;align-items:center;gap:12px;">
                        <span style="width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#F97316,#EA580C);color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:19px;box-shadow:0 4px 12px rgba(249,115,22,0.3);">
                            <i class="fa-solid fa-robot"></i>
                        </span>
                        <div>
                            <h3 style="margin:0;font-size:18px;font-weight:900;color:#0F172A;line-height:1.2;">AI Agronom Markazi</h3>
                            <div style="font-size:11.5px;font-weight:600;color:#64748B;margin-top:2px;">
                                Jonli maslahat chati &bull; Kasallik diagnostikasi &bull; O‘g‘itlash va sug‘orish dasturi
                            </div>
                        </div>
                    </div>
                </div>

                <button type="button" onclick="window.closeAgroAssistantHub()" style="width:36px;height:36px;border-radius:50%;border:1px solid #E2E8F0;background:#F8FAFC;color:#334155;font-size:15px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;">
                    ✕
                </button>
            </div>

            <!-- MAIN CONTENT GRID -->
            <div class="bah-body-grid">
                <!-- CHAP USTUN -->
                <div class="bah-left-banner" style="position:relative;border-radius:22px;overflow:hidden;min-height:390px;padding:22px 18px 16px;display:flex;flex-direction:column;justify-content:space-between;background-image:url('/images/calendar%20home.png');background-size:cover;background-position:center bottom;border:1px solid #BBF7D0;">
                    <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(240,249,255,0.95) 0%, rgba(240,253,244,0.82) 44%, rgba(15,23,42,0.12) 100%);"></div>

                    <div style="position:relative;z-index:2;">
                        <h4 style="margin:0 0 8px;font-size:21px;font-weight:900;color:#14532D;line-height:1.2;">
                            Fermerning<br>aqlli yordamchisi
                        </h4>
                        <p style="margin:0 0 12px;font-size:12.5px;font-weight:600;color:#334155;line-height:1.45;">
                            Ekinlaringiz uchun eng yaxshi yechimlarni bir joyda oling!
                        </p>
                        <div style="width:34px;height:3.5px;border-radius:99px;background:#16A34A;"></div>
                    </div>

                    <div style="position:relative;z-index:2;background:rgba(255,255,255,0.94);backdrop-filter:blur(6px);border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 6px 18px rgba(15,23,42,0.12);border:1px solid #DCFCE7;">
                        <span style="width:30px;height:30px;border-radius:10px;background:#16A34A;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">
                            <i class="fa-solid fa-check"></i>
                        </span>
                        <span style="font-size:11px;font-weight:800;color:#1E293B;line-height:1.3;">
                            Tajriba, bilim va zamonaviy texnologiyalar birlashtirilgan
                        </span>
                    </div>
                </div>

                <!-- O'NG USTUN: 3 TA KARTA -->
                <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                    <div class="bah-cards-3" style="padding-top:6px;">
                        <!-- 1. AI AGRONOM -->
                        <div class="bah-tool-card featured" onclick="window.launchHubTool('scanner')">
                            <span class="bah-popular-pill">
                                <i class="fa-solid fa-star" style="color:#FDE047;font-size:9px;"></i>
                                Eng mashhur
                            </span>
                            <div style="width:100%;display:flex;flex-direction:column;align-items:center;">
                                <span style="width:46px;height:46px;border-radius:14px;background:#FFEDD5;color:#EA580C;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:10px;">
                                    <i class="fa-solid fa-robot"></i>
                                </span>
                                <div style="font-size:16px;font-weight:900;color:#0F172A;margin-bottom:6px;">AI Agronom</div>
                                <p style="margin:0;font-size:11.5px;color:#475569;line-height:1.4;min-height:48px;">
                                    O‘simlik kasalliklarini rasm orqali aniqlash va jonli agronom maslahat chati.
                                </p>
                                <div class="bah-thumb-wrap">
                                    <img src="/images/ai%20agranom.png" onerror="this.onerror=null;this.src='images/ai%20agranom.png';" alt="AI Agronom">
                                </div>
                            </div>
                            <button type="button" class="bah-action-btn green">
                                <i class="fa-solid fa-comment-dots"></i>
                                <span>Boshlash &rarr;</span>
                            </button>
                        </div>

                        <!-- 2. SUV KALKULYATORI -->
                        <div class="bah-tool-card" onclick="window.launchHubTool('water')">
                            <div style="width:100%;display:flex;flex-direction:column;align-items:center;">
                                <span style="width:46px;height:46px;border-radius:14px;background:#E0F2FE;color:#0284C7;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:10px;">
                                    <i class="fa-solid fa-droplet"></i>
                                </span>
                                <div style="font-size:16px;font-weight:900;color:#0F172A;margin-bottom:6px;">Suv kalkulyatori</div>
                                <p style="margin:0;font-size:11.5px;color:#475569;line-height:1.4;min-height:48px;">
                                    Tomchilatib, yomg‘irlatib sug‘orish va hovuz smetasini hisoblash.
                                </p>
                                <div class="bah-thumb-wrap">
                                    <img src="/images/tomchilatib%20sugorish%20home.png" onerror="this.onerror=null;this.src='images/tomchilatib%20sugorish%20home.png';" alt="Suv kalkulyatori">
                                </div>
                            </div>
                            <button type="button" class="bah-action-btn blue">
                                <i class="fa-solid fa-calculator"></i>
                                <span>Hisoblash &rarr;</span>
                            </button>
                        </div>

                        <!-- 3. O'G'IT KALKULYATORI -->
                        <div class="bah-tool-card" onclick="window.launchHubTool('fertilizer')">
                            <div style="width:100%;display:flex;flex-direction:column;align-items:center;">
                                <span style="width:46px;height:46px;border-radius:14px;background:#DCFCE7;color:#16A34A;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:10px;">
                                    <i class="fa-solid fa-flask"></i>
                                </span>
                                <div style="font-size:16px;font-weight:900;color:#0F172A;margin-bottom:6px;">O‘g‘it kalkulyatori</div>
                                <p style="margin:0;font-size:11.5px;color:#475569;line-height:1.4;min-height:48px;">
                                    46 ta ekin uchun sof NPK me’yor va fizik qop sonini aniqlash.
                                </p>
                                <div class="bah-thumb-wrap">
                                    <img src="/images/mineral-ugitlar.jpg" onerror="this.onerror=null;this.src='images/mineral-ugitlar.jpg';" alt="O'g'it kalkulyatori">
                                </div>
                            </div>
                            <button type="button" class="bah-action-btn green">
                                <i class="fa-solid fa-calculator"></i>
                                <span>Hisoblash &rarr;</span>
                            </button>
                        </div>
                    </div>

                    <!-- PASTKI AFZALLIKLAR PANELI -->
                    <div style="position:relative;overflow:hidden;background:linear-gradient(90deg, #FFFFFF 0%, #F0FDF4 65%, #DCFCE7 100%);border:1px solid #BBF7D0;border-radius:18px;padding:12px 16px;display:flex;align-items:center;gap:12px;">
                        <span style="width:38px;height:38px;border-radius:12px;background:#FEF9C3;color:#EAB308;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;border:1px solid #FDE047;">
                            <i class="fa-solid fa-lightbulb"></i>
                        </span>
                        <div style="position:relative;z-index:2;">
                            <div style="font-size:13px;font-weight:900;color:#0F172A;margin-bottom:4px;">Nega AI Agronom Markazi?</div>
                            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:11.5px;font-weight:700;color:#334155;">
                                <span style="display:inline-flex;align-items:center;gap:5px;">
                                    <i class="fa-regular fa-circle-check" style="color:#16A34A;"></i> Tez va aniq maslahat
                                </span>
                                <span style="display:inline-flex;align-items:center;gap:5px;">
                                    <i class="fa-regular fa-circle-check" style="color:#16A34A;"></i> Amaliy tavsiyalar
                                </span>
                                <span style="display:inline-flex;align-items:center;gap:5px;">
                                    <i class="fa-regular fa-circle-check" style="color:#16A34A;"></i> Fermerlar uchun qulay
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
};

window.closeAgroAssistantHub = function () {
    const modal = document.getElementById('agroAssistantHubModal');
    if (modal) modal.style.display = 'none';
    document.body.style.overflow = '';
};

window.returnToAgroHub = function () {
    // 1. O'g'it kalkulyatorini yopish
    if (typeof window.closeCalculatorSection === 'function') window.closeCalculatorSection();
    const fcModal = document.getElementById('fc-modal-backdrop');
    if (fcModal) {
        fcModal.classList.remove('open');
        fcModal.style.display = 'none';
    }

    // 2. Suv kalkulyatorini yopish
    if (typeof window.closeCalcModal === 'function') window.closeCalcModal();
    if (typeof window.closeIrrigationHubModal === 'function') window.closeIrrigationHubModal();

    // 3. AI Agronom skanerini yopish
    if (typeof window.closeScannerModal === 'function') window.closeScannerModal();
    const scanModal = document.getElementById('scannerModal') || document.getElementById('aiScannerModal');
    if (scanModal) {
        scanModal.classList.add('hidden');
        scanModal.style.display = 'none';
    }

    // 4. AI Agronom Markazi oynasini qayta ochish
    window.openAgroAssistantHub();
};

window.injectHubBackButton = function (modalEl) {
    if (!modalEl || modalEl.querySelector('.bah-back-to-hub-btn')) return;

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'bah-back-to-hub-btn';
    backBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> <span>Markazga qaytish</span>';
    backBtn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:10px;border:1px solid #BBF7D0;background:#ECFDF5;color:#15803D;font-size:12.5px;font-weight:800;cursor:pointer;margin-right:8px;transition:all 0.15s;white-space:nowrap;z-index:40;';
    backBtn.onmouseover = () => { backBtn.style.background = '#DCFCE7'; };
    backBtn.onmouseout = () => { backBtn.style.background = '#ECFDF5'; };
    backBtn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.returnToAgroHub();
    };

    const closeBtn = modalEl.querySelector('button[onclick*="close"], button[onclick*="Close"], .fc-close-x, .fc-close-pill');
    if (closeBtn && closeBtn.parentElement) {
        closeBtn.parentElement.insertBefore(backBtn, closeBtn);
    } else {
        const card = modalEl.firstElementChild || modalEl;
        card.style.position = 'relative';
        backBtn.style.margin = '10px 0 6px 14px';
        card.insertBefore(backBtn, card.firstChild);
    }
};

window.launchHubTool = function (toolType) {
    window.closeAgroAssistantHub();

    if (toolType === 'scanner') {
        // AI Agronom skaner modulini ochish (aloqa oynasi emas)
        if (typeof window.openScannerModal === 'function') {
            window.openScannerModal();
        }
        setTimeout(() => {
            const scanModal = document.getElementById('scannerModal')
                || document.getElementById('aiScannerModal')
                || Array.from(document.querySelectorAll('[id*="scanner" i]')).find(el => !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none');
            window.injectHubBackButton(scanModal);
        }, 120);
    } 
    else if (toolType === 'water') {
        // Suv kalkulyatori modulini ochish
        if (typeof window.openCalcModal === 'function') {
            window.openCalcModal('menu');
        }
        setTimeout(() => {
            const waterModal = document.getElementById('calcModal');
            window.injectHubBackButton(waterModal);
        }, 120);
    } 
    else if (toolType === 'fertilizer') {
        // O'g'it kalkulyatori modulini ochish
        if (typeof window.openCalculatorSection === 'function') {
            window.openCalculatorSection();
        }
        setTimeout(() => {
            const fcModal = document.getElementById('fc-modal-backdrop');
            if (fcModal) {
                fcModal.classList.add('open');
                fcModal.style.display = 'flex';
                document.body.style.overflow = 'hidden';
                window.injectHubBackButton(fcModal);
            }
        }, 120);
    }
};
