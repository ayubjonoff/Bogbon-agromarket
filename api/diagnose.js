export const config = {
  maxDuration: 30,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    // index.html yuborayotgan maydonlarni qabul qilish
    const { prompt, imageBase64, mimeType, image, description } = req.body;
    const rawBase64 = imageBase64 || (image && image.includes(',') ? image.split(',')[1] : image);
    const finalMime = mimeType || 'image/jpeg';
    const finalPrompt = prompt || `O'simlik rasmini tahlil qil: ${description || ''}`;

    if (!rawBase64) {
      return res.status(400).json({ error: 'Rasm yuborilmadi' });
    }

    // 1-URINISH: GROQ VISION (O'ta tezkor - 1-2 soniya, 504 xato bermaydi)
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

        if (groqRes.ok) {
          const groqData = await groqRes.json();
          const reply = groqData.choices?.[0]?.message?.content;
          if (reply) {
            return res.status(200).json({ result: reply, text: reply, provider: 'groq' });
          }
        }
      } catch (e) {
        console.error('Groq xatosi, Gemini zaxirasiga o‘tilmoqda:', e.message);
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
                { text: finalPrompt },
                { inline_data: { mime_type: finalMime, data: rawBase64 } }
              ]
            }],
            generationConfig: { responseMimeType: 'application/json' }
          })
        }
      );

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const reply = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return res.status(200).json({ result: reply, text: reply, provider: 'gemini' });
        }
      }
    }

    return res.status(502).json({ error: 'AI xizmatlari vaqtincha band. Qayta urinib ko‘ring.' });

  } catch (error) {
    return res.status(500).json({ error: 'Server xatosi: ' + error.message });
  }
}
