
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const emptyForm = {
  name: "",
  code: "",
  address: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60";

function StatCard({ title, value, description, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    slate: "bg-slate-100 text-slate-600 ring-slate-200",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl ring-1 ${colors[color]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function Alert({ type, children, onClose }) {
  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <div
      className={`mb-5 flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5 text-sm ${styles}`}
      role="alert"
    >
      <div className="flex items-start gap-2">
        <span className="font-bold">
          {type === "error" ? "!" : ""}
        </span>
        <p>{children}</p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-lg px-2 py-1 font-bold opacity-70 transition hover:bg-black/5 hover:opacity-100"
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [canCreate, setCanCreate] = useState(false);
  const [canUpdate, setCanUpdate] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadWarehouses = useCallback(async () => {
    setError("");

    try {
      const response = await fetch("/api/warehouses", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load warehouses.");
      }

      setWarehouses(data.warehouses || []);
    } catch (err) {
      setError(err.message || "Unable to load warehouses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const [warehouseResponse, permissionResponse] = await Promise.all([
          fetch("/api/warehouses", { cache: "no-store" }),
          fetch("/api/permissions/current", { cache: "no-store" }),
        ]);

        const [warehouseData, permissionData] = await Promise.all([
          warehouseResponse.json(),
          permissionResponse.json(),
        ]);

        if (cancelled) return;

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

        setWarehouses(warehouseData.warehouses || []);

        const permissions = permissionData.permissions || [];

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
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to initialize warehouse management."
          );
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

  const filteredWarehouses = useMemo(() => {
    const term = search.trim().toLowerCase();

    return warehouses.filter((warehouse) => {
      const name = (warehouse.name || "").toLowerCase();
      const code = (warehouse.code || "").toLowerCase();
      const address = (warehouse.address || "").toLowerCase();

      const matchesSearch =
        !term ||
        name.includes(term) ||
        code.includes(term) ||
        address.includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && warehouse.is_active) ||
        (statusFilter === "INACTIVE" && !warehouse.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [warehouses, search, statusFilter]);

  const activeCount = warehouses.filter(
    (item) => item.is_active
  ).length;

  const inactiveCount = warehouses.length - activeCount;

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function startEdit(warehouse) {
    setEditingId(String(warehouse.id));

    setForm({
      name: warehouse.name || "",
      code: warehouse.code || "",
      address: warehouse.address || "",
    });

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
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
        editing ? `/api/warehouses/${editingId}` : "/api/warehouses",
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
        throw new Error(data.message || "Unable to save warehouse.");
      }

      setMessage(data.message || "Warehouse saved successfully.");

      resetForm();

      await loadWarehouses();
    } catch (err) {
      setError(err.message || "Unable to save warehouse.");
    } finally {
      setSaving(false);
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

    setError("");
    setMessage("");
    setBusyId(warehouse.id);

    try {
      const response = await fetch(`/api/warehouses/${warehouse.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_active: nextStatus,
        }),
      });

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
      setError(err.message || `Unable to ${action} warehouse.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-lg">
          <div className="flex flex-col justify-between gap-6 px-5 py-7 sm:px-8 sm:py-9 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
              >
                Back to Dashboard
              </Link>

              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                  INVENTORY & LOGISTICS
                </p>

                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Warehouse Management
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                  Manage warehouse locations, monitor availability and
                  organize your inventory operations from one place.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/dashboard/warehouses/add-stock"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500"
              >
                <span className="text-lg">+</span>
                Add Stock
              </Link>

              <Link
                href="/dashboard/warehouse-transfers"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                Warehouse Transfers
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-5 py-3 sm:px-8">
            <p className="text-xs font-medium text-slate-300">
              Warehouse operations overview
            </p>

            <span className="rounded-lg border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-bold text-white">
              {warehouses.length} Total Locations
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

        {/* STATISTICS */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Warehouses"
            value={warehouses.length}
            description="All registered locations"
            icon="▦"
            color="blue"
          />

          <StatCard
            title="Active Warehouses"
            value={activeCount}
            description="Currently available locations"
            icon=""
            color="emerald"
          />

          <StatCard
            title="Inactive Warehouses"
            value={inactiveCount}
            description="Currently unavailable locations"
            icon="◷"
            color="slate"
          />
        </section>

        {/* CREATE / EDIT FORM */}
        {(canCreate || (editingId && canUpdate)) && (
          <section
            id="warehouse-form"
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-100 bg-gradient-to-r from-white to-blue-50/60 px-5 py-5 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-xl text-blue-700">
                    {editingId ? "✎" : "+"}
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {editingId
                        ? "Edit Warehouse"
                        : "Create New Warehouse"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      {editingId
                        ? "Update the selected warehouse information."
                        : "Register a new warehouse location in your system."}
                    </p>
                  </div>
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
                    Warehouse Name
                    <span className="ml-1 text-red-500">*</span>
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

                  <p className="mt-1.5 text-xs text-slate-400">
                    Enter a clear and recognizable location name.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="warehouse-code"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Warehouse Code
                    <span className="ml-1 text-red-500">*</span>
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

                  <p className="mt-1.5 text-xs text-slate-400">
                    Use a unique code to identify this warehouse.
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="warehouse-address"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Warehouse Address
                    <span className="ml-2 text-xs font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>

                  <textarea
                    id="warehouse-address"
                    name="address"
                    value={form.address}
                    onChange={updateField}
                    rows={3}
                    placeholder="Enter complete warehouse address..."
                    className={`${inputClass} resize-y`}
                  />

                  <p className="mt-1.5 text-xs text-slate-400">
                    Include street, city or other useful location details.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className={primaryButton}
                >
                  {saving ? (
                    <>
                      <span className="animate-spin">◌</span>
                      Saving...
                    </>
                  ) : (
                    <>
                      <span>{editingId ? "" : "+"}</span>
                      {editingId
                        ? "Update Warehouse"
                        : "Create Warehouse"}
                    </>
                  )}
                </button>

                {!editingId && (
                  <button
                    type="button"
                    onClick={() => setForm(emptyForm)}
                    disabled={saving}
                    className={secondaryButton}
                  >
                    Clear Form
                  </button>
                )}

                <p className="text-xs text-slate-400 sm:ml-auto">
                  Fields marked with * are required.
                </p>
              </div>
            </form>
          </section>
        )}

        {/* WAREHOUSE DIRECTORY */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  Warehouse Directory
                </h2>

                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {filteredWarehouses.length}
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                View, search and manage your registered warehouse locations.
              </p>
            </div>

            <button
              type="button"
              onClick={loadWarehouses}
              disabled={loading}
              className={secondaryButton}
            >
              <span className={loading ? "animate-spin" : ""}>
                ↻
              </span>
              {loading ? "Refreshing..." : "Refresh Data"}
            </button>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-5 sm:grid-cols-[1fr_220px] sm:px-7">
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">
                ⌕
              </span>

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by warehouse name, code or address..."
                className={`${inputClass} pl-11`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClass}
              aria-label="Filter warehouses by status"
            >
              <option value="ALL">All Warehouses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>

          {/* TABLE */}
          {loading ? (
            <div className="space-y-4 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="flex animate-pulse items-center gap-4"
                >
                  <div className="h-11 w-11 rounded-xl bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 rounded bg-slate-100" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                  <div className="h-7 w-20 rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredWarehouses.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl text-slate-400">
                ▦
              </div>

              <h3 className="mt-5 text-base font-bold text-slate-800">
                {warehouses.length === 0
                  ? "No warehouses registered yet"
                  : "No matching warehouses found"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {warehouses.length === 0
                  ? "Start by creating your first warehouse to organize your inventory locations."
                  : "Try changing your search term or selecting a different warehouse status."}
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {search || statusFilter !== "ALL" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                    }}
                    className={secondaryButton}
                  >
                    Clear Filters
                  </button>
                ) : null}

                {canCreate && warehouses.length === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById("warehouse-form")
                        ?.scrollIntoView({
                          behavior: "smooth",
                          block: "center",
                        })
                    }
                    className={primaryButton}
                  >
                    + Create First Warehouse
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Warehouse
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Warehouse Code
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Address
                    </th>

                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    {(canUpdate || canCreate) && (
                      <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredWarehouses.map((warehouse) => (
                    <tr
                      key={warehouse.id}
                      className="transition hover:bg-blue-50/40"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                            {(warehouse.name || "W")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <p className="font-bold text-slate-900">
                              {warehouse.name}
                            </p>

                            <p className="mt-0.5 text-xs text-slate-400">
                              Warehouse #{warehouse.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold text-slate-700">
                          {warehouse.code}
                        </span>
                      </td>

                      <td className="max-w-xs px-6 py-4">
                        <p
                          className="line-clamp-2 text-sm leading-5 text-slate-600"
                          title={warehouse.address || ""}
                        >
                          {warehouse.address || (
                            <span className="italic text-slate-400">
                              No address provided
                            </span>
                          )}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                            warehouse.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              warehouse.is_active
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {warehouse.is_active ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>

                      {(canUpdate || canCreate) && (
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {canUpdate && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEdit(warehouse)}
                                  disabled={saving || busyId !== null}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() => toggleStatus(warehouse)}
                                  disabled={busyId !== null || saving}
                                  className={`rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                                    warehouse.is_active
                                      ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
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
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TABLE FOOTER */}
          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
            <p className="text-xs font-medium text-slate-500">
              Showing{" "}
              <span className="font-bold text-slate-800">
                {filteredWarehouses.length}
              </span>{" "}
              of{" "}
              <span className="font-bold text-slate-800">
                {warehouses.length}
              </span>{" "}
              warehouses
            </p>

            <p className="text-xs text-slate-400">
              Warehouse Management
            </p>
          </div>
        </section>

        {/* PAGE FOOTER */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
          <p className="text-xs text-slate-400">
            Manage your warehouse network and availability.
          </p>

          {/* <Link
            href="/dashboard"
            className="text-xs font-semibold text-blue-600 transition hover:text-blue-800"
          >
            Return to Dashboard
          </Link> */}
        </div>
      </div>
    </main>
  );
}
