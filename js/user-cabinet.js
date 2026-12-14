// Bog'bon Agromarket — Xavfsiz Supabase Auth (Telefon + Parol, Kodsiz Darhol Kirish) (js/user-cabinet.js)
(function () {
    const FAVORITES_KEY = 'bogbon_user_favorites_v2';
    const FALLBACK_IMG = '/images/hero-4.webp';

    let currentUser = null;     // { id, full_name, phone, region, avatar_url, favorites }
    let activeTab = 'overview'; // 'overview' | 'orders' | 'favorites' | 'payments' | 'settings'
    let authMode = 'login';     // 'login' | 'register'
    let userOrders = [];
    let isLoadingOrders = false;
    let checkoutAutofilledOnce = false;

    function getSupabase() {
        return window.supabaseClient || window._supabase || window.sb || null;
    }

    function escapeHTML(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizePhone(raw) {
        const digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('998') && digits.length >= 12) return '+' + digits.slice(0, 12);
        if (digits.length === 9) return '+998' + digits;
        return '+' + digits;
    }

    // Telefon raqamini Supabase Auth uchun xavfsiz texnik emailga aylantirish (foydalanuvchiga ko'rinmaydi)
    function phoneToAuthEmail(phone) {
        const digits = normalizePhone(phone).replace(/\D/g, '');
        return `u_${digits}@bogbon.uz`;
    }

    function notify(msg) {
        if (typeof window.showToast === 'function') {
            window.showToast(msg);
        } else {
            alert(msg);
        }
    }

    async function syncAuthSession() {
        const sb = getSupabase();
        if (!sb || !sb.auth) return;

        try {
            const { data: { session } } = await sb.auth.getSession();
            if (!session || !session.user) {
                currentUser = null;
                syncHeaderProfileUI();
                return;
            }

            const authUser = session.user;
            const meta = authUser.user_metadata || {};

            const { data: profile } = await sb
                .from('user_profiles')
                .select('*')
                .eq('id', authUser.id)
                .maybeSingle();

            if (profile) {
                currentUser = {
                    id: authUser.id,
                    full_name: profile.full_name || meta.full_name || 'Foydalanuvchi',
                    phone: profile.phone || meta.phone || '',
                    region: profile.region || meta.region || 'Samarqand, Jomboy',
                    avatar_url: profile.avatar_url || null,
                    favorites: Array.isArray(profile.favorites) ? profile.favorites.map(String) : []
                };
            } else {
                const newProf = {
                    id: authUser.id,
                    full_name: meta.full_name || 'Foydalanuvchi',
                    phone: meta.phone || '',
                    region: meta.region || 'Samarqand, Jomboy',
                    avatar_url: null,
                    favorites: []
                };
                await sb.from('user_profiles').upsert([newProf]);
                currentUser = newProf;
            }

            localStorage.setItem(FAVORITES_KEY, JSON.stringify(currentUser.favorites || []));
            syncHeaderProfileUI();
            syncAllHeartButtons();
        } catch (err) {
            console.warn('Auth session sync:', err);
        }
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
                    const sb = getSupabase();
                    if (sb) {
                        const { error } = await sb.from('user_profiles')
                            .update({ avatar_url: dataUrl, updated_at: new Date().toISOString() })
                            .eq('id', currentUser.id);
                        if (error) throw error;
                    }
                    currentUser.avatar_url = dataUrl;
                    syncHeaderProfileUI();
                    notify('Profil rasmi yangilandi');
                    if (isCabinetModalOpen()) renderCabinetModalBody();
                } catch (err) {
                    notify(err.message || 'Rasm yuklashda xato');
                }
                this.value = '';
            });
            document.body.appendChild(picker);
        }
        picker.click();
    };

    window.removeBogbonAvatar = async function () {
        if (!currentUser) return;
        const sb = getSupabase();
        if (sb) {
            const { error } = await sb.from('user_profiles')
                .update({ avatar_url: null, updated_at: new Date().toISOString() })
                .eq('id', currentUser.id);
            if (error) {
                notify('Rasmni o‘chirishda xato yuz berdi');
                return;
            }
        }
        currentUser.avatar_url = null;
        syncHeaderProfileUI();
        notify('Profil rasmi olib tashlandi');
        if (isCabinetModalOpen()) renderCabinetModalBody();
    };

    function renderAvatarHTML(user, sizeClasses, textSizeClass) {
        const initial = escapeHTML((user?.full_name || 'F').trim().charAt(0).toUpperCase());
        if (user && user.avatar_url) {
            return `<img src="${escapeHTML(user.avatar_url)}" alt="" class="${sizeClasses} object-cover">`;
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
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(uniqueIds));

        if (currentUser) {
            currentUser.favorites = uniqueIds;
            const sb = getSupabase();
            if (sb) {
                await sb.from('user_profiles')
                    .update({ favorites: uniqueIds, updated_at: new Date().toISOString() })
                    .eq('id', currentUser.id);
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

        notify(
            exists
                ? `"${productName || 'Mahsulot'}" sevimlilardan olib tashlandi`
                : `"${productName || 'Mahsulot'}" sevimlilarga saqlandi`
        );
        if (isCabinetModalOpen()) renderCabinetModalBody();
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
        if (!currentUser || !currentUser.id) {
            userOrders = [];
            return;
        }
        isLoadingOrders = true;
        const sb = getSupabase();
        try {
            if (sb) {
                const { data, error } = await sb
                    .from('orders')
                    .select('*')
                    .eq('user_id', currentUser.id)
                    .order('created_at', { ascending: false })
                    .limit(50);

                userOrders = (!error && Array.isArray(data)) ? data : [];
            }
        } catch (err) {
            userOrders = [];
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
            notify('Ushbu buyurtma tarkibi topilmadi');
            return;
        }

        items.forEach(it => {
            const qty = Number(it.qty || it.quantity || 1);
            for (let i = 0; i < qty; i++) {
                if (typeof window.addItemToCart === 'function' && it.id) {
                    window.addItemToCart(it.id, it.category || 'fertilizers');
                }
            }
        });

        if (typeof window.saveCart === 'function') window.saveCart();
        if (typeof window.syncCartBadges === 'function') window.syncCartBadges();
        notify('Buyurtmadagi mahsulotlar savatga qo‘shildi!');
        window.closeUserCabinetModal();
        if (typeof window.openCartModal === 'function') window.openCartModal();
    };

    window.closeProfileDropdown = function () {
        const dd = document.getElementById('headerUserDropdown');
        if (dd) {
            dd.classList.add('hidden');
            dd.style.display = 'none';
        }
    };

    function showBackToCabinetFloatingBtn(sourceLabel) {
        if (!currentUser) return;
        removeBackToCabinetFloatingBtn();

        const btn = document.createElement('button');
        btn.id = 'bogbonBackToCabinetBtn';
        btn.type = 'button';
        btn.style.zIndex = '2147483647';
        btn.className = 'fixed bottom-5 left-5 px-4 py-2.5 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold shadow-xl flex items-center gap-2 transition cursor-pointer border border-white/20';
        btn.innerHTML = `<i class="fa-solid fa-arrow-left"></i> <span>Kabinetga qaytish (${escapeHTML(sourceLabel)})</span>`;
        btn.addEventListener('click', () => {
            removeBackToCabinetFloatingBtn();
            window.openUserCabinetModal('overview');
        });
        document.body.appendChild(btn);
    }

    function removeBackToCabinetFloatingBtn() {
        const existing = document.getElementById('bogbonBackToCabinetBtn');
        if (existing) existing.remove();
    }

    window.openUserAgroCalendar = function () {
        const fromCab = Boolean(currentUser);
        window.closeUserCabinetModal();
        window.closeProfileDropdown();

        const fnCandidates = ['openAgroCalendarModal', 'openAgroCalendar', 'showAgroCalendar', 'toggleAgroCalendar'];
        for (const fnName of fnCandidates) {
            if (typeof window[fnName] === 'function') {
                window[fnName]();
                if (fromCab) showBackToCabinetFloatingBtn('Agro-Kalendar');
                return;
            }
        }

        const calBtn = Array.from(document.querySelectorAll('button, a, div[role="button"]')).find(el => {
            if (el.closest('#headerUserCabinetWrap, #userCabinetModal')) return false;
            const txt = (el.textContent || '').trim().toLowerCase();
            const oc = (el.getAttribute('onclick') || '').toLowerCase();
            return txt.includes('agro-kalendar') || txt.includes('kalendar') || oc.includes('calendar');
        });
        if (calBtn) {
            calBtn.click();
            if (fromCab) showBackToCabinetFloatingBtn('Agro-Kalendar');
        }
    };

    window.openUserAiAgronom = function () {
        const fromCab = Boolean(currentUser);
        window.closeUserCabinetModal();
        window.closeProfileDropdown();

        const fnCandidates = ['openAiAgronomModal', 'openAiAgronom', 'openAgroChatModal', 'openAgroChat', 'openDiagnoseModal'];
        for (const fnName of fnCandidates) {
            if (typeof window[fnName] === 'function') {
                window[fnName]();
                if (fromCab) showBackToCabinetFloatingBtn('AI Agronom');
                return;
            }
        }

        const aiBtn = Array.from(document.querySelectorAll('button, a, div[role="button"]')).find(el => {
            if (el.closest('#headerUserCabinetWrap, #userCabinetModal')) return false;
            const txt = (el.textContent || '').trim().toLowerCase();
            const oc = (el.getAttribute('onclick') || '').toLowerCase();
            if (txt.includes('kalendar') || oc.includes('calendar')) return false;
            return txt === 'ai agronom' || txt.includes('ai agronom') || oc.includes('agrochat') || oc.includes('diagnose');
        });
        if (aiBtn) {
            aiBtn.click();
            if (fromCab) showBackToCabinetFloatingBtn('AI Agronom');
        }
    };

    function injectHeaderProfileButton() {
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
                 style="display:none;background-color:#ffffff;opacity:1;backdrop-filter:none;border:1px solid #E2E8F0;box-shadow:0 20px 45px rgba(15,23,42,0.22);z-index:2147483647;"
                 class="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-[calc(100%+10px)] w-64 rounded-2xl p-2">
                <div id="headerUserDropdownInner" style="background-color:#ffffff;"></div>
            </div>
        `;

        if (cartBtn && cartBtn.nextSibling) {
            targetContainer.insertBefore(wrap, cartBtn.nextSibling);
        } else {
            targetContainer.appendChild(wrap);
        }

        document.getElementById('headerUserCabinetBtn').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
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
        const box = document.getElementById('headerUserDropdownInner');
        if (!box) return;

        if (!currentUser) {
            box.innerHTML = `
                <div class="p-3 text-center space-y-2.5 bg-white rounded-xl">
                    <div class="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-emerald-600 mx-auto flex items-center justify-center text-lg">
                        <i class="fa-solid fa-user-shield"></i>
                    </div>
                    <div>
                        <div class="text-xs font-black text-slate-900">Shaxsiy kabinet</div>
                        <div class="text-[11px] text-slate-500">Telefon raqam va parol bilan kiring</div>
                    </div>
                    <button type="button" id="ddLoginBtn"
                            class="w-full py-2 px-3 rounded-xl bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs font-extrabold transition cursor-pointer">
                        Kirish
                    </button>
                    <button type="button" id="ddRegisterBtn"
                            class="w-full py-2 px-3 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold transition cursor-pointer">
                        Ro‘yxatdan o‘tish
                    </button>
                </div>
            `;
            document.getElementById('ddLoginBtn')?.addEventListener('click', () => window.openAuthModal('login'));
            document.getElementById('ddRegisterBtn')?.addEventListener('click', () => window.openAuthModal('register'));
        }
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
                    <button type="button" id="cabCloseModalBtn" aria-label="Yopish"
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
        document.getElementById('cabCloseModalBtn')?.addEventListener('click', () => window.closeUserCabinetModal());
        return modal;
    }

    function isCabinetModalOpen() {
        const m = document.getElementById('userCabinetModal');
        return Boolean(m && !m.classList.contains('hidden'));
    }

    window.openAuthModal = function (mode) {
        if (currentUser) {
            window.openUserCabinetModal('overview');
            return;
        }
        if (mode === 'login' || mode === 'register') authMode = mode;
        window.openUserCabinetModal('overview');
    };

    window.openUserCabinetModal = async function (tabName) {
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

    window.logoutBogbonUser = async function () {
        const sb = getSupabase();
        if (sb && sb.auth) {
            try { await sb.auth.signOut(); } catch (e) {}
        }
        currentUser = null;
        userOrders = [];
        authMode = 'login';
        localStorage.removeItem(FAVORITES_KEY);
        syncHeaderProfileUI();
        syncAllHeartButtons();
        removeBackToCabinetFloatingBtn();
        window.closeProfileDropdown();
        window.closeUserCabinetModal();
        notify('Hisobdan chiqildi');
    };

    // Ro'yxatdan o'tish: Telefon raqami + Parol (Kodsiz, darhol Supabase Auth sessiyasi yaratiladi)
    async function submitRegisterForm(e) {
        e.preventDefault();
        const sb = getSupabase();
        if (!sb || !sb.auth) {
            notify('Supabase ulanmagan');
            return;
        }

        const fullName = (document.getElementById('regNameInput')?.value || '').trim();
        const phone = normalizePhone(document.getElementById('regPhoneInput')?.value || '');
        const region = (document.getElementById('regRegionInput')?.value || 'Samarqand, Jomboy').trim();
        const password = (document.getElementById('regPasswordInput')?.value || '').trim();
        const btn = document.getElementById('regSubmitBtn');

        if (!fullName || phone.length < 13) {
            notify('Ism-familiya va to‘g‘ri telefon raqamini (+998...) kiriting');
            return;
        }
        if (password.length < 6) {
            notify('Kamida 6 belgidan iborat parol kiriting');
            return;
        }

        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Akkaunt yaratilmoqda...';
        }

        try {
            const authEmail = phoneToAuthEmail(phone);
            const { data, error } = await sb.auth.signUp({
                email: authEmail,
                password,
                options: {
                    data: { full_name: fullName, phone, region }
                }
            });

            if (error) {
                if (String(error.message || '').toLowerCase().includes('already registered')) {
                    notify('Bu telefon raqami allaqachon ro‘yxatdan o‘tgan. "Kirish" bo‘limidan kiring');
                } else {
                    notify(error.message || 'Ro‘yxatdan o‘tishda xato yuz berdi');
                }
                return;
            }

            if (data && data.session) {
                await syncAuthSession();
                await fetchUserOrders();
                notify(`Xush kelibsiz, ${fullName}! Akkaunt yaratildi`);
                renderCabinetModalBody();
            } else {
                notify('Supabase Auth da "Confirm email" ni o‘chirib saqlang');
            }
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Ro‘yxatdan o‘tish';
            }
        }
    }

    // Kirish: Telefon raqami + Parol
    async function submitLoginForm(e) {
        e.preventDefault();
        const sb = getSupabase();
        if (!sb || !sb.auth) {
            notify('Supabase ulanmagan');
            return;
        }

        const phone = normalizePhone(document.getElementById('loginPhoneInput')?.value || '');
        const password = (document.getElementById('loginPasswordInput')?.value || '').trim();
        const btn = document.getElementById('loginSubmitBtn');

        if (phone.length < 13 || !password) {
            notify('Telefon raqami (+998...) va parolni kiriting');
            return;
        }

        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Kirilmoqda...';
        }

        try {
            const authEmail = phoneToAuthEmail(phone);
            const { error } = await sb.auth.signInWithPassword({ email: authEmail, password });
            if (error) {
                notify('Telefon raqam yoki parol noto‘g‘ri');
                return;
            }
            await syncAuthSession();
            await fetchUserOrders();
            notify(`Xush kelibsiz, ${currentUser?.full_name || ''}!`);
            renderCabinetModalBody();
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Kirish';
            }
        }
    }

    async function submitProfileUpdate(e) {
        e.preventDefault();
        if (!currentUser) return;
        const sb = getSupabase();
        const full_name = (document.getElementById('cabSetName')?.value || '').trim();
        const region = (document.getElementById('cabSetRegion')?.value || '').trim();
        if (!full_name) return;

        if (sb) {
            const { error } = await sb.from('user_profiles')
                .update({ full_name, region, updated_at: new Date().toISOString() })
                .eq('id', currentUser.id);
            if (error) {
                notify('Saqlashda xato: ' + error.message);
                return;
            }
        }

        currentUser.full_name = full_name;
        currentUser.region = region;
        syncHeaderProfileUI();
        notify('Profil ma’lumotlari saqlandi');
        renderCabinetModalBody();
    }

    function renderCabinetModalBody() {
        const body = document.getElementById('userCabinetBody');
        if (!body) return;

        if (!currentUser) {
            if (authMode === 'register') {
                body.innerHTML = `
                    <div class="max-w-md mx-auto py-2 space-y-4">
                        <div class="flex rounded-2xl bg-white p-1 border border-[#EADCC5]">
                            <button type="button" id="tabToLoginBtn" class="flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-600 cursor-pointer">Kirish</button>
                            <button type="button" id="tabToRegBtn" class="flex-1 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white cursor-pointer">Ro‘yxatdan o‘tish</button>
                        </div>

                        <form id="bogbonRegisterForm" style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-5 space-y-3 shadow-xs">
                            <h3 class="text-base font-black text-slate-900">Yangi hisob ochish</h3>
                            <p class="text-[11px] text-slate-500">Telefon raqamingiz va parolingizni kiriting — darhol shaxsiy kabinetga o‘tasiz.</p>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Ism va familiyangiz *</label>
                                <input type="text" id="regNameInput" required placeholder="Javlon Kamolov"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Telefon raqamingiz *</label>
                                <input type="tel" id="regPhoneInput" required value="+998" placeholder="+998 90 123 45 67"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Parol o‘rnating (kamida 6 belgi) *</label>
                                <input type="password" id="regPasswordInput" required minlength="6" placeholder="••••••••"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <div>
                                <label class="block text-xs font-extrabold text-slate-700 mb-1">Hudud / Tuman</label>
                                <input type="text" id="regRegionInput" value="Samarqand, Jomboy"
                                       class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                            </div>

                            <button type="submit" id="regSubmitBtn"
                                    class="w-full py-3 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-sm font-extrabold shadow-md transition cursor-pointer">
                                Ro‘yxatdan o‘tish
                            </button>
                        </form>
                    </div>
                `;

                document.getElementById('tabToLoginBtn')?.addEventListener('click', () => { authMode = 'login'; renderCabinetModalBody(); });
                document.getElementById('bogbonRegisterForm')?.addEventListener('submit', submitRegisterForm);
                return;
            }

            body.innerHTML = `
                <div class="max-w-md mx-auto py-2 space-y-4">
                    <div class="flex rounded-2xl bg-white p-1 border border-[#EADCC5]">
                        <button type="button" id="tabLoginActive" class="flex-1 py-2 rounded-xl text-xs font-extrabold bg-[#FF6400] text-white cursor-pointer">Kirish</button>
                        <button type="button" id="tabRegSwitch" class="flex-1 py-2 rounded-xl text-xs font-extrabold text-slate-600 cursor-pointer">Ro‘yxatdan o‘tish</button>
                    </div>

                    <form id="bogbonLoginForm" style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-5 space-y-3.5 shadow-xs">
                        <div class="text-center space-y-1">
                            <h3 class="text-base font-black text-slate-900">Shaxsiy kabinetga kirish</h3>
                            <p class="text-[11px] text-slate-500">Telefon raqam va parolingiz bilan kiring</p>
                        </div>

                        <div>
                            <label class="block text-xs font-extrabold text-slate-700 mb-1">Telefon raqamingiz *</label>
                            <input type="tel" id="loginPhoneInput" required value="+998" placeholder="+998 90 123 45 67"
                                   class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                        </div>

                        <div>
                            <label class="block text-xs font-extrabold text-slate-700 mb-1">Parol *</label>
                            <input type="password" id="loginPasswordInput" required placeholder="Parolingizni kiriting"
                                   class="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] text-sm font-semibold outline-none focus:border-[#FF6400]">
                        </div>

                        <button type="submit" id="loginSubmitBtn"
                                class="w-full py-3 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-sm font-extrabold shadow-md transition cursor-pointer">
                            Kirish
                        </button>
                    </form>
                </div>
            `;

            document.getElementById('tabRegSwitch')?.addEventListener('click', () => { authMode = 'register'; renderCabinetModalBody(); });
            document.getElementById('bogbonLoginForm')?.addEventListener('submit', submitLoginForm);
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
                            <button type="button" data-cab-tab="${n.id}"
                                    class="cab-nav-btn w-full px-3 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${isAct ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-800 hover:bg-[#FFF7ED]'}">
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

                <button type="button" id="cabLogoutSideBtn"
                        class="w-full py-2.5 px-4 rounded-2xl bg-white border border-rose-200 hover:bg-[#FFF1F2] text-rose-600 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
                    <i class="fa-solid fa-right-from-bracket"></i> Hisobdan chiqish
                </button>
            </aside>
        `;

        let contentHtml = '';

        if (activeTab === 'overview') {
            contentHtml = `
                <div class="space-y-4">
                    <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
                        <div class="flex items-center gap-3.5">
                            <div id="cabAvatarUploadTrigger" title="Profil rasmini o‘zgartirish"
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
                                <div class="text-xs font-semibold text-slate-500 mt-0.5">${escapeHTML(currentUser.phone)} • ${escapeHTML(currentUser.region)}</div>
                                <button type="button" id="cabAvatarLinkBtn" class="mt-1 text-[11px] font-extrabold text-[#FF6400] hover:underline cursor-pointer">
                                    Rasmni yuklash / almashtirish
                                </button>
                            </div>
                        </div>

                        <div class="flex items-center gap-2.5 flex-wrap">
                            <button type="button" id="cabStatCartBtn"
                                    class="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6400] flex items-center gap-2.5 cursor-pointer transition">
                                <span class="w-9 h-9 rounded-xl bg-[#ECFDF5] text-emerald-600 flex items-center justify-center text-sm shrink-0">
                                    <i class="fa-solid fa-cart-shopping"></i>
                                </span>
                                <div class="text-left">
                                    <div class="text-sm font-black text-slate-900 leading-none">${cartCount}</div>
                                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Savat</div>
                                </div>
                            </button>

                            <button type="button" data-cab-tab="favorites"
                                    class="cab-nav-btn px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-rose-400 flex items-center gap-2.5 cursor-pointer transition">
                                <span class="w-9 h-9 rounded-xl bg-[#FFF1F2] text-rose-500 flex items-center justify-center text-sm shrink-0">
                                    <i class="fa-solid fa-heart"></i>
                                </span>
                                <div class="text-left">
                                    <div class="text-sm font-black text-slate-900 leading-none">${favProducts.length}</div>
                                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Sevimli</div>
                                </div>
                            </button>

                            <button type="button" data-cab-tab="orders"
                                    class="cab-nav-btn px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-[#FF6400] flex items-center gap-2.5 cursor-pointer transition">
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
                                <button type="button" data-cab-tab="orders" class="cab-nav-btn text-[11px] font-extrabold text-[#FF6400] hover:underline cursor-pointer">Barchasi →</button>
                            </div>
                            ${lastOrder ? `
                                <div class="p-3 rounded-xl bg-[#FBF8F1] border border-[#EADCC5] space-y-1.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-xs font-black text-slate-900">Buyurtma #${escapeHTML(String(lastOrder.id).slice(0, 6))}</span>
                                        <span class="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700 text-[10px] font-extrabold">${escapeHTML(lastOrder.status || 'Qabul qilindi')}</span>
                                    </div>
                                    <div class="text-xs font-extrabold text-[#FF6400]">${Number(lastOrder.total_price || lastOrder.total || 0).toLocaleString('uz-UZ')} so‘m</div>
                                </div>
                                <button type="button" data-repeat-idx="0"
                                        class="repeat-order-btn w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer">
                                    <i class="fa-solid fa-rotate-right"></i> Buyurtmani takrorlash
                                </button>
                            ` : `<div class="py-6 text-center text-xs text-slate-500">Hozircha buyurtmalar mavjud emas</div>`}
                        </div>

                        <div class="rounded-2xl p-4 bg-gradient-to-br from-emerald-700 to-emerald-900 text-white flex flex-col justify-between space-y-3 shadow-xs">
                            <div class="space-y-1">
                                <span class="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold">Agro-Kalendar & AI Agronom</span>
                                <h4 class="text-base font-black leading-snug">Bog‘bon bilan hosildorlik sari!</h4>
                                <p class="text-xs text-emerald-100 leading-relaxed">Ekin maydonlaringizni rejalashtiring yoki AI Agronomdan tavsiya oling.</p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <button type="button" id="cabOpenCalCardBtn"
                                        class="px-3.5 py-2 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition cursor-pointer">
                                    <i class="fa-solid fa-calendar-check"></i> Agro-Kalendar
                                </button>
                                <button type="button" id="cabOpenAiCardBtn"
                                        class="px-3.5 py-2 rounded-full bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition cursor-pointer">
                                    <i class="fa-solid fa-robot"></i> AI Agronom
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else if (activeTab === 'orders') {
            contentHtml = `
                <div style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-4 space-y-3 shadow-2xs">
                    <h3 class="text-sm font-black text-slate-900">Buyurtmalarim tarixi (${userOrders.length})</h3>
                    ${isLoadingOrders ? `<p class="text-xs text-slate-500 py-8 text-center">Yuklanmoqda...</p>` : (
                        userOrders.length ? userOrders.map((ord, idx) => `
                            <div class="p-3.5 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5] flex flex-wrap items-center justify-between gap-3">
                                <div class="space-y-1">
                                    <div class="flex items-center gap-2">
                                        <span class="text-xs font-black text-slate-900">Buyurtma #${escapeHTML(String(ord.id).slice(0, 8))}</span>
                                        <span class="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700 text-[10px] font-extrabold">${escapeHTML(ord.status || 'Yangi')}</span>
                                    </div>
                                    <div class="text-sm font-black text-[#FF6400]">${Number(ord.total_price || ord.total || 0).toLocaleString('uz-UZ')} so‘m</div>
                                </div>
                                <button type="button" data-repeat-idx="${idx}"
                                        class="repeat-order-btn px-4 py-2 rounded-full bg-[#431407] hover:bg-[#FF6400] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer">
                                    <i class="fa-solid fa-rotate-right"></i> Takrorlash
                                </button>
                            </div>
                        `).join('') : `<p class="text-xs text-slate-500 py-10 text-center">Buyurtmalar topilmadi.</p>`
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
                                        <button type="button" data-fav-add-id="${escapeHTML(p.id)}" data-fav-add-cat="${escapeHTML(p._catKey)}"
                                                class="fav-add-cart-btn flex-1 py-2 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-[11px] font-extrabold cursor-pointer">
                                            Savatga qo‘shish
                                        </button>
                                        <button type="button" data-fav-del-id="${escapeHTML(p.id)}" data-fav-del-name="${escapeHTML(p.name)}"
                                                class="fav-del-btn w-8 h-8 rounded-full bg-[#FFF1F2] text-rose-600 flex items-center justify-center text-xs cursor-pointer" title="Olib tashlash">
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
                        <p class="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">Onlayn to‘lov tizimi tez kunda ishga tushiriladi.</p>
                    </div>
                </div>
            `;
        } else if (activeTab === 'settings') {
            contentHtml = `
                <form id="bogbonProfileSettingsForm" style="background-color:#ffffff;" class="border border-[#EADCC5] rounded-2xl p-5 space-y-4 max-w-lg shadow-2xs">
                    <h3 class="text-sm font-black text-slate-900">Profil sozlamalari va rasm</h3>
                    <div class="flex items-center gap-4 p-3 rounded-2xl bg-[#FBF8F1] border border-[#EADCC5]">
                        <div class="w-16 h-16 rounded-2xl overflow-hidden border border-[#FDBA74] shrink-0">
                            ${renderAvatarHTML(currentUser, 'w-full h-full', 'text-2xl')}
                        </div>
                        <div class="space-y-1.5">
                            <div class="text-xs font-black text-slate-800">Profil rasmi</div>
                            <div class="flex flex-wrap items-center gap-2">
                                <button type="button" id="setPickAvatarBtn"
                                        class="px-3.5 py-1.5 rounded-full bg-[#FF6400] hover:bg-[#e55a00] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                                    <i class="fa-solid fa-camera"></i> Rasm tanlash
                                </button>
                                ${currentUser.avatar_url ? `
                                    <button type="button" id="setRemoveAvatarBtn"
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
                        <label class="block text-xs font-extrabold text-slate-700 mb-1">Telefon raqami (o‘zgarmas ID)</label>
                        <input type="text" value="${escapeHTML(currentUser.phone)}" disabled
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

        body.querySelectorAll('.cab-nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-cab-tab');
                if (tab === 'calendar') window.openUserAgroCalendar();
                else if (tab === 'agronom') window.openUserAiAgronom();
                else {
                    activeTab = tab;
                    renderCabinetModalBody();
                }
            });
        });

        body.querySelectorAll('.repeat-order-btn').forEach(btn => {
            btn.addEventListener('click', () => window.repeatUserOrder(Number(btn.getAttribute('data-repeat-idx'))));
        });

        body.querySelectorAll('.fav-add-cart-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-fav-add-id');
                const cat = btn.getAttribute('data-fav-add-cat');
                if (typeof window.addItemToCart === 'function') window.addItemToCart(id, cat);
                notify('Savatga qo‘shildi');
            });
        });

        body.querySelectorAll('.fav-del-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                window.toggleBogbonFavorite(
                    btn.getAttribute('data-fav-del-id'),
                    btn.getAttribute('data-fav-del-name')
                );
            });
        });

        document.getElementById('cabLogoutSideBtn')?.addEventListener('click', () => window.logoutBogbonUser());
        document.getElementById('cabAvatarUploadTrigger')?.addEventListener('click', () => window.triggerAvatarFilePicker());
        document.getElementById('cabAvatarLinkBtn')?.addEventListener('click', () => window.triggerAvatarFilePicker());
        document.getElementById('setPickAvatarBtn')?.addEventListener('click', () => window.triggerAvatarFilePicker());
        document.getElementById('setRemoveAvatarBtn')?.addEventListener('click', () => window.removeBogbonAvatar());
        document.getElementById('cabOpenCalCardBtn')?.addEventListener('click', () => window.openUserAgroCalendar());
        document.getElementById('cabOpenAiCardBtn')?.addEventListener('click', () => window.openUserAiAgronom());
        document.getElementById('cabStatCartBtn')?.addEventListener('click', () => {
            window.closeUserCabinetModal();
            if (typeof window.openCartModal === 'function') window.openCartModal();
        });
        document.getElementById('bogbonProfileSettingsForm')?.addEventListener('submit', submitProfileUpdate);
    }

    function syncAllHeartButtons() {
        const favs = getFavoritesIds();
        document.querySelectorAll('[aria-label="Istaklarga"], .wishlist-btn').forEach(btn => {
            const icon = btn.querySelector('i');
            if (!icon) return;
            const prodId = btn.dataset.productId || btn.getAttribute('data-id');
            if (!prodId) return;
            if (favs.includes(String(prodId))) {
                icon.classList.remove('fa-regular');
                icon.classList.add('fa-solid', 'text-rose-500');
            } else {
                icon.classList.remove('fa-solid', 'text-rose-500');
                icon.classList.add('fa-regular');
            }
        });
    }

    function attachOneTimeCheckoutAutofill() {
        document.addEventListener('click', (e) => {
            if (!currentUser || checkoutAutofilledOnce) return;
            if (e.target.closest('button[onclick*="openCartModal"], #headerCartBtn')) {
                setTimeout(() => {
                    const nameInp = document.querySelector('#orderName, #customerName');
                    const phoneInp = document.querySelector('#orderPhone, #customerPhone');
                    if (nameInp && !nameInp.value.trim() && currentUser.full_name) {
                        nameInp.value = currentUser.full_name;
                    }
                    if (phoneInp && (!phoneInp.value.trim() || phoneInp.value.trim() === '+998') && currentUser.phone) {
                        phoneInp.value = currentUser.phone;
                    }
                    checkoutAutofilledOnce = true;
                }, 150);
            }
        });
    }

    async function initUserCabinet() {
        injectHeaderProfileButton();
        await syncAuthSession();
        attachOneTimeCheckoutAutofill();

        const sb = getSupabase();
        if (sb && sb.auth) {
            sb.auth.onAuthStateChange(async () => {
                await syncAuthSession();
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUserCabinet);
    } else {
        initUserCabinet();
    }
})();
