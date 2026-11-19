export const config = {
  maxDuration: 30,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { prompt, imageBase64, mimeType } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: 'Vercelga GROQ_API_KEY kiritilmagan' });
    }

    if (!imageBase64 && !prompt) {
      return res.status(400).json({ error: 'Rasm yoki matn yuborilmadi' });
    }

    const userContent = [
      { type: 'text', text: prompt || "O'simlik rasmini tahlil qil." }
    ];

    if (imageBase64) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}`
        }
      });
    }

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'qwen/qwen3.8-27b',
        messages: [
          {
            role: 'user',
            content: userContent
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
        max_tokens: 1200
      })
    });

    const data = await groqRes.json();

    if (!groqRes.ok) {
      return res.status(groqRes.status).json({
        error: data.error?.message || `Groq API xatosi (${groqRes.status})`
      });
    }

    const reply = data.choices?.[0]?.message?.content || '';
    return res.status(200).json({ result: reply, text: reply });

  } catch (error) {
    return res.status(500).json({ error: 'Server ichki xatosi: ' + error.message });
  }
}
