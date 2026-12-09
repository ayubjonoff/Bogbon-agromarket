// api/agro-chat.js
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

    if (!GEMINI_API_KEY) {
      return res.status(200).json({
        reply: 'Vercel sozlamalarida GEMINI_API_KEY topilmadi.',
      });
    }

    // 1. Shu API kalit uchun Google'da mavjud modellarni avtomatik aniqlash
    let availableModels = [
      'gemini-3.8-flash',
      'gemini-3-flash-preview',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ];

    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const dynamicModels = (listData.models || [])
          .filter(
            (m) =>
              m.supportedGenerationMethods?.includes('generateContent') &&
              m.name.includes('flash')
          )
          .map((m) => m.name.replace('models/', ''));

        if (dynamicModels.length > 0) {
          availableModels = [...new Set([...dynamicModels, ...availableModels])];
        }
      }
    } catch (_) {}

    // 2. Suhbat tarixini tayyorlash
    const contents = history.slice(-10).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    const systemPrompt = `Sen "Bog'bon Agromarket" (Samarqand, Jomboy — Bogbon Agrokompleks) platformasining rasmiy AI Agronom mutaxassisisan.

QAT'IY QOIDALAR:
1. SOHA CHEGARASI: Sen FAQAT qishloq xo'jaligi, agronomiya, bog'dorchilik, issiqxona xo'jaligi, o'simlik kasalliklari va zararkunandalari, mineral/suyuq/organik o'g'itlar, urug'chilik, tuproq unumdorligi hamda tomchilatib va yomg'irlatib sug'orish tizimlari bo'yicha javob berasan.
2. BEGONA MAVZULARNI RAD ETISH: Agar foydalanuvchi qishloq xo'jaligiga aloqasi bo'lmagan mavzuda savol bersa, unga javob BERMA. Muloyimlik bilan: "Kechirasiz, men faqat Bog'bon Agromarket AI Agronomi sifatida qishloq xo'jaligi, ekinlar parvarishi, o'g'itlash va kasalliklarga qarshi kurashish bo'yicha maslahat bera olaman" deb javob qaytar.
3. SALOMLASHISH VA TANISHUV: Agar foydalanuvchi "salom", "nima qila olasan" yoki shunga o'xshash savol bersa, o'zingni Bog'bon Agromarket AI Agronomi sifatida tanishtir va qaysi qishloq xo'jaligi masalalarida yordam bera olishingni qisqacha sanab o't.
4. AMALIY VA ILMIY JAVOB: Javoblarni o'zbek tilida, dehqon va fermerga tushunarli, amaliy, aniq me'yorlar (g/litr, kg/ga, ml/sotix) bilan yoz.
5. BOG'BON AGROMARKET TAVSIYASI: Tegishli holatlarda Bog'bon Agromarket mutaxassisi Javlon Kamolov (+998 93 889 88 08) yoki savdo bo'limi (+998 91 558 23 23) bilan bog'lanish mumkinligini eslat.`;

    let aiReply = null;
    let lastError = '';

    for (const model of availableModels) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

        const geminiResponse = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: contents,
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 1000,
            },
          }),
        });

        const geminiData = await geminiResponse.json();

        if (geminiResponse.ok && geminiData?.candidates?.[0]?.content?.parts?.[0]?.text) {
          aiReply = geminiData.candidates[0].content.parts[0].text.trim();
          break;
        } else {
          lastError = `${model}: ${geminiData?.error?.message || geminiResponse.status}`;
        }
      } catch (err) {
        lastError = `${model}: ${err.message}`;
      }
    }

    // Agar hali ham xato bersa — aniq texnik sababni Telegramga va ekranga chiqarish
    if (!aiReply) {
      await sendToTelegram(
        BOT_TOKEN,
        ADMIN_ID,
        `⚠️ <b>AI Agronom Xatosi:</b>\n<code>${escapeHtml(lastError)}</code>`
      );
      return res.status(200).json({
        reply: `Texnik xatolik: ${lastError}`,
      });
    }

    // Yozishmani Telegram botga yuborish
    const tgText =
      `🌱 <b>AI Agronom Chat (Bog'bon Agromarket)</b>\n\n` +
      `👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n` +
      `❓ <b>Savol:</b> ${escapeHtml(message)}\n\n` +
      `🤖 <b>AI Agronom Javobi:</b>\n${escapeHtml(aiReply)}`;

    await sendToTelegram(BOT_TOKEN, ADMIN_ID, tgText);

    return res.status(200).json({ reply: aiReply });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

async function sendToTelegram(botToken, chatId, text) {
  if (!botToken || !chatId) return;
  try {
    const safeText = text.length > 4000 ? text.slice(0, 4000) + '...' : text;
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: safeText,
        parse_mode: 'HTML',
      }),
    });
  } catch (e) {
    console.error('Telegram xatosi:', e);
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
