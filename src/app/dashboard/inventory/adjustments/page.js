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
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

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

function StatCard({ title, value, description, variant = "blue" }) {
  const styles = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <span
        className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[variant]}`}
      >
        {description}
      </span>
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-12 text-center">
      <h3 className="font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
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

        <span className="shrink-0 text-xs font-semibold text-slate-500">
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
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="max-h-64 overflow-y-auto p-2">
            {loading ? (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                Loading...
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
                  className={`w-full rounded-lg px-3 py-3 text-left text-sm hover:bg-slate-50 ${
                    String(option.value) === String(value)
                      ? "font-semibold text-blue-700"
                      : "text-slate-700"
                  }`}
                >
                  {option.label}
                </button>
              ))
            ) : (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                No matching results found.
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 px-3 py-2">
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
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-5 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{title}</h2>

              {description && (
                <p className="mt-1 text-sm text-slate-500">{description}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>

        <div className="p-5">{children}</div>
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

  // A stock adjustment needs both inventory update permission
  // and warehouse view permission to select a valid stock location.
  const canSubmitAdjustment = canAdjust && canViewWarehouses;

  // Creation controls are only available when the user can also
  // access the warehouse and location data.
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

      setAdjustments(data.adjustments || []);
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
     Permissions are loaded FIRST.
     Protected data is fetched only after permission checks.
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        setError("");

        // Step 1: Load permissions before requesting protected data.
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

        // Without inventory.view, do not request inventory data.
        if (!inventoryView) return;

        // Step 2: Request only the data this user is allowed to access.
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

              return {
                type: "products",
                data,
              };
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

              return {
                type: "warehouses",
                data,
              };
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
     LOAD RACKS AND BINS FOR SELECTED WAREHOUSE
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
     LOADING AND PERMISSIONS
  ======================================================= */

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-5 md:p-8">
        <div className="mx-auto max-w-7xl animate-pulse space-y-5">
          <div className="h-10 w-48 rounded-lg bg-slate-200" />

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

  if (!canViewInventory) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Access denied
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            You do not have inventory.view permission to view inventory
            adjustments.
          </p>

          <Link
            href="/dashboard/inventory"
            className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Back to inventory
          </Link>
        </div>
      </main>
    );
  }

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 md:px-7 md:py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* BACK LINK */}

        <div>
          <Link
            href="/dashboard/warehouses"
            className="inline-flex rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            Back to warehouse
          </Link>
        </div>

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
                Successfully completed
              </p>
              <p className="mt-1 text-sm text-emerald-800">{message}</p>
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

        <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <h2 className="text-lg font-bold text-slate-900">
              Create stock adjustment
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Choose a product, warehouse and bin, then enter the quantity
              correction.
            </p>
          </div>

          {!canAdjust && (
            <div className="mx-5 mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:mx-7">
              <p className="text-sm font-bold text-amber-900">
                View-only inventory access
              </p>

              <p className="mt-1 text-sm text-amber-800">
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

              <p className="mt-1 text-sm text-amber-800">
                You have permission to adjust inventory, but you need
                warehouses.view permission to select a warehouse, rack and
                bin.
              </p>
            </div>
          )}

          <form
            onSubmit={submitAdjustment}
            className="space-y-7 p-5 sm:p-7"
          >
            {/* PRODUCT */}

            <section>
              <h3 className="mb-4 text-sm font-bold text-slate-900">
                Product selection
              </h3>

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
                    placeholder="Search by product name or SKU"
                    disabled={!canSubmitAdjustment}
                  />

                  <p className="mt-1.5 text-xs text-slate-400">
                    {products.length.toLocaleString("en-US")} products loaded.
                  </p>
                </div>

                {selectedProduct && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      Selected product
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {selectedProduct.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-600">
                      SKU: {selectedProduct.sku || "N/A"}
                    </p>

                    {selectedProduct.brand && (
                      <p className="mt-1 text-xs text-slate-600">
                        Brand: {selectedProduct.brand}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* WAREHOUSE */}

            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Warehouse selection
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Select an existing warehouse or create a new one.
                  </p>
                </div>

                {canRegisterWarehouse && (
                  <button
                    type="button"
                    onClick={() => {
                      setWarehouseForm(initialWarehouseForm);
                      setModal("warehouse");
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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

                  <p className="mt-1.5 text-xs text-slate-400">
                    {activeWarehouses.length} active warehouses available.
                  </p>

                  {activeWarehouses.length === 0 && (
                    <p className="mt-2 text-sm text-amber-700">
                      No active warehouses are available.
                      {canRegisterWarehouse
                        ? " Create a warehouse to continue."
                        : " Contact your administrator for warehouse access."}
                    </p>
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

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Rack and bin location
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Choose the exact location where the stock correction will
                  be recorded.
                </p>
              </div>

              {canViewWarehouses ? (
                <>
                  <div className="mb-4 flex flex-wrap gap-3">
                    {canRegisterLocation && (
                      <>
                        <button
                          type="button"
                          disabled={!form.warehouseId || !canSubmitAdjustment}
                          onClick={() => {
                            setRackForm(initialRackForm);
                            setModal("rack");
                          }}
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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
                          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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

                    <p className="mt-1.5 text-xs text-slate-400">
                      {binsLoading
                        ? "Loading active rack and bin locations."
                        : `${bins.length} active bins available.`}
                    </p>
                  </div>

                  {form.warehouseId &&
                    !binsLoading &&
                    bins.length === 0 && (
                      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-900">
                          No active bins found
                        </p>

                        <p className="mt-1 text-sm text-amber-800">
                          {canRegisterLocation
                            ? "Create a rack first, then create a bin inside that rack."
                            : "Contact your administrator to create a rack and bin for this warehouse."}
                        </p>
                      </div>
                    )}

                  {selectedWarehouse && selectedBin && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        Selected stock location
                      </p>

                      <p className="mt-1 font-bold text-emerald-950">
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

            <section>
              <h3 className="mb-4 text-sm font-bold text-slate-900">
                Quantity correction
              </h3>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="text-sm">
                  <span className={labelClass}>Quantity change *</span>

                  <input
                    name="quantityChange"
                    type="number"
                    step="1"
                    value={form.quantityChange}
                    onChange={updateField}
                    disabled={!canSubmitAdjustment}
                    required
                    placeholder="Example: 5 or -2"
                    className={inputClass}
                  />

                  <span className="mt-1.5 block text-xs text-slate-400">
                    Positive number adds stock. Negative number removes
                    stock.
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
                        Stock quantity will increase.
                      </p>
                    </>
                  ) : Number(form.quantityChange) < 0 ? (
                    <>
                      <p className="mt-2 text-2xl font-bold text-rose-700">
                        {Number(form.quantityChange).toLocaleString("en-US")}
                      </p>

                      <p className="mt-1 text-xs text-rose-700">
                        Stock quantity will decrease.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 text-2xl font-bold text-slate-400">
                        0
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Enter a quantity to preview the correction.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* REASON */}

            <section>
              <h3 className="mb-4 text-sm font-bold text-slate-900">
                Adjustment documentation
              </h3>

              <div className="grid gap-5">
                <label className="text-sm">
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
                    disabled={!canSubmitAdjustment}
                    maxLength={150}
                    placeholder="Stock count or document reference"
                    className={inputClass}
                  />
                </label>
              </div>
            </section>

            {/* SUBMIT */}

{canAdjust && (
  <div className="flex flex-col-reverse justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
    <p className="max-w-lg text-xs leading-5 text-slate-500">
      Check the selected product, warehouse, bin and quantity before
      submitting. Submitted adjustments are recorded in the history.
    </p>

    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={resetForm}
        disabled={saving}
        className="flex-1 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:flex-none"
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
        className="flex-1 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:flex-none"
      >
        {saving ? "Saving adjustment..." : "Submit adjustment"}
      </button>
    </div>
  </div>
)}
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
                Previously recorded stock adjustments.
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
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
              <div className="space-y-3 p-4 lg:hidden">
                {adjustments.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4"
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
                        <p className="mt-1 text-sm text-slate-700">
                          {item.warehouse_name || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Before</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {item.quantity_before}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">After</p>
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
                      <tr key={item.id} className="hover:bg-slate-50">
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
                          <AdjustmentAmount
                            value={item.quantity_change}
                          />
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

      {/* CREATE WAREHOUSE MODAL */}

      {modal === "warehouse" && canRegisterWarehouse && (
        <Modal
          title="Create new warehouse"
          description="Register a new warehouse location."
          onClose={() => setModal("")}
        >
          <form onSubmit={createWarehouse} className="space-y-4">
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

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModal("")}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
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
          <form onSubmit={createRack} className="space-y-4">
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

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModal("")}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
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
          <form onSubmit={createBin} className="space-y-4">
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
                <span className="mt-1.5 block text-xs text-amber-700">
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

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModal("")}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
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
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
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