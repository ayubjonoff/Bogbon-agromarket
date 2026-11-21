export const config = {
  maxDuration: 60, // Vercel funksiyasi 10 soniyada uzilib qolmasligi uchun 60 soniya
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

    // 1. Barcha mavjud Gemini kalitlari va modellarini ketma-ket sinash
    const geminiKeys = [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3
    ].filter(Boolean);

    const geminiModels = ['gemini-3.8-flash', 'gemini-2.5-flash'];

    for (const key of geminiKeys) {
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

          if (gResp.ok) {
            const gData = await gResp.json();
            const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              return res.status(200).json({ result: text, provider: `gemini:${model}` });
            }
          }
        } catch (e) {
          // Keyingi kalit yoki modelga o'tish
        }
      }
    }

    // 2. Zaxira: OpenRouter (Agar Gemini kalitlari band bo'lsa)
    if (process.env.OPENROUTER_API_KEY) {
      const userContent = [{ type: 'text', text: prompt }];
      if (imageBase64) {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:${mimeType};base64,${imageBase64}` }
        });
      }

      const orResp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'google/gemini-2.0-flash-001',
          messages: [{ role: 'user', content: userContent }]
        })
      });

      if (orResp.ok) {
        const orData = await orResp.json();
        const text = orData?.choices?.[0]?.message?.content;
        if (text) {
          return res.status(200).json({ result: text, provider: 'openrouter' });
        }
      }
    }

    // 3. Zaxira: Grok (xAI)
    if (process.env.GROK_API_KEY) {
      const userContent = [{ type: 'text', text: prompt }];
      if (imageBase64) {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:${mimeType};base64,${imageBase64}` }
        });
      }

      const grokResp = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROK_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'grok-2-vision-1212',
          messages: [{ role: 'user', content: userContent }]
        })
      });

      if (grokResp.ok) {
        const grokData = await grokResp.json();
        const text = grokData?.choices?.[0]?.message?.content;
        if (text) {
          return res.status(200).json({ result: text, provider: 'grok' });
        }
      }
    }

    return res.status(503).json({
      error: 'Barcha AI kanallari vaqtincha band. Zaxira API kalitlarini tekshiring.'
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server ichki xatosi' });
  }
}
