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

    const prompt = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand) bosh agronomisan. Yuklangan o'simlik rasmini tahlil qil.
Foydalanuvchi izohi: "${description || "Ko'rsatilmagan"}".

Javobni FAQAT quyidagi aniq JSON formatida qaytar (hech qanday markdown \`\`\`json belgilarisiz, faqat sof JSON):
{
  "ekin_va_holat": "Ekin nomi va umumiy holati (masalan: Pomidor — Barg buralishi va sarg'ayishi)",
  "asosiy_tashxis": "Kasallik yoki zararkunandaning aniq nomi",
  "ishonch_darajasi": "Yuqori (92%)",
  "tahlil_tafsiloti": "Fitopatologik belgilar va kelib chiqish sababi (2-3 gapda)",
  "kimyoviy_himoya": "Qo'llaniladigan fungitsid yoki insektitsidlar va ta'sir etuvchi moddalar",
  "biologik_himoya": "Biopreparatlar va foydali entomofaglar tavsiyasi",
  "mexanik_himoya": "Agrotexnik, sug'orish va zararlangan qismlarni tozalash choralari",
  "hosildorlik_majmuasi": "O'simlik immunitetini tiklash uchun bargdan oziqlantirish (biostimulyator, aminokislota, mikroelementlar)",
  "tavsiya_mahsulotlar": ["Izabion", "Aminomass", "Star Extra", "Granat", "Monokaliy fosfat"]
}`;

    // 1-URINISH: GROQ VISION (1-2 soniyada ishlaydi)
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
            response_format: { type: 'json_object' },
            temperature: 0.2,
            max_tokens: 800
          })
        });

        if (groqRes.ok) {
          const groqData = await groqRes.json();
          const rawText = groqData.choices?.[0]?.message?.content;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            return res.status(200).json(parsed);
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
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } }
              ]
            }],
            generationConfig: { responseMimeType: 'application/json' }
          })
        }
      );

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const cleanJson = rawText.replace(/```json|```/g, '').trim();
          const parsed = JSON.parse(cleanJson);
          return res.status(200).json(parsed);
        }
      }
    }

    return res.status(502).json({ error: 'AI serverlari vaqtincha band. Qayta urinib ko‘ring.' });

  } catch (error) {
    return res.status(500).json({ error: 'Server xatosi: ' + error.message });
  }
}
