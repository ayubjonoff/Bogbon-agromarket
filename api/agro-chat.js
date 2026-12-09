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
          `${SUPABASE_URL}/rest/v1/products?select=name,category,composition,description,price&limit=400`,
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

    const systemPrompt = `Sen "Bog'bon Agromarket" (Samarqand, Jomboy — Bogbon Agrokompleks) platformasining bosh agronom-mutaxassisisan. Dehqon va fermerlarga ilmiy asoslangan, aniq va ishonchli agronomik maslahat berasan.

QAT'IY QOIDALAR:
1. SOHA CHEGARASI: FAQAT qishloq xo'jaligi, agronomiya, o'simlik kasalliklari, zararkunandalar, o'g'itlash, urug'chilik va tomchilatib sug'orish bo'yicha javob ber. Boshqa mavzularni muloyimlik bilan rad et.
2. QALIN HARFLAR (BOLD) BILAN BELGILASH: Javobingda eng muhim joylarni — kasallik yoki zararkunanda nomini, preparat nomini, **ta'sir etuvchi moddani**, **qo'llash dozasini** (masalan: **10 litr suvga 15-20 ml** yoki **gektariga 1.5 l**) va **muhim ogohlantirishlarni** albatta ikkita yulduzcha (**matn**) ichida qalin harflar bilan yoz!
3. JAVOB TUZILISHI: Agar mijoz kasallik, zararkunanda yoki o'g'itlash bo'yicha savol bersa, javobni quyidagi 4 ta aniq bo'limda tuz:
   - **🔬 Tashxis va sababi:** (Muammo nima ekani va asosiy belgilari)
   - **🛒 Bog'bon Agromarket tavsiyasi:** (FAQAT quyidagi "BOG'BON AGROMARKET OMBORI" ro'yxatidan mos keladigan aniq mahsulotlarni tanla — ro'yxatda yo'q preparatni o'ylab topma! Har bir preparatning guruhini ham yoz: **Fungitsid**, **Insektitsid**, **Akaritsid** yoki **Mineral o'g'it**)
   - **💊 Ta'sir mexanizmi va qo'llash me'yori:** (Har bir tanlangan mahsulotning **faol moddasi** qanday ta'sir qilishini va **aniq ishlatish dozasini** yoz)
   - **⚠️ Muhim agrotexnik eslatma:** (Purkash vaqti, kutish muddati va xavfsizlik qoidasi)
4. ISHONCHLILIK VA ALOQA: Taxminiy yoki noaniq gapirma. Javob oxirida har doim: "Qo'shimcha tahlil va buyurtma uchun Bog'bon Agromarket agronomi **Javlon Kamolov (+998 93 889 88 08)** bilan bog'lanishingiz mumkin" deb yoz.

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
            temperature: 0.3,
            maxOutputTokens: 1100,
          },
        }),
      });

      const geminiData = await geminiRes.json();
      if (geminiRes.ok && geminiData?.candidates?.[0]?.content?.parts?.[0]?.text) {
        aiReply = geminiData.candidates[0].content.parts[0].text.trim();
        cachedWorkingModel = model;
        break;
      } else {
        cachedWorkingModel = null;
        lastError = geminiData?.error?.message || `HTTP ${geminiRes.status}`;
      }
    }

    if (!aiReply) {
      return res.status(200).json({
        reply: `Xatolik yuz berdi (${lastError}). Agronom **Javlon Kamolov: +998 93 889 88 08**`,
      });
    }

    // 4. Telegram botga yuborish (**bold** yulduzchalarni <b> tegiga o'tkazgan holda)
    if (BOT_TOKEN && ADMIN_ID) {
      const formattedTgReply = escapeHtml(aiReply).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

      const tgText =
        `🌱 <b>AI Agronom Chat (Bog'bon Agromarket)</b>\n\n` +
        `👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n` +
        `❓ <b>Savol:</b> ${escapeHtml(message)}\n\n` +
        `🤖 <b>AI Javobi:</b>\n${formattedTgReply}`;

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
