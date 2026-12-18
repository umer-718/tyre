
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function StepHeader({ number, title, description }) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-sm font-extrabold text-blue-700">
        {number}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
          STOCK RECEIVING
        </p>

        <h2 className="mt-1 text-lg font-bold text-slate-900">
          {title}
        </h2>

        <p className="mt-1 text-sm leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function Alert({ type, children, onClose }) {
  const isError = type === "error";

  return (
    <div
      role="alert"
      className={`mb-5 flex items-start justify-between gap-4 rounded-xl border p-4 text-sm ${
        isError
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      <div className="min-w-0 flex-1">{children}</div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="rounded-lg px-2 py-1 font-bold opacity-60 hover:bg-black/5 hover:opacity-100"
      >
        ×
      </button>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

export default function AddStockPage() {
  const [permissions, setPermissions] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [racks, setRacks] = useState([]);

  const [search, setSearch] = useState("");
  const [product, setProduct] = useState(null);
  const [warehouseId, setWarehouseId] = useState("");
  const [binId, setBinId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState(null);

  const canView = permissions.some(
    (p) => p.module_key === "inventory" && p.action === "view"
  );

  const canCreate = permissions.some(
    (p) => p.module_key === "inventory" && p.action === "create"
  );

  const canViewWarehouses = permissions.some(
    (p) => p.module_key === "warehouses" && p.action === "view"
  );

  // INITIAL DATA
  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const [permissionResponse, warehouseResponse] =
          await Promise.all([
            fetch("/api/permissions/current", {
              cache: "no-store",
            }),
            fetch("/api/warehouses", {
              cache: "no-store",
            }),
          ]);

        const [permissionData, warehouseData] = await Promise.all([
          permissionResponse.json(),
          warehouseResponse.json(),
        ]);

        if (cancelled) return;

        if (!permissionResponse.ok || !permissionData.success) {
          throw new Error(
            permissionData.message || "Unable to check permissions."
          );
        }

        if (!warehouseResponse.ok || !warehouseData.success) {
          throw new Error(
            warehouseData.message || "Unable to load warehouses."
          );
        }

        setPermissions(permissionData.permissions || []);

        setWarehouses(
          (warehouseData.warehouses || []).filter(
            (warehouse) => warehouse.is_active
          )
        );
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to initialize Add Stock.");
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

  // SEARCH ACTIVE PRODUCTS
  useEffect(() => {
    if (!canView || product) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      setSearching(true);
      setError("");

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

          if (search.trim().length >= 2) {
            params.set("search", search.trim());
          }

          const response = await fetch(
            `/api/inventory?${params}`,
            {
              cache: "no-store",
            }
          );

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(
              data.message || "Product search failed."
            );
          }

          allProducts.push(...(data.products || []));

          totalPages = data.pagination?.totalPages || 1;
          page += 1;
        } while (page <= totalPages && !cancelled);

        if (!cancelled) {
          setProducts(allProducts);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to search products.");
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, canView, product]);

  function handleWarehouseChange(event) {
  setWarehouseId(event.target.value);
  setBinId("");
  setRacks([]);
  setError("");
}

  // LOAD WAREHOUSE LOCATIONS
useEffect(() => {
  if (!warehouseId) return;

  let cancelled = false;

  async function loadLocations() {
    setLocationsLoading(true);

    try {
      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(
          warehouseId
        )}`,
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load warehouse locations."
        );
      }

      if (!cancelled) {
        setRacks(data.racks || []);
      }
    } catch (err) {
      if (!cancelled) {
        setRacks([]);
        setError(
          err.message || "Unable to load warehouse locations."
        );
      }
    } finally {
      if (!cancelled) {
        setLocationsLoading(false);
      }
    }
  }

  loadLocations();

  return () => {
    cancelled = true;
  };
}, [warehouseId]);

  // AVAILABLE ACTIVE BINS
  const availableBins = useMemo(() => {
    return racks
      .filter((rack) => rack.is_active)
      .flatMap((rack) =>
        (rack.bins || [])
          .filter((bin) => bin.is_active)
          .map((bin) => ({
            id: String(bin.id),
            label: `${rack.code} — ${rack.name} / ${bin.code} — ${bin.name}`,
          }))
      );
  }, [racks]);

  const selectedWarehouse = warehouses.find(
    (warehouse) =>
      String(warehouse.id) === String(warehouseId)
  );

  const selectedBin = availableBins.find(
    (bin) => bin.id === String(binId)
  );

  // SUBMIT STOCK RECEIPT
  async function submitStock(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setMessage("");
    setReceipt(null);

    if (!product) {
      setError("Please select a product.");
      return;
    }

    if (!warehouseId) {
      setError("Please select a warehouse.");
      return;
    }

    if (
      !binId ||
      !availableBins.some((bin) => bin.id === String(binId))
    ) {
      setError(
        "Select an active rack and bin for this stock receipt."
      );
      return;
    }

    const amount = Number(quantity);

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d{1,11}(\.\d{1,3})?$/.test(quantity.trim())
    ) {
      setError(
        "Enter a valid positive quantity with up to 3 decimal places."
      );
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/inventory/receive", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: product.id,
          warehouseId,
          binId,
          quantity: quantity.trim(),
          reference: reference.trim(),
          notes: notes.trim(),
          requestKey: crypto.randomUUID(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to receive stock."
        );
      }

      setMessage(
        data.message || "Stock received successfully."
      );

      setReceipt(data.receipt || data);

      setQuantity("");
      setReference("");
      setNotes("");
      setBinId("");
      setProduct(null);
      setSearch("");
      setProducts([]);
    } catch (err) {
      setError(err.message || "Stock receipt failed.");
    } finally {
      setSaving(false);
    }
  }

  function selectProduct(item) {
    setProduct(item);
    setSearch("");
    setProducts([]);
    setError("");
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

          <h2 className="mt-5 text-lg font-bold text-slate-900">
            Preparing Add Stock
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Loading permissions and warehouse information.
          </p>
        </div>
      </main>
    );
  }

  // ACCESS CONTROL
  if (!canView || !canCreate || !canViewWarehouses) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-2xl font-bold text-rose-600">
            !
          </div>

          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
            Access Denied
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Inventory view, inventory create, and warehouse view
            permissions are required to receive stock.
          </p>

          <Link
            href="/dashboard"
            className={`${primaryButton} mt-6`}
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* PAGE HEADER */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-lg">
          <div className="px-5 py-7 sm:px-8 sm:py-9">
            <Link
              href="/dashboard/warehouses"
               className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
            >
              Back to Warehouse Management
            </Link>

            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                INVENTORY OPERATIONS
              </p>

              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Add Stock
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                Receive additional inventory into your warehouse.
                Select a product, choose its storage location, and
                record the incoming quantity.
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 bg-black/10 px-5 py-3 sm:px-8">
            <p className="text-xs font-semibold text-slate-300">
              STOCK RECEIVING
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Warehouse Inventory Management
            </p>
          </div>
        </section>

        {/* NOTIFICATIONS */}
        {error && (
          <Alert
            type="error"
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {message && (
          <Alert
            type="success"
            onClose={() => setMessage("")}
          >
            <div>
              <p className="font-semibold">{message}</p>

              {receipt && (
                <details className="mt-3 rounded-lg border border-emerald-200 bg-white/70 p-3">
                  <summary className="cursor-pointer text-xs font-bold">
                    View Receipt Details
                  </summary>

                  <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words text-xs leading-5">
                    {JSON.stringify(receipt, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          </Alert>
        )}

        {/* PROCESS OVERVIEW */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid grid-cols-3 gap-2">
            {[
              { number: "01", label: "Product" },
              { number: "02", label: "Destination" },
              { number: "03", label: "Receipt" },
            ].map((step) => (
              <div
                key={step.number}
                className="rounded-xl bg-slate-50 p-3 text-center sm:p-4"
              >
                <p className="text-xs font-extrabold tracking-wider text-blue-600">
                  STEP {step.number}
                </p>

                <p className="mt-1 truncate text-xs font-bold text-slate-800 sm:text-sm">
                  {step.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <form onSubmit={submitStock} className="space-y-6">

          {/* STEP 1: PRODUCT */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="p-5 sm:p-7">
              <StepHeader
                number="01"
                title="Select Product"
                description="Find the active product that you want to add to warehouse inventory."
              />

              {product ? (
                <div className="overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-white">
                  <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        Selected Product
                      </span>

                      <h3 className="mt-3 break-words text-lg font-bold text-slate-900">
                        {product.name}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        SKU: {product.sku || "—"}
                        {product.brand ? ` | ${product.brand}` : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setProduct(null);
                        setSearch("");
                        setError("");
                      }}
                      className={secondaryButton}
                    >
                      Change Product
                    </button>
                  </div>

                  <div className="grid gap-4 border-t border-blue-100 bg-white/70 p-5 sm:grid-cols-3">
                    <InfoItem
                      label="Product SKU"
                      value={product.sku}
                    />

                    <InfoItem
                      label="Brand"
                      value={product.brand}
                    />

                    <InfoItem
                      label="Current Total Stock"
                      value={Number(
                        product.total_on_hand || 0
                      ).toLocaleString()}
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="product-search"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Search Product
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <input
                    id="product-search"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search by SKU, product name or brand..."
                    className={inputClass}
                    autoComplete="off"
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Enter at least 2 characters to search products.
                  </p>

                  {searching && (
                    <div className="mt-4 flex items-center gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                      Searching active products.
                    </div>
                  )}

                  {!searching &&
                    search.trim().length >= 2 &&
                    products.length === 0 && (
                      <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                        <p className="font-semibold text-slate-700">
                          No active products found
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Try another product name, SKU, or brand.
                        </p>
                      </div>
                    )}

                  {products.length > 0 && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Search Results
                        </p>

                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700">
                          {products.length} Products
                        </span>
                      </div>

                      <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                        {products.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectProduct(item)}
                            className="flex w-full flex-col justify-between gap-3 p-4 text-left transition hover:bg-blue-50/70 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <p className="break-words text-sm font-bold text-slate-900">
                                {item.name}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {item.sku || "No SKU"}
                                {item.brand
                                  ? ` | ${item.brand}`
                                  : ""}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                              <div className="text-left sm:text-right">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Current Stock
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-700">
                                  {Number(
                                    item.total_on_hand || 0
                                  ).toLocaleString()}
                                </p>
                              </div>

                              <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                                Select
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: DESTINATION */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="p-5 sm:p-7">
              <StepHeader
                number="02"
                title="Stock Destination"
                description="Choose the warehouse and exact storage bin for the incoming stock."
              />

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="warehouse-select"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Warehouse
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <select
                    id="warehouse-select"
                    value={warehouseId}
                    onChange={handleWarehouseChange}
                    required
                    className={inputClass}
                  >
                    <option value="">Select warehouse</option>

                    {warehouses.map((warehouse) => (
                      <option
                        key={warehouse.id}
                        value={warehouse.id}
                      >
                        {warehouse.name} ({warehouse.code})
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-slate-400">
                    Only active warehouses are available.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="bin-select"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Rack / Bin Location
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <select
                    id="bin-select"
                    value={binId}
                    onChange={(event) =>
                      setBinId(event.target.value)
                    }
                    required
                    disabled={
                      !warehouseId ||
                      locationsLoading ||
                      availableBins.length === 0
                    }
                    className={inputClass}
                  >
                    <option value="">
                      {locationsLoading
                        ? "Loading locations..."
                        : !warehouseId
                          ? "Select a warehouse first"
                          : availableBins.length === 0
                            ? "No active bins available"
                            : "Select rack and bin"}
                    </option>

                    {availableBins.map((bin) => (
                      <option key={bin.id} value={bin.id}>
                        {bin.label}
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-slate-400">
                    {locationsLoading
                      ? "Loading active racks and bins."
                      : "Select the exact storage location."}
                  </p>
                </div>
              </div>

              {warehouseId && binId && selectedBin && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-sm font-bold text-emerald-800">
                    Storage Location Selected
                  </p>

                  <p className="mt-1 break-words text-xs text-emerald-700">
                    {selectedBin.label}
                  </p>
                </div>
              )}

              {warehouseId &&
                !locationsLoading &&
                availableBins.length === 0 && (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-800">
                      No Active Storage Bins
                    </p>

                    <p className="mt-1 text-xs text-amber-700">
                      This warehouse does not currently have an active
                      rack and bin available for stock receiving.
                    </p>
                  </div>
                )}
            </div>
          </section>

          {/* STEP 3: RECEIPT DETAILS */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="p-5 sm:p-7">
              <StepHeader
                number="03"
                title="Receipt Details"
                description="Enter the quantity and supporting information for this stock receipt."
              />

              <div className="grid gap-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label
                    htmlFor="stock-quantity"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Quantity to Add
                    <span className="ml-1 text-red-500">*</span>
                  </label>

                  <input
                    id="stock-quantity"
                    type="number"
                    min="1"
                    max="99999999999.999"
                    step="0.1"
                    value={quantity}
                    onChange={(event) =>
                      setQuantity(event.target.value)
                    }
                    required
                    placeholder="Enter quantity to receive"
                    className={`${inputClass} text-lg font-bold`}
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Enter a positive quantity with up to 3 decimal
                    places.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="stock-reference"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Reference
                    <span className="ml-2 text-xs font-normal text-slate-400">
                      Optional
                    </span>
                  </label>

                  <input
                    id="stock-reference"
                    value={reference}
                    onChange={(event) =>
                      setReference(event.target.value)
                    }
                    maxLength={150}
                    placeholder="e.g. PO-2026-001"
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Purchase order, invoice, or delivery reference.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="stock-notes"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Notes
                    <span className="ml-2 text-xs font-normal text-slate-400">
                      Optional
                    </span>
                  </label>

                  <textarea
                    id="stock-notes"
                    value={notes}
                    onChange={(event) =>
                      setNotes(event.target.value)
                    }
                    maxLength={5000}
                    rows={3}
                    placeholder="Additional receipt information..."
                    className={`${inputClass} resize-y`}
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Maximum 5,000 characters.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* RECEIPT SUMMARY */}
          <section className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white shadow-sm">
            <div className="p-5 sm:p-6">
              <div>
                <h3 className="font-bold text-slate-900">
                  Receipt Summary
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Review the stock receiving information before
                  confirming.
                </p>
              </div>

              <div className="mt-5 grid gap-5 border-t border-blue-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                <InfoItem
                  label="Product"
                  value={product?.name}
                />

                <InfoItem
                  label="Warehouse"
                  value={selectedWarehouse?.name}
                />

                <InfoItem
                  label="Storage Location"
                  value={selectedBin?.label}
                />

                <InfoItem
                  label="Quantity to Add"
                  value={quantity || "Not entered"}
                />
              </div>
            </div>
          </section>

          {/* FORM ACTIONS */}
          <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
            <Link
              href="/dashboard/warehouses"
              className={`${secondaryButton} w-full sm:w-auto`}
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={
                saving ||
                !product ||
                !warehouseId ||
                !binId ||
                !quantity ||
                locationsLoading
              }
              className={`${primaryButton} w-full sm:w-auto`}
            >
              {saving ? (
                <span className="flex items-center gap-3">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Receiving Stock...
                </span>
              ) : (
                "Confirm Add Stock"
              )}
            </button>
          </div>
        </form>

        {/* FOOTER */}
        <footer className="border-t border-slate-200 py-5 text-center">
          <p className="text-xs font-medium text-slate-400">
            Inventory Management | Stock Receiving
          </p>
        </footer>
      </div>
    </main>
  );
}
