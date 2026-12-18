
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/* =========================================================
   HELPERS
========================================================= */

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatAction(value) {
  return String(value || "ACTIVITY")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatQuantity(value) {
  if (value === null || value === undefined) return "Not available";

  const number = Number(value);

  if (!Number.isFinite(number)) return String(value);

  return number.toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });
}

function getSourceLabel(source) {
  switch (source) {
    case "product":
      return "Product";
    case "stock":
      return "Stock";
    case "audit":
      return "Audit";
    default:
      return "Activity";
  }
}

function getSourceStyle(source) {
  switch (source) {
    case "product":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "stock":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "audit":
      return "border-violet-200 bg-violet-50 text-violet-700";
    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

/* =========================================================
   DETAIL COMPONENTS
========================================================= */

function DetailItem({ label, value, highlight = false }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-white p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p
        className={`mt-2 break-words text-sm font-semibold ${
          highlight ? "text-emerald-700" : "text-slate-800"
        }`}
      >
        {value === null || value === undefined || value === ""
          ? "Not available"
          : value}
      </p>
    </div>
  );
}

function JsonDetails({ title, data, accent = "blue" }) {
  if (
    data === null ||
    data === undefined ||
    (typeof data === "object" && Object.keys(data).length === 0)
  ) {
    return null;
  }

  const styles = {
    blue: "border-blue-100 bg-blue-50/50 text-blue-800",
    emerald: "border-emerald-100 bg-emerald-50/50 text-emerald-800",
    violet: "border-violet-100 bg-violet-50/50 text-violet-800",
  };

  return (
    <details className="group overflow-hidden rounded-xl border border-slate-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50">
        <span className="text-sm font-semibold text-slate-700">
          {title}
        </span>

        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 group-open:bg-slate-200">
          View details
        </span>
      </summary>

      <div className={`border-t p-4 ${styles[accent] || styles.blue}`}>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words text-xs leading-6">
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </details>
  );
}

/* =========================================================
   HISTORY DETAILS
========================================================= */

function HistoryDetails({ item }) {
  if (item.source === "stock") {
    return (
      <div className="mt-5 space-y-4">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Stock movement details
          </h4>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <DetailItem
              label="Quantity Change"
              value={formatQuantity(item.quantity_change)}
            />

            <DetailItem
              label="Quantity Before"
              value={formatQuantity(item.quantity_before)}
            />

            <DetailItem
              label="Quantity After"
              value={formatQuantity(item.quantity_after)}
              highlight
            />
          </div>
        </div>

        {(item.warehouse_name ||
          item.reference ||
          item.transfer_reference) && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Transaction information
            </h4>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {item.warehouse_name && (
                <DetailItem
                  label="Warehouse"
                  value={item.warehouse_name}
                />
              )}

              {item.reference && (
                <DetailItem
                  label="Reference"
                  value={item.reference}
                />
              )}

              {item.transfer_reference && (
                <DetailItem
                  label="Transfer Reference"
                  value={item.transfer_reference}
                />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (item.source === "product") {
    return (
      <div className="mt-5 space-y-3">
        <JsonDetails
          title="Previous product values"
          data={item.before_data}
          accent="violet"
        />

        <JsonDetails
          title="Updated product values"
          data={item.after_data}
          accent="emerald"
        />
      </div>
    );
  }

  if (
    item.source === "audit" &&
    item.details &&
    typeof item.details === "object" &&
    Object.keys(item.details).length > 0
  ) {
    return (
      <div className="mt-5">
        <JsonDetails
          title="Audit information"
          data={item.details}
          accent="blue"
        />
      </div>
    );
  }

  return null;
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({ label, value, description, color }) {
  const colors = {
    blue: "border-blue-100 bg-blue-50/70 text-blue-700",
    emerald: "border-emerald-100 bg-emerald-50/70 text-emerald-700",
    violet: "border-violet-100 bg-violet-50/70 text-violet-700",
    slate: "border-slate-200 bg-slate-50 text-slate-700",
  };

  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <span
          className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
            colors[color] || colors.slate
          }`}
        >
          {label === "All Activity" ? "Total" : "Records"}
        </span>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value.toLocaleString("en-US")}
      </p>

      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ search, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
          None
        </span>
      </div>

      <h3 className="mt-5 text-base font-bold text-slate-800">
        {search ? "No matching activity found" : "No history records yet"}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {search
          ? "Try changing your search text or selecting another activity category."
          : "Product changes, stock movements and audit activities will appear here when they are recorded."}
      </p>

      {search && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          Clear search
        </button>
      )}
    </div>
  );
}

/* =========================================================
   HISTORY RECORD
========================================================= */

function HistoryRecord({ item }) {
  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md">
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500" />

      <div className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${getSourceStyle(
                  item.source
                )}`}
              >
                {getSourceLabel(item.source)}
              </span>

              <span className="text-xs text-slate-400">
                {formatDate(item.created_at)}
              </span>
            </div>

            <h3 className="mt-3 break-words text-base font-bold text-slate-900 sm:text-lg">
              {formatAction(item.action)}
            </h3>

            <p className="mt-2 break-words text-sm leading-6 text-slate-600">
              {item.description || "No additional description provided."}
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 sm:min-w-36">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Performed by
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
              {item.user_name || "System"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem
            label="Activity Type"
            value={getSourceLabel(item.source)}
          />

          <DetailItem
            label="Recorded Date"
            value={formatDate(item.created_at)}
          />

          <DetailItem
            label="Warehouse"
            value={item.warehouse_name || "Not applicable"}
          />
        </div>

        <HistoryDetails item={item} />
      </div>
    </article>
  );
}

/* =========================================================
   MAIN HISTORY PANEL
========================================================= */

export default function HistoryPanel({ product }) {
  const productId = product?.id;

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(Boolean(productId));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  /* =======================================================
     FETCH HISTORY
  ======================================================= */

  const fetchHistory = useCallback(async (signal) => {
    if (!productId) return [];

    const response = await fetch(
      `/api/inventory/${encodeURIComponent(productId)}/history`,
      {
        cache: "no-store",
        signal,
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load history.");
    }

    return Array.isArray(data.history) ? data.history : [];
  }, [productId]);

  /* =======================================================
     INITIAL LOAD AND PRODUCT CHANGE

     Timer defers the initial state updates so that the
     effect does not synchronously call setState.
  ======================================================= */

  useEffect(() => {
    let cancelled = false;
    let controller = null;

    const timer = setTimeout(async () => {
      if (cancelled) return;

      if (!productId) {
        setHistory([]);
        setLoading(false);
        setRefreshing(false);
        setError("");
        return;
      }

      controller = new AbortController();

      setLoading(true);
      setError("");

      try {
        const records = await fetchHistory(controller.signal);

        if (!cancelled) {
          setHistory(records);
        }
      } catch (err) {
        if (!cancelled && err.name !== "AbortError") {
          setError(err.message || "Unable to load product history.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [productId, fetchHistory]);

  /* =======================================================
     MANUAL REFRESH
  ======================================================= */

  const loadHistory = useCallback(async () => {
    if (!productId || refreshing) return;

    const controller = new AbortController();

    setRefreshing(true);
    setError("");

    try {
      const records = await fetchHistory(controller.signal);
      setHistory(records);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to refresh product history.");
      }
    } finally {
      setRefreshing(false);
    }
  }, [fetchHistory, productId, refreshing]);

  /* =======================================================
     FILTERED HISTORY
  ======================================================= */

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    return history.filter((item) => {
      const matchesFilter =
        filter === "ALL" || item.source === filter;

      const searchable = [
        item.action,
        item.description,
        item.user_name,
        item.warehouse_name,
        item.reference,
        item.transfer_reference,
        item.sku,
        getSourceLabel(item.source),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesFilter && (!query || searchable.includes(query));
    });
  }, [history, filter, search]);

  /* =======================================================
     SUMMARY COUNTS
  ======================================================= */

  const counts = useMemo(
    () => ({
      all: history.length,
      product: history.filter((item) => item.source === "product").length,
      stock: history.filter((item) => item.source === "stock").length,
      audit: history.filter((item) => item.source === "audit").length,
    }),
    [history]
  );

  const filters = [
    { value: "ALL", label: "All Activity", count: counts.all },
    { value: "product", label: "Product Changes", count: counts.product },
    { value: "stock", label: "Stock Movements", count: counts.stock },
    { value: "audit", label: "Audit Events", count: counts.audit },
  ];

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <section className="space-y-6">
      {/* HISTORY HEADER */}

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-5 text-white shadow-lg sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full border-[35px] border-white/[0.04]" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-200">
              Inventory Activity
            </span>

            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Product History
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Track product updates, stock movements and recorded system activities.
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                Product: {product?.name || "Unknown"}
              </span>

              <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                SKU: {product?.sku || "Not available"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={loadHistory}
            disabled={loading || refreshing || !productId}
            className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh History"}
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="All Activity"
          value={counts.all}
          description="Total recorded events"
          color="slate"
        />

        <SummaryCard
          label="Product Changes"
          value={counts.product}
          description="Product information updates"
          color="blue"
        />

        <SummaryCard
          label="Stock Movements"
          value={counts.stock}
          description="Inventory quantity changes"
          color="emerald"
        />

        <SummaryCard
          label="Audit Events"
          value={counts.audit}
          description="Recorded system activities"
          color="violet"
        />
      </div>

      {/* SEARCH AND FILTER */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h3 className="text-base font-bold text-slate-900">
            Activity Records
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Search and filter the recorded product activity.
          </p>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="history-search"
                className="mb-2 block text-xs font-semibold text-slate-500"
              >
                Search records
              </label>

              <input
                id="history-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search action, user, warehouse or reference..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div className="lg:w-64">
              <label
                htmlFor="history-filter"
                className="mb-2 block text-xs font-semibold text-slate-500"
              >
                Activity category
              </label>

              <select
                id="history-filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              >
                {filters.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label} ({item.count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((item) => {
              const active = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  {item.label}

                  <span
                    className={`ml-2 ${
                      active ? "text-blue-100" : "text-slate-400"
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <h3 className="text-sm font-bold text-red-800">
            Unable to load product history
          </h3>

          <p className="mt-1 text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={loadHistory}
            disabled={refreshing || loading}
            className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="mt-4 h-5 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-full rounded bg-slate-100" />

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="h-16 rounded-xl bg-slate-100" />
                <div className="h-16 rounded-xl bg-slate-100" />
                <div className="h-16 rounded-xl bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* HISTORY LIST */}

      {!loading && !error && filteredHistory.length === 0 && (
        <EmptyState
          search={Boolean(search || filter !== "ALL")}
          onClear={() => {
            setSearch("");
            setFilter("ALL");
          }}
        />
      )}

      {!loading && !error && filteredHistory.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-sm font-semibold text-slate-700">
              {filteredHistory.length}{" "}
              {filteredHistory.length === 1 ? "record" : "records"} found
            </p>

            <p className="text-xs text-slate-400">
              Latest available activity is shown first.
            </p>
          </div>

          {filteredHistory.map((item, index) => (
            <HistoryRecord
              key={item.id ?? `${item.source}-${item.created_at}-${index}`}
              item={item}
            />
          ))}
        </div>
      )}

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs text-slate-500">
          Showing {filteredHistory.length} of {history.length} recorded events.
        </p>

        <p className="text-xs font-medium text-slate-400">
          TYRE ERP Management System
        </p>
      </div>
    </section>
  );
}
