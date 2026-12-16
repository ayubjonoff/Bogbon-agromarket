(function (global) {
  "use strict";

  global.BogbonAdmin = global.BogbonAdmin || {};
  global.BogbonAdmin.pages = global.BogbonAdmin.pages || {};

  const DEFAULT_CATEGORIES = [
    "O'g'itlar — Mineral o‘g‘itlar",
    "O'g'itlar — Mikroo‘g‘itlar",
    "O'g'itlar — Suyuq o‘g‘itlar",
    "O'simlik himoya vositalari",
    "Elita urug‘lar va duragaylar",
    "Sug‘orish va issiqxona jihozlari",
  ];

  const UNITS = ["dona", "kg", "litr", "qop", "metr", "o‘ram", "ml", "gr", "kg / L"];

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatPrice(val) {
    if (val === null || val === undefined || val === "") return "—";
    return `${Number(val).toLocaleString("uz-UZ")} so‘m`;
  }

  function getStatusMeta(state) {
    switch (state) {
      case "active":
        return { label: "Faol", cls: "prd-badge-active" };
      case "inactive":
        return { label: "Faolsiz", cls: "prd-badge-inactive" };
      case "out_of_stock":
        return { label: "Tugagan", cls: "prd-badge-out" };
      case "archived":
        return { label: "Arxivlangan", cls: "prd-badge-archived" };
      default:
        return { label: "Faol", cls: "prd-badge-active" };
    }
  }

  class ProductsPage {
    constructor(options = {}) {
      this.container = options.container;
      this.state = {
        mode: "list",
        editingProduct: null,
        previewProduct: null,
        confirmDialog: null,
        loading: true,
        saving: false,
        uploadingImage: false,
        error: null,
        notice: null,
        items: [],
        categories: [...DEFAULT_CATEGORIES],
        summary: {
          totalAll: 0,
          totalFiltered: 0,
        },
        pagination: {
          page: 1,
          pageSize: 12,
          totalItems: 0,
          totalPages: 1,
        },
        filters: {
          q: "",
          category: "all",
          minPrice: "",
          maxPrice: "",
          stockState: "all",
          status: "all",
          sort: "created_desc",
          page: 1,
          pageSize: 12,
        },
        formData: this._emptyForm(),
      };
      this._searchTimer = null;
    }

    _emptyForm() {
      return {
        name: "",
        category: DEFAULT_CATEGORIES[0],
        short_description: "",
        description: "",
        brand: "",
        sku: "",
        price: "",
        discount_price: "",
        purchase_price: "",
        image_url: "",
        gallery_images: [],
        stock_quantity: 10,
        min_stock: 5,
        unit: "dona",
        status: "active",
        is_featured: false,
        is_new: false,
        seo_title: "",
        seo_description: "",
      };
    }

    _formFromProduct(product) {
      return {
        name: product.name || "",
        category: product.category || DEFAULT_CATEGORIES[0],
        short_description: product.short_description || product.active_ingredient || "",
        description: product.description || "",
        brand: product.brand || "",
        sku: product.sku || "",
        price: product.price ?? "",
        discount_price: product.discount_price ?? "",
        purchase_price: product.purchase_price ?? "",
        image_url: product.image_url || "",
        gallery_images: Array.isArray(product.gallery_images)
          ? [...product.gallery_images]
          : [],
        stock_quantity:
          typeof product.stock_quantity === "number" ? product.stock_quantity : 0,
        min_stock: typeof product.min_stock === "number" ? product.min_stock : 5,
        unit: product.unit || "dona",
        status: product.status || "active",
        is_featured: Boolean(product.is_featured),
        is_new: Boolean(product.is_new),
        seo_title: product.seo_title || "",
        seo_description: product.seo_description || "",
      };
    }

    async mount() {
      await this.loadProducts();
    }

    async loadProducts() {
      this.state.loading = true;
      this.state.error = null;
      this.render();

      const res = await global.BogbonAdmin.productsService.listProducts(
        this.state.filters
      );

      this.state.loading = false;
      if (!res.ok) {
        this.state.error = res.error;
      } else {
        this.state.items = res.data.items || [];
        this.state.summary = res.data.summary || { totalAll: 0, totalFiltered: 0 };
        this.state.pagination = res.data.pagination || this.state.pagination;
        this.state.categories = Array.from(
          new Set([...DEFAULT_CATEGORIES, ...(res.data.categories || [])])
        );
      }
      this.render();
    }

    openCreateForm() {
      this.state.mode = "form";
      this.state.editingProduct = null;
      this.state.error = null;
      this.state.notice = null;
      this.state.formData = this._emptyForm();
      this.render();
    }

    openEditForm(product) {
      this.state.mode = "form";
      this.state.editingProduct = product;
      this.state.error = null;
      this.state.notice = null;
      this.state.formData = this._formFromProduct(product);
      this.render();
    }

    backToList() {
      this.state.mode = "list";
      this.state.editingProduct = null;
      this.state.error = null;
      this.render();
    }

    _syncFormInputsToState() {
      const root = this.container;
      if (!root) return;
      const getVal = (id) => root.querySelector(`#${id}`)?.value ?? "";
      const getCheck = (id) => Boolean(root.querySelector(`#${id}`)?.checked);

      this.state.formData = {
        ...this.state.formData,
        name: getVal("prdName"),
        category: getVal("prdCategory"),
        short_description: getVal("prdShortDesc"),
        description: getVal("prdFullDesc"),
        brand: getVal("prdBrand"),
        sku: getVal("prdSku"),
        price: getVal("prdPrice"),
        discount_price: getVal("prdDiscountPrice"),
        purchase_price: getVal("prdPurchasePrice"),
        image_url: getVal("prdImageUrl"),
        stock_quantity: Number(getVal("prdStockQty")),
        min_stock: Number(getVal("prdMinStock")),
        unit: getVal("prdUnit"),
        status: getVal("prdStatus"),
        is_featured: getCheck("prdIsFeatured"),
        is_new: getCheck("prdIsNew"),
        seo_title: getVal("prdSeoTitle"),
        seo_description: getVal("prdSeoDesc"),
      };
    }

    _computeChangedFields(original, current) {
      const diff = {};
      const keys = [
        "name",
        "category",
        "short_description",
        "description",
        "brand",
        "sku",
        "price",
        "discount_price",
        "purchase_price",
        "image_url",
        "gallery_images",
        "stock_quantity",
        "min_stock",
        "unit",
        "status",
        "is_featured",
        "is_new",
        "seo_title",
        "seo_description",
      ];

      keys.forEach((key) => {
        const prevVal = original[key];
        const nextVal = current[key];

        if (key === "gallery_images") {
          if (JSON.stringify(prevVal || []) !== JSON.stringify(nextVal || [])) {
            diff[key] = nextVal;
          }
          return;
        }

        const normPrev = prevVal === null || prevVal === undefined ? "" : String(prevVal);
        const normNext = nextVal === null || nextVal === undefined ? "" : String(nextVal);
        if (normPrev !== normNext) {
          diff[key] = nextVal === "" ? null : nextVal;
        }
      });

      return diff;
    }

    async handleFormSubmit(e) {
      e.preventDefault();
      this._syncFormInputsToState();

      const service = global.BogbonAdmin.productsService;
      const errors = service.validateProductForm(this.state.formData);
      if (errors.length > 0) {
        this.state.error = errors.join(" ");
        this.render();
        return;
      }

      this.state.saving = true;
      this.state.error = null;
      this.render();

      if (!this.state.editingProduct) {
        const payload = {
          ...this.state.formData,
          price: Number(this.state.formData.price),
          discount_price:
            this.state.formData.discount_price === ""
              ? null
              : Number(this.state.formData.discount_price),
          purchase_price:
            this.state.formData.purchase_price === ""
              ? null
              : Number(this.state.formData.purchase_price),
        };

        const res = await service.createProduct(payload);
        this.state.saving = false;

        if (!res.ok) {
          this.state.error = res.error;
          this.render();
          return;
        }

        this.state.mode = "list";
        this.state.notice = "Yangi mahsulot muvaffaqiyatli qo‘shildi.";
        await this.loadProducts();
      } else {
        const originalForm = this._formFromProduct(this.state.editingProduct);
        const diff = this._computeChangedFields(originalForm, this.state.formData);

        if (Object.keys(diff).length === 0) {
          this.state.saving = false;
          this.state.mode = "list";
          this.state.notice = "Hech qanday o‘zgarish kiritilmadi.";
          this.render();
          return;
        }

        if (diff.price !== undefined) diff.price = Number(diff.price);
        if (diff.discount_price !== undefined && diff.discount_price !== null) {
          diff.discount_price = Number(diff.discount_price);
        }
        if (diff.purchase_price !== undefined && diff.purchase_price !== null) {
          diff.purchase_price = Number(diff.purchase_price);
        }

        const res = await service.updateProduct(this.state.editingProduct.id, diff);

        this.state.saving = false;
        if (!res.ok) {
          this.state.error = res.error;
          this.render();
          return;
        }

        this.state.mode = "list";
        this.state.editingProduct = null;
        this.state
