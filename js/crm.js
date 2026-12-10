// Bog'bon Agromarket — Avtomatik CRM ulagich (js/crm.js)
(function () {
    function getSupabase() {
        return window.supabaseClient || window.sb || null;
    }

    // Murojaatni Supabase crm_leads jadvaliga saqlash
    window.saveLeadToCRM = async function ({ name, phone, source, cropOrProduct = '', amount = 0, notes = '' }) {
        const client = getSupabase();
        if (!client) {
            console.warn('CRM: Supabase ulanishi topilmadi');
            return;
        }
        const cleanPhone = String(phone || '').trim();
        if (!cleanPhone) return;

        try {
            const { error } = await client.from('crm_leads').insert([{
                client_name: String(name || 'Veb-sayt mijozi').trim(),
                client_phone: cleanPhone,
                source: source,
                crop_or_product: String(cropOrProduct || '').slice(0, 500),
                total_amount: Number(amount) || 0,
                notes: String(notes || '').slice(0, 1000),
                status: 'Yangi'
            }]);
            if (error) console.error('CRM saqlash xatosi:', error.message);
        } catch (err) {
            console.error('CRM ulanish xatosi:', err);
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        // 1. SAVAT BUYURTMASI (#custName, #custPhone)
        if (typeof window.checkoutTelegram === 'function') {
            const origCheckout = window.checkoutTelegram;
            window.checkoutTelegram = async function (...args) {
                const name = document.getElementById('custName')?.value.trim();
                const phone = document.getElementById('custPhone')?.value.trim();
                const cartList = Array.isArray(window.cart) ? window.cart : [];

                if (phone && cartList.length > 0) {
                    const summary = cartList
                        .map(i => `${i.name} (${i.qty || 1} ${i.unit || 'dona'})`)
                        .join(', ');
                    const total = cartList.reduce((sum, i) => {
                        const unitPrice = Number(i.priceNum || i.price) || 0;
                        return sum + (unitPrice * (Number(i.qty) || 1));
                    }, 0);

                    await window.saveLeadToCRM({
                        name: name || 'Savat mijozi',
                        phone: phone,
                        source: 'Savat',
                        cropOrProduct: summary,
                        amount: total,
                        notes: 'Buyurtmalar savati orqali yuborildi'
                    });
                }
                return origCheckout.apply(this, args);
            };
        }

        // 2. ALOQA FORMASI (#agroMsgName, #agroMsgPhone, #agroMsgText)
        if (typeof window.sendDirectAgronomMessage === 'function') {
            const origSendMsg = window.sendDirectAgronomMessage;
            window.sendDirectAgronomMessage = async function (...args) {
                const name = document.getElementById('agroMsgName')?.value.trim();
                const phone = document.getElementById('agroMsgPhone')?.value.trim();
                const text = document.getElementById('agroMsgText')?.value.trim();

                if (phone && text) {
                    await window.saveLeadToCRM({
                        name: name || 'Aloqa mijozi',
                        phone: phone,
                        source: 'Aloqa',
                        cropOrProduct: 'Agronomga onlayn xabar',
                        notes: text
                    });
                }
                return origSendMsg.apply(this, args);
            };
        }

        // 3. AI AGRONOM CHAT (#aiClientName, #aiClientPhone, #agroChatInput)
        const chatForm = document.getElementById('agroChatForm');
        if (chatForm) {
            chatForm.addEventListener('submit', () => {
                const name = document.getElementById('aiClientName')?.value.trim();
                const phone = document.getElementById('aiClientPhone')?.value.trim();
                const question = document.getElementById('agroChatInput')?.value.trim();

                if (phone && question) {
                    window.saveLeadToCRM({
                        name: name || 'AI Chat mijozi',
                        phone: phone,
                        source: 'AI Chat',
                        cropOrProduct: 'AI Agronom maslahati',
                        notes: question
                    });
                }
            }, true);
        }

        // 4. AI RASM TAHLILI (#aiClientName, #aiClientPhone, #aiUserNotes)
        if (typeof window.analyzePlantAI === 'function') {
            const origAnalyze = window.analyzePlantAI;
            window.analyzePlantAI = async function (...args) {
                const name = document.getElementById('aiClientName')?.value.trim();
                const phone = document.getElementById('aiClientPhone')?.value.trim();
                const notes = document.getElementById('aiUserNotes')?.value.trim();

                if (phone) {
                    await window.saveLeadToCRM({
                        name: name || 'AI Skaner mijozi',
                        phone: phone,
                        source: 'AI Skaner',
                        cropOrProduct: 'Rasm orqali kasallik tahlili',
                        notes: notes || 'O‘simlik rasmi yuklandi'
                    });
                }
                return origAnalyze.apply(this, args);
            };
        }
    });
})();
