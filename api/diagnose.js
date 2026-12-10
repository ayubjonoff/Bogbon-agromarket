// api/diagnose.js
import { AGRONOMIC_KB, getRelevantKnowledgeBase } from './knowledge-base.js';

let cachedScanModel = null;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 199 ta kasallik bazasidan (AGRONOMIC_KB) matn yoki AI topgan belgilar bo'yicha qidirish
function findBestMatchInKB(searchText, kbItems) {
  if (!searchText || !Array.isArray(kbItems) || kbItems.length === 0) return null;

  const normalize = (str) =>
    String(str || '')
      .toLowerCase()
      .replace(/[‘’'`ʻ]/g, "'")
      .trim();

  const q = normalize(searchText);
  const words = q.split(/[\s,.;:!?()-]+/).filter((w) => w.length >= 3);
  if (words.length === 0) return null;

  let bestItem = null;
  let bestScore = 0;

  for (const item of kbItems) {
    let score = 0;
    const itemName = normalize(item.nomi);
    const itemCrop = normalize(item.ekin);
    const itemSymptoms = normalize(item.belgilar);
    const itemCause = normalize(item.sabab);
    const itemDesc = normalize(item.tavsif);

    if (itemName && q.includes(itemName)) score += 8;

    const cropTokens = itemCrop.split(/[,/\s()-]+/).filter((w) => w.length >= 3);
    const hasCropMatch = cropTokens.some((cw) => q.includes(cw));
    if (hasCropMatch) score += 4;

    for (const w of words) {
      if (itemName.includes(w)) score += 3;
      if (itemSymptoms.includes(w)) score += 2;
      if (itemCause.includes(w) || itemDesc.includes(w)) score += 1;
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
      return res.status(400).json({ error: 'Iltimos, to‘g‘ri telefon raqamingizni kiriting (kamida 9 ta raqam)!' });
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

    // 1. 199 ta kasallik bazasini ixcham ko'rinishda AI kontekstiga tayyorlash (barcha 199 ta yozuv ko'rinishi uchun)
    const relevantKB = getRelevantKnowledgeBase(notes);
    const directKbMatch = findBestMatchInKB(notes, relevantKB.length ? relevantKB : AGRONOMIC_KB);

    const kbCompactList = AGRONOMIC_KB.map(
      (item) =>
        `#${item.id} [${item.ekin}] ${item.nomi} (${item.turi}) | Belgilar: ${item.belgilar} | Sabab: ${item.sabab} | Kurash: ${item.kurash}`
    ).join('\n');

    // 2. Bog'bon omboridagi mahsulotlar ro'yxati
    let storeProductsList = '';
    if (Array.isArray(catalogItems) && catalogItems.length > 0) {
      storeProductsList = catalogItems
        .slice(0, 120)
        .map(
          (p) =>
            `• Nomi: "${p.name}" | Guruhi: "${p.group || 'Agropreparat'}" | Tarkibi: ${p.comp || '-'}`
        )
        .join('\n');
    }

    const promptText = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand) bosh agronomi va fitopatologisan. Mijoz (${cleanName}) yuklagan rasmni sinchiklab ko‘r va tahlil qil (mijoz izohi: "${notes || 'Izoh yozilmagan — rasmning o‘zidan aniqla'}").

MAJBURIY VAZIFALAR:
1. **O‘simlikni aniq tanib ol:** Rasmdagi barg, poya, gul, meva yoki urug‘ga qarab o‘simlik turini aniqla va "crop" maydoniga **O‘zbekcha va Lotincha ilmiy nomi** bilan yoz! Masalan: "Pomidor (Solanum lycopersicum)", "Bodring (Cucumis sativus)", "Olxo‘ri (Prunus domestica)", "Bug‘doy (Triticum aestivum)". Agar rasmda o‘simlik emas, sug‘orish jihozi yoki tuproq bo‘lsa, uning aniq nomini yoz.
2. **Rasmdagi vizual belgilarni o‘zing top:** Bargdagi dog‘ rangi va shakli, buralish, xloroz, nekroz, hasharot/kana izi yoki chirish belgilarini rasmning o‘zidan aniqlab, "visual_symptoms" maydoniga batafsil yoz.
3. **199 talik baza bilan solishtir:**
   - Topgan o‘simlik va vizual belgilarni quyidagi "BOG'BON 199 TALIK AGRO-BAZA" ro‘yxati bilan solishtir.
   - Agar bazada mos muammo topilsa, "matched_kb_id" ga o‘sha muammo ID raqamini (masalan, 12) yoz, "source" maydoniga "Bog‘bon 199+ Agro-Baza (#ID)" deb yoz va bazadagi ilmiy sabab hamda kurash choralariga tayan.
   - Agar bazada yo‘q ekin yoki yangi muammo bo‘lsa, "matched_kb_id" ni null qil, "source" maydoniga "Gemini AI Mustaqil Tahlil" deb yoz va o‘zing chuqur diagnostika qil.
4. **Ombor mahsulotlari:** "products" massivida FAQAT "BOG'BON AGROMARKET OMBORIDA MAVJUD MAHSULOTLAR" ro‘yxatidan mos keladiganlarini tanla! Ro‘yxatda yo‘q mahsulot nomini yozma.
5. Muhim atamalar va tavsiyalarni **qalin** (**matn**) qilib yoz.

FAQAT JSON formatda javob ber:
{
  "matched_kb_id": 12,
  "source": "Bog‘bon 199+ Agro-Baza (#12) yoki Gemini AI Mustaqil Tahlil",
  "confidence": "Yuqori",
  "crop": "O'simlik nomi o'zbekcha (Lotincha ilmiy nomi)",
  "visual_symptoms": "Rasmda bevosita ko'ringan klinik belgilar tavsifi",
  "problem": "Aniqlangan kasallik, zararkunanda yoki holat nomi",
  "causes": "Rasmda ko'ringan belgilar, qo'zg'atuvchi (lotincha nomi) va kelib chiqish sabablari (**muhim joylari qalin**)",
  "treatment": "Oldini olish va bosqichma-bosqich kurash/davolash rejasi (**muhim qadamlar qalin**)",
  "products": [
    {
      "name": "Ro'yxatdagi aniq mahsulot nomi",
      "group": "Guruhi (Fungitsid, Insektitsid, Mineral o'g'it va h.k.)",
      "reason": "Nima uchun tanlandi",
      "mechanism": "Ta'sir mexanizmi",
      "dosage": "Qo'llash me'yori"
    }
  ]
}

BOG'BON 199 TALIK AGRO-BAZA:
${kbCompactList}

BOG'BON AGROMARKET OMBORIDA MAVJUD MAHSULOTLAR:
${storeProductsList || 'Ro‘yxat bo‘sh'}`;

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

    // 3. Oldin ishlagan gemini-3.8-flash va zaxira modellari
    const baseModels = ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.0-flash'];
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
                  responseMimeType: 'application/json',
                },
              }),
            });

            const data = await response.json();
            const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

            if (response.ok && rawText) {
              const cleanedJson = rawText.replace(/```json|```/g, '').trim();
              parsedResult = JSON.parse(cleanedJson);
              cachedScanModel = model;
              break;
            }

            cachedScanModel = null;
            if ((response.status === 503 || response.status === 429) && attempt === 1) {
              await sleep(600);
              continue;
            }
            break;
          } catch (e) {
            cachedScanModel = null;
          }
        }
        if (parsedResult) break;
      }
    }

    // Agar AI bazadagi ID ni qaytargan bo'lsa, bazadagi to'liq ma'lumot bilan boyitish
    if (parsedResult && parsedResult.matched_kb_id) {
      const kbItem = AGRONOMIC_KB.find((x) => Number(x.id) === Number(parsedResult.matched_kb_id));
      if (kbItem) {
        parsedResult.source = `Bog‘bon 199+ Agro-Baza (#${kbItem.id})`;
        if (parsedResult.visual_symptoms) {
          parsedResult.causes =
            `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms}\n` +
            `**Qo‘zg‘atuvchi:** *${kbItem.sabab}*\n` +
            `**Baza tavsifi:** ${kbItem.tavsif}`;
        }
        parsedResult.treatment =
          `**Oldini olish:** ${kbItem.oldini_olish}\n` +
          `**Kurash choralari:** ${kbItem.kurash}` +
          (kbItem.izoh ? `\n**Eslatma:** ${kbItem.izoh}` : '');
      }
    } else if (parsedResult && parsedResult.visual_symptoms) {
      parsedResult.causes =
        `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms}\n` +
        (parsedResult.causes || '');
    }

    // 4. Zaxira: Gemini API vaqtincha javob bermasa, 199 talik bazadan qidirish
    if (!parsedResult) {
      if (directKbMatch) {
        parsedResult = {
          source: `Bog‘bon 199+ Agro-Baza (#${directKbMatch.id})`,
          confidence: 'Baza protokoli',
          crop: directKbMatch.ekin,
          problem: `${directKbMatch.nomi} (${directKbMatch.turi})`,
          causes: `**Qo‘zg‘atuvchi / Sabab:** *${directKbMatch.sabab}*\n**Tavsif:** ${directKbMatch.tavsif}\n**Klinik belgilari:** ${directKbMatch.belgilar}`,
          treatment: `**Oldini olish:** ${directKbMatch.oldini_olish}\n**Kurash choralari:** ${directKbMatch.kurash}${directKbMatch.izoh ? `\n**Eslatma:** ${directKbMatch.izoh}` : ''}`,
          products: [],
        };
      } else {
        parsedResult = {
          source: 'Bog‘bon AI + Agronom Nazorati',
          confidence: 'Dastlabki ko‘rik',
          crop: notes ? notes.slice(0, 40) : 'Aniqlanmoqda (Agronom ko‘rigida)',
          problem: 'Rasmingiz Agronom Javlon Kamolovga yuborildi',
          causes: 'Rasmni tahlil qiluvchi AI serverida **vaqtinchalik yuklama** kuzatildi. Ekin nomi va belgilarni yozsangiz, **199 talik bazadan** darhol javob olasiz.',
          treatment: 'Rasmingiz bosh agronomimizga yuborildi. **+998 93 889 88 08** raqami orqali bog‘lanamiz yoki 1 daqiqadan so‘ng qayta urinib ko‘ring.',
          products: [],
        };
      }
    }

    // Omborda bor mahsulotlarni filtrlash
    let productsArr = Array.isArray(parsedResult.products) ? parsedResult.products : [];
    if (Array.isArray(catalogItems) && catalogItems.length > 0 && productsArr.length > 0) {
      const validNames = catalogItems.map((c) => c.name.toLowerCase().trim());
      productsArr = productsArr.filter((p) => {
        const pName = (p.name || '').toLowerCase().trim();
        return validNames.some((v) => v.includes(pName) || pName.includes(v));
      });
    }

    const toTgHtml = (str) => escapeHtml(str).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

    const productsHtmlList = productsArr
      .map(
        (p, i) =>
          `${i + 1}. <b>${escapeHtml(p.name)}</b> [${escapeHtml(p.group || 'Agropreparat')}]\n` +
          `   • <i>Nima uchun:</i> ${toTgHtml(p.reason)}\n` +
          `   • <i>Ta'siri:</i> ${toTgHtml(p.mechanism)}\n` +
          `   • <i>Me'yori:</i> ${toTgHtml(p.dosage)}`
      )
      .join('\n\n');

    // Telegramga RASM + MIJOZ KONTAKTI + MANBA yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      try {
        const shortCaption =
          `🔬 <b>AI Rasm Diagnostika (Bog'bon Agromarket)</b>\n\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)}\n` +
          `📞 <b>Telefon:</b> ${escapeHtml(cleanPhone)}\n` +
          `📚 <b>Manba:</b> ${escapeHtml(parsedResult.source)}\n` +
          `🌿 <b>O'simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}\n` +
          `📝 <b>Mijoz izohi:</b> ${escapeHtml(notes || 'Yo‘q')}`;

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

        const fullDetailsMsg =
          `📋 <b>Batafsil tahlil (${escapeHtml(cleanName)} — ${escapeHtml(cleanPhone)}):</b>\n\n` +
          `⚠️ <b>Belgilar va sabablar:</b> ${toTgHtml(parsedResult.causes)}\n\n` +
          `💊 <b>Davolash rejasi:</b> ${toTgHtml(parsedResult.treatment)}\n\n` +
          `🛒 <b>Tavsiya etilgan mahsulotlar:</b>\n${productsHtmlList || 'Ombor mahsulotlari tanlanmadi'}`;

        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: ADMIN_ID,
            text: fullDetailsMsg.slice(0, 4000),
            parse_mode: 'HTML',
          }),
        });
      } catch (tgErr) {
        console.error('Telegram yuborish xatosi:', tgErr);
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
