
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const money = (value, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const dateText = (value) => {
  if (!value) return "—";

  const d = new Date(value);

  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString();
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-black focus:ring-2 focus:ring-gray-200";

const buttonClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50";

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

  const [notice, setNotice] = useState("");

  const searchRef = useRef(null);

  // -------------------------------------------------------
  // PURCHASES PERMISSIONS
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // LOAD CURRENT USER PERMISSIONS
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // LOAD PURCHASE INVOICES
  // -------------------------------------------------------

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
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load purchase invoices."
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

  // -------------------------------------------------------
  // OPEN INVOICE DETAILS
  // -------------------------------------------------------

  const openInvoice = async (invoice) => {
    if (!canView) {
      setError("You do not have permission to view purchase invoices.");
      return;
    }

    setSelected({
      summary: invoice,
      details: null,
    });

    setDetailLoading(true);
    setDetailError("");

    try {
      const response = await fetch(
        `/api/purchases/${invoice.id}`,
        {
          cache: "no-store",
        }
      );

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

  // -------------------------------------------------------
  // DATE PRESETS
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // SEARCH
  // -------------------------------------------------------

  const submitSearch = (event) => {
    event?.preventDefault();

    setSearch(searchInput.trim());
    setPage(1);
  };

  // -------------------------------------------------------
  // CLEAR FILTERS
  // -------------------------------------------------------

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFrom("");
    setTo("");
    setStatus("ALL");
    setPaymentStatus("ALL");
    setPage(1);
  };

  // -------------------------------------------------------
  // CURRENT PAGE TOTALS
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // PRINT INVOICE
  // -------------------------------------------------------

  const printInvoice = () => {
    if (!canView) {
      setNotice("You do not have permission to print purchase invoices.");
      return;
    }

    if (!selected?.details?.purchase) return;

    const purchase = selected.details.purchase;
    const items = selected.details.items || [];
    const payments = selected.details.payments || [];

    const itemRows = items
      .map(
        (item) => `
          <tr>
            <td>${item.sku || ""}</td>
            <td>${item.product_name || ""}</td>
            <td>${Number(item.quantity || 0)}</td>
            <td>${money(item.unit_cost, purchase.currency)}</td>
            <td>${money(item.discount_amount, purchase.currency)}</td>
            <td>${money(item.tax_amount, purchase.currency)}</td>
            <td>${money(item.line_total, purchase.currency)}</td>
          </tr>
        `
      )
      .join("");

    const paymentRows = payments
      .map(
        (payment) => `
          <tr>
            <td>${dateText(payment.payment_date)}</td>
            <td>${payment.payment_method || ""}</td>
            <td>${payment.reference || "—"}</td>
            <td>${money(payment.amount, purchase.currency)}</td>
          </tr>
        `
      )
      .join("");

    const printWindow = window.open(
      "",
      "_blank",
      "width=1000,height=800"
    );

    if (!printWindow) {
      setNotice("Please allow pop-ups to print the invoice.");
      return;
    }

    printWindow.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>Purchase Invoice ${purchase.invoice_number}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #111;
            padding: 28px;
          }
          h1 {
            font-size: 24px;
            margin-bottom: 4px;
          }
          .muted {
            color: #555;
            font-size: 12px;
          }
          .meta {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            margin: 22px 0;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 14px 0;
            font-size: 12px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
          }
          th {
            background: #f3f3f3;
          }
          .totals {
            margin-left: auto;
            width: 320px;
          }
          .totals td {
            border: 0;
            border-bottom: 1px solid #ddd;
          }
          @media print {
            button {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <h1>Purchase Invoice</h1>
        <div class="muted">Invoice: ${purchase.invoice_number || ""}</div>

        <div class="meta">
          <div><b>Supplier:</b> ${purchase.vendor_name || ""}</div>
          <div><b>Supplier Invoice:</b> ${purchase.supplier_invoice_number || "—"}</div>
          <div><b>Purchase Date:</b> ${dateText(purchase.purchase_date)}</div>
          <div><b>Warehouse:</b> ${purchase.warehouse_name || ""}</div>
          <div><b>Phone:</b> ${purchase.vendor_phone || "—"}</div>
          <div><b>Email:</b> ${purchase.vendor_email || "—"}</div>
          <div><b>Status:</b> ${purchase.status || ""}</div>
          <div><b>Payment Status:</b> ${purchase.payment_status || ""}</div>
        </div>

        <h3>Products</h3>
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Qty</th>
              <th>Unit Cost</th>
              <th>Discount</th>
              <th>Tax</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>

        <table class="totals">
          <tr><td>Subtotal</td><td>${money(purchase.subtotal, purchase.currency)}</td></tr>
          <tr><td>Discount</td><td>${money(purchase.discount_total, purchase.currency)}</td></tr>
          <tr><td>Tax</td><td>${money(purchase.tax_total, purchase.currency)}</td></tr>
          <tr><td><b>Grand Total</b></td><td><b>${money(purchase.grand_total, purchase.currency)}</b></td></tr>
          <tr><td>Paid</td><td>${money(purchase.amount_paid, purchase.currency)}</td></tr>
          <tr><td>Outstanding</td><td>${money(purchase.balance_due, purchase.currency)}</td></tr>
        </table>

        <h3>Payments</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Method</th>
              <th>Reference</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${paymentRows || "<tr><td colspan='4'>No payments recorded</td></tr>"}
          </tbody>
        </table>

        <script>
          window.onload = () => window.print();
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  // -------------------------------------------------------
  // PERMISSION LOADING
  // -------------------------------------------------------

  if (!permissionsLoaded || loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-6">
        <div className="mx-auto max-w-[1600px] rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
          Loading purchase invoice report...
        </div>
      </main>
    );
  }

  // -------------------------------------------------------
  // VIEW PERMISSION
  // -------------------------------------------------------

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
              Search, review and print supplier purchase invoices.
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
              ref={searchRef}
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

        {/* TOTALS */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Object.entries(totals).length ? (
            Object.entries(totals).map(([currency, values]) => (
              <div
                key={currency}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {currency} · Current page totals
                </p>

                <p className="mt-2 text-lg font-bold">
                  {money(values.grandTotal, currency)}
                </p>

                <div className="mt-2 flex justify-between text-xs text-gray-500">
                  <span>
                    Paid: {money(values.paid, currency)}
                  </span>

                  <span>
                    Due: {money(values.outstanding, currency)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500 sm:col-span-3">
              Totals will appear when invoices are loaded.
            </div>
          )}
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
            <table className="min-w-[1450px] w-full text-left text-sm">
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
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="16" className="px-4 py-12 text-center text-gray-500">
                      Loading purchase invoices...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan="16" className="px-4 py-12 text-center text-gray-500">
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
                        {invoice.invoice_number}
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

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openInvoice(invoice)}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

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

      {/* INVOICE DETAILS MODAL */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 md:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelected(null);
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
                  {selected.summary.invoice_number} ·{" "}
                  {selected.summary.vendor_name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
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
                            <table className="min-w-[900px] w-full text-sm">
                              <thead className="bg-gray-100 text-xs uppercase text-gray-600">
                                <tr>
                                  <th className="px-3 py-3 text-left">SKU</th>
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
                                      {item.sku}
                                    </td>

                                    <td className="px-3 py-3 font-medium">
                                      {item.product_name}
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
                                        {payment.payment_method}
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
                                        colSpan="4"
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

                        {/* PRINT */}
                        <div className="mt-5 flex justify-end">
                          <button
                            type="button"
                            onClick={printInvoice}
                            className="rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
                          >
                            Print invoice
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
    </main>
  );
}
