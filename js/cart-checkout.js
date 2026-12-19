// js/cart-checkout.js
// Bogbon Agromarket — Savatdan Telegram yoki Sayt orqali buyurtma rasmiylashtirish

(function () {
  const CART_KEYS = ["bogbon_cart_v2", "bogbon_cart", "cart", "bogbonCart"];

  function getSupabaseClient() {
    return (
      window.supabaseClient ||
      window.sb ||
      window._supabase ||
      (window.supabase && typeof window.supabase.from === "function" ? window.supabase : null)
    );
  }

  function parseUnitPrice(item) {
    const candidates = [item.discount_price, item.priceNum, item.price];
    for (const val of candidates) {
      if (val === null || val === undefined || val === "") continue;
      if (typeof val === "number") {
        if (Number.isFinite(val) && val > 0) return val;
        continue;
      }
      const cleaned = String(val).replace(/\s+/g, "").replace(/[^\d.]/g, "");
      const num = parseFloat(cleaned);
      if (Number.isFinite(num) && num > 0) return num;
    }
    return 0;
  }

  function getCartItems() {
    // 1. localStorage (catalog.js -> bogbon_cart_v2 ustuvor)
    for (const key of CART_KEYS) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (_) {}
    }

    // 2. Global massivlar (fallback)
    if (Array.isArray(window.cart) && window.cart.length > 0) return window.cart;
    if (Array.isArray(window.bogbonCart) && window.bogbonCart.length > 0) return window.bogbonCart;

    return [];
  }

  function clearBogbonCart() {
    // catalog.js dagi asl clearCart() xotiradagi cart massivini ham tozalaydi
    if (typeof window.clearCart === "function") {
      try {
        window.clearCart();
      } catch (_) {}
    }

    CART_KEYS.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (_) {}
    });

    if (Array.isArray(window.cart)) window.cart = [];
    if (Array.isArray(window.bogbonCart)) window.bogbonCart = [];
    if (typeof window.syncCartBadges === "function") window.syncCartBadges();
    if (typeof window.renderCartDrawer === "function") window.renderCartDrawer();
  }

  function setBtnLoading(mode, loading) {
    const btn = document.getElementById(mode === "telegram" ? "btnOrderTelegram" : "btnOrderSite");
    if (!btn) return;
    btn.disabled = loading;
    btn.style.opacity = loading ? "0.7" : "1";
    btn.style.pointerEvents = loading ? "none" : "";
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

    setBtnLoading(mode, true);
    try {
      let user = null;
      if (client.auth?.getSession) {
        const { data: sessionData } = await client.auth.getSession();
        user = sessionData?.session?.user || null;
      }

      // "Sayt orqali" bosilganda login qilmagan bo'lsa -> Login sahifasiga
      if (mode === "site" && !user) {
        localStorage.setItem("bogbon_pending_checkout", "1");
        window.location.href = "/account/login.html?redirect=/account/dashboard.html%23orders";
        return;
      }

      const normalizedItems = items.map((it) => {
        const qtyRaw = Number(it.qty ?? it.quantity ?? 1);
        const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1;
        const price = parseUnitPrice(it);
        return {
          product_id: it.product_id || it.id || null,
          name: it.name || it.product_name || "Mahsulot",
          quantity: qty,
          price,
          unit: it.unit || it.weight || "dona",
          total_price: qty * price,
          image_url: it.image_url || it.img || null,
        };
      });

      const totalAmount = normalizedItems.reduce((s, x) => s + x.total_price, 0);

      // 1. Buyurtmani Supabase orders jadvaliga saqlash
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
        console.error("Supabase order insert xatosi:", error);
        const errDetail = error?.message || "Buyurtmani bazaga saqlab bo‘lmadi.";
        throw new Error(error?.code ? `${errDetail} (${error.code})` : errDetail);
      }

      // 2. "Telegram orqali" — Vercel API (/api/admin/dashboard) orqali Telegramga yuborish
      if (mode === "telegram") {
        let tgRes = null;
        let tgJson = null;
        try {
          tgRes = await fetch("/api/admin/dashboard", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "notify_telegram",
              order_id: createdOrder.id,
            }),
          });
          tgJson = await tgRes.json().catch(() => null);
        } catch (netErr) {
          console.error("Telegram API tarmoq xatosi:", netErr);
        }

        clearBogbonCart();

        if (tgRes?.ok && tgJson?.ok) {
          alert("Buyurtmangiz qabul qilindi va Telegram orqali yuborildi!");
        } else {
          const reason =
            tgJson?.error ||
            tgJson?.telegram?.description ||
            (tgRes ? `HTTP ${tgRes.status}` : "Server bilan aloqa uzildi");
          console.error("Telegram yuborish xatosi:", tgJson || tgRes);
          alert("Buyurtma bazaga saqlandi, lekin Telegramga yuborishda xatolik: " + reason);
        }
        return;
      }

      // 3. "Sayt orqali" — Buyurtmalarim bo'limiga yo'naltirish
      clearBogbonCart();
      window.location.href = "/account/dashboard.html#orders";
    } catch (err) {
      console.error("Checkout xatosi:", err);
      alert(err?.message || "Xatolik yuz berdi. Qayta urinib ko‘ring.");
    } finally {
      setBtnLoading(mode, false);
    }
  };
})();
