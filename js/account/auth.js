// js/account/auth.js
window.BogbonAuth = (function () {
    const SUPABASE_URL = 'https://alacbszhbnddzfzwtbuy.supabase.co';
    // O'zingizning anon public key'ingizni qo'ying (index.html dagi bilan bir xil):
    const SUPABASE_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFsYWNic3poYm5kZHpmend0YnV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwODk4NTMsImV4cCI6MjExMDY2NTg1M30.3jxofoKuW8gYjKSo2NQTvy2_POvieY-aNMh_7Iv4I6c || '';

    function getClient() {
        if (window.supabaseClient) return window.supabaseClient;
        if (window.supabase && SUPABASE_KEY) {
            window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
            return window.supabaseClient;
        }
        return null;
    }

    function normalizePhone(raw) {
        const digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('998') && digits.length >= 12) return '+' + digits.slice(0, 12);
        if (digits.length === 9) return '+998' + digits;
        return '+' + digits;
    }

    function phoneToAuthEmail(phone) {
        const digits = normalizePhone(phone).replace(/\D/g, '');
        return `bogbon.${digits}@gmail.com`;
    }

    // Himoyalangan sahifalar uchun (dashboard, orders, settings...)
    async function requireAuth() {
        const sb = getClient();
        if (!sb) return null;
        const { data: { session } } = await sb.auth.getSession();
        if (!session || !session.user) {
            window.location.href = '/account/login.html';
            return null;
        }
        return session.user;
    }

    // Agar allaqachon kirgan bo'lsa, login/register sahifasidan dashboardga o'tkazish
    async function redirectIfLoggedIn() {
        const sb = getClient();
        if (!sb) return;
        const { data: { session } } = await sb.auth.getSession();
        if (session && session.user) {
            window.location.href = '/account/dashboard.html';
        }
    }

    async function registerUser({ fullName, phone, region, password }) {
        const sb = getClient();
        const normPhone = normalizePhone(phone);
        if (!fullName || normPhone.length < 13) {
            throw new Error('Ism-familiya va to‘g‘ri telefon raqamini (+998...) kiriting');
        }
        if (!password || password.length < 6) {
            throw new Error('Parol kamida 6 ta belgidan iborat bo‘lishi kerak');
        }

        const email = phoneToAuthEmail(normPhone);
        const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: fullName, phone: normPhone, region: region || 'Samarqand, Jomboy' }
            }
        });

        if (error) {
            if (String(error.message).toLowerCase().includes('already registered')) {
                throw new Error('Bu telefon raqami allaqachon ro‘yxatdan o‘tgan. Kirish sahifasidan kiring.');
            }
            throw error;
        }

        if (data?.user) {
            await sb.from('user_profiles').upsert([{
                id: data.user.id,
                full_name: fullName,
                phone: normPhone,
                region: region || 'Samarqand, Jomboy',
                favorites: []
            }]);
        }

        return data;
    }

    async function loginUser({ phone, password }) {
        const sb = getClient();
        const normPhone = normalizePhone(phone);
        if (normPhone.length < 13 || !password) {
            throw new Error('Telefon raqami va parolni kiriting');
        }

        const email = phoneToAuthEmail(normPhone);
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
            throw new Error('Telefon raqami yoki parol noto‘g‘ri');
        }
        return data;
    }

    async function logoutUser() {
        const sb = getClient();
        if (sb) await sb.auth.signOut();
        window.location.href = '/index.html';
    }

    async function getProfile(userId) {
        const sb = getClient();
        const { data } = await sb.from('user_profiles').select('*').eq('id', userId).maybeSingle();
        return data;
    }

    return {
        getClient,
        normalizePhone,
        requireAuth,
        redirectIfLoggedIn,
        registerUser,
        loginUser,
        logoutUser,
        getProfile
    };
})();
// js/account/auth.js
window.BogbonAuth = (function () {
    const SUPABASE_URL = 'https://alacbszhbnddzfzwtbuy.supabase.co';
    const SUPABASE_KEY = window.SUPABASE_ANON_KEY || 'SIZNING_ANON_KEY_SHU_YERGA';

    function getClient() {
        if (window.supabaseClient) return window.supabaseClient;
        if (window.supabase && SUPABASE_KEY && SUPABASE_KEY.startsWith('eyJ')) {
            window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
            return window.supabaseClient;
        }
        return null;
    }

    function normalizePhone(raw) {
        const digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('998') && digits.length >= 12) return '+' + digits.slice(0, 12);
        if (digits.length === 9) return '+998' + digits;
        return '+' + digits;
    }

    function phoneToAuthEmail(phone) {
        const digits = normalizePhone(phone).replace(/\D/g, '');
        return `bogbon.${digits}@gmail.com`;
    }

    async function requireAuth() {
        const sb = getClient();
        if (!sb) return null;
        const { data: { session } } = await sb.auth.getSession();
        if (!session || !session.user) {
            window.location.href = '/account/login.html';
            return null;
        }
        return session.user;
    }

    async function redirectIfLoggedIn() {
        const sb = getClient();
        if (!sb) return;
        const { data: { session } } = await sb.auth.getSession();
        if (session && session.user) {
            window.location.href = '/account/dashboard.html';
        }
    }

    async function registerUser({ fullName, phone, region, password }) {
        const sb = getClient();
        if (!sb) throw new Error('Supabase ulanmagan');

        const normPhone = normalizePhone(phone);
        if (!fullName || normPhone.length < 13) {
            throw new Error('Ism-familiya va to‘g‘ri telefon raqamini (+998...) kiriting');
        }
        if (!password || password.length < 6) {
            throw new Error('Parol kamida 6 ta belgidan iborat bo‘lishi kerak');
        }

        const email = phoneToAuthEmail(normPhone);
        const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: fullName, phone: normPhone, region: region || 'Samarqand, Jomboy' }
            }
        });

        if (error) {
            if (String(error.message).toLowerCase().includes('already registered')) {
                throw new Error('Bu telefon raqami allaqachon ro‘yxatdan o‘tgan. Kirish sahifasidan kiring.');
            }
            throw error;
        }

        if (data && data.user) {
            await sb.from('user_profiles').upsert([{
                id: data.user.id,
                full_name: fullName,
                phone: normPhone,
                region: region || 'Samarqand, Jomboy',
                favorites: []
            }]);
        }

        return data;
    }

    async function loginUser({ phone, password }) {
        const sb = getClient();
        if (!sb) throw new Error('Supabase ulanmagan');

        const normPhone = normalizePhone(phone);
        if (normPhone.length < 13 || !password) {
            throw new Error('Telefon raqami va parolni kiriting');
        }

        const email = phoneToAuthEmail(normPhone);
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
            throw new Error('Telefon raqami yoki parol noto‘g‘ri');
        }
        return data;
    }

    async function logoutUser() {
        const sb = getClient();
        if (sb) await sb.auth.signOut();
        window.location.href = '/index.html';
    }

    async function getProfile(userId) {
        const sb = getClient();
        if (!sb) return null;
        const { data } = await sb.from('user_profiles').select('*').eq('id', userId).maybeSingle();
        return data;
    }

    return {
        getClient,
        normalizePhone,
        requireAuth,
        redirectIfLoggedIn,
        registerUser,
        loginUser,
        logoutUser,
        getProfile
    };
})();

// Bosh sahifa headeriga "Kabinet" tugmasini qo'yish va logotipni bosiladigan qilish
(async function initHeaderNavigation() {
    function fixBrandLogo(header) {
        const logoEl = Array.from(header.querySelectorAll('a, div, button, span')).find(el => {
            const txt = (el.textContent || '').trim().toLowerCase();
            return txt.includes("bog'bon") || txt.includes("bog‘bon");
        });
        if (!logoEl) return;

        const clickableLogo = logoEl.closest('a, button') || logoEl;
        clickableLogo.style.cursor = 'pointer';
        clickableLogo.style.pointerEvents = 'auto';
        clickableLogo.style.position = 'relative';
        clickableLogo.style.zIndex = '20';

        if (clickableLogo.tagName === 'A') {
            clickableLogo.setAttribute('href', '/index.html');
        }

        clickableLogo.addEventListener('click', (e) => {
            const isHome = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
            if (isHome) {
                e.preventDefault();
                if (typeof window.resetFiltersAndShowAll === 'function') {
                    window.resetFiltersAndShowAll();
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                window.location.href = '/index.html';
            }
        });
    }

    function mountCabinetButton(header) {
        if (document.getElementById('headerCabinetLink')) {
            return document.getElementById('headerCabinetLink');
        }

        const cartBtn = header.querySelector('button[onclick*="openCartModal"], #headerCartBtn');
        const parent = cartBtn ? cartBtn.parentElement : null;
        if (!parent) return null;

        const link = document.createElement('a');
        link.id = 'headerCabinetLink';
        link.href = '/account/login.html';
        link.style.position = 'relative';
        link.style.zIndex = '20';
        link.className = 'h-9 sm:h-10 px-3 rounded-full bg-white hover:bg-[#FFF3E6] border border-[#EADCC5] text-[#431407] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition shrink-0 cursor-pointer';
        link.innerHTML = `
            <span id="headerCabinetAvatar" class="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                <i class="fa-solid fa-user"></i>
            </span>
            <span id="headerCabinetLabel" class="hidden sm:inline">Kabinet</span>
        `;

        if (cartBtn.nextSibling) {
            parent.insertBefore(link, cartBtn.nextSibling);
        } else {
            parent.appendChild(link);
        }
        return link;
    }

    const run = async () => {
        const header = document.getElementById('mainHeader');
        if (!header) return;

        fixBrandLogo(header);
        const link = mountCabinetButton(header);
        if (!link || !window.BogbonAuth) return;

        const sb = BogbonAuth.getClient();
        if (!sb) return;

        try {
            const { data: { session } } = await sb.auth.getSession();
            if (session && session.user) {
                const fullName = session.user.user_metadata?.full_name || 'Kabinet';
                const firstName = fullName.trim().split(' ')[0];
                link.href = '/account/dashboard.html';
                const lbl = document.getElementById('headerCabinetLabel');
                const av = document.getElementById('headerCabinetAvatar');
                if (lbl) lbl.textContent = firstName;
                if (av) {
                    av.textContent = firstName.charAt(0).toUpperCase();
                    av.className = 'w-5 h-5 rounded-full bg-[#FF6400] text-white flex items-center justify-center text-[10px] font-black shrink-0';
                }
            }
        } catch (e) {}
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }
})();
