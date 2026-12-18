
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const initialForm = {
  productId: "",
  warehouseId: "",
  binId: "",
  quantityChange: "",
  reason: "",
  reference: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Select an option",
  disabled = false,
  loading = false,
  emptyMessage = "No matching results found.",
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((option) => {
      const searchableText = [
        option.label,
        option.searchText,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [options, search]);

  const closeDropdown = useCallback(() => {
    setOpen(false);
    setSearch("");
  }, []);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        closeDropdown();
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        closeDropdown();
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    searchRef.current?.focus();

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, closeDropdown]);

  function selectOption(option) {
    onChange(String(option.value));
    closeDropdown();
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((previous) => !previous);
          setSearch("");
        }}
        aria-expanded={open}
        className={`${inputClass} flex items-center justify-between gap-3 text-left`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {selectedOption?.label || placeholder}
        </span>

        <span className="shrink-0 text-xs font-semibold text-slate-600">
          Search
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-[100] mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center gap-2 border-b border-slate-100 bg-white p-3">
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                }
              }}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-300 focus:ring-0"
            />

            <button
              type="button"
              onClick={closeDropdown}
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Close
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto bg-white p-2">
            {loading ? (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                Loading options...
              </p>
            ) : filteredOptions.length > 0 ? (
              <div className="space-y-1">
                {filteredOptions.map((option) => {
                  const selected =
                    String(option.value) === String(value);

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => selectOption(option)}
                      className={`w-full rounded-lg px-3 py-3 text-left text-sm transition ${
                        selected
                          ? "bg-white font-semibold text-slate-800"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="block break-words">
                        {option.label}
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
              {filteredOptions.length.toLocaleString("en-US")} matching
              {filteredOptions.length === 1 ? " option" : " options"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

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

function StatCard({ title, value, description, variant = "blue" }) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{title}</p>

      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <div className="mt-3">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[variant]}`}
        >
          {description}
        </span>
      </div>
    </div>
  );
}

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

function LoadingPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200" />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-28 rounded-2xl bg-slate-200" />
          <div className="h-28 rounded-2xl bg-slate-200" />
          <div className="h-28 rounded-2xl bg-slate-200" />
        </div>

        <div className="h-96 rounded-2xl bg-slate-200" />
      </div>
    </main>
  );
}

function AccessDenied() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-sm font-bold text-red-600">
          403
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Access denied
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          You do not have permission to view inventory adjustments.
          Please contact your administrator if you need access.
        </p>

        <Link
          href="/dashboard/inventory"
          className="mt-6 inline-flex rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Back to inventory
        </Link>
      </div>
    </main>
  );
}

function AdjustmentAmount({ value }) {
  const change = Number(value || 0);

  const styles =
    change > 0
      ? "bg-emerald-100 text-emerald-800"
      : change < 0
        ? "bg-rose-100 text-rose-800"
        : "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${styles}`}
    >
      {change > 0 ? "+" : ""}
      {change.toLocaleString("en-US")}
    </span>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function StockAdjustmentsPage() {
  const [form, setForm] = useState(initialForm);

  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [bins, setBins] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [permissions, setPermissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [binsLoading, setBinsLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const canView = permissions.some(
    (p) => p.module_key === "inventory" && p.action === "view"
  );

  const canAdjust = permissions.some(
    (p) => p.module_key === "inventory" && p.action === "update"
  );

  /* =======================================================
     SELECTED VALUES
  ======================================================= */

  const selectedProduct = useMemo(
    () =>
      products.find(
        (item) => String(item.id) === String(form.productId)
      ),
    [products, form.productId]
  );

  const selectedWarehouse = useMemo(
    () =>
      warehouses.find(
        (item) => String(item.id) === String(form.warehouseId)
      ),
    [warehouses, form.warehouseId]
  );

  const selectedBin = useMemo(
    () =>
      bins.find(
        (item) => String(item.id) === String(form.binId)
      ),
    [bins, form.binId]
  );

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.is_active),
    [warehouses]
  );

  /* =======================================================
     SEARCHABLE DROPDOWN OPTIONS
  ======================================================= */

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: String(product.id),
        label: `${product.sku || "N/A"} — ${product.name || "Unnamed product"}`,
        searchText: [
          product.sku,
          product.name,
          product.brand,
          product.category,
        ]
          .filter(Boolean)
          .join(" "),
      })),
    [products]
  );

  const warehouseOptions = useMemo(
    () =>
      activeWarehouses.map((warehouse) => ({
        value: String(warehouse.id),
        label: `${warehouse.name}${warehouse.code ? ` (${warehouse.code})` : ""}`,
        searchText: [
          warehouse.name,
          warehouse.code,
          warehouse.address,
        ]
          .filter(Boolean)
          .join(" "),
      })),
    [activeWarehouses]
  );

  const binOptions = useMemo(
    () =>
      bins.map((bin) => ({
        value: String(bin.id),
        label: bin.label,
        searchText: bin.searchText || bin.label,
      })),
    [bins]
  );

  /* =======================================================
     HISTORY SUMMARY
  ======================================================= */

  const totalAdjustments = adjustments.length;

  const totalAdded = adjustments.reduce(
    (total, item) =>
      total + Math.max(0, Number(item.quantity_change || 0)),
    0
  );

  const totalRemoved = adjustments.reduce(
    (total, item) =>
      total + Math.abs(Math.min(0, Number(item.quantity_change || 0))),
    0
  );

  /* =======================================================
     LOAD ADJUSTMENT HISTORY
  ======================================================= */

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const response = await fetch("/api/inventory/adjustments", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load adjustment history."
        );
      }

      setAdjustments(data.adjustments || []);
    } catch (err) {
      setError(err.message || "Unable to load adjustment history.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  /* =======================================================
     INITIALIZE PERMISSIONS, PRODUCTS AND WAREHOUSES
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        setError("");

        const [
          permissionResponse,
          productResponse,
          warehouseResponse,
        ] = await Promise.all([
          fetch("/api/permissions/current", {
            cache: "no-store",
          }),

          fetch("/api/inventory?status=ACTIVE&limit=all", {
            cache: "no-store",
          }),

          fetch("/api/warehouses", {
            cache: "no-store",
          }),
        ]);

        const [
          permissionData,
          productData,
          warehouseData,
        ] = await Promise.all([
          permissionResponse.json(),
          productResponse.json(),
          warehouseResponse.json(),
        ]);

        if (!permissionResponse.ok || !permissionData.success) {
          throw new Error("Unable to verify permissions.");
        }

        if (!productResponse.ok || !productData.success) {
          throw new Error(
            productData.message || "Unable to load products."
          );
        }

        if (!warehouseResponse.ok || warehouseData.success === false) {
          throw new Error(
            warehouseData.message || "Unable to load warehouses."
          );
        }

        if (cancelled) return;

        setPermissions(permissionData.permissions || []);
        setProducts(productData.products || []);

        setWarehouses(
          warehouseData.warehouses ||
            warehouseData.data?.warehouses ||
            (Array.isArray(warehouseData) ? warehouseData : [])
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to initialize stock adjustments."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =======================================================
     LOAD BINS WHEN WAREHOUSE CHANGES
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      if (!form.warehouseId) {
        setBins([]);
        setBinsLoading(false);
        return;
      }

      setBinsLoading(true);

      try {
        const response = await fetch(
          `/api/warehouse-locations?warehouseId=${encodeURIComponent(
            form.warehouseId
          )}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || data.success === false) {
          throw new Error(
            data.message || "Unable to load warehouse bins."
          );
        }

        const list = (data.racks || [])
          .filter((rack) => rack.is_active)
          .flatMap((rack) =>
            (rack.bins || [])
              .filter((bin) => bin.is_active)
              .map((bin) => ({
                id: bin.id,
                label: `${rack.code} / ${bin.code}`,
                searchText: [
                  rack.code,
                  rack.name,
                  bin.code,
                  bin.name,
                ]
                  .filter(Boolean)
                  .join(" "),
              }))
          );

        if (!cancelled) {
          setBins(list);
        }
      } catch (err) {
        if (!cancelled) {
          setBins([]);
          setError(
            err.message || "Unable to load warehouse bins."
          );
        }
      } finally {
        if (!cancelled) {
          setBinsLoading(false);
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.warehouseId]);

  /* =======================================================
     LOAD HISTORY AFTER PERMISSION CHECK
  ======================================================= */

  useEffect(() => {
    if (!canView) return;

    let cancelled = false;

    const timer = setTimeout(() => {
      if (!cancelled) {
        loadHistory();
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [canView, loadHistory]);

  /* =======================================================
     FORM HANDLERS
  ======================================================= */

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "warehouseId" ? { binId: "" } : {}),
    }));

    if (name === "warehouseId") {
      setBins([]);
    }

    setError("");
    setMessage("");
  }

  function updateDropdownField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "warehouseId" ? { binId: "" } : {}),
    }));

    if (name === "warehouseId") {
      setBins([]);
    }

    setError("");
    setMessage("");
  }

  function resetForm() {
    setForm(initialForm);
    setBins([]);
    setError("");
    setMessage("");
  }

  /* =======================================================
     SUBMIT STOCK ADJUSTMENT
  ======================================================= */

  async function submitAdjustment(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!canAdjust) {
      setError("You do not have permission to adjust inventory.");
      return;
    }

    if (!form.productId) {
      setError("Please select a product.");
      return;
    }

    if (!form.warehouseId) {
      setError("Please select a warehouse.");
      return;
    }

    if (
      !form.binId ||
      !bins.some((bin) => String(bin.id) === String(form.binId))
    ) {
      setError(
        "Select an active rack and bin before adjusting stock."
      );
      return;
    }

    if (
      form.quantityChange === "" ||
      !Number.isFinite(Number(form.quantityChange)) ||
      Number(form.quantityChange) === 0 ||
      !Number.isInteger(Number(form.quantityChange))
    ) {
      setError(
        "Enter a valid non-zero whole-number quantity change."
      );
      return;
    }

    if (!form.reason.trim()) {
      setError("Please provide a reason for this adjustment.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/inventory/adjustments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Stock adjustment failed.");
      }

      const adjustment = data.adjustment;

      setMessage(
        `Adjustment saved successfully. Stock changed from ${adjustment.quantityBefore} to ${adjustment.quantityAfter}.`
      );

      setForm(initialForm);
      setBins([]);

      await loadHistory();
    } catch (err) {
      setError(err.message || "Unable to save adjustment.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     PAGE STATES
  ======================================================= */

  if (loading) {
    return <LoadingPage />;
  }

  if (!canView) {
    return <AccessDenied />;
  }

  /* =======================================================
     PAGE UI
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 md:px-7 md:py-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}

        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="px-5 py-6 sm:px-8 sm:py-8">

            {/* BACK BUTTON INSIDE DARK HEADER - TOP LEFT */}

            <div className="mb-6">
              <Link
                href="/dashboard/inventory"
                className="inline-flex items-center justify-center rounded-xl border border-blue-400/30 bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-600"
              >
                Back to inventory
              </Link>
            </div>

            {/* HEADER CONTENT */}

            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                Inventory management
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Stock adjustments
              </h1>

              <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
                Manage stock corrections across warehouses, racks and bins
                with a complete adjustment record.
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 bg-white/5 px-5 py-3 sm:px-8">
            <p className="text-xs text-slate-300">
              All stock changes are recorded with a reason, user and
              timestamp.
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
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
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
                Adjustment completed successfully
              </p>

              <p className="mt-1 text-sm text-emerald-800">
                {message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* HISTORY SUMMARY */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Recorded adjustments"
            value={totalAdjustments.toLocaleString("en-US")}
            description="Latest loaded records"
            variant="blue"
          />

          <StatCard
            title="Units added"
            value={totalAdded.toLocaleString("en-US")}
            description="Positive stock changes"
            variant="green"
          />

          <StatCard
            title="Units removed"
            value={totalRemoved.toLocaleString("en-US")}
            description="Negative stock changes"
            variant="red"
          />
        </section>

        {/* NEW ADJUSTMENT FORM */}

        <section className="relative rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Create new adjustment
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Select the product and exact bin, then enter the quantity
                  correction.
                </p>
              </div>

              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                Stock correction
              </span>
            </div>
          </div>

          {!canAdjust && (
            <div className="mx-5 mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:mx-7">
              <p className="text-sm font-bold text-amber-900">
                View-only access
              </p>

              <p className="mt-1 text-sm text-amber-800">
                You can view adjustment history, but you do not have
                inventory update permission.
              </p>
            </div>
          )}

          <form
            onSubmit={submitAdjustment}
            className="space-y-7 p-5 sm:p-7"
          >
            {/* PRODUCT AND WAREHOUSE */}

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Product and warehouse
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Identify the product and the warehouse where stock is
                  stored.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="text-sm">
                  <span className={labelClass}>Product *</span>

                  <SearchableDropdown
                    label="Product"
                    value={form.productId}
                    options={productOptions}
                    onChange={(value) =>
                      updateDropdownField("productId", value)
                    }
                    placeholder="Search or select a product"
                    disabled={!canAdjust}
                    emptyMessage="No matching products found."
                  />

                  <span className="mt-1.5 block text-xs text-slate-400">
                    Products available:{" "}
                    {products.length.toLocaleString("en-US")} (Unlimited)
                  </span>
                </div>

                <div className="text-sm">
                  <span className={labelClass}>Warehouse *</span>

                  <SearchableDropdown
                    label="Warehouse"
                    value={form.warehouseId}
                    options={warehouseOptions}
                    onChange={(value) =>
                      updateDropdownField("warehouseId", value)
                    }
                    placeholder="Search or select a warehouse"
                    disabled={!canAdjust}
                    emptyMessage="No matching warehouses found."
                  />

                  <span className="mt-1.5 block text-xs text-slate-400">
                    {activeWarehouses.length} active warehouses available.
                  </span>
                </div>
              </div>

              {selectedProduct && (
                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                    Selected product
                  </p>

                  <p className="mt-1 font-bold text-slate-900">
                    {selectedProduct.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    SKU: {selectedProduct.sku}
                  </p>
                </div>
              )}
            </section>

            <div className="border-t border-slate-100" />

            {/* BIN SELECTION */}

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Stock location
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select the exact active rack and bin where the adjustment
                  should be applied.
                </p>
              </div>

              <div className="text-sm">
                <span className={labelClass}>Rack / Bin *</span>

                <SearchableDropdown
                  label="Rack / Bin"
                  value={form.binId}
                  options={binOptions}
                  onChange={(value) =>
                    updateDropdownField("binId", value)
                  }
                  placeholder={
                    binsLoading
                      ? "Loading warehouse bins..."
                      : !form.warehouseId
                        ? "Select a warehouse first"
                        : bins.length === 0
                          ? "No active bins available"
                          : "Search or select a rack / bin"
                  }
                  disabled={
                    !canAdjust ||
                    !form.warehouseId ||
                    binsLoading ||
                    bins.length === 0
                  }
                  loading={binsLoading}
                  emptyMessage="No matching active rack / bins found."
                />

                <span className="mt-1.5 block text-xs text-slate-400">
                  {binsLoading
                    ? "Retrieving active warehouse bins."
                    : `${bins.length} active bins available in the selected warehouse.`}
                </span>
              </div>

              {selectedWarehouse && selectedBin && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Selected stock location
                  </p>

                  <p className="mt-2 font-bold text-emerald-950">
                    {selectedWarehouse.name}
                  </p>

                  <p className="mt-1 text-sm text-emerald-800">
                    {selectedBin.label}
                  </p>
                </div>
              )}

              {form.warehouseId && !binsLoading && bins.length === 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-900">
                    No active bins found
                  </p>

                  <p className="mt-1 text-sm leading-5 text-amber-800">
                    Create an active rack and bin for this warehouse before
                    submitting a stock adjustment.
                  </p>
                </div>
              )}
            </section>

            <div className="border-t border-slate-100" />

            {/* QUANTITY CHANGE */}

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Quantity correction
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Enter a positive number to add stock or a negative number
                  to remove stock.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="text-sm">
                  <span className={labelClass}>Quantity change *</span>

                  <input
                    name="quantityChange"
                    type="number"
                    step="1"
                    value={form.quantityChange}
                    onChange={updateField}
                    required
                    disabled={!canAdjust}
                    placeholder="Example: 5 or -2"
                    className={inputClass}
                  />

                  <span className="mt-1.5 block text-xs text-slate-400">
                    Only non-zero whole numbers are accepted.
                  </span>
                </label>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Adjustment preview
                  </p>

                  {Number(form.quantityChange) > 0 ? (
                    <>
                      <p className="mt-2 text-2xl font-bold text-emerald-700">
                        +{Number(form.quantityChange).toLocaleString("en-US")}
                      </p>

                      <p className="mt-1 text-xs text-emerald-700">
                        This adjustment will increase stock.
                      </p>
                    </>
                  ) : Number(form.quantityChange) < 0 ? (
                    <>
                      <p className="mt-2 text-2xl font-bold text-red-700">
                        {Number(form.quantityChange).toLocaleString("en-US")}
                      </p>

                      <p className="mt-1 text-xs text-red-700">
                        This adjustment will decrease stock.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 text-2xl font-bold text-slate-400">
                        0
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Enter a quantity to preview the adjustment.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* REASON AND REFERENCE */}

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Adjustment documentation
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Record why the correction is required for audit purposes.
                </p>
              </div>

              <div className="grid gap-5">
                <label className="text-sm">
                  <span className={labelClass}>Reason *</span>

                  <textarea
                    name="reason"
                    value={form.reason}
                    onChange={updateField}
                    required
                    disabled={!canAdjust}
                    maxLength={2000}
                    rows={4}
                    placeholder="Explain why this stock adjustment is necessary..."
                    className={`${inputClass} resize-y`}
                  />

                  <span className="mt-1.5 block text-right text-xs text-slate-400">
                    {form.reason.length}/2000 characters
                  </span>
                </label>

                <label className="text-sm">
                  <span className={labelClass}>Reference (optional)</span>

                  <input
                    name="reference"
                    value={form.reference}
                    onChange={updateField}
                    disabled={!canAdjust}
                    maxLength={150}
                    placeholder="Stock count / document reference"
                    className={inputClass}
                  />

                  <span className="mt-1.5 block text-xs text-slate-400">
                    Add an audit document number or stock-count reference.
                  </span>
                </label>
              </div>
            </section>

            {/* FORM FOOTER */}

            <div className="flex flex-col-reverse justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
              <p className="max-w-lg text-xs leading-5 text-slate-500">
                Please verify the product, warehouse, bin and quantity.
                Submitted adjustments are recorded in the adjustment history.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving || !canAdjust}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:flex-none"
                >
                  Reset form
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    !canAdjust ||
                    binsLoading ||
                    !form.productId ||
                    !form.warehouseId ||
                    !form.binId ||
                    !form.reason.trim() ||
                    !form.quantityChange ||
                    !Number.isInteger(Number(form.quantityChange)) ||
                    Number(form.quantityChange) === 0
                  }
                  className="flex-1 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 hover:shadow-md disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none sm:flex-none"
                >
                  {saving ? "Saving adjustment..." : "Submit adjustment"}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* ADJUSTMENT HISTORY */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Adjustment history
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Latest 200 recorded stock adjustments.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {totalAdjustments} records
              </span>

              <button
                type="button"
                onClick={loadHistory}
                disabled={historyLoading}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {historyLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          {historyLoading && adjustments.length === 0 ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : adjustments.length > 0 ? (
            <>
              {/* MOBILE HISTORY CARDS */}

              <div className="space-y-3 p-4 lg:hidden">
                {adjustments.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">Product</p>

                        <p className="mt-1 break-words font-bold text-slate-900">
                          {item.product_name || "Unknown product"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          SKU: {item.sku || "N/A"}
                        </p>
                      </div>

                      <AdjustmentAmount value={item.quantity_change} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-400">Date</p>
                        <p className="mt-1 text-sm text-slate-700">
                          {formatDate(item.created_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Warehouse</p>
                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {item.warehouse_name || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Before adjustment
                        </p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {item.quantity_before}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          After adjustment
                        </p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {item.quantity_after}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Adjusted by</p>
                        <p className="mt-1 text-sm text-slate-700">
                          {item.created_by_name || "System"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Reference</p>
                        <p className="mt-1 break-words text-sm text-slate-700">
                          {item.reference || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold text-slate-500">
                        Reason / Notes
                      </p>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-slate-700">
                        {item.notes || "No reason recorded"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {/* DESKTOP HISTORY TABLE */}

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">SKU</th>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Warehouse</th>
                      <th className="px-5 py-4 text-right">Change</th>
                      <th className="px-5 py-4 text-right">Before</th>
                      <th className="px-5 py-4 text-right">After</th>
                      <th className="px-5 py-4">User</th>
                      <th className="px-5 py-4">Reason / Notes</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {adjustments.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {item.sku || "N/A"}
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-800">
                          {item.product_name || "Unknown product"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {item.warehouse_name || "N/A"}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <AdjustmentAmount value={item.quantity_change} />
                        </td>

                        <td className="px-5 py-4 text-right text-slate-600">
                          {item.quantity_before}
                        </td>

                        <td className="px-5 py-4 text-right font-bold text-slate-900">
                          {item.quantity_after}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {item.created_by_name || "System"}
                        </td>

                        <td className="max-w-xs whitespace-normal px-5 py-4">
                          <p className="break-words text-slate-700">
                            {item.notes || "No reason recorded"}
                          </p>

                          {item.reference && (
                            <p className="mt-1 break-words text-xs text-slate-400">
                              Ref: {item.reference}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <EmptyState
              title="No adjustments recorded"
              description="Stock adjustment records will appear here after the first successful adjustment."
            />
          )}

          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
            <p className="text-xs text-slate-500">
              Showing {adjustments.length} loaded adjustment records.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
