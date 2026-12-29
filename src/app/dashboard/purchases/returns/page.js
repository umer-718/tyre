
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const money = (value, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(value || 0));

const number = (value) => Number(value || 0);

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-black outline-none focus:border-black dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:border-white";

const buttonClass =
  "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

export default function PurchaseReturnsPage() {
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const [search, setSearch] = useState("");
  const [invoices, setInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [items, setItems] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [returnDate, setReturnDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [reason, setReason] = useState("DAMAGED");
  const [settlement, setSettlement] = useState("SUPPLIER_CREDIT");
  const [notes, setNotes] = useState("");

  // =========================================================
  // PERMISSIONS
  // =========================================================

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

  // =========================================================
  // LOAD PERMISSIONS
  // =========================================================

  useEffect(() => {
    let active = true;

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

        if (active) {
          setPermissions(
            Array.isArray(data.permissions) ? data.permissions : []
          );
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

  // =========================================================
  // LOAD PURCHASE INVOICES
  // Supports invoice, supplier, SKU, product name and barcode
  // =========================================================

  const loadInvoices = useCallback(
    async (term = "") => {
      if (!canView) return;

      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/purchase-returns?search=${encodeURIComponent(term.trim())}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load purchase invoices."
          );
        }

        setInvoices(data.invoices || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [canView]
  );

  useEffect(() => {
  if (!permissionsLoaded || !canView) return;

  const timer = setTimeout(() => {
    loadInvoices("");
  }, 0);

  return () => clearTimeout(timer);
}, [permissionsLoaded, canView, loadInvoices]);

  // =========================================================
  // SELECT INVOICE / START RETURN
  // =========================================================

  async function selectInvoice(invoice) {
    if (!canView) {
      setError("You do not have permission to view purchases.");
      return;
    }

    setSelectedInvoice(invoice);
    setItems([]);
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `/api/purchase-returns?purchaseId=${encodeURIComponent(invoice.id)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load invoice details."
        );
      }

      setSelectedInvoice(data.invoice || invoice);

      setItems(
        (data.items || []).map((item) => ({
          ...item,
          return_quantity: "",
        }))
      );
    } catch (err) {
      setError(err.message);
      setSelectedInvoice(null);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  // =========================================================
  // CHANGE SELECTED INVOICE
  // =========================================================

  function clearSelectedInvoice() {
    setSelectedInvoice(null);
    setItems([]);
    setError("");
    setSuccess("");
  }

  // =========================================================
  // UPDATE RETURN QUANTITY
  // =========================================================

  function updateQuantity(itemId, value) {
    if (!canCreate) return;

    setItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? { ...item, return_quantity: value }
          : item
      )
    );
  }

  // =========================================================
  // SELECTED RETURN ITEMS
  // =========================================================

  const selectedItems = useMemo(
    () =>
      items
        .filter((item) => number(item.return_quantity) > 0)
        .map((item) => ({
          ...item,
          return_quantity: number(item.return_quantity),
        })),
    [items]
  );

  // =========================================================
  // RETURN TOTAL
  // =========================================================

  const returnTotal = useMemo(
    () =>
      selectedItems.reduce(
        (total, item) =>
          total +
          number(item.return_quantity) * number(item.unit_cost),
        0
      ),
    [selectedItems]
  );

  // =========================================================
  // SUBMIT PURCHASE RETURN
  // Permission: purchases.create
  // =========================================================

  async function submitReturn() {
    setError("");
    setSuccess("");

    if (!canCreate) {
      setError("You do not have permission to create purchase returns.");
      return;
    }

    if (!selectedInvoice) {
      setError("Select a purchase invoice first.");
      return;
    }

    if (!selectedItems.length) {
      setError("Enter a return quantity for at least one product.");
      return;
    }

    if (!returnDate) {
      setError("Select a return date.");
      return;
    }

    for (const item of selectedItems) {
      if (
        item.return_quantity <= 0 ||
        item.return_quantity > number(item.returnable_quantity)
      ) {
        setError(
          `Invalid return quantity for ${item.product_name || item.sku}.`
        );
        return;
      }
    }

    const confirmed = window.confirm(
      `Confirm purchase return for ${money(
        returnTotal,
        selectedInvoice.currency
      )}?`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const response = await fetch("/api/purchase-returns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          purchaseId: selectedInvoice.id,
          returnDate,
          reason,
          settlement,
          notes,
          items: selectedItems.map((item) => ({
            purchaseItemId: item.id,
            quantity: item.return_quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to process purchase return."
        );
      }

      setSuccess(
        data.message || "Purchase return processed successfully."
      );

      setSelectedInvoice(null);
      setItems([]);
      setSearch("");
      setNotes("");
      setReason("DAMAGED");
      setSettlement("SUPPLIER_CREDIT");
      setReturnDate(new Date().toISOString().slice(0, 10));

      await loadInvoices("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // =========================================================
  // LOADING PERMISSIONS
  // =========================================================

  if (!permissionsLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-black dark:bg-black dark:text-white">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-black dark:border-gray-700 dark:border-t-white" />
          <p className="text-sm text-gray-500">
            Loading permissions...
          </p>
        </div>
      </div>
    );
  }

  // =========================================================
  // VIEW PERMISSION DENIED
  // =========================================================

  if (!canView) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 text-black dark:bg-black dark:text-white">
        <div className="w-full max-w-md rounded-xl border border-gray-200 p-8 text-center dark:border-gray-800">
          <h1 className="text-xl font-bold">
            Access Denied
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            You do not have permission to view purchase returns.
            Contact your administrator to request Purchases View permission.
          </p>

          <Link
            href="/dashboard"
            className={`${buttonClass} mt-6 bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black`}
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // =========================================================
  // MAIN PAGE
  // =========================================================

  return (
    <div className="min-h-screen bg-white text-black dark:bg-black dark:text-white">
      <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">

        {/* HEADER */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 text-sm text-gray-500">
              Dashboard / Purchases / Purchase Returns
            </div>

            <h1 className="text-2xl font-bold tracking-tight">
              Purchase Returns
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Return products against confirmed supplier purchase invoices.
            </p>
          </div>

          <Link
            href="/dashboard/purchases"
            className={`${buttonClass} border border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900`}
          >
            Back to Purchases
          </Link>
        </div>

        {/* NOTIFICATIONS */}

        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
            {success}
          </div>
        )}

        {/* INVOICE SEARCH */}

        {!selectedInvoice && (
          <section className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">
                Select Original Purchase Invoice
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Search by invoice number, supplier, product name, SKU or barcode.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      loadInvoices(search);
                    }
                  }}
                  placeholder="Scan or enter barcode, SKU, invoice number or supplier..."
                  className={inputClass}
                />
              </div>

              <button
                type="button"
                onClick={() => loadInvoices(search)}
                disabled={loading}
                className={`${buttonClass} bg-black px-6 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200`}
              >
                {loading ? "Searching..." : "Search"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  loadInvoices("");
                }}
                disabled={loading}
                className={`${buttonClass} border border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900`}
              >
                Clear
              </button>
            </div>

            {/* INVOICE TABLE */}

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-800">
                  <tr>
                    <th className="px-3 py-3">Invoice</th>
                    <th className="px-3 py-3">Supplier</th>
                    <th className="px-3 py-3">Warehouse</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Total</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {invoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-b border-gray-100 dark:border-gray-900"
                    >
                      <td className="px-3 py-4 font-semibold">
                        {invoice.invoice_number}
                      </td>

                      <td className="px-3 py-4">
                        {invoice.supplier_name || invoice.vendor_name || "—"}
                      </td>

                      <td className="px-3 py-4">
                        {invoice.warehouse_name || "—"}
                      </td>

                      <td className="px-3 py-4">
                        {String(invoice.purchase_date || "").slice(0, 10)}
                      </td>

                      <td className="px-3 py-4 font-medium">
                        {money(invoice.grand_total, invoice.currency)}
                      </td>

                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            invoice.status === "CONFIRMED"
                              ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                              : invoice.status === "CANCELLED"
                                ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                                : "bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300"
                          }`}
                        >
                          {invoice.status || "—"}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <button
                          type="button"
                          onClick={() => selectInvoice(invoice)}
                          disabled={loading}
                          className={`${buttonClass} border border-gray-300 px-3 py-2 text-xs hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900`}
                        >
                          {canCreate ? "Return" : "View Invoice"}
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!loading && invoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-10 text-center text-gray-500"
                      >
                        No purchase invoices found.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-10 text-center text-gray-500"
                      >
                        Loading purchase invoices...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* SELECTED INVOICE */}

        {selectedInvoice && (
          <>
            <section className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold">
                    {canCreate ? "Purchase Return" : "Purchase Invoice Details"}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Original Invoice: {selectedInvoice.invoice_number}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearSelectedInvoice}
                  className={`${buttonClass} border border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-900`}
                >
                  Back to Invoices
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  [
                    "Supplier",
                    selectedInvoice.supplier_name || selectedInvoice.vendor_name,
                  ],
                  ["Warehouse", selectedInvoice.warehouse_name],
                  [
                    "Purchase Date",
                    String(selectedInvoice.purchase_date || "").slice(0, 10),
                  ],
                  [
                    "Invoice Total",
                    money(
                      selectedInvoice.grand_total,
                      selectedInvoice.currency
                    ),
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg bg-gray-50 p-4 dark:bg-gray-950"
                  >
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="mt-2 font-semibold">{value || "—"}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* RETURN ITEMS */}

            <section className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
              <h2 className="mb-4 text-lg font-semibold">
                {canCreate ? "Products to Return" : "Purchase Invoice Products"}
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                  <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-800">
                    <tr>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3">Barcode</th>
                      <th className="px-3 py-3">Purchased</th>
                      <th className="px-3 py-3">Returned</th>
                      <th className="px-3 py-3">Returnable</th>
                      <th className="px-3 py-3">Unit Cost</th>
                      {canCreate && (
                        <>
                          <th className="px-3 py-3">Return Qty</th>
                          <th className="px-3 py-3">Return Value</th>
                        </>
                      )}
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item) => {
                      const quantity = number(item.return_quantity);
                      const maximum = number(item.returnable_quantity);

                      return (
                        <tr
                          key={item.id}
                          className="border-b border-gray-100 dark:border-gray-900"
                        >
                          <td className="px-3 py-4 font-medium">
                            {item.product_name || item.name || "—"}
                          </td>

                          <td className="px-3 py-4 text-gray-500">
                            {item.sku || "—"}
                          </td>

                          <td className="px-3 py-4 text-gray-500">
                            {item.barcode || "—"}
                          </td>

                          <td className="px-3 py-4">
                            {number(item.quantity)}
                          </td>

                          <td className="px-3 py-4">
                            {number(item.returned_quantity)}
                          </td>

                          <td className="px-3 py-4 font-semibold">
                            {maximum}
                          </td>

                          <td className="px-3 py-4">
                            {money(item.unit_cost, selectedInvoice.currency)}
                          </td>

                          {canCreate && (
                            <>
                              <td className="px-3 py-4">
                                <input
                                  type="number"
                                  min="0"
                                  max={maximum}
                                  step="1"
                                  value={item.return_quantity}
                                  disabled={maximum <= 0 || saving}
                                  onChange={(event) =>
                                    updateQuantity(
                                      item.id,
                                      event.target.value
                                    )
                                  }
                                  className="w-28 rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:border-black disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-950 dark:disabled:bg-gray-900"
                                />
                              </td>

                              <td className="px-3 py-4 font-semibold">
                                {money(
                                  quantity * number(item.unit_cost),
                                  selectedInvoice.currency
                                )}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}

                    {!loading && items.length === 0 && (
                      <tr>
                        <td
                          colSpan={canCreate ? 9 : 7}
                          className="px-3 py-10 text-center text-gray-500"
                        >
                          No products found for this invoice.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {loading && (
                <p className="py-5 text-center text-sm text-gray-500">
                  Loading invoice details...
                </p>
              )}
            </section>

            {/* CREATE PERMISSION ONLY */}

            {canCreate && (
              <>
                {/* RETURN DETAILS */}

                <section className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
                  <h2 className="mb-5 text-lg font-semibold">
                    Return Details
                  </h2>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Return Date
                      </label>

                      <input
                        type="date"
                        value={returnDate}
                        onChange={(event) =>
                          setReturnDate(event.target.value)
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Return Reason
                      </label>

                      <select
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        className={inputClass}
                      >
                        <option value="DAMAGED">Damaged Products</option>
                        <option value="DEFECTIVE">
                          Manufacturing Defect
                        </option>
                        <option value="WRONG_ITEM">
                          Wrong Products Supplied
                        </option>
                        <option value="QUALITY_ISSUE">
                          Quality Issue
                        </option>
                        <option value="EXCESS_QUANTITY">
                          Excess Quantity
                        </option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Settlement Method
                      </label>

                      <select
                        value={settlement}
                        onChange={(event) =>
                          setSettlement(event.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="SUPPLIER_CREDIT">
                          Supplier Credit Note
                        </option>
                        <option value="PAYABLE_ADJUSTMENT">
                          Adjust Supplier Payable
                        </option>
                        <option value="REFUND">
                          Cash / Bank Refund
                        </option>
                      </select>
                    </div>

                    <div className="md:col-span-2 lg:col-span-3">
                      <label className="mb-2 block text-sm font-medium">
                        Return Notes
                      </label>

                      <textarea
                        rows={3}
                        maxLength={5000}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="Enter additional information about this return..."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                {/* RETURN SUMMARY */}

                <section className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
                  <div className="ml-auto max-w-md space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">
                        Products selected
                      </span>

                      <span className="font-semibold">
                        {selectedItems.length}
                      </span>
                    </div>

                    <div className="flex justify-between border-t border-gray-200 pt-4 text-lg dark:border-gray-800">
                      <span className="font-semibold">
                        Total Return Value
                      </span>

                      <span className="font-bold">
                        {money(returnTotal, selectedInvoice.currency)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={submitReturn}
                      disabled={
                        saving ||
                        loading ||
                        !selectedItems.length
                      }
                      className="w-full rounded-lg bg-black px-5 py-3 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-gray-200"
                    >
                      {saving
                        ? "Processing Return..."
                        : "Confirm Purchase Return"}
                    </button>
                  </div>
                </section>
              </>
            )}

            {!canCreate && (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                You have view permission only. Contact your administrator
                to request Purchases Create permission if you need to
                process purchase returns.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
