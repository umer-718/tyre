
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

    default:
      return { from: "", to: "" };
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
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

  if (value === "COMPLETED" || value === "APPROVED") {
    return "bg-green-50 text-green-700";
  }

  if (value === "PENDING" || value === "DRAFT") {
    return "bg-amber-50 text-amber-700";
  }

  if (["CANCELLED", "REJECTED", "VOID"].includes(value)) {
    return "bg-red-50 text-red-700";
  }

  return "bg-slate-100 text-slate-700";
}

/* =========================================================
   SALES RETURNS REPORT
========================================================= */

export default function SalesReturnsReportPage() {
  const initialDates = useMemo(() => getPresetDates("1year"), []);

  /* PERMISSIONS */

  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [permissionError, setPermissionError] = useState("");

  const canViewSales = permissions.some(
    (permission) =>
      permission.module_key === "sales" &&
      permission.action === "view"
  );

  /* FILTERS */

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState(initialDates.from);
  const [toDate, setToDate] = useState(initialDates.to);
  const [preset, setPreset] = useState("1year");
  const [status, setStatus] = useState("");

  /* PAGINATION */

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState("25");

  /* REPORT DATA */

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

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* RETURN DETAILS POPUP */

  const [selectedReturn, setSelectedReturn] = useState(null);
  const [returnItems, setReturnItems] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  /* =======================================================
     LOAD PERMISSIONS
  ======================================================= */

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
          setPermissionError(
            err.message || "Unable to load permissions."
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
     LOAD RETURNS REPORT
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
        `/api/sales/returns/report?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load returns report."
        );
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
  if (permissionsLoading || !canViewSales) return;

  const timer = setTimeout(() => {
    loadReport();
  }, 0);

  return () => clearTimeout(timer);
}, [permissionsLoading, canViewSales, loadReport]);

  /* =======================================================
     OPEN RETURN DETAILS
     ONLY RETURN NUMBER CALLS THIS FUNCTION.
  ======================================================= */

  const openReturnDetails = useCallback(async (record) => {
    setSelectedReturn(record);
    setReturnItems([]);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const response = await fetch(
        `/api/sales/returns/report?returnId=${encodeURIComponent(record.id)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load return details."
        );
      }

      setSelectedReturn(data.return || record);
      setReturnItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setDetailsError(
        err.message || "Unable to load return details."
      );
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  const closeReturnDetails = useCallback(() => {
    setSelectedReturn(null);
    setReturnItems([]);
    setDetailsError("");
    setDetailsLoading(false);
  }, []);

  /* =======================================================
     PDF PREVIEW / PRINT
     PRINTS USING HIDDEN IFRAME.
     DOES NOT OPEN A NEW TAB.
  ======================================================= */

  function downloadReturnPDF() {
    if (!selectedReturn || detailsLoading || detailsError) return;

    const record = selectedReturn;
    const currency = record.currency || "USD";

    const itemRows = returnItems
      .map(
        (item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(item.product_name || "Product unavailable")}</td>
          <td>${escapeHtml(item.sku || "—")}</td>
          <td>${escapeHtml(item.barcode || "—")}</td>
          <td>${escapeHtml(item.warehouse_name || "—")}</td>
          <td>${escapeHtml(item.rack_code || "—")}</td>
          <td>${escapeHtml(item.bin_code || "—")}</td>
          <td class="right">${Number(item.quantity || 0)}</td>
          <td class="right">${formatMoney(item.unit_price, currency)}</td>
          <td class="right">${formatMoney(item.discount_amount, currency)}</td>
          <td class="right">${formatMoney(item.line_total, currency)}</td>
        </tr>
      `
      )
      .join("");

    const totalQuantity = returnItems.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>Sales Return ${escapeHtml(record.return_number || record.id)}</title>
        <style>
          * { box-sizing: border-box; }

          body {
            font-family: Arial, sans-serif;
            color: #1e293b;
            margin: 30px;
            font-size: 12px;
          }

          h1 { font-size: 22px; margin: 0; }
          h2 { font-size: 14px; margin: 0 0 12px; }

          .header {
            display: flex;
            justify-content: space-between;
            border-bottom: 2px solid #1e293b;
            padding-bottom: 15px;
            margin-bottom: 20px;
          }

          .muted { color: #64748b; }

          .status {
            display: inline-block;
            padding: 5px 10px;
            background: #f1f5f9;
            font-weight: bold;
          }

          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            margin-bottom: 22px;
          }

          .panel {
            border: 1px solid #cbd5e1;
            padding: 12px;
          }

          .line { margin: 6px 0; }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
            font-size: 10px;
          }

          th { background: #f1f5f9; text-align: left; }

          th, td {
            border: 1px solid #cbd5e1;
            padding: 7px 5px;
            vertical-align: top;
          }

          .right { text-align: right; white-space: nowrap; }

          .total {
            margin: 20px 0 0 auto;
            width: 280px;
            border: 1px solid #cbd5e1;
            padding: 12px;
          }

          .footer {
            margin-top: 35px;
            padding-top: 12px;
            border-top: 1px solid #cbd5e1;
            color: #64748b;
            text-align: center;
          }

          @media print {
            body { margin: 12mm; }
            @page { size: landscape; margin: 10mm; }
          }
        </style>
      </head>

      <body>
        <div class="header">
          <div>
            <h1>SALES RETURN</h1>
            <p class="muted">Sales Returns Report</p>
          </div>

          <div style="text-align:right">
            <h2>${escapeHtml(record.return_number || `Return #${record.id}`)}</h2>
            <p>Return Date: ${escapeHtml(formatDate(record.return_date))}</p>
            <span class="status">${escapeHtml(record.status || "—")}</span>
          </div>
        </div>

        <div class="grid">
          <div class="panel">
            <h2>Return Information</h2>
            <p class="line"><strong>Return Number:</strong> ${escapeHtml(record.return_number || `#${record.id}`)}</p>
            <p class="line"><strong>Return Date:</strong> ${escapeHtml(formatDateTime(record.return_date))}</p>
            <p class="line"><strong>Refund Method:</strong> ${escapeHtml(record.refund_method || "—")}</p>
            <p class="line"><strong>Status:</strong> ${escapeHtml(record.status || "—")}</p>
            <p class="line"><strong>Reason:</strong> ${escapeHtml(record.reason || "—")}</p>
            <p class="line"><strong>Notes:</strong> ${escapeHtml(record.notes || "—")}</p>
          </div>

          <div class="panel">
            <h2>Original Invoice / Customer</h2>
            <p class="line"><strong>Invoice Number:</strong> ${escapeHtml(record.invoice_number || `#${record.sale_id || "—"}`)}</p>
            <p class="line"><strong>Invoice Date:</strong> ${escapeHtml(formatDate(record.sale_date))}</p>
            <p class="line"><strong>Customer:</strong> ${escapeHtml(record.customer_name || "Walk-in Customer")}</p>
            <p class="line"><strong>Phone:</strong> ${escapeHtml(record.customer_phone || "—")}</p>
            <p class="line"><strong>Email:</strong> ${escapeHtml(record.customer_email || "—")}</p>
          </div>
        </div>

        <h2>Returned Products</h2>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Product</th>
              <th>SKU</th>
              <th>Barcode</th>
              <th>Warehouse</th>
              <th>Rack</th>
              <th>Bin</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Discount</th>
              <th>Line Total</th>
            </tr>
          </thead>

          <tbody>
            ${itemRows || `<tr><td colspan="11">No return items found.</td></tr>`}
          </tbody>
        </table>

        <div class="total">
          <p>Returned Quantity: <strong>${totalQuantity}</strong></p>
          <p>Total Refund</p>
          <strong>${formatMoney(record.refund_total, currency)}</strong>
        </div>

        <div class="footer">
          Generated on ${escapeHtml(new Date().toLocaleString())}
        </div>
      </body>
      </html>
    `;

    const printFrame = document.createElement("iframe");

    printFrame.setAttribute("title", "Sales Return Print");
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0";
    printFrame.style.height = "0";
    printFrame.style.border = "0";
    printFrame.style.visibility = "hidden";

    document.body.appendChild(printFrame);

    let printed = false;

    const cleanup = () => {
      window.setTimeout(() => {
        if (printFrame.parentNode) {
          printFrame.parentNode.removeChild(printFrame);
        }
      }, 1000);
    };

    printFrame.onload = () => {
      if (printed) return;
      printed = true;

      try {
        const printWindow = printFrame.contentWindow;

        if (!printWindow) {
          throw new Error("Unable to prepare the print document.");
        }

        printWindow.focus();

        printWindow.onafterprint = cleanup;

        printWindow.print();

        window.setTimeout(cleanup, 60000);
      } catch (err) {
        cleanup();
        alert(err.message || "Unable to print the return.");
      }
    };

    try {
      const printDocument =
        printFrame.contentDocument ||
        printFrame.contentWindow.document;

      printDocument.open();
      printDocument.write(html);
      printDocument.close();
    } catch (err) {
      cleanup();
      alert(err.message || "Unable to prepare the print document.");
    }
  }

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
            className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!canViewSales) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600">
            !
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            You do not have permission to view the Sales Returns Report.
            Please contact your administrator.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Required permission: sales.view
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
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
            href="/dashboard/sales/returns"
            className="mb-3 inline-flex text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            Back to Sales Returns
          </Link>

          <h1 className="text-2xl font-bold text-slate-900">
            Sales Returns Report
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Search, filter, open return details and print return documents.
          </p>
        </div>

        {/* SUMMARY */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Returns
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {Number(summary.total_returns || 0).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Returned Quantity
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {Number(summary.total_quantity || 0).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Return Value
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatMoney(summary.total_return_value)}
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
                Search returns using return number, invoice, customer, product, SKU or barcode.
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
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${preset === value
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
              Loading returns...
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

              <div className="space-y-4 p-4 md:hidden">
                {returns.map((record) => (
                  <article
                    key={record.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openReturnDetails(record)}
                          className="break-all text-left font-bold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900"
                        >
                          {record.return_number || `#${record.id}`}
                        </button>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(record.return_date)}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass(record.status)}`}
                      >
                        {record.status || "—"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <p className="text-xs text-slate-500">
                          Sales Invoice
                        </p>

                        {/* INVOICE NUMBER IS NOT CLICKABLE */}

                        <p className="mt-1 font-semibold text-slate-800">
                          {record.invoice_number ||
                            (record.sale_id ? `#${record.sale_id}` : "—")}
                        </p>
                      </div>

                      <div className="col-span-2">
                        <p className="text-xs text-slate-500">
                          Customer
                        </p>

                        <p className="mt-1 font-semibold text-slate-800">
                          {record.customer_name || "Walk-in Customer"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {record.customer_phone || "—"}
                        </p>
                      </div>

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
                  </article>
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
                            onClick={() => openReturnDetails(record)}
                            className="text-left font-bold text-blue-700 underline decoration-blue-300 underline-offset-4 transition hover:text-blue-900"
                          >
                            {record.return_number || `#${record.id}`}
                          </button>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(record.return_date)}
                        </td>

                        {/* INVOICE NUMBER IS NOT CLICKABLE */}

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {record.invoice_number ||
                            (record.sale_id ? `#${record.sale_id}` : "—")}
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

      {/* =====================================================
          RETURN DETAILS POPUP
      ===================================================== */}

      {selectedReturn && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeReturnDetails();
            }
          }}
        >
          <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* POPUP HEADER */}

            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Return Details
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedReturn.return_number ||
                    `Return #${selectedReturn.id}`}
                </p>
              </div>

              <button
                type="button"
                onClick={closeReturnDetails}
                className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                aria-label="Close details"
              >
                Close
              </button>
            </div>

            {/* POPUP CONTENT */}

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {detailsLoading ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  Loading return details...
                </div>
              ) : detailsError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {detailsError}
                </div>
              ) : (
                <div className="space-y-6">

                  {/* RETURN AND INVOICE INFORMATION */}

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h3 className="font-bold text-slate-900">
                          Return Information
                        </h3>

                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${statusClass(selectedReturn.status)}`}
                        >
                          {selectedReturn.status || "—"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">Return Number</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {selectedReturn.return_number || `#${selectedReturn.id}`}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Return Date</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {formatDateTime(selectedReturn.return_date)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Refund Method</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {selectedReturn.refund_method || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Refund Total</p>
                          <p className="mt-1 font-bold text-slate-900">
                            {formatMoney(
                              selectedReturn.refund_total,
                              selectedReturn.currency
                            )}
                          </p>
                        </div>

                        <div className="col-span-2">
                          <p className="text-xs text-slate-500">Reason</p>
                          <p className="mt-1 font-medium text-slate-800">
                            {selectedReturn.reason || "—"}
                          </p>
                        </div>

                        <div className="col-span-2">
                          <p className="text-xs text-slate-500">Notes</p>
                          <p className="mt-1 font-medium text-slate-800">
                            {selectedReturn.notes || "—"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <h3 className="mb-4 font-bold text-slate-900">
                        Original Invoice / Customer
                      </h3>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">Invoice Number</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {selectedReturn.invoice_number ||
                              (selectedReturn.sale_id
                                ? `#${selectedReturn.sale_id}`
                                : "—")}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Invoice Date</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {formatDate(selectedReturn.sale_date)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Customer</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {selectedReturn.customer_name || "Walk-in Customer"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Phone</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {selectedReturn.customer_phone || "—"}
                          </p>
                        </div>

                        <div className="col-span-2">
                          <p className="text-xs text-slate-500">Email</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {selectedReturn.customer_email || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Original Invoice Subtotal</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {formatMoney(
                              selectedReturn.invoice_subtotal,
                              selectedReturn.currency
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Original Invoice Discount</p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {formatMoney(
                              selectedReturn.invoice_discount,
                              selectedReturn.currency
                            )}
                          </p>
                        </div>

                        <div className="col-span-2">
                          <p className="text-xs text-slate-500">Original Invoice Total</p>
                          <p className="mt-1 text-lg font-bold text-slate-900">
                            {formatMoney(
                              selectedReturn.invoice_grand_total,
                              selectedReturn.currency
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RETURNED PRODUCTS */}

                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                      <h3 className="font-bold text-slate-900">
                        Returned Products
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Product name, SKU, barcode, location and return amounts.
                      </p>
                    </div>

                    {returnItems.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        No return items found.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] text-left text-sm">
                          <thead className="bg-white text-xs uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Product</th>
                              <th className="px-4 py-3">SKU</th>
                              <th className="px-4 py-3">Barcode</th>
                              <th className="px-4 py-3">Warehouse</th>
                              <th className="px-4 py-3">Rack</th>
                              <th className="px-4 py-3">Bin</th>
                              <th className="px-4 py-3 text-right">Quantity</th>
                              <th className="px-4 py-3 text-right">Unit Price</th>
                              <th className="px-4 py-3 text-right">Discount</th>
                              <th className="px-4 py-3 text-right">Line Total</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {returnItems.map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-semibold text-slate-900">
                                  {item.product_name || "Product unavailable"}
                                </td>

                                <td className="px-4 py-3 text-slate-600">
                                  {item.sku || "—"}
                                </td>

                                <td className="px-4 py-3">
                                  <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-800">
                                    {item.barcode || "—"}
                                  </span>
                                </td>

                                <td className="px-4 py-3 text-slate-600">
                                  {item.warehouse_name || "—"}
                                </td>

                                <td className="px-4 py-3 text-slate-600">
                                  {item.rack_code || "—"}
                                </td>

                                <td className="px-4 py-3 text-slate-600">
                                  {item.bin_code || "—"}
                                </td>

                                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                                  {Number(item.quantity || 0)}
                                </td>

                                <td className="px-4 py-3 text-right text-slate-700">
                                  {formatMoney(
                                    item.unit_price,
                                    selectedReturn.currency
                                  )}
                                </td>

                                <td className="px-4 py-3 text-right text-slate-700">
                                  {formatMoney(
                                    item.discount_amount,
                                    selectedReturn.currency
                                  )}
                                </td>

                                <td className="px-4 py-3 text-right font-bold text-slate-900">
                                  {formatMoney(
                                    item.line_total,
                                    selectedReturn.currency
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

                  <div className="flex justify-end">
                    <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex justify-between text-sm text-slate-600">
                        <span>Total Returned Quantity</span>
                        <span className="font-semibold text-slate-900">
                          {returnItems.reduce(
                            (sum, item) =>
                              sum + Number(item.quantity || 0),
                            0
                          )}
                        </span>
                      </div>

                      <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
                        <span className="font-bold text-slate-900">
                          Total Refund
                        </span>

                        <span className="text-lg font-bold text-slate-900">
                          {formatMoney(
                            selectedReturn.refund_total,
                            selectedReturn.currency
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* POPUP FOOTER */}

            <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <button
                type="button"
                onClick={closeReturnDetails}
                className={buttonClass}
              >
                Close
              </button>

              <button
                type="button"
                onClick={downloadReturnPDF}
                disabled={detailsLoading || Boolean(detailsError)}
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Preview / Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
