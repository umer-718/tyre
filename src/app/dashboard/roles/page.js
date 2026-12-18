"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

/* =========================================================
   VISIBLE ROLE MANAGEMENT MODULES

   WooCommerce is included.
   Vehicle Fitment is included.
   Sales and Purchasing use Inventory permissions.
   Hidden module permissions are preserved when saving.
========================================================= */

const VISIBLE_MODULES = [
  "dashboard",
  "inventory",
  "warehouses",
  "fitment",
  "woocommerce",
  "users",
  "settings",
];

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];

const inputClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50";

function normalizeRole(value) {
  return String(value ?? "").trim().toUpperCase();
}

function isProtectedRoleName(name) {
  return FULL_ACCESS_ROLES.includes(normalizeRole(name));
}

function isEmployeeRole(name) {
  return normalizeRole(name) === "EMPLOYEE";
}

function isEditableRole(role) {
  if (!role) return false;
  return !isProtectedRoleName(role.name);
}

function StatCard({
  title,
  value,
  description,
  accent = "blue",
}) {
  const accents = {
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${accents[accent]}`}
        >
          {accent === "blue"
            ? "R"
            : accent === "emerald"
              ? "M"
              : "P"}
        </div>
      </div>
    </div>
  );
}

function Alert({
  type = "success",
  children,
  onDismiss,
}) {
  const styles =
    type === "error"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : "border-blue-200 bg-blue-50 text-blue-800";

  return (
    <div
      className={`mb-5 flex items-start justify-between gap-4 rounded-xl border px-4 py-3.5 text-sm ${styles}`}
      role="status"
    >
      <p className="min-w-0 break-words font-medium">
        {children}
      </p>

      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-lg px-2 py-1 font-bold opacity-60 transition hover:bg-black/5 hover:opacity-100"
      >
        Dismiss
      </button>
    </div>
  );
}

function PermissionCheckbox({
  permission,
  checked,
  disabled,
  onChange,
}) {
  return (
    <label
      className={`flex min-w-0 w-full items-center gap-2 rounded-lg border px-2.5 py-2.5 text-sm transition ${
        checked
          ? "border-blue-200 bg-blue-50/70 text-blue-800"
          : "border-slate-100 bg-white text-slate-600 hover:border-slate-200 hover:bg-slate-50"
      } ${
        disabled
          ? "cursor-not-allowed opacity-70"
          : "cursor-pointer"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="h-4 w-4 shrink-0 rounded border-slate-300 accent-blue-700"
      />

      <span className="min-w-0 break-words font-medium capitalize">
        {permission.action}
      </span>
    </label>
  );
}

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [permissions, setPermissions] = useState([]);

  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  const [roleName, setRoleName] = useState("");
  const [description, setDescription] = useState("");

  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDescription, setNewRoleDescription] = useState("");

  const [roleSearch, setRoleSearch] = useState("");
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  /* =========================================================
     SELECTED ROLE
  ========================================================= */

  const selectedRole = useMemo(
    () =>
      roles.find(
        (role) =>
          String(role.id) === String(selectedRoleId)
      ) || null,
    [roles, selectedRoleId]
  );

  const isProtectedRole = isProtectedRoleName(
    selectedRole?.name
  );

  const canEditSelectedRole = isEditableRole(selectedRole);

  /* =========================================================
     FILTER MODULES
  ========================================================= */

  const visibleModules = useMemo(() => {
    return modules.filter((module) =>
      VISIBLE_MODULES.includes(
        String(module.module_key || "")
          .trim()
          .toLowerCase()
      )
    );
  }, [modules]);

  const visiblePermissions = useMemo(() => {
    const visibleModuleIds = new Set(
      visibleModules.map((module) => String(module.id))
    );

    return permissions.filter((permission) =>
      visibleModuleIds.has(String(permission.module_id))
    );
  }, [permissions, visibleModules]);

  /* =========================================================
     FILTER ROLES
  ========================================================= */

  const filteredRoles = useMemo(() => {
    const search = roleSearch.trim().toLowerCase();

    if (!search) return roles;

    return roles.filter((role) =>
      String(role.name || "")
        .toLowerCase()
        .includes(search)
    );
  }, [roles, roleSearch]);

  const matchingRoleExists = useMemo(
    () =>
      roles.some(
        (role) =>
          normalizeRole(role.name) ===
          normalizeRole(roleSearch)
      ),
    [roles, roleSearch]
  );

  /* =========================================================
     SELECT ROLE

     Hidden permissions are preserved.
     ADMIN and MANAGER receive full access.
  ========================================================= */

  const selectRole = useCallback((role, allPermissions = []) => {
  if (!role) return;

  setSelectedRoleId(String(role.id));

  const protectedRole = isProtectedRoleName(role.name);

  const permissionIds = protectedRole
    ? allPermissions.map((permission) => String(permission.id))
    : (role.permissions || []).map((id) => String(id));

  setSelectedPermissions([...new Set(permissionIds)]);
  setRoleName(role.name || "");
  setDescription(role.description || "");

  setRoleSearch("");
  setRoleDropdownOpen(false);

  setError("");
  setMessage("");
}, []);

  /* =========================================================
     LOAD ROLES
  ========================================================= */

  const loadRoles = useCallback(
    async (preferredId) => {
      setError("");

      try {
        const response = await fetch("/api/roles", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load roles."
          );
        }

        const nextRoles = data.roles || [];
        const nextModules = data.modules || [];
        const nextPermissions = data.permissions || [];

        setRoles(nextRoles);
        setModules(nextModules);
        setPermissions(nextPermissions);

        if (nextRoles.length) {
          const roleToSelect =
            nextRoles.find(
              (role) =>
                String(role.id) ===
                String(preferredId || selectedRoleId)
            ) || nextRoles[0];

          selectRole(roleToSelect, nextPermissions);
        } else {
          setSelectedRoleId("");
          setSelectedPermissions([]);
          setRoleName("");
          setDescription("");
        }
      } catch (err) {
        setError(
          err.message || "Unable to load roles."
        );
      } finally {
        setLoading(false);
      }
    },
    [selectedRoleId, selectRole]
  );

  /* =========================================================
     INITIAL DATA FETCH
  ========================================================= */

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialRoles() {
      try {
        const response = await fetch("/api/roles", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load roles."
          );
        }

        if (cancelled) return;

        const nextRoles = data.roles || [];
        const nextPermissions = data.permissions || [];

        setRoles(nextRoles);
        setModules(data.modules || []);
        setPermissions(nextPermissions);

        if (nextRoles.length) {
          const adminRole =
            nextRoles.find(
              (role) =>
                normalizeRole(role.name) === "ADMIN"
            ) || nextRoles[0];

          selectRole(adminRole, nextPermissions);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Unable to load roles."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialRoles();

    return () => {
      cancelled = true;
    };
  }, [selectRole]);

  /* =========================================================
     GROUP VISIBLE PERMISSIONS
  ========================================================= */

  const groupedPermissions = useMemo(() => {
    return visibleModules.map((module) => ({
      ...module,
      permissions: visiblePermissions.filter(
        (permission) =>
          String(permission.module_id) ===
          String(module.id)
      ),
    }));
  }, [visibleModules, visiblePermissions]);

  const totalPermissions = visiblePermissions.length;

  const totalSelected = visiblePermissions.filter(
    (permission) =>
      selectedPermissions.includes(
        String(permission.id)
      )
  ).length;

  const selectedPercentage =
    totalPermissions > 0
      ? Math.round(
          (totalSelected / totalPermissions) * 100
        )
      : 0;

  /* =========================================================
     ROLE DROPDOWN

     The dropdown panel uses normal document flow.
     It is NOT absolutely positioned, so it cannot be
     clipped or hidden behind the role details section.
  ========================================================= */

  function toggleRoleDropdown() {
    setRoleDropdownOpen((current) => {
      const next = !current;

      if (next) {
        setRoleSearch("");
      }

      return next;
    });
  }

  function closeRoleDropdown() {
    setRoleDropdownOpen(false);
    setRoleSearch("");
  }

  /* =========================================================
     PERMISSION TOGGLE
  ========================================================= */

  function togglePermission(permissionId) {
    if (isProtectedRole) return;

    const id = String(permissionId);

    setSelectedPermissions((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function toggleModule(modulePermissions) {
    if (isProtectedRole) return;

    const ids = modulePermissions.map((permission) =>
      String(permission.id)
    );

    const allSelected =
      ids.length > 0 &&
      ids.every((id) =>
        selectedPermissions.includes(id)
      );

    setSelectedPermissions((current) =>
      allSelected
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])]
    );
  }

  /* =========================================================
     CREATE ROLE
  ========================================================= */

  async function createRoleRequest(
    name,
    roleDescription = ""
  ) {
    const cleanName = normalizeRole(name);

    if (!cleanName) {
      throw new Error("Please enter a role name.");
    }

    if (!/^[A-Z][A-Z0-9_]{1,49}$/.test(cleanName)) {
      throw new Error(
        "Role name must start with a letter and contain only letters, numbers, and underscores."
      );
    }

    if (isProtectedRoleName(cleanName)) {
      throw new Error(
        "This protected system role already exists."
      );
    }

    const existingRole = roles.find(
      (role) =>
        normalizeRole(role.name) === cleanName
    );

    if (existingRole) {
      selectRole(existingRole);

      setMessage(
        "This role already exists. The saved role has been selected."
      );

      return;
    }

    const response = await fetch("/api/roles", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: cleanName,
        description: roleDescription,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Unable to create role."
      );
    }

    setNewRoleName("");
    setNewRoleDescription("");
    setRoleSearch("");
    setRoleDropdownOpen(false);

    await loadRoles(String(data.role.id));

    setMessage(
      data.message || "Role created successfully."
    );
  }

  async function createRole(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await createRoleRequest(
        newRoleName,
        newRoleDescription
      );
    } catch (err) {
      setError(
        err.message || "Unable to create role."
      );
    } finally {
      setSaving(false);
    }
  }

  async function createRoleFromDropdown() {
    if (saving || !roleSearch.trim()) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await createRoleRequest(roleSearch);
    } catch (err) {
      setError(
        err.message || "Unable to create role."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =========================================================
     SAVE ROLE

     Submit all selected permission IDs.
     Hidden module permissions remain preserved.
  ========================================================= */

  async function saveRole() {
    if (!selectedRole || saving) return;

    if (isProtectedRole) {
      setError(
        "ADMIN and MANAGER permissions are protected and cannot be changed."
      );
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/roles", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roleId: selectedRole.id,
          name: roleName,
          description,
          permissions: [
            ...new Set(selectedPermissions),
          ].map(Number),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save role."
        );
      }

      setMessage(
        data.message || "Role updated successfully."
      );

      await loadRoles(selectedRole.id);
    } catch (err) {
      setError(
        err.message || "Unable to save role."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =========================================================
     DELETE ROLE

     ADMIN and MANAGER are protected.
  ========================================================= */

  async function deleteRole() {
    if (!selectedRole || isProtectedRole || saving) {
      return;
    }

    const confirmed = window.confirm(
      `Delete the role "${selectedRole.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/roles", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roleId: selectedRole.id,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to delete role."
        );
      }

      setMessage(
        data.message || "Role deleted successfully."
      );

      await loadRoles();
    } catch (err) {
      setError(
        err.message || "Unable to delete role."
      );
    } finally {
      setSaving(false);
    }
  }

  /* =========================================================
     ROLE DISPLAY HELPERS
  ========================================================= */

  function getRoleTypeLabel(role) {
    if (isProtectedRoleName(role?.name)) {
      return "Protected full access";
    }

    if (isEmployeeRole(role?.name)) {
      return "Standard role";
    }

    return role?.is_system
      ? "System role"
      : "Custom role";
  }

  function getRoleTypeClass(role) {
    if (isProtectedRoleName(role?.name)) {
      return "bg-blue-50 text-blue-700";
    }

    if (isEmployeeRole(role?.name)) {
      return "bg-emerald-50 text-emerald-700";
    }

    return role?.is_system
      ? "bg-slate-200 text-slate-700"
      : "bg-emerald-50 text-emerald-700";
  }

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 px-3 py-5 text-slate-800 sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto w-full max-w-7xl min-w-0">

        {/* PAGE HEADER */}

        <header className="mb-7 overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-lg shadow-slate-900/10">
          <div className="px-5 py-7 sm:px-8 sm:py-8">
            <Link
              href="/dashboard"
              className={primaryButton}
            >
              Back to Dashboard
            </Link>

            <div className="mt-7 flex min-w-0 flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
                  Administration
                </p>

                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Role Management
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                  Manage employee roles and control access
                  to different ERP modules, features, and
                  actions.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white">
                  {roles.length} Roles
                </span>

                <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white">
                  {visibleModules.length} Modules
                </span>

                <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white">
                  {totalPermissions} Permissions
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 bg-black/10 px-5 py-3 sm:px-8">
            <p className="text-xs text-slate-300">
              Administration / Role Management
            </p>
          </div>
        </header>

        {/* NOTIFICATIONS */}

        {message && (
          <Alert
            type="success"
            onDismiss={() => setMessage("")}
          >
            {message}
          </Alert>
        )}

        {error && (
          <Alert
            type="error"
            onDismiss={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {/* STATISTICS */}

        <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Roles"
            value={roles.length}
            description="System and custom roles"
            accent="blue"
          />

          <StatCard
            title="ERP Modules"
            value={visibleModules.length}
            description="Visible configurable areas"
            accent="emerald"
          />

          <StatCard
            title="Available Permissions"
            value={totalPermissions}
            description="Access actions across visible modules"
            accent="violet"
          />
        </div>

        {/* CREATE ROLE */}

        <section className="mb-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  New configuration
                </p>

                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  Create Custom Role
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Add a role for a specific employee
                  responsibility.
                </p>
              </div>

              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                Custom role
              </span>
            </div>
          </div>

          <form
            onSubmit={createRole}
            className="grid min-w-0 gap-4 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-end"
          >
            <div className="min-w-0">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Role Name
              </label>

              <input
                value={newRoleName}
                onChange={(event) =>
                  setNewRoleName(
                    event.target.value.toUpperCase()
                  )
                }
                placeholder="e.g. ACCOUNTANT"
                required
                maxLength={50}
                className={inputClass}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <input
                value={newRoleDescription}
                onChange={(event) =>
                  setNewRoleDescription(
                    event.target.value
                  )
                }
                placeholder="Describe this role's responsibilities"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={saving || loading}
              className={primaryButton}
            >
              {saving ? "Please wait..." : "Create Role"}
            </button>

            <p className="text-xs leading-5 text-slate-400 md:col-span-3">
              Use uppercase letters, numbers, and
              underscores. New roles start with no
              permissions. You can assign permissions
              after creating the role.
            </p>
          </form>
        </section>

        {/* ROLE CONFIGURATION */}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-blue-700" />

            <p className="mt-4 text-sm font-medium text-slate-600">
              Loading role configuration...
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Please wait while your roles and permissions
              are retrieved.
            </p>
          </div>
        ) : roles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No roles found
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Create a custom role above to begin
              configuring access.
            </p>
          </div>
        ) : (
          <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">

            {/* ROLE SELECTOR */}

            <aside className="relative z-10 min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-5">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Access configuration
                </p>

                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  Select Role
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Select an existing role or add a new one.
                </p>
              </div>

              <div className="p-4">
                <div className="min-w-0">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Role
                  </label>

                  {/* SELECTOR BUTTON */}

                  <button
                    type="button"
                    onClick={toggleRoleDropdown}
                    aria-expanded={roleDropdownOpen}
                    aria-controls="role-selection-panel"
                    className={`${inputClass} flex min-h-[52px] items-center justify-between gap-3 text-left`}
                  >
                    <span className="min-w-0 truncate font-semibold text-slate-800">
                      {selectedRole?.name || "Select a role"}
                    </span>

                    <span className="shrink-0 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                      {roleDropdownOpen
                        ? "Close Roles"
                        : "View Roles"}
                    </span>
                  </button>

                  {/* ROLE LIST
                      Normal document flow — no absolute positioning.
                  */}

                  {roleDropdownOpen && (
                    <div
                      id="role-selection-panel"
                      className="mt-3 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                    >
                      <div className="border-b border-slate-100 bg-slate-50/70 p-3">
                        <label className="mb-2 block text-xs font-semibold text-slate-600">
                          Search for a role
                        </label>

                        <input
                          autoFocus
                          type="search"
                          value={roleSearch}
                          onChange={(event) =>
                            setRoleSearch(event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              closeRoleDropdown();
                            }

                            if (
                              event.key === "Enter" &&
                              filteredRoles.length === 1
                            ) {
                              event.preventDefault();
                              selectRole(filteredRoles[0]);
                            }
                          }}
                          placeholder="Type role name..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                        <p className="mt-2 text-xs text-slate-500">
                          {filteredRoles.length} of {roles.length} roles
                          available
                        </p>
                      </div>

                      <div className="max-h-72 overflow-y-auto p-2">
                        {filteredRoles.length > 0 ? (
                          filteredRoles.map((role) => {
                            const isSelected =
                              String(role.id) ===
                              String(selectedRoleId);

                            const protectedRole =
                              isProtectedRoleName(role.name);

                            return (
                              <button
                                key={role.id}
                                type="button"
                                onClick={() =>
                                  selectRole(role)
                                }
                                className={`mb-1 block w-full rounded-lg border px-3 py-3 text-left transition last:mb-0 ${
                                  isSelected
                                    ? "border-blue-200 bg-blue-50"
                                    : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="break-words font-bold text-slate-800">
                                    {role.name}
                                  </span>

                                  {isSelected && (
                                    <span className="shrink-0 rounded-full bg-blue-100 px-2 py-1 text-[10px] font-bold text-blue-700">
                                      Selected
                                    </span>
                                  )}
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  <span className="text-xs text-slate-500">
                                    {protectedRole
                                      ? "Protected full access"
                                      : isEmployeeRole(role.name)
                                        ? "Standard role"
                                        : role.is_system
                                          ? "System role"
                                          : "Custom role"}
                                  </span>

                                  <span className="text-xs text-slate-400">
                                    {protectedRole
                                      ? "Full access"
                                      : `${(role.permissions || []).length} permissions`}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        ) : (
                          <p className="px-3 py-7 text-center text-sm text-slate-500">
                            No matching roles found.
                          </p>
                        )}
                      </div>

                      {/* CREATE ROLE FROM SEARCH */}

                      {roleSearch.trim() &&
                        !matchingRoleExists && (
                          <div className="border-t border-slate-100 bg-slate-50 p-3">
                            <p className="mb-2 break-words text-xs text-slate-600">
                              Create role:{" "}
                              <strong>
                                {normalizeRole(roleSearch)}
                              </strong>
                            </p>

                            <button
                              type="button"
                              onClick={createRoleFromDropdown}
                              disabled={saving}
                              className={`${primaryButton} w-full`}
                            >
                              {saving
                                ? "Creating..."
                                : "Create New Role"}
                            </button>
                          </div>
                        )}

                      <div className="border-t border-slate-100 p-2">
                        <button
                          type="button"
                          onClick={closeRoleDropdown}
                          className="w-full rounded-lg px-3 py-2.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                        >
                          Close role list
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* SELECTED ROLE SUMMARY */}

                {selectedRole && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Selected role
                    </p>

                    <p className="mt-2 break-words font-bold text-slate-900">
                      {selectedRole.name}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-semibold ${getRoleTypeClass(selectedRole)}`}
                      >
                        {getRoleTypeLabel(selectedRole)}
                      </span>

                      <span className="text-xs text-slate-500">
                        {totalSelected} visible permissions
                        enabled
                      </span>
                    </div>
                  </div>
                )}

                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-xs leading-5 text-slate-500">
                    Select ADMIN, MANAGER, EMPLOYEE, or any
                    custom role to configure its access.
                  </p>
                </div>
              </div>
            </aside>

            {/* ROLE DETAILS */}

            <section className="min-w-0 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {selectedRole && (
                <>
                  {/* ROLE HEADER */}

                  <div className="min-w-0 border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-7">
                    <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <h2 className="break-words text-xl font-extrabold text-slate-900">
                            {selectedRole.name}
                          </h2>

                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getRoleTypeClass(selectedRole)}`}
                          >
                            {getRoleTypeLabel(selectedRole)}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-slate-500">
                          Configure the information and access
                          rights for this role.
                        </p>
                      </div>

                      <div className="shrink-0 rounded-xl border border-blue-100 bg-white px-4 py-3 shadow-sm">
                        <p className="text-xs font-medium text-slate-500">
                          Selected permissions
                        </p>

                        <p className="mt-1 text-xl font-extrabold text-blue-700">
                          {isProtectedRole
                            ? "Full Access"
                            : `${totalSelected} / ${totalPermissions}`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 p-5 sm:p-7">

                    {/* BASIC INFORMATION */}

                    <div className="min-w-0">
                      <div className="mb-4">
                        <h3 className="font-bold text-slate-900">
                          Basic Information
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Update the role name and its
                          description.
                        </p>
                      </div>

                      <div className="grid min-w-0 gap-4 md:grid-cols-2">
                        <div className="min-w-0">
                          <label className="mb-2 block text-sm font-semibold text-slate-700">
                            Role Name
                          </label>

                          <input
                            value={roleName}
                            disabled={!canEditSelectedRole}
                            onChange={(event) =>
                              setRoleName(
                                event.target.value.toUpperCase()
                              )
                            }
                            maxLength={50}
                            className={inputClass}
                          />

                          {!canEditSelectedRole && (
                            <p className="mt-1.5 text-xs text-slate-400">
                              ADMIN and MANAGER names are
                              protected.
                            </p>
                          )}
                        </div>

                        <div className="min-w-0">
                          <label className="mb-2 block text-sm font-semibold text-slate-700">
                            Description
                          </label>

                          <input
                            value={description}
                            onChange={(event) =>
                              setDescription(event.target.value)
                            }
                            disabled={!canEditSelectedRole}
                            placeholder="Enter role description"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>

                    {/* MODULE PERMISSIONS */}

                    <div className="mt-8 min-w-0 border-t border-slate-100 pt-7">
                      <div className="mb-5 flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <div className="min-w-0">
                          <h3 className="text-lg font-bold text-slate-900">
                            Module Permissions
                          </h3>

                          <p className="mt-1 text-sm text-slate-500">
                            Choose which modules and actions
                            this role can access.
                          </p>
                        </div>

                        {isProtectedRole ? (
                          <span className="self-start rounded-full border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 sm:shrink-0">
                            Full access · Protected permissions
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-500 sm:shrink-0">
                            {selectedPercentage}% selected
                          </span>
                        )}
                      </div>

                      {!isProtectedRole && (
                        <div className="mb-6 min-w-0">
                          <div className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold">
                            <span className="text-slate-500">
                              Overall permission coverage
                            </span>

                            <span className="shrink-0 text-blue-700">
                              {selectedPercentage}%
                            </span>
                          </div>

                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all duration-300"
                              style={{
                                width: `${selectedPercentage}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {groupedPermissions.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                          <p className="font-semibold text-slate-700">
                            No permission modules available
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            There are currently no visible
                            modules to configure.
                          </p>
                        </div>
                      ) : (
                        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
                          {groupedPermissions.map((module) => {
                            const moduleIds =
                              module.permissions.map((item) =>
                                String(item.id)
                              );

                            const selectedCount =
                              moduleIds.filter((id) =>
                                selectedPermissions.includes(id)
                              ).length;

                            const allSelected =
                              moduleIds.length > 0 &&
                              selectedCount === moduleIds.length;

                            const modulePercentage =
                              moduleIds.length > 0
                                ? Math.round(
                                    (selectedCount /
                                      moduleIds.length) *
                                      100
                                  )
                                : 0;

                            return (
                              <div
                                key={module.id}
                                className="flex min-w-0 w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-200 hover:shadow-sm"
                              >
                                <div className="min-w-0 border-b border-slate-100 bg-slate-50/70 px-4 py-4">
                                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                      <h4 className="break-words font-bold text-slate-800">
                                        {module.name}
                                      </h4>

                                      <p className="mt-1 break-words text-xs text-slate-500">
                                        {selectedCount} of{" "}
                                        {moduleIds.length}{" "}
                                        permissions enabled
                                      </p>
                                    </div>

                                    <button
                                      type="button"
                                      disabled={
                                        isProtectedRole ||
                                        moduleIds.length === 0
                                      }
                                      onClick={() =>
                                        toggleModule(
                                          module.permissions
                                        )
                                      }
                                      className="shrink-0 rounded-lg border border-blue-100 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                      {allSelected
                                        ? "Clear all"
                                        : "Select all"}
                                    </button>
                                  </div>

                                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                    <div
                                      className="h-full rounded-full bg-blue-600 transition-all"
                                      style={{
                                        width: `${modulePercentage}%`,
                                      }}
                                    />
                                  </div>
                                </div>

                                <div className="grid min-w-0 w-full grid-cols-1 gap-2 p-3 sm:grid-cols-2">
                                  {module.permissions.map(
                                    (permission) => (
                                      <PermissionCheckbox
                                        key={permission.id}
                                        permission={permission}
                                        checked={
                                          isProtectedRole ||
                                          selectedPermissions.includes(
                                            String(permission.id)
                                          )
                                        }
                                        disabled={isProtectedRole}
                                        onChange={() =>
                                          togglePermission(
                                            permission.id
                                          )
                                        }
                                      />
                                    )
                                  )}

                                  {module.permissions.length ===
                                    0 && (
                                    <p className="col-span-full min-w-0 break-words py-3 text-center text-xs text-slate-400">
                                      No permissions configured
                                      for this module.
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* ACTIONS */}

                    <div className="mt-8 flex min-w-0 flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        {!isProtectedRole && (
                          <button
                            type="button"
                            onClick={deleteRole}
                            disabled={saving}
                            className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Delete Role
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={saveRole}
                        disabled={saving || isProtectedRole}
                        className={`${primaryButton} w-full sm:w-auto`}
                      >
                        {saving
                          ? "Saving Changes..."
                          : "Save Role & Permissions"}
                      </button>
                    </div>

                    {isProtectedRole && (
                      <p className="mt-3 break-words rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-800">
                        ADMIN and MANAGER have full access to
                        all permissions. Their role names,
                        descriptions, and permissions are
                        protected from modification here.
                      </p>
                    )}

                    {isEmployeeRole(selectedRole.name) && (
                      <p className="mt-3 break-words rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-800">
                        EMPLOYEE is treated as a dynamically
                        manageable role in this interface.
                        You can update its description,
                        permissions, and name, or delete it
                        when permitted by the API.
                      </p>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {/* FOOTER */}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <p className="text-xs text-slate-400">
            Tyre ERP · Role and permission management
          </p>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}