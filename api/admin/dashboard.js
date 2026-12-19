// api/admin/dashboard.js
// Vercel Serverless Function – Bogbon Admin Dashboard va modullar routeri
import { handleHomepageBuilder } from "../../lib/homepage-builder.handler.js";
import ordersHandler from "./_orders.js";
import customersHandler from "./_customers.js";
import analyticsHandler from "./_analytics.js";
import { handleMyOrders } from "../../lib/orders/my-orders.js";
import {
  handleAdminNotifications,
  handleAccountNotifications,
} from "../../lib/notifications.js";

const ADMIN_NOTIF_ACTIONS = [
  "list_notifications",
  "create_notification",
  "delete_notification",
];

export default async function handler(req, res) {
  let parsedBody = req.body;
  if (typeof parsedBody === "string") {
    try {
      parsedBody = JSON.parse(parsedBody);
      req.body = parsedBody;
    } catch (_) {
      parsedBody = {};
    }
  }
  const bodyObj = typeof parsedBody === "object" && parsedBody !== null ? parsedBody : {};
  const resource = req.query?.resource || bodyObj.resource || null;
  const notifAction = bodyObj.action || req.query?.action || null;
  const isAdminNotifRequest = ADMIN_NOTIF_ACTIONS.includes(notifAction);

  // Foydalanuvchi kabineti bildirishnomalari (o'z tokenini lib ichida tekshiradi)
  if (req.query?.route === "account_notifications") {
    return handleAccountNotifications(req, res);
  }

  if (req.method === "GET" && req.query?.scope === "my") {
    return handleMyOrders(req, res);
  }
  if (req.method === "POST" && bodyObj.action === "notify_telegram") {
    return ordersHandler(req, res);
  }
  // Ommaviy sayt (index.html) uchun faqat tasdiqlangan published konfiguratsiya
  if (resource === "homepage_config") {
    return handleHomepageBuilder(req, res);
  }

  if (resource === "orders") {
    return ordersHandler(req, res);
  }
  if (resource === "customers") {
    return customersHandler(req, res);
  }
  if (resource === "analytics") {
    return analyticsHandler(req, res);
  }

  if (req.method !== "GET" && resource !== "homepage_builder" && !isAdminNotifRequest) {
    return res.status(405).json({ error: "Faqat GET so‘roviga ruxsat etiladi." });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({
      error: "Serverda Supabase muhit o‘zgaruvchilari sozlanmagan.",
      code: "SUPABASE_ENV_MISSING",
    });
  }

  // 1. Server tomonda Bearer token va administrator huquqini tekshirish
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return res.status(401).json({
      error: "Administrator sessiyasi topilmadi. Tizimga kiring.",
      code: "AUTH_REQUIRED",
    });
  }

  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
  };

  try {
    // Foydalanuvchini Supabase Auth orqali tasdiqlash
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!userRes.ok) {
      return res.status(401).json({
        error: "Sessiya muddati tugagan yoki token yaroqsiz.",
        code: "INVALID_TOKEN",
      });
    }

    const authUser = await userRes.json();

    // admin_users jadvalidan faol administrator ekanligini tekshirish
    const adminCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(
        authUser.id
      )}&is_active=eq.true&select=id,role,full_name`,
      { headers }
    );

    if (!adminCheckRes.ok) {
      return res.status(403).json({
        error: "admin_users jadvali topilmadi yoki ruxsat tekshiruvi amalga oshmadi.",
        code: "ADMIN_TABLE_UNAVAILABLE",
      });
    }

    const adminRows = await adminCheckRes.json();
    if (!Array.isArray(adminRows) || adminRows.length === 0) {
      return res.status(403).json({
        error: "Sizda administrator paneliga kirish huquqi yo‘q.",
        code: "FORBIDDEN",
      });
    }

    req.isAdminVerified = true;
    req.adminUser = {
      ...adminRows[0],
      user_id: authUser.id,
      email: authUser.email || "",
    };

    // Tasdiqlangan administratorni bildirishnomalar moduliga o'tkazish
    if (isAdminNotifRequest) {
      return handleAdminNotifications(req, res);
    }

    // Tasdiqlangan administratorni Home Page Builder moduliga o‘tkazish
    if (resource === "homepage_builder") {
      return handleHomepageBuilder(req, res);
    }

    // 2. Sana oralig'i parametrlarini olish
    const { startDate, endDate } = req.query || {};
    const dateFilterQuery =
      startDate && endDate
        ? `&created_at=gte.${encodeURIComponent(startDate)}T00:00:00Z&created_at=lte.${encodeURIComponent(
            endDate
          )}T23:59:59Z`
        : "";

    // 3. Mavjud jadvallarni xavfsiz tekshirish (jadval yo'q bo'lsa xatoni ushlab qolish)
    async function safeQuery(path) {
      const r = await fetch(`${supabaseUrl}/rest/v1/${path}`, { headers });
      if (!r.ok) {
        return { exists: false, data: [] };
      }
      const data = await r.json();
      return { exists: true, data: Array.isArray(data) ? data : [] };
    }

    const [productsRes, ordersRes, messagesRes, customersRes, profilesRes] = await Promise.all([
      safeQuery("products?select=*"),
      safeQuery(`orders?select=*${dateFilterQuery}&order=created_at.desc&limit=50`),
      safeQuery("contact_messages?select=*&order=created_at.desc&limit=8"),
      safeQuery("customers?select=id,created_at"),
      safeQuery("profiles?select=id,created_at"),
    ]);

    // Mahsulotlar va ombor ustunlari tahlili
    const activeProducts = productsRes.exists
      ? productsRes.data.filter((p) => p.in_stock !== false && p.is_active !== false)
      : [];

    const hasNumericStock =
      productsRes.exists &&
      productsRes.data.some(
        (p) => typeof p.stock_quantity === "number" && typeof p.min_stock === "number"
      );

    const lowStockItems = hasNumericStock
      ? productsRes.data.filter((p) => p.stock_quantity <= p.min_stock)
      : [];

    // Buyurtmalar va savdo hisobi (faqat orders jadvali mavjud bo'lsa)
    let totalSales = null;
    let ordersCount = null;
    if (ordersRes.exists) {
      ordersCount = ordersRes.data.length;
      totalSales = ordersRes.data
        .filter((o) => o.status !== "Bekor qilingan" && o.status !== "cancelled")
        .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);
    }

    const customerSource = customersRes.exists ? customersRes : profilesRes;

    return res.status(200).json({
      admin: adminRows[0],
      range: { startDate: startDate || null, endDate: endDate || null },
      kpis: {
        totalSales: {
          connected: ordersRes.exists,
          value: totalSales,
          comparison: null,
        },
        ordersCount: {
          connected: ordersRes.exists,
          value: ordersCount,
          comparison: null,
        },
        activeProducts: {
          connected: productsRes.exists,
          value: productsRes.exists ? activeProducts.length : null,
          totalCount: productsRes.exists ? productsRes.data.length : null,
          comparison: null,
        },
        customersCount: {
          connected: customerSource.exists,
          value: customerSource.exists ? customerSource.data.length : null,
          comparison: null,
        },
      },
      salesSeries: {
        connected: ordersRes.exists,
        orders: ordersRes.exists ? ordersRes.data : [],
      },
      recentOrders: {
        connected: ordersRes.exists,
        items: ordersRes.exists ? ordersRes.data : [],
      },
      inventory: {
        productsConnected: productsRes.exists,
        hasNumericStock,
        lowStockItems,
      },
      inquiries: {
        connected: messagesRes.exists,
        items: messagesRes.exists ? messagesRes.data : [],
      },
      alerts: [
        ...(!ordersRes.exists
          ? [
              {
                level: "warning",
                title: "Buyurtmalar bazasi (orders) ulanmagan",
                message:
                  "Savdo summasi, buyurtmalar grafigi va jadvali uchun Supabase'da orders jadvali yaratilishi kerak.",
              },
            ]
          : []),
        ...(!hasNumericStock
          ? [
              {
                level: "info",
                title: "Sonli ombor hisobi mavjud emas",
                message:
                  "products jadvalida faqat in_stock holati mavjud. Minimal zaxira nazorati uchun stock_quantity va min_stock ustunlari talab etiladi.",
              },
            ]
          : []),
      ],
    });
  } catch (err) {
    return res.status(500).json({
      error: "Dashboard ma'lumotlarini yuklashda server xatoligi yuz berdi.",
      code: "SERVER_ERROR",
    });
  }
}
