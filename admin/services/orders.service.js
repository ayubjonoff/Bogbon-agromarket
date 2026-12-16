(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  const ORDERS_ENDPOINT = "/api/admin/dashboard";

  async function requestJson(url, options = {}) {
    try {
      const headers = { ...(options.headers || {}) };
      if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
      }
      if (global.BogbonAdmin.auth?.getAuthHeaders) {
        Object.assign(headers, global.BogbonAdmin.auth.getAuthHeaders());
      }

      const res = await fetch(url, { ...options, headers });
      const text = await res.text();
      let payload = {};
      try {
        payload = text ? JSON.parse(text) : {};
      } catch (_) {
        payload = { error: text || res.statusText };
      }

      if (!res.ok || payload.ok === false) {
        return {
          ok: false,
          status: res.status,
          error: payload.error || `Server xatosi (${res.status})`,
        };
      }

      return {
        ok: true,
        data: payload.data !== undefined ? payload.data : payload,
      };
    } catch (err) {
      return {
        ok: false,
        error: err?.message || "Tarmoq xatosi.",
      };
    }
  }

  const ordersService = {
    async listOrders(filters = {}) {
      const params = new URLSearchParams();
      params.set("resource", "orders");
      if (filters.q) params.set("q", String(filters.q));
      if (filters.status) params.set("status", String(filters.status));
      if (filters.paymentStatus) params.set("paymentStatus", String(filters.paymentStatus));
      if (filters.dateFrom) params.set("dateFrom", String(filters.dateFrom));
      if (filters.dateTo) params.set("dateTo", String(filters.dateTo));
      params.set("page", String(filters.page || 1));
      params.set("pageSize", String(filters.pageSize || 12));

      return requestJson(`${ORDERS_ENDPOINT}?${params.toString()}`, { method: "GET" });
    },

    async getOrderDetails(id) {
      const params = new URLSearchParams({
        resource: "orders",
        id: String(id),
      });
      return requestJson(`${ORDERS_ENDPOINT}?${params.toString()}`, { method: "GET" });
    },

    async transitionStatus(orderId, newStatus, { note = "", cancellationReason = "" } = {}) {
      return requestJson(`${ORDERS_ENDPOINT}?resource=orders`, {
        method: "POST",
        body: JSON.stringify({
          resource: "orders",
          action: "transition_status",
          order_id: orderId,
          new_status: newStatus,
          note,
          cancellation_reason: cancellationReason,
        }),
      });
    },

    async updatePayment(orderId, { paymentStatus, paymentMethod, transactionRef = "", notes = "" }) {
      return requestJson(`${ORDERS_ENDPOINT}?resource=orders`, {
        method: "POST",
        body: JSON.stringify({
          resource: "orders",
          action: "update_payment",
          order_id: orderId,
          payment_status: paymentStatus,
          payment_method: paymentMethod,
          transaction_ref: transactionRef,
          notes,
        }),
      });
    },

    async updateNote(orderId, { adminNote, shippingAddress }) {
      return requestJson(`${ORDERS_ENDPOINT}?resource=orders`, {
        method: "POST",
        body: JSON.stringify({
          resource: "orders",
          action: "update_note",
          order_id: orderId,
          admin_note: adminNote,
          shipping_address: shippingAddress,
        }),
      });
    },

    async createManualOrder(payload) {
      return requestJson(`${ORDERS_ENDPOINT}?resource=orders`, {
        method: "POST",
        body: JSON.stringify({
          resource: "orders",
          action: "create_order",
          ...payload,
        }),
      });
    },

    async searchProductsForOrder(q) {
      const params = new URLSearchParams({
        q: String(q || ""),
        status: "active",
        page: "1",
        pageSize: "20",
      });
      return requestJson(`/api/admin/products?${params.toString()}`, { method: "GET" });
    },
  };

  global.BogbonAdmin.ordersService = ordersService;
})(window);
