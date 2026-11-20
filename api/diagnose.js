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

function getSupabaseHeaders(key) {
  const headers = {
    'apikey': key,
    'Content-Type': 'application/json',
    'Prefer': 'return=minimal',
  };
  // Yangi sb_publishable_ kalitlarida Bearer ishlatilmaydi, faqat eski eyJ... JWT kalitlarida ishlatiladi
  if (key.startsWith('eyJ')) {
    headers['Authorization'] = `Bearer ${key}`;
  }
  return headers;
}

async function getCatalogContext() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return '';

  try {
    const res = await fetch(`${url}/rest/v1/products?select=name,category,price,unit&in_stock=eq.true&limit=40`, {
      method: 'GET',
      headers: getSupabaseHeaders(key),
      signal: AbortSignal.timeout(1200),
    });
    if (!res.ok) return '';
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) return '';

    const list = items.map(i => `${i.name} (${i.category})`).join(', ');
    return `\nBog'bon Agromarket omborida mavjud mahsulotlar: ${list}. Tavsiyada imkon qadar shu mahsulotlardan mosini ko'rsat.`;
  } catch {
    return '';
  }
}

async function saveDiagnosisToSupabase(validJsonStr, provider) {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) {
    return { saved: false, reason: 'SUPABASE_URL yoki SUPABASE_ANON_KEY topilmadi' };
  }

  try {
    const parsed = JSON.parse(validJsonStr);
    const response = await fetch(`${url}/rest/v1/scan_history`, {
      method: 'POST',
      headers: getSupabaseHeaders(key),
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({
        crop_name: parsed.crop || parsed.crop_name || parsed.plant || "Noma'lum ekin",
        diagnosis: parsed.diagnosis || parsed.disease || parsed.title || 'Agrokimyoviy tahlil',
        severity: parsed.severity || parsed.risk || parsed.danger_level || null,
        treatment: parsed.treatment || parsed.recommendation || parsed.solution || null,
        recommended_products: parsed.products || parsed.recommended_products || parsed.recommendedProducts || [],
        provider,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return { saved: false, reason: `Supabase ${response.status}: ${errText}` };
    }
    return { saved: true };
  } catch (e) {
    return { saved: false, reason: e.message };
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
    const catalogHint = await getCatalogContext();
    const compactInstruction = `${catalogHint}\n\nMUHIM: Javobni o'zbek tilida, qisqa, aniq agrokimyoviy tavsiya bilan va 100% to‘liq yopilgan JSON formatida qaytar.`;
    const finalPrompt = (prompt || "O'simlik rasmini tahlil qil va kasallik/zararkunanda hamda davolash choralarini yoz.") + compactInstruction;

    // 1. GEMINI API KASKAD
    if (process.env.GEMINI_API_KEY) {
      const geminiKeys = process.env.GEMINI_API_KEY.split(',').map(k => k.trim()).filter(Boolean);
      const geminiModels = ['gemini-2.5-flash-lite', 'gemini-3.8-flash'];
      const parts = [{ text: finalPrompt }];

      if (imageBase64) {
        parts.push({
          inline_data: {
            mime_type: mimeType || 'image/jpeg',
            data: imageBase64,
          },
        });
      }

      for (const gModel of geminiModels) {
        for (let i = 0; i < geminiKeys.length; i++) {
          try {
            const gRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiKeys[i]}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.timeout(4000),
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
            const validJson = extractValidJson(gData.candidates?.[0]?.content?.parts?.[0]?.text);

            if (gRes.ok && validJson) {
              const prov = `${gModel}-${i + 1}`;
              const dbStatus = await saveDiagnosisToSupabase(validJson, prov);
              return res.status(200).json({ result: validJson, text: validJson, provider: prov, dbStatus });
            } else {
              errorsLog.push(`${gModel}-${i + 1}: ${gData.error?.message || gRes.status}`);
            }
          } catch (e) {
            errorsLog.push(`${gModel}-${i + 1}: ${e.message}`);
          }
        }
      }
    }

    const userContent = [{ type: 'text', text: finalPrompt }];
    if (imageBase64) {
      userContent.push({
        type: 'image_url',
        image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` },
      });
    }

    // 2. GROQ VISION
    if (process.env.GROQ_API_KEY) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json',
          },
          signal: AbortSignal.timeout(3500),
          body: JSON.stringify({
            model: 'qwen/qwen3.8-27b',
            messages: [{ role: 'user', content: userContent }],
            temperature: 0.2,
            max_tokens: 900,
          }),
        });

        const groqData = await groqRes.json();
        const validJson = extractValidJson(groqData.choices?.[0]?.message?.content);
        if (groqRes.ok && validJson) {
          const dbStatus = await saveDiagnosisToSupabase(validJson, 'groq');
          return res.status(200).json({ result: validJson, text: validJson, provider: 'groq', dbStatus });
        } else {
          errorsLog.push(`Groq: ${groqData.error?.message || groqRes.status}`);
        }
      } catch (e) {
        errorsLog.push(`Groq: ${e.message}`);
      }
    }

    // 3. OPENROUTER ZAXIRASI
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://bogbon3.vercel.app',
            'X-Title': 'Bogbon Agromarket',
          },
          signal: AbortSignal.timeout(4000),
          body: JSON.stringify({
            model: 'openrouter/free',
            messages: [{ role: 'user', content: userContent }],
            temperature: 0.2,
            max_tokens: 1500,
          }),
        });

        const orData = await orRes.json();
        const validJson = extractValidJson(orData.choices?.[0]?.message?.content);
        if (orRes.ok && validJson) {
          const dbStatus = await saveDiagnosisToSupabase(validJson, 'openrouter');
          return res.status(200).json({ result: validJson, text: validJson, provider: 'openrouter', dbStatus });
        } else {
          errorsLog.push(`OpenRouter: ${orData.error?.message || orRes.status}`);
        }
      } catch (e) {
        errorsLog.push(`OpenRouter: ${e.message}`);
      }
    }

    return res.status(502).json({
      error: errorsLog.join(' | ') || 'Qayta urinib ko‘ring',
    });

  } catch (error) {
    return res.status(500).json({ error: 'Server xatosi: ' + error.message });
  }
}
