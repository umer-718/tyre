
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

export default function UserWarehouseAssignmentPage() {
  const [users, setUsers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedWarehouseIds, setSelectedWarehouseIds] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);

  const [userSearch, setUserSearch] = useState("");
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const userDropdownRef = useRef(null);

  const eligibleUsers = useMemo(
    () =>
      users.filter(
        (user) =>
          user.role !== "ADMIN" &&
          !["PENDING", "REJECTED"].includes(user.status)
      ),
    [users]
  );

  const filteredEligibleUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();

    if (!query) return eligibleUsers;

    return eligibleUsers.filter((user) =>
      [
        user.full_name,
        user.email,
        user.phone,
        user.role,
        user.status,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [eligibleUsers, userSearch]);

  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.is_active).length,
    [warehouses]
  );

  const selectedCount = selectedWarehouseIds.length;

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [usersResponse, warehousesResponse] = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        fetch("/api/warehouses", { cache: "no-store" }),
      ]);

      const usersData = await usersResponse.json();
      const warehousesData = await warehousesResponse.json();

      if (!usersResponse.ok || !usersData.success) {
        throw new Error(usersData.message || "Unable to load users.");
      }

      if (!warehousesResponse.ok || !warehousesData.success) {
        throw new Error(
          warehousesData.message || "Unable to load warehouses."
        );
      }

      setUsers(usersData.users || []);
      setWarehouses(warehousesData.warehouses || []);
    } catch (err) {
      setError(err.message || "Unable to load assignment data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialData() {
      try {
        const [usersResponse, warehousesResponse] = await Promise.all([
          fetch("/api/users", { cache: "no-store" }),
          fetch("/api/warehouses", { cache: "no-store" }),
        ]);

        const usersData = await usersResponse.json();
        const warehousesData = await warehousesResponse.json();

        if (!usersResponse.ok || !usersData.success) {
          throw new Error(usersData.message || "Unable to load users.");
        }

        if (!warehousesResponse.ok || !warehousesData.success) {
          throw new Error(
            warehousesData.message || "Unable to load warehouses."
          );
        }

        if (!cancelled) {
          setUsers(usersData.users || []);
          setWarehouses(warehousesData.warehouses || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load assignment data.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Close dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(event.target)
      ) {
        setUserDropdownOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setUserDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function handleUserChange(userId) {
    setSelectedUserId(userId);
    setSelectedUser(null);
    setSelectedWarehouseIds([]);
    setMessage("");
    setError("");

    if (!userId) return;

    setLoadingAssignments(true);

    try {
      const response = await fetch(
        `/api/users/${userId}/warehouses`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load user assignments.");
      }

      setSelectedUser(data.user);

      setSelectedWarehouseIds(
        (data.warehouses || [])
          .filter((warehouse) => warehouse.assigned)
          .map((warehouse) => String(warehouse.id))
      );

      setWarehouses(data.warehouses || []);
    } catch (err) {
      setError(err.message || "Unable to load user assignments.");
    } finally {
      setLoadingAssignments(false);
    }
  }

  function selectUser(user) {
    setUserSearch(
      `${user.full_name || "Unnamed User"}${user.email ? ` — ${user.email}` : ""}`
    );

    setUserDropdownOpen(false);
    handleUserChange(String(user.id));
  }

  function clearUserSelection() {
    setUserSearch("");
    setUserDropdownOpen(false);
    setSelectedUserId("");
    setSelectedUser(null);
    setSelectedWarehouseIds([]);
    setMessage("");
    setError("");
  }

  function toggleWarehouse(warehouseId) {
    const id = String(warehouseId);

    setSelectedWarehouseIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id]
    );

    setMessage("");
    setError("");
  }

  function selectAllActive() {
    setSelectedWarehouseIds(
      warehouses
        .filter((warehouse) => warehouse.is_active)
        .map((warehouse) => String(warehouse.id))
    );

    setMessage("");
    setError("");
  }

  function clearAllAssignments() {
    setSelectedWarehouseIds([]);
    setMessage("");
    setError("");
  }

  async function saveAssignments() {
    if (!selectedUserId || !selectedUser) {
      setError("Please select a user first.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/users/${selectedUserId}/warehouses`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            warehouseIds: selectedWarehouseIds,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save assignments.");
      }

      setMessage(
        data.message || "Warehouse assignments saved successfully."
      );

      await handleUserChange(selectedUserId);
    } catch (err) {
      setError(err.message || "Unable to save assignments.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <section className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 shadow-xl sm:p-9">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-xl border border-blue-500 bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400/30"
            >
              Back to Dashboard
            </Link>
          </div>

          <div className="max-w-3xl">
            <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
              Access Control
            </span>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
              User Warehouse Assignment
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
              Manage warehouse access for managers and employees. Assign
              individual warehouses and control which locations each user
              can access.
            </p>
          </div>

          <div className="mt-7 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Eligible Users
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {eligibleUsers.length}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Total Warehouses
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                {warehouses.length}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Active Warehouses
              </p>
              <p className="mt-1 text-2xl font-bold text-blue-300">
                {activeWarehouses}
              </p>
            </div>
          </div>
        </section>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
          >
            <div>
              <p className="font-semibold">Something went wrong</p>
              <p className="mt-1">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 font-semibold text-red-700 hover:text-red-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-6 flex items-start justify-between gap-4 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800"
          >
            <div>
              <p className="font-semibold">Changes saved</p>
              <p className="mt-1">{message}</p>
            </div>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="shrink-0 font-semibold text-green-700 hover:text-green-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-sm font-medium text-slate-500">
              Eligible Users
            </p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {eligibleUsers.length}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Managers and employees
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-sm font-medium text-slate-500">
              Total Warehouses
            </p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {warehouses.length}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Available warehouse records
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-sm font-medium text-slate-500">
              Active Warehouses
            </p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-green-700">
              {activeWarehouses}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Available for assignment
            </p>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-sm font-medium text-blue-700">
              Selected Warehouses
            </p>
            <p className="mt-3 text-3xl font-bold tracking-tight text-blue-800">
              {selectedCount}
            </p>
            <p className="mt-2 text-xs text-blue-600">
              For the selected user
            </p>
          </div>
        </section>

        {/* User Selection */}
        <section className="mb-7 overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Step 01
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Select User
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Choose a saved employee or manager, or manually search by name,
              email, phone, or role.
            </p>
          </div>

          <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-2 lg:items-start">
            <div ref={userDropdownRef} className="relative">
              <label
                htmlFor="assignment-user-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Employee or Manager
              </label>

              <div className="relative">
                <input
                  id="assignment-user-search"
                  type="search"
                  value={userSearch}
                  onChange={(event) => {
                    setUserSearch(event.target.value);
                    setUserDropdownOpen(true);

                    if (selectedUserId) {
                      setSelectedUserId("");
                      setSelectedUser(null);
                      setSelectedWarehouseIds([]);
                    }

                    setMessage("");
                    setError("");
                  }}
                  onFocus={() => setUserDropdownOpen(true)}
                  onClick={() => setUserDropdownOpen(true)}
                  placeholder={
                    loading
                      ? "Loading saved users..."
                      : "Search or select a user..."
                  }
                  autoComplete="off"
                  disabled={loading || saving}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-4 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                />

                {userSearch && (
                  <button
                    type="button"
                    onClick={clearUserSelection}
                    disabled={saving}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    Clear
                  </button>
                )}
              </div>

              {userDropdownOpen && !loading && (
                <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Saved Users
                    </span>

                    <span className="text-xs font-semibold text-slate-500">
                      {filteredEligibleUsers.length} users
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto p-2">
                    {filteredEligibleUsers.length === 0 ? (
                      <div className="px-4 py-7 text-center">
                        <p className="text-sm font-semibold text-slate-700">
                          No matching users found
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Try a different name, email, phone, or role.
                        </p>
                      </div>
                    ) : (
                      filteredEligibleUsers.map((user) => {
                        const initials = (user.full_name || "U")
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("")
                          .toUpperCase();

                        const isSelected =
                          selectedUserId === String(user.id);

                        return (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => selectUser(user)}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition ${
                              isSelected
                                ? "bg-slate-100"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                              {initials}
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-slate-800">
                                {user.full_name || "Unnamed User"}
                              </span>

                              <span className="mt-0.5 block truncate text-xs text-slate-500">
                                {user.email || "No email"}
                              </span>

                              <span className="mt-1 block text-xs text-slate-400">
                                {user.role || "No role"} · {user.status || "UNKNOWN"}
                                {user.phone ? ` · ${user.phone}` : ""}
                              </span>
                            </span>

                            {isSelected && (
                              <span className="shrink-0 text-xs font-bold text-green-700">
                                Selected
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                    <p className="text-xs text-slate-500">
                      Type to search saved users or select an account above.
                    </p>
                  </div>
                </div>
              )}

              <p className="mt-2 text-xs text-slate-400">
                Administrator accounts are excluded because they
                automatically have access to every warehouse.
              </p>

              {loading && (
                <p className="mt-3 text-sm text-slate-500">
                  Loading users and warehouses...
                </p>
              )}

              {!loading && eligibleUsers.length === 0 && (
                <p className="mt-3 text-sm text-amber-700">
                  No eligible users are currently available.
                </p>
              )}
            </div>

            <div className="min-h-32">
              {loadingAssignments ? (
                <div className="flex h-full min-h-32 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-medium text-slate-600">
                    Loading user assignments...
                  </p>
                </div>
              ) : selectedUser ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Selected Account
                      </p>

                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {selectedUser.full_name}
                      </h3>

                      <p className="mt-1 break-all text-sm text-slate-500">
                        {selectedUser.email}
                      </p>
                    </div>

                    <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                      {selectedUser.status}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-slate-200 pt-4">
                    <span className="inline-flex rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700">
                      {selectedUser.role}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                  <p className="max-w-xs text-sm text-slate-500">
                    Select a user to see their account details and current
                    warehouse access.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Warehouse Assignment */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Step 02
            </p>

            <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Assign Warehouses
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Choose the active warehouse locations this user can access.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                <p className="text-xs font-medium text-slate-500">
                  Selected
                </p>
                <p className="mt-0.5 text-xl font-bold text-slate-800">
                  {selectedCount}
                  <span className="ml-1 text-sm font-medium text-slate-500">
                    / {activeWarehouses}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {!selectedUserId ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                <h3 className="text-base font-semibold text-slate-800">
                  No user selected
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Choose an employee or manager in the section above to view
                  and manage their warehouse assignments.
                </p>
              </div>
            ) : loadingAssignments ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-12 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Loading warehouse assignments...
                </p>
              </div>
            ) : warehouses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                <h3 className="text-base font-semibold text-slate-800">
                  No warehouses available
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Create a warehouse before assigning access to users.
                </p>
                <Link
                  href="/dashboard/warehouses"
                  className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
                >
                  Open Warehouse Management
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-600">
                    {activeWarehouses} active locations available
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={selectAllActive}
                      disabled={!selectedUser || saving || loadingAssignments}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Select All Active
                    </button>

                    <button
                      type="button"
                      onClick={clearAllAssignments}
                      disabled={
                        !selectedUser ||
                        saving ||
                        loadingAssignments ||
                        selectedCount === 0
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {warehouses.map((warehouse) => {
                    const assigned = selectedWarehouseIds.includes(
                      String(warehouse.id)
                    );

                    const isActive = Boolean(warehouse.is_active);

                    return (
                      <label
                        key={warehouse.id}
                        className={`relative flex min-h-36 items-start gap-3 rounded-xl border p-4 transition ${
                          !isActive
                            ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-70"
                            : !selectedUser
                              ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70"
                              : assigned
                                ? "cursor-pointer border-slate-400 bg-slate-50 shadow-sm"
                                : "cursor-pointer border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={assigned}
                          disabled={!isActive || !selectedUser || saving}
                          onChange={() => toggleWarehouse(warehouse.id)}
                          className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-slate-700 focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
                        />

                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-start justify-between gap-2">
                            <span className="block break-words font-bold text-slate-900">
                              {warehouse.name}
                            </span>

                            {assigned && (
                              <span className="rounded-full bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-700">
                                Assigned
                              </span>
                            )}
                          </span>

                          <span className="mt-2 block text-xs text-slate-500">
                            Warehouse Code
                          </span>

                          <span className="mt-0.5 block text-sm font-medium text-slate-700">
                            {warehouse.code || "Not available"}
                          </span>

                          <span
                            className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              isActive
                                ? "bg-green-100 text-green-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </span>

                          {!isActive && (
                            <span className="mt-2 block text-xs text-slate-500">
                              Inactive warehouses cannot be assigned.
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </>
            )}

            {/* Assignment Footer */}
            <div className="mt-7 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <p className="text-sm font-semibold text-slate-700">
                  Assignment Information
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Administrator accounts automatically have access to every
                  warehouse. Inactive warehouses cannot be assigned.
                </p>
              </div>

              <button
                type="button"
                onClick={saveAssignments}
                disabled={
                  !selectedUserId ||
                  !selectedUser ||
                  saving ||
                  loadingAssignments
                }
                className="inline-flex min-w-48 items-center justify-center rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
              >
                {saving ? "Saving Assignments..." : "Save Assignments"}
              </button>
            </div>
          </div>
        </section>

        {/* Page Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
          <p>User Warehouse Assignment Management</p>
          <p>Manage and control warehouse access</p>
        </div>
      </div>
    </main>
  );
}
