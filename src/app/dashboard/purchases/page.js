"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

/* =========================================================
   INITIAL STATE
========================================================= */

const today = () => new Date().toISOString().slice(0, 10);

const emptyItem = {
  productId: "",
  binId: "",
  quantity: "1",
  unitCost: "0",
  discountAmount: "0",
  taxAmount: "0",
};

const emptyForm = {
  invoiceNumber: `PUR-${Date.now()}`,
  supplierInvoiceNumber: "",
  vendorId: "",
  warehouseId: "",
  purchaseDate: today(),
  dueDate: "",
  currency: "USD",
  notes: "",
  items: [{ ...emptyItem }],
};

const emptyPayment = {
  paymentDate: today(),
  amount: "",
  paymentMethod: "BANK_TRANSFER",
  reference: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

const buttonSecondary =
  "rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const buttonPrimary =
  "rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 hover:shadow-md disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none";

/* =========================================================
   HELPERS
========================================================= */

function money(value, currency = "USD") {
  const number = Number(value || 0);

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(number);
  } catch {
    return `${currency} ${number.toFixed(2)}`;
  }
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getNewestFirst(a, b) {
  const dateA = a?.created_at ? new Date(a.created_at).getTime() : NaN;
  const dateB = b?.created_at ? new Date(b.created_at).getTime() : NaN;

  if (Number.isFinite(dateA) && Number.isFinite(dateB) && dateA !== dateB) {
    return dateB - dateA;
  }

  return Number(b?.id || 0) - Number(a?.id || 0);
}

function validMoney(value) {
  return /^\d+(\.\d{1,2})?$/.test(String(value ?? ""));
}

/* =========================================================
   FORM FIELD
========================================================= */

function Field({ label, children, hint }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}

      {hint && (
        <span className="mt-1.5 block text-xs text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}

/* =========================================================
   STATUS BADGE
========================================================= */

function Status({ value }) {
  const styles = {
    DRAFT: "bg-slate-100 text-slate-700",
    CONFIRMED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-rose-50 text-rose-700",
    PAID: "bg-emerald-50 text-emerald-700",
    PARTIAL: "bg-amber-50 text-amber-700",
    UNPAID: "bg-rose-50 text-rose-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
        styles[value] || styles.DRAFT
      }`}
    >
      {value || "—"}
    </span>
  );
}

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Select an option",
  searchPlaceholder = "Type to search...",
  getLabel,
  getValue,
  getSearchText,
  disabled = false,
  loading = false,
  emptyMessage = "No matching records found.",
}) {
  const wrapperRef = useRef(null);
  const searchRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = options.find(
    (item) => String(getValue(item)) === String(value)
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) return options;

    return options.filter((item) => {
      const searchable = [
        getLabel(item),
        getSearchText ? getSearchText(item) : "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [options, query, getLabel, getSearchText]);

  const closeDropdown = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        closeDropdown();
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeDropdown();
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    searchRef.current?.focus();

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, closeDropdown]);

  function selectOption(item) {
    onChange(String(getValue(item)));
    closeDropdown();
  }

  return (
    <div className="relative min-w-0" ref={wrapperRef}>
      <span className={labelClass}>{label}</span>

      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
          setQuery("");
        }}
        className={`${inputClass} flex items-center justify-between gap-3 text-left ${
          disabled ? "cursor-not-allowed" : ""
        }`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selected ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {selected ? getLabel(selected) : placeholder}
        </span>

        <span className="shrink-0 text-xs font-semibold text-slate-600">
          {open ? "Close" : "Search"}
        </span>
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-[100] mt-2 min-w-[240px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-white p-3">
            <div className="flex items-center gap-2">
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                  }
                }}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />

              <button
                type="button"
                onClick={closeDropdown}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto bg-white p-2">
            {loading ? (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                Loading options...
              </p>
            ) : filtered.length > 0 ? (
              <div className="space-y-1">
                {filtered.map((item) => {
                  const itemValue = getValue(item);
                  const isSelected =
                    String(itemValue) === String(value);

                  return (
                    <button
                      type="button"
                      key={itemValue}
                      onClick={() => selectOption(item)}
                      className={`block w-full rounded-lg px-3 py-3 text-left text-sm transition ${
                        isSelected
                          ? "bg-slate-100 font-semibold text-slate-900"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="block break-words">
                        {getLabel(item)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                {emptyMessage}
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 bg-white px-3 py-2">
            <p className="text-xs text-slate-500">
              {filtered.length.toLocaleString("en-US")} matching
              {filtered.length === 1 ? " option" : " options"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  label,
  value,
  description,
  valueClass = "",
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{label}</p>

      <p
        className={`mt-2 break-words text-2xl font-bold tracking-tight text-slate-900 ${valueClass}`}
      >
        {value}
      </p>

      {description && (
        <p className="mt-3 text-xs text-slate-400">{description}</p>
      )}
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-sm font-bold text-slate-400">
        --
      </div>

      <h3 className="mt-4 font-bold text-slate-800">{title}</h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   LOADING STATE
========================================================= */

function LoadingPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 md:px-7 md:py-8">
      <div className="mx-auto max-w-[1600px] animate-pulse space-y-6">
        <div className="h-48 rounded-2xl bg-slate-200" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 rounded-2xl bg-slate-200"
            />
          ))}
        </div>

        <div className="h-96 rounded-2xl bg-slate-200" />
      </div>
    </main>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function PurchasesPage() {
  const [data, setData] = useState({
    purchases: [],
    vendors: [],
    products: [],
    warehouses: [],
    bins: [],
    summary: {},
  });

  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [paymentPurchase, setPaymentPurchase] = useState(null);
  const [payment, setPayment] = useState(emptyPayment);
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [detail, setDetail] = useState(null);
  const purchaseFormRef = useRef(null);

  /* =======================================================
     LOAD PURCHASE DATA
  ======================================================= */

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/purchases", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load purchases."
        );
      }

      setData({
        purchases: [...(result.purchases || [])].sort(getNewestFirst),
        vendors: [...(result.vendors || [])].sort(getNewestFirst),
        products: [...(result.products || [])].sort(getNewestFirst),
        warehouses: [...(result.warehouses || [])].sort(getNewestFirst),
        bins: [...(result.bins || [])].sort(getNewestFirst),
        summary: result.summary || {},
      });
    } catch (err) {
      setError(err.message || "Unable to load purchase data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* =======================================================
     FORM HELPERS
  ======================================================= */

  const updateForm = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const updateItem = (index, key, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      ),
    }));
  };

  const addItem = () => {
    setForm((current) => ({
      ...current,
      items: [...current.items, { ...emptyItem }],
    }));
  };

  const removeItem = (index) => {
    setForm((current) => ({
      ...current,
      items:
        current.items.length === 1
          ? current.items
          : current.items.filter((_, i) => i !== index),
    }));
  };

  const resetForm = () => {
    setForm({
      ...emptyForm,
      invoiceNumber: `PUR-${Date.now()}`,
      purchaseDate: today(),
      items: [{ ...emptyItem }],
    });
  };

  /* =======================================================
     DROPDOWN OPTIONS
  ======================================================= */

  const currencyOptions = useMemo(
    () =>
      ["USD", "PKR", "EUR", "GBP", "AED"].map((currency) => ({
        id: currency,
        name: currency,
      })),
    []
  );

  const paymentMethodOptions = useMemo(
    () => [
      { id: "CASH", name: "Cash" },
      { id: "BANK_TRANSFER", name: "Bank Transfer" },
      { id: "CARD", name: "Card" },
      { id: "CHEQUE", name: "Cheque" },
      { id: "ONLINE", name: "Online" },
      { id: "OTHER", name: "Other" },
    ],
    []
  );

  const selectedWarehouseBins = useMemo(
    () =>
      data.bins.filter(
        (bin) =>
          String(bin.warehouse_id) === String(form.warehouseId)
      ),
    [data.bins, form.warehouseId]
  );

  /* =======================================================
     INVOICE TOTALS
  ======================================================= */

  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let tax = 0;

    for (const item of form.items) {
      subtotal +=
        Number(item.quantity || 0) * Number(item.unitCost || 0);

      discount += Number(item.discountAmount || 0);
      tax += Number(item.taxAmount || 0);
    }

    return {
      subtotal,
      discount,
      tax,
      grandTotal: subtotal - discount + tax,
    };
  }, [form.items]);

  /* =======================================================
     FILTER PURCHASE INVOICES
  ======================================================= */

  const filteredPurchases = useMemo(() => {
    const term = search.trim().toLowerCase();

    const sorted = [...data.purchases].sort(getNewestFirst);

    if (!term) return sorted;

    return sorted.filter((purchase) =>
      [
        purchase.invoice_number,
        purchase.supplier_invoice_number,
        purchase.vendor_name,
        purchase.warehouse_name,
        purchase.status,
        purchase.payment_status,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(term)
        )
    );
  }, [data.purchases, search]);

  /* =======================================================
     SAVE PURCHASE
  ======================================================= */

  const savePurchase = async (status) => {
    setError("");
    setMessage("");

    if (!form.invoiceNumber.trim()) {
      setError("Enter a purchase invoice number.");
      return;
    }

    if (!form.vendorId) {
      setError("Please select a supplier.");
      return;
    }

    if (!form.warehouseId) {
      setError("Please select a warehouse.");
      return;
    }

    if (!form.purchaseDate) {
      setError("Please select a purchase date.");
      return;
    }

    if (!form.items.length) {
      setError("Add at least one product.");
      return;
    }

    if (totals.grandTotal < 0) {
      setError("The grand total cannot be negative.");
      return;
    }

    for (let index = 0; index < form.items.length; index += 1) {
      const item = form.items[index];

      if (!item.productId || !item.binId) {
        setError(
          `Select a product and storage bin for purchase item ${index + 1}.`
        );
        return;
      }

      if (
        !/^\d+$/.test(String(item.quantity)) ||
        !Number.isSafeInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0
      ) {
        setError(
          `Quantity for purchase item ${index + 1} must be a positive whole number.`
        );
        return;
      }

      if (
        !validMoney(item.unitCost) ||
        !validMoney(item.discountAmount) ||
        !validMoney(item.taxAmount)
      ) {
        setError(
          `Enter valid monetary amounts with up to two decimal places for purchase item ${index + 1}.`
        );
        return;
      }

      if (
        Number(item.discountAmount) >
        Number(item.quantity) * Number(item.unitCost) +
          Number(item.taxAmount)
      ) {
        setError(
          `The discount for purchase item ${index + 1} is too high.`
        );
        return;
      }
    }

    if (status === "CONFIRMED") {
      const confirmed = window.confirm(
        "Confirm this purchase? Warehouse and bin stock will increase immediately."
      );

      if (!confirmed) return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          status,
          items: form.items.map((item) => ({
            ...item,
            quantity: Number(item.quantity),
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to save purchase."
        );
      }

      setMessage(
        result.message || "Purchase saved successfully."
      );

      setShowForm(false);
      resetForm();

      await load();
    } catch (err) {
      setError(err.message || "Unable to save purchase.");
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     PURCHASE DETAILS
  ======================================================= */

  const openDetails = async (purchase) => {
    setError("");

    setDetail({
      loading: true,
      purchase,
    });

    try {
      const response = await fetch(
        `/api/purchases/${purchase.id}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load purchase."
        );
      }

      setDetail({
        ...result,
        loading: false,
      });
    } catch (err) {
      setDetail(null);
      setError(err.message || "Unable to load purchase details.");
    }
  };

  /* =======================================================
     CANCEL PURCHASE
  ======================================================= */

  const cancelPurchase = async (purchase) => {
    const confirmed = window.confirm(
      `Cancel purchase ${purchase.invoice_number}? This will reverse its received stock.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/purchases/${purchase.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "CANCEL",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to cancel purchase."
        );
      }

      setMessage(
        result.message || "Purchase cancelled successfully."
      );

      await load();
      setDetail(null);
    } catch (err) {
      setError(err.message || "Unable to cancel purchase.");
    }
  };

  /* =======================================================
     PAYMENT
  ======================================================= */

  const openPayment = (purchase) => {
    setError("");
    setMessage("");

    setPaymentPurchase(purchase);

    setPayment({
      ...emptyPayment,
      paymentDate: today(),
    });
  };

  const savePayment = async () => {
    if (!paymentPurchase) return;

    if (!payment.paymentDate) {
      setError("Please select a payment date.");
      return;
    }

    if (
      !payment.amount ||
      !validMoney(payment.amount) ||
      Number(payment.amount) <= 0
    ) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (
      Number(payment.amount) >
      Number(paymentPurchase.balance_due || 0) + 0.000001
    ) {
      setError("Payment amount cannot exceed the outstanding balance.");
      return;
    }

    setError("");
    setMessage("");
    setPaymentSaving(true);

    try {
      const response = await fetch(
        `/api/purchases/${paymentPurchase.id}/payments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payment),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to record payment."
        );
      }

      setMessage(
        `Payment recorded. Remaining balance: ${money(
          result.balanceDue,
          paymentPurchase.currency
        )}`
      );

      setPaymentPurchase(null);

      await load();
    } catch (err) {
      setError(err.message || "Unable to record payment.");
    } finally {
      setPaymentSaving(false);
    }
  };

  /* =======================================================
     LOADING STATE
  ======================================================= */

  if (loading && data.purchases.length === 0) {
    return <LoadingPage />;
  }

  /* =======================================================
     PAGE UI
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 pb-16 md:px-7 md:py-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* PAGE HEADER */}

        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="px-5 py-6 sm:px-8 sm:py-8">

            <div className="mb-6">
              <Link
                href="/dashboard"
                className="inline-flex rounded-xl border border-blue-400/30 bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-600"
              >
                Back to Dashboard
              </Link>
            </div>

            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                  Inventory / Purchases
                </p>

                <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Purchase Management
                </h1>

                <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
                  Manage supplier invoices, stock receipts, purchase costs
                  and supplier payments from one place.
                </p>
              </div>

              {/* <button
  type="button"
  onClick={() => {
    setError("");
    setMessage("");
    resetForm();
    setShowForm(true);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        purchaseFormRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
  }}
  className="w-full rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-blue-50 sm:w-auto"
>
  New Purchase
</button> */}
            </div>
          </div>

          <div className="border-t border-white/10 bg-white/5 px-5 py-3 sm:px-8">
            <p className="text-xs text-slate-300">
              Purchase invoices, received stock and supplier payments are
              maintained in one record.
            </p>
          </div>
        </section>

        {/* ALERTS */}

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4"
          >
            <div>
              <p className="text-sm font-bold text-red-800">
                Unable to complete request
              </p>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4"
          >
            <div>
              <p className="text-sm font-bold text-emerald-900">
                Operation completed successfully
              </p>
              <p className="mt-1 text-sm text-emerald-800">
                {message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Total Purchases"
            value={Number(data.summary.total_purchases || 0).toLocaleString("en-US")}
            description="All purchase invoices"
          />

          <SummaryCard
            label="Confirmed Value"
            value={money(data.summary.confirmed_total, "USD")}
            description="Total confirmed purchases"
          />

          <SummaryCard
            label="Outstanding Balance"
            value={money(data.summary.outstanding_total, "USD")}
            description="Amount payable to suppliers"
            valueClass="text-amber-600"
          />

          <SummaryCard
            label="Unpaid Invoices"
            value={Number(data.summary.unpaid_count || 0).toLocaleString("en-US")}
            description="Invoices requiring payment"
            valueClass="text-rose-600"
          />
        </section>

        {/* CREATE PURCHASE FORM */}

        {showForm && (
  <section
    ref={purchaseFormRef}
    className="relative scroll-mt-6 overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm"
  >

            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-white px-5 py-5 sm:flex-row sm:items-center sm:px-7">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create Purchase Invoice
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Enter supplier details and add the products received.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className={buttonSecondary}
              >
                Close Form
              </button>
            </div>

            <div className="space-y-7 p-5 sm:p-7">

              {/* INVOICE INFORMATION */}

              <section>
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Invoice Information
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Supplier, invoice reference and warehouse details.
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                  <Field label="Purchase Invoice Number">
                    <input
                      className={inputClass}
                      value={form.invoiceNumber}
                      onChange={(event) =>
                        updateForm("invoiceNumber", event.target.value)
                      }
                      placeholder="Purchase invoice number"
                    />
                  </Field>

                  <SearchableDropdown
                    label="Supplier"
                    value={form.vendorId}
                    options={data.vendors}
                    placeholder="Search or select supplier"
                    searchPlaceholder="Search supplier name or code..."
                    getValue={(vendor) => vendor.id}
                    getLabel={(vendor) =>
                      `${vendor.company_name || "Unnamed supplier"}${
                        vendor.vendor_code
                          ? ` (${vendor.vendor_code})`
                          : ""
                      }`
                    }
                    getSearchText={(vendor) =>
                      [
                        vendor.company_name,
                        vendor.vendor_code,
                        vendor.contact_person,
                        vendor.email,
                      ]
                        .filter(Boolean)
                        .join(" ")
                    }
                    onChange={(value) => updateForm("vendorId", value)}
                  />

                  <Field label="Supplier Invoice Number">
                    <input
                      className={inputClass}
                      value={form.supplierInvoiceNumber}
                      onChange={(event) =>
                        updateForm(
                          "supplierInvoiceNumber",
                          event.target.value
                        )
                      }
                      placeholder="Supplier invoice reference"
                    />
                  </Field>

                  <SearchableDropdown
                    label="Warehouse"
                    value={form.warehouseId}
                    options={data.warehouses}
                    placeholder="Search or select warehouse"
                    searchPlaceholder="Search warehouse name or code..."
                    getValue={(warehouse) => warehouse.id}
                    getLabel={(warehouse) =>
                      `${warehouse.name || "Unnamed warehouse"}${
                        warehouse.code ? ` (${warehouse.code})` : ""
                      }`
                    }
                    getSearchText={(warehouse) =>
                      [
                        warehouse.name,
                        warehouse.code,
                        warehouse.address,
                      ]
                        .filter(Boolean)
                        .join(" ")
                    }
                    onChange={(value) => {
                      setForm((current) => ({
                        ...current,
                        warehouseId: value,
                        items: current.items.map((item) => ({
                          ...item,
                          binId: "",
                        })),
                      }));
                    }}
                  />

                  <Field label="Purchase Date">
                    <input
                      type="date"
                      className={inputClass}
                      value={form.purchaseDate}
                      onChange={(event) =>
                        updateForm("purchaseDate", event.target.value)
                      }
                    />
                  </Field>

                  <Field label="Due Date">
                    <input
                      type="date"
                      className={inputClass}
                      value={form.dueDate}
                      onChange={(event) =>
                        updateForm("dueDate", event.target.value)
                      }
                    />
                  </Field>

                  <SearchableDropdown
                    label="Currency"
                    value={form.currency}
                    options={currencyOptions}
                    placeholder="Select currency"
                    searchPlaceholder="Search currency..."
                    getValue={(item) => item.id}
                    getLabel={(item) => item.name}
                    onChange={(value) => updateForm("currency", value)}
                  />

                  <Field label="Notes">
                    <input
                      className={inputClass}
                      value={form.notes}
                      onChange={(event) =>
                        updateForm("notes", event.target.value)
                      }
                      placeholder="Optional purchase notes"
                    />
                  </Field>
                </div>
              </section>

              <div className="border-t border-slate-100" />

              {/* PURCHASE PRODUCTS */}

              <section>
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Purchase Products
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Select products and their storage bins. Quantities
                      must be whole numbers.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addItem}
                    className={buttonSecondary}
                  >
                    Add Product
                  </button>
                </div>

                <div className="space-y-4">
                  {form.items.map((item, index) => {
                    const product = data.products.find(
                      (productItem) =>
                        String(productItem.id) === String(item.productId)
                    );

                    const lineSubtotal =
                      Number(item.quantity || 0) *
                      Number(item.unitCost || 0);

                    const lineTotal =
                      lineSubtotal -
                      Number(item.discountAmount || 0) +
                      Number(item.taxAmount || 0);

                    return (
                      <div
                        key={index}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                      >
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                              Purchase Item {index + 1}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              Product and cost information
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            disabled={form.items.length === 1}
                            className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-6">

                          <div className="xl:col-span-2">
                            <SearchableDropdown
                              label="Product"
                              value={item.productId}
                              options={data.products}
                              placeholder="Search or select product"
                              searchPlaceholder="Search SKU, product name or brand..."
                              getValue={(productItem) => productItem.id}
                              getLabel={(productItem) =>
                                `${productItem.sku || "N/A"} — ${
                                  productItem.name || "Unnamed product"
                                }`
                              }
                              getSearchText={(productItem) =>
                                [
                                  productItem.sku,
                                  productItem.name,
                                  productItem.brand,
                                  productItem.category,
                                ]
                                  .filter(Boolean)
                                  .join(" ")
                              }
                              onChange={(value) =>
                                updateItem(index, "productId", value)
                              }
                            />

                            <p className="mt-1.5 text-xs text-slate-400">
                              {data.products.length.toLocaleString("en-US")}{" "}
                              products available. Newest products appear first.
                            </p>
                          </div>

                          <SearchableDropdown
                            label="Storage Bin"
                            value={item.binId}
                            options={selectedWarehouseBins}
                            placeholder={
                              form.warehouseId
                                ? "Search or select bin"
                                : "Select warehouse first"
                            }
                            searchPlaceholder="Search rack, bin code or name..."
                            disabled={!form.warehouseId}
                            getValue={(bin) => bin.id}
                            getLabel={(bin) =>
                              `${bin.rack_code || "Rack"} / ${
                                bin.code || "Bin"
                              }${bin.name ? ` — ${bin.name}` : ""}`
                            }
                            getSearchText={(bin) =>
                              [
                                bin.rack_code,
                                bin.rack_name,
                                bin.code,
                                bin.name,
                              ]
                                .filter(Boolean)
                                .join(" ")
                            }
                            onChange={(value) =>
                              updateItem(index, "binId", value)
                            }
                            emptyMessage="No bins found for this warehouse."
                          />

                          <Field
                            label="Quantity"
                            hint="Whole numbers only"
                          >
                            <input
                              type="number"
                              min="1"
                              step="1"
                              inputMode="numeric"
                              className={inputClass}
                              value={item.quantity}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "quantity",
                                  event.target.value
                                )
                              }
                            />
                          </Field>

                          <Field label="Unit Cost" hint="Two decimal places">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.unitCost}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "unitCost",
                                  event.target.value
                                )
                              }
                            />
                          </Field>

                          <Field label="Discount" hint="Two decimal places">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.discountAmount}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "discountAmount",
                                  event.target.value
                                )
                              }
                            />
                          </Field>

                          <Field label="Tax" hint="Two decimal places">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className={inputClass}
                              value={item.taxAmount}
                              onChange={(event) =>
                                updateItem(
                                  index,
                                  "taxAmount",
                                  event.target.value
                                )
                              }
                            />
                          </Field>

                          <div className="sm:col-span-2 xl:col-span-6">
                            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  Selected Product
                                </p>

                                <p className="mt-1 break-words text-sm font-bold text-slate-900">
                                  {product
                                    ? `${product.sku || "N/A"} — ${
                                        product.name || "Unnamed product"
                                      }`
                                    : "No product selected"}
                                </p>
                              </div>

                              <div className="sm:text-right">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  Line Total
                                </p>

                                <p className="mt-1 text-xl font-bold text-slate-900">
                                  {money(lineTotal, form.currency)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* INVOICE SUMMARY */}

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="mb-4 text-sm font-bold text-slate-900">
                    Invoice Summary
                  </h3>

                  <div className="flex justify-between py-2 text-sm text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-800">
                      {money(totals.subtotal, form.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between py-2 text-sm text-slate-600">
                    <span>Discount</span>
                    <span className="font-semibold text-slate-800">
                      {money(totals.discount, form.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between py-2 text-sm text-slate-600">
                    <span>Tax</span>
                    <span className="font-semibold text-slate-800">
                      {money(totals.tax, form.currency)}
                    </span>
                  </div>

                  <div className="mt-3 flex justify-between border-t border-slate-200 pt-4">
                    <span className="text-sm font-bold text-slate-900">
                      Grand Total
                    </span>

                    <span className="text-xl font-bold text-slate-900">
                      {money(totals.grandTotal, form.currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* FORM ACTIONS */}

              <div className="flex flex-col-reverse justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <p className="max-w-lg text-xs leading-5 text-slate-500">
                  Verify the supplier, warehouse, products, bins and
                  quantities before saving this purchase invoice.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    disabled={saving}
                    className={buttonSecondary}
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    onClick={() => savePurchase("DRAFT")}
                    disabled={saving}
                    className={buttonSecondary}
                  >
                    {saving ? "Saving..." : "Save as Draft"}
                  </button>

                  <button
                    type="button"
                    onClick={() => savePurchase("CONFIRMED")}
                    disabled={saving}
                    className={buttonPrimary}
                  >
                    {saving
                      ? "Processing..."
                      : "Confirm and Receive Stock"}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PURCHASE INVOICES */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Purchase Invoices
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Review invoices, supplier balances and stock receipts.
              </p>
            </div>

            <div className="w-full sm:max-w-sm">
              <label className={labelClass}>Search Purchases</label>

              <input
                className={inputClass}
                placeholder="Invoice, supplier, warehouse or status..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {loading && data.purchases.length > 0 && (
            <div className="border-b border-slate-100 bg-slate-50 px-5 py-2.5">
              <p className="text-xs font-medium text-slate-500">
                Refreshing purchase records...
              </p>
            </div>
          )}

          {/* MOBILE PURCHASE CARDS */}

          <div className="space-y-3 p-4 lg:hidden">
            {filteredPurchases.length === 0 ? (
              <EmptyState
                title="No purchase invoices found"
                description="Try another search or create a new purchase invoice."
              />
            ) : (
              filteredPurchases.map((purchase) => (
                <article
                  key={purchase.id}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openDetails(purchase)}
                        className="break-words text-left font-bold text-slate-900 hover:text-blue-700"
                      >
                        {purchase.invoice_number}
                      </button>

                      {purchase.supplier_invoice_number && (
                        <p className="mt-1 break-words text-xs text-slate-400">
                          Supplier ref: {purchase.supplier_invoice_number}
                        </p>
                      )}
                    </div>

                    <Status value={purchase.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-400">Supplier</p>
                      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                        {purchase.vendor_name || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Date</p>
                      <p className="mt-1 text-sm text-slate-700">
                        {formatDate(purchase.purchase_date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Warehouse</p>
                      <p className="mt-1 break-words text-sm text-slate-700">
                        {purchase.warehouse_name || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Payment Status</p>
                      <div className="mt-1">
                        <Status value={purchase.payment_status} />
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Total</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {money(purchase.grand_total, purchase.currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Balance Due</p>
                      <p className="mt-1 text-sm font-bold text-amber-700">
                        {money(purchase.balance_due, purchase.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openDetails(purchase)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      View Details
                    </button>

                    {purchase.status === "CONFIRMED" &&
                      Number(purchase.balance_due) > 0 && (
                        <button
                          type="button"
                          onClick={() => openPayment(purchase)}
                          className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
                        >
                          Record Payment
                        </button>
                      )}

                    {purchase.status === "CONFIRMED" &&
                      Number(purchase.amount_paid) === 0 && (
                        <button
                          type="button"
                          onClick={() => cancelPurchase(purchase)}
                          className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          Cancel Purchase
                        </button>
                      )}
                  </div>
                </article>
              ))
            )}
          </div>

          {/* DESKTOP PURCHASE TABLE */}

          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Invoice</th>
                  <th className="px-5 py-4">Supplier</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Warehouse</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Balance</th>
                  <th className="px-5 py-4">Purchase Status</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <EmptyState
                        title="No purchase invoices found"
                        description="Try another search or create a new purchase invoice."
                      />
                    </td>
                  </tr>
                ) : (
                  filteredPurchases.map((purchase) => (
                    <tr
                      key={purchase.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => openDetails(purchase)}
                          className="font-bold text-slate-900 hover:text-blue-700 hover:underline"
                        >
                          {purchase.invoice_number}
                        </button>

                        {purchase.supplier_invoice_number && (
                          <p className="mt-1 text-xs text-slate-400">
                            Supplier ref: {purchase.supplier_invoice_number}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-700">
                        {purchase.vendor_name || "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(purchase.purchase_date)}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {purchase.warehouse_name || "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-800">
                        {money(purchase.grand_total, purchase.currency)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-bold text-amber-700">
                        {money(purchase.balance_due, purchase.currency)}
                      </td>

                      <td className="px-5 py-4">
                        <Status value={purchase.status} />
                      </td>

                      <td className="px-5 py-4">
                        <Status value={purchase.payment_status} />
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDetails(purchase)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            View
                          </button>

                          {purchase.status === "CONFIRMED" &&
                            Number(purchase.balance_due) > 0 && (
                              <button
                                type="button"
                                onClick={() => openPayment(purchase)}
                                className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
                              >
                                Payment
                              </button>
                            )}

                          {purchase.status === "CONFIRMED" &&
                            Number(purchase.amount_paid) === 0 && (
                              <button
                                type="button"
                                onClick={() => cancelPurchase(purchase)}
                                className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                              >
                                Cancel
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center">
            <span>
              Showing {filteredPurchases.length} of {data.purchases.length}{" "}
              purchase invoice(s)
            </span>

            <span>Newest purchases displayed first</span>
          </div>
        </section>
      </div>

      {/* ===================================================
          PAYMENT MODAL
      =================================================== */}

      {paymentPurchase && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !paymentSaving) {
              setPaymentPurchase(null);
            }
          }}
        >
          <div className="my-6 w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

            <div className="border-b border-slate-100 bg-white p-5">
              <h3 className="text-lg font-bold text-slate-900">
                Record Supplier Payment
              </h3>

              <p className="mt-1 break-words text-sm text-slate-500">
                {paymentPurchase.invoice_number} ·{" "}
                {paymentPurchase.vendor_name}
              </p>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-700">
                  Outstanding Balance
                </p>

                <p className="mt-1 text-xl font-bold text-amber-800">
                  {money(
                    paymentPurchase.balance_due,
                    paymentPurchase.currency
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <Field label="Payment Date">
                <input
                  type="date"
                  className={inputClass}
                  value={payment.paymentDate}
                  onChange={(event) =>
                    setPayment((current) => ({
                      ...current,
                      paymentDate: event.target.value,
                    }))
                  }
                />
              </Field>

              <Field label="Payment Amount" hint="Maximum two decimal places">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  className={inputClass}
                  value={payment.amount}
                  onChange={(event) =>
                    setPayment((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  placeholder="Enter payment amount"
                />
              </Field>

              <SearchableDropdown
                label="Payment Method"
                value={payment.paymentMethod}
                options={paymentMethodOptions}
                placeholder="Select payment method"
                searchPlaceholder="Search payment method..."
                getValue={(item) => item.id}
                getLabel={(item) => item.name}
                onChange={(value) =>
                  setPayment((current) => ({
                    ...current,
                    paymentMethod: value,
                  }))
                }
              />

              <Field label="Reference">
                <input
                  className={inputClass}
                  value={payment.reference}
                  onChange={(event) =>
                    setPayment((current) => ({
                      ...current,
                      reference: event.target.value,
                    }))
                  }
                  placeholder="Transaction or cheque reference"
                />
              </Field>

              <Field label="Notes">
                <textarea
                  className={`${inputClass} resize-y`}
                  rows={3}
                  value={payment.notes}
                  onChange={(event) =>
                    setPayment((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  placeholder="Optional payment notes"
                />
              </Field>
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 p-5 sm:flex-row">
              <button
                type="button"
                onClick={() => setPaymentPurchase(null)}
                disabled={paymentSaving}
                className={buttonSecondary}
              >
                Close
              </button>

              <button
                type="button"
                onClick={savePayment}
                disabled={paymentSaving}
                className={buttonPrimary}
              >
                {paymentSaving ? "Saving..." : "Save Payment"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          PURCHASE DETAIL MODAL
      =================================================== */}

      {detail && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDetail(null);
            }
          }}
        >
          <div className="mx-auto my-6 max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

            {detail.loading ? (
              <div className="p-16 text-center">
                <p className="text-sm font-semibold text-slate-600">
                  Loading purchase details...
                </p>
              </div>
            ) : (
              <>
                {/* DETAIL HEADER */}

                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-white p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Purchase Invoice
                    </p>

                    <h3 className="mt-1 break-words text-xl font-bold text-slate-900">
                      {detail.purchase?.invoice_number || "Purchase"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {detail.purchase?.vendor_name || "—"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetail(null)}
                    className={buttonSecondary}
                  >
                    Close
                  </button>
                </div>

                {/* PURCHASE INFORMATION */}

                <div className="grid gap-5 border-b border-slate-100 p-5 sm:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Purchase Status
                    </p>
                    <div className="mt-2">
                      <Status value={detail.purchase?.status} />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Payment Status
                    </p>
                    <div className="mt-2">
                      <Status value={detail.purchase?.payment_status} />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Warehouse
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      {detail.purchase?.warehouse_name || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Purchase Date
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      {formatDate(detail.purchase?.purchase_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Supplier Invoice
                    </p>
                    <p className="mt-2 break-words text-sm font-bold text-slate-800">
                      {detail.purchase?.supplier_invoice_number || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Due Date
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      {formatDate(detail.purchase?.due_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-400">
                      Currency
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      {detail.purchase?.currency || "USD"}
                    </p>
                  </div>
                </div>

                {/* PURCHASE ITEMS */}

                <div className="p-5">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">
                      Purchased Products
                    </h4>

                    <p className="mt-1 text-xs text-slate-500">
                      Products, quantities and storage locations recorded
                      on this invoice.
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="p-3">Product</th>
                          <th className="p-3">Bin</th>
                          <th className="p-3 text-right">Quantity</th>
                          <th className="p-3 text-right">Unit Cost</th>
                          <th className="p-3 text-right">Line Total</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {(detail.items || []).map((item) => (
                          <tr key={item.id}>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">
                                {item.product_name || "Unknown product"}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {item.sku || "N/A"}
                              </p>
                            </td>

                            <td className="p-3 text-slate-600">
                              {item.rack_code || "—"} /{" "}
                              {item.bin_code || "—"}
                            </td>

                            <td className="p-3 text-right font-semibold text-slate-800">
                              {Number(item.quantity || 0).toLocaleString("en-US")}
                            </td>

                            <td className="whitespace-nowrap p-3 text-right text-slate-700">
                              {money(
                                item.unit_cost,
                                detail.purchase?.currency
                              )}
                            </td>

                            <td className="whitespace-nowrap p-3 text-right font-bold text-slate-900">
                              {money(
                                item.line_total,
                                detail.purchase?.currency
                              )}
                            </td>
                          </tr>
                        ))}

                        {(!detail.items || detail.items.length === 0) && (
                          <tr>
                            <td
                              colSpan={5}
                              className="p-8 text-center text-sm text-slate-500"
                            >
                              No purchase items found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PAYMENT HISTORY AND TOTALS */}

                <div className="grid gap-6 border-t border-slate-100 p-5 lg:grid-cols-2">

                  {/* PAYMENT HISTORY */}

                  <div>
                    <h4 className="mb-4 text-sm font-bold text-slate-900">
                      Payment History
                    </h4>

                    {!detail.payments || detail.payments.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
                        <p className="text-sm font-semibold text-slate-600">
                          No payments recorded
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Supplier payments will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {detail.payments.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <div className="flex flex-wrap justify-between gap-3">
                              <span className="text-sm font-bold text-slate-900">
                                {money(
                                  item.amount,
                                  detail.purchase?.currency
                                )}
                              </span>

                              <span className="text-xs text-slate-500">
                                {formatDate(item.payment_date)}
                              </span>
                            </div>

                            <p className="mt-2 text-xs text-slate-500">
                              {item.payment_method || "—"}
                              {item.reference
                                ? ` · ${item.reference}`
                                : ""}
                            </p>

                            {item.notes && (
                              <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-500">
                                {item.notes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* FINANCIAL SUMMARY */}

                  <div className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <h4 className="mb-4 text-sm font-bold text-slate-900">
                      Financial Summary
                    </h4>

                    <div className="flex justify-between py-2 text-sm">
                      <span className="text-slate-500">Subtotal</span>
                      <span className="font-semibold text-slate-800">
                        {money(
                          detail.purchase?.subtotal,
                          detail.purchase?.currency
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between py-2 text-sm">
                      <span className="text-slate-500">Discount</span>
                      <span className="font-semibold text-slate-800">
                        {money(
                          detail.purchase?.discount_total,
                          detail.purchase?.currency
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between py-2 text-sm">
                      <span className="text-slate-500">Tax</span>
                      <span className="font-semibold text-slate-800">
                        {money(
                          detail.purchase?.tax_total,
                          detail.purchase?.currency
                        )}
                      </span>
                    </div>

                    <div className="mt-2 flex justify-between border-t border-slate-200 pt-4 text-sm font-bold">
                      <span className="text-slate-800">Grand Total</span>
                      <span className="text-slate-900">
                        {money(
                          detail.purchase?.grand_total,
                          detail.purchase?.currency
                        )}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-between text-sm">
                      <span className="text-slate-500">Amount Paid</span>
                      <span className="font-semibold text-emerald-700">
                        {money(
                          detail.purchase?.amount_paid,
                          detail.purchase?.currency
                        )}
                      </span>
                    </div>

                    <div className="mt-2 flex justify-between text-sm font-bold">
                      <span className="text-amber-700">Balance Due</span>
                      <span className="text-amber-700">
                        {money(
                          detail.purchase?.balance_due,
                          detail.purchase?.currency
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}