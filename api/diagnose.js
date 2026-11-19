export const config = {
  maxDuration: 30,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { prompt, imageBase64, mimeType } = req.body;
    if (!imageBase64 && !prompt) {
      return res.status(400).json({ error: 'Rasm yoki matn yuborilmadi' });
    }

    const errorsLog = [];

    // 1. GEMINI API KALITLARI (Asosiy — 2 ta kalit navbatma-navbat)
    if (process.env.GEMINI_API_KEY) {
      const geminiKeys = process.env.GEMINI_API_KEY.split(',').map(k => k.trim()).filter(Boolean);
      const parts = [{ text: prompt || "O'simlik rasmini tahlil qil." }];
      if (imageBase64) {
        parts.push({
          inline_data: {
            mime_type: mimeType || 'image/jpeg',
            data: imageBase64,
          },
        });
      }

      for (let i = 0; i < geminiKeys.length; i++) {
        try {
          const gRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${geminiKeys[i]}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts }],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: 0.2,
                },
              }),
            }
          );

          const gData = await gRes.json();
          if (gRes.ok && gData.candidates?.[0]?.content?.parts?.[0]?.text) {
            const reply = gData.candidates[0].content.parts[0].text;
            return res.status(200).json({ result: reply, text: reply, provider: `gemini-${i + 1}` });
          } else {
            errorsLog.push(`Gemini-${i + 1}: ${gData.error?.message || gRes.status}`);
          }
        } catch (e) {
          errorsLog.push(`Gemini-${i + 1}: ${e.message}`);
        }
      }
    }

    const userContent = [{ type: 'text', text: (prompt || "O'simlik rasmini tahlil qil.") + "\n\nFaqat toza JSON formatida javob qaytar." }];
    if (imageBase64) {
      userContent.push({
        type: 'image_url',
        image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` }
      });
    }

    // 2. OPENROUTER ZAXIRASI
    if (process.env.OPENROUTER_API_KEY) {
      const orModels = [
        'google/gemma-3-27b-it:free',
        'qwen/qwen2.5-vl-72b-instruct:free'
      ];

      for (const orModel of orModels) {
        try {
          const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://bogbon3.vercel.app',
              'X-Title': 'Bogbon Agromarket'
            },
            body: JSON.stringify({
              model: orModel,
              messages: [{ role: 'user', content: userContent }],
              temperature: 0.2,
              max_tokens: 850
            })
          });

          const orData = await orRes.json();
          if (orRes.ok && orData.choices?.[0]?.message?.content) {
            const reply = orData.choices[0].message.content;
            return res.status(200).json({ result: reply, text: reply, provider: 'openrouter' });
          } else {
            errorsLog.push(`OpenRouter: ${orData.error?.message || orRes.status}`);
          }
        } catch (e) {
          errorsLog.push(`OpenRouter: ${e.message}`);
        }
      }
    }

    // 3. GROQ VISION ZAXIRASI (json_object xatosini oldini olish uchun erkin rejimda)
    if (process.env.GROQ_API_KEY) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'qwen/qwen3.8-27b',
            messages: [{ role: 'user', content: userContent }],
            temperature: 0.2,
            max_tokens: 750
          })
        });

        const groqData = await groqRes.json();
        if (groqRes.ok && groqData.choices?.[0]?.message?.content) {
          const reply = groqData.choices[0].message.content;
          return res.status(200).json({ result: reply, text: reply, provider: 'groq' });
        } else {
          errorsLog.push(`Groq: ${groqData.error?.message || groqRes.status}`);
        }
      } catch (e) {
        errorsLog.push(`Groq: ${e.message}`);
      }
    }

    return res.status(502).json({
      error: errorsLog.join(' | ') || 'API kalitlar topilmadi'
    });

  } catch (error) {
    return res.status(500).json({ error: 'Server xatosi: ' + error.message });
  }
}
