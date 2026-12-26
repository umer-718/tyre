
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

/* ========================================================
   HELPERS
======================================================== */

function getLocations(product) {
  try {
    if (Array.isArray(product?.bin_locations)) {
      return product.bin_locations;
    }

    if (typeof product?.bin_locations === "string") {
      const parsed = JSON.parse(product.bin_locations || "[]");
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    return [];
  }

  return [];
}

function formatUSD(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function isProductActive(value) {
  return (
    value === true ||
    value === 1 ||
    value === "1" ||
    String(value).toLowerCase() === "true"
  );
}

function getErrorMessage(error, fallback) {
  return error instanceof Error && error.message
    ? error.message
    : fallback;
}

/* ========================================================
   LOCATION DISPLAY
======================================================== */

function LocationBadges({ product }) {
  const locations = getLocations(product);

  if (!locations.length) {
    return (
      <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
        Not allocated
      </span>
    );
  }

  return (
    <div className="min-w-[150px] max-w-[220px] space-y-1.5">
      {locations.map((loc, index) => (
        <div
          key={`${product.id}-${index}`}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2"
        >
          <p className="truncate text-[11px] font-semibold text-slate-800">
            {loc.warehouse || "Warehouse"}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            Rack: {loc.rack || "-"}
            <span className="mx-1 text-slate-300">/</span>
            Bin: {loc.bin || "-"}
          </p>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400">
              Quantity
            </span>

            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
              {formatNumber(loc.quantity)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ========================================================
   STATUS BADGE
======================================================== */

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />

      {active ? "Active" : "Archived"}
    </span>
  );
}

/* ========================================================
   PRODUCT IMAGE
======================================================== */

function ProductImage({ product }) {
  if (product.image_url) {
    return (
      <img
        src={product.image_url}
        alt={product.name || "Product"}
        loading="lazy"
        className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-white object-cover"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-[9px] font-bold uppercase text-slate-400">
      No image
    </div>
  );
}

/* ========================================================
   LOADING
======================================================== */

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, index) => (
        <tr key={index}>
          {Array.from({ length: 10 }).map((__, cell) => (
            <td key={cell} className="px-4 py-4">
              <div className="h-3 animate-pulse rounded bg-slate-100" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function LoadingWorkspace() {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-10">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

      <p className="mt-4 text-sm font-semibold text-slate-800">
        Preparing inventory
      </p>

      <p className="mt-1 text-xs text-slate-400">
        Verifying access and loading your workspace.
      </p>
    </div>
  );
}

/* ========================================================
   ALERT
======================================================== */

function Alert({ type, message, onDismiss }) {
  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${styles}`}
    >
      <p className="leading-5">{message}</p>

      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-md px-2 py-1 font-semibold hover:bg-white/70"
        aria-label="Dismiss notification"
      >
        Dismiss
      </button>
    </div>
  );
}

/* ========================================================
   SUMMARY CARD
======================================================== */

function SummaryCard({ label, value, description, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-[11px] text-slate-400">
        {description}
      </p>

      <div
        className={`mt-3 h-1 w-10 rounded-full ${
          colors[color] || colors.blue
        }`}
      />
    </div>
  );
}

/* ========================================================
   INVENTORY PAGE
======================================================== */

export default function InventoryPage() {
  const [products, setProducts] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [permissionLoading, setPermissionLoading] = useState(true);

  const [permissions, setPermissions] = useState([]);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  /* ======================================================
     PERMISSIONS
  ====================================================== */

  const hasPermission = useCallback(
    (module, action) =>
      permissions.some(
        (permission) =>
          String(permission?.module_key ?? "")
            .trim()
            .toLowerCase() === module.trim().toLowerCase() &&
          String(permission?.action ?? "")
            .trim()
            .toLowerCase() === action.trim().toLowerCase()
      ),
    [permissions]
  );

  const canView = hasPermission("inventory", "view");
  const canCreate = hasPermission("inventory", "create");
  const canEdit = hasPermission("inventory", "update");
  const canDelete = hasPermission("inventory", "delete");

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to verify permissions."
          );
        }

        if (!cancelled) {
          setPermissions(
            Array.isArray(data.permissions)
              ? data.permissions
              : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            getErrorMessage(
              err,
              "Unable to verify your permissions."
            )
          );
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

  /* ======================================================
     LOAD PRODUCTS
  ====================================================== */

  const loadProducts = useCallback(async () => {
    if (!canView) {
      setProducts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search: search.trim(),
        status,
        page: String(page),
        limit: "20",
      });

      const response = await fetch(
        `/api/inventory?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load inventory products."
        );
      }

      const loadedProducts = Array.isArray(data.products)
        ? data.products
        : [];

      setProducts(loadedProducts);

      const nextPagination = data.pagination || {};

      setPagination({
        page: Number(nextPagination.page || page),
        limit: Number(nextPagination.limit || 20),
        total: Number(nextPagination.total || 0),
        totalPages: Number(nextPagination.totalPages || 0),
      });
    } catch (err) {
      setProducts([]);

      setError(
        getErrorMessage(err, "Unable to load inventory.")
      );
    } finally {
      setLoading(false);
    }
  }, [search, status, page, canView]);

  useEffect(() => {
    if (permissionLoading || !canView) return;

    const timer = setTimeout(() => {
      loadProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [
    permissionLoading,
    canView,
    loadProducts,
    refreshKey,
  ]);

  /* ======================================================
     ARCHIVE PRODUCT
  ====================================================== */

  async function deleteProduct(product) {
    if (!canDelete) {
      setError("You do not have permission to archive products.");
      return;
    }

    const confirmed = window.confirm(
      `Archive "${product.name}"?\n\nSKU: ${
        product.sku || "Not assigned"
      }\n\nProduct history and stock movement records will be preserved.`
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/inventory/${product.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to archive this product."
        );
      }

      setSuccess(
        `"${product.name}" was archived successfully.`
      );

      // If the current page only contains one product,
      // move to the previous page after archiving it.
      if (products.length === 1 && page > 1) {
        setPage((current) => Math.max(1, current - 1));
      } else {
        setRefreshKey((current) => current + 1);
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to archive product.")
      );
    } finally {
      setDeletingId(null);
    }
  }

  /* ======================================================
     SEARCH AND FILTER HANDLERS
  ====================================================== */

  function clearFilters() {
    setSearch("");
    setStatus("ACTIVE");
    setPage(1);
  }

  function refreshProducts() {
    setSuccess("");
    setRefreshKey((current) => current + 1);
  }

  /* ======================================================
     DERIVED VALUES
  ====================================================== */

  const startItem =
    pagination.total === 0
      ? 0
      : (page - 1) * pagination.limit + 1;

  const endItem = Math.min(
    page * pagination.limit,
    pagination.total
  );

  const activeProductsOnPage = useMemo(
    () => products.filter((product) => isProductActive(product.is_active)).length,
    [products]
  );

  const archivedProductsOnPage = products.length - activeProductsOnPage;

  /* ======================================================
     ACCESS STATES
  ====================================================== */

  if (permissionLoading) {
    return (
      <div className="w-full min-w-0 space-y-4 p-4 sm:p-6">
        <LoadingWorkspace />
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="w-full min-w-0 p-4 sm:p-6">
        <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl font-bold text-red-600">
            !
          </div>

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error ||
              "You do not have permission to view inventory products. Please contact your administrator."}
          </p>

          <Link
            href="/dashboard"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  /* ======================================================
     MAIN WORKSPACE
  ====================================================== */

  return (
    <div className="w-full min-w-0 space-y-5 p-4 text-slate-900 sm:p-6">

      {/* PAGE HEADER */}

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
              Inventory
            </span>

            <span className="text-xs text-slate-400">
              Product Management
            </span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Product Catalogue
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage products, pricing, stock availability and warehouse locations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refreshProducts}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={loading ? "animate-spin" : ""}>
              ↻
            </span>
            Refresh
          </button>

          {canCreate && (
            <Link
              href="/dashboard/inventory/add"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
            >
              <span className="text-base leading-none">+</span>
              Add New Product
            </Link>
          )}
        </div>
      </section>

      {/* NOTIFICATIONS */}

      {error && (
        <Alert
          type="error"
          message={error}
          onDismiss={() => setError("")}
        />
      )}

      {success && (
        <Alert
          type="success"
          message={success}
          onDismiss={() => setSuccess("")}
        />
      )}

      {/* SUMMARY */}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Total Products"
          value={formatNumber(pagination.total)}
          description="Products matching current filters"
          color="blue"
        />

        <SummaryCard
          label="Active on This Page"
          value={formatNumber(activeProductsOnPage)}
          description="Active products in current results"
          color="green"
        />

        <SummaryCard
          label="Archived on This Page"
          value={formatNumber(archivedProductsOnPage)}
          description="Archived products in current results"
          color="slate"
        />
      </section>

      {/* PRODUCT CATALOGUE */}

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* CATALOGUE HEADER */}

        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Inventory Records
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Search, filter and manage your product catalogue.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
              {formatNumber(pagination.total)} Records
            </span>
          </div>
        </div>

        {/* SEARCH AND FILTERS */}

        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-[minmax(0,1fr)_190px_auto] sm:items-end">

          <div className="min-w-0">
            <label
              htmlFor="inventory-search"
              className="mb-1.5 block text-xs font-semibold text-slate-600"
            >
              Search products
            </label>

            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                id="inventory-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search name, SKU, barcode, brand or category..."
                aria-label="Search inventory products"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-16 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  Clear
                </button>
              )}
            </div>

            <p className="mt-1.5 text-[10px] text-slate-400">
              Search using product name, SKU, barcode, brand or category.
            </p>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="inventory-status"
              className="mb-1.5 block text-xs font-semibold text-slate-600"
            >
              Product status
            </label>

            <select
              id="inventory-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
            >
              <option value="ACTIVE">Active Products</option>
              <option value="INACTIVE">Archived Products</option>
              <option value="ALL">All Products</option>
            </select>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!search && status === "ACTIVE"}
            className="h-11 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset Filters
          </button>
        </div>

        {/* TABLE SUMMARY */}

        <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p className="text-xs font-bold text-slate-800">
              {status === "ACTIVE"
                ? "Active Products"
                : status === "INACTIVE"
                  ? "Archived Products"
                  : "All Products"}
            </p>

            <p className="mt-1 text-[10px] text-slate-400">
              All product prices are displayed in USD.
            </p>
          </div>

          <p className="text-[11px] text-slate-500">
            Showing{" "}
            <strong className="text-slate-800">
              {loading ? "..." : formatNumber(startItem)}
            </strong>
            {" – "}
            <strong className="text-slate-800">
              {loading ? "..." : formatNumber(endItem)}
            </strong>
            {" of "}
            <strong className="text-slate-800">
              {formatNumber(pagination.total)}
            </strong>
          </p>
        </div>

        {/* PRODUCT TABLE */}

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">
                  Product
                </th>

                <th className="whitespace-nowrap px-4 py-3">
                  SKU
                </th>

                <th className="whitespace-nowrap px-4 py-3">
                  Brand
                </th>

                <th className="whitespace-nowrap px-4 py-3">
                  Category
                </th>

                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Price
                </th>

                <th className="whitespace-nowrap px-4 py-3 text-right">
                  On Hand
                </th>

                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Available
                </th>

                <th className="whitespace-nowrap px-4 py-3">
                  Warehouse Locations
                </th>

                <th className="whitespace-nowrap px-4 py-3">
                  Status
                </th>

                <th className="whitespace-nowrap px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <LoadingRows />
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-400">
                      —
                    </div>

                    <h3 className="mt-4 text-sm font-bold text-slate-800">
                      No products found
                    </h3>

                    <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                      {search
                        ? "No products match your search. Try another name, SKU, barcode or brand."
                        : "There are no products available for the selected status."}
                    </p>

                    {search || status !== "ACTIVE" ? (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        Reset Filters
                      </button>
                    ) : (
                      canCreate && (
                        <Link
                          href="/dashboard/inventory/add"
                          className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          Add Your First Product
                        </Link>
                      )
                    )}
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const active = isProductActive(product.is_active);

                  return (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      {/* PRODUCT */}

                      <td className="px-4 py-3">
                        <div className="flex min-w-[210px] items-center gap-3">
                          <ProductImage product={product} />

                          <div className="min-w-0">
                            <Link
                              href={`/dashboard/inventory/${product.id}`}
                              className="block max-w-[220px] truncate text-xs font-bold text-slate-800 transition hover:text-blue-700"
                            >
                              {product.name || "Unnamed Product"}
                            </Link>

                            <p className="mt-1 max-w-[220px] truncate text-[10px] text-slate-400">
                              {product.description || "No description available"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}

                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-[10px] font-semibold text-slate-700">
                          {product.sku || "—"}
                        </span>
                      </td>

                      {/* BRAND */}

                      <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-600">
                        {product.brand || "—"}
                      </td>

                      {/* CATEGORY */}

                      <td className="px-4 py-3">
                        <span className="inline-block max-w-[130px] truncate rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-700">
                          {product.category || "Uncategorized"}
                        </span>
                      </td>

                      {/* PRICE */}

                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold tabular-nums text-slate-800">
                        {formatUSD(product.regular_price)}
                      </td>

                      {/* ON HAND */}

                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold tabular-nums text-slate-700">
                        {formatNumber(product.total_on_hand)}
                      </td>

                      {/* AVAILABLE */}

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold tabular-nums text-emerald-700">
                          {formatNumber(product.total_available)}
                        </span>
                      </td>

                      {/* LOCATIONS */}

                      <td className="px-4 py-3 align-top">
                        <LocationBadges product={product} />
                      </td>

                      {/* STATUS */}

                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge active={active} />
                      </td>

                      {/* ACTIONS */}

                      <td className="px-4 py-3">
                        <div className="flex min-w-[165px] items-center justify-end gap-1.5">
                          <Link
                            href={`/dashboard/inventory/${product.id}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            View
                          </Link>

                          {active && canEdit && (
                            <Link
                              href={`/dashboard/inventory/${product.id}?edit=1`}
                              className="rounded-lg bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-blue-700"
                            >
                              Edit
                            </Link>
                          )}

                          {active && canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteProduct(product)}
                              disabled={deletingId === product.id}
                              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-[10px] font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === product.id
                                ? "Archiving..."
                                : "Archive"}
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

        <div className="flex flex-col gap-3 border-t border-slate-100 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Catalogue Navigation
            </p>

            <p className="mt-1 text-[10px] text-slate-400">
              Page {page} of {pagination.totalPages || 1}
              {" · "}
              {formatNumber(pagination.total)} total records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() =>
                setPage((current) => Math.max(1, current - 1))
              }
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="min-w-[75px] rounded-lg bg-slate-100 px-3 py-2.5 text-center text-xs font-bold text-slate-700">
              {page} / {pagination.totalPages || 1}
            </span>

            <button
              type="button"
              disabled={
                loading ||
                !pagination.totalPages ||
                page >= pagination.totalPages
              }
              onClick={() =>
                setPage((current) => current + 1)
              }
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400">
        <p>TYRE ERP · Inventory Management</p>
        <p>Product Catalogue Workspace</p>
      </footer>
    </div>
  );
}
