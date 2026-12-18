"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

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
  }).format(Number(value || 0));
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-US");
}

function StatCard({ title, value, description, accent }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`h-10 w-1.5 shrink-0 rounded-full ${accent}`} />
      </div>
    </div>
  );
}

function LocationBadges({ product }) {
  const locations = getLocations(product);

  if (!locations.length) {
    return (
      <span className="inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
        Not allocated
      </span>
    );
  }

  return (
    <div className="min-w-[190px] space-y-2">
      {locations.map((loc, index) => (
        <div
          key={`${product.id}-${index}`}
          className="rounded-xl border border-slate-200 bg-slate-50 p-3"
        >
          <p className="text-xs font-semibold text-slate-800">
            {loc.warehouse || "Warehouse"}
          </p>

          <p className="mt-1 text-[11px] text-slate-500">
            Rack: {loc.rack || "-"} / Bin: {loc.bin || "-"}
          </p>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400">
              Allocated quantity
            </span>

            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              {formatNumber(loc.quantity)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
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

function ProductImage({ product }) {
  return product.image_url ? (
    <img
      src={product.image_url}
      alt={product.name || "Product"}
      loading="lazy"
      className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-cover"
    />
  ) : (
    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-[10px] font-bold uppercase tracking-wide text-slate-400">
      No image
    </div>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={index}>
          {Array.from({ length: 10 }).map((__, cell) => (
            <td key={cell} className="px-5 py-5">
              <div className="h-4 animate-pulse rounded-md bg-slate-100" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function Alert({ type, message, onDismiss }) {
  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`mb-5 flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <p className="leading-6">{message}</p>

      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-md px-2 py-1 font-semibold opacity-70 transition hover:bg-white/60 hover:opacity-100"
        aria-label="Dismiss notification"
      >
        Close
      </button>
    </div>
  );
}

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

  const hasPermission = useCallback(
    (module, action) =>
      permissions.some(
        (permission) =>
          permission.module_key === module &&
          permission.action === action
      ),
    [permissions]
  );

  const canView = hasPermission("inventory", "view");
  const canCreate = hasPermission("inventory", "create");
  const canEdit = hasPermission("inventory", "update");
  const canDelete = hasPermission("inventory", "delete");

  // Load current user's permissions.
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

  // Load inventory products.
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
        search,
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
          data.message || "Unable to load products."
        );
      }

      setProducts(
        Array.isArray(data.products) ? data.products : []
      );

      setPagination(
        data.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [search, status, page, canView]);

  useEffect(() => {
    if (permissionLoading || !canView) return;

    const timer = setTimeout(() => {
      loadProducts();
    }, 250);

    return () => clearTimeout(timer);
  }, [permissionLoading, canView, loadProducts]);

  // Archive product.
  async function deleteProduct(product) {
    if (!canDelete) {
      setError("You do not have permission to archive products.");
      return;
    }

    const confirmed = window.confirm(
      `Archive "${product.name}"?\n\nSKU: ${product.sku}\n\nProduct history will be preserved.`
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
          data.message || "Unable to archive product."
        );
      }

      setSuccess(`"${product.name}" was archived successfully.`);

      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to archive product.");
    } finally {
      setDeletingId(null);
    }
  }

  const startItem =
    pagination.total === 0
      ? 0
      : (page - 1) * pagination.limit + 1;

  const endItem = Math.min(
    page * pagination.limit,
    pagination.total
  );

  if (permissionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f6fa] p-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-8 py-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="mt-5 text-sm font-bold text-slate-800">
            Verifying your access
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Preparing your inventory workspace.
          </p>
        </div>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f6fa] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-2xl font-bold text-red-600">
            !
          </div>

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Access Denied
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error ||
              "You do not have permission to view inventory products. Please contact your administrator."}
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f6fa] p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* PAGE HEADER */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="px-5 py-7 sm:px-8 sm:py-9">

            <div className="mb-7">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-blue-500 bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/30 transition hover:border-blue-400 hover:bg-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
              >
                Back to Dashboard
              </Link>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                  Tyre ERP Management
                </p>

                <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Inventory Management
                </h1>

                <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
                  Manage your product catalogue, pricing, stock levels
                  and warehouse allocations from one centralized workspace.
                </p>
              </div>

              {canCreate && (
                <Link
                  href="/dashboard/inventory/add"
                  className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
                >
                  Add New Product
                </Link>
              )}
            </div>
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

        {/* OVERVIEW CARDS */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Products"
            value={formatNumber(pagination.total)}
            description="Products matching your current filters"
            accent="bg-blue-600"
          />

          <StatCard
            title="Current Page"
            value={`${page} / ${Math.max(pagination.totalPages, 1)}`}
            description="Your current catalogue page"
            accent="bg-violet-600"
          />

          <StatCard
            title="Products Displayed"
            value={formatNumber(products.length)}
            description="Products loaded on this page"
            accent="bg-emerald-600"
          />
        </section>

        {/* PRODUCT CATALOGUE */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* SECTION HEADER */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                Inventory Records
              </p>

              <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                Product Catalogue
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Search, filter and manage your inventory products.
              </p>
            </div>

            <span className="inline-flex w-fit rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700">
              {formatNumber(pagination.total)} Products
            </span>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_auto] lg:items-end">

            <div className="min-w-0">
              <label
                htmlFor="inventory-search"
                className="mb-2 block text-xs font-semibold text-slate-600"
              >
                Search Products
              </label>

              <div className="relative">
                <input
                  id="inventory-search"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by product, SKU, brand..."
                  aria-label="Search inventory products"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 pr-16 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    aria-label="Clear search"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="inventory-status"
                className="mb-2 block text-xs font-semibold text-slate-600"
              >
                Product Status
              </label>

              <select
                id="inventory-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter products by status"
                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              >
                <option value="ACTIVE">Active Products</option>
                <option value="INACTIVE">Archived Products</option>
                <option value="ALL">All Products</option>
              </select>
            </div>

            <div className="flex min-w-0 items-end">
              <button
                type="button"
                onClick={loadProducts}
                disabled={loading}
                className="inline-flex h-12 w-full items-center justify-center whitespace-nowrap rounded-xl bg-blue-600 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 lg:w-auto"
              >
                {loading ? "Refreshing..." : "Refresh Products"}
              </button>
            </div>
          </div>

          {/* TABLE INFORMATION */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="text-sm font-bold text-slate-800">
                All Products
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Product prices are displayed in USD.
              </p>
            </div>

            <p className="text-xs text-slate-500">
              Showing{" "}
              <strong className="text-slate-800">
                {loading ? "..." : startItem}
              </strong>
              {" - "}
              <strong className="text-slate-800">
                {loading ? "..." : endItem}
              </strong>
              {" of "}
              <strong className="text-slate-800">
                {formatNumber(pagination.total)}
              </strong>
            </p>
          </div>

          {/* PRODUCTS TABLE */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1300px] text-left text-sm">
              <thead className="bg-slate-950 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                <tr>
                  <th className="px-5 py-4">Product Information</th>
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Brand</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4 text-right">Price</th>
                  <th className="px-5 py-4 text-right">On Hand</th>
                  <th className="px-5 py-4 text-right">Available</th>
                  <th className="px-5 py-4">Warehouse Locations</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <LoadingRows />
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-5 py-20 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-400">
                        No data
                      </div>

                      <h3 className="mt-4 text-base font-bold text-slate-800">
                        No products found
                      </h3>

                      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                        {search
                          ? "No products match your search. Try another product name, SKU or brand."
                          : "There are currently no products available for the selected filter."}
                      </p>

                      {search && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setPage(1);
                          }}
                          className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          Clear Search
                        </button>
                      )}

                      {!search && canCreate && status !== "INACTIVE" && (
                        <Link
                          href="/dashboard/inventory/add"
                          className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          Add Your First Product
                        </Link>
                      )}
                    </td>
                  </tr>
                ) : (
                  products.map((product) => (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-[230px] items-center gap-3">
                          <ProductImage product={product} />

                          <div className="min-w-0">
                            <Link
                              href={`/dashboard/inventory/${product.id}`}
                              className="block max-w-[230px] truncate font-semibold text-slate-800 transition hover:text-blue-700"
                            >
                              {product.name || "Unnamed Product"}
                            </Link>

                            <p className="mt-1 max-w-[230px] truncate text-xs text-slate-400">
                              {product.description || "No description available"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700">
                          {product.sku || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {product.brand || "-"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700">
                          {product.category || "Uncategorized"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right font-semibold tabular-nums text-slate-800">
                        {formatUSD(product.regular_price)}
                      </td>

                      <td className="px-5 py-4 text-right font-semibold tabular-nums text-slate-700">
                        {formatNumber(product.total_on_hand)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex rounded-lg bg-emerald-50 px-2.5 py-1.5 font-bold tabular-nums text-emerald-700">
                          {formatNumber(product.total_available)}
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <LocationBadges product={product} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge active={Boolean(product.is_active)} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex min-w-[190px] justify-end gap-2">
                          <Link
                            href={`/dashboard/inventory/${product.id}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            View
                          </Link>

                          {product.is_active && canEdit && (
                            <Link
                              href={`/dashboard/inventory/${product.id}?edit=1`}
                              className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                              Edit
                            </Link>
                          )}

                          {product.is_active && canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteProduct(product)}
                              disabled={deletingId === product.id}
                              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId === product.id
                                ? "Archiving..."
                                : "Archive"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col gap-4 border-t border-slate-100 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-slate-800">
                Catalogue Navigation
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Page {page} of {pagination.totalPages || 1}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="min-w-[85px] rounded-xl bg-slate-100 px-3 py-2.5 text-center text-sm font-bold text-slate-700">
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
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="flex flex-wrap items-center justify-between gap-2 px-2 pb-2 text-xs text-slate-400">
          <p>Tyre ERP · Inventory Management</p>
          <p>Product Catalogue Workspace</p>
        </footer>
      </div>
    </main>
  );
}