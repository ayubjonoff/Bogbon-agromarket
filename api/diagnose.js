export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { imageBase64, mimeType, prompt: userNote, clientName, clientPhone } = req.body;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
    const TG_CHAT = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;
    const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ujxpxxbbqptxqfkhxrmj.supabase.co';
    const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY topilmadi' });
    }

    // 1. Bog'bon Agromarket bazasidagi mavjud mahsulotlarni olish (agar Supabase kaliti bo'lsa)
    let storeCatalogText = '';
    if (SUPABASE_URL && SUPABASE_KEY) {
      try {
        const sbRes = await fetch(`${SUPABASE_URL}/rest/v1/products?select=name,category,active_ingredient,dosage,price&limit=180`, {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`
          }
        });
        if (sbRes.ok) {
          const items = await sbRes.json();
          if (Array.isArray(items) && items.length > 0) {
            storeCatalogText = items
              .map(p => `- ${p.name} (${p.category || ''}${p.active_ingredient ? ', ta’sir etuvchi: ' + p.active_ingredient : ''}${p.dosage ? ', me’yor: ' + p.dosage : ''})`)
              .join('\n');
          }
        }
      } catch (e) {
        console.error('Supabase catalog fetch skipped:', e.message);
      }
    }

    const catalogInstruction = storeCatalogText
      ? `\nMUHIM SHART: Kimyoviy dorilar va o'g'itlarni tavsiya qilishda BIRINCHI NAVBATDA quyidagi "Bog'bon Agromarket" do'konida MAVJUD mahsulotlar ro'yxatidagi preparatlarni tanla va nomini aynan ro'yxatdagidek yoz:\n${storeCatalogText}\n`
      : `\nMUHIM SHART: O'zbekiston bozorida va Bog'bon Agromarket do'konida keng tarqalgan samarali preparatlar (masalan: Vertimek, Oberon Rapid, Ortus, Envidor, Ridomil Gold, Topaz, Skor, Quadris, Antrakol, Previkur Enerji, Aktara, Enjio, Karatэ Zeon, Konfidor, Megafol, Isabion, Kristalon, NPK komplekslar) dan aniq nom va ta'sir etuvchi moddasi bilan tavsiya ber.\n`;

    const systemPrompt = `Sen Bog'bon Agromarket (Jomboy, Samarqand) bosh agronomisan. Yuklangan rasm va mijoz izohini chuqur tahlil qilib, fermerga to'liq, amaliy va batafsil agronomik xulosa ber.
${catalogInstruction}
Javobni FAQAT quyidagi JSON formatda o'zbek tilida qaytar:
{
  "tashxis": {
    "ekin_turi": "Aniqlangan ekin nomi",
    "asosiy_muammo": "Kasallik yoki zararkunanda nomi",
    "lotincha_nomi": "Ilmiy lotincha nomi",
    "kasallik_haqida": "Kasallik yoki zararkunandaning rivojlanish sabablari, qanday sharoitda (harorat, namlik) ko'payishi va ekinga yetkazadigan zarari haqida 2-3 jumlalik tushuntirish",
    "kuzatilgan_belgilar": ["1-belgi", "2-belgi", "3-belgi"]
  },
  "kurash_choralari": {
    "kimyoviy_ishlov": [
      {
        "turi": "Preparat guruhi (masalan: Akaritsid / Fungitsid / Insektitsid / Biostimulyator)",
        "preparatlar": [
          "Preparat nomi (ta'sir etuvchi moddasi) — 10 l suvga va 1 gektarga sarf me'yori, qo'llash tartibi"
        ]
      }
    ],
    "agrotexnik_usullar": [
      "1-agrotexnik tadbir (sug'orish rejimi, shamollatish, zararlangan barg/novdalarni olib tashlash, almashlab ekish va h.k.)",
      "2-agrotexnik tadbir",
      "3-agrotexnik tadbir"
    ],
    "oziqlantirish_va_immunitet": "O'simlik immunitetini tiklash uchun ildizdan va bargdan beriladigan mineral/mikroo'g'itlar va aminokislotalar rejasi",
    "agronom_tavsiyasi": "Takroriy ishlov muddati (necha kundan keyin), purkash vaqti, aralashtirish qoidalari va xavfsizlik bo'yicha yakuniy maslahat"
  }
}
Mijoz izohi: ${userNote || 'Kiritilmagan'}`;

    const parts = [{ text: systemPrompt }];
    if (imageBase64) {
      parts.push({ inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3
          }
        })
      }
    );

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      return res.status(500).json({ error: geminiData?.error?.message || 'Gemini API xatosi' });
    }

    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    // Telegramga to'liq hisobot va rasmni PARALLEL yuborish
    if (TG_TOKEN && TG_CHAT) {
      const t = parsed.tashxis || {};
      const k = parsed.kurash_choralari || {};

      const meds = (k.kimyoviy_ishlov || [])
        .map(g => `<b>${g.turi}:</b>\n` + (g.preparatlar || []).map(p => `  • ${p}`).join('\n'))
        .join('\n');

      const agroSteps = (k.agrotexnik_usullar || [])
        .map(s => `  • ${s}`)
        .join('\n');

      const googleImgLink = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent((t.lotincha_nomi || t.asosiy_muammo || '') + ' plant disease')}`;

      const fullReport = [
        `🌿 <b>YANGI BATAFSIL AI TASHXIS — Bog‘bon Agromarket</b>`,
        ``,
        `👤 <b>Mijoz:</b> ${clientName || '—'}`,
        `📞 <b>Telefon:</b> ${clientPhone || '—'}`,
        `🌱 <b>Ekin:</b> ${t.ekin_turi || '—'}`,
        `⚠️ <b>Tashxis:</b> ${t.asosiy_muammo || '—'} <i>(${t.lotincha_nomi || ''})</i>`,
        `📖 <b>Tavsif:</b> ${t.kasallik_haqida || '—'}`,
        `📝 <b>Mijoz izohi:</b> ${userNote || 'Yo‘q'}`,
        ``,
        `🧪 <b>Kimyoviy kurash (Bog‘bon preparatlari):</b>`,
        meds || '—',
        ``,
        `🚜 <b>Agrotexnik tadbirlar:</b>`,
        agroSteps || '—',
        ``,
        `💧 <b>Oziqlantirish va immunitet:</b> ${k.oziqlantirish_va_immunitet || '—'}`,
        `👨‍🌾 <b>Agronom xulosasi:</b> ${k.agronom_tavsiyasi || '—'}`,
        `🖼️ <a href="${googleImgLink}">Kasallik rasmlarini internetda ko‘rish</a>`
      ].join('\n');

      const tgTasks = [
        fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: TG_CHAT,
            text: fullReport.slice(0, 4000),
            parse_mode: 'HTML',
            disable_web_page_preview: true
          })
        })
      ];

      if (imageBase64) {
        const imgBuffer = Buffer.from(imageBase64, 'base64');
        const formData = new FormData();
        formData.append('chat_id', TG_CHAT);
        formData.append('photo', new Blob([imgBuffer], { type: mimeType || 'image/jpeg' }), 'plant.jpg');
        formData.append('caption', `📸 <b>${clientName || 'Mijoz'}</b> (${clientPhone || 'raqamsiz'}) — ${t.asosiy_muammo || ''}`);
        formData.append('parse_mode', 'HTML');

        tgTasks.push(
          fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendPhoto`, {
            method: 'POST',
            body: formData
          })
        );
      }

      await Promise.allSettled(tgTasks);
    }

    return res.status(200).json(parsed);
  } catch (err) {
    console.error('Diagnose error:', err);
    return res.status(500).json({ error: err.message });
  }
}
