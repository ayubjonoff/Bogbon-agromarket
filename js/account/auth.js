// js/account/auth.js
window.BogbonAuth = (function () {
    function getClient() {
        return window.supabaseClient || window._supabase || window.sb || null;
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

    function bindMobileProfileTab(targetHref) {
        const mobProfile = Array.from(document.querySelectorAll('nav a, nav button, footer a, footer button')).find(el => {
            return (el.textContent || '').trim().toLowerCase() === 'profil';
        });
        if (!mobProfile) return;
        mobProfile.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.location.href = targetHref;
        });
    }

    const run = async () => {
        const header = document.getElementById('mainHeader');
        if (header) fixBrandLogo(header);
        const link = header ? mountCabinetButton(header) : null;

        let targetHref = '/account/login.html';
        const sb = window.BogbonAuth ? BogbonAuth.getClient() : null;

        if (sb) {
            try {
                const { data: { session } } = await sb.auth.getSession();
                if (session && session.user) {
                    targetHref = '/account/dashboard.html';
                    if (link) {
                        const fullName = session.user.user_metadata?.full_name || 'Kabinet';
                        const firstName = fullName.trim().split(' ')[0];
                        link.href = targetHref;
                        const lbl = document.getElementById('headerCabinetLabel');
                        const av = document.getElementById('headerCabinetAvatar');
                        if (lbl) lbl.textContent = firstName;
                        if (av) {
                            av.textContent = firstName.charAt(0).toUpperCase();
                            av.className = 'w-5 h-5 rounded-full bg-[#FF6400] text-white flex items-center justify-center text-[10px] font-black shrink-0';
                        }
                    }
                }
            } catch (e) {}
        }

        bindMobileProfileTab(targetHref);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }
})();
