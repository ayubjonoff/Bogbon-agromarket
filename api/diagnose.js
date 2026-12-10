// api/diagnose.js
let cachedScanModel = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

    // 2. Katalog mahsulotlarini matnga aylantirish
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

QOIDALAR:
1. Agar rasmda o'simlik kasalligi/zararkunandasi bo'lsa uni aniq tashxisla. Agar rasmda sug'orish jihozi, shlang, fiting yoki boshqa qishloq xo'jaligi anjomi bo'lsa, uning vazifasi va qanday ishlatilishini tushuntir.
2. "products" massivida FAQAT quyidagi "BOG'BON AGROMARKET OMBORIDA MAVJUD MAHSULOTLAR" ro'yxatidan mos keladiganlarini tanla! Ro'yxatda yo'q nomni yozma.
3. Muhim atamalar va me'yorlarni **qalin** (**matn**) qilib yoz.

FAQAT JSON formatda javob ber:
{
  "source": "Bog'bon AI Kompleks Diagnostika",
  "confidence": "Yuqori",
  "crop": "O'simlik yoki mahsulot nomi",
  "problem": "Aniqlangan holat yoki tashxis",
  "causes": "Sabablari yoki texnik tavsifi (**muhim joylari qalin**)",
  "treatment": "Tavsiya va qo'llash tartibi (**muhim qadamlar qalin**)",
  "products": [
    {
      "name": "Ro'yxatdagi aniq mahsulot nomi",
      "group": "Guruhi",
      "reason": "Tanlanish sababi",
      "mechanism": "Ta'sir mexanizmi yoki vazifasi",
      "dosage": "Qo'llash me'yori"
    }
  ]
}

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

    // 3. Modellar ro'yxati + band (high demand) bo'lganda kutib qayta urinish
    const baseModels = ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
    const models = cachedScanModel
      ? [cachedScanModel, ...baseModels.filter((m) => m !== cachedScanModel)]
      : baseModels;

    let parsedResult = null;
    let lastErr = '';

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

          lastErr = data?.error?.message || `HTTP ${response.status}`;
          cachedScanModel = null;

          // Agar server vaqtincha band (503/429/high demand) bo'lsa, 1.2 soniya kutib qayta urinish
          if (response.status === 503 || response.status === 429 || lastErr.toLowerCase().includes('high demand')) {
            if (attempt === 1) {
              await sleep(1200);
              continue;
            }
          }
          break; // Boshqa xato bo'lsa darhol keyingi modelga o'tish
        } catch (e) {
          lastErr = e.message;
          cachedScanModel = null;
        }
      }
      if (parsedResult) break;
    }

    // 4. Agar Google serverlari o'ta band bo'lib javob bermasa ham, xato o'rniga agronomik javob qaytarish
    if (!parsedResult) {
      parsedResult = {
        source: "Bog'bon AI + Agronom Nazorati",
        confidence: "Dastlabki ko‘rik (Server band)",
        crop: notes ? notes.slice(0, 40) : "Yuklangan namuna",
        problem: "AI serverida vaqtinchalik yuklama yuqori — rasmingiz Agronom Javlon Kamolovga yuborildi",
        causes: "Hozirgi daqiqada Google AI tahlil serverlarida **yuqori yuklama (High Demand)** kuzatilmoqda. Shu sababli rasmingiz to‘g‘ridan-to‘g‘ri bosh agronomimizga yo‘naltirildi.",
        treatment: "Mutaxassisimiz rasmingizni ko‘rib chiqib, **+998 93 889 88 08** raqami orqali siz bilan bog‘lanadi yoki 1 daqiqadan so‘ng tugmani qayta bosishingiz mumkin.",
        products: []
      };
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

    // Telegramga RASM + MIJOZ KONTAKTI yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      try {
        const shortCaption =
          `🔬 <b>AI Rasm Diagnostika (Bog'bon Agromarket)</b>\n\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)}\n` +
          `📞 <b>Telefon:</b> ${escapeHtml(cleanPhone)}\n` +
          `🌿 <b>Namuna:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Holat:</b> ${escapeHtml(parsedResult.problem)}\n` +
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
          `⚠️ <b>Tavsif:</b> ${toTgHtml(parsedResult.causes)}\n\n` +
          `💊 <b>Tavsiya:</b> ${toTgHtml(parsedResult.treatment)}\n\n` +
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
