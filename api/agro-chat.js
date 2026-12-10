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

function findMatchingKbItems(userMessage) {
  const q = String(userMessage || '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'")
    .trim();

  const roots = getWordRoots(q);
  if (roots.length === 0) return [];

  return AGRONOMIC_KB.map((item) => {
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
    .slice(0, 3)
    .map((x) => x.item);
}

function buildOfflineKbReply(userMessage, clientName, matchedItems) {
  const q = String(userMessage || '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'")
    .trim();

  if (/^(salom|assalom|qaley|yaxshimisiz|hi|hello)/.test(q) && q.split(/\s+/).length <= 4) {
    return `Assalomu alaykum, **${clientName}**! "Bog‘bon Agromarket" agronomik yordamchisiga xush kelibsiz. Qaysi ekin yoki agro-muammo (kasallik, zararkunanda, o‘g‘itlash yoki sug‘orish) bo‘yicha yordam kerak?`;
  }

  if (matchedItems.length > 0) {
    return matchedItems
      .slice(0, 2)
      .map(
        (item) =>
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

// 1. Asosiy AI: Google Gemini
async function tryGeminiChat(apiKey, chatContents) {
  if (!apiKey) return '';
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: chatContents,
            generationConfig: { temperature: 0.4 },
          }),
        });

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (response.ok && text) return text.trim();

        const msg = data?.error?.message || '';
        if ((response.status === 503 || msg.toLowerCase().includes('high demand')) && attempt === 1) {
          await sleep(500);
          continue;
        }
        break;
      } catch (e) {
        break;
      }
    }
  }
  return '';
}

// 2. Zaxira AI: Anthropic Claude
async function tryClaudeChat(apiKey, systemPrompt, history, userMessage) {
  if (!apiKey) return '';
  const models = [
    'claude-haiku-4-5-20251001',
    'claude-sonnet-4-6',
    'claude-3-5-haiku-20241022',
    'claude-3-5-sonnet-20241022',
  ];

  const messages = [];
  for (const msg of history.slice(-6)) {
    if (msg && msg.text) {
      const role = msg.role === 'model' || msg.sender === 'ai' ? 'assistant' : 'user';
      if (messages.length === 0 && role === 'assistant') continue;
      if (messages.length > 0 && messages[messages.length - 1].role === role) continue;
      messages.push({ role, content: String(msg.text) });
    }
  }
  if (messages.length > 0 && messages[messages.length - 1].role === 'user') {
    messages.pop();
  }
  messages.push({ role: 'user', content: userMessage });

  for (const model of models) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1200,
          temperature: 0.4,
          system: systemPrompt,
          messages,
        }),
      });

      const data = await response.json();
      const text = data?.content?.[0]?.text;
      if (response.ok && text) return text.trim();
    } catch (e) {
      // Keyingi Claude modeliga o'tish
    }
  }
  return '';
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
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY;

    // 1. Avval 199 talik bazadan qidirish
    const matchedKbItems = findMatchingKbItems(userMessage);
    const contextKbSource = matchedKbItems.length > 0
      ? matchedKbItems
      : getRelevantKnowledgeBase(userMessage).slice(0, 15);

    const kbText = contextKbSource
      .map(
        (item) =>
          `• [ID:${item.id} | ${item.ekin}] ${item.nomi}: Sababi — ${item.sabab}. Belgilari — ${item.belgilar}. Oldini olish — ${item.oldini_olish}. Kurash — ${item.kurash}`
      )
      .join('\n');

    const storeProducts = catalogItems
      .slice(0, 50)
      .map((p) => `• ${p.name} (${p.group || 'Agropreparat'})`)
      .join('\n');

    const systemPrompt = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand; bog'lanish: +998 93 889 88 08) bosh agronomi Javlon Kamolovning sun'iy intellekt yordamchisisan. Mijoz ismi: ${clientName}.

QOIDALAR:
1. Agar mijoz shunchaki salom bersa ("salom", "assalomu alaykum") yoki hol-ahvol so‘rasa, samimiy salomlash va qaysi ekin yoki agro-muammo bo‘yicha yordam kerakligini qisqa so‘ra.
2. Agar savol quyidagi "BOG'BON 199 TALIK AGRO-BAZA" dagi muammoga tegishli bo‘lsa, o‘sha bazadagi ilmiy protokoldan foydalanib javob ber.
3. Agar savol bazaga tegishli bo‘lmasa (masalan, o‘g‘itlash me'yori hisobi, tomchilatib sug‘orish, boshqa ekinlar), o‘z biliming asosida mustaqil va aniq javob ber.
4. Preparat tavsiya qilganda faqat "BOG'BON AGROMARKET OMBORI" ro‘yxatidagi bor mahsulotlarni ayt.
5. Muhim atamalarni **qalin** qilib yoz.

BOG'BON 199 TALIK AGRO-BAZA:
${kbText}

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

    // Gemini -> Claude -> Oflayn Baza zanjiri
    let replyText = await tryGeminiChat(GEMINI_API_KEY, chatContents);

    if (!replyText) {
      replyText = await tryClaudeChat(ANTHROPIC_API_KEY, systemPrompt, history, userMessage);
    }

    if (!replyText) {
      replyText = buildOfflineKbReply(userMessage, clientName, matchedKbItems);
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
