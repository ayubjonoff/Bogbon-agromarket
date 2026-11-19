export const config = {
  maxDuration: 30,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { prompt, imageBase64, mimeType, image, description } = req.body;
    const rawBase64 = imageBase64 || (image && image.includes(',') ? image.split(',')[1] : image);
    const finalMime = mimeType || 'image/jpeg';
    const finalPrompt = prompt || `O'simlik rasmini tahlil qil: ${description || ''}`;

    if (!rawBase64) {
      return res.status(400).json({ error: 'Rasm yuborilmadi' });
    }

    let errorsLog = [];

    // 1. GROQ VISION
    if (process.env.GROQ_API_KEY) {
      const groqModels = [
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'meta-llama/llama-4-maverick-17b-128e-instruct'
      ];

      for (const modelName of groqModels) {
        try {
          const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: modelName,
              messages: [
                {
                  role: 'user',
                  content: [
                    { type: 'text', text: finalPrompt },
                    { type: 'image_url', image_url: { url: `data:${finalMime};base64,${rawBase64}` } }
                  ]
                }
              ],
              response_format: { type: 'json_object' },
              temperature: 0.2,
              max_tokens: 1000
            })
          });

          const groqJson = await groqRes.json();
          if (groqRes.ok && groqJson.choices?.[0]?.message?.content) {
            const reply = groqJson.choices[0].message.content;
            return res.status(200).json({ result: reply, text: reply, provider: 'groq' });
          } else {
            errorsLog.push(`Groq (${modelName}): ${groqJson.error?.message || groqRes.status}`);
          }
        } catch (e) {
          errorsLog.push(`Groq fetch: ${e.message}`);
        }
      }
    } else {
      errorsLog.push('GROQ_API_KEY Vercelga kiritilmagan');
    }

    // 2. GEMINI VISION ZAXIRASI
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                parts: [
                  { text: finalPrompt },
                  { inline_data: { mime_type: finalMime, data: rawBase64 } }
                ]
              }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          }
        );

        const geminiJson = await geminiRes.json();
        if (geminiRes.ok && geminiJson.candidates?.[0]?.content?.parts?.[0]?.text) {
          const reply = geminiJson.candidates[0].content.parts[0].text;
          return res.status(200).json({ result: reply, text: reply, provider: 'gemini' });
        } else {
          errorsLog.push(`Gemini: ${geminiJson.error?.message || geminiRes.status}`);
        }
      } catch (e) {
        errorsLog.push(`Gemini fetch: ${e.message}`);
      }
    } else {
      errorsLog.push('GEMINI_API_KEY Vercelga kiritilmagan');
    }

    return res.status(502).json({
      error: errorsLog.join(' | ')
    });

  } catch (error) {
    return res.status(500).json({ error: 'Server xatosi: ' + error.message });
  }
}
