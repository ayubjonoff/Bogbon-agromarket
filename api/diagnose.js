export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { imageBase64, mimeType, prompt: userNote, clientName, clientPhone } = req.body;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
    const TG_CHAT = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY topilmadi' });
    }

    const systemPrompt = `Sen Bog'bon Agromarket (Jomboy, Samarqand) bosh agronomisan. Yuklangan rasm va mijoz izohini tahlil qilib, javobni FAQAT quyidagi JSON formatda o'zbek tilida qaytar:
{
  "tashxis": {
    "ekin_turi": "Aniqlangan ekin nomi",
    "asosiy_muammo": "Aniqlangan kasallik yoki zararkunanda nomi",
    "lotincha_nomi": "Ilmiy lotincha nomi",
    "kuzatilgan_belgilar": ["1-belgi", "2-belgi"]
  },
  "kurash_choralari": {
    "kimyoviy_ishlov": [
      {
        "turi": "Fungitsid / Insektitsid / Akaritsid / Mikroo'g'it",
        "preparatlar": ["Preparat nomi va 10 l suvga sarf me'yori"]
      }
    ],
    "agronom_tavsiyasi": "Qisqa va aniq agronomik maslahat"
  }
}
Mijoz izohi: ${userNote || 'Kiritilmagan'}`;

    const parts = [{ text: systemPrompt }];
    if (imageBase64) {
      parts.push({ inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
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

    // Telegramga rasm va matnni PARALLEL (bir vaqtda) yuborish
    if (TG_TOKEN && TG_CHAT) {
      const t = parsed.tashxis || {};
      const meds = (parsed.kurash_choralari?.kimyoviy_ishlov || [])
        .map(g => `<b>${g.turi}:</b>\n` + (g.preparatlar || []).map(p => `  • ${p}`).join('\n'))
        .join('\n');
      const googleImgLink = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent((t.lotincha_nomi || t.asosiy_muammo || '') + ' plant disease')}`;

      const fullReport = [
        `🌿 <b>YANGI AI TASHXIS — Bog‘bon Agromarket</b>`,
        ``,
        `👤 <b>Mijoz:</b> ${clientName || '—'}`,
        `📞 <b>Telefon:</b> ${clientPhone || '—'}`,
        `🌱 <b>Ekin:</b> ${t.ekin_turi || '—'}`,
        `⚠️ <b>Tashxis:</b> ${t.asosiy_muammo || '—'}`,
        `📝 <b>Izoh:</b> ${userNote || 'Yo‘q'}`,
        ``,
        `💊 <b>Preparatlar:</b>`,
        meds || '—',
        ``,
        `🌱 <b>Tavsiya:</b> ${parsed.kurash_choralari?.agronom_tavsiyasi || '—'}`,
        `🖼️ <a href="${googleImgLink}">Kasallik rasmlarini ko‘rish</a>`
      ].join('\n');

      const tgTasks = [
        fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: TG_CHAT,
            text: fullReport,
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
        formData.append('caption', `📸 <b>${clientName || 'Mijoz'}</b> (${clientPhone || 'raqamsiz'})`);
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
