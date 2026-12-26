
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const emptyForm = { name: "", code: "", address: "" };
const emptyRackForm = { code: "", name: "" };
const emptyBinForm = { rackId: "", code: "", name: "" };

const emptyStockForm = {
  productId: "",
  warehouseId: "",
  rackId: "",
  binId: "",
  quantity: "",
  reference: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const operationButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

function Alert({ type, children, onClose }) {
  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <div
      role="alert"
      className={`mb-5 flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5 text-sm ${styles}`}
    >
      <p>{children}</p>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-lg px-2 py-1 font-bold opacity-70 hover:bg-black/5"
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

function Modal({
  title,
  description,
  onClose,
  children,
  width = "max-w-3xl",
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`my-auto w-full ${width} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-sm text-slate-500">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-xl font-semibold text-slate-500 hover:bg-slate-100"
            aria-label="Close popup"
          >
            ×
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5 sm:p-7">
          {children}
        </div>
      </section>
    </div>
  );
}

function getProducts(data) {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.inventory)) return data.inventory;
  if (Array.isArray(data?.results)) return data.results;

  if (Array.isArray(data?.data?.products)) {
    return data.data.products;
  }

  if (Array.isArray(data?.data?.items)) {
    return data.data.items;
  }

  if (Array.isArray(data?.data?.inventory)) {
    return data.data.inventory;
  }

  return [];
}

function productName(product) {
  return (
    product.name ||
    product.product_name ||
    product.item_name ||
    product.title ||
    "Unnamed product"
  );
}

function productSku(product) {
  return product.sku || product.product_sku || product.code || "";
}

function productBarcode(product) {
  return product.barcode || product.bar_code || "";
}

function productId(product) {
  return product.id || product.product_id;
}

function productCreatedAt(product) {
  return (
    product.created_at ||
    product.createdAt ||
    product.created_on ||
    product.date_created ||
    null
  );
}

function productTimestamp(product) {
  const date = productCreatedAt(product);

  if (!date) return 0;

  const timestamp = new Date(date).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [canView, setCanView] = useState(false);
const [canCreate, setCanCreate] = useState(false);
const [canUpdate, setCanUpdate] = useState(false);
const [canDelete, setCanDelete] = useState(false);
const [canReceiveStock, setCanReceiveStock] = useState(false);
const [permissionLoading, setPermissionLoading] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [activePopup, setActivePopup] = useState("");

  // Rack and bin state
  const [locationWarehouse, setLocationWarehouse] = useState(null);
  const [racks, setRacks] = useState([]);
  const [rackForm, setRackForm] = useState(emptyRackForm);
  const [binForm, setBinForm] = useState(emptyBinForm);

  const [locationLoading, setLocationLoading] = useState(false);
  const [locationSaving, setLocationSaving] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [locationMessage, setLocationMessage] = useState("");

  // Stock state
  const [stockForm, setStockForm] = useState(emptyStockForm);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);

  const [productSearch, setProductSearch] = useState("");
  const [searchMode, setSearchMode] = useState("manual");
  const [stockSaving, setStockSaving] = useState(false);
  const [stockError, setStockError] = useState("");
  const [stockMessage, setStockMessage] = useState("");
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  // Product search and dropdown container.
  // Used to detect clicks outside the product search area.
  const productSearchContainerRef = useRef(null);

  // =========================================================
  // CLOSE PRODUCT DROPDOWN WHEN CLICKING OUTSIDE
  // =========================================================

  useEffect(() => {
    function handleOutsideClick(event) {
      const container = productSearchContainerRef.current;

      if (container && !container.contains(event.target)) {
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

  // =========================================================
  // SELECTED EXISTING WAREHOUSE
  // =========================================================

  const selectedWarehouse = useMemo(
    () =>
      warehouses.find(
        (warehouse) =>
          String(warehouse.id) === String(selectedWarehouseId)
      ) || null,
    [warehouses, selectedWarehouseId]
  );

  // =========================================================
  // LOAD WAREHOUSES
  // =========================================================

  const loadWarehouses = useCallback(async () => {
    try {
      const response = await fetch("/api/warehouses", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load warehouses."
        );
      }

      const loadedWarehouses = data.warehouses || [];

      setWarehouses(loadedWarehouses);

      setSelectedWarehouseId((current) => {
        if (
          current &&
          loadedWarehouses.some(
            (item) => String(item.id) === String(current)
          )
        ) {
          return current;
        }

        const firstActive = loadedWarehouses.find(
          (item) => item.is_active
        );

        return firstActive ? String(firstActive.id) : "";
      });

      return loadedWarehouses;
    } catch (err) {
      setError(err.message || "Unable to load warehouses.");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  let cancelled = false;

  async function initialize() {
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

      const hasPermission = (moduleKey, action) =>
        permissions.some(
          (item) =>
            item.module_key === moduleKey &&
            item.action === action
        );

      const warehouseView = hasPermission("warehouses", "view");
      const warehouseCreate = hasPermission("warehouses", "create");
      const warehouseUpdate = hasPermission("warehouses", "update");
      const warehouseDelete = hasPermission("warehouses", "delete");

      // Stock receiving belongs to inventory operations.
      const inventoryCreate = hasPermission("inventory", "create");

      if (cancelled) return;

      setCanView(warehouseView);
      setCanCreate(warehouseCreate);
      setCanUpdate(warehouseUpdate);
      setCanDelete(warehouseDelete);
      setCanReceiveStock(inventoryCreate);

      if (!warehouseView) {
        throw new Error(
          "You do not have permission to view warehouse management."
        );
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

      const loadedWarehouses = warehouseData.warehouses || [];

      setWarehouses(loadedWarehouses);

      const firstActive = loadedWarehouses.find(
        (item) => item.is_active
      );

      if (firstActive) {
        setSelectedWarehouseId(String(firstActive.id));
      }
    } catch (err) {
      if (!cancelled) {
        setError(err.message || "Unable to initialize warehouse management.");
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
        setPermissionLoading(false);
      }
    }
  }

  initialize();

  return () => {
    cancelled = true;
  };
}, []);

  // =========================================================
  // FILTER WAREHOUSES
  // =========================================================

  const filteredWarehouses = useMemo(() => {
    const term = search.trim().toLowerCase();

    return warehouses.filter((warehouse) => {
      const matchesSearch =
        !term ||
        String(warehouse.name || "").toLowerCase().includes(term) ||
        String(warehouse.code || "").toLowerCase().includes(term) ||
        String(warehouse.address || "").toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && warehouse.is_active) ||
        (statusFilter === "INACTIVE" && !warehouse.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [warehouses, search, statusFilter]);

  // =========================================================
  // WAREHOUSE FORM
  // =========================================================

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setMessage("");
  }

  function startEdit(warehouse) {
    setEditingId(String(warehouse.id));
    setSelectedWarehouseId(String(warehouse.id));

    setForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      address: warehouse.address || "",
    });

    setError("");
    setMessage("");

    document
      .getElementById("warehouse-form")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const editing = Boolean(editingId);

      const response = await fetch(
        editing
          ? `/api/warehouses/${editingId}`
          : "/api/warehouses",
        {
          method: editing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save warehouse."
        );
      }

      setMessage(
        data.message || "Warehouse saved successfully."
      );

      resetForm();
      await loadWarehouses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // =========================================================
  // WAREHOUSE OPERATIONS
  // =========================================================

  function handleWarehouseOperation(operation) {
  setError("");
  setMessage("");

  if (!selectedWarehouse) {
    setError("Please select an existing warehouse first.");
    return;
  }

  if (!selectedWarehouse.is_active) {
    setError(
      "This warehouse is inactive. Activate it before managing racks, bins or stock."
    );
    return;
  }

  if (operation === "racks" || operation === "bins") {
    if (!canView) {
      setError("You do not have permission to view warehouse locations.");
      return;
    }

    openLocationManager(
      selectedWarehouse,
      operation === "bins" ? "bins" : "racks"
    );

    return;
  }

  if (operation === "stock") {
    if (!canReceiveStock) {
      setError("You do not have permission to receive inventory stock.");
      return;
    }

    openStockPopup(selectedWarehouse);
  }
}

  async function toggleStatus(warehouse) {
    if (busyId !== null) return;

    const nextStatus = !warehouse.is_active;
    const action = nextStatus ? "activate" : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${warehouse.name}?`
      )
    ) {
      return;
    }

    setBusyId(warehouse.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/warehouses/${warehouse.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Unable to ${action} warehouse.`
        );
      }

      setMessage(
        data.message || `Warehouse ${action}d successfully.`
      );

      await loadWarehouses();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  // =========================================================
  // RACKS AND BINS
  // =========================================================

  async function loadWarehouseLocations(warehouseId) {
    setLocationLoading(true);
    setLocationError("");

    try {
      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(
          warehouseId
        )}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load racks and bins."
        );
      }

      setRacks(data.racks || []);
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocationLoading(false);
    }
  }

  function openLocationManager(warehouse, section = "racks") {
    if (!warehouse?.id) return;

    setLocationWarehouse(warehouse);
    setSelectedWarehouseId(String(warehouse.id));

    setRacks([]);
    setRackForm(emptyRackForm);
    setBinForm(emptyBinForm);

    setLocationError("");
    setLocationMessage("");

    setActivePopup(section === "bins" ? "bins" : "locations");

    loadWarehouseLocations(warehouse.id);
  }

  async function createRack(event) {
    event.preventDefault();

    if (!locationWarehouse || locationSaving || !canCreate) {
      return;
    }

    setLocationSaving(true);
    setLocationError("");
    setLocationMessage("");

    try {
      const response = await fetch("/api/warehouse-locations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          warehouseId: Number(locationWarehouse.id),
          code: rackForm.code.trim(),
          name: rackForm.name.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to create rack."
        );
      }

      setRackForm(emptyRackForm);

      setLocationMessage(
        data.message || "Rack created successfully."
      );

      await loadWarehouseLocations(locationWarehouse.id);
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocationSaving(false);
    }
  }

  async function createBin(event) {
    event.preventDefault();

    if (
      !binForm.rackId ||
      locationSaving ||
      !canCreate ||
      !locationWarehouse
    ) {
      return;
    }

    setLocationSaving(true);
    setLocationError("");
    setLocationMessage("");

    try {
      const response = await fetch(
        "/api/warehouse-locations/bins",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rackId: Number(binForm.rackId),
            code: binForm.code.trim(),
            name: binForm.name.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to create bin."
        );
      }

      setBinForm((current) => ({
        ...emptyBinForm,
        rackId: current.rackId,
      }));

      setLocationMessage(
        data.message || "Bin created successfully."
      );

      await loadWarehouseLocations(locationWarehouse.id);
    } catch (err) {
      setLocationError(err.message);
    } finally {
      setLocationSaving(false);
    }
  }

  // =========================================================
  // STOCK RECEIVING - LOAD ALL INVENTORY PRODUCTS
  // =========================================================

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setStockError("");

    try {
      // IMPORTANT:
      // limit=all tells the inventory API to return every
      // matching product instead of its default 20 products.
      const response = await fetch("/api/inventory?limit=all", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to load inventory products."
        );
      }

      const productList = getProducts(data);

      // Sort the complete returned list newest to oldest.
      const sortedProducts = [...productList].sort((a, b) => {
        const dateDifference =
          productTimestamp(b) - productTimestamp(a);

        if (dateDifference !== 0) {
          return dateDifference;
        }

        // Use product ID as a fallback when dates are equal
        // or the API does not return created_at.
        return (
          Number(productId(b) || 0) -
          Number(productId(a) || 0)
        );
      });

      setProducts(sortedProducts);

      if (sortedProducts.length === 0) {
        setStockError("No inventory products were returned.");
      }
    } catch (err) {
      setProducts([]);

      setStockError(
        err.message || "Unable to load inventory products."
      );
    } finally {
      setProductsLoading(false);
    }
  }, []);

  function openStockPopup(warehouse) {
    if (!warehouse?.id) return;

    setSelectedWarehouseId(String(warehouse.id));

    setStockForm({
      ...emptyStockForm,
      warehouseId: String(warehouse.id),
    });

    setProductSearch("");
    setSearchMode("manual");

    setShowProductDropdown(true);

    setStockError("");
    setStockMessage("");
    setRacks([]);

    setActivePopup("stock");

    loadProducts();
    loadStockRacks(warehouse.id);
  }

  function selectProduct(product) {
    const id = productId(product);

    if (!id) {
      setStockError(
        "The selected product does not have a valid ID."
      );
      return;
    }

    setStockForm((current) => ({
      ...current,
      productId: String(id),
    }));

    setProductSearch(
      `${productName(product)}${
        productSku(product) ? ` (${productSku(product)})` : ""
      }`
    );

    setShowProductDropdown(false);
    setStockError("");
  }

  function findProductByCode(code) {
    const term = String(code || "").trim().toLowerCase();

    if (!term) return null;

    return products.find(
      (product) =>
        String(productSku(product)).trim().toLowerCase() === term ||
        String(productBarcode(product)).trim().toLowerCase() === term
    );
  }

  function handleBarcodeSearch(event) {
    if (event.key !== "Enter") return;

    event.preventDefault();

    const found = findProductByCode(productSearch);

    if (found) {
      selectProduct(found);
    } else {
      setStockError(
        "No product found for this SKU or barcode."
      );
    }
  }

  // =========================================================
  // FILTER ALL PRODUCTS
  // =========================================================

  const filteredProducts = useMemo(() => {
  const term = productSearch.trim().toLowerCase();

  if (!term) {
    return products;
  }

  return products.filter((product) => {
    const name = productName(product).toLowerCase();
    const sku = String(productSku(product)).toLowerCase();
    const barcode = String(productBarcode(product)).toLowerCase();

    return (
      name.includes(term) ||
      sku.includes(term) ||
      barcode.includes(term)
    );
  });
}, [products, productSearch]);

  const selectedProduct = products.find(
    (product) =>
      String(productId(product)) === stockForm.productId
  );

  const stockSelectedRack = racks.find(
    (rack) => String(rack.id) === stockForm.rackId
  );

  const stockBins = stockSelectedRack?.bins || [];

  // =========================================================
  // LOAD STOCK RACKS
  // =========================================================

  async function loadStockRacks(warehouseId) {
    if (!warehouseId) {
      setRacks([]);
      return;
    }

    try {
      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(
          warehouseId
        )}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load racks and bins."
        );
      }

      setRacks(data.racks || []);
    } catch (err) {
      setStockError(err.message);
    }
  }

  // =========================================================
  // RECEIVE STOCK
  // =========================================================

  async function handleStockSubmit(event) {
    event.preventDefault();

    if (stockSaving) return;

    setStockError("");
    setStockMessage("");

    if (!stockForm.productId) {
      setStockError("Please select a product.");
      return;
    }

    if (!stockForm.warehouseId) {
      setStockError("Please select a warehouse.");
      return;
    }

    if (!stockForm.rackId) {
      setStockError("Please select a rack.");
      return;
    }

    if (!stockForm.binId) {
      setStockError("Please select a bin.");
      return;
    }

    const quantity = String(stockForm.quantity).trim();

    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(quantity) ||
      Number(quantity) <= 0
    ) {
      setStockError(
        "Enter a valid quantity greater than zero."
      );
      return;
    }

    if (stockForm.reference.length > 150) {
      setStockError("Reference cannot exceed 150 characters.");
      return;
    }

    if (stockForm.notes.length > 5000) {
      setStockError("Notes cannot exceed 5000 characters.");
      return;
    }

    setStockSaving(true);

    try {
      const response = await fetch("/api/inventory/receive", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: Number(stockForm.productId),
          warehouseId: Number(stockForm.warehouseId),
          binId: Number(stockForm.binId),
          quantity,
          requestKey: crypto.randomUUID(),
          reference: stockForm.reference.trim() || undefined,
          notes: stockForm.notes.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to receive stock."
        );
      }

      setStockMessage(
        data.message || "Stock received successfully."
      );

      setStockForm({
        ...emptyStockForm,
        warehouseId: stockForm.warehouseId,
      });

      setProductSearch("");
      setShowProductDropdown(true);
      setRacks([]);

      await loadWarehouses();
    } catch (err) {
      setStockError(err.message);
    } finally {
      setStockSaving(false);
    }
  }

  // =========================================================
  // CLOSE POPUP
  // =========================================================

  function closePopup() {
    if (stockSaving || locationSaving) return;

    setActivePopup("");
    setLocationWarehouse(null);

    setLocationError("");
    setLocationMessage("");
    setStockError("");
    setStockMessage("");
    setShowProductDropdown(false);
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}

        <section>
          <Link href="/dashboard" className={secondaryButton}>
            Back to Dashboard
          </Link>

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Warehouse Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage warehouses, racks, bins and inventory stock.
          </p>
        </section>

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

        {/* CREATE / EDIT WAREHOUSE */}

        {(canCreate || (editingId && canUpdate)) && (
          <section
            id="warehouse-form"
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingId
                      ? "Edit Warehouse"
                      : "Create New Warehouse"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {editingId
                      ? "Update warehouse details."
                      : "Register a new warehouse location."}
                  </p>
                </div>

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className={secondaryButton}
                  >
                    Cancel Editing
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-7">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="warehouse-name"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Warehouse Name *
                  </label>

                  <input
                    id="warehouse-name"
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    required
                    maxLength={150}
                    placeholder="e.g. Main Warehouse"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="warehouse-code"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Warehouse Code *
                  </label>

                  <input
                    id="warehouse-code"
                    name="code"
                    value={form.code}
                    onChange={updateField}
                    required
                    maxLength={30}
                    placeholder="e.g. WH-001"
                    className={`${inputClass} uppercase`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="warehouse-address"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Warehouse Address
                  </label>

                  <textarea
                    id="warehouse-address"
                    name="address"
                    value={form.address}
                    onChange={updateField}
                    rows={3}
                    placeholder="Enter warehouse address..."
                    className={`${inputClass} resize-y`}
                  />
                </div>
              </div>

              {/* WAREHOUSE OPERATIONS */}

              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Warehouse Operations
                </p>

                <div className="mb-4 max-w-xl">
                  <label
                    htmlFor="operation-warehouse"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Select Existing Warehouse
                  </label>

                  <select
                    id="operation-warehouse"
                    value={selectedWarehouseId}
                    onChange={(event) => {
                      setSelectedWarehouseId(event.target.value);
                      setError("");
                      setMessage("");
                    }}
                    className={inputClass}
                  >
                    <option value="">
                      Select an existing warehouse
                    </option>

                    {warehouses.map((warehouse) => (
                      <option
                        key={warehouse.id}
                        value={warehouse.id}
                        disabled={!warehouse.is_active}
                      >
                        {warehouse.name} ({warehouse.code})
                        {!warehouse.is_active ? " - INACTIVE" : ""}
                      </option>
                    ))}
                  </select>

                  {selectedWarehouse && (
                    <p className="mt-2 text-xs font-medium text-emerald-700">
                      Selected: {selectedWarehouse.name} (
                      {selectedWarehouse.code})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  {(editingId ? canUpdate : canCreate) && (
  <button
    type="submit"
    disabled={saving}
    className={primaryButton}
  >
    {saving
      ? "Saving..."
      : editingId
        ? "Update Warehouse"
        : "Create Warehouse"}
  </button>
)}

{canCreate && !editingId && (
  <button
    type="button"
    onClick={() => {
      setForm(emptyForm);
      setError("");
      setMessage("");
    }}
    disabled={saving}
    className={secondaryButton}
  >
    Clear Form
  </button>
)}

                  <button
                    type="button"
                    disabled={
                      saving ||
                      !canCreate ||
                      !selectedWarehouse ||
                      !selectedWarehouse.is_active
                    }
                    onClick={() =>
                      handleWarehouseOperation("racks")
                    }
                    className={operationButton}
                    title="Manage racks in the selected existing warehouse"
                  >
                    Racks
                  </button>

                  <button
                    type="button"
                    disabled={
                      saving ||
                      !canCreate ||
                      !selectedWarehouse ||
                      !selectedWarehouse.is_active
                    }
                    onClick={() =>
                      handleWarehouseOperation("bins")
                    }
                    className={operationButton}
                    title="Manage bins in the selected existing warehouse"
                  >
                    Bins
                  </button>

                  <button
                    type="button"
                    disabled={
                      saving ||
                      !canCreate ||
                      !selectedWarehouse ||
                      !selectedWarehouse.is_active
                    }
                    onClick={() =>
                      handleWarehouseOperation("stock")
                    }
                    className={operationButton}
                    title="Receive stock into the selected existing warehouse"
                  >
                    Stock
                  </button>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  Select an existing warehouse above, then open
                  Racks, Bins or Stock. You do not need to enter
                  warehouse details or click Select / Edit.
                </p>
              </div>
            </form>
          </section>
        )}

        {/* WAREHOUSE DIRECTORY */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Warehouse Directory
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Select a warehouse to manage its racks, bins and stock.
              </p>
            </div>

            <button
              type="button"
              onClick={loadWarehouses}
              disabled={loading}
              className={secondaryButton}
            >
              {loading ? "Refreshing..." : "Refresh Data"}
            </button>
          </div>

          <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-[1fr_220px] sm:px-7">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search warehouse name, code or address..."
              className={inputClass}
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className={inputClass}
            >
              <option value="ALL">All Warehouses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : filteredWarehouses.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <h3 className="font-bold text-slate-800">
                No matching warehouses found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Try another search term or create a warehouse.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">
                      Warehouse
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">
                      Code
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">
                      Address
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">
                      Status
                    </th>

                    <th className="px-6 py-4 text-right text-xs font-bold uppercase text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredWarehouses.map((warehouse) => (
                    <tr
                      key={warehouse.id}
                      className={`transition hover:bg-slate-50 ${
                        String(selectedWarehouseId) ===
                        String(warehouse.id)
                          ? "bg-blue-50/50"
                          : ""
                      }`}
                    >
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-900">
                          {warehouse.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Warehouse #{warehouse.id}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold text-slate-700">
                          {warehouse.code}
                        </span>
                      </td>

                      <td className="max-w-xs px-6 py-4 text-slate-600">
                        {warehouse.address || "No address provided"}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                            warehouse.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {warehouse.is_active ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedWarehouseId(
                                String(warehouse.id)
                              );
                              setError("");
                              setMessage("");
                            }}
                            disabled={
                              !warehouse.is_active || saving
                            }
                            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                          >
                            Select
                          </button>

                          {canUpdate && (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(warehouse)}
                                disabled={
                                  saving || busyId !== null
                                }
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  toggleStatus(warehouse)
                                }
                                disabled={
                                  busyId !== null || saving
                                }
                                className={`rounded-lg px-3 py-2 text-xs font-bold ${
                                  warehouse.is_active
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-emerald-50 text-emerald-700"
                                }`}
                              >
                                {busyId === warehouse.id
                                  ? "Updating..."
                                  : warehouse.is_active
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>
                            </>
                          )}

                          {canCreate && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  openLocationManager(
                                    warehouse,
                                    "racks"
                                  )
                                }
                                disabled={
                                  !warehouse.is_active || saving
                                }
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                              >
                                Racks
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  openLocationManager(
                                    warehouse,
                                    "bins"
                                  )
                                }
                                disabled={
                                  !warehouse.is_active || saving
                                }
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                              >
                                Bins
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  openStockPopup(warehouse)
                                }
                                disabled={
                                  !warehouse.is_active || saving
                                }
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                              >
                                Stock
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-7">
            <p className="text-xs text-slate-500">
              Showing <strong>{filteredWarehouses.length}</strong> of{" "}
              <strong>{warehouses.length}</strong> warehouses
            </p>
          </div>
        </section>
      </div>

      {/* =====================================================
          RACKS AND BINS MODAL
      ===================================================== */}

      {(activePopup === "locations" ||
        activePopup === "bins") &&
        locationWarehouse && (
          <Modal
            title={`Warehouse Storage - ${locationWarehouse.name}`}
            description="Manage racks and bins for this warehouse."
            onClose={closePopup}
            width="max-w-4xl"
          >
            {locationError && (
              <Alert
                type="error"
                onClose={() => setLocationError("")}
              >
                {locationError}
              </Alert>
            )}

            {locationMessage && (
              <Alert
                type="success"
                onClose={() => setLocationMessage("")}
              >
                {locationMessage}
              </Alert>
            )}

            <div className="mb-6 flex flex-wrap gap-3 border-b border-slate-100 pb-5">
              <button
                type="button"
                onClick={() => setActivePopup("locations")}
                className={`${operationButton} ${
                  activePopup === "locations"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : ""
                }`}
              >
                Racks
              </button>

              <button
                type="button"
                onClick={() => setActivePopup("bins")}
                className={`${operationButton} ${
                  activePopup === "bins"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : ""
                }`}
              >
                Bins
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">

              {/* CREATE RACK */}
              {canCreate && (
              <section className="rounded-xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900">
                  Create Rack
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Add a storage rack to this warehouse.
                </p>

                <form
                  onSubmit={createRack}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Rack Code *
                    </label>

                    <input
                      value={rackForm.code}
                      onChange={(event) =>
                        setRackForm((current) => ({
                          ...current,
                          code: event.target.value,
                        }))
                      }
                      required
                      maxLength={50}
                      placeholder="e.g. RACK-01"
                      className={inputClass}
                      disabled={!canCreate}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Rack Name *
                    </label>

                    <input
                      value={rackForm.name}
                      onChange={(event) =>
                        setRackForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                      maxLength={150}
                      placeholder="e.g. Tyre Storage Rack"
                      className={inputClass}
                      disabled={!canCreate}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!canCreate || locationSaving}
                    className={`${primaryButton} w-full`}
                  >
                    {locationSaving ? "Saving..." : "Create Rack"}
                  </button>
                </form>
              </section>
              )}
              {/* CREATE BIN */}
              {canCreate && (
              <section className="rounded-xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900">
                  Create Bin
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Select a rack and create a storage bin.
                </p>

                <form
                  onSubmit={createBin}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Select Rack *
                    </label>

                    <select
                      value={binForm.rackId}
                      onChange={(event) =>
                        setBinForm((current) => ({
                          ...current,
                          rackId: event.target.value,
                        }))
                      }
                      required
                      className={inputClass}
                      disabled={!canCreate || locationLoading}
                    >
                      <option value="">Select rack</option>

                      {racks.map((rack) => (
                        <option key={rack.id} value={rack.id}>
                          {rack.code} - {rack.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Bin Code *
                    </label>

                    <input
                      value={binForm.code}
                      onChange={(event) =>
                        setBinForm((current) => ({
                          ...current,
                          code: event.target.value,
                        }))
                      }
                      required
                      maxLength={50}
                      placeholder="e.g. BIN-001"
                      className={inputClass}
                      disabled={!canCreate}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Bin Name *
                    </label>

                    <input
                      value={binForm.name}
                      onChange={(event) =>
                        setBinForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                      maxLength={150}
                      placeholder="e.g. Upper Shelf"
                      className={inputClass}
                      disabled={!canCreate}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      !canCreate ||
                      locationSaving ||
                      racks.length === 0
                    }
                    className={`${primaryButton} w-full`}
                  >
                    {locationSaving ? "Saving..." : "Create Bin"}
                  </button>
                </form>
              </section>
              )}
            </div>

            {/* EXISTING RACKS AND BINS */}

            <section className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-bold text-slate-900">
                  Existing Racks and Bins
                </h3>

                <button
                  type="button"
                  onClick={() =>
                    loadWarehouseLocations(locationWarehouse.id)
                  }
                  disabled={locationLoading}
                  className={secondaryButton}
                >
                  {locationLoading ? "Loading..." : "Refresh"}
                </button>
              </div>

              {locationLoading ? (
                <div className="rounded-xl border p-5 text-sm text-slate-500">
                  Loading warehouse locations...
                </div>
              ) : racks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                  <p className="font-semibold text-slate-700">
                    No racks created yet
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Create a rack to organize your storage bins.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {racks.map((rack) => (
                    <div
                      key={rack.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">
                            {rack.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Rack Code: {rack.code}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            rack.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {rack.is_active ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                          Bins
                        </p>

                        {Array.isArray(rack.bins) &&
                        rack.bins.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {rack.bins.map((bin) => (
                              <span
                                key={bin.id}
                                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                                  bin.is_active
                                    ? "border-slate-200 bg-slate-50 text-slate-700"
                                    : "border-slate-200 bg-slate-100 text-slate-400"
                                }`}
                              >
                                {bin.code} - {bin.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">
                            No bins in this rack.
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </Modal>
        )}

      {/* =====================================================
          STOCK MODAL
      ===================================================== */}

      {activePopup === "stock" && (
        <Modal
          title="Add Stock"
          description="Receive products into the selected warehouse."
          onClose={closePopup}
          width="max-w-4xl"
        >
          {stockError && (
            <Alert
              type="error"
              onClose={() => setStockError("")}
            >
              {stockError}
            </Alert>
          )}

          {stockMessage && (
            <Alert
              type="success"
              onClose={() => setStockMessage("")}
            >
              {stockMessage}
            </Alert>
          )}

          <form
            onSubmit={handleStockSubmit}
            className="space-y-5"
          >

            {/* PRODUCT SEARCH METHOD */}

            <section>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Product Search Method
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSearchMode("manual");
                    setProductSearch("");
                    setShowProductDropdown(true);

                    setStockForm((current) => ({
                      ...current,
                      productId: "",
                    }));

                    setStockError("");
                  }}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
                    searchMode === "manual"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  Manual Product Search
                </button>

                <button
                  type="button"
                  onClick={() => {
  setSearchMode("barcode");
  setProductSearch("");
  setShowProductDropdown(true);

  setStockForm((current) => ({
    ...current,
    productId: "",
  }));

  setStockError("");
}}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
                    searchMode === "barcode"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  Barcode / SKU Search
                </button>
              </div>
            </section>

            {/* PRODUCT SEARCH */}

            <section>
              <label
                htmlFor="stock-product-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                {searchMode === "barcode"
                  ? "Scan or Enter Barcode / SKU"
                  : "Search Product"}
              </label>

              {/* 
                The ref wraps both the input and dropdown.
                Clicking anywhere outside this wrapper closes
                the dropdown. Clicking a product inside it does
                not close it before the selection handler runs.
              */}

              <div
                ref={productSearchContainerRef}
                className="relative"
              >
                <input
                  id="stock-product-search"
                  type="text"
                  value={productSearch}
                  onChange={(event) => {
                    setProductSearch(event.target.value);

                    setStockForm((current) => ({
                      ...current,
                      productId: "",
                    }));

                    setShowProductDropdown(true);
                    setStockError("");
                  }}
                  onKeyDown={
                    searchMode === "barcode"
                      ? handleBarcodeSearch
                      : undefined
                  }
                  onFocus={() => {
  setShowProductDropdown(true);
}}
                  placeholder={
                    searchMode === "barcode"
                      ? "Scan barcode or enter SKU and press Enter..."
                      : "Search product name, SKU or barcode..."
                  }
                  autoComplete="off"
                  className={inputClass}
                  autoFocus
                />

                {/* ALL PRODUCTS DROPDOWN */}

                {showProductDropdown && !stockForm.productId && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                      {productsLoading ? (
                        <p className="p-4 text-sm text-slate-500">
                          Loading all inventory products...
                        </p>
                      ) : filteredProducts.length === 0 ? (
                        <p className="p-4 text-sm text-slate-500">
                          {products.length === 0
                            ? "No inventory products available."
                            : "No matching products found."}
                        </p>
                      ) : (
                        <>
                          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                              Inventory Products
                            </span>

                            <span className="text-xs font-semibold text-slate-500">
                              {filteredProducts.length} product
                              {filteredProducts.length === 1 ? "" : "s"}
                            </span>
                          </div>

                          {filteredProducts.map((product) => (
                            <button
                              key={productId(product)}
                              type="button"
                              onClick={() => selectProduct(product)}
                              className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-blue-50"
                            >
                              <span className="block text-sm font-semibold text-slate-800">
                                {productName(product)}
                              </span>

                              <span className="mt-1 block text-xs text-slate-500">
                                SKU: {productSku(product) || "N/A"}
                                {productBarcode(product)
                                  ? ` | Barcode: ${productBarcode(
                                      product
                                    )}`
                                  : ""}
                              </span>
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  )}
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {searchMode === "barcode"
                  ? "Use a USB barcode scanner or enter the barcode/SKU manually. Press Enter to select."
                  : "All inventory products are listed newest first. Type to filter by product name, SKU or barcode. Click outside the search area to close the list."}
              </p>
            </section>

            {/* SELECTED PRODUCT */}

            {selectedProduct && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Selected Product
                </p>

                <p className="mt-2 font-bold text-slate-900">
                  {productName(selectedProduct)}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  SKU: {productSku(selectedProduct) || "N/A"}
                </p>

                {productBarcode(selectedProduct) && (
                  <p className="mt-1 text-xs text-slate-600">
                    Barcode: {productBarcode(selectedProduct)}
                  </p>
                )}
              </div>
            )}

            {/* WAREHOUSE, RACK, BIN AND QUANTITY */}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Warehouse *
                </label>

                <select
                  value={stockForm.warehouseId}
                  onChange={async (event) => {
                    const warehouseId = event.target.value;

                    setStockForm((current) => ({
                      ...current,
                      warehouseId,
                      rackId: "",
                      binId: "",
                    }));

                    setRacks([]);
                    setStockError("");

                    if (warehouseId) {
                      setSelectedWarehouseId(warehouseId);
                      await loadStockRacks(warehouseId);
                    }
                  }}
                  required
                  className={inputClass}
                >
                  <option value="">Select warehouse</option>

                  {warehouses
                    .filter((warehouse) => warehouse.is_active)
                    .map((warehouse) => (
                      <option
                        key={warehouse.id}
                        value={warehouse.id}
                      >
                        {warehouse.name} ({warehouse.code})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Rack *
                </label>

                <select
                  value={stockForm.rackId}
                  onChange={(event) => {
                    setStockForm((current) => ({
                      ...current,
                      rackId: event.target.value,
                      binId: "",
                    }));
                  }}
                  required
                  disabled={!stockForm.warehouseId}
                  className={inputClass}
                >
                  <option value="">Select rack</option>

                  {racks
                    .filter((rack) => rack.is_active !== false)
                    .map((rack) => (
                      <option key={rack.id} value={rack.id}>
                        {rack.code} - {rack.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Bin *
                </label>

                <select
                  value={stockForm.binId}
                  onChange={(event) =>
                    setStockForm((current) => ({
                      ...current,
                      binId: event.target.value,
                    }))
                  }
                  required
                  disabled={!stockForm.rackId}
                  className={inputClass}
                >
                  <option value="">Select bin</option>

                  {stockBins
                    .filter((bin) => bin.is_active !== false)
                    .map((bin) => (
                      <option key={bin.id} value={bin.id}>
                        {bin.code} - {bin.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Quantity *
                </label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={stockForm.quantity}
                  onChange={(event) =>
                    setStockForm((current) => ({
                      ...current,
                      quantity: event.target.value,
                    }))
                  }
                  required
                  placeholder="Enter quantity"
                  className={inputClass}
                />
              </div>
            </div>

            {/* REFERENCE */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Reference
              </label>

              <input
                type="text"
                maxLength={150}
                value={stockForm.reference}
                onChange={(event) =>
                  setStockForm((current) => ({
                    ...current,
                    reference: event.target.value,
                  }))
                }
                placeholder="e.g. Opening stock or purchase reference..."
                className={inputClass}
              />
            </div>

            {/* NOTES */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Notes
              </label>

              <textarea
                rows={3}
                maxLength={5000}
                value={stockForm.notes}
                onChange={(event) =>
                  setStockForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
                placeholder="Additional stock receiving details..."
                className={`${inputClass} resize-y`}
              />
            </div>

            {/* ACTIONS */}

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={closePopup}
                disabled={stockSaving}
                className={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={stockSaving || productsLoading}
                className={primaryButton}
              >
                {stockSaving
                  ? "Receiving Stock..."
                  : "Confirm Stock Receipt"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
