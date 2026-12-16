(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};

  const CRM_ENDPOINT = "/api/admin/dashboard";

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

  const customersService = {
    async listCustomers(filters = {}) {
      const params = new URLSearchParams();
      params.set("resource", "customers");
      if (filters.q) params.set("q", String(filters.q));
      if (filters.type) params.set("type", String(filters.type));
      if (filters.status) params.set("status", String(filters.status));
      if (filters.region) params.set("region", String(filters.region));
      params.set("page", String(filters.page || 1));
      params.set("pageSize", String(filters.pageSize || 12));

      return requestJson(`${CRM_ENDPOINT}?${params.toString()}`, { method: "GET" });
    },

    async getCustomerDetails(id) {
      const params = new URLSearchParams({
        resource: "customers",
        id: String(id),
      });
      return requestJson(`${CRM_ENDPOINT}?${params.toString()}`, { method: "GET" });
    },

    async updateProfile(customerId, payload) {
      return requestJson(`${CRM_ENDPOINT}?resource=customers`, {
        method: "POST",
        body: JSON.stringify({
          resource: "customers",
          action: "update_profile",
          customer_id: customerId,
          ...payload,
        }),
      });
    },

    async saveFarmerProfile(customerId, payload) {
      return requestJson(`${CRM_ENDPOINT}?resource=customers`, {
        method: "POST",
        body: JSON.stringify({
          resource: "customers",
          action: "save_farmer_profile",
          customer_id: customerId,
          ...payload,
        }),
      });
    },

    async addField(customerId, payload) {
      return requestJson(`${CRM_ENDPOINT}?resource=customers`, {
        method: "POST",
        body: JSON.stringify({
          resource: "customers",
          action: "add_field",
          customer_id: customerId,
          ...payload,
        }),
      });
    },

    async addAddress(customerId, payload) {
      return requestJson(`${CRM_ENDPOINT}?resource=customers`, {
        method: "POST",
        body: JSON.stringify({
          resource: "customers",
          action: "add_address",
          customer_id: customerId,
          ...payload,
        }),
      });
    },

    async addNote(customerId, note) {
      return requestJson(`${CRM_ENDPOINT}?resource=customers`, {
        method: "POST",
        body: JSON.stringify({
          resource: "customers",
          action: "add_note",
          customer_id: customerId,
          note,
        }),
      });
    },

    async toggleBlock(customerId, status, reason = "") {
      return requestJson(`${CRM_ENDPOINT}?resource=customers`, {
        method: "POST",
        body: JSON.stringify({
          resource: "customers",
          action: "toggle_block",
          customer_id: customerId,
          status,
          reason,
        }),
      });
    },
  };

  global.BogbonAdmin.customersService = customersService;
})(window);
