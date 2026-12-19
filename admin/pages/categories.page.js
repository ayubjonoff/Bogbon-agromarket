async handleImageUpload(file) {
  if (!file) return;
  this._syncFormFromDom();
  this.state.uploading = true;
  this.state.error = null;
  this.render();

  try {
    const compressedFile = await compressImageForUpload(file, { maxSide: 1200, quality: 0.82 });
    const res = await global.BogbonAdmin.categoriesService.uploadCategoryImage(compressedFile);
    if (!res.ok) {
      this.state.error = res.error;
    } else {
      this.state.form.image_url = res.url;
    }
  } catch (err) {
    this.state.error = err?.message || "Rasmni siqishda xatolik.";
  } finally {
    this.state.uploading = false;
    this.render();
  }
}
(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.pages = global.BogbonAdmin.pages || {};

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString("uz-UZ", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
    } catch (_) {
      return "—";
    }
  }

  class CategoriesPage {
    constructor(options = {}) {
      this.container = options.container;
      this.navigate = options.navigate;
      this.state = {
        mode: "list",
        editingCategory: null,
        deleteDialog: null,
        loading: true,
        saving: false,
        uploading: false,
        slugTouched: false,
        error: null,
        notice: null,
        items: [],
        allCategories: [],
        summary: { total: 0, active: 0, inactive: 0, rootCount: 0, subCount: 0 },
        filters: {
          q: "",
          status: "all",
          parent: "all",
        },
        form: this._emptyForm(),
      };
      this._searchTimer = null;
    }

    _emptyForm() {
      return {
        name: "",
        slug: "",
        description: "",
        image_url: "",
        parent_id: "",
        sort_order: 0,
        is_active: true,
      };
    }

    _formFromCategory(cat) {
      return {
        name: cat.name || "",
        slug: cat.slug || "",
        description: cat.description || "",
        image_url: cat.image_url || "",
        parent_id: cat.parent_id || "",
        sort_order: Number(cat.sort_order || 0),
        is_active: cat.is_active !== false,
      };
    }

    async mount() {
      await this.loadCategories();
    }

    async loadCategories() {
      this.state.loading = true;
      this.state.error = null;
      this.render();

      const res = await global.BogbonAdmin.categoriesService.listCategories(this.state.filters);
      this.state.loading = false;

      if (!res.ok) {
        this.state.error = res.error;
      } else {
        this.state.items = res.data.items || [];
        this.state.allCategories = res.data.allCategories || [];
        this.state.summary = res.data.summary || this.state.summary;
      }
      this.render();
    }

    openCreateForm() {
      this.state.mode = "form";
      this.state.editingCategory = null;
      this.state.slugTouched = false;
      this.state.error = null;
      this.state.notice = null;
      this.state.form = this._emptyForm();
      this.render();
    }

    openEditForm(cat) {
      this.state.mode = "form";
      this.state.editingCategory = cat;
      this.state.slugTouched = true;
      this.state.error = null;
      this.state.notice = null;
      this.state.form = this._formFromCategory(cat);
      this.render();
    }

    backToList() {
      this.state.mode = "list";
      this.state.editingCategory = null;
      this.state.error = null;
      this.render();
    }

    _getAvailableParentOptions() {
      const editingId = this.state.editingCategory ? String(this.state.editingCategory.id) : null;
      const all = this.state.allCategories || [];
      if (!editingId) return all;

      // O'zini va o'zining avlod (ichki) kategoriyalarini ota kategoriya ro'yxatidan chiqarib tashlash
      const blocked = new Set([editingId]);
      let added = true;
      while (added) {
        added = false;
        for (const c of all) {
          if (c.parent_id && blocked.has(String(c.parent_id)) && !blocked.has(String(c.id))) {
            blocked.add(String(c.id));
            added = true;
          }
        }
      }
      return all.filter((c) => !blocked.has(String(c.id)));
    }

    _syncFormFromDom() {
      const root = this.container;
      if (!root) return;
      this.state.form = {
        name: root.querySelector("#catNameInput")?.value ?? "",
        slug: root.querySelector("#catSlugInput")?.value ?? "",
        description: root.querySelector("#catDescInput")?.value ?? "",
        image_url: root.querySelector("#catImageUrlInput")?.value ?? "",
        parent_id: root.querySelector("#catParentSelect")?.value ?? "",
        sort_order: Number(root.querySelector("#catSortOrderInput")?.value ?? 0),
        is_active: Boolean(root.querySelector("#catIsActiveCheck")?.checked),
      };
    }

    async handleSubmit(e) {
      e.preventDefault();
      this._syncFormFromDom();

      const { name, slug, description, image_url, parent_id, sort_order, is_active } = this.state.form;
      if (!String(name).trim()) {
        this.state.error = "Kategoriya nomi kiritilishi shart.";
        this.render();
        return;
      }

      this.state.saving = true;
      this.state.error = null;
      this.render();

      const payload = {
        name: String(name).trim(),
        slug: String(slug).trim() || global.BogbonAdmin.categoriesService.slugify(name),
        description: String(description).trim() || null,
        image_url: String(image_url).trim() || null,
        parent_id: parent_id || null,
        sort_order: Number.isFinite(sort_order) ? sort_order : 0,
        is_active: Boolean(is_active),
      };

      const service = global.BogbonAdmin.categoriesService;
      const res = this.state.editingCategory
        ? await service.updateCategory(this.state.editingCategory.id, payload)
        : await service.createCategory(payload);

      this.state.saving = false;

      if (!res.ok) {
        this.state.error = res.error;
        this.render();
        return;
      }

      this.state.mode = "list";
      this.state.editingCategory = null;
      this.state.notice = payload.id
        ? "Kategoriya ma'lumotlari yangilandi."
        : "Kategoriya muvaffaqiyatli saqlandi.";
      await this.loadCategories();
    }

    async handleImageUpload(file) {
      if (!file) return;
      this._syncFormFromDom();
      this.state.uploading = true;
      this.state.error = null;
      this.render();

      const res = await global.BogbonAdmin.categoriesService.uploadCategoryImage(file);
      this.state.uploading = false;

      if (!res.ok) {
        this.state.error = res.error;
      } else {
        this.state.form.image_url = res.url;
      }
      this.render();
    }

    async handleRemoveImage() {
      this._syncFormFromDom();
      const oldUrl = this.state.form.image_url;
      this.state.form.image_url = "";
      this.render();
      if (oldUrl) {
        await global.BogbonAdmin.categoriesService.deleteCategoryImage(oldUrl);
      }
    }

    async handleDeleteRequest(cat, force = false) {
      const res = await global.BogbonAdmin.categoriesService.deleteCategory(cat.id, force);

      if (!res.ok && res.requiresConfirmation) {
        this.state.deleteDialog = {
          category: cat,
          productsCount: res.productsCount,
          childrenCount: res.childrenCount,
          message: res.error,
        };
        this.render();
        return;
      }

      this.state.deleteDialog = null;

      if (!res.ok) {
        this.state.error = res.error;
        this.render();
        return;
      }

      if (cat.image_url) {
        await global.BogbonAdmin.categoriesService.deleteCategoryImage(cat.image_url);
      }

      this.state.notice = res.data?.message || "Kategoriya o‘chirildi.";
      await this.loadCategories();
    }

    _renderListView() {
      const { items, summary, filters, loading } = this.state;

      return `
        <div class="prd-wrap">
          <section class="prd-card">
            <div class="prd-header">
              <div>
                <div class="prd-title-row">
                  <h2 class="prd-title">Katalog va kategoriyalar</h2>
                  <span class="prd-count-pill">Jami: ${summary.total} ta</span>
                </div>
                <p class="prd-subtitle">
                  Asosiy va ichki kategoriyalar iyerarxiyasi (${summary.rootCount} ta asosiy, ${summary.subCount} ta ichki)
                </p>
              </div>

              <button id="catOpenCreateBtn" type="button" class="prd-btn prd-btn-primary">
                <i data-lucide="folder-plus" style="width:16px;height:16px;"></i>
                <span>Yangi kategoriya</span>
              </button>
            </div>

            <div style="display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;margin-top:14px;">
              <input
                id="catSearchInput"
                type="search"
                value="${escapeHtml(filters.q)}"
                placeholder="Kategoriya nomi, slug yoki tavsif..."
                class="prd-input"
              />

              <select id="catParentFilter" class="prd-select">
                <option value="all" ${filters.parent === "all" ? "selected" : ""}>Daraja: Barchasi</option>
                <option value="root" ${filters.parent === "root" ? "selected" : ""}>Asosiy kategoriyalar</option>
                <option value="sub" ${filters.parent === "sub" ? "selected" : ""}>Ichki kategoriyalar</option>
              </select>

              <select id="catStatusFilter" class="prd-select">
                <option value="all" ${filters.status === "all" ? "selected" : ""}>Holati: Barchasi</option>
                <option value="active" ${filters.status === "active" ? "selected" : ""}>Faol (${summary.active})</option>
                <option value="inactive" ${filters.status === "inactive" ? "selected" : ""}>Nofaol (${summary.inactive})</option>
              </select>

              <button id="catResetFilterBtn" type="button" class="prd-btn" title="Filtrlarni tozalash">
                <i data-lucide="rotate-ccw" style="width:15px;height:15px;"></i>
              </button>
            </div>
          </section>

          ${
            this.state.error
              ? `<div class="prd-alert prd-alert-error" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                   <span>${escapeHtml(this.state.error)}</span>
                   <button id="catAuthBtn" type="button" class="prd-btn prd-btn-primary">Administrator kirishi</button>
                 </div>`
              : ""
          }
          ${this.state.notice ? `<div class="prd-alert prd-alert-success">${escapeHtml(this.state.notice)}</div>` : ""}

          <section class="prd-card">
            ${
              loading
                ? `<div style="padding:36px;text-align:center;color:#64748b;font-weight:700;">Kategoriyalar yuklanmoqda...</div>`
                : items.length === 0
                ? `<div style="padding:36px;text-align:center;color:#64748b;">
                     <strong style="display:block;color:#0f172a;margin-bottom:4px;">Kategoriyalar topilmadi</strong>
                     Tanlangan filtr bo‘yicha kategoriya mavjud emas.
                   </div>`
                : `
              <div class="prd-table-wrap">
                <table class="prd-table">
                  <thead>
                    <tr>
                      <th>Rasm</th>
                      <th>Nomi</th>
                      <th>Slug</th>
                      <th>Ichki kategoriyalar</th>
                      <th>Mahsulotlar soni</th>
                      <th>Holati</th>
                      <th>Yaratilgan sana</th>
                      <th>Amallar</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items
                      .map((c) => {
                        return `
                        <tr>
                          <td>
                            ${
                              c.image_url
                                ? `<img src="${escapeHtml(c.image_url)}" alt="${escapeHtml(c.name)}" class="prd-thumb" />`
                                : `<span class="prd-thumb-placeholder"><i data-lucide="folder" style="width:18px;height:18px;"></i></span>`
                            }
                          </td>
                          <td class="prd-name-cell">
                            <div class="prd-name-title">
                              ${c.parent_id ? `<span style="color:#16a34a;margin-right:4px;">↳</span>` : ""}
                              ${escapeHtml(c.name)}
                            </div>
                            ${
                              c.parent_name
                                ? `<div class="prd-name-sub">Ota kategoriya: ${escapeHtml(c.parent_name)}</div>`
                                : c.description
                                ? `<div class="prd-name-sub">${escapeHtml(c.description)}</div>`
                                : ""
                            }
                          </td>
                          <td><code>${escapeHtml(c.slug)}</code></td>
                          <td>
                            <span style="font-weight:700;color:#0f172a;">${c.children_count} ta</span>
                          </td>
                          <td>
                            <span style="font-weight:700;color:#15803d;">${c.products_count} ta</span>
                          </td>
                          <td>
                            <span class="prd-badge ${c.is_active ? "prd-badge-active" : "prd-badge-inactive"}">
                              ${c.is_active ? "Faol" : "Nofaol"}
                            </span>
                          </td>
                          <td>${formatDate(c.created_at)}</td>
                          <td>
                            <div class="prd-actions-cell">
                              <button type="button" data-cat-action="sub" data-cat-id="${escapeHtml(c.id)}" title="Ichki kategoriya qo‘shish" class="prd-icon-action">
                                <i data-lucide="folder-plus" style="width:15px;height:15px;"></i>
                              </button>
                              <button type="button" data-cat-action="edit" data-cat-id="${escapeHtml(c.id)}" title="Tahrirlash" class="prd-icon-action">
                                <i data-lucide="pencil" style="width:15px;height:15px;"></i>
                              </button>
                              <button type="button" data-cat-action="delete" data-cat-id="${escapeHtml(c.id)}" title="O‘chirish" class="prd-icon-action is-danger">
                                <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>
              `
            }
          </section>
        </div>
      `;
    }

    _renderFormView() {
      const { editingCategory, form, saving, uploading } = this.state;
      const isEdit = Boolean(editingCategory);
      const parentOptions = this._getAvailableParentOptions();

      return `
        <div class="prd-wrap">
          <section class="prd-card">
            <div class="prd-header">
              <div>
                <h2 class="prd-title">${isEdit ? "Kategoriyani tahrirlash" : "Yangi kategoriya qo‘shish"}</h2>
                <p class="prd-subtitle">Kategoriya ma'lumotlari saqlangach Mahsulotlar bo‘limida avtomatik ko‘rinadi.</p>
              </div>
              <button id="catBackBtn" type="button" class="prd-btn">
                <i data-lucide="arrow-left" style="width:16px;height:16px;"></i>
                <span>Ro‘yxatga qaytish</span>
              </button>
            </div>
          </section>

          ${this.state.error ? `<div class="prd-alert prd-alert-error">${escapeHtml(this.state.error)}</div>` : ""}

          <form id="catForm" class="prd-form-sections">
            <section class="prd-card">
              <div class="prd-form-grid-2">
                <div class="prd-field">
                  <label class="prd-label" for="catNameInput">Kategoriya nomi <span class="prd-req">*</span></label>
                  <input id="catNameInput" type="text" required value="${escapeHtml(form.name)}" placeholder="Masalan: Mineral o‘g‘itlar" class="prd-input" />
                </div>

                <div class="prd-field">
                  <label class="prd-label" for="catSlugInput">Slug (URL manzil kodi)</label>
                  <input id="catSlugInput" type="text" value="${escapeHtml(form.slug)}" placeholder="avtomatik-shakllanadi" class="prd-input" />
                  <span class="prd-hint">Kategoriya nomidan avtomatik yaratiladi, xohlasangiz o‘zgartiring.</span>
                </div>

                <div class="prd-field">
                  <label class="prd-label" for="catParentSelect">Ota kategoriya (Ixtiyoriy)</label>
                  <select id="catParentSelect" class="prd-select">
                    <option value="">— Asosiy kategoriya (Ota kategoriyasiz) —</option>
                    ${parentOptions
                      .map(
                        (opt) =>
                          `<option value="${escapeHtml(opt.id)}" ${
                            String(form.parent_id) === String(opt.id) ? "selected" : ""
                          }>${opt.parent_name ? `${escapeHtml(opt.parent_name)} → ` : ""}${escapeHtml(opt.name)}</option>`
                      )
                      .join("")}
                  </select>
                </div>

                <div class="prd-field">
                  <label class="prd-label" for="catSortOrderInput">Tartib raqami</label>
                  <input id="catSortOrderInput" type="number" step="1" value="${escapeHtml(form.sort_order)}" class="prd-input" />
                </div>
              </div>

              <div class="prd-field" style="margin-top:14px;">
                <label class="prd-label" for="catDescInput">Tavsif</label>
                <textarea id="catDescInput" class="prd-textarea" placeholder="Kategoriya haqida qisqacha ma'lumot...">${escapeHtml(
                  form.description
                )}</textarea>
              </div>

              <div class="prd-field" style="margin-top:14px;">
                <label class="prd-label">Kategoriya rasmi (JPG, PNG, WebP — max 5 MB)</label>
                <div class="prd-image-box">
                  ${
                    form.image_url
                      ? `<img src="${escapeHtml(form.image_url)}" alt="Kategoriya rasmi" class="prd-main-preview" />`
                      : `<div class="prd-main-preview" style="display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:12px;">Rasm yo‘q</div>`
                  }
                  <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                      <label class="prd-btn prd-btn-primary" style="cursor:pointer;">
                        <i data-lucide="upload" style="width:15px;height:15px;"></i>
                        <span>${uploading ? "Yuklanmoqda..." : "Rasm yuklash"}</span>
                        <input id="catImageFileInput" type="file" accept="image/jpeg,image/png,image/webp" hidden ${uploading ? "disabled" : ""} />
                      </label>
                      ${
                        form.image_url
                          ? `<button id="catRemoveImageBtn" type="button" class="prd-btn prd-btn-danger">O‘chirish</button>`
                          : ""
                      }
                    </div>
                    <input id="catImageUrlInput" type="text" value="${escapeHtml(form.image_url)}" placeholder="Yoki rasm URL havolasi (https://...)" class="prd-input" />
                  </div>
                </div>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-top:18px;padding-top:16px;border-top:1px solid #f1f5f9;">
                <label class="prd-check-label">
                  <input id="catIsActiveCheck" type="checkbox" ${form.is_active ? "checked" : ""} />
                  <span>Faol holatda (Sayt va mahsulot formasida ko‘rinadi)</span>
                </label>

                <div style="display:flex;gap:10px;">
                  <button id="catCancelBtn" type="button" class="prd-btn">Bekor qilish</button>
                  <button type="submit" class="prd-btn prd-btn-primary" ${saving || uploading ? "disabled" : ""}>
                    <i data-lucide="save" style="width:16px;height:16px;"></i>
                    <span>${saving ? "Saqlanmoqda..." : isEdit ? "O‘zgarishlarni saqlash" : "Saqlash"}</span>
                  </button>
                </div>
              </div>
            </section>
          </form>
        </div>
      `;
    }

    _renderDeleteModal() {
      const dlg = this.state.deleteDialog;
      if (!dlg) return "";

      return `
        <div class="prd-modal-backdrop">
          <div class="prd-modal">
            <h3 style="margin:0 0 8px;font-size:17px;font-weight:800;color:#b91c1c;">
              Diqqat: Kategoriyada bog‘langan ma'lumotlar bor
            </h3>
            <p style="margin:0 0 18px;font-size:13px;color:#475569;line-height:1.55;">
              <strong>${escapeHtml(dlg.category.name)}</strong> kategoriyasini o‘chirishni tasdiqlaysizmi?<br/>
              ${escapeHtml(dlg.message)}
            </p>
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button id="catDelCancelBtn" type="button" class="prd-btn">Bekor qilish</button>
              <button id="catDelConfirmBtn" type="button" class="prd-btn prd-btn-danger">
                Ha, baribir o‘chirish
              </button>
            </div>
          </div>
        </div>
      `;
    }

    render() {
      if (!this.container) return;

      this.container.innerHTML =
        (this.state.mode === "form" ? this._renderFormView() : this._renderListView()) +
        this._renderDeleteModal();

      this._bindEvents();

      if (global.lucide && typeof global.lucide.createIcons === "function") {
        global.lucide.createIcons({ root: this.container });
      }
    }

    _bindEvents() {
      const root = this.container;

      root.querySelector("#catOpenCreateBtn")?.addEventListener("click", () => this.openCreateForm());
      root.querySelector("#catBackBtn")?.addEventListener("click", () => this.backToList());
      root.querySelector("#catCancelBtn")?.addEventListener("click", () => this.backToList());

      root.querySelector("#catAuthBtn")?.addEventListener("click", () => {
        global.BogbonAdmin.auth?.openLoginModal(() => this.loadCategories());
      });

      const searchInput = root.querySelector("#catSearchInput");
      if (searchInput) {
        searchInput.addEventListener("input", (e) => {
          this.state.filters.q = e.target.value;
          clearTimeout(this._searchTimer);
          this._searchTimer = setTimeout(() => this.loadCategories(), 300);
        });
      }

      root.querySelector("#catParentFilter")?.addEventListener("change", (e) => {
        this.state.filters.parent = e.target.value;
        this.loadCategories();
      });

      root.querySelector("#catStatusFilter")?.addEventListener("change", (e) => {
        this.state.filters.status = e.target.value;
        this.loadCategories();
      });

      root.querySelector("#catResetFilterBtn")?.addEventListener("click", () => {
        this.state.filters = { q: "", status: "all", parent: "all" };
        this.loadCategories();
      });

      root.querySelectorAll("[data-cat-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const action = btn.getAttribute("data-cat-action");
          const id = btn.getAttribute("data-cat-id");
          const cat = this.state.items.find((x) => String(x.id) === String(id));
          if (!cat) return;

          if (action === "edit") {
            this.openEditForm(cat);
          } else if (action === "sub") {
            this.openCreateForm();
            this.state.form.parent_id = cat.id;
            this.render();
          } else if (action === "delete") {
            if (cat.products_count > 0 || cat.children_count > 0) {
              this.state.deleteDialog = {
                category: cat,
                productsCount: cat.products_count,
                childrenCount: cat.children_count,
                message: `Ushbu kategoriyada ${cat.products_count} ta mahsulot va ${cat.children_count} ta ichki kategoriya mavjud. O‘chirilsa, mahsulotlar o‘chmaydi — ularning bog‘lanishi uziladi.`,
              };
              this.render();
            } else {
              this.handleDeleteRequest(cat, true);
            }
          }
        });
      });

      // Avtomatik slug shakllanishi
      const nameInput = root.querySelector("#catNameInput");
      const slugInput = root.querySelector("#catSlugInput");
      if (nameInput && slugInput) {
        nameInput.addEventListener("input", (e) => {
          if (!this.state.slugTouched) {
            slugInput.value = global.BogbonAdmin.categoriesService.slugify(e.target.value);
          }
        });
        slugInput.addEventListener("input", () => {
          this.state.slugTouched = true;
        });
      }

      root.querySelector("#catForm")?.addEventListener("submit", (e) => this.handleSubmit(e));

      root.querySelector("#catImageFileInput")?.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        this.handleImageUpload(file);
      });

      root.querySelector("#catRemoveImageBtn")?.addEventListener("click", () => this.handleRemoveImage());

      root.querySelector("#catDelCancelBtn")?.addEventListener("click", () => {
        this.state.deleteDialog = null;
        this.render();
      });

      root.querySelector("#catDelConfirmBtn")?.addEventListener("click", () => {
        if (this.state.deleteDialog?.category) {
          this.handleDeleteRequest(this.state.deleteDialog.category, true);
        }
      });
    }
  }

  global.BogbonAdmin.pages.CategoriesPage = CategoriesPage;
})(window);
