import { getRelevantKnowledgeBase } from "./knowledge-base.js";

async function fetchBogbonCatalogFromSupabase() {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return "";
  }

  const candidateTables = ["products", "catalog", "mahsulotlar", "items"];

  for (const table of candidateTables) {
    try {
      const resp = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/rest/v1/${table}?select=*&limit=300`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json"
          }
        }
      );

      if (!resp.ok) continue;
      const rows = await resp.json();
      if (!Array.isArray(rows) || rows.length === 0) continue;

      return rows
        .map((p) => {
          const name = p.name || p.title || p.nomi || p.product_name || "";
          if (!name) return null;
          const cat = p.category || p.kategoriya || p.type || p.turi || "";
          const active = p.active_ingredient || p.tarkibi || p.formula || p.substance || "";
          const dose = p.dosage || p.doza || p.norma || p.application_rate || "";
          const desc = p.description || p.tavsif || p.usage || "";
          const stock = p.in_stock === false || p.stock === 0 ? " (omborda tugagan)" : "";

          return `• ${name}${cat ? ` [${cat}]` : ""}${active ? ` — Tarkibi: ${active}` : ""}${dose ? ` | Doza: ${dose}` : ""}${desc ? ` | Izoh: ${String(desc).slice(0, 120)}` : ""}${stock}`;
        })
        .filter(Boolean)
        .join("\n");
    } catch (e) {
      // Keyingi jadval nomini tekshiradi
    }
  }

  return "";
}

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

    const [relevantKB, bogbonCatalogText] = await Promise.all([
      Promise.resolve(getRelevantKnowledgeBase(prompt)),
      fetchBogbonCatalogFromSupabase()
    ]);

    const kbCompactText = relevantKB
      .map(
        (r) =>
          `[#${r.id} | ${r.ekin} | ${r.turi}] ${r.nomi} (${r.sabab}) — Belgilari: ${r.belgilar} | Tavsif: ${r.tavsif} | Oldini olish: ${r.oldini_olish} | Kurash: ${r.kurash}${r.izoh ? " | Izoh: " + r.izoh : ""}`
      )
      .join("\n");

    const catalogInstruction = bogbonCatalogText
      ? `
BOG'BON AGROMARKET OMBRIDAGI MAVJUD PREPARAT VA O'G'ITLAR KATALOGI:
${bogbonCatalogText}

MAHSULOT TAVSIYA QILISH QOIDASI (JUDA MUHIM):
- "himoya_vositalari" va "ugitlash_va_suyuq_ozuqalar" bo'limlarida BIRINCHI NAVBATDA yuqoridagi "BOG'BON AGROMARKET KATALOGI" dagi aniq savdo nomli preparat va o'g'itlarni tanlab tavsiya qil!
- Har bir tavsiya qilingan mahsulot yonida uning savdo nomi (masalan, "Bog'bon Agromarket: [Mahsulot nomi]"), ta'sir etuvchi moddasi / tarkibi va qo'llash dozasini yoz.
- Agar muammo uchun aynan mos preparat katalogda topilmasa, avval kerakli ta'sir etuvchi moddani ko'rsatib, katalogdagi eng yaqin muqobil Bog'bon mahsulotini taklif qil.
- "(omborda tugagan)" deb belgilangan mahsulotlarni tavsiya qilma, o'rniga katalogdagi mavjud muqobilini ber.
`
      : `
MAHSULOT TAVSIYA QILISH QOIDASI:
- Himoya vositalari va o'g'itlar bo'limida ta'sir etuvchi moddalar (FRAC/IRAC) va NPK/mikroelement formulalari bilan birga "Bog'bon Agromarket assortimentidan tanlanadi" deb aniq doza va qo'llash tartibini ko'rsat.
`;

    const systemInstruction = `
Sen "Bog'bon Agromarket" (Jomboy, Samarqand, O'zbekiston) tajribali bosh agronomi va fitopatolog-agrokimyogar ekspertisan.
Senda Bog'bon Agromarketning rasmiy 199 ta muammodan iborat AGRONOMIK DIAGNOSTIKA BAZASI hamda do'konning mahsulotlar katalogi mavjud.

ISHLASH TARTIBI (IKKI BOSQICHLI AQLLI TIZIM):
1-BOSQICH (BAZA BILAN SOLISHTIRISH):
- Yuklangan rasm va/yoki dehqon izohini quyidagi "AGRONOMIK DIAGNOSTIKA BAZASI" yozuvlari bilan solishtir.
- Agar muammo bazadagi yozuvga mos kelsa, kasallik/muammo nomi, qo'zg'atuvchisi (lotincha nomi), tashqi belgilari, oldini olish va kurash yo'nalishini aynan shu baza ma'lumotlariga tayangan holda ber va JSON ichida "baza_manbasi": "Bog'bon bazasi (#ID)" deb belgilab qo'y.

2-BOSQICH (MUSTAQIL EKSPERT TAHLILI):
- Agar rasm yoki izoh bazadagi ro'yxatga kirmasa (yoki noyob holat bo'lsa), o'z ilmiy-agronomik biliming asosida mustaqil differensial diagnostika qil va "baza_manbasi": "Gemini AI mustaqil tahlili" deb ko'rsat.

MUVOZANATLI DIFFERENSIAL DIAGNOSTIKA QOIDALARI:
- Zamburug' yoki bakterial kasallik bo'lsa (asimmetrik dog'lar, halqalar, mog'or, chirish): uni "ozuqa yetishmovchiligi" bilan aralashtirma. Avval Bog'bon katalogidagi tegishli fungitsid/bakteritsid va agrotexnikani yoz; o'g'it qismida esa kasallik paytida azot (N) ni to'xtatishni va faqat immunitetni tiklovchi K/P yoki aminokislotali Bog'bon mahsulotini qo'shimcha yordam sifatida ber.
- Zararkunanda bo'lsa (teshiklar, kemirilish, o'rgimchak ipi, so'rilish): entomologik muammo sifatida Bog'bon katalogidagi aniq insektitsid/akaritsid va biologik usulni ber.
- Sof ozuqa yetishmovchiligi yoki tuproq-suv muammosi bo'lsa: keraksiz kimyoviy zahar yozma ("Kimyoviy zahar talab etilmaydi"), asosiy urg'uni Bog'bon katalogidagi yetishmayotgan elementli o'g'it, suvda eruvchan NPK/xelatlar va agrotexnikaga qarat.
- Virus kasalliklari (TYLCV, TMV, TSWV va b.) bo'lsa: davolovchi kimyoviy dori yo'qligini ochiq ayt, kasal o'simlikni chiqarish, sanitariya va tashuvchi hasharot (vektor) ga qarshi Bog'bon katalogidagi insektitsidni yoz.

${catalogInstruction}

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
        "preparatlar": ["Bog'bon Agromarket preparati nomi, ta'sir etuvchi moddasi (FRAC/IRAC) va qo'llash dozasi"]
      }
    ],
    "ugitlash_va_suyuq_ozuqalar": [
      {
        "bosqich": "Oziqlantirish va immunitetni tiklash rejasi",
        "vositalar": ["Bog'bon Agromarket mineral/suyuq o'g'iti yoki biostimulyatori nomi, tarkibi va dozasi"]
      }
    ],
    "agrotexnik_usullar": [
      "Oldini olish va agrotexnik tadbir 1",
      "Oldini olish va agrotexnik tadbir 2"
    ],
    "uygunlashtirish_tartibi": "Preparatlar va agrotexnik choralarni qo'llash ketma-ketligi",
    "agronom_xulosasi": "Agronom Javlon Kamolov nomidan Bog'bon Agromarket mahsulotlari asosidagi yakuniy tavsiya"
  }
}
`;

    const parts = [];
    if (prompt) {
      parts.push({ text: `Dehqon izohi: ${prompt}` });
    } else {
      parts.push({
        text: "Ushbu o'simlik rasmini Bog'bon Agromarket diagnostika bazasi va do'kon katalogi asosida differensial tahlil qiling."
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
        himoya ? `\n🛡️ 1. HIMOYA VOSITALARI (BOG'BON):\n${himoya}` : "",
        ugitlar ? `\n🌿 2. O'G'ITLASH VA QO'SHIMCHA OZUQA (BOG'BON):\n${ugitlar}` : "",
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
