// api/agro-chat.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { message, history = [], userInfo = 'Mehmon mijoz' } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Xabar bo‘sh bo‘lishi mumkin emas' });
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID;

    // 1. Suhbat tarixini Gemini formatiga o‘tkazish
    const contents = history.map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }],
    }));

    // Yangi xabarni qo‘shish
    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    // 2. Gemini API ga so‘rov yuborish
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const geminiResponse = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: `Sen "Bog'bon Agromarket" (Jomboy, Samarqand) platformasining professional AI Agronomisan. 
              Foydalanuvchilarga o‘simlik kasalliklari, zararkunandalar, mineral va suyuq o‘g‘itlar, urug‘lar hamda tomchilatib sug‘orish tizimlari bo‘yicha aniq, ilmiy asoslangan va tushunarli maslahat ber. 
              Javoblarni o‘zbek tilida, qisqa va lo‘nda yoz. Zarur bo‘lsa, Bog'bon Agromarket mutaxassisi bilan bog‘lanish (+998 93 889 88 08) mumkinligini eslat.`,
            },
          ],
        },
        contents: contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 800,
        },
      }),
    });

    const geminiData = await geminiResponse.json();
    const aiReply =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Uzr, hozircha javob bera olmadim. Birozdan so‘ng qayta urinib ko‘ring.';

    // 3. Yozishmani Telegram botga yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      const tgText = `🌱 <b>AI Agronom Chat (Bog'bon Agromarket)</b>\n\n` +
                     `👤 <b>Mijoz:</b> ${escapeHtml(userInfo)}\n` +
                     `❓ <b>Savol:</b> ${escapeHtml(message)}\n\n` +
                     `🤖 <b>AI Javobi:</b>\n${escapeHtml(aiReply)}`;

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: ADMIN_ID,
          text: tgText,
          parse_mode: 'HTML',
        }),
      });
    }

    // 4. Saytga javob qaytarish
    return res.status(200).json({ reply: aiReply });
  } catch (error) {
    console.error('Agro Chat xatosi:', error);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// HTML teglar buzilmasligi uchun yordamchi funksiya
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
