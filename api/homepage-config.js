// api/homepage-config.js
// Bogbon Agromarket — Ommaviy sayt uchun faqat PUBLISHED Home Page konfiguratsiyasi

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const anonKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "";
  return { url, anonKey };
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "OPTIONS") {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) {
    return res.status(500).json({
      ok: false,
      error: "Supabase ulanish sozlamalari topilmadi.",
    });
  }

  try {
    const headers = {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      "Content-Type": "application/json",
    };

    // Faqat environment = 'published' qatori o‘qiladi (RLS ham faqat shunga ruxsat beradi)
    const layoutRes = await fetch(
      `${url}/rest/v1/homepage_layouts?environment=eq.published&select=sections,theme_settings,version_number,published_at&limit=1`,
      { method: "GET", headers }
    );

    if (!layoutRes.ok) {
      throw new Error(`Konfiguratsiyani o‘qishda xatolik (${layoutRes.status})`);
    }

    const layoutRows = await layoutRes.json();
    const published = Array.isArray(layoutRows) && layoutRows[0] ? layoutRows[0] : null;

    if (!published) {
      return res.status(200).json({
        ok: true,
        fallback: true,
        data: null,
      });
    }

    // Faol mahsulotlar va kategoriyalar statistikasini ham qo‘shib yuboramiz
    let products = [];
    try {
      const prodRes = await fetch(
        `${url}/rest/v1/products?is_active=neq.false&select=id,name,sku,category,price,unit,image_url,stock_quantity,description&order=created_at.desc&limit=120`,
        { method: "GET", headers }
      );
      if (prodRes.ok) {
        const rows = await prodRes.json();
        products = Array.isArray(rows) ? rows : [];
      }
    } catch (_) {}

    const categoryCounts = {};
    for (const p of products) {
      const cat = String(p.category || "Boshqa").trim();
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    // Vercel Edge CDN keshi: 30 soniya tezkor kesh, 120 soniya fonda yangilanish
    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");

    return res.status(200).json({
      ok: true,
      data: {
        sections: Array.isArray(published.sections) ? published.sections : [],
        theme_settings: published.theme_settings || {},
        version_number: published.version_number || 1,
        published_at: published.published_at || null,
        catalog: {
          products,
          categoryCounts,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message || "Ommaviy konfiguratsiyani yuklashda xatolik.",
    });
  }
}
