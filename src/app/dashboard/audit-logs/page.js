
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const emptyFilters = {
  from: "",
  to: "",
  userId: "",
  action: "",
  entityType: "",
  search: "",
};

const emptyPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
};

function clean(value) {
  return String(value ?? "").trim();
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

function getActionClass(action) {
  const value = String(action || "").toUpperCase();

  if (value.includes("DELETE") || value.includes("REJECT")) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (value.includes("CREATE") || value.includes("ADD")) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (value.includes("UPDATE") || value.includes("EDIT")) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (value.includes("LOGIN") || value.includes("LOGOUT")) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  return "border-slate-200 bg-slate-100 text-slate-700";
}

function StatCard({
  title,
  value,
  description,
  accent = "blue",
}) {
  const accents = {
    blue: "border-blue-100 bg-blue-50 text-blue-700",
    slate: "border-slate-200 bg-slate-50 text-slate-800",
    green: "border-green-100 bg-green-50 text-green-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <p className="text-sm font-medium text-slate-500">
        {title}
      </p>

      <p
        className={`mt-3 inline-flex rounded-xl px-3 py-1.5 text-2xl font-bold tracking-tight ${
          accents[accent]
        }`}
      >
        {value}
      </p>

      <p className="mt-3 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

function FilterField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <input
        type={type}
        value={value}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </div>
  );
}

/* =========================================================
   SEARCHABLE FILTER DROPDOWN
========================================================= */

function SearchableFilter({
  label,
  value,
  onChange,
  options = [],
  placeholder,
  emptyMessage = "No saved options found.",
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef(null);

  const filteredOptions = useMemo(() => {
    const query = clean(search).toLowerCase();

    if (!query) return options;

    return options.filter((option) =>
      `${option.label} ${option.value} ${option.description || ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [options, search]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
        setSearch("");
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleSelect = (option) => {
    onChange(option.value);
    setSearch("");
    setOpen(false);
  };

  const handleInputChange = (event) => {
    const nextValue = event.target.value;

    setSearch(nextValue);
    setOpen(true);
    onChange(nextValue);
  };

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  const closeDropdown = () => {
    setOpen(false);
    setSearch("");
  };

  const clearValue = () => {
    onChange("");
    setSearch("");
    setOpen(true);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <div className="relative">
        <input
          type="text"
          value={
            open
              ? search
              : selectedOption?.label || value
          }
          onChange={handleInputChange}
          onFocus={() => {
            setSearch("");
            setOpen(true);
          }}
          onClick={() => {
            if (!open) {
              setSearch("");
              setOpen(true);
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-16 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-400 focus:ring-4 focus:ring-slate-100"
        />

        {value && (
          <button
            type="button"
            onClick={clearValue}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label={`Clear ${label}`}
          >
            Clear
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs font-semibold text-slate-600">
              Search saved {label.toLowerCase()}
            </p>
          </div>

          <div className="max-h-60 overflow-y-auto p-2">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <button
                  key={`${option.value}-${option.label}`}
                  type="button"
                  onClick={() => handleSelect(option)}
                  className={`flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition hover:bg-slate-100 ${
                    String(value) === String(option.value)
                      ? "bg-slate-100"
                      : ""
                  }`}
                >
                  <span className="text-sm font-semibold text-slate-800">
                    {option.label}
                  </span>

                  {option.description && (
                    <span className="mt-0.5 text-xs text-slate-500">
                      {option.description}
                    </span>
                  )}
                </button>
              ))
            ) : (
              <p className="px-3 py-4 text-center text-sm text-slate-500">
                {emptyMessage}
              </p>
            )}

            {search.trim() && (
              <div className="mt-2 border-t border-slate-100 px-3 py-2">
                <p className="text-xs text-slate-500">
                  You can also apply your manually entered search:
                  <span className="ml-1 font-semibold text-slate-700">
                    {search}
                  </span>
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-3 py-2">
            <button
              type="button"
              onClick={closeDropdown}
              className="w-full rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="grid animate-pulse grid-cols-3 gap-4 rounded-xl border border-slate-100 p-4 sm:grid-cols-5"
        >
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 rounded bg-slate-200" />
          <div className="hidden h-4 rounded bg-slate-200 sm:block" />
          <div className="hidden h-4 rounded bg-slate-200 sm:block" />
        </div>
      ))}
    </div>
  );
}

/* =========================================================
   MAIN AUDIT LOGS PAGE
========================================================= */

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);

  const [pagination, setPagination] = useState(emptyPagination);

  /* =========================================================
     BUILD SAVED DROPDOWN OPTIONS
     FIX: useMemo instead of setState inside useEffect.
  ========================================================= */

  const {
    savedUsers,
    savedActions,
    savedEntityTypes,
    savedActivityOptions,
  } = useMemo(() => {
    const usersMap = new Map();
    const actionsMap = new Map();
    const entityTypesMap = new Map();
    const activitiesMap = new Map();

    logs.forEach((log) => {
      // Saved users
      if (log.user_id !== null && log.user_id !== undefined) {
        const id = String(log.user_id);
        const name = clean(log.user_name) || "Unknown User";
        const email = clean(log.email);

        usersMap.set(id, {
          value: id,
          label: `${name} (ID: ${id})`,
          description: email || `User ID: ${id}`,
        });
      }

      // Saved actions
      const action = clean(log.action);

      if (action) {
        const key = action.toUpperCase();

        actionsMap.set(key, {
          value: action,
          label: action,
        });
      }

      // Saved entity types
      const entityType = clean(log.entity_type);

      if (entityType) {
        const key = entityType.toLowerCase();

        entityTypesMap.set(key, {
          value: entityType,
          label: entityType,
        });
      }

      // Saved activity suggestions
      const activityParts = [
        action,
        entityType,
        clean(log.user_name),
        clean(log.email),
        log.entity_id !== null && log.entity_id !== undefined
          ? `Entity ID: ${log.entity_id}`
          : "",
        clean(log.ip_address),
      ].filter(Boolean);

      if (activityParts.length > 0) {
        const activityValue = activityParts.join(" - ");
        const activityKey = activityValue.toLowerCase();

        activitiesMap.set(activityKey, {
          value: activityValue,
          label: action || entityType || "Activity",
          description: [
            entityType ? `Type: ${entityType}` : "",
            log.user_name
              ? `User: ${clean(log.user_name)}`
              : "",
            log.entity_id !== null && log.entity_id !== undefined
              ? `Entity ID: ${log.entity_id}`
              : "",
            log.ip_address
              ? `IP: ${clean(log.ip_address)}`
              : "",
          ]
            .filter(Boolean)
            .join(" | "),
        });
      }
    });

    return {
      savedUsers: Array.from(usersMap.values()).sort((a, b) =>
        a.label.localeCompare(b.label)
      ),

      savedActions: Array.from(actionsMap.values()).sort((a, b) =>
        a.label.localeCompare(b.label)
      ),

      savedEntityTypes: Array.from(entityTypesMap.values()).sort(
        (a, b) => a.label.localeCompare(b.label)
      ),

      savedActivityOptions: Array.from(activitiesMap.values()).sort(
        (a, b) => a.label.localeCompare(b.label)
      ),
    };
  }, [logs]);

  /* =========================================================
     BUILD API QUERY
  ========================================================= */

  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });

    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (clean(value)) {
        params.set(key, clean(value));
      }
    });

    return params;
  }, [page, appliedFilters]);

  /* =========================================================
     LOAD AUDIT LOGS
  ========================================================= */

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = buildQueryParams();

      const response = await fetch(
        `/api/audit-logs?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load audit logs."
        );
      }

      setLogs(data.logs || []);
      setPagination(data.pagination || emptyPagination);
    } catch (err) {
      setError(err.message || "Unable to load audit logs.");
      setLogs([]);
      setPagination(emptyPagination);
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  /* =========================================================
     AUTOMATIC DATA FETCHING
  ========================================================= */

  useEffect(() => {
    let active = true;

    async function fetchLogs() {
      setLoading(true);
      setError("");

      try {
        const params = buildQueryParams();

        const response = await fetch(
          `/api/audit-logs?${params.toString()}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load audit logs."
          );
        }

        if (active) {
          setLogs(data.logs || []);
          setPagination(data.pagination || emptyPagination);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load audit logs."
          );
          setLogs([]);
          setPagination(emptyPagination);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchLogs();

    return () => {
      active = false;
    };
  }, [buildQueryParams]);

  /* =========================================================
     FILTER HANDLERS
  ========================================================= */

  const updateFilter = (key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleSearch = (event) => {
    event.preventDefault();

    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const clearFilters = () => {
    setFilters({ ...emptyFilters });
    setAppliedFilters({ ...emptyFilters });
    setPage(1);
  };

  const activeFilterCount = Object.values(appliedFilters).filter(
    (value) => clean(value)
  ).length;

  const totalPages = Math.max(
    1,
    pagination.totalPages || 1
  );

  const showingFrom =
    pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.limit + 1;

  const showingTo = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );

  /* =========================================================
     PAGE UI
  ========================================================= */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-[1600px]">

        {/* Header */}
        <section className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 shadow-xl sm:p-9">
          <div className="mb-7">
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-xl border border-blue-500 bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400/30"
            >
              Back to Dashboard
            </Link>
          </div>

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
                System Monitoring
              </span>

              <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Audit Logs
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                Monitor user activities, track important system events,
                and review a detailed history of changes across your ERP
                system.
              </p>
            </div>

            <button
              type="button"
              onClick={loadLogs}
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh Logs"}
            </button>
          </div>

          <div className="mt-8 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Activities
              </p>

              <p className="mt-2 text-2xl font-bold text-white">
                {pagination.total.toLocaleString()}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Current Page
              </p>

              <p className="mt-2 text-2xl font-bold text-white">
                {pagination.page} / {totalPages}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Records Per Page
              </p>

              <p className="mt-2 text-2xl font-bold text-blue-300">
                {pagination.limit}
              </p>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4"
          >
            <div>
              <p className="text-sm font-bold text-red-800">
                Unable to load audit logs
              </p>

              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-sm font-semibold text-red-700 hover:text-red-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Activities"
            value={pagination.total.toLocaleString()}
            description="All matching audit records"
            accent="blue"
          />

          <StatCard
            title="Current Page"
            value={`${pagination.page} / ${totalPages}`}
            description="Your current position in activity history"
            accent="slate"
          />

          <StatCard
            title="Records Per Page"
            value={pagination.limit}
            description="Maximum records displayed on each page"
            accent="green"
          />
        </section>

        {/* Filters */}
        <section className="mb-7 overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Activity Search
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Filter Activities
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Search saved users, actions, entity types, dates, and keywords.
              </p>
            </div>

            {activeFilterCount > 0 && (
              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                {activeFilterCount} active filters
              </span>
            )}
          </div>

          <form onSubmit={handleSearch} className="p-5 sm:p-7">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              <FilterField
                label="From Date"
                type="date"
                value={filters.from}
                onChange={(value) => updateFilter("from", value)}
              />

              <FilterField
                label="To Date"
                type="date"
                value={filters.to}
                onChange={(value) => updateFilter("to", value)}
              />

              <SearchableFilter
                label="User ID"
                value={filters.userId}
                onChange={(value) => updateFilter("userId", value)}
                options={savedUsers}
                placeholder="Search saved users or enter ID"
                emptyMessage="No matching saved users found."
              />

              <SearchableFilter
                label="Action"
                value={filters.action}
                onChange={(value) => updateFilter("action", value)}
                options={savedActions}
                placeholder="Search or enter an action"
                emptyMessage="No matching saved actions found."
              />

              <SearchableFilter
                label="Entity Type"
                value={filters.entityType}
                onChange={(value) => updateFilter("entityType", value)}
                options={savedEntityTypes}
                placeholder="Search or enter entity type"
                emptyMessage="No matching entity types found."
              />

              <SearchableFilter
                label="Search Activities"
                value={filters.search}
                onChange={(value) => updateFilter("search", value)}
                options={savedActivityOptions}
                placeholder="Search saved activities or enter keywords"
                emptyMessage="No matching saved activities found."
              />
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-400">
                Filters are applied when you select Apply Filters.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Clear Filters
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Activity History */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Records
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Activity History
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Overview of recorded system activities.
              </p>
            </div>

            <span className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600">
              {pagination.total.toLocaleString()} Records
            </span>
          </div>

          {loading ? (
            <LoadingRows />
          ) : logs.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto max-w-md">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-9">
                  <h3 className="text-lg font-bold text-slate-800">
                    No Activity Records Found
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    There are no audit records matching your current filters.
                    Try adjusting your search criteria or clearing the filters.
                  </p>

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Clear All Filters
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Date &amp; Time
                    </th>

                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      User Information
                    </th>

                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Action
                    </th>

                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Entity Type
                    </th>

                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Entity ID
                    </th>

                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                      IP Address
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {formatDate(log.created_at)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {log.user_name || "Unknown User"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {log.email || `User ID: ${log.user_id ?? "-"}`}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex max-w-48 break-all rounded-lg border px-3 py-1.5 text-xs font-bold ${getActionClass(
                            log.action
                          )}`}
                        >
                          {log.action || "Unknown Action"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                          {log.entity_type || "-"}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-700">
                        {log.entity_id ?? "-"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {log.ip_address || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="flex flex-col gap-4 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <p className="text-sm font-semibold text-slate-700">
                Showing {showingFrom}–{showingTo} of{" "}
                {pagination.total.toLocaleString()} activities
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Page {pagination.page} of {totalPages}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="min-w-16 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-center text-sm font-bold text-blue-700">
                {pagination.page}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
          <p>Audit Logs Management</p>
          <p>System activity monitoring and record history</p>
        </div>
      </div>
    </main>
  );
}
