// api/diagnose.js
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

function findBestMatchInKB(searchText, kbItems) {
  if (!searchText || !Array.isArray(kbItems) || kbItems.length === 0) return null;

  const normalize = (str) =>
    String(str || '')
      .toLowerCase()
      .replace(/[‘’'`ʻ]/g, "'")
      .trim();

  const q = normalize(searchText);
  const roots = getWordRoots(q);
  if (roots.length === 0) return null;

  let bestItem = null;
  let bestScore = 0;

  for (const item of kbItems) {
    let score = 0;
    const itemName = normalize(item.nomi);
    const itemCrop = normalize(item.ekin);
    const itemSymptoms = normalize(item.belgilar);
    const itemCause = normalize(item.sabab);
    const itemDesc = normalize(item.tavsif);

    if (itemName && q.includes(itemName)) score += 10;

    const cropTokens = itemCrop.split(/[,/\s()-]+/).filter((w) => w.length >= 3);
    if (cropTokens.some((cw) => q.includes(cw) || (cw.length > 5 && q.includes(cw.slice(0, 5))))) {
      score += 5;
    }

    for (const root of roots) {
      if (itemName.includes(root)) score += 4;
      if (itemSymptoms.includes(root)) score += 2;
      if (itemCause.includes(root) || itemDesc.includes(root)) score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore >= 3 ? bestItem : null;
}

// 1. Asosiy AI: Google Gemini
async function tryGeminiVision(apiKey, promptText, mimeType, cleanBase64) {
  if (!apiKey) return null;
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: promptText },
                  { inline_data: { mime_type: mimeType, data: cleanBase64 } },
                ],
              },
            ],
            generationConfig: { temperature: 0.2 },
          }),
        });

        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (response.ok && rawText) {
          const jsonMatch = rawText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            return { parsed: JSON.parse(jsonMatch[0]), provider: 'Gemini AI' };
          }
          break;
        }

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
  return null;
}

// 2. Zaxira AI: Anthropic Claude (bepul sinov va tejamkor Haiku/Sonnet modellari)
async function tryClaudeVision(apiKey, promptText, mimeType, cleanBase64) {
  if (!apiKey) return null;
  const models = [
    'claude-haiku-4-5-20251001',
    'claude-sonnet-4-6',
    'claude-3-5-haiku-20241022',
    'claude-3-5-sonnet-20241022',
  ];
  const validClaudeMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const claudeMime = validClaudeMimes.includes(mimeType) ? mimeType : 'image/jpeg';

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
          max_tokens: 1500,
          temperature: 0.2,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: claudeMime,
                    data: cleanBase64,
                  },
                },
                {
                  type: 'text',
                  text: promptText,
                },
              ],
            },
          ],
        }),
      });

      const data = await response.json();
      const rawText = data?.content?.[0]?.text;

      if (response.ok && rawText) {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return { parsed: JSON.parse(jsonMatch[0]), provider: 'Claude AI' };
        }
      }
    } catch (e) {
      // Keyingi Claude modeliga o'tish
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      notes = '',
      clientName = '',
      clientPhone = '',
      catalogItems = [],
    } = req.body;

    const cleanName = String(clientName || '').trim();
    const cleanPhone = String(clientPhone || '').trim();
    const phoneDigits = cleanPhone.replace(/[^0-9]/g, '');

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Iltimos, tahlil uchun ismingizni kiriting!' });
    }

    if (phoneDigits.length < 9) {
      return res.status(400).json({ error: 'Iltimos, to‘g‘ri telefon raqamingizni kiriting!' });
    }

    if (!imageBase64) {
      return res.status(400).json({ error: 'Rasm yuborilmadi' });
    }

    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;

    const relevantKB = getRelevantKnowledgeBase(notes);
    const directKbMatch = findBestMatchInKB(notes, relevantKB.length ? relevantKB : AGRONOMIC_KB);

    const kbCompactList = AGRONOMIC_KB.map(
      (item) => `#${item.id}\vert{}${item.ekin}|${item.nomi}\vert{}${item.belgilar}`
    ).join('\n');

    let storeProductsList = '';
    if (Array.isArray(catalogItems) && catalogItems.length > 0) {
      storeProductsList = catalogItems
        .slice(0, 80)
        .map((p) => `• "${p.name}" (${p.group || 'Agropreparat'})`)
        .join('\n');
    }

    const promptText = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand) bosh agronomi va fitopatologisan. Mijoz (${cleanName}) yuklagan rasmni tahlil qil (mijoz izohi: "${notes || 'Yo‘q'}").

VAZIFA:
1. O‘simlikni aniqla va "crop" maydoniga **O‘zbekcha va Lotincha ilmiy nomi** bilan yoz (masalan: "Pomidor (Solanum lycopersicum)", "Olxo‘ri (Prunus domestica)").
2. Rasmda ko‘ringan klinik belgilarni o‘zing aniqlab "visual_symptoms" maydoniga yoz.
3. Quyidagi 199 talik bazadagi muammolardan mosini tekshir:
   - Agar muammo bazadagi yozuvga tegishli bo‘lsa, "matched_kb_id" ga o‘sha ID raqamini yoz.
   - Agar muammo bazada yo‘q bo‘lsa (boshqa ekin, sug‘orish jihozi yoki yangi holat), "matched_kb_id" ni null qil va o‘zing mustaqil diagnostika qil.
4. "products" massivida FAQAT quyidagi ombor ro‘yxatidan mos preparatni tanla.

Hech qanday kirish so‘zisiz, FAQAT sof JSON obyekt qaytar:
{
  "matched_kb_id": 12,
  "confidence": "Yuqori",
  "crop": "O'simlik nomi o'zbekcha (Lotincha ilmiy nomi)",
  "visual_symptoms": "Rasmda ko'ringan klinik belgilar",
  "problem": "Kasallik, zararkunanda yoki holat nomi",
  "causes": "Sabablari va belgilari (**muhim joylari qalin**)",
  "treatment": "Oldini olish va davolash rejasi (**muhim qadamlar qalin**)",
  "products": [
    {
      "name": "Ro'yxatdagi aniq mahsulot nomi",
      "group": "Guruhi",
      "reason": "Sababi",
      "mechanism": "Ta'sir mexanizmi",
      "dosage": "Qo'llash me'yori"
    }
  ]
}

AGRO-BAZA (199 TA MUAMMO):
${kbCompactList}

OMBOR MAHSULOTLARI:
${storeProductsList || 'Bo‘sh'}`;

    let detectedMime = mimeType;
    let cleanBase64 = imageBase64;
    if (imageBase64.startsWith('data:')) {
      const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.*)$/);
      if (match) {
        detectedMime = match[1];
        cleanBase64 = match[2];
      } else {
        cleanBase64 = imageBase64.split(',')[1] || imageBase64;
      }
    }

    // Avval Gemini, ishlamasa Claude ishga tushadi
    let aiResponse = await tryGeminiVision(GEMINI_API_KEY, promptText, detectedMime, cleanBase64);
    if (!aiResponse) {
      aiResponse = await tryClaudeVision(ANTHROPIC_API_KEY, promptText, detectedMime, cleanBase64);
    }

    let parsedResult = aiResponse ? aiResponse.parsed : null;
    const activeProvider = aiResponse ? aiResponse.provider : '';

    if (parsedResult) {
      if (parsedResult.matched_kb_id) {
        const kbItem = AGRONOMIC_KB.find((x) => Number(x.id) === Number(parsedResult.matched_kb_id));
        if (kbItem) {
          parsedResult.source = `Bog‘bon 199+ Agro-Baza (#${kbItem.id}) •${activeProvider}`;
          parsedResult.causes =
            `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms || kbItem.belgilar}\n` +
            `**Qo‘zg‘atuvchi:** *${kbItem.sabab}*\n` + `**Tavsif:** ${kbItem.tavsif}`;
          parsedResult.treatment =
            `**Oldini olish:** ${kbItem.oldini_olish}\n` +
            `**Kurash choralari:** ${kbItem.kurash}` +
            (kbItem.izoh ? `\n**Eslatma:** ${kbItem.izoh}` : ''); } else { parsedResult.source = `${activeProvider} Mustaqil Tahlil`;
        }
      } else {
        parsedResult.source = `${activeProvider} Mustaqil Tahlil`;
        if (parsedResult.visual_symptoms) {
          parsedResult.causes = `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms}\n${parsedResult.causes \vert{}\vert{} ''}`; } } }  // Ikkala AI ham ishlamasa — ichki 199 talik bazadan matn bo'yicha javob qaytarish if (!parsedResult) { if (directKbMatch) { parsedResult = { source: `Bog‘bon 199+ Agro-Baza (#${directKbMatch.id})`,
          confidence: 'Baza protokoli',
          crop: directKbMatch.ekin,
          problem: `${directKbMatch.nomi} (${directKbMatch.turi})`,
          causes:
            `**Qo‘zg‘atuvchi / Sabab:** *${directKbMatch.sabab}*\n` + `**Tavsif:** ${directKbMatch.tavsif}\n` +
            `**Klinik belgilari:** ${directKbMatch.belgilar}`,
          treatment:
            `**Oldini olish:** ${directKbMatch.oldini_olish}\n` +
            `**Kurash choralari:** ${directKbMatch.kurash}` + (directKbMatch.izoh ? `\n**Eslatma:** ${directKbMatch.izoh}` : ''),
          products: [],
        };
      } else {
        parsedResult = {
          source: 'Bog‘bon 199+ Agro-Baza + Agronom',
          confidence: 'Izoh kutilmoqda',
          crop: notes ? notes.slice(0, 40) : 'Ekin nomi yozilmagan',
          problem: 'Rasmingiz Agronom Javlon Kamolovga yuborildi',
          causes:
            'AI tahlil serverlarida vaqtinchalik yuklama kuzatildi va matn bo‘yicha bazada mos yozuv topilmadi. Yuqoriga **ekin nomi va belgini** yozib qayta bosing.',
          treatment:
            'Bosh agronom bilan bog‘lanish: **+998 93 889 88 08**.',
          products: [],
        };
      }
    }

    let productsArr = Array.isArray(parsedResult.products) ? parsedResult.products : [];
    if (Array.isArray(catalogItems) && catalogItems.length > 0 && productsArr.length > 0) {
      const validNames = catalogItems.map((c) => c.name.toLowerCase().trim());
      productsArr = productsArr.filter((p) => {
        const pName = (p.name || '').toLowerCase().trim();
        return validNames.some((v) => v.includes(pName) || pName.includes(v));
      });
    }

    if (BOT_TOKEN && ADMIN_ID) {
      try {
        const shortCaption =
          `🔬 <b>AI Rasm Diagnostika</b>\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)} (${escapeHtml(cleanPhone)})\n` +
          `📚 <b>Manba:</b> ${escapeHtml(parsedResult.source)}\n` + `🌿 <b>O'simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}`;  const imgBuffer = Buffer.from(cleanBase64, 'base64'); const imgBlob = new Blob([imgBuffer], { type: detectedMime }); const formData = new FormData(); formData.append('chat_id', ADMIN_ID); formData.append('photo', imgBlob, 'plant-scan.jpg'); formData.append('caption', shortCaption.slice(0, 1000)); formData.append('parse_mode', 'HTML');  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
          method: 'POST',
          body: formData,
        });
      } catch (tgErr) {
        console.error('Telegram xatosi:', tgErr);
      }
    }

    return res.status(200).json({
      source: parsedResult.source || 'Bog‘bon AI Kompleks Diagnostika',
      confidence: parsedResult.confidence || 'Yuqori',
      crop: parsedResult.crop,
      problem: parsedResult.problem,
      causes: parsedResult.causes,
      treatment: parsedResult.treatment,
      products: productsArr,
    });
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
