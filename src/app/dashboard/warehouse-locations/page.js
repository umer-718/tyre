"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

/* =========================================================
   DEFAULT VALUES
========================================================= */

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

/* =========================================================
   STYLES
========================================================= */

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const dangerButton =
  "inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50";

const sectionClass =
  "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";

const labelClass = "mb-1.5 block text-xs font-semibold text-slate-600";

/* =========================================================
   REUSABLE COMPONENTS
========================================================= */

function SectionHeading({ title, description, action }) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function Field({ label, required, optional, children, hint }) {
  return (
    <div className="min-w-0">
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
        {optional && (
          <span className="ml-1 font-normal text-slate-400">(Optional)</span>
        )}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function StatCard({ title, value, description, color = "blue" }) {
  const colors = {
    blue: "border-blue-100 bg-blue-50",
    emerald: "border-emerald-100 bg-emerald-50",
    amber: "border-amber-100 bg-amber-50",
    slate: "border-slate-200 bg-slate-50",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{description}</p>
        </div>
        <div
          className={`h-10 w-10 shrink-0 rounded-xl border ${
            colors[color] || colors.blue
          }`}
        />
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide ${
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-500"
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
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <p className="min-w-0 leading-5">{children}</p>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold opacity-70 hover:bg-white/70 hover:opacity-100"
      >
        Dismiss
      </button>
    </div>
  );
}

function EmptyState({ title, description, action }) {
  return (
    <div className="px-5 py-12 text-center">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-slate-500">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* =========================================================
   PRODUCT HELPERS
========================================================= */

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
    (item) => item.module_key === moduleKey && item.action === action
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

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

  const [canView, setCanView] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [canUpdate, setCanUpdate] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [canReceiveStock, setCanReceiveStock] = useState(false);

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const [showWarehouseForm, setShowWarehouseForm] = useState(false);
  const [showRackForm, setShowRackForm] = useState(false);
  const [showBinForm, setShowBinForm] = useState(false);
  const [showStockForm, setShowStockForm] = useState(false);

  /* =======================================================
     DATA LOADING
  ======================================================= */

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
      throw new Error(
        data.message || "Unable to load warehouse locations."
      );
    }

    setRacks(data.racks || []);
  }, []);

  const loadProducts = useCallback(async () => {
    const response = await fetch("/api/inventory?limit=all", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message || "Unable to load inventory products."
      );
    }

    setProducts(getProducts(data));
  }, []);

  /* =======================================================
     INITIALIZE PERMISSIONS AND WAREHOUSES
  ======================================================= */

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
        setWarehouseId(
          available.length > 0 ? String(available[0].id) : ""
        );

        if (receive) {
          try {
            await loadProducts();
          } catch (productError) {
            if (!cancelled) {
              setError(
                productError.message ||
                  "Unable to load inventory products."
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

  /* =======================================================
     LOAD LOCATIONS ON WAREHOUSE CHANGE
  ======================================================= */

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

  /* =======================================================
     CLOSE PRODUCT DROPDOWN
  ======================================================= */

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

  /* =======================================================
     DERIVED DATA
  ======================================================= */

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
    () =>
      racks.find(
        (rack) => String(rack.id) === String(stockForm.rackId)
      ),
    [racks, stockForm.rackId]
  );

  const availableBins =
    selectedRack?.bins?.filter((bin) => bin.is_active) || [];

  const selectedWarehouse = warehouses.find(
    (warehouse) => String(warehouse.id) === String(warehouseId)
  );

  /* =======================================================
     RESET HELPERS
  ======================================================= */

  function resetRack() {
    setRackForm(emptyRack);
    setEditingRackId(null);
    setShowRackForm(false);
  }

  function resetBin() {
    setBinForm(emptyBin);
    setEditingBinId(null);
    setSelectedRackId("");
    setShowBinForm(false);
  }

  function resetStock() {
    setStockForm(emptyStock);
    setSelectedProduct(null);
    setProductSearch("");
    setShowProductDropdown(false);
    setSearchMode("manual");
  }

  /* =======================================================
     PRODUCT SELECTION
  ======================================================= */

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
      setError("");
    } else {
      setShowProductDropdown(true);
      setError(
        "No exact SKU or barcode match found. Select a product below."
      );
    }
  }

  /* =======================================================
     CREATE WAREHOUSE
  ======================================================= */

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
      setShowWarehouseForm(false);
      setMessage(data.message || "Warehouse created successfully.");
    } catch (err) {
      setError(err.message || "Unable to create warehouse.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     CREATE / UPDATE RACK
  ======================================================= */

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

  /* =======================================================
     CREATE / UPDATE BIN
  ======================================================= */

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

  /* =======================================================
     RECEIVE STOCK
  ======================================================= */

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
      setError(
        "Enter a valid quantity greater than zero (up to 3 decimals)."
      );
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
      setShowStockForm(false);

      await loadLocations(warehouseId);
      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to add stock.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     UPDATE RACK / BIN STATUS
  ======================================================= */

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
        throw new Error(
          data.message || `Unable to update ${label} status.`
        );
      }

      setMessage(data.message || `${label} status updated successfully.`);
      await loadLocations(warehouseId);
    } catch (err) {
      setError(err.message || `Unable to update ${label} status.`);
    } finally {
      setBusyId(null);
    }
  }

  /* =======================================================
     EDIT RACK / BIN
  ======================================================= */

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

    setShowRackForm(true);

    setTimeout(() => {
      document
        .getElementById("rack-form")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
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

    setShowBinForm(true);

    setTimeout(() => {
      document
        .getElementById("bin-form")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }

  /* =======================================================
     REFRESH
  ======================================================= */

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
      setMessage("Warehouse locations refreshed.");
    } catch (err) {
      setError(err.message || "Unable to refresh data.");
    } finally {
      setRefreshing(false);
    }
  }

  /* =======================================================
     LOADING / ACCESS STATES
  ======================================================= */

  if (permissionLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-semibold text-slate-800">
            Loading warehouse data
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Checking permissions and storage locations...
          </p>
        </div>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Access Denied
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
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

  /* =========================================================
     PAGE UI
  ========================================================= */

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 text-slate-800 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-7xl space-y-5">

        {/* PAGE HEADER */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Warehouse Locations
              </h1>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                MANAGEMENT
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Manage warehouses, storage racks, bins and stock receiving.
            </p>
          </div>

          <Link href="/dashboard/warehouses" className={secondaryButton}>
            Back to Warehouses
          </Link>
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

        {/* WAREHOUSE SELECTOR */}

        <section className={sectionClass}>
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="warehouse-select"
                className="mb-1 block text-xs font-bold text-slate-600"
              >
                CURRENT WAREHOUSE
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
                className={`${inputClass} max-w-xl font-semibold`}
                disabled={warehouses.length === 0}
              >
                <option value="">Select warehouse</option>

                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.code})
                    {!warehouse.is_active ? " - INACTIVE" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {canCreate && (
                <button
                  type="button"
                  onClick={() => {
                    setShowWarehouseForm((value) => !value);
                    setShowRackForm(false);
                    setShowBinForm(false);
                    setShowStockForm(false);
                  }}
                  className={secondaryButton}
                >
                  New Warehouse
                </button>
              )}

              {canCreate && warehouseId && (
                <button
                  type="button"
                  onClick={() => {
                    resetRack();
                    resetBin();
                    setShowRackForm(true);
                    setShowBinForm(false);
                    setShowWarehouseForm(false);
                    setShowStockForm(false);
                  }}
                  className={primaryButton}
                >
                  Add Rack
                </button>
              )}
            </div>
          </div>

          {selectedWarehouse && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
              <span>
                <strong className="text-slate-700">Warehouse:</strong>{" "}
                {selectedWarehouse.name}
              </span>

              <span>
                <strong className="text-slate-700">Code:</strong>{" "}
                {selectedWarehouse.code}
              </span>

              <span>
                <strong className="text-slate-700">Status:</strong>{" "}
                {selectedWarehouse.is_active ? "Active" : "Inactive"}
              </span>
            </div>
          )}

          {!warehouseId && warehouses.length === 0 && (
            <div className="border-t border-slate-100 px-5 py-5">
              <p className="text-sm text-amber-700">
                No warehouses are currently available.
                {canCreate
                  ? " Create your first warehouse below."
                  : " Contact your administrator if you need access."}
              </p>
            </div>
          )}
        </section>

        {/* CREATE WAREHOUSE FORM */}

        {canCreate && showWarehouseForm && (
          <section className={sectionClass}>
            <SectionHeading
              title="Register New Warehouse"
              description="Enter the basic details for your new warehouse."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setShowWarehouseForm(false);
                    setWarehouseForm(emptyWarehouse);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Close
                </button>
              }
            />

            <form
              onSubmit={submitWarehouse}
              className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
            >
              <Field label="Warehouse Name" required>
                <input
                  className={inputClass}
                  placeholder="e.g. Main Warehouse"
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
              </Field>

              <Field label="Warehouse Code" required>
                <input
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
              </Field>

              <div className="sm:col-span-2">
                <Field label="Address" optional>
                  <input
                    className={inputClass}
                    placeholder="Enter warehouse address"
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
                </Field>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => {
                    setShowWarehouseForm(false);
                    setWarehouseForm(emptyWarehouse);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={primaryButton}
                  disabled={saving}
                >
                  {saving ? "Creating..." : "Create Warehouse"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STATISTICS */}

        

        {/* QUICK ACTIONS */}

        {warehouseId && (
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  resetRack();
                  setShowRackForm((value) => !value);
                  setShowBinForm(false);
                  setShowStockForm(false);
                }}
                className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 text-left transition hover:border-blue-300 hover:shadow-sm ${
                  showRackForm
                    ? "border-blue-300 ring-2 ring-blue-500/10"
                    : "border-slate-200"
                }`}
              >
                <span>
                  <span className="block text-sm font-bold text-slate-800">
                    Create Rack
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Add a storage rack
                  </span>
                </span>
                <span className="text-xs font-semibold text-blue-700">
                  Create
                </span>
              </button>
            )}

            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  resetBin();
                  setShowBinForm((value) => !value);
                  setShowRackForm(false);
                  setShowStockForm(false);
                }}
                className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 text-left transition hover:border-blue-300 hover:shadow-sm ${
                  showBinForm
                    ? "border-blue-300 ring-2 ring-blue-500/10"
                    : "border-slate-200"
                }`}
              >
                <span>
                  <span className="block text-sm font-bold text-slate-800">
                    Create Bin
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Add a bin inside a rack
                  </span>
                </span>
                <span className="text-xs font-semibold text-blue-700">
                  Create
                </span>
              </button>
            )}

            {canReceiveStock && (
              <button
                type="button"
                onClick={() => {
                  setShowStockForm((value) => !value);
                  setShowRackForm(false);
                  setShowBinForm(false);
                }}
                className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 text-left transition hover:border-emerald-300 hover:shadow-sm ${
                  showStockForm
                    ? "border-emerald-300 ring-2 ring-emerald-500/10"
                    : "border-slate-200"
                }`}
              >
                <span>
                  <span className="block text-sm font-bold text-slate-800">
                    Receive Stock
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Add inventory to a bin
                  </span>
                </span>
                <span className="text-xs font-semibold text-emerald-700">
                  Receive
                </span>
              </button>
            )}
          </section>
        )}

        {/* RACK FORM */}

        {(canCreate || (editingRackId && canUpdate)) &&
          showRackForm && (
            <section id="rack-form" className={sectionClass}>
              <SectionHeading
                title={editingRackId ? "Update Rack" : "Create New Rack"}
                description={
                  editingRackId
                    ? "Update the selected rack information."
                    : "Create a rack inside the selected warehouse."
                }
                action={
                  <button
                    type="button"
                    onClick={resetRack}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Close
                  </button>
                }
              />

              <form
                onSubmit={submitRack}
                className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
              >
                <Field label="Rack Code" required>
                  <input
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
                </Field>

                <Field label="Rack Name" required>
                  <input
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
                </Field>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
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

                  <button
                    type="button"
                    onClick={resetRack}
                    className={secondaryButton}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

        {/* BIN FORM */}

        {(canCreate || (editingBinId && canUpdate)) && showBinForm && (
          <section id="bin-form" className={sectionClass}>
            <SectionHeading
              title={editingBinId ? "Update Bin" : "Create New Bin"}
              description="Select the parent rack and enter the bin details."
              action={
                <button
                  type="button"
                  onClick={resetBin}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Close
                </button>
              }
            />

            <form
              onSubmit={submitBin}
              className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
            >
              <div className="sm:col-span-2">
                <Field label="Parent Rack" required>
                  <select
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
                    <option value="">Select parent rack</option>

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
                </Field>
              </div>

              <Field label="Bin Code" required>
                <input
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
              </Field>

              <Field label="Bin Name" optional>
                <input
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
              </Field>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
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

                <button
                  type="button"
                  onClick={resetBin}
                  className={secondaryButton}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* RECEIVE STOCK FORM */}

        {canReceiveStock && showStockForm && (
          <section className={sectionClass}>
            <SectionHeading
              title="Receive Stock"
              description="Select a product, storage location and quantity to receive inventory."
              action={
                <button
                  type="button"
                  onClick={() => {
                    resetStock();
                    setShowStockForm(false);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Close
                </button>
              }
            />

            <form onSubmit={submitStock} className="space-y-5 p-4 sm:p-5">
              {/* PRODUCT SEARCH */}

              <div ref={productSearchContainerRef} className="relative">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <Field label="Select Product" required>
                    <span className="text-xs font-normal text-slate-400">
                      Search by name, SKU or barcode.
                    </span>
                  </Field>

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
                    type="search"
                    autoComplete="off"
                    className={`${inputClass} pr-16`}
                    placeholder={
                      searchMode === "barcode"
                        ? "Scan or enter barcode / SKU and press Enter..."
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
                  <div className="absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                    {filteredProducts.length === 0 ? (
                      <div className="p-5 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          No matching products
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Try another name, SKU or barcode.
                        </p>
                      </div>
                    ) : (
                      filteredProducts.map((product) => (
                        <button
                          key={productId(product)}
                          type="button"
                          onClick={() => selectProduct(product)}
                          className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-blue-50"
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
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Selected Product
                      </p>

                      <p className="mt-1 truncate text-sm font-bold text-slate-900">
                        {productName(selectedProduct)}
                      </p>

                      <p className="mt-1 text-xs text-slate-600">
                        SKU: {productSku(selectedProduct) || "N/A"}
                        {productBarcode(selectedProduct)
                          ? ` | Barcode: ${productBarcode(selectedProduct)}`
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

              {/* LOCATION */}

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Storage Location
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Rack" required>
                    <select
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
                  </Field>

                  <Field label="Bin" required>
                    <select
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
                  </Field>
                </div>
              </div>

              {/* QUANTITY AND NOTES */}

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Stock Details
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Quantity"
                    required
                    hint="Up to 3 decimal places."
                  >
                    <input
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
                  </Field>

                  <Field label="Notes" optional>
                    <input
                      className={inputClass}
                      placeholder="Optional receiving notes"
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
                  </Field>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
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
                  {saving ? "Processing..." : "Receive Stock"}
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
          <SectionHeading
            title="Storage Directory"
            description="Browse racks and their bins inside the selected warehouse."
            action={
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing || !warehouseId}
                className={secondaryButton}
              >
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            }
          />

          {/* SEARCH BAR */}

          <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div className="flex-1">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search rack code, rack name or bin..."
                className={inputClass}
                disabled={!warehouseId}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 sm:min-w-40">
              <span>Matching racks</span>
              <strong className="text-sm text-slate-900">
                {filteredRacks.length}
              </strong>
            </div>

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                Clear Search
              </button>
            )}
          </div>

          {/* DIRECTORY CONTENT */}

          {!warehouseId ? (
            <EmptyState
              title="Select a Warehouse"
              description="Choose a warehouse above to view its racks and bins."
            />
          ) : filteredRacks.length === 0 ? (
            <EmptyState
              title={
                search
                  ? "No Matching Locations Found"
                  : "No Racks Created Yet"
              }
              description={
                search
                  ? "Try another rack code, rack name or bin search."
                  : canCreate
                    ? "Create your first rack using the Add Rack action above."
                    : "There are no racks in this warehouse yet."
              }
              action={
                search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className={secondaryButton}
                  >
                    Clear Search
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="space-y-3 p-3 sm:p-4">
              {filteredRacks.map((rack) => (
                <article
                  key={rack.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-200"
                >
                  {/* RACK HEADER */}

                  <div className="flex flex-col justify-between gap-3 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {rack.code} - {rack.name}
                        </h3>
                        <StatusBadge active={rack.is_active} />
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        {rack.bins?.length || 0} storage bins
                      </p>
                    </div>

                    {canUpdate && (
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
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
                          className={
                            rack.is_active ? dangerButton : secondaryButton
                          }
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

                  <div className="border-t border-slate-100 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Storage Bins
                      </h4>

                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                        {rack.bins?.length || 0} BINS
                      </span>
                    </div>

                    {!rack.bins?.length ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          No bins available
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          This rack does not have any storage bins yet.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {rack.bins.map((bin) => (
                          <div
                            key={bin.id}
                            className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-blue-200 hover:bg-blue-50/20"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {bin.code}
                              </p>

                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {bin.name || "No description"}
                              </p>

                              <div className="mt-2">
                                <StatusBadge active={bin.is_active} />
                              </div>
                            </div>

                            {canUpdate && (
                              <div className="flex shrink-0 flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => editBin(bin)}
                                  disabled={saving || busyId !== null}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() => updateStatus("bin", bin)}
                                  disabled={saving || busyId !== null}
                                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
                                    bin.is_active
                                      ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                      : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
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

          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <strong className="text-slate-800">
                {filteredRacks.length}
              </strong>{" "}
              of{" "}
              <strong className="text-slate-800">{racks.length}</strong>{" "}
              racks
              <span className="mx-2 text-slate-300">|</span>
              <strong className="text-slate-800">{stats.totalBins}</strong>{" "}
              total bins
            </p>

            <p className="text-[11px] text-slate-400">
              Warehouse Location Management
            </p>
          </div>
        </section>

        {/* FOOTER */}

        <footer className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <p className="text-xs text-slate-400">
            TYRE ERP | Warehouse and Storage Management
          </p>

          <Link
            href="/dashboard/warehouses"
            className="text-xs font-semibold text-blue-700 transition hover:text-blue-900"
          >
            Back to Warehouse Management
          </Link>
        </footer>
      </div>
    </main>
  );
}