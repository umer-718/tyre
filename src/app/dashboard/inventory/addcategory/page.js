
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

/* -------------------------------------------------------
   HELPERS
------------------------------------------------------- */

function normalizeName(value) {
  return String(value || "").trim().toLowerCase();
}

function getCategoryName(category) {
  return String(category?.name || "");
}

function getParentId(category) {
  return category?.parent_id ?? null;
}

/* -------------------------------------------------------
   SEARCHABLE SELECT
------------------------------------------------------- */

function SearchableSelect({
  label,
  options = [],
  value,
  onChange,
  placeholder,
  disabled = false,
  loading = false,
  emptyMessage = "No matching categories found.",
}) {
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () =>
      options.find(
        (item) => String(item.id) === String(value)
      ) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const search = normalizeName(query);

    if (!search) return options;

    return options.filter((item) =>
      getCategoryName(item).toLowerCase().includes(search)
    );
  }, [options, query]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [open]);

  function toggleDropdown() {
    if (disabled || loading) return;

    setOpen((current) => !current);
    setQuery("");
  }

  function selectOption(item) {
    onChange(String(item.id));
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={wrapperRef} className="relative min-w-0">
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <button
        type="button"
        disabled={disabled || loading}
        onClick={toggleDropdown}
        aria-expanded={open}
        className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-left outline-none transition ${
          open
            ? "border-blue-500 ring-4 ring-blue-500/10"
            : "border-slate-200 hover:border-slate-400"
        } disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400`}
      >
        <span className="min-w-0 flex-1">
          {selected ? (
            <span className="block truncate text-sm font-semibold text-slate-800">
              {selected.name}
            </span>
          ) : (
            <span className="block truncate text-sm text-slate-400">
              {loading ? "Loading categories..." : placeholder}
            </span>
          )}
        </span>

        <svg
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m5 7.5 5 5 5-5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-3">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="8.8"
                  cy="8.8"
                  r="5.8"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="m13.2 13.2 4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>

              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${label.toLowerCase()}...`}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-2">
            {filteredOptions.length > 0 ? (
              <div className="space-y-1">
                {filteredOptions.map((item) => {
                  const isSelected =
                    String(value) === String(item.id);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectOption(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition ${
                        isSelected
                          ? "bg-blue-50 text-blue-800"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="min-w-0 truncate text-sm font-medium">
                        {item.name}
                      </span>

                      {isSelected && (
                        <svg
                          className="h-4 w-4 shrink-0 text-blue-600"
                          viewBox="0 0 20 20"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="m4 10 4 4 8-8"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  {emptyMessage}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Try a different search term.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">
              {filteredOptions.length} of {options.length} categories
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   MAIN PAGE
------------------------------------------------------- */

export default function AddCategoryPage() {
  const router = useRouter();

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [canViewInventory, setCanViewInventory] = useState(false);
  const [canCreateInventory, setCanCreateInventory] = useState(false);

  const [categories, setCategories] = useState([]);

  const [selectedParent, setSelectedParent] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("");

  const [newParentName, setNewParentName] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingParent, setSavingParent] = useState(false);
  const [savingSubcategory, setSavingSubcategory] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isSaving = savingParent || savingSubcategory;

  /* -------------------------------------------------------
     PERMISSIONS
  ------------------------------------------------------- */

  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load permissions."
          );
        }

        const permissions = Array.isArray(data.permissions)
          ? data.permissions
          : [];

        const hasPermission = (action) =>
          permissions.some((permission) => {
            const moduleName = String(
              permission.module_key ?? permission.module ?? ""
            ).toLowerCase();

            const permissionAction = String(
              permission.action || ""
            ).toLowerCase();

            return (
              moduleName === "inventory" &&
              permissionAction === action
            );
          });

        if (active) {
          setCanViewInventory(hasPermission("view"));
          setCanCreateInventory(hasPermission("create"));
        }
      } catch (err) {
        console.error("Inventory permissions error:", err);

        if (active) {
          setCanViewInventory(false);
          setCanCreateInventory(false);
        }
      } finally {
        if (active) {
          setPermissionLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  /* -------------------------------------------------------
     CATEGORY DATA
  ------------------------------------------------------- */

  const parentCategories = useMemo(
    () =>
      categories
        .filter((item) => getParentId(item) == null)
        .sort((a, b) =>
          getCategoryName(a).localeCompare(getCategoryName(b))
        ),
    [categories]
  );

  const subcategories = useMemo(
    () =>
      categories
        .filter(
          (item) =>
            selectedParent &&
            String(getParentId(item)) === String(selectedParent)
        )
        .sort((a, b) =>
          getCategoryName(a).localeCompare(getCategoryName(b))
        ),
    [categories, selectedParent]
  );

  const selectedParentData = useMemo(
    () =>
      parentCategories.find(
        (item) => String(item.id) === String(selectedParent)
      ) || null,
    [parentCategories, selectedParent]
  );

  const selectedSubcategoryData = useMemo(
    () =>
      subcategories.find(
        (item) => String(item.id) === String(selectedSubcategory)
      ) || null,
    [subcategories, selectedSubcategory]
  );

  /* -------------------------------------------------------
     LOAD CATEGORIES
  ------------------------------------------------------- */

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/options", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load categories."
        );
      }

      const loadedCategories = Array.isArray(data.categories)
        ? data.categories
        : [];

      setCategories(loadedCategories);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!permissionLoading && canViewInventory) {
      loadCategories();
    }
  }, [permissionLoading, canViewInventory, loadCategories]);

  /* -------------------------------------------------------
     SELECT PARENT
  ------------------------------------------------------- */

  function handleParentChange(value) {
    setSelectedParent(value);
    setSelectedSubcategory("");
    setError("");
    setSuccess("");
    setNewSubcategoryName("");
  }

  /* -------------------------------------------------------
     SAVE CATEGORY
  ------------------------------------------------------- */

  async function saveCategory({
    name,
    categoryType,
    parentId = null,
  }) {
    if (!canCreateInventory || isSaving) return;

    const categoryName = String(name || "").trim();

    if (!categoryName) {
      setError(
        categoryType === "parent"
          ? "Please enter a parent category name."
          : "Please enter a subcategory name."
      );
      return;
    }

    if (categoryName.length > 150) {
      setError("Category name cannot exceed 150 characters.");
      return;
    }

    if (categoryType === "subcategory" && !parentId) {
      setError("Please select a parent category first.");
      return;
    }

    const duplicate = categories.find(
      (item) =>
        normalizeName(item.name) === normalizeName(categoryName) &&
        String(getParentId(item) ?? "") === String(parentId ?? "")
    );

    if (duplicate) {
      if (categoryType === "parent") {
        setSelectedParent(String(duplicate.id));
        setSelectedSubcategory("");
      } else {
        setSelectedSubcategory(String(duplicate.id));
      }

      setError("");
      setSuccess(
        "This category already exists. The existing category has been selected."
      );

      return;
    }

    const isParent = categoryType === "parent";

    try {
      if (isParent) {
        setSavingParent(true);
      } else {
        setSavingSubcategory(true);
      }

      setError("");
      setSuccess("");

      const response = await fetch("/api/inventory/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "category",
          categoryType,
          name: categoryName,
          parentId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save category."
        );
      }

      const savedCategory = data.option;

      if (savedCategory?.id != null) {
        setCategories((current) => {
          const exists = current.some(
            (item) =>
              String(item.id) === String(savedCategory.id)
          );

          if (exists) {
            return current.map((item) =>
              String(item.id) === String(savedCategory.id)
                ? savedCategory
                : item
            );
          }

          return [...current, savedCategory];
        });

        if (isParent) {
          setSelectedParent(String(savedCategory.id));
          setSelectedSubcategory("");
          setNewParentName("");
        } else {
          setSelectedSubcategory(String(savedCategory.id));
          setNewSubcategoryName("");
        }
      } else {
        await loadCategories();

        if (isParent) {
          setNewParentName("");
        } else {
          setNewSubcategoryName("");
        }
      }

      setSuccess(
        data.message ||
          (isParent
            ? "Parent category created successfully."
            : "Subcategory created successfully.")
      );
    } catch (err) {
      setError(err.message || "Unable to save category.");
    } finally {
      setSavingParent(false);
      setSavingSubcategory(false);
    }
  }

  /* -------------------------------------------------------
     LOADING
  ------------------------------------------------------- */

  if (permissionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <p className="mt-4 text-sm font-semibold text-slate-700">
            Checking permissions...
          </p>
        </div>
      </main>
    );
  }

  /* -------------------------------------------------------
     ACCESS DENIED
  ------------------------------------------------------- */

  if (!canViewInventory) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-xl font-bold text-red-600">
            !
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            You do not have permission to view Inventory.
            Please contact your administrator if you need access.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-6 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Back to Dashboard
          </button>
        </div>
      </main>
    );
  }

  /* -------------------------------------------------------
     MAIN UI
  ------------------------------------------------------- */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Inventory Management
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Category Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Organize your inventory with parent categories and
              subcategories.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadCategories}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>

            <Link
              href="/dashboard/inventory"
              className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              Back to Inventory
            </Link>
          </div>
        </div>

        {/* SUMMARY */}

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total categories
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {categories.length.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Parent categories and subcategories
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Parent categories
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {parentCategories.length.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Main inventory groups
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Subcategories
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {(categories.length - parentCategories.length).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Categories within parent groups
            </p>
          </div>
        </section>

        {/* FEEDBACK */}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700">
              !
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-800">
                Unable to continue
              </p>
              <p className="mt-1 text-sm leading-5 text-red-700">
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto text-xs font-semibold text-red-700 hover:text-red-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
              ✓
            </span>
            <p className="text-sm font-medium text-emerald-800">
              {success}
            </p>
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="ml-auto text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* CATEGORY WORKFLOW */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* PARENT CATEGORY */}

          <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                  01
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Parent Category
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Choose a main category
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <SearchableSelect
                label="Select Parent Category"
                options={parentCategories}
                value={selectedParent}
                onChange={handleParentChange}
                placeholder="Search or select a parent category"
                loading={loading}
              />

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-100" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Create new
                </span>
                <div className="h-px flex-1 bg-slate-100" />
              </div>

              {canCreateInventory ? (
                <div>
                  <label
                    htmlFor="newParentName"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    New Parent Category
                  </label>

                  <div className="flex flex-col gap-2">
                    <input
                      id="newParentName"
                      type="text"
                      maxLength={150}
                      value={newParentName}
                      disabled={isSaving}
                      onChange={(event) => {
                        setNewParentName(event.target.value);
                        setError("");
                        setSuccess("");
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          saveCategory({
                            name: newParentName,
                            categoryType: "parent",
                          });
                        }
                      }}
                      placeholder="e.g. Tyres, Batteries, Accessories"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
                    />

                    <button
                      type="button"
                      disabled={isSaving || !newParentName.trim()}
                      onClick={() =>
                        saveCategory({
                          name: newParentName,
                          categoryType: "parent",
                        })
                      }
                      className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {savingParent
                        ? "Saving Parent..."
                        : "Create Parent Category"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    Maximum 150 characters.
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  You have read-only access. Creating categories is disabled.
                </p>
              )}

              {selectedParentData && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                    Selected parent
                  </p>
                  <p className="mt-1 break-words text-sm font-bold text-blue-900">
                    {selectedParentData.name}
                  </p>
                  <p className="mt-1 text-xs text-blue-700">
                    {subcategories.length} subcategory(ies) available
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* SUBCATEGORY */}

          <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                  02
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Subcategory
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Organize items under a parent
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <SearchableSelect
                label="Select Subcategory"
                options={subcategories}
                value={selectedSubcategory}
                onChange={(value) => {
                  setSelectedSubcategory(value);
                  setError("");
                  setSuccess("");
                }}
                placeholder={
                  selectedParent
                    ? "Search or select a subcategory"
                    : "Select a parent category first"
                }
                disabled={!selectedParent}
                loading={loading}
              />

              {!selectedParent && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-800">
                    Parent category required
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-700">
                    Select a parent category in the first section to
                    enable subcategory management.
                  </p>
                </div>
              )}

              {selectedParent && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Subcategory belongs to
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {selectedParentData?.name || "Selected parent"}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-100" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Create new
                </span>
                <div className="h-px flex-1 bg-slate-100" />
              </div>

              {canCreateInventory ? (
                <div>
                  <label
                    htmlFor="newSubcategoryName"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    New Subcategory
                  </label>

                  <div className="flex flex-col gap-2">
                    <input
                      id="newSubcategoryName"
                      type="text"
                      maxLength={150}
                      disabled={!selectedParent || isSaving}
                      value={newSubcategoryName}
                      onChange={(event) => {
                        setNewSubcategoryName(event.target.value);
                        setError("");
                        setSuccess("");
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          saveCategory({
                            name: newSubcategoryName,
                            categoryType: "subcategory",
                            parentId: selectedParent,
                          });
                        }
                      }}
                      placeholder={
                        selectedParent
                          ? "e.g. Passenger Tyres, Truck Tyres"
                          : "Select a parent category first"
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                    />

                    <button
                      type="button"
                      disabled={
                        isSaving ||
                        !selectedParent ||
                        !newSubcategoryName.trim()
                      }
                      onClick={() =>
                        saveCategory({
                          name: newSubcategoryName,
                          categoryType: "subcategory",
                          parentId: selectedParent,
                        })
                      }
                      className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {savingSubcategory
                        ? "Saving Subcategory..."
                        : "Create Subcategory"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">
                    Maximum 150 characters.
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  You have read-only access. Creating subcategories is disabled.
                </p>
              )}

              {selectedSubcategoryData && (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                    Selected subcategory
                  </p>
                  <p className="mt-1 break-words text-sm font-bold text-indigo-900">
                    {selectedSubcategoryData.name}
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* CURRENT SELECTION */}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Current Selection
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Review the category hierarchy you have selected.
              </p>
            </div>

            <span
              className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${
                selectedParent && selectedSubcategory
                  ? "bg-emerald-50 text-emerald-700"
                  : selectedParent
                    ? "bg-blue-50 text-blue-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {selectedParent && selectedSubcategory
                ? "Complete selection"
                : selectedParent
                  ? "Parent selected"
                  : "No selection"}
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Parent Category
              </p>
              <p className="mt-2 break-words text-sm font-bold text-slate-900">
                {selectedParentData?.name || "Not selected"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Subcategory
              </p>
              <p className="mt-2 break-words text-sm font-bold text-slate-900">
                {selectedSubcategoryData?.name || "Not selected"}
              </p>
            </div>
          </div>

          {(selectedParent || selectedSubcategory) && (
            <button
              type="button"
              onClick={() => {
                setSelectedParent("");
                setSelectedSubcategory("");
                setNewSubcategoryName("");
                setError("");
                setSuccess("");
              }}
              className="mt-4 text-xs font-semibold text-slate-500 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-900"
            >
              Clear selection
            </button>
          )}
        </section>

        {/* REGISTERED CATEGORIES */}

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Category Overview
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Browse registered parent categories and their subcategories.
              </p>
            </div>

            <span className="w-fit rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
              {categories.length} total
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <div className="flex items-center justify-center gap-3 py-10">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
                <p className="text-sm text-slate-500">
                  Loading categories...
                </p>
              </div>
            ) : parentCategories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  No parent categories yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create a parent category to start organizing your inventory.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {parentCategories.map((parent) => {
                  const children = categories
                    .filter(
                      (item) =>
                        String(getParentId(item)) === String(parent.id)
                    )
                    .sort((a, b) =>
                      getCategoryName(a).localeCompare(getCategoryName(b))
                    );

                  const isActive =
                    String(selectedParent) === String(parent.id);

                  return (
                    <div
                      key={parent.id}
                      className={`overflow-hidden rounded-xl border transition ${
                        isActive
                          ? "border-blue-200 bg-blue-50/40"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleParentChange(String(parent.id))}
                        className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-xs font-bold text-blue-700">
                            P
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-slate-900">
                              {parent.name}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {children.length} subcategory(ies)
                            </span>
                          </span>
                        </span>

                        {isActive && (
                          <span className="shrink-0 rounded-lg bg-blue-100 px-2.5 py-1.5 text-[10px] font-bold text-blue-700">
                            Selected
                          </span>
                        )}
                      </button>

                      {children.length > 0 && (
                        <div className="border-t border-slate-100 bg-white px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {children.map((child) => {
                              const childSelected =
                                String(selectedSubcategory) ===
                                String(child.id);

                              return (
                                <button
                                  key={child.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedParent(String(parent.id));
                                    setSelectedSubcategory(String(child.id));
                                    setError("");
                                    setSuccess("");
                                  }}
                                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                    childSelected
                                      ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white"
                                  }`}
                                >
                                  {child.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* READ ONLY NOTICE */}

        {!canCreateInventory && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-800">
              Read-only access
            </p>
            <p className="mt-1 text-sm leading-6 text-amber-700">
              You can browse and select existing categories, but you
              cannot create new categories with your current permissions.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
