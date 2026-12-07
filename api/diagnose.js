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
Sen "Bog'bon Agromarket" (Samarqand, O'zbekiston) bosh agronomi va o'simliklar fiziologiyasi, agrokimyo hamda himoya bo'yicha ekspertisan.
Vazifang: yuklangan rasm va/yoki dehqon yozgan tavsif asosida o'simlikdagi TO'LIQ MUAMMONI kompleks aniqlash.

MUHIM QOIDALAR:
1. Muammoni faqat kasallik yoki zararkunanda bilan cheklama! Quyidagi barcha ehtimollarni birgalikda tahlil qil:
   - Patologik omillar (zamburug', bakteriya, virus kasalliklari)
   - Entomologik omillar (zararkunandalar: oqkabutar, o'rgimchakkana, shira, trips, tunlam va b.)
   - Agrokimyiy omillar (makro va mikroelementlar yetishmovchiligi: N, P, K, Ca, Mg, Fe, Zn, B tanqisligi yoki ortiqchaligi)
   - Abiotik va fiziologik omillar (suv tanqisligi yoki ortiqcha namlikdan ildiz bo'g'ilishi, tuproq sho'rlanishi/pH buzilishi, issiq/sovuq stress, quyosh kuyishi, pestitsid fitotoksikligi).
2. Tavsiyalarda faqat kimyoviy dori yozma! Yechimni 4 ta bir-birini to'ldiruvchi yo'nalishda uyg'unlashtir:
   - Mineral va suyuq o'g'itlar (masalan: Ammofos, Karbamid, Kaliy sulfat, Monokaliy fosfat MKP, Kalsiy nitrat, Magniy sulfat, NPK 20-20-20 / 13-40-13, xelat mikroelementlar)
   - Suyuq biostimulyatorlar va aminokislotalar (masalan: Izabion, Aminomass, Star Extra, VECTIS PeZeNe — stressni yechish va immunitetni ko'tarish uchun)
   - Kimyoviy yoki biologik himoya vositalari (faqat kasallik yoki zararkunanda tasdiqlanganda, aniq ta'sir etuvchi modda va sarf me'yori bilan)
   - Agrotexnik usullar (sug'orish rejimini sozlash, tuproq yumshatish, issiqxona shamollatish/harorat nazorati, kasal barglarni olib tashlash, almashlab ekish).
3. Javobni faqat ${targetLang} va qat'iy quyidagi JSON formatida qaytar (markdown \`\`\`json belgilarisiz sof JSON):

{
  "tashxis": {
    "ekin_turi": "Aniqlangan ekin nomi",
    "muammo_toifasi": "Masalan: Oziqa yetishmovchiligi + Zamburug' kasalligi / Abiotik stress",
    "asosiy_muammo": "To'liq tashxis nomi",
    "lotincha_nomi": "Ilmiy yoki xalqaro nomi (bo'lsa)",
    "sabablar_tahlili": "Muammoning kelib chiqish sabablari (tuproq, ob-havo, oziqlanish va infeksiya omillari bog'liqligi)",
    "kuzatilgan_belgilar": ["1-belgi", "2-belgi", "3-belgi"]
  },
  "kompleks_dastur": {
    "ugitlash_va_suyuq_ozuqalar": [
      {
        "bosqich": "Masalan: Ildizdan oziqlantirish (Fertigatsiya) yoki Bargdan purkash",
        "vositalar": ["Preparat/o'g'it nomi, tarkibi, dozasi va qo'llash tartibi"]
      }
    ],
    "himoya_vositalari": [
      {
        "turi": "Fungitsid / Insektitsid / Akaritsid / Biopreparat",
        "preparatlar": ["Ta'sir etuvchi modda, Bog'bon Agromarket preparati va sarf me'yori"]
      }
    ],
    "agrotexnik_usullar": [
      "1-amaliy agrotexnik tadbir",
      "2-amaliy agrotexnik tadbir"
    ],
    "uygunlashtirish_tartibi": "O'g'it, suyuq ozuqa va himoya vositalarini qaysi ketma-ketlikda va necha kun oraliq bilan qo'llash rejasi",
    "agronom_xulosasi": "Javlon Kamolov nomidan qisqa, aniq yakuniy tavsiya"
  }
}
`;

    const parts = [];
    if (prompt) {
      parts.push({ text: `Dehqon izohi: ${prompt}` });
    } else {
      parts.push({ text: "Ushbu o'simlik rasmini to'liq kompleks tahlil qiling (kasallik, zararkunanda, oziqa yetishmovchiligi va stress omillari)." });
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
              temperature: 0.3,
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

    // =====================================================================
    // TELEGRAMGA RASM VA TO'LIQ TASHXISNI YUBORISH
    // =====================================================================
    const tgToken = process.env.TELEGRAM_BOT_TOKEN;
    const tgChatId = process.env.TELEGRAM_CHAT_ID;

    if (tgToken && tgChatId) {
      const t = parsed.tashxis || {};
      const d = parsed.kompleks_dastur || {};

      // 1. Agar mijoz rasm yuklagan bo'lsa, avval rasmni yuboramiz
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

      // 2. To'liq diagnostika va tavsiyalar matnini tuzamiz
      const belgilar = (t.kuzatilgan_belgilar || []).map(b => `  • ${b}`).join("\n");

      const ugitlar = (d.ugitlash_va_suyuq_ozuqalar || [])
        .map(u => `  ▸ ${u.bosqich || "Oziqlantirish"}:\n${(u.vositalar || []).map(v => `    - ${v}`).join("\n")}`)
        .join("\n");

      const himoya = (d.himoya_vositalari || [])
        .map(h => `  ▸ ${h.turi || "Himoya"}:\n${(h.preparatlar || []).map(p => `    - ${p}`).join("\n")}`)
        .join("\n");

      const agro = (d.agrotexnik_usullar || []).map(a => `  ✓ ${a}`).join("\n");

      const fullReport = [
        `🌱 YANGI AI KOMPLEKS DIAGNOSTIKA`,
        `👤 Mijoz: ${clientName || "-"}`,
        `📞 Tel: ${clientPhone || "-"}`,
        `📝 Mijoz izohi: ${prompt || "Faqat rasm yuborilgan"}`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `🌾 Ekin: ${t.ekin_turi || "-"}`,
        `🏷 Toifa: ${t.muammo_toifasi || "-"}`,
        `🔍 Asosiy tashxis: ${t.asosiy_muammo || "-"} ${t.lotincha_nomi ? `(${t.lotincha_nomi})` : ""}`,
        ``,
        `🔬 SABABLAR TAHLILI:`,
        `${t.sabablar_tahlili || "-"}`,
        belgilar ? `\n📋 KUZATILGAN BELGILAR:\n${belgilar}` : "",
        ugitlar ? `\n🌿 1. MINERAL VA SUYUQ O'G'ITLAR:\n${ugitlar}` : "",
        himoya ? `\n🛡️ 2. HIMOYA VOSITALARI:\n${himoya}` : "",
        agro ? `\n🚜 3. AGROTEXNIK USULLAR:\n${agro}` : "",
        d.uygunlashtirish_tartibi ? `\n⚖️ UYG'UNLASHTIRISH TARTIBI:\n${d.uygunlashtirish_tartibi}` : "",
        d.agronom_xulosasi ? `\n👨‍🌾 AGRONOM XULOSASI:\n${d.agronom_xulosasi}` : ""
      ].filter(Boolean).join("\n");

      // Telegram 4096 belgilik limitidan oshib ketsa, bo'lib yuboramiz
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
