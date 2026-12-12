// api/diagnose.js
import { AGRONOMIC_KB, getRelevantKnowledgeBase } from './knowledge-base.js';

function getWordRoots(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'")
    .split(/[\s,.;:!?()/-]+/)
    .filter((w) => w.length >= 3)
    .map((w) => (w.length > 5 ? w.slice(0, 5) : w));
}

function findBestMatchInKB(searchText, kbItems) {
  if (!searchText || !Array.isArray(kbItems) || kbItems.length === 0) return null;

  const normalize = (str) =>
    String(str || '')
      .toLowerCase()
      .replace(/[‘’'`ʻ]/g, "'")
      .trim();

  const q = normalize(searchText);
  const roots = getWordRoots(q);
  if (roots.length === 0) return null;

  let bestItem = null;
  let bestScore = 0;

  for (const item of kbItems) {
    let score = 0;
    const itemName = normalize(item.nomi);
    const itemCrop = normalize(item.ekin);
    const itemSymptoms = normalize(item.belgilar);
    const itemCause = normalize(item.sabab);

    if (itemName && q.includes(itemName)) score += 10;

    const cropTokens = itemCrop.split(/[,/\s()-]+/).filter((w) => w.length >= 3);
    if (cropTokens.some((cw) => q.includes(cw) || (cw.length > 5 && q.includes(cw.slice(0, 5))))) {
      score += 5;
    }

    for (const root of roots) {
      if (itemName.includes(root)) score += 4;
      if (itemSymptoms.includes(root)) score += 2;
      if (itemCause.includes(root)) score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore >= 3 ? bestItem : null;
}

function isProductClinicallyCompatible(problemText, causesText, product) {
  const diag = `${problemText || ''} ${causesText || ''}`
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'");
  const pInfo = `${product.name || ''} ${product.group || ''} ${product.reason || ''} ${product.mechanism || ''} ${product.description || ''}`
    .toLowerCase()
    .replace(/[‘’'`ʻ]/g, "'");

  if (/tomchilatgich|tiqilish|kran|shlang|filtr|bosim|nasos/.test(diag)) {
    return false;
  }

  const isInsecticide = /insekt|akaritsid|shira|oqqanot|trips|kana|qurt|qo'ng'iz|zararkunanda|imidagold|abamektin|emamektin|aktara|konfidor|karate|bi-58/.test(pInfo);
  const isFungicide = /fungitsid|bakteritsid|zamburug'|chirish|un shudring|fitoftor|alternar|dog'lanish|mis|sulfat|mankotseb|ridomil|topaz|skor|kvadris|previ/.test(pInfo);
  const isHerbicide = /gerbitsid|begona o't|raundap|glifosat/.test(pInfo);
  const isFertilizerOrBio = /o'g'it|ugit|mineral|biostim|antistress|aminokislota|gumat|npk|mikroelement|oziqa|xloroz|karbamid|selitra|ammofos|fosfor|kaliy|azot|temir|magniy|kalsiy|bor|rux|isabion|megafol|radifarm|viva|kendal|master|kristalon|plantafol|agromaster|brexil|tekamin|amax|torf|grunt|tuproq|substrat|fertilizer/.test(pInfo);

  const hasPestDiagnosis = /zararkunanda|hasharot|shira|oqqanot|trips|kana|qurt|qo'ng'iz|kemiruvchi|so'ruvchi|bit|virus/.test(diag);
  const hasFungalDiagnosis = /zamburug'|bakteri|chirish|fitoftor|un shudring|soxta un|alternar|antraknoz|fuzarioz|dog'lanish|zang|parsha/.test(diag);
  const isAbioticCareStress = /noto'g'ri parvarish|yorug'lik|ortiqcha namlik|ortiqcha sug'orish|sug'orish|ozuqa yetishmas|xloroz|quyosh kuyish|harorat|stress/.test(diag);

  if (/agar o'simlikda|agar shira|ehtimoliy zararkunanda/.test(pInfo)) {
    return false;
  }

  if (isInsecticide && !hasPestDiagnosis) return false;
  if (isFungicide && !hasFungalDiagnosis) return false;
  if (isHerbicide && !/begona o't/.test(diag)) return false;

  if (isAbioticCareStress && !hasPestDiagnosis && !hasFungalDiagnosis) {
    return isFertilizerOrBio;
  }

  return true;
}

function findFallbackBioOrFertilizer(catalogItems) {
  if (!Array.isArray(catalogItems) || catalogItems.length === 0) return [];

  const bioRegex = /biostim|antistress|aminokislota|gumat|isabion|megafol|radifarm|viva|kendal|npk|master|kristalon|plantafol|mikroelement|o'g'it|ugit|mineral|torf|grunt/i;

  const matches = catalogItems.filter((item) => {
    const text = `${item.name || ''} ${item.group || ''} ${item.category || ''} ${item.comp || ''} ${item.description || ''}`;
    return bioRegex.test(text);
  });

  return matches.slice(0, 4).map((item) => ({
    name: item.name,
    group: item.group || item.category || 'O‘g‘it / Biostimulyator',
    reason: 'O‘simlikni stressdan chiqarish, ildiz va barg oziqlanishini tiklash hamda o‘sishni barqarorlashtirish uchun',
    mechanism: item.comp
      ? `Tarkibidagi faol moddalar (${item.comp}) o‘simlik to‘qimalariga singib, moddalar almashinuvini faollashtiradi va hujayra stressini kamaytiradi`
      : 'O‘simlik hujayralarida moddalar almashinuvini rag‘batlantiradi, ildiz o‘sishini tezlashtiradi va noqulay sharoitga chidamliligini oshiradi',
    dosage: item.dosage || 'Yo‘riqnoma va agronom tavsiyasi asosida',
  }));
}

function parseBase64Item(rawItem, defaultMime = 'image/jpeg') {
  const rawStr = typeof rawItem === 'string' ? rawItem : (rawItem?.dataUrl || rawItem?.base64 || '');
  let mime = (typeof rawItem === 'object' && rawItem?.mimeType) ? rawItem.mimeType : defaultMime;
  let base64 = rawStr;

  if (rawStr.startsWith('data:')) {
    const match = rawStr.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.*)$/);
    if (match) {
      mime = match[1];
      base64 = match[2];
    } else {
      base64 = rawStr.split(',')[1] || rawStr;
    }
  }
  return { mime, base64 };
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// 1. Asosiy AI: Google Gemini (1–4 ta rasmni birga tahlil qiladi)
async function tryGeminiVision(apiKey, promptText, parsedImages, errors) {
  if (!apiKey || !parsedImages.length) return null;
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

  const parts = [
    { text: promptText },
    ...parsedImages.map((img) => ({
      inline_data: { mime_type: img.mime, data: img.base64 },
    })),
  ];

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { temperature: 0.2 },
          }),
        },
        5500
      );

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (response.ok && rawText) {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return { parsed: JSON.parse(jsonMatch[0]), provider: 'Gemini AI' };
        }
      } else {
        errors.push(`${model}: ${data?.error?.message || `HTTP ${response.status}`}`);
      }
    } catch (e) {
      errors.push(`${model}: ${e.name === 'AbortError' ? 'Vaqt tugadi' : e.message}`);
    }
  }
  return null;
}

// 2. Bepul zaxira AI: OpenRouter (1–4 ta rasmni birga tahlil qiladi)
async function tryOpenRouterVision(apiKey, promptText, parsedImages, errors) {
  if (!apiKey || !parsedImages.length) return null;
  const models = [
    'google/gemma-3-27b-it:free',
    'qwen/qwen2.5-vl-72b-instruct:free',
    'openrouter/free',
  ];

  const content = [
    { type: 'text', text: promptText },
    ...parsedImages.map((img) => ({
      type: 'image_url',
      image_url: { url: `data:${img.mime};base64,${img.base64}` },
    })),
  ];

  for (const model of models) {
    try {
      const response = await fetchWithTimeout(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            messages: [{ role: 'user', content }],
          }),
        },
        5500
      );

      const data = await response.json();
      const rawText = data?.choices?.[0]?.message?.content;

      if (response.ok && rawText) {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return { parsed: JSON.parse(jsonMatch[0]), provider: 'OpenRouter AI' };
        }
      } else {
        errors.push(`${model}: ${data?.error?.message || `HTTP ${response.status}`}`);
      }
    } catch (e) {
      errors.push(`${model}: ${e.message}`);
    }
  }
  return null;
}

// 3. Zaxira AI: Anthropic Claude (1–4 ta rasmni birga tahlil qiladi)
async function tryClaudeVision(apiKey, promptText, parsedImages, errors) {
  if (!apiKey || !parsedImages.length) return null;
  const validClaudeMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

  const content = [
    ...parsedImages.map((img) => ({
      type: 'image',
      source: {
        type: 'base64',
        media_type: validClaudeMimes.includes(img.mime) ? img.mime : 'image/jpeg',
        data: img.base64,
      },
    })),
    { type: 'text', text: promptText },
  ];

  try {
    const response = await fetchWithTimeout(
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 1800,
          temperature: 0.2,
          messages: [{ role: 'user', content }],
        }),
      },
      5000
    );

    const data = await response.json();
    const rawText = data?.content?.[0]?.text;

    if (response.ok && rawText) {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return { parsed: JSON.parse(jsonMatch[0]), provider: 'Claude AI' };
      }
    } else {
      errors.push(`Claude: ${data?.error?.message || `HTTP ${response.status}`}`);
    }
  } catch (e) {
    errors.push(`Claude: ${e.message}`);
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const {
      images = [],
      imageBase64,
      mimeType = 'image/jpeg',
      notes = '',
      clientName = '',
      clientPhone = '',
      catalogItems = [],
    } = body;

    const cleanName = String(clientName || '').trim();
    const cleanPhone = String(clientPhone || '').trim();
    const phoneDigits = cleanPhone.replace(/[^0-9]/g, '');

    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Iltimos, tahlil uchun ismingizni kiriting!' });
    }

    if (phoneDigits.length < 9) {
      return res.status(400).json({ error: 'Iltimos, to‘g‘ri telefon raqamingizni kiriting!' });
    }

    let parsedImages = [];
    if (Array.isArray(images) && images.length > 0) {
      parsedImages = images
        .slice(0, 4)
        .map((item) => parseBase64Item(item, mimeType))
        .filter((x) => x.base64 && x.base64.length > 20);
    } else if (imageBase64) {
      const single = parseBase64Item(imageBase64, mimeType);
      if (single.base64 && single.base64.length > 20) {
        parsedImages = [single];
      }
    }

    if (parsedImages.length === 0) {
      return res.status(400).json({ error: 'Kamida 1 ta rasm yuboring' });
    }

    const GEMINI_API_KEY =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GEMINI_KEY;
    const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY;

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const ADMIN_ID = process.env.TELEGRAM_ADMIN_ID || process.env.TELEGRAM_CHAT_ID;

    const relevantKB = getRelevantKnowledgeBase(notes);
    const directKbMatch = findBestMatchInKB(notes, relevantKB.length ? relevantKB : AGRONOMIC_KB);

    const kbCompactList = AGRONOMIC_KB.map(
      (item) => `#${item.id}|${item.ekin}|${item.nomi}`
    ).join('\n');

    let storeProductsList = '';
    if (Array.isArray(catalogItems) && catalogItems.length > 0) {
      storeProductsList = catalogItems
        .slice(0, 350)
        .map(
          (p) =>
            `• "${p.name}" | Guruh: ${p.group || p.category || 'Agropreparat'}${p.comp ? ` | Tarkibi: ${p.comp}` : ''}${p.dosage ? ` | Me'yor: ${p.dosage}` : ''}${p.description ? ` | Tavsif: ${p.description.slice(0, 80)}` : ''}`
        )
        .join('\n');
    }

    const promptText = `Sen "Bog'bon Agromarket" (Jomboy, Samarqand) bosh agronomi va fitopatologisan. Mijoz (${cleanName}) jami ${parsedImages.length} ta rasm yukladi (izoh: "${notes || 'Yo‘q'}"). Barcha yuklangan rasmlarni birgalikda solishtirib kompleks tashxis qo‘y.

ENG MUHIM FILTR (O‘SIMLIK EMAS / BUYUM RASMI):
- Agar rasmlarda tirik o‘simlik, barg, poya, ildiz, urug‘ yoki meva BO‘LMASA (masalan: sug‘orish krani, shlang, truba, qadoq, texnika, odam yoki boshqa buyum bo‘lsa):
  "is_plant": false, "matched_kb_id": null, "products": [] deb qaytar! Uni bazadagi sug‘orish yoki texnik muammolarga ulama!

TIL VA SIFAT QOIDALARI:
- Barcha matnlarni FAQAT sof, tushunarli adabiy o‘zbek tilida yoz (faqat o‘simlik va qo‘zg‘atuvchining ilmiy lotincha nomi qavsda bo‘lsin).
- Inglizcha ("whitefly", "aphid", "vector") yoki turkcha ("kontrol etish") so‘zlarni ishlatma — o‘zbekcha atamasini yoz ("oqqanot", "o‘simlik biti (shira)", "kasallik tashuvchi hasharotlar").
- "dosage" maydoniga aniq sarf me'yorini yoz (masalan: "10 litr suvga 10–15 ml (0.2–0.3 l/ga)") yoki "Yo‘riqnoma va agronom tavsiyasi asosida" deb yoz.
- "mechanism" ("Qanday ta'sir qiladi") maydoniga preparat qanday ishlashini aniq tushuntir: tizimli yoki kontakt ta’sirimi, faol moddasi yoki ozuqa elementlari o‘simlikda qanday jarayonni faollashtiradi, patogen yoki oziqa yetishmasligiga qanday ta’sir ko‘rsatadi.
- "treatment" maydoniga HECH QACHON "Omborda bunday mahsulot mavjud emas" deb yozma — faqat agrotexnik davolash va parvarish rejasini yoz.

VOSITALARNI KO‘P VA ANIQ TANLASH QOIDASI:
- Ombordagi ("OMBOR") ro‘yxatdan aniqlangan muammoga eng mos **3 tadan 5 tagacha** preparat yoki o‘g‘itni tanla (agar omborda mos vositalar yetarli bo‘lsa, faqat 1 tasi bilan cheklanma — kompleks yechim uchun asosiy vosita, qo‘shimcha himoya/ozuqa va tiklovchi/biostimulyator vositalarni birga tavsiya et).
- Har bir tanlangan mahsulotning nomi "OMBOR" ro‘yxatidagi nom bilan aniq mos bo‘lsin.

QAT'IY KLINIK MOSLIK QOIDASI:
- Agar muammo **noto‘g‘ri parvarish, yorug‘lik yetishmasligi, ortiqcha namlik, ortiqcha sug‘orish, tuproq yoki ozuqa yetishmasligi (fiziologik stress)** bo‘lsa:
  1) HECH QACHON insektitsid (masalan, Imidagold), fungitsid yoki gerbitsid tavsiya QILMA!
  2) Ombordagi ro‘yxatdan **o‘g‘it (NPK, mikroelement), biostimulyator, antistress yoki gul tuprog‘i**ni tanla!
- Agar rasmda **hasharot/zararkunanda** ko‘rinmasa — insektitsid tanlama!
- Agar rasmda **zamburug‘/bakteriya kasalligi** ko‘rinmasa — fungitsid tanlama!
- "Agar shira bo‘lsa..." kabi taxminiy shart bilan dori yozma — faqat tasdiqlangan tashxisga 100% mos preparatni tanla.

VAZIFA:
1. "is_plant": Rasmda o‘simlik bo‘lsa true, jihoz/buyum/boshqa narsa bo‘lsa false.
2. "crop": O‘simlik nomi **O‘zbekcha (Lotincha)** (masalan: "Pomidor (Solanum lycopersicum)").
3. "visual_symptoms": Barcha yuklangan rasmlarda ko‘ringan klinik belgilarni umumlashtirib 1–2 ta aniq gap bilan yoz.
4. Quyidagi 199 talik bazada mos muammo bo‘lsa (va is_plant: true bo‘lsa) "matched_kb_id" ga ID raqamini yoz, bo‘lmasa null yoz.
5. "products": Yuqoridagi qoidalarga 100% mos keladigan **3–5 ta** ombor vositasini tanla.

FAQAT sof JSON qaytar:
{
  "is_plant": true,
  "matched_kb_id": null,
  "confidence": "Yuqori",
  "crop": "Pomidor (Solanum lycopersicum)",
  "visual_symptoms": "Yuqori barglar sarg‘aygan, chetlari yuqoriga buralgan va o‘sish nuqtasi zaiflashgan",
  "problem": "Muammo nomi",
  "causes": "Sabablari va belgilari",
  "treatment": "Oldini olish va davolash rejasi",
  "products": [
    {
      "name": "Ombordagi aniq mahsulot nomi",
      "group": "Guruhi",
      "reason": "Nima uchun tavsiya etilgani",
      "mechanism": "Qanday ta'sir qilishi (tizimli/kontakt ta'siri, ta'sir mexanizmi)",
      "dosage": "Qo'llash me'yori"
    }
  ]
}

BAZA (199 TA MUAMMO):
${kbCompactList}

OMBOR:
${storeProductsList || 'Bo‘sh'}`;

    const errors = [];
    let aiResponse = await tryGeminiVision(GEMINI_API_KEY, promptText, parsedImages, errors);
    if (!aiResponse) {
      aiResponse = await tryOpenRouterVision(OPENROUTER_API_KEY, promptText, parsedImages, errors);
    }
    if (!aiResponse) {
      aiResponse = await tryClaudeVision(ANTHROPIC_API_KEY, promptText, parsedImages, errors);
    }

    let parsedResult = aiResponse ? aiResponse.parsed : null;
    const activeProvider = aiResponse ? aiResponse.provider : '';

    if (parsedResult && parsedResult.is_plant === false) {
      return res.status(200).json({
        source: `${activeProvider} Tekshiruv`,
        confidence: 'O‘simlik aniqlanmadi',
        crop: 'O‘simlik emas (jihoz / buyum)',
        problem: 'Rasmda o‘simlik yoki ekin tasviri topilmadi',
        causes: `**Rasmda aniqlangan holat:** ${parsedResult.visual_symptoms || 'Yuklangan rasmda o‘simlik emas, balki texnik jihoz yoki boshqa buyum tasvirlangan.'}`,
        treatment: 'Aniq diagnostika olish uchun kasallangan o‘simlikning bargi, poyasi, mevasi yoki ildiz qismini yaqindan suratga olib yuklang.',
        products: [],
      });
    }

    if (parsedResult) {
      const imgCountTag = parsedImages.length > 1 ? ` (${parsedImages.length} rasm)` : '';
      if (parsedResult.matched_kb_id) {
        const kbItem = AGRONOMIC_KB.find((x) => Number(x.id) === Number(parsedResult.matched_kb_id));
        if (kbItem) {
          parsedResult.source = `Bog‘bon 199+ Agro-Baza (#${kbItem.id}) • ${activeProvider}${imgCountTag}`;
          parsedResult.causes =
            `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms || kbItem.belgilar}\n` +
            `**Qo‘zg‘atuvchi:** *${kbItem.sabab}*\n` +
            `**Tavsif:** ${kbItem.tavsif}`;
          parsedResult.treatment =
            `**Oldini olish:** ${kbItem.oldini_olish}\n` +
            `**Kurash choralari:** ${kbItem.kurash}` +
            (kbItem.izoh ? `\n**Eslatma:** ${kbItem.izoh}` : '');
        } else {
          parsedResult.source = `${activeProvider} Mustaqil Tahlil${imgCountTag}`;
        }
      } else {
        parsedResult.source = `${activeProvider} Mustaqil Tahlil${imgCountTag}`;
        if (parsedResult.visual_symptoms) {
          parsedResult.causes = `**Rasmda aniqlangan belgilar:** ${parsedResult.visual_symptoms}\n${parsedResult.causes || ''}`;
        }
      }
    }

    if (!parsedResult) {
      if (directKbMatch) {
        parsedResult = {
          source: `Bog‘bon 199+ Agro-Baza (#${directKbMatch.id})`,
          confidence: 'Baza protokoli',
          crop: directKbMatch.ekin,
          problem: `${directKbMatch.nomi} (${directKbMatch.turi})`,
          causes:
            `**Qo‘zg‘atuvchi / Sabab:** *${directKbMatch.sabab}*\n` +
            `**Tavsif:** ${directKbMatch.tavsif}\n` +
            `**Klinik belgilari:** ${directKbMatch.belgilar}`,
          treatment:
            `**Oldini olish:** ${directKbMatch.oldini_olish}\n` +
            `**Kurash choralari:** ${directKbMatch.kurash}`,
          products: [],
        };
      } else {
        parsedResult = {
          source: 'Bog‘bon 199+ Agro-Baza + Agronom',
          confidence: 'Dastlabki ko‘rik',
          crop: notes ? notes.slice(0, 40) : 'Aniqlanmoqda',
          problem: 'Rasmingiz Agronom Javlon Kamolovga yuborildi',
          causes: `**Texnik holat:** ${errors.join(' | ') || 'Server band'}`,
          treatment: 'Ekin nomi va belgilarni yozib qayta bosing yoki agronomga bog‘laning (**+998 93 889 88 08**).',
          products: [],
        };
      }
    }

    let productsArr = Array.isArray(parsedResult.products) ? parsedResult.products : [];
    if (Array.isArray(catalogItems) && catalogItems.length > 0) {
      const validNames = catalogItems.map((c) => c.name.toLowerCase().trim());
      productsArr = productsArr
        .slice(0, 5)
        .filter((p) => {
          const pName = (p.name || '').toLowerCase().trim();
          const existsInStore = validNames.some((v) => v.includes(pName) || pName.includes(v));
          if (!existsInStore) return false;
          return isProductClinicallyCompatible(parsedResult.problem, parsedResult.causes, p);
        })
        .map((p) => {
          const badDosage =
            !p.dosage ||
            p.dosage.toLowerCase().includes("qo'llash me'yori") ||
            p.dosage.toLowerCase().includes('qo‘llash me’yori');
          const matchedCatalog = catalogItems.find(
            (c) =>
              c.name.toLowerCase().includes((p.name || '').toLowerCase().trim()) ||
              (p.name || '').toLowerCase().trim().includes(c.name.toLowerCase())
          );
          return {
            ...p,
            group: p.group || matchedCatalog?.group || 'Agropreparat',
            mechanism:
              p.mechanism ||
              (matchedCatalog?.comp
                ? `${matchedCatalog.comp} faol moddasi orqali o‘simlikdagi muammoga ta’sir ko‘rsatadi`
                : 'O‘simlik to‘qimalariga singib, muammoni bartaraf etishga yordam beradi'),
            dosage: badDosage ? 'Yo‘riqnoma va agronom tavsiyasi asosida' : p.dosage,
          };
        });

      const diagCombined = `${parsedResult.problem || ''} ${parsedResult.causes || ''}`
        .toLowerCase()
        .replace(/[‘’'`ʻ]/g, "'");
      const isIrrigationHardware = /tomchilatgich|tiqilish|kran|shlang|filtr|bosim|nasos/.test(diagCombined);
      const isCareOrNutrientStress =
        !isIrrigationHardware &&
        /noto'g'ri parvarish|yorug'lik|ortiqcha namlik|ortiqcha sug'orish|ozuqa yetishmas|xloroz|stress/.test(diagCombined);

      if (productsArr.length === 0 && isCareOrNutrientStress) {
        productsArr = findFallbackBioOrFertilizer(catalogItems);
      }
    }

    // TELEGRAMGA BARCHA YUKLANGAN RASMLAR + TO'LIQ TASHXIS HISOBOTINI YUBORISH
    if (BOT_TOKEN && ADMIN_ID) {
      try {
        for (let idx = 0; idx < parsedImages.length; idx++) {
          const imgObj = parsedImages[idx];
          const photoCaption =
            idx === 0
              ? `🔬 <b>AI Rasm Diagnostika (${parsedImages.length} ta rasm)</b>\n` +
                `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)} (<code>${escapeHtml(cleanPhone)}</code>)\n` +
                `📚 <b>Manba:</b> ${escapeHtml(parsedResult.source)}\n` +
                `🌿 <b>O'simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
                `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}`
              : `📸 Rasm #${idx + 1} (${escapeHtml(cleanName)})`;

          const imgBuffer = Buffer.from(imgObj.base64, 'base64');
          const imgBlob = new Blob([imgBuffer], { type: imgObj.mime });
          const formData = new FormData();
          formData.append('chat_id', ADMIN_ID);
          formData.append('photo', imgBlob, `plant-scan-${idx + 1}.jpg`);
          formData.append('caption', photoCaption.slice(0, 1000));
          formData.append('parse_mode', 'HTML');

          await fetchWithTimeout(
            `https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`,
            { method: 'POST', body: formData },
            2000
          );
        }

        const productsReport =
          productsArr.length > 0
            ? productsArr
                .map(
                  (p, i) =>
                    `${i + 1}. <b>${escapeHtml(p.name)}</b> (${escapeHtml(p.group || 'Preparat')})\n` +
                    `   • <i>Nima uchun:</i> ${escapeHtml(p.reason || '-')}\n` +
                    `   • <i>Mexanizmi:</i> ${escapeHtml(p.mechanism || '-')}\n` +
                    `   • <i>Qo‘llash me’yori:</i> ${escapeHtml(p.dosage || '-')}`
                )
                .join('\n')
            : 'Agrotexnik parvarish tavsiya etildi.';

        const fullReport =
          `📋 <b>TO‘LIQ DIAGNOSTIKA HISOBOTI</b>\n` +
          `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)} (<code>${escapeHtml(cleanPhone)}</code>)\n` +
          (notes ? `📝 <b>Mijoz izohi:</b> ${escapeHtml(notes)}\n` : '') +
          `🌿 <b>O‘simlik:</b> ${escapeHtml(parsedResult.crop)}\n` +
          `🔍 <b>Tashxis:</b> ${escapeHtml(parsedResult.problem)}\n` +
          `📊 <b>Ishonchlilik:</b> ${escapeHtml(parsedResult.confidence)}\n\n` +
          `⚠️ <b>Sabablari va belgilari:</b>\n${formatForTelegramHtml(parsedResult.causes)}\n\n` +
          `💊 <b>Oldini olish va davolash rejasi:</b>\n${formatForTelegramHtml(parsedResult.treatment)}\n\n` +
          `📦 <b>Bog‘bon Agromarket tavsiya etgan vositalar:</b>\n${productsReport}`;

        await fetchWithTimeout(
          `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: ADMIN_ID,
              text: fullReport.slice(0, 4050),
              parse_mode: 'HTML',
            }),
          },
          2000
        );
      } catch (_) {}
    }

    return res.status(200).json({
      source: parsedResult.source || 'Bog‘bon AI Kompleks Diagnostika',
      confidence: parsedResult.confidence || 'Yuqori',
      crop: parsedResult.crop,
      problem: parsedResult.problem,
      causes: parsedResult.causes,
      treatment: parsedResult.treatment,
      products: productsArr,
    });
  } catch (error) {
    return res.status(200).json({
      source: 'Bog‘bon Tizim Xabarnomasi',
      confidence: 'Tekshiruv',
      crop: 'Aniqlanmoqda',
      problem: 'Serverda ichki xatolik yuz berdi',
      causes: `**Xato tafsiloti:** ${error.message}`,
      treatment: 'Agronom bilan bog‘laning: **+998 93 889 88 08**.',
      products: [],
    });
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatForTelegramHtml(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>');
}
