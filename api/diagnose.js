function extractValidJson(raw) {
  if (!raw) return null;
  let cleaned = raw.replace(/```json|```/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }
  try {
    JSON.parse(cleaned);
    return cleaned;
  } catch {
    return null;
  }
}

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
    const compactInstruction = "\n\nMUHIM: Javobni qisqa, lo‘nda va 100% yopilgan valid JSON formatida ber (ortiqcha uzun matn yozma).";

    // 1. GEMINI API KALITLARI (maxOutputTokens: 2048 — javob hech qachon kesilmaydi)
    if (process.env.GEMINI_API_KEY) {
      const geminiKeys = process.env.GEMINI_API_KEY.split(',').map(k => k.trim()).filter(Boolean);
      const parts = [{ text: (prompt || "O'simlik rasmini tahlil qil.") + compactInstruction }];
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
              signal: AbortSignal.timeout(5500),
              body: JSON.stringify({
                contents: [{ parts }],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: 0.2,
                  maxOutputTokens: 2048,
                },
              }),
            }
          );

          const gData = await gRes.json();
          const rawReply = gData.candidates?.[0]?.content?.parts?.[0]?.text;
          const validJson = extractValidJson(rawReply);

          if (gRes.ok && validJson) {
            return res.status(200).json({ result: validJson, text: validJson, provider: `gemini-${i + 1}` });
          } else {
            errorsLog.push(`Gemini-${i + 1}: ${gData.error?.message || 'JSON to‘liq emas'}`);
          }
        } catch (e) {
          errorsLog.push(`Gemini-${i + 1}: ${e.message}`);
        }
      }
    }

    const userContent = [{ type: 'text', text: (prompt || "O'simlik rasmini tahlil qil.") + compactInstruction }];
    if (imageBase64) {
      userContent.push({
        type: 'image_url',
        image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` }
      });
    }

    // 2. OPENROUTER ZAXIRASI (max_tokens: 2048 — javob kesilmaydi)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://bogbon3.vercel.app',
            'X-Title': 'Bogbon Agromarket'
          },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({
            model: 'google/gemma-3-27b-it:free',
            messages: [{ role: 'user', content: userContent }],
            temperature: 0.2,
            max_tokens: 2048
          })
        });

        const orData = await orRes.json();
        const validJson = extractValidJson(orData.choices?.[0]?.message?.content);
        if (orRes.ok && validJson) {
          return res.status(200).json({ result: validJson, text: validJson, provider: 'openrouter' });
        } else {
          errorsLog.push(`OpenRouter: ${orData.error?.message || 'JSON to‘liq emas'}`);
        }
      } catch (e) {
        errorsLog.push(`OpenRouter: ${e.message}`);
      }
    }

    // 3. GROQ VISION ZAXIRASI (Limit 1000 dan oshmasligi uchun max_tokens: 900 + lo'nda javob)
    if (process.env.GROQ_API_KEY) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(4000),
          body: JSON.stringify({
            model: 'qwen/qwen3.8-27b',
            messages: [{ role: 'user', content: userContent }],
            temperature: 0.2,
            max_tokens: 900
          })
        });

        const groqData = await groqRes.json();
        const validJson = extractValidJson(groqData.choices?.[0]?.message?.content);
        if (groqRes.ok && validJson) {
          return res.status(200).json({ result: validJson, text: validJson, provider: 'groq' });
        } else {
          errorsLog.push(`Groq: ${groqData.error?.message || 'JSON kesildi'}`);
        }
      } catch (e) {
        errorsLog.push(`Groq: ${e.message}`);
      }
    }

    return res.status(502).json({
      error: errorsLog.join(' | ') || 'Qayta urinib ko‘ring'
    });

  } catch (error) {
    return res.status(500).json({ error: 'Server xatosi: ' + error.message });
  }
}
