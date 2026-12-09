// api/diagnose.js
let cachedScanModel = null;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { imageBase64, mimeType = 'image/jpeg', notes = '', clientName = '', clientPhone = '' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Rasm yuborilmadi' });
    }

    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;
    const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // 1. Supabase'dan do'kondagi barcha mahsulotlarni yuklash
    let storeProductsList = '';
    if (SUPABASE_URL && SUPABASE_KEY) {
      try {
        const sbRes = await fetch(
          `${SUPABASE_URL}/rest/v1/products?select=id,name,category,composition,description,price&limit=250`,
          {
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
          }
        );
        if (sbRes.ok) {
          const items = await sbRes.json();
          if (Array.isArray(items) && items.length > 0) {
            storeProductsList = items
              .map(
                (p) =>
                  `• Nomi: ${p.name} | Bo‘lim: ${p.category || '-'} | Tarkibi: ${p.composition || '-'} | Tavsif: ${p.description || '-'} | Narxi: ${p.price || 'Kelishiladi'}`
              )
              .join('\n');
          }
        }
      } catch (err) {
        console.error('Supabase skaner xatosi:', err);
      }
    }

    // 2. Gemini Vision uchun qat'iy agronomik ko'rsatma
    const promptText = `Sen "Bog'bon Agromarket" (Samarqand) bosh agronomi va fitopatologisan. Yuklangan o'simlik rasmini va dehqon izohini ("${notes}") chuqur tahlil qil.

MUHIM QOIDA:
"Tavsiya etiladigan mahsulotlar" bo'limida FAQAT quyidagi "BOG'BON AGROMARKET SUPABASE OMBORI" ro'yxatida mavjud bo'lgan aniq mahsulot nomlarini yoz! Ro'yxatda yo'q mahsulotni yozma.

Javobni o'zbek tilida quyidagi aniq tuzilmada ber:
1. 🔍 **Tashxis (Kasallik / Zararkunanda / Oziqa yetishmovchiligi):** Rasm va belgilarga ko'ra aniq sabab.
2. ⚠️ **Kelib chiqish sabablari:** Nima uchun bu holat yuzaga kelgan (namlik, harorat, tuproq pH, hasharot tashuvchisi va h.k.).
3. 🛒 **Bog'bon Agromarket omboridan tavsiya etiladigan mahsulotlar:** (Faqat quyidagi ro'yxatdan 2-4 ta mos mahsulotni tanla). Har biri uchun alohida yoz:
   - **Mahsulot nomi**
   - **Nima uchun tanlandi va qanday ta'sir qiladi (ta'sir mexanizmi):** Ta'sir etuvchi moddasi o'simlikka yoki kasallik/zararkunandaga qanday ta'sir qilishini ilmiy-amaliy tushuntir.
   - **Qo'llash me'yori va tartibi:** Qancha miqdorda va qanday sepiladi/beriladi.
4. 🛡️ **Agrotexnik profilaktika:** Sug'orish va parvarish bo'yicha qo'shimcha maslahat.

BOG'BON AGROMARKET SUPABASE OMBORI:
${storeProductsList || 'Ombor ro‘yxati bo‘sh.'}`;

    const models = cachedScanModel
      ? [cachedScanModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let diagnosisText = null;
    let lastErr = '';

    // Base64 boshidagi data:image/...;base64, qismini tozalash
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: promptText },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1200,
          },
        }),
      });

      const data = await response.json();
      if (response.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        diagnosisText = data.candidates[0].content.parts[0].text.trim();
        cachedScanModel = model;
        break;
      } else {
        cachedScanModel = null;
        lastErr = data?.error?.message || `HTTP ${response.status}`;
      }
    }

    if (!diagnosisText) {
      return res.status(500).json({ error: `AI tahlil xatosi: ${lastErr}` });
    }

    // Telegramga skaner natijasini yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      const tgMsg =
        `🔬 <b>AI Rasm Diagnostika (Bog'bon Agromarket)</b>\n\n` +
        `👤 <b>Mijoz:</b> ${escapeHtml(clientName || 'Ko‘rsatilmagan')} (${escapeHtml(clientPhone || '-')})\n` +
        `📝 <b>Izoh:</b> ${escapeHtml(notes || 'Yo‘q')}\n\n` +
        `📋 <b>AI Xulosasi va Tavsiyalar:</b>\n${escapeHtml(diagnosisText)}`;

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: ADMIN_ID,
          text: tgMsg.slice(0, 4000),
          parse_mode: 'HTML',
        }),
      }).catch(() => {});
    }

    return res.status(200).json({
      diagnosis: diagnosisText,
      result: diagnosisText,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
