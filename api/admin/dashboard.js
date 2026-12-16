// api/admin/dashboard.js
import { verifyAdminRequest } from "./_auth.js";
import analyticsHandler from "./_analytics.js";

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const CANCELLED = new Set(["cancelled", "canceled", "bekor qilingan", "bekor qilindi"]);

function toTashkentDate(iso) {
  const ms = iso ? Date.parse(String(iso)) : Date.now();
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + TASHKENT_OFFSET_MS).toISOString().slice(0, 10);
}

async function fetchTable(supabaseUrl, headers, query) {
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
  const resource = String(
    (req.query && req.query.resource) || (req.body && req.body.resource) || ""
  ).trim();

  if (resource === "analytics") {
    return analyticsHandler(req, res);
  }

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
    const [ordersRes, productsRes, customersRes] = await Promise.all([
      fetchTable(supabaseUrl, headers, "orders?select=*&order=created_at.desc&limit=1000"),
      fetchTable(supabaseUrl, headers, "products?select=*&limit=1000"),
      fetchTable(supabaseUrl, headers, "customers?select=*&limit=1000"),
    ]);

    const orders = ordersRes.rows;
    const products = productsRes.rows;
    const customers = customersRes.rows;

    const validOrders = orders.filter(
      (o) => !CANCELLED.has(String(o.status || "").trim().toLowerCase())
    );

    const totalRevenue = validOrders.reduce(
      (sum, o) => sum + (Number(o.total_amount) || 0),
      0
    );

    const activeProducts = products.filter(
      (p) => p.in_stock !== false && String(p.status || "active") !== "archived"
    ).length;

    const dayMap = new Map();
    for (const o of validOrders) {
      const d = toTashkentDate(o.created_at);
      if (!d) continue;
      const prev = dayMap.get(d) || { date: d, revenue: 0, orders: 0 };
      prev.revenue += Number(o.total_amount) || 0;
      prev.orders += 1;
      dayMap.set(d, prev);
    }

    const series = Array.from(dayMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    return res.status(200).json({
      ok: true,
      data: {
        tables: {
          orders: ordersRes.ok,
          products: productsRes.ok,
          customers: customersRes.ok,
          profiles: customersRes.ok,
        },
        kpis: {
          totalRevenue: Math.round(totalRevenue),
          ordersCount: validOrders.length,
          activeProducts,
          customersCount: customers.length,
        },
        summary: {
          totalRevenue: Math.round(totalRevenue),
          ordersCount: validOrders.length,
          activeProducts,
          customersCount: customers.length,
        },
        series,
        recentOrders: orders.slice(0, 8),
        lowStockProducts: products
          .filter((p) => Number(p.stock_quantity || 0) <= Number(p.min_stock || 5))
          .slice(0, 8),
      },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "Dashboard ma'lumotlarini olishda xatolik."),
    });
  }
}
