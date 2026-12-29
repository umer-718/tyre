"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const PAGE_SIZE = 20;

const EMPTY_FORM = {
  productId: "",
  costPrice: "",
  retailPrice: "",
  salePrice: "",
  saleStartDate: "",
  saleEndDate: "",
  changeReason: "",
};

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function number(value) {
  return Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });
}

function dateInput(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function priceTypeLabel(value) {
  const labels = {
    WHOLESALE: "Wholesale",
    DISTRIBUTOR: "Distributor",
    CUSTOM: "Custom",
    PURCHASE: "Purchase",
    RETAIL: "Retail",
    SALE: "Sale",
    COST: "Cost",
  };

  const key = String(value || "").toUpperCase();
  return labels[key] || key || "—";
}

function getId(value) {
  return String(value ?? "");
}

function buildIndex(items, keyField) {
  const index = new Map();

  for (const item of items) {
    const key = getId(item[keyField]);

    if (!index.has(key)) {
      index.set(key, []);
    }

    index.get(key).push(item);
  }

  return index;
}

function sortNewest(items, dateField, idField = "id") {
  return [...items].sort((a, b) => {
    const dateA = new Date(a[dateField] || 0).getTime();
    const dateB = new Date(b[dateField] || 0).getTime();

    if (dateA !== dateB) return dateB - dateA;

    return Number(b[idField] || 0) - Number(a[idField] || 0);
  });
}

function Alert({ type = "error", message, onClose }) {
  if (!message) return null;

  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <p>{message}</p>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 text-xs font-bold hover:underline"
      >
        Dismiss
      </button>
    </div>
  );
}

function Badge({ children, active = false, color = "slate" }) {
  const styles = {
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    blue: "bg-blue-50 text-blue-700 ring-blue-200",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    red: "bg-red-50 text-red-700 ring-red-200",
    slate: active
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : "bg-slate-100 text-slate-500 ring-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${
        styles[color] || styles.slate
      }`}
    >
      {children}
    </span>
  );
}

function Button({
  children,
  onClick,
  disabled = false,
  variant = "secondary",
  type = "button",
  className = "",
}) {
  const styles = {
    primary:
      "border border-blue-600 bg-blue-600 text-white hover:bg-blue-700",
    secondary:
      "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    dark:
      "border border-slate-900 bg-slate-900 text-white hover:bg-slate-800",
    indigo:
      "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100",
    danger:
      "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-lg px-3.5 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
        styles[variant]
      } ${className}`}
    >
      {children}
    </button>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-12 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-6 w-6"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path
            d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13Z"
            strokeLinecap="round"
          />
          <path d="M8 9h8M8 13h8M8 17h4" strokeLinecap="round" />
        </svg>
      </div>

      <h3 className="mt-3 text-sm font-bold text-slate-800">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {Array.from({ length: 7 }).map((_, index) => (
        <div
          key={index}
          className="grid grid-cols-5 gap-4 border-b border-slate-100 pb-3"
        >
          {Array.from({ length: 5 }).map((__, cell) => (
            <div
              key={cell}
              className="h-5 rounded-md bg-slate-100"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Modal({ title, subtitle, eyebrow, onClose, children, size = "max-w-5xl" }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className={`my-auto flex max-h-[92vh] w-full ${size} flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl`}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-600">
                {eyebrow}
              </p>
            )}

            <h2 className="mt-1 text-base font-bold text-slate-900">
              {title}
            </h2>

            {subtitle && (
              <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

        <footer className="flex shrink-0 justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <Button variant="dark" onClick={onClose}>
            Close
          </Button>
        </footer>
      </section>
    </div>
  );
}

function Table({ columns, children, minWidth = "700px" }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table
        className="w-full text-left text-xs"
        style={{ minWidth }}
      >
        <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
          <tr>
            {columns.map((column) => (
              <th
                key={column.label}
                className={`whitespace-nowrap px-4 py-3 font-bold ${
                  column.align === "right"
                    ? "text-right"
                    : column.align === "center"
                      ? "text-center"
                      : ""
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

function Metric({ label, value, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-xl font-bold tabular-nums text-slate-900">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-[10px] text-slate-400">{description}</p>
      )}
    </div>
  );
}

export default function ProductPricingPage() {
  const [products, setProducts] = useState([]);
  const [vendorPrices, setVendorPrices] = useState([]);
  const [vendorPriceHistory, setVendorPriceHistory] = useState([]);
  const [customerPrices, setCustomerPrices] = useState([]);
  const [customerPriceHistory, setCustomerPriceHistory] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);

  const [permissions, setPermissions] = useState([]);
  const [permissionLoading, setPermissionLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [status, setStatus] = useState("ACTIVE");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedVendorProduct, setSelectedVendorProduct] = useState(null);
  const [selectedCustomerProduct, setSelectedCustomerProduct] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
  function handleOutsideClick(event) {
    if (!event.target.closest("#pricing-search") &&
        !event.target.closest(".pricing-search-dropdown")) {
      setSearchOpen(false);
    }
  }

  document.addEventListener("mousedown", handleOutsideClick);

  return () => {
    document.removeEventListener("mousedown", handleOutsideClick);
  };
}, []);

  // ---------------------------------------------------------
  // PERMISSIONS
  // ---------------------------------------------------------

  const hasPermission = useCallback(
    (module, action) =>
      permissions.some(
        (item) =>
          String(item.module_key || "").trim().toLowerCase() ===
            module.toLowerCase() &&
          String(item.action || "").trim().toLowerCase() ===
            action.toLowerCase()
      ),
    [permissions]
  );

  const canView = hasPermission("product_pricing", "view");
  const canCreate = hasPermission("product_pricing", "create");
  const canEdit = hasPermission("product_pricing", "update");
  const canDelete = hasPermission("product_pricing", "delete");

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to verify permissions.");
        }

        if (!cancelled) {
          setPermissions(
            Array.isArray(data.permissions) ? data.permissions : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to verify permissions.");
        }
      } finally {
        if (!cancelled) {
          setPermissionLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  // ---------------------------------------------------------
  // SEARCH DEBOUNCE
  // ---------------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // ---------------------------------------------------------
  // LOAD PRICING DATA
  // ---------------------------------------------------------

  const loadProducts = useCallback(
    async (signal) => {
      if (!canView) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          search: debouncedSearch,
          status,
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        const response = await fetch(
          `/api/pricing/products?${params.toString()}`,
          {
            cache: "no-store",
            signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load product pricing."
          );
        }

        setProducts(Array.isArray(data.products) ? data.products : []);
        setVendorPrices(
          Array.isArray(data.vendorPrices) ? data.vendorPrices : []
        );
        setVendorPriceHistory(
          Array.isArray(data.vendorPriceHistory)
            ? data.vendorPriceHistory
            : []
        );
        setCustomerPrices(
          Array.isArray(data.customerPrices) ? data.customerPrices : []
        );
        setCustomerPriceHistory(
          Array.isArray(data.customerPriceHistory)
            ? data.customerPriceHistory
            : []
        );
        setSalesHistory(
          Array.isArray(data.salesHistory) ? data.salesHistory : []
        );

        setPagination({
          page: Number(data.pagination?.page || page),
          limit: Number(data.pagination?.limit || PAGE_SIZE),
          total: Number(data.pagination?.total || 0),
          totalPages: Number(data.pagination?.totalPages || 0),
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load product pricing.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [canView, debouncedSearch, status, page]
  );
  const dropdownProducts = useMemo(() => {
  const query = search.trim().toLowerCase();

  if (!query) {
    return products.slice(0, 10);
  }

  return products.filter((product) => {
    const searchable = [
      product.name,
      product.sku,
      product.barcode,
      product.brand,
      product.category,
    ];

    return searchable.some((value) =>
      String(value || "").toLowerCase().includes(query)
    );
  }).slice(0, 10);
}, [products, search]);
  useEffect(() => {
  if (permissionLoading || !canView) return;

  const controller = new AbortController();

  const timer = setTimeout(() => {
    if (!controller.signal.aborted) {
      loadProducts(controller.signal);
    }
  }, 0);

  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [permissionLoading, canView, loadProducts]);

  // ---------------------------------------------------------
  // INDEX HISTORY DATA ONCE
  // Avoid filtering all history records for every product.
  // ---------------------------------------------------------

  const vendorPriceIndex = useMemo(
    () => buildIndex(vendorPrices, "product_id"),
    [vendorPrices]
  );

  const vendorHistoryIndex = useMemo(
    () => buildIndex(vendorPriceHistory, "product_id"),
    [vendorPriceHistory]
  );

  const customerPriceIndex = useMemo(
    () => buildIndex(customerPrices, "product_id"),
    [customerPrices]
  );

  const customerHistoryIndex = useMemo(
    () => buildIndex(customerPriceHistory, "product_id"),
    [customerPriceHistory]
  );

  const salesHistoryIndex = useMemo(
    () => buildIndex(salesHistory, "product_id"),
    [salesHistory]
  );

  const getVendorPrices = useCallback(
    (productId) => {
      const items = vendorPriceIndex.get(getId(productId)) || [];

      const active = items.filter(
        (item) => Number(item.is_active) === 1
      );

      const sorted = sortNewest(
        active,
        "effective_from"
      );

      const latestByVendor = new Map();

      for (const item of sorted) {
        const vendorId = getId(item.vendor_id);

        if (!latestByVendor.has(vendorId)) {
          latestByVendor.set(vendorId, item);
        }
      }

      return Array.from(latestByVendor.values());
    },
    [vendorPriceIndex]
  );

  const getVendorHistory = useCallback(
    (productId) =>
      sortNewest(
        vendorHistoryIndex.get(getId(productId)) || [],
        "created_at"
      ),
    [vendorHistoryIndex]
  );

  const getCustomerPrices = useCallback(
    (productId) => {
      const items = customerPriceIndex.get(getId(productId)) || [];

      const active = sortNewest(
        items.filter((item) => Number(item.is_active) === 1),
        "effective_from"
      );

      const latest = new Map();

      for (const item of active) {
        const key = `${item.customer_id}_${String(
          item.price_type || ""
        ).toUpperCase()}`;

        if (!latest.has(key)) {
          latest.set(key, item);
        }
      }

      return Array.from(latest.values());
    },
    [customerPriceIndex]
  );

  const getCustomerHistory = useCallback(
    (productId) =>
      sortNewest(
        customerHistoryIndex.get(getId(productId)) || [],
        "created_at"
      ),
    [customerHistoryIndex]
  );

  const getSalesHistory = useCallback(
    (productId) =>
      sortNewest(
        salesHistoryIndex.get(getId(productId)) || [],
        "sale_date",
        "sale_id"
      ),
    [salesHistoryIndex]
  );

  // ---------------------------------------------------------
  // EDITOR
  // ---------------------------------------------------------

  function openEditor(product) {
    if (!canEdit) {
      setError("You do not have permission to update product pricing.");
      return;
    }

    setEditingProduct(product);

    setForm({
      productId: String(product.id),
      costPrice: product.cost_price ?? "",
      retailPrice:
        product.retail_price ?? product.regular_price ?? "",
      salePrice: product.sale_price ?? "",
      saleStartDate: dateInput(product.sale_start_date),
      saleEndDate: dateInput(product.sale_end_date),
      changeReason: "",
    });

    setError("");
    setSuccess("");
  }

  function closeEditor() {
    if (saving) return;

    setEditingProduct(null);
    setForm(EMPTY_FORM);
  }

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function savePricing(event) {
    event.preventDefault();

    if (!canEdit || saving) return;

    const retail = Number(form.retailPrice);
    const cost =
      form.costPrice === "" ? null : Number(form.costPrice);
    const sale =
      form.salePrice === "" ? null : Number(form.salePrice);

    if (!Number.isFinite(retail) || retail < 0) {
      setError("Enter a valid retail price.");
      return;
    }

    if (cost !== null && (!Number.isFinite(cost) || cost < 0)) {
      setError("Enter a valid cost price.");
      return;
    }

    if (sale !== null && (!Number.isFinite(sale) || sale < 0)) {
      setError("Enter a valid sale price.");
      return;
    }

    if (sale !== null && sale > retail) {
      setError("Sale price cannot be greater than the retail price.");
      return;
    }

    if (
      form.saleStartDate &&
      form.saleEndDate &&
      new Date(form.saleEndDate) < new Date(form.saleStartDate)
    ) {
      setError("Sale end date must be after the sale start date.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/pricing/products", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          costPrice: cost,
          retailPrice: retail,
          salePrice: sale,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update product pricing."
        );
      }

      const productName = editingProduct?.name || "Product";

      setEditingProduct(null);
      setForm(EMPTY_FORM);
      setSuccess(`${productName} pricing was updated successfully.`);

      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to save product pricing.");
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------------------------------
  // PERMISSION / LOADING SCREENS
  // ---------------------------------------------------------

  if (permissionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="rounded-2xl border border-slate-200 bg-white px-10 py-9 text-center shadow-sm">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-bold text-slate-800">
            Checking your access
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Please wait a moment.
          </p>
        </div>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Access unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your account does not have permission to view product pricing.
            Contact your administrator if you need access.
          </p>

          <Link
            href="/dashboard"
            className="mt-5 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  // ---------------------------------------------------------
  // MAIN PAGE
  // ---------------------------------------------------------

  return (
    <main className="min-h-screen bg-slate-50 p-3 text-slate-900 sm:p-5">
      <div className="mx-auto flex max-w-[1700px] flex-col gap-5">

        {/* PAGE HEADER */}

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600">
              <span>Product Management</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-500">Pricing</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
              Product Pricing
            </h1>

            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Manage product costs, retail prices, promotional prices and
              review vendor and customer pricing history.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Back to Dashboard
          </Link>
        </header>

        {/* ALERTS */}

        <div className="space-y-2">
          {error && (
            <Alert
              type="error"
              message={error}
              onClose={() => setError("")}
            />
          )}

          {success && (
            <Alert
              type="success"
              message={success}
              onClose={() => setSuccess("")}
            />
          )}
        </div>

        {/* SUMMARY */}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Products found"
            value={pagination.total.toLocaleString("en-US")}
            description="Matching your current filters"
          />

          <Metric
            label="Products on this page"
            value={products.length}
            description={`Page ${page} of ${pagination.totalPages || 1}`}
          />

          <Metric
            label="Pricing access"
            value={canEdit ? "Editable" : "View only"}
            description={
              canEdit
                ? "You can update product prices"
                : "You can review prices and history"
            }
          />

          <Metric
            label="Product status"
            value={
              status === "ACTIVE"
                ? "Active"
                : status === "INACTIVE"
                  ? "Archived"
                  : "All products"
            }
            description="Current catalogue filter"
          />
        </section>

        {/* CATALOGUE */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* CATALOGUE HEADER */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Product Catalogue
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Review product prices and open the relevant pricing history.
              </p>
            </div>

            <Badge color={canEdit ? "green" : "slate"} active={canEdit}>
              {canEdit ? "Price editing enabled" : "View only"}
            </Badge>
          </div>

          {/* FILTERS */}

          <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:p-5">
            <div>
  <label
    htmlFor="pricing-search"
    className="mb-1.5 block text-xs font-semibold text-slate-700"
  >
    Search products
  </label>

  <div className="relative">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 4 4" strokeLinecap="round" />
    </svg>

    <input
      id="pricing-search"
      type="search"
      value={search}
      autoComplete="off"
      onFocus={() => setSearchOpen(true)}
      onChange={(event) => {
        setSearch(event.target.value);
        setPage(1);
        setSearchOpen(true);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setSearchOpen(false);
        }
      }}
      placeholder="Search name, SKU, barcode or brand..."
      className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
    />

    {searchOpen && (
      <div className="pricing-search-dropdown absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">

        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Product suggestions
          </span>

          <span className="text-[10px] text-slate-400">
            {dropdownProducts.length} products
          </span>
        </div>

        {dropdownProducts.length === 0 ? (
          <div className="px-4 py-7 text-center">
            <p className="text-xs font-semibold text-slate-600">
              No matching products
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              Try another product name, SKU or barcode.
            </p>
          </div>
        ) : (
          <div className="py-1">
            {dropdownProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setSearch(product.name || product.sku || "");
                  setDebouncedSearch(
                    product.name || product.sku || ""
                  );
                  setPage(1);
                  setSearchOpen(false);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-blue-50"
              >
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[9px] font-bold text-slate-400">
                    N/A
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {product.name}
                  </p>

                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                    <span>SKU: {product.sku || "—"}</span>
                    <span>Barcode: {product.barcode || "—"}</span>
                  </div>
                </div>

                <span className="shrink-0 text-xs font-bold text-slate-700">
                  {money(product.retail_price)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    )}
  </div>

  <p className="mt-1.5 text-[10px] text-slate-400">
    Search by product name, SKU, barcode or brand. Select a suggestion
    to filter the pricing table.
  </p>
</div>

            <div>
              <label
                htmlFor="pricing-status"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Product status
              </label>

              <select
                id="pricing-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="ACTIVE">Active products</option>
                <option value="INACTIVE">Archived products</option>
                <option value="ALL">All products</option>
              </select>
            </div>
          </div>

          {/* TABLE */}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-900 text-[10px] uppercase tracking-wide text-slate-300">
                <tr>
                  <th className="px-4 py-3.5">Product</th>
                  <th className="px-4 py-3.5">SKU</th>
                  <th className="px-4 py-3.5 text-right">Cost</th>
                  <th className="px-4 py-3.5 text-right">Retail</th>
                  <th className="px-4 py-3.5 text-right">Sale</th>
                  <th className="px-4 py-3.5">Sale status</th>
                  <th className="px-4 py-3.5 text-center">Vendors</th>
                  <th className="px-4 py-3.5 text-center">Sales</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="p-0">
                      <LoadingRows />
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <EmptyState
                        title="No products found"
                        description="Try a different search term or change the product status filter."
                      />
                    </td>
                  </tr>
                ) : (
                  products.map((product) => {
                    const vendorCount = getVendorPrices(product.id).length;
                    const salesCount = getSalesHistory(product.id).length;

                    const hasSale = product.sale_price != null;
                    const saleActive =
                      Number(product.sale_is_current) === 1;

                    return (
                      <tr
                        key={product.id}
                        className="transition-colors hover:bg-blue-50/40"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex min-w-[220px] items-center gap-3">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt=""
                                loading="lazy"
                                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[9px] font-bold text-slate-400">
                                N/A
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="max-w-[250px] truncate font-semibold text-slate-900">
                                {product.name}
                              </p>

                              <p className="mt-1 max-w-[250px] truncate text-[10px] text-slate-400">
                                {product.brand || "No brand"}
                                <span className="mx-1.5">·</span>
                                {product.category || "No category"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-slate-600">
                          {product.sku || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-slate-600">
                          {product.cost_price == null
                            ? "Not set"
                            : money(product.cost_price)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold tabular-nums text-slate-900">
                          {money(product.retail_price)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-emerald-700">
                          {hasSale ? money(product.sale_price) : "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          {saleActive ? (
                            <Badge color="green">Active sale</Badge>
                          ) : hasSale ? (
                            <Badge color="slate">Scheduled / expired</Badge>
                          ) : (
                            <Badge color="slate">No sale</Badge>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <Badge
                            color={vendorCount > 0 ? "blue" : "slate"}
                          >
                            {vendorCount}
                          </Badge>
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <Badge
                            color={salesCount > 0 ? "indigo" : "slate"}
                          >
                            {salesCount}
                          </Badge>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedVendorProduct(product)
                              }
                              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Vendor history
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCustomerProduct(product)
                              }
                              className="whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              Customer history
                            </button>

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEditor(product)}
                                disabled={!product.is_active}
                                className="whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-2 text-[10px] font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Edit prices
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-4 sm:px-5">
            <div>
              <p className="text-xs font-semibold text-slate-700">
                {pagination.total === 0
                  ? "No products"
                  : `Showing ${
                      (page - 1) * PAGE_SIZE + 1
                    }–${Math.min(
                      page * PAGE_SIZE,
                      pagination.total
                    )} of ${pagination.total.toLocaleString("en-US")}`}
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                {PAGE_SIZE} products per page
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Previous
              </Button>

              <span className="min-w-[90px] text-center text-xs font-semibold text-slate-600">
                Page {page} / {pagination.totalPages || 1}
              </span>

              <Button
                disabled={
                  loading ||
                  page >= pagination.totalPages ||
                  pagination.totalPages === 0
                }
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================
          EDIT PRODUCT PRICING
      ===================================================== */}

      {editingProduct && canEdit && (
        <Modal
          eyebrow="Product pricing"
          title="Update product prices"
          subtitle={`${editingProduct.name} · SKU: ${editingProduct.sku || "—"}`}
          onClose={closeEditor}
          size="max-w-2xl"
        >
          <form onSubmit={savePricing}>
            <div className="space-y-5 p-5">

              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <p className="text-xs font-bold text-blue-900">
                  Pricing information
                </p>
                <p className="mt-1 text-xs leading-5 text-blue-800">
                  Update the default cost and selling prices. Vendor purchase
                  prices are maintained separately in vendor pricing.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cost-price"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Cost price (USD)
                  </label>

                  <input
                    id="cost-price"
                    type="number"
                    min="0"
                    step="1"
                    value={form.costPrice}
                    onChange={(event) =>
                      updateField("costPrice", event.target.value)
                    }
                    placeholder="Enter cost price"
                    className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <p className="mt-1 text-[10px] text-slate-400">
                    Leave empty if no default cost is recorded.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="retail-price"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Retail price (USD) *
                  </label>

                  <input
                    id="retail-price"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.retailPrice}
                    onChange={(event) =>
                      updateField("retailPrice", event.target.value)
                    }
                    placeholder="Enter retail price"
                    className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sale-price"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Promotional sale price
                  </label>

                  <input
                    id="sale-price"
                    type="number"
                    min="0"
                    step="1"
                    value={form.salePrice}
                    onChange={(event) =>
                      updateField("salePrice", event.target.value)
                    }
                    placeholder="Leave empty for no sale"
                    className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <p className="mt-1 text-[10px] text-slate-400">
                    Sale price cannot exceed retail price.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Promotional period
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Set when the promotional price should start and end.
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="sale-start"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Sale starts
                    </label>

                    <input
                      id="sale-start"
                      type="datetime-local"
                      value={form.saleStartDate}
                      onChange={(event) =>
                        updateField("saleStartDate", event.target.value)
                      }
                      className="h-11 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sale-end"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Sale ends
                    </label>

                    <input
                      id="sale-end"
                      type="datetime-local"
                      value={form.saleEndDate}
                      onChange={(event) =>
                        updateField("saleEndDate", event.target.value)
                      }
                      className="h-11 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <label
                  htmlFor="change-reason"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Reason for price change
                  <span className="ml-1 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  id="change-reason"
                  rows={3}
                  maxLength={1000}
                  value={form.changeReason}
                  onChange={(event) =>
                    updateField("changeReason", event.target.value)
                  }
                  placeholder="For example: supplier cost changed, promotional offer, or management decision."
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4">
              <Button
                onClick={closeEditor}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="primary"
                disabled={saving || !canEdit}
              >
                {saving ? "Saving changes..." : "Save pricing"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* =====================================================
          VENDOR HISTORY
      ===================================================== */}

      {selectedVendorProduct && (() => {
        const product = selectedVendorProduct;
        const currentPrices = getVendorPrices(product.id);
        const history = getVendorHistory(product.id);

        return (
          <Modal
            eyebrow="Vendor purchase pricing"
            title="Vendor price history"
            subtitle={`${product.name} · SKU: ${product.sku || "—"}`}
            onClose={() => setSelectedVendorProduct(null)}
            size="max-w-6xl"
          >
            <div className="space-y-6 p-5">

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Current vendor prices
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Latest active purchase price for each vendor.
                  </p>
                </div>

                <Table
                  minWidth="700px"
                  columns={[
                    { label: "Vendor" },
                    { label: "Purchase price", align: "right" },
                    { label: "Minimum quantity", align: "right" },
                    { label: "Effective from" },
                    { label: "Status" },
                  ]}
                >
                  {currentPrices.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState
                          title="No vendor prices"
                          description="There are no active vendor prices recorded for this product."
                        />
                      </td>
                    </tr>
                  ) : (
                    currentPrices.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {item.vendor_name || "Unknown vendor"}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                          {money(item.purchase_price)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                          {number(item.minimum_quantity || 1)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTime(
                            item.effective_from || item.created_at
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge color="green">Active</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </Table>
              </section>

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Complete vendor price history
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Historical vendor price changes, newest first.
                  </p>
                </div>

                <Table
                  minWidth="750px"
                  columns={[
                    { label: "Date" },
                    { label: "Vendor" },
                    { label: "Previous price", align: "right" },
                    { label: "New price", align: "right" },
                    { label: "Reason" },
                  ]}
                >
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState
                          title="No price changes recorded"
                          description="Vendor price changes will appear here."
                        />
                      </td>
                    </tr>
                  ) : (
                    history.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {item.vendor_name || "Unknown vendor"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {item.old_price == null
                            ? "First price"
                            : money(item.old_price)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                          {money(item.new_price)}
                        </td>
                        <td className="max-w-[240px] px-4 py-3 text-slate-600">
                          {item.change_reason || "Purchase price updated"}
                        </td>
                      </tr>
                    ))
                  )}
                </Table>
              </section>
            </div>
          </Modal>
        );
      })()}

      {/* =====================================================
          CUSTOMER HISTORY
      ===================================================== */}

      {selectedCustomerProduct && (() => {
        const product = selectedCustomerProduct;
        const currentPrices = getCustomerPrices(product.id);
        const sales = getSalesHistory(product.id);
        const history = getCustomerHistory(product.id);

        const totalQuantity = sales.reduce(
          (sum, item) => sum + Number(item.quantity || 0),
          0
        );

        const totalSales = sales.reduce(
          (sum, item) => sum + Number(item.line_total || 0),
          0
        );

        const uniqueInvoices = new Set(
          sales.map((item) => item.sale_id)
        ).size;

        return (
          <Modal
            eyebrow="Customer pricing and sales"
            title="Customer history"
            subtitle={`${product.name} · SKU: ${product.sku || "—"}`}
            onClose={() => setSelectedCustomerProduct(null)}
            size="max-w-7xl"
          >
            <div className="space-y-7 p-5">

              {/* CUSTOMER PRICES */}

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Current customer-specific prices
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Active customer pricing rules. These are pricing settings,
                    not completed sales.
                  </p>
                </div>

                <Table
                  minWidth="850px"
                  columns={[
                    { label: "Customer" },
                    { label: "Phone" },
                    { label: "Price type" },
                    { label: "Selling price", align: "right" },
                    { label: "Minimum quantity", align: "right" },
                    { label: "Effective from" },
                    { label: "Status" },
                  ]}
                >
                  {currentPrices.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        <EmptyState
                          title="No customer-specific prices"
                          description="Customer pricing rules for this product will appear here."
                        />
                      </td>
                    </tr>
                  ) : (
                    currentPrices.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {item.customer_name || "Unknown customer"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {item.customer_phone || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge color="indigo">
                            {priceTypeLabel(item.price_type)}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                          {money(item.selling_price)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                          {number(item.minimum_quantity || 1)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDate(item.effective_from)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge color="green">Active</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </Table>
              </section>

              {/* ACTUAL SALES */}

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Actual sales history
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Invoice lines containing this product, newest first.
                  </p>
                </div>

                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <Metric
                    label="Invoiced quantity"
                    value={number(totalQuantity)}
                    description="Total quantity invoiced"
                  />
                  <Metric
                    label="Product line sales"
                    value={money(totalSales)}
                    description="Total value of this product's invoice lines"
                  />
                  <Metric
                    label="Unique invoices"
                    value={uniqueInvoices}
                    description={`${sales.length} product sale records`}
                  />
                </div>

                <Table
                  minWidth="1200px"
                  columns={[
                    { label: "Sale date" },
                    { label: "Customer" },
                    { label: "Invoice number" },
                    { label: "Quantity", align: "right" },
                    { label: "Unit price", align: "right" },
                    { label: "Discount", align: "right" },
                    { label: "Line total", align: "right" },
                    { label: "Invoice total", align: "right" },
                    { label: "Status" },
                  ]}
                >
                  {sales.length === 0 ? (
                    <tr>
                      <td colSpan={9}>
                        <EmptyState
                          title="No sales history"
                          description="No invoice lines have been recorded for this product yet."
                        />
                      </td>
                    </tr>
                  ) : (
                    sales.map((item) => (
                      <tr
                        key={item.sale_item_id}
                        className="hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTime(item.sale_date)}
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">
                            {item.customer_name || "Walk-in Customer"}
                          </p>
                          {item.customer_phone && (
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {item.customer_phone}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[10px] font-semibold text-indigo-700">
                          {item.invoice_number || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-800">
                          {number(item.quantity)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
                          {money(item.unit_price)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {money(item.discount_amount)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                          {money(item.line_total)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-700">
                          {money(item.grand_total)}
                        </td>

                        <td className="px-4 py-3">
                          <Badge
                            color={
                              String(item.status).toUpperCase() === "COMPLETED"
                                ? "green"
                                : "slate"
                            }
                          >
                            {item.status || "—"}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </Table>

                {sales.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-end gap-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div>
                      <p className="text-[10px] text-slate-500">
                        Total quantity
                      </p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
                        {number(totalQuantity)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-500">
                        Total product sales
                      </p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
                        {money(totalSales)}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* CUSTOMER PRICE HISTORY */}

              <section>
                <div className="mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Customer price change history
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Historical changes to customer pricing rules, separate
                    from actual invoice sales.
                  </p>
                </div>

                <Table
                  minWidth="900px"
                  columns={[
                    { label: "Date" },
                    { label: "Customer" },
                    { label: "Price type" },
                    { label: "Previous price", align: "right" },
                    { label: "New price", align: "right" },
                    { label: "Reason" },
                  ]}
                >
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState
                          title="No customer price changes"
                          description="Changes to customer-specific pricing will appear here."
                        />
                      </td>
                    </tr>
                  ) : (
                    history.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {formatDateTime(item.created_at)}
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">
                            {item.customer_name || "Unknown customer"}
                          </p>
                          {item.customer_phone && (
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {item.customer_phone}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <Badge color="slate">
                            {priceTypeLabel(item.price_type)}
                          </Badge>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {item.old_price == null
                            ? "First price"
                            : money(item.old_price)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                          {money(item.new_price)}
                        </td>

                        <td className="max-w-[240px] px-4 py-3 text-slate-600">
                          {item.change_reason || "Customer price updated"}
                        </td>
                      </tr>
                    ))
                  )}
                </Table>
              </section>
            </div>
          </Modal>
        );
      })()}
    </main>
  );
}