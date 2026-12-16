// api/admin/_analytics.js
// Bogbon Admin — Tahlil va hisobotlar backend moduli (Asia/Tashkent UTC+5)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const ALLOWED_SECTIONS = new Set([
  "overview",
  "sales",
  "products",
  "customers",
  "inventory",
  "archive",
]);
const ALLOWED_PRESETS = new Set(["today", "7d", "30d", "90d", "year", "custom"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const CANCELLED_STATUSES = new Set([
  "cancelled",
  "canceled",
  "bekor qilingan",
  "bekor qilindi",
]);
const RETURNED_STATUSES = new Set([
  "returned",
  "refunded",
  "qaytarilgan",
  "qaytarildi",
]);
const DELIVERED_STATUSES = new Set([
  "delivered",
  "completed",
  "yetkazib berildi",
  "yakunlangan",
]);
const PAID_STATUSES = new Set([
  "paid",
  "to‘langan",
  "to'langan",
  "tolangan",
  "succeeded",
  "completed",
]);

function norm(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function toTashkentDateStr(input) {
  if (!input) return null;
  const ms = input instanceof Date ? input.getTime() : Date.parse(String(input));
  if (!Number.isFinite(ms)) return null;
  const shifted = new Date(ms + TASHKENT_OFFSET_MS);
  return shifted.toISOString().slice(0, 10);
}

function isValidCalendarDate(dateStr) {
  if (!DATE_RE.test(String(dateStr || ""))) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function addDaysToDateStr(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function diffDaysInclusive(fromStr, toStr) {
  const a = Date.parse(`${fromStr}T00:00:00Z`);
  const b = Date.parse(`${toStr}T00:00:00Z`);
  return Math.max(Math.round((b - a) / 86400000) + 1, 1);
}

function resolveDateRange(query = {}) {
  const todayStr = toTashkentDateStr(new Date());
  const preset = ALLOWED_PRESETS.has(String(query.preset || ""))
    ? String(query.preset)
    : "30d";

  let fromStr = "";
  let toStr = todayStr;

  if (preset === "custom") {
    const qFrom = String(query.dateFrom || "").trim();
    const qTo = String(query.dateTo || "").trim();
    if (!isValidCalendarDate(qFrom) || !isValidCalendarDate(qTo)) {
      return { ok: false, error: "Sana formati noto‘g‘ri (YYYY-MM-DD kutilmoqda)." };
    }
    if (qFrom > qTo) {
      return { ok: false, error: "Boshlanish sanasi tugash sanasidan katta bo‘lishi mumkin emas." };
    }
    fromStr = qFrom;
    toStr = qTo;
  } else if (preset === "today") {
    fromStr = todayStr;
    toStr = todayStr;
  } else if (preset === "7d") {
    fromStr = addDaysToDateStr(todayStr, -6);
  } else if (preset === "90d") {
    fromStr = addDaysToDateStr(todayStr, -89);
  } else if (preset === "year") {
    fromStr = `${todayStr.slice(0, 4)}-01-01`;
  } else {
    fromStr = addDaysToDateStr(todayStr, -29);
  }

  const days = diffDaysInclusive(fromStr, toStr);
  if (days > 730) {
    return { ok: false, error: "Bir vaqtda maksimal 2 yillik (730 kun) oraliqni tanlash mumkin." };
  }

  const prevToStr = addDaysToDateStr(fromStr, -1);
  const prevFromStr = addDaysToDateStr(fromStr, -days);

  return {
    ok: true,
    preset,
    fromStr,
    toStr,
    days,
    prevFromStr,
    prevToStr,
  };
}

function calcGrowth(currentVal, prevVal) {
  const cur = Number(currentVal || 0);
  const prev = Number(prevVal || 0);
  if (prev === 0) {
    if (cur === 0) return { percent: 0, direction: "flat", isNew: false };
    return { percent: null, direction: "up", isNew: true };
  }
  const pct = Math.round(((cur - prev) / prev) * 1000) / 10;
  return {
    percent: pct,
    direction: pct > 0 ? "up" : pct < 0 ? "down" : "flat",
    isNew: false,
  };
}

function normalizePhone(phone) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith("998")) return `+${digits}`;
  return `+${digits}`;
}

async function fetchAllRows(supabaseUrl, headers, pathWithQuery) {
  const pageSize = 1000;
  let offset = 0;
  let all = [];
  const sep = pathWithQuery.includes("?") ? "&" : "?";

  while (true) {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/${pathWithQuery}${sep}limit=${pageSize}&offset=${offset}`,
      { headers }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        ok: false,
        status: res.status,
        error: errText || `Jadvalni o‘qishda xatolik (${res.status})`,
        rows: [],
      };
    }
    const chunk = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    all = all.concat(chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }

  return { ok: true, status: 200, rows: all };
}

function classifyOrder(order) {
  const status = norm(order.status || "new");
  const paymentStatus = norm(order.payment_status || "unpaid");

  const isCancelled = CANCELLED_STATUSES.has(status);
  const isReturned = RETURNED_STATUSES.has(status);
  const isDelivered = DELIVERED_STATUSES.has(status);
  const isPaid = PAID_STATUSES.has(paymentStatus);

  const rawTotal = Number(order.total_amount);
  const totalAmount = Number.isFinite(rawTotal)
    ? rawTotal
    : Math.max(
        Number(order.subtotal || 0) -
          Number(order.discount_amount || 0) +
          Number(order.delivery_amount || 0),
        0
      );

  const isActive = !isCancelled && !isReturned;
  const isRealSale = isActive && (isPaid || isDelivered);
  const isPaidUnfulfilled = isActive && isPaid && !isDelivered;
  const isUnpaidPending = isActive && !isPaid && !isDelivered;

  return {
    status,
    paymentStatus,
    totalAmount,
    isCancelled,
    isReturned,
    isDelivered,
    isPaid,
    isActive,
    isRealSale,
    isPaidUnfulfilled,
    isUnpaidPending,
    localDate: toTashkentDateStr(order.created_at),
  };
}

function extractOrderLines(order, itemsByOrderId) {
  const oid = String(order.id);
  const relRows = itemsByOrderId.get(oid);
  if (Array.isArray(relRows) && relRows.length > 0) {
    return relRows.map((r) => {
      const qty = Math.max(Number(r.quantity || 0), 0);
      const unitPrice = Number(r.unit_price || 0);
      const lineTotal = Number.isFinite(Number(r.total_price))
        ? Number(r.total_price)
        : unitPrice * qty;
      return {
        product_id: r.product_id ? String(r.product_id) : "",
        product_name: r.product_name || "Nomsiz mahsulot",
        sku: r.sku || "",
        quantity: qty,
        unit: r.unit || "dona",
        unit_price: unitPrice,
        total_price: lineTotal,
      };
    });
  }

  if (Array.isArray(order.items)) {
    return order.items.map((el) => {
      const qty = Math.max(Number(el?.quantity ?? el?.qty ?? 0), 0);
      const unitPrice = Number(el?.unit_price ?? el?.price ?? 0);
      const lineTotal = Number.isFinite(Number(el?.total_price))
        ? Number(el.total_price)
        : unitPrice * qty;
      return {
        product_id: el?.product_id || el?.id ? String(el.product_id || el.id) : "",
        product_name: el?.product_name || el?.name || "Nomsiz mahsulot",
        sku: el?.sku || "",
        quantity: qty,
        unit: el?.unit || "dona",
        unit_price: unitPrice,
        total_price: lineTotal,
      };
    });
  }

  return [];
}

function resolveCustomerKey(order) {
  if (order.customer_id) return `cid:${String(order.customer_id)}`;
  if (order.user_id) return `uid:${String(order.user_id)}`;
  const phone = normalizePhone(order.customer_phone);
  if (phone) return `ph:${phone}`;
  return "";
}

function buildOverviewPayload({
  range,
  orders,
  orderItems,
  products,
  categories,
  customers,
}) {
  const productById = new Map(products.map((p) => [String(p.id), p]));
  const productBySku = new Map(
    products.filter((p) => p.sku).map((p) => [norm(p.sku), p])
  );
  const categoryBySlugOrId = new Map();
  for (const c of categories) {
    if (c.id) categoryBySlugOrId.set(String(c.id), c.name);
    if (c.slug) categoryBySlugOrId.set(norm(c.slug), c.name);
    if (c.name) categoryBySlugOrId.set(norm(c.name), c.name);
  }

  const itemsByOrderId = new Map();
  for (const row of orderItems) {
    const oid = String(row.order_id);
    if (!itemsByOrderId.has(oid)) itemsByOrderId.set(oid, []);
    itemsByOrderId.get(oid).push(row);
  }

  // Har bir mijozning birinchi haqiqiy xarid sanasini aniqlash
  const firstPurchaseDateByCustomer = new Map();
  const classifiedOrders = orders.map((o) => {
    const meta = classifyOrder(o);
    const custKey = resolveCustomerKey(o);
    if (meta.isRealSale && custKey && meta.localDate) {
      const existing = firstPurchaseDateByCustomer.get(custKey);
      if (!existing || meta.localDate < existing) {
        firstPurchaseDateByCustomer.set(custKey, meta.localDate);
      }
    }
    return { raw: o, meta, custKey };
  });

  // Davr statistikalarini yig'uvchi yordamchi
  function summarizePeriod(pFrom, pTo) {
    let realRevenue = 0;
    let realSalesCount = 0;
    let grossOrdersAmount = 0;
    let activeOrdersCount = 0;
    let paidUnfulfilledAmount = 0;
    let paidUnfulfilledCount = 0;
    let unpaidPendingAmount = 0;
    let unpaidPendingCount = 0;
    let cancelledAmount = 0;
    let cancelledCount = 0;
    let returnedAmount = 0;
    let returnedCount = 0;

    let knownCostRevenue = 0;
    let knownCostSum = 0;
    let costCoveredLines = 0;
    let totalRealLines = 0;

    const productAgg = new Map();
    const categoryAgg = new Map();
    const dailyMap = new Map();

    // Grafik uchun uzluksiz kunlar kalendari
    let cursor = pFrom;
    while (cursor <= pTo) {
      dailyMap.set(cursor, { date: cursor, revenue: 0, orders: 0, grossAmount: 0 });
      cursor = addDaysToDateStr(cursor, 1);
    }

    for (const item of classifiedOrders) {
      const { raw, meta } = item;
      const d = meta.localDate;
      if (!d || d < pFrom || d > pTo) continue;

      if (meta.isCancelled) {
        cancelledCount += 1;
        cancelledAmount += meta.totalAmount;
        continue;
      }

      if (meta.isReturned) {
        returnedCount += 1;
        returnedAmount += meta.totalAmount;
        continue;
      }

      activeOrdersCount += 1;
      grossOrdersAmount += meta.totalAmount;

      const dayBucket = dailyMap.get(d);
      if (dayBucket) {
        dayBucket.grossAmount += meta.totalAmount;
      }

      if (meta.isPaidUnfulfilled) {
        paidUnfulfilledCount += 1;
        paidUnfulfilledAmount += meta.totalAmount;
      }
      if (meta.isUnpaidPending) {
        unpaidPendingCount += 1;
        unpaidPendingAmount += meta.totalAmount;
      }

      if (meta.isRealSale) {
        realSalesCount += 1;
        realRevenue += meta.totalAmount;

        if (dayBucket) {
          dayBucket.revenue += meta.totalAmount;
          dayBucket.orders += 1;
        }

        const lines = extractOrderLines(raw, itemsByOrderId);
        for (const line of lines) {
          const prod =
            (line.product_id && productById.get(line.product_id)) ||
            (line.sku && productBySku.get(norm(line.sku))) ||
            null;

          const pid = prod ? String(prod.id) : line.product_id || `name:${norm(line.product_name)}`;
          const pName = prod?.name || line.product_name;
          const pSku = prod?.sku || line.sku || "—";
          const pUnit = prod?.unit || line.unit || "dona";
          const rawCat = prod?.category || "";
          const catName =
            categoryBySlugOrId.get(norm(rawCat)) ||
            (rawCat ? rawCat : "Kategoriyasiz");

          totalRealLines += 1;
          const purchasePrice = Number(prod?.purchase_price);
          if (Number.isFinite(purchasePrice) && purchasePrice > 0) {
            knownCostRevenue += line.total_price;
            knownCostSum += purchasePrice * line.quantity;
            costCoveredLines += 1;
          }

          const prevP = productAgg.get(pid) || {
            product_id: pid,
            name: pName,
            sku: pSku,
            unit: pUnit,
            category: catName,
            quantity: 0,
            revenue: 0,
          };
          prevP.quantity += line.quantity;
          prevP.revenue += line.total_price;
          productAgg.set(pid, prevP);

          const prevC = categoryAgg.get(catName) || {
            category: catName,
            quantity: 0,
            revenue: 0,
          };
          prevC.quantity += line.quantity;
          prevC.revenue += line.total_price;
          categoryAgg.set(catName, prevC);
        }
      }
    }

    // Yangi mijozlar soni: customers.created_at YOKI birinchi xarid sanasi shu davrga tushganlar
    const newCustKeys = new Set();
    for (const c of customers) {
      const cDate = toTashkentDateStr(c.created_at);
      if (cDate && cDate >= pFrom && cDate <= pTo) {
        const key = c.id
          ? `cid:${String(c.id)}`
          : c.user_id
          ? `uid:${String(c.user_id)}`
          : normalizePhone(c.phone)
          ? `ph:${normalizePhone(c.phone)}`
          : "";
        if (key) newCustKeys.add(key);
      }
    }
    for (const [custKey, firstDate] of firstPurchaseDateByCustomer.entries()) {
      if (firstDate >= pFrom && firstDate <= pTo) {
        newCustKeys.add(custKey);
      }
    }

    const aov = realSalesCount > 0 ? Math.round(realRevenue / realSalesCount) : 0;

    return {
      realRevenue: Math.round(realRevenue),
      realSalesCount,
      averageOrderValue: aov,
      newCustomersCount: newCustKeys.size,
      grossOrdersAmount: Math.round(grossOrdersAmount),
      activeOrdersCount,
      paidUnfulfilledAmount: Math.round(paidUnfulfilledAmount),
      paidUnfulfilledCount,
      unpaidPendingAmount: Math.round(unpaidPendingAmount),
      unpaidPendingCount,
      cancelledAmount: Math.round(cancelledAmount),
      cancelledCount,
      returnedAmount: Math.round(returnedAmount),
      returnedCount,
      profit: {
        hasCostData: costCoveredLines > 0,
        grossProfit: Math.round(knownCostRevenue - knownCostSum),
        coveragePercent:
          totalRealLines > 0 ? Math.round((costCoveredLines / totalRealLines) * 100) : 0,
        coveredLines: costCoveredLines,
        totalLines: totalRealLines,
      },
      trendSeries: Array.from(dailyMap.values()).map((d) => ({
        date: d.date,
        revenue: Math.round(d.revenue),
        orders: d.orders,
        grossAmount: Math.round(d.grossAmount),
      })),
      topProducts: Array.from(productAgg.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5)
        .map((p) => ({
          ...p,
          quantity: Math.round(p.quantity * 1000) / 1000,
          revenue: Math.round(p.revenue),
        })),
      categoryBreakdown: Array.from(categoryAgg.values())
        .sort((a, b) => b.revenue - a.revenue)
        .map((c) => ({
          ...c,
          quantity: Math.round(c.quantity * 1000) / 1000,
          revenue: Math.round(c.revenue),
          sharePercent:
            realRevenue > 0 ? Math.round((c.revenue / realRevenue) * 1000) / 10 : 0,
        })),
    };
  }

  const current = summarizePeriod(range.fromStr, range.toStr);
  const previous = summarizePeriod(range.prevFromStr, range.prevToStr);

  return {
    kpis: {
      totalRevenue: {
        value: current.realRevenue,
        previousValue: previous.realRevenue,
        growth: calcGrowth(current.realRevenue, previous.realRevenue),
      },
      ordersCount: {
        value: current.realSalesCount,
        previousValue: previous.realSalesCount,
        growth: calcGrowth(current.realSalesCount, previous.realSalesCount),
        activeOrdersCount: current.activeOrdersCount,
      },
      averageOrderValue: {
        value: current.averageOrderValue,
        previousValue: previous.averageOrderValue,
        growth: calcGrowth(current.averageOrderValue, previous.averageOrderValue),
      },
      newCustomersCount: {
        value: current.newCustomersCount,
        previousValue: previous.newCustomersCount,
        growth: calcGrowth(current.newCustomersCount, previous.newCustomersCount),
      },
    },
    financials: {
      grossOrdersAmount: current.grossOrdersAmount,
      realRevenue: current.realRevenue,
      paidUnfulfilledAmount: current.paidUnfulfilledAmount,
      paidUnfulfilledCount: current.paidUnfulfilledCount,
      unpaidPendingAmount: current.unpaidPendingAmount,
      unpaidPendingCount: current.unpaidPendingCount,
      cancelledAmount: current.cancelledAmount,
      cancelledCount: current.cancelledCount,
      returnedAmount: current.returnedAmount,
      returnedCount: current.returnedCount,
      profit: current.profit,
    },
    trendSeries: current.trendSeries,
    topProducts: current.topProducts,
    categoryBreakdown: current.categoryBreakdown,
  };
}

export default async function analyticsHandler(req, res) {
  const isWrite = req.method !== "GET";
  const auth = await verifyAdminRequest(req, { requireWrite: isWrite });

  if (!auth.ok) {
    return res.status(auth.status || 401).json({
      ok: false,
      code: auth.code || "AUTH_REQUIRED",
      error: auth.error || "Administrator sessiyasi tasdiqlanmadi.",
    });
  }

  const { supabaseUrl, headers } = auth;

  try {
    if (req.method === "POST") {
      const body = req.body || {};
      if (body.action === "log_export") {
        await writeAuditLog(auth, {
          action: "analytics_report_export",
          entityType: "analytics",
          entityId: String(body.reportType || "overview"),
          details: {
            reportType: String(body.reportType || "overview"),
            dateFrom: String(body.dateFrom || ""),
            dateTo: String(body.dateTo || ""),
            format: String(body.format || "csv"),
          },
        });
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ ok: false, error: "Noma'lum amal." });
    }

    if (req.method !== "GET") {
      return res.status(405).json({ ok: false, error: "Ruxsat etilmagan HTTP metod." });
    }

    const query = req.query || {};
    const section = String(query.section || "overview").trim();
    if (!ALLOWED_SECTIONS.has(section)) {
      return res.status(400).json({ ok: false, error: "Noto‘g‘ri hisobot bo‘limi tanlandi." });
    }

    const range = resolveDateRange(query);
    if (!range.ok) {
      return res.status(400).json({ ok: false, error: range.error });
    }

    const [ordersRes, itemsRes, productsRes, categoriesRes, customersRes] = await Promise.all([
      fetchAllRows(supabaseUrl, headers, "orders?select=*&order=created_at.desc"),
      fetchAllRows(supabaseUrl, headers, "order_items?select=*"),
      fetchAllRows(supabaseUrl, headers, "products?select=*"),
      fetchAllRows(supabaseUrl, headers, "categories?select=id,name,slug,is_active"),
      fetchAllRows(supabaseUrl, headers, "customers?select=id,user_id,full_name,phone,region,total_orders,total_spent,status,created_at"),
    ]);

    if (!ordersRes.ok) {
      return res.status(500).json({
        ok: false,
        error: `Buyurtmalar jadvalini o‘qishda xatolik: ${ordersRes.error}`,
      });
    }

    const meta = {
      section,
      timezone: "Asia/Tashkent",
      preset: range.preset,
      period: { from: range.fromStr, to: range.toStr, days: range.days },
      previousPeriod: { from: range.prevFromStr, to: range.prevToStr, days: range.days },
      generatedAt: new Date(Date.now() + TASHKENT_OFFSET_MS).toISOString().replace("Z", "+05:00"),
    };

    const payload = buildOverviewPayload({
      range,
      orders: ordersRes.rows,
      orderItems: itemsRes.ok ? itemsRes.rows : [],
      products: productsRes.ok ? productsRes.rows : [],
      categories: categoriesRes.ok ? categoriesRes.rows : [],
      customers: customersRes.ok ? customersRes.rows : [],
    });

    return res.status(200).json({
      ok: true,
      data: { meta, payload },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "Tahlil ma'lumotlarini hisoblashda ichki xatolik yuz berdi."),
    });
  }
}
