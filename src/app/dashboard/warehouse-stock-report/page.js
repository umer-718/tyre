
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

function formatQuantity(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number.toFixed(3) : "0.000";
}

function formatPrice(value, currency = "USD") {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number)) return "-";
  return `${currency} ${number.toFixed(2)}`;
}

function parseBinLocations(value) {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

function getLocations(row) {
  const bins = parseBinLocations(row.bin_locations);

  return bins.length
    ? bins
    : [
        {
          warehouse_name: row.warehouse_name || "No warehouse allocation",
          warehouse_code: row.warehouse_code || "-",
          rack: "Unallocated",
          bin: "-",
          quantity: row.unallocated_quantity ?? 0,
        },
      ];
}

function getProductName(row) {
  return row.product_name || row.name || "Unnamed product";
}

function getProductImage(row) {
  return row.image_url || row.image || "";
}

function getStock(row, key) {
  const aliases = {
    onHand: ["quantity_on_hand", "total_on_hand", "on_hand"],
    reserved: ["quantity_reserved", "total_reserved", "reserved"],
    available: ["quantity_available", "total_available", "available"],
    allocated: ["allocated_quantity", "total_allocated"],
    unallocated: ["unallocated_quantity", "total_unallocated"],
    overallocated: ["overallocated_quantity", "total_overallocated"],
  };

  for (const field of aliases[key] || []) {
    if (row[field] !== undefined && row[field] !== null) {
      return Number(row[field]) || 0;
    }
  }

  return 0;
}

function isActive(row) {
  return (
    row.is_active === true ||
    Number(row.is_active) === 1 ||
    String(row.status || "").toUpperCase() === "ACTIVE"
  );
}

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */

function SummaryCard({ label, value, description, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
            tones[tone] || tones.slate
          }`}
        >
          Stock
        </span>
      </div>

      <p className="mt-4 break-words text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-slate-400">
        {description}
      </p>
    </div>
  );
}

function ProductImage({ row }) {
  const [failed, setFailed] = useState(false);
  const image = getProductImage(row);

  if (!image || failed) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-bold tracking-wider text-slate-400">
        TYRE
      </div>
    );
  }

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
      <img
        src={image}
        alt={getProductName(row)}
        className="h-full w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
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

function StockValue({ label, value, color = "slate" }) {
  const colors = {
    slate: "text-slate-800",
    amber: "text-amber-700",
    green: "text-emerald-700",
    blue: "text-blue-700",
    red: "text-rose-700",
  };

  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`mt-1 text-sm font-bold tabular-nums ${
          colors[color] || colors.slate
        }`}
      >
        {formatQuantity(value)}
      </p>
    </div>
  );
}

function LocationList({ row }) {
  const locations = getLocations(row);

  return (
    <div className="min-w-[220px] space-y-2">
      {locations.map((location, index) => (
        <div
          key={`${location.warehouse_id || location.warehouse_code || "warehouse"}-${location.bin_id || location.bin || "bin"}-${index}`}
          className="rounded-xl border border-slate-200 bg-slate-50 p-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-xs font-bold text-slate-800">
              {location.warehouse_name || "Warehouse"}
            </p>

            <span className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-slate-500">
              {location.warehouse_code || "-"}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>
              Rack: <strong className="text-slate-700">{location.rack || "-"}</strong>
            </span>
            <span>
              Bin: <strong className="text-slate-700">{location.bin || "-"}</strong>
            </span>
          </div>

          <div className="mt-2 border-t border-slate-200 pt-2">
            <p className="text-xs font-semibold text-slate-700">
              Quantity: {formatQuantity(location.quantity)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-4 rounded-xl border border-slate-100 p-4"
        >
          <div className="h-14 w-14 rounded-xl bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded bg-slate-100" />
            <div className="h-3 w-1/4 rounded bg-slate-100" />
          </div>
          <div className="hidden h-10 w-28 rounded bg-slate-100 sm:block" />
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ search, warehouseId }) {
  const filtered = Boolean(search || warehouseId);

  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
        <span className="text-2xl text-slate-400">0</span>
      </div>

      <h3 className="mt-5 text-base font-bold text-slate-800">
        {filtered ? "No matching products" : "No stock records found"}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {filtered
          ? "Try another search term or remove your warehouse filter."
          : "There are currently no products available in this report."}
      </p>
    </div>
  );
}

/* =========================================================
   STOCK TABLE
========================================================= */

function StockTable({ rows, loading, search, warehouseId }) {
  if (loading) return <LoadingSkeleton />;

  if (!rows.length) {
    return <EmptyState search={search} warehouseId={warehouseId} />;
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[1450px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-4 font-bold">Product</th>
              <th className="px-4 py-4 font-bold">SKU</th>
              <th className="px-4 py-4 font-bold">Brand</th>
              <th className="px-4 py-4 font-bold">Category</th>
              <th className="px-4 py-4 text-right font-bold">Price</th>
              <th className="px-4 py-4 text-right font-bold">On Hand</th>
              <th className="px-4 py-4 text-right font-bold">Reserved</th>
              <th className="px-4 py-4 text-right font-bold">Available</th>
              <th className="px-4 py-4 font-bold">Warehouse Locations</th>
              <th className="px-4 py-4 font-bold">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr
                key={`${row.product_id || row.id || "product"}-${row.warehouse_id || "all"}-${index}`}
                className="transition hover:bg-blue-50/30"
              >
                <td className="px-5 py-4">
                  <div className="flex min-w-[230px] items-center gap-3">
                    <ProductImage row={row} />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">
                        {getProductName(row)}
                      </p>
                      <p className="mt-1 line-clamp-2 max-w-[250px] text-xs leading-5 text-slate-400">
                        {row.description || "No description available"}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4 font-semibold text-slate-700">
                  {row.sku || "-"}
                </td>

                <td className="px-4 py-4 text-slate-600">
                  {row.brand || "-"}
                </td>

                <td className="px-4 py-4 text-slate-600">
                  {row.category || "-"}
                </td>

                <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-700">
                  {formatPrice(row.regular_price, row.currency)}
                </td>

                <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-800">
                  {formatQuantity(getStock(row, "onHand"))}
                </td>

                <td className="px-4 py-4 text-right tabular-nums text-amber-700">
                  {formatQuantity(getStock(row, "reserved"))}
                </td>

                <td className="px-4 py-4 text-right font-bold tabular-nums text-emerald-700">
                  {formatQuantity(getStock(row, "available"))}
                </td>

                <td className="px-4 py-4">
                  <LocationList row={row} />
                </td>

                <td className="px-4 py-4">
                  <StatusBadge active={isActive(row)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tablet and mobile cards */}
      <div className="space-y-3 p-3 xl:hidden">
        {rows.map((row, index) => (
          <article
            key={`${row.product_id || row.id || "product"}-${row.warehouse_id || "all"}-${index}`}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <ProductImage row={row} />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900">
                    {getProductName(row)}
                  </h3>
                  <StatusBadge active={isActive(row)} />
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  SKU: <strong className="text-slate-700">{row.sku || "-"}</strong>
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {row.brand || "-"} / {row.category || "-"}
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {formatPrice(row.regular_price, row.currency)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
              <StockValue label="On Hand" value={getStock(row, "onHand")} />
              <StockValue label="Reserved" value={getStock(row, "reserved")} color="amber" />
              <StockValue label="Available" value={getStock(row, "available")} color="green" />
              <StockValue label="Allocated" value={getStock(row, "allocated")} color="blue" />
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Warehouse Locations
              </p>
              <LocationList row={row} />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
              <StockValue label="Unallocated" value={getStock(row, "unallocated")} />
              <StockValue label="Overallocated" value={getStock(row, "overallocated")} color="red" />
              <div className="hidden sm:block">
                <StockValue label="Available" value={getStock(row, "available")} color="green" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function WarehouseStockReportPage() {
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [warehouses, setWarehouses] = useState([]);

  const [warehouseId, setWarehouseId] = useState("");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [warehousesLoading, setWarehousesLoading] = useState(true);

  const activeWarehouses = useMemo(
    () =>
      warehouses.filter(
        (warehouse) =>
          warehouse.is_active === true ||
          Number(warehouse.is_active) === 1
      ),
    [warehouses]
  );

  /* =====================================================
     DEBOUNCED SEARCH
  ===================================================== */

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  /* =====================================================
     LOAD WAREHOUSES
  ===================================================== */

  useEffect(() => {
    let cancelled = false;

    async function loadWarehouses() {
      setWarehousesLoading(true);

      try {
        const response = await fetch("/api/warehouses", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load warehouses.");
        }

        if (!cancelled) {
          setWarehouses(
            Array.isArray(data.warehouses) ? data.warehouses : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load warehouses.");
        }
      } finally {
        if (!cancelled) {
          setWarehousesLoading(false);
        }
      }
    }

    loadWarehouses();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =====================================================
     LOAD STOCK REPORT
  ===================================================== */

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams();

      if (warehouseId) {
        query.set("warehouseId", warehouseId);
      }

      if (appliedSearch) {
        query.set("search", appliedSearch);
      }

      const response = await fetch(
        `/api/reports/warehouse-stock?${query.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load report.");
      }

      setRows(Array.isArray(data.rows) ? data.rows : []);
      setTotals(data.totals || {});
    } catch (err) {
      setError(err.message || "Unable to load warehouse stock report.");
      setRows([]);
      setTotals({});
    } finally {
      setLoading(false);
    }
  }, [warehouseId, appliedSearch]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  /* =====================================================
     CSV EXPORT
  ===================================================== */

  function exportCSV() {
    if (!rows.length || exporting) return;

    setExporting(true);

    try {
      const headers = [
        "SKU",
        "Product",
        "Brand",
        "Category",
        "Price",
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
        "Status",
      ];

      const values = rows.flatMap((row) =>
        getLocations(row).map((location) => [
          row.sku,
          getProductName(row),
          row.brand,
          row.category,
          row.regular_price,
          location.warehouse_name,
          location.warehouse_code,
          location.rack,
          location.bin,
          location.quantity,
          getStock(row, "allocated"),
          getStock(row, "unallocated"),
          getStock(row, "overallocated"),
          getStock(row, "onHand"),
          getStock(row, "reserved"),
          getStock(row, "available"),
          isActive(row) ? "Active" : "Archived",
        ])
      );

      const escapeCSV = (value) => {
        let text = String(value ?? "");

        // Prevent spreadsheet formula execution for text fields.
        if (/^[=+\-@\t\r]/.test(text)) {
          text = `'${text}`;
        }

        return `"${text.replace(/"/g, '""')}"`;
      };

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

  /* =====================================================
     SUMMARY
  ===================================================== */

  const summaryCards = [
    {
      label: "Products",
      value: totals.products ?? rows.length,
      description: "Products in this report",
      tone: "blue",
    },
    {
      label: "Warehouses",
      value: totals.warehouses ?? activeWarehouses.length,
      description: "Warehouses represented",
      tone: "violet",
    },
    {
      label: "Total On Hand",
      value: formatQuantity(totals.on_hand),
      description: "Physical stock quantity",
      tone: "slate",
    },
    {
      label: "Total Reserved",
      value: formatQuantity(totals.reserved),
      description: "Stock reserved for orders",
      tone: "amber",
    },
    {
      label: "Total Available",
      value: formatQuantity(totals.available),
      description: "Stock available for use",
      tone: "green",
    },
  ];

  const hasFilters = Boolean(search || warehouseId);

  function clearFilters() {
    setSearch("");
    setAppliedSearch("");
    setWarehouseId("");
  }

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 sm:px-5 sm:py-7 lg:px-8">
      <div className="mx-auto max-w-[1750px] space-y-6">

        {/* Page heading */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Inventory Management
                </span>

                <span className="text-xs text-slate-400">
                  Reports / Warehouse Stock
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Warehouse Stock Report
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Monitor product quantities, reserved stock and warehouse
                rack/bin allocations from one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={loadReport}
                disabled={loading}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "Refresh Report"}
              </button>

              <button
                type="button"
                onClick={exportCSV}
                disabled={!rows.length || loading || exporting}
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {exporting ? "Exporting..." : "Export CSV"}
              </button>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"
          >
            <div>
              <p className="text-sm font-semibold text-rose-800">
                Unable to complete the request
              </p>
              <p className="mt-1 text-sm text-rose-700">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Stock Overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Key inventory figures for the current report.
              </p>
            </div>

            <p className="text-xs text-slate-400">
              {loading ? "Updating figures..." : "Latest report figures"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {summaryCards.map((card) => (
              <SummaryCard key={card.label} {...card} />
            ))}
          </div>
        </section>

        {/* Report */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Report heading */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Product Stock Details
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search products and view their warehouse allocations.
              </p>
            </div>

            <div className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
              {loading ? "Loading..." : `${rows.length} products`}
            </div>
          </div>

          {/* Filters */}
          <div className="border-b border-slate-100 bg-slate-50/70 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(230px,1fr)]">

              <div>
                <label
                  htmlFor="stock-search"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Search products
                </label>

                <div className="relative">
                  <input
                    id="stock-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by product name, SKU, brand or category..."
                    className={`${inputClass} pr-10`}
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <p className="mt-1.5 text-xs text-slate-400">
                  Search updates automatically as you type.
                </p>
              </div>

              <div>
                <label
                  htmlFor="warehouse-filter"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Filter by warehouse
                </label>

                <select
                  id="warehouse-filter"
                  value={warehouseId}
                  onChange={(event) => setWarehouseId(event.target.value)}
                  className={inputClass}
                  disabled={warehousesLoading}
                >
                  <option value="">
                    {warehousesLoading
                      ? "Loading warehouses..."
                      : "All active warehouses"}
                  </option>

                  {activeWarehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} ({warehouse.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Stock information is read-only on this report.
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <StockTable
            rows={rows}
            loading={loading}
            search={search}
            warehouseId={warehouseId}
          />

          {/* Footer */}
          <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">
              Archived products are retained when returned by the report API.
            </p>

            <p className="text-xs font-medium text-slate-400">
              All stock quantities are shown to 3 decimal places.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
