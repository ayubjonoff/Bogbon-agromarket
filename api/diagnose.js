export const config = {
  maxDuration: 30,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { image, description } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'Rasm yuborilmadi' });
    }

    const base64Data = image.includes(',') ? image.split(',')[1] : image;
    const mimeType = image.includes(';') ? image.split(';')[0].split(':')[1] : 'image/jpeg';

    const prompt = `Sen "Bog'bon Agromarket" (Jomboy) bosh agronomisan. Yuklangan o'simlik rasmini tahlil qil.
Foydalanuvchi izohi: "${description || "Ko'rsatilmagan"}".

Quyidagi tartibda qisqa, aniq va tushunarli o'zbek tilida javob ber (maksimal 180 so'z):
1. 🌱 Ekin turi va tashxis (kasallik yoki zararkunanda nomi)
2. 🔍 Sababi va belgilari
3. 💊 Tavsiya etiladigan chora va preparat turi (fungitsid, insektitsid yoki o'g'it)

Agar rasmda o'simlik bo'lmasa, buni muloyimlik bilan ayt.`;

    // 1-URINISH: GROQ VISION (O'ta tezkor - 1-2 soniya)
    if (process.env.GROQ_API_KEY) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'meta-llama/llama-4-scout-17b-16e-instruct',
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } }
                ]
              }
            ],
            temperature: 0.3,
            max_tokens: 500
          })
        });

        if (groqRes.ok) {
          const groqData = await groqRes.json();
          const reply = groqData.choices?.[0]?.message?.content;
          if (reply) {
            return res.status(200).json({ diagnosis: reply, result: reply, text: reply, provider: 'groq' });
          }
        }
      } catch (e) {
        console.error('Groq xatosi:', e.message);
      }
    }

    // 2-URINISH (ZAXIRA): GEMINI API
    if (process.env.GEMINI_API_KEY) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } }
              ]
            }]
          })
        }
      );

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const reply = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return res.status(200).json({ diagnosis: reply, result: reply, text: reply, provider: 'gemini' });
        }
      }
    }

    return res.status(502).json({ error: 'AI xizmatlari vaqtincha band. Qayta urinib ko‘ring.' });

  } catch (error) {
    return res.status(500).json({ error: 'Server ichki xatosi: ' + error.message });
  }
}
