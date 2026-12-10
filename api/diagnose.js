// api/diagnose.js
import { getRelevantKnowledgeBase } from './knowledge-base.js';

let cachedScanModel = null;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 200 ta kasallik bazasidan mijoz izohiga eng mos yozuvni qidirish
function findBestMatchInKB(notes, kbItems) {
  if (!notes || !Array.isArray(kbItems) || kbItems.length === 0) return null;

  const q = notes
    .toLowerCase()
    .replace(/[‘’'`]/g, "'")
    .trim();
  const words = q.split(/[\s,.;:!?()-]+/).filter((w) => w.length >= 4);
  if (words.length === 0) return null;

  let bestItem = null;
  let bestScore = 0;

  for (const item of kbItems) {
    const searchable = Object.values(item)
      .filter((v) => typeof v === 'string')
      .join(' ')
      .toLowerCase()
      .replace(/[‘’'`]/g, "'");

    let score = 0;
    const itemName = String(item.nomi || '').toLowerCase().replace(/[‘’'`]/g, "'");
    const itemCrop = String(item.ekin || '').toLowerCase().replace(/[‘’'`]/g, "'");

    // Agar kasallik nomi to'g'ridan-to'g'ri yozilgan bo'lsa yuqori ball
    if (itemName && q.includes(itemName)) score += 10;

    // Ekin nomi mos kelsa
    const cropTokens = itemCrop.split(/[,/\s()-]+/).filter((w) => w.length >= 4);
    const hasCropMatch = cropTokens.some((cw) => q.includes(cw));
    if (hasCropMatch) score += 3;

    // Belgilar va kalit so'zlar mosligi
    for (const w of words) {
      if (searchable.includes(w)) {
        score += 1;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  // Kamida ekin + belgi yoki aniq kasallik nomi mos kelganda qaytariladi
  return bestScore >= 5 ? bestItem : null;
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

    // 1. Mijoz ismi va telefon raqamini majburiy tekshirish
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

    // 2. 200 ta kasallik bazasidan (knowledge-base.js) tegishli yozuvlarni olish
    const relevantKB = getRelevantKnowledgeBase(notes);
    const directKbMatch = findBestMatchInKB(notes, relevantKB);

    // Bazadan tanlangan eng yaqin 15 ta ma'lumotni AI kontekstiga tayyorlash
    const kbContextText = (relevantKB || [])
      .slice(0, 15)
      .map((item) => JSON.stringify(item))
      .join('\n');

    // 3. Bog'bon omboridagi mahsulotlar ro'yxati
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

    const promptText = `Sen "Bog'bon Agromarket" (Samarqand) bosh agronomi va fitopatologisan. Mijoz (${cleanName}) yuklagan rasmni va izohini ("${notes}") tahlil qil.

TAHLIL TARTIBI (MUHIM):
1. Avval quyidagi "BOG'BON 200+ KASALLIKLAR BAZASI" ichidan rasm va izohga mos keladigan kasallik/zararkunanda/fiziologik muammoni tekshir.
   - Agar bazada mos muammo topilsa, "source" maydoniga "Bog‘bon 200+ Agro-Baza" deb yoz va o‘sha bazadagi ilmiy ma'lumotlarga tayangan holda tashxis qo‘y.
   - Agar bazada mos muammo bo‘lmasa (yoki rasmda boshqa ekin/sug‘orish jihozi/yangi holat bo‘lsa), "source" maydoniga "Gemini AI Mustaqil Tahlil" deb yoz va o‘zing mustaqil chuqur diagnostika qil.
2. "products" massivida FAQAT "BOG'BON AGROMARKET OMBORIDA MAVJUD MAHSULOTLAR" ro'yxatidan mos keladiganlarini tanla! Ro'yxatda yo'q mahsulot nomini yozma.
3. Muhim atamalar va me'yorlarni **qalin** (**matn**) qilib yoz.

FAQAT JSON formatda javob ber:
{
  "source": "Bog‘bon 200+ Agro-Baza yoki Gemini AI Mustaqil Tahlil",
  "confidence": "Yuqori",
  "crop": "O'simlik yoki mahsulot nomi",
  "problem": "Aniqlangan kasallik, zararkunanda yoki holat nomi",
  "causes": "Kelib chiqish sabablari va belgilari (**muhim joylari qalin**)",
  "treatment": "Davolash va parvarish rejasi (**muhim qadamlar qalin**)",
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

BOG'BON 200+ KASALLIKLAR BAZASI (TANLANGAN YOZUVLAR):
${kbContextText || 'Baza bo‘sh'}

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

    // 4. Gemini modellari zanjiri + band (high demand) bo'lganda kutib qayta urinish
    const baseModels = ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
    const models = cachedScanModel
      ? [cachedScanModel, ...baseModels.filter((m) => m !== cachedScanModel)]
      : baseModels;

    let parsedResult = null;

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

          const errMsg = data?.error?.message || `HTTP ${response.status}`;
          cachedScanModel = null;

          if (response.status === 503 || response.status === 429 || errMsg.toLowerCase().includes('high demand')) {
            if (attempt === 1) {
              await sleep(1200);
              continue;
            }
          }
          break;
        } catch (e) {
          cachedScanModel = null;
        }
      }
      if (parsedResult) break;
    }

    // 5. Agar Gemini serverlari o'ta band bo'lsa: avval 200 talik bazadan topilgan natijani beradi, bo'lmasa agronomga yo'naltiradi
    if (!parsedResult) {
      if (directKbMatch) {
        parsedResult = {
          source: 'Bog‘bon 200+ Agro-Baza (To‘g‘ridan-to‘g‘ri qidiruv)',
          confidence: 'Baza protokoli',
          crop: directKbMatch.ekin || 'Qishloq xo‘jaligi ekini',
          problem: directKbMatch.nomi || 'Aniqlangan holat',
          causes: directKbMatch.sababi || directKbMatch.belgilari || 'Bazadagi klinik belgilar asosida aniqlandi.',
          treatment: directKbMatch.davolash || directKbMatch.yechim || 'Mutaxassis tavsiyasi asosida ishlov bering.',
          products: [],
        };
      } else {
        parsedResult = {
          source: 'Bog‘bon AI + Agronom Nazorati',
          confidence: 'Dastlabki ko‘rik',
          crop: notes ? notes.slice(0, 40) : 'Yuklangan namuna',
          problem: 'AI serverida vaqtinchalik yuklama yuqori — rasmingiz Agronom Javlon Kamolovga yuborildi',
          causes: 'Hozirgi daqiqada Google AI tahlil serverlarida **yuqori yuklama (High Demand)** kuzatilmoqda va bazada aynan shu matnga mos yozuv topilmadi.',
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
          `🌿 <b>Ekin/Namuna:</b> ${escapeHtml(parsedResult.crop)}\n` +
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
          `⚠️ <b>Sabablari:</b> ${toTgHtml(parsedResult.causes)}\n\n` +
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
