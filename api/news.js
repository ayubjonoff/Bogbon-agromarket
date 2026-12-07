export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const FEEDS = [
        // JAHON QISHLOQ XO'JALIGI
        {
            name: 'The Guardian • Farming',
            region: 'global',
            url: 'https://www.theguardian.com/environment/farming/rss',
            img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
            filterUz: false
        },
        {
            name: 'AgFunderNews (Global AgTech)',
            region: 'global',
            url: 'https://agfundernews.com/feed',
            img: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80',
            filterUz: false
        },
        {
            name: 'Modern Farmer',
            region: 'global',
            url: 'https://modernfarmer.com/feed/',
            img: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
            filterUz: false
        },
        {
            name: 'Civil Eats • Food & Farming',
            region: 'global',
            url: 'https://civileats.com/feed/',
            img: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
            filterUz: false
        },

        // O'ZBEKISTON QISHLOQ XO'JALIGI (Jonli mahalliy RSS + agro filtr)
        {
            name: 'Kun.uz • Qishloq xo‘jaligi',
            region: 'uz',
            url: 'https://kun.uz/news/rss',
            img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80',
            filterUz: true
        },
        {
            name: 'Gazeta.uz • Agro & Ekologiya',
            region: 'uz',
            url: 'https://www.gazeta.uz/oz/rss/',
            img: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80',
            filterUz: true
        },
        {
            name: 'Daryo.uz • Agrosanoat',
            region: 'uz',
            url: 'https://daryo.uz/feed/',
            img: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
            filterUz: true
        },

        // MINTAQAVIY (RU)
        {
            name: 'Agroinvestor.ru',
            region: 'ru',
            url: 'https://www.agroinvestor.ru/rss/',
            img: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80',
            filterUz: false
        },
        {
            name: 'Gazeta.uz (RU) • Сельское хозяйство',
            region: 'ru',
            url: 'https://www.gazeta.uz/ru/rss/',
            img: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
            filterUz: true
        }
    ];

    const AGRO_KEYWORDS = /(qishloq|fermer|dehqon|hosil|bug['‘’]doy|g['‘’]alla|paxta|sug['‘’]orish|tomchilatib|o['‘’]g['‘’]it|urug['‘’]|bog['‘’]|issiqxona|chorva|tuproq|suv|agro|meva|sabzavot|сельск|фермер|урожай|пшениц|хлопок|орошен|удобрен|семен|почв|агро|сад|теплиц)/i;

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
        const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
        const m = xml.match(re);
        return m ? cleanText(m[1]) : '';
    };

    const extractImage = (xml, fallback) => {
        const m1 = xml.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
        if (m1 && m1[1] && m1[1].startsWith('http')) return m1[1];
        const m2 = xml.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m2 && m2[1] && m2[1].startsWith('http')) return m2[1];
        return fallback;
    };

    async function fetchFeed(feed) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6500);
        try {
            const response = await fetch(feed.url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; BogbonAgroNews/3.0)',
                    'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                }
            });
            clearTimeout(timeout);
            if (!response.ok) return [];

            const xml = await response.text();
            const rawItems = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

            const parsed = rawItems.slice(0, 35).map((block, index) => {
                const title = getSafeTitle(block);
                const link = extractTag(block, 'link');
                const pubDate = extractTag(block, 'pubDate');
                const desc = extractTag(block, 'description') || title;
                const d = pubDate ? new Date(pubDate) : new Date();
                const ts = isNaN(d.getTime()) ? Date.now() - index * 60000 : d.getTime();

                return {
                    id: `${feed.region}_${ts}_${index}_${Math.random().toString(36).slice(2, 6)}`,
                    source: feed.name,
                    region: feed.region,
                    title,
                    summary: desc.slice(0, 230) + (desc.length > 230 ? '...' : ''),
                    fullText: desc,
                    link,
                    image: extractImage(block, feed.img),
                    publishedAt: new Date(ts).toISOString(),
                    timestamp: ts
                };
            }).filter(item => item.title && item.link);

            if (feed.filterUz) {
                const agroOnly = parsed.filter(it => AGRO_KEYWORDS.test(`${it.title} ${it.summary}`));
                return (agroOnly.length > 0 ? agroOnly : parsed).slice(0, 5);
            }

            return parsed.slice(0, 6);
        } catch {
            clearTimeout(timeout);
            return [];
        }
    }

    function getSafeTitle(block) {
        return extractTag(block, 'title');
    }

    try {
        const results = await Promise.all(FEEDS.map(fetchFeed));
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
            .slice(0, 30);

        return res.status(200).json({
            ok: items.length > 0,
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
