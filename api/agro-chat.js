// api/diagnose.js
import { AGRONOMIC_KB, getRelevantKnowledgeBase } from './knowledge-base.js';

let cachedScanModel = null;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// O'zbekcha so'z qo'shimchalarini qirqib o'zak bo'yicha qidirish
function getWordRoots(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'")
    .split(/[\s,.;:!?()/-]+/)
    .filter((w) => w.length >= 3)
    .map((w) => (w.length > 5 ? w.slice(0, 5) : w));
}

// 199 ta kasallik bazasidan (AGRONOMIC_KB) eng mos yozuvni topish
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

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;

    const relevantKB = getRelevantKnowledgeBase(notes);
    const directKbMatch = findBestMatchInKB(notes, relevantKB.length ? relevantKB : AGRONOMIC_KB);

    const kbCompactList = AGRONOMIC_KB.map(
      (item) => `#${item.id}|${item.ekin}|${item.nomi}|${item.belgilar}`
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
3. Quyidagi 199 talik bazadagi muammolardan mosini topib "matched_kb_id" ga ID raqamini yoz (bazada yo‘q ekin yoki holat bo‘lsa null yoz).
4. "products" massivida FAQAT quyidagi ombor ro‘yxatidan mos preparatni tanla.

Hech qanday kirish so‘zisiz, FAQAT sof JSON obyekt qaytar:
{
  "matched_kb_id": 12,
  "source": "Bog‘bon 199+ Agro-Baza yoki Gemini AI Mustaqil Tahlil",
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

    const baseModels = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
    const models = cachedScanModel
      ? [cachedScanModel, ...baseModels.filter((m) => m !== cachedScanModel)]
      : baseModels;

    let parsedResult = null;

    if (GEMINI_API_KEY) {
      for (const model of models) {
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
            const response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { text: promptText },
                      { inline_data: { mime_type: detectedMime, data: cleanBase64 } },
                    ],
                  },
                ],
                generationConfig: {
                  temperature: 0.2,
                },
              }),
            });

            const data = await response.json();
            const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

            if (response.ok && rawText) {
              const jsonMatch = rawText.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                parsedResult = JSON.parse(jsonMatch[0]);
                cachedScanModel = model;
                break;
              }
              break;
            } else {
              const msg = data?.error?.message || '';
              cachedScanModel = null;
              if ((response.status === 503 || msg.toLowerCase().includes('high demand')) && attempt === 1) {
                await sleep(500);
                continue;
              }
              break;
            }
          } catch (e) {
            cachedScanModel = null;
            break;
          }
        }
        if (parsedResult) break;
      }
    }

    if (parsedResult && parsedResult.matched_kb_id) {
      const kbItem = AGRONOMIC_KB.find((x) => Number(x.id) === Number(parsedResult.matched_kb_id));
      if (kbItem) {
        parsedResult.source = `Bog‘bon 199+ Agro-Baza (#${kbItem.id})`;
        parsedResult.causes =
          `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms || kbItem.belgilar}\n` +
          `**Qo‘zg‘atuvchi:** *${kbItem.sabab}*\n` +
          `**Tavsif:** ${kbItem.tavsif}`;
        parsedResult.treatment =
          `**Oldini olish:** ${kbItem.oldini_olish}\n` +
          `**Kurash choralari:** ${kbItem.kurash}` +
          (kbItem.izoh ? `\n**Eslatma:** ${kbItem.izoh}` : '');
      }
    } else if (parsedResult && parsedResult.visual_symptoms) {
      parsedResult.causes = `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms}\n${parsedResult.causes || ''}`;
    }

    // ZAXIRA: Google AI limiti tugagan yoki band bo'lganda 199 talik bazadan to'g'ridan-to'g'ri aniqlash
    if (!parsedResult) {
      if (directKbMatch) {
        parsedResult = {
          source: `Bog‘bon 199+ Agro-Baza (#${directKbMatch.id})`,
          confidence: 'Baza protokoli (Limitsiz)',
          crop: directKbMatch.ekin,
          problem: `${directKbMatch.nomi} (${directKbMatch.turi})`,
          causes:
            `**Qo‘zg‘atuvchi / Sabab:** *${directKbMatch.sabab}*\n` +
            `**Tavsif:** ${directKbMatch.tavsif}\n` +
            `**Klinik belgilari:** ${directKbMatch.belgilar}`,
          treatment:
            `**Oldini olish:** ${directKbMatch.oldini_olish}\n` +
            `**Kurash choralari:** ${directKbMatch.kurash}` +
            (directKbMatch.izoh ? `\n**Eslatma:** ${directKbMatch.izoh}` : ''),
          products: [],
        };
      } else {
        parsedResult = {
          source: 'Bog‘bon 199+ Agro-Baza + Agronom',
          confidence: 'Izoh kutilmoqda',
          crop: notes ? notes.slice(0, 40) : 'Ekin nomi yozilmagan',
          problem: 'Rasmni matnsiz o‘qish limiti vaqtincha band — ekin nomini yozsangiz bazadan darhol chiqadi',
          causes:
            'Ichki **199 talik baza** rasmni matnsiz ko‘ra olmaydi. Yuqoridagi izoh maydoniga **ekin nomi va 2–3 ta belgini** (masalan: *"Pomidor bargi sarg‘ayib buralyapti"*) yozib tugmani bossangiz, limitsiz bazadan darhol aniq tashxis olasiz.',
          treatment:
            'Rasmingiz bosh agronom **Javlon Kamolovga** yuborildi (**+998 93 889 88 08**) yoki yuqoriga ekin belgisini yozib qayta bosing.',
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
          `📚 <b>Manba:</b> ${escapeHtml(parsedResult.source)}\n` +
          `🌿 <b>O'simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}`;

        const imgBuffer = Buffer.from(cleanBase64, 'base64');
        const imgBlob = new Blob([imgBuffer], { type: detectedMime });
        const formData = new FormData();
        formData.append('chat_id', ADMIN_ID);
        formData.append('photo', imgBlob, 'plant-scan.jpg');
        formData.append('caption', shortCaption.slice(0, 1000));
        formData.append('parse_mode', 'HTML');

        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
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
