// api/admin/_customers.js
// Bogbon Admin — Mijozlar va Fermerlar CRM moduli API (ESM)

import { verifyAdminRequest, writeAuditLog } from "./_auth.js";

function normalizeText(val) {
  return String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function phoneDigits(val) {
  return String(val ?? "").replace(/\D/g, "");
}

function isCancelledStatus(raw) {
  const s = normalizeText(raw);
  return s === "cancelled" || s === "bekor qilingan" || s === "bekor qilindi";
}

function isCompletedStatus(raw) {
  const s = normalizeText(raw);
  return s === "delivered" || s === "yetkazib berildi" || s === "yakunlangan";
}

async function safeFetchAll(supabaseUrl, headers, pathWithQuery) {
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
      return [];
    }
    const chunk = await res.json();
    if (!Array.isArray(chunk) || chunk.length === 0) break;
    all = all.concat(chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
  }
  return all;
}

async function parseError(res, fallback) {
  try {
    const data = await res.json();
    return data?.message || data?.error || data?.details || fallback;
  } catch (_) {
    return fallback;
  }
}

function computeOrderStatsForCustomer(customer, allOrders) {
  const matchedMap = new Map();
  const cPhone = phoneDigits(customer.phone);

  for (const o of allOrders) {
    const matchByCustomerId = o.customer_id && String(o.customer_id) === String(customer.id);
    const matchByUserId = customer.user_id && o.user_id && String(o.user_id) === String(customer.user_id);
    const oPhone = phoneDigits(o.customer_phone);
    const matchByPhone = cPhone.length >= 7 && oPhone.length >= 7 && oPhone.slice(-9) === cPhone.slice(-9);

    if (matchByCustomerId || matchByUserId || matchByPhone) {
      matchedMap.set(String(o.id), o);
    }
  }

  const orders = Array.from(matchedMap.values()).sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  );

  let completedOrders = 0;
  let cancelledOrders = 0;
  let totalSpent = 0;

  for (const o of orders) {
    if (isCancelledStatus(o.status)) {
      cancelledOrders += 1;
    } else {
      if (isCompletedStatus(o.status)) {
        completedOrders += 1;
      }
      totalSpent += Number(o.total_amount || 0);
    }
  }

  return {
    orders,
    summary: {
      total_orders: orders.length,
      completed_orders: completedOrders,
      cancelled_orders: cancelledOrders,
      total_spent: Math.round(totalSpent * 100) / 100,
      last_order_date: orders[0]?.created_at || null,
    },
  };
}

export default async function handler(req, res) {
  const isWrite = req.method !== "GET";
  const auth = await verifyAdminRequest(req, {
    requireWrite: isWrite,
    permission: isWrite ? "customers.write" : "customers.read",
  });

  if (!auth.ok) {
    return res.status(auth.status).json({ ok: false, code: auth.code, error: auth.error });
  }

  const { supabaseUrl, headers, user } = auth;

  try {
    // 1. GET — BITTA MIJOZ PROFILI YOKI CRM RO'YXATI
    if (req.method === "GET") {
      const {
        id = "",
        q = "",
        type = "all",
        status = "all",
        region = "all",
        page = "1",
        pageSize = "12",
      } = req.query || {};

      // A. Bitta mijozning 8 bo'limli batafsil profili
      if (id) {
        const [
          custRows,
          roleRows,
          custProfRows,
          farmerProfRows,
          addrRows,
          fieldRows,
          noteRows,
          allOrders,
        ] = await Promise.all([
          safeFetchAll(supabaseUrl, headers, `customers?id=eq.${encodeURIComponent(id)}&select=*`),
          safeFetchAll(supabaseUrl, headers, `user_roles?customer_id=eq.${encodeURIComponent(id)}&select=*`),
          safeFetchAll(supabaseUrl, headers, `customer_profiles?customer_id=eq.${encodeURIComponent(id)}&select=*`),
          safeFetchAll(supabaseUrl, headers, `farmer_profiles?customer_id=eq.${encodeURIComponent(id)}&select=*`),
          safeFetchAll(supabaseUrl, headers, `customer_addresses?customer_id=eq.${encodeURIComponent(id)}&select=*&order=is_default.desc,created_at.desc`),
          safeFetchAll(supabaseUrl, headers, `farmer_fields?customer_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.desc`),
          safeFetchAll(supabaseUrl, headers, `customer_notes?customer_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.desc`),
          safeFetchAll(supabaseUrl, headers, `orders?select=*&order=created_at.desc`),
        ]);

        const customer = custRows[0] || null;
        if (!customer) {
          return res.status(404).json({ ok: false, error: "Mijoz profili topilmadi." });
        }

        let profile = null;
        if (customer.user_id) {
          const pRows = await safeFetchAll(
            supabaseUrl,
            headers,
            `profiles?id=eq.${encodeURIComponent(customer.user_id)}&select=*`
          );
          profile = pRows[0] || null;
        }

        const { orders, summary } = computeOrderStatsForCustomer(customer, allOrders);

        // Buyurtmalar mahsulotlarini biriktirish
        const orderIds = orders.map((o) => o.id).filter(Boolean);
        let itemsByOrder = new Map();
        if (orderIds.length > 0) {
          const oiRows = await safeFetchAll(
            supabaseUrl,
            headers,
            `order_items?order_id=in.(${orderIds.join(",")})&select=*`
          );
          for (const oi of oiRows) {
            const key = String(oi.order_id);
            if (!itemsByOrder.has(key)) itemsByOrder.set(key, []);
            itemsByOrder.get(key).push(oi);
          }
        }

        const enrichedOrders = orders.map((o) => ({
          ...o,
          order_number: o.order_number || `BGB-${String(o.id).padStart(5, "0")}`,
          order_items: itemsByOrder.get(String(o.id)) || (Array.isArray(o.items) ? o.items : []),
        }));

        // Sevimli mahsulotlar (favorites jadvali bo'lsa undan, aks holda eng ko'p xarid qilinganlardan)
        let favorites = [];
        if (customer.user_id) {
          const favRows = await safeFetchAll(
            supabaseUrl,
            headers,
            `favorites?user_id=eq.${encodeURIComponent(customer.user_id)}&select=*`
          );
          if (favRows.length > 0) {
            const pids = favRows.map((f) => f.product_id).filter(Boolean);
            if (pids.length > 0) {
              const inStr = pids.map((pid) => `"${String(pid).replace(/"/g, "")}"`).join(",");
              favorites = await safeFetchAll(
                supabaseUrl,
                headers,
                `products?id=in.(${encodeURIComponent(inStr)})&select=id,name,price,discount_price,image_url,unit`
              );
            }
          }
        }

        // Agar favorites bo'sh bo'lsa, buyurtmalardagi mahsulotlarni jamlash
        if (favorites.length === 0 && enrichedOrders.length > 0) {
          const topMap = new Map();
          for (const ord of enrichedOrders) {
            if (isCancelledStatus(ord.status)) continue;
            for (const it of ord.order_items) {
              const name = it.product_name || it.name;
              if (!name) continue;
              const prev = topMap.get(name) || { name, count: 0, price: it.unit_price || it.price || 0 };
              prev.count += Number(it.quantity || it.qty || 1);
              topMap.set(name, prev);
            }
          }
          favorites = Array.from(topMap.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 6)
            .map((x) => ({ name: x.name, price: x.price, purchased_qty: x.count, from_orders: true }));
        }

        // Manzillar ro'yxatini boyitish
        const addresses = [...addrRows];
        if (addresses.length === 0 && customer.address) {
          addresses.push({
            id: "primary-fallback",
            label: "Asosiy manzil",
            region: customer.region || "",
            district: customer.district || "",
            address_line: customer.address,
            is_default: true,
          });
        }

        const rolesSet = new Set(roleRows.map((r) => r.role));
        if (farmerProfRows.length > 0) rolesSet.add("farmer");
        if (rolesSet.size === 0) rolesSet.add("customer");

        return res.status(200).json({
          ok: true,
          data: {
            customer: {
              ...customer,
              customer_code: customer.customer_code || `MJS-${String(customer.id).slice(0, 6).toUpperCase()}`,
              avatar_url: customer.avatar_url || profile?.avatar_url || null,
              status: customer.status || "active",
            },
            profile,
            roles: {
              is_customer: rolesSet.has("customer"),
              is_farmer: rolesSet.has("farmer"),
              list: Array.from(rolesSet),
            },
            customer_profile: custProfRows[0] || null,
            farmer_profile: farmerProfRows[0] || null,
            fields: fieldRows,
            addresses,
            orders: enrichedOrders,
            purchase_summary: summary,
            favorites,
            notes: noteRows,
          },
        });
      }

      // B. Mijozlar ro'yxati va CRM statistikasi
      const [customersRaw, rolesRaw, farmerProfsRaw, allOrders] = await Promise.all([
        safeFetchAll(supabaseUrl, headers, "customers?select=*&order=created_at.desc"),
        safeFetchAll(supabaseUrl, headers, "user_roles?select=customer_id,role"),
        safeFetchAll(supabaseUrl, headers, "farmer_profiles?select=customer_id,farm_name,land_area_ha,crop_types"),
        safeFetchAll(supabaseUrl, headers, "orders?select=id,customer_id,user_id,customer_phone,status,total_amount,created_at"),
      ]);

      const rolesByCustomer = new Map();
      for (const r of rolesRaw) {
        const cid = String(r.customer_id);
        if (!rolesByCustomer.has(cid)) rolesByCustomer.set(cid, new Set());
        rolesByCustomer.get(cid).add(r.role);
      }

      const farmerByCustomer = new Map(farmerProfsRaw.map((fp) => [String(fp.customer_id), fp]));

      const enrichedList = customersRaw.map((c) => {
        const cid = String(c.id);
        const rSet = rolesByCustomer.get(cid) || new Set();
        const fProf = farmerByCustomer.get(cid) || null;
        if (fProf) rSet.add("farmer");
        if (rSet.size === 0) rSet.add("customer");

        const { summary } = computeOrderStatsForCustomer(c, allOrders);
        const fullName =
          c.full_name ||
          [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
          "Nomsiz mijoz";

        return {
          ...c,
          customer_code: c.customer_code || `MJS-${cid.slice(0, 6).toUpperCase()}`,
          full_name: fullName,
          status: c.status || "active",
          is_customer: rSet.has("customer"),
          is_farmer: rSet.has("farmer"),
          farm_name: fProf?.farm_name || null,
          land_area_ha: fProf?.land_area_ha || 0,
          orders_count: summary.total_orders,
          completed_orders: summary.completed_orders,
          cancelled_orders: summary.cancelled_orders,
          total_spent: summary.total_spent,
          last_order_date: summary.last_order_date,
        };
      });

      // Yuqori KPI statistikalar
      const stats = {
        total: enrichedList.length,
        regular_customers: enrichedList.filter((c) => c.is_customer).length,
        farmers: enrichedList.filter((c) => c.is_farmer).length,
        active: enrichedList.filter((c) => c.status !== "blocked").length,
        blocked: enrichedList.filter((c) => c.status === "blocked").length,
      };

      const availableRegions = [
        ...new Set(enrichedList.map((c) => String(c.region || "").trim()).filter(Boolean)),
      ].sort();

      const normQ = normalizeText(q);
      const digitsQ = phoneDigits(q);

      const filtered = enrichedList.filter((c) => {
        if (normQ) {
          const hay = normalizeText(
            `${c.customer_code} ${c.id} ${c.full_name} ${c.first_name || ""} ${c.last_name || ""} ${c.phone || ""} ${c.farm_name || ""}`
          );
          const cDigits = phoneDigits(c.phone);
          const textHit = hay.includes(normQ);
          const phoneHit = digitsQ.length >= 3 && cDigits.includes(digitsQ);
          if (!textHit && !phoneHit) return false;
        }

        if (type === "customer" && !c.is_customer) return false;
        if (type === "farmer" && !c.is_farmer) return false;

        if (status === "active" && c.status === "blocked") return false;
        if (status === "blocked" && c.status !== "blocked") return false;

        if (region && region !== "all" && normalizeText(c.region) !== normalizeText(region)) {
          return false;
        }

        return true;
      });

      const safePageSize = Math.min(Math.max(parseInt(pageSize, 10) || 12, 1), 100);
      const totalItems = filtered.length;
      const totalPages = Math.max(Math.ceil(totalItems / safePageSize), 1);
      const safePage = Math.min(Math.max(parseInt(page, 10) || 1, 1), totalPages);
      const startIdx = (safePage - 1) * safePageSize;
      const items = filtered.slice(startIdx, startIdx + safePageSize);

      return res.status(200).json({
        ok: true,
        data: {
          items,
          stats,
          regions: availableRegions,
          pagination: {
            page: safePage,
            pageSize: safePageSize,
            totalItems,
            totalPages,
          },
        },
      });
    }

    // 2. POST / PATCH — PROFILNI TAHRIRLASH, FERMER MA'LUMOTI, IZOH VA BLOKLASH
    if (req.method === "POST" || req.method === "PATCH") {
      const body = req.body || {};
      const action = String(body.action || "").trim();

      // A. Shaxsiy ma'lumotlar va rollarni yangilash
      if (action === "update_profile") {
        const customerId = String(body.customer_id || "").trim();
        if (!customerId) {
          return res.status(400).json({ ok: false, error: "Mijoz ID ko‘rsatilmagan." });
        }

        const firstName = String(body.first_name || "").trim();
        const lastName = String(body.last_name || "").trim();
        const fullName = [firstName, lastName].filter(Boolean).join(" ").trim() || String(body.full_name || "").trim();
        const phone = String(body.phone || "").trim();
        const email = String(body.email || "").trim() || null;
        const region = String(body.region || "").trim() || null;
        const district = String(body.district || "").trim() || null;
        const address = String(body.address || "").trim() || null;
        const isCustomer = body.is_customer !== false;
        const isFarmer = Boolean(body.is_farmer);

        if (!phone) {
          return res.status(400).json({ ok: false, error: "Telefon raqami majburiy." });
        }

        const updRes = await fetch(
          `${supabaseUrl}/rest/v1/customers?id=eq.${encodeURIComponent(customerId)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              first_name: firstName || null,
              last_name: lastName || null,
              full_name: fullName || null,
              phone,
              email,
              region,
              district,
              address,
              updated_at: new Date().toISOString(),
            }),
          }
        );

        if (!updRes.ok) {
          const msg = await parseError(updRes, "Mijoz ma'lumotlarini saqlashda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        const custRows = await safeFetchAll(
          supabaseUrl,
          headers,
          `customers?id=eq.${encodeURIComponent(customerId)}&select=id,user_id`
        );
        const userId = custRows[0]?.user_id || null;

        // customer_profiles ni sinxronlash
        await fetch(`${supabaseUrl}/rest/v1/customer_profiles?on_conflict=customer_id`, {
          method: "POST",
          headers: { ...headers, Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({
            customer_id: customerId,
            user_id: userId,
            first_name: firstName || null,
            last_name: lastName || null,
            phone,
            region,
            district,
            updated_at: new Date().toISOString(),
          }),
        });

        // Rollarni yangilash
        if (isCustomer) {
          await fetch(`${supabaseUrl}/rest/v1/user_roles?on_conflict=customer_id,role`, {
            method: "POST",
            headers: { ...headers, Prefer: "resolution=ignore-duplicates" },
            body: JSON.stringify({ customer_id: customerId, user_id: userId, role: "customer" }),
          });
        } else {
          await fetch(
            `${supabaseUrl}/rest/v1/user_roles?customer_id=eq.${encodeURIComponent(customerId)}&role=eq.customer`,
            { method: "DELETE", headers }
          );
        }

        if (isFarmer) {
          await fetch(`${supabaseUrl}/rest/v1/user_roles?on_conflict=customer_id,role`, {
            method: "POST",
            headers: { ...headers, Prefer: "resolution=ignore-duplicates" },
            body: JSON.stringify({ customer_id: customerId, user_id: userId, role: "farmer" }),
          });
        } else {
          await fetch(
            `${supabaseUrl}/rest/v1/user_roles?customer_id=eq.${encodeURIComponent(customerId)}&role=eq.farmer`,
            { method: "DELETE", headers }
          );
        }

        await writeAuditLog(auth, {
          action: "update_customer_profile",
          entityType: "customer",
          entityId: customerId,
          details: { full_name: fullName, phone, region, district, is_customer: isCustomer, is_farmer: isFarmer },
        });

        return res.status(200).json({ ok: true, data: { updated: true } });
      }

      // B. Fermer profili va dalalarini saqlash
      if (action === "save_farmer_profile") {
        const customerId = String(body.customer_id || "").trim();
        if (!customerId) {
          return res.status(400).json({ ok: false, error: "Mijoz ID ko‘rsatilmagan." });
        }

        const custRows = await safeFetchAll(
          supabaseUrl,
          headers,
          `customers?id=eq.${encodeURIComponent(customerId)}&select=id,user_id,region,district`
        );
        const cust = custRows[0];
        if (!cust) {
          return res.status(404).json({ ok: false, error: "Mijoz topilmadi." });
        }

        const farmName = String(body.farm_name || "").trim() || null;
        const landAreaHa = Math.max(Number(body.land_area_ha || 0), 0);
        const region = String(body.region || cust.region || "").trim() || null;
        const district = String(body.district || cust.district || "").trim() || null;
        const irrigationType = String(body.irrigation_type || "").trim() || null;
        const cropTypes = Array.isArray(body.crop_types)
          ? body.crop_types.map((x) => String(x).trim()).filter(Boolean)
          : String(body.crop_types || "")
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean);

        const fpRes = await fetch(`${supabaseUrl}/rest/v1/farmer_profiles?on_conflict=customer_id`, {
          method: "POST",
          headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify({
            customer_id: customerId,
            user_id: cust.user_id || null,
            farm_name: farmName,
            land_area_ha: landAreaHa,
            region,
            district,
            crop_types: cropTypes,
            irrigation_type: irrigationType,
            updated_at: new Date().toISOString(),
          }),
        });

        if (!fpRes.ok) {
          const msg = await parseError(fpRes, "Fermer profilini saqlashda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        await fetch(`${supabaseUrl}/rest/v1/user_roles?on_conflict=customer_id,role`, {
          method: "POST",
          headers: { ...headers, Prefer: "resolution=ignore-duplicates" },
          body: JSON.stringify({ customer_id: customerId, user_id: cust.user_id || null, role: "farmer" }),
        });

        await writeAuditLog(auth, {
          action: "save_farmer_profile",
          entityType: "customer",
          entityId: customerId,
          details: { farm_name: farmName, land_area_ha: landAreaHa, crop_types: cropTypes },
        });

        return res.status(200).json({ ok: true, data: { saved: true } });
      }

      // C. Fermer dalasi qo'shish
      if (action === "add_field") {
        const customerId = String(body.customer_id || "").trim();
        const fieldName = String(body.field_name || "").trim();
        const areaHa = Math.max(Number(body.area_ha || 0), 0);
        const cropType = String(body.crop_type || "").trim() || null;
        const irrigationType = String(body.irrigation_type || "").trim() || null;

        if (!customerId || !fieldName) {
          return res.status(400).json({ ok: false, error: "Dala nomi majburiy." });
        }

        const custRows = await safeFetchAll(
          supabaseUrl,
          headers,
          `customers?id=eq.${encodeURIComponent(customerId)}&select=id,user_id`
        );
        const fpRows = await safeFetchAll(
          supabaseUrl,
          headers,
          `farmer_profiles?customer_id=eq.${encodeURIComponent(customerId)}&select=id`
        );

        const insRes = await fetch(`${supabaseUrl}/rest/v1/farmer_fields`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            customer_id: customerId,
            farmer_profile_id: fpRows[0]?.id || null,
            user_id: custRows[0]?.user_id || null,
            field_name: fieldName,
            area_ha: areaHa,
            crop_type: cropType,
            irrigation_type: irrigationType,
          }),
        });

        if (!insRes.ok) {
          const msg = await parseError(insRes, "Dala qo‘shishda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        await writeAuditLog(auth, {
          action: "add_farmer_field",
          entityType: "customer",
          entityId: customerId,
          details: { field_name: fieldName, area_ha: areaHa, crop_type: cropType },
        });

        return res.status(201).json({ ok: true, data: { created: true } });
      }

      // D. Yetkazib berish manzilini qo'shish
      if (action === "add_address") {
        const customerId = String(body.customer_id || "").trim();
        const addressLine = String(body.address_line || "").trim();
        const label = String(body.label || "Qo‘shimcha manzil").trim();
        const region = String(body.region || "").trim() || null;
        const district = String(body.district || "").trim() || null;

        if (!customerId || !addressLine) {
          return res.status(400).json({ ok: false, error: "Manzil matni majburiy." });
        }

        const custRows = await safeFetchAll(
          supabaseUrl,
          headers,
          `customers?id=eq.${encodeURIComponent(customerId)}&select=id,user_id`
        );

        const insRes = await fetch(`${supabaseUrl}/rest/v1/customer_addresses`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            customer_id: customerId,
            user_id: custRows[0]?.user_id || null,
            label,
            region,
            district,
            address_line: addressLine,
          }),
        });

        if (!insRes.ok) {
          const msg = await parseError(insRes, "Manzil qo‘shishda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        await writeAuditLog(auth, {
          action: "add_customer_address",
          entityType: "customer",
          entityId: customerId,
          details: { label, address_line: addressLine },
        });

        return res.status(201).json({ ok: true, data: { created: true } });
      }

      // E. Administrator izohi qo'shish
      if (action === "add_note") {
        const customerId = String(body.customer_id || "").trim();
        const note = String(body.note || "").trim();

        if (!customerId || !note) {
          return res.status(400).json({ ok: false, error: "Izoh matnini kiriting." });
        }

        const insRes = await fetch(`${supabaseUrl}/rest/v1/customer_notes`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            customer_id: customerId,
            note,
            created_by: user.id,
            created_by_email: user.email || null,
          }),
        });

        if (!insRes.ok) {
          const msg = await parseError(insRes, "Izoh saqlashda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        await writeAuditLog(auth, {
          action: "add_customer_note",
          entityType: "customer",
          entityId: customerId,
          details: { note },
        });

        return res.status(201).json({ ok: true, data: { created: true } });
      }

      // F. Mijozni bloklash yoki blokdan chiqarish (tarixni o'chirmaydi)
      if (action === "toggle_block") {
        const customerId = String(body.customer_id || "").trim();
        const targetStatus = body.status === "blocked" ? "blocked" : "active";
        const reason = String(body.reason || "").trim();

        if (!customerId) {
          return res.status(400).json({ ok: false, error: "Mijoz ID ko‘rsatilmagan." });
        }
        if (targetStatus === "blocked" && !reason) {
          return res.status(400).json({ ok: false, error: "Bloklash sababini kiriting." });
        }

        const patch =
          targetStatus === "blocked"
            ? {
                status: "blocked",
                blocked_reason: reason,
                blocked_at: new Date().toISOString(),
                blocked_by: user.id,
                updated_at: new Date().toISOString(),
              }
            : {
                status: "active",
                blocked_reason: null,
                blocked_at: null,
                blocked_by: null,
                updated_at: new Date().toISOString(),
              };

        const updRes = await fetch(
          `${supabaseUrl}/rest/v1/customers?id=eq.${encodeURIComponent(customerId)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify(patch),
          }
        );

        if (!updRes.ok) {
          const msg = await parseError(updRes, "Profil holatini o‘zgartirishda xatolik.");
          return res.status(400).json({ ok: false, error: msg });
        }

        await fetch(`${supabaseUrl}/rest/v1/customer_notes`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            customer_id: customerId,
            note_type: "status_change",
            note:
              targetStatus === "blocked"
                ? `Profil bloklandi. Sabab: ${reason}`
                : `Profil blokdan chiqarildi${reason ? `: ${reason}` : "."}`,
            created_by: user.id,
            created_by_email: user.email || null,
          }),
        });

        await writeAuditLog(auth, {
          action: targetStatus === "blocked" ? "block_customer" : "unblock_customer",
          entityType: "customer",
          entityId: customerId,
          details: { status: targetStatus, reason: reason || null },
        });

        return res.status(200).json({ ok: true, data: { status: targetStatus } });
      }

      return res.status(400).json({ ok: false, error: "Noma'lum CRM amali." });
    }

    return res.status(405).json({ ok: false, error: "Ruxsat etilmagan metod." });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err?.message || "CRM serverida ichki xatolik yuz berdi."),
    });
  }
}
