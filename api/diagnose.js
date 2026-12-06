export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { imageBase64, mimeType, prompt: userNote, clientName, clientPhone } = req.body;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
    const TG_CHAT = process.env.TELEGRAM_CHAT_ID || process.env.CHAT_ID;

    const systemPrompt = `Sen Bog'bon Agromarket (Jomboy, Samarqand) bosh agronomisan. Yuklangan rasm va mijoz izohini chuqur tahlil qilib, o'simlik muammosini aniqla va javobni FAQAT quyidagi JSON formatda o'zbek tilida qaytar:
{
  "tashxis": {
    "ekin_turi": "Aniqlangan ekin nomi",
    "asosiy_muammo": "Aniqlangan kasallik yoki zararkunanda nomi",
    "lotincha_nomi": "Ilmiy lotincha nomi (Google Images qidiruvi uchun)",
    "kuzatilgan_belgilar": ["1-belgi", "2-belgi", "3-belgi"]
  },
  "kurash_choralari": {
    "kimyoviy_ishlov": [
      {
        "turi": "Preparat turi (Fungitsid / Insektitsid / Akaritsid / Mikroo'g'it)",
        "preparatlar": ["Preparat nomi va 10 l suvga sarf me'yori"]
      }
    ],
    "agronom_tavsiyasi": "Parvarish, takroriy ishlov va oziqlantirish bo'yicha aniq agronomik maslahat"
  }
}
Mijoz izohi: ${userNote || 'Kiritilmagan'}`;

    const parts = [{ text: systemPrompt }];
    if (imageBase64) {
      parts.push({ inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64 } });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    // Telegramga avtomatik yuborish (1-qism: rasm, 2-qism: mijoz ma'lumotlari + to'liq AI xulosasi)
    if (TG_TOKEN && TG_CHAT) {
      const t = parsed.tashxis || {};
      const meds = (parsed.kurash_choralari?.kimyoviy_ishlov || [])
        .map(g => `<b>${g.turi}:</b>\n` + (g.preparatlar || []).map(p => `  • ${p}`).join('\n'))
        .join('\n');
      const googleImgLink = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent((t.lotincha_nomi || t.asosiy_muammo || '') + ' plant disease')}`;

      const fullReport = [
        `🌿 <b>YANGI AI TASHXIS — Bog‘bon Agromarket</b>`,
        ``,
        `👤 <b>Mijoz ismi:</b> ${clientName || 'Kiritilmagan'}`,
        `📞 <b>Telefon raqami:</b> ${clientPhone || 'Kiritilmagan'}`,
        `🌱 <b>Ekin turi:</b> ${t.ekin_turi || '—'}`,
        `⚠️ <b>AI Tashxisi:</b> ${t.asosiy_muammo || '—'}`,
        `📝 <b>Mijoz izohi:</b> ${userNote || 'Yo‘q'}`,
        ``,
        `💊 <b>AI Tavsiya etgan preparatlar:</b>`,
        meds || '—',
        ``,
        `🌱 <b>Agronom maslahati:</b> ${parsed.kurash_choralari?.agronom_tavsiyasi || '—'}`,
        `🖼️ <a href="${googleImgLink}">Kasallik rasmlarini internetda ko‘rish</a>`
      ].join('\n');

      if (imageBase64) {
        const imgBuffer = Buffer.from(imageBase64, 'base64');
        const formData = new FormData();
        formData.append('chat_id', TG_CHAT);
        formData.append('photo', new Blob([imgBuffer], { type: mimeType || 'image/jpeg' }), 'plant.jpg');
        formData.append('caption', `📸 <b>${clientName || 'Mijoz'}</b> (${clientPhone || 'raqamsiz'}) yuklagan rasm`);
        formData.append('parse_mode', 'HTML');

        await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendPhoto`, {
          method: 'POST',
          body: formData
        });
      }

      await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TG_CHAT,
          text: fullReport,
          parse_mode: 'HTML',
          disable_web_page_preview: true
        })
      });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    console.error('Diagnose error:', err);
    return res.status(500).json({ error: err.message });
  }
}
