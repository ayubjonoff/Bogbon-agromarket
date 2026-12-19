// js/account/orders-api.js
// Bogbon Smart Farmer — Customer API bilan xavfsiz ishlash moduli

async function getAccessToken() {
  // Loyihadagi mavjud Supabase client variantlarini tekshirish
  const client =
    window.supabaseClient ||
    window.sb ||
    window._supabase ||
    (window.supabase && typeof window.supabase.auth?.getSession === "function" ? window.supabase : null);

  if (client?.auth?.getSession) {
    const { data } = await client.auth.getSession();
    if (data?.session?.access_token) return data.session.access_token;
  }

  // Fallback: localStorage dagi Supabase auth tokeni
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        if (parsed?.access_token) return parsed.access_token;
        if (parsed?.currentSession?.access_token) return parsed.currentSession.access_token;
      }
    }
  } catch (_) {}

  return "";
}

export async function fetchMyOrders() {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Buyurtmalarni ko‘rish uchun avval tizimga kiring.");
  }

const res = await fetch("/api/admin/orders?scope=my", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || "Buyurtmalarni yuklashda xatolik yuz berdi.");
  }

  return json.data;
}

export async function fetchOrderDetail(orderId) {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sessiya topilmadi. Qayta kiring.");
  }

 const res = await fetch(`/api/admin/orders?scope=my&id=${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || "Buyurtma tafsilotlarini yuklab bo‘lmadi.");
  }

  return json.data;
}
