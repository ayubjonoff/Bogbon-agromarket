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

    // 1. Suhbat tarixi (oxirgi 8 ta xabar)
    const contents = history.slice(-8).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    // 2. Sof agronomik va ilmiy asoslangan System Prompt
    const systemPrompt = `Sen "Bog'bon Agromarket" (Samarqand) platformasining bosh agronom-mutaxassisisan. Fermer va dehqonlarga qishloq xo'jaligi, o'simlikshunoslik, agrokimyo, o'simliklarni himoya qilish, nav tanlash va sug'orish bo'yicha eng aniq, ilmiy asoslangan va amaliy javob berasan.

QAT'IY QOIDALAR:
1. TO'G'RIDAN-TO'G'RI JAVOB: Hech qachon "Assalomu alaykum" yoki kirish so'zlari yozma — darhol savolning aniq javobidan boshla.
2. FORMATLASH: Sarlavhalar uchun "#" yoki "###" belgilarini MUTLAQO ISHLATMA! Barcha bo'lim nomlari, ekin navlari, kasallik/zararkunanda nomlari, **faol moddalar**, **aniq qo'llash me'yorlari** (masalan: **10 litr suvga 15-20 ml**, **gektariga 1.5 l**, **pH 6.0-6.5**) va **muhim ogohlantirishlarni** faqat **qalin harflar** (**matn**) bilan ajratib yoz.
3. ISHONCHLILIK VA ANIQLIK: Taxminiy yoki umumiy gaplar yozma. Har bir tavsiyani ilmiy va amaliy dalillar (harorat, namlik, o'sish fazasi, ta'sir mexanizmi, kutish muddati) bilan asosla. O'zbekiston tuproq-iqlim sharoitiga mos yechimlarni ko'rsat.
4. SOHA CHEGARASI: Faqat qishloq xo'jaligi va agronomiya mavzularida javob ber. Boshqa mavzularni muloyimlik bilan rad et.
5. YAKUN: Javob oxirida faqat bir qator qilib: "Qo'shimcha maslahat uchun agronom: **Javlon Kamolov (+998 93 889 88 08)**" deb yoz.`;

    // 3. Tezkor model tanlash
    const candidateModels = cachedWorkingModel
      ? [cachedWorkingModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let aiReply = null;
    let lastError = '';

    for (const model of candidateModels) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      
      // Tezkor javob va to'liq matn uchun konfiguratsiya
      const generationConfig = {
        temperature: 0.25,
        maxOutputTokens: 3500,
      };
      if (model.includes('2.5')) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const geminiRes = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig,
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
        reply: `Tizimda vaqtinchalik uzilish (${lastError}). Agronom: **Javlon Kamolov (+998 93 889 88 08)**`,
      });
    }

    // 4. Telegram botga xabarnoma yuborish (javobni kutmasdan)
    if (BOT_TOKEN && ADMIN_ID) {
      const formattedTgReply = escapeHtml(aiReply).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
      const tgText =
        `🌱 <b>AI Agronom Chat</b>\n\n` +
        `👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n` +
        `❓ <b>Savol:</b> ${escapeHtml(message)}\n\n` +
        `🤖 <b>Javob:</b>\n${formattedTgReply}`;

      fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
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
