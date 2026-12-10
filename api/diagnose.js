// api/diagnose.js
let cachedScanModel = null;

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

    // 2. Frontenddan kelgan katalog mahsulotlarini matnga aylantirish
    let storeProductsList = '';
    if (Array.isArray(catalogItems) && catalogItems.length > 0) {
      storeProductsList = catalogItems
        .map(
          (p) =>
            `• Nomi: "${p.name}" | Guruhi: "${p.group || 'Agropreparat'}" | Tarkibi: ${p.comp || '-'} | Izoh: ${p.desc || '-'}`
        )
        .join('\n');
    }

    // 3. Gemini uchun qat'iy ko'rsatma
    const promptText = `Sen "Bog'bon Agromarket" (Samarqand) bosh agronomi va fitopatologisan. Mijoz (${cleanName}) yuklagan o'simlik rasmini va izohini ("${notes}") chuqur tahlil qil.

QAT'IY QOIDALAR:
1. "products" massivida FAQAT quyidagi "BOG'BON AGROMARKET OMBORIDA MAVJUD MAHSULOTLAR" ro'yxatida yozilgan aniq nomlarni tanla! Ro'yxatda yo'q preparatni (masalan: Kendal va h.k.) MUTLAQO yozma!
2. "causes", "treatment", "reason", "mechanism" va "dosage" matnlari ichida eng muhim atamalar, kasallik qo'zg'atuvchisi, faol modda nomi, suv/doza nisbati va kritik ogohlantirishlarni albatta **qalin harflar** (**matn**) bilan belgilab yoz!
3. Har bir tanlangan mahsulot uchun "group" maydoniga uning aniq guruhini yoz (Fungitsid, Insektitsid, Akaritsid, Gerbitsid, Mineral o'g'it, Suyuq o'g'it, O'sish regulyatori, Substrat va h.k.).
4. "confidence" maydoniga rasm aniqligiga qarab tashxis ishonchliligini yoz (masalan: "Yuqori (aniq belgilar)" yoki "O'rta (qo'shimcha ko'rik tavsiya etiladi)").
5. Agar o'simlikda og'ir kasallik bo'lmasa ham, barg uchi qurishi, stress yoki oziqa yetishmovchiligini aniqlab, ombordan mos o'g'it yoki himoya vositasini tavsiya qil.

FAQAT quyidagi JSON formatda javob ber:
{
  "source": "Bog'bon AI Kompleks Diagnostika",
  "confidence": "Yuqori (aniq belgilar)",
  "crop": "O'simlik yoki ekin nomi",
  "problem": "Aniqlangan muammo yoki tashxis (ilmiy nomi bilan)",
  "causes": "Kelib chiqish sabablari (muhim joylari **qalin** qilingan holda)",
  "treatment": "Parvarish va davolash rejasi (muhim qadamlar va dozalar **qalin** qilingan holda)",
  "products": [
    {
      "name": "Ro'yxatdagi aniq mahsulot nomi",
      "group": "Guruhi (Fungitsid / Insektitsid / Mineral o'g'it / O'sish regulyatori)",
      "reason": "Nima uchun aynan shu mahsulot tanlandi (**muhim sababi** bilan)",
      "mechanism": "**Ta'sir etuvchi moddasi** va uning o'simlikka ta'sir mexanizmi",
      "dosage": "**Qo'llash me'yori** va ishlatish usuli"
    }
  ]
}

BOG'BON AGROMARKET OMBORIDA MAVJUD MAHSULOTLAR (${catalogItems.length} ta):
${storeProductsList || 'Ro‘yxat bo‘sh'}`;

    const models = cachedScanModel
      ? [cachedScanModel]
      : ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-3-flash-preview'];

    let parsedResult = null;
    let lastErr = '';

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

    for (const model of models) {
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
        try {
          const cleanedJson = rawText.replace(/```json|```/g, '').trim();
          parsedResult = JSON.parse(cleanedJson);
          cachedScanModel = model;
          break;
        } catch (e) {
          lastErr = 'JSON format xatosi';
        }
      } else {
        cachedScanModel = null;
        lastErr = data?.error?.message || `HTTP ${response.status}`;
      }
    }

    if (!parsedResult) {
      return res.status(500).json({ error: `AI tahlil xatosi: ${lastErr}` });
    }

    // Omborda bor mahsulotlarni filtrlash
    let productsArr = Array.isArray(parsedResult.products) ? parsedResult.products : [];
    if (Array.isArray(catalogItems) && catalogItems.length > 0) {
      const validNames = catalogItems.map((c) => c.name.toLowerCase().trim());
      productsArr = productsArr.filter((p) => {
        const pName = (p.name || '').toLowerCase().trim();
        return validNames.some((v) => v.includes(pName) || pName.includes(v));
      });
    }

    // Telegram uchun **bold** ni HTML <b> ga aylantirish
    const toTgHtml = (str) =>
      escapeHtml(str).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

    const productsHtmlList = productsArr
      .map(
        (p, i) =>
          `${i + 1}. <b>${escapeHtml(p.name)}</b> [${escapeHtml(p.group || 'Agropreparat')}]\n` +
          `   • <i>Nima uchun:</i> ${toTgHtml(p.reason)}\n` +
          `   • <i>Ta'siri:</i> ${toTgHtml(p.mechanism)}\n` +
          `   • <i>Me'yori:</i> ${toTgHtml(p.dosage)}`
      )
      .join('\n\n');

    // Telegramga RASM + MIJOZ KONTAKTI + TASHXIS yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      try {
        const shortCaption =
          `🔬 <b>AI Rasm Diagnostika (Bog'bon Agromarket)</b>\n\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)}\n` +
          `📞 <b>Telefon:</b> ${escapeHtml(cleanPhone)}\n` +
          `🌿 <b>O‘simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}\n` +
          `📊 <b>Ishonchlilik:</b> ${escapeHtml(parsedResult.confidence || 'Yuqori')}\n` +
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
          `🛒 <b>Tavsiya etilgan mahsulotlar:</b>\n${productsHtmlList || 'Ombor mahsulotlari topilmadi'}`;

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
