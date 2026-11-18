export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Faqat POST ruxsat etilgan' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Vercel Environment Variables da GEMINI_API_KEY topilmadi' });
  }

  try {
    const { prompt, imageBase64, mimeType } = req.body || {};
    if (!prompt && !imageBase64) {
      return res.status(400).json({ error: 'Rasm yoki matn yuborilmadi' });
    }

    const parts = [];
    if (prompt) parts.push({ text: prompt });
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: imageBase64
        }
      });
    }

    // Asosiy (4 Hydrogen) va zaxira modellar zanjiri
    const models = [
      'gemini-4-hydrogen',
      'gemini-3.8-flash',
      'gemini-3.5-flash-lite'
    ];

    let lastStatus = 500;
    let lastErrorMessage = 'Gemini API xatoligi';

    for (const model of models) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: 'application/json',
              thinkingConfig: {
                thinkingLevel: 'low'
              }
            }
          })
        }
      );

      const data = await response.json();

      if (response.ok) {
        const responseParts = data?.candidates?.[0]?.content?.parts || [];
        const resultText =
          responseParts.find((p) => !p.thought && p.text)?.text ||
          responseParts[0]?.text ||
          '';

        return res.status(200).json({ result: resultText, modelUsed: model });
      }

      lastStatus = response.status;
      lastErrorMessage = data?.error?.message || 'Gemini API xatoligi';

      // Agar model vaqtincha band (503) yoki limitga yetgan (429) bo'lsa, keyingi modelga o'tadi
      if (response.status === 503 || response.status === 429 || response.status === 502) {
        console.warn(`${model} band (${response.status}), zaxira modelga o'tilmoqda...`);
        continue;
      }

      // Boshqa turdagi xato (masalan, API kalit noto'g'ri bo'lsa) darhol qaytariladi
      return res.status(response.status).json({ error: lastErrorMessage });
    }

    return res.status(lastStatus).json({
      error:
        lastStatus === 503
          ? 'AI serverlari hozir juda band. Iltimos, 10 soniyadan keyin qayta urinib ko‘ring.'
          : lastErrorMessage
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server xatoligi' });
  }
}
