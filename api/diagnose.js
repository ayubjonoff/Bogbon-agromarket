export const config = {
  maxDuration: 60,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { prompt, imageBase64, mimeType = 'image/jpeg' } = req.body || {};
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt kiritilmadi' });
    }

    const geminiKeys = [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3
    ].filter(Boolean);

    if (geminiKeys.length === 0 && !process.env.OPENROUTER_API_KEY && !process.env.GROK_API_KEY) {
      return res.status(503).json({
        error: 'Vercel Environment Variables ichida birorta ham API kalit topilmadi! Redeploy qiling.'
      });
    }

    const errors = [];
    const geminiModels = ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];

    for (let kIdx = 0; kIdx < geminiKeys.length; kIdx++) {
      const key = geminiKeys[kIdx];
      for (const model of geminiModels) {
        try {
          const parts = [{ text: prompt }];
          if (imageBase64) {
            parts.push({
              inline_data: { mime_type: mimeType, data: imageBase64 }
            });
          }

          const gResp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts }],
                generationConfig: {
                  temperature: 0.3,
                  responseMimeType: 'application/json'
                }
              })
            }
          );

          const gData = await gResp.json();
          if (gResp.ok) {
            const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              return res.status(200).json({ result: text, provider: `gemini:${model}` });
            }
          } else {
            errors.push(`Key#${kIdx + 1} (${model}): ${gData?.error?.message || gResp.status}`);
          }
        } catch (e) {
          errors.push(`Key#${kIdx + 1} (${model}): ${e.message}`);
        }
      }
    }

    return res.status(503).json({
      error: errors[0] || 'AI javob bermadi'
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server ichki xatosi' });
  }
}
