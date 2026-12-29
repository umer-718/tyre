"use client";

import Link from "next/link";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";

import HistoryPanel from "../HistoryPanel";
import BinManagementPanel from "../BinManagementPanel";

const OPTIONS_API = "/api/inventory/options";
const WAREHOUSES_API = "/api/warehouses";
const LOCATIONS_API = "/api/warehouse-locations";

const TABS = [
  { id: "Details", label: "Details", module: "inventory" },
  { id: "History", label: "History", module: "inventory" },
  { id: "Stores", label: "Stores", module: "warehouses" },
  { id: "Bins", label: "Bins", module: "warehouses" },
];

function getPermission(permissions, module, action) {
  return permissions.some(
    (permission) =>
      permission.module_key === module &&
      permission.action === action
  );
}

function clean(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function SectionCard({ title, subtitle, children, action }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
      <h3 className="font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function InfoField({
  label,
  value,
  editing,
  children,
  className = "",
}) {
  return (
    <div className={className}>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      {editing ? (
        children
      ) : (
        <div className="flex min-h-12 items-center break-words rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
          {value !== null &&
            value !== undefined &&
            String(value).trim() ? (
            value
          ) : (
            <span className="font-normal text-slate-400">
              Not provided
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Search or select...",
  disabled = false,
  onAdd,
  addLabel,
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const selected = options.find(
    (option) => String(option.value) === String(value)
  );

  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="relative">
      {label && (
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
          {label}
        </label>
      )}

      <input
        value={open ? query : selected?.label || ""}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);

          if (event.key === "Enter" && filtered.length === 1) {
            event.preventDefault();
            onChange(filtered[0].value);
            setOpen(false);
          }
        }}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-100"
      />

      {open && !disabled && (
        <>
          <button
            type="button"
            aria-label="Close dropdown"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
            {filtered.length ? (
              filtered.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-blue-50 ${String(value) === String(option.value)
                    ? "bg-blue-50 font-bold text-blue-700"
                    : "text-slate-700"
                    }`}
                >
                  {option.label}
                </button>
              ))
            ) : (
              <p className="px-3 py-3 text-sm text-slate-400">
                No matching records.
              </p>
            )}

            {onAdd && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                  onAdd();
                }}
                className="mt-1 block w-full rounded-lg border-t border-slate-100 px-3 py-3 text-left text-sm font-bold text-blue-700 hover:bg-blue-50"
              >
                + {addLabel}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="my-6 w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <h2
              id="modal-title"
              className="text-lg font-bold text-slate-900"
            >
              {title}
            </h2>

            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close popup"
          >
            Close
          </button>
        </div>

        <div className="max-h-[calc(100vh-140px)] overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

function OptionModal({
  type,
  parentName,
  name,
  setName,
  saving,
  error,
  onClose,
  onSave,
}) {
  if (!type) return null;

  const title =
    type === "brand"
      ? "Add New Brand"
      : type === "parent"
        ? "Add Parent Category"
        : "Add Subcategory";

  return (
    <ModalShell title={title} onClose={onClose}>
      {type === "subcategory" && (
        <div className="mb-4 rounded-xl bg-blue-50 p-3">
          <p className="text-xs font-bold uppercase text-blue-600">
            Parent category
          </p>
          <p className="mt-1 text-sm font-semibold text-blue-900">
            {parentName}
          </p>
        </div>
      )}

      <form onSubmit={onSave} className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
            {type === "brand" ? "Brand name" : "Category name"}
          </label>
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={150}
            required
            placeholder={
              type === "brand"
                ? "Enter brand name"
                : "Enter category name"
            }
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !clean(name)}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function AttributeCard({ name, value }) {
  const displayValue = Array.isArray(value)
    ? value.join(", ")
    : typeof value === "object" && value !== null
      ? JSON.stringify(value)
      : String(value ?? "");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {name}
      </p>
      <p className="mt-2 break-words text-sm font-semibold text-slate-800">
        {displayValue || "Not provided"}
      </p>
    </div>
  );
}

function InventoryProductContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id;

  const [product, setProduct] = useState(null);
  const [form, setForm] = useState(null);
  const [attributesText, setAttributesText] = useState("{}");

  const [permissions, setPermissions] = useState([]);
  const [permissionLoading, setPermissionLoading] = useState(true);
  const [permissionError, setPermissionError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [activeTab, setActiveTab] = useState("Details");
  const [manualEditing, setManualEditing] = useState(false);

  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const [parentCategoryId, setParentCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");

  const [modalType, setModalType] = useState("");
  const [modalName, setModalName] = useState("");
  const [modalError, setModalError] = useState("");
  const [modalSaving, setModalSaving] = useState(false);

  // Warehouse, rack, bin and stock popup state.
  const [managementModal, setManagementModal] = useState("");

  const [warehouses, setWarehouses] = useState([]);
  const [locations, setLocations] = useState([]);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
  const [selectedRackId, setSelectedRackId] = useState("");
  const [selectedBinId, setSelectedBinId] = useState("");

  // Separate warehouse popup views.
  const [warehouseView, setWarehouseView] = useState("select");

  // Separate bin popup views.
  const [binView, setBinView] = useState("select");

  // Allows creating a rack from the Create Bin view.
  const [showCreateRackForm, setShowCreateRackForm] = useState(false);

  const [warehouseLoading, setWarehouseLoading] = useState(false);
  const [locationsLoading, setLocationsLoading] = useState(false);

  const [managementSaving, setManagementSaving] = useState(false);
  const [managementError, setManagementError] = useState("");
  const [managementMessage, setManagementMessage] = useState("");

  const [newWarehouseName, setNewWarehouseName] = useState("");
  const [newWarehouseCode, setNewWarehouseCode] = useState("");
  const [newRackName, setNewRackName] = useState("");
  const [newBinName, setNewBinName] = useState("");
  const [openingStockQuantity, setOpeningStockQuantity] = useState("");

  const requestedEdit = searchParams.get("edit") === "1";

  const hasPermission = useCallback(
    (module, action) => getPermission(permissions, module, action),
    [permissions]
  );

  const canViewInventory = hasPermission("inventory", "view");
  const canEdit = hasPermission("inventory", "update");
  const canViewWarehouses = hasPermission("warehouses", "view");
  const canCreateWarehouses = hasPermission("warehouses", "create");

  const editing = canEdit && (manualEditing || requestedEdit);

  const visibleTabs = useMemo(
    () => TABS.filter((tab) => hasPermission(tab.module, "view")),
    [hasPermission]
  );

  const effectiveActiveTab = visibleTabs.some(
    (tab) => tab.id === activeTab
  )
    ? activeTab
    : visibleTabs[0]?.id || null;

  const parentCategories = useMemo(
    () => categories.filter((category) => category.parent_id == null),
    [categories]
  );

  const subcategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.parent_id != null &&
          String(category.parent_id) === String(parentCategoryId)
      ),
    [categories, parentCategoryId]
  );

  const brandOptions = useMemo(
    () =>
      brands.map((brand) => ({
        value: String(brand.name),
        label: brand.name,
      })),
    [brands]
  );

  const parentOptions = useMemo(
    () =>
      parentCategories.map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    [parentCategories]
  );

  const subcategoryOptions = useMemo(
    () =>
      subcategories.map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    [subcategories]
  );

  const warehouseOptions = useMemo(
    () =>
      warehouses.map((warehouse) => ({
        value: String(warehouse.id),
        label: `${warehouse.name}${warehouse.code ? ` (${warehouse.code})` : ""}`,
      })),
    [warehouses]
  );

  const racks = useMemo(
    () =>
      locations.filter(
        (location) =>
          location.type === "RACK" ||
          location.location_type === "RACK"
      ),
    [locations]
  );

  const bins = useMemo(
    () =>
      locations.filter(
        (location) =>
          (location.type === "BIN" ||
            location.location_type === "BIN") &&
          (!selectedRackId ||
            String(location.rack_id ?? location.parent_id) ===
            String(selectedRackId))
      ),
    [locations, selectedRackId]
  );

  const rackOptions = useMemo(
    () =>
      racks.map((rack) => ({
        value: String(rack.id),
        label: rack.name || rack.code || `Rack ${rack.id}`,
      })),
    [racks]
  );

  const binOptions = useMemo(
    () =>
      bins.map((bin) => ({
        value: String(bin.id),
        label: bin.name || bin.code || `Bin ${bin.id}`,
      })),
    [bins]
  );

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);

    try {
      const response = await fetch(OPTIONS_API, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load product options.");
      }

      setBrands(Array.isArray(data.brands) ? data.brands : []);

      const allCategories = Array.isArray(data.categories)
        ? data.categories
        : [
          ...(data.parentCategories || []),
          ...(data.subcategories || []),
        ];

      setCategories(allCategories);
      return allCategories;
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  const loadProduct = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/inventory/${id}`, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load product.");
      }

      const item = data.product;
      setProduct(item);

      setForm({
  sku: item.sku || "",
  barcode: item.barcode || "",
  name: item.name || "",
        regularPrice: String(item.regular_price ?? ""),
        description: item.description || "",
        brand: item.brand || "",
        category: item.category || "",
        tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
        imageUrl: item.image_url || "",
        isActive: Boolean(item.is_active),
      });

      setAttributesText(
        JSON.stringify(item.attributes || {}, null, 2)
      );

      const allCategories = await loadOptions().catch(() => []);

      const selectedCategory = allCategories.find(
        (category) =>
          clean(category.name).toLowerCase() ===
          clean(item.category).toLowerCase()
      );

      if (selectedCategory) {
        if (selectedCategory.parent_id == null) {
          setParentCategoryId(String(selectedCategory.id));
          setSubcategoryId("");
        } else {
          setParentCategoryId(String(selectedCategory.parent_id));
          setSubcategoryId(String(selectedCategory.id));
        }
      } else {
        setParentCategoryId("");
        setSubcategoryId("");
      }
    } catch (err) {
      setError(err.message || "Unable to load product.");
    } finally {
      setLoading(false);
    }
  }, [id, loadOptions]);

  const loadWarehouses = useCallback(async () => {
    setWarehouseLoading(true);
    setManagementError("");

    try {
      const response = await fetch(WAREHOUSES_API, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load warehouses.");
      }

      const list = Array.isArray(data.warehouses)
        ? data.warehouses
        : [];

      setWarehouses(list);

      if (list.length > 0) {
        setSelectedWarehouseId((current) => {
          if (current && list.some(
            (warehouse) => String(warehouse.id) === String(current)
          )) {
            return current;
          }

          return String(list[0].id);
        });
      }

      return list;
    } catch (err) {
      setManagementError(err.message || "Unable to load warehouses.");
      return [];
    } finally {
      setWarehouseLoading(false);
    }
  }, []);

  const loadLocations = useCallback(async (warehouseId) => {
    if (!warehouseId) {
      setLocations([]);
      return;
    }

    setLocationsLoading(true);
    setManagementError("");

    try {
      const response = await fetch(
        `${LOCATIONS_API}?warehouseId=${encodeURIComponent(warehouseId)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load warehouse locations."
        );
      }

      if (Array.isArray(data.locations)) {
        setLocations(data.locations);
      } else if (Array.isArray(data.racks)) {
        const flattenedLocations = data.racks.flatMap((rack) => {
          const rackLocation = {
            ...rack,
            type: "RACK",
            location_type: "RACK",
          };

          const binLocations = (
            Array.isArray(rack.bins) ? rack.bins : []
          ).map((bin) => ({
            ...bin,
            rack_id: bin.rack_id ?? rack.id,
            parent_id: bin.parent_id ?? rack.id,
            type: "BIN",
            location_type: "BIN",
          }));

          return [rackLocation, ...binLocations];
        });

        setLocations(flattenedLocations);
      } else {
        setLocations([]);
      }
    } catch (err) {
      setManagementError(
        err.message || "Unable to load warehouse locations."
      );
      setLocations([]);
    } finally {
      setLocationsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to verify permissions.");
        }

        if (!cancelled) {
          setPermissions(
            Array.isArray(data.permissions) ? data.permissions : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setPermissionError(
            err.message || "Unable to verify permissions."
          );
          setPermissions([]);
        }
      } finally {
        if (!cancelled) setPermissionLoading(false);
      }
    }

    fetchPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
  if (permissionLoading || !canViewInventory) return;

  const timer = setTimeout(() => {
    loadProduct();
  }, 0);

  return () => clearTimeout(timer);
}, [permissionLoading, canViewInventory, loadProduct]);

  useEffect(() => {
    if (permissionLoading || !requestedEdit) return;

    if (!canEdit) {
      router.replace(`/dashboard/inventory/${id}`);
    }
  }, [permissionLoading, requestedEdit, canEdit, id, router]);

  useEffect(() => {
  if (!selectedWarehouseId || !managementModal) return;

  const timer = setTimeout(() => {
    loadLocations(selectedWarehouseId);
  }, 0);

  return () => clearTimeout(timer);
}, [selectedWarehouseId, managementModal, loadLocations]);

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function formatUSD(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(Number(value || 0));
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("en-US");
  }

  function openManagementModal(type) {
    if (!canEdit || !canViewWarehouses) return;

    setManagementModal(type);
    setManagementError("");
    setManagementMessage("");

    setNewWarehouseName("");
    setNewWarehouseCode("");
    setNewRackName("");
    setNewBinName("");
    setOpeningStockQuantity("");

    setSelectedRackId("");
    setSelectedBinId("");

    setWarehouseView("select");
    setBinView("select");
    setShowCreateRackForm(false);

    loadWarehouses();
  }

  function closeManagementModal() {
    if (managementSaving) return;

    setManagementModal("");
    setManagementError("");
    setManagementMessage("");
    setShowCreateRackForm(false);
  }

  async function createWarehouse(event) {
    event.preventDefault();

    if (!canCreateWarehouses) {
      setManagementError(
        "You do not have permission to create warehouses."
      );
      return;
    }

    const name = clean(newWarehouseName);
    const code = clean(newWarehouseCode).toUpperCase();

    if (!name || !code) {
      setManagementError("Warehouse name and code are required.");
      return;
    }

    setManagementSaving(true);
    setManagementError("");
    setManagementMessage("");

    try {
      const response = await fetch(WAREHOUSES_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create warehouse.");
      }

      const refreshed = await loadWarehouses();

      const createdId =
        data.warehouse?.id ??
        data.id ??
        null;

      if (createdId) {
        setSelectedWarehouseId(String(createdId));
      } else if (refreshed.length) {
        const match = refreshed.find(
          (warehouse) =>
            String(warehouse.code).toUpperCase() === code
        );

        if (match) setSelectedWarehouseId(String(match.id));
      }

      setManagementMessage(
        data.message || "Warehouse created successfully."
      );

      setNewWarehouseName("");
      setNewWarehouseCode("");
    } catch (err) {
      setManagementError(err.message || "Unable to create warehouse.");
    } finally {
      setManagementSaving(false);
    }
  }

  async function createRack(event) {
    event.preventDefault();

    if (!selectedWarehouseId || !clean(newRackName)) {
      setManagementError("Select a warehouse and enter a rack name.");
      return;
    }

    setManagementSaving(true);
    setManagementError("");
    setManagementMessage("");

    try {
      const response = await fetch(LOCATIONS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: Number(selectedWarehouseId),
          name: clean(newRackName),
          type: "RACK",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create rack.");
      }

      const createdRackId =
        data.location?.id ??
        data.rack?.id ??
        data.id ??
        null;

      setNewRackName("");

      await loadLocations(selectedWarehouseId);

      if (createdRackId) {
        setSelectedRackId(String(createdRackId));
      }

      setShowCreateRackForm(false);

      setManagementMessage(
        data.message || "Rack created successfully."
      );
    } catch (err) {
      setManagementError(err.message || "Unable to create rack.");
    } finally {
      setManagementSaving(false);
    }
  }

  async function createBin(event) {
    event.preventDefault();

    if (
      !selectedWarehouseId ||
      !selectedRackId ||
      !clean(newBinName)
    ) {
      setManagementError(
        "Select a warehouse and rack, then enter a bin name."
      );
      return;
    }

    setManagementSaving(true);
    setManagementError("");
    setManagementMessage("");

    try {
      const response = await fetch(`${LOCATIONS_API}/bins`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: Number(selectedWarehouseId),
          rackId: Number(selectedRackId),
          name: clean(newBinName),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create bin.");
      }

      const createdBinId =
        data.bin?.id ??
        data.location?.id ??
        data.id ??
        null;

      setNewBinName("");

      await loadLocations(selectedWarehouseId);

      if (createdBinId) {
        setSelectedBinId(String(createdBinId));
      }

      setManagementMessage(
        data.message || "Bin created successfully."
      );
    } catch (err) {
      setManagementError(err.message || "Unable to create bin.");
    } finally {
      setManagementSaving(false);
    }
  }

  function validateOpeningStock() {
    const quantity = Number(openingStockQuantity);

    if (
      openingStockQuantity === "" ||
      !Number.isFinite(quantity) ||
      quantity < 0 ||
      !Number.isInteger(quantity)
    ) {
      setManagementError(
        "Enter a valid whole-number stock quantity greater than or equal to zero."
      );
      return false;
    }

    if (quantity > 0 && !selectedWarehouseId) {
      setManagementError("Select a warehouse for opening stock.");
      return false;
    }

    if (quantity > 0 && !selectedRackId) {
      setManagementError("Select a rack for opening stock.");
      return false;
    }

    if (quantity > 0 && !selectedBinId) {
      setManagementError("Select a bin for opening stock.");
      return false;
    }

    setManagementError("");
    return true;
  }

  function handleOpeningStockSubmit(event) {
    event.preventDefault();

    if (!validateOpeningStock()) return;

    setManagementError(
      "Opening stock cannot be saved from this screen yet. Your existing product update API does not expose a confirmed stock-adjustment operation. Use the approved stock adjustment workflow so the stock movement and audit history are recorded correctly."
    );
  }

  function startEditing() {
    if (!canEdit) return;

    setError("");
    setMessage("");
    setActiveTab("Details");
    setManualEditing(true);

    router.replace(`/dashboard/inventory/${id}?edit=1`);
  }

  function cancelEditing() {
    setError("");
    setMessage("");
    setManualEditing(false);
    setModalType("");
    setManagementModal("");

    router.replace(`/dashboard/inventory/${id}`);
    loadProduct();
  }

  async function handleOptionSave(event) {
    event.preventDefault();

    if (!modalType || !clean(modalName)) return;

    setModalSaving(true);
    setModalError("");

    try {
      const body =
        modalType === "brand"
          ? {
            type: "brand",
            name: clean(modalName),
          }
          : {
            type: "category",
            categoryType:
              modalType === "parent" ? "parent" : "subcategory",
            parentId:
              modalType === "subcategory"
                ? Number(parentCategoryId)
                : null,
            name: clean(modalName),
          };

      const response = await fetch(OPTIONS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save option.");
      }

      if (modalType !== "brand") {
        await loadOptions();
      } else {
        const refreshed = await fetch(OPTIONS_API, {
          cache: "no-store",
        });
        const refreshedData = await refreshed.json();

        if (refreshed.ok && refreshedData.success) {
          setBrands(refreshedData.brands || []);
        }

        updateField("brand", data.option.name);
      }

      if (modalType === "parent") {
        setParentCategoryId(String(data.option.id));
        setSubcategoryId("");
        updateField("category", data.option.name);
      } else if (modalType === "subcategory") {
        setSubcategoryId(String(data.option.id));
        updateField("category", data.option.name);
      }

      setModalType("");
      setModalName("");
      setMessage(data.message || "Option saved successfully.");
    } catch (err) {
      setModalError(err.message || "Unable to save option.");
    } finally {
      setModalSaving(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!canEdit) {
      setError("You do not have permission to update this product.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    let attributes;

    try {
      attributes = JSON.parse(attributesText || "{}");

      if (
        !attributes ||
        typeof attributes !== "object" ||
        Array.isArray(attributes)
      ) {
        throw new Error("Attributes must be a valid JSON object.");
      }
    } catch (err) {
      setError(err.message || "Invalid attributes JSON.");
      setSaving(false);
      return;
    }

    const regularPrice = Number(form.regularPrice);

    if (
      !clean(form.sku) ||
      !clean(form.name) ||
      clean(form.name).length > 300 ||
      !Number.isFinite(regularPrice) ||
      regularPrice < 0
    ) {
      setError("Enter a valid SKU, product name and price.");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch(`/api/inventory/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
  sku: clean(form.sku),
  barcode: clean(form.barcode),
  name: clean(form.name),
          regularPrice,
          description: form.description,
          brand: form.brand,
          category: form.category,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          imageUrl: form.imageUrl,
          attributes,
          isActive: form.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update product.");
      }

      setProduct(data.product);
      setMessage(data.message || "Product updated successfully.");
      setManualEditing(false);

      router.replace(`/dashboard/inventory/${id}`);
      await loadProduct();
    } catch (err) {
      setError(err.message || "Unable to update product.");
    } finally {
      setSaving(false);
    }
  }

  function handleTabChange(tab) {
    if (editing && tab !== "Details") {
      const confirmed = window.confirm(
        "Leave product editing? Unsaved changes will be lost."
      );

      if (!confirmed) return;
      cancelEditing();
    }

    setActiveTab(tab);
    setError("");
    setMessage("");
  }

  if (permissionLoading) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto flex max-w-7xl items-center gap-3 rounded-2xl border bg-white p-8">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span className="text-sm text-slate-600">
            Verifying your permissions...
          </span>
        </div>
      </main>
    );
  }

  if (permissionError) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border border-red-200 bg-white p-8">
          <h2 className="font-bold text-red-700">
            Permission verification failed
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {permissionError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!canViewInventory) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border bg-white p-10 text-center">
          <h2 className="text-xl font-bold">Access Denied</h2>
          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to view inventory products.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
          <div className="h-72 animate-pulse rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  if (!product || !form) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border bg-white p-8">
          <h2 className="text-lg font-bold">Product unavailable</h2>
          <p className="mt-2 text-sm text-red-600">
            {error || "Product not found."}
          </p>
          <Link
            href="/dashboard/inventory"
            className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Inventory
          </Link>
        </div>
      </main>
    );
  }

  const attributes = product.attributes || {};
  const warehouseStock = product.warehouse_stock || [];

  const totalOnHand = warehouseStock.reduce(
    (sum, stock) => sum + Number(stock.quantity_on_hand || 0),
    0
  );

  const totalReserved = warehouseStock.reduce(
    (sum, stock) => sum + Number(stock.quantity_reserved || 0),
    0
  );

  const totalAvailable = warehouseStock.reduce(
    (sum, stock) => sum + Number(stock.quantity_available || 0),
    0
  );

  return (
    <main className="bg-slate-50 text-slate-900">
      <div className="mx-auto w-full max-w-[1600px] space-y-5 p-3 sm:p-5 lg:p-6">
        <div>
          <Link
            href="/dashboard/inventory"
            className="inline-flex rounded-xl border border-blue-200 bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Back to Inventory
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="font-bold"
            >
              Close
            </button>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <p>{message}</p>
            <button
              type="button"
              onClick={() => setMessage("")}
              className="font-bold"
            >
              Close
            </button>
          </div>
        )}

        {visibleTabs.length > 0 ? (
          <div className="sticky top-0 z-20 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-sm backdrop-blur-xl">
            <nav
              className="flex gap-2 overflow-x-auto"
              aria-label="Product sections"
            >
              {visibleTabs.map((tab) => {
                const isActive = effectiveActiveTab === tab.id;
                const label =
                  tab.id === "Details" && editing ? "Edit" : tab.label;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`min-w-[100px] shrink-0 rounded-xl px-5 py-3 text-sm font-semibold transition ${isActive
                      ? "bg-blue-600 text-white shadow-md"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>
        ) : (
          <EmptyState
            title="No product sections available"
            description="Your account does not currently have access to any product sections."
          />
        )}

        {/* DETAILS */}
        {effectiveActiveTab === "Details" && (
          <form
            onSubmit={handleSave}
            data-product-edit-form
            className="space-y-5"
          >
            <SectionCard
              title={
                editing ? "Edit Product Information" : "Product Information"
              }
              subtitle={
                editing
                  ? "Update product details, warehouse assignments and stock options."
                  : "View the basic information of this product."
              }
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${product.is_active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                      }`}
                  >
                    {product.is_active ? "Active Product" : "Archived Product"}
                  </span>

                  {!editing && canEdit && (
                    <button
                      type="button"
                      onClick={startEditing}
                      className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
                    >
                      Edit Product
                    </button>
                  )}
                </div>
              }
            >
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <InfoField
                  label="SKU *"
                  value={product.sku}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.sku}
                    onChange={(e) => updateField("sku", e.target.value)}
                    required
                    maxLength={80}
                  />
                </InfoField>

                <InfoField
  label="Barcode"
  value={product.barcode}
  editing={editing}
>
  <input
    className={inputClass}
    type="text"
    value={form.barcode}
    onChange={(e) => updateField("barcode", e.target.value)}
    maxLength={100}
    placeholder="Scan or enter barcode"
    autoComplete="off"
    spellCheck={false}
  />
</InfoField>

                <InfoField
                  label="Product Name *"
                  value={product.name}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    required
                    maxLength={300}
                  />
                </InfoField>

                <InfoField
                  label="Regular Price (USD) *"
                  value={formatUSD(product.regular_price)}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={form.regularPrice}
                    onChange={(e) =>
                      updateField("regularPrice", e.target.value)
                    }
                    required
                  />
                </InfoField>

                <InfoField
                  label="Brand"
                  value={product.brand}
                  editing={editing}
                >
                  <SearchableSelect
                    value={form.brand}
                    options={brandOptions}
                    onChange={(value) => updateField("brand", value)}
                    placeholder="Search brand..."
                    onAdd={() => {
                      setModalType("brand");
                      setModalName("");
                      setModalError("");
                    }}
                    addLabel="Add New Brand"
                  />
                </InfoField>

                <InfoField
                  label="Parent Category"
                  value={
                    parentCategories.find(
                      (category) =>
                        String(category.id) === String(parentCategoryId)
                    )?.name || product.category
                  }
                  editing={editing}
                >
                  <SearchableSelect
                    value={parentCategoryId}
                    options={parentOptions}
                    onChange={(value) => {
                      setParentCategoryId(value);
                      setSubcategoryId("");

                      const selected = parentCategories.find(
                        (category) =>
                          String(category.id) === String(value)
                      );

                      updateField("category", selected?.name || "");
                    }}
                    placeholder="Search parent category..."
                    onAdd={() => {
                      setModalType("parent");
                      setModalName("");
                      setModalError("");
                    }}
                    addLabel="Add Parent Category"
                  />
                </InfoField>

                <InfoField
                  label="Subcategory"
                  value={product.category}
                  editing={editing}
                >
                  <SearchableSelect
                    value={subcategoryId}
                    options={subcategoryOptions}
                    disabled={!parentCategoryId}
                    onChange={(value) => {
                      setSubcategoryId(value);

                      const selected = subcategories.find(
                        (category) =>
                          String(category.id) === String(value)
                      );

                      updateField("category", selected?.name || "");
                    }}
                    placeholder={
                      parentCategoryId
                        ? "Search subcategory..."
                        : "Select parent category first"
                    }
                    onAdd={() => {
                      setModalType("subcategory");
                      setModalName("");
                      setModalError("");
                    }}
                    addLabel="Add Subcategory"
                  />
                </InfoField>

                <InfoField
                  label="Tags"
                  value={
                    Array.isArray(product.tags)
                      ? product.tags.join(", ")
                      : ""
                  }
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.tags}
                    onChange={(e) => updateField("tags", e.target.value)}
                    placeholder="Example: Tire, Armstrong"
                  />
                </InfoField>

                <InfoField
                  label="Image URL"
                  value={product.image_url}
                  editing={editing}
                  className="sm:col-span-2 xl:col-span-3"
                >
                  <input
                    className={inputClass}
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => updateField("imageUrl", e.target.value)}
                    placeholder="https://example.com/image.jpg"
                  />
                </InfoField>

                <InfoField
                  label="Description"
                  value={product.description}
                  editing={editing}
                  className="sm:col-span-2 xl:col-span-3"
                >
                  <textarea
                    className={`${inputClass} min-h-[120px] resize-y`}
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Enter product description..."
                  />
                </InfoField>

                {editing && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2 xl:col-span-3">
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) =>
                          updateField("isActive", e.target.checked)
                        }
                        className="h-5 w-5 rounded border-slate-300 text-blue-600"
                      />
                      <span>
                        <span className="block text-sm font-bold text-slate-800">
                          Product is active
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          Enable or disable this product.
                        </span>
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard
              title="Product Attributes"
              subtitle="Add or update product specifications and characteristics."
            >
              {editing ? (
                <div className="space-y-4">
                  {Object.entries(
                    (() => {
                      try {
                        return JSON.parse(attributesText || "{}");
                      } catch {
                        return {};
                      }
                    })()
                  ).length === 0 && (
                      <p className="text-sm text-slate-500">
                        No attributes added yet. Click below to add your first attribute.
                      </p>
                    )}

                  {(() => {
                    let parsedAttributes = {};

                    try {
                      parsedAttributes = JSON.parse(attributesText || "{}");
                    } catch {
                      parsedAttributes = {};
                    }

                    const entries = Object.entries(parsedAttributes);

                    return (
                      <>
                        {entries.map(([name, value], index) => (
                          <div
                            key={`${index}-${name}`}
                            className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[1fr_1.5fr_auto]"
                          >
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Attribute Name
                              </label>
                              <input
                                className={inputClass}
                                value={name}
                                placeholder="e.g. Season"
                                onChange={(e) => {
                                  const updated = [...entries];
                                  updated[index] = [e.target.value, value];

                                  const nextAttributes = Object.fromEntries(updated);
                                  setAttributesText(
                                    JSON.stringify(nextAttributes, null, 2)
                                  );
                                }}
                              />
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Attribute Value
                              </label>
                              <input
                                className={inputClass}
                                value={String(value ?? "")}
                                placeholder="e.g. Summer"
                                onChange={(e) => {
                                  const updated = [...entries];
                                  updated[index] = [name, e.target.value];

                                  setAttributesText(
                                    JSON.stringify(
                                      Object.fromEntries(updated),
                                      null,
                                      2
                                    )
                                  );
                                }}
                              />
                            </div>

                            <div className="flex items-end">
                              <button
                                type="button"
                                onClick={() => {
                                  const confirmed = window.confirm(
                                    `Are you sure you want to remove the "${name}" attribute?`
                                  );

                                  if (!confirmed) return;

                                  const updated = entries.filter((_, i) => i !== index);

                                  setAttributesText(
                                    JSON.stringify(
                                      Object.fromEntries(updated),
                                      null,
                                      2
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-red-200 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 sm:w-auto"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => {
                            const updated = [
                              ...entries,
                              [`Attribute ${entries.length + 1}`, ""],
                            ];

                            setAttributesText(
                              JSON.stringify(
                                Object.fromEntries(updated),
                                null,
                                2
                              )
                            );
                          }}
                          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
                        >
                          <span className="text-lg leading-none">+</span>
                          Add Attribute
                        </button>

                        <p className="text-xs text-slate-500">
                          Add unlimited attributes. For example: Season, Size, Load Index,
                          Speed Rating, Mileage Warranty, and more.
                        </p>
                      </>
                    );
                  })()}
                </div>
              ) : Object.keys(attributes).length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(attributes).map(([name, value]) => (
                    <AttributeCard
                      key={name}
                      name={name}
                      value={value}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No attributes available"
                  description="No additional specifications have been added to this product."
                />
              )}
            </SectionCard>
          </form>
        )}

        {/* FORM ACTIONS (inside the container, directly under the form) */}
        {editing && effectiveActiveTab === "Details" && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => {
                document
                  .querySelector("form[data-product-edit-form]")
                  ?.requestSubmit();
              }}
              disabled={saving}
              className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}

        {/* STORES */}
        {effectiveActiveTab === "Stores" && canViewWarehouses && (
          <div className="space-y-6">
            <SectionCard
              title="Warehouse Stock Overview"
              subtitle="Monitor product quantities across accessible warehouses."
              action={
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                  {warehouseStock.length} Warehouses
                </span>
              }
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border bg-blue-50 p-5">
                  <p className="text-xs font-bold uppercase text-blue-700">
                    Total On Hand
                  </p>
                  <p className="mt-3 text-3xl font-bold text-blue-900">
                    {formatNumber(totalOnHand)}
                  </p>
                </div>

                <div className="rounded-xl border bg-violet-50 p-5">
                  <p className="text-xs font-bold uppercase text-violet-700">
                    Total Reserved
                  </p>
                  <p className="mt-3 text-3xl font-bold text-violet-900">
                    {formatNumber(totalReserved)}
                  </p>
                </div>

                <div className="rounded-xl border bg-emerald-50 p-5">
                  <p className="text-xs font-bold uppercase text-emerald-700">
                    Total Available
                  </p>
                  <p className="mt-3 text-3xl font-bold text-emerald-900">
                    {formatNumber(totalAvailable)}
                  </p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Warehouse Breakdown"
              subtitle="Detailed product quantities and availability by warehouse."
            >
              {warehouseStock.length ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Warehouse</th>
                        <th className="px-5 py-4 text-right">On Hand</th>
                        <th className="px-5 py-4 text-right">Reserved</th>
                        <th className="px-5 py-4 text-right">Available</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {warehouseStock.map((stock, index) => (
                        <tr key={stock.warehouse_id ?? index}>
                          <td className="px-5 py-4 font-semibold">
                            {stock.warehouse || "Unnamed Warehouse"}
                          </td>
                          <td className="px-5 py-4 text-right">
                            {formatNumber(stock.quantity_on_hand)}
                          </td>
                          <td className="px-5 py-4 text-right text-violet-700">
                            {formatNumber(stock.quantity_reserved)}
                          </td>
                          <td className="px-5 py-4 text-right font-bold text-emerald-700">
                            {formatNumber(stock.quantity_available)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold">
                      <tr>
                        <td className="px-5 py-4">Total</td>
                        <td className="px-5 py-4 text-right">
                          {formatNumber(totalOnHand)}
                        </td>
                        <td className="px-5 py-4 text-right text-violet-700">
                          {formatNumber(totalReserved)}
                        </td>
                        <td className="px-5 py-4 text-right text-emerald-700">
                          {formatNumber(totalAvailable)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No warehouse stock available"
                  description="Warehouse quantities will appear here when stock records are available."
                />
              )}
            </SectionCard>
          </div>
        )}

        {/* BINS */}
        {effectiveActiveTab === "Bins" && canViewWarehouses && (
          <BinManagementPanel
            key={product.id}
            product={product}
            permissions={permissions}
            onChange={loadProduct}
          />
        )}

        {/* HISTORY */}
        {effectiveActiveTab === "History" && canViewInventory && (
          <div className="history-panel-wrapper">
            <HistoryPanel key={product.id} product={product} />
          </div>
        )}

        {!effectiveActiveTab && (
          <EmptyState
            title="No accessible sections"
            description="Your account does not currently have access to any sections of this product."
          />
        )}
      </div>

      {/* Existing brand/category modal */}
      <OptionModal
        type={modalType}
        parentName={
          parentCategories.find(
            (category) =>
              String(category.id) === String(parentCategoryId)
          )?.name || ""
        }
        name={modalName}
        setName={setModalName}
        saving={modalSaving}
        error={modalError}
        onClose={() => {
          if (modalSaving) return;
          setModalType("");
          setModalName("");
          setModalError("");
        }}
        onSave={handleOptionSave}
      />

      {/* WAREHOUSE POPUP */}
      {managementModal === "warehouses" && (
        <ModalShell
          title="Warehouse Management"
          subtitle="Select an existing warehouse or create a new one."
          onClose={closeManagementModal}
        >
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setManagementMessage("");
                  setManagementError("");
                  setWarehouseView("select");
                }}
                className={`rounded-xl border px-4 py-4 text-sm font-bold transition ${warehouseView === "select"
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                Select Warehouse
              </button>

              {canCreateWarehouses && (
                <button
                  type="button"
                  onClick={() => {
                    setManagementMessage("");
                    setManagementError("");
                    setWarehouseView("create");
                  }}
                  className={`rounded-xl border px-4 py-4 text-sm font-bold transition ${warehouseView === "create"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                >
                  + Create Warehouse
                </button>
              )}
            </div>

            {/* Select existing warehouse only */}
            {warehouseView === "select" && (
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Select Warehouse
                  </label>

                  {warehouseLoading ? (
                    <p className="text-sm text-slate-500">
                      Loading warehouses...
                    </p>
                  ) : (
                    <select
                      value={selectedWarehouseId}
                      onChange={(event) => {
                        setSelectedWarehouseId(event.target.value);
                      }}
                      className={inputClass}
                    >
                      <option value="">Select warehouse</option>

                      {warehouses.map((warehouse) => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name}
                          {warehouse.code ? ` (${warehouse.code})` : ""}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {selectedWarehouseId && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-sm font-semibold text-emerald-800">
                      Warehouse selected successfully.
                    </p>
                    <p className="mt-1 text-xs text-emerald-700">
                      {
                        warehouses.find(
                          (warehouse) =>
                            String(warehouse.id) ===
                            String(selectedWarehouseId)
                        )?.name
                      }
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Create warehouse only */}
            {warehouseView === "create" && canCreateWarehouses && (
              <form onSubmit={createWarehouse} className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Warehouse Name
                  </label>
                  <input
                    className={inputClass}
                    value={newWarehouseName}
                    onChange={(event) =>
                      setNewWarehouseName(event.target.value)
                    }
                    placeholder="Enter warehouse name"
                    maxLength={150}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Warehouse Code
                  </label>
                  <input
                    className={inputClass}
                    value={newWarehouseCode}
                    onChange={(event) =>
                      setNewWarehouseCode(event.target.value.toUpperCase())
                    }
                    placeholder="Example: BR003"
                    maxLength={30}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    managementSaving ||
                    !clean(newWarehouseName) ||
                    !clean(newWarehouseCode)
                  }
                  className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {managementSaving ? "Creating..." : "Create Warehouse"}
                </button>
              </form>
            )}

            {managementMessage && (
              <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                {managementMessage}
              </p>
            )}

            {managementError && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {managementError}
              </p>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeManagementModal}
                disabled={managementSaving}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* BIN POPUP */}
      {managementModal === "bin" && (
        <ModalShell
          title="Rack & Bin Management"
          subtitle="Select an existing bin or create a new bin."
          onClose={closeManagementModal}
        >
          <div className="space-y-5">
            {/* Two separate bin modes */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setBinView("select");
                  setManagementError("");
                  setManagementMessage("");
                  setShowCreateRackForm(false);
                }}
                className={`rounded-xl border px-3 py-4 text-sm font-bold transition ${binView === "select"
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                Select Existing Bin
              </button>

              <button
                type="button"
                onClick={() => {
                  setBinView("create");
                  setManagementError("");
                  setManagementMessage("");
                }}
                className={`rounded-xl border px-3 py-4 text-sm font-bold transition ${binView === "create"
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                + Create New Bin
              </button>
            </div>

            {/* Warehouse is shared by both modes */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Warehouse
              </label>

              <select
                className={inputClass}
                value={selectedWarehouseId}
                onChange={(event) => {
                  setSelectedWarehouseId(event.target.value);
                  setSelectedRackId("");
                  setSelectedBinId("");
                  setManagementError("");
                  setManagementMessage("");
                }}
              >
                <option value="">Select warehouse</option>

                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                    {warehouse.code ? ` (${warehouse.code})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {locationsLoading && (
              <p className="text-sm text-slate-500">
                Loading racks and bins...
              </p>
            )}

            {/* SELECT EXISTING BIN */}
            {binView === "select" && (
              <div className="space-y-4">
                <SearchableSelect
                  label="Search / Select Rack"
                  value={selectedRackId}
                  options={rackOptions}
                  onChange={(value) => {
                    setSelectedRackId(value);
                    setSelectedBinId("");
                  }}
                  placeholder={
                    selectedWarehouseId
                      ? "Search existing rack..."
                      : "Select warehouse first"
                  }
                  disabled={!selectedWarehouseId || locationsLoading}
                />

                <SearchableSelect
                  label="Search / Select Bin"
                  value={selectedBinId}
                  options={binOptions}
                  onChange={setSelectedBinId}
                  placeholder={
                    !selectedWarehouseId
                      ? "Select warehouse first"
                      : !selectedRackId
                        ? "Select rack first"
                        : "Search existing bin..."
                  }
                  disabled={
                    !selectedWarehouseId ||
                    !selectedRackId ||
                    locationsLoading
                  }
                />

                {selectedBinId && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-sm font-semibold text-emerald-800">
                      Existing bin selected.
                    </p>
                    <p className="mt-1 text-xs text-emerald-700">
                      {
                        binOptions.find(
                          (bin) =>
                            String(bin.value) === String(selectedBinId)
                        )?.label
                      }
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* CREATE NEW BIN */}
            {binView === "create" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                  <p className="text-sm font-semibold text-blue-900">
                    Create a new bin
                  </p>
                  <p className="mt-1 text-xs leading-5 text-blue-700">
                    Select a warehouse and an existing rack. You do not need
                    to select an existing bin.
                  </p>
                </div>

                <SearchableSelect
                  label="Select Existing Rack"
                  value={selectedRackId}
                  options={rackOptions}
                  onChange={(value) => {
                    setSelectedRackId(value);
                    setSelectedBinId("");
                    setManagementError("");
                  }}
                  placeholder={
                    selectedWarehouseId
                      ? "Search and select rack..."
                      : "Select warehouse first"
                  }
                  disabled={!selectedWarehouseId || locationsLoading}
                  onAdd={() => {
                    setShowCreateRackForm(true);
                    setManagementError("");
                    setManagementMessage("");
                  }}
                  addLabel="Create New Rack"
                />

                {showCreateRackForm && (
                  <form
                    onSubmit={createRack}
                    className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-slate-800">
                        Create New Rack
                      </h3>

                      <button
                        type="button"
                        onClick={() => {
                          setShowCreateRackForm(false);
                          setNewRackName("");
                        }}
                        className="text-xs font-bold text-slate-500 hover:text-slate-900"
                      >
                        Cancel
                      </button>
                    </div>

                    <input
                      className={inputClass}
                      value={newRackName}
                      onChange={(event) =>
                        setNewRackName(event.target.value)
                      }
                      placeholder="Enter rack name or code"
                      maxLength={150}
                      required
                    />

                    <button
                      type="submit"
                      disabled={
                        managementSaving ||
                        !selectedWarehouseId ||
                        !clean(newRackName)
                      }
                      className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                    >
                      {managementSaving ? "Creating Rack..." : "Save Rack"}
                    </button>
                  </form>
                )}

                <form onSubmit={createBin} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      New Bin Name / Code
                    </label>
                    <input
                      className={inputClass}
                      value={newBinName}
                      onChange={(event) =>
                        setNewBinName(event.target.value)
                      }
                      placeholder="Enter new bin name or code"
                      maxLength={150}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      managementSaving ||
                      !selectedWarehouseId ||
                      !selectedRackId ||
                      !clean(newBinName)
                    }
                    className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {managementSaving ? "Creating Bin..." : "Create Bin"}
                  </button>
                </form>
              </div>
            )}

            {managementMessage && (
              <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                {managementMessage}
              </p>
            )}

            {managementError && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {managementError}
              </p>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeManagementModal}
                disabled={managementSaving}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* STOCK POPUP */}
      {managementModal === "stock" && (
        <ModalShell
          title="Opening Stock"
          subtitle={`Product: ${product.name} (${product.sku})`}
          onClose={closeManagementModal}
        >
          <form onSubmit={handleOpeningStockSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Opening Stock Quantity
              </label>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="1"
                value={openingStockQuantity}
                onChange={(event) =>
                  setOpeningStockQuantity(event.target.value)
                }
                placeholder="Enter quantity"
                required
              />
              <p className="mt-1 text-xs text-slate-400">
                Enter a whole-number quantity. Negative stock is not allowed.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Warehouse
              </label>
              <select
                className={inputClass}
                value={selectedWarehouseId}
                onChange={(event) => {
                  setSelectedWarehouseId(event.target.value);
                  setSelectedRackId("");
                  setSelectedBinId("");
                }}
                required={Number(openingStockQuantity) > 0}
              >
                <option value="">Select warehouse</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
            </div>

            <SearchableSelect
              label="Rack"
              value={selectedRackId}
              options={rackOptions}
              onChange={(value) => {
                setSelectedRackId(value);
                setSelectedBinId("");
              }}
              placeholder="Select rack..."
              disabled={!selectedWarehouseId}
            />

            <SearchableSelect
              label="Bin"
              value={selectedBinId}
              options={binOptions}
              onChange={setSelectedBinId}
              placeholder="Select bin..."
              disabled={!selectedRackId}
            />

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-900">
                Stock adjustment protection
              </p>
              <p className="mt-1 text-xs leading-5 text-amber-800">
                Stock changes must be recorded through an approved stock movement.
                This popup will not directly change inventory balances or bypass
                stock approval and audit history.
              </p>
            </div>

            {managementError && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {managementError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeManagementModal}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Validate Stock
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      <style jsx global>{`
        .history-panel-wrapper {
          width: 100%;
          min-width: 0;
        }

        .history-panel-wrapper > * {
          min-width: 0;
        }

        .history-panel-wrapper table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }

        .history-panel-wrapper th {
          background: #f8fafc;
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          padding: 14px 16px;
          border-bottom: 1px solid #e2e8f0;
        }

        .history-panel-wrapper td {
          padding: 14px 16px;
          border-bottom: 1px solid #f1f5f9;
          color: #475569;
          font-size: 13px;
          vertical-align: middle;
        }

        .history-panel-wrapper tbody tr:hover {
          background: #f8fafc;
        }

        .history-panel-wrapper input,
        .history-panel-wrapper select,
        .history-panel-wrapper textarea {
          max-width: 100%;
          border-radius: 10px;
        }

        @media (max-width: 640px) {
          .history-panel-wrapper th,
          .history-panel-wrapper td {
            padding: 11px 12px;
          }
        }
      `}</style>
    </main>
  );
}

export default function InventoryProductPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[60vh] bg-slate-50 p-8">
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-64 animate-pulse rounded-2xl bg-white" />
          </div>
        </main>
      }
    >
      <InventoryProductContent />
    </Suspense>
  );
}