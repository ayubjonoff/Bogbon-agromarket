// api/admin/_analytics.js
// Bogbon Admin — Tahlil va hisobotlar backend moduli (1–8-bosqichlar, Asia/Tashkent UTC+5)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const ALLOWED_SECTIONS = new Set([
  "overview",
  "sales",
  "products",
  "customers",
  "inventory",
  "full_report",
  "archive",
]);
const ALLOWED_PRESETS = new Set(["today", "7d", "30d", "90d", "year", "custom"]);
const ALLOWED_GRANULARITIES = new Set(["daily", "weekly", "monthly", "yearly"]);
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

const UZ_MONTHS_SHORT = [
  "yan",
  "fev",
  "mar",
  "apr",
  "may",
  "iyn",
  "iyl",
  "avg",
  "sen",
  "okt",
  "noy",
  "dek",
];

const UZ_MONTHS_FULL = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];

const SECTION_LABELS_UZ = {
  overview: "Umumiy tahlil",
  sales: "Savdo tahlili",
  products: "Mahsulotlar tahlili",
  customers: "Mijozlar tahlili",
  inventory: "Ombor hisobotlari",
  full_report: "Yig‘ma hisobot (Barchasi)",
  archive: "Hisobotlar arxivi",
};

const PRESET_LABELS_UZ = {
  today: "Bugun",
  "7d": "Oxirgi 7 kun",
  "30d": "Oxirgi 30 kun",
  "90d": "Oxirgi 90 kun",
  year: "Joriy yil",
  custom: "Maxsus oraliq",
};

function norm(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function parseJsonSafe(val) {
  if (!val) return {};
  if (typeof val === "object" && !Array.isArray(val)) return val;
  try {
    const parsed = JSON.parse(String(val));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function toTashkentDateStr(input) {
  if (!input) return null;
  const ms = input instanceof Date ? input.getTime() : Date.parse(String(input));
  if (!Number.isFinite(ms)) return null;
  const shifted = new Date(ms + TASHKENT_OFFSET_MS);
  return shifted.toISOString().slice(0, 10);
}

function formatTashkentDateTime(input) {
  if (!input) return "—";
  const ms = input instanceof Date ? input.getTime() : Date.parse(String(input));
  if (!Number.isFinite(ms)) return String(input);
  const shifted = new Date(ms + TASHKENT_OFFSET_MS);
  const iso = shifted.toISOString();
  const [y, m, d] = iso.slice(0, 10).split("-");
  const hm = iso.slice(11, 16);
  return `${d}.${m}.${y} ${hm}`;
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

function getMondayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  return addDaysToDateStr(dateStr, diffToMon);
}

function formatShortUzDate(dateStr) {
  if (!dateStr || dateStr.length < 10) return dateStr || "";
  const [, m, d] = dateStr.split("-");
  return `${Number(d)}-${UZ_MONTHS_SHORT[Number(m) - 1] || m}`;
}

function formatMonthUzLabel(ymStr) {
  if (!ymStr || ymStr.length < 7) return ymStr || "";
  const [y, m] = ymStr.split("-");
  return `${UZ_MONTHS_FULL[Number(m) - 1] || m} ${y}`;
}

function nextYearMonth(ymStr) {
  const [y, m] = ymStr.split("-").map(Number);
  if (m === 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

function formatOrderStatusUz(rawStatus) {
  const s = norm(rawStatus);
  const map = {
    new: "Yangi",
    yangi: "Yangi",
    pending: "Kutilmoqda",
    confirmed: "Tasdiqlangan",
    tasdiqlangan: "Tasdiqlangan",
    processing: "Tayyorlanmoqda",
    shipped: "Yo‘lda / Jo‘natilgan",
    delivered: "Yetkazib berildi",
    "yetkazib berildi": "Yetkazib berildi",
    completed: "Yakunlangan",
    yakunlangan: "Yakunlangan",
    cancelled: "Bekor qilingan",
    canceled: "Bekor qilingan",
    "bekor qilingan": "Bekor qilingan",
    "bekor qilindi": "Bekor qilingan",
    returned: "Qaytarilgan",
    refunded: "Qaytarilgan",
    qaytarilgan: "Qaytarilgan",
  };
  if (map[s]) return map[s];
  return rawStatus ? String(rawStatus).trim() : "Noma'lum";
}

function formatPaymentMethodUz(rawMethod) {
  const m = norm(rawMethod);
  if (!m) return "Ko‘rsatilmagan";
  const map = {
    cash: "Naqd pul",
    naqd: "Naqd pul",
    card: "Bank kartasi",
    karta: "Bank kartasi",
    click: "Click",
    payme: "Payme",
    uzum: "Uzum Bank",
    transfer: "Pul o‘tkazmasi",
  };
  return map[m] || String(rawMethod).trim();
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
    todayStr,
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

function extractRegionLabel(record = {}) {
  const explicit =
    record.region ||
    record.district ||
    record.city ||
    record.viloyat ||
    record.tuman ||
    "";
  if (String(explicit).trim()) {
    return String(explicit).trim();
  }
  const addr = String(record.address || record.delivery_address || "").trim();
  if (!addr) return "Ko‘rsatilmagan";
  const firstPart = addr.split(",")[0].trim();
  return firstPart ? firstPart.slice(0, 36) : "Ko‘rsatilmagan";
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
  const nameNorm = norm(order.customer_name);
  if (nameNorm) return `nm:${nameNorm}`;
  return "";
}

function buildCategoryLookup(categories) {
  const categoryBySlugOrId = new Map();
  for (const c of categories) {
    const label = String(c.name || c.title || c.slug || "").trim();
    if (!label) continue;
    if (c.id !== undefined && c.id !== null) categoryBySlugOrId.set(String(c.id), label);
    if (c.slug) categoryBySlugOrId.set(norm(c.slug), label);
    categoryBySlugOrId.set(norm(label), label);
  }
  return categoryBySlugOrId;
}

function extractRawProductCategory(prod) {
  if (!prod) return "";
  return String(
    prod.category ??
      prod.category_name ??
      prod.category_slug ??
      prod.category_id ??
      ""
  ).trim();
}

function resolveCategoryName(rawCat, categoryLookup) {
  const clean = String(rawCat ?? "").trim();
  if (!clean) return "Kategoriyasiz";
  return categoryLookup.get(clean) || categoryLookup.get(norm(clean)) || clean;
}

// ============================================================================
// 3-BOSQICH: UMUMIY TAHLIL (OVERVIEW)
// ============================================================================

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
  const categoryLookup = buildCategoryLookup(categories);

  const itemsByOrderId = new Map();
  for (const row of orderItems) {
    const oid = String(row.order_id);
    if (!itemsByOrderId.has(oid)) itemsByOrderId.set(oid, []);
    itemsByOrderId.get(oid).push(row);
  }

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

    let cursor = pFrom;
    while (cursor <= pTo) {
      dailyMap.set(cursor, {
        date: cursor,
        label: formatShortUzDate(cursor),
        revenue: 0,
        orders: 0,
        grossAmount: 0,
        averageOrderValue: 0,
      });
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
          const catName = resolveCategoryName(extractRawProductCategory(prod), categoryLookup);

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
        label: d.label,
        revenue: Math.round(d.revenue),
        orders: d.orders,
        grossAmount: Math.round(d.grossAmount),
        averageOrderValue: d.orders > 0 ? Math.round(d.revenue / d.orders) : 0,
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

function buildSalesBuckets(fromStr, toStr, granularity) {
  const buckets = new Map();

  function createBucket(key, date, label) {
    return {
      key,
      date,
      label,
      revenue: 0,
      grossAmount: 0,
      orders: 0,
      quantity: 0,
      activeBuyers: 0,
      newCustomers: 0,
      activeOrders: 0,
      cancelledOrders: 0,
      returnedOrders: 0,
      inflowQty: 0,
      outflowQty: 0,
      inflowValue: 0,
      outflowValue: 0,
      movementsCount: 0,
      _buyerKeys: new Set(),
    };
  }

  if (granularity === "yearly") {
    const startY = Number(fromStr.slice(0, 4));
    const endY = Number(toStr.slice(0, 4));
    for (let y = startY; y <= endY; y += 1) {
      const key = String(y);
      buckets.set(key, createBucket(key, key, `${y}-yil`));
    }
    return buckets;
  }

  if (granularity === "monthly") {
    let curYm = fromStr.slice(0, 7);
    const endYm = toStr.slice(0, 7);
    while (curYm <= endYm) {
      buckets.set(curYm, createBucket(curYm, curYm, formatMonthUzLabel(curYm)));
      curYm = nextYearMonth(curYm);
    }
    return buckets;
  }

  if (granularity === "weekly") {
    let curMon = getMondayOfWeek(fromStr);
    const endMon = getMondayOfWeek(toStr);
    while (curMon <= endMon) {
      const sun = addDaysToDateStr(curMon, 6);
      buckets.set(
        curMon,
        createBucket(
          curMon,
          curMon,
          `${formatShortUzDate(curMon)} — ${formatShortUzDate(sun)}`
        )
      );
      curMon = addDaysToDateStr(curMon, 7);
    }
    return buckets;
  }

  let cursor = fromStr;
  while (cursor <= toStr) {
    buckets.set(cursor, createBucket(cursor, cursor, formatShortUzDate(cursor)));
    cursor = addDaysToDateStr(cursor, 1);
  }
  return buckets;
}

function getBucketKeyForDate(dateStr, granularity) {
  if (granularity === "yearly") return dateStr.slice(0, 4);
  if (granularity === "monthly") return dateStr.slice(0, 7);
  if (granularity === "weekly") return getMondayOfWeek(dateStr);
  return dateStr;
}

// ============================================================================
// 4-BOSQICH: SAVDO TAHLILI (SALES)
// ============================================================================

function buildSalesPayload({ range, granularity, orders }) {
  const classified = orders.map((o) => ({ raw: o, meta: classifyOrder(o) }));

  function computeSalesPeriod(pFrom, pTo, withBuckets) {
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
    let discountTotal = 0;
    let deliveryTotal = 0;

    const buckets = withBuckets ? buildSalesBuckets(pFrom, pTo, granularity) : null;
    const statusMap = new Map();
    const paymentMethodMap = new Map();

    for (const item of classified) {
      const { raw, meta } = item;
      const d = meta.localDate;
      if (!d || d < pFrom || d > pTo) continue;

      const bKey = withBuckets ? getBucketKeyForDate(d, granularity) : null;
      const bucket = buckets && bKey ? buckets.get(bKey) : null;

      if (withBuckets) {
        const stLabel = formatOrderStatusUz(raw.status);
        const stRow = statusMap.get(stLabel) || {
          statusLabel: stLabel,
          ordersCount: 0,
          totalAmount: 0,
          isExcludedFromRevenue: meta.isCancelled || meta.isReturned,
        };
        stRow.ordersCount += 1;
        stRow.totalAmount += meta.totalAmount;
        statusMap.set(stLabel, stRow);
      }

      if (meta.isCancelled) {
        cancelledCount += 1;
        cancelledAmount += meta.totalAmount;
        if (bucket) bucket.cancelledOrders += 1;
        continue;
      }

      if (meta.isReturned) {
        returnedCount += 1;
        returnedAmount += meta.totalAmount;
        if (bucket) bucket.returnedOrders += 1;
        continue;
      }

      activeOrdersCount += 1;
      grossOrdersAmount += meta.totalAmount;
      discountTotal += Number(raw.discount_amount || 0);
      deliveryTotal += Number(raw.delivery_amount || 0);

      if (bucket) {
        bucket.activeOrders += 1;
        bucket.grossAmount += meta.totalAmount;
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
        if (bucket) {
          bucket.revenue += meta.totalAmount;
          bucket.orders += 1;
        }
      }

      if (withBuckets) {
        const pmLabel = formatPaymentMethodUz(raw.payment_method);
        const pmRow = paymentMethodMap.get(pmLabel) || {
          paymentMethod: pmLabel,
          ordersCount: 0,
          paidAmount: 0,
          unpaidAmount: 0,
          totalAmount: 0,
        };
        pmRow.ordersCount += 1;
        pmRow.totalAmount += meta.totalAmount;
        if (meta.isPaid) {
          pmRow.paidAmount += meta.totalAmount;
        } else {
          pmRow.unpaidAmount += meta.totalAmount;
        }
        paymentMethodMap.set(pmLabel, pmRow);
      }
    }

    const aov = realSalesCount > 0 ? Math.round(realRevenue / realSalesCount) : 0;
    const totalAllOrders = activeOrdersCount + cancelledCount + returnedCount;

    const series = buckets
      ? Array.from(buckets.values()).map((b) => ({
          key: b.key,
          date: b.date,
          label: b.label,
          revenue: Math.round(b.revenue),
          grossAmount: Math.round(b.grossAmount),
          orders: b.orders,
          activeOrders: b.activeOrders,
          cancelledOrders: b.cancelledOrders,
          returnedOrders: b.returnedOrders,
          averageOrderValue: b.orders > 0 ? Math.round(b.revenue / b.orders) : 0,
        }))
      : [];

    const statusBreakdown = Array.from(statusMap.values())
      .sort((a, b) => b.ordersCount - a.ordersCount)
      .map((s) => ({
        ...s,
        totalAmount: Math.round(s.totalAmount),
        sharePercent:
          totalAllOrders > 0 ? Math.round((s.ordersCount / totalAllOrders) * 1000) / 10 : 0,
      }));

    const paymentBreakdown = Array.from(paymentMethodMap.values())
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .map((p) => ({
        ...p,
        paidAmount: Math.round(p.paidAmount),
        unpaidAmount: Math.round(p.unpaidAmount),
        totalAmount: Math.round(p.totalAmount),
        sharePercent:
          grossOrdersAmount > 0
            ? Math.round((p.totalAmount / grossOrdersAmount) * 1000) / 10
            : 0,
      }));

    return {
      realRevenue: Math.round(realRevenue),
      realSalesCount,
      averageOrderValue: aov,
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
      discountTotal: Math.round(discountTotal),
      deliveryTotal: Math.round(deliveryTotal),
      series,
      statusBreakdown,
      paymentBreakdown,
    };
  }

  const current = computeSalesPeriod(range.fromStr, range.toStr, true);
  const previous = computeSalesPeriod(range.prevFromStr, range.prevToStr, false);

  return {
    granularity,
    kpis: {
      realRevenue: {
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
      grossOrdersAmount: {
        value: current.grossOrdersAmount,
        previousValue: previous.grossOrdersAmount,
        growth: calcGrowth(current.grossOrdersAmount, previous.grossOrdersAmount),
      },
    },
    breakdown: {
      paidUnfulfilledAmount: current.paidUnfulfilledAmount,
      paidUnfulfilledCount: current.paidUnfulfilledCount,
      unpaidPendingAmount: current.unpaidPendingAmount,
      unpaidPendingCount: current.unpaidPendingCount,
      cancelledAmount: current.cancelledAmount,
      cancelledCount: current.cancelledCount,
      returnedAmount: current.returnedAmount,
      returnedCount: current.returnedCount,
      discountTotal: current.discountTotal,
      deliveryTotal: current.deliveryTotal,
    },
    series: current.series,
    statusBreakdown: current.statusBreakdown,
    paymentBreakdown: current.paymentBreakdown,
  };
}

// ============================================================================
// 5-BOSQICH: MAHSULOTLAR TAHLILI (PRODUCTS)
// ============================================================================

function buildProductsPayload({
  range,
  granularity,
  selectedProductId = "",
  orders,
  orderItems,
  products,
  categories,
}) {
  const categoryLookup = buildCategoryLookup(categories);
  const productById = new Map();
  const productBySku = new Map();
  const productByName = new Map();

  for (const p of products) {
    const pid = String(p.id);
    productById.set(pid, p);
    if (p.sku) productBySku.set(norm(p.sku), p);
    if (p.name) productByName.set(norm(p.name), p);
  }

  const itemsByOrderId = new Map();
  for (const row of orderItems) {
    const oid = String(row.order_id);
    if (!itemsByOrderId.has(oid)) itemsByOrderId.set(oid, []);
    itemsByOrderId.get(oid).push(row);
  }

  function matchCatalogProduct(line) {
    if (line.product_id && productById.has(line.product_id)) {
      return productById.get(line.product_id);
    }
    if (line.sku && productBySku.has(norm(line.sku))) {
      return productBySku.get(norm(line.sku));
    }
    if (line.product_name && productByName.has(norm(line.product_name))) {
      return productByName.get(norm(line.product_name));
    }
    return null;
  }

  const allTimeSoldProductIds = new Set();
  const classifiedOrders = orders.map((o) => {
    const meta = classifyOrder(o);
    const lines = extractOrderLines(o, itemsByOrderId);
    if (meta.isRealSale) {
      for (const line of lines) {
        const prod = matchCatalogProduct(line);
        if (prod) allTimeSoldProductIds.add(String(prod.id));
        else if (line.product_id) allTimeSoldProductIds.add(line.product_id);
      }
    }
    return { raw: o, meta, lines };
  });

  function evaluatePeriodProducts(pFrom, pTo, captureBuckets) {
    const prodStats = new Map();
    const catStats = new Map();
    const unitTotals = new Map();
    let totalProductRevenue = 0;
    let totalSoldLineItems = 0;

    for (const c of categories) {
      const catLabel = String(c.name || c.title || c.slug || "").trim();
      if (!catLabel) continue;
      if (!catStats.has(catLabel)) {
        catStats.set(catLabel, {
          category: catLabel,
          catalogProductsCount: 0,
          soldProductsCount: 0,
          soldQuantity: 0,
          revenue: 0,
          grossProfit: 0,
          hasCostData: false,
          unitBreakdown: new Map(),
        });
      }
    }

    for (const p of products) {
      const pid = String(p.id);
      const catName = resolveCategoryName(extractRawProductCategory(p), categoryLookup);
      const purchasePrice = Number(p.purchase_price);
      const hasCost = Number.isFinite(purchasePrice) && purchasePrice > 0;
      const effectivePrice =
        Number(p.discount_price) > 0 ? Number(p.discount_price) : Number(p.price || 0);

      prodStats.set(pid, {
        product_id: pid,
        name: p.name || "Nomsiz mahsulot",
        sku: p.sku || "—",
        category: catName,
        unit: p.unit || "dona",
        catalogPrice: effectivePrice,
        purchasePrice: hasCost ? purchasePrice : null,
        stockQuantity: Number(p.stock_quantity ?? 0),
        minStock: Number(p.min_stock ?? 0),
        status: p.status || "active",
        inCatalog: true,
        soldQuantity: 0,
        ordersCount: 0,
        revenue: 0,
        returnedQuantity: 0,
        returnedAmount: 0,
        grossProfit: 0,
        hasCostData: hasCost,
        neverSoldEver: !allTimeSoldProductIds.has(pid),
        _orderIds: new Set(),
      });

      if (!catStats.has(catName)) {
        catStats.set(catName, {
          category: catName,
          catalogProductsCount: 0,
          soldProductsCount: 0,
          soldQuantity: 0,
          revenue: 0,
          grossProfit: 0,
          hasCostData: false,
          unitBreakdown: new Map(),
        });
      }
      catStats.get(catName).catalogProductsCount += 1;
    }

    const trendBuckets = captureBuckets ? buildSalesBuckets(pFrom, pTo, granularity) : null;

    for (const item of classifiedOrders) {
      const { raw, meta, lines } = item;
      const d = meta.localDate;
      if (!d || d < pFrom || d > pTo) continue;
      if (meta.isCancelled) continue;

      const bKey = captureBuckets ? getBucketKeyForDate(d, granularity) : null;
      const bucket = trendBuckets && bKey ? trendBuckets.get(bKey) : null;

      for (const line of lines) {
        const prod = matchCatalogProduct(line);
        const pid = prod
          ? String(prod.id)
          : line.product_id || `ext:${norm(line.product_name)}`;
        const pName = prod?.name || line.product_name;
        const pSku = prod?.sku || line.sku || "—";
        const pUnit = prod?.unit || line.unit || "dona";
        const catName = resolveCategoryName(extractRawProductCategory(prod), categoryLookup);
        const purchasePrice = Number(prod?.purchase_price);
        const hasCost = Number.isFinite(purchasePrice) && purchasePrice > 0;

        if (!prodStats.has(pid)) {
          prodStats.set(pid, {
            product_id: pid,
            name: pName,
            sku: pSku,
            category: catName,
            unit: pUnit,
            catalogPrice: line.unit_price,
            purchasePrice: hasCost ? purchasePrice : null,
            stockQuantity: 0,
            minStock: 0,
            status: "archived",
            inCatalog: false,
            soldQuantity: 0,
            ordersCount: 0,
            revenue: 0,
            returnedQuantity: 0,
            returnedAmount: 0,
            grossProfit: 0,
            hasCostData: hasCost,
            neverSoldEver: false,
            _orderIds: new Set(),
          });
        }

        if (!catStats.has(catName)) {
          catStats.set(catName, {
            category: catName,
            catalogProductsCount: 0,
            soldProductsCount: 0,
            soldQuantity: 0,
            revenue: 0,
            grossProfit: 0,
            hasCostData: false,
            unitBreakdown: new Map(),
          });
        }

        const pEntry = prodStats.get(pid);
        const cEntry = catStats.get(catName);

        if (meta.isReturned) {
          pEntry.returnedQuantity += line.quantity;
          pEntry.returnedAmount += line.total_price;
          continue;
        }

        if (!meta.isRealSale) continue;

        pEntry.soldQuantity += line.quantity;
        pEntry.revenue += line.total_price;
        pEntry._orderIds.add(String(raw.id));
        pEntry.ordersCount = pEntry._orderIds.size;

        if (hasCost) {
          const lineProfit = line.total_price - purchasePrice * line.quantity;
          pEntry.grossProfit += lineProfit;
          cEntry.grossProfit += lineProfit;
          cEntry.hasCostData = true;
        }

        cEntry.soldQuantity += line.quantity;
        cEntry.revenue += line.total_price;
        cEntry.unitBreakdown.set(
          pUnit,
          (cEntry.unitBreakdown.get(pUnit) || 0) + line.quantity
        );

        unitTotals.set(pUnit, (unitTotals.get(pUnit) || 0) + line.quantity);
        totalProductRevenue += line.total_price;
        totalSoldLineItems += 1;

        if (bucket && (!selectedProductId || selectedProductId === pid)) {
          bucket.revenue += line.total_price;
          bucket.quantity += line.quantity;
          bucket.orders += 1;
        }
      }
    }

    const allRows = Array.from(prodStats.values()).map((p) => {
      const avgUnitPrice =
        p.soldQuantity > 0 ? Math.round(p.revenue / p.soldQuantity) : p.catalogPrice;
      const sharePercent =
        totalProductRevenue > 0
          ? Math.round((p.revenue / totalProductRevenue) * 1000) / 10
          : 0;
      return {
        product_id: p.product_id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        unit: p.unit,
        catalogPrice: Math.round(p.catalogPrice),
        purchasePrice: p.purchasePrice !== null ? Math.round(p.purchasePrice) : null,
        stockQuantity: p.stockQuantity,
        minStock: p.minStock,
        status: p.status,
        inCatalog: p.inCatalog,
        soldQuantity: Math.round(p.soldQuantity * 1000) / 1000,
        ordersCount: p.ordersCount,
        revenue: Math.round(p.revenue),
        avgUnitPrice,
        sharePercent,
        returnedQuantity: Math.round(p.returnedQuantity * 1000) / 1000,
        returnedAmount: Math.round(p.returnedAmount),
        grossProfit: p.hasCostData ? Math.round(p.grossProfit) : null,
        hasCostData: p.hasCostData,
        neverSoldEver: p.neverSoldEver,
      };
    });

    const soldProducts = allRows.filter((r) => r.soldQuantity > 0);
    const unsoldProducts = allRows
      .filter((r) => r.inCatalog && r.soldQuantity === 0)
      .sort((a, b) => b.stockQuantity - a.stockQuantity || a.name.localeCompare(b.name));

    for (const s of soldProducts) {
      const cEntry = catStats.get(s.category);
      if (cEntry) cEntry.soldProductsCount += 1;
    }

    const categoriesSummary = Array.from(catStats.values())
      .map((c) => ({
        category: c.category,
        catalogProductsCount: c.catalogProductsCount,
        soldProductsCount: c.soldProductsCount,
        soldQuantity: Math.round(c.soldQuantity * 1000) / 1000,
        unitSummary: Array.from(c.unitBreakdown.entries())
          .map(([u, q]) => `${Math.round(q * 100) / 100} ${u}`)
          .join(", "),
        revenue: Math.round(c.revenue),
        sharePercent:
          totalProductRevenue > 0
            ? Math.round((c.revenue / totalProductRevenue) * 1000) / 10
            : 0,
        grossProfit: c.hasCostData ? Math.round(c.grossProfit) : null,
        hasCostData: c.hasCostData,
      }))
      .sort(
        (a, b) =>
          b.revenue - a.revenue ||
          b.catalogProductsCount - a.catalogProductsCount ||
          a.category.localeCompare(b.category)
      );

    const series = trendBuckets
      ? Array.from(trendBuckets.values()).map((b) => ({
          key: b.key,
          date: b.date,
          label: b.label,
          revenue: Math.round(b.revenue),
          quantity: Math.round(b.quantity * 1000) / 1000,
          orders: b.orders,
          averageOrderValue: b.orders > 0 ? Math.round(b.revenue / b.orders) : 0,
        }))
      : [];

    return {
      totalProductRevenue: Math.round(totalProductRevenue),
      soldProductsCount: soldProducts.length,
      unsoldProductsCount: unsoldProducts.length,
      totalCatalogCount: products.length,
      totalSoldLineItems,
      unitBreakdown: Array.from(unitTotals.entries()).map(([unit, quantity]) => ({
        unit,
        quantity: Math.round(quantity * 1000) / 1000,
      })),
      topByRevenue: soldProducts
        .slice()
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 15),
      topByQuantity: soldProducts
        .slice()
        .sort((a, b) => b.soldQuantity - a.soldQuantity)
        .slice(0, 15),
      lowSelling: soldProducts
        .slice()
        .sort((a, b) => a.soldQuantity - b.soldQuantity || a.revenue - b.revenue)
        .slice(0, 15),
      unsoldProducts,
      allProducts: allRows.sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name)),
      categoriesSummary,
      series,
    };
  }

  const current = evaluatePeriodProducts(range.fromStr, range.toStr, true);
  const previous = evaluatePeriodProducts(range.prevFromStr, range.prevToStr, false);

  const selectedProductObj = selectedProductId
    ? current.allProducts.find((p) => p.product_id === selectedProductId) || null
    : null;

  return {
    granularity,
    kpis: {
      productRevenue: {
        value: current.totalProductRevenue,
        previousValue: previous.totalProductRevenue,
        growth: calcGrowth(current.totalProductRevenue, previous.totalProductRevenue),
      },
      soldProductsCount: {
        value: current.soldProductsCount,
        previousValue: previous.soldProductsCount,
        growth: calcGrowth(current.soldProductsCount, previous.soldProductsCount),
        totalCatalogCount: current.totalCatalogCount,
      },
      soldLinesCount: {
        value: current.totalSoldLineItems,
        previousValue: previous.totalSoldLineItems,
        growth: calcGrowth(current.totalSoldLineItems, previous.totalSoldLineItems),
        unitBreakdown: current.unitBreakdown,
      },
      unsoldProductsCount: {
        value: current.unsoldProductsCount,
        previousValue: previous.unsoldProductsCount,
        growth: calcGrowth(current.unsoldProductsCount, previous.unsoldProductsCount),
      },
    },
    selectedProduct: selectedProductObj
      ? {
          product_id: selectedProductObj.product_id,
          name: selectedProductObj.name,
          unit: selectedProductObj.unit,
          soldQuantity: selectedProductObj.soldQuantity,
          revenue: selectedProductObj.revenue,
        }
      : null,
    series: current.series,
    categoriesSummary: current.categoriesSummary,
    topByRevenue: current.topByRevenue,
    topByQuantity: current.topByQuantity,
    lowSelling: current.lowSelling,
    unsoldProducts: current.unsoldProducts,
    allProducts: current.allProducts,
  };
}

// ============================================================================
// 6-BOSQICH: MIJOZLAR TAHLILI (CUSTOMERS)
// ============================================================================

function buildCustomersPayload({
  range,
  granularity,
  orders,
  orderItems,
  customers,
}) {
  const itemsByOrderId = new Map();
  for (const row of orderItems) {
    const oid = String(row.order_id);
    if (!itemsByOrderId.has(oid)) itemsByOrderId.set(oid, []);
    itemsByOrderId.get(oid).push(row);
  }

  const profileByKey = new Map();
  const aliasToCanonical = new Map();

  function getOrCreateProfile(rawRecord, sourceType) {
    const cid =
      sourceType === "customer"
        ? rawRecord.id
          ? `cid:${String(rawRecord.id)}`
          : ""
        : rawRecord.customer_id
        ? `cid:${String(rawRecord.customer_id)}`
        : "";
    const uid = rawRecord.user_id ? `uid:${String(rawRecord.user_id)}` : "";
    const phoneNorm = normalizePhone(
      sourceType === "customer" ? rawRecord.phone : rawRecord.customer_phone
    );
    const ph = phoneNorm ? `ph:${phoneNorm}` : "";
    const rawName = String(
      sourceType === "customer"
        ? rawRecord.full_name || rawRecord.name || ""
        : rawRecord.customer_name || ""
    ).trim();
    const nm = rawName ? `nm:${norm(rawName)}` : "";

    const candidates = [cid, uid, ph, nm].filter(Boolean);
    let canonical = "";
    for (const k of candidates) {
      if (aliasToCanonical.has(k)) {
        canonical = aliasToCanonical.get(k);
        break;
      }
    }
    if (!canonical) {
      canonical = cid || uid || ph || nm || `anon:${Math.random().toString(36).slice(2, 9)}`;
    }
    for (const k of candidates) {
      aliasToCanonical.set(k, canonical);
    }

    let prof = profileByKey.get(canonical);
    if (!prof) {
      prof = {
        customer_key: canonical,
        name: rawName || "Noma'lum mijoz",
        phone: phoneNorm || "—",
        email: String(
          sourceType === "customer" ? rawRecord.email || "" : rawRecord.customer_email || ""
        ).trim(),
        region: extractRegionLabel(rawRecord),
        registeredDate:
          sourceType === "customer" ? toTashkentDateStr(rawRecord.created_at) : null,
        firstOrderDate: null,
        lastOrderDate: null,
        totalOrdersCount: 0,
        totalLifetimeRevenue: 0,
        cancelledOrdersCount: 0,
        returnedOrdersCount: 0,
        productFreq: new Map(),
      };
      profileByKey.set(canonical, prof);
    } else {
      if (rawName && (prof.name === "Noma'lum mijoz" || rawName.length > prof.name.length)) {
        prof.name = rawName;
      }
      if (phoneNorm && prof.phone === "—") {
        prof.phone = phoneNorm;
      }
      const regReg = extractRegionLabel(rawRecord);
      if (regReg !== "Ko‘rsatilmagan" && prof.region === "Ko‘rsatilmagan") {
        prof.region = regReg;
      }
      if (sourceType === "customer") {
        const regDt = toTashkentDateStr(rawRecord.created_at);
        if (regDt && (!prof.registeredDate || regDt < prof.registeredDate)) {
          prof.registeredDate = regDt;
        }
      }
    }

    return prof;
  }

  for (const c of customers) {
    getOrCreateProfile(c, "customer");
  }

  const enrichedOrders = orders.map((o) => {
    const meta = classifyOrder(o);
    const prof = getOrCreateProfile(o, "order");
    const lines = extractOrderLines(o, itemsByOrderId);

    if (meta.isCancelled) {
      prof.cancelledOrdersCount += 1;
    } else if (meta.isReturned) {
      prof.returnedOrdersCount += 1;
    } else if (meta.isRealSale) {
      prof.totalOrdersCount += 1;
      prof.totalLifetimeRevenue += meta.totalAmount;
      if (meta.localDate) {
        if (!prof.firstOrderDate || meta.localDate < prof.firstOrderDate) {
          prof.firstOrderDate = meta.localDate;
        }
        if (!prof.lastOrderDate || meta.localDate > prof.lastOrderDate) {
          prof.lastOrderDate = meta.localDate;
        }
      }
      for (const line of lines) {
        const pLabel = line.product_name || "Mahsulot";
        prof.productFreq.set(pLabel, (prof.productFreq.get(pLabel) || 0) + line.quantity);
      }
    }

    return { raw: o, meta, prof };
  });

  for (const prof of profileByKey.values()) {
    if (prof.registeredDate && prof.firstOrderDate) {
      prof.acquiredDate =
        prof.registeredDate < prof.firstOrderDate ? prof.registeredDate : prof.firstOrderDate;
    } else {
      prof.acquiredDate = prof.registeredDate || prof.firstOrderDate || null;
    }
  }

  function evaluatePeriodCustomers(pFrom, pTo, captureDetails) {
    const periodBuyerStats = new Map();
    let periodRealRevenue = 0;
    let periodRealOrders = 0;
    let newCustomersCount = 0;

    const trendBuckets = captureDetails ? buildSalesBuckets(pFrom, pTo, granularity) : null;

    for (const prof of profileByKey.values()) {
      if (prof.acquiredDate && prof.acquiredDate >= pFrom && prof.acquiredDate <= pTo) {
        newCustomersCount += 1;
        if (trendBuckets) {
          const bKey = getBucketKeyForDate(prof.acquiredDate, granularity);
          const b = trendBuckets.get(bKey);
          if (b) b.newCustomers += 1;
        }
      }
    }

    for (const item of enrichedOrders) {
      const { meta, prof } = item;
      const d = meta.localDate;
      if (!d || d < pFrom || d > pTo) continue;
      if (!meta.isRealSale) continue;

      periodRealRevenue += meta.totalAmount;
      periodRealOrders += 1;

      const cur = periodBuyerStats.get(prof.customer_key) || {
        ordersCount: 0,
        revenue: 0,
      };
      cur.ordersCount += 1;
      cur.revenue += meta.totalAmount;
      periodBuyerStats.set(prof.customer_key, cur);

      if (trendBuckets) {
        const bKey = getBucketKeyForDate(d, granularity);
        const b = trendBuckets.get(bKey);
        if (b) {
          b.revenue += meta.totalAmount;
          b.orders += 1;
          b._buyerKeys.add(prof.customer_key);
          b.activeBuyers = b._buyerKeys.size;
        }
      }
    }

    const activeBuyersCount = periodBuyerStats.size;
    let repeatBuyersCount = 0;
    for (const [cKey] of periodBuyerStats.entries()) {
      const prof = profileByKey.get(cKey);
      if (prof && prof.totalOrdersCount >= 2) {
        repeatBuyersCount += 1;
      }
    }

    const repeatRatePercent =
      activeBuyersCount > 0
        ? Math.round((repeatBuyersCount / activeBuyersCount) * 1000) / 10
        : 0;
    const avgRevenuePerBuyer =
      activeBuyersCount > 0 ? Math.round(periodRealRevenue / activeBuyersCount) : 0;

    if (!captureDetails) {
      return {
        activeBuyersCount,
        newCustomersCount,
        repeatBuyersCount,
        repeatRatePercent,
        avgRevenuePerBuyer,
        periodRealRevenue: Math.round(periodRealRevenue),
      };
    }

    const segmentCounts = {
      vip: { id: "vip", label: "VIP mijozlar", count: 0, revenue: 0, desc: "3+ buyurtma yoki 5 mln+ so‘m" },
      loyal: { id: "loyal", label: "Doimiy mijozlar", count: 0, revenue: 0, desc: "2+ tasdiqlangan xarid" },
      one_time: { id: "one_time", label: "Yangi / 1 martalik", count: 0, revenue: 0, desc: "1 ta tasdiqlangan xarid" },
      at_risk: { id: "at_risk", label: "Xavf ostida (60+ kun)", count: 0, revenue: 0, desc: "Oxirgi xariddan 60+ kun o‘tgan" },
      no_purchase: { id: "no_purchase", label: "Xarid qilmaganlar", count: 0, revenue: 0, desc: "Hali tasdiqlangan xaridi yo‘q" },
    };

    const regionMap = new Map();
    const allCustomersList = [];

    for (const prof of profileByKey.values()) {
      const pStat = periodBuyerStats.get(prof.customer_key) || { ordersCount: 0, revenue: 0 };
      const daysSinceLastOrder = prof.lastOrderDate
        ? Math.max(diffDaysInclusive(prof.lastOrderDate, range.todayStr) - 1, 0)
        : null;

      let segmentId = "no_purchase";
      let segmentLabel = "Xarid qilmagan";

      if (prof.totalOrdersCount === 0) {
        segmentId = "no_purchase";
        segmentLabel = "Xarid qilmagan";
      } else if (daysSinceLastOrder !== null && daysSinceLastOrder > 60) {
        segmentId = "at_risk";
        segmentLabel = "Xavf ostida (60+ kun)";
      } else if (prof.totalOrdersCount >= 3 || prof.totalLifetimeRevenue >= 5_000_000) {
        segmentId = "vip";
        segmentLabel = "VIP mijoz";
      } else if (prof.totalOrdersCount >= 2) {
        segmentId = "loyal";
        segmentLabel = "Doimiy mijoz";
      } else {
        segmentId = "one_time";
        segmentLabel = "Yangi / 1 martalik";
      }

      if (segmentCounts[segmentId]) {
        segmentCounts[segmentId].count += 1;
        segmentCounts[segmentId].revenue += pStat.revenue;
      }

      const regName = prof.region || "Ko‘rsatilmagan";
      const regEntry = regionMap.get(regName) || {
        region: regName,
        customersCount: 0,
        activeBuyersCount: 0,
        ordersCount: 0,
        revenue: 0,
      };
      regEntry.customersCount += 1;
      if (pStat.ordersCount > 0) {
        regEntry.activeBuyersCount += 1;
        regEntry.ordersCount += pStat.ordersCount;
        regEntry.revenue += pStat.revenue;
      }
      regionMap.set(regName, regEntry);

      let topProductName = "—";
      let maxProdQty = 0;
      for (const [pName, q] of prof.productFreq.entries()) {
        if (q > maxProdQty) {
          maxProdQty = q;
          topProductName = pName;
        }
      }

      const avgCheck =
        prof.totalOrdersCount > 0
          ? Math.round(prof.totalLifetimeRevenue / prof.totalOrdersCount)
          : 0;

      allCustomersList.push({
        customer_key: prof.customer_key,
        name: prof.name,
        phone: prof.phone,
        region: regName,
        segmentId,
        segmentLabel,
        periodOrdersCount: pStat.ordersCount,
        periodRevenue: Math.round(pStat.revenue),
        totalOrdersCount: prof.totalOrdersCount,
        totalLifetimeRevenue: Math.round(prof.totalLifetimeRevenue),
        averageOrderValue: avgCheck,
        lastOrderDate: prof.lastOrderDate || "—",
        daysSinceLastOrder,
        topProductName,
        cancelledOrdersCount: prof.cancelledOrdersCount,
        sharePercent:
          periodRealRevenue > 0
            ? Math.round((pStat.revenue / periodRealRevenue) * 1000) / 10
            : 0,
      });
    }

    const totalProfiles = profileByKey.size;
    const segmentsSummary = Object.values(segmentCounts).map((s) => ({
      ...s,
      revenue: Math.round(s.revenue),
      sharePercent:
        totalProfiles > 0 ? Math.round((s.count / totalProfiles) * 1000) / 10 : 0,
    }));

    const regionBreakdown = Array.from(regionMap.values())
      .map((r) => ({
        ...r,
        revenue: Math.round(r.revenue),
        sharePercent:
          periodRealRevenue > 0
            ? Math.round((r.revenue / periodRealRevenue) * 1000) / 10
            : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.customersCount - a.customersCount);

    const series = trendBuckets
      ? Array.from(trendBuckets.values()).map((b) => ({
          key: b.key,
          date: b.date,
          label: b.label,
          revenue: Math.round(b.revenue),
          orders: b.orders,
          activeBuyers: b.activeBuyers,
          newCustomers: b.newCustomers,
          averageOrderValue: b.orders > 0 ? Math.round(b.revenue / b.orders) : 0,
        }))
      : [];

    const sortedByPeriodRev = allCustomersList
      .slice()
      .sort(
        (a, b) =>
          b.periodRevenue - a.periodRevenue ||
          b.totalLifetimeRevenue - a.totalLifetimeRevenue ||
          a.name.localeCompare(b.name)
      );

    return {
      activeBuyersCount,
      newCustomersCount,
      repeatBuyersCount,
      repeatRatePercent,
      avgRevenuePerBuyer,
      periodRealRevenue: Math.round(periodRealRevenue),
      periodRealOrders,
      totalRegisteredCustomers: totalProfiles,
      segmentsSummary,
      regionBreakdown,
      series,
      topByRevenue: sortedByPeriodRev.filter((c) => c.totalOrdersCount > 0).slice(0, 20),
      topByOrders: allCustomersList
        .filter((c) => c.totalOrdersCount > 0)
        .slice()
        .sort(
          (a, b) =>
            b.totalOrdersCount - a.totalOrdersCount ||
            b.totalLifetimeRevenue - a.totalLifetimeRevenue
        )
        .slice(0, 20),
      loyalCustomers: allCustomersList
        .filter((c) => c.totalOrdersCount >= 2)
        .slice()
        .sort((a, b) => b.totalLifetimeRevenue - a.totalLifetimeRevenue),
      atRiskCustomers: allCustomersList
        .filter((c) => c.segmentId === "at_risk")
        .slice()
        .sort((a, b) => (b.daysSinceLastOrder || 0) - (a.daysSinceLastOrder || 0)),
      allCustomers: sortedByPeriodRev,
    };
  }

  const current = evaluatePeriodCustomers(range.fromStr, range.toStr, true);
  const previous = evaluatePeriodCustomers(range.prevFromStr, range.prevToStr, false);

  return {
    granularity,
    kpis: {
      activeBuyers: {
        value: current.activeBuyersCount,
        previousValue: previous.activeBuyersCount,
        growth: calcGrowth(current.activeBuyersCount, previous.activeBuyersCount),
        totalRegistered: current.totalRegisteredCustomers,
      },
      newCustomers: {
        value: current.newCustomersCount,
        previousValue: previous.newCustomersCount,
        growth: calcGrowth(current.newCustomersCount, previous.newCustomersCount),
      },
      repeatRate: {
        value: current.repeatRatePercent,
        previousValue: previous.repeatRatePercent,
        repeatBuyersCount: current.repeatBuyersCount,
        growth: calcGrowth(current.repeatRatePercent, previous.repeatRatePercent),
      },
      avgRevenuePerBuyer: {
        value: current.avgRevenuePerBuyer,
        previousValue: previous.avgRevenuePerBuyer,
        growth: calcGrowth(current.avgRevenuePerBuyer, previous.avgRevenuePerBuyer),
      },
    },
    segmentsSummary: current.segmentsSummary,
    regionBreakdown: current.regionBreakdown,
    series: current.series,
    topByRevenue: current.topByRevenue,
    topByOrders: current.topByOrders,
    loyalCustomers: current.loyalCustomers,
    atRiskCustomers: current.atRiskCustomers,
    allCustomers: current.allCustomers,
  };
}

// ============================================================================
// 7-BOSQICH: OMBOR HISOBOTLARI (INVENTORY)
// ============================================================================

function classifyMovementType(rawType) {
  const t = norm(rawType);
  if (
    t === "in" ||
    t === "stock_in" ||
    t === "kirim" ||
    t === "purchase" ||
    t === "return_in" ||
    t === "restock"
  ) {
    return { kind: "inflow", label: "Kirim (Zaxira qo‘shildi)" };
  }
  if (
    t === "out" ||
    t === "stock_out" ||
    t === "chiqim" ||
    t === "sale" ||
    t === "order_out" ||
    t === "write_off"
  ) {
    return { kind: "outflow", label: "Chiqim (Sotuv / Hisobdan chiqarish)" };
  }
  if (
    t === "adjust" ||
    t === "inventory_adjust" ||
    t === "adjustment" ||
    t === "tuzatish" ||
    t === "correction"
  ) {
    return { kind: "adjust", label: "Inventarizatsiya tuzatishi" };
  }
  if (t === "reserve" || t === "allocate" || t === "band") {
    return { kind: "reserve", label: "Buyurtma uchun band qilindi" };
  }
  if (t === "release" || t === "unreserve") {
    return { kind: "release", label: "Banddan bo‘shatildi" };
  }
  return { kind: "other", label: rawType ? String(rawType).trim() : "Ombor amali" };
}

function buildInventoryPayload({
  range,
  granularity,
  products,
  categories,
  stockMovements = [],
  orders = [],
  orderItems = [],
}) {
  const categoryLookup = buildCategoryLookup(categories);
  const productById = new Map();
  const productBySku = new Map();
  const productByName = new Map();

  for (const p of products) {
    const pid = String(p.id);
    productById.set(pid, p);
    if (p.sku) productBySku.set(norm(p.sku), p);
    if (p.name) productByName.set(norm(p.name), p);
  }

  const itemsByOrderId = new Map();
  for (const row of orderItems) {
    const oid = String(row.order_id);
    if (!itemsByOrderId.has(oid)) itemsByOrderId.set(oid, []);
    itemsByOrderId.get(oid).push(row);
  }

  function matchProduct(line) {
    if (line.product_id && productById.has(line.product_id)) {
      return productById.get(line.product_id);
    }
    if (line.sku && productBySku.has(norm(line.sku))) {
      return productBySku.get(norm(line.sku));
    }
    if (line.product_name && productByName.has(norm(line.product_name))) {
      return productByName.get(norm(line.product_name));
    }
    return null;
  }

  // Buyurtmalar asosida sotuv tezligi, davr chiqimi va oxirgi sotuv sanasini hisoblash
  const last30From = addDaysToDateStr(range.todayStr, -29);
  const periodSoldQtyByPid = new Map();
  const last30SoldQtyByPid = new Map();
  const lastSoldDateByPid = new Map();
  const pendingReservedByPid = new Map();

  let currentSalesOutflowRetail = 0;
  let currentSalesOutflowCost = 0;
  let prevSalesOutflowRetail = 0;

  for (const o of orders) {
    const meta = classifyOrder(o);
    const lines = extractOrderLines(o, itemsByOrderId);
    const d = meta.localDate;

    // Hali yetkazilmagan faol buyurtmalardagi band tovarlar
    if (meta.isActive && !meta.isDelivered) {
      for (const line of lines) {
        const prod = matchProduct(line);
        if (!prod) continue;
        const pid = String(prod.id);
        pendingReservedByPid.set(pid, (pendingReservedByPid.get(pid) || 0) + line.quantity);
      }
    }

    if (!meta.isRealSale) continue;

    for (const line of lines) {
      const prod = matchProduct(line);
      const pid = prod ? String(prod.id) : "";
      const purchasePrice = Number(prod?.purchase_price);
      const hasCost = Number.isFinite(purchasePrice) && purchasePrice > 0;

      if (pid && d) {
        const prevLast = lastSoldDateByPid.get(pid);
        if (!prevLast || d > prevLast) {
          lastSoldDateByPid.set(pid, d);
        }
        if (d >= last30From && d <= range.todayStr) {
          last30SoldQtyByPid.set(pid, (last30SoldQtyByPid.get(pid) || 0) + line.quantity);
        }
        if (d >= range.fromStr && d <= range.toStr) {
          periodSoldQtyByPid.set(pid, (periodSoldQtyByPid.get(pid) || 0) + line.quantity);
        }
      }

      if (d && d >= range.fromStr && d <= range.toStr) {
        currentSalesOutflowRetail += line.total_price;
        if (hasCost) {
          currentSalesOutflowCost += purchasePrice * line.quantity;
        }
      } else if (d && d >= range.prevFromStr && d <= range.prevToStr) {
        prevSalesOutflowRetail += line.total_price;
      }
    }
  }

  // Ombor harakatlari (stock_movements) tahlili
  const movementBuckets = buildSalesBuckets(range.fromStr, range.toStr, granularity);
  let periodInflowQty = 0;
  let periodOutflowQty = 0;
  let periodInflowValue = 0;
  let periodOutflowValue = 0;
  let periodMovementsCount = 0;
  let prevOutflowValueFromMovements = 0;

  const formattedMovements = [];

  for (const mv of stockMovements) {
    const pid = mv.product_id ? String(mv.product_id) : "";
    const prod = pid ? productById.get(pid) : null;
    const rawQty = Number(mv.quantity ?? mv.qty ?? mv.delta ?? 0);
    const absQty = Math.abs(rawQty);
    const classified = classifyMovementType(mv.movement_type || mv.type || mv.action);
    const createdAt = mv.created_at || mv.timestamp || null;
    const localDate = toTashkentDateStr(createdAt);

    const unitCost = Number(mv.unit_cost ?? mv.purchase_price ?? prod?.purchase_price ?? 0);
    const unitRetail =
      Number(prod?.discount_price) > 0
        ? Number(prod.discount_price)
        : Number(prod?.price ?? 0);
    const estValue = absQty * (unitCost > 0 ? unitCost : unitRetail);

    const isInPeriod = localDate && localDate >= range.fromStr && localDate <= range.toStr;
    const isInPrevPeriod =
      localDate && localDate >= range.prevFromStr && localDate <= range.prevToStr;

    if (isInPeriod) {
      periodMovementsCount += 1;
      const bKey = getBucketKeyForDate(localDate, granularity);
      const bucket = movementBuckets.get(bKey);

      if (classified.kind === "inflow" || (classified.kind === "adjust" && rawQty > 0)) {
        periodInflowQty += absQty;
        periodInflowValue += estValue;
        if (bucket) {
          bucket.inflowQty += absQty;
          bucket.inflowValue += estValue;
          bucket.movementsCount += 1;
        }
      } else if (classified.kind === "outflow" || (classified.kind === "adjust" && rawQty < 0)) {
        periodOutflowQty += absQty;
        periodOutflowValue += estValue;
        if (bucket) {
          bucket.outflowQty += absQty;
          bucket.outflowValue += estValue;
          bucket.movementsCount += 1;
        }
      } else if (bucket) {
        bucket.movementsCount += 1;
      }
    } else if (isInPrevPeriod) {
      if (classified.kind === "outflow" || (classified.kind === "adjust" && rawQty < 0)) {
        prevOutflowValueFromMovements += estValue;
      }
    }

    formattedMovements.push({
      id: String(mv.id ?? `${pid}_${createdAt}_${formattedMovements.length}`),
      createdAt,
      localDate,
      createdAtFormatted: formatTashkentDateTime(createdAt),
      product_id: pid,
      productName: prod?.name || mv.product_name || "Mahsulot",
      sku: prod?.sku || mv.sku || "—",
      unit: prod?.unit || mv.unit || "dona",
      kind: classified.kind,
      typeLabel: classified.label,
      quantity: Math.round(rawQty * 1000) / 1000,
      absQuantity: Math.round(absQty * 1000) / 1000,
      previousStock:
        mv.previous_stock !== undefined && mv.previous_stock !== null
          ? Number(mv.previous_stock)
          : null,
      newStock:
        mv.new_stock !== undefined && mv.new_stock !== null ? Number(mv.new_stock) : null,
      estimatedValue: Math.round(estValue),
      reason: String(mv.reason || mv.note || mv.notes || mv.reference_type || "—").trim(),
      isInPeriod: Boolean(isInPeriod),
    });
  }

  formattedMovements.sort((a, b) => {
    const ta = Date.parse(a.createdAt || 0) || 0;
    const tb = Date.parse(b.createdAt || 0) || 0;
    return tb - ta;
  });

  // Har bir mahsulotning joriy ombor holatini tahlil qilish
  let totalRetailValue = 0;
  let totalCostValue = 0;
  let costCoveredProductsCount = 0;
  let totalStockUnits = 0;
  let totalReservedUnits = 0;

  let healthyCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let deadStockCount = 0;

  const categoryAgg = new Map();
  const allInventoryItems = [];

  for (const p of products) {
    const pid = String(p.id);
    const catName = resolveCategoryName(extractRawProductCategory(p), categoryLookup);
    const stockQty = Math.max(Number(p.stock_quantity ?? 0), 0);
    const dbReserved = Math.max(Number(p.reserved_quantity ?? 0), 0);
    const orderReserved = pendingReservedByPid.get(pid) || 0;
    const reservedQty = dbReserved > 0 ? dbReserved : orderReserved;
    const availableQty = Math.max(stockQty - reservedQty, 0);
    const minStock = Math.max(Number(p.min_stock ?? 0), 0);

    const salePrice =
      Number(p.discount_price) > 0 ? Number(p.discount_price) : Number(p.price || 0);
    const purchasePrice = Number(p.purchase_price);
    const hasCost = Number.isFinite(purchasePrice) && purchasePrice > 0;

    const retailVal = stockQty * salePrice;
    const costVal = hasCost ? stockQty * purchasePrice : 0;

    totalRetailValue += retailVal;
    totalStockUnits += stockQty;
    totalReservedUnits += reservedQty;
    if (hasCost) {
      totalCostValue += costVal;
      costCoveredProductsCount += 1;
    }

    const soldInPeriod = periodSoldQtyByPid.get(pid) || 0;
    const soldInLast30 = last30SoldQtyByPid.get(pid) || 0;
    const lastSoldDate = lastSoldDateByPid.get(pid) || null;
    const daysSinceLastSale = lastSoldDate
      ? Math.max(diffDaysInclusive(lastSoldDate, range.todayStr) - 1, 0)
      : null;

    const dailyVelocity =
      soldInPeriod > 0
        ? soldInPeriod / range.days
        : soldInLast30 > 0
        ? soldInLast30 / 30
        : 0;

    const daysOfSupply =
      dailyVelocity > 0 ? Math.round((availableQty / dailyVelocity) * 10) / 10 : null;

    let stockStatus = "healthy";
    let stockStatusLabel = "Yetarli qoldiq";

    if (stockQty <= 0) {
      stockStatus = "out_of_stock";
      stockStatusLabel = "Tugagan (0)";
      outOfStockCount += 1;
    } else if (minStock > 0 && availableQty <= minStock) {
      stockStatus = "low_stock";
      stockStatusLabel = "Kam qoldiq";
      lowStockCount += 1;
    } else if (
      soldInLast30 === 0 &&
      (daysSinceLastSale === null || daysSinceLastSale > 60)
    ) {
      stockStatus = "dead_stock";
      stockStatusLabel = "Harakatsiz zaxira";
      deadStockCount += 1;
      healthyCount += 1;
    } else {
      healthyCount += 1;
    }

    const catRow = categoryAgg.get(catName) || {
      category: catName,
      productsCount: 0,
      inStockCount: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      totalStockQty: 0,
      reservedQty: 0,
      retailValue: 0,
      costValue: 0,
    };
    catRow.productsCount += 1;
    if (stockQty > 0) catRow.inStockCount += 1;
    if (stockStatus === "low_stock") catRow.lowStockCount += 1;
    if (stockStatus === "out_of_stock") catRow.outOfStockCount += 1;
    catRow.totalStockQty += stockQty;
    catRow.reservedQty += reservedQty;
    catRow.retailValue += retailVal;
    catRow.costValue += costVal;
    categoryAgg.set(catName, catRow);

    allInventoryItems.push({
      product_id: pid,
      name: p.name || "Nomsiz mahsulot",
      sku: p.sku || "—",
      category: catName,
      unit: p.unit || "dona",
      stockQuantity: Math.round(stockQty * 1000) / 1000,
      reservedQuantity: Math.round(reservedQty * 1000) / 1000,
      availableQuantity: Math.round(availableQty * 1000) / 1000,
      minStock: Math.round(minStock * 1000) / 1000,
      salePrice: Math.round(salePrice),
      purchasePrice: hasCost ? Math.round(purchasePrice) : null,
      retailValue: Math.round(retailVal),
      costValue: hasCost ? Math.round(costVal) : null,
      soldInPeriod: Math.round(soldInPeriod * 1000) / 1000,
      dailyVelocity: Math.round(dailyVelocity * 100) / 100,
      daysOfSupply,
      lastSoldDate: lastSoldDate || "—",
      daysSinceLastSale,
      stockStatus,
      stockStatusLabel,
    });
  }

  const effectiveOutflowValue =
    periodOutflowValue > 0 ? periodOutflowValue : currentSalesOutflowRetail;
  const effectivePrevOutflowValue =
    prevOutflowValueFromMovements > 0
      ? prevOutflowValueFromMovements
      : prevSalesOutflowRetail;

  const lowStockItems = allInventoryItems
    .filter((i) => i.stockStatus === "out_of_stock" || i.stockStatus === "low_stock")
    .sort((a, b) => {
      if (a.stockStatus !== b.stockStatus) {
        return a.stockStatus === "out_of_stock" ? -1 : 1;
      }
      const da = a.daysOfSupply ?? 9999;
      const db = b.daysOfSupply ?? 9999;
      return da - db || a.availableQuantity - b.availableQuantity;
    });

  const deadStockItems = allInventoryItems
    .filter((i) => i.stockStatus === "dead_stock")
    .sort((a, b) => b.retailValue - a.retailValue);

  const categoryBreakdown = Array.from(categoryAgg.values())
    .map((c) => ({
      ...c,
      totalStockQty: Math.round(c.totalStockQty * 1000) / 1000,
      reservedQty: Math.round(c.reservedQty * 1000) / 1000,
      retailValue: Math.round(c.retailValue),
      costValue: Math.round(c.costValue),
      sharePercent:
        totalRetailValue > 0
          ? Math.round((c.retailValue / totalRetailValue) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.retailValue - a.retailValue || b.productsCount - a.productsCount);

  const series = Array.from(movementBuckets.values()).map((b) => ({
    key: b.key,
    date: b.date,
    label: b.label,
    inflowQty: Math.round(b.inflowQty * 1000) / 1000,
    outflowQty: Math.round(b.outflowQty * 1000) / 1000,
    inflowValue: Math.round(b.inflowValue),
    outflowValue: Math.round(b.outflowValue),
    movementsCount: b.movementsCount,
  }));

  const periodMovements = formattedMovements.filter((m) => m.isInPeriod);
  const recentMovements = (
    periodMovements.length > 0 ? periodMovements : formattedMovements
  ).slice(0, 100);

  return {
    granularity,
    kpis: {
      retailStockValue: {
        value: Math.round(totalRetailValue),
        totalProductsCount: products.length,
        totalStockUnits: Math.round(totalStockUnits * 100) / 100,
      },
      costStockValue: {
        value: Math.round(totalCostValue),
        coveredProductsCount: costCoveredProductsCount,
        totalProductsCount: products.length,
        potentialGrossProfit: Math.max(Math.round(totalRetailValue - totalCostValue), 0),
      },
      attentionItemsCount: {
        value: lowStockCount + outOfStockCount,
        lowStockCount,
        outOfStockCount,
        deadStockCount,
      },
      periodOutflowValue: {
        value: Math.round(effectiveOutflowValue),
        previousValue: Math.round(effectivePrevOutflowValue),
        growth: calcGrowth(effectiveOutflowValue, effectivePrevOutflowValue),
        salesCostOutflow: Math.round(currentSalesOutflowCost),
        inflowValue: Math.round(periodInflowValue),
        inflowQty: Math.round(periodInflowQty * 100) / 100,
        outflowQty: Math.round(periodOutflowQty * 100) / 100,
        movementsCount: periodMovementsCount,
      },
    },
    healthSummary: {
      healthyCount,
      lowStockCount,
      outOfStockCount,
      deadStockCount,
      totalReservedUnits: Math.round(totalReservedUnits * 100) / 100,
    },
    series,
    categoryBreakdown,
    lowStockItems,
    deadStockItems,
    recentMovements,
    allInventoryItems: allInventoryItems.sort(
      (a, b) => b.retailValue - a.retailValue || a.name.localeCompare(b.name)
    ),
  };
}

// ============================================================================
// 8-BOSQICH: HISOBOTLAR ARXIVI (ARCHIVE & EXPORT LOGGING)
// ============================================================================

function buildArchivePayload({ range, auditLogs = [] }) {
  const entries = [];

  for (const row of auditLogs) {
    const actionNorm = norm(row.action || row.event_type || "");
    const meta = {
      ...parseJsonSafe(row.meta),
      ...parseJsonSafe(row.metadata),
      ...parseJsonSafe(row.payload),
      ...parseJsonSafe(row.details),
    };

    const isAnalyticsExport =
      actionNorm === "analytics_report_export" ||
      actionNorm === "analytics_export" ||
      actionNorm === "export_report" ||
      (meta.module === "analytics" && Boolean(meta.section || meta.reportType));

    if (!isAnalyticsExport) continue;

    const rawSec = String(meta.section || meta.reportType || "overview").trim();
    const section = ALLOWED_SECTIONS.has(rawSec) ? rawSec : "overview";
    const format = String(meta.format || "xlsx").toUpperCase() === "CSV" ? "CSV" : "XLSX";
    const preset = ALLOWED_PRESETS.has(String(meta.preset || ""))
      ? String(meta.preset)
      : "30d";
    const granularity = ALLOWED_GRANULARITIES.has(String(meta.granularity || ""))
      ? String(meta.granularity)
      : "daily";

    const dateFrom = isValidCalendarDate(meta.dateFrom) ? String(meta.dateFrom) : "";
    const dateTo = isValidCalendarDate(meta.dateTo) ? String(meta.dateTo) : "";
    const createdAt = row.created_at || row.timestamp || null;
    const localDate = toTashkentDateStr(createdAt);

    const actorName = String(
      meta.actorName ||
        row.admin_name ||
        row.actor_name ||
        row.admin_email ||
        row.actor_email ||
        "Administrator"
    ).trim();

    const actorEmail = String(
      meta.actorEmail || row.admin_email || row.actor_email || ""
    ).trim();

    entries.push({
      id: String(row.id ?? `${createdAt}_${section}_${entries.length}`),
      createdAt,
      localDate,
      createdAtFormatted: formatTashkentDateTime(createdAt),
      section,
      sectionLabel: meta.sectionLabel || SECTION_LABELS_UZ[section] || section,
      format,
      preset,
      presetLabel: meta.presetLabel || PRESET_LABELS_UZ[preset] || preset,
      granularity,
      dateFrom,
      dateTo,
      periodLabel:
        dateFrom && dateTo
          ? `${formatShortUzDate(dateFrom)} — ${formatShortUzDate(dateTo)} (${dateFrom.slice(0, 4)})`
          : meta.presetLabel || PRESET_LABELS_UZ[preset] || "Tanlangan davr",
      fileName: String(
        meta.fileName ||
          `Bogbon_${section}_${dateTo || localDate || "hisobot"}.${format.toLowerCase()}`
      ),
      rowsCount: Math.max(Number(meta.rowsCount || 0) || 0, 0),
      actorName,
      actorEmail,
    });
  }

  entries.sort((a, b) => {
    const ta = Date.parse(a.createdAt || 0) || 0;
    const tb = Date.parse(b.createdAt || 0) || 0;
    return tb - ta;
  });

  const periodEntries = entries.filter(
    (e) => e.localDate && e.localDate >= range.fromStr && e.localDate <= range.toStr
  );

  const bySectionMap = new Map();
  const uniqueAdmins = new Set();

  for (const item of entries) {
    if (item.actorEmail || item.actorName) {
      uniqueAdmins.add(norm(item.actorEmail || item.actorName));
    }
    const prev = bySectionMap.get(item.section) || {
      section: item.section,
      sectionLabel: item.sectionLabel,
      count: 0,
      lastExportedAt: item.createdAtFormatted,
    };
    prev.count += 1;
    bySectionMap.set(item.section, prev);
  }

  const sectionBreakdown = Array.from(bySectionMap.values())
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      ...s,
      sharePercent:
        entries.length > 0 ? Math.round((s.count / entries.length) * 1000) / 10 : 0,
    }));

  const topSection = sectionBreakdown[0] || null;
  const latestEntry = entries[0] || null;

  return {
    kpis: {
      totalExports: entries.length,
      periodExports: periodEntries.length,
      latestReport: latestEntry
        ? {
            sectionLabel: latestEntry.sectionLabel,
            createdAtFormatted: latestEntry.createdAtFormatted,
            format: latestEntry.format,
          }
        : null,
      mostPopularSection: topSection
        ? {
            sectionLabel: topSection.sectionLabel,
            count: topSection.count,
            sharePercent: topSection.sharePercent,
          }
        : null,
      activeAdminsCount: uniqueAdmins.size,
    },
    sectionBreakdown,
    entries: entries.slice(0, 250),
  };
}

// ============================================================================
// ASOSIY HTTP HANDLER
// ============================================================================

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
      const body = typeof req.body === "string" ? parseJsonSafe(req.body) : req.body || {};
      if (body.action === "log_export") {
        const rawSec = String(body.section || body.reportType || "overview").trim();
        const section = ALLOWED_SECTIONS.has(rawSec) ? rawSec : "overview";
        const format = String(body.format || "xlsx").toUpperCase() === "CSV" ? "CSV" : "XLSX";
        const preset = ALLOWED_PRESETS.has(String(body.preset || ""))
          ? String(body.preset)
          : "30d";
        const granularity = ALLOWED_GRANULARITIES.has(String(body.granularity || ""))
          ? String(body.granularity)
          : "daily";
        const dateFrom = isValidCalendarDate(body.dateFrom) ? String(body.dateFrom) : "";
        const dateTo = isValidCalendarDate(body.dateTo) ? String(body.dateTo) : "";
        const fileName = String(
          body.fileName || `Bogbon_${section}_${dateTo || "hisobot"}.${format.toLowerCase()}`
        )
          .trim()
          .slice(0, 160);
        const rowsCount = Math.max(Number(body.rowsCount || 0) || 0, 0);

        const adminObj = auth.user || auth.admin || {};
        const actorName = String(
          adminObj.full_name ||
            adminObj.name ||
            adminObj.email ||
            auth.email ||
            "Administrator"
        ).trim();
        const actorEmail = String(adminObj.email || auth.email || "").trim();

        const detailsPayload = {
          module: "analytics",
          section,
          reportType: section,
          sectionLabel: SECTION_LABELS_UZ[section] || section,
          format,
          preset,
          presetLabel: PRESET_LABELS_UZ[preset] || preset,
          granularity,
          dateFrom,
          dateTo,
          fileName,
          rowsCount,
          actorName,
          actorEmail,
        };

        await writeAuditLog(auth, {
          action: "analytics_report_export",
          entityType: "analytics",
          entityId: section,
          details: detailsPayload,
        });

        const nowIso = new Date().toISOString();
        return res.status(200).json({
          ok: true,
          entry: {
            id: `log_${Date.now()}`,
            createdAt: nowIso,
            createdAtFormatted: formatTashkentDateTime(nowIso),
            ...detailsPayload,
          },
        });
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

    const rawGranularity = String(query.granularity || "").trim();
    const granularity = ALLOWED_GRANULARITIES.has(rawGranularity)
      ? rawGranularity
      : range.days <= 45
      ? "daily"
      : range.days <= 180
      ? "weekly"
      : "monthly";

    const meta = {
      section,
      granularity,
      timezone: "Asia/Tashkent",
      preset: range.preset,
      period: { from: range.fromStr, to: range.toStr, days: range.days },
      previousPeriod: { from: range.prevFromStr, to: range.prevToStr, days: range.days },
      generatedAt: new Date(Date.now() + TASHKENT_OFFSET_MS).toISOString().replace("Z", "+05:00"),
    };

    if (section === "sales") {
      const ordersRes = await fetchAllRows(
        supabaseUrl,
        headers,
        "orders?select=*&order=created_at.desc"
      );
      if (!ordersRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Buyurtmalar jadvalini o‘qishda xatolik: ${ordersRes.error}`,
        });
      }

      const payload = buildSalesPayload({
        range,
        granularity,
        orders: ordersRes.rows,
      });

      return res.status(200).json({
        ok: true,
        data: { meta, payload },
      });
    }

    if (section === "products") {
      const selectedProductId = String(query.productId || "").trim();
      const [ordersRes, itemsRes, productsRes, categoriesRes] = await Promise.all([
        fetchAllRows(supabaseUrl, headers, "orders?select=*&order=created_at.desc"),
        fetchAllRows(supabaseUrl, headers, "order_items?select=*"),
        fetchAllRows(supabaseUrl, headers, "products?select=*"),
        fetchAllRows(supabaseUrl, headers, "categories?select=*"),
      ]);

      if (!ordersRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Buyurtmalar jadvalini o‘qishda xatolik: ${ordersRes.error}`,
        });
      }
      if (!productsRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Mahsulotlar jadvalini o‘qishda xatolik: ${productsRes.error}`,
        });
      }

      const payload = buildProductsPayload({
        range,
        granularity,
        selectedProductId,
        orders: ordersRes.rows,
        orderItems: itemsRes.ok ? itemsRes.rows : [],
        products: productsRes.rows,
        categories: categoriesRes.ok ? categoriesRes.rows : [],
      });

      return res.status(200).json({
        ok: true,
        data: { meta, payload },
      });
    }

    if (section === "customers") {
      const [ordersRes, itemsRes, customersRes] = await Promise.all([
        fetchAllRows(supabaseUrl, headers, "orders?select=*&order=created_at.desc"),
        fetchAllRows(supabaseUrl, headers, "order_items?select=*"),
        fetchAllRows(supabaseUrl, headers, "customers?select=*"),
      ]);

      if (!ordersRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Buyurtmalar jadvalini o‘qishda xatolik: ${ordersRes.error}`,
        });
      }

      const payload = buildCustomersPayload({
        range,
        granularity,
        orders: ordersRes.rows,
        orderItems: itemsRes.ok ? itemsRes.rows : [],
        customers: customersRes.ok ? customersRes.rows : [],
      });

      return res.status(200).json({
        ok: true,
        data: { meta, payload },
      });
    }

    if (section === "inventory") {
      const [productsRes, categoriesRes, movementsRes, ordersRes, itemsRes] = await Promise.all([
        fetchAllRows(supabaseUrl, headers, "products?select=*"),
        fetchAllRows(supabaseUrl, headers, "categories?select=*"),
        fetchAllRows(supabaseUrl, headers, "stock_movements?select=*&order=created_at.desc"),
        fetchAllRows(supabaseUrl, headers, "orders?select=*&order=created_at.desc"),
        fetchAllRows(supabaseUrl, headers, "order_items?select=*"),
      ]);

      if (!productsRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Mahsulotlar jadvalini o‘qishda xatolik: ${productsRes.error}`,
        });
      }

      const payload = buildInventoryPayload({
        range,
        granularity,
        products: productsRes.rows,
        categories: categoriesRes.ok ? categoriesRes.rows : [],
        stockMovements: movementsRes.ok ? movementsRes.rows : [],
        orders: ordersRes.ok ? ordersRes.rows : [],
        orderItems: itemsRes.ok ? itemsRes.rows : [],
      });

      return res.status(200).json({
        ok: true,
        data: { meta, payload },
      });
    }

    if (section === "archive") {
      const logsRes = await fetchAllRows(
        supabaseUrl,
        headers,
        "audit_logs?select=*&order=created_at.desc"
      );

      const payload = buildArchivePayload({
        range,
        auditLogs: logsRes.ok ? logsRes.rows : [],
      });

      return res.status(200).json({
        ok: true,
        data: { meta, payload },
      });
    }

    if (section === "full_report") {
      const [
        ordersRes,
        itemsRes,
        productsRes,
        categoriesRes,
        customersRes,
        movementsRes,
      ] = await Promise.all([
        fetchAllRows(supabaseUrl, headers, "orders?select=*&order=created_at.desc"),
        fetchAllRows(supabaseUrl, headers, "order_items?select=*"),
        fetchAllRows(supabaseUrl, headers, "products?select=*"),
        fetchAllRows(supabaseUrl, headers, "categories?select=*"),
        fetchAllRows(supabaseUrl, headers, "customers?select=*"),
        fetchAllRows(supabaseUrl, headers, "stock_movements?select=*&order=created_at.desc"),
      ]);

      if (!ordersRes.ok) {
        return res.status(500).json({
          ok: false,
          error: `Buyurtmalar jadvalini o‘qishda xatolik: ${ordersRes.error}`,
        });
      }

      const orders = ordersRes.rows;
      const orderItems = itemsRes.ok ? itemsRes.rows : [];
      const products = productsRes.ok ? productsRes.rows : [];
      const categories = categoriesRes.ok ? categoriesRes.rows : [];
      const customers = customersRes.ok ? customersRes.rows : [];
      const stockMovements = movementsRes.ok ? movementsRes.rows : [];

      return res.status(200).json({
        ok: true,
        data: {
          meta,
          overview: buildOverviewPayload({
            range,
            orders,
            orderItems,
            products,
            categories,
            customers,
          }),
          sales: buildSalesPayload({
            range,
            granularity,
            orders,
          }),
          products: buildProductsPayload({
            range,
            granularity,
            selectedProductId: "",
            orders,
            orderItems,
            products,
            categories,
          }),
          customers: buildCustomersPayload({
            range,
            granularity,
            orders,
            orderItems,
            customers,
          }),
          inventory: buildInventoryPayload({
            range,
            granularity,
            products,
            categories,
            stockMovements,
            orders,
            orderItems,
          }),
        },
      });
    }

    const [ordersRes, itemsRes, productsRes, categoriesRes, customersRes] = await Promise.all([
      fetchAllRows(supabaseUrl, headers, "orders?select=*&order=created_at.desc"),
      fetchAllRows(supabaseUrl, headers, "order_items?select=*"),
      fetchAllRows(supabaseUrl, headers, "products?select=*"),
      fetchAllRows(supabaseUrl, headers, "categories?select=*"),
      fetchAllRows(supabaseUrl, headers, "customers?select=*"),
    ]);

    if (!ordersRes.ok) {
      return res.status(500).json({
        ok: false,
        error: `Buyurtmalar jadvalini o‘qishda xatolik: ${ordersRes.error}`,
      });
    }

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
