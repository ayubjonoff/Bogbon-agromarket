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

function pickFirstString(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const k of keys) {
    if (typeof obj[k] === 'string' && obj[k].trim()) {
      return obj[k].trim();
    }
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const nested = pickFirstString(val, keys);
      if (nested) return nested;
    }
  }
  return null;
}

function pickProducts(obj) {
  if (!obj || typeof obj !== 'object') return [];
  const listKeys = ['products', 'recommended_products', 'recommendedProducts', 'preparatlar', 'vositalar'];
  for (const k of listKeys) {
    if (Array.isArray(obj[k]) && obj[k].length > 0) {
      return obj[k];
    }
  }
  return [];
}

async function getCatalogContext() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return '';

  try {
    const res = await fetch(`${url}/rest/v1/products?select=name,category&in_stock=eq.true&limit=35`, {
      method: 'GET',
      headers: getSupabaseHeaders(key),
      signal: AbortSignal.timeout(1000),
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

    const cropName =
      pickFirstString(parsed, [
        'crop_name', 'crop', 'plant_name', 'plantName', 'plant', 'ekin', 'ekin_nomi', 'culture'
      ]) || "Aniqlanmagan ekin";

    const diagnosisText =
      pickFirstString(parsed, [
        'diagnosis', 'disease', 'disease_name', 'diseaseName', 'problem', 'condition', 'title', 'kasallik', 'tashxis', 'summary'
      ]) || 'Agrokimyoviy tahlil';

    const severityText =
      pickFirstString(parsed, [
        'severity', 'risk', 'risk_level', 'danger_level', 'level', 'xavf', 'holat'
      ]) || null;

    const treatmentText =
      pickFirstString(parsed, [
        'treatment', 'chemical', 'chemical_control', 'chemicalControl', 'recommendation', 'solution', 'davolash', 'tavsiya'
      ]) || null;

    const productsList = pickProducts(parsed);

    const response = await fetch(`${url}/rest/v1/scan_history`, {
      method: 'POST',
      headers: getSupabaseHeaders(key),
      signal: AbortSignal.timeout(2000),
      body: JSON.stringify({
        crop_name: cropName,
        diagnosis: diagnosisText,
        severity: severityText,
        treatment: treatmentText,
        recommended_products: productsList,
        provider,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return { saved: false, reason: `Supabase ${response.status}: ${errText}` };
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
    const { prompt, imageBase64, mimeType } = req.body;
    if (!imageBase64 && !prompt) {
      return res.status(400).json({ error: 'Rasm yoki matn yuborilmadi' });
    }

    const catalogHint = await getCatalogContext();
    const compactInstruction = `${catalogHint}\n\nMUHIM: Javobni o'zbek tilida, qisqa, aniq agrokimyoviy tavsiya bilan va 100% to‘liq yopilgan JSON formatida qaytar. JSON ichida albatta "crop_name" (ekin nomi), "diagnosis" (kasallik yoki muammo nomi), "severity" (xavf darajasi: Past/O'rta/Yuqori) va "treatment" (davolash chorasi) maydonlari bo'lsin.`;
    const finalPrompt = (prompt || "O'simlik rasmini tahlil qil va kasallik/zararkunanda hamda davolash choralarini yoz.") + compactInstruction;

    const tasks = [];
    const errorsLog = [];

    // 1. GEMINI PARALLEL SO'ROVLARI (gemini-3.8-flash + gemini-3.5-flash)
    if (process.env.GEMINI_API_KEY) {
      const geminiKeys = process.env.GEMINI_API_KEY.split(',').map(k => k.trim()).filter(Boolean);
      const geminiModels = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'];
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
          const prov = `${gModel}-${i + 1}`;
          tasks.push(
            (async () => {
              const gRes = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent?key=${geminiKeys[i]}`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  signal: AbortSignal.timeout(7500),
                  body: JSON.stringify({
                    contents: [{ parts }],
                    generationConfig: {
                      responseMimeType: 'application/json',
                      temperature: 0.2,
                      maxOutputTokens: 1800,
                    },
                  }),
                }
              );
              const gData = await gRes.json();
              const validJson = extractValidJson(gData.candidates?.[0]?.content?.parts?.[0]?.text);
              if (gRes.ok && validJson) {
                return { validJson, provider: prov };
              }
              const msg = `${prov}: ${gData.error?.message || gRes.status}`;
              errorsLog.push(msg);
              throw new Error(msg);
            })()
          );
        }
      }
    }

    // 2. OPENROUTER PARALLEL ZAXIRASI
    if (process.env.OPENROUTER_API_KEY) {
      const userContent = [{ type: 'text', text: finalPrompt }];
      if (imageBase64) {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` },
        });
      }

      const orModels = ['google/gemini-2.0-flash-exp:free', 'openrouter/free'];
      for (const orModel of orModels) {
        tasks.push(
          (async () => {
            const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://bogbon3.vercel.app',
                'X-Title': 'Bogbon Agromarket',
              },
              signal: AbortSignal.timeout(7500),
              body: JSON.stringify({
                model: orModel,
                messages: [{ role: 'user', content: userContent }],
                temperature: 0.2,
                max_tokens: 1500,
              }),
            });
            const orData = await orRes.json();
            const validJson = extractValidJson(orData.choices?.[0]?.message?.content);
            if (orRes.ok && validJson) {
              return { validJson, provider: `or:${orModel}` };
            }
            const msg
