// api/diagnose.js
let cachedScanModel = null;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      imageBase64,
      image,
      mimeType = 'image/jpeg',
      notes = '',
      userNotes = '',
      clientName = '',
      clientPhone = '',
    } = req.body;

    const rawImg = imageBase64 || image;
    const noteText = notes || userNotes || '';

    if (!rawImg) {
      return res.status(400).json({ error: 'Rasm yuborilmadi' });
    }

    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;
    const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // 1. Supabase bazasidan ombordagi mahsulotlarni yuklash
    let storeProductsList = '';
    if (SUPABASE_URL && SUPABASE_KEY) {
      try {
        const sbRes = await fetch(
          `${SUPABASE_URL}/rest/v1/products?select=id,name,category,composition,description,price&limit=300`,
          {
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
          }
        );
        if (sbRes.ok) {
          const items = await sbRes.json();
          if (Array.isArray(items) && items.length > 0) {
            storeProductsList = items
              .map(
                (p) =>
                  `• ID:${p.id} | Nomi: ${p.name} | Bo‘lim: ${p.category || '-'} | Tarkibi: ${p.composition || '-'} | Tavsif: ${p.description || '-'} | Narxi: ${p.price || 'Kelishiladi'}`
              )
              .join('\n');
          }
        }
      } catch (err) {
        console.error('Supabase o‘qish xatosi:', err);
      }
    }

    // 2. Gemini uchun qat'iy agronomik ko'rsatma
    const promptText = `Sen "Bog'bon Agromarket" (Samarqand) bosh agronomi va fitopatologisan. Mijoz yuklagan o'simlik rasmini va izohini ("${noteText}") chuqur tahlil qil.

QAT'IY QOIDALAR:
1. HECH QACHON "muammo yo'q" yoki "sog'lom" deb bo'sh qaytarma! Agar og'ir infeksiya ko'rinmasa ham, barg uchi qurishi, xloroz, oziqa elementlari (N, P, K, Fe, Mg, Ca) yetishmovchiligi, sug'orish stresi, ildiz bo'g'ilishi yoki profilaktika zarurligini albatta aniqlab yoz.
2. "products" massivida ALBATTA 2-3 ta aniq mahsulot tavsiya qil! Ular FAQAT quyidagi "BOG'BON AGROMARKET SUPABASE OMBORI" ro'yxatidan olingan real mahsulotlar bo'lishi shart.
3. Har bir mahsulot uchun: nima uchun tanlanganini, ta'sir etuvchi moddasi o'simlikka qanday ta'sir qilishini (ta'sir mexanizmi) va qo'llash me'yorini yoz.

FAQAT quyidagi JSON formatda javob ber (boshqa matn yozma):
{
  "has_issue": true,
  "crop": "O'simlik yoki ekin nomi",
  "problem": "Aniqlangan asosiy muammo yoki oziqa/parvarish yetishmovchiligi",
  "severity": "O'rtacha / Yuqori / Boshlang'ich bosqich",
  "causes": "Kelib chiqish sabablari batafsil",
  "treatment": "Bosqichma-bosqich davolash va parvarish rejasi",
  "products": [
    {
      "name": "Supabase omboridagi aniq mahsulot nomi",
      "reason": "Nima uchun bu muammoga aynan shu mahsulot kerak",
      "mechanism": "Ta'sir etuvchi moddasining o'simlikka ta'sir mexanizmi",
      "dosage": "Qo'llash me'yori va usuli"
    }
  ]
}

BOG'BON AGROMARKET SUPABASE OMBORI:
${storeProductsList || 'Ombor ro‘yxati yuklanmadi'}`;

    const models = cachedScanModel
      ? [cachedScanModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let parsedResult = null;
    let lastErr = '';

    // Base64 va MIME turini ajratish
    let detectedMime = mimeType;
    let cleanBase64 = rawImg;
    if (rawImg.startsWith('data:')) {
      const match = rawImg.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.*)$/);
      if (match) {
        detectedMime = match[1];
        cleanBase64 = match[2];
      } else {
        cleanBase64 = rawImg.split(',')[1] || rawImg;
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
            temperature: 0.25,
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

    const productsArr = Array.isArray(parsedResult.products) ? parsedResult.products : [];

    const productsHtmlList = productsArr
      .map(
        (p, i) =>
          `${i + 1}. <b>${escapeHtml(p.name)}</b>\n` +
          `   • <i>Nima uchun:</i> ${escapeHtml(p.reason)}\n` +
          `   • <i>Ta'siri:</i> ${escapeHtml(p.mechanism)}\n` +
          `   • <i>Me'yori:</i> ${escapeHtml(p.dosage)}`
      )
      .join('\n\n');

    // 3. TELEGRAMGA RASM BILAN BIRGA YUBORISH (sendPhoto)
    if (BOT_TOKEN && ADMIN_ID) {
      try {
        const shortCaption =
          `🔬 <b>AI Rasm Diagnostika (Bog'bon Agromarket)</b>\n\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(clientName || 'Ko‘rsatilmagan')} (${escapeHtml(clientPhone || '-')})\n` +
          `🌿 <b>O‘simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}\n` +
          `📝 <b>Mijoz izohi:</b> ${escapeHtml(noteText || 'Yo‘q')}`;

        // Base64 ni Blob ga aylantirib sendPhoto orqali yuborish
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

        // To'liq tashxis va Supabase mahsulotlarini darhol rasm tagidan matn qilib yuborish
        const fullDetailsMsg =
          `📋 <b>Batafsil tahlil va Bog'bon omboridan tavsiyalar:</b>\n\n` +
          `⚠️ <b>Sabablari:</b> ${escapeHtml(parsedResult.causes)}\n\n` +
          `💊 <b>Davolash rejasi:</b> ${escapeHtml(parsedResult.treatment)}\n\n` +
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
        console.error('Telegram rasm yuborishda xato:', tgErr);
      }
    }

    // 4. Frontend (js/ai-scanner.js) uchun barcha kalitlarni birlashtirib qaytarish
    return res.status(200).json({
      has_issue: true,
      crop: parsedResult.crop,
      plant: parsedResult.crop,
      problem: parsedResult.problem,
      disease: parsedResult.problem,
      disease_name: parsedResult.problem,
      causes: parsedResult.causes,
      reason: parsedResult.causes,
      treatment: parsedResult.treatment,
      solution: parsedResult.treatment,
      products: productsArr,
      recommended_products: productsArr,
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
