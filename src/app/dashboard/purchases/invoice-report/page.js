
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/* =========================================================
   HELPERS
========================================================= */

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const money = (value, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
    }).format(Number(value || 0));
  } catch {
    return `${currency || "USD"} ${Number(value || 0).toFixed(2)}`;
  }
};

const dateText = (value) => {
  if (!value) return "—";

  const d = new Date(value);

  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString();
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-black focus:ring-2 focus:ring-gray-200";

const buttonClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButtonClass =
  "rounded-lg bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50";

function StatusBadge({ value }) {
  const styles = {
    CONFIRMED: "bg-green-100 text-green-800",
    DRAFT: "bg-gray-100 text-gray-700",
    CANCELLED: "bg-red-100 text-red-700",
    PAID: "bg-green-100 text-green-800",
    PARTIAL: "bg-amber-100 text-amber-800",
    UNPAID: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[value] || "bg-gray-100 text-gray-700"
      }`}
    >
      {value || "—"}
    </span>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function PurchaseInvoiceReportPage() {
  const [invoices, setInvoices] = useState([]);

  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState(dateOffset(-29));
  const [to, setTo] = useState(today());
  const [status, setStatus] = useState("ALL");
  const [paymentStatus, setPaymentStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [previewOpen, setPreviewOpen] = useState(false);
  const [notice, setNotice] = useState("");

  /* =======================================================
     PERMISSIONS
  ======================================================= */

  const can = useCallback(
    (action) =>
      permissions.some(
        (permission) =>
          permission.module_key === "purchases" &&
          permission.action === action
      ),
    [permissions]
  );

  const canView = can("view");

  /* =======================================================
     LOAD PERMISSIONS
  ======================================================= */

  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load user permissions."
          );
        }

        if (active) {
          setPermissions(data.permissions || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load permissions.");
          setPermissions([]);
        }
      } finally {
        if (active) {
          setPermissionsLoaded(true);
        }
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  /* =======================================================
     LOAD PURCHASE INVOICES
  ======================================================= */

  const loadInvoices = useCallback(async () => {
    if (!canView) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        from,
        to,
        status,
        paymentStatus,
        page: String(page),
        limit: "20",
      });

      const response = await fetch(
        `/api/purchases/invoice-report?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to load purchase invoices."
        );
      }

      setInvoices(data.invoices || []);

      setPagination(
        data.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(
        err.message || "Unable to load purchase invoices."
      );
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [canView, search, from, to, status, paymentStatus, page]);

  useEffect(() => {
    if (!permissionsLoaded) return;

    if (canView) {
      loadInvoices();
    } else {
      setInvoices([]);
      setLoading(false);
    }
  }, [permissionsLoaded, canView, loadInvoices]);

  /* =======================================================
     OPEN INVOICE DETAILS
  ======================================================= */

  const openInvoice = async (invoice) => {
    if (!canView) {
      setError("You do not have permission to view purchase invoices.");
      return;
    }

    setSelected({
      summary: invoice,
      details: null,
    });

    setPreviewOpen(false);
    setDetailLoading(true);
    setDetailError("");
    setNotice("");

    try {
      const response = await fetch(`/api/purchases/${invoice.id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.purchase) {
        throw new Error(
          data.error ||
            data.message ||
            "Unable to load invoice details."
        );
      }

      setSelected({
        summary: invoice,
        details: data,
      });
    } catch (err) {
      setDetailError(
        err.message || "Unable to load invoice details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  /* =======================================================
     DATE PRESETS
  ======================================================= */

  const applyPreset = (preset) => {
    const now = new Date();
    const currentYear = now.getFullYear();

    if (preset === "TODAY") {
      setFrom(today());
      setTo(today());
    } else if (preset === "YESTERDAY") {
      const yesterday = dateOffset(-1);
      setFrom(yesterday);
      setTo(yesterday);
    } else if (preset === "7") {
      setFrom(dateOffset(-6));
      setTo(today());
    } else if (preset === "30") {
      setFrom(dateOffset(-29));
      setTo(today());
    } else if (preset === "3M") {
      setFrom(dateOffset(-89));
      setTo(today());
    } else if (preset === "6M") {
      setFrom(dateOffset(-182));
      setTo(today());
    } else if (preset === "12M") {
      setFrom(dateOffset(-364));
      setTo(today());
    } else if (preset === "THIS_YEAR") {
      setFrom(`${currentYear}-01-01`);
      setTo(today());
    } else if (preset === "PREVIOUS_YEAR") {
      setFrom(`${currentYear - 1}-01-01`);
      setTo(`${currentYear - 1}-12-31`);
    } else if (preset === "ALL") {
      setFrom("");
      setTo("");
    }

    setPage(1);
  };

  /* =======================================================
     SEARCH
  ======================================================= */

  const submitSearch = (event) => {
    event?.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  /* =======================================================
     CLEAR FILTERS
  ======================================================= */

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFrom("");
    setTo("");
    setStatus("ALL");
    setPaymentStatus("ALL");
    setPage(1);
  };

  /* =======================================================
     CURRENT PAGE TOTALS
  ======================================================= */

  const totals = useMemo(() => {
    const grouped = {};

    for (const invoice of invoices) {
      const currency = invoice.currency || "USD";

      if (!grouped[currency]) {
        grouped[currency] = {
          grandTotal: 0,
          paid: 0,
          outstanding: 0,
        };
      }

      grouped[currency].grandTotal += Number(
        invoice.grand_total || 0
      );

      grouped[currency].paid += Number(
        invoice.amount_paid || 0
      );

      grouped[currency].outstanding += Number(
        invoice.balance_due || 0
      );
    }

    return grouped;
  }, [invoices]);

  /* =======================================================
     GENERATE INVOICE HTML
  ======================================================= */

  const generateInvoiceHtml = useCallback(() => {
    if (!selected?.details?.purchase) return "";

    const purchase = selected.details.purchase;
    const items = selected.details.items || [];
    const payments = selected.details.payments || [];
    const currency = purchase.currency || "USD";

    const safe = escapeHtml;

    const itemRows = items
      .map(
        (item) => `
          <tr>
            <td>${safe(item.sku || "—")}</td>
            <td class="barcode">${safe(item.barcode || "—")}</td>
            <td>${safe(item.product_name || "—")}</td>
            <td>${safe(item.rack_code || "—")} / ${safe(item.bin_code || "—")}</td>
            <td class="number">${Number(item.quantity || 0)}</td>
            <td class="number">${safe(money(item.unit_cost, currency))}</td>
            <td class="number">${safe(money(item.discount_amount, currency))}</td>
            <td class="number">${safe(money(item.tax_amount, currency))}</td>
            <td class="number">${safe(money(item.line_total, currency))}</td>
          </tr>
        `
      )
      .join("");

    const paymentRows = payments
      .map(
        (payment) => `
          <tr>
            <td>${safe(dateText(payment.payment_date))}</td>
            <td>${safe(payment.payment_method || "—")}</td>
            <td>${safe(payment.reference || "—")}</td>
            <td>${safe(payment.notes || "—")}</td>
            <td class="number">${safe(money(payment.amount, currency))}</td>
          </tr>
        `
      )
      .join("");

    const totalsRows = [
      ["Subtotal", purchase.subtotal],
      ["Discount", purchase.discount_total],
      ["Tax", purchase.tax_total],
      ["Grand total", purchase.grand_total],
      ["Amount paid", purchase.amount_paid],
      ["Outstanding balance", purchase.balance_due],
    ]
      .map(
        ([label, value]) => `
          <tr>
            <td>${safe(label)}</td>
            <td class="number">${safe(money(value, currency))}</td>
          </tr>
        `
      )
      .join("");

    return `
      <!doctype html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Purchase Invoice ${safe(purchase.invoice_number)}</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #111827;
            background: #ffffff;
            margin: 0;
            padding: 32px;
            font-size: 13px;
          }

          .document {
            max-width: 1200px;
            margin: 0 auto;
          }

          .top {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 24px;
            border-bottom: 2px solid #111827;
            padding-bottom: 18px;
          }

          h1 {
            font-size: 28px;
            margin: 0 0 8px;
          }

          h2 {
            font-size: 16px;
            margin: 26px 0 12px;
          }

          .muted {
            color: #6b7280;
          }

          .invoice-number {
            font-size: 16px;
            font-weight: bold;
            margin-top: 8px;
          }

          .meta {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 14px;
            margin: 22px 0;
          }

          .meta-item {
            border: 1px solid #e5e7eb;
            border-radius: 6px;
            padding: 12px;
            min-width: 0;
            overflow-wrap: anywhere;
          }

          .meta-label {
            display: block;
            color: #6b7280;
            font-size: 11px;
            margin-bottom: 6px;
          }

          .meta-value {
            font-weight: 600;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
          }

          th, td {
            border: 1px solid #e5e7eb;
            padding: 9px 8px;
            text-align: left;
            vertical-align: top;
          }

          th {
            background: #f3f4f6;
            font-size: 11px;
            text-transform: uppercase;
          }

          .number {
            text-align: right;
            white-space: nowrap;
          }

          .barcode {
            font-family: monospace;
            white-space: nowrap;
          }

          .summary-wrap {
            display: flex;
            justify-content: flex-end;
            margin-top: 20px;
          }

          .summary {
            width: 360px;
            max-width: 100%;
          }

          .summary td:first-child {
            font-weight: 500;
          }

          .summary tr:nth-child(4) {
            font-weight: bold;
            background: #f3f4f6;
          }

          .footer {
            border-top: 1px solid #e5e7eb;
            margin-top: 40px;
            padding-top: 12px;
            color: #6b7280;
            font-size: 11px;
            text-align: center;
          }

          .actions {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            margin-bottom: 20px;
          }

          .actions button {
            padding: 10px 18px;
            border: 1px solid #111827;
            background: #111827;
            color: #fff;
            border-radius: 6px;
            cursor: pointer;
          }

          @media (max-width: 700px) {
            body {
              padding: 14px;
            }

            .meta {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }

            .top {
              flex-direction: column;
            }
          }

          @media print {
            body {
              padding: 0;
            }

            .actions {
              display: none;
            }

            .document {
              max-width: none;
            }

            thead {
              display: table-header-group;
            }

            tr {
              page-break-inside: avoid;
            }

            @page {
              size: landscape;
              margin: 12mm;
            }
          }
        </style>
      </head>

      <body>
        <div class="document">

          <div class="actions">
            <button onclick="window.print()">Print / Save as PDF</button>
          </div>

          <div class="top">
            <div>
              <h1>Purchase Invoice</h1>
              <div class="muted">Supplier purchase record</div>
            </div>

            <div>
              <div class="muted">Invoice number</div>
              <div class="invoice-number">${safe(purchase.invoice_number || "—")}</div>
              <div class="muted">Date: ${safe(dateText(purchase.purchase_date))}</div>
            </div>
          </div>

          <div class="meta">
            <div class="meta-item">
              <span class="meta-label">Supplier</span>
              <span class="meta-value">${safe(purchase.vendor_name || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Supplier code</span>
              <span class="meta-value">${safe(purchase.vendor_code || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Supplier invoice number</span>
              <span class="meta-value">${safe(purchase.supplier_invoice_number || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Warehouse</span>
              <span class="meta-value">${safe(purchase.warehouse_name || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Supplier phone</span>
              <span class="meta-value">${safe(purchase.vendor_phone || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Supplier email</span>
              <span class="meta-value">${safe(purchase.vendor_email || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Due date</span>
              <span class="meta-value">${safe(dateText(purchase.due_date))}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Status</span>
              <span class="meta-value">${safe(purchase.status || "—")}</span>
            </div>

            <div class="meta-item">
              <span class="meta-label">Payment status</span>
              <span class="meta-value">${safe(purchase.payment_status || "—")}</span>
            </div>
          </div>

          <h2>Purchased products</h2>

          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Barcode</th>
                <th>Product</th>
                <th>Rack / Bin</th>
                <th class="number">Quantity</th>
                <th class="number">Unit cost</th>
                <th class="number">Discount</th>
                <th class="number">Tax</th>
                <th class="number">Line total</th>
              </tr>
            </thead>

            <tbody>
              ${
                itemRows ||
                '<tr><td colspan="9">No products recorded.</td></tr>'
              }
            </tbody>
          </table>

          <div class="summary-wrap">
            <table class="summary">
              <tbody>
                ${totalsRows}
              </tbody>
            </table>
          </div>

          <h2>Payment history</h2>

          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Notes</th>
                <th class="number">Amount</th>
              </tr>
            </thead>

            <tbody>
              ${
                paymentRows ||
                '<tr><td colspan="5">No payments recorded.</td></tr>'
              }
            </tbody>
          </table>

          <div class="footer">
            Purchase Invoice: ${safe(purchase.invoice_number || "")}
          </div>

        </div>
      </body>
      </html>
    `;
  }, [selected]);

  /* =======================================================
     OPEN PREVIEW POPUP ON THE SAME PAGE
  ======================================================= */

  const previewInvoice = () => {
    if (!canView || !selected?.details?.purchase) return;

    const html = generateInvoiceHtml();

    if (!html) {
      setNotice("Unable to generate the invoice preview.");
      return;
    }

    setNotice("");
    setPreviewOpen(true);
  };

  /* =======================================================
     DOWNLOAD INVOICE
  ======================================================= */

  const downloadInvoice = () => {
    if (!canView || !selected?.details?.purchase) return;

    const html = generateInvoiceHtml();

    if (!html) {
      setNotice("Unable to generate the invoice download.");
      return;
    }

    const invoiceNumber = String(
      selected.details.purchase.invoice_number || "purchase-invoice"
    ).replace(/[^a-zA-Z0-9_-]/g, "_");

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Purchase-Invoice-${invoiceNumber}.html`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* =======================================================
     LOADING STATE
  ======================================================= */

  if (!permissionsLoaded || loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-6">
        <div className="mx-auto max-w-[1600px] rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
          Loading purchase invoice report...
        </div>
      </main>
    );
  }

  /* =======================================================
     VIEW PERMISSION
  ======================================================= */

  if (!canView) {
    return (
      <main className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-6">
        <div className="mx-auto max-w-[1600px]">
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            You do not have permission to view the Purchase Invoice Report.
          </div>
        </div>
      </main>
    );
  }

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-6">
      <div className="mx-auto max-w-[1600px] space-y-5">

        {/* HEADER */}

        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Purchase Invoice Report
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Search, review, preview, download and print supplier purchase invoices.
            </p>
          </div>
        </header>

        {/* NOTICE */}

        {notice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {notice}
          </div>
        )}

        {/* SEARCH AND FILTERS */}

        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <form
            onSubmit={submitSearch}
            className="flex flex-col gap-2 md:flex-row"
          >
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Scan barcode or search SKU, product, invoice, supplier..."
              className={`${inputClass} flex-1`}
            />

            <button
              type="submit"
              className="rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
            >
              Search
            </button>

            <button
              type="button"
              onClick={clearFilters}
              className={buttonClass}
            >
              Clear filters
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ["Today", "TODAY"],
              ["Yesterday", "YESTERDAY"],
              ["Last 7 days", "7"],
              ["Last 30 days", "30"],
              ["Last 3 months", "3M"],
              ["Last 6 months", "6M"],
              ["Last 12 months", "12M"],
              ["This year", "THIS_YEAR"],
              ["Previous year", "PREVIOUS_YEAR"],
              ["All time", "ALL"],
            ].map(([label, value]) => (
              <button
                key={value}
                type="button"
                onClick={() => applyPreset(value)}
                className={buttonClass}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold text-gray-600">
              From date
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-gray-600">
              To date
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-gray-600">
              Purchase status
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className={`${inputClass} mt-1`}
              >
                <option value="ALL">All statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-gray-600">
              Payment status
              <select
                value={paymentStatus}
                onChange={(e) => {
                  setPaymentStatus(e.target.value);
                  setPage(1);
                }}
                className={`${inputClass} mt-1`}
              >
                <option value="ALL">All payment statuses</option>
                <option value="UNPAID">Unpaid</option>
                <option value="PARTIAL">Partial</option>
                <option value="PAID">Paid</option>
              </select>
            </label>
          </div>
        </section>

        {/* PURCHASE INVOICE TABLE */}

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
            <h2 className="font-semibold">
              Purchase invoices
            </h2>

            <span className="text-sm text-gray-500">
              {pagination.total.toLocaleString()} invoice(s) found
            </span>
          </div>

          {error && (
            <div className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-[1400px] w-full text-left text-sm">
              <thead className="bg-gray-100 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Supplier invoice #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Warehouse</th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                  <th className="px-4 py-3 text-right">Discount</th>
                  <th className="px-4 py-3 text-right">Tax</th>
                  <th className="px-4 py-3 text-right">Grand total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Outstanding</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={15} className="px-4 py-12 text-center text-gray-500">
                      Loading purchase invoices...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="px-4 py-12 text-center text-gray-500">
                      No purchase invoices found for these filters.
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="hover:bg-gray-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">
                        <button
                          type="button"
                          onClick={() => openInvoice(invoice)}
                          className="text-blue-700 underline-offset-2 hover:underline"
                        >
                          {invoice.invoice_number}
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {invoice.vendor_name}
                        </div>

                        <div className="text-xs text-gray-500">
                          {invoice.vendor_code || invoice.vendor_phone || ""}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {invoice.supplier_invoice_number || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {dateText(invoice.purchase_date)}
                      </td>

                      <td className="px-4 py-3">
                        {invoice.warehouse_name}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {Number(invoice.item_count || 0)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {Number(invoice.total_quantity || 0)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {money(invoice.subtotal, invoice.currency)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {money(invoice.discount_total, invoice.currency)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {money(invoice.tax_total, invoice.currency)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                        {money(invoice.grand_total, invoice.currency)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {money(invoice.amount_paid, invoice.currency)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {money(invoice.balance_due, invoice.currency)}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge value={invoice.status} />
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge value={invoice.payment_status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGE TOTALS */}

          {Object.keys(totals).length > 0 && (
            <div className="border-t border-gray-200 bg-gray-50 px-4 py-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                Current page totals
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {Object.entries(totals).map(([currency, values]) => (
                  <div
                    key={currency}
                    className="rounded-lg border border-gray-200 bg-white p-3"
                  >
                    <p className="mb-2 text-xs font-semibold text-gray-500">
                      {currency}
                    </p>

                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500">Grand total</span>
                        <span className="font-semibold">
                          {money(values.grandTotal, currency)}
                        </span>
                      </div>

                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500">Paid</span>
                        <span>
                          {money(values.paid, currency)}
                        </span>
                      </div>

                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500">Outstanding</span>
                        <span className="font-semibold">
                          {money(values.outstanding, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAGINATION */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3">
            <p className="text-sm text-gray-500">
              Page {pagination.page || 1} of{" "}
              {Math.max(pagination.totalPages || 0, 1)}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={loading || page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>

              <button
                type="button"
                className={buttonClass}
                disabled={
                  loading ||
                  page >= (pagination.totalPages || 1)
                }
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* ===================================================
          INVOICE DETAILS MODAL
      =================================================== */}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 md:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelected(null);
              setPreviewOpen(false);
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
              <div>
                <h2 className="text-xl font-bold">
                  Purchase Invoice Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selected.summary.invoice_number} |{" "}
                  {selected.summary.vendor_name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setPreviewOpen(false);
                }}
                className={buttonClass}
              >
                Close
              </button>
            </div>

            {/* MODAL CONTENT */}

            <div className="max-h-[calc(92vh-75px)] overflow-y-auto p-5">
              {detailLoading ? (
                <div className="py-16 text-center text-gray-500">
                  Loading invoice details...
                </div>
              ) : detailError ? (
                <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                  {detailError}
                </div>
              ) : selected.details ? (
                <>
                  {(() => {
                    const purchase = selected.details.purchase;

                    return (
                      <>
                        {/* INVOICE INFORMATION */}

                        <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <p className="text-xs text-gray-500">
                              Invoice number
                            </p>
                            <p className="font-semibold">
                              {purchase.invoice_number}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Supplier
                            </p>
                            <p className="font-semibold">
                              {purchase.vendor_name}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Supplier invoice
                            </p>
                            <p className="font-semibold">
                              {purchase.supplier_invoice_number || "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Purchase date
                            </p>
                            <p className="font-semibold">
                              {dateText(purchase.purchase_date)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Warehouse
                            </p>
                            <p className="font-semibold">
                              {purchase.warehouse_name}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Supplier code
                            </p>
                            <p className="font-semibold">
                              {purchase.vendor_code || "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Supplier phone
                            </p>
                            <p className="font-semibold">
                              {purchase.vendor_phone || "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Supplier email
                            </p>
                            <p className="font-semibold">
                              {purchase.vendor_email || "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Due date
                            </p>
                            <p className="font-semibold">
                              {dateText(purchase.due_date)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Purchase status
                            </p>
                            <StatusBadge value={purchase.status} />
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Payment status
                            </p>
                            <StatusBadge value={purchase.payment_status} />
                          </div>
                        </div>

                        {/* PURCHASED PRODUCTS */}

                        <div className="mt-6">
                          <h3 className="mb-3 font-semibold">
                            Purchased products
                          </h3>

                          <div className="overflow-x-auto rounded-xl border border-gray-200">
                            <table className="min-w-[1150px] w-full text-sm">
                              <thead className="bg-gray-100 text-xs uppercase text-gray-600">
                                <tr>
                                  <th className="px-3 py-3 text-left">SKU</th>
                                  <th className="px-3 py-3 text-left">Barcode</th>
                                  <th className="px-3 py-3 text-left">Product</th>
                                  <th className="px-3 py-3 text-left">Rack / Bin</th>
                                  <th className="px-3 py-3 text-right">Quantity</th>
                                  <th className="px-3 py-3 text-right">Unit cost</th>
                                  <th className="px-3 py-3 text-right">Discount</th>
                                  <th className="px-3 py-3 text-right">Tax</th>
                                  <th className="px-3 py-3 text-right">Line total</th>
                                </tr>
                              </thead>

                              <tbody className="divide-y divide-gray-100">
                                {(selected.details.items || []).map((item) => (
                                  <tr key={item.id}>
                                    <td className="px-3 py-3">
                                      {item.sku || "—"}
                                    </td>

                                    <td className="px-3 py-3 font-mono">
                                      {item.barcode || "—"}
                                    </td>

                                    <td className="px-3 py-3 font-medium">
                                      {item.product_name || "—"}
                                    </td>

                                    <td className="px-3 py-3">
                                      {item.rack_code || "—"} /{" "}
                                      {item.bin_code || "—"}
                                    </td>

                                    <td className="px-3 py-3 text-right">
                                      {Number(item.quantity || 0)}
                                    </td>

                                    <td className="px-3 py-3 text-right">
                                      {money(item.unit_cost, purchase.currency)}
                                    </td>

                                    <td className="px-3 py-3 text-right">
                                      {money(item.discount_amount, purchase.currency)}
                                    </td>

                                    <td className="px-3 py-3 text-right">
                                      {money(item.tax_amount, purchase.currency)}
                                    </td>

                                    <td className="px-3 py-3 text-right font-semibold">
                                      {money(item.line_total, purchase.currency)}
                                    </td>
                                  </tr>
                                ))}

                                {!selected.details.items?.length && (
                                  <tr>
                                    <td
                                      colSpan={9}
                                      className="px-3 py-6 text-center text-gray-500"
                                    >
                                      No products recorded.
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* PAYMENT HISTORY AND SUMMARY */}

                        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
                          <div>
                            <h3 className="mb-3 font-semibold">
                              Payment history
                            </h3>

                            <div className="overflow-x-auto rounded-xl border border-gray-200">
                              <table className="min-w-[520px] w-full text-sm">
                                <thead className="bg-gray-100 text-xs uppercase text-gray-600">
                                  <tr>
                                    <th className="px-3 py-3 text-left">Date</th>
                                    <th className="px-3 py-3 text-left">Method</th>
                                    <th className="px-3 py-3 text-left">Reference</th>
                                    <th className="px-3 py-3 text-right">Amount</th>
                                  </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                  {(selected.details.payments || []).map((payment) => (
                                    <tr key={payment.id}>
                                      <td className="px-3 py-3">
                                        {dateText(payment.payment_date)}
                                      </td>

                                      <td className="px-3 py-3">
                                        {payment.payment_method || "—"}
                                      </td>

                                      <td className="px-3 py-3">
                                        {payment.reference || "—"}
                                      </td>

                                      <td className="px-3 py-3 text-right">
                                        {money(payment.amount, purchase.currency)}
                                      </td>
                                    </tr>
                                  ))}

                                  {!selected.details.payments?.length && (
                                    <tr>
                                      <td
                                        colSpan={4}
                                        className="px-3 py-5 text-center text-gray-500"
                                      >
                                        No payments recorded.
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {/* INVOICE SUMMARY */}

                          <div className="rounded-xl border border-gray-200 p-4">
                            <h3 className="mb-3 font-semibold">
                              Invoice summary
                            </h3>

                            {[
                              ["Subtotal", purchase.subtotal],
                              ["Discount", purchase.discount_total],
                              ["Tax", purchase.tax_total],
                              ["Grand total", purchase.grand_total],
                              ["Amount paid", purchase.amount_paid],
                              ["Outstanding balance", purchase.balance_due],
                            ].map(([label, value]) => (
                              <div
                                key={label}
                                className="flex justify-between gap-3 border-b border-gray-100 py-2 text-sm last:border-0"
                              >
                                <span
                                  className={
                                    label === "Grand total"
                                      ? "font-bold"
                                      : "text-gray-600"
                                  }
                                >
                                  {label}
                                </span>

                                <span
                                  className={
                                    label === "Grand total" ||
                                    label === "Outstanding balance"
                                      ? "font-bold"
                                      : "font-medium"
                                  }
                                >
                                  {money(value, purchase.currency)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ONE PREVIEW AND DOWNLOAD BUTTON */}

                        <div className="mt-6 flex justify-end border-t border-gray-200 pt-5">
                          <button
                            type="button"
                            onClick={previewInvoice}
                            className={primaryButtonClass}
                          >
                            Preview &amp; Download
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          INVOICE PREVIEW POPUP
          OPENS ON THE SAME PAGE - NO NEW TAB
      =================================================== */}

      {previewOpen && selected?.details?.purchase && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-2 sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setPreviewOpen(false);
            }
          }}
        >
          <div className="flex h-[96vh] w-full max-w-[1500px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">

            {/* PREVIEW HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 sm:px-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Invoice Preview
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {selected.details.purchase.invoice_number}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={downloadInvoice}
                  className={primaryButtonClass}
                >
                  Download
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className={buttonClass}
                >
                  Close preview
                </button>
              </div>
            </div>

            {/* PREVIEW DOCUMENT */}

            <div className="min-h-0 flex-1 bg-gray-100 p-2 sm:p-4">
              <iframe
                title="Purchase invoice preview"
                srcDoc={generateInvoiceHtml()}
                sandbox="allow-scripts allow-modals"
                className="h-full w-full rounded-lg border border-gray-300 bg-white"
              />
            </div>

            {/* PREVIEW FOOTER */}

            <div className="border-t border-gray-200 px-4 py-2 text-xs text-gray-500">
              Use the Download button to save the invoice as an HTML file. Use Print / Save as PDF inside the invoice preview to create a PDF.
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
