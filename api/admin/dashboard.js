// api/admin/dashboard.js
import { verifyAdminRequest } from "./_auth.js";

async function safeSelect(supabaseUrl, headers, query) {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/${query}`, { headers });
    if (!res.ok) return { ok: false, rows: [], error: `HTTP ${res.status}` };
    const rows = await res.json();
    return { ok: true, rows: Array.isArray(rows) ? rows : [] };
  } catch (err) {
    return { ok: false, rows: [], error: String(err?.message || "Fetch error") };
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Ruxsat etilmagan metod." });
  }

  const auth = await verifyAdminRequest(req, { requireWrite: false });
  if (!auth.ok) {
    return res.status(auth.status || 401).json({
      ok: false,
      code: auth.code || "AUTH_REQUIRED",
      error: auth.error || "Administrator sessiyasi topilmadi.",
    });
  }

  const { supabaseUrl, headers } = auth;

  try {
    const [ordersRes, productsRes, profilesRes] = await Promise.all([
      safeSelect(supabaseUrl, headers, "orders?select=*&limit=1000"),
      safeSelect(supabaseUrl, headers, "products?select=*&limit=1000"),
      safeSelect(supabaseUrl, headers, "profiles?select=*&limit=1000"),
    ]);

    const orders = ordersRes.rows;
    const products = productsRes.rows;
    const profiles = profilesRes.rows;

    const totalRevenue = orders.reduce((sum, o) => {
      const st = String(o.status || "").toLowerCase();
      if (st === "cancelled" || st === "bekor qilingan") return sum;
      const amt = Number(o.total_amount ?? o.total_price ?? o.total ?? 0);
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0);

    const activeProducts = products.filter((p) => {
      if (p.is_active === false) return false;
      if (p.in_stock === false) return false;
      return true;
    }).length;

    const statusNotes = [];
    if (!ordersRes.ok) statusNotes.push("orders jadvali kutilmoqda");
    if (!productsRes.ok) statusNotes.push("products jadvali kutilmoqda");
    if (!profilesRes.ok) statusNotes.push("profiles jadvali kutilmoqda");

    return res.status(200).json({
      ok: true,
      data: {
        connectionStatus: statusNotes.length ? statusNotes.join(" • ") : "Baza ulangan",
        kpis: {
          totalRevenue,
          ordersCount: orders.length,
          activeProducts,
          customersCount: profiles.length,
        },
        orders,
        products,
        profiles,
      },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "Dashboard ma'lumotlarini olishda xatolik."),
    });
  }
}
