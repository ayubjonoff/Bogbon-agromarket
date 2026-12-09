// api/agro-chat.js
let cachedWorkingModel = null;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { message, history = [], userInfo = 'Veb-sayt mijozi' } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Xabar bo‘sh bo‘lishi mumkin emas' });
    }

    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;

    // Supabase ulanishi (Vercel Environment Variables dan)
    const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // 1. Supabase'dan omborda bor mahsulotlar ro'yxatini olish
    let catalogContext = '';
    if (SUPABASE_URL && SUPABASE_KEY) {
      try {
        const sbRes = await fetch(
          `${SUPABASE_URL}/rest/v1/products?select=name,category,composition,description,price&limit=200`,
          {
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
          }
        );
        if (sbRes.ok) {
          const products = await sbRes.json();
          if (Array.isArray(products) && products.length > 0) {
            catalogContext = products
              .map(
                (p) =>
                  `- ${p.name} [${p.category || ''}] | Tarkibi: ${p.composition || '-'} | Izoh: ${p.description || '-'}`
              )
              .join('\n');
          }
        }
      } catch (e) {
        console.error('Supabase o‘qish xatosi:', e);
      }
    }

    // 2. Suhbat tarixi
    const contents = history.slice(-8).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    const systemPrompt = `Sen "Bog'bon Agromarket" (Samarqand, Jomboy — Bogbon Agrokompleks) platformasining rasmiy AI Agronom mutaxassisisan.

QAT'IY QOIDALAR:
1. SOHA CHEGARASI: FAQAT qishloq xo'jaligi, agronomiya, o'simlik kasalliklari, zararkunandalar, o'g'itlash, urug'chilik va sug'orish bo'yicha javob ber. Boshqa mavzularni muloyimlik bilan rad et.
2. SUPABASE OMBORIDAGI MAHSULOTLARDAN FOYDALANISH: Agar mijoz kasallik, zararkunanda yoki o'g'itlash bo'yicha yordam so'rasa, AVVALO quyidagi "BOG'BON AGROMARKET OMBORI" ro'yxatidan mos keladigan aniq mahsulotlarni tanlab tavsiya qil (ro'yxatda yo'q preparatni o'ylab topma).
3. TA'SIR MEXANIZMI VA SABABI: Tavsiya qilingan har bir mahsulot uchun:
   - Nima uchun aynan shu mahsulot tanlanganini;
   - Ta'sir etuvchi moddasi o'simlikka yoki kasallik/zararkunandaga qanday ta'sir qilishini (mexanizmini);
   - Aniq qo'llash me'yori va usulini tushunarli qilib yoz.
4. Qisqa, lo'nda va amaliy javob ber. Oxirida Bog'bon Agromarket agronomi Javlon Kamolov (+998 93 889 88 08) bilan bog'lanish mumkinligini eslat.

BOG'BON AGROMARKET OMBORI (SUPABASE):
${catalogContext || 'Katalog ma’lumotlari yuklanmadi, umumiy agronomik tavsiya ber.'}`;

    // 3. Tezkor model tanlash (keshlangan model birinchi o'rinda)
    const candidateModels = cachedWorkingModel
      ? [cachedWorkingModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let aiReply = null;
    let lastError = '';

    for (const model of candidateModels) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const geminiRes = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 900,
          },
        }),
      });

      const geminiData = await geminiRes.json();
      if (geminiRes.ok && geminiData?.candidates?.[0]?.content?.parts?.[0]?.text) {
        aiReply = geminiData.candidates[0].content.parts[0].text.trim();
        cachedWorkingModel = model; // Keyingi so'rovlar kutmasdan to'g'ri shu modelga boradi
        break;
      } else {
        cachedWorkingModel = null;
        lastError = geminiData?.error?.message || `HTTP ${geminiRes.status}`;
      }
    }

    if (!aiReply) {
      return res.status(200).json({
        reply: `Xatolik yuz berdi (${lastError}). Agronom Javlon Kamolov: +998 93 889 88 08`,
      });
    }

    // 4. Telegram botga yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      const tgText =
        `🌱 <b>AI Agronom Chat (Bog'bon Agromarket)</b>\n\n` +
        `👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n` +
        `❓ <b>Savol:</b> ${escapeHtml(message)}\n\n` +
        `🤖 <b>AI Javobi:</b>\n${escapeHtml(aiReply)}`;

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: ADMIN_ID,
          text: tgText.slice(0, 4000),
          parse_mode: 'HTML',
        }),
      }).catch(() => {});
    }

    return res.status(200).json({ reply: aiReply });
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
