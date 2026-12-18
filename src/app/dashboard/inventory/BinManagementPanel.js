"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const emptyWarehouse = { name: "", code: "", address: "" };
const emptyRack = { code: "", name: "" };
const emptyBin = { code: "", name: "", rackId: "" };

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------
   SEARCHABLE DROPDOWN
------------------------------------------------------- */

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

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  const filteredOptions = options.filter((option) =>
    String(option.label || "")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  // Close dropdown when clicking or tapping anywhere outside it.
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

  function selectOption(option) {
    if (option.disabled) return;

    onChange(option.value);
    setIsOpen(false);
    setSearch("");
  }

  function toggleDropdown() {
    if (disabled) return;

    setIsOpen((current) => !current);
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
        onClick={toggleDropdown}
        className={`${inputClass} flex min-h-[46px] items-center justify-between gap-3 text-left ${
          disabled ? "opacity-60" : ""
        }`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {selectedOption?.label || placeholder}
        </span>

        <span className="shrink-0 text-xs text-slate-500">
          {isOpen ? "Close" : "Select"}
        </span>
      </button>

      {isOpen && !disabled && (
        <div className="absolute left-0 top-full z-30 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2">
            <input
              type="search"
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setIsOpen(false);
                  setSearch("");
                }

                if (event.key === "Enter" && filteredOptions.length === 1) {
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
              {filteredOptions.length} of {options.length} options
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
/* -------------------------------------------------------
   HELPERS
------------------------------------------------------- */

function getProductLocations(product) {
  try {
    if (Array.isArray(product?.bin_locations)) {
      return product.bin_locations;
    }

    if (typeof product?.bin_locations === "string") {
      const parsed = JSON.parse(product.bin_locations || "[]");
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}

  return [];
}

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
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
          : "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function SummaryCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-5 text-slate-500">{hint}</p>}
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* -------------------------------------------------------
   BIN MANAGEMENT PANEL
------------------------------------------------------- */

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

  const selectedProduct = initialProduct || null;

  const hasPermission = useCallback(
    (module, action) =>
      permissions.some(
        (item) =>
          item.module_key === module && item.action === action
      ),
    [permissions]
  );

  const canViewWarehouse = hasPermission("warehouses", "view");
  const canCreateWarehouse = hasPermission("warehouses", "create");
  const canUpdateWarehouse = hasPermission("warehouses", "update");
  const canReceive = hasPermission("inventory", "create");

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => Boolean(warehouse.is_active)),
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

  const availableBins = useMemo(
    () =>
      racks
        .filter((rack) => Boolean(rack.is_active))
        .flatMap((rack) =>
          (rack.bins || [])
            .filter((bin) => Boolean(bin.is_active))
            .map((bin) => ({
              id: String(bin.id),
              rackId: String(rack.id),
              label: `${rack.code} - ${rack.name} / ${bin.code} - ${bin.name || "Unnamed bin"}`,
            }))
        ),
    [racks]
  );

  const productLocations = useMemo(
    () => getProductLocations(selectedProduct),
    [selectedProduct]
  );

  const activeRackCount = useMemo(
    () => racks.filter((rack) => Boolean(rack.is_active)).length,
    [racks]
  );

  const activeBinCount = useMemo(
    () =>
      racks.reduce(
        (total, rack) =>
          total +
          (rack.bins || []).filter((bin) => Boolean(bin.is_active)).length,
        0
      ),
    [racks]
  );

  const warehouseOptions = useMemo(
    () =>
      warehouses.map((warehouse) => ({
        value: String(warehouse.id),
        label: `${warehouse.name} (${warehouse.code})${
          warehouse.is_active ? "" : " - Inactive"
        }`,
        disabled: !warehouse.is_active,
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
        .filter((rack) => Boolean(rack.is_active))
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

  const loadWarehouses = useCallback(async () => {
    if (!canViewWarehouse) {
      setWarehouses([]);
      setSelectedWarehouse("");
      return;
    }

    const response = await fetch("/api/warehouses", {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load warehouses.");
    }

    const rows = data.warehouses || [];
    setWarehouses(rows);

    setSelectedWarehouse((current) => {
      if (
        current &&
        rows.some(
          (item) =>
            String(item.id) === String(current) &&
            Boolean(item.is_active)
        )
      ) {
        return current;
      }

      const active = rows.find((item) => item.is_active);
      return active ? String(active.id) : "";
    });
  }, [canViewWarehouse]);

  const loadLocations = useCallback(
    async (warehouseId) => {
      if (!canViewWarehouse || !warehouseId) {
        setRacks([]);
        setBinId("");
        return;
      }

      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(warehouseId)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load racks and bins."
        );
      }

      setRacks(data.racks || []);
      setBinId("");
    },
    [canViewWarehouse]
  );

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

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load warehouses."
          );
        }

        if (cancelled) return;

        const rows = data.warehouses || [];
        setWarehouses(rows);

        const active = rows.find((item) => item.is_active);
        setSelectedWarehouse(active ? String(active.id) : "");
      } catch (err) {
        if (!cancelled) setError(err.message);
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
          `/api/warehouse-locations?warehouseId=${encodeURIComponent(selectedWarehouse)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load warehouse locations."
          );
        }

        if (!cancelled) {
          setRacks(data.racks || []);
          setBinId("");
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [selectedWarehouse, canViewWarehouse]);

  async function runRequest(url, method, body) {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "The operation could not be completed."
      );
    }

    return data;
  }

  async function refreshAll() {
    await loadWarehouses();

    if (selectedWarehouse) {
      await loadLocations(selectedWarehouse);
    }

    if (onChange) {
      await onChange();
    }
  }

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

  async function saveWarehouse(event) {
    event.preventDefault();

    const editing = Boolean(editingWarehouse);

    if (editing ? !canUpdateWarehouse : !canCreateWarehouse) {
      setError("You do not have permission to perform this operation.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = await runRequest(
        editing
          ? `/api/warehouses/${editingWarehouse}`
          : "/api/warehouses",
        editing ? "PATCH" : "POST",
        warehouseForm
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

  function editWarehouse(warehouse) {
    if (!canUpdateWarehouse) return;

    setEditingWarehouse(String(warehouse.id));
    setWarehouseForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      address: warehouse.address || "",
    });

    setError("");
    setMessage("");
  }

  async function toggleWarehouse(warehouse) {
    if (!canUpdateWarehouse) return;

    const nextStatus = !Boolean(warehouse.is_active);

    if (
      !window.confirm(
        `${nextStatus ? "Activate" : "Deactivate"} warehouse "${warehouse.name}"?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = await runRequest(
        `/api/warehouses/${warehouse.id}`,
        "PATCH",
        { is_active: nextStatus }
      );

      setMessage(data.message || "Warehouse status updated.");
      await loadWarehouses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveRack(event) {
    event.preventDefault();

    const editing = Boolean(editingRack);

    if (editing ? !canUpdateWarehouse : !canCreateWarehouse) {
      setError("You do not have permission to perform this operation.");
      return;
    }

    if (!selectedWarehouse) {
      setError("Select a warehouse first.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = await runRequest(
        editing
          ? `/api/warehouse-locations/racks/${editingRack}`
          : "/api/warehouse-locations",
        editing ? "PATCH" : "POST",
        editing
          ? rackForm
          : {
              warehouseId: selectedWarehouse,
              ...rackForm,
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

  function startEditRack(rack) {
    if (!canUpdateWarehouse) return;

    setEditingRack(String(rack.id));
    setRackForm({
      code: rack.code || "",
      name: rack.name || "",
    });

    resetBinForm();
    setError("");
    setMessage("");
  }

  async function toggleRack(rack) {
    if (!canUpdateWarehouse) return;

    const nextStatus = !Boolean(rack.is_active);

    if (
      !window.confirm(
        `${nextStatus ? "Activate" : "Deactivate"} rack "${rack.code}"?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = await runRequest(
        `/api/warehouse-locations/racks/${rack.id}`,
        "PATCH",
        { is_active: nextStatus }
      );

      setMessage(data.message || "Rack status updated.");
      await loadLocations(selectedWarehouse);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveBin(event) {
    event.preventDefault();

    const editing = Boolean(editingBin);

    if (editing ? !canUpdateWarehouse : !canCreateWarehouse) {
      setError("You do not have permission to perform this operation.");
      return;
    }

    if (!editing && !binForm.rackId) {
      setError("Select a rack before creating a bin.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = await runRequest(
        editing
          ? `/api/warehouse-locations/bins/${editingBin}`
          : "/api/warehouse-locations/bins",
        editing ? "PATCH" : "POST",
        editing
          ? {
              code: binForm.code,
              name: binForm.name,
            }
          : {
              rackId: binForm.rackId,
              code: binForm.code,
              name: binForm.name,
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

  function startEditBin(bin) {
    if (!canUpdateWarehouse) return;

    setEditingBin(String(bin.id));
    setBinForm({
      code: bin.code || "",
      name: bin.name || "",
      rackId: String(bin.rack_id || ""),
    });

    resetRackForm();
    setError("");
    setMessage("");
  }

  async function toggleBin(bin) {
    if (!canUpdateWarehouse) return;

    const nextStatus = !Boolean(bin.is_active);

    if (
      !window.confirm(
        `${nextStatus ? "Activate" : "Deactivate"} bin "${bin.code}"?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = await runRequest(
        `/api/warehouse-locations/bins/${bin.id}`,
        "PATCH",
        { is_active: nextStatus }
      );

      setMessage(data.message || "Bin status updated.");
      await loadLocations(selectedWarehouse);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitStock(event) {
    event.preventDefault();

    if (!canReceive) {
      setError("Inventory create permission is required to add stock.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (!selectedProduct?.id) {
        throw new Error("No product was supplied to bin management.");
      }

      if (!selectedWarehouse) {
        throw new Error("Select a warehouse.");
      }

      if (!binId) {
        throw new Error("Select an active bin.");
      }

      if (
        !/^\d{1,11}(\.\d{1,3})?$/.test(quantity.trim()) ||
        Number(quantity) <= 0
      ) {
        throw new Error(
          "Enter a positive quantity with up to 3 decimal places."
        );
      }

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

      await refreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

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

  return (
    <div className="space-y-6 pb-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
            Inventory location control
          </p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Warehouse, Rack and Bin Management
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
            Organize storage locations, manage warehouse availability, and
            receive product stock directly into the correct bin.
          </p>

          {selectedProduct && (
            <div className="mt-6 inline-flex max-w-full flex-col rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur sm:flex-row sm:items-center sm:gap-5">
              <div>
                <p className="text-xs font-medium text-slate-300">
                  Current product
                </p>
                <p className="mt-1 truncate text-sm font-bold text-white">
                  {selectedProduct.name}
                </p>
              </div>
              <div className="mt-2 border-t border-white/15 pt-2 sm:mt-0 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-xs text-slate-300">SKU</p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {selectedProduct.sku || "Not assigned"}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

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

      {!canViewWarehouse && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Warehouse View permission is required to display warehouses, racks,
          and bins.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Warehouses"
          value={warehouses.length}
          description={`${activeWarehouses.length} currently active`}
        />
        <SummaryCard
          label="Active Racks"
          value={activeRackCount}
          description="In the selected warehouse"
        />
        <SummaryCard
          label="Active Bins"
          value={activeBinCount}
          description="Available storage locations"
        />
        <SummaryCard
          label="Product Allocations"
          value={productLocations.length}
          description="Recorded bin allocations"
        />
      </div>

      {!selectedProduct && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No product was supplied. Open this panel from a product detail page
          to receive stock and view product allocations.
        </div>
      )}

      {/* WAREHOUSE MANAGEMENT */}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Warehouse Management"
          description="Create warehouses, update their details, and control their availability."
          action={
            (canCreateWarehouse || canUpdateWarehouse) && (
              <button
                type="button"
                onClick={() => {
                  resetWarehouseForm();
                  setError("");
                  setMessage("");
                }}
                className={secondaryButton}
              >
                Clear Form
              </button>
            )
          }
        />

        {(editingWarehouse ? canUpdateWarehouse : canCreateWarehouse) && (
          <form
            onSubmit={saveWarehouse}
            className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5"
          >
            <div className="mb-4">
              <h4 className="text-sm font-bold text-slate-800">
                {editingWarehouse
                  ? "Update warehouse details"
                  : "Create a warehouse"}
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Enter a unique warehouse name and code.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Field label="Warehouse Name">
                <input
                  required
                  maxLength={150}
                  value={warehouseForm.name}
                  onChange={(e) =>
                    setWarehouseForm({
                      ...warehouseForm,
                      name: e.target.value,
                    })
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
                  onChange={(e) =>
                    setWarehouseForm({
                      ...warehouseForm,
                      code: e.target.value.toUpperCase(),
                    })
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
                  onChange={(e) =>
                    setWarehouseForm({
                      ...warehouseForm,
                      address: e.target.value,
                    })
                  }
                  placeholder="Enter warehouse address"
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button disabled={saving} className={primaryButton}>
                {saving
                  ? "Saving..."
                  : editingWarehouse
                    ? "Update Warehouse"
                    : "Create Warehouse"}
              </button>

              {editingWarehouse && (
                <button
                  type="button"
                  onClick={resetWarehouseForm}
                  className={secondaryButton}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {canViewWarehouse && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
            <div className="flex flex-col gap-2 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-bold text-slate-800">
                Registered Warehouses
              </p>
              <p className="text-xs text-slate-500">
                {warehouses.length} warehouse
                {warehouses.length === 1 ? "" : "s"} found
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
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
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        {warehouse.name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {warehouse.code}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-500">
                        {warehouse.address || "Not provided"}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge active={Boolean(warehouse.is_active)} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-2">
                          {canUpdateWarehouse && (
                            <>
                              <button
                                type="button"
                                onClick={() => editWarehouse(warehouse)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => toggleWarehouse(warehouse)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                              >
                                {warehouse.is_active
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
                          description="Create your first warehouse using the form above."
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
          description="Choose a warehouse, then organize its racks and storage bins."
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
                  setError("");
                  setMessage("");
                }}
              />
            </Field>

            {selectedWarehouseData && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold">
                  {selectedWarehouseData.name}
                </span>
                <span className="rounded-full bg-white px-2.5 py-1 font-mono">
                  {selectedWarehouseData.code}
                </span>
                <StatusBadge
                  active={Boolean(selectedWarehouseData.is_active)}
                />
              </div>
            )}
          </div>
        )}

        {canViewWarehouse && selectedWarehouse && (
          <>
            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              {(editingRack ? canUpdateWarehouse : canCreateWarehouse) && (
                <form
                  onSubmit={saveRack}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                >
                  <div className="mb-4">
                    <h4 className="font-bold text-slate-800">
                      {editingRack ? "Edit Rack" : "Create New Rack"}
                    </h4>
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
                        onChange={(e) =>
                          setRackForm({
                            ...rackForm,
                            code: e.target.value.toUpperCase(),
                          })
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
                        onChange={(e) =>
                          setRackForm({
                            ...rackForm,
                            name: e.target.value,
                          })
                        }
                        placeholder="Example: Tyre Storage Rack"
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button disabled={saving} className={primaryButton}>
                      {saving
                        ? "Saving..."
                        : editingRack
                          ? "Update Rack"
                          : "Create Rack"}
                    </button>
                    {editingRack && (
                      <button
                        type="button"
                        onClick={resetRackForm}
                        className={secondaryButton}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}

              {(editingBin ? canUpdateWarehouse : canCreateWarehouse) && (
                <form
                  onSubmit={saveBin}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
                >
                  <div className="mb-4">
                    <h4 className="font-bold text-slate-800">
                      {editingBin ? "Edit Bin" : "Create New Bin"}
                    </h4>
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
                            setBinForm({
                              ...binForm,
                              rackId: value,
                            })
                          }
                        />
                      </Field>
                    )}

                    <Field label="Bin Code">
                      <input
                        required
                        maxLength={30}
                        value={binForm.code}
                        onChange={(e) =>
                          setBinForm({
                            ...binForm,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="Example: BIN-A01-01"
                        className={inputClass}
                      />
                    </Field>

                    <Field
                      label="Bin Name"
                      hint="Optional description of the storage position."
                    >
                      <input
                        maxLength={100}
                        value={binForm.name}
                        onChange={(e) =>
                          setBinForm({
                            ...binForm,
                            name: e.target.value,
                          })
                        }
                        placeholder="Example: Premium Tyres"
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button disabled={saving} className={primaryButton}>
                      {saving
                        ? "Saving..."
                        : editingBin
                          ? "Update Bin"
                          : "Create Bin"}
                    </button>
                    {editingBin && (
                      <button
                        type="button"
                        onClick={resetBinForm}
                        className={secondaryButton}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            <div className="mt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900">
                    Storage Structure
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Racks and bins belonging to the selected warehouse.
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                    {racks.length} Racks
                  </span>
                  <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                    {racks.reduce(
                      (total, rack) => total + (rack.bins || []).length,
                      0
                    )}{" "}
                    Bins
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
                          <StatusBadge active={Boolean(rack.is_active)} />
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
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
                            {rack.is_active ? "Deactivate" : "Activate"}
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
                                <StatusBadge
                                  active={Boolean(bin.is_active)}
                                />
                              </td>
                              <td className="px-4 py-3">
                                {canUpdateWarehouse && (
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => startEditBin(bin)}
                                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() => toggleBin(bin)}
                                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                    >
                                      {bin.is_active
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
                      canCreateWarehouse
                        ? "Create the first rack using the form above."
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
              title="No warehouse selected"
              description="Select an active warehouse to view and manage its racks and bins."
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
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Product receiving
            </p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {selectedProduct.name}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-600">
              SKU: {selectedProduct.sku || "Not assigned"}
            </p>
          </div>

          {!canViewWarehouse ? (
            <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              Warehouse View permission is required to select a warehouse and
              bin.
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
                    disabled={!selectedWarehouse || availableBins.length === 0}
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
                    onChange={(e) => setQuantity(e.target.value)}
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
                    onChange={(e) => setReference(e.target.value)}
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
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter any additional receiving information..."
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
                    !binId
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
              <p className="text-sm font-bold text-slate-800">
                Allocation Records
              </p>
              <p className="text-xs text-slate-500">
                {productLocations.length} record
                {productLocations.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-white text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Warehouse</th>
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
                      key={`${location.warehouse_id || location.warehouse}-${location.bin_id || location.bin}-${index}`}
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
                        {Number(location.quantity || 0).toLocaleString(
                          "en-US"
                        )}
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