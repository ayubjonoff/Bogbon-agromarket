// Bog'bon Agromarket — Doimiy Sessiya, SMS Registratsiya + Parol, Kabinetga Qaytish Tugmasi (js/user-cabinet.js)
(function () {
    const SESSION_KEY = 'bogbon_user_session_v2';
    const ACCOUNTS_KEY = 'bogbon_local_accounts_v2';
    const FAVORITES_KEY = 'bogbon_user_favorites_v1';
    const FALLBACK_IMG = '/images/hero-4.webp';

    let currentUser = null;
    let activeTab = 'overview'; // 'overview' | 'orders' | 'favorites' | 'payments' | 'settings'
    let authMode = 'login'; // 'login' | 'register'
    let sentSmsCode = '';
    let isSmsVerified = false;
    let userOrders = [];
    let isLoadingOrders = false;
    let openedFromCabinet = false;

    function getSupabase() {
        return window.supabaseClient || window._supabase || window.sb || null;
    }

    function escapeHTML(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function isEmail(val) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val || '').trim());
    }

    function normalizePhone(raw) {
        const digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('998') && digits.length >= 12) return '+' + digits.slice(0, 12);
        if (digits.length === 9) return '+998' + digits;
        return '+' + digits;
    }

    function normalizeLoginId(raw) {
        const trimmed = String(raw || '').trim();
        if (!trimmed) return '';
        if (isEmail(trimmed)) return trimmed.toLowerCase();
        return normalizePhone(trimmed);
    }

    function simpleHash(password) {
        let h = 2166136261;
        const s = String(password || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return 'h_' + (h >>> 0).toString(16);
    }

    function getLocalAccounts() {
        try {
            const raw = localStorage.getItem(ACCOUNTS_KEY);
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function saveLocalAccount(acc) {
        try {
            const list = getLocalAccounts();
            const idx = list.findIndex(item =>
                (acc.phone && item.phone === acc.phone) ||
                (acc.email && item.email && item.email.toLowerCase() === acc.email.toLowerCase())
            );
            if (idx >= 0) list[idx] = { ...list[idx], ...acc };
            else list.push(acc);
            localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
        } catch (e) {}
    }

    function loadSession() {
        try {
            let saved = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && (parsed.phone || parsed.email) && parsed.full_name) {
                    currentUser = parsed;
                    return;
                }
            }
        } catch (e) {}
        currentUser = null;
    }

    function saveSession(user) {
        currentUser = user;
        try {
            if (user) {
                const str = JSON.stringify(user);
                localStorage.setItem(SESSION_KEY, str);
                sessionStorage.setItem(SESSION_KEY, str);
                saveLocalAccount(user);
                if (Array.isArray(user.favorites)) {
                    localStorage.setItem(FAVORITES_KEY, JSON.stringify(user.favorites));
                }
            } else {
                localStorage.removeItem(SESSION_KEY);
                sessionStorage.removeItem(SESSION_KEY);
            }
        } catch (e) {}
        syncHeaderProfileUI();
    }

    function compressAvatarImage(file) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type.startsWith('image/')) {
                reject(new Error('Faqat rasm faylini tanlang'));
                return;
            }
            const reader = new FileReader();
            reader.onload = function (ev) {
                const img = new Image();
                img.onload = function () {
                    const size = 220;
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');

                    const minSide = Math.min(img.width, img.height);
                    const sx = (img.width - minSide) / 2;
                    const sy = (img.height - minSide) / 2;

                    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                };
                img.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi'));
                img.src = ev.target.result;
            };
            reader.onerror = () => reject(new Error('Faylni yuklashda xatolik'));
            reader.readAsDataURL(file);
        });
    }

    window.triggerAvatarFilePicker = function () {
        let picker = document.getElementById('bogbonAvatarFileInput');
        if (!picker) {
            picker = document.createElement('input');
            picker.type = 'file';
            picker.id = 'bogbonAvatarFileInput';
            picker.accept = 'image/*';
            picker.style.display = 'none';
            picker.addEventListener('change', async function () {
                const file = this.files && this.files[0];
                if (!file || !currentUser) return;
                try {
                    const dataUrl = await compressAvatarImage(file);
                    currentUser.avatar_url = dataUrl;
                    saveSession(currentUser);

                    const sb = getSupabase();
                    if (sb) {
                        if (currentUser.phone) {
                            await sb.from('user_accounts')
                                .update({ avatar_url: dataUrl, updated_at: new Date().toISOString() })
                                .eq('phone', currentUser.phone);
                        } else if (currentUser.email) {
                            await sb.from('user_accounts')
                                .update({ avatar_url: dataUrl, updated_at: new Date().toISOString() })
                                .eq('email', currentUser.email);
                        }
                    }

                    if (typeof window.showToast === 'function') {
                        window.showToast('Profil rasmi yangilandi');
                    }
                    if (isCabinetModalOpen()) renderCabinetModalBody();
                } catch (err) {
                    if (typeof window.showToast === 'function') {
                        window.showToast(err.message || 'Rasm yuklashda xato');
                    }
                }
                this.value = '';
            });
            document.body.appendChild(picker);
        }
        picker.click();
    };

    window.removeBogbonAvatar = async function () {
        if (!currentUser) return;
        currentUser.avatar_url = null;
        saveSession(currentUser);

        const sb = getSupabase();
        if (sb) {
            try {
                if (currentUser.phone) {
                    await sb.from('user_accounts')
                        .update({ avatar_url: null, updated_at: new Date().toISOString() })
                        .eq('phone', currentUser.phone);
                } else if (currentUser.email) {
                    await sb.from('user_accounts')
                        .update({ avatar_url: null, updated_at: new Date().toISOString() })
                        .eq('email', currentUser.email);
                }
            } catch (e) {}
        }

        if (typeof window.showToast === 'function') {
            window.showToast('Profil rasmi olib tashlandi');
        }
        if (isCabinetModalOpen()) renderCabinetModalBody();
    };

    function renderAvatarHTML(user, sizeClasses, textSizeClass) {
        const initial = escapeHTML((user?.full_name || 'F').trim().charAt(0).toUpperCase());
        if (user && user.avatar_url) {
            return `<img src="${escapeHTML(user.avatar_url)}" alt="${escapeHTML(user.full_name || '')}" class="${sizeClasses} object-cover">`;
        }
        return `<div class="${sizeClasses} bg-gradient-to-br from-[#FF6400] to-[#FB923C] text-white ${textSizeClass} font-black flex items-center justify-center">${initial}</div>`;
    }

    function getFavoritesIds() {
        if (currentUser && Array.isArray(currentUser.favorites)) {
            return currentUser.favorites.map(String);
        }
        try {
            const raw = localStorage.getItem(FAVORITES_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr.map(String) : [];
        } catch (e) {
            return [];
        }
    }

    async function setFavoritesIds(ids) {
        const uniqueIds = [...new Set(ids.map(String))];
        try {
            localStorage.setItem(FAVORITES_KEY, JSON.stringify(uniqueIds));
        } catch (e) {}

        if (currentUser) {
            currentUser.favorites = uniqueIds;
            saveSession(currentUser);
            const sb = getSupabase();
            if (sb) {
                try {
                    if (currentUser.phone) {
                        await sb.from('user_accounts')
                            .update({ favorites: uniqueIds, updated_at: new Date().toISOString() })
                            .eq('phone', currentUser.phone);
                    } else if (currentUser.email) {
                        await sb.from('user_accounts')
                            .update({ favorites: uniqueIds, updated_at: new Date().toISOString() })
                            .eq('email', currentUser.email);
                    }
                } catch (err) {}
            }
        }
        syncAllHeartButtons();
    }

    window.toggleBogbonFavorite = async function (productId, productName) {
        if (!productId) return;
        const idStr = String(productId);
        const list = getFavoritesIds();
        const exists = list.includes(idStr);
        const next = exists ? list.filter(x => x !== idStr) : [...list, idStr];
        await setFavoritesIds(next);

        if (typeof window.showToast === 'function') {
            window.showToast(
                exists
                    ? `"${productName || 'Mahsulot'}" sevimlilardan olib tashlandi`
                    : `"${productName || 'Mahsulot'}" sevimlilarga saqlandi`
            );
        }
        if (isCabinetModalOpen()) {
            renderCabinetModalBody();
        }
    };

    function getAllCatalogItems() {
        const groups = [
            { key: 'fertilizers', label: 'Mineral o‘g‘itlar', list: window.FERTILIZERS_DATA || [] },
            { key: 'chem', label: 'Himoya vositalari', list: window.CHEMICALS_DATA || [] },
            { key: 'seeds', label: 'Elita urug‘lar', list: window.SEEDS_DATA || [] },
            { key: 'irrigation', label: 'Sug‘orish', list: window.IRRIGATION_DATA || [] },
            { key: 'flowers', label: 'Bog‘bon gullari', list: window.FLOWERS_DATA || [] },
            { key: 'agrogoods', label: 'Q/X tovarlari', list: window.AGROGOODS_DATA || [] }
        ];
        const all = [];
        groups.forEach(g => {
            g.list.forEach(item => all.push({ ...item, _catKey: g.key, _catLabel: g.label }));
        });
        return all;
    }

    async function fetchUserOrders() {
        if (!currentUser) {
            userOrders = [];
            return;
        }
        isLoadingOrders = true;
        const sb = getSupabase();
        const cleanDigits = (currentUser.phone || '').replace(/\D/g, '').slice(-9);
        const cleanEmail = (currentUser.email || '').trim().toLowerCase();

        try {
            if (sb) {
                const { data, error } = await sb
                    .from('orders')
                    .select('*')
                    .order('created_at', { ascending: false })
                    .limit(100);

                if (!error && Array.isArray(data)) {
                    userOrders = data.filter(ord => {
                        const p = String(ord.phone || ord.customer_phone || ord.client_phone || ord.user_phone || '').replace(/\D/g, '');
                        const em = String(ord.email || ord.customer_email || '').trim().toLowerCase();
                        const matchPhone = cleanDigits && p.endsWith(cleanDigits);
                        const matchEmail = cleanEmail && em && em === cleanEmail;
                        return Boolean(matchPhone || matchEmail);
                    });
                }
            }
        } catch (err) {
            console.warn('Buyurtmalarni yuklashda xato:', err);
        } finally {
            isLoadingOrders = false;
        }
    }

    window.repeatUserOrder = function (orderIdx) {
        const ord = userOrders[orderIdx];
        if (!ord) return;

        let items = ord.items || ord.products || ord.cart_items || [];
        if (typeof items === 'string') {
            try { items = JSON.parse(items); } catch (e) { items = []; }
        }

        if (!Array.isArray(items) || !items.length) {
            if (typeof window.showToast === 'function') {
                window.showToast('Ushbu buyurtma tarkibi topilmadi');
            }
            return;
        }

        items.forEach(it => {
            const qty = Number(it.qty || it.quantity || 1);
            for (let i = 0; i < qty; i++) {
                if (typeof window.addItemToCart === 'function' && it.id) {
                    window.addItemToCart(it.id, it.category || 'fertilizers');
                } else if (Array.isArray(window.cart)) {
                    const ex = window.cart.find(c => String(c.id) === String(it.id));
                    if (ex) ex.qty = (ex.qty || 1) + 1;
                    else window.cart.push({
                        id: it.id || Date.now(),
                        name: it.name || 'Mahsulot',
                        price: Number(it.price || it.priceNum || 0),
                        priceNum: Number(it.priceNum || it.price || 0),
                        qty: 1,
                        unit: it.unit || 'dona'
                    });
                }
            }
        });

        if (typeof window.saveCart === 'function') window.saveCart();
        if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
        if (typeof window.showToast === 'function') {
            window.showToast('Buyurtmadagi mahsulotlar savatga qayta qo‘shildi!');
        }
        window.closeUserCabinetModal();
        if (typeof window.openCartModal === 'function') {
            window.openCartModal();
        }
    };

    window.closeProfileDropdown = function () {
        const dd = document.getElementById('headerUserDropdown');
        if (dd) {
            dd.classList.add('hidden');
            dd.style.display = 'none';
        }
    };

    // Agro-Kalendar yoki AI Agronomdan yana Kabinetga qaytish tugmasi
    function showBackToCabinetFloatingBtn(sourceLabel) {
        if (!currentUser) return;
        removeBackToCabinetFloatingBtn();

        const btn = document.createElement('button');
        btn.id = 'bogbonBackToCabinetBtn';
        btn.type = 'button';
        btn.style.zIndex = '2147483647';
        btn.className = 'fixed bottom-5 left-5 px-4 py-2.5 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold shadow-xl flex items-center gap-2 transition cursor-pointer border border-white/20';
        btn.innerHTML = `<i class="fa-solid fa-arrow-left"></i> <span>Kabinetga qaytish (${escapeHTML(sourceLabel)})</span>`;
        btn.onclick = function () {
            removeBackToCabinetFloatingBtn();
            window.openUserCabinetModal('overview');
        };
        document.body.appendChild(btn);
    }

    function removeBackToCabinetFloatingBtn() {
        const existing = document.getElementById('bogbonBackToCabinetBtn');
        if (existing) existing.remove();
    }

    // Agro-Kalendarni ochish
    window.openUserAgroCalendar = function () {
        openedFromCabinet = Boolean(currentUser);
        window.closeUserCabinetModal();
        window.closeProfileDropdown();

        const fnCandidates = [
            'openAgroCalendarModal',
            'openAgroCalendar',
            'showAgroCalendar',
            'toggleAgroCalendar',
            'openCalendarModal',
            'switchToAgroCalendar'
        ];
        for (const fnName of fnCandidates) {
            if (typeof window[fnName] === 'function') {
                try {
                    window[fnName]();
                    if (openedFromCabinet) showBackToCabinetFloatingBtn('Agro-Kalendar');
                    return;
                } catch (e) {}
            }
        }

        const calBtn = Array.from(document.querySelectorAll('button, a, div[role="button"]')).find(el => {
            if (el.closest('#headerUserCabinetWrap, #userCabinetModal')) return false;
            const txt = (el.textContent || '').trim().toLowerCase();
            const oc = (el.getAttribute('onclick') || '').toLowerCase();
            const id = (el.id || '').toLowerCase();
            const title = ((el.getAttribute('title') || '') + ' ' + (el.getAttribute('aria-label') || '')).toLowerCase();
            return (
                txt.includes('agro-kalendar') ||
                txt.includes('agro kalendar') ||
                txt.includes('kalendar') ||
                txt.includes('dek') ||
                oc.includes('calendar') ||
                id.includes('calendar') ||
                title.includes('calendar') ||
                title.includes('kalendar')
            );
        });
        if (calBtn) {
            calBtn.click();
            if (openedFromCabinet) showBackToCabinetFloatingBtn('Agro-Kalendar');
            return;
        }

        const calPanel = Array.from(document.querySelectorAll('div, section, aside')).find(el => {
            if (el.id === 'headerUserCabinetWrap' || el.id === 'userCabinetModal') return false;
            const id = (el.id || '').toLowerCase();
            const cls = (el.className || '').toString().toLowerCase();
            return (
                id.includes('calendar') ||
                id.includes('agro-cal') ||
                id.includes('agrocal') ||
                (cls.includes('calendar') && (el.offsetParent === null || getComputedStyle(el).display === 'none' || el.classList.contains('hidden')))
            );
        });
        if (calPanel) {
            calPanel.classList.remove('hidden', 'invisible', 'opacity-0');
            calPanel.classList.add('is-visible', 'open', 'active');
            calPanel.style.setProperty('display', 'flex', 'important');
            calPanel.style.setProperty('opacity', '1', 'important');
            calPanel.style.setProperty('visibility', 'visible', 'important');
            calPanel.style.setProperty('z-index', '2147483645', 'important');
            calPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (openedFromCabinet) showBackToCabinetFloatingBtn('Agro-Kalendar');
            return;
        }

        if (typeof window.showToast === 'function') {
            window.showToast('Agro-Kalendar oynasi topilmadi');
        }
    };

    // AI Agronomni ochish
    window.openUserAiAgronom = function () {
        openedFromCabinet = Boolean(currentUser);
        window.closeUserCabinetModal();
        window.closeProfileDropdown();

        const fnCandidates = [
            'openAgroChatModal',
            'openAiAgronomModal',
            'openAiAgronom',
            'openAgroChat',
            'toggleAiAgronom',
            'openScannerModal'
        ];
        for (const fnName of fnCandidates) {
            if (typeof window[fnName] === 'function') {
                try {
                    window[fnName]();
                    if (openedFromCabinet) showBackToCabinetFloatingBtn('AI Agronom');
                    return;
                } catch (e) {}
            }
        }

        const aiBtn = Array.from(document.querySelectorAll('button, a')).find(el => {
            if (el.closest('#headerUserCabinetWrap, #userCabinetModal')) return false;
            const txt = (el.textContent || '').trim().toLowerCase();
            const oc = (el.getAttribute('onclick') || '').toLowerCase();
            return txt.includes('ai agronom') || txt.includes('ии агроном') || oc.includes('agrochat') || oc.includes('agronom');
        });
        if (aiBtn) {
            aiBtn.click();
            if (openedFromCabinet) showBackToCabinetFloatingBtn('AI Agronom');
            return;
        }

        const aiModal = document.querySelector('#agroChatModal, #aiAgronomModal, #aiAgronomPanel, [id*="agroChat"], [id*="aiAgronom"]');
        if (aiModal) {
            aiModal.classList.remove('hidden');
            aiModal.classList.add('is-visible');
            aiModal.style.setProperty('display', 'block', 'important');
            if (openedFromCabinet) showBackToCabinetFloatingBtn('AI Agronom');
            return;
        }

        if (typeof window.showToast === 'function') {
            window.showToast('AI Agronom oynasi ochilmoqda...');
        }
    };

    function injectHeaderProfileButton() {
        loadSession();
        const header = document.getElementById('mainHeader');
        if (!header) return;
        if (document.getElementById('headerUserCabinetWrap')) {
            syncHeaderProfileUI();
            return;
        }

        const cartBtn = header.querySelector('button[onclick*="openCartModal"], #headerCartBtn');
        const targetContainer = cartBtn ? cartBtn.parentElement : header.querySelector('div > div');
        if (!targetContainer) return;

        const wrap = document.createElement('div');
        wrap.id = 'headerUserCabinetWrap';
        wrap.style.position = 'relative';
        wrap.style.display = 'inline-flex';
        wrap.style.alignItems = 'center';
        wrap.style.flexShrink = '0';
        wrap.style.zIndex = '9999';

        wrap.innerHTML = `
            <button type="button" id="headerUserCabinetBtn" aria-label="Shaxsiy kabinet"
                    style="background:#ffffff;border:1px solid #EADCC5;color:#431407;"
                    class="h-9 sm:h-10 px-3 rounded-full hover:bg-[#FFF3E6] text-xs font-extrabold inline-flex items-center gap-2 shadow-2xs transition cursor-pointer">
                <span id="headerUserAvatarCircle" class="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-black shrink-0 overflow-hidden">
                    <i class="fa-solid fa-user"></i>
                </span>
                <span id="headerUserBtnLabel" class="hidden md:inline max-w-[110px] truncate">Kabinet</span>
                <i class="fa-solid fa-chevron-down text-[9px] text-slate-400"></i>
            </button>

            <div id="headerUserDropdown"
                 style="display:none;background-color:#ffffff;opacity:1;backdrop-filter:none;-webkit-backdrop-filter:none;border:1px solid #E2E8F0;box-shadow:0 20px 45px rgba(15,23,42,0.22);z-index:2147483647;"
                 class="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-[calc(100%+10px)] w-64 rounded-2xl p-2">
                <div id="headerUserDropdownInner" style="background-color:#ffffff;"></div>
            </div>
        `;

        if (cartBtn && cartBtn.nextSibling) {
            targetContainer.insertBefore(wrap, cartBtn.nextSibling);
        } else {
            targetContainer.appendChild(wrap);
        }

        const btn = document.getElementById('headerUserCabinetBtn');
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            loadSession();

            // Kirgan bo'lsa — bir bosishda to'g'ridan-to'g'ri Shaxsiy kabinetga kiradi
            if (currentUser) {
                window.openUserCabinetModal('overview');
                return;
            }

            const dd = document.getElementById('headerUserDropdown');
            if (!dd) return;
            const isOpen = dd.style.display === 'block';
            if (!isOpen) {
                renderProfileDropdown();
                dd.classList.remove('hidden');
                dd.style.display = 'block';
            } else {
                window.closeProfileDropdown();
            }
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('#headerUserCabinetWrap')) {
                window.closeProfileDropdown();
            }
        });

        syncHeaderProfileUI();
    }

    function syncHeaderProfileUI() {
        const label = document.getElementById('headerUserBtnLabel');
        const avatar = document.getElementById('headerUserAvatarCircle');
        if (!label || !avatar) return;

        if (currentUser && currentUser.full_name) {
            const firstName = currentUser.full_name.trim().split(' ')[0];
            label.textContent = firstName;
            if (currentUser.avatar_url) {
                avatar.innerHTML = `<img src="${escapeHTML(currentUser.avatar_url)}" alt="" class="w-full h-full object-cover">`;
                avatar.className = 'w-6 h-6 rounded-full overflow-hidden border border-[#FF6400] shrink-0';
            } else {
                avatar.textContent = firstName.charAt(0).toUpperCase();
                avatar.className = 'w-6 h-6 rounded-full bg-[#FF6400] text-white flex items-center justify-center text-[11px] font-black shrink-0 overflow-hidden';
            }
        } else {
            label.textContent = 'Kabinet';
            avatar.innerHTML = '<i class="fa-solid fa-user"></i>';
            avatar.className = 'w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-black shrink-0 overflow-hidden';
        }
    }

    function renderProfileDropdown() {
        loadSession();
        const box = document.getElementById('headerUserDropdownInner');
        if (!box) return;

        // Agar foydalanuvchi kirgan bo'lsa — HECH QACHON Kirish/Registratsiya ko'rsatilmaydi
        if (!currentUser) {
            box.innerHTML = `
                <div class="p-3 text-center space-y-2.5 bg-white rounded-xl">
                    <div class="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-emerald-600 mx-auto flex items-center justify-center text-lg">
                        <i class="fa-solid fa-user-shield"></i>
                    </div>
                    <div>
                        <div class="text-xs font-black text-slate-900">Shaxsiy kabinet</div>
                        <div class="text-[11px] text-slate-500">Kirish yoki SMS orqali bir martalik ro‘yxatdan o‘tish</div>
                    </div>
                    <button type="button" onclick="window.openAuthModal('login')"
                            class="w-full py-2 px-3 rounded-xl bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs font-extrabold transition cursor-pointer">
                        Kirish
                    </button>
                    <button type="button" onclick="window.openAuthModal('register')"
                            class="w-full py-2 px-3 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold transition cursor-pointer">
                        Registratsiya (SMS + Parol)
                    </button>
                </div>
            `;
            return;
        }

        const favCount = getFavoritesIds().length;
        box.innerHTML = `
            <div class="px-3 py-2.5 border-b border-slate-100 flex items-center gap-2.5 bg-white">
                ${renderAvatarHTML(currentUser, 'w-10 h-10 rounded-full shrink-0 border border-slate-200', 'text-sm')}
                <div class="min-w-0 flex-1">
                    <div class="text-xs font-black text-slate-900 truncate">${escapeHTML(currentUser.full_name)}</div>
                    <div class="text-[11px] font-semibold text-slate-500 truncate">${escapeHTML(currentUser.phone || currentUser.email || '')}</div>
                    <span class="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700 text-[10px] font-extrabold">Tasdiqlangan</span>
                </div>
            </div>

            <div class="py-1.5 space-y-0.5 text-xs font-bold text-slate-800 bg-white">
                <button type="button" onclick="window.openUserCabinetModal('overview')"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF7ED] flex items-center gap-2.5 cursor-pointer">
                    <span class="w-6 h-6 rounded-lg bg-[#ECFDF5] text-emerald-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-house-user text-[11px]"></i>
                    </span>
                    <span>Shaxsiy kabinet</span>
                </button>

                <button type="button" onclick="window.openUserCabinetModal('orders')"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF7ED] flex items-center gap-2.5 cursor-pointer">
                    <span class="w-6 h-6 rounded-lg bg-[#FFF7ED] text-[#FF6400] flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-box-open text-[11px]"></i>
                    </span>
                    <span>Buyurtmalarim</span>
                </button>

                <button type="button" onclick="window.openUserAgroCalendar()"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#ECFDF5] flex items-center gap-2.5 cursor-pointer">
                    <span class="w-6 h-6 rounded-lg bg-[#ECFDF5] text-emerald-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-calendar-days text-[11px]"></i>
                    </span>
                    <span>Agro-Kalendar</span>
                </button>

                <button type="button" onclick="window.openUserAiAgronom()"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF7ED] flex items-center gap-2.5 cursor-pointer">
                    <span class="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-robot text-[11px]"></i>
                    </span>
                    <span>AI Agronom</span>
                </button>

                <button type="button" onclick="window.openUserCabinetModal('favorites')"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF1F2] flex items-center justify-between cursor-pointer">
                    <span class="flex items-center gap-2.5">
                        <span class="w-6 h-6 rounded-lg bg-[#FFF1F2] text-rose-500 flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-heart text-[11px]"></i>
                        </span>
                        <span>Sevimlilar</span>
                    </span>
                    <span class="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">${favCount}</span>
                </button>

                <button type="button" onclick="window.openUserCabinetModal('payments')"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 flex items-center justify-between cursor-pointer">
                    <span class="flex items-center gap-2.5">
                        <span class="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-credit-card text-[11px]"></i>
                        </span>
                        <span>To‘lov usullari</span>
                    </span>
                    <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-black">Tez kunda</span>
                </button>

                <button type="button" onclick="window.openUserCabinetModal('settings')"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF7ED] flex items-center gap-2.5 cursor-pointer">
                    <span class="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-gear text-[11px]"></i>
                    </span>
                    <span>Sozlamalar</span>
                </button>
            </div>

            <div class="pt-1 border-t border-slate-100 bg-white">
                <button type="button" onclick="window.logoutBogbonUser()"
                        class="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF1F2] text-rose-600 text-xs font-extrabold flex items-center gap-2.5 cursor-pointer">
                    <span class="w-6 h-6 rounded-lg bg-[#FFF1F2] text-rose-600 flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-right-from-bracket text-[11px]"></i>
                    </span>
                    <span>Chiqish</span>
                </button>
            </div>
        `;
    }

    function ensureCabinetModal() {
        let modal = document.getElementById('userCabinetModal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'userCabinetModal';
        modal.style.backgroundColor = 'rgba(15, 23, 42, 0.58)';
        modal.className = 'hidden fixed inset-0 z-[2147483640] flex items-center justify-center p-2.5 sm:p-5';
        modal.innerHTML = `
            <div id="userCabinetDialog" style="background-color:#FBF8F1;" class="border border-[#EADCC5] rounded-[28px] w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-modal">
                <div style="background-color:#ffffff;" class="px-5 py-3.5 border-b border-[#EADCC5] flex items-center justify-between shrink-0">
                    <div class="flex items-center gap-2.5">
                        <div class="w-9 h-9 rounded-xl bg-[#ECFDF5] text-emerald-600 flex items-center justify-center font-black">
                            <i class="fa-solid fa-seedling"></i>
                        </div>
                        <div>
                            <h2 class="text-sm sm:text-base font-black text-slate-900">Bog‘bon Agromarket — Shaxsiy kabinet</h2>
                            <p class="text-[11px] text-slate-500">Buyurtmalar, sevimli mahsulotlar va Agro-Kalendar boshqaruvi</p>
                        </div>
                    </div>
                    <button type="button" onclick="window.closeUserCabinetModal()" aria-label="Yopish"
                            class="w-9 h-9 rounded-full bg-slate-100 hover:bg-[#FFF7ED] text-slate-700 flex items-center justify-center transition cursor-pointer">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div id="userCabinetBody" style="background-color:#FBF8F1;" class="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6"></div>
            </div>
        `;

        modal.addEventListener('click', (e) => {
            if (e.target === modal) window.closeUserCabinetModal();
        });
        document.body.appendChild(modal);
        return modal;
    }

    function isCabinetModalOpen() {
        const m = document.getElementById('userCabinetModal');
        return Boolean(m && !m.classList.contains('hidden'));
    }

    window.openAuthModal = function (mode) {
        loadSession();
        if (currentUser) {
            window.openUserCabinetModal('overview');
            return;
        }
        if (mode === 'login' || mode === 'register') authMode = mode;
        sentSmsCode = '';
        isSmsVerified = false;
        window.openUserCabinetModal('overview');
    };

    window.switchAuthMode = function (mode) {
        authMode = mode;
        sentSmsCode = '';
        isSmsVerified = false;
        renderCabinetModalBody();
    };

    window.sendRegistrationSmsCode = function () {
        const contactRaw = (document.getElementById('regContactInput')?.value || '').trim();
        if (!contactRaw) {
            if (typeof window.showToast === 'function') {
                window.showToast('Avval telefon raqami yoki email kiriting');
            }
            return;
        }
        sentSmsCode = String(Math.floor(100000 + Math.random() * 900000));
        isSmsVerified = false;
        if (typeof window.showToast === 'function') {
            window.showToast(`Tasdiqlash kodi yuborildi: ${sentSmsCode}`);
        }
        renderCabinetModalBody();
    };

    window.verifyRegistrationSmsCode = function () {
        const entered = String(document.getElementById('regSmsCodeInput')?.value || '').trim();
        if (!sentSmsCode) {
            if (typeof window.showToast === 'function') {
                window.showToast('Avval "SMS kod" tugmasini bosing');
            }
            return;
        }
        if (entered === sentSmsCode) {
            isSmsVerified = true;
            if (typeof window.showToast === 'function') {
                window.showToast('SMS kod tasdiqlandi! Endi parol kiriting');
            }
        } else {
            isSmsVerified = false;
            if (typeof window.showToast === 'function') {
                window.showToast(`Kod noto‘g‘ri. Yuborilgan kod: ${sentSmsCode}`);
            }
        }
        renderCabinetModalBody();
    };

    window.openUserCabinetModal = async function (tabName) {
        loadSession();
        removeBackToCabinetFloatingBtn();
        window.closeProfileDropdown();
        if (tabName) activeTab = tabName;
        const modal = ensureCabinetModal();
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        renderCabinetModalBody();

        if (currentUser) {
            await fetchUserOrders();
            if (isCabinetModalOpen()) renderCabinetModalBody();
        }
    };

    window.closeUserCabinetModal = function () {
        const modal = document.getElementById('userCabinetModal');
        if (modal) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    };

    window.setUserCabinetTab = function (tab) {
        if (tab === 'calendar') {
            window.openUserAgroCalendar();
            return;
        }
        if (tab === 'agronom') {
            window.openUserAiAgronom();
            return;
        }
        activeTab = tab;
        renderCabinetModalBody();
    };

    window.logoutBogbonUser = function () {
        saveSession(null);
        removeBackToCabinetFloatingBtn();
        userOrders = [];
        authMode = 'login';
        sentSmsCode = '';
        isSmsVerified = false;
        window.closeProfileDropdown();
        window.closeUserCabinetModal();
        if (typeof window.showToast === 'function') {
            window.showToast('Hisobdan chiqildi');
        }
    };

    window.handleBogbonLogin = async function (e) {
        e.preventDefault();
        const loginRaw = (document.getElementById('loginContactInput')?.value || '').trim();
        const password = (document.getElementById('loginPasswordInput')?.value || '').trim();
        const loginId = normalizeLoginId(loginRaw);

        if (!loginId || password.length < 4) {
            if (typeof window.showToast === 'function') {
                window.showToast('Telefon raqam/email va parolni kiriting');
            }
            return;
        }

        const hash = simpleHash(password);
        const sb = getSupabase();
        let matchedUser = null;

        try {
            if (sb) {
                const col = isEmail(loginId) ? 'email' : 'phone';
                const { data } = await sb
                    .from('user_accounts')
                    .select('*')
                    .eq(col, loginId)
                    .maybeSingle();

                if (data) {
                    if (data.password_hash === hash) {
                        matchedUser = data;
                    } else {
                        if (typeof window.showToast === 'function') {
                            window.showToast('Parol noto‘g‘ri kiritildi');
                        }
                        return;
                    }
                }
            }
        } catch (err) {}

        if (!matchedUser) {
            const localMatch = getLocalAccounts().find(acc =>
                (isEmail(loginId) && acc.email && acc.email.toLowerCase() === loginId) ||
                (!isEmail(loginId) && acc.phone === loginId)
            );
            if (localMatch) {
                if (localMatch.password_hash === hash) {
                    matchedUser = localMatch;
                } else {
                    if (typeof window.showToast === 'function') {
                        window.showToast('Parol noto‘g‘ri kiritildi');
                    }
                    return;
                }
            }
        }

        if (!matchedUser) {
            if (typeof window.showToast === 'function') {
                window.showToast('Bu raqam/email topilmadi. Avval "Registratsiya" bo‘limidan o‘ting');
            }
            return;
        }

        saveSession(matchedUser);
        await fetchUserOrders();
        if (typeof window.showToast === 'function') {
            window.showToast(`Xush kelibsiz, ${matchedUser.full_name}!`);
        }
        renderCabinetModalBody();
    };

    window.handleBogbonRegister = async function (e) {
        e.preventDefault();
        const fullName = (document.getElementById('regNameInput')?.value || '').trim();
        const contactRaw = (document.getElementById('regContactInput')?.value || '').trim();
        const region = (document.getElementById('regRegionInput')?.value || 'Samarqand, Jomboy').trim();
        const password = (document.getElementById('regPasswordInput')?.value || '').trim();
        const enteredSms = (document.getElementById('regSmsCodeInput')?.value || '').trim();

        const normalized = normalizeLoginId(contactRaw);
        const validContact = isEmail(normalized) || normalized.length >= 13;

        if (!fullName || !validContact) {
            if (typeof window.showToast === 'function') {
                window.showToast('Ism-familiya va to‘g‘ri telefon (+998...) yoki email kiriting');
            }
            return;
        }

        if (!sentSmsCode) {
            if (typeof window.showToast === 'function') {
                window.showToast('Avval "SMS kod" tugmasini bosing');
            }
            return;
        }

        if (!isSmsVerified && enteredSms !== sentSmsCode) {
            if (typeof window.showToast === 'function') {
                window.showToast('SMS tasdiqlash kodini kiriting va tasdiqlang');
            }
            return;
        }

        if (password.length < 4) {
            if (typeof window.showToast === 'function') {
                window.showToast('Kamida 4 belgidan iborat parol kiriting');
            }
            return;
        }

        const localFavs = getFavoritesIds();
        const newAccount = {
            full_name: fullName,
            phone: isEmail(normalized) ? '' : normalized,
            email: isEmail(normalized) ? normalized : '',
            password_hash: simpleHash(password),
            region,
            avatar_url: null,
            favorites: localFavs,
            phone_verified: true
        };

        const sb = getSupabase();
        try {
            if (sb) {
                const { data: inserted } = await sb
                    .from('user_accounts')
                    .insert([newAccount])
                    .select()
                    .single();
                if (inserted) {
                    Object.assign(newAccount, inserted);
                }
            }
        } catch (err) {}

        sentSmsCode = '';
        isSmsVerified = false;
        saveSession(newAccount);
        await fetchUserOrders();

        if (typeof window.showToast === 'function') {
            window.showToast('Akkaunt muvaffaqiyatli yaratildi va saqlandi!');
        }
        renderCabinetModalBody();
    };

    window.handleBogbonProfileSave = async function (e) {
        e.preventDefault();
        if (!currentUser) return;
        const newName = (document.getElementById('cabSetName')?.value || '').trim();
        const newRegion = (document.getElementById('cabSetRegion')?.value || 'Samarqand').trim();
        if (!newName) return;

        currentUser.full_name = newName;
        currentUser.region = newRegion;
        saveSession(currentUser);

        const sb = getSupabase();
        if (sb) {
            try {
                if (currentUser.phone) {
                    await sb.from('user_accounts')
                        .update({ full_name: newName, region: newRegion, updated_at: new Date().toISOString() })
                        .eq('phone', currentUser.phone);
                } else if (currentUser.email) {
                    await sb.from('user_accounts')
                        .update({ full_name: newName, region: newRegion, updated_at: new Date().toISOString() })
                        .eq('email', currentUser.email);
                }
            } catch (err) {}
        }

        if (typeof window.showToast === 'function') {
            window.showToast('Profil ma’lumotlari yangilandi');
        }
        renderCabinetModalBody();
    };

    function renderCabinetModalBody() {
        loadSession();
        const body = document.getElementById('userCabinetBody');
        if (!body) return;

        if (!currentUser) {
            if (authMode === 'register') {
                body.innerHTML = `
                    <div class="max-w-md mx-auto py-2 space-y-4">
                        <div class="flex rounded-2xl bg-white p-1 border border-[#EADCC5]">
                            <button type="button" onclick="window.switchAuthMode('login')"
                                    class="flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-600 cursor-pointer">Kirish</button>
                            <button type="button" onclick="window.switchAuthMode('register')"
                                    class="flex-1 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white cursor-pointer">Registratsiya</button>
                        </div>

                        <form onsubmit="window.handleBogbonRegister(event)" style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-5 space-y-3 shadow-xs">
                            <h3 class="text-base font-black text-slate-900">Yangi hisob ochish (SMS + Parol)</h3>
                            <p class="text-[11px] text-slate-500">SMS kod bir marta tasdiqlanadi. Keyingi safar faqat raqam/email va parol bilan kirasiz.</p>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Ism va familiyangiz *</label>
                                <input type="text" id="regNameInput" required placeholder="Javlon Kamolov"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Telefon (+998...) yoki Email *</label>
                                <div class="flex gap-2">
                                    <input type="text" id="regContactInput" required placeholder="+998 90 123 45 67 yoki email"
                                           class="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                                    <button type="button" onclick="window.sendRegistrationSmsCode()"
                                            class="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shrink-0 cursor-pointer">
                                        SMS kod
                                    </button>
                                </div>
                            </div>

                            ${sentSmsCode ? `
                                <div class="p-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 space-y-2">
                                    <div class="text-[11px] font-bold text-emerald-800">
                                        Tasdiqlash kodi: <span class="font-black text-sm tracking-widest">${escapeHTML(sentSmsCode)}</span>
                                    </div>
                                    <div class="flex gap-2">
                                        <input type="text" id="regSmsCodeInput" maxlength="6" placeholder="6 xonali kodni kiriting"
                                               class="flex-1 px-3 py-2 rounded-lg bg-white border border-emerald-300 text-xs font-black tracking-widest outline-none">
                                        <button type="button" onclick="window.verifyRegistrationSmsCode()"
                                                class="px-3 py-2 rounded-lg bg-[#FF6400] text-white text-xs font-extrabold cursor-pointer">
                                            ${isSmsVerified ? 'Tasdiqlandi ✓' : 'Tasdiqlash'}
                                        </button>
                                    </div>
                                </div>
                            ` : ''}

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Parol o‘rnating *</label>
                                <input type="password" id="regPasswordInput" required minlength="4" placeholder="Kamida 4 belgi"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Hudud / Tuman</label>
                                <input type="text" id="regRegionInput" value="Samarqand, Jomboy"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <button type="submit"
                                    class="w-full py-3 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-sm font-extrabold shadow-md transition cursor-pointer">
                                Ro‘yxatdan o‘tish va saqlash
                            </button>
                        </form>
                    </div>
                `;
                return;
            }

            body.innerHTML = `
                <div class="max-w-md mx-auto py-2 space-y-4">
                    <div class="flex rounded-2xl bg-white p-1 border border-[#EADCC5]">
                        <button type="button" onclick="window.switchAuthMode('login')"
                                class="flex-1 py-2 rounded-xl text-xs font-extrabold bg-[#FF6400] text-white cursor-pointer">Kirish</button>
                        <button type="button" onclick="window.switchAuthMode('register')"
                                class="flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-600 cursor-pointer">Registratsiya</button>
                    </div>

                    <form onsubmit="window.handleBogbonLogin(event)" style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-5 space-y-3.5 shadow-xs">
                        <div class="text-center space-y-1">
                            <h3 class="text-base font-black text-slate-900">Hisobga kirish</h3>
                            <p class="text-[11px] text-slate-500">Telefon raqam yoki email va parolingiz bilan kiring (SMS qayta so‘ralmaydi)</p>
                        </div>

                        <div>
                            <label class="block text-xs font-extrabold text-slate-700 mb-1">Telefon raqami (+998...) yoki Email *</label>
                            <input type="text" id="loginContactInput" required placeholder="+998 90 123 45 67 yoki email@mail.com"
                                   class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                        </div>

                        <div>
                            <label class="block text-xs font-extrabold text-slate-700 mb-1">Parol *</label>
                            <input type="password" id="loginPasswordInput" required placeholder="Parolingizni kiriting"
                                   class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                        </div>

                        <button type="submit"
                                class="w-full py-3 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-sm font-extrabold shadow-md transition cursor-pointer">
                            Kirish
                        </button>
                    </form>
                </div>
            `;
            return;
        }

        const favIds = getFavoritesIds();
        const allProducts = getAllCatalogItems();
        const favProducts = allProducts.filter(p => favIds.includes(String(p.id)));
        const lastOrder = userOrders[0] || null;
        const cartCount = Array.isArray(window.cart)
            ? window.cart.reduce((sum, it) => sum + Number(it.qty || it.quantity || 1), 0)
            : 0;

        const navItems = [
            { id: 'overview',  icon: 'fa-house',         iconBg: 'bg-[#ECFDF5] text-emerald-600', label: 'Asosiy' },
            { id: 'orders',    icon: 'fa-box-open',      iconBg: 'bg-[#FFF7ED] text-[#FF6400]',  label: 'Buyurtmalarim', badge: userOrders.length },
            { id: 'calendar',  icon: 'fa-calendar-days', iconBg: 'bg-[#ECFDF5] text-emerald-600', label: 'Agro-Kalendar' },
            { id: 'agronom',   icon: 'fa-robot',         iconBg: 'bg-amber-50 text-amber-600',     label: 'AI Agronom' },
            { id: 'favorites', icon: 'fa-heart',         iconBg: 'bg-[#FFF1F2] text-rose-500',    label: 'Sevimlilar', badge: favProducts.length },
            { id: 'payments',  icon: 'fa-credit-card',   iconBg: 'bg-slate-100 text-slate-600',    label: 'To‘lov usullari', soon: true },
            { id: 'settings',  icon: 'fa-gear',          iconBg: 'bg-slate-100 text-slate-600',    label: 'Sozlamalar' }
        ];

        const sidebarHtml = `
            <aside class="lg:col-span-3 space-y-3">
                <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-2 space-y-1 shadow-2xs">
                    ${navItems.map(n => {
                        const isAct = activeTab === n.id;
                        return `
                            <button type="button" onclick="window.setUserCabinetTab('${n.id}')"
                                    class="w-full px-3 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${isAct ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-800 hover:bg-[#FFF7ED]'}">
                                <span class="flex items-center gap-2.5">
                                    <span class="w-6 h-6 rounded-lg ${isAct ? 'bg-white/20 text-white' : n.iconBg} flex items-center justify-center shrink-0">
                                        <i class="fa-solid ${n.icon} text-[11px]"></i>
                                    </span>
                                    <span>${n.label}</span>
                                </span>
                                ${n.badge !== undefined ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isAct ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}">${n.badge}</span>` : ''}
                                ${n.soon ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-black">Tez kunda</span>` : ''}
                            </button>
                        `;
                    }).join('')}
                </div>

                <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-3.5 space-y-2 shadow-2xs">
                    <div class="flex items-center gap-2 text-slate-900 text-xs font-black">
                        <span class="w-6 h-6 rounded-lg bg-[#ECFDF5] text-emerald-600 flex items-center justify-center">
                            <i class="fa-solid fa-headset text-[11px]"></i>
                        </span>
                        <span>Savol bormi?</span>
                    </div>
                    <p class="text-[11px] text-slate-500 leading-relaxed">Agronom maslahati yoki buyurtma bo‘yicha AI Agronom bilan bog‘laning.</p>
                    <button type="button" onclick="window.openUserAiAgronom()"
                            class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition cursor-pointer">
                        AI Agronomni ochish
                    </button>
                </div>
            </aside>
        `;

        let contentHtml = '';

        if (activeTab === 'overview') {
            contentHtml = `
                <div class="space-y-4">
                    <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
                        <div class="flex items-center gap-3.5">
                            <div onclick="window.triggerAvatarFilePicker()" title="Profil rasmini o‘zgartirish"
                                 class="relative w-16 h-16 rounded-2xl overflow-hidden shadow-sm cursor-pointer group shrink-0 border-2 border-[#FDBA74]">
                                ${renderAvatarHTML(currentUser, 'w-full h-full', 'text-2xl')}
                                <span class="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] py-0.5 text-center font-bold group-hover:bg-[#FF6400] transition">
                                    <i class="fa-solid fa-camera"></i>
                                </span>
                            </div>
                            <div>
                                <div class="flex items-center gap-2">
                                    <h3 class="text-base font-black text-slate-900">${escapeHTML(currentUser.full_name)}</h3>
                                    <span class="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700 text-[10px] font-extrabold">Tasdiqlangan</span>
                                </div>
                                <div class="text-xs font-semibold text-slate-500 mt-0.5">${escapeHTML(currentUser.phone || currentUser.email || '')} • ${escapeHTML(currentUser.region || 'Samarqand')}</div>
                                <button type="button" onclick="window.triggerAvatarFilePicker()" class="mt-1 text-[11px] font-extrabold text-[#FF6400] hover:underline cursor-pointer">
                                    Rasmni yuklash / almashtirish
                                </button>
                            </div>
                        </div>

                        <div class="flex items-center gap-2.5 flex-wrap">
                            <button type="button" onclick="window.closeUserCabinetModal(); if(typeof openCartModal==='function') openCartModal();"
                                    class="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6400] flex items-center gap-2.5 cursor-pointer transition">
                                <span class="w-9 h-9 rounded-xl bg-[#ECFDF5] text-emerald-600 flex items-center justify-center text-sm shrink-0">
                                    <i class="fa-solid fa-cart-shopping"></i>
                                </span>
                                <div class="text-left">
                                    <div class="text-sm font-black text-slate-900 leading-none">${cartCount}</div>
                                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Savat</div>
                                </div>
                            </button>

                            <button type="button" onclick="window.setUserCabinetTab('favorites')"
                                    class="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-rose-400 flex items-center gap-2.5 cursor-pointer transition">
                                <span class="w-9 h-9 rounded-xl bg-[#FFF1F2] text-rose-500 flex items-center justify-center text-sm shrink-0">
                                    <i class="fa-solid fa-heart"></i>
                                </span>
                                <div class="text-left">
                                    <div class="text-sm font-black text-slate-900 leading-none">${favProducts.length}</div>
                                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Sevimli</div>
                                </div>
                            </button>

                            <button type="button" onclick="window.setUserCabinetTab('orders')"
                                    class="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6400] flex items-center gap-2.5 cursor-pointer transition">
                                <span class="w-9 h-9 rounded-xl bg-[#FFF7ED] text-[#FF6400] flex items-center justify-center text-sm shrink-0">
                                    <i class="fa-solid fa-box-open"></i>
                                </span>
                                <div class="text-left">
                                    <div class="text-sm font-black text-slate-900 leading-none">${userOrders.length}</div>
                                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Buyurtma</div>
                                </div>
                            </button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-2xs">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-black text-slate-900">Oxirgi buyurtmangiz</span>
                                <button type="button" onclick="window.setUserCabinetTab('orders')" class="text-[11px] font-extrabold text-[#FF6400] hover:underline cursor-pointer">Barchasi →</button>
                            </div>
                            ${lastOrder ? `
                                <div class="p-3 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] space-y-1.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-xs font-black text-slate-900">Buyurtma #${escapeHTML(String(lastOrder.id).slice(0, 6))}</span>
                                        <span class="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700 text-[10px] font-extrabold">${escapeHTML(lastOrder.status || 'Qabul qilindi')}</span>
                                    </div>
                                    <div class="text-xs font-extrabold text-[#FF6400]">${Number(lastOrder.total_price || lastOrder.total || 0).toLocaleString('uz-UZ')} so‘m</div>
                                    <div class="text-[11px] text-slate-500">${lastOrder.created_at ? new Date(lastOrder.created_at).toLocaleDateString('uz-UZ') : ''}</div>
                                </div>
                                <button type="button" onclick="window.repeatUserOrder(0)"
                                        class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer">
                                    <i class="fa-solid fa-rotate-right"></i> Buyurtmani takrorlash
                                </button>
                            ` : `
                                <div class="py-6 text-center text-xs text-slate-500">Hozircha buyurtmalar mavjud emas</div>
                            `}
                        </div>

                        <div class="rounded-2xl p-4 bg-gradient-to-br from-emerald-700 to-emerald-900 text-white flex flex-col justify-between space-y-3 relative overflow-hidden shadow-xs">
                            <div class="space-y-1 relative z-10">
                                <span class="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold">Agro-Kalendar & AI Agronom</span>
                                <h4 class="text-base font-black leading-snug">Bog‘bon bilan hosildorlik sari!</h4>
                                <p class="text-xs text-emerald-100 leading-relaxed">Ekin maydonlaringizni rejalashtiring yoki AI Agronomdan tavsiya oling.</p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2 relative z-10">
                                <button type="button" onclick="window.openUserAgroCalendar()"
                                        class="px-3.5 py-2 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition cursor-pointer">
                                    <i class="fa-solid fa-calendar-check"></i> Agro-Kalendar
                                </button>
                                <button type="button" onclick="window.openUserAiAgronom()"
                                        class="px-3.5 py-2 rounded-full bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition cursor-pointer">
                                    <i class="fa-solid fa-robot"></i> AI Agronom
                                </button>
                            </div>
                        </div>
                    </div>

                    <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 space-y-3 shadow-2xs">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-black text-slate-900">Sevimli mahsulotlar (${favProducts.length})</span>
                            <button type="button" onclick="window.setUserCabinetTab('favorites')" class="text-[11px] font-extrabold text-[#FF6400] hover:underline cursor-pointer">Barchasi →</button>
                        </div>
                        ${favProducts.length ? `
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                ${favProducts.slice(0, 4).map(p => `
                                    <div class="p-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] space-y-1.5">
                                        <img src="${escapeHTML(p.image_url || FALLBACK_IMG)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-16 object-contain bg-white rounded-lg p-1">
                                        <div class="text-[11px] font-extrabold text-slate-900 truncate">${escapeHTML(p.name)}</div>
                                        <div class="text-[11px] font-black text-[#FF6400]">${Number(p.priceNum) > 0 ? Number(p.priceNum).toLocaleString('uz-UZ') + ' so‘m' : 'Kelishiladi'}</div>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `<p class="text-xs text-slate-500 py-3 text-center">Katalogda yurakcha (♡) belgisini bosib mahsulotlarni sevimlilarga qo‘shing</p>`}
                    </div>
                </div>
            `;
        } else if (activeTab === 'orders') {
            contentHtml = `
                <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 space-y-3 shadow-2xs">
                    <h3 class="text-sm font-black text-slate-900">Buyurtmalarim tarixi (${userOrders.length})</h3>
                    ${isLoadingOrders ? `<p class="text-xs text-slate-500 py-8 text-center">Buyurtmalar yuklanmoqda...</p>` : (
                        userOrders.length ? userOrders.map((ord, idx) => `
                            <div class="p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] flex flex-wrap items-center justify-between gap-3">
                                <div class="space-y-1">
                                    <div class="flex items-center gap-2">
                                        <span class="text-xs font-black text-slate-900">Buyurtma #${escapeHTML(String(ord.id).slice(0, 8))}</span>
                                        <span class="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700 text-[10px] font-extrabold">${escapeHTML(ord.status || 'Yangi')}</span>
                                    </div>
                                    <div class="text-xs text-slate-600">${ord.created_at ? new Date(ord.created_at).toLocaleString('uz-UZ') : ''}</div>
                                    <div class="text-sm font-black text-[#FF6400]">${Number(ord.total_price || ord.total || 0).toLocaleString('uz-UZ')} so‘m</div>
                                </div>
                                <button type="button" onclick="window.repeatUserOrder(${idx})"
                                        class="px-4 py-2 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer">
                                    <i class="fa-solid fa-rotate-right"></i> Takrorlash
                                </button>
                            </div>
                        `).join('') : `<p class="text-xs text-slate-500 py-10 text-center">Sizning raqamingiz/emailingiz bo‘yicha buyurtmalar topilmadi.</p>`
                    )}
                </div>
            `;
        } else if (activeTab === 'favorites') {
            contentHtml = `
                <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 space-y-3 shadow-2xs">
                    <h3 class="text-sm font-black text-slate-900">Sevimli mahsulotlarim (${favProducts.length})</h3>
                    ${favProducts.length ? `
                        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            ${favProducts.map(p => `
                                <div class="p-3 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] flex flex-col justify-between gap-2.5">
                                    <div class="flex items-center gap-3">
                                        <img src="${escapeHTML(p.image_url || FALLBACK_IMG)}" onerror="this.src='${FALLBACK_IMG}'" class="w-16 h-16 rounded-xl object-contain bg-white border border-[#EADCC5] p-1 shrink-0">
                                        <div class="min-w-0 flex-1">
                                            <div class="text-[10px] font-bold text-slate-400 uppercase">${escapeHTML(p._catLabel)}</div>
                                            <div class="text-xs font-black text-slate-900 line-clamp-2">${escapeHTML(p.name)}</div>
                                            <div class="text-xs font-black text-[#FF6400] mt-0.5">${Number(p.priceNum) > 0 ? Number(p.priceNum).toLocaleString('uz-UZ') + ' so‘m' : 'Kelishiladi'}</div>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <button type="button" onclick="if(typeof addItemToCart==='function') addItemToCart('${escapeHTML(p.id)}','${p._catKey}'); if(typeof showToast==='function') showToast('Savatga qo‘shildi');"
                                                class="flex-1 py-2 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-[11px] font-extrabold cursor-pointer">
                                            Savatga qo‘shish
                                        </button>
                                        <button type="button" onclick="window.toggleBogbonFavorite('${escapeHTML(p.id)}','${escapeHTML(p.name)}')"
                                                class="w-8 h-8 rounded-full bg-[#FFF1F2] text-rose-600 flex items-center justify-center text-xs cursor-pointer" title="Olib tashlash">
                                            <i class="fa-solid fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : `<p class="text-xs text-slate-500 py-10 text-center">Sevimli mahsulotlar ro‘yxati bo‘sh.</p>`}
                </div>
            `;
        } else if (activeTab === 'payments') {
            contentHtml = `
                <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-6 text-center space-y-4 shadow-2xs">
                    <div class="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-credit-card"></i>
                    </div>
                    <div class="space-y-1">
                        <span class="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black uppercase tracking-wider">Tez kunda</span>
                        <h3 class="text-base font-black text-slate-900 pt-1">To‘lov usullari (Uzcard, Humo, Click, Payme)</h3>
                        <p class="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                            Hozirda barcha buyurtmalar naqd yoki kelishuv asosida rasmiylashtiriladi. Bank kartalarini ulash va onlayn to‘lov tizimi tez kunda ishga tushiriladi.
                        </p>
                    </div>
                </div>
            `;
        } else if (activeTab === 'settings') {
            contentHtml = `
                <form onsubmit="window.handleBogbonProfileSave(event)" style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-5 space-y-4 max-w-lg shadow-2xs">
                    <h3 class="text-sm font-black text-slate-900">Profil sozlamalari va rasm</h3>

                    <div class="flex items-center gap-4 p-3 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5]">
                        <div class="w-16 h-16 rounded-2xl overflow-hidden border border-[#FDBA74] shrink-0">
                            ${renderAvatarHTML(currentUser, 'w-full h-full', 'text-2xl')}
                        </div>
                        <div class="space-y-1.5">
                            <div class="text-xs font-black text-slate-800">Profil rasmi</div>
                            <div class="flex flex-wrap items-center gap-2">
                                <button type="button" onclick="window.triggerAvatarFilePicker()"
                                        class="px-3.5 py-1.5 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                                    <i class="fa-solid fa-camera"></i> Rasm tanlash
                                </button>
                                ${currentUser.avatar_url ? `
                                    <button type="button" onclick="window.removeBogbonAvatar()"
                                            class="px-3 py-1.5 rounded-full bg-[#FFF1F2] hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer">
                                        O‘chirish
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 mb-1">Ism-familiya</label>
                        <input type="text" id="cabSetName" value="${escapeHTML(currentUser.full_name)}" required
                               class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 mb-1">Telefon / Email (o‘zgarmas ID)</label>
                        <input type="text" value="${escapeHTML(currentUser.phone || currentUser.email || '')}" disabled
                               class="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-500">
                    </div>
                    <div>
                        <label class="block text-xs font-extrabold text-slate-700 mb-1">Hudud</label>
                        <input type="text" id="cabSetRegion" value="${escapeHTML(currentUser.region || 'Samarqand')}"
                               class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                    </div>
                    <button type="submit" class="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer">
                        O‘zgarishlarni saqlash
                    </button>
                </form>
            `;
        }

        body.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                ${sidebarHtml}
                <div class="lg:col-span-9">${contentHtml}</div>
            </div>
        `;
    }

    function syncAllHeartButtons() {
        const favs = getFavoritesIds();
        document.querySelectorAll('[aria-label="Istaklarga"], .wishlist-btn').forEach(btn => {
            const icon = btn.querySelector('i');
            if (!icon) return;
            const prodId = btn.dataset.productId || btn.getAttribute('data-id');
            if (prodId && favs.includes(String(prodId))) {
                icon.classList.remove('fa-regular');
                icon.classList.add('fa-solid', 'text-rose-500');
            }
        });
    }

    function autofillCheckoutFromCabinet() {
        if (!currentUser) return;
        const nameInputs = document.querySelectorAll('#orderName, #customerName, input[name="name"], input[placeholder*="Ism"]');
        const phoneInputs = document.querySelectorAll('#orderPhone, #customerPhone, input[name="phone"], input[type="tel"]');

        nameInputs.forEach(inp => {
            if (!inp.closest('#userCabinetModal') && !inp.value.trim() && currentUser.full_name) {
                inp.value = currentUser.full_name;
            }
        });
        phoneInputs.forEach(inp => {
            if (!inp.closest('#userCabinetModal') && (!inp.value.trim() || inp.value.trim() === '+998') && currentUser.phone) {
                inp.value = currentUser.phone;
            }
        });
    }

    function initUserCabinet() {
        loadSession();
        injectHeaderProfileButton();
        syncAllHeartButtons();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUserCabinet);
    } else {
        initUserCabinet();
    }
    setInterval(injectHeaderProfileButton, 1200);
    setInterval(autofillCheckoutFromCabinet, 1200);
})();
