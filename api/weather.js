// =========================================================================
// BOG'BON AGROMARKET — WEATHER.COM (/tenday) + OPEN-METEO ISHONCHLI API
// (api/weather.js)
// =========================================================================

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
    return String(str)
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x27;/g, "'")
        .replace(/&#x2018;/g, "‘")
        .replace(/&#x2019;/g, "’")
        .replace(/&minus;/g, "-")
        .replace(/&deg;/g, "°");
}

function parseSignedInt(raw) {
    if (raw === null || raw === undefined) return null;
    const cleaned = decodeHtml(raw).replace(/\u2212/g, "-").trim();
    const num = parseInt(cleaned, 10);
    return Number.isFinite(num) ? num : null;
}

function parseCoord(raw, fallback, min, max) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max) return fallback;
    return n;
}

function fToC(val) {
    return Math.round(((Number(val) - 32) * 5) / 9);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

function detectWeatherComUnit(html) {
    if (/"units"\s*:\s*"e"|"unit"\s*:\s*"e"|"temperatureUnit"\s*:\s*"F"/i.test(html)) {
        return "imperial";
    }
    if (/"units"\s*:\s*"m"|"unit"\s*:\s*"m"|"temperatureUnit"\s*:\s*"C"/i.test(html)) {
        return "metric";
    }
    const unitBtn = html.match(/data-testid="HeaderUnits"[^>]*>([\s\S]{0,80})</i);
    if (unitBtn && /°?\s*F\b/i.test(unitBtn[1])) return "imperial";
    if (unitBtn && /°?\s*C\b/i.test(unitBtn[1])) return "metric";
    return "unknown";
}

function parseWeatherComTenDayHtml(html) {
    try {
        const unit = detectWeatherComUnit(html);

        // 1. Joriy ob-havo (oddiy '-' ham, Unicode '−' ham inobatga olinadi)
        const curTempMatch = html.match(/data-testid="TemperatureValue"[^>]*>((?:&minus;|[+\-\u2212])?\d+)/i);
        const curPhraseMatch = html.match(/data-testid="wxPhrase"[^>]*>([^<]+)</i);
        const dayNightMatch = html.match(/"dayOrNight"\s*:\s*"([DN])"/i);
        const sunriseMatch =
            html.match(/"sunriseTimeLocal"\s*:\s*\["[^"]*T(\d{2}:\d{2})/i) ||
            html.match(/sunrise[^0-9]*(\d{1,2}:\d{2})/i);
        const sunsetMatch =
            html.match(/"sunsetTimeLocal"\s*:\s*\["[^"]*T(\d{2}:\d{2})/i) ||
            html.match(/sunset[^0-9]*(\d{1,2}:\d{2})/i);

        // 2. Embedded JSON state ichidan 10 kunlik prognoz
        const dailyForecasts = [];
        const dayPartRegex =
            /"dayOfWeek"\s*:\s*\["([^"]+)"[\s\S]*?"temperatureMax"\s*:\s*\[([^\]]+)\][\s\S]*?"temperatureMin"\s*:\s*\[([^\]]+)\][\s\S]*?"precipChance"\s*:\s*\[([^\]]+)\][\s\S]*?"wxPhraseLong"\s*:\s*\[([^\]]+)\]/i;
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
                const pDay = Number(precipArr[i * 2] ?? precipArr[i] ?? 0);
                const pNight = Number(precipArr[i * 2 + 1] ?? 0);
                const precipProb = Math.max(isNaN(pDay) ? 0 : pDay, isNaN(pNight) ? 0 : pNight);

                const rawMax = tMaxArr[i];
                const rawMin = tMinArr[i];
                let tMax = (rawMax !== null && rawMax !== undefined) ? Number(rawMax) : Number(rawMin ?? 0);
                let tMin = (rawMin !== null && rawMin !== undefined) ? Number(rawMin) : tMax;

                if (unit === "imperial") {
                    tMax = fToC(tMax);
                    tMin = fToC(tMin);
                }

                const phrase = decodeHtml(String(phraseArr[i * 2] || phraseArr[i * 2 + 1] || phraseArr[i] || "Qisman bulutli"));

                dailyForecasts.push({
                    tMax: Math.round(tMax),
                    tMin: Math.round(tMin),
                    precipProb,
                    condText: phrase
                });
            }
        }

        // 3. Zaxira: HTML kartochkalardan ajratish
        if (dailyForecasts.length === 0) {
            const detailsBlocks = html.match(/<details[^>]*data-testid="ExpandedDetailsCard"[\s\S]*?<\/details>/gi) || [];
            for (let i = 0; i < Math.min(10, detailsBlocks.length); i++) {
                const blk = detailsBlocks[i];
                const temps = [...blk.matchAll(/data-testid="TemperatureValue"[^>]*>((?:&minus;|[+\-\u2212])?\d+)/gi)]
                    .map((m) => parseSignedInt(m[1]))
                    .filter((v) => v !== null);
                const precipM = blk.match(/data-testid="PercentageValue"[^>]*>(\d+)%/i);
                const phraseM = blk.match(/data-testid="wxPhrase"[^>]*>([^<]+)</i) || blk.match(/title="([^"]+)"/i);

                if (temps.length > 0) {
                    let tMax = Math.max(...temps);
                    let tMin = Math.min(...temps);
                    if (unit === "imperial") {
                        tMax = fToC(tMax);
                        tMin = fToC(tMin);
                    }
                    dailyForecasts.push({
                        tMax,
                        tMin,
                        precipProb: precipM ? parseInt(precipM[1], 10) : 0,
                        condText: phraseM ? decodeHtml(phraseM[1].trim()) : "Qisman bulutli"
                    });
                }
            }
        }

        let currentTemp = curTempMatch ? parseSignedInt(curTempMatch[1]) : null;
        if (currentTemp !== null && unit === "imperial") {
            currentTemp = fToC(currentTemp);
        }

        if (dailyForecasts.length === 0 && currentTemp === null) return null;

        return {
            source: "Weather.com (uz-UZ)",
            unitDetected: unit,
            currentTemp,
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

function reconcileWeatherComWithOpenMeteo(weatherCom, openMeteo) {
    if (!weatherCom || !openMeteo) {
        return { weatherCom, currentTempSource: weatherCom?.currentTemp !== null ? "weather.com" : "open-meteo" };
    }

    const omCurrent = Number(openMeteo?.current?.temperature_2m);
    const hasOmCurrent = Number.isFinite(omCurrent);
    const omMax0 = Number(openMeteo?.daily?.temperature_2m_max?.[0]);
    const hasOmMax0 = Number.isFinite(omMax0);

    let currentTempSource = "weather.com";

    // Agar Weather.com unit='unknown' bo'lib, daily prognoz °F da kelgan bo'lsa — hammasini °C ga o'girmiz
    if (
        weatherCom.unitDetected === "unknown" &&
        hasOmMax0 &&
        weatherCom.dailyForecasts.length > 0
    ) {
        const d0Max = weatherCom.dailyForecasts[0].tMax;
        if (Math.abs(d0Max - omMax0) > 10 && Math.abs(fToC(d0Max) - omMax0) <= 6) {
            weatherCom.dailyForecasts = weatherCom.dailyForecasts.map((d) => ({
                ...d,
                tMax: fToC(d.tMax),
                tMin: fToC(d.tMin)
            }));
            weatherCom.unitDetected = "imperial->celsius";
        }
    }

    // Joriy haroratni Open-Meteo bilan tekshiramiz (°F yoki boshqa noto'g'ri raqamni o'tkazmaymiz)
    if (hasOmCurrent) {
        if (weatherCom.currentTemp === null) {
            weatherCom.currentTemp = Math.round(omCurrent);
            currentTempSource = "open-meteo";
        } else if (Math.abs(weatherCom.currentTemp - omCurrent) > 8) {
            const converted = fToC(weatherCom.currentTemp);
            if (Math.abs(converted - omCurrent) <= 6) {
                weatherCom.currentTemp = converted;
                currentTempSource = "weather.com (F->C)";
            } else {
                weatherCom.currentTemp = Math.round(omCurrent);
                currentTempSource = "open-meteo-fallback";
            }
        }
    }

    return { weatherCom, currentTempSource };
}

export default async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=300");
    if (req.method === "OPTIONS") return res.status(200).end();

    const region = String(req.query.region || "Samarqand viloyati");
    const lat = parseCoord(req.query.lat, 39.6989, -90, 90);
    const lon = parseCoord(req.query.lon, 67.0933, -180, 180);

    const locId = WEATHER_COM_LOCATIONS[region] || WEATHER_COM_LOCATIONS["Samarqand viloyati"];
    const tendayUrl = `https://weather.com/uz-UZ/weather/tenday/l/${locId}`;
    const omUrl =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,is_day` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,relative_humidity_2m_mean,sunrise,sunset` +
        `&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm` +
        `&forecast_days=10&timezone=auto&models=best_match`;

    const [wcSettled, omSettled] = await Promise.allSettled([
        fetchWithTimeout(tendayUrl, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "uz-UZ,uz;q=0.9,ru;q=0.8,en;q=0.7"
            }
        }, 4500).then(async (r) => (r.ok ? parseWeatherComTenDayHtml(await r.text()) : null)),
        fetchWithTimeout(omUrl, {}, 5000).then(async (r) => (r.ok ? r.json() : null))
    ]);

    let weatherComData = wcSettled.status === "fulfilled" ? wcSettled.value : null;
    const openMeteoData = omSettled.status === "fulfilled" ? omSettled.value : null;

    if (wcSettled.status === "rejected") {
        console.warn("weather.com tenday fetch warning:", wcSettled.reason?.message || wcSettled.reason);
    }

    const reconciled = reconcileWeatherComWithOpenMeteo(weatherComData, openMeteoData);
    weatherComData = reconciled.weatherCom;

    return res.status(200).json({
        ok: true,
        tendayUrl,
        currentTempSource: reconciled.currentTempSource,
        weatherCom: weatherComData,
        openMeteo: openMeteoData
    });
}
