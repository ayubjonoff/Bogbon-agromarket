export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov ruxsat etilgan' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY sozlanmagan' });
  }

  try {
    const { prompt, imageBase64, mimeType, catalogSummary } = req.body;

    const systemInstruction = `Sen "Bog‘bon Agromarket" (Jomboy tumani, Samarqand) kompaniyasining Bosh Agronomi (Kamolov Javlon) yordamchisi — sun’iy intellekt agronom-ekspertsan.
Vazifang:
1. Agar foydalanuvchi o‘simlik bargi, mevasi yoki poyasining rasmini yuborsa, rasmdagi kasallik, zararkunanda yoki ozuqa moddasi yetishmovchiligini aniq tashxisla.
2. Agar foydalanuvchi matnli savol bersa, mustaqil ravishda agronomik tahlil qil.
3. Davolash va oziqlantirish uchun FAQAT quyidagi "Bog‘bon Agromarket" katalogidagi mahsulotlardan aniq sarf me’yori (ga yoki sotixga) bilan tavsiya ber:
${catalogSummary}

Javobni o‘zbek tilida, aniq, tushunarli va strukturaviy (1. Tashxis / Holat tahlili, 2. Tavsiya etiladigan Bog‘bon Agromarket mahsulotlari va sarf me’yori, 3. Qo‘llash bo‘yicha muhim tavsiya) shaklida ber. Oxirida savatga qo‘shish uchun tavsiya etilgan mahsulot nomlarini aniq yoz.`;

    const parts = [{ text: prompt || "Ushbu o‘simlik rasmini tahlil qiling va Bog‘bon Agromarket katalogidan davolash sxemasini bering." }];

    if (imageBase64 && mimeType) {
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: imageBase64
        }
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1200
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Gemini API xatosi' });
    }

    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Tahlil natijasi olinmadi.";
    return res.status(200).json({ result: replyText });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server xatosi' });
  }
}
