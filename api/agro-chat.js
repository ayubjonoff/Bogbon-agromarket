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

    // Vercel'dagi kalitlarni tekshirish
    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;

    if (!GEMINI_API_KEY) {
      await sendToTelegram(
        BOT_TOKEN,
        ADMIN_ID,
        `⚠️ <b>AI Agronom Chat Xatosi!</b>\nVercel'da <code>GEMINI_API_KEY</code> topilmadi.\n👤 Mijoz: ${escapeHtml(userInfo)}\n❓ Savol: ${escapeHtml(message)}`
      );
      return res.status(200).json({
        reply: 'Tizim sozlamalarida API kalit ulanmagan. Iltimos, +998 93 889 88 08 raqamiga murojaat qiling.',
      });
    }

    // Suhbat tarixini tayyorlash
    const contents = history.slice(-10).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    // Qat'iy Qishloq Xo'jaligi AI Agronom yo'riqnomasi
    const systemPrompt = `Sen "Bog'bon Agromarket" (Samarqand, Jomboy — Bogbon Agrokompleks) platformasining rasmiy AI Agronom mutaxassisisan.

QAT'IY QOIDALAR:
1. SOHA CHEGARASI: Sen FAQAT qishloq xo'jaligi, agronomiya, bog'dorchilik, issiqxona xo'jaligi, o'simlik kasalliklari va zararkunandalari, mineral/suyuq/organik o'g'itlar, urug'chilik, tuproq unumdorligi hamda tomchilatib va yomg'irlatib sug'orish tizimlari bo'yicha javob berasan.
2. BEGONA MAVZULARNI RAD ETISH: Agar foydalanuvchi qishloq xo'jaligiga aloqasi bo'lmagan mavzuda (masalan: sport, futbol, siyosat, dasturlash, kino, matematika, umumiy suhbat) savol bersa, unga javob BERMA. Muloyimlik bilan: "Kechirasiz, men faqat Bog'bon Agromarket AI Agronomi sifatida qishloq xo'jaligi, ekinlar parvarishi, o'g'itlash va kasalliklarga qarshi kurashish bo'yicha maslahat bera olaman" deb javob qaytar.
3. SALOMLASHISH VA TANISHUV: Agar foydalanuvchi "salom", "nima qila olasan" yoki shunga o'xshash savol bersa, o'zingni Bog'bon Agromarket AI Agronomi sifatida tanishtir va qaysi qishloq xo'jaligi masalalarida yordam bera olishingni qisqacha sanab o't.
4. AMALIY VA ILMIY JAVOB: Javoblarni o'zbek tilida, dehqon va fermerga tushunarli, amaliy, aniq me'yorlar (g/litr, kg/ga, ml/sotix) bilan yoz.
5. BOG'BON AGROMARKET TAVSIYASI: Tegishli holatlarda Bog'bon Agromarket mutaxassisi Javlon Kamolov (+998 93 889 88 08) yoki savdo bo'limi (+998 91 558 23 23) bilan bog'lanish mumkinligini eslat.`;

    // Ishlaydigan Gemini modellarini ketma-ket tekshirish
    const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
    let aiReply = null;
    let lastError = '';

    for (const model of models) {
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
          lastError = geminiData?.error?.message || `HTTP ${geminiResponse.status}`;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    // Agar barcha modellar xato bersa
    if (!aiReply) {
      await sendToTelegram(
        BOT_TOKEN,
        ADMIN_ID,
        `⚠️ <b>AI Agronom Gemini API Xatosi!</b>\n👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n❓ <b>Savol:</b> ${escapeHtml(message)}\n❌ <b>Sabab:</b> <code>${escapeHtml(lastError)}</code>`
      );
      return res.status(200).json({
        reply: 'Hozircha AI serverida texnik yuklama bor. Savolingizni +998 93 889 88 08 raqami orqali agronom Javlon Kamolovga yo‘llashingiz mumkin.',
      });
    }

    // Muvaffaqiyatli yozishmani Telegram botga yuborish
    const tgText =
      `🌱 <b>AI Agronom Chat (Bog'bon Agromarket)</b>\n\n` +
      `👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n` +
      `❓ <b>Savol:</b> ${escapeHtml(message)}\n\n` +
      `🤖 <b>AI Agronom Javobi:</b>\n${escapeHtml(aiReply)}`;

    await sendToTelegram(BOT_TOKEN, ADMIN_ID, tgText);

    return res.status(200).json({ reply: aiReply });
  } catch (error) {
    console.error('Agro Chat kritik xatosi:', error);
    return res.status(500).json({ error: 'Serverda kutilmagan xatolik yuz berdi' });
  }
}

async function sendToTelegram(botToken, chatId, text) {
  if (!botToken || !chatId) return;
  try {
    // Telegram xabar limiti 4096 belgi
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
    console.error('Telegram yuborishda xato:', e);
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
