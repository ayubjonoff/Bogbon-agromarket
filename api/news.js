export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const UZ_FEEDS = [
        {
            name: 'Kun.uz • Qishloq xo‘jaligi',
            url: 'https://kun.uz/news/rss',
            img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Gazeta.uz • Agrosanoat',
            url: 'https://www.gazeta.uz/oz/rss/',
            img: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Daryo.uz • Fermer va Dehqon',
            url: 'https://daryo.uz/feed/',
            img: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80'
        }
    ];

    // Qat'iy qishloq xo'jaligi filtri (begona yangiliklarni o'tkazmaydi)
    const STRICT_AGRO_REGEX = /(fermer|dehqon|qishloq\s*xo['‘’]jalig|agrosanoat|agroklaster|bug['‘’]doy|g['‘’]alla|paxta|sholi|sug['‘’]orish|tomchilatib|yomg['‘’]irlatib|mineral\s*o['‘’]g['‘’]it|selitra|ammofos|karbamid|urug['‘’]chilik|elita\s*urug['‘’]|issiqxona|bog['‘’]dorchilik|uzumchilik|meva-sabzavot|poliz|chorvachilik|pillachilik|hosildorlik|yer\s*melioratsiya|lazerli\s*tekislash|agrosug['‘’]urta)/i;

    const cleanText = (str = '') =>
        String(str)
            .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&nbsp;/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

    const extractTag = (xml, tag) => {
        const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
        return m ? cleanText(m[1]) : '';
    };

    const extractImage = (xml, fallback) => {
        const m1 = xml.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
        if (m1 && m1[1] && m1[1].startsWith('http')) return m1[1];
        const m2 = xml.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m2 && m2[1] && m2[1].startsWith('http')) return m2[1];
        return fallback;
    };

    async function fetchUzAgroFeed(feed) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6500);
        try {
            const response = await fetch(feed.url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; BogbonAgroUzBot/4.0)',
                    'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                }
            });
            clearTimeout(timeout);
            if (!response.ok) return [];

            const xml = await response.text();
            const rawItems = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

            return rawItems
                .slice(0, 60)
                .map((block, index) => {
                    const title = extractTag(block, 'title');
                    const link = extractTag(block, 'link');
                    const pubDate = extractTag(block, 'pubDate');
                    const desc = extractTag(block, 'description') || title;
                    const d = pubDate ? new Date(pubDate) : new Date();
                    const ts = isNaN(d.getTime()) ? Date.now() - index * 60000 : d.getTime();

                    return {
                        id: `uz_rss_${ts}_${index}_${Math.random().toString(36).slice(2, 6)}`,
                        source: feed.name,
                        region: 'uz',
                        title,
                        summary: desc.slice(0, 230) + (desc.length > 230 ? '...' : ''),
                        fullText: desc,
                        link,
                        image: extractImage(block, feed.img),
                        publishedAt: new Date(ts).toISOString(),
                        timestamp: ts
                    };
                })
                .filter(item => item.title && item.link && STRICT_AGRO_REGEX.test(`${item.title} ${item.summary}`));
        } catch {
            clearTimeout(timeout);
            return [];
        }
    }

    try {
        const results = await Promise.all(UZ_FEEDS.map(fetchUzAgroFeed));
        const seen = new Set();
        const items = results
            .flat()
            .filter(item => {
                const key = item.title.toLowerCase().slice(0, 55);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 20);

        return res.status(200).json({
            ok: true,
            updatedAt: new Date().toISOString(),
            count: items.length,
            items
        });
    } catch (error) {
        return res.status(200).json({
            ok: false,
            error: String(error && error.message ? error.message : error),
            items: []
        });
    }
}
