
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

function statusClass(status) {
  const value = String(status || "").toUpperCase();

  if (value === "COMPLETED" || value === "PAID") {
    return "bg-green-50 text-green-700";
  }

  if (value === "PENDING" || value === "PARTIAL") {
    return "bg-amber-50 text-amber-700";
  }

  if (
    value === "CANCELLED" ||
    value === "VOID" ||
    value === "VOIDED"
  ) {
    return "bg-red-50 text-red-700";
  }

  return "bg-slate-100 text-slate-700";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

const buttonClass =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

/* =========================================================
   SALES INVOICES REPORT
========================================================= */

export default function SalesInvoicesReportPage() {
  const initialDates = useMemo(
    () => getPresetDates("1year"),
    []
  );

  /* =======================================================
     PERMISSIONS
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
        const response = await fetch(
          "/api/permissions/current",
          { cache: "no-store" }
        );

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

  const [summary, setSummary] = useState({
    total_invoices: 0,
    total_subtotal: 0,
    total_discount: 0,
    total_sales: 0,
    average_invoice: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* =======================================================
     INVOICE POPUP
  ======================================================= */

  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const selectedInvoiceItems = useMemo(() => {
    if (!selectedInvoice) return [];

    return items.filter(
      (item) =>
        String(item.sale_id) === String(selectedInvoice.id)
    );
  }, [items, selectedInvoice]);

  /* =======================================================
     LOAD REPORT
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

      setSummary(
        data.summary || {
          total_invoices: 0,
          total_subtotal: 0,
          total_discount: 0,
          total_sales: 0,
          average_invoice: 0,
        }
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

  const timer = setTimeout(() => {
    loadReport();
  }, 0);

  return () => clearTimeout(timer);
}, [
  permissionsLoading,
  canViewSales,
  loadReport,
]);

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
     DOWNLOAD / PRINT INVOICE PDF

     Opens a printable invoice in a separate window.
     Select "Save as PDF" in the browser print dialog.
  ======================================================= */

  function downloadInvoicePDF(invoice, invoiceItems) {
    if (!invoice) return;

    const printWindow = window.open(
      "",
      "_blank",
      "width=1000,height=800"
    );

    if (!printWindow) {
      alert(
        "Your browser blocked the PDF window. Please allow pop-ups for this website."
      );
      return;
    }

    const currency = invoice.currency || "USD";

    const itemRows = invoiceItems.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>
          <strong>${escapeHtml(item.product_name || "Product")}</strong>
          <div class="small">SKU: ${escapeHtml(item.sku || "—")}</div>
        </td>
        <td>${escapeHtml(item.barcode || "—")}</td>
        <td>${escapeHtml(item.warehouse_name || "—")}</td>
        <td>${escapeHtml(item.bin_code || "—")}</td>
        <td class="number">${Number(item.quantity || 0)}</td>
        <td class="number">${escapeHtml(
          formatMoney(item.unit_price, currency)
        )}</td>
        <td class="number">${escapeHtml(
          formatMoney(item.discount_amount, currency)
        )}</td>
        <td class="number">${escapeHtml(
          formatMoney(item.line_total, currency)
        )}</td>
      </tr>
    `).join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(invoice.invoice_number || "Invoice")}</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            color: #172033;
            margin: 32px;
            font-size: 12px;
          }

          h1 {
            font-size: 25px;
            margin: 0;
          }

          h2 {
            font-size: 14px;
            margin: 0 0 12px;
          }

          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #172033;
            padding-bottom: 18px;
            margin-bottom: 22px;
          }

          .muted {
            color: #64748b;
          }

          .small {
            color: #64748b;
            font-size: 10px;
            margin-top: 4px;
          }

          .status {
            display: inline-block;
            padding: 6px 10px;
            background: #e2e8f0;
            border-radius: 5px;
            font-weight: bold;
          }

          .details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-bottom: 25px;
          }

          .detail-box {
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 14px;
          }

          .detail-line {
            margin: 7px 0;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 14px;
          }

          th {
            background: #f1f5f9;
            text-align: left;
            font-size: 10px;
            text-transform: uppercase;
          }

          th, td {
            border: 1px solid #e2e8f0;
            padding: 9px 7px;
            vertical-align: top;
          }

          .number {
            text-align: right;
            white-space: nowrap;
          }

          .totals {
            width: 340px;
            margin: 22px 0 0 auto;
          }

          .total-line {
            display: flex;
            justify-content: space-between;
            padding: 7px 0;
            border-bottom: 1px solid #e2e8f0;
          }

          .grand-total {
            font-size: 16px;
            font-weight: bold;
            border-top: 2px solid #172033;
            margin-top: 6px;
            padding-top: 12px;
          }

          .notes {
            margin-top: 24px;
            padding: 12px;
            background: #f8fafc;
            border-radius: 7px;
          }

          .footer {
            margin-top: 40px;
            text-align: center;
            color: #64748b;
            font-size: 10px;
          }

          @page {
            size: A4 landscape;
            margin: 12mm;
          }

          @media print {
            body {
              margin: 0;
            }

            tr {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>

      <body>
        <div class="header">
          <div>
            <h1>SALES INVOICE</h1>
            <p class="muted">Invoice details and sales record</p>
          </div>

          <div style="text-align:right">
            <h2>${escapeHtml(invoice.invoice_number || `#${invoice.id}`)}</h2>
            <div class="muted">
              Date: ${escapeHtml(formatDateTime(invoice.sale_date))}
            </div>
            <p>
              <span class="status">
                ${escapeHtml(invoice.status || "Completed")}
              </span>
            </p>
          </div>
        </div>

        <div class="details">
          <div class="detail-box">
            <h2>Customer Information</h2>

            <div class="detail-line">
              <strong>Name:</strong>
              ${escapeHtml(invoice.customer_name || "Walk-in Customer")}
            </div>

            <div class="detail-line">
              <strong>Phone:</strong>
              ${escapeHtml(invoice.customer_phone || "—")}
            </div>

            <div class="detail-line">
              <strong>Email:</strong>
              ${escapeHtml(invoice.customer_email || "—")}
            </div>
          </div>

          <div class="detail-box">
            <h2>Invoice Information</h2>

            <div class="detail-line">
              <strong>Invoice:</strong>
              ${escapeHtml(invoice.invoice_number || `#${invoice.id}`)}
            </div>

            <div class="detail-line">
              <strong>Warehouse:</strong>
              ${escapeHtml(invoice.warehouse_names || "—")}
            </div>

            <div class="detail-line">
              <strong>Total Items:</strong>
              ${Number(invoice.item_count || 0)}
            </div>

            <div class="detail-line">
              <strong>Total Quantity:</strong>
              ${Number(invoice.total_quantity || 0)}
            </div>
          </div>
        </div>

        <h2>Invoice Products</h2>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Product / SKU</th>
              <th>Barcode</th>
              <th>Warehouse</th>
              <th>Bin</th>
              <th class="number">Qty</th>
              <th class="number">Unit Price</th>
              <th class="number">Discount</th>
              <th class="number">Line Total</th>
            </tr>
          </thead>

          <tbody>
            ${
              itemRows ||
              `<tr><td colspan="9">No invoice items found.</td></tr>`
            }
          </tbody>
        </table>

        <div class="totals">
          <div class="total-line">
            <span>Subtotal</span>
            <strong>${escapeHtml(
              formatMoney(invoice.subtotal, currency)
            )}</strong>
          </div>

          <div class="total-line">
            <span>Discount</span>
            <strong>${escapeHtml(
              formatMoney(invoice.discount_total, currency)
            )}</strong>
          </div>

          <div class="total-line grand-total">
            <span>Grand Total</span>
            <strong>${escapeHtml(
              formatMoney(invoice.grand_total, currency)
            )}</strong>
          </div>
        </div>

        ${
          invoice.notes
            ? `
              <div class="notes">
                <strong>Notes:</strong>
                ${escapeHtml(invoice.notes)}
              </div>
            `
            : ""
        }

        <div class="footer">
          Thank you for your business.
        </div>

        <script>
          window.onload = function () {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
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
          <h2 className="text-xl font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            You do not have permission to view Sales Invoice Reports.
            Please contact your administrator.
          </p>

          <Link
            href="/dashboard/sales"
            className="mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Back to Sales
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

        {/* HEADER */}

        <div>
          <Link
            href="/dashboard/sales"
            className="mb-3 inline-flex text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            Back to Sales
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">
            Sales Invoice Report
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Search, filter and review your sales invoices.
          </p>
        </div>

        {/* SUMMARY */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Total Invoices
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {Number(summary.total_invoices || 0).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Total Subtotal
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatMoney(summary.total_subtotal)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Total Discount
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatMoney(summary.total_discount)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Total Sales
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatMoney(summary.total_sales)}
            </p>
          </div>
        </section>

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

          {/* PRESETS */}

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

          {/* CUSTOM DATES */}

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

          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Invoice Records
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {Number(pagination.totalRecords || 0).toLocaleString()} matching invoices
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
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(invoice)}
                          className="break-all text-left font-bold text-blue-700 underline decoration-blue-200 underline-offset-4 hover:text-blue-900"
                        >
                          {invoice.invoice_number || `#${invoice.id}`}
                        </button>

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

                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(invoice)}
                      className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      View Invoice Details
                    </button>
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
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(invoice)}
                            className="font-bold text-blue-700 underline decoration-blue-200 underline-offset-4 hover:text-blue-900"
                          >
                            {invoice.invoice_number || `#${invoice.id}`}
                          </button>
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
                {Number(pagination.totalRecords || 0).toLocaleString()} records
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

      {/* ===================================================
          INVOICE DETAILS POPUP
      =================================================== */}

      {selectedInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInvoice(null);
            }
          }}
        >
          <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* POPUP HEADER */}

            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Invoice Details
                </p>

                <h2 className="mt-1 break-all text-xl font-bold text-slate-900">
                  {selectedInvoice.invoice_number || `#${selectedInvoice.id}`}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {formatDateTime(selectedInvoice.sale_date)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xl text-slate-500 hover:bg-slate-100"
                aria-label="Close invoice details"
              >
                ×
              </button>
            </div>

            {/* POPUP CONTENT */}

            <div className="overflow-y-auto p-5">

              {/* CUSTOMER AND INVOICE DETAILS */}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">
                    Customer Information
                  </h3>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Customer</span>
                      <span className="text-right font-semibold text-slate-800">
                        {selectedInvoice.customer_name || "Walk-in Customer"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Phone</span>
                      <span className="text-right text-slate-800">
                        {selectedInvoice.customer_phone || "—"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Email</span>
                      <span className="break-all text-right text-slate-800">
                        {selectedInvoice.customer_email || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">
                    Invoice Information
                  </h3>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Invoice Number</span>
                      <span className="text-right font-semibold text-slate-800">
                        {selectedInvoice.invoice_number || `#${selectedInvoice.id}`}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Date</span>
                      <span className="text-right text-slate-800">
                        {formatDateTime(selectedInvoice.sale_date)}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Status</span>
                      <span
                        className={`rounded-lg px-2 py-1 text-xs font-semibold ${statusClass(selectedInvoice.status)}`}
                      >
                        {selectedInvoice.status || "Completed"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Warehouse</span>
                      <span className="text-right text-slate-800">
                        {selectedInvoice.warehouse_names || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* PRODUCTS TABLE */}

              <div className="mt-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Invoice Products
                  </h3>

                  <span className="text-xs text-slate-500">
                    {selectedInvoiceItems.length} product line(s)
                  </span>
                </div>

                {selectedInvoiceItems.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                    No product details found for this invoice.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[950px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Product</th>
                          <th className="px-4 py-3">SKU</th>
                          <th className="px-4 py-3">Barcode</th>
                          <th className="px-4 py-3">Warehouse</th>
                          <th className="px-4 py-3">Bin</th>
                          <th className="px-4 py-3 text-right">Qty</th>
                          <th className="px-4 py-3 text-right">Unit Price</th>
                          <th className="px-4 py-3 text-right">Discount</th>
                          <th className="px-4 py-3 text-right">Line Total</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {selectedInvoiceItems.map((item) => (
                          <tr key={item.id}>
                            <td className="px-4 py-3 font-semibold text-slate-800">
                              {item.product_name || "Product"}
                            </td>

                            <td className="px-4 py-3 text-slate-600">
                              {item.sku || "—"}
                            </td>

                            <td className="px-4 py-3 font-mono text-xs text-slate-700">
                              {item.barcode || "—"}
                            </td>

                            <td className="px-4 py-3 text-slate-600">
                              {item.warehouse_name || "—"}
                            </td>

                            <td className="px-4 py-3 text-slate-600">
                              {item.bin_code || "—"}
                            </td>

                            <td className="px-4 py-3 text-right text-slate-700">
                              {Number(item.quantity || 0)}
                            </td>

                            <td className="px-4 py-3 text-right text-slate-700">
                              {formatMoney(
                                item.unit_price,
                                selectedInvoice.currency
                              )}
                            </td>

                            <td className="px-4 py-3 text-right text-slate-700">
                              {formatMoney(
                                item.discount_amount,
                                selectedInvoice.currency
                              )}
                            </td>

                            <td className="px-4 py-3 text-right font-semibold text-slate-900">
                              {formatMoney(
                                item.line_total,
                                selectedInvoice.currency
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* TOTALS */}

              <div className="mt-6 flex justify-end">
                <div className="w-full max-w-sm rounded-xl border border-slate-200 p-4">
                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-semibold text-slate-800">
                      {formatMoney(
                        selectedInvoice.subtotal,
                        selectedInvoice.currency
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between py-2 text-sm">
                    <span className="text-slate-500">Discount</span>
                    <span className="font-semibold text-slate-800">
                      {formatMoney(
                        selectedInvoice.discount_total,
                        selectedInvoice.currency
                      )}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between border-t border-slate-200 pt-4">
                    <span className="font-bold text-slate-900">
                      Grand Total
                    </span>

                    <span className="text-lg font-bold text-slate-900">
                      {formatMoney(
                        selectedInvoice.grand_total,
                        selectedInvoice.currency
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* NOTES */}

              {selectedInvoice.notes && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Invoice Notes
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                    {selectedInvoice.notes}
                  </p>
                </div>
              )}
            </div>

            {/* POPUP FOOTER */}

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 bg-slate-50 p-4 sm:flex-row">
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className={buttonClass}
              >
                Close
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadInvoicePDF(
                    selectedInvoice,
                    selectedInvoiceItems
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3"
                  />
                </svg>

                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
