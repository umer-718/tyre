
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

function formatQuantity(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number.toFixed(3) : " 00";
}

function parseBinLocations(value) {
  let bins = value || [];

  if (typeof bins === "string") {
    try {
      bins = JSON.parse(bins);
    } catch {
      bins = [];
    }
  }

  if (!Array.isArray(bins)) return [];

  return bins;
}

function getLocations(row) {
  const bins = parseBinLocations(row.bin_locations);

  return bins.length
    ? bins
    : [
        {
          rack: "Unallocated",
          bin: "-",
          quantity: row.unallocated_quantity,
        },
      ];
}

function SummaryCard({ label, value, description, accent }) {
  const accents = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    violet: "bg-violet-50 text-violet-700 ring-violet-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };

  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
            accents[accent] || accents.slate
          }`}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-current" />
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="grid grid-cols-4 gap-4 rounded-xl border border-slate-100 p-4"
        >
          {Array.from({ length: 4 }).map((__, cell) => (
            <div
              key={cell}
              className="h-4 animate-pulse rounded bg-slate-100"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function StockTable({ rows, loading }) {
  const flattenedRows = useMemo(
    () =>
      rows.flatMap((row) =>
        getLocations(row).map((location, locationIndex) => ({
          row,
          location,
          locationIndex,
        }))
      ),
    [rows]
  );

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (!flattenedRows.length) {
    return (
      <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
          <div className="h-7 w-7 rounded-lg border-2 border-slate-400" />
        </div>
        <h3 className="mt-5 text-base font-semibold text-slate-800">
          No stock records found
        </h3>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Try changing your search or selecting another warehouse to find
          matching stock records.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[1450px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-4 font-semibold">Product</th>
              <th className="px-4 py-4 font-semibold">Warehouse</th>
              <th className="px-4 py-4 font-semibold">Rack</th>
              <th className="px-4 py-4 font-semibold">Bin</th>
              <th className="px-4 py-4 text-right font-semibold">Bin Qty</th>
              <th className="px-4 py-4 text-right font-semibold">Allocated</th>
              <th className="px-4 py-4 text-right font-semibold">Unallocated</th>
              <th className="px-4 py-4 text-right font-semibold">Overallocated</th>
              <th className="px-4 py-4 text-right font-semibold">On Hand</th>
              <th className="px-4 py-4 text-right font-semibold">Reserved</th>
              <th className="px-4 py-4 text-right font-semibold">Available</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {flattenedRows.map(({ row, location, locationIndex }) => (
              <tr
                key={`${row.product_id}-${row.warehouse_id}-${locationIndex}`}
                className="transition hover:bg-blue-50/40"
              >
                <td className="px-4 py-4">
                  <p className="font-semibold text-slate-800">
                    {row.product_name || "Unnamed product"}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    SKU: {row.sku || "-"}
                  </p>
                </td>

                <td className="px-4 py-4">
                  <p className="font-medium text-slate-700">
                    {row.warehouse_name || "-"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {row.warehouse_code || "-"}
                  </p>
                </td>

                <td className="px-4 py-4 text-slate-600">
                  {location.rack || "-"}
                </td>

                <td className="px-4 py-4">
                  <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                    {location.bin || "-"}
                  </span>
                </td>

                <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-700">
                  {formatQuantity(location.quantity)}
                </td>

                <td className="px-4 py-4 text-right tabular-nums text-slate-600">
                  {formatQuantity(row.allocated_quantity)}
                </td>

                <td className="px-4 py-4 text-right tabular-nums text-slate-600">
                  {formatQuantity(row.unallocated_quantity)}
                </td>

                <td className="px-4 py-4 text-right tabular-nums">
                  <span
                    className={
                      Number(row.overallocated_quantity || 0) > 0
                        ? "font-semibold text-rose-600"
                        : "text-slate-600"
                    }
                  >
                    {formatQuantity(row.overallocated_quantity)}
                  </span>
                </td>

                <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-700">
                  {formatQuantity(row.quantity_on_hand)}
                </td>

                <td className="px-4 py-4 text-right tabular-nums text-amber-700">
                  {formatQuantity(row.quantity_reserved)}
                </td>

                <td className="px-4 py-4 text-right">
                  <span className="font-bold tabular-nums text-emerald-700">
                    {formatQuantity(row.quantity_available)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile and tablet cards */}
      <div className="space-y-3 p-3 lg:hidden">
        {flattenedRows.map(({ row, location, locationIndex }) => (
          <article
            key={`${row.product_id}-${row.warehouse_id}-${locationIndex}`}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-900">
                  {row.product_name || "Unnamed product"}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  SKU: {row.sku || "-"}
                </p>
              </div>

              <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">
                {formatQuantity(row.quantity_available)} available
              </span>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Warehouse location
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                {row.warehouse_name || "-"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {row.warehouse_code || "-"} / {location.rack || "-"} /{" "}
                {location.bin || "-"}
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Bin quantity:{" "}
                <span className="font-semibold text-slate-800">
                  {formatQuantity(location.quantity)}
                </span>
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["On Hand", row.quantity_on_hand, "slate"],
                ["Reserved", row.quantity_reserved, "amber"],
                ["Allocated", row.allocated_quantity, "blue"],
                ["Unallocated", row.unallocated_quantity, "slate"],
                ["Overallocated", row.overallocated_quantity, "rose"],
                ["Available", row.quantity_available, "emerald"],
              ].map(([label, value, color]) => {
                const colors = {
                  slate: "text-slate-800",
                  amber: "text-amber-700",
                  blue: "text-blue-700",
                  rose: "text-rose-700",
                  emerald: "text-emerald-700",
                };

                return (
                  <div
                    key={label}
                    className="rounded-lg border border-slate-100 p-3"
                  >
                    <p className="text-xs text-slate-500">{label}</p>
                    <p
                      className={`mt-1 text-sm font-bold tabular-nums ${
                        colors[color]
                      }`}
                    >
                      {formatQuantity(value)}
                    </p>
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export default function WarehouseStockReportPage() {
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const canView = permissions.some(
    (permission) =>
      permission.module_key === "warehouses" &&
      permission.action === "view"
  );

  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [warehouses, setWarehouses] = useState([]);

  const [warehouseId, setWarehouseId] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.is_active),
    [warehouses]
  );

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams();

      if (warehouseId) {
        query.set("warehouseId", warehouseId);
      }

      if (search.trim()) {
        query.set("search", search.trim());
      }

      const response = await fetch(
        `/api/reports/warehouse-stock?${query.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load report.");
      }

      setRows(data.rows || []);
      setTotals(data.totals || {});
    } catch (err) {
      setError(err.message || "Unable to load warehouse stock report.");
      setRows([]);
      setTotals({});
    } finally {
      setLoading(false);
    }
  }, [warehouseId, search]);

  // Load current user's permissions
  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load permissions.");
        }

        const data = await response.json();

        if (cancelled) return;

        setPermissions(data.permissions || []);
        setPermissionsLoaded(true);
      } catch (err) {
        if (cancelled) return;

        setError(err.message || "Unable to load permissions.");
        setPermissionsLoaded(true);
      }
    }

    loadPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load warehouses
  useEffect(() => {
    if (!canView) return;

    let cancelled = false;

    async function loadWarehouses() {
      try {
        const response = await fetch("/api/warehouses", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load warehouses.");
        }

        if (!cancelled) {
          setWarehouses(data.warehouses || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load warehouses.");
        }
      }
    }

    loadWarehouses();

    return () => {
      cancelled = true;
    };
  }, [canView]);

  // Reload report when filters change
  useEffect(() => {
    if (!canView) return;

    let cancelled = false;

    async function refreshReport() {
      try {
        await loadReport();
      } catch {
        // loadReport handles and displays request errors.
      }
    }

    if (!cancelled) {
      refreshReport();
    }

    return () => {
      cancelled = true;
    };
  }, [canView, loadReport]);

  // Export report as CSV
  function exportCSV() {
    if (!rows.length || exporting) return;

    setExporting(true);

    try {
      const headers = [
        "SKU",
        "Product",
        "Warehouse",
        "Warehouse Code",
        "Rack",
        "Bin",
        "Bin Quantity",
        "Allocated",
        "Unallocated",
        "Overallocated",
        "On Hand",
        "Reserved",
        "Available",
      ];

      const values = rows.flatMap((row) =>
        getLocations(row).map((location) => [
          row.sku,
          row.product_name,
          row.warehouse_name,
          row.warehouse_code,
          location.rack,
          location.bin,
          location.quantity,
          row.allocated_quantity,
          row.unallocated_quantity,
          row.overallocated_quantity,
          row.quantity_on_hand,
          row.quantity_reserved,
          row.quantity_available,
        ])
      );

      const escapeCSV = (value) =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

      const csv = [headers, ...values]
        .map((line) => line.map(escapeCSV).join(","))
        .join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "warehouse-stock-report.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch {
      setError("Unable to export the CSV report.");
    } finally {
      setExporting(false);
    }
  }

  // Permission loading state
  if (!permissionsLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <h2 className="mt-5 font-semibold text-slate-800">
            Checking access
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Verifying your warehouse report permissions.
          </p>
        </div>
      </main>
    );
  }

  // Permission denied state
  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
            <span className="h-4 w-4 rounded-full border-2 border-rose-500" />
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Access restricted
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            You do not have permission to view warehouse stock reports.
            Contact your administrator if you need access.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Return to dashboard
          </Link>
        </div>
      </main>
    );
  }

  const summaryCards = [
    {
      label: "Products",
      value: totals.products ?? 0,
      description: "Products in this report",
      accent: "blue",
    },
    {
      label: "Warehouses",
      value: totals.warehouses ?? 0,
      description: "Warehouses represented",
      accent: "violet",
    },
    {
      label: "Total On Hand",
      value: formatQuantity(totals.onHand),
      description: "Physical stock quantity",
      accent: "slate",
    },
    {
      label: "Total Reserved",
      value: formatQuantity(totals.reserved),
      description: "Quantity reserved",
      accent: "amber",
    },
    {
      label: "Total Available",
      value: formatQuantity(totals.available),
      description: "Quantity available for use",
      accent: "emerald",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1700px] space-y-6">

        {/* Page header */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="flex flex-col justify-between gap-6 px-5 py-7 sm:px-8 sm:py-9 lg:flex-row lg:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  Warehouse management
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Warehouse Stock Report
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Monitor product quantities, bin allocations, reservations and
                available inventory across your warehouses.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={exportCSV}
                disabled={!rows.length || loading || exporting}
                className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {exporting ? "Exporting..." : "Export CSV"}
              </button>

              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </section>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"
          >
            <div>
              <p className="text-sm font-semibold text-rose-800">
                Something went wrong
              </p>
              <p className="mt-1 text-sm text-rose-700">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary cards */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Stock overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Key inventory figures for the selected report.
              </p>
            </div>

            <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
              Live report data
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {summaryCards.map((card) => (
              <SummaryCard key={card.label} {...card} />
            ))}
          </div>
        </section>

        {/* Report content */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Section heading */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Stock details
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search and review warehouse-level product stock.
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              {rows.length} product records
            </span>
          </div>

          {/* Filters */}
          <div className="border-b border-slate-100 bg-slate-50/70 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.5fr_1fr_auto]">

              <div>
                <label
                  htmlFor="stock-search"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Search products
                </label>

                <input
                  id="stock-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by SKU or product name..."
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="warehouse-filter"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Select warehouse
                </label>

                <select
                  id="warehouse-filter"
                  value={warehouseId}
                  onChange={(event) => setWarehouseId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">All accessible warehouses</option>

                  {activeWarehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} ({warehouse.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={loadReport}
                  disabled={loading}
                  className="w-full rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 lg:w-auto"
                >
                  {loading ? "Refreshing..." : "Refresh report"}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400">
                Search by product name or SKU and filter by warehouse.
              </p>

              {(search || warehouseId) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setWarehouseId("");
                  }}
                  className="text-xs font-semibold text-blue-700 transition hover:text-blue-900"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <StockTable rows={rows} loading={loading} />

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
            <p className="text-xs leading-5 text-slate-500">
              Report includes active products and active warehouses
              accessible to your account.
            </p>

            <p className="text-xs font-medium text-slate-400">
              Quantities displayed to 3 decimal places
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
