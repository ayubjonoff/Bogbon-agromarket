// lib/orders/my-orders.js
// Bogbon Smart Farmer — Mijozning shaxsiy buyurtmalari va tafsilotlari API (ESM)
// Xavfsizlik: Faqat autentifikatsiyadan o'tgan foydalanuvchining o'z buyurtmalari qaytariladi.
export async function handleMyOrders(req, res) {
  const VALID_STATUSES = ["new", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  const VALID_PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

  function normalizeStatus(raw) {
    const s = String(raw || "new").trim().toLowerCase();
    if (s === "yangi" || s === "") return "new";
    if (s === "tasdiqlangan") return "confirmed";
    if (s === "tayyorlanmoqda" || s === "jarayonda") return "processing";
    if (s === "yetkazib berilmoqda" || s === "yolda") return "shipped";
    if (s === "yetkazib berildi" || s === "yakunlangan") return "delivered";
    if (s === "bekor qilingan" || s === "bekor qilindi") return "cancelled";
    return VALID_STATUSES.includes(s) ? s : "new";
  }

  function normalizePaymentStatus(raw) {
    const s = String(raw || "pending").trim().toLowerCase();
    if (s === "unpaid" || s === "kutilmoqda" || s === "") return "pending";
    if (s === "tolangan") return "paid";
    if (s === "muvaffaqiyatsiz") return "failed";
    if (s === "qaytarilgan") return "refunded";
    return VALID_PAYMENT_STATUSES.includes(s) ? s : "pending";
  }

  function isOwner(order, user, customerIds) {
    if (!order || !user) return false;
    if (order.user_id && String(order.user_id) === String(user.id)) return true;
    if (order.customer_id && customerIds.has(String(order.customer_id))) return true;
    const userEmail = String(user.email || "").trim().toLowerCase();
    if (userEmail && order.customer_email && String(order.customer_email).trim().toLowerCase() === userEmail) {
      return true;
    }
    const userPhone = String(user.phone || user.user_metadata?.phone || "").replace(/\D/g, "");
    const orderPhone = String(order.customer_phone || "").replace(/\D/g, "");
    if (userPhone.length >= 9 && orderPhone.length >= 9 && orderPhone.endsWith(userPhone.slice(-9))) {
      return true;
    }
    return false;
  }

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Faqat GET so‘roviga ruxsat berilgan." });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || serviceRoleKey;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ ok: false, error: "Server konfiguratsiyasi to‘liq emas." });
  }

  // 1. Authorization tokenni tekshirish
  const authHeader = String(req.headers.authorization || "");
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return res.status(401).json({ ok: false, error: "Avval tizimga kiring." });
  }

  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!userRes.ok) {
      return res.status(401).json({ ok: false, error: "Sessiya muddati tugagan. Qayta kiring." });
    }

    const user = await userRes.json();
    if (!user?.id) {
      return res.status(401).json({ ok: false, error: "Foydalanuvchi aniqlanmadi." });
    }

    const srvHeaders = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    };

    // 2. Foydalanuvchiga bog'langan customer_id larni topish (mavjud bo'lsa)
    const customerIds = new Set();
    const custFilters = [];
    if (user.email) custFilters.push(`email.eq.${encodeURIComponent(user.email)}`);
    const rawPhone = String(user.phone || user.user_metadata?.phone || "").trim();
    if (rawPhone) custFilters.push(`phone.eq.${encodeURIComponent(rawPhone)}`);

    if (custFilters.length > 0) {
      const custRes = await fetch(
        `${supabaseUrl}/rest/v1/customers?or=(${custFilters.join(",")})&select=id&limit=10`,
        { headers: srvHeaders }
      );
      if (custRes.ok) {
        const custRows = await custRes.json();
        if (Array.isArray(custRows)) {
          custRows.forEach((c) => c?.id && customerIds.add(String(c.id)));
        }
      }
    }

    const { id = "" } = req.query || {};

    // 3A. Bitta buyurtmaning to'liq tafsilotlari (owner verification bilan)
    if (id) {
      const [orderRes, itemsRes, historyRes, paymentsRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*&limit=1`, { headers: srvHeaders }),
        fetch(`${supabaseUrl}/rest/v1/order_items?order_id=eq.${encodeURIComponent(id)}&select=*&order=id.asc`, { headers: srvHeaders }),
        fetch(`${supabaseUrl}/rest/v1/order_status_history?order_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.asc`, { headers: srvHeaders }),
        fetch(`${supabaseUrl}/rest/v1/payments?order_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.desc`, { headers: srvHeaders }),
      ]);

      const orderRows = orderRes.ok ? await orderRes.json() : [];
      const order = Array.isArray(orderRows) ? orderRows[0] : null;
      if (!order) {
        return res.status(404).json({ ok: false, error: "Buyurtma topilmadi." });
      }

      if (!isOwner(order, user, customerIds)) {
        return res.status(403).json({ ok: false, error: "Bu buyurtmani ko‘rish huquqingiz yo‘q." });
      }

      const rawItems = itemsRes.ok ? await itemsRes.json() : [];
      const history = historyRes.ok ? await historyRes.json() : [];
      const payments = paymentsRes.ok ? await paymentsRes.json() : [];

      let items = rawItems;
      if ((!items || items.length === 0) && Array.isArray(order.items)) {
        items = order.items.map((el, idx) => ({
          id: `legacy-${idx}`,
          order_id: order.id,
          product_id: el.product_id || el.id || null,
          product_name: el.name || "Mahsulot",
          quantity: Number(el.quantity || el.qty || 1),
          unit: el.unit || "dona",
          unit_price: Number(el.price || 0),
          total_price: Number(el.quantity || el.qty || 1) * Number(el.price || 0),
        }));
      }

      const productIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))];
      let productMap = new Map();
      if (productIds.length > 0) {
        const inList = productIds.map((pid) => `"${String(pid).replace(/"/g, "")}"`).join(",");
        const prodRes = await fetch(
          `${supabaseUrl}/rest/v1/products?id=in.(${encodeURIComponent(inList)})&select=id,image_url,unit`,
          { headers: srvHeaders }
        );
        if (prodRes.ok) {
          const prods = await prodRes.json();
          productMap = new Map(prods.map((p) => [String(p.id), p]));
        }
      }

      const enrichedItems = items.map((it) => {
        const prod = it.product_id ? productMap.get(String(it.product_id)) : null;
        return {
          ...it,
          image_url: prod?.image_url || it.image_url || null,
          unit: it.unit || prod?.unit || "dona",
        };
      });

      const subtotal = Number(order.subtotal || 0) || enrichedItems.reduce((s, x) => s + Number(x.total_price || 0), 0);
      const discountAmount = Number(order.discount_amount || 0);
      const deliveryAmount = Number(order.delivery_amount || 0);
      const totalAmount = Number(order.total_amount || Math.max(subtotal - discountAmount + deliveryAmount, 0));

      return res.status(200).json({
        ok: true,
        data: {
          order: {
            id: order.id,
            order_number: order.order_number || `BGB-${String(order.id).padStart(5, "0")}`,
            created_at: order.created_at,
            updated_at: order.updated_at,
            status: normalizeStatus(order.status),
            payment_status: normalizePaymentStatus(order.payment_status),
            payment_method: order.payment_method || "cash",
            subtotal,
            discount_amount: discountAmount,
            delivery_amount: deliveryAmount,
            total_amount: totalAmount,
            customer_name: order.customer_name || "",
            customer_phone: order.customer_phone || "",
            region: order.region || "",
            district: order.district || "",
            shipping_address: order.shipping_address || order.delivery_address || order.region || "Ko‘rsatilmagan",
            customer_note: order.customer_note || order.notes || "",
          },
          items: enrichedItems,
          history: Array.isArray(history) ? history : [],
          payments: Array.isArray(payments)
            ? payments.map((p) => ({
                id: p.id,
                amount: Number(p.amount || 0),
                method: p.method || "cash",
                status: normalizePaymentStatus(p.status),
                transaction_ref: p.transaction_ref || null,
                created_at: p.created_at || null,
              }))
            : [],
        },
      });
    }

    // 3B. Foydalanuvchining barcha buyurtmalari ro'yxati
    const allRes = await fetch(
      `${supabaseUrl}/rest/v1/orders?select=*&order=created_at.desc&limit=500`,
      { headers: srvHeaders }
    );
    if (!allRes.ok) {
      return res.status(500).json({ ok: false, error: "Buyurtmalarni yuklab bo‘lmadi." });
    }

    const allOrders = await allRes.json();
    const myOrders = (Array.isArray(allOrders) ? allOrders : []).filter((o) => isOwner(o, user, customerIds));

    if (myOrders.length === 0) {
      return res.status(200).json({
        ok: true,
        data: {
          items: [],
          stats: { total: 0, in_progress: 0, delivered: 0, cancelled: 0, new: 0, confirmed: 0, processing: 0, shipped: 0 },
        },
      });
    }

    // order_items larni biriktirish
    const orderIds = myOrders.map((o) => o.id).join(",");
    const itemsRes = await fetch(
      `${supabaseUrl}/rest/v1/order_items?order_id=in.(${encodeURIComponent(orderIds)})&select=order_id,product_id,product_name,quantity,unit,unit_price,total_price`,
      { headers: srvHeaders }
    );
    const allOrderItems = itemsRes.ok ? await itemsRes.json() : [];

    const productIds = [...new Set((Array.isArray(allOrderItems) ? allOrderItems : []).map((i) => i.product_id).filter(Boolean))];
    let productImgMap = new Map();
    if (productIds.length > 0) {
      const inList = productIds.map((pid) => `"${String(pid).replace(/"/g, "")}"`).join(",");
      const prodRes = await fetch(
        `${supabaseUrl}/rest/v1/products?id=in.(${encodeURIComponent(inList)})&select=id,image_url`,
        { headers: srvHeaders }
      );
      if (prodRes.ok) {
        const prods = await prodRes.json();
        productImgMap = new Map(prods.map((p) => [String(p.id), p.image_url]));
      }
    }

    const itemsByOrder = new Map();
    for (const it of Array.isArray(allOrderItems) ? allOrderItems : []) {
      const oid = String(it.order_id);
      if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
      itemsByOrder.get(oid).push({
        product_id: it.product_id,
        product_name: it.product_name || "Mahsulot",
        quantity: Number(it.quantity || 1),
        image_url: it.product_id ? productImgMap.get(String(it.product_id)) || null : null,
      });
    }

    const normalized = myOrders.map((o) => {
      const status = normalizeStatus(o.status);
      const paymentStatus = normalizePaymentStatus(o.payment_status);
      let previewItems = itemsByOrder.get(String(o.id)) || [];

      if (previewItems.length === 0 && Array.isArray(o.items)) {
        previewItems = o.items.map((el) => ({
          product_id: el.product_id || el.id || null,
          product_name: el.name || "Mahsulot",
          quantity: Number(el.quantity || el.qty || 1),
          image_url: el.image_url || null,
        }));
      }

      return {
        id: o.id,
        order_number: o.order_number || `BGB-${String(o.id).padStart(5, "0")}`,
        created_at: o.created_at,
        status,
        payment_status: paymentStatus,
        payment_method: o.payment_method || "cash",
        total_amount: Number(o.total_amount || 0),
        shipping_address: o.shipping_address || o.delivery_address || o.region || "",
        items_count: previewItems.length,
        total_qty: previewItems.reduce((s, x) => s + Number(x.quantity || 1), 0),
        preview_items: previewItems,
      };
    });

    const stats = {
      total: normalized.length,
      new: normalized.filter((o) => o.status === "new").length,
      confirmed: normalized.filter((o) => o.status === "confirmed").length,
      processing: normalized.filter((o) => o.status === "processing").length,
      shipped: normalized.filter((o) => o.status === "shipped").length,
      delivered: normalized.filter((o) => o.status === "delivered").length,
      cancelled: normalized.filter((o) => o.status === "cancelled").length,
    };
    stats.in_progress = stats.new + stats.confirmed + stats.processing + stats.shipped;

    return res.status(200).json({
      ok: true,
      data: {
        items: normalized,
        stats,
      },
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "Serverda ichki xatolik yuz berdi."),
    });
  }
}
