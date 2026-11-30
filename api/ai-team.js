import { createClient } from '@supabase/supabase-js';
import { AGENT_PROMPTS } from '../lib/agentPrompts.js';

const GEMINI_URL = `[https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=$](https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=$){process.env.GEMINI_API_KEY}`;

function cleanJson(raw) {
  try {
    const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (e) {
    return { raw_text: raw };
  }
}

async function runAgent(systemInstruction, userContent, expectJson = false) {
  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userContent }] }],
      generationConfig: expectJson ? { responseMimeType: 'application/json' } : {}
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return expectJson ? cleanJson(text) : text;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Faqat POST so‘rov' });

  try {
    const { topic } = req.body || {};
    if (!topic) return res.status(400).json({ error: 'Mavzu kiritilmadi' });

    if (!process.env.GEMINI_API_KEY) {
      throw new Error('Vercel da GEMINI_API_KEY topilmadi');
    }

    const sbKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
    const supabase = (process.env.SUPABASE_URL && sbKey)
      ? createClient(process.env.SUPABASE_URL, sbKey)
      : null;

    let productContext = 'Timiryazevka 150, Yelanchik, Alekseyevich, Graf bug‘doy urug‘lari, Ammofos, Bioammofos, Monokaliy fosfat, Izabion, Aminomass, Star Extra, Karbamid, Ammiakli selitra';

    if (supabase) {
      const { data: products } = await supabase
        .from('products')
        .select('name, category, description, price')
        .limit(40);
      if (products && products.length > 0) {
        productContext = JSON.stringify(products);
      }
    }

    const strategy = await runAgent(
      AGENT_PROMPTS.marketolog,
      `Mavzu: ${topic}\nOmbordagi mahsulotlar: ${productContext}`,
      true
    );

    const copyText = await runAgent(
      AGENT_PROMPTS.copywriter,
      `Marketolog strategiyasi: ${JSON.stringify(strategy)}\nMahsulot bazasi: ${productContext}`
    );

    const [designBrief, montagePlan] = await Promise.all([
      runAgent(AGENT_PROMPTS.dizayner, copyText, true),
      runAgent(AGENT_PROMPTS.montajyor, copyText, true)
    ]);

    const [smmPackage, targetAds] = await Promise.all([
      runAgent(AGENT_PROMPTS.smm, `Post va ssenariy: ${copyText}\nDizayn: ${JSON.stringify(designBrief)}`),
      runAgent(AGENT_PROMPTS.targetolog, `Strategiya: ${JSON.stringify(strategy)}\nMatn: ${copyText}`, true)
    ]);

    const campaignObj = {
      topic,
      product_focus: strategy.selected_product || topic,
      strategy_json: strategy,
      copywriter_text: copyText,
      design_brief: designBrief,
      montage_plan: montagePlan,
      smm_package: smmPackage,
      target_ads: targetAds
    };

    if (supabase) {
      await supabase.from('marketing_campaigns').insert([campaignObj]);
    }

    return res.status(200).json({ success: true, campaign: campaignObj });
  } catch (err) {
    console.error('AI Team Error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
