export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');

    const RSS_FEEDS = [
        { source: "Agro.uz", url: "https://www.agro.uz/uz/rss/" },
        { source: "Kun.uz", url: "https://kun.uz/uz/news/rss" },
        { source: "Gazeta.uz", url: "https://www.gazeta.uz/uz/rss/" }
    ];

    const AGRO_KEYWORDS = [
        "qishloq xo", "fermer", "dehqon", "hosil", "bug‘doy", "bug'doy",
        "paxta", "o‘g‘it", "o'g'it", "sug‘orish", "sug'orish", "tomchilatib",
        "urug‘", "urug'", "bog‘", "bog'", "issiqxona", "agrar", "agro",
        "chorva", "g‘alla", "g'alla", "meva", "sabzavot", "suv xo"
    ];

    const FALLBACK_NEWS = [
        {
            id: "fb-1",
            title: "Tomchilatib va yomg‘irlatib sug‘orish tizimlarini joriy etgan fermerlarga subsidiyalar ajratish tartibi yangilandi",
            summary: "Suv tejovchi texnologiyalarni joriy qilgan qishloq xo‘jaligi ishlab chiqaruvchilariga har bir gektar uchun bazaviy hisoblash miqdorida subsidiya va imtiyozli kreditlar taqdim etilmoqda.",
            source: "Bog‘bon Agro-Tahlil",
            date: new Date().toISOString(),
            url: "https://www.agro.uz",
            image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80"
        },
        {
            id: "fb-2",
            title: "Kuzgi boshoqli don ekinlarini mineral o‘g‘itlar bilan oziqlantirish va begona o‘tlarga qarshi kurashish tavsiyalari",
            summary: "Elita navli bug‘doy maydonlarida yuqori hosil olish uchun azot-fosfor balansini saqlash hamda selektiv gerbitsidlarni o‘z vaqtida qo‘llash bo‘yicha agrotexnik ko‘rsatmalar.",
            source: "Bog‘bon Agronom",
            date: new Date(Date.now() - 86400000).toISOString(),
            url: "https://www.agro.uz",
            image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80"
        },
        {
            id: "fb-3",
            title: "Issiqxona va intensiv bog‘larda tuproq unumdorligini oshirishda xelat mikroo‘g‘itlar va aminokislotalarning o‘rni",
            summary: "Stress omillariga chidamlilikni oshirish va meva sifatini yaxshilash uchun bargdan oziqlantirish dasturlari samadorligi tahlil qilindi.",
            source: "Agro-Ilm",
            date: new Date(Date.now() - 172800000).toISOString(),
            url: "https://www.agro.uz",
            image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80"
        }
    ];

    function parseRssItems(xml, sourceName) {
        const items = [];
        const itemBlocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
        for (const block of itemBlocks) {
            const titleMatch = block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/i);
            const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
            const descMatch = block.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>|<description>([\s\S]*?)<\/description>/i);
            const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
            const imgMatch = block.match(/url=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i);

            const title = (titleMatch?.[1] || titleMatch?.[2] || '').replace(/<[^>]+>/g, '').trim();
            const summary = (descMatch?.[1] || descMatch?.[2] || '').replace(/<[^>]+>/g, '').trim().slice(0, 220);
            const url = (linkMatch?.[1] || '').trim();
            const pubDate = dateMatch?.[1] ? new Date(dateMatch[1]).toISOString() : new Date().toISOString();

            if (!title) continue;

            const fullText = `${title} ${summary}`.toLowerCase();
            const isAgro = sourceName === "Agro.uz" || AGRO_KEYWORDS.some(k => fullText.includes(k));
            if (isAgro) {
                items.push({
                    id: Buffer.from(url || title).toString('base64').slice(0, 16),
                    title,
                    summary: summary || title,
                    source: sourceName,
                    date: pubDate,
                    url: url || "https://www.agro.uz",
                    image: imgMatch?.[1] || "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80"
                });
            }
        }
        return items;
    }

    try {
        const collected = [];
        await Promise.allSettled(
            RSS_FEEDS.map(async (feed) => {
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 5000);
                try {
                    const resp = await fetch(feed.url, {
                        signal: controller.signal,
                        headers: { 'User-Agent': 'BogbonAgromarketBot/1.0' }
                    });
                    if (resp.ok) {
                        const xml = await resp.text();
                        collected.push(...parseRssItems(xml, feed.source));
                    }
                } finally {
                    clearTimeout(timer);
                }
            })
        );

        // Dublikatlarni tozalash va sanasi bo'yicha saralash
        const unique = [];
        const seen = new Set();
        for (const item of collected.sort((a, b) => new Date(b.date) - new Date(a.date))) {
            const key = item.title.toLowerCase().slice(0, 45);
            if (!seen.has(key)) {
                seen.add(key);
                unique.push(item);
            }
        }

        const finalNews = unique.length >= 3 ? unique.slice(0, 9) : [...unique, ...FALLBACK_NEWS].slice(0, 6);
        return res.status(200).json({ updatedAt: new Date().toISOString(), items: finalNews });
    } catch (err) {
        return res.status(200).json({ updatedAt: new Date().toISOString(), items: FALLBACK_NEWS });
    }
}
