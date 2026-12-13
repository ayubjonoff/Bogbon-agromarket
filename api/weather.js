// =========================================================================
// BOG'BON AGROMARKET — WEATHER.COM (/tenday) REAL-TIME VA 10 KUNLIK API
// (api/weather.js)
// =========================================================================

// Har bir viloyat uchun weather.com /tenday sahifasidagi aniq Location ID lar
const WEATHER_COM_LOCATIONS = {
    "Samarqand viloyati": "UZXX0002:1:UZ",
    "Toshkent viloyati": "UZXX0004:1:UZ",
    "Andijon viloyati": "UZXX0007:1:UZ",
    "Farg‘ona viloyati": "UZXX0009:1:UZ",
    "Namangan viloyati": "UZXX0010:1:UZ",
    "Buxoro viloyati": "UZXX0001:1:UZ",
    "Qashqadaryo viloyati": "UZXX0011:1:UZ",
    "Surxondaryo viloyati": "UZXX0003:1:UZ",
    "Jizzax viloyati": "UZXX0008:1:UZ",
    "Sirdaryo viloyati": "UZXX0012:1:UZ",
    "Navoiy viloyati": "UZXX0013:1:UZ",
    "Xorazm viloyati": "UZXX0006:1:UZ",
    "Qoraqalpog‘iston": "UZXX0005:1:UZ"
};

function decodeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x27;/g, "'")
        .replace(/&#x2018;/g, "‘")
        .replace(/&#x2019;/g, "’")
        .replace(/&deg;/g, "°");
}

function parseWeatherComTenDayHtml(html) {
    try {
        // 1. Joriy ob-havo (agar mavjud bo'lsa)
        const curTempMatch = html.match(/data-testid="TemperatureValue"[^>]*>([+-]?\d+)/i);
        const curPhraseMatch = html.match(/data-testid="wxPhrase"[^>]*>([^<]+)</i);
        const dayNightMatch = html.match(/"dayOrNight"\s*:\s*"([DN])"/i);
        const sunriseMatch = html.match(/"sunriseTimeLocal"\s*:\s*\["[^"]*T(\d{2}:\d{2})/i) || html.match(/sunrise[^0-9]*(\d{1,2}:\d{2})/i);
        const sunsetMatch = html.match(/"sunsetTimeLocal"\s*:\s*\["[^"]*T(\d{2}:\d{2})/i) || html.match(/sunset[^0-9]*(\d{1,2}:\d{2})/i);

        // 2. Embedded JSON state ichidan 10 kunlik prognozni ajratish (weather.com __NEXT_DATA__ / window.__data)
        const dailyForecasts = [];
        const dayPartRegex = /"dayOfWeek"\s*:\s*\["([^"]+)"[\s\S]*?"temperatureMax"\s*:\s*\[([^\]]+)\][\s\S]*?"temperatureMin"\s*:\s*\[([^\]]+)\][\s\S]*?"precipChance"\s*:\s*\[([^\]]+)\][\s\S]*?"wxPhraseLong"\s*:\s*\[([^\]]+)\]/i;
        const jsonMatch = html.match(dayPartRegex);

        if (jsonMatch) {
            const parseArr = (raw) => {
                try { return JSON.parse(`[${raw}]`); } catch (_) { return []; }
            };
            const tMaxArr = parseArr(jsonMatch[2]);
            const tMinArr = parseArr(jsonMatch[3]);
            const precipArr = parseArr(jsonMatch[4]);
            const phraseArr = parseArr(jsonMatch[5]);

            const count = Math.min(10, Math.max(tMaxArr.length, tMinArr.length));
            for (let i = 0; i < count; i++) {
                // Har bir kun uchun kunduzgi (2*i) va tungi (2*i+1) precipChance dan kattasini olish
                const pDay = Number(precipArr[i * 2] ?? precipArr[i] ?? 0);
                const pNight = Number(precipArr[i * 2 + 1] ?? 0);
                const precipProb = Math.max(isNaN(pDay) ? 0 : pDay, isNaN(pNight) ? 0 : pNight);

                const rawMax = tMaxArr[i];
                const rawMin = tMinArr[i];
                const tMax = (rawMax !== null && rawMax !== undefined) ? Number(rawMax) : Number(rawMin ?? 0);
                const tMin = (rawMin !== null && rawMin !== undefined) ? Number(rawMin) : tMax;
                const phrase = decodeHtml(String(phraseArr[i * 2] || phraseArr[i * 2 + 1] || phraseArr[i] || "Qisman bulutli"));

                dailyForecasts.push({
                    tMax,
                    tMin,
                    precipProb,
                    condText: phrase
                });
            }
        }

        // 3. Agar JSON state regex topmasa, HTML kartochkalardan (data-testid="DailyContent") ajratish
        if (dailyForecasts.length === 0) {
            const detailsBlocks = html.match(/<details[^>]*data-testid="ExpandedDetailsCard"[\s\S]*?<\/details>/gi) || [];
            for (let i = 0; i < Math.min(10, detailsBlocks.length); i++) {
                const blk = detailsBlocks[i];
                const temps = [...blk.matchAll(/data-testid="TemperatureValue"[^>]*>([+-]?\d+)/gi)].map(m => parseInt(m[1], 10));
                const precipM = blk.match(/data-testid="PercentageValue"[^>]*>(\d+)%/i);
                const phraseM = blk.match(/data-testid="wxPhrase"[^>]*>([^<]+)</i) || blk.match(/title="([^"]+)"/i);

                if (temps.length > 0) {
                    const tMax = Math.max(...temps);
                    const tMin = Math.min(...temps);
                    dailyForecasts.push({
                        tMax,
                        tMin,
                        precipProb: precipM ? parseInt(precipM[1], 10) : 0,
                        condText: phraseM ? decodeHtml(phraseM[1].trim()) : "Qisman bulutli"
                    });
                }
            }
        }

        if (dailyForecasts.length === 0 && !curTempMatch) return null;

        return {
            source: "Weather.com (uz-UZ)",
            currentTemp: curTempMatch ? parseInt(curTempMatch[1], 10) : null,
            currentPhrase: curPhraseMatch ? decodeHtml(curPhraseMatch[1].trim()) : null,
            dayOrNight: dayNightMatch ? dayNightMatch[1] : null,
            sunrise: sunriseMatch ? sunriseMatch[1] : null,
            sunset: sunsetMatch ? sunsetMatch[1] : null,
            dailyForecasts
        };
    } catch (_) {
        return null;
    }
}

export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    if (req.method === "OPTIONS") return res.status(200).end();

    const region = String(req.query.region || "Samarqand viloyati");
    const lat = Number(req.query.lat || 39.6989);
    const lon = Number(req.query.lon || 67.0933);

    const locId = WEATHER_COM_LOCATIONS[region] || WEATHER_COM_LOCATIONS["Samarqand viloyati"];
    // Weather.com ning uz-UZ 10 kunlik prognoz sahifasi (metrik birliklarda: °C, km/soat, mm)
    const tendayUrl = `https://weather.com/uz-UZ/weather/tenday/l/${locId}`;

    let weatherComData = null;
    try {
        const wRes = await fetch(tendayUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "uz-UZ,uz;q=0.9,ru;q=0.8,en;q=0.7"
            }
        });
        if (wRes.ok) {
            const html = await wRes.text();
            weatherComData = parseWeatherComTenDayHtml(html);
        }
    } catch (err) {
        console.warn("weather.com tenday fetch warning:", err.message);
    }

    // Qo'shimcha parametrlar (namlik, shamol yo'nalishi, yog'in mm va zaxira) uchun Open-Meteo
    let openMeteoData = null;
    try {
        const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,sunrise,sunset&forecast_days=10&timezone=auto&models=best_match`;
        const omRes = await fetch(omUrl);
        if (omRes.ok) openMeteoData = await omRes.json();
    } catch (_) {}

    return res.status(200).json({
        ok: true,
        tendayUrl,
        weatherCom: weatherComData,
        openMeteo: openMeteoData
    });
}
