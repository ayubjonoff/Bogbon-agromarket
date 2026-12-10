// api/agro-chat.js
import { AGRONOMIC_KB, getRelevantKnowledgeBase } from './knowledge-base.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getWordRoots(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'")
    .split(/[\s,.;:!?()/-]+/)
    .filter((w) => w.length >= 3)
    .map((w) => (w.length > 5 ? w.slice(0, 5) : w));
}

// Google API band/limit tugaganda 199 talik bazadan oflayn javob tayyorlash
function buildOfflineKbReply(userMessage, clientName) {
  const q = String(userMessage || '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'")
    .trim();

  if (/^(salom|assalom|qaley|yaxshimisiz|hi|hello)/.test(q) && q.split(/\s+/).length <= 4) {
    return `Assalomu alaykum, **${clientName}**! "Bog‘bon Agromarket" agronomik yordamchisiga xush kelibsiz. Qaysi ekin yoki agro-muammo (kasallik, zararkunanda, o‘g‘itlash yoki sug‘orish) bo‘yicha yordam kerak?`;
  }

  const roots = getWordRoots(q);
  const scored = AGRONOMIC_KB.map((item) => {
    let score = 0;
    const itemName = item.nomi.toLowerCase().replace(/[‘’'`ʻ]/g, "'");
    const itemCrop = item.ekin.toLowerCase().replace(/[‘’'`ʻ]/g, "'");
    const itemSymptoms = item.belgilar.toLowerCase().replace(/[‘’'`ʻ]/g, "'");
    const itemCause = item.sabab.toLowerCase().replace(/[‘’'`ʻ]/g, "'");

    if (q.includes(itemName)) score += 10;
    const cropTokens = itemCrop.split(/[,/\s()-]+/).filter((w) => w.length >= 3);
    if (cropTokens.some((cw) => q.includes(cw) || (cw.length > 5 && q.includes(cw.slice(0, 5))))) {
      score += 5;
    }

    for (const root of roots) {
      if (itemName.includes(root)) score += 4;
      if (itemSymptoms.includes(root)) score += 2;
      if (itemCause.includes(root)) score += 1;
    }
    return { item, score };
  })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  if (scored.length > 0) {
    return scored
      .map(
        ({ item }) =>
          `📋 **${item.ekin} — ${item.nomi}** (${item.turi}, Baza #${item.id})\n` +
          `• **Qo‘zg‘atuvchi / Sabab:** *${item.sabab}*\n` +
          `• **Belgilari:** ${item.belgilar}\n` +
          `• **Oldini olish:** ${item.oldini_olish}\n` +
          `• **Kurash choralari:** ${item.kurash}`
      )
      .join('\n\n---\n\n');
  }

  return `Savolingiz bo‘yicha **ekin nomini va asosiy belgisini** aniqroq yozing (masalan: *"Pomidor bargi sarg‘ayapti"* yoki *"Olma qurti"*), shunda 199 talik bazamizdan darhol ilmiy protokolni chiqarib beraman. Bevosita maslahat uchun agronom: **+998 93 889 88 08**.`;
}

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

    const relevantKB = getRelevantKnowledgeBase(userMessage)
      .slice(0, 20)
      .map(
        (item) =>
          `• [${item.ekin}] ${item.nomi}: Sababi — ${item.sabab}. Belgilari — ${item.belgilar}. Kurash — ${item.kurash}`
      )
      .join('\n');

    const storeProducts = catalogItems
      .slice(0, 50)
      .map((p) => `• ${p.name} (${p.group || 'Agropreparat'})`)
      .join('\n');

    const systemPrompt = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand; bog'lanish: +998 93 889 88 08) bosh agronomi Javlon Kamolovning sun'iy intellekt yordamchisisan. Mijoz ismi: ${clientName}.

QOIDALAR:
1. Agar mijoz shunchaki salom bersa ("salom", "salom qaleysan", "assalomu alaykum") yoki hol-ahvol so‘rasa, samimiy salomlash va qaysi ekin yoki agro-muammo bo‘yicha yordam kerakligini qisqa so‘ra.
2. Agar mijoz ekin kasalligi, zararkunanda, o‘g‘itlash yoki sug‘orish haqida so‘rasa, quyidagi bazaga asoslanib aniq, amaliy va ilmiy javob ber.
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

    const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
    let replyText = '';

    if (GEMINI_API_KEY) {
      for (const model of models) {
        for (let attempt = 1; attempt <= 2; attempt++) {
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
              const msg = data?.error?.message || '';
              if ((response.status === 503 || msg.toLowerCase().includes('high demand')) && attempt === 1) {
                await sleep(500);
                continue;
              }
              break;
            }
          } catch (e) {
            break;
          }
        }
        if (replyText) break;
      }
    }

    // Agar Gemini API limiti tugagan bo'lsa — 199 talik bazaning o'zidan javob beradi
    if (!replyText) {
      replyText = buildOfflineKbReply(userMessage, clientName);
    }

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
