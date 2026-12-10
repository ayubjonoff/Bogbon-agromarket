// api/agro-chat.js
import { getRelevantKnowledgeBase } from './knowledge-base.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const userMessage = String(body.message || body.prompt || body.text || '').trim();
    const clientName = String(body.clientName || 'Mijoz').trim();
    const clientPhone = String(body.clientPhone || '').trim();
    const history = Array.isArray(body.history) ? body.history : [];
    const catalogItems = Array.isArray(body.catalogItems) ? body.catalogItems : [];

    if (!userMessage) {
      return res.status(400).json({ error: 'Savol matni bo‘sh' });
    }

    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;

    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY sozlanmagan' });
    }

    const relevantKB = getRelevantKnowledgeBase(userMessage)
      .slice(0, 25)
      .map(
        (item) =>
          `• [${item.ekin}] ${item.nomi}: Sababi — ${item.sabab}. Belgilari — ${item.belgilar}. Kurash — ${item.kurash}`
      )
      .join('\n');

    const storeProducts = catalogItems
      .slice(0, 60)
      .map((p) => `• ${p.name} (${p.group || 'Agropreparat'})`)
      .join('\n');

    const systemPrompt = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand; bog'lanish: +998 93 889 88 08) bosh agronomi Javlon Kamolovning sun'iy intellekt yordamchisisan. Mijoz ismi: ${clientName}.

QOIDALAR:
1. Agar mijoz shunchaki salom bersa ("salom", "assalomu alaykum") yoki hol-ahvol so‘rasa, samimiy salomlash va qaysi ekin yoki agro-muammo bo‘yicha yordam kerakligini qisqa so‘ra (ortiqcha kasallik ro‘yxati yozma).
2. Agar mijoz ekin kasalligi, zararkunanda, o‘g‘itlash yoki sug‘orish haqida so‘rasa, quyidagi 199 talik bazaga asoslanib aniq, amaliy va ilmiy javob ber.
3. Preparat tavsiya qilganda faqat "BOG'BON AGROMARKET OMBORI" ro‘yxatidagi bor mahsulotlarni ayt.
4. Muhim atamalarni **qalin** qilib yoz.

BOG'BON 199 TALIK AGRO-BAZA:
${relevantKB}

BOG'BON AGROMARKET OMBORI:
${storeProducts || 'Katalog yuklanmagan'}`;

    const chatContents = [];
    for (const msg of history.slice(-6)) {
      if (msg && msg.text) {
        chatContents.push({
          role: msg.role === 'model' || msg.sender === 'ai' ? 'model' : 'user',
          parts: [{ text: String(msg.text) }],
        });
      }
    }
    chatContents.push({
      role: 'user',
      parts: [{ text: `${systemPrompt}\n\nMijoz xabari: ${userMessage}` }],
    });

    const models = ['gemini-3.8-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];
    let replyText = '';
    let lastError = '';

    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: chatContents,
            generationConfig: {
              temperature: 0.4,
            },
          }),
        });

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (response.ok && text) {
          replyText = text.trim();
          break;
        } else {
          lastError = data?.error?.message || `HTTP ${response.status}`;
        }
      } catch (e) {
        lastError = e.message;
      }
    }

    if (!replyText) {
      return res.status(200).json({
        reply: `Vaqtinchalik texnik uzilish (${lastError}). Qayta urinib ko‘ring yoki agronomga bog‘laning: +998 93 889 88 08.`,
      });
    }

    // Telegramga chat xabarnomasi (agar sozlangan bo'lsa)
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;
    if (BOT_TOKEN && ADMIN_ID && userMessage.length > 6) {
      fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: ADMIN_ID,
          text: `💬 <b>AI Agronom Chat</b>\n👤 ${clientName} (${clientPhone})\n❓ <b>Savol:</b> ${userMessage}\n🤖 <b>Javob:</b> ${replyText.slice(0, 800)}`,
          parse_mode: 'HTML',
        }),
      }).catch(() => {});
    }

    return res.status(200).json({ reply: replyText, answer: replyText });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
