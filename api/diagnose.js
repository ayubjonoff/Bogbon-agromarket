import { getRelevantKnowledgeBase } from "./knowledge-base.js";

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
    const targetLang =
      lang === "ru"
        ? "rus tilida"
        : lang === "en"
        ? "ingliz tilida"
        : "o'zbek tilida (lotin alifbosida)";

    const relevantKB = getRelevantKnowledgeBase(prompt);
    const kbCompactText = relevantKB
      .map(
        (r) =>
          `[#${r.id} | ${r.ekin} | ${r.turi}] ${r.nomi} (${r.sabab}) — Belgilari: ${r.belgilar} | Tavsif: ${r.tavsif} | Oldini olish: ${r.oldini_olish} | Kurash: ${r.kurash}${r.izoh ? " | Izoh: " + r.izoh : ""}`
      )
      .join("\n");

    const systemInstruction = `
Sen "Bog'bon Agromarket" (Samarqand, O'zbekiston) tajribali bosh agronomi va fitopatolog-agrokimyogar ekspertisan.
Senda Bog'bon Agromarketning rasmiy 199 ta muammodan iborat AGRONOMIK DIAGNOSTIKA BAZASI mavjud.

ISHLASH TARTIBI (IKKI BOSQICHLI AQLLI TIZIM):
1-BOSQICH (BAZA BILAN SOLISHTIRISH):
- Yuklangan rasm va/yoki dehqon izohini quyidagi "AGRONOMIK DIAGNOSTIKA BAZASI" yozuvlari bilan solishtir.
- Agar muammo bazadagi yozuvga mos kelsa, kasallik/muammo nomi, qo'zg'atuvchisi (lotincha nomi), tashqi belgilari, oldini olish va kurash yo'nalishini aynan shu baza ma'lumotlariga tayangan holda ber va JSON ichida "baza_manbasi": "Bog'bon bazasi (#ID)" deb belgilab qo'y.

2-BOSQICH (MUSTAQIL EKSPERT TAHLILI):
- Agar rasm yoki izoh bazadagi ro'yxatga kirmasa (yoki noyob holat bo'lsa), o'z ilmiy-agronomik biliming asosida mustaqil differensial diagnostika qil va "baza_manbasi": "Gemini AI mustaqil tahlili" deb ko'rsat.

MUVOZANATLI DIFFERENSIAL DIAGNOSTIKA QOIDALARI:
- Zamburug' yoki bakterial kasallik bo'lsa (asimmetrik dog'lar, halqalar, mog'or, chirish): uni "ozuqa yetishmovchiligi" bilan aralashtirma. Avval tegishli fungitsid/bakteritsid va agrotexnikani yoz; o'g'it qismida esa kasallik paytida azot (N) ni to'xtatishni va faqat immunitetni tiklovchi K/P yoki aminokislotani qo'shimcha yordam sifatida ber.
- Zararkunanda bo'lsa (teshiklar, kemirilish, o'rgimchak ipi, so'rilish): entomologik muammo sifatida aniq insektitsid/akaritsid va biologik usulni ber.
- Sof ozuqa yetishmovchiligi yoki tuproq-suv muammosi bo'lsa: keraksiz kimyoviy zahar yozma ("Kimyoviy zahar talab etilmaydi"), asosiy urg'uni yetishmayotgan elementli o'g'it, tuproq-suv melioratsiyasi va agrotexnikaga qarat.
- Virus kasalliklari (TYLCV, TMV, TSWV va b.) bo'lsa: davolovchi kimyoviy dori yo'qligini ochiq ayt, kasal o'simlikni chiqarish, sanitariya va tashuvchi hasharot (vektor) nazoratini yoz.

AGRONOMIK DIAGNOSTIKA BAZASI:
${kbCompactText}

Javobni faqat ${targetLang} va qat'iy quyidagi JSON formatida qaytar (markdown \`\`\`json belgilarisiz sof JSON):
{
  "tashxis": {
    "baza_manbasi": "Bog'bon bazasi (#ID) yoki Gemini AI mustaqil tahlili",
    "ekin_turi": "Aniqlangan ekin nomi",
    "muammo_toifasi": "Kasallik / Zararkunanda / Oziqlanish muammosi / Tuproq-suv muammosi / Fiziologik muammo",
    "asosiy_muammo": "Aniq tashxis nomi",
    "lotincha_nomi": "Qo'zg'atuvchi yoki sababning ilmiy nomi",
    "sabablar_tahlili": "Muammoning batafsil tavsifi, rivojlanishiga qulay sharoitlar va o'xshash muammolardan farqi",
    "kuzatilgan_belgilar": ["1-belgi", "2-belgi", "3-belgi"]
  },
  "kompleks_dastur": {
    "himoya_vositalari": [
      {
        "turi": "Fungitsid / Insektitsid / Akaritsid / Biopreparat (yoki Kimyoviy zahar talab etilmaydi)",
        "preparatlar": ["Boshqarish / kurash yo'nalishi, ta'sir etuvchi modda (FRAC/IRAC almashinuvi) va qo'llash qoidasi"]
      }
    ],
    "ugitlash_va_suyuq_ozuqalar": [
      {
        "bosqich": "Oziqlantirish va immunitetni tiklash rejasi",
        "vositalar": ["Mineral/suyuq o'g'it yoki biostimulyator tavsiyasi (kasalliklarda N ni cheklash eslatmasi bilan)"]
      }
    ],
    "agrotexnik_usullar": [
      "Oldini olish va agrotexnik tadbir 1",
      "Oldini olish va agrotexnik tadbir 2"
    ],
    "uygunlashtirish_tartibi": "Preparatlar va agrotexnik choralarni qo'llash ketma-ketligi",
    "agronom_xulosasi": "Agronom Javlon Kamolov nomidan aniq yakuniy tavsiya"
  }
}
`;

    const parts = [];
    if (prompt) {
      parts.push({ text: `Dehqon izohi: ${prompt}` });
    } else {
      parts.push({
        text: "Ushbu o'simlik rasmini Bog'bon Agromarket diagnostika bazasi asosida differensial tahlil qiling."
      });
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

      const belgilar = (t.kuzatilgan_belgilar || []).map((b) => `  • ${b}`).join("\n");
      const himoya = (d.himoya_vositalari || [])
        .map((h) => `  ▸ ${h.turi || "Himoya"}:\n${(h.preparatlar || []).map((p) => `    - ${p}`).join("\n")}`)
        .join("\n");
      const ugitlar = (d.ugitlash_va_suyuq_ozuqalar || [])
        .map((u) => `  ▸ ${u.bosqich || "Oziqlantirish"}:\n${(u.vositalar || []).map((v) => `    - ${v}`).join("\n")}`)
        .join("\n");
      const agro = (d.agrotexnik_usullar || []).map((a) => `  ✓ ${a}`).join("\n");

      const fullReport = [
        `🌱 YANGI AI DIAGNOSTIKA HISOBOTI`,
        `👤 Mijoz: ${clientName || "-"}`,
        `📞 Tel: ${clientPhone || "-"}`,
        `📝 Mijoz izohi: ${prompt || "Faqat rasm yuborilgan"}`,
        `📚 Manba: ${t.baza_manbasi || "Bog'bon AI"}`,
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
      ]
        .filter(Boolean)
        .join("\n");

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
```[cite: 10]

**`api/knowledge-base.js` ni olish uchun esa:**
1. Skrinshotingizdagi eng birinchi karta — **`bogbon-ai-diagnostika-... ZIP`** ustidagi pastga qaragan strelka (`↓`) tugmasini bosing[cite: 12].
2. Yuklangan ZIP arxivni kompyuteringizda ochsangiz (`Extract All`), ichida tayyor `api/knowledge-base.js` va `api/diagnose.js` fayllari turibdi — ularni to‘g‘ridan-to‘g‘ri GitHub repozitoriyingizdagi `api/` papkasiga tashlab **Commit changes** qilasiz[cite: 9].
