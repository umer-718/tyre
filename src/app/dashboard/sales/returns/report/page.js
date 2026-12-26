"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function subtractDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

function formatMoney(value, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(Number(value || 0));
  } catch {
    return Number(value || 0).toFixed(2);
  }
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString();
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

function getPresetDates(preset) {
  const today = new Date();
  const todayText = localDate(today);

  switch (preset) {
    case "today":
      return { from: todayText, to: todayText };

    case "yesterday": {
      const date = localDate(subtractDays(today, 1));
      return { from: date, to: date };
    }

    case "7days":
      return {
        from: localDate(subtractDays(today, 6)),
        to: todayText,
      };

    case "30days":
      return {
        from: localDate(subtractDays(today, 29)),
        to: todayText,
      };

    case "3months": {
      const date = new Date(today);
      date.setMonth(date.getMonth() - 3);
      return { from: localDate(date), to: todayText };
    }

    case "6months": {
      const date = new Date(today);
      date.setMonth(date.getMonth() - 6);
      return { from: localDate(date), to: todayText };
    }

    case "1year": {
      const date = new Date(today);
      date.setFullYear(date.getFullYear() - 1);
      return { from: localDate(date), to: todayText };
    }

    case "thisYear":
      return {
        from: `${today.getFullYear()}-01-01`,
        to: todayText,
      };

    case "previousYear": {
      const year = today.getFullYear() - 1;
      return {
        from: `${year}-01-01`,
        to: `${year}-12-31`,
      };
    }

    case "all":
    default:
      return { from: "", to: "" };
  }
}

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

const buttonClass =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function statusClass(status) {
  const value = String(status || "").toUpperCase();

  if (value === "COMPLETED" || value === "APPROVED") {
    return "bg-green-50 text-green-700";
  }

  if (value === "PENDING" || value === "DRAFT") {
    return "bg-amber-50 text-amber-700";
  }

  if (value === "CANCELLED" || value === "REJECTED" || value === "VOID") {
    return "bg-red-50 text-red-700";
  }

  return "bg-slate-100 text-slate-700";
}

export default function SalesReturnsReportPage() {
  const initialDates = useMemo(() => getPresetDates("1year"), []);

  // --------------------------------------------------
  // PERMISSIONS
  // --------------------------------------------------

  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);

  const hasPermission = useCallback(
    (moduleKey, action) =>
      permissions.some(
        (permission) =>
          permission.module_key === moduleKey &&
          permission.action === action
      ),
    [permissions]
  );

  const canViewSales = hasPermission("sales", "view");

  // --------------------------------------------------
  // FILTERS
  // --------------------------------------------------

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState(initialDates.from);
  const [toDate, setToDate] = useState(initialDates.to);
  const [preset, setPreset] = useState("1year");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState("25");

  // --------------------------------------------------
  // REPORT DATA
  // --------------------------------------------------

  const [returns, setReturns] = useState([]);

  const [summary, setSummary] = useState({
    total_returns: 0,
    total_return_value: 0,
    total_quantity: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 0,
  });

  const [selectedReturn, setSelectedReturn] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // LOAD PERMISSIONS
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load user permissions."
          );
        }

        if (!cancelled) {
          setPermissions(
            Array.isArray(data.permissions) ? data.permissions : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load permissions.");
          setPermissions([]);
        }
      } finally {
        if (!cancelled) {
          setPermissionsLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  // --------------------------------------------------
  // LOAD RETURNS REPORT
  // --------------------------------------------------

  const loadReport = useCallback(async () => {
    if (!canViewSales) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search: search.trim(),
        from: fromDate,
        to: toDate,
        status,
        page: String(page),
        limit,
      });

      const response = await fetch(
        `/api/sales/returns/report?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load returns report.");
      }

      setReturns(Array.isArray(data.returns) ? data.returns : []);

      setSummary(
        data.summary || {
          total_returns: 0,
          total_return_value: 0,
          total_quantity: 0,
        }
      );

      setPagination(
        data.pagination || {
          page: 1,
          limit: Number(limit),
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Unable to load returns report.");
      setReturns([]);

      setSummary({
        total_returns: 0,
        total_return_value: 0,
        total_quantity: 0,
      });

      setPagination({
        page: 1,
        limit: Number(limit),
        total: 0,
        totalPages: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [canViewSales, search, fromDate, toDate, status, page, limit]);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!canViewSales) {
      setLoading(false);
      return;
    }

    loadReport();
  }, [permissionsLoading, canViewSales, loadReport]);

  // --------------------------------------------------
  // FILTER FUNCTIONS
  // --------------------------------------------------

  function applyPreset(value) {
    setPreset(value);

    const dates = getPresetDates(value);

    setFromDate(dates.from);
    setToDate(dates.to);
    setPage(1);
  }

  function updateFromDate(value) {
    setPreset("custom");
    setFromDate(value);
    setPage(1);
  }

  function updateToDate(value) {
    setPreset("custom");
    setToDate(value);
    setPage(1);
  }

  function clearFilters() {
    const dates = getPresetDates("1year");

    setSearch("");
    setFromDate(dates.from);
    setToDate(dates.to);
    setPreset("1year");
    setStatus("");
    setPage(1);
    setLimit("25");
  }

  // --------------------------------------------------
  // VIEW RETURN DETAILS
  // --------------------------------------------------

  async function openReturn(returnRecord) {
    if (!canViewSales) {
      setError("You do not have permission to view sales returns.");
      return;
    }

    setSelectedReturn(returnRecord);
    setSelectedItems([]);
    setDetailLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        returnId: String(returnRecord.id),
      });

      const response = await fetch(
        `/api/sales/returns/report?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load return details.");
      }

      setSelectedReturn(data.return);
      setSelectedItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err.message || "Unable to load return details.");
      setSelectedReturn(null);
    } finally {
      setDetailLoading(false);
    }
  }

  function closeReturn() {
    setSelectedReturn(null);
    setSelectedItems([]);
  }

  const currency = selectedReturn?.currency || "USD";

  // --------------------------------------------------
  // PERMISSION LOADING SCREEN
  // --------------------------------------------------

  if (permissionsLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            Checking permissions...
          </p>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // ACCESS DENIED
  // --------------------------------------------------

  if (!canViewSales) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <section className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600">
            !
          </div>

          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            You do not have permission to view the Sales Returns Report.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Required permission: sales.view
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Back to Dashboard
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* HEADER */}

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/dashboard/sales/returns"
              className="inline-flex text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              ← Back to Sales Returns
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              Sales Returns Report
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Review and search sales return transactions.
            </p>
          </div>
        </div>

        {/* FILTERS */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Search and Filters
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Search by return number, invoice, customer, product, SKU or barcode.
              </p>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className={buttonClass}
            >
              Clear Filters
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Search Returns
              </label>

              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Return number, invoice, customer, phone, product, SKU or barcode..."
                className={inputClass}
              />

              <p className="mt-1.5 text-xs text-slate-500">
                Enter or scan a product barcode in this field.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Return Status
              </label>

              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className={inputClass}
              >
                <option value="">All Statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="DRAFT">Draft</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Reporting Period
            </label>

            <div className="flex flex-wrap gap-2">
              {[
                ["today", "Today"],
                ["yesterday", "Yesterday"],
                ["7days", "Last 7 Days"],
                ["30days", "Last 30 Days"],
                ["3months", "Last 3 Months"],
                ["6months", "Last 6 Months"],
                ["1year", "Last 1 Year"],
                ["thisYear", "This Year"],
                ["previousYear", "Previous Year"],
                ["all", "All Time"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => applyPreset(value)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                    preset === value
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                From Date
              </label>

              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => updateFromDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                To Date
              </label>

              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => updateToDate(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* RETURN RECORDS */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Return Records
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {Number(pagination.total || 0).toLocaleString()} matching returns
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500">
                Rows
              </label>

              <select
                value={limit}
                onChange={(event) => {
                  setLimit(event.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading returns report...
            </div>
          ) : returns.length === 0 ? (
            <div className="p-12 text-center">
              <h3 className="font-semibold text-slate-800">
                No Returns Found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                No return records match your search and date filters.
              </p>
            </div>
          ) : (
            <>
              {/* MOBILE VIEW */}

              <div className="space-y-3 p-4 md:hidden">
                {returns.map((record) => (
                  <div
                    key={record.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-bold text-slate-900">
                          {record.return_number || `#${record.id}`}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(record.return_date)}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass(record.status)}`}
                      >
                        {record.status || "—"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Sales Invoice</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {record.invoice_number || `#${record.sale_id}`}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Customer</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {record.customer_name || "Walk-in Customer"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {record.customer_phone || "—"}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-slate-500">Items</p>
                          <p className="mt-1 font-semibold text-slate-800">
                            {Number(record.item_count || 0)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Quantity</p>
                          <p className="mt-1 font-semibold text-slate-800">
                            {Number(record.total_quantity || 0)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Refund Method</p>
                          <p className="mt-1 font-semibold text-slate-800">
                            {record.refund_method || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Return Value</p>
                          <p className="mt-1 font-bold text-slate-900">
                            {formatMoney(record.refund_total, record.currency)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openReturn(record)}
                      className="mt-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Return
                    </button>
                  </div>
                ))}
              </div>

              {/* DESKTOP VIEW */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Return Number</th>
                      <th className="px-5 py-4 font-semibold">Return Date</th>
                      <th className="px-5 py-4 font-semibold">Invoice</th>
                      <th className="px-5 py-4 font-semibold">Customer</th>
                      <th className="px-5 py-4 text-right font-semibold">Items</th>
                      <th className="px-5 py-4 text-right font-semibold">Quantity</th>
                      <th className="px-5 py-4 font-semibold">Refund Method</th>
                      <th className="px-5 py-4 text-right font-semibold">Return Value</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 text-center font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {returns.map((record) => (
                      <tr
                        key={record.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => openReturn(record)}
                            className="font-bold text-slate-900 hover:underline"
                          >
                            {record.return_number || `#${record.id}`}
                          </button>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(record.return_date)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {record.invoice_number || `#${record.sale_id}`}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {record.customer_name || "Walk-in Customer"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {record.customer_phone || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-right text-slate-700">
                          {Number(record.item_count || 0)}
                        </td>

                        <td className="px-5 py-4 text-right text-slate-700">
                          {Number(record.total_quantity || 0)}
                        </td>

                        <td className="px-5 py-4 text-slate-700">
                          {record.refund_method || "—"}
                        </td>

                        <td className="px-5 py-4 text-right font-bold text-slate-900">
                          {formatMoney(record.refund_total, record.currency)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass(record.status)}`}
                          >
                            {record.status || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={() => openReturn(record)}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* PAGINATION */}

          {!loading && pagination.totalPages > 0 && (
            <div className="flex flex-col justify-between gap-3 border-t border-slate-200 p-4 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
                {" · "}
                {Number(pagination.total || 0).toLocaleString()} records
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className={buttonClass}
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className={buttonClass}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* RETURN DETAILS MODAL */}

      {selectedReturn && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReturn();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="return-detail-title"
            className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 p-5 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-300">
                  Sales Return
                </p>

                <h2
                  id="return-detail-title"
                  className="mt-1 break-all text-xl font-bold"
                >
                  {selectedReturn.return_number || `#${selectedReturn.id}`}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeReturn}
                className="rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold hover:bg-white/10"
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Loading return details...
              </div>
            ) : (
              <div className="space-y-6 p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">
                      Return Details
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Return {selectedReturn.return_number}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-sm font-semibold text-slate-800">
                      {formatDateTime(selectedReturn.return_date)}
                    </p>

                    <span
                      className={`mt-2 inline-flex rounded-lg px-3 py-1 text-xs font-semibold ${statusClass(selectedReturn.status)}`}
                    >
                      {selectedReturn.status || "—"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Customer
                    </p>

                    <p className="mt-2 font-bold text-slate-900">
                      {selectedReturn.customer_name || "Walk-in Customer"}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      {selectedReturn.customer_phone || "No phone"}
                    </p>

                    <p className="mt-1 break-all text-sm text-slate-600">
                      {selectedReturn.customer_email || "No email"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Original Invoice
                    </p>

                    <p className="mt-2 font-bold text-slate-900">
                      {selectedReturn.invoice_number || `#${selectedReturn.sale_id}`}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Invoice Date: {formatDate(selectedReturn.sale_date)}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Invoice ID: {selectedReturn.sale_id}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Refund Information
                    </p>

                    <p className="mt-2 font-bold text-slate-900">
                      {formatMoney(selectedReturn.refund_total, currency)}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Method: {selectedReturn.refund_method || "—"}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      Currency: {currency}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-bold text-slate-900">
                    Returned Products
                  </h3>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[900px] text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3 text-left">Product</th>
                          <th className="px-4 py-3 text-left">SKU</th>
                          <th className="px-4 py-3 text-left">Barcode</th>
                          <th className="px-4 py-3 text-right">Quantity</th>
                          <th className="px-4 py-3 text-right">Unit Price</th>
                          <th className="px-4 py-3 text-right">Discount</th>
                          <th className="px-4 py-3 text-right">Return Value</th>
                          <th className="px-4 py-3 text-left">Warehouse / Bin</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {selectedItems.map((item) => (
                          <tr key={item.id}>
                            <td className="px-4 py-3 font-semibold text-slate-800">
                              {item.product_name || "Product"}
                            </td>

                            <td className="px-4 py-3 text-slate-600">
                              {item.sku || "—"}
                            </td>

                            <td className="px-4 py-3 text-slate-600">
                              {item.barcode || "—"}
                            </td>

                            <td className="px-4 py-3 text-right">
                              {Number(item.quantity || 0)}
                            </td>

                            <td className="px-4 py-3 text-right">
                              {formatMoney(item.unit_price, currency)}
                            </td>

                            <td className="px-4 py-3 text-right">
                              {formatMoney(item.discount_amount, currency)}
                            </td>

                            <td className="px-4 py-3 text-right font-semibold">
                              {formatMoney(item.line_total, currency)}
                            </td>

                            <td className="px-4 py-3 text-slate-700">
                              {item.warehouse_name || "—"}
                              {item.rack_code ? ` / ${item.rack_code}` : ""}
                              {item.bin_code ? ` / ${item.bin_code}` : ""}
                            </td>
                          </tr>
                        ))}

                        {selectedItems.length === 0 && (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-4 py-8 text-center text-slate-500"
                            >
                              No returned items found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <h3 className="text-sm font-bold text-slate-900">
                      Return Reason
                    </h3>

                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                      {selectedReturn.reason || "—"}
                    </p>

                    {selectedReturn.notes && (
                      <>
                        <h3 className="mt-4 text-sm font-bold text-slate-900">
                          Additional Notes
                        </h3>

                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                          {selectedReturn.notes}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <div className="space-y-3">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-slate-600">
                          Returned Items
                        </span>

                        <span className="font-semibold text-slate-900">
                          {selectedItems.length}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-slate-600">
                          Total Quantity
                        </span>

                        <span className="font-semibold text-slate-900">
                          {selectedItems.reduce(
                            (total, item) =>
                              total + Number(item.quantity || 0),
                            0
                          )}
                        </span>
                      </div>

                      <div className="border-t border-slate-300 pt-3">
                        <div className="flex justify-between gap-3">
                          <span className="font-bold text-slate-900">
                            Total Return Value
                          </span>

                          <span className="text-xl font-bold text-slate-900">
                            {formatMoney(selectedReturn.refund_total, currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Print Return
                  </button>

                  <button
                    type="button"
                    onClick={closeReturn}
                    className={buttonClass}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}