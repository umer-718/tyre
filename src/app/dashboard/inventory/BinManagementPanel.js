"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/* =========================================================
   CONSTANTS
========================================================= */

const emptyWarehouse = {
  name: "",
  code: "",
  address: "",
};

const emptyRack = {
  code: "",
  name: "",
};

const emptyBin = {
  code: "",
  name: "",
  rackId: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const smallButton =
  "inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50";

/* =========================================================
   HELPERS
========================================================= */

function isActive(value) {
  return value !== false && value !== 0 && value !== "0" && value !== null;
}

function getProductLocations(product) {
  try {
    if (Array.isArray(product?.bin_locations)) {
      return product.bin_locations;
    }

    if (typeof product?.bin_locations === "string") {
      const parsed = JSON.parse(product.bin_locations || "[]");
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    return [];
  }

  return [];
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });
}

async function readResponse(response) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !data?.success) {
    throw new Error(
      data?.message || "The operation could not be completed."
    );
  }

  return data;
}

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  label,
  options = [],
  value,
  onChange,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const dropdownRef = useRef(null);
  const searchRef = useRef(null);

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((option) =>
      String(option.label || "")
        .toLowerCase()
        .includes(query)
    );
  }, [options, search]);

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setSearch("");
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      searchRef.current?.focus();
    }
  }, [isOpen]);

  function selectOption(option) {
    if (option.disabled) return;

    onChange(option.value);
    setIsOpen(false);
    setSearch("");
  }

  return (
    <div ref={dropdownRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={label || placeholder}
        onClick={() => {
          setIsOpen((current) => !current);
          setSearch("");
        }}
        className={`${inputClass} flex min-h-[46px] items-center justify-between gap-3 text-left`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {selectedOption?.label || placeholder}
        </span>

        <span className="shrink-0 text-xs font-semibold text-slate-500">
          {isOpen ? "Close" : "Select"}
        </span>
      </button>

      {isOpen && !disabled && (
        <div className="absolute left-0 top-full z-40 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2">
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  filteredOptions.length === 1
                ) {
                  event.preventDefault();
                  selectOption(filteredOptions[0]);
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div
            role="listbox"
            aria-label={label || placeholder}
            className="max-h-60 overflow-y-auto p-1.5"
          >
            {filteredOptions.map((option) => {
              const selected =
                String(option.value) === String(value);

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={option.disabled}
                  onClick={() => selectOption(option)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                    selected
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-slate-700 hover:bg-slate-50"
                  } ${
                    option.disabled
                      ? "cursor-not-allowed opacity-50"
                      : ""
                  }`}
                >
                  <span className="block truncate">{option.label}</span>
                </button>
              );
            })}

            {!filteredOptions.length && (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                No matching options found.
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">
              Showing {filteredOptions.length} of {options.length} options
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   REUSABLE UI
========================================================= */

function SectionHeader({ title, description, action }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h3 className="text-lg font-bold tracking-tight text-slate-900">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function StatusBadge({ active }) {
  const enabled = isActive(active);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        enabled
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
          : "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
      }`}
    >
      {enabled ? "Active" : "Inactive"}
    </span>
  );
}

function SummaryCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>

      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
      </label>

      {children}

      {hint && (
        <p className="text-xs leading-5 text-slate-500">{hint}</p>
      )}
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-9 text-center">
      <p className="text-sm font-semibold text-slate-700">
        {title}
      </p>

      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

function FormActions({
  saving,
  editing,
  editLabel,
  createLabel,
  onCancel,
}) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <button
        type="submit"
        disabled={saving}
        className={primaryButton}
      >
        {saving
          ? "Saving..."
          : editing
            ? editLabel
            : createLabel}
      </button>

      {editing && (
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className={secondaryButton}
        >
          Cancel
        </button>
      )}
    </div>
  );
}

/* =========================================================
   BIN MANAGEMENT PANEL
========================================================= */

export default function BinManagementPanel({
  product: initialProduct,
  permissions = [],
  onChange,
}) {
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [racks, setRacks] = useState([]);

  const [warehouseForm, setWarehouseForm] = useState(emptyWarehouse);
  const [rackForm, setRackForm] = useState(emptyRack);
  const [binForm, setBinForm] = useState(emptyBin);

  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [editingRack, setEditingRack] = useState(null);
  const [editingBin, setEditingBin] = useState(null);

  const [quantity, setQuantity] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [binId, setBinId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const selectedProduct = initialProduct || null;

  /* =====================================================
     PERMISSIONS
  ===================================================== */

  const hasPermission = useCallback(
    (module, action) =>
      permissions.some(
        (item) =>
          item.module_key === module &&
          item.action === action
      ),
    [permissions]
  );

  const canViewInventory = hasPermission("inventory", "view");
  const canCreateInventory = hasPermission("inventory", "create");
  const canUpdateInventory = hasPermission("inventory", "update");

  const canViewWarehouse =
    canViewInventory && hasPermission("warehouses", "view");

  const canCreateWarehouse =
    canCreateInventory && hasPermission("warehouses", "create");

  const canCreateLocations =
    canCreateInventory && hasPermission("warehouses", "create");

  const canUpdateWarehouse = canUpdateInventory;

  const canReceive = canCreateInventory;

  /* =====================================================
     DERIVED DATA
  ===================================================== */

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => isActive(warehouse.is_active)),
    [warehouses]
  );

  const selectedWarehouseData = useMemo(
    () =>
      warehouses.find(
        (warehouse) =>
          String(warehouse.id) === String(selectedWarehouse)
      ),
    [warehouses, selectedWarehouse]
  );

  const activeRackCount = useMemo(
    () => racks.filter((rack) => isActive(rack.is_active)).length,
    [racks]
  );

  const totalBinCount = useMemo(
    () =>
      racks.reduce(
        (total, rack) => total + (rack.bins || []).length,
        0
      ),
    [racks]
  );

  const activeBinCount = useMemo(
    () =>
      racks.reduce(
        (total, rack) =>
          total +
          (rack.bins || []).filter((bin) => isActive(bin.is_active))
            .length,
        0
      ),
    [racks]
  );

  const availableBins = useMemo(
    () =>
      racks
        .filter((rack) => isActive(rack.is_active))
        .flatMap((rack) =>
          (rack.bins || [])
            .filter((bin) => isActive(bin.is_active))
            .map((bin) => ({
              id: String(bin.id),
              rackId: String(rack.id),
              label: `${rack.code} - ${rack.name} / ${bin.code} - ${
                bin.name || "Unnamed bin"
              }`,
            }))
        ),
    [racks]
  );

  const productLocations = useMemo(
    () => getProductLocations(selectedProduct),
    [selectedProduct]
  );

  const warehouseOptions = useMemo(
    () =>
      warehouses.map((warehouse) => ({
        value: String(warehouse.id),
        label: `${warehouse.name} (${warehouse.code})${
          isActive(warehouse.is_active) ? "" : " - Inactive"
        }`,
        disabled: !isActive(warehouse.is_active),
      })),
    [warehouses]
  );

  const activeWarehouseOptions = useMemo(
    () =>
      activeWarehouses.map((warehouse) => ({
        value: String(warehouse.id),
        label: `${warehouse.name} (${warehouse.code})`,
      })),
    [activeWarehouses]
  );

  const activeRackOptions = useMemo(
    () =>
      racks
        .filter((rack) => isActive(rack.is_active))
        .map((rack) => ({
          value: String(rack.id),
          label: `${rack.code} - ${rack.name}`,
        })),
    [racks]
  );

  const binOptions = useMemo(
    () =>
      availableBins.map((bin) => ({
        value: bin.id,
        label: bin.label,
      })),
    [availableBins]
  );

  /* =====================================================
     API HELPERS
  ===================================================== */

  const runRequest = useCallback(async (url, method, body) => {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    return readResponse(response);
  }, []);

  const loadWarehouses = useCallback(async () => {
    if (!canViewWarehouse) {
      setWarehouses([]);
      setSelectedWarehouse("");
      return [];
    }

    const response = await fetch("/api/warehouses", {
      cache: "no-store",
    });

    const data = await readResponse(response);
    const rows = Array.isArray(data.warehouses) ? data.warehouses : [];

    setWarehouses(rows);

    setSelectedWarehouse((current) => {
      const currentWarehouse = rows.find(
        (item) =>
          String(item.id) === String(current) &&
          isActive(item.is_active)
      );

      if (currentWarehouse) return String(currentWarehouse.id);

      const firstActive = rows.find((item) =>
        isActive(item.is_active)
      );

      return firstActive ? String(firstActive.id) : "";
    });

    return rows;
  }, [canViewWarehouse]);

  const loadLocations = useCallback(
    async (warehouseId) => {
      if (!canViewWarehouse || !warehouseId) {
        setRacks([]);
        setBinId("");
        return [];
      }

      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(
          warehouseId
        )}`,
        { cache: "no-store" }
      );

      const data = await readResponse(response);
      const rows = Array.isArray(data.racks) ? data.racks : [];

      setRacks(rows);
      setBinId("");

      return rows;
    },
    [canViewWarehouse]
  );

  const refreshAll = useCallback(async () => {
    setRefreshing(true);

    try {
      const rows = await loadWarehouses();

      const warehouseStillExists = rows.some(
        (item) =>
          String(item.id) === String(selectedWarehouse) &&
          isActive(item.is_active)
      );

      const targetWarehouse = warehouseStillExists
        ? selectedWarehouse
        : String(
            rows.find((item) => isActive(item.is_active))?.id || ""
          );

      if (targetWarehouse) {
        await loadLocations(targetWarehouse);
      } else {
        setRacks([]);
      }

      if (onChange) {
        await onChange();
      }
    } finally {
      setRefreshing(false);
    }
  }, [loadWarehouses, loadLocations, selectedWarehouse, onChange]);

  /* =====================================================
     INITIAL LOAD
  ===================================================== */

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      if (!canViewWarehouse) {
        setWarehouses([]);
        setRacks([]);
        setSelectedWarehouse("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/warehouses", {
          cache: "no-store",
        });

        const data = await readResponse(response);

        if (cancelled) return;

        const rows = Array.isArray(data.warehouses)
          ? data.warehouses
          : [];

        setWarehouses(rows);

        const active = rows.find((item) =>
          isActive(item.is_active)
        );

        setSelectedWarehouse(active ? String(active.id) : "");
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load warehouses.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [canViewWarehouse]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!canViewWarehouse || !selectedWarehouse) {
        setRacks([]);
        setBinId("");
        return;
      }

      try {
        const response = await fetch(
          `/api/warehouse-locations?warehouseId=${encodeURIComponent(
            selectedWarehouse
          )}`,
          { cache: "no-store" }
        );

        const data = await readResponse(response);

        if (!cancelled) {
          setRacks(
            Array.isArray(data.racks) ? data.racks : []
          );
          setBinId("");
        }
      } catch (err) {
        if (!cancelled) {
          setRacks([]);
          setError(err.message || "Unable to load warehouse locations.");
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [selectedWarehouse, canViewWarehouse]);

  /* =====================================================
     FORM RESET
  ===================================================== */

  function resetWarehouseForm() {
    setWarehouseForm(emptyWarehouse);
    setEditingWarehouse(null);
  }

  function resetRackForm() {
    setRackForm(emptyRack);
    setEditingRack(null);
  }

  function resetBinForm() {
    setBinForm(emptyBin);
    setEditingBin(null);
  }

  function clearNotices() {
    setError("");
    setMessage("");
  }

  /* =====================================================
     EDIT HANDLERS
  ===================================================== */

  function editWarehouse(warehouse) {
    clearNotices();

    setEditingWarehouse(warehouse.id);

    setWarehouseForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      address: warehouse.address || "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function startEditRack(rack) {
    clearNotices();

    setEditingRack(rack.id);

    setRackForm({
      code: rack.code || "",
      name: rack.name || "",
    });
  }

  function startEditBin(bin) {
    clearNotices();

    setEditingBin(bin.id);

    setBinForm({
      code: bin.code || "",
      name: bin.name || "",
      rackId: "",
    });
  }

  /* =====================================================
     ACTIVE / INACTIVE HANDLERS
  ===================================================== */

  async function toggleWarehouse(warehouse) {
    if (!canUpdateWarehouse || saving) return;

    const nextStatus = !isActive(warehouse.is_active);

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} warehouse "${warehouse.name}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        `/api/warehouses/${warehouse.id}`,
        "PATCH",
        {
          is_active: nextStatus ? 1 : 0,
        }
      );

      setMessage(
        data.message ||
          `Warehouse ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      if (String(selectedWarehouse) === String(warehouse.id) && !nextStatus) {
        setSelectedWarehouse("");
        setRacks([]);
      }

      await loadWarehouses();

      if (nextStatus && !selectedWarehouse) {
        setSelectedWarehouse(String(warehouse.id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleRack(rack) {
    if (!canUpdateWarehouse || saving) return;

    const nextStatus = !isActive(rack.is_active);

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} rack "${rack.code}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        `/api/warehouse-locations/racks/${rack.id}`,
        "PATCH",
        {
          is_active: nextStatus ? 1 : 0,
        }
      );

      setMessage(
        data.message ||
          `Rack ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await loadLocations(selectedWarehouse);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleBin(bin) {
    if (!canUpdateWarehouse || saving) return;

    const nextStatus = !isActive(bin.is_active);

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} bin "${bin.code}"?`
    );

    if (!confirmed) return;

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        `/api/warehouse-locations/bins/${bin.id}`,
        "PATCH",
        {
          is_active: nextStatus ? 1 : 0,
        }
      );

      setMessage(
        data.message ||
          `Bin ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await loadLocations(selectedWarehouse);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     SAVE WAREHOUSE
  ===================================================== */

  async function saveWarehouse(event) {
    event.preventDefault();

    const editing = Boolean(editingWarehouse);

    if (
      editing
        ? !canUpdateWarehouse
        : !canCreateWarehouse
    ) {
      setError("You do not have permission to perform this action.");
      return;
    }

    if (!warehouseForm.name.trim() || !warehouseForm.code.trim()) {
      setError("Warehouse name and code are required.");
      return;
    }

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        editing
          ? `/api/warehouses/${editingWarehouse}`
          : "/api/warehouses",
        editing ? "PATCH" : "POST",
        {
          name: warehouseForm.name.trim(),
          code: warehouseForm.code.trim().toUpperCase(),
          address: warehouseForm.address.trim(),
        }
      );

      setMessage(data.message || "Warehouse saved successfully.");

      resetWarehouseForm();
      await loadWarehouses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     SAVE RACK
  ===================================================== */

  async function saveRack(event) {
    event.preventDefault();

    const editing = Boolean(editingRack);

    if (
      editing
        ? !canUpdateWarehouse
        : !canCreateLocations
    ) {
      setError("You do not have permission to perform this action.");
      return;
    }

    if (!selectedWarehouse) {
      setError("Select a warehouse first.");
      return;
    }

    if (!rackForm.code.trim() || !rackForm.name.trim()) {
      setError("Rack code and name are required.");
      return;
    }

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        editing
          ? `/api/warehouse-locations/racks/${editingRack}`
          : "/api/warehouse-locations",
        editing ? "PATCH" : "POST",
        editing
          ? {
              code: rackForm.code.trim().toUpperCase(),
              name: rackForm.name.trim(),
            }
          : {
              warehouseId: selectedWarehouse,
              code: rackForm.code.trim().toUpperCase(),
              name: rackForm.name.trim(),
            }
      );

      setMessage(data.message || "Rack saved successfully.");

      resetRackForm();
      await loadLocations(selectedWarehouse);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     SAVE BIN
  ===================================================== */

  async function saveBin(event) {
    event.preventDefault();

    const editing = Boolean(editingBin);

    if (
      editing
        ? !canUpdateWarehouse
        : !canCreateLocations
    ) {
      setError("You do not have permission to perform this action.");
      return;
    }

    if (!binForm.code.trim()) {
      setError("Bin code is required.");
      return;
    }

    if (!editing && !binForm.rackId) {
      setError("Select a parent rack before creating a bin.");
      return;
    }

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        editing
          ? `/api/warehouse-locations/bins/${editingBin}`
          : "/api/warehouse-locations/bins",
        editing ? "PATCH" : "POST",
        editing
          ? {
              code: binForm.code.trim().toUpperCase(),
              name: binForm.name.trim(),
            }
          : {
              rackId: binForm.rackId,
              code: binForm.code.trim().toUpperCase(),
              name: binForm.name.trim(),
            }
      );

      setMessage(data.message || "Bin saved successfully.");

      resetBinForm();
      await loadLocations(selectedWarehouse);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     RECEIVE STOCK
  ===================================================== */

  async function submitStock(event) {
    event.preventDefault();

    if (!canReceive) {
      setError("Inventory create permission is required to add stock.");
      return;
    }

    if (!selectedProduct?.id) {
      setError("No product was supplied to bin management.");
      return;
    }

    if (!selectedWarehouse) {
      setError("Select a warehouse.");
      return;
    }

    if (!binId) {
      setError("Select an active bin.");
      return;
    }

    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(quantity.trim()) ||
      Number(quantity) <= 0
    ) {
      setError(
        "Enter a positive quantity with up to 3 decimal places."
      );
      return;
    }

    setSaving(true);
    clearNotices();

    try {
      const data = await runRequest(
        "/api/inventory/receive",
        "POST",
        {
          productId: selectedProduct.id,
          warehouseId: selectedWarehouse,
          binId,
          quantity: quantity.trim(),
          reference: reference.trim(),
          notes: notes.trim(),
          requestKey: crypto.randomUUID(),
        }
      );

      setMessage(data.message || "Stock added successfully.");

      setQuantity("");
      setReference("");
      setNotes("");
      setBinId("");

      await refreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  /* =====================================================
     LOADING STATE
  ===================================================== */

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl bg-slate-900 p-7">
          <div className="h-7 w-56 animate-pulse rounded-lg bg-white/20" />
          <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded bg-white/10" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>

        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  /* =====================================================
     MAIN UI
  ===================================================== */

  return (
    <div className="space-y-6 pb-6">
      {/* PAGE HEADER */}

      <section className="overflow-hidden rounded-3xl bg-slate-900 text-white shadow-sm">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
              Inventory locations
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Warehouse & Bin Management
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Organize your warehouses, racks, and storage bins.
              Receive stock directly into the correct storage location.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing || !canViewWarehouse}
            onClick={async () => {
              clearNotices();

              try {
                await refreshAll();
                setMessage("Warehouse information refreshed.");
              } catch (err) {
                setError(err.message);
              }
            }}
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
      </section>

      {/* NOTIFICATIONS */}

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center"
        >
          <div className="flex-1">
            <p className="font-semibold">Something needs your attention</p>
            <p className="mt-1">{error}</p>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            className="self-start rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold hover:bg-red-100 sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 sm:flex-row sm:items-center"
        >
          <div className="flex-1">
            <p className="font-semibold">Operation completed</p>
            <p className="mt-1">{message}</p>
          </div>

          <button
            type="button"
            onClick={() => setMessage("")}
            className="self-start rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-100 sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* PERMISSION NOTICE */}

      {!canViewWarehouse && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Warehouse View permission is required to display warehouses,
          racks, and bins.
        </div>
      )}

      {!selectedProduct && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No product was supplied. Open this panel from a product detail
          page to receive stock and view product allocations.
        </div>
      )}

      {/* SUMMARY */}

      {canViewWarehouse && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Total Warehouses"
            value={warehouses.length}
            description={`${activeWarehouses.length} active warehouses`}
          />

          <SummaryCard
            label="Active Racks"
            value={activeRackCount}
            description="In selected warehouse"
          />

          <SummaryCard
            label="Total Bins"
            value={totalBinCount}
            description={`${activeBinCount} active storage bins`}
          />

          <SummaryCard
            label="Selected Warehouse"
            value={selectedWarehouseData ? "Selected" : "None"}
            description={
              selectedWarehouseData?.name || "Choose a warehouse below"
            }
          />
        </div>
      )}

      {/* WAREHOUSE MANAGEMENT */}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Warehouse Management"
          description="Create warehouses, update their information, and control their availability."
          action={
            (canCreateWarehouse || canUpdateWarehouse) && (
              <button
                type="button"
                onClick={() => {
                  resetWarehouseForm();
                  clearNotices();
                }}
                className={secondaryButton}
              >
                Clear Form
              </button>
            )
          }
        />

        {(editingWarehouse
          ? canUpdateWarehouse
          : canCreateWarehouse) && (
          <form
            onSubmit={saveWarehouse}
            className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5"
          >
            <div className="mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold text-slate-800">
                  {editingWarehouse
                    ? "Update warehouse"
                    : "Create a new warehouse"}
                </h4>

                {editingWarehouse && (
                  <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    Editing
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Enter the warehouse name, unique code, and optional address.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Field label="Warehouse Name">
                <input
                  required
                  maxLength={150}
                  value={warehouseForm.name}
                  onChange={(event) =>
                    setWarehouseForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Example: Main Warehouse"
                  className={inputClass}
                />
              </Field>

              <Field label="Warehouse Code">
                <input
                  required
                  maxLength={30}
                  value={warehouseForm.code}
                  onChange={(event) =>
                    setWarehouseForm((current) => ({
                      ...current,
                      code: event.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="Example: WH-001"
                  className={inputClass}
                />
              </Field>

              <Field
                label="Address"
                hint="Optional warehouse location details."
              >
                <input
                  value={warehouseForm.address}
                  onChange={(event) =>
                    setWarehouseForm((current) => ({
                      ...current,
                      address: event.target.value,
                    }))
                  }
                  placeholder="Enter warehouse address"
                  className={inputClass}
                />
              </Field>
            </div>

            <FormActions
              saving={saving}
              editing={editingWarehouse}
              editLabel="Update Warehouse"
              createLabel="Create Warehouse"
              onCancel={resetWarehouseForm}
            />
          </form>
        )}

        {canViewWarehouse && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
            <div className="flex flex-col gap-2 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Registered Warehouses
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Manage your available storage facilities.
                </p>
              </div>

              <p className="text-xs font-semibold text-slate-500">
                {warehouses.length} warehouse
                {warehouses.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-white text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Warehouse</th>
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Address</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {warehouses.map((warehouse) => (
                    <tr
                      key={warehouse.id}
                      className={`transition hover:bg-slate-50 ${
                        String(selectedWarehouse) === String(warehouse.id)
                          ? "bg-blue-50/40"
                          : ""
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-800">
                          {warehouse.name}
                        </div>

                        {String(selectedWarehouse) ===
                          String(warehouse.id) && (
                          <span className="mt-1 inline-block text-xs font-semibold text-blue-600">
                            Currently selected
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {warehouse.code}
                      </td>

                      <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-500">
                        {warehouse.address || "Not provided"}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge active={warehouse.is_active} />
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-2">
                          {canUpdateWarehouse && (
                            <>
                              <button
                                type="button"
                                onClick={() => editWarehouse(warehouse)}
                                className={smallButton}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => toggleWarehouse(warehouse)}
                                className={`${smallButton} ${
                                  isActive(warehouse.is_active)
                                    ? "hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                    : "hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                }`}
                              >
                                {isActive(warehouse.is_active)
                                  ? "Deactivate"
                                  : "Activate"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!warehouses.length && (
                    <tr>
                      <td colSpan={5} className="p-6">
                        <EmptyState
                          title="No warehouses available"
                          description={
                            canCreateWarehouse
                              ? "Create your first warehouse using the form above."
                              : "No warehouses have been registered yet."
                          }
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* RACK AND BIN MANAGEMENT */}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Rack and Bin Management"
          description="Organize each warehouse into racks and individual storage bins."
        />

        {canViewWarehouse && (
          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
            <Field
              label="Select Warehouse"
              hint="Only active warehouses can be selected for location management."
            >
              <SearchableDropdown
                label="Select Warehouse"
                options={warehouseOptions}
                value={selectedWarehouse}
                placeholder="Select a warehouse"
                searchPlaceholder="Search warehouses by name or code..."
                onChange={(value) => {
                  setSelectedWarehouse(value);
                  resetRackForm();
                  resetBinForm();
                  clearNotices();
                }}
              />
            </Field>

            {selectedWarehouseData && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {selectedWarehouseData.name}
                </span>

                <span className="rounded-full bg-white px-2.5 py-1 font-mono">
                  {selectedWarehouseData.code}
                </span>

                <StatusBadge active={selectedWarehouseData.is_active} />
              </div>
            )}
          </div>
        )}

        {canViewWarehouse && selectedWarehouse && (
          <>
            {/* RACK AND BIN FORMS */}

            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              {(editingRack
                ? canUpdateWarehouse
                : canCreateLocations) && (
                <form
                  onSubmit={saveRack}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                >
                  <div className="mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-slate-800">
                        {editingRack ? "Edit Rack" : "Create New Rack"}
                      </h4>

                      {editingRack && (
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          Editing
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      Define a rack inside the selected warehouse.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <Field label="Rack Code">
                      <input
                        required
                        maxLength={30}
                        value={rackForm.code}
                        onChange={(event) =>
                          setRackForm((current) => ({
                            ...current,
                            code: event.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Example: RACK-A01"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Rack Name">
                      <input
                        required
                        maxLength={100}
                        value={rackForm.name}
                        onChange={(event) =>
                          setRackForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        placeholder="Example: Tyre Storage Rack"
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <FormActions
                    saving={saving}
                    editing={editingRack}
                    editLabel="Update Rack"
                    createLabel="Create Rack"
                    onCancel={resetRackForm}
                  />
                </form>
              )}

              {(editingBin
                ? canUpdateWarehouse
                : canCreateLocations) && (
                <form
                  onSubmit={saveBin}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                >
                  <div className="mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-slate-800">
                        {editingBin ? "Edit Bin" : "Create New Bin"}
                      </h4>

                      {editingBin && (
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          Editing
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      Add a specific storage position within a rack.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {!editingBin && (
                      <Field label="Parent Rack">
                        <SearchableDropdown
                          label="Parent Rack"
                          options={activeRackOptions}
                          value={binForm.rackId}
                          placeholder="Select an active rack"
                          searchPlaceholder="Search rack by code or name..."
                          onChange={(value) =>
                            setBinForm((current) => ({
                              ...current,
                              rackId: value,
                            }))
                          }
                          disabled={!activeRackOptions.length}
                        />
                      </Field>
                    )}

                    <Field label="Bin Code">
                      <input
                        required
                        maxLength={30}
                        value={binForm.code}
                        onChange={(event) =>
                          setBinForm((current) => ({
                            ...current,
                            code: event.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Example: BIN-A01-01"
                        className={inputClass}
                      />
                    </Field>

                    <Field
                      label="Bin Name"
                      hint="Optional description of this storage position."
                    >
                      <input
                        maxLength={100}
                        value={binForm.name}
                        onChange={(event) =>
                          setBinForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        placeholder="Example: Premium Tyres"
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <FormActions
                    saving={saving}
                    editing={editingBin}
                    editLabel="Update Bin"
                    createLabel="Create Bin"
                    onCancel={resetBinForm}
                  />
                </form>
              )}
            </div>

            {/* STORAGE STRUCTURE */}

            <div className="mt-7">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h4 className="font-bold text-slate-900">
                    Storage Structure
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    Racks and bins belonging to the selected warehouse.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                    {racks.length} Racks
                  </span>

                  <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                    {totalBinCount} Bins
                  </span>

                  <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    {activeBinCount} Active
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {racks.map((rack) => (
                  <div
                    key={rack.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <div className="flex flex-col gap-3 bg-slate-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h5 className="font-bold text-slate-900">
                            {rack.code}
                          </h5>

                          <StatusBadge active={rack.is_active} />
                        </div>

                        <p className="mt-2 text-sm text-slate-600">
                          {rack.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {(rack.bins || []).length} storage bin
                          {(rack.bins || []).length === 1 ? "" : "s"}
                        </p>
                      </div>

                      {canUpdateWarehouse && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => startEditRack(rack)}
                            className={secondaryButton}
                          >
                            Edit Rack
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => toggleRack(rack)}
                            className={secondaryButton}
                          >
                            {isActive(rack.is_active)
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-sm">
                        <thead className="border-y border-slate-100 bg-white text-xs uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-3 font-semibold">
                              Bin Code
                            </th>

                            <th className="px-4 py-3 font-semibold">
                              Bin Name
                            </th>

                            <th className="px-4 py-3 font-semibold">
                              Status
                            </th>

                            <th className="px-4 py-3 text-right font-semibold">
                              Actions
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {(rack.bins || []).map((bin) => (
                            <tr
                              key={bin.id}
                              className="transition hover:bg-slate-50"
                            >
                              <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                                {bin.code}
                              </td>

                              <td className="px-4 py-3 text-slate-600">
                                {bin.name || "Unnamed bin"}
                              </td>

                              <td className="px-4 py-3">
                                <StatusBadge active={bin.is_active} />
                              </td>

                              <td className="px-4 py-3">
                                {canUpdateWarehouse && (
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => startEditBin(bin)}
                                      className={smallButton}
                                    >
                                      Edit
                                    </button>

                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() => toggleBin(bin)}
                                      className={smallButton}
                                    >
                                      {isActive(bin.is_active)
                                        ? "Deactivate"
                                        : "Activate"}
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}

                          {!rack.bins?.length && (
                            <tr>
                              <td
                                colSpan={4}
                                className="px-4 py-7 text-center text-sm text-slate-500"
                              >
                                No bins have been created in this rack yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {!racks.length && (
                  <EmptyState
                    title="No racks found"
                    description={
                      canCreateLocations
                        ? "Create the first rack using the form above. You can then add bins inside it."
                        : "There are currently no racks in this warehouse."
                    }
                  />
                )}
              </div>
            </div>
          </>
        )}

        {canViewWarehouse && !selectedWarehouse && (
          <div className="mt-5">
            <EmptyState
              title="No active warehouse selected"
              description={
                canCreateWarehouse
                  ? "Create a warehouse or activate an existing one to manage its racks and bins."
                  : "Select an active warehouse to view and manage its storage locations."
              }
            />
          </div>
        )}
      </section>

      {/* RECEIVE PRODUCT STOCK */}

      {selectedProduct && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Receive Product Stock"
            description="Add inventory to the selected product and assign it to a specific warehouse bin."
          />

          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Product receiving
                </p>

                <p className="mt-1 text-base font-bold text-slate-900">
                  {selectedProduct.name}
                </p>

                <p className="mt-1 font-mono text-xs text-slate-600">
                  SKU: {selectedProduct.sku || "Not assigned"}
                </p>

                {selectedProduct.barcode && (
                  <p className="mt-1 font-mono text-xs text-slate-600">
                    Barcode: {selectedProduct.barcode}
                  </p>
                )}
              </div>

              <span className="inline-flex w-fit items-center rounded-lg bg-white px-3 py-2 text-xs font-semibold text-blue-700">
                Product ID: {selectedProduct.id}
              </span>
            </div>
          </div>

          {!canViewWarehouse ? (
            <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              Warehouse View permission is required to select a warehouse
              and bin.
            </p>
          ) : !canReceive ? (
            <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              Inventory create permission is required to add stock.
            </p>
          ) : (
            <form onSubmit={submitStock} className="mt-5 space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Warehouse">
                  <SearchableDropdown
                    label="Warehouse"
                    options={activeWarehouseOptions}
                    value={selectedWarehouse}
                    placeholder="Select warehouse"
                    searchPlaceholder="Search warehouse by name or code..."
                    onChange={(value) => {
                      setSelectedWarehouse(value);
                      setBinId("");
                    }}
                  />
                </Field>

                <Field
                  label="Rack and Bin"
                  hint={
                    availableBins.length
                      ? `${availableBins.length} active bin locations available.`
                      : "Create an active rack and bin before receiving stock."
                  }
                >
                  <SearchableDropdown
                    label="Rack and Bin"
                    options={binOptions}
                    value={binId}
                    placeholder="Select active bin"
                    searchPlaceholder="Search by rack code, rack name or bin..."
                    disabled={
                      !selectedWarehouse || availableBins.length === 0
                    }
                    onChange={setBinId}
                  />
                </Field>

                <Field
                  label="Quantity to Add"
                  hint="Enter a positive quantity. Up to 3 decimal places are supported."
                >
                  <input
                    required
                    inputMode="decimal"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    placeholder="Example: 10"
                    className={inputClass}
                  />
                </Field>

                <Field
                  label="Reference"
                  hint="Purchase order or invoice number, if available."
                >
                  <input
                    maxLength={150}
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    placeholder="Example: PO-2026-001"
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Notes" hint="Optional receiving notes.">
                <textarea
                  maxLength={5000}
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Enter additional receiving information..."
                  className={inputClass}
                />
              </Field>

              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Confirm stock receipt
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    The selected quantity will be recorded against this
                    product and bin.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    !canReceive ||
                    !selectedProduct ||
                    !selectedWarehouse ||
                    !binId ||
                    !quantity.trim()
                  }
                  className={primaryButton}
                >
                  {saving ? "Adding Stock..." : "Confirm Add Stock"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* CURRENT PRODUCT BIN ALLOCATION */}

      {selectedProduct && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Current Product Bin Allocation"
            description="Review the warehouse, rack, bin, and quantity currently assigned to this product."
          />

          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
            <div className="flex flex-col gap-2 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Allocation Records
                </p>

                <p className="mt-0.5 text-xs text-slate-500">
                  Product storage information
                </p>
              </div>

              <p className="text-xs font-semibold text-slate-500">
                {productLocations.length} record
                {productLocations.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-white text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">
                      Warehouse
                    </th>

                    <th className="px-4 py-3 font-semibold">Rack</th>

                    <th className="px-4 py-3 font-semibold">Bin</th>

                    <th className="px-4 py-3 text-right font-semibold">
                      Quantity
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {productLocations.map((location, index) => (
                    <tr
                      key={`${
                        location.warehouse_id || location.warehouse
                      }-${location.bin_id || location.bin}-${index}`}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {location.warehouse || "Not specified"}
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {location.rack || "Not specified"}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {location.bin || "Not specified"}
                      </td>

                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900">
                        {formatNumber(location.quantity)}
                      </td>
                    </tr>
                  ))}

                  {!productLocations.length && (
                    <tr>
                      <td colSpan={4} className="p-5">
                        <EmptyState
                          title="No bin allocation found"
                          description="This product does not currently have any recorded bin allocation."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}