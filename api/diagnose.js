export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Faqat POST so'rovi qabul qilinadi" });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "Serverda GEMINI_API_KEY sozlanmagan" });
    }

    const { prompt, imageBase64, mimeType, clientName, clientPhone, lang } = req.body || {};
    const targetLang = lang === "ru" ? "rus tilida" : (lang === "en" ? "ingliz tilida" : "o'zbek tilida (lotin alifbosida)");

    const systemInstruction = `
Sen "Bog'bon Agromarket" (Samarqand, O'zbekiston) tajribali bosh agronomi va fitopatolog-agrokimyogar ekspertisan.
Vazifang: rasm va/yoki dehqon izohiga qarab DIFFERENSIAL DIAGNOSTIKA o'tkazish — ya'ni har bir muammoni o'zining haqiqiy sababiga ko'ra aniq va muvozanatli ajratish.

QAT'IY DIAGNOSTIKA QOIDALARI (BARCHASINI ARALASHTIRIB YUBORMA!):
1. AVVAL ASOSIY SABABNI ANIQ BELGILA:
   - Zamburug' yoki bakterial kasallik: barg/poyada asimmetrik dog'lar, konsentrik halqalar, oq yoki kulrang mog'or/g'ubor, ho'l yoki quruq chirish, sariq hoshiyali nekroz bo'lsa — bu YUQUMLI KASALLIKDIR. Uni "ozuqa yetishmovchiligi" yoki "ildiz muammosi" deb noto'g'ri talqin qilma!
   - Zararkunanda (entomologiya): bargda teshiklar, kemirilgan joylar, o'rgimchak ipi, mayda nuqtali so'rilishlar, hasharotlar yoki ularning izi bo'lsa — bu ZARARKUNANDA muammosidir.
   - Ozuqa elementlari tanqisligi (agrokimyo): patogen va hasharot izi bo'lmasdan, barglarda SIMMETRIK o'zgarish kuzatilsa (pastki eski barglarda: N, P, K, Mg tanqisligi; yuqori yosh barglarda: Fe, Ca, Zn, B tanqisligi) — shundagina asosiy tashxisni ozuqa yetishmovchiligi deb qo'y.
   - Ildiz yoki abiotik stress: faqat butun o'simlik so'lib, barglar turgorini yo'qotganda, ildiz bo'g'zi qorayganda yoki harorat/tuz kuyishi aniq ko'ringanda yoz.

2. TAVSIYALARNI ASOSIY TASHXISGA MOS MUVOZANATLASHTIR:
   - Agar muammo ZAMBURUG'/BAKTERIYA yoki ZARARKUNANDA bo'lsa:
     * Birinchi o'rinda aniq ta'sir etuvchi moddali fungitsid / bakteritsid / insektitsid / akaritsidni yoz.
     * O'g'itlash qismida esa: kasallik avj olgan paytda azotli (N) o'g'itlarni to'xtatishni eslat va faqat immunitetni tiklovchi kaliy/fosfor yoki aminokislota (masalan: Monokaliy fosfat, Izabion) ni yordamchi vosita sifatida ber.
   - Agar muammo SOF OZUQA YETISHMOVCHILIGI bo'lsa:
     * Keraksiz kimyoviy zahar (fungitsid/insektitsid) yozma! "Kimyoviy zahar talab etilmaydi" deb ko'rsat va asosiy urg'uni yetishmayotgan elementli mineral/suyuq o'g'itga (Kalsiy nitrat, Magniy sulfat, Xelat Fe, NPK) qarat.
   - Agar muammo KOMPLEKS (masalan, zaiflashgan o'simlikka kasallik tushgan) bo'lsa, ikkalasini aniq ulushda ko'rsat.

3. Javobni faqat ${targetLang} va qat'iy quyidagi JSON formatida qaytar (markdown \`\`\`json belgilarisiz sof JSON):

{
  "tashxis": {
    "ekin_turi": "Aniqlangan ekin nomi",
    "muammo_toifasi": "Faqat bitta aniq toifa: Zamburug' kasalligi / Bakterial kasallik / Zararkunanda / Oziqa yetishmovchiligi / Abiotik stress",
    "asosiy_muammo": "Aniq tashxis nomi",
    "lotincha_nomi": "Ilmiy nomi (bo'lsa)",
    "sabablar_tahlili": "Nima uchun aynan shu tashxis qo'yilgani va boshqa omillardan (masalan, kasallikning ozuqa tanqisligidan) qanday farqlangani haqida aniq izoh",
    "kuzatilgan_belgilar": ["1-vizual belgi", "2-vizual belgi", "3-vizual belgi"]
  },
  "kompleks_dastur": {
    "himoya_vositalari": [
      {
        "turi": "Fungitsid / Insektitsid / Akaritsid / Biopreparat (agar yuqumli kasallik yoki hasharot bo'lmasa: Kimyoviy ishlov talab etilmaydi)",
        "preparatlar": ["Ta'sir etuvchi modda, Bog'bon Agromarket preparati va aniq sarf me'yori"]
      }
    ],
    "ugitlash_va_suyuq_ozuqalar": [
      {
        "bosqich": "Asosiy oziqlantirish yoki Tiklovchi yordam",
        "vositalar": ["Aniq o'g'it/biostimulyator nomi, dozasi va qaysi holatda berish/bermaslik (masalan, zamburug'da azotni to'xtatish)"]
      }
    ],
    "agrotexnik_usullar": [
      "1-amaliy agrotexnik tadbir",
      "2-amaliy agrotexnik tadbir"
    ],
    "uygunlashtirish_tartibi": "Preparatlar va ozuqalarni qo'llash ketma-ketligi, oraliq kunlari va bak aralashmasi mosligi",
    "agronom_xulosasi": "Agronom Javlon Kamolov nomidan aniq va lo'nda yakuniy tavsiya"
  }
}
`;

    const parts = [];
    if (prompt) {
      parts.push({ text: `Dehqon izohi: ${prompt}` });
    } else {
      parts.push({ text: "Ushbu o'simlik rasmini differensial diagnostika qoidasi asosida tahlil qiling: kasallik, zararkunanda yoki ozuqa yetishmovchiligini aniq ajrating." });
    }

    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || "image/jpeg",
          data: imageBase64
        }
      });
    }

    const models = ["gemini-3.5-flash-lite", "gemini-3-flash-preview"];
    let geminiData = null;
    let lastError = "Gemini API xatosi";

    for (const modelName of models) {
      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json"
            }
          })
        }
      );

      const data = await geminiResp.json();
      if (geminiResp.ok) {
        geminiData = data;
        break;
      }
      lastError = data?.error?.message || lastError;
    }

    if (!geminiData) {
      return res.status(502).json({ error: lastError });
    }

    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleanJson = rawText.replace(/```json|```/gi, "").trim();
    const parsed = JSON.parse(cleanJson);

    const tgToken = process.env.TELEGRAM_BOT_TOKEN;
    const tgChatId = process.env.TELEGRAM_CHAT_ID;

    if (tgToken && tgChatId) {
      const t = parsed.tashxis || {};
      const d = parsed.kompleks_dastur || {};

      if (imageBase64) {
        try {
          const imgBuffer = Buffer.from(imageBase64, "base64");
          const formData = new FormData();
          formData.append("chat_id", tgChatId);
          formData.append("photo", new Blob([imgBuffer], { type: mimeType || "image/jpeg" }), "plant.jpg");
          formData.append(
            "caption",
            `📸 ${clientName || "Mijoz"} (${clientPhone || "-"}) — ${t.ekin_turi || "Ekin"}: ${t.asosiy_muammo || "AI Diagnostika"}`.slice(0, 1000)
          );
          await fetch(`https://api.telegram.org/bot${tgToken}/sendPhoto`, {
            method: "POST",
            body: formData
          });
        } catch (photoErr) {
          console.error("Telegram rasm yuborish xatosi:", photoErr);
        }
      }

      const belgilar = (t.kuzatilgan_belgilar || []).map(b => `  • ${b}`).join("\n");
      const himoya = (d.himoya_vositalari || [])
        .map(h => `  ▸ ${h.turi || "Himoya"}:\n${(h.preparatlar || []).map(p => `    - ${p}`).join("\n")}`)
        .join("\n");
      const ugitlar = (d.ugitlash_va_suyuq_ozuqalar || [])
        .map(u => `  ▸ ${u.bosqich || "Oziqlantirish"}:\n${(u.vositalar || []).map(v => `    - ${v}`).join("\n")}`)
        .join("\n");
      const agro = (d.agrotexnik_usullar || []).map(a => `  ✓ ${a}`).join("\n");

      const fullReport = [
        `🌱 YANGI AI DIAGNOSTIKA HISOBOTI`,
        `👤 Mijoz: ${clientName || "-"}`,
        `📞 Tel: ${clientPhone || "-"}`,
        `📝 Mijoz izohi: ${prompt || "Faqat rasm yuborilgan"}`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `🌾 Ekin: ${t.ekin_turi || "-"}`,
        `🏷 Toifa: ${t.muammo_toifasi || "-"}`,
        `🔍 Asosiy tashxis: ${t.asosiy_muammo || "-"} ${t.lotincha_nomi ? `(${t.lotincha_nomi})` : ""}`,
        ``,
        `🔬 DIAGNOSTIKA TAHLILI:`,
        `${t.sabablar_tahlili || "-"}`,
        belgilar ? `\n📋 KUZATILGAN BELGILAR:\n${belgilar}` : "",
        himoya ? `\n🛡️ 1. HIMOYA VOSITALARI:\n${himoya}` : "",
        ugitlar ? `\n🌿 2. O'G'ITLASH VA QO'SHIMCHA OZUQA:\n${ugitlar}` : "",
        agro ? `\n🚜 3. AGROTEXNIK USULLAR:\n${agro}` : "",
        d.uygunlashtirish_tartibi ? `\n⚖️ QO'LLASH TARTIBI:\n${d.uygunlashtirish_tartibi}` : "",
        d.agronom_xulosasi ? `\n👨‍🌾 AGRONOM XULOSASI:\n${d.agronom_xulosasi}` : ""
      ].filter(Boolean).join("\n");

      const chunks = [];
      for (let i = 0; i < fullReport.length; i += 3900) {
        chunks.push(fullReport.slice(i, i + 3900));
      }

      for (const chunk of chunks) {
        await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: tgChatId,
            text: chunk
          })
        });
      }
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server ichki xatosi" });
  }
}
