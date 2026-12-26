"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const emptyWarehouse = { name: "", code: "", address: "" };
const emptyRack = { code: "", name: "" };
const emptyBin = { code: "", name: "" };

const emptyStock = {
  productId: "",
  rackId: "",
  binId: "",
  quantity: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60";

function StatCard({ title, value, description, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
            colors[color] || colors.blue
          }`}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-current" />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
        active
          ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border border-slate-200 bg-slate-100 text-slate-500"
      }`}
    >
      {active ? "ACTIVE" : "INACTIVE"}
    </span>
  );
}

function Alert({ type, children, onClose }) {
  const styles =
    type === "error"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : "border-blue-200 bg-blue-50 text-blue-700";

  return (
    <div
      role="alert"
      className={`mb-5 flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5 text-sm ${styles}`}
    >
      <p>{children}</p>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-lg px-2 py-1 font-semibold opacity-70 transition hover:bg-white/70 hover:opacity-100"
      >
        Dismiss
      </button>
    </div>
  );
}

function getProducts(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.inventory)) return data.inventory;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data?.items)) return data.data.items;
  if (Array.isArray(data?.data?.inventory)) return data.data.inventory;

  return [];
}

function productId(product) {
  return String(product.id ?? product.product_id ?? "");
}

function productName(product) {
  return (
    product.name ||
    product.product_name ||
    product.title ||
    "Unnamed Product"
  );
}

function productSku(product) {
  return product.sku || product.SKU || product.product_sku || "";
}

function productBarcode(product) {
  return (
    product.barcode ||
    product.bar_code ||
    product.ean ||
    product.upc ||
    ""
  );
}

function hasPermission(permissions, moduleKey, action) {
  return permissions.some(
    (item) =>
      item.module_key === moduleKey &&
      item.action === action
  );
}

export default function WarehouseLocationsPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [racks, setRacks] = useState([]);
  const [products, setProducts] = useState([]);

  const [warehouseForm, setWarehouseForm] = useState(emptyWarehouse);
  const [rackForm, setRackForm] = useState(emptyRack);
  const [binForm, setBinForm] = useState(emptyBin);
  const [stockForm, setStockForm] = useState(emptyStock);

  const [editingRackId, setEditingRackId] = useState(null);
  const [editingBinId, setEditingBinId] = useState(null);

  const [selectedRackId, setSelectedRackId] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [productSearch, setProductSearch] = useState("");
  const [searchMode, setSearchMode] = useState("manual");
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  const productSearchContainerRef = useRef(null);

  // Warehouse permissions
  const [canView, setCanView] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [canUpdate, setCanUpdate] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  // Inventory permissions are separate from warehouse permissions.
  const [canReceiveStock, setCanReceiveStock] = useState(false);

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const sectionClass =
    "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";

  const sectionHeaderClass =
    "border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  const loadLocations = useCallback(async (id) => {
    if (!id) {
      setRacks([]);
      return;
    }

    const response = await fetch(
      `/api/warehouse-locations?warehouseId=${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load warehouse locations.");
    }

    setRacks(data.racks || []);
  }, []);

  const loadProducts = useCallback(async () => {
    const response = await fetch("/api/inventory?limit=all", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "Unable to load inventory products.");
    }

    setProducts(getProducts(data));
  }, []);

  // Load permissions first. Protected data is requested only after
  // confirming that the user has the required permission.
  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setPermissionLoading(true);
      setLoading(true);
      setError("");

      try {
        const permissionResponse = await fetch(
          "/api/permissions/current",
          { cache: "no-store" }
        );

        const permissionData = await permissionResponse.json();

        if (!permissionResponse.ok || !permissionData.success) {
          throw new Error(
            permissionData.message || "Unable to load permissions."
          );
        }

        const permissions = permissionData.permissions || [];

        const view = hasPermission(permissions, "warehouses", "view");
        const create = hasPermission(permissions, "warehouses", "create");
        const update = hasPermission(permissions, "warehouses", "update");
        const remove = hasPermission(permissions, "warehouses", "delete");
        const receive = hasPermission(permissions, "inventory", "create");

        if (cancelled) return;

        setCanView(view);
        setCanCreate(create);
        setCanUpdate(update);
        setCanDelete(remove);
        setCanReceiveStock(receive);

        if (!view) {
          setWarehouses([]);
          setRacks([]);
          setProducts([]);
          return;
        }

        const warehouseResponse = await fetch("/api/warehouses", {
          cache: "no-store",
        });

        const warehouseData = await warehouseResponse.json();

        if (!warehouseResponse.ok || !warehouseData.success) {
          throw new Error(
            warehouseData.message || "Unable to load warehouses."
          );
        }

        if (cancelled) return;

        const available = warehouseData.warehouses || [];

        setWarehouses(available);

        if (available.length > 0) {
          setWarehouseId(String(available[0].id));
        } else {
          setWarehouseId("");
        }

        // Product lookup is needed only when the user can receive stock.
        if (receive) {
          try {
            await loadProducts();
          } catch (productError) {
            if (!cancelled) {
              setError(
                productError.message || "Unable to load inventory products."
              );
            }
          }
        } else {
          setProducts([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to initialize page.");
        }
      } finally {
        if (!cancelled) {
          setPermissionLoading(false);
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loadProducts]);

  // Load rack and bin data whenever the selected warehouse changes.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!warehouseId || !canView) {
        setRacks([]);
        return;
      }

      setError("");

      try {
        const response = await fetch(
          `/api/warehouse-locations?warehouseId=${encodeURIComponent(
            warehouseId
          )}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load locations.");
        }

        if (!cancelled) {
          setRacks(data.racks || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load locations.");
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [warehouseId, canView]);

  // Close product dropdown when clicking outside the search area.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        productSearchContainerRef.current &&
        !productSearchContainerRef.current.contains(event.target)
      ) {
        setShowProductDropdown(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setShowProductDropdown(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const stats = useMemo(() => {
    const allBins = racks.flatMap((rack) => rack.bins || []);

    return {
      totalRacks: racks.length,
      activeRacks: racks.filter((rack) => rack.is_active).length,
      totalBins: allBins.length,
      activeBins: allBins.filter((bin) => bin.is_active).length,
      inactive:
        racks.filter((rack) => !rack.is_active).length +
        allBins.filter((bin) => !bin.is_active).length,
    };
  }, [racks]);

  const filteredRacks = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return racks;

    return racks
      .map((rack) => {
        const rackMatches =
          (rack.code || "").toLowerCase().includes(query) ||
          (rack.name || "").toLowerCase().includes(query);

        const matchingBins = (rack.bins || []).filter(
          (bin) =>
            (bin.code || "").toLowerCase().includes(query) ||
            (bin.name || "").toLowerCase().includes(query)
        );

        if (rackMatches) {
          return { ...rack, bins: rack.bins || [] };
        }

        if (matchingBins.length > 0) {
          return { ...rack, bins: matchingBins };
        }

        return null;
      })
      .filter(Boolean);
  }, [racks, search]);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();

    if (!query) return products.slice(0, 30);

    return products
      .filter((product) => {
        const name = productName(product).toLowerCase();
        const sku = String(productSku(product)).toLowerCase();
        const barcode = String(productBarcode(product)).toLowerCase();

        return (
          name.includes(query) ||
          sku.includes(query) ||
          barcode.includes(query)
        );
      })
      .slice(0, 50);
  }, [products, productSearch]);

  const activeRacks = useMemo(
    () => racks.filter((rack) => rack.is_active),
    [racks]
  );

  const selectedRack = useMemo(
    () => racks.find((rack) => String(rack.id) === String(stockForm.rackId)),
    [racks, stockForm.rackId]
  );

  const availableBins =
    selectedRack?.bins?.filter((bin) => bin.is_active) || [];

  function resetRack() {
    setRackForm(emptyRack);
    setEditingRackId(null);
  }

  function resetBin() {
    setBinForm(emptyBin);
    setEditingBinId(null);
    setSelectedRackId("");
  }

  function resetStock() {
    setStockForm(emptyStock);
    setSelectedProduct(null);
    setProductSearch("");
    setShowProductDropdown(false);
    setSearchMode("manual");
  }

  function selectProduct(product) {
    setSelectedProduct(product);

    setStockForm((current) => ({
      ...current,
      productId: productId(product),
    }));

    setProductSearch(
      `${productName(product)}${
        productSku(product) ? ` (${productSku(product)})` : ""
      }`
    );

    setShowProductDropdown(false);
  }

  function clearSelectedProduct() {
    setSelectedProduct(null);

    setStockForm((current) => ({
      ...current,
      productId: "",
    }));

    setProductSearch("");
    setShowProductDropdown(true);
  }

  function handleBarcodeSearch(event) {
    if (event.key !== "Enter") return;

    event.preventDefault();

    const query = productSearch.trim().toLowerCase();

    if (!query) {
      setShowProductDropdown(true);
      return;
    }

    const exactProduct = products.find((product) => {
      const sku = String(productSku(product)).trim().toLowerCase();
      const barcode = String(productBarcode(product)).trim().toLowerCase();

      return sku === query || barcode === query;
    });

    if (exactProduct) {
      selectProduct(exactProduct);
    } else {
      setShowProductDropdown(true);
      setError("No exact SKU or barcode match found. Select a product below.");
    }
  }

  async function submitWarehouse(event) {
    event.preventDefault();

    if (!canCreate) {
      setError("You do not have permission to create warehouses.");
      return;
    }

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(warehouseForm),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create warehouse.");
      }

      const createdWarehouse =
        data.warehouse || data.data?.warehouse || data.data;

      const refreshedResponse = await fetch("/api/warehouses", {
        cache: "no-store",
      });

      const refreshedData = await refreshedResponse.json();

      if (!refreshedResponse.ok || !refreshedData.success) {
        throw new Error(
          refreshedData.message || "Warehouse created, but refresh failed."
        );
      }

      const available = refreshedData.warehouses || [];

      setWarehouses(available);

      if (createdWarehouse?.id) {
        setWarehouseId(String(createdWarehouse.id));
      } else if (available.length > 0) {
        const matching = available.find(
          (item) =>
            String(item.code).toLowerCase() ===
            warehouseForm.code.trim().toLowerCase()
        );

        if (matching) setWarehouseId(String(matching.id));
      }

      setWarehouseForm(emptyWarehouse);
      setMessage(data.message || "Warehouse created successfully.");
    } catch (err) {
      setError(err.message || "Unable to create warehouse.");
    } finally {
      setSaving(false);
    }
  }

  async function submitRack(event) {
    event.preventDefault();

    const editing = Boolean(editingRackId);

    if (editing ? !canUpdate : !canCreate) {
      setError(
        editing
          ? "You do not have permission to update racks."
          : "You do not have permission to create racks."
      );
      return;
    }

    if (saving || !warehouseId) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        editing
          ? `/api/warehouse-locations/racks/${editingRackId}`
          : "/api/warehouse-locations",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editing ? rackForm : { ...rackForm, warehouseId }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save rack.");
      }

      setMessage(data.message || "Rack saved successfully.");
      resetRack();
      await loadLocations(warehouseId);
    } catch (err) {
      setError(err.message || "Unable to save rack.");
    } finally {
      setSaving(false);
    }
  }

  async function submitBin(event) {
    event.preventDefault();

    const editing = Boolean(editingBinId);

    if (editing ? !canUpdate : !canCreate) {
      setError(
        editing
          ? "You do not have permission to update bins."
          : "You do not have permission to create bins."
      );
      return;
    }

    if (saving || !warehouseId) return;

    if (!selectedRackId) {
      setError("Select a parent rack.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        editing
          ? `/api/warehouse-locations/bins/${editingBinId}`
          : "/api/warehouse-locations/bins",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editing ? binForm : { ...binForm, rackId: selectedRackId }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save bin.");
      }

      setMessage(data.message || "Bin saved successfully.");
      resetBin();
      await loadLocations(warehouseId);
    } catch (err) {
      setError(err.message || "Unable to save bin.");
    } finally {
      setSaving(false);
    }
  }

  async function submitStock(event) {
    event.preventDefault();

    if (!canReceiveStock) {
      setError("You do not have permission to receive inventory stock.");
      return;
    }

    if (saving || !warehouseId) return;

    if (!stockForm.productId) {
      setError("Please select a product.");
      return;
    }

    if (!stockForm.rackId || !stockForm.binId) {
      setError("Select both a rack and a bin before receiving stock.");
      return;
    }

    if (
      !stockForm.quantity ||
      !/^\d{1,11}(\.\d{1,3})?$/.test(String(stockForm.quantity)) ||
      Number(stockForm.quantity) <= 0
    ) {
      setError("Enter a valid quantity greater than zero (up to 3 decimals).");
      return;
    }

    if (!window.crypto?.randomUUID) {
      setError(
        "Your browser cannot generate a secure receipt request key. Please use an updated browser."
      );
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/inventory/receive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: stockForm.productId,
          warehouseId,
          rackId: stockForm.rackId,
          binId: stockForm.binId,
          quantity: stockForm.quantity,
          notes: stockForm.notes,
          requestKey: window.crypto.randomUUID(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add stock.");
      }

      setMessage(data.message || "Stock added successfully.");
      resetStock();

      await loadLocations(warehouseId);
      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to add stock.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(type, item) {
    if (!canUpdate) {
      setError("You do not have permission to update warehouse locations.");
      return;
    }

    if (busyId !== null || saving) return;

    const isActive = !item.is_active;
    const label = type === "rack" ? "rack" : "bin";
    const action = isActive ? "activate" : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${label} ${item.code}?`
      )
    ) {
      return;
    }

    setError("");
    setMessage("");
    setBusyId(String(item.id));

    try {
      const response = await fetch(
        type === "rack"
          ? `/api/warehouse-locations/racks/${item.id}`
          : `/api/warehouse-locations/bins/${item.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: isActive }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || `Unable to update ${label} status.`);
      }

      setMessage(data.message || `${label} status updated successfully.`);
      await loadLocations(warehouseId);
    } catch (err) {
      setError(err.message || `Unable to update ${label} status.`);
    } finally {
      setBusyId(null);
    }
  }

  function editRack(rack) {
    if (!canUpdate) {
      setError("You do not have permission to update racks.");
      return;
    }

    resetBin();

    setEditingRackId(String(rack.id));
    setRackForm({
      code: rack.code || "",
      name: rack.name || "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editBin(bin) {
    if (!canUpdate) {
      setError("You do not have permission to update bins.");
      return;
    }

    resetRack();

    setSelectedRackId(String(bin.rack_id));
    setEditingBinId(String(bin.id));

    setBinForm({
      code: bin.code || "",
      name: bin.name || "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function refresh() {
    if (refreshing || !warehouseId || !canView) return;

    setRefreshing(true);
    setError("");

    try {
      const tasks = [loadLocations(warehouseId)];

      if (canReceiveStock) {
        tasks.push(loadProducts());
      }

      await Promise.all(tasks);
    } catch (err) {
      setError(err.message || "Unable to refresh data.");
    } finally {
      setRefreshing(false);
    }
  }

  const totalLocations = stats.totalRacks + stats.totalBins;

  if (permissionLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-7 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Loading warehouse permissions and data...
          </p>
        </div>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            You do not have permission to view warehouse locations. Contact
            your administrator if you need access.
          </p>
          <Link href="/dashboard" className={`${primaryButton} mt-6`}>
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* PAGE NAVIGATION */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard/warehouses" className={secondaryButton}>
            Back to Warehouse
          </Link>

          <span className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
            {totalLocations} Total Locations
          </span>
        </div>

        {/* NOTIFICATIONS */}
        {error && (
          <Alert type="error" onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        {message && (
          <Alert type="success" onClose={() => setMessage("")}>
            {message}
          </Alert>
        )}

        {/* WAREHOUSE SELECTION AND CREATION */}
        <section className={sectionClass}>
          <div className={sectionHeaderClass}>
            <h2 className="text-lg font-bold text-slate-900">
              Warehouse Selection
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select an existing warehouse or create a new warehouse if
              authorized.
            </p>
          </div>

          <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-2">
            {/* EXISTING WAREHOUSE */}
            <div>
              <label htmlFor="warehouse-select" className={labelClass}>
                Existing Warehouse
              </label>

              <select
                id="warehouse-select"
                value={warehouseId}
                onChange={(event) => {
                  setWarehouseId(event.target.value);
                  resetRack();
                  resetBin();
                  resetStock();
                  setMessage("");
                  setError("");
                  setSearch("");
                }}
                className={inputClass}
                disabled={loading || warehouses.length === 0}
              >
                <option value="">Select warehouse</option>

                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.code})
                    {!warehouse.is_active ? " - INACTIVE" : ""}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-xs text-slate-500">
                Select a warehouse to view its racks and bins. Stock receipt
                also requires warehouse access.
              </p>

              {warehouses.length === 0 && (
                <p className="mt-3 text-sm text-amber-700">
                  No warehouses are currently available.
                  {canCreate
                    ? " Create a warehouse using the form."
                    : " Contact your administrator if you need access."}
                </p>
              )}
            </div>

            {/* CREATE WAREHOUSE — warehouses.create */}
            {canCreate && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                <h3 className="text-base font-bold text-slate-900">
                  Register New Warehouse
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Enter the details below to create a new warehouse.
                </p>

                <form onSubmit={submitWarehouse} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="new-warehouse-name" className={labelClass}>
                      Warehouse Name *
                    </label>
                    <input
                      id="new-warehouse-name"
                      className={inputClass}
                      placeholder="Enter warehouse name"
                      value={warehouseForm.name}
                      onChange={(event) =>
                        setWarehouseForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                      maxLength={150}
                      disabled={saving}
                    />
                  </div>

                  <div>
                    <label htmlFor="new-warehouse-code" className={labelClass}>
                      Warehouse Code *
                    </label>
                    <input
                      id="new-warehouse-code"
                      className={`${inputClass} uppercase`}
                      placeholder="e.g. WH-001"
                      value={warehouseForm.code}
                      onChange={(event) =>
                        setWarehouseForm((current) => ({
                          ...current,
                          code: event.target.value.toUpperCase(),
                        }))
                      }
                      required
                      maxLength={30}
                      disabled={saving}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-warehouse-address"
                      className={labelClass}
                    >
                      Address
                    </label>
                    <input
                      id="new-warehouse-address"
                      className={inputClass}
                      placeholder="Warehouse address (optional)"
                      value={warehouseForm.address}
                      onChange={(event) =>
                        setWarehouseForm((current) => ({
                          ...current,
                          address: event.target.value,
                        }))
                      }
                      maxLength={1000}
                      disabled={saving}
                    />
                  </div>

                  <div className="flex justify-end border-t border-slate-200 pt-4">
                    <button
                      type="submit"
                      className={primaryButton}
                      disabled={saving}
                    >
                      {saving ? "Creating..." : "Create Warehouse"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </section>

        {/* STATISTICS */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Racks"
            value={stats.totalRacks}
            description="All registered storage racks"
            color="blue"
          />
          <StatCard
            title="Active Racks"
            value={stats.activeRacks}
            description="Currently available racks"
            color="emerald"
          />
          <StatCard
            title="Total Bins"
            value={stats.totalBins}
            description="All registered storage bins"
            color="blue"
          />
          <StatCard
            title="Inactive Locations"
            value={stats.inactive}
            description="Inactive racks and bins"
            color="slate"
          />
        </section>

        {/* RACK AND BIN FORMS */}
        <section className="grid gap-6 xl:grid-cols-2">
          {/* RACK FORM */}
          {(canCreate || (editingRackId && canUpdate)) && (
            <section id="rack-form" className={sectionClass}>
              <div className={sectionHeaderClass}>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingRackId ? "Edit Storage Rack" : "Create New Rack"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editingRackId
                    ? "Update the selected rack details."
                    : "Add a rack to the selected warehouse."}
                </p>
              </div>

              <form onSubmit={submitRack} className="p-5 sm:p-7">
                <div className="grid gap-5">
                  <div>
                    <label htmlFor="rack-code" className={labelClass}>
                      Rack Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="rack-code"
                      className={`${inputClass} uppercase`}
                      placeholder="e.g. R-01"
                      value={rackForm.code}
                      onChange={(event) =>
                        setRackForm((current) => ({
                          ...current,
                          code: event.target.value.toUpperCase(),
                        }))
                      }
                      required
                      maxLength={30}
                      disabled={saving || !warehouseId}
                    />
                  </div>

                  <div>
                    <label htmlFor="rack-name" className={labelClass}>
                      Rack Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="rack-name"
                      className={inputClass}
                      placeholder="e.g. Main Storage Rack"
                      value={rackForm.name}
                      onChange={(event) =>
                        setRackForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                      maxLength={100}
                      disabled={saving || !warehouseId}
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    className={primaryButton}
                    disabled={
                      saving ||
                      !warehouseId ||
                      !(editingRackId ? canUpdate : canCreate)
                    }
                  >
                    {saving
                      ? "Saving..."
                      : editingRackId
                        ? "Update Rack"
                        : "Create Rack"}
                  </button>

                  {editingRackId && (
                    <button
                      type="button"
                      onClick={resetRack}
                      className={secondaryButton}
                      disabled={saving}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}

          {/* BIN FORM */}
          {(canCreate || (editingBinId && canUpdate)) && (
            <section id="bin-form" className={sectionClass}>
              <div className={sectionHeaderClass}>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingBinId ? "Edit Storage Bin" : "Create New Bin"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Assign a bin to an active rack in the selected warehouse.
                </p>
              </div>

              <form onSubmit={submitBin} className="p-5 sm:p-7">
                <div className="grid gap-5">
                  <div>
                    <label htmlFor="parent-rack" className={labelClass}>
                      Parent Rack <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="parent-rack"
                      className={inputClass}
                      value={selectedRackId}
                      onChange={(event) =>
                        setSelectedRackId(event.target.value)
                      }
                      required
                      disabled={
                        Boolean(editingBinId) || saving || !warehouseId
                      }
                    >
                      <option value="">Select rack</option>
                      {racks
                        .filter(
                          (rack) =>
                            rack.is_active ||
                            String(rack.id) === String(selectedRackId)
                        )
                        .map((rack) => (
                          <option key={rack.id} value={rack.id}>
                            {rack.code} - {rack.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="bin-code" className={labelClass}>
                      Bin Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="bin-code"
                      className={`${inputClass} uppercase`}
                      placeholder="e.g. B-01"
                      value={binForm.code}
                      onChange={(event) =>
                        setBinForm((current) => ({
                          ...current,
                          code: event.target.value.toUpperCase(),
                        }))
                      }
                      required
                      maxLength={30}
                      disabled={saving || !warehouseId}
                    />
                  </div>

                  <div>
                    <label htmlFor="bin-name" className={labelClass}>
                      Bin Name
                      <span className="ml-2 text-xs font-normal text-slate-400">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="bin-name"
                      className={inputClass}
                      placeholder="e.g. Premium Tyres"
                      value={binForm.name}
                      onChange={(event) =>
                        setBinForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      maxLength={100}
                      disabled={saving || !warehouseId}
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    className={primaryButton}
                    disabled={
                      saving ||
                      !warehouseId ||
                      !selectedRackId ||
                      !(editingBinId ? canUpdate : canCreate)
                    }
                  >
                    {saving
                      ? "Saving..."
                      : editingBinId
                        ? "Update Bin"
                        : "Create Bin"}
                  </button>

                  {editingBinId && (
                    <button
                      type="button"
                      onClick={resetBin}
                      className={secondaryButton}
                      disabled={saving}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}
        </section>

        {/* STOCK FORM */}
        {canReceiveStock && (
          <section className={sectionClass}>
            <div className={sectionHeaderClass}>
              <h2 className="text-lg font-bold text-slate-900">
                Add Stock to Warehouse
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search for an inventory product manually or enter its SKU or
                barcode to select it.
              </p>
            </div>

            <form onSubmit={submitStock} className="space-y-5 p-5 sm:p-7">
              {/* PRODUCT SEARCH */}
              <div ref={productSearchContainerRef} className="relative">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <label
                    htmlFor="stock-product-search"
                    className={labelClass}
                  >
                    Product Search <span className="text-rose-500">*</span>
                  </label>

                  <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchMode("manual");
                        setProductSearch("");
                        setSelectedProduct(null);
                        setStockForm((current) => ({
                          ...current,
                          productId: "",
                        }));
                        setShowProductDropdown(true);
                      }}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                        searchMode === "manual"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Manual Search
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchMode("barcode");
                        setProductSearch("");
                        setSelectedProduct(null);
                        setStockForm((current) => ({
                          ...current,
                          productId: "",
                        }));
                        setShowProductDropdown(true);
                      }}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                        searchMode === "barcode"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Barcode / SKU
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <input
                    id="stock-product-search"
                    type="search"
                    autoComplete="off"
                    className={`${inputClass} pr-12`}
                    placeholder={
                      searchMode === "barcode"
                        ? "Scan or enter barcode / SKU..."
                        : "Search product name, SKU or barcode..."
                    }
                    value={productSearch}
                    onChange={(event) => {
                      setProductSearch(event.target.value);
                      setSelectedProduct(null);
                      setStockForm((current) => ({
                        ...current,
                        productId: "",
                      }));
                      setShowProductDropdown(true);
                    }}
                    onFocus={() => setShowProductDropdown(true)}
                    onKeyDown={handleBarcodeSearch}
                    disabled={!warehouseId || saving}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setProductSearch("");
                      setSelectedProduct(null);
                      setStockForm((current) => ({
                        ...current,
                        productId: "",
                      }));
                      setShowProductDropdown(true);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear product search"
                  >
                    Clear
                  </button>
                </div>

                {showProductDropdown && !selectedProduct && (
                  <div className="absolute left-0 right-0 z-30 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                    {filteredProducts.length === 0 ? (
                      <div className="p-5 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          No matching products
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Try another product name, SKU or barcode.
                        </p>
                      </div>
                    ) : (
                      filteredProducts.map((product) => (
                        <button
                          key={productId(product)}
                          type="button"
                          onClick={() => selectProduct(product)}
                          className="flex w-full items-center justify-between gap-4 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-blue-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-800">
                              {productName(product)}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span>
                                SKU: {productSku(product) || "N/A"}
                              </span>
                              {productBarcode(product) && (
                                <span>
                                  Barcode: {productBarcode(product)}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                            Select
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {selectedProduct && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Selected Product
                      </p>
                      <p className="mt-1 truncate text-sm font-bold text-slate-900">
                        {productName(selectedProduct)}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        SKU: {productSku(selectedProduct) || "N/A"}
                        {productBarcode(selectedProduct)
                          ? ` · Barcode: ${productBarcode(selectedProduct)}`
                          : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelectedProduct}
                      className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      Change Product
                    </button>
                  </div>
                )}
              </div>

              {/* STOCK LOCATION AND QUANTITY */}
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <label htmlFor="stock-rack" className={labelClass}>
                    Rack <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="stock-rack"
                    className={inputClass}
                    value={stockForm.rackId}
                    onChange={(event) =>
                      setStockForm((current) => ({
                        ...current,
                        rackId: event.target.value,
                        binId: "",
                      }))
                    }
                    required
                    disabled={!warehouseId || saving}
                  >
                    <option value="">Select rack</option>
                    {activeRacks.map((rack) => (
                      <option key={rack.id} value={rack.id}>
                        {rack.code} - {rack.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="stock-bin" className={labelClass}>
                    Bin <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="stock-bin"
                    className={inputClass}
                    value={stockForm.binId}
                    onChange={(event) =>
                      setStockForm((current) => ({
                        ...current,
                        binId: event.target.value,
                      }))
                    }
                    required
                    disabled={!stockForm.rackId || saving}
                  >
                    <option value="">Select bin</option>
                    {availableBins.map((bin) => (
                      <option key={bin.id} value={bin.id}>
                        {bin.code}
                        {bin.name ? ` - ${bin.name}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="stock-quantity" className={labelClass}>
                    Quantity <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="stock-quantity"
                    type="number"
                    min="0.001"
                    max="99999999999"
                    step="0.001"
                    className={inputClass}
                    placeholder="Enter quantity"
                    value={stockForm.quantity}
                    onChange={(event) =>
                      setStockForm((current) => ({
                        ...current,
                        quantity: event.target.value,
                      }))
                    }
                    required
                    disabled={!warehouseId || saving}
                  />
                </div>

                <div>
                  <label htmlFor="stock-notes" className={labelClass}>
                    Notes
                  </label>
                  <input
                    id="stock-notes"
                    className={inputClass}
                    placeholder="Optional notes"
                    value={stockForm.notes}
                    onChange={(event) =>
                      setStockForm((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    maxLength={5000}
                    disabled={!warehouseId || saving}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  className={primaryButton}
                  disabled={
                    saving ||
                    !warehouseId ||
                    !stockForm.productId ||
                    !stockForm.rackId ||
                    !stockForm.binId
                  }
                >
                  {saving ? "Processing..." : "Add Stock"}
                </button>

                <button
                  type="button"
                  onClick={resetStock}
                  className={secondaryButton}
                  disabled={saving}
                >
                  Clear Form
                </button>
              </div>
            </form>
          </section>
        )}

        {/* RACK AND BIN DIRECTORY */}
        <section className={sectionClass}>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  Rack and Bin Directory
                </h2>
                <span className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {filteredRacks.length}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                View and search warehouse storage locations.
                {canUpdate
                  ? " You can also edit and change their status."
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={refreshing || !warehouseId}
              className={secondaryButton}
            >
              {refreshing ? "Refreshing..." : "Refresh Data"}
            </button>
          </div>

          {/* DIRECTORY SEARCH */}
          <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-[1fr_220px] sm:px-7">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by rack code, rack name or bin..."
              className={inputClass}
              disabled={!warehouseId}
            />
            <div className="flex items-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              {filteredRacks.length} matching racks
            </div>
          </div>

          {/* DIRECTORY CONTENT */}
          {loading ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-4 w-1/3 rounded bg-slate-200" />
                  <div className="mt-4 h-3 w-1/2 rounded bg-slate-200" />
                  <div className="mt-5 h-16 rounded-lg bg-slate-100" />
                </div>
              ))}
            </div>
          ) : !warehouseId ? (
            <div className="px-5 py-16 text-center">
              <h3 className="text-base font-bold text-slate-900">
                Select a Warehouse
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Choose a warehouse above to view its racks and bins.
              </p>
            </div>
          ) : filteredRacks.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <h3 className="text-base font-bold text-slate-900">
                {search
                  ? "No Matching Locations Found"
                  : "No Racks Created Yet"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {search
                  ? "Try another rack code, rack name or bin search."
                  : canCreate
                    ? "Use the Create New Rack form above to add your first rack."
                    : "There are no racks in this warehouse yet."}
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className={`${secondaryButton} mt-5`}
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4 p-4 sm:p-6">
              {filteredRacks.map((rack) => (
                <article
                  key={rack.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-md"
                >
                  {/* RACK HEADER */}
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-base font-bold text-slate-900">
                          {rack.code} - {rack.name}
                        </h3>
                        <StatusBadge active={rack.is_active} />
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {rack.bins?.length || 0} storage bins
                      </p>
                    </div>

                    {canUpdate && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => editRack(rack)}
                          disabled={saving || busyId !== null}
                          className={secondaryButton}
                        >
                          Edit Rack
                        </button>

                        <button
                          type="button"
                          onClick={() => updateStatus("rack", rack)}
                          disabled={saving || busyId !== null}
                          className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            rack.is_active
                              ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                              : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                          }`}
                        >
                          {busyId === String(rack.id)
                            ? "Updating..."
                            : rack.is_active
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* BIN DIRECTORY */}
                  <div className="p-4 sm:p-5">
                    {!rack.bins?.length ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-7 text-center">
                        <h4 className="text-sm font-semibold text-slate-800">
                          No Bins Available
                        </h4>
                        <p className="mt-1 text-sm text-slate-500">
                          This rack does not have any storage bins yet.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {rack.bins.map((bin) => (
                          <div
                            key={bin.id}
                            className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900">
                                {bin.code}
                              </p>
                              <p className="mt-1 truncate text-sm text-slate-500">
                                {bin.name || "No description provided"}
                              </p>
                              <div className="mt-3">
                                <StatusBadge active={bin.is_active} />
                              </div>
                            </div>

                            {canUpdate && (
                              <div className="flex shrink-0 flex-col gap-2">
                                <button
                                  type="button"
                                  onClick={() => editBin(bin)}
                                  disabled={saving || busyId !== null}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() => updateStatus("bin", bin)}
                                  disabled={saving || busyId !== null}
                                  className={`rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                                    bin.is_active
                                      ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                      : "border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                                  }`}
                                >
                                  {busyId === String(bin.id)
                                    ? "Updating..."
                                    : bin.is_active
                                      ? "Deactivate"
                                      : "Activate"}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* DIRECTORY FOOTER */}
          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
            <p className="text-xs font-medium text-slate-500">
              Showing{" "}
              <span className="font-bold text-slate-800">
                {filteredRacks.length}
              </span>{" "}
              of{" "}
              <span className="font-bold text-slate-800">{racks.length}</span>{" "}
              racks
            </p>
            <p className="text-xs text-slate-400">
              Warehouse Location Management
            </p>
          </div>
        </section>

        {/* PAGE FOOTER */}
        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
          <p className="text-xs text-slate-400">
            Manage warehouses, racks, bins and stock availability.
          </p>
          <Link
            href="/dashboard/warehouses"
            className="text-xs font-semibold text-blue-700 transition hover:text-blue-900"
          >
            Back to Warehouse
          </Link>
        </footer>
      </div>
    </main>
  );
}