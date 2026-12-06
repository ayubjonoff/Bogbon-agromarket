export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { imageBase64, mimeType, prompt: userNote, clientName, clientPhone } = req.body;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const TG_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const TG_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

    const systemPrompt = `Sen Bog'bon Agromarket (Jomboy, Samarqand) bosh agronomisan. Rasm va mijoz izohi asosida o'simlik muammosini aniqla va javobni FAQAT quyidagi JSON formatda o'zbek tilida qaytar:
{
  "tashxis": {
    "ekin_turi": "Ekin nomi",
    "asosiy_muammo": "Kasallik yoki zararkunanda nomi",
    "lotincha_nomi": "Ilmiy lotincha nomi (Google Images qidiruvi uchun)",
    "kuzatilgan_belgilar": ["1-belgi", "2-belgi", "3-belgi"]
  },
  "kurash_choralari": {
    "kimyoviy_ishlov": [
      {
        "turi": "Preparat turi (Akaritsid / Fungitsid / Insektitsid / Mikroo'g'it)",
        "preparatlar": ["Preparat nomi va 10 l suvga sarf me'yori"]
      }
    ],
    "agronom_tavsiyasi": "Qisqa parvarish va oziqlantirish maslahati"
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

    // Telegramga avtomatik yuborish
    if (TG_BOT_TOKEN && TG_CHAT_ID) {
      const t = parsed.tashxis || {};
      const meds = (parsed.kurash_choralari?.kimyoviy_ishlov || [])
        .flatMap(g => g.preparatlar || [])
        .join('\n  • ');
      const googleImgLink = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent((t.lotincha_nomi || t.asosiy_muammo || '') + ' plant disease')}`;

      const tgCaption = [
        `🌿 <b>YANGI AI TASHXIS — Bog‘bon Agromarket</b>`,
        `👤 <b>Mijoz:</b> ${clientName || 'Kiritilmagan'}`,
        `📞 <b>Telefon:</b> ${clientPhone || 'Kiritilmagan'}`,
        `🌱 <b>Ekin:</b> ${t.ekin_turi || '—'}`,
        `⚠️ <b>Tashxis:</b> ${t.asosiy_muammo || '—'}`,
        `📝 <b>Izoh:</b> ${userNote || 'Yo‘q'}`,
        `💊 <b>Tavsiya:</b>\n  • ${meds || '—'}`,
        `🖼️ <a href="${googleImgLink}">Kasallik rasmlarini internetda ko‘rish</a>`
      ].join('\n').slice(0, 1020);

      if (imageBase64) {
        const imgBuffer = Buffer.from(imageBase64, 'base64');
        const formData = new FormData();
        formData.append('chat_id', TG_CHAT_ID);
        formData.append('photo', new Blob([imgBuffer], { type: mimeType || 'image/jpeg' }), 'plant.jpg');
        formData.append('caption', tgCaption);
        formData.append('parse_mode', 'HTML');

        await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendPhoto`, {
          method: 'POST',
          body: formData
        });
      } else {
        await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: TG_CHAT_ID, text: tgCaption, parse_mode: 'HTML' })
        });
      }
    }

    return res.status(200).json(parsed);
  } catch (err) {
    console.error('Diagnose error:', err);
    return res.status(500).json({ error: err.message });
  }
}
