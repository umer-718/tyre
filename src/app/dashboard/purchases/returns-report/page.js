
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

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

  const raw = String(value).slice(0, 10);
  const parts = raw.split("-");

  if (
    parts.length === 3 &&
    parts.every((part) => /^\d+$/.test(part))
  ) {
    return new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    ).toLocaleDateString();
  }

  const d = new Date(value);

  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString();
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-black focus:ring-2 focus:ring-gray-200";

const buttonClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50";

const settlementLabels = {
  SUPPLIER_CREDIT: "Supplier Credit",
  PAYABLE_ADJUSTMENT: "Payable Adjustment",
  REFUND: "Refund",
};

const reasonLabels = {
  DAMAGED: "Damaged",
  DEFECTIVE: "Defective",
  WRONG_ITEM: "Wrong Item",
  QUALITY_ISSUE: "Quality Issue",
  EXCESS_QUANTITY: "Excess Quantity",
  OTHER: "Other",
};

function StatusBadge({ value }) {
  const styles = {
    SUPPLIER_CREDIT: "bg-blue-100 text-blue-800",
    PAYABLE_ADJUSTMENT: "bg-purple-100 text-purple-800",
    REFUND: "bg-green-100 text-green-800",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[value] || "bg-gray-100 text-gray-700"
      }`}
    >
      {settlementLabels[value] || value || "—"}
    </span>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-gray-900">
        {value || "—"}
      </p>
    </div>
  );
}

export default function PurchaseReturnsReportPage() {
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const [permissionError, setPermissionError] = useState("");

  const [returns, setReturns] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [summary, setSummary] = useState({
    total_returns: 0,
    total_return_value: 0,
    total_quantity: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [from, setFrom] = useState(dateOffset(-29));
  const [to, setTo] = useState(today());

  const [settlement, setSettlement] = useState("ALL");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [notice, setNotice] = useState("");

  // -------------------------------------------------------
  // PURCHASE PERMISSIONS
  // -------------------------------------------------------

  const can = useCallback(
    (action) =>
      permissions.some(
        (item) =>
          item.module_key === "purchases" &&
          item.action === action
      ),
    [permissions]
  );

  const canView = can("view");
  const canCreate = can("create");

  // Load current user's permissions first.
  useEffect(() => {
    let active = true;

    const loadPermissions = async () => {
      setPermissionsLoaded(false);
      setPermissionError("");

      try {
        const response = await fetch(
          "/api/permissions/current",
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load permissions."
          );
        }

        if (active) {
          setPermissions(
            Array.isArray(data.permissions)
              ? data.permissions
              : []
          );
        }
      } catch (err) {
        if (active) {
          setPermissions([]);
          setPermissionError(
            err.message || "Unable to load permissions."
          );
        }
      } finally {
        if (active) {
          setPermissionsLoaded(true);
        }
      }
    };

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  // -------------------------------------------------------
  // LOAD PURCHASE RETURNS
  // -------------------------------------------------------

  const loadReturns = useCallback(async () => {
    if (!permissionsLoaded || !canView) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        from,
        to,
        settlement,
        page: String(page),
        limit: "20",
      });

      const response = await fetch(
        `/api/purchase-returns/report?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load purchase returns."
        );
      }

      setReturns(data.returns || []);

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
          limit: 20,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(err.message || "Unable to load purchase returns.");
      setReturns([]);

      setSummary({
        total_returns: 0,
        total_return_value: 0,
        total_quantity: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [
    permissionsLoaded,
    canView,
    search,
    from,
    to,
    settlement,
    page,
  ]);

  useEffect(() => {
    if (permissionsLoaded && canView) {
      loadReturns();
    }
  }, [permissionsLoaded, canView, loadReturns]);

  // -------------------------------------------------------
  // VIEW RETURN DETAILS
  // -------------------------------------------------------

  const openReturn = async (returnRecord) => {
    if (!canView) return;

    setSelected({
      summary: returnRecord,
      details: null,
    });

    setDetailLoading(true);
    setDetailError("");

    try {
      const params = new URLSearchParams({
        returnId: String(returnRecord.id),
      });

      const response = await fetch(
        `/api/purchase-returns/report?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success || !data.return) {
        throw new Error(
          data.message || "Unable to load purchase return details."
        );
      }

      setSelected({
        summary: returnRecord,
        details: data,
      });
    } catch (err) {
      setDetailError(
        err.message || "Unable to load purchase return details."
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

  const submitSearch = (event) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFrom("");
    setTo("");
    setSettlement("ALL");
    setPage(1);
  };

  // -------------------------------------------------------
  // PRINT PURCHASE RETURN
  // -------------------------------------------------------

  const printReturn = () => {
    if (!canView || !selected?.details?.return) return;

    const record = selected.details.return;
    const items = selected.details.items || [];

    const escapeHTML = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]);

    const itemRows = items.map((item) => `
      <tr>
        <td>${escapeHTML(item.sku)}</td>
        <td>${escapeHTML(item.barcode)}</td>
        <td>${escapeHTML(item.product_name)}</td>
        <td>${escapeHTML(item.rack_code || "—")} / ${escapeHTML(item.bin_code || "—")}</td>
        <td class="right">${Number(item.quantity || 0)}</td>
        <td class="right">${escapeHTML(money(item.unit_cost, record.currency))}</td>
        <td class="right">${escapeHTML(money(item.line_total, record.currency))}</td>
      </tr>
    `).join("");

    const printWindow = window.open(
      "",
      "_blank",
      "width=1000,height=800"
    );

    if (!printWindow) {
      setNotice("Please allow pop-ups to print the purchase return.");
      return;
    }

    printWindow.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>Purchase Return ${escapeHTML(record.return_number)}</title>
        <style>
          body{font-family:Arial,sans-serif;color:#111;padding:28px}
          h1{font-size:24px;margin-bottom:4px}
          h3{margin-top:26px}
          .muted{color:#555;font-size:12px}
          .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0}
          .meta div{font-size:13px}
          table{width:100%;border-collapse:collapse;margin:14px 0;font-size:12px}
          th,td{border:1px solid #ddd;padding:9px;text-align:left}
          th{background:#f3f3f3}
          .right{text-align:right}
          .total{margin-left:auto;width:320px}
          @media print{button{display:none}}
        </style>
      </head>
      <body>
        <h1>Purchase Return</h1>
        <div class="muted">
          Return: ${escapeHTML(record.return_number)}
        </div>

        <div class="meta">
          <div><b>Supplier:</b> ${escapeHTML(record.supplier_name)}</div>
          <div><b>Original Invoice:</b> ${escapeHTML(record.invoice_number)}</div>
          <div><b>Supplier Invoice:</b> ${escapeHTML(record.supplier_invoice_number || "—")}</div>
          <div><b>Return Date:</b> ${escapeHTML(dateText(record.return_date))}</div>
          <div><b>Warehouse:</b> ${escapeHTML(record.warehouse_name)}</div>
          <div><b>Reason:</b> ${escapeHTML(reasonLabels[record.reason] || record.reason)}</div>
          <div><b>Settlement:</b> ${escapeHTML(settlementLabels[record.settlement] || record.settlement)}</div>
          <div><b>Original Purchase Date:</b> ${escapeHTML(dateText(record.purchase_date))}</div>
        </div>

        <h3>Returned Products</h3>

        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Barcode</th>
              <th>Product</th>
              <th>Rack / Bin</th>
              <th>Quantity</th>
              <th>Unit Cost</th>
              <th>Line Total</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>

        <table class="total">
          <tr>
            <td><b>Total Return Value</b></td>
            <td class="right"><b>${escapeHTML(money(record.total_amount, record.currency))}</b></td>
          </tr>
        </table>

        <h3>Notes</h3>
        <p>${escapeHTML(record.notes || "No notes recorded.")}</p>

        <script>window.onload=()=>window.print();</script>
      </body>
      </html>
    `);

    printWindow.document.close();
    setNotice("");
  };

  const selectedRecord = selected?.details?.return;
  const selectedItems = selected?.details?.items || [];

  const selectedQuantity = useMemo(
    () =>
      selectedItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      ),
    [selectedItems]
  );

  // -------------------------------------------------------
  // PERMISSION LOADING
  // -------------------------------------------------------

  if (!permissionsLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="rounded-xl border border-gray-200 bg-white px-8 py-10 text-center shadow-sm">
          <p className="font-semibold text-gray-900">
            Loading permissions...
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Please wait.
          </p>
        </div>
      </main>
    );
  }

  if (permissionError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-gray-900">
            Unable to verify permissions
          </h1>

          <p className="mt-2 text-sm text-red-600">
            {permissionError}
          </p>

          <Link
            href="/dashboard"
            className="mt-5 inline-flex rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  // -------------------------------------------------------
  // VIEW PERMISSION DENIED
  // -------------------------------------------------------

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            <span className="text-xl font-bold text-gray-700">!</span>
          </div>

          <h1 className="mt-4 text-xl font-bold text-gray-900">
            Access Denied
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            You do not have permission to view the Purchase Returns Report.
            Please contact your administrator.
          </p>

          <Link
            href="/dashboard"
            className="mt-5 inline-flex rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  // -------------------------------------------------------
  // MAIN REPORT
  // -------------------------------------------------------

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 md:p-6">
      <div className="mx-auto max-w-[1600px] space-y-5">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Purchase Returns Report
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Search, review and print supplier purchase return records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/purchases"
              className={buttonClass}
            >
              Back to Purchases
            </Link>

            {canCreate && (
              <Link
                href="/dashboard/purchases/returns"
                className="inline-flex items-center justify-center rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800"
              >
                + New Return
              </Link>
            )}
          </div>
        </header>

        {notice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {notice}
          </div>
        )}

        {/* Search and filters */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <form
            onSubmit={submitSearch}
            className="flex flex-col gap-2 md:flex-row"
          >
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search return number, invoice, supplier, product, SKU or barcode..."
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

          <p className="mt-2 text-xs text-gray-500">
            You can search using a product barcode, SKU, product name,
            supplier name, purchase invoice or return number.
          </p>

          {/* Date presets */}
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

          {/* Calendar and settlement filters */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-semibold text-gray-600">
              From date
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setFrom(event.target.value);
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
                min={from || undefined}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="text-xs font-semibold text-gray-600">
              Settlement method
              <select
                value={settlement}
                onChange={(event) => {
                  setSettlement(event.target.value);
                  setPage(1);
                }}
                className={`${inputClass} mt-1`}
              >
                <option value="ALL">All settlements</option>
                <option value="SUPPLIER_CREDIT">Supplier Credit</option>
                <option value="PAYABLE_ADJUSTMENT">Payable Adjustment</option>
                <option value="REFUND">Refund</option>
              </select>
            </label>
          </div>
        </section>

        {/* Summary cards */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total returns
            </p>

            <p className="mt-2 text-2xl font-bold">
              {Number(summary.total_returns || 0).toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Based on selected filters
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total return quantity
            </p>

            <p className="mt-2 text-2xl font-bold">
              {Number(summary.total_quantity || 0).toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Returned product units
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total return value
            </p>

            <p className="mt-2 text-2xl font-bold">
              {money(summary.total_return_value, "USD")}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Combined value across currencies, if any
            </p>
          </div>
        </section>

        {/* Report table */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
            <h2 className="font-semibold">
              Purchase returns
            </h2>

            <span className="text-sm text-gray-500">
              {Number(pagination.total || 0).toLocaleString()} return(s) found
            </span>
          </div>

          {error && (
            <div className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="min-w-[1250px] w-full text-left text-sm">
              <thead className="bg-gray-100 text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-4 py-3">Return #</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Purchase invoice</th>
                  <th className="px-4 py-3">Return date</th>
                  <th className="px-4 py-3">Warehouse</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3 text-right">Items</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-right">Return value</th>
                  <th className="px-4 py-3">Settlement</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="11" className="px-4 py-12 text-center text-gray-500">
                      Loading purchase returns...
                    </td>
                  </tr>
                ) : returns.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="px-4 py-12 text-center text-gray-500">
                      No purchase returns found for these filters.
                    </td>
                  </tr>
                ) : (
                  returns.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">
                        {record.return_number}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {record.supplier_name}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {record.invoice_number || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {dateText(record.return_date)}
                      </td>

                      <td className="px-4 py-3">
                        {record.warehouse_name || "—"}
                      </td>

                      <td className="px-4 py-3">
                        {reasonLabels[record.reason] || record.reason || "—"}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {Number(record.item_count || 0)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {Number(record.total_quantity || 0)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                        {money(record.total_amount, record.currency)}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge value={record.settlement} />
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openReturn(record)}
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

          {/* Pagination */}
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
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <button
                type="button"
                className={buttonClass}
                disabled={
                  loading ||
                  page >= Math.max(pagination.totalPages || 0, 1)
                }
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Return details popup */}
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
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
              <div>
                <h2 className="text-xl font-bold">
                  Purchase Return Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selected.summary.return_number}
                  {" · "}
                  {selected.summary.supplier_name}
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

            <div className="max-h-[calc(92vh-75px)] overflow-y-auto p-5">
              {detailLoading ? (
                <div className="py-16 text-center text-gray-500">
                  Loading purchase return details...
                </div>
              ) : detailError ? (
                <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                  {detailError}
                </div>
              ) : selectedRecord ? (
                <>
                  {/* Return information */}
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Info
                      label="Return number"
                      value={selectedRecord.return_number}
                    />

                    <Info
                      label="Supplier"
                      value={selectedRecord.supplier_name}
                    />

                    <Info
                      label="Original purchase invoice"
                      value={selectedRecord.invoice_number}
                    />

                    <Info
                      label="Supplier invoice"
                      value={selectedRecord.supplier_invoice_number}
                    />

                    <Info
                      label="Return date"
                      value={dateText(selectedRecord.return_date)}
                    />

                    <Info
                      label="Purchase date"
                      value={dateText(selectedRecord.purchase_date)}
                    />

                    <Info
                      label="Warehouse"
                      value={selectedRecord.warehouse_name}
                    />

                    <Info
                      label="Reason"
                      value={
                        reasonLabels[selectedRecord.reason] ||
                        selectedRecord.reason
                      }
                    />

                    <div>
                      <p className="text-xs text-gray-500">
                        Settlement method
                      </p>

                      <div className="mt-1">
                        <StatusBadge value={selectedRecord.settlement} />
                      </div>
                    </div>

                    <Info
                      label="Original invoice total"
                      value={money(
                        selectedRecord.invoice_grand_total,
                        selectedRecord.currency
                      )}
                    />

                    <Info
                      label="Total returned quantity"
                      value={selectedQuantity}
                    />

                    <Info
                      label="Return value"
                      value={money(
                        selectedRecord.total_amount,
                        selectedRecord.currency
                      )}
                    />
                  </div>

                  {/* Returned products */}
                  <div className="mt-6">
                    <h3 className="mb-3 font-semibold">
                      Returned products
                    </h3>

                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                      <table className="min-w-[1050px] w-full text-sm">
                        <thead className="bg-gray-100 text-xs uppercase text-gray-600">
                          <tr>
                            <th className="px-3 py-3 text-left">SKU</th>
                            <th className="px-3 py-3 text-left">Barcode</th>
                            <th className="px-3 py-3 text-left">Product</th>
                            <th className="px-3 py-3 text-left">Warehouse</th>
                            <th className="px-3 py-3 text-left">Rack / Bin</th>
                            <th className="px-3 py-3 text-right">Quantity</th>
                            <th className="px-3 py-3 text-right">Unit cost</th>
                            <th className="px-3 py-3 text-right">Line total</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                          {selectedItems.length === 0 ? (
                            <tr>
                              <td colSpan="8" className="px-3 py-8 text-center text-gray-500">
                                No returned products found.
                              </td>
                            </tr>
                          ) : (
                            selectedItems.map((item) => (
                              <tr key={item.id}>
                                <td className="px-3 py-3">
                                  {item.sku || "—"}
                                </td>

                                <td className="px-3 py-3 font-mono text-xs">
                                  {item.barcode || "—"}
                                </td>

                                <td className="px-3 py-3 font-medium">
                                  {item.product_name}
                                </td>

                                <td className="px-3 py-3">
                                  {item.warehouse_name || "—"}
                                </td>

                                <td className="px-3 py-3">
                                  {item.rack_code || "—"}
                                  {" / "}
                                  {item.bin_code || "—"}
                                </td>

                                <td className="px-3 py-3 text-right">
                                  {Number(item.quantity || 0)}
                                </td>

                                <td className="px-3 py-3 text-right">
                                  {money(
                                    item.unit_cost,
                                    selectedRecord.currency
                                  )}
                                </td>

                                <td className="px-3 py-3 text-right font-semibold">
                                  {money(
                                    item.line_total,
                                    selectedRecord.currency
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Return summary and notes */}
                  <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <div className="rounded-xl border border-gray-200 p-4">
                      <h3 className="mb-3 font-semibold">
                        Return summary
                      </h3>

                      <div className="flex justify-between gap-3 border-b border-gray-100 py-3 text-sm">
                        <span className="text-gray-600">
                          Total items
                        </span>

                        <span className="font-medium">
                          {selectedItems.length}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3 border-b border-gray-100 py-3 text-sm">
                        <span className="text-gray-600">
                          Total quantity
                        </span>

                        <span className="font-medium">
                          {selectedQuantity}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3 py-3 text-sm">
                        <span className="font-bold">
                          Total return value
                        </span>

                        <span className="font-bold">
                          {money(
                            selectedRecord.total_amount,
                            selectedRecord.currency
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4">
                      <h3 className="mb-3 font-semibold">
                        Return notes
                      </h3>

                      <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
                        {selectedRecord.notes || "No notes recorded."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={printReturn}
                      className="rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
                    >
                      Print purchase return
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
