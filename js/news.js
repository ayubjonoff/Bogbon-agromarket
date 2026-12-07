export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const FEEDS = [
        {
            name: 'FAO (UN Agriculture)',
            region: 'global',
            url: 'https://www.fao.org/feeds/fao-newsroom-rss/en/',
            fallbackImg: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'World Grain Market',
            region: 'global',
            url: 'https://www.world-grain.com/rss/topic/298-articles',
            fallbackImg: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Agriculture.com',
            region: 'global',
            url: 'https://www.agriculture.com/feed',
            fallbackImg: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'AgFunderNews (AgTech)',
            region: 'global',
            url: 'https://agfundernews.com/feed',
            fallbackImg: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Global Farming (Guardian)',
            region: 'global',
            url: 'https://www.theguardian.com/environment/farming/rss',
            fallbackImg: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Google News • World Agri',
            region: 'global',
            url: 'https://news.google.com/rss/search?q=agriculture+OR+fertilizer+OR+wheat+harvest+OR+irrigation&hl=en-US&gl=US&ceid=US:en',
            fallbackImg: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'O‘zbekiston Agro-Xabarlar',
            region: 'uz',
            url: 'https://news.google.com/rss/search?q=qishloq+xojaligi+OR+fermer+OR+bugdoy+OR+sugorish+OR+ogit&hl=uz&gl=UZ&ceid=UZ:uz',
            fallbackImg: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Агроновости СНГ и Мира',
            region: 'ru',
            url: 'https://news.google.com/rss/search?q=сельское+хозяйство+OR+удобрения+OR+урожай+пшеницы+OR+орошение&hl=ru&gl=RU&ceid=RU:ru',
            fallbackImg: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80'
        }
    ];

    const decodeEntities = (str = '') =>
        str
            .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&nbsp;/g, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

    const extractTag = (block, tag) => {
        const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
        return m ? decodeEntities(m[1]) : '';
    };

    const extractImage = (block, fallback) => {
        const media = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
        if (media && media[1] && media[1].startsWith('http')) return media[1];
        const img = block.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (img && img[1] && img[1].startsWith('http')) return img[1];
        return fallback;
    };

    async function fetchFeed(feed) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5500);
        try {
            const sep = feed.url.includes('?') ? '&' : '?';
            const resp = await fetch(`${feed.url}${sep}_cb=${Date.now()}`, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; BogbonAgroBot/2.0; +https://bogbon3.vercel.app)',
                    'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                }
            });
            clearTimeout(timer);
            if (!resp.ok) return [];
            const xml = await resp.text();
            const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

            return items.slice(0, 6).map((itemXml, idx) => {
                const title = extractTag(itemXml, 'title');
                const link = extractTag(itemXml, 'link');
                const pubDateRaw = extractTag(itemXml, 'pubDate');
                const desc = extractTag(itemXml, 'description') || extractTag(itemXml, 'content:encoded');
                const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
                const timestamp = isNaN(parsedDate.getTime()) ? Date.now() - idx * 60000 : parsedDate.getTime();

                return {
                    id: `${feed.region}_${timestamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
                    source: feed.name,
                    region: feed.region,
                    title,
                    summary: desc.slice(0, 260) + (desc.length > 260 ? '...' : ''),
                    fullText: desc || title,
                    link,
                    image: extractImage(itemXml, feed.fallbackImg),
                    publishedAt: new Date(timestamp).toISOString(),
                    timestamp
                };
            }).filter(x => x.title && x.link);
        } catch {
            clearTimeout(timer);
            return [];
        }
    }

    try {
        const results = await Promise.all(FEEDS.map(fetchFeed));
        const seen = new Set();
        const merged = results
            .flat()
            .filter(item => {
                const key = item.title.toLowerCase().slice(0, 55);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 24);

        return res.status(200).json({
            ok: true,
            updatedAt: new Date().toISOString(),
            count: merged.length,
            items: merged
        });
    } catch (err) {
        return res.status(500).json({
            ok: false,
            error: err.message || 'RSS fetch failed',
            items: []
        });
    }
}
