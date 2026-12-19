// js/account/auth.js
var BOGBON_SB_URL = window.SUPABASE_URL || 'https://alacbszhbnddzfzwtbuy.supabase.co';
var BOGBON_SB_KEY = window.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFsYWNic3poYm5kZHpmend0YnV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwODk4NTMsImV4cCI6MjExMDY2NTg1M30.3jxofoKuW8gYjKSo2NQTvy2_POvieY-aNMh_7Iv4I6c';

window.BogbonAuth = (function () {
    function getClient() {
        if (window.supabaseClient) return window.supabaseClient;
        if (window._supabase) return window._supabase;
        if (window.sb) return window.sb;

        if (window.supabase && typeof window.supabase.createClient === 'function') {
            window.supabaseClient = window.supabase.createClient(BOGBON_SB_URL, BOGBON_SB_KEY);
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

    async function getSessionUser() {
        const sb = getClient();
        if (!sb) return null;
        const { data: { session }, error } = await sb.auth.getSession();
        if (error) {
            console.warn('[BogbonAuth] getSession error:', error.message);
            return null;
        }
        return session && session.user ? session.user : null;
    }

    async function requireAuth() {
        const sb = getClient();
        if (!sb) {
            console.error('[BogbonAuth] Supabase SDK yuklanmagan.');
            return null;
        }
        const { data: { session } } = await sb.auth.getSession();
        if (!session || !session.user) {
            window.location.href = '/account/login.html';
            return null;
        }
        return session.user;
    }

    async function redirectIfLoggedIn() {
        const user = await getSessionUser();
        if (user) {
            window.location.href = '/account/dashboard.html';
        }
    }

    async function registerUser({ fullName, phone, region, password }) {
        const sb = getClient();
        if (!sb) throw new Error('Supabase SDK yuklanmagan. Sahifani yangilang.');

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

        if (data && data.user && data.session) {
            const { error: profErr } = await sb.from('user_profiles').upsert([{
                id: data.user.id,
                full_name: fullName,
                phone: normPhone,
                region: region || 'Samarqand, Jomboy',
                favorites: []
            }]);
            if (profErr) console.warn('[BogbonAuth] user_profiles upsert error:', profErr.message);
        }

        return data;
    }

    async function loginUser({ phone, password }) {
        const sb = getClient();
        if (!sb) throw new Error('Supabase SDK yuklanmagan. Sahifani yangilang.');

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
        if (sb) {
            try { await sb.auth.signOut(); } catch (e) { console.warn('[BogbonAuth] signOut:', e); }
        }
        try {
            localStorage.removeItem('bogbon_auth_session');
            localStorage.removeItem('bogbon_user_profile_v1');
            if (window.BogbonFavorites?.clearLocal) {
                window.BogbonFavorites.clearLocal();
            } else {
                localStorage.removeItem('bogbon_favorites_v1');
            }
        } catch (_) {}
        window.location.href = '/index.html';
    }

  function safeAvatarValue(val) {
        if (val === null || val === '') return null;
        const s = String(val).trim();
        if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 200000) return s;
        if (/^(https:\/\/|\/)/i.test(s)) return s;
        return undefined;
    }

    async function getProfile(userId) {
        const sb = getClient();
        if (!sb || !userId) return null;
        const { data, error } = await sb
            .from('user_profiles')
            .select('id, full_name, phone, region, favorites, avatar_url')
            .eq('id', userId)
            .maybeSingle();
        if (error) {
            console.warn('[BogbonAuth] getProfile error:', error.message);
            return null;
        }
        return data;
    }

    async function updateProfile(userId, patch = {}) {
        const sb = getClient();
        if (!sb || !userId) throw new Error('Sessiya yoki Supabase ulanishi topilmadi.');

        const allowed = {};
        if (typeof patch.full_name === 'string') allowed.full_name = patch.full_name.trim();
        if (typeof patch.phone === 'string') allowed.phone = normalizePhone(patch.phone);
        if (typeof patch.region === 'string') allowed.region = patch.region.trim();
        if (Array.isArray(patch.favorites)) allowed.favorites = patch.favorites;
        if ('avatar_url' in patch) {
            const cleanedAvatar = safeAvatarValue(patch.avatar_url);
            if (cleanedAvatar !== undefined) allowed.avatar_url = cleanedAvatar;
        }

        if (!Object.keys(allowed).length) return null;

        const { data, error } = await sb
            .from('user_profiles')
            .update(allowed)
            .eq('id', userId)
            .select('id, full_name, phone, region, favorites, avatar_url')
            .maybeSingle();

        if (error) throw error;
        if (data) return data;

        const { data: inserted, error: upErr } = await sb
            .from('user_profiles')
            .upsert([{ id: userId, ...allowed }])
            .select('id, full_name, phone, region, favorites, avatar_url')
            .maybeSingle();

        if (upErr) throw upErr;
        return inserted;
    }

    return {
        getClient,
        normalizePhone,
        getSessionUser,
        requireAuth,
        redirectIfLoggedIn,
        registerUser,
        loginUser,
        logoutUser,
        getProfile,
        updateProfile
    };
})();

window.toggleBogbonLogoPopup = function (e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const isHome = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
    if (isHome) {
        if (typeof window.resetFiltersAndShowAll === 'function') {
            window.resetFiltersAndShowAll();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        window.location.href = '/index.html';
    }
};

(async function initAccountNavigation() {
    const isAccountPage = /^\/account(\/|$)/.test(window.location.pathname);
    let targetHref = '/account/login.html';
    let userFirstName = null;

    const sb = window.BogbonAuth ? window.BogbonAuth.getClient() : null;
    if (sb) {
        try {
            const { data: { session } } = await sb.auth.getSession();
            if (session && session.user) {
                targetHref = '/account/dashboard.html';
                const fullName = String(session.user.user_metadata?.full_name || 'Kabinet').trim();
                userFirstName = fullName.split(/\s+/)[0] || 'Kabinet';
            }
        } catch (e) {}
    }

    function bindElements() {
        if (!isAccountPage && !document.getElementById('headerCabinetLink')) {
            const allButtons = Array.from(document.querySelectorAll('header button, header a, nav button, nav a, button, a'));
            const cartBtn = document.getElementById('headerCartBtn') ||
                            allButtons.find(el => (el.textContent || '').trim().toLowerCase().startsWith('savat'));

            if (cartBtn && cartBtn.parentElement) {
                const link = document.createElement('a');
                link.id = 'headerCabinetLink';
                link.href = targetHref;
                link.className = 'h-9 sm:h-10 px-3 rounded-full bg-white hover:bg-[#FFF3E6] border border-[#EADCC5] text-[#431407] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition shrink-0 cursor-pointer';

                const badge = document.createElement('span');
                const label = document.createElement('span');
                label.className = 'hidden sm:inline';

                if (userFirstName) {
                    badge.className = 'w-5 h-5 rounded-full bg-[#FF6400] text-white flex items-center justify-center text-[10px] font-black shrink-0';
                    badge.textContent = userFirstName.charAt(0).toUpperCase();
                    label.textContent = userFirstName;
                } else {
                    badge.className = 'w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shrink-0';
                    badge.innerHTML = '<i class="fa-solid fa-user"></i>';
                    label.textContent = 'Kabinet';
                }

                link.appendChild(badge);
                link.appendChild(label);
                cartBtn.insertAdjacentElement('afterend', link);
            }
        }

        document.querySelectorAll('[onclick*="toggleBogbonLogoPopup"], .bogbon-logo, #bogbonLogo').forEach(el => {
            el.style.cursor = 'pointer';
            el.addEventListener('click', window.toggleBogbonLogoPopup);
        });
    }

    document.addEventListener('click', function (e) {
        const btn = e.target.closest('button, a');
        if (!btn) return;
        const txt = (btn.textContent || '').trim().toLowerCase();
        if (txt === 'profil' && btn.closest('nav, footer, .fixed')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            window.location.href = targetHref;
        }
    }, true);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindElements);
    } else {
        bindElements();
    }
})();
