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
