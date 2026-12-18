
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getStatusClass(status) {
  switch (status) {
    case "ACTIVE":
      return "border-green-200 bg-green-50 text-green-700";
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "REJECTED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

function SummaryCard({ title, value, description, accent }) {
  const accentClasses = {
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-green-50 text-green-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${accentClasses[accent]}`}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 p-6">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-4 rounded-xl border border-slate-100 p-4"
        >
          <div className="h-11 w-11 rounded-full bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
          <div className="h-7 w-20 rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const searchDropdownRef = useRef(null);

  const loadUsers = useCallback(async () => {
    setError("");

    try {
      const response = await fetch("/api/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load users.");
      }

      setUsers(data.users || []);
    } catch (err) {
      setError(err.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialUsers() {
      try {
        const response = await fetch("/api/users", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load users.");
        }

        if (!cancelled) {
          setUsers(data.users || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load users.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  // Close searchable dropdown when clicking outside.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchDropdownRef.current &&
        !searchDropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  async function handleDecision(userId, decision) {
    const action = decision === "APPROVE" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this registration?`
    );

    if (!confirmed) return;

    setProcessingId(userId);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, decision }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to process registration."
        );
      }

      setMessage(
        data.message || `Registration ${action}d successfully.`
      );

      await loadUsers();
    } catch (err) {
      setError(err.message || "Unable to process registration.");
    } finally {
      setProcessingId(null);
    }
  }

  const pendingCount = users.filter(
    (user) => user.status === "PENDING"
  ).length;

  const activeCount = users.filter(
    (user) => user.status === "ACTIVE"
  ).length;

  const rejectedCount = users.filter(
    (user) => user.status === "REJECTED"
  ).length;

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        [
          user.full_name,
          user.email,
          user.phone,
          user.role,
          user.requested_role,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "ALL" || user.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, search, statusFilter]);

  // Saved users displayed inside the searchable dropdown.
  const dropdownUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      if (!query) return true;

      return [
        user.full_name,
        user.email,
        user.phone,
        user.role,
        user.requested_role,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [users, search]);

  function selectUser(user) {
    const userName = user.full_name || user.email || "";

    setSearch(userName);
    setDropdownOpen(false);
    setStatusFilter("ALL");
  }

  function clearSearch() {
    setSearch("");
    setDropdownOpen(false);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-7">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-6 py-8 shadow-xl sm:px-9 sm:py-10">

            <div className="mb-7">
              <Link
                href="/dashboard"
                className="inline-flex items-center rounded-xl border border-blue-500 bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400/30"
              >
                Back to Dashboard
              </Link>
            </div>

            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
                  Administration
                </span>

                <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  User Management
                </h1>

                <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
                  Manage registered accounts, review registration
                  requests, and control user account approvals from
                  one central dashboard.
                </p>
              </div>

              <button
                type="button"
                onClick={loadUsers}
                disabled={loading}
                className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "Refresh Users"}
              </button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Users"
            value={users.length}
            description="All registered accounts"
            accent="blue"
          />

          <SummaryCard
            title="Pending Requests"
            value={pendingCount}
            description="Waiting for approval"
            accent="amber"
          />

          <SummaryCard
            title="Active Users"
            value={activeCount}
            description="Approved accounts"
            accent="green"
          />

          <SummaryCard
            title="Rejected Users"
            value={rejectedCount}
            description="Rejected registrations"
            accent="red"
          />
        </div>

        {/* Alerts */}
        {message && (
          <div
            role="status"
            className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-4"
          >
            <div>
              <p className="text-sm font-bold text-green-800">
                Operation successful
              </p>
              <p className="mt-1 text-sm text-green-700">{message}</p>
            </div>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="text-sm font-bold text-green-700 hover:text-green-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4"
          >
            <div>
              <p className="text-sm font-bold text-red-800">
                Something went wrong
              </p>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-sm font-bold text-red-700 hover:text-red-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Content */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          {/* Table Header */}
          <div className="border-b border-slate-200 px-5 py-6 sm:px-7">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Registered Accounts
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  View and manage all user registrations.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">

                {/* Searchable Saved Users Dropdown */}
                <div
                  ref={searchDropdownRef}
                  className="relative min-w-0 sm:w-80"
                >
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setDropdownOpen(true);
                    }}
                    onFocus={() => setDropdownOpen(true)}
                    onClick={() => setDropdownOpen(true)}
                    placeholder="Search or select a saved user..."
                    autoComplete="off"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                  />

                  {dropdownOpen && (
                    <div className="absolute left-0 top-full z-50 mt-2 max-h-80 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Saved Users
                        </p>

                        <span className="text-xs font-semibold text-slate-500">
                          {dropdownUsers.length} found
                        </span>
                      </div>

                      <div className="max-h-64 overflow-y-auto p-2">
                        {loading ? (
                          <p className="px-3 py-5 text-center text-sm text-slate-500">
                            Loading saved users...
                          </p>
                        ) : dropdownUsers.length === 0 ? (
                          <div className="px-3 py-6 text-center">
                            <p className="text-sm font-semibold text-slate-700">
                              No matching users found
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Try another name, email, phone, or role.
                            </p>
                          </div>
                        ) : (
                          dropdownUsers.map((user) => {
                            const initials = (user.full_name || "U")
                              .trim()
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join("")
                              .toUpperCase();

                            return (
                              <button
                                key={user.id}
                                type="button"
                                onClick={() => selectUser(user)}
                                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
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
                                  </span>
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>

                      <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                        <p className="text-xs text-slate-500">
                          Select a saved user or type to search manually.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="ACTIVE">Active</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-bold text-slate-800">
                  {filteredUsers.length}
                </span>{" "}
                of{" "}
                <span className="font-bold text-slate-800">
                  {users.length}
                </span>{" "}
                accounts
              </p>

              {(search || statusFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                    setDropdownOpen(false);
                  }}
                  className="text-sm font-semibold text-slate-600 transition hover:text-slate-900"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Table Content */}
          {loading ? (
            <LoadingState />
          ) : filteredUsers.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-2xl font-bold text-slate-400">
                0
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">
                {users.length === 0
                  ? "No registered users"
                  : "No matching accounts"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {users.length === 0
                  ? "There are currently no registered users in your system."
                  : "Try changing your search term or status filter to find the account."}
              </p>

              {(search || statusFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                    setDropdownOpen(false);
                  }}
                  className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-4">User Information</th>
                    <th className="px-6 py-4">Current Role</th>
                    <th className="px-6 py-4">Requested Role</th>
                    <th className="px-6 py-4">Account Status</th>
                    <th className="px-6 py-4">Registration Date</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((user) => {
                    const isProcessing = processingId === user.id;

                    const initials = (user.full_name || "U")
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase();

                    return (
                      <tr
                        key={user.id}
                        className="transition-colors hover:bg-slate-50"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-extrabold text-slate-700">
                              {initials}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-slate-900">
                                  {user.full_name || "Unnamed User"}
                                </p>

                                {user.is_first_admin && (
                                  <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                                    First Admin
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 break-all text-sm text-slate-500">
                                {user.email}
                              </p>

                              {user.phone && (
                                <p className="mt-1 text-xs text-slate-400">
                                  {user.phone}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <span className="inline-flex rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                            {user.role || "Not assigned"}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span className="text-sm font-medium text-slate-700">
                            {user.requested_role || "Not specified"}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusClass(
                              user.status
                            )}`}
                          >
                            {user.status || "UNKNOWN"}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-slate-500">
                          {formatDate(user.created_at)}
                        </td>

                        <td className="px-6 py-5">
                          {user.status === "PENDING" ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() =>
                                  handleDecision(user.id, "APPROVE")
                                }
                                className="rounded-lg bg-green-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isProcessing ? "Processing..." : "Approve"}
                              </button>

                              <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() =>
                                  handleDecision(user.id, "REJECT")
                                }
                                className="rounded-lg bg-white px-3.5 py-2.5 text-xs font-bold text-red-600 ring-1 ring-inset ring-red-200 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              No pending action
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}
          {!loading && users.length > 0 && (
            <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-7">
              <p>
                Total registered accounts:{" "}
                <span className="font-bold text-slate-700">
                  {users.length}
                </span>
              </p>

              <p>
                Pending approvals:{" "}
                <span className="font-bold text-amber-700">
                  {pendingCount}
                </span>
              </p>
            </div>
          )}
        </section>

        <footer className="mt-7 border-t border-slate-200 py-5 text-center">
          <p className="text-xs font-medium text-slate-400">
            User Management System
          </p>
        </footer>
      </div>
    </main>
  );
}
