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
      process.env.GOOGLE_API_KEY ||// api/agro-chat.js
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

    // 1. Suhbat tarixi (oxirgi 10 ta xabar)
    const contents = history.slice(-10).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    // 2. Tabiiy, erkin va aniq javob beruvchi System Prompt
    const systemPrompt = `Sen "Bog'bon Agromarket" platformasining aqlli va samimiy AI yordamchisi (agronomi)san. Foydalanuvchi nima yozsa, xuddi jonli suhbatdagidek tabiiy, aniq va tushunarli javob ber.

QOIDALAR:
1. TABIIY SUHBAT: Foydalanuvchi "Salom" yoki qisqa gap yozsa, uzun ro'yxat va anketa chiqarma — shunchaki samimiy salomlashib, qanday yordam kerakligini 1 jumlada so'ra.
2. ANIQ VA ISHONARLI JAVOB: Foydalanuvchi savol bersa, ortiqcha kirish so'zlarisiz to'g'ridan-to'g'ri o'sha savol bo'yicha eng to'g'ri, ilmiy asoslangan va amaliy javobni ber.
3. TOZA FORMATLASH: "#" yoki "###" belgilarini ishlatma. Faqat eng kerakli 2-3 ta asosiy so'z yoki doza raqamlarini **qalin harflar** (**matn**) bilan ajrat, butun matnni qalin qilib tashlama.
4. SOHA: Asosan qishloq xo'jaligi, dehqonchilik, bog'dorchilik, o'simliklarni himoya qilish, o'g'itlash va sug'orish bo'yicha yordam ber. Boshqa mavzuda savol bersa ham muloyimlik bilan qisqa javob berib, qishloq xo'jaligi bo'yicha savollari bo'lsa yordamga tayyor ekaningni ayt.
5. Oxirida telefon raqam yozma (raqam saytda ko'rinib turadi).`;

    // 3. Tezkor model tanlash
    const candidateModels = cachedWorkingModel
      ? [cachedWorkingModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let aiReply = null;
    let lastError = '';

    for (const model of candidateModels) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

      const generationConfig = {
        temperature: 0.5,
        maxOutputTokens: 3000,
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
        reply: `Vaqtinchalik texnik uzilish yuz berdi (${lastError}). Birozdan so'ng qayta yozib ko'ring.`,
      });
    }

    // 4. Telegram botga xabarnoma yuborish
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
      process.env.GEMINI_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;

    // 1. Suhbat tarixi (oxirgi 10 ta xabar)
    const contents = history.slice(-10).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    // 2. Tabiiy, erkin va aniq javob beruvchi System Prompt
    const systemPrompt = `Sen "Bog'bon Agromarket" platformasining aqlli va samimiy AI yordamchisi (agronomi)san. Foydalanuvchi nima yozsa, xuddi jonli suhbatdagidek tabiiy, aniq va tushunarli javob ber.

QOIDALAR:
1. TABIIY SUHBAT: Foydalanuvchi "Salom" yoki qisqa gap yozsa, uzun ro'yxat va anketa chiqarma — shunchaki samimiy salomlashib, qanday yordam kerakligini 1 jumlada so'ra.
2. ANIQ VA ISHONARLI JAVOB: Foydalanuvchi savol bersa, ortiqcha kirish so'zlarisiz to'g'ridan-to'g'ri o'sha savol bo'yicha eng to'g'ri, ilmiy asoslangan va amaliy javobni ber.
3. TOZA FORMATLASH: "#" yoki "###" belgilarini ishlatma. Faqat eng kerakli 2-3 ta asosiy so'z yoki doza raqamlarini **qalin harflar** (**matn**) bilan ajrat, butun matnni qalin qilib tashlama.
4. SOHA: Asosan qishloq xo'jaligi, dehqonchilik, bog'dorchilik, o'simliklarni himoya qilish, o'g'itlash va sug'orish bo'yicha yordam ber. Boshqa mavzuda savol bersa ham muloyimlik bilan qisqa javob berib, qishloq xo'jaligi bo'yicha savollari bo'lsa yordamga tayyor ekaningni ayt.
5. Oxirida telefon raqam yozma (raqam saytda ko'rinib turadi).`;

    // 3. Tezkor model tanlash
    const candidateModels = cachedWorkingModel
      ? [cachedWorkingModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let aiReply = null;
    let lastError = '';

    for (const model of candidateModels) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

      const generationConfig = {
        temperature: 0.5,
        maxOutputTokens: 3000,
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
        reply: `Vaqtinchalik texnik uzilish yuz berdi (${lastError}). Birozdan so'ng qayta yozib ko'ring.`,
      });
    }

    // 4. Telegram botga xabarnoma yuborish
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
