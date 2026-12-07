module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    if (req.method === 'OPTIONS') return res.status(200).end();

    const FEEDS = [
        {
            name: 'Google News • World Agriculture',
            region: 'global',
            url: 'https://news.google.com/rss/search?q=agriculture+farming+crops+harvest&hl=en-US&gl=US&ceid=US:en',
            fallbackImg: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'AgFunderNews (Global AgTech)',
            region: 'global',
            url: 'https://agfundernews.com/feed',
            fallbackImg: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'The Guardian • Farming',
            region: 'global',
            url: 'https://www.theguardian.com/environment/farming/rss',
            fallbackImg: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Google News • O‘zbekiston Agro',
            region: 'uz',
            url: 'https://news.google.com/rss/search?q=qishloq+xojaligi+fermer+bugdoy+sugorish&hl=uz&gl=UZ&ceid=UZ:uz',
            fallbackImg: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80'
        },
        {
            name: 'Google News • Агроновости',
            region: 'ru',
            url: 'https://news.google.com/rss/search?q=сельское+хозяйство+урожай+удобрения&hl=ru&gl=RU&ceid=RU:ru',
            fallbackImg: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=80'
        }
    ];

    const clean = (str = '') =>
        str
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

    const getTag = (xml, tag) => {
        const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
        return m ? clean(m[1]) : '';
    };

    const getImg = (xml, fallback) => {
        const m = xml.match(/<(?:media:content|media:thumbnail|enclosure)[^>]+url=["']([^"']+)["']/i);
        if (m && m[1] && m[1].startsWith('http')) return m[1];
        const img = xml.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (img && img[1] && img[1].startsWith('http')) return img[1];
        return fallback;
    };

    async function loadOneFeed(feed) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        try {
            const resp = await fetch(feed.url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
                    'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                }
            });
            clearTimeout(timer);
            if (!resp.ok) return [];
            const xml = await resp.text();
            const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

            return blocks.slice(0, 7).map((b, i) => {
                const title = getTag(b, 'title');
                const link = getTag(b, 'link');
                const pubDate = getTag(b, 'pubDate');
                const desc = getTag(b, 'description') || title;
                const d = pubDate ? new Date(pubDate) : new Date();
                const ts = isNaN(d.getTime()) ? Date.now() - i * 60000 : d.getTime();

                return {
                    id: `${feed.region}_${ts}_${i}`,
                    source: feed.name,
                    region: feed.region,
                    title,
                    summary: desc.slice(0, 240) + (desc.length > 240 ? '...' : ''),
                    fullText: desc,
                    link,
                    image: getImg(b, feed.fallbackImg),
                    publishedAt: new Date(ts).toISOString(),
                    timestamp: ts
                };
            }).filter(x => x.title && x.link);
        } catch {
            clearTimeout(timer);
            return [];
        }
    }

    const all = (await Promise.all(FEEDS.map(loadOneFeed))).flat();
    const seen = new Set();
    const items = all
        .filter(x => {
            const k = x.title.toLowerCase().slice(0, 50);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
        })
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 25);

    return res.status(200).json({ ok: items.length > 0, count: items.length, items });
};
