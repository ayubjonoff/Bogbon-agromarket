// js/cart-checkout.js
// Bogbon Agromarket — Savatdan Telegram yoki Sayt orqali buyurtma rasmiylashtirish

function getSupabaseClient() {
  return (
    window.supabaseClient ||
    window.sb ||
    window._supabase ||
    (window.supabase && typeof window.supabase.from === "function" ? window.supabase : null)
  );
}

function getCartItems() {
  // Loyihadagi mavjud savat o'zgaruvchisi yoki localStorage'dan o'qish
  if (Array.isArray(window.cart) && window.cart.length > 0) return window.cart;
  if (Array.isArray(window.bogbonCart) && window.bogbonCart.length > 0) return window.bogbonCart;

  const keys = ["bogbon_cart", "cart", "bogbonCart"];
  for (const key of keys) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (_) {}
  }
  return [];
}

function clearCart() {
  if (Array.isArray(window.cart)) window.cart = [];
  if (Array.isArray(window.bogbonCart)) window.bogbonCart = [];
  ["bogbon_cart", "cart", "bogbonCart"].forEach((k) => localStorage.removeItem(k));
  if (typeof window.renderCart === "function") window.renderCart();
  if (typeof window.updateCartUI === "function") window.updateCartUI();
}

function setBtnLoading(mode, loading) {
  const btn = document.getElementById(mode === "telegram" ? "btnOrderTelegram" : "btnOrderSite");
  if (!btn) return;
  btn.disabled = loading;
  btn.style.opacity = loading ? "0.7" : "1";
}

window.handleBogbonCheckout = async function (mode = "telegram") {
  const name = document.getElementById("custName")?.value?.trim() || "";
  const phone = document.getElementById("custPhone")?.value?.trim() || "";
  const items = getCartItems();

  if (items.length === 0) {
    alert("Savat bo‘sh. Avval mahsulot tanlang.");
    return;
  }

  if (!phone) {
    alert("Iltimos, telefon raqamingizni kiriting.");
    document.getElementById("custPhone")?.focus();
    return;
  }

  const client = getSupabaseClient();
  if (!client) {
    alert("Tizim bilan aloqa (Supabase) topilmadi. Sahifani yangilab ko‘ring.");
    return;
  }

  const { data: sessionData } = client.auth?.getSession
    ? await client.auth.getSession()
    : { data: null };
  const user = sessionData?.session?.user || null;

  // "Sayt orqali" bosilganda login qilmagan bo'lsa -> Login sahifasiga
  if (mode === "site" && !user) {
    localStorage.setItem("bogbon_pending_checkout", "1");
    window.location.href = "/account/login.html?redirect=/account/dashboard.html%23orders";
    return;
  }

  const normalizedItems = items.map((it) => {
    const qty = Number(it.quantity || it.qty || 1);
    const price = Number(it.price || it.discount_price || 0);
    return {
      product_id: it.product_id || it.id || null,
      name: it.name || it.product_name || "Mahsulot",
      quantity: qty,
      price,
      unit: it.unit || "dona",
      total_price: qty * price,
      image_url: it.image_url || it.img || null,
    };
  });

  const totalAmount = normalizedItems.reduce((s, x) => s + x.total_price, 0);

  setBtnLoading(mode, true);
  try {
    // 1. Buyurtmani bazaga saqlash (Admin Dashboardga tushadi)
    const { data: createdOrder, error } = await client
      .from("orders")
      .insert({
        user_id: user?.id || null,
        customer_name: name || user?.user_metadata?.full_name || null,
        customer_phone: phone,
        status: "new",
        payment_status: "pending",
        payment_method: "cash",
        subtotal: totalAmount,
        total_amount: totalAmount,
        items: normalizedItems,
      })
      .select("id")
      .single();

    if (error || !createdOrder?.id) {
      throw new Error(error?.message || "Buyurtmani saqlashda xatolik yuz berdi.");
    }

    // 2. Agar "Telegram orqali" tanlangan bo'lsa — Vercel API (/api/admin/dashboard) orqali Telegramga yuborish
    if (mode === "telegram") {
      const tgRes = await fetch("/api/admin/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "notify_telegram",
          order_id: createdOrder.id,
        }),
      });
      const tgJson = await tgRes.json().catch(() => null);

      clearCart();
      if (tgRes.ok && tgJson?.ok) {
        alert("Buyurtmangiz qabul qilindi va Telegram orqali yuborildi!");
      } else {
        alert(
          "Buyurtmangiz bazaga saqlandi, lekin Telegramga xabar yuborishda muammo bo‘ldi: " +
            (tgJson?.error || `HTTP ${tgRes.status}`)
        );
      }
      return;
    }

    // 3. Agar "Sayt orqali" tanlangan bo'lsa — Buyurtmalarim bo'limiga o'tish
    clearCart();
    window.location.href = "/account/dashboard.html#orders";
  } catch (err) {
    alert(err?.message || "Xatolik yuz berdi. Qayta urinib ko‘ring.");
  } finally {
    setBtnLoading(mode, false);
  }
};
