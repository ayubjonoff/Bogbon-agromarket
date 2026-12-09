// api/diagnose.js
import fs from 'fs';
import path from 'path';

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

    // 1. 200 talik kasalliklar bazasini yuklash (agar fayl yoki Supabase jadvali mavjud bo'lsa)
    let diseasesBaseContext = '';
    try {
      const possiblePaths = [
        path.join(process.cwd(), 'data', 'diseases.json'),
        path.join(process.cwd(), 'diseases.json'),
        path.join(process.cwd(), 'js', 'diseases.json'),
      ];
      for (const filePath of possiblePaths) {
        if (fs.existsSync(filePath)) {
          const rawDb = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          if (Array.isArray(rawDb) && rawDb.length > 0) {
            diseasesBaseContext = rawDb
              .slice(0, 200)
              .map((d) => `- ${d.name || d.title}: ${d.symptoms || d.description || ''}`)
              .join('\n');
          }
          break;
        }
      }
    } catch (_) {}

    // 2. Supabase omboridagi mahsulotlarni yuklash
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
                  `• Nomi: ${p.name} | Bo‘lim: ${p.category || '-'} | Tarkibi: ${p.composition || '-'} | Tavsif: ${p.description || '-'}`
              )
              .join('\n');
          }
        }
      } catch (err) {
        console.error('Supabase o‘qish xatosi:', err);
      }
    }

    // 3. Gibrid Prompt: Bazada bo'lsa bazadan, bazada yo'q bo'lsa Gemini mustaqil tahlil qiladi
    const promptText = `Sen "Bog'bon Agromarket" (Samarqand) bosh agronomi va fitopatologisan. Mijoz yuklagan o'simlik rasmini va izohini ("${noteText}") tahlil qil.

ISHLASH TARTIBI:
1. Avval quyidagi "200 TALIK KASALLIKLAR BAZASI" ni tekshir. Agar o'simlikdagi muammo ushbu bazada mavjud bo'lsa, tashxisni bazadagi ma'lumotga asosla ("source": "Kasalliklar bazasi").
2. AGAR BAZADA BU MUAMMO YO'Q BO'LSA (masalan: boshqa turdagi kasallik, xona gullari muammosi, fiziologik stress yoki mikroelement yetishmovchiligi) — HECH QACHON "bazada topilmadi" yoki "muammo yo'q" deb to'xtab qolma! O'zing mustaqil fitopatologik tahlil o'tkazib aniq tashxis qo'y ("source": "AI Mustaqil Tahlil").
3. Har ikkala holatda ham yechim uchun ALBATTA "BOG'BON AGROMARKET SUPABASE OMBORI" ro'yxatidan 2-3 ta eng mos mahsulotni tanla. Har bir mahsulot uchun:
   - Nima uchun aynan shu mahsulot tanlanganini;
   - Ta'sir etuvchi moddasi o'simlikka qanday ta'sir qilishini (ta'sir mexanizmini);
   - Aniq qo'llash me'yori va tartibini tushuntir.

FAQAT quyidagi JSON formatda javob ber:
{
  "source": "Kasalliklar bazasi yoki AI Mustaqil Tahlil",
  "crop": "Aniqlangan o'simlik yoki ekin nomi",
  "problem": "Aniq tashxis nomi",
  "causes": "Kelib chiqish sabablari",
  "treatment": "Umumiy parvarish va davolash rejasi",
  "products": [
    {
      "name": "Supabase omboridagi aniq mahsulot nomi",
      "reason": "Nima uchun tanlandi",
      "mechanism": "Ta'sir etuvchi moddasining o'simlikka ta'sir mexanizmi",
      "dosage": "Qo'llash me'yori va usuli"
    }
  ]
}

200 TALIK KASALLIKLAR BAZASI:
${diseasesBaseContext || 'Lokal baza fayli ulanmagan — to‘liq AI Mustaqil Tahlil rejimida ishla.'}

BOG'BON AGROMARKET SUPABASE OMBORI:
${storeProductsList || 'Ombor ro‘yxati yuklanmadi'}`;

    const models = cachedScanModel
      ? [cachedScanModel]
      : ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

    let parsedResult = null;
    let lastErr = '';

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

    // Telegramga rasm + tashxis + tavsiyalar yuborish
    if (BOT_TOKEN && ADMIN_ID) {
      try {
        const shortCaption =
          `🔬 <b>AI Rasm Diagnostika (${escapeHtml(parsedResult.source || 'AI Tahlil')})</b>\n\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(clientName || 'Ko‘rsatilmagan')} (${escapeHtml(clientPhone || '-')})\n` +
          `🌿 <b>O‘simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}\n` +
          `📝 <b>Mijoz izohi:</b> ${escapeHtml(noteText || 'Yo‘q')}`;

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
        console.error('Telegram yuborish xatosi:', tgErr);
      }
    }

    return res.status(200).json({
      source: parsedResult.source || 'AI Mustaqil Tahlil',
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
