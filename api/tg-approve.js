import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

async function tgCall(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res.json();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(200).send('Webhook faol');

  try {
    const update = req.body;
    const callback = update?.callback_query;

    if (!callback) return res.status(200).json({ ok: true });

    const data = callback.data || '';
    const chatId = callback.message.chat.id;
    const messageId = callback.message.message_id;

    // 1. TASDIQLASH TUGMASI BOSILGANDA
    if (data.startsWith('approve_')) {
      const campaignId = data.replace('approve_', '');

      const { data: campaign, error } = await supabase
        .from('marketing_campaigns')
        .select('*')
        .eq('id', campaignId)
        .single();

      if (error || !campaign) {
        await tgCall('answerCallbackQuery', {
          callback_query_id: callback.id,
          text: 'Xatolik: Kampaniya topilmadi!',
          show_alert: true
        });
        return res.status(200).json({ ok: true });
      }

      // Kopirayter matnidan faqat Telegram post qismini ajratib olish
      const rawText = campaign.copywriter_text || '';
      const tgPostPart = rawText.includes('[REELS_SSENARIY_30SEK]')
        ? rawText.split('[REELS_SSENARIY_30SEK]')[0].replace('[TELEGRAM_POST]', '').trim()
        : rawText.replace('[TELEGRAM_POST]', '').trim();

      // Bog'bon Agromarket kanaliga postni joylash
      const postResult = await tgCall('sendMessage', {
        chat_id: process.env.TELEGRAM_CHANNEL_ID,
        text: `${tgPostPart}\n\n📍 Manzil: Jomboy tumani, Bog‘bon Agromarket\n📞 Bog‘lanish: +998 93 889 88 08\n🌐 Katalog: https://bogbon3.vercel.app`
      });

      if (postResult.ok) {
        await supabase
          .from('marketing_campaigns')
          .update({ status: 'published' })
          .eq('id', campaignId);

        await tgCall('editMessageText', {
          chat_id: chatId,
          message_id: messageId,
          text: `✅ *TASDIQLANDI VA KANALGA JOYLANDI!*\n\n📌 *Mavzu:* ${campaign.topic}\n📦 *Mahsulot:* ${campaign.product_focus}`,
          parse_mode: 'Markdown'
        });
      } else {
        await tgCall('answerCallbackQuery', {
          callback_query_id: callback.id,
          text: `Kanalga yuborishda xato: ${postResult.description}`,
          show_alert: true
        });
      }
    }

    // 2. QAYTA YOZISH TUGMASI BOSILGANDA
    if (data.startsWith('regen_')) {
      const campaignId = data.replace('regen_', '');
      const { data: oldCamp } = await supabase
        .from('marketing_campaigns')
        .select('topic')
        .eq('id', campaignId)
        .single();

      await tgCall('editMessageText', {
        chat_id: chatId,
        message_id: messageId,
        text: `🔄 *"${oldCamp?.topic}"* mavzusi bo‘yicha 6 ta agent qayta ishga tushirildi. Biroz kuting...`,
        parse_mode: 'Markdown'
      });

      const host = req.headers.host;
      await fetch(`https://${host}/api/ai-team`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: oldCamp?.topic })
      });
    }

    await tgCall('answerCallbackQuery', { callback_query_id: callback.id });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('TG Approve Error:', err);
    return res.status(200).json({ ok: true });
  }
}
