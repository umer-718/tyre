"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const initialForm = {
  productId: "",
  warehouseId: "",
  binId: "",
  quantityChange: "",
  reason: "",
  reference: "",
};

const initialWarehouseForm = { name: "", code: "" };
const initialRackForm = { name: "", code: "" };
const initialBinForm = { name: "", code: "", rackId: "" };

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

const buttonPrimary =
  "inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-300";

const buttonSecondary =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const sectionClass =
  "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";

function hasPermission(permissions, moduleKey, action) {
  return permissions.some(
    (permission) =>
      permission.module_key === moduleKey &&
      permission.action === action
  );
}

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

function getProducts(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  return [];
}

function getWarehouses(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.warehouses)) return data.warehouses;
  if (Array.isArray(data?.data?.warehouses)) return data.data.warehouses;
  return [];
}

function getRacks(data) {
  if (Array.isArray(data?.racks)) return data.racks;

  if (Array.isArray(data?.locations)) {
    return data.locations.filter(
      (item) => String(item.type || "").toUpperCase() === "RACK"
    );
  }

  return [];
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function StatCard({ title, value, description, variant = "blue" }) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">{title}</p>

      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <span
        className={`mt-3 inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold ${styles[variant]}`}
      >
        {description}
      </span>
    </div>
  );
}

/* =========================================================
   SECTION HEADING
========================================================= */

function SectionHeading({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {children}
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-14 text-center">
      <h3 className="text-base font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   ADJUSTMENT AMOUNT
========================================================= */

function AdjustmentAmount({ value }) {
  const change = Number(value || 0);

  const styles =
    change > 0
      ? "bg-emerald-50 text-emerald-700"
      : change < 0
        ? "bg-rose-50 text-rose-700"
        : "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${styles}`}
    >
      {change > 0 ? "+" : ""}
      {change.toLocaleString("en-US")}
    </span>
  );
}

/* =========================================================
   SEARCHABLE SELECT
========================================================= */

function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  disabled = false,
  loading = false,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = options.find(
    (option) => String(option.value) === String(value)
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((option) =>
      `${option.label} ${option.searchText || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [options, search]);

  useEffect(() => {
    if (!open) return;

    function closeOutside(event) {
      if (!event.target.closest(`[data-select="${label}"]`)) {
        setOpen(false);
        setSearch("");
      }
    }

    function closeEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open, label]);

  return (
    <div className="relative" data-select={label}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen((previous) => !previous);
          setSearch("");
        }}
        aria-expanded={open}
        className={`${inputClass} flex items-center justify-between gap-3 text-left`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selected ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {selected?.label || placeholder}
        </span>

        <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          Search
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-3">
            <input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div className="max-h-64 overflow-y-auto p-2">
            {loading ? (
              <p className="px-3 py-6 text-center text-sm text-slate-500">
                Loading options...
              </p>
            ) : filtered.length ? (
              filtered.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(String(option.value));
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`w-full rounded-lg px-3 py-3 text-left text-sm transition hover:bg-blue-50 ${
                    String(option.value) === String(value)
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-slate-700"
                  }`}
                >
                  {option.label}
                </button>
              ))
            ) : (
              <p className="px-3 py-6 text-center text-sm text-slate-500">
                No matching results found.
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-3 py-2.5">
            <p className="text-xs text-slate-500">
              {filtered.length.toLocaleString("en-US")} matching results
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SIMPLE MODAL
========================================================= */

function Modal({ title, description, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{title}</h2>

              {description && (
                <p className="mt-1 text-sm leading-5 text-slate-500">
                  {description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function StockAdjustmentsPage() {
  const [form, setForm] = useState(initialForm);

  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [racks, setRacks] = useState([]);
  const [bins, setBins] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [permissions, setPermissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [binsLoading, setBinsLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [modal, setModal] = useState("");
  const [creating, setCreating] = useState(false);

  const [warehouseForm, setWarehouseForm] = useState(initialWarehouseForm);
  const [rackForm, setRackForm] = useState(initialRackForm);
  const [binForm, setBinForm] = useState(initialBinForm);

  /* =======================================================
     PERMISSIONS
  ======================================================= */

  const canViewInventory = hasPermission(
    permissions,
    "inventory",
    "view"
  );

  const canAdjust = hasPermission(
    permissions,
    "inventory",
    "update"
  );

  const canViewWarehouses = hasPermission(
    permissions,
    "warehouses",
    "view"
  );

  const canCreateWarehouse = hasPermission(
    permissions,
    "warehouses",
    "create"
  );

  const canCreateLocation = hasPermission(
    permissions,
    "warehouses",
    "create"
  );

  const canSubmitAdjustment = canAdjust && canViewWarehouses;

  const canRegisterWarehouse =
    canViewWarehouses && canCreateWarehouse;

  const canRegisterLocation =
    canViewWarehouses && canCreateLocation;

  /* =======================================================
     SELECTED RECORDS
  ======================================================= */

  const selectedProduct = products.find(
    (item) => String(item.id) === String(form.productId)
  );

  const selectedWarehouse = warehouses.find(
    (item) => String(item.id) === String(form.warehouseId)
  );

  const selectedBin = bins.find(
    (item) => String(item.id) === String(form.binId)
  );

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.is_active !== false),
    [warehouses]
  );

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: String(product.id),
        label: `${product.sku || "N/A"} — ${
          product.name || "Unnamed product"
        }`,
        searchText: [
          product.sku,
          product.name,
          product.brand,
          product.category,
          product.barcode,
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
        label: `${warehouse.name}${
          warehouse.code ? ` (${warehouse.code})` : ""
        }`,
        searchText: `${warehouse.name} ${warehouse.code || ""} ${
          warehouse.address || ""
        }`,
      })),
    [activeWarehouses]
  );

  const binOptions = useMemo(
    () =>
      bins.map((bin) => ({
        value: String(bin.id),
        label: bin.label,
        searchText: bin.searchText,
      })),
    [bins]
  );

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
     LOAD HISTORY
  ======================================================= */

  const loadHistory = useCallback(async () => {
    if (!canViewInventory) return;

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

      setAdjustments(
        Array.isArray(data.adjustments) ? data.adjustments : []
      );
    } catch (err) {
      setError(err.message || "Unable to load adjustment history.");
    } finally {
      setHistoryLoading(false);
    }
  }, [canViewInventory]);

  /* =======================================================
     LOAD WAREHOUSES
  ======================================================= */

  const loadWarehouses = useCallback(async () => {
    if (!canViewWarehouses) {
      setWarehouses([]);
      return;
    }

    const response = await fetch("/api/warehouses", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "Unable to load warehouses.");
    }

    setWarehouses(getWarehouses(data));
  }, [canViewWarehouses]);

  /* =======================================================
     INITIAL DATA
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        setError("");

        const permissionResponse = await fetch(
          "/api/permissions/current",
          { cache: "no-store" }
        );

        const permissionData = await permissionResponse.json();

        if (!permissionResponse.ok || !permissionData.success) {
          throw new Error("Unable to verify permissions.");
        }

        if (cancelled) return;

        const loadedPermissions = Array.isArray(
          permissionData.permissions
        )
          ? permissionData.permissions
          : [];

        setPermissions(loadedPermissions);

        const inventoryView = hasPermission(
          loadedPermissions,
          "inventory",
          "view"
        );

        const inventoryUpdate = hasPermission(
          loadedPermissions,
          "inventory",
          "update"
        );

        const warehouseView = hasPermission(
          loadedPermissions,
          "warehouses",
          "view"
        );

        if (!inventoryView) return;

        const requests = [];

        if (inventoryUpdate) {
          requests.push(
            fetch("/api/inventory?status=ACTIVE&limit=all", {
              cache: "no-store",
            }).then(async (response) => {
              const data = await response.json();

              if (!response.ok || !data.success) {
                throw new Error(
                  data.message || "Unable to load products."
                );
              }

              return { type: "products", data };
            })
          );
        }

        if (warehouseView) {
          requests.push(
            fetch("/api/warehouses", {
              cache: "no-store",
            }).then(async (response) => {
              const data = await response.json();

              if (!response.ok || data.success === false) {
                throw new Error(
                  data.message || "Unable to load warehouses."
                );
              }

              return { type: "warehouses", data };
            })
          );
        }

        const results = await Promise.all(requests);

        if (cancelled) return;

        for (const result of results) {
          if (result.type === "products") {
            setProducts(getProducts(result.data));
          }

          if (result.type === "warehouses") {
            setWarehouses(getWarehouses(result.data));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to initialize the page.");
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
     LOAD RACKS AND BINS
  ======================================================= */

  const loadWarehouseLocations = useCallback(
    async (warehouseId) => {
      if (!canViewWarehouses || !warehouseId) {
        setRacks([]);
        setBins([]);
        return;
      }

      setBinsLoading(true);

      try {
        const response = await fetch(
          `/api/warehouse-locations?warehouseId=${encodeURIComponent(
            warehouseId
          )}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || data.success === false) {
          throw new Error(
            data.message || "Unable to load warehouse locations."
          );
        }

        const loadedRacks = getRacks(data).filter(
          (rack) => rack.is_active !== false
        );

        const flattenedBins = loadedRacks.flatMap((rack) =>
          (rack.bins || [])
            .filter((bin) => bin.is_active !== false)
            .map((bin) => ({
              id: bin.id,
              rackId: rack.id,
              label: `${rack.code || rack.name} / ${
                bin.code || bin.name
              }`,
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

        setRacks(loadedRacks);
        setBins(flattenedBins);
      } catch (err) {
        setRacks([]);
        setBins([]);
        setError(
          err.message || "Unable to load warehouse locations."
        );
      } finally {
        setBinsLoading(false);
      }
    },
    [canViewWarehouses]
  );

  useEffect(() => {
    if (!loading && canViewWarehouses) {
      loadWarehouseLocations(form.warehouseId);
    } else {
      setRacks([]);
      setBins([]);
    }
  }, [
    form.warehouseId,
    canViewWarehouses,
    loading,
    loadWarehouseLocations,
  ]);

  useEffect(() => {
    if (!loading && canViewInventory) {
      loadHistory();
    }
  }, [loading, canViewInventory, loadHistory]);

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

    setError("");
    setMessage("");
  }

  function updateDropdownField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "warehouseId" ? { binId: "" } : {}),
    }));

    setError("");
    setMessage("");
  }

  function resetForm() {
    setForm(initialForm);
    setRacks([]);
    setBins([]);
    setError("");
    setMessage("");
  }

  /* =======================================================
     CREATE WAREHOUSE
  ======================================================= */

  async function createWarehouse(event) {
    event.preventDefault();

    if (!canRegisterWarehouse) {
      setError(
        "You need warehouses.view and warehouses.create permission to create a warehouse."
      );
      return;
    }

    if (!warehouseForm.name.trim() || !warehouseForm.code.trim()) {
      setError("Enter both warehouse name and warehouse code.");
      return;
    }

    setCreating(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: warehouseForm.name.trim(),
          code: warehouseForm.code.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create warehouse.");
      }

      await loadWarehouses();

      const newWarehouseId =
        data.warehouse?.id || data.data?.warehouse?.id;

      if (newWarehouseId) {
        setForm((previous) => ({
          ...previous,
          warehouseId: String(newWarehouseId),
          binId: "",
        }));
      }

      setWarehouseForm(initialWarehouseForm);
      setModal("");
      setMessage(data.message || "Warehouse created successfully.");
    } catch (err) {
      setError(err.message || "Unable to create warehouse.");
    } finally {
      setCreating(false);
    }
  }

  /* =======================================================
     CREATE RACK
  ======================================================= */

  async function createRack(event) {
    event.preventDefault();

    if (!canRegisterLocation) {
      setError(
        "You need warehouses.view and warehouses.create permission to create racks."
      );
      return;
    }

    if (!form.warehouseId) {
      setError("Select a warehouse first.");
      return;
    }

    if (!rackForm.name.trim() || !rackForm.code.trim()) {
      setError("Enter both rack name and rack code.");
      return;
    }

    setCreating(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/warehouse-locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: Number(form.warehouseId),
          name: rackForm.name.trim(),
          code: rackForm.code.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create rack.");
      }

      await loadWarehouseLocations(form.warehouseId);

      setRackForm(initialRackForm);
      setModal("");
      setMessage(data.message || "Rack created successfully.");
    } catch (err) {
      setError(err.message || "Unable to create rack.");
    } finally {
      setCreating(false);
    }
  }

  /* =======================================================
     CREATE BIN
  ======================================================= */

  async function createBin(event) {
    event.preventDefault();

    if (!canRegisterLocation) {
      setError(
        "You need warehouses.view and warehouses.create permission to create bins."
      );
      return;
    }

    if (!form.warehouseId) {
      setError("Select a warehouse first.");
      return;
    }

    if (
      !binForm.rackId ||
      !binForm.name.trim() ||
      !binForm.code.trim()
    ) {
      setError("Select a rack and enter bin name and code.");
      return;
    }

    setCreating(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/warehouse-locations/bins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: Number(form.warehouseId),
          rackId: Number(binForm.rackId),
          name: binForm.name.trim(),
          code: binForm.code.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create bin.");
      }

      await loadWarehouseLocations(form.warehouseId);

      setBinForm(initialBinForm);
      setModal("");
      setMessage(data.message || "Bin created successfully.");
    } catch (err) {
      setError(err.message || "Unable to create bin.");
    } finally {
      setCreating(false);
    }
  }

  /* =======================================================
     SUBMIT ADJUSTMENT
  ======================================================= */

  async function submitAdjustment(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!canAdjust) {
      setError("You do not have inventory.update permission.");
      return;
    }

    if (!canViewWarehouses) {
      setError(
        "You need warehouses.view permission to select a warehouse and stock location."
      );
      return;
    }

    if (!form.productId) {
      setError("Select a product.");
      return;
    }

    if (!form.warehouseId) {
      setError("Select a warehouse.");
      return;
    }

    if (!form.binId) {
      setError("Select an active rack and bin.");
      return;
    }

    const quantity = Number(form.quantityChange);

    if (
      form.quantityChange === "" ||
      !Number.isInteger(quantity) ||
      quantity === 0
    ) {
      setError("Enter a non-zero whole-number quantity.");
      return;
    }

    if (!form.reason.trim()) {
      setError("Enter a reason for this adjustment.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/inventory/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      setRacks([]);
      setBins([]);

      await loadHistory();
    } catch (err) {
      setError(err.message || "Unable to save adjustment.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-5 md:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />

          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-32 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>

          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />

          <p className="text-center text-sm text-slate-500">
            Loading inventory adjustment data...
          </p>
        </div>
      </main>
    );
  }

  /* =======================================================
     ACCESS DENIED
  ======================================================= */

  if (!canViewInventory) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Access denied
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            You do not have inventory.view permission to view inventory
            adjustments.
          </p>

          <Link
            href="/dashboard/inventory"
            className={`${buttonPrimary} mt-6`}
          >
            Back to inventory
          </Link>
        </div>
      </main>
    );
  }

  const quantityPreview = Number(form.quantityChange || 0);

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 md:px-7 md:py-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}

        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              Inventory management
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Stock adjustments
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Correct inventory quantities, select the exact warehouse
              location, and review previous adjustments.
            </p>
          </div>

          <Link
            href="/dashboard/warehouses"
            className={buttonSecondary}
          >
            Back to warehouse
          </Link>
        </section>

        {/* ALERTS */}

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-red-800">
                Unable to complete request
              </p>
              <p className="mt-1 break-words text-sm leading-5 text-red-700">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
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
            <div className="min-w-0">
              <p className="text-sm font-bold text-emerald-900">
                Successfully completed
              </p>
              <p className="mt-1 break-words text-sm leading-5 text-emerald-800">
                {message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUMMARY */}

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total adjustments"
            value={totalAdjustments.toLocaleString("en-US")}
            description="Recorded transactions"
          />

          <StatCard
            title="Stock added"
            value={totalAdded.toLocaleString("en-US")}
            description="Positive adjustments"
            variant="green"
          />

          <StatCard
            title="Stock removed"
            value={totalRemoved.toLocaleString("en-US")}
            description="Negative adjustments"
            variant="red"
          />
        </section>

        {/* ADJUSTMENT FORM */}

        <section className={`${sectionClass} overflow-visible`}>
          <SectionHeading
            title="Create stock adjustment"
            description="Complete the sections below to correct a product's stock quantity."
          >
            <span className="w-fit rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              Manual stock correction
            </span>
          </SectionHeading>

          {!canAdjust && (
            <div className="mx-5 mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:mx-7">
              <p className="text-sm font-bold text-amber-900">
                View-only inventory access
              </p>

              <p className="mt-1 text-sm leading-5 text-amber-800">
                You can view adjustment history, but you do not have
                inventory.update permission to submit stock changes.
              </p>
            </div>
          )}

          {canAdjust && !canViewWarehouses && (
            <div className="mx-5 mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:mx-7">
              <p className="text-sm font-bold text-amber-900">
                Warehouse access required
              </p>

              <p className="mt-1 text-sm leading-5 text-amber-800">
                You have permission to adjust inventory, but you need
                warehouses.view permission to select a warehouse, rack and
                bin.
              </p>
            </div>
          )}

          <form
            onSubmit={submitAdjustment}
            className="space-y-8 p-5 sm:p-7"
          >
            {/* PRODUCT SELECTION */}

            <section className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Step 1
                </p>

                <h3 className="mt-1 text-base font-bold text-slate-900">
                  Select product
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Search using the product name, SKU, barcode or brand.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Product *</label>

                  <SearchableSelect
                    label="Product"
                    value={form.productId}
                    options={productOptions}
                    onChange={(value) =>
                      updateDropdownField("productId", value)
                    }
                    placeholder="Search by product name, SKU or barcode"
                    disabled={!canSubmitAdjustment}
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    {products.length.toLocaleString("en-US")} active products
                    available.
                  </p>
                </div>

                {selectedProduct ? (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                      Selected product
                    </p>

                    <p className="mt-2 break-words font-bold text-slate-900">
                      {selectedProduct.name || "Unnamed product"}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-slate-500">SKU</p>
                        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                          {selectedProduct.sku || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Barcode</p>
                        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                          {selectedProduct.barcode || "N/A"}
                        </p>
                      </div>

                      <div className="col-span-2">
                        <p className="text-xs text-slate-500">Brand</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {selectedProduct.brand || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-28 flex-col justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-700">
                      No product selected
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Select a product to see its details here.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* WAREHOUSE SELECTION */}

            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Step 2
                  </p>

                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    Select warehouse
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Choose where the stock quantity needs to be corrected.
                  </p>
                </div>

                {canRegisterWarehouse && (
                  <button
                    type="button"
                    onClick={() => {
                      setWarehouseForm(initialWarehouseForm);
                      setModal("warehouse");
                    }}
                    className={buttonSecondary}
                  >
                    Create warehouse
                  </button>
                )}
              </div>

              {canViewWarehouses ? (
                <div className="max-w-xl">
                  <label className={labelClass}>Warehouse *</label>

                  <SearchableSelect
                    label="Warehouse"
                    value={form.warehouseId}
                    options={warehouseOptions}
                    onChange={(value) =>
                      updateDropdownField("warehouseId", value)
                    }
                    placeholder="Search or select warehouse"
                    disabled={!canSubmitAdjustment}
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    {activeWarehouses.length} active warehouses available.
                  </p>

                  {activeWarehouses.length === 0 && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <p className="text-sm font-semibold text-amber-900">
                        No active warehouses available
                      </p>

                      <p className="mt-1 text-xs leading-5 text-amber-800">
                        {canRegisterWarehouse
                          ? "Create a warehouse to continue."
                          : "Contact your administrator for warehouse access."}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">
                    Warehouse list unavailable
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    You do not have warehouses.view permission. Contact your
                    administrator if you need to select a warehouse.
                  </p>
                </div>
              )}
            </section>

            <div className="border-t border-slate-100" />

            {/* RACK AND BIN */}

            <section className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Step 3
                </p>

                <h3 className="mt-1 text-base font-bold text-slate-900">
                  Select stock location
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Select the exact rack and bin where this adjustment should
                  be recorded.
                </p>
              </div>

              {canViewWarehouses ? (
                <>
                  <div className="flex flex-wrap gap-3">
                    {canRegisterLocation && (
                      <>
                        <button
                          type="button"
                          disabled={!form.warehouseId || !canSubmitAdjustment}
                          onClick={() => {
                            setRackForm(initialRackForm);
                            setModal("rack");
                          }}
                          className={buttonSecondary}
                        >
                          Create rack
                        </button>

                        <button
                          type="button"
                          disabled={
                            !form.warehouseId ||
                            !canSubmitAdjustment ||
                            racks.length === 0
                          }
                          onClick={() => {
                            setBinForm({
                              ...initialBinForm,
                              rackId: racks[0]?.id
                                ? String(racks[0].id)
                                : "",
                            });

                            setModal("bin");
                          }}
                          className={buttonSecondary}
                        >
                          Create bin
                        </button>
                      </>
                    )}
                  </div>

                  <div className="max-w-xl">
                    <label className={labelClass}>Rack / Bin *</label>

                    <SearchableSelect
                      label="Rack / Bin"
                      value={form.binId}
                      options={binOptions}
                      onChange={(value) =>
                        updateDropdownField("binId", value)
                      }
                      placeholder={
                        !form.warehouseId
                          ? "Select a warehouse first"
                          : binsLoading
                            ? "Loading locations..."
                            : bins.length
                              ? "Search or select rack / bin"
                              : "No active bins available"
                      }
                      disabled={
                        !canSubmitAdjustment ||
                        !form.warehouseId ||
                        binsLoading ||
                        bins.length === 0
                      }
                      loading={binsLoading}
                    />

                    <p className="mt-2 text-xs text-slate-400">
                      {binsLoading
                        ? "Loading active rack and bin locations."
                        : `${bins.length} active bins available.`}
                    </p>
                  </div>

                  {form.warehouseId &&
                    !binsLoading &&
                    bins.length === 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-900">
                          No active bins found
                        </p>

                        <p className="mt-1 text-sm leading-5 text-amber-800">
                          {canRegisterLocation
                            ? "Create a rack first, then create a bin inside that rack."
                            : "Contact your administrator to create a rack and bin for this warehouse."}
                        </p>
                      </div>
                    )}

                  {selectedWarehouse && selectedBin && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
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
                </>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-800">
                    Rack and bin selection unavailable
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    warehouses.view permission is required to view and select
                    warehouse locations.
                  </p>
                </div>
              )}
            </section>

            <div className="border-t border-slate-100" />

            {/* QUANTITY */}

            <section className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Step 4
                </p>

                <h3 className="mt-1 text-base font-bold text-slate-900">
                  Enter quantity correction
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Use a positive number to add stock or a negative number to
                  remove stock.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="block text-sm">
                  <span className={labelClass}>Quantity change *</span>

                  <input
                    name="quantityChange"
                    type="number"
                    step="1"
                    value={form.quantityChange}
                    onChange={updateField}
                    disabled={!canSubmitAdjustment}
                    required
                    placeholder="Enter quantity, for example 5 or -2"
                    className={inputClass}
                  />

                  <span className="mt-2 block text-xs leading-5 text-slate-400">
                    Enter a whole number. Zero is not allowed.
                  </span>
                </label>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Adjustment preview
                  </p>

                  {quantityPreview > 0 ? (
                    <>
                      <p className="mt-3 text-3xl font-bold text-emerald-700">
                        +{quantityPreview.toLocaleString("en-US")}
                      </p>

                      <span className="mt-2 inline-flex rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                        Stock will increase
                      </span>
                    </>
                  ) : quantityPreview < 0 ? (
                    <>
                      <p className="mt-3 text-3xl font-bold text-rose-700">
                        {quantityPreview.toLocaleString("en-US")}
                      </p>

                      <span className="mt-2 inline-flex rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-semibold text-rose-800">
                        Stock will decrease
                      </span>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 text-3xl font-bold text-slate-400">
                        0
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Enter a quantity to preview the correction.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* DOCUMENTATION */}

            <section className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Step 5
                </p>

                <h3 className="mt-1 text-base font-bold text-slate-900">
                  Adjustment documentation
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Record why this stock correction is required.
                </p>
              </div>

              <div className="grid gap-5">
                <label className="block text-sm">
                  <span className={labelClass}>Reason *</span>

                  <textarea
                    name="reason"
                    value={form.reason}
                    onChange={updateField}
                    disabled={!canSubmitAdjustment}
                    required
                    maxLength={2000}
                    rows={4}
                    placeholder="Explain why this stock adjustment is necessary..."
                    className={`${inputClass} min-h-28 resize-y`}
                  />

                  <span className="mt-2 block text-right text-xs text-slate-400">
                    {form.reason.length}/2000 characters
                  </span>
                </label>

                <label className="block text-sm">
                  <span className={labelClass}>Reference (optional)</span>

                  <input
                    name="reference"
                    value={form.reference}
                    onChange={updateField}
                    disabled={!canSubmitAdjustment}
                    maxLength={150}
                    placeholder="Stock count number or document reference"
                    className={inputClass}
                  />

                  <span className="mt-2 block text-xs text-slate-400">
                    Add a document or stock count reference if available.
                  </span>
                </label>
              </div>
            </section>

            {/* SUBMIT */}

            {canAdjust && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                <p className="text-sm font-semibold text-slate-800">
                  Review before submitting
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Verify the product, warehouse, bin, quantity and reason.
                  Submitted adjustments will be recorded in the adjustment
                  history.
                </p>

                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className={buttonSecondary}
                  >
                    Reset form
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      binsLoading ||
                      !form.productId ||
                      !form.warehouseId ||
                      !form.binId ||
                      !form.reason.trim() ||
                      !form.quantityChange ||
                      !Number.isInteger(Number(form.quantityChange)) ||
                      Number(form.quantityChange) === 0
                    }
                    className={buttonPrimary}
                  >
                    {saving ? "Saving adjustment..." : "Submit adjustment"}
                  </button>
                </div>
              </div>
            )}
          </form>
        </section>

        {/* ADJUSTMENT HISTORY */}

        <section className={sectionClass}>
          <SectionHeading
            title="Adjustment history"
            description="Review previously recorded stock corrections and their details."
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                {totalAdjustments.toLocaleString("en-US")} records
              </span>

              <button
                type="button"
                onClick={loadHistory}
                disabled={historyLoading}
                className={buttonSecondary}
              >
                {historyLoading ? "Refreshing..." : "Refresh history"}
              </button>
            </div>
          </SectionHeading>

          {historyLoading && adjustments.length === 0 ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : adjustments.length > 0 ? (
            <>
              {/* MOBILE HISTORY */}

              <div className="space-y-3 p-4 lg:hidden">
                {adjustments.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-400">
                          Product
                        </p>

                        <p className="mt-1 break-words font-bold text-slate-900">
                          {item.product_name || "Unknown product"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          SKU: {item.sku || "N/A"}
                        </p>
                      </div>

                      <AdjustmentAmount value={item.quantity_change} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xs text-slate-400">Date</p>
                        <p className="mt-1 text-sm leading-5 text-slate-700">
                          {formatDate(item.created_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Warehouse</p>
                        <p className="mt-1 break-words text-sm text-slate-700">
                          {item.warehouse_name || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Quantity before</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {item.quantity_before}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Quantity after</p>
                        <p className="mt-1 font-bold text-slate-900">
                          {item.quantity_after}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Adjusted by</p>
                        <p className="mt-1 break-words text-sm text-slate-700">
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

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                        {item.notes || "No reason recorded"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {/* DESKTOP HISTORY */}

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="whitespace-nowrap px-5 py-4">Date</th>
                      <th className="px-5 py-4">SKU</th>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Warehouse</th>
                      <th className="whitespace-nowrap px-5 py-4 text-right">
                        Change
                      </th>
                      <th className="whitespace-nowrap px-5 py-4 text-right">
                        Before
                      </th>
                      <th className="whitespace-nowrap px-5 py-4 text-right">
                        After
                      </th>
                      <th className="px-5 py-4">User</th>
                      <th className="px-5 py-4">Reason / Notes</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {adjustments.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {item.sku || "N/A"}
                        </td>

                        <td className="max-w-xs px-5 py-4 font-medium text-slate-800">
                          <p className="break-words">
                            {item.product_name || "Unknown product"}
                          </p>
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
                          <p className="break-words leading-5 text-slate-700">
                            {item.notes || "No reason recorded"}
                          </p>

                          {item.reference && (
                            <p className="mt-2 break-words text-xs text-slate-400">
                              Reference: {item.reference}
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
              Showing {adjustments.length.toLocaleString("en-US")} loaded
              adjustment records.
            </p>
          </div>
        </section>
      </div>

      {/* CREATE WAREHOUSE MODAL */}

      {modal === "warehouse" && canRegisterWarehouse && (
        <Modal
          title="Create new warehouse"
          description="Register a new warehouse for inventory management."
          onClose={() => setModal("")}
        >
          <form onSubmit={createWarehouse} className="space-y-5">
            <label className="block text-sm">
              <span className={labelClass}>Warehouse name *</span>

              <input
                value={warehouseForm.name}
                onChange={(event) =>
                  setWarehouseForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="Example: Main Warehouse"
                className={inputClass}
                required
              />
            </label>

            <label className="block text-sm">
              <span className={labelClass}>Warehouse code *</span>

              <input
                value={warehouseForm.code}
                onChange={(event) =>
                  setWarehouseForm((previous) => ({
                    ...previous,
                    code: event.target.value.toUpperCase(),
                  }))
                }
                placeholder="Example: MAIN"
                className={inputClass}
                required
              />
            </label>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setModal("")}
                className={buttonSecondary}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className={buttonPrimary}
              >
                {creating ? "Creating..." : "Create warehouse"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CREATE RACK MODAL */}

      {modal === "rack" && canRegisterLocation && (
        <Modal
          title="Create rack"
          description={`Add a rack to ${
            selectedWarehouse?.name || "the selected warehouse"
          }.`}
          onClose={() => setModal("")}
        >
          <form onSubmit={createRack} className="space-y-5">
            <label className="block text-sm">
              <span className={labelClass}>Rack name *</span>

              <input
                value={rackForm.name}
                onChange={(event) =>
                  setRackForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="Example: Rack A"
                className={inputClass}
                required
              />
            </label>

            <label className="block text-sm">
              <span className={labelClass}>Rack code *</span>

              <input
                value={rackForm.code}
                onChange={(event) =>
                  setRackForm((previous) => ({
                    ...previous,
                    code: event.target.value.toUpperCase(),
                  }))
                }
                placeholder="Example: R-A"
                className={inputClass}
                required
              />
            </label>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setModal("")}
                className={buttonSecondary}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className={buttonPrimary}
              >
                {creating ? "Creating..." : "Create rack"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* CREATE BIN MODAL */}

      {modal === "bin" && canRegisterLocation && (
        <Modal
          title="Create bin"
          description={`Add a bin to ${
            selectedWarehouse?.name || "the selected warehouse"
          }.`}
          onClose={() => setModal("")}
        >
          <form onSubmit={createBin} className="space-y-5">
            <label className="block text-sm">
              <span className={labelClass}>Select rack *</span>

              <select
                value={binForm.rackId}
                onChange={(event) =>
                  setBinForm((previous) => ({
                    ...previous,
                    rackId: event.target.value,
                  }))
                }
                className={inputClass}
                required
              >
                <option value="">Select a rack</option>

                {racks.map((rack) => (
                  <option key={rack.id} value={rack.id}>
                    {rack.code || rack.name} — {rack.name}
                  </option>
                ))}
              </select>

              {racks.length === 0 && (
                <span className="mt-2 block text-xs leading-5 text-amber-700">
                  Create a rack in this warehouse before creating a bin.
                </span>
              )}
            </label>

            <label className="block text-sm">
              <span className={labelClass}>Bin name *</span>

              <input
                value={binForm.name}
                onChange={(event) =>
                  setBinForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                placeholder="Example: Bin 01"
                className={inputClass}
                required
              />
            </label>

            <label className="block text-sm">
              <span className={labelClass}>Bin code *</span>

              <input
                value={binForm.code}
                onChange={(event) =>
                  setBinForm((previous) => ({
                    ...previous,
                    code: event.target.value.toUpperCase(),
                  }))
                }
                placeholder="Example: A-01"
                className={inputClass}
                required
              />
            </label>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setModal("")}
                className={buttonSecondary}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  creating ||
                  racks.length === 0 ||
                  !binForm.rackId
                }
                className={buttonPrimary}
              >
                {creating ? "Creating..." : "Create bin"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}