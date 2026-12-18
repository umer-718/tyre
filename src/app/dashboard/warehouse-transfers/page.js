"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const emptyForm = {
  productId: "",
  sourceWarehouseId: "",
  destinationWarehouseId: "",
  sourceBinId: "",
  destinationBinId: "",
  quantity: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const containerRef = useRef(null);
  const searchRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((option) => String(option.value) === String(value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((option) =>
      String(option.label).toLowerCase().includes(query)
    );
  }, [options, search]);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
        setSearch("");
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open]);

  function closeDropdown() {
    setOpen(false);
    setSearch("");
  }

  function selectOption(option) {
    onChange({
      target: {
        name,
        value: String(option.value),
      },
    });

    closeDropdown();
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;

          setOpen((current) => !current);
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

        <span className="shrink-0 text-xs text-slate-500">
          {open ? "Close" : "Search"}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-white p-3">
            <div className="flex items-center gap-2">
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();

                    if (filteredOptions.length === 1) {
                      selectOption(filteredOptions[0]);
                    }
                  }
                }}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10"
              />

              <button
                type="button"
                onClick={closeDropdown}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                Close
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              {filteredOptions.length} of {options.length} options
            </p>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected =
                  String(option.value) === String(value);

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => selectOption(option)}
                    className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      isSelected
                        ? "bg-blue-50 font-semibold text-blue-700"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-8 text-center">
                <p className="text-sm font-semibold text-slate-600">
                  No matching options
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Try another search term.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-3 py-2">
            <button
              type="button"
              onClick={closeDropdown}
              className="w-full rounded-lg py-2 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900"
            >
              Close dropdown
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   COMMON COMPONENTS
========================================================= */

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function StatusBadge({ status }) {
  const styles = {
    PENDING: "border-amber-200 bg-amber-50 text-amber-700",
    APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
    REJECTED: "border-red-200 bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${
        styles[status] || "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}

function StatCard({ label, value, description, tone = "blue" }) {
  const tones = {
    blue: "border-blue-100 bg-blue-50",
    amber: "border-amber-100 bg-amber-50",
    emerald: "border-emerald-100 bg-emerald-50",
    red: "border-red-100 bg-red-50",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <p className="text-sm font-semibold text-slate-500">{label}</p>

        <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          {value}
        </p>

        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      <div className={`mt-4 h-1.5 w-full rounded-full ${tones[tone]}`} />
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            {eyebrow}
          </p>
        )}

        <h2 className="mt-1 text-lg font-bold text-slate-900">{title}</h2>

        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>

      {action}
    </div>
  );
}

function Message({ type = "error", children, onClose }) {
  if (!children) return null;

  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <p>{children}</p>

      <button
        type="button"
        onClick={onClose}
        className="text-xs font-bold underline underline-offset-2"
      >
        Dismiss
      </button>
    </div>
  );
}

function FormField({ label, required, children, hint, className = "" }) {
  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}

        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}

      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function TransferLocation({ label, warehouse, bin }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-bold text-slate-800">
        {warehouse || "—"}
      </p>

      {bin && <p className="mt-1 text-xs text-slate-500">{bin}</p>}
    </div>
  );
}

/* =========================================================
   WAREHOUSE TRANSFERS PAGE
========================================================= */

export default function WarehouseTransfersPage() {
  const [permissions, setPermissions] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [transfers, setTransfers] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [sourceBins, setSourceBins] = useState([]);
  const [destinationBins, setDestinationBins] = useState([]);

  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [reviewNotes, setReviewNotes] = useState({});

  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const canView = permissions.some(
    (p) => p.module_key === "warehouses" && p.action === "view"
  );

  const canCreate = permissions.some(
    (p) => p.module_key === "inventory" && p.action === "create"
  );

  const canApprove = permissions.some(
    (p) => p.module_key === "inventory" && p.action === "approve"
  );

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.is_active),
    [warehouses]
  );

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: product.id,
        label: `${product.sku || "No SKU"} — ${product.name}`,
      })),
    [products]
  );

  const warehouseOptions = useMemo(
    () =>
      activeWarehouses.map((warehouse) => ({
        value: warehouse.id,
        label: `${warehouse.name} (${warehouse.code})`,
      })),
    [activeWarehouses]
  );

  const destinationWarehouseOptions = useMemo(
    () =>
      activeWarehouses
        .filter(
          (warehouse) =>
            String(warehouse.id) !== String(form.sourceWarehouseId)
        )
        .map((warehouse) => ({
          value: warehouse.id,
          label: `${warehouse.name} (${warehouse.code})`,
        })),
    [activeWarehouses, form.sourceWarehouseId]
  );

  const sourceBinOptions = useMemo(
    () =>
      sourceBins.map((bin) => ({
        value: bin.id,
        label: bin.label,
      })),
    [sourceBins]
  );

  const destinationBinOptions = useMemo(
    () =>
      destinationBins.map((bin) => ({
        value: bin.id,
        label: bin.label,
      })),
    [destinationBins]
  );

  const selectedProduct = useMemo(
    () =>
      products.find(
        (product) => String(product.id) === String(form.productId)
      ),
    [products, form.productId]
  );

  const pendingCount = transfers.filter(
    (transfer) => transfer.status === "PENDING"
  ).length;

  const approvedCount = transfers.filter(
    (transfer) => transfer.status === "APPROVED"
  ).length;

  const rejectedCount = transfers.filter(
    (transfer) => transfer.status === "REJECTED"
  ).length;

  const loadTransfers = useCallback(async () => {
    const params = new URLSearchParams();

    if (status !== "ALL") params.set("status", status);
    if (search.trim()) params.set("search", search.trim());

    const response = await fetch(
      `/api/warehouse-transfers?${params.toString()}`,
      { cache: "no-store" }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load transfer history.");
    }

    setTransfers(data.transfers || []);
  }, [status, search]);

  // Load permissions and warehouses.
  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const [permissionResponse, warehouseResponse] = await Promise.all([
          fetch("/api/permissions/current", { cache: "no-store" }),
          fetch("/api/warehouses", { cache: "no-store" }),
        ]);

        const [permissionData, warehouseData] = await Promise.all([
          permissionResponse.json(),
          warehouseResponse.json(),
        ]);

        if (!permissionResponse.ok) {
          throw new Error("Unable to load permissions.");
        }

        if (!warehouseResponse.ok || !warehouseData.success) {
          throw new Error(
            warehouseData.message || "Unable to load warehouses."
          );
        }

        if (cancelled) return;

        setPermissions(permissionData.permissions || []);

        setWarehouses(
          (warehouseData.warehouses || []).filter(
            (warehouse) => warehouse.is_active
          )
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to initialize warehouse transfers."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load active products using pagination.
  useEffect(() => {
    if (!canView) return;

    let cancelled = false;

    async function loadProducts() {
      setProductsLoading(true);

      try {
        const allProducts = [];
        let page = 1;
        let totalPages = 1;

        do {
          const params = new URLSearchParams({
            status: "ACTIVE",
            page: String(page),
            limit: "100",
          });

          const response = await fetch(`/api/inventory?${params}`, {
            cache: "no-store",
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load products.");
          }

          allProducts.push(...(data.products || []));
          totalPages = data.pagination?.totalPages || 1;
          page += 1;
        } while (page <= totalPages && !cancelled);

        if (!cancelled) setProducts(allProducts);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [canView]);

  // Load transfer history whenever filters or search change.
  useEffect(() => {
    if (!canView) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        await loadTransfers();
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }, search.trim() ? 350 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [canView, loadTransfers, search]);

  // Load source and destination bins together.
  useEffect(() => {
    let cancelled = false;

    async function loadBins(warehouseId) {
      if (!warehouseId) return [];

      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(warehouseId)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || data.message || "Unable to load warehouse bins."
        );
      }

      return (data.racks || [])
        .filter((rack) => rack.is_active)
        .flatMap((rack) =>
          (rack.bins || [])
            .filter((bin) => bin.is_active)
            .map((bin) => ({
              id: bin.id,
              label: `${rack.code} / ${bin.code}${bin.name ? ` - ${bin.name}` : ""}`,
            }))
        );
    }

    async function loadLocations() {
      const [sourceResult, destinationResult] = await Promise.allSettled([
        loadBins(form.sourceWarehouseId),
        loadBins(form.destinationWarehouseId),
      ]);

      if (cancelled) return;

      if (sourceResult.status === "fulfilled") {
        setSourceBins(sourceResult.value);
      } else {
        setSourceBins([]);
        setError(
          sourceResult.reason?.message || "Unable to load source bins."
        );
      }

      if (destinationResult.status === "fulfilled") {
        setDestinationBins(destinationResult.value);
      } else {
        setDestinationBins([]);
        setError(
          destinationResult.reason?.message ||
            "Unable to load destination bins."
        );
      }
    }

    loadLocations();

    return () => {
      cancelled = true;
    };
  }, [form.sourceWarehouseId, form.destinationWarehouseId]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,

      ...(name === "sourceWarehouseId" ? { sourceBinId: "" } : {}),

      ...(name === "destinationWarehouseId"
        ? { destinationBinId: "" }
        : {}),

      ...(name === "sourceWarehouseId" &&
      String(value) === String(current.destinationWarehouseId)
        ? { destinationWarehouseId: "", destinationBinId: "" }
        : {}),

      ...(name === "destinationWarehouseId" &&
      String(value) === String(current.sourceWarehouseId)
        ? { sourceWarehouseId: "", sourceBinId: "" }
        : {}),
    }));
  }

  async function submitTransfer(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!canCreate) {
      setError("You do not have permission to create transfer requests.");
      return;
    }

    if (!form.productId) {
      setError("Please select a product.");
      return;
    }

    if (
      !Number.isInteger(Number(form.quantity)) ||
      Number(form.quantity) < 1
    ) {
      setError("Enter a valid quantity of at least 1.");
      return;
    }

    if (
      !form.sourceBinId ||
      !sourceBins.some(
        (bin) => String(bin.id) === String(form.sourceBinId)
      ) ||
      !form.destinationBinId ||
      !destinationBins.some(
        (bin) => String(bin.id) === String(form.destinationBinId)
      )
    ) {
      setError("Select valid source and destination rack/bin locations.");
      return;
    }

    if (
      !form.sourceWarehouseId ||
      !form.destinationWarehouseId ||
      String(form.sourceWarehouseId) === String(form.destinationWarehouseId)
    ) {
      setError("Source and destination warehouses must be different.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/warehouse-transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create transfer request.");
      }

      setMessage(data.message || "Transfer request created successfully.");

      setForm(emptyForm);
      setSourceBins([]);
      setDestinationBins([]);

      await loadTransfers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function reviewTransfer(id, action) {
    setError("");
    setMessage("");
    setSaving(true);

    try {
      const response = await fetch(`/api/warehouse-transfers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reviewNotes: reviewNotes[id] || "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to review transfer.");
      }

      setMessage(
        data.message || `Transfer ${action.toLowerCase()}d successfully.`
      );

      setReviewNotes((current) => ({
        ...current,
        [id]: "",
      }));

      await loadTransfers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function refreshTransfers() {
    setError("");

    try {
      await loadTransfers();
      setMessage("Transfer history refreshed.");
    } catch (err) {
      setError(err.message);
    }
  }

  /* =========================================================
     LOADING
  ========================================================= */

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />

          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>

          <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </main>
    );
  }

  /* =========================================================
     ACCESS RESTRICTED
  ========================================================= */

  if (!canView) {
    return (
      <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">
            Access restricted
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to view warehouse transfers.
          </p>

          <Link
            href="/dashboard/warehouses"
            className={`${secondaryButton} mt-6`}
          >
            Back to Warehouses
          </Link>
        </div>
      </main>
    );
  }

  /* =========================================================
     MAIN PAGE
  ========================================================= */

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}

        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="px-5 py-7 sm:px-8 sm:py-9">
            <div className="max-w-2xl">
              <Link
                href="/dashboard/warehouses"
                className="mb-6 inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
              >
                Back to Warehouses
              </Link>

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                Inventory operations
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Warehouse Transfers
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Move stock between warehouses with controlled requests,
                approvals and complete transfer tracking.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 border-t border-white/10 bg-white/5 sm:grid-cols-3">
            <div className="px-5 py-4 sm:px-8">
              <p className="text-xs text-slate-400">
                Available warehouses
              </p>

              <p className="mt-1 text-xl font-bold text-white">
                {activeWarehouses.length}
              </p>
            </div>

            <div className="border-l border-white/10 px-5 py-4 sm:px-8">
              <p className="text-xs text-slate-400">
                Active products
              </p>

              <p className="mt-1 text-xl font-bold text-white">
                {productsLoading ? "..." : products.length}
              </p>
            </div>

            <div className="col-span-2 border-t border-white/10 px-5 py-4 sm:col-span-1 sm:border-l sm:border-t-0 sm:px-8">
              <p className="text-xs text-slate-400">
                Transfer records
              </p>

              <p className="mt-1 text-xl font-bold text-white">
                {transfers.length}
              </p>
            </div>
          </div>
        </section>

        {/* FEEDBACK */}

        <div className="space-y-3">
          <Message type="error" onClose={() => setError("")}>
            {error}
          </Message>

          <Message type="success" onClose={() => setMessage("")}>
            {message}
          </Message>
        </div>

        {/* TRANSFER SUMMARY */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Pending requests"
            value={pendingCount}
            description="Waiting for review"
            tone="amber"
          />

          <StatCard
            label="Approved transfers"
            value={approvedCount}
            description="Approved transfer records"
            tone="emerald"
          />

          <StatCard
            label="Rejected transfers"
            value={rejectedCount}
            description="Rejected transfer records"
            tone="red"
          />
        </section>

        {/* CREATE TRANSFER */}

        {canCreate && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
              <SectionHeading
                eyebrow="Stock movement"
                title="Create transfer request"
                description="Choose the product, quantity and exact warehouse locations."
                action={
                  <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    New request
                  </span>
                }
              />
            </div>

            <form onSubmit={submitTransfer} className="space-y-6 p-5 sm:p-7">

              {/* PRODUCT */}

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Product and quantity
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Select the inventory item you want to transfer.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <FormField label="Select product" required>
                    <SearchableDropdown
                      name="productId"
                      value={form.productId}
                      onChange={updateField}
                      options={productOptions}
                      placeholder={
                        productsLoading
                          ? "Loading products..."
                          : "Choose a product"
                      }
                      searchPlaceholder="Search product name or SKU..."
                      disabled={productsLoading || products.length === 0}
                    />

                    <p className="mt-1.5 text-xs text-slate-400">
                      {productsLoading
                        ? "Loading active products..."
                        : `${products.length} active products available`}
                    </p>
                  </FormField>

                  <FormField label="Transfer quantity" required>
                    <input
                      name="quantity"
                      type="number"
                      min="1"
                      step="1"
                      value={form.quantity}
                      onChange={updateField}
                      required
                      placeholder="Enter quantity"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {selectedProduct && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                        Selected product
                      </p>

                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {selectedProduct.name}
                      </p>
                    </div>

                    <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                      SKU: {selectedProduct.sku || "—"}
                    </span>
                  </div>
                )}
              </div>

              {/* SOURCE AND DESTINATION */}

              <div>
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Transfer route
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Select the source and destination warehouse and their
                    rack/bin locations.
                  </p>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">

                  {/* SOURCE */}

                  <div className="rounded-2xl border border-blue-200 bg-blue-50/30 p-4 sm:p-5">
                    <div className="mb-4">
                      <h4 className="text-sm font-bold text-slate-900">
                        Source location
                      </h4>

                      <p className="text-xs text-slate-500">
                        Stock will be moved from here
                      </p>
                    </div>

                    <div className="space-y-4">
                      <FormField label="Source warehouse" required>
                        <SearchableDropdown
                          name="sourceWarehouseId"
                          value={form.sourceWarehouseId}
                          onChange={updateField}
                          options={warehouseOptions}
                          placeholder="Select source warehouse"
                          searchPlaceholder="Search source warehouse..."
                        />
                      </FormField>

                      <FormField
                        label="Source rack / bin"
                        required
                        hint={
                          form.sourceWarehouseId
                            ? `${sourceBins.length} active locations available`
                            : "Choose a source warehouse first"
                        }
                      >
                        <SearchableDropdown
                          name="sourceBinId"
                          value={form.sourceBinId}
                          onChange={updateField}
                          options={sourceBinOptions}
                          placeholder="Select rack and bin"
                          searchPlaceholder="Search source rack or bin..."
                          disabled={
                            !form.sourceWarehouseId || sourceBins.length === 0
                          }
                        />
                      </FormField>
                    </div>
                  </div>

                  {/* DESTINATION */}

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-4 sm:p-5">
                    <div className="mb-4">
                      <h4 className="text-sm font-bold text-slate-900">
                        Destination location
                      </h4>

                      <p className="text-xs text-slate-500">
                        Stock will be moved to here
                      </p>
                    </div>

                    <div className="space-y-4">
                      <FormField label="Destination warehouse" required>
                        <SearchableDropdown
                          name="destinationWarehouseId"
                          value={form.destinationWarehouseId}
                          onChange={updateField}
                          options={destinationWarehouseOptions}
                          placeholder="Select destination warehouse"
                          searchPlaceholder="Search destination warehouse..."
                        />
                      </FormField>

                      <FormField
                        label="Destination rack / bin"
                        required
                        hint={
                          form.destinationWarehouseId
                            ? `${destinationBins.length} active locations available`
                            : "Choose a destination warehouse first"
                        }
                      >
                        <SearchableDropdown
                          name="destinationBinId"
                          value={form.destinationBinId}
                          onChange={updateField}
                          options={destinationBinOptions}
                          placeholder="Select rack and bin"
                          searchPlaceholder="Search destination rack or bin..."
                          disabled={
                            !form.destinationWarehouseId ||
                            destinationBins.length === 0
                          }
                        />
                      </FormField>
                    </div>
                  </div>
                </div>
              </div>

              {/* ROUTE PREVIEW */}

              {(form.sourceWarehouseId ||
                form.destinationWarehouseId) && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Transfer route preview
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
                    <TransferLocation
                      label="From"
                      warehouse={
                        activeWarehouses.find(
                          (warehouse) =>
                            String(warehouse.id) ===
                            String(form.sourceWarehouseId)
                        )?.name
                      }
                      bin={
                        sourceBins.find(
                          (bin) =>
                            String(bin.id) === String(form.sourceBinId)
                        )?.label
                      }
                    />

                    <TransferLocation
                      label="To"
                      warehouse={
                        activeWarehouses.find(
                          (warehouse) =>
                            String(warehouse.id) ===
                            String(form.destinationWarehouseId)
                        )?.name
                      }
                      bin={
                        destinationBins.find(
                          (bin) =>
                            String(bin.id) ===
                            String(form.destinationBinId)
                        )?.label
                      }
                    />
                  </div>
                </div>
              )}

              {/* NOTES */}

              <FormField
                label="Request notes"
                hint="Maximum 1,000 characters"
              >
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  rows={3}
                  maxLength={1000}
                  placeholder="Explain the reason for this transfer or add special instructions..."
                  className={inputClass}
                />
              </FormField>

              {/* SUBMIT */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <p className="text-xs text-slate-500">
                  Your transfer will be submitted for approval.
                </p>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    products.length === 0 ||
                    activeWarehouses.length < 2
                  }
                  className={primaryButton}
                >
                  {saving
                    ? "Submitting request..."
                    : "Submit transfer request"}
                </button>
              </div>

              {activeWarehouses.length < 2 && (
                <p className="text-sm text-amber-700">
                  At least two active warehouses are required to create a
                  transfer.
                </p>
              )}

              {!productsLoading && products.length === 0 && (
                <p className="text-sm text-amber-700">
                  No active products are available for transfer.
                </p>
              )}
            </form>
          </section>
        )}

        {/* TRANSFER HISTORY */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <SectionHeading
              eyebrow="Movement records"
              title="Transfer history"
              description="Review transfer requests, track their progress and manage approvals."
              action={
                <button
                  type="button"
                  onClick={refreshTransfers}
                  disabled={saving}
                  className={secondaryButton}
                >
                  Refresh history
                </button>
              }
            />
          </div>

          {/* FILTERS */}

          <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-[1fr_220px] sm:p-5">
            <div>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search reference, SKU or product..."
                className={inputClass}
              />
            </div>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={inputClass}
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {/* MOBILE TRANSFER CARDS */}

          <div className="space-y-3 p-4 md:hidden">
            {transfers.map((transfer) => (
              <article
                key={transfer.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Transfer reference
                    </p>

                    <h3 className="mt-1 font-bold text-slate-900">
                      {transfer.transfer_code || "—"}
                    </h3>
                  </div>

                  <StatusBadge status={transfer.status} />
                </div>

                <div className="mt-4">
                  <p className="font-semibold text-slate-900">
                    {transfer.product_name || "—"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    SKU: {transfer.sku || "—"}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <TransferLocation
                    label="Source"
                    warehouse={transfer.source_warehouse}
                  />

                  <TransferLocation
                    label="Destination"
                    warehouse={transfer.destination_warehouse}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-slate-400">Quantity</p>

                    <p className="mt-1 font-bold text-slate-900">
                      {transfer.quantity}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Requested by</p>

                    <p className="mt-1 font-medium text-slate-800">
                      {transfer.requested_by_name || "—"}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-xs text-slate-400">Requested at</p>

                    <p className="mt-1 font-medium text-slate-800">
                      {formatDate(transfer.requested_at)}
                    </p>
                  </div>
                </div>

                {canApprove && transfer.status === "PENDING" ? (
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                    <label className="block text-xs font-semibold text-slate-600">
                      Review notes

                      <textarea
                        rows={2}
                        value={reviewNotes[transfer.id] || ""}
                        onChange={(event) =>
                          setReviewNotes((current) => ({
                            ...current,
                            [transfer.id]: event.target.value,
                          }))
                        }
                        placeholder="Add review comments..."
                        className={`${inputClass} mt-2`}
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          reviewTransfer(transfer.id, "APPROVE")
                        }
                        className="rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Approve
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          reviewTransfer(transfer.id, "REJECT")
                        }
                        className="rounded-xl bg-red-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-xs text-slate-400">Reviewed by</p>

                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {transfer.reviewed_by_name || "—"}
                    </p>

                    {transfer.review_notes && (
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-500">
                        {transfer.review_notes}
                      </p>
                    )}
                  </div>
                )}
              </article>
            ))}

            {transfers.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center">
                <h3 className="font-bold text-slate-800">
                  No transfers found
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Try changing your search or status filter.
                </p>
              </div>
            )}
          </div>

          {/* DESKTOP TABLE */}

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4 font-bold">Reference</th>
                  <th className="px-5 py-4 font-bold">Product</th>
                  <th className="px-5 py-4 font-bold">Source</th>
                  <th className="px-5 py-4 font-bold">Destination</th>
                  <th className="px-5 py-4 font-bold">Quantity</th>
                  <th className="px-5 py-4 font-bold">Requested by</th>
                  <th className="px-5 py-4 font-bold">Status</th>
                  <th className="px-5 py-4 font-bold">Requested at</th>
                  <th className="px-5 py-4 font-bold">Review</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {transfers.map((transfer) => (
                  <tr
                    key={transfer.id}
                    className="align-top transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <span className="font-bold text-slate-900">
                        {transfer.transfer_code || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {transfer.product_name || "—"}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {transfer.sku || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {transfer.source_warehouse || "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {transfer.destination_warehouse || "—"}
                    </td>

                    <td className="px-5 py-4 font-bold tabular-nums text-slate-900">
                      {transfer.quantity}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {transfer.requested_by_name || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={transfer.status} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                      {formatDate(transfer.requested_at)}
                    </td>

                    <td className="px-5 py-4">
                      {canApprove && transfer.status === "PENDING" ? (
                        <div className="min-w-52 space-y-2">
                          <textarea
                            rows={2}
                            value={reviewNotes[transfer.id] || ""}
                            onChange={(event) =>
                              setReviewNotes((current) => ({
                                ...current,
                                [transfer.id]: event.target.value,
                              }))
                            }
                            placeholder="Review notes..."
                            className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                          />

                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                reviewTransfer(transfer.id, "APPROVE")
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Approve
                            </button>

                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                reviewTransfer(transfer.id, "REJECT")
                              }
                              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-40">
                          <p className="font-medium text-slate-700">
                            {transfer.reviewed_by_name || "—"}
                          </p>

                          {transfer.review_notes && (
                            <p className="mt-1 max-w-48 whitespace-pre-wrap text-xs leading-5 text-slate-500">
                              {transfer.review_notes}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}

                {transfers.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <h3 className="font-bold text-slate-800">
                        No transfers found
                      </h3>

                      <p className="mt-2 text-sm text-slate-500">
                        Try changing your search or status filter.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* HISTORY FOOTER */}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
            <p className="text-xs text-slate-500">
              Showing {transfers.length} transfer
              {transfers.length === 1 ? "" : "s"}
            </p>

            <p className="text-xs text-slate-400">
              Transfer history updates when filters change.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}