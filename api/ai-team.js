import { createClient } from '@supabase/supabase-js';
import { AGENT_PROMPTS } from '../lib/agentPrompts.js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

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
    throw new Error(`Gemini API xatosi (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return expectJson ? JSON.parse(text) : text;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });

  try {
    const { topic } = req.body;
    if (!topic) return res.status(400).json({ error: 'Mavzu kiritilmadi' });

    // 1. Supabase'dan ombordagi mahsulotlarni olish
    const { data: products } = await supabase
      .from('products')
      .select('name, category, description, price')
      .limit(50);

    const productContext = products && products.length > 0
      ? JSON.stringify(products)
      : 'Timiryazevka 150, Yelanchik, Alekseyevich, Graf bug‘doy urug‘lari, Ammofos, Bioammofos, Monokaliy fosfat, Izabion, Aminomass, Star Extra, Karbamid, Ammiakli selitra';

    // 2. Marketolog-Strateg ishga tushadi
    const strategy = await runAgent(
      AGENT_PROMPTS.marketolog,
      `Mavzu: ${topic}\nOmbordagi mahsulotlar: ${productContext}`,
      true
    );

    // 3. Kopirayter-Agronom matn va Reels ssenariysini yozadi
    const copyText = await runAgent(
      AGENT_PROMPTS.copywriter,
      `Marketolog strategiyasi: ${JSON.stringify(strategy)}\nMahsulot bazasi: ${productContext}`
    );

    // 4. Dizayner va Montajyor bir vaqtda (parallel) ishlaydi
    const [designBrief, montagePlan] = await Promise.all([
      runAgent(AGENT_PROMPTS.dizayner, copyText, true),
      runAgent(AGENT_PROMPTS.montajyor, copyText, true)
    ]);

    // 5. SMM menejer va Targetolog bir vaqtda yakunlaydi
    const [smmPackage, targetAds] = await Promise.all([
      runAgent(AGENT_PROMPTS.smm, `Post va ssenariy: ${copyText}\nDizayn: ${JSON.stringify(designBrief)}`),
      runAgent(AGENT_PROMPTS.targetolog, `Strategiya: ${JSON.stringify(strategy)}\nMatn: ${copyText}`, true)
    ]);

    // 6. Tayyor kampaniyani Supabase'ga saqlash
    const { data: saved, error } = await supabase
      .from('marketing_campaigns')
      .insert([{
        topic,
        product_focus: strategy.selected_product || topic,
        strategy_json: strategy,
        copywriter_text: copyText,
        design_brief: designBrief,
        montage_plan: montagePlan,
        smm_package: smmPackage,
        target_ads: targetAds
      }])
      .select()
      .single();

    if (error) throw error;

    // 7. Tasdiqlash uchun Telegramingizga xabar yuborish
    if (process.env.TELEGRAM_BOT_TOKEN && process.env.ADMIN_TELEGRAM_ID) {
      const previewPost = copyText.slice(0, 750);
      const tgMessage = `🌱 *Bog‘bon Agromarket: Yangi AI-Kontent!*\n\n📌 *Mavzu:* ${topic}\n📦 *Tanlangan mahsulot:* ${strategy.selected_product}\n\n📝 *Post qoralamasi:*\n${previewPost}...\n\n🎨 *Banner sarlavhasi:* ${designBrief.banner_headline}\n🎯 *Target byudjet:* ${targetAds.recommended_daily_budget_usd}`;

      await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: process.env.ADMIN_TELEGRAM_ID,
          text: tgMessage,
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[
              { text: '✅ Tasdiqlash va Kanalga chiqarish', callback_data: `approve_${saved.id}` },
              { text: '🔄 Qayta yozish', callback_data: `regen_${saved.id}` }
            ]]
          }
        })
      });
    }

    return res.status(200).json({ success: true, campaign: saved });
  } catch (err) {
    console.error('AI Team Error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
