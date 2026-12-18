
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const empty = {
  manufacturer: { name: "", country: "", description: "" },
  model: { manufacturer_id: "", name: "", description: "" },
  variant: {
    model_id: "",
    variant_name: "",
    year_start: "",
    year_end: "",
    engine: "",
    body_type: "",
  },
  fitment: {
    variant_id: "",
    tyre_size: "",
    width: "",
    aspect_ratio: "",
    rim_diameter: "",
    fitment_type: "OE",
    product_id: "",
    notes: "",
  },
};

const tabs = [
  { key: "manufacturers", label: "Manufacturers", description: "Vehicle brands" },
  { key: "models", label: "Models", description: "Vehicle models" },
  { key: "variants", label: "Variants", description: "Model generations" },
  { key: "fitments", label: "Tyre Sizes", description: "Compatibility records" },
  { key: "search", label: "Fitment Search", description: "Find compatibility" },
];

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const buttonPrimary =
  "inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function StatusBadge({
  active,
  trueLabel = "Active",
  falseLabel = "Inactive",
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {active ? trueLabel : falseLabel}
    </span>
  );
}

function SummaryCard({ label, value, description, accent }) {
  const accents = {
    blue: "bg-blue-50 text-blue-700",
    violet: "bg-violet-50 text-violet-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            accents[accent] || accents.blue
          }`}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-current" />
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ title, description, count }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {count !== undefined && (
        <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
          {count} records
        </span>
      )}
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
        <span className="h-5 w-5 rounded-md border-2 border-slate-400" />
      </div>
      {title && (
        <h3 className="mt-4 font-semibold text-slate-800">{title}</h3>
      )}
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-3 py-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse gap-4 rounded-xl border border-slate-100 p-4"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  min,
  max,
  step,
}) {
  return (
    <label className="block min-w-0 text-sm font-semibold text-slate-700">
      {label}
      <input
        type={type}
        required={required}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SelectField({
  label,
  value,
  onChange,
  options = [],
  required = true,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef(null);
  const searchRef = useRef(null);

  const getOptionLabel = useCallback(
    (item) => {
      if (!item) return "";

      if (label.toLowerCase().includes("manufacturer")) {
        return String(
          item.name ??
          item.manufacturer_name ??
          item.manufacturer ??
          item.brand_name ??
          ""
        ).trim();
      }

      if (label.toLowerCase().includes("model")) {
        return String(
          item.name ??
          item.model_name ??
          item.variant_name ??
          ""
        ).trim();
      }

      if (label.toLowerCase().includes("variant")) {
        return String(
          item.variant_name ??
          item.name ??
          ""
        ).trim();
      }

      return String(
        item.name ??
        item.variant_name ??
        item.model_name ??
        item.manufacturer_name ??
        ""
      ).trim();
    },
    [label]
  );

  const validOptions = useMemo(() => {
    return (Array.isArray(options) ? options : []).filter(
      (item) =>
        item &&
        item.id !== undefined &&
        item.id !== null &&
        getOptionLabel(item)
    );
  }, [options, getOptionLabel]);

  const selected = validOptions.find(
    (item) => String(item.id) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();

    if (!searchTerm) return validOptions;

    return validOptions.filter((item) =>
      getOptionLabel(item).toLowerCase().includes(searchTerm)
    );
  }, [validOptions, query, getOptionLabel]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
        setQuery("");
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        searchRef.current?.focus();
      });
    }
  }, [open]);

  const selectOption = (item) => {
    onChange(String(item.id));
    setQuery("");
    setOpen(false);
  };

  const closeDropdown = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={wrapperRef} className="relative z-10 min-w-0">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((previous) => !previous);
          setQuery("");
        }}
        className={`${inputClass} flex min-h-[46px] items-center justify-between gap-3 text-left`}
      >
        <span
          className={`min-w-0 truncate ${
            selected ? "text-slate-700" : "text-slate-400"
          }`}
        >
          {selected
            ? getOptionLabel(selected)
            : `Select ${label}`}
        </span>

        <span className="shrink-0 text-xs font-semibold text-slate-500">
          {open ? "Close" : "Search"}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-[999] mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-white p-3">
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  filteredOptions.length === 1
                ) {
                  event.preventDefault();
                  selectOption(filteredOptions[0]);
                }
              }}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            />

            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-600">
                {filteredOptions.length} records found
              </span>

              <button
                type="button"
                onClick={closeDropdown}
                className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Close
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto bg-white p-2">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((item) => {
                const isSelected =
                  String(value) === String(item.id);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectOption(item)}
                    className={`block w-full rounded-lg px-3 py-3 text-left text-sm transition hover:bg-slate-100 ${
                      isSelected
                        ? "bg-slate-100 font-semibold text-slate-800"
                        : "text-slate-700"
                    }`}
                  >
                    <span className="block break-words">
                      {getOptionLabel(item)}
                    </span>

                    <span className="mt-1 block text-xs text-slate-400">
                      Record #{item.id}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-7 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No matching records found
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Try another search term.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <input
        type="text"
        tabIndex={-1}
        aria-hidden="true"
        required={required}
        value={value}
        readOnly
        className="pointer-events-none absolute h-px w-px opacity-0"
      />
    </div>
  );
}

/* =========================================================
   FORM CARD
========================================================= */

function FormCard({
  title,
  description,
  children,
  onSubmit,
  saving,
  submitLabel,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="relative overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      <div className="relative p-5 sm:p-6">{children}</div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
        <p className="text-xs text-slate-400">
          Complete the required fields before submitting.
        </p>
        <button type="submit" disabled={saving} className={buttonPrimary}>
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

function RecordTable({ headers, children, empty, loading, colSpan }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {headers.map((header) => (
                <th key={header} className="px-5 py-4 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {children}
            {!loading && empty && (
              <tr>
                <td colSpan={colSpan} className="p-0">
                  <EmptyState description={empty} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {loading && (
        <div className="p-5">
          <LoadingState />
        </div>
      )}
    </div>
  );
}

export default function FitmentPage() {
  const [permissions, setPermissions] = useState([]);
  const [permissionLoading, setPermissionLoading] = useState(true);

  const [data, setData] = useState({
    manufacturers: [],
    models: [],
    variants: [],
    fitments: [],
  });

  const [form, setForm] = useState(empty);
  const [tab, setTab] = useState("manufacturers");

  const [searchSize, setSearchSize] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchMode, setSearchMode] = useState("vehicles");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);
  const [savingSection, setSavingSection] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [approvingId, setApprovingId] = useState("");
  const [searching, setSearching] = useState(false);

  const allowed = useCallback(
    (action) =>
      permissions.some(
        (permission) =>
          permission.module_key === "fitment" &&
          permission.action === action
      ),
    [permissions]
  );

  const canView = allowed("view");
  const canCreate = allowed("create");
  const canUpdate = allowed("update");
  const canDelete = allowed("delete");
  const canApprove = allowed("approve");

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      cache: "no-store",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      const invalidFields = result.invalid_fields?.length
        ? " Fields: " + result.invalid_fields.join(", ")
        : "";

      throw new Error(
        (result.message || "Request failed.") + invalidFields
      );
    }

    return result;
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [a, b, c, d] = await Promise.all([
        request("/api/fitment/manufacturers"),
        request("/api/fitment/models"),
        request("/api/fitment/variants"),
        request("/api/fitment/tyre-sizes"),
      ]);

      setData({
        manufacturers: a.manufacturers || [],
        models: b.models || [],
        variants: c.variants || [],
        fitments: d.fitments || [],
      });
    } catch (err) {
      setError(err.message || "Unable to load fitment data.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    let active = true;

    request("/api/permissions/current")
      .then((result) => {
        if (active) {
          setPermissions(result.permissions || []);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setPermissionLoading(false);
      });

    return () => {
      active = false;
    };
  }, [request]);

  useEffect(() => {
    if (permissionLoading || !canView) return;

    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) {
        loadAll();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [permissionLoading, canView, loadAll]);

  const updateForm = (section, field, value) => {
    setForm((old) => ({
      ...old,
      [section]: {
        ...old[section],
        [field]: value,
      },
    }));
  };

  const createRecord = async (section, endpoint, label, event) => {
    event.preventDefault();

    if (savingSection) return;

    setSavingSection(section);
    setError("");
    setMessage("");

    try {
      const body = { ...form[section] };

      if (section === "variant") {
        body.year_start = Number(body.year_start);
        body.year_end = body.year_end ? Number(body.year_end) : null;
      }

      if (section === "fitment") {
        body.width = Number(body.width);
        body.aspect_ratio = Number(body.aspect_ratio);
        body.rim_diameter = Number(body.rim_diameter);
        body.product_id = body.product_id
          ? Number(body.product_id)
          : null;
      }

      await request(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });

      setForm((old) => ({
        ...old,
        [section]: empty[section],
      }));

      setMessage(label + " created successfully.");
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSection("");
    }
  };

  const deleteRecord = async (endpoint, label, id) => {
    if (!window.confirm("Delete this " + label + "?")) return;
    if (deletingId) return;

    setDeletingId(String(id));
    setError("");
    setMessage("");

    try {
      await request(endpoint, { method: "DELETE" });
      setMessage(label + " deleted successfully.");
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId("");
    }
  };

  const approveFitment = async (item) => {
    if (approvingId) return;

    setApprovingId(String(item.id));
    setError("");
    setMessage("");

    try {
      await request("/api/fitment/tyre-sizes/" + item.id, {
        method: "PATCH",
        body: JSON.stringify({ is_approved: !item.is_approved }),
      });

      setMessage("Fitment approval updated successfully.");
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setApprovingId("");
    }
  };

  const search = async (event) => {
    event.preventDefault();

    setSearching(true);
    setError("");
    setMessage("");
    setSearchResults([]);

    try {
      const endpoint =
        searchMode === "vehicles"
          ? "/api/fitment/search/vehicles?tyreSize=" +
            encodeURIComponent(searchSize)
          : "/api/fitment/search/tyre-sizes?" +
            (searchMode === "model"
              ? "modelId=" + encodeURIComponent(searchSize)
              : "manufacturerId=" + encodeURIComponent(searchSize));

      const result = await request(endpoint);
      const results = result.vehicles || result.fitments || [];

      setSearchResults(results);

      if (!results.length) {
        setMessage("No matching approved fitments found.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const summary = useMemo(
    () => [
      {
        label: "Manufacturers",
        count: data.manufacturers.length,
        description: "Registered vehicle brands",
        accent: "blue",
      },
      {
        label: "Models",
        count: data.models.length,
        description: "Available vehicle models",
        accent: "violet",
      },
      {
        label: "Variants",
        count: data.variants.length,
        description: "Model generations",
        accent: "amber",
      },
      {
        label: "Tyre Fitments",
        count: data.fitments.length,
        description: "Compatibility records",
        accent: "emerald",
      },
    ],
    [data]
  );

  if (permissionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <h2 className="mt-5 font-semibold text-slate-800">
            Checking permissions
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Verifying access to vehicle fitment management.
          </p>
        </div>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
            <span className="h-4 w-4 rounded-full border-2 border-rose-500" />
          </div>
          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Access restricted
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            You do not have fitment view permission. Contact your
            administrator if you need access.
          </p>
          <Link href="/dashboard" className={`${buttonPrimary} mt-6`}>
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">
        {/* Header */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 shadow-sm">
          <div className="flex flex-col justify-between gap-6 px-5 py-7 sm:px-8 sm:py-9 lg:flex-row lg:items-center">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  Inventory configuration
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Vehicle Fitment Management
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Manage vehicle manufacturers, models, variants and compatible
                tyre sizes in one centralized workspace.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <Link href="/dashboard" className="transition hover:text-white">
                  Dashboard
                </Link>
                <span className="text-slate-500">/</span>
                <span className="font-medium text-blue-200">
                  Vehicle Fitment
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={loadAll}
                disabled={loading}
                className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "Refresh data"}
              </button>

              <Link
                href="/dashboard"
                className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-blue-50"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </section>

        {/* Notifications */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"
          >
            <div>
              <p className="text-sm font-semibold text-rose-800">
                Unable to complete the request
              </p>
              <p className="mt-1 text-sm text-rose-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3"
          >
            <div>
              <p className="text-sm font-semibold text-emerald-800">
                Successfully completed
              </p>
              <p className="mt-1 text-sm text-emerald-700">{message}</p>
            </div>
            <button
              type="button"
              onClick={() => setMessage("")}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Fitment overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              A quick overview of your vehicle compatibility database.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summary.map((item) => (
              <SummaryCard key={item.label} {...item} value={item.count} />
            ))}
          </div>
        </section>

        {/* Navigation */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-900">
              Management workspace
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a section to manage your fitment data.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-5">
            {tabs.map((item) => {
              const active = tab === item.key;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`rounded-xl border p-3 text-left transition sm:p-4 ${
                    active
                      ? "border-blue-200 bg-blue-50 ring-1 ring-blue-100"
                      : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`block text-sm font-bold ${
                      active ? "text-blue-800" : "text-slate-700"
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {item.description}
                  </span>
                  {active && (
                    <span className="mt-3 block h-1 w-8 rounded-full bg-blue-600" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Manufacturers */}
        {tab === "manufacturers" && (
          <div className="space-y-5">
            {canCreate && (
              <FormCard
                title="Add manufacturer"
                description="Register a vehicle manufacturer in your fitment database."
                saving={savingSection === "manufacturer"}
                submitLabel="Add manufacturer"
                onSubmit={(event) =>
                  createRecord(
                    "manufacturer",
                    "/api/fitment/manufacturers",
                    "Manufacturer",
                    event
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field
                    label="Manufacturer name"
                    value={form.manufacturer.name}
                    onChange={(value) =>
                      updateForm("manufacturer", "name", value)
                    }
                    placeholder="e.g. Toyota"
                    required
                  />
                  <Field
                    label="Country"
                    value={form.manufacturer.country}
                    onChange={(value) =>
                      updateForm("manufacturer", "country", value)
                    }
                    placeholder="e.g. Japan"
                  />
                  <Field
                    label="Description"
                    value={form.manufacturer.description}
                    onChange={(value) =>
                      updateForm("manufacturer", "description", value)
                    }
                    placeholder="Optional details"
                  />
                </div>
              </FormCard>
            )}

            <div className="space-y-4">
              <SectionHeading
                title="Vehicle manufacturers"
                description="All registered vehicle manufacturers."
                count={data.manufacturers.length}
              />

              {loading ? (
                <LoadingState />
              ) : (
                <RecordTable
                  headers={[
                    "Manufacturer",
                    "Country",
                    "Models",
                    "Status",
                    "Actions",
                  ]}
                  colSpan={5}
                  loading={false}
                >
                  {data.manufacturers.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Manufacturer #{item.id}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.country || "—"}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-700">
                        {item.model_count ?? "—"}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge active={Boolean(item.is_active)} />
                      </td>
                      <td className="px-5 py-4">
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === String(item.id)}
                            onClick={() =>
                              deleteRecord(
                                "/api/fitment/manufacturers/" + item.id,
                                "manufacturer",
                                item.id
                              )
                            }
                            className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            {deletingId === String(item.id)
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </RecordTable>
              )}
            </div>
          </div>
        )}

        {/* Models */}
        {tab === "models" && (
          <div className="space-y-5">
            {canCreate && (
              <FormCard
                title="Add vehicle model"
                description="Connect a model to an existing manufacturer."
                saving={savingSection === "model"}
                submitLabel="Add model"
                onSubmit={(event) =>
                  createRecord(
                    "model",
                    "/api/fitment/models",
                    "Model",
                    event
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <SelectField
                    label="Manufacturer"
                    value={form.model.manufacturer_id}
                    onChange={(value) =>
                      updateForm("model", "manufacturer_id", value)
                    }
                    options={data.manufacturers}
                  />
                  <Field
                    label="Model name"
                    value={form.model.name}
                    onChange={(value) => updateForm("model", "name", value)}
                    placeholder="e.g. Corolla"
                    required
                  />
                  <Field
                    label="Description"
                    value={form.model.description}
                    onChange={(value) =>
                      updateForm("model", "description", value)
                    }
                    placeholder="Optional details"
                  />
                </div>
              </FormCard>
            )}

            <div className="space-y-4">
              <SectionHeading
                title="Vehicle models"
                description="Models grouped by their manufacturer."
                count={data.models.length}
              />

              {loading ? (
                <LoadingState />
              ) : (
                <RecordTable
                  headers={["Manufacturer", "Model", "Variants", "Actions"]}
                  colSpan={4}
                >
                  {data.models.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4 text-slate-600">
                        {item.manufacturer_name || item.manufacturer || "—"}
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {item.name}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-700">
                        {item.variant_count ?? "—"}
                      </td>
                      <td className="px-5 py-4">
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === String(item.id)}
                            onClick={() =>
                              deleteRecord(
                                "/api/fitment/models/" + item.id,
                                "model",
                                item.id
                              )
                            }
                            className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            {deletingId === String(item.id)
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </RecordTable>
              )}
            </div>
          </div>
        )}

        {/* Variants */}
        {tab === "variants" && (
          <div className="space-y-5">
            {canCreate && (
              <FormCard
                title="Add vehicle variant"
                description="Define model years, engine information and body type."
                saving={savingSection === "variant"}
                submitLabel="Add variant"
                onSubmit={(event) =>
                  createRecord(
                    "variant",
                    "/api/fitment/variants",
                    "Variant",
                    event
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <SelectField
                    label="Vehicle model"
                    value={form.variant.model_id}
                    onChange={(value) =>
                      updateForm("variant", "model_id", value)
                    }
                    options={data.models}
                  />
                  <Field
                    label="Variant name"
                    value={form.variant.variant_name}
                    onChange={(value) =>
                      updateForm("variant", "variant_name", value)
                    }
                    placeholder="e.g. 1.8 Hybrid"
                    required
                  />
                  <Field
                    label="Start year"
                    type="number"
                    min="1900"
                    max="2100"
                    value={form.variant.year_start}
                    onChange={(value) =>
                      updateForm("variant", "year_start", value)
                    }
                    placeholder="e.g. 2020"
                    required
                  />
                  <Field
                    label="End year"
                    type="number"
                    min="1900"
                    max="2100"
                    value={form.variant.year_end}
                    onChange={(value) =>
                      updateForm("variant", "year_end", value)
                    }
                    placeholder="Leave blank if current"
                  />
                  <Field
                    label="Engine"
                    value={form.variant.engine}
                    onChange={(value) =>
                      updateForm("variant", "engine", value)
                    }
                    placeholder="e.g. 1800cc"
                  />
                  <Field
                    label="Body type"
                    value={form.variant.body_type}
                    onChange={(value) =>
                      updateForm("variant", "body_type", value)
                    }
                    placeholder="e.g. Sedan"
                  />
                </div>
              </FormCard>
            )}

            <div className="space-y-4">
              <SectionHeading
                title="Vehicle variants"
                description="Vehicle generations and model-year configurations."
                count={data.variants.length}
              />

              {loading ? (
                <LoadingState />
              ) : (
                <RecordTable
                  headers={[
                    "Model",
                    "Variant",
                    "Model years",
                    "Engine",
                    "Actions",
                  ]}
                  colSpan={5}
                >
                  {data.variants.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4 text-slate-600">
                        {item.model_name || "—"}
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {item.variant_name}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                          {item.year_start} – {item.year_end || "Current"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.engine || "—"}
                      </td>
                      <td className="px-5 py-4">
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === String(item.id)}
                            onClick={() =>
                              deleteRecord(
                                "/api/fitment/variants/" + item.id,
                                "variant",
                                item.id
                              )
                            }
                            className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            {deletingId === String(item.id)
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </RecordTable>
              )}
            </div>
          </div>
        )}

        {/* Tyre fitments */}
        {tab === "fitments" && (
          <div className="space-y-5">
            {canCreate && (
              <FormCard
                title="Add compatible tyre size"
                description="Connect a tyre size to a vehicle variant and define its fitment type."
                saving={savingSection === "fitment"}
                submitLabel="Add tyre fitment"
                onSubmit={(event) =>
                  createRecord(
                    "fitment",
                    "/api/fitment/tyre-sizes",
                    "Tyre fitment",
                    event
                  )
                }
              >
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <SelectField
                    label="Vehicle variant"
                    value={form.fitment.variant_id}
                    onChange={(value) =>
                      updateForm("fitment", "variant_id", value)
                    }
                    options={data.variants}
                  />

                  <Field
                    label="Tyre size"
                    value={form.fitment.tyre_size}
                    onChange={(value) =>
                      updateForm("fitment", "tyre_size", value)
                    }
                    placeholder="e.g. 205/55R16"
                    required
                  />

                  <Field
                    label="Width (mm)"
                    type="number"
                    min="1"
                    value={form.fitment.width}
                    onChange={(value) =>
                      updateForm("fitment", "width", value)
                    }
                    placeholder="205"
                    required
                  />

                  <Field
                    label="Aspect ratio"
                    type="number"
                    min="1"
                    value={form.fitment.aspect_ratio}
                    onChange={(value) =>
                      updateForm("fitment", "aspect_ratio", value)
                    }
                    placeholder="55"
                    required
                  />

                  <Field
                    label="Rim diameter"
                    type="number"
                    min="1"
                    value={form.fitment.rim_diameter}
                    onChange={(value) =>
                      updateForm("fitment", "rim_diameter", value)
                    }
                    placeholder="16"
                    required
                  />

                  <label className="block text-sm font-semibold text-slate-700">
                    Fitment type
                    <select
                      value={form.fitment.fitment_type}
                      onChange={(event) =>
                        updateForm(
                          "fitment",
                          "fitment_type",
                          event.target.value
                        )
                      }
                      className={inputClass}
                    >
                      <option value="OE">OE / Factory</option>
                      <option value="ALTERNATIVE">Alternative</option>
                    </select>
                  </label>

                  <Field
                    label="Linked product ID"
                    type="number"
                    min="1"
                    value={form.fitment.product_id}
                    onChange={(value) =>
                      updateForm("fitment", "product_id", value)
                    }
                    placeholder="Optional product ID"
                  />

                  <Field
                    label="Notes"
                    value={form.fitment.notes}
                    onChange={(value) =>
                      updateForm("fitment", "notes", value)
                    }
                    placeholder="Additional fitment information"
                  />
                </div>

                <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <p className="text-sm font-semibold text-blue-900">
                    Approval information
                  </p>
                  <p className="mt-1 text-xs leading-5 text-blue-700">
                    New fitments require approval before appearing in vehicle
                    searches. Product ID is optional.
                  </p>
                </div>
              </FormCard>
            )}

            <div className="space-y-4">
              <SectionHeading
                title="Tyre compatibility records"
                description="Review vehicle-to-tyre compatibility and approval status."
                count={data.fitments.length}
              />

              {loading ? (
                <LoadingState />
              ) : (
                <RecordTable
                  headers={[
                    "Vehicle",
                    "Tyre size",
                    "Type",
                    "Product",
                    "Approval",
                    "Actions",
                  ]}
                  colSpan={6}
                >
                  {data.fitments.map((item) => (
                    <tr key={item.id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.manufacturer_name || "—"}{" "}
                          {item.model_name || ""}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {item.variant_name || "Vehicle variant"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-blue-50 px-3 py-1.5 font-bold text-blue-800">
                          {item.tyre_size}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.fitment_type}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {item.product_name ||
                          item.product_sku ||
                          item.product_id ||
                          "Not linked"}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          active={Boolean(item.is_approved)}
                          trueLabel="Approved"
                          falseLabel="Pending"
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {canApprove && (
                            <button
                              type="button"
                              disabled={
                                approvingId === String(item.id) ||
                                (item.is_approved && !canUpdate)
                              }
                              onClick={() => approveFitment(item)}
                              className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {approvingId === String(item.id)
                                ? "Updating..."
                                : item.is_approved
                                  ? "Unapprove"
                                  : "Approve"}
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              disabled={deletingId === String(item.id)}
                              onClick={() =>
                                deleteRecord(
                                  "/api/fitment/tyre-sizes/" + item.id,
                                  "fitment",
                                  item.id
                                )
                              }
                              className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              {deletingId === String(item.id)
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </RecordTable>
              )}
            </div>
          </div>
        )}

        {/* Fitment search */}
        {tab === "search" && (
          <div className="space-y-5">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Fitment search
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Find compatible vehicles and tyre sizes using your fitment
                  database.
                </p>
              </div>

              <form onSubmit={search} className="space-y-5 p-5 sm:p-6">
                <div className="grid gap-4 lg:grid-cols-3">
                  <label className="block text-sm font-semibold text-slate-700">
                    Search method
                    <select
                      value={searchMode}
                      onChange={(event) => {
                        setSearchMode(event.target.value);
                        setSearchResults([]);
                        setMessage("");
                      }}
                      className={inputClass}
                    >
                      <option value="vehicles">
                        Find vehicles by tyre size
                      </option>
                      <option value="model">
                        Find tyre sizes by model ID
                      </option>
                      <option value="manufacturer">
                        Find tyre sizes by manufacturer ID
                      </option>
                    </select>
                  </label>

                  <Field
                    label={
                      searchMode === "vehicles"
                        ? "Tyre size"
                        : searchMode === "model"
                          ? "Model ID"
                          : "Manufacturer ID"
                    }
                    value={searchSize}
                    onChange={(value) => setSearchSize(value)}
                    placeholder={
                      searchMode === "vehicles"
                        ? "e.g. 205/55R16"
                        : "Enter numeric ID"
                    }
                    required
                  />

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={searching || !searchSize.trim()}
                      className={`${buttonPrimary} w-full`}
                    >
                      {searching ? "Searching..." : "Search fitments"}
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-700">
                    Search guidance
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {searchMode === "vehicles"
                      ? "Enter a tyre size such as 205/55R16 to find vehicles that support that size."
                      : searchMode === "model"
                        ? "Enter an existing vehicle model ID to retrieve its approved compatible tyre sizes."
                        : "Enter a manufacturer ID to retrieve approved tyre sizes associated with its vehicles."}
                  </p>
                </div>
              </form>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Search results
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Matching vehicle compatibility records.
                  </p>
                </div>

                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  {searchResults.length} results
                </span>
              </div>

              <div className="p-5 sm:p-6">
                {searching ? (
                  <LoadingState />
                ) : searchResults.length ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {searchResults.map((item, index) => (
                      <article
                        key={item.id || index}
                        className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">
                              {item.manufacturer_name || "Vehicle"}{" "}
                              {item.model_name || ""}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.variant_name || "Vehicle variant"}
                            </p>
                          </div>

                          <span className="shrink-0 rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-800">
                            {item.tyre_size || "—"}
                          </span>
                        </div>

                        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm">
                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">
                              Fitment type
                            </span>
                            <span className="font-medium text-slate-800">
                              {item.fitment_type || "—"}
                            </span>
                          </div>

                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">Product</span>
                            <span className="text-right font-medium text-slate-800">
                              {item.product_name ||
                                item.product_sku ||
                                "Not linked"}
                            </span>
                          </div>

                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">
                              Available stock
                            </span>
                            <span className="font-bold text-emerald-700">
                              {item.available_stock ?? "—"}
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No search results yet"
                    description="Choose a search method, enter a tyre size or vehicle ID, and run a search to see matching approved fitments."
                  />
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
