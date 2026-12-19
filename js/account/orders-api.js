// js/account/orders-api.js
// Bogbon Smart Farmer — Customer API bilan xavfsiz ishlash moduli

function extractErrorMessage(json, fallback) {
  if (!json) return fallback;
  if (typeof json.error === "string" && json.error.trim()) return json.error;
  if (typeof json.error?.message === "string" && json.error.message.trim()) return json.error.message;
  if (typeof json.message === "string" && json.message.trim()) return json.message;
  return fallback;
}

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

  const res = await fetch("/api/admin/dashboard?scope=my", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(extractErrorMessage(json, `Buyurtmalarni yuklashda xatolik (${res.status}).`));
  }

  return json.data;
}

export async function fetchOrderDetail(orderId) {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Sessiya topilmadi. Qayta kiring.");
  }

  const res = await fetch(`/api/admin/dashboard?scope=my&id=${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(extractErrorMessage(json, `Buyurtma tafsilotlarini yuklab bo‘lmadi (${res.status}).`));
  }

  return json.data;
}
