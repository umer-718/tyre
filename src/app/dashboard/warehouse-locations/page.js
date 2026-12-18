
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const emptyRack = { code: "", name: "" };
const emptyBin = { code: "", name: "" };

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
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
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

export default function WarehouseLocationsPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [racks, setRacks] = useState([]);

  const [rackForm, setRackForm] = useState(emptyRack);
  const [binForm, setBinForm] = useState(emptyBin);

  const [editingRackId, setEditingRackId] = useState(null);
  const [editingBinId, setEditingBinId] = useState(null);
  const [selectedRackId, setSelectedRackId] = useState("");

  const [canCreate, setCanCreate] = useState(false);
  const [canUpdate, setCanUpdate] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const [showRackForm, setShowRackForm] = useState(false);
  const [showBinForm, setShowBinForm] = useState(false);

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

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const [warehouseResponse, permissionResponse] =
          await Promise.all([
            fetch("/api/warehouses", { cache: "no-store" }),
            fetch("/api/permissions/current", { cache: "no-store" }),
          ]);

        const [warehouseData, permissionData] = await Promise.all([
          warehouseResponse.json(),
          permissionResponse.json(),
        ]);

        if (!warehouseResponse.ok || !warehouseData.success) {
          throw new Error(
            warehouseData.message || "Unable to load warehouses."
          );
        }

        if (!permissionResponse.ok || !permissionData.success) {
          throw new Error(
            permissionData.message || "Unable to load permissions."
          );
        }

        if (cancelled) return;

        const available = warehouseData.warehouses || [];
        const permissions = permissionData.permissions || [];

        setWarehouses(available);

        setCanCreate(
          permissions.some(
            (item) =>
              item.module_key === "warehouses" &&
              item.action === "create"
          )
        );

        setCanUpdate(
          permissions.some(
            (item) =>
              item.module_key === "warehouses" &&
              item.action === "update"
          )
        );

        if (available.length > 0) {
          setWarehouseId(String(available[0].id));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to initialize page.");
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

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError("");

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
  }, [warehouseId]);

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

  function openRackForm() {
    resetBin();
    resetRack();
    setShowRackForm(true);
    setError("");
    setMessage("");
  }

  function openBinForm(rackId = "") {
    resetRack();
    resetBin();
    setSelectedRackId(String(rackId));
    setShowBinForm(true);
    setError("");
    setMessage("");
  }

  async function refresh() {
    if (refreshing || !warehouseId) return;

    setRefreshing(true);
    setError("");

    try {
      await loadLocations(warehouseId);
    } catch (err) {
      setError(err.message || "Unable to refresh locations.");
    } finally {
      setRefreshing(false);
    }
  }

  async function submitRack(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const editing = Boolean(editingRackId);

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

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const editing = Boolean(editingBinId);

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

  async function updateStatus(type, item) {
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

      setMessage(
        data.message || `${label} status updated successfully.`
      );

      await loadLocations(warehouseId);
    } catch (err) {
      setError(err.message || `Unable to update ${label} status.`);
    } finally {
      setBusyId(null);
    }
  }

  function editRack(rack) {
    resetBin();

    setEditingRackId(String(rack.id));
    setRackForm({
      code: rack.code || "",
      name: rack.name || "",
    });

    setShowRackForm(true);
    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editBin(bin) {
    resetRack();

    setSelectedRackId(String(bin.rack_id));
    setEditingBinId(String(bin.id));
    setBinForm({
      code: bin.code || "",
      name: bin.name || "",
    });

    setShowBinForm(true);
    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const totalLocations = stats.totalRacks + stats.totalBins;

  const sectionClass =
    "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";

  const sectionHeaderClass =
    "border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* DARK PAGE HEADER ONLY */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="flex flex-col justify-between gap-6 px-5 py-7 sm:px-8 sm:py-9 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
              >
                Back to Dashboard
              </Link>

              <div className="mt-6">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                    Inventory and Logistics
                  </span>
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Warehouse Locations
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                  Organize your warehouse storage structure by managing
                  racks and bins. Maintain clear and accurate inventory
                  locations across your warehouses.
                </p>
              </div>
            </div>

            {warehouseId && canCreate && (
              <div className="flex flex-wrap gap-3">
                {/* <button
                  type="button"
                  onClick={openRackForm}
                  className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Add Rack
                </button>

                <button
                  type="button"
                  onClick={() => openBinForm()}
                  disabled={!stats.activeRacks}
                  className="inline-flex items-center justify-center rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add Bin
                </button> */}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white/5 px-5 py-3 sm:px-8">
            <p className="text-xs font-medium text-slate-300">
              Warehouse storage structure overview
            </p>

            <span className="rounded-lg border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs font-bold text-blue-200">
              {totalLocations} Total Locations
            </span>
          </div>
        </section>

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
          <div className={sectionHeaderClass}>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Current Workspace
            </p>

            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Select Warehouse
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Choose the warehouse whose racks and bins you want to manage.
            </p>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:items-end sm:px-7">
            <div>
              <label htmlFor="warehouse-select" className={labelClass}>
                Warehouse
              </label>

              <select
                id="warehouse-select"
                value={warehouseId}
                onChange={(event) => {
                  setWarehouseId(event.target.value);
                  resetRack();
                  resetBin();
                  setMessage("");
                  setSearch("");
                }}
                className={inputClass}
                disabled={loading}
              >
                <option value="">Select warehouse</option>

                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.code})
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs leading-5 text-slate-500 sm:pb-1">
              Only warehouses accessible to your account are displayed.
            </p>
          </div>

          {!loading && warehouses.length === 0 && (
            <div className="mx-5 mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 sm:mx-7">
              No accessible warehouses are assigned to your account.
            </div>
          )}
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

        {/* RACK FORM */}
        {showRackForm &&
          warehouseId &&
          (canCreate || (editingRackId && canUpdate)) && (
            <section id="rack-form" className={sectionClass}>
              <div className={sectionHeaderClass}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {editingRackId ? "Edit Storage Rack" : "Create New Rack"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Enter the rack code and descriptive name.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={resetRack}
                    disabled={saving}
                    className={secondaryButton}
                  >
                    Close
                  </button>
                </div>
              </div>

              <form onSubmit={submitRack} className="p-5 sm:p-7">
                <div className="grid gap-5 md:grid-cols-2">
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
                          code: event.target.value,
                        }))
                      }
                      required
                      maxLength={30}
                      disabled={saving}
                    />

                    <p className="mt-1.5 text-xs text-slate-400">
                      Enter a unique identifier for this rack.
                    </p>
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
                      disabled={saving}
                    />

                    <p className="mt-1.5 text-xs text-slate-400">
                      Provide a recognizable name for this rack.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    className={primaryButton}
                    disabled={saving}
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

                  <p className="text-xs text-slate-400 sm:ml-auto">
                    Fields marked with * are required.
                  </p>
                </div>
              </form>
            </section>
          )}

        {/* BIN FORM */}
        {showBinForm &&
          warehouseId &&
          (canCreate || (editingBinId && canUpdate)) && (
            <section id="bin-form" className={sectionClass}>
              <div className={sectionHeaderClass}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {editingBinId ? "Edit Storage Bin" : "Create New Bin"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Assign this bin to a rack in the selected warehouse.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={resetBin}
                    disabled={saving}
                    className={secondaryButton}
                  >
                    Close
                  </button>
                </div>
              </div>

              <form onSubmit={submitBin} className="p-5 sm:p-7">
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
                      disabled={Boolean(editingBinId) || saving}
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
                          code: event.target.value,
                        }))
                      }
                      required
                      maxLength={30}
                      disabled={saving}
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
                      disabled={saving}
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="submit"
                    className={primaryButton}
                    disabled={saving || !selectedRackId}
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

                  <p className="text-xs text-slate-400 sm:ml-auto">
                    Fields marked with * are required.
                  </p>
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
                View, search and manage your warehouse storage locations.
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

          {/* SEARCH */}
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
                Choose a warehouse above to view and manage its racks and bins.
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
                  : "Start by creating your first rack, then add storage bins inside it."}
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className={secondaryButton}
                  >
                    Clear Search
                  </button>
                )}

                {!search && canCreate && (
                  <button
                    type="button"
                    onClick={openRackForm}
                    className={primaryButton}
                  >
                    Create First Rack
                  </button>
                )}
              </div>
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

                    <div className="flex flex-wrap items-center gap-2">
                      {canCreate && rack.is_active && (
                        <button
                          type="button"
                          onClick={() => openBinForm(rack.id)}
                          className={secondaryButton}
                        >
                          Add Bin
                        </button>
                      )}

                      {canUpdate && (
                        <>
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
                        </>
                      )}
                    </div>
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

                        {canCreate && rack.is_active && (
                          <button
                            type="button"
                            onClick={() => openBinForm(rack.id)}
                            className="mt-4 text-sm font-semibold text-blue-700 transition hover:text-blue-900 hover:underline"
                          >
                            Add the First Bin
                          </button>
                        )}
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
              <span className="font-bold text-slate-800">
                {racks.length}
              </span>{" "}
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
            Manage warehouse racks, bins and storage availability.
          </p>

          <Link
            href="/dashboard"
            className="text-xs font-semibold text-blue-700 transition hover:text-blue-900"
          >
            Return to Dashboard
          </Link>
        </footer>
      </div>
    </main>
  );
}
