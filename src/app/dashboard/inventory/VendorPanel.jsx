
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200";

const primaryButton =
  "inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const emptyVendor = {
  company_name: "",
  vendor_code: "",
  contact_person: "",
  phone: "",
  email: "",
  city: "",
  country: "",
};

function Field({ label, required = false, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function Message({ children, type = "error" }) {
  if (!children) return null;

  const style =
    type === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-rose-200 bg-rose-50 text-rose-700";

  return (
    <div className={`rounded-lg border px-3 py-2 text-sm ${style}`}>
      {children}
    </div>
  );
}

function getVendorId(vendor) {
  return vendor?.vendor_id ?? vendor?.id;
}

export default function VendorPanel({
  product,
  canCreate = false,
}) {
  const searchRef = useRef(null);

  const [search, setSearch] = useState("");
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);

  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newVendor, setNewVendor] = useState(emptyVendor);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");

  // Close dropdown when clicking outside.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Search vendors only when the user manually types.
  useEffect(() => {
    if (!showDropdown) return;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoadingVendors(true);
      setSearchError("");

      try {
        const params = new URLSearchParams({
          search: search.trim(),
          status: "active",
        });

        const response = await fetch(
          `/api/vendors?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load vendors."
          );
        }

        setVendors(
          Array.isArray(data.vendors) ? data.vendors : []
        );
      } catch (error) {
        if (error.name !== "AbortError") {
          setVendors([]);
          setSearchError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingVendors(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, showDropdown]);

  const updateNewVendor = (field, value) => {
    setNewVendor((current) => ({
      ...current,
      [field]: value,
    }));
  };

  // Select an existing vendor.
  const selectVendor = (vendor) => {
    setSelectedVendor(vendor);
    setSearch(vendor.company_name || "");
    setShowDropdown(false);
    setSearchError("");
    setCreateSuccess("");
  };

  // Create a new vendor.
  const createVendor = async (event) => {
    event.preventDefault();

    setCreateError("");
    setCreateSuccess("");

    const companyName = newVendor.company_name.trim();

    if (!companyName) {
      setCreateError("Vendor company name is required.");
      return;
    }

    setCreating(true);

    try {
      const response = await fetch("/api/vendors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...newVendor,
          company_name: companyName,
          vendor_code: newVendor.vendor_code.trim(),
          contact_person: newVendor.contact_person.trim(),
          phone: newVendor.phone.trim(),
          email: newVendor.email.trim(),
          city: newVendor.city.trim(),
          country: newVendor.country.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.vendor) {
        throw new Error(
          data.message || "Unable to create vendor."
        );
      }

      // Display the newly created vendor immediately.
      setSelectedVendor(data.vendor);
      setSearch(data.vendor.company_name || companyName);

      setNewVendor(emptyVendor);
      setShowCreateForm(false);
      setShowDropdown(false);

      setCreateSuccess("Vendor created successfully.");
    } catch (error) {
      setCreateError(error.message);
    } finally {
      setCreating(false);
    }
  };

  const clearSelection = () => {
    setSelectedVendor(null);
    setSearch("");
    setShowDropdown(false);
    setCreateSuccess("");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Vendors
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Create a vendor or search for an existing vendor.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              setShowCreateForm((current) => !current);
              setCreateError("");
              setCreateSuccess("");
            }}
          >
            {showCreateForm ? "Cancel" : "+ New Vendor"}
          </button>
        )}
      </div>

      <Message type="success">{createSuccess}</Message>

      {/* Create vendor form */}
      {showCreateForm && canCreate && (
        <form
          onSubmit={createVendor}
          className="rounded-xl border border-slate-200 bg-white p-4"
        >
          <h3 className="mb-4 font-semibold text-slate-900">
            Create New Vendor
          </h3>

          <Message>{createError}</Message>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Company Name" required>
              <input
                className={inputClass}
                value={newVendor.company_name}
                onChange={(event) =>
                  updateNewVendor(
                    "company_name",
                    event.target.value
                  )
                }
                maxLength={180}
                required
              />
            </Field>

            <Field label="Vendor Code">
              <input
                className={inputClass}
                value={newVendor.vendor_code}
                onChange={(event) =>
                  updateNewVendor(
                    "vendor_code",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Contact Person">
              <input
                className={inputClass}
                value={newVendor.contact_person}
                onChange={(event) =>
                  updateNewVendor(
                    "contact_person",
                    event.target.value
                  )
                }
              />
            </Field>

            <Field label="Phone">
              <input
                type="tel"
                className={inputClass}
                value={newVendor.phone}
                onChange={(event) =>
                  updateNewVendor("phone", event.target.value)
                }
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                className={inputClass}
                value={newVendor.email}
                onChange={(event) =>
                  updateNewVendor("email", event.target.value)
                }
              />
            </Field>

            <Field label="City">
              <input
                className={inputClass}
                value={newVendor.city}
                onChange={(event) =>
                  updateNewVendor("city", event.target.value)
                }
              />
            </Field>

            <Field label="Country">
              <input
                className={inputClass}
                value={newVendor.country}
                onChange={(event) =>
                  updateNewVendor("country", event.target.value)
                }
              />
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={secondaryButton}
              disabled={creating}
              onClick={() => {
                setShowCreateForm(false);
                setCreateError("");
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={primaryButton}
              disabled={creating}
            >
              {creating ? "Creating..." : "Create Vendor"}
            </button>
          </div>
        </form>
      )}

      {/* Existing vendor search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 font-semibold text-slate-900">
          Search Existing Vendor
        </h3>

        <div className="relative" ref={searchRef}>
          <div className="relative">
            <input
              type="text"
              className={`${inputClass} pr-10`}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSelectedVendor(null);
                setShowDropdown(true);
                setCreateSuccess("");
              }}
              onFocus={() => setShowDropdown(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setShowDropdown(false);
                }
              }}
              placeholder="Type vendor name, code, phone or email..."
              autoComplete="off"
            />

            {search && (
              <button
                type="button"
                onClick={clearSelection}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {showDropdown && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
              {loadingVendors ? (
                <p className="p-4 text-sm text-slate-500">
                  Searching vendors...
                </p>
              ) : searchError ? (
                <p className="p-4 text-sm text-rose-600">
                  {searchError}
                </p>
              ) : vendors.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">
                  No matching vendors found.
                </p>
              ) : (
                vendors.map((vendor) => {
                  const vendorId = getVendorId(vendor);

                  return (
                    <button
                      type="button"
                      key={vendorId}
                      onClick={() => selectVendor(vendor)}
                      className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-3 text-left last:border-0 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {vendor.company_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {[
                            vendor.vendor_code,
                            vendor.phone,
                            vendor.email,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "No contact details"}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
                        Select
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <p className="mt-2 text-xs text-slate-500">
          Start typing to find an existing vendor.
        </p>
      </div>

      {/* Selected vendor details */}
      {selectedVendor && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                {selectedVendor.company_name}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Vendor Information
              </p>
            </div>

            <button
              type="button"
              className={secondaryButton}
              onClick={clearSelection}
            >
              Clear Selection
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">
                Vendor Code
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {selectedVendor.vendor_code || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Contact Person
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {selectedVendor.contact_person || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Phone
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {selectedVendor.phone || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Email
              </p>
              <p className="mt-1 break-all text-sm font-medium text-slate-900">
                {selectedVendor.email || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                City
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {selectedVendor.city || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Country
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {selectedVendor.country || "—"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
