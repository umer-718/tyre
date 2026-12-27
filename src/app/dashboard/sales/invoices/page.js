"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

/* =========================================================
   HELPERS
========================================================= */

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
    return String(Number(value || 0).toFixed(2));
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
      const yesterday = localDate(subtractDays(today, 1));
      return { from: yesterday, to: yesterday };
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
      const start = new Date(today);
      start.setMonth(start.getMonth() - 3);

      return { from: localDate(start), to: todayText };
    }

    case "6months": {
      const start = new Date(today);
      start.setMonth(start.getMonth() - 6);

      return { from: localDate(start), to: todayText };
    }

    case "1year": {
      const start = new Date(today);
      start.setFullYear(start.getFullYear() - 1);

      return { from: localDate(start), to: todayText };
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

/* =========================================================
   STYLES
========================================================= */

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

const buttonClass =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function statusClass(status) {
  const value = String(status || "").toUpperCase();

  if (value === "COMPLETED" || value === "PAID") {
    return "bg-green-50 text-green-700";
  }

  if (value === "PENDING" || value === "PARTIAL") {
    return "bg-amber-50 text-amber-700";
  }

  if (value === "CANCELLED" || value === "VOID") {
    return "bg-red-50 text-red-700";
  }

  return "bg-slate-100 text-slate-700";
}

/* =========================================================
   SALES INVOICES REPORT
========================================================= */

export default function SalesInvoicesReportPage() {
  const initialDates = useMemo(() => getPresetDates("1year"), []);

  /* =======================================================
     SALES PERMISSIONS
  ======================================================= */

  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [permissionError, setPermissionError] = useState("");

  const canViewSales = permissions.some(
    (permission) =>
      permission.module_key === "sales" &&
      permission.action === "view"
  );

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
          throw new Error(
            data.message || "Unable to load permissions."
          );
        }

        if (!cancelled) {
          setPermissions(
            Array.isArray(data.permissions)
              ? data.permissions
              : []
          );
        }
      } catch (error) {
        if (!cancelled) {
          setPermissionError(
            error.message || "Unable to load permissions."
          );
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

  /* =======================================================
     FILTERS
  ======================================================= */

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState(initialDates.from);
  const [toDate, setToDate] = useState(initialDates.to);
  const [preset, setPreset] = useState("1year");
  const [status, setStatus] = useState("");

  /* =======================================================
     PAGINATION
  ======================================================= */

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState("25");

  /* =======================================================
     DATA
  ======================================================= */

  const [invoices, setInvoices] = useState([]);
  const [items, setItems] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    totalRecords: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* =======================================================
     LOAD INVOICE REPORT
  ======================================================= */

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
        `/api/sales/invoices?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load invoices."
        );
      }

      setInvoices(
        Array.isArray(data.invoices)
          ? data.invoices
          : []
      );

      setItems(
        Array.isArray(data.items)
          ? data.items
          : []
      );

      setPagination(
        data.pagination || {
          page: 1,
          limit: Number(limit),
          totalRecords: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(
        err.message || "Unable to load invoices."
      );

      setInvoices([]);
      setItems([]);

      setPagination({
        page: 1,
        limit: Number(limit),
        totalRecords: 0,
        totalPages: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [
    canViewSales,
    search,
    fromDate,
    toDate,
    status,
    page,
    limit,
  ]);

  useEffect(() => {
    if (permissionsLoading || !canViewSales) return;

    loadReport();
  }, [permissionsLoading, canViewSales, loadReport]);

  /* =======================================================
     FILTER ACTIONS
  ======================================================= */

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

  /* =======================================================
     PERMISSION LOADING
  ======================================================= */

  if (permissionsLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-xl border border-slate-200 bg-white px-8 py-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            Checking permissions...
          </p>
        </div>
      </main>
    );
  }

  /* =======================================================
     PERMISSION ERROR
  ======================================================= */

  if (permissionError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-lg font-bold text-red-700">
            Permission Error
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            {permissionError}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  /* =======================================================
     ACCESS DENIED
  ======================================================= */

  if (!canViewSales) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"
              />
            </svg>
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            You do not have permission to view Sales Invoices Reports.
            Please contact your administrator.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}

        <div>
          <Link
            href="/dashboard"
            className="mb-3 inline-flex text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            ← Back to Dashboard
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">
            Sales Invoice Report
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Search, filter and review your sales invoices.
          </p>
        </div>

        {/* SEARCH AND FILTERS */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Search and Filters
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Search invoices and select a reporting period.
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
                Search Invoices
              </label>

              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Invoice number, customer, phone, product, SKU or barcode..."
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Invoice Status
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
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="PARTIAL">Partial</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="VOID">Void</option>
              </select>
            </div>
          </div>

          {/* REPORTING PERIOD */}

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

          {/* CUSTOM DATE RANGE */}

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                From Date
              </label>

              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) =>
                  updateFromDate(event.target.value)
                }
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
                onChange={(event) =>
                  updateToDate(event.target.value)
                }
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* INVOICE RECORDS */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* TABLE HEADER */}

          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Invoice Records
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {Number(
                  pagination.totalRecords || 0
                ).toLocaleString()}{" "}
                matching invoices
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

          {/* ERROR */}

          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* LOADING */}

          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading invoices...
            </div>
          ) : invoices.length === 0 ? (
            <div className="p-12 text-center">
              <h3 className="font-semibold text-slate-800">
                No Invoices Found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                No invoices match your search and date filters.
              </p>
            </div>
          ) : (
            <>
              {/* MOBILE VIEW */}

              <div className="space-y-3 p-4 md:hidden">
                {invoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-bold text-slate-900">
                          {invoice.invoice_number || `#${invoice.id}`}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(invoice.sale_date)}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass(invoice.status)}`}
                      >
                        {invoice.status || "Completed"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">

                      <div className="col-span-2">
                        <p className="text-xs text-slate-500">
                          Customer
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {invoice.customer_name || "Walk-in Customer"}
                        </p>

                        {invoice.customer_phone && (
                          <p className="mt-1 text-xs text-slate-500">
                            {invoice.customer_phone}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Items
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {Number(invoice.item_count || 0)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Quantity
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {Number(invoice.total_quantity || 0)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Subtotal
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {formatMoney(invoice.subtotal, invoice.currency)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Discount
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {formatMoney(invoice.discount_total, invoice.currency)}
                        </p>
                      </div>

                      <div className="col-span-2">
                        <p className="text-xs text-slate-500">
                          Grand Total
                        </p>

                        <p className="mt-1 text-lg font-bold text-slate-900">
                          {formatMoney(invoice.grand_total, invoice.currency)}
                        </p>
                      </div>

                      <div className="col-span-2">
                        <p className="text-xs text-slate-500">
                          Warehouse
                        </p>

                        <p className="mt-1 text-sm text-slate-700">
                          {invoice.warehouse_names || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* DESKTOP VIEW */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        Invoice Number
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Date
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Customer
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Items
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Subtotal
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Discount
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Grand Total
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((invoice) => (
                      <tr
                        key={invoice.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <span className="font-bold text-slate-900">
                            {invoice.invoice_number || `#${invoice.id}`}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(invoice.sale_date)}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {invoice.customer_name || "Walk-in Customer"}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {invoice.customer_phone || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-right text-slate-700">
                          {Number(invoice.item_count || 0)}
                        </td>

                        <td className="px-5 py-4 text-right text-slate-700">
                          {formatMoney(invoice.subtotal, invoice.currency)}
                        </td>

                        <td className="px-5 py-4 text-right text-slate-700">
                          {formatMoney(invoice.discount_total, invoice.currency)}
                        </td>

                        <td className="px-5 py-4 text-right font-bold text-slate-900">
                          {formatMoney(invoice.grand_total, invoice.currency)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass(invoice.status)}`}
                          >
                            {invoice.status || "Completed"}
                          </span>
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
                {Number(
                  pagination.totalRecords || 0
                ).toLocaleString()}{" "}
                records
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((current) => current - 1)
                  }
                  className={buttonClass}
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((current) => current + 1)
                  }
                  className={buttonClass}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}