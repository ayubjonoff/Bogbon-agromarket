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
  if (key.startsWith('eyJ')) {
    headers['Authorization'] = `Bearer ${key}`;
  }
  return headers;
}

function pickField(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) {
    if (typeof obj[k] === 'string' && obj[k].trim()) return obj[k].trim();
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const found = pickField(val, keys);
      if (found) return found;
    }
  }
  return null;
}

async function saveDiagnosisToSupabase(validJsonStr, provider) {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return { saved: false, reason: 'Supabase kalitlari yo‘q' };

  try {
    const parsed = JSON.parse(validJsonStr);
    const cropName = pickField(parsed, ['crop_name', 'crop', 'plant_name', 'plantName', 'plant', 'ekin', 'ekin_nomi']) || 'Aniqlanmagan ekin';
    const diagnosisText = pickField(parsed, ['diagnosis', 'disease', 'disease_name', 'diseaseName', 'problem', 'title', 'kasallik', 'tashxis']) || 'Agrokimyoviy tahlil';
    const severityText = pickField(parsed, ['severity', 'risk', 'danger_level', 'xavf']) || null;
    const treatmentText = pickField(parsed, ['treatment', 'chemical', 'chemical_control', 'recommendation', 'solution', 'davolash']) || null;
    const products = Array.isArray(parsed.products) ? parsed.products : (Array.isArray(parsed.recommended_products) ? parsed.recommended_products : []);

    const response = await fetch(`${url}/rest/v1/scan_history`, {
      method: 'POST',
      headers: getSupabaseHeaders(key),
      signal: AbortSignal.timeout(2000),
      body: JSON.stringify({
        crop_name: cropName,
        diagnosis: diagnosisText,
        severity: severityText,
        treatment: treatmentText,
        recommended_products: products,
        provider,
      }),
    });

    if (!response.ok) {
      return { saved: false, reason: `Supabase ${response.status}` };
    }
    return { saved: true, cropName, diagnosisText };
  } catch (e) {
    return { saved: false, reason: e.message };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  try {
    const { prompt, imageBase64, mimeType } = req.body || {};
    if (!imageBase64 && !prompt) {
      return res.status(400).json({ error: 'Rasm yoki matn yuborilmadi' });
    }

    const errorsLog = [];
    const finalPrompt = (prompt || "O'simlik rasmini tahlil qil.") +
      `\n\nMUHIM: Javobni o'zbek tilida, to'liq yopilgan JSON formatida qaytar. JSON ichida albatta "crop_name" (ekin nomi) va "diagnosis" (kasallik yoki muammo nomi) maydonlari bo'lsin.`;

    // 1. GEMINI (tezkor ketma-ketlik, 3.5 soniya har bir urinishga)
    if (process.env.GEMINI_API_KEY) {
      const geminiKeys = process.env.GEMINI_API_KEY.split(',').map(k => k.trim()).filter(Boolean);
      const geminiModels = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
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
                signal: AbortSignal.timeout(3500),
                body: JSON.stringify({
                  contents: [{ parts }],
                  generationConfig: {
                    responseMimeType: 'application/json',
                    temperature: 0.2,
                    maxOutputTokens: 1600,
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
            }
            errorsLog.push(`${gModel}-${i + 1}: ${gData.error?.message || gRes.status}`);
          } catch (e) {
            errorsLog.push(`${gModel}-${i + 1}: ${e.message}`);
          }
        }
      }
    }

    // 2. OPENROUTER ZAXIRASI (4 soniya limit)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const userContent = [{ type: 'text', text: finalPrompt }];
        if (imageBase64) {
          userContent.push({
            type: 'image_url',
            image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` },
          });
        }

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
        }
        errorsLog.push(`OpenRouter: ${orData.error?.message || orRes.status}`);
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
