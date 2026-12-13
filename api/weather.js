// =========================================================================
// BOG'BON AGROMARKET — WEATHER.COM REAL-TIME VA 10 KUNLIK PROGNOZ API
// (api/weather.js)
// =========================================================================

const WEATHER_COM_PATHS = {
    "Samarqand viloyati": "https://weather.com/uz-UZ/uz/samarqand/city/samarkand/today",
    "Toshkent viloyati": "https://weather.com/uz-UZ/uz/toshkent/city/tashkent/today",
    "Andijon viloyati": "https://weather.com/uz-UZ/uz/andijon/city/andijan/today",
    "Farg‘ona viloyati": "https://weather.com/uz-UZ/uz/fargona/city/fergana/today",
    "Namangan viloyati": "https://weather.com/uz-UZ/uz/namangan/city/namangan/today",
    "Buxoro viloyati": "https://weather.com/uz-UZ/uz/buxoro/city/bukhara/today",
    "Qashqadaryo viloyati": "https://weather.com/uz-UZ/uz/qashqadaryo/city/karshi/today",
    "Surxondaryo viloyati": "https://weather.com/uz-UZ/uz/surxondaryo/city/termez/today",
    "Jizzax viloyati": "https://weather.com/uz-UZ/uz/jizzax/city/jizzakh/today",
    "Sirdaryo viloyati": "https://weather.com/uz-UZ/uz/sirdaryo/city/gulistan/today",
    "Navoiy viloyati": "https://weather.com/uz-UZ/uz/navoiy/city/navoi/today",
    "Xorazm viloyati": "https://weather.com/uz-UZ/uz/xorazm/city/urgench/today",
    "Qoraqalpog‘iston": "https://weather.com/uz-UZ/uz/qoraqalpogiston/city/nukus/today"
};

function decodeHtmlEntities(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#x27;/g, "'")
        .replace(/&#x2018;/g, "‘")
        .replace(/&#x2019;/g, "’");
}

function parseWeatherComHtml(html) {
    try {
        // 1. JSON-LD yoki __NEXT_DATA__ / window.__data bloklaridan qidirish
        const tempMatch = html.match(/data-testid="TemperatureValue"[^>]*>([+-]?\d+)/i);
        const phraseMatch = html.match(/data-testid="wxPhrase"[^>]*>([^<]+)</i);
        const humMatch = html.match(/data-testid="PercentageValue"[^>]*>(\d+)%/i);
        const windMatch = html.match(/data-testid="Wind"[^>]*>(?:<[^>]+>)*\s*([A-Za-z‘’']+)?\s*(\d+)/i);

        // 2. Embedded JSON state ichidan current & daily ma'lumotlarini ajratish
        let embeddedCurrent = null;
        const jsonStateMatch = html.match(/"vt1observation"\s*:\s*(\{[\s\S]*?\})\s*,\s*"vt1/i)
            || html.match(/"observation"\s*:\s*(\{[\s\S]*?"temperature"\s*:\s*-?\d+[\s\S]*?\})/i);

        if (jsonStateMatch && jsonStateMatch[1]) {
            try {
                embeddedCurrent = JSON.parse(jsonStateMatch[1]);
            } catch (_) {}
        }

        // 3. Tun/Kun va quyosh chiqish/botishini aniqlash
        const sunriseMatch = html.match(/sunrise[^0-9]*(\d{1,2}:\d{2})/i);
        const sunsetMatch = html.match(/sunset[^0-9]*(\d{1,2}:\d{2})/i);
        const dayNightMatch = html.match(/"dayOrNight"\s*:\s*"([DN])"/i);

        const temp = embeddedCurrent?.temperature ?? (tempMatch ? parseInt(tempMatch[1], 10) : null);
        const phraseRaw = embeddedCurrent?.phrase || (phraseMatch ? decodeHtmlEntities(phraseMatch[1].trim()) : null);
        const humidity = embeddedCurrent?.humidity ?? (humMatch ? parseInt(humMatch[1], 10) : null);
        const windSpeed = embeddedCurrent?.windSpeed ?? (windMatch ? parseInt(windMatch[2], 10) : null);
        const dayOrNight = embeddedCurrent?.dayOrNight || (dayNightMatch ? dayNightMatch[1] : null);

        if (temp === null && !phraseRaw) return null;

        return {
            source: "weather.com",
            temp,
            condText: phraseRaw || "Qisman bulutli",
            humidity,
            windSpeed,
            dayOrNight, // "D" = Kunduz, "N" = Tun
            sunrise: sunriseMatch ? sunriseMatch[1] : null,
            sunset: sunsetMatch ? sunsetMatch[1] : null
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

    const targetUrl = WEATHER_COM_PATHS[region] || WEATHER_COM_PATHS["Samarqand viloyati"];

    let weatherComData = null;
    try {
        const wRes = await fetch(targetUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "uz-UZ,uz;q=0.9,ru;q=0.8,en;q=0.7"
            }
        });
        if (wRes.ok) {
            const html = await wRes.text();
            weatherComData = parseWeatherComHtml(html);
        }
    } catch (err) {
        console.warn("weather.com fetch warning:", err.message);
    }

    // 10 kunlik aniq prognoz va tun/kun (`is_day`) ma'lumotlari uchun Open-Meteo bilan birlashtirish
    let openMeteoData = null;
    try {
        const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,sunrise,sunset&forecast_days=10&timezone=auto&models=best_match`;
        const omRes = await fetch(omUrl);
        if (omRes.ok) {
            openMeteoData = await omRes.json();
        }
    } catch (err) {
        console.warn("Open-Meteo fallback warning:", err.message);
    }

    return res.status(200).json({
        ok: true,
        sourceUrl: targetUrl,
        weatherCom: weatherComData,
        openMeteo: openMeteoData
    });
}
