
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const emptyForm = {
  vendorCode: "",
  companyName: "",
  contactPerson: "",
  phone: "",
  email: "",
  website: "",
  taxNumber: "",
  address: "",
  city: "",
  country: "",
  notes: "",
};

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-neutral-700 focus:ring-2 focus:ring-neutral-100";

const labelClass = "mb-1.5 block text-sm font-medium text-neutral-700";

const buttonPrimary =
  "rounded-lg bg-neutral-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "rounded-lg border border-neutral-300 px-6 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50";

export default function AddVendorPage() {
  const [permissions, setPermissions] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [vendorSearch, setVendorSearch] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // -------------------------------------------------------
  // PURCHASE PERMISSIONS
  // -------------------------------------------------------

  const can = useCallback(
    (action) =>
      permissions.some(
        (permission) =>
          permission.module_key === "purchases" &&
          permission.action === action
      ),
    [permissions]
  );

  const canView = can("view");
  const canCreate = can("create");

  // -------------------------------------------------------
  // API REQUEST HELPER
  // -------------------------------------------------------

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      cache: "no-store",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("Invalid server response.");
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }, []);

  // -------------------------------------------------------
  // LOAD CURRENT USER PERMISSIONS
  // -------------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      try {
        const data = await request("/api/permissions/current");

        if (!active) return;

        setPermissions(data.permissions || []);
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, [request]);

  // -------------------------------------------------------
  // SEARCH EXISTING VENDORS
  // Requires purchases.view
  // -------------------------------------------------------

  const searchVendors = useCallback(async () => {
    if (!canView) return;

    setSearching(true);

    try {
      const params = new URLSearchParams({
        search: vendorSearch.trim(),
        status: "active",
      });

      const data = await request(`/api/vendors?${params}`);

      setVendors(data.vendors || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }, [canView, vendorSearch, request]);

  useEffect(() => {
    if (!canView) return;

    const timer = setTimeout(() => {
      searchVendors();
    }, 250);

    return () => clearTimeout(timer);
  }, [canView, searchVendors]);

  // -------------------------------------------------------
  // FORM HELPERS
  // -------------------------------------------------------

  function update(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function selectVendor(vendor) {
    setSelectedVendor(vendor);
    setVendorSearch(vendor.company_name);
    setShowDropdown(false);
    setError("");
    setMessage("");
  }

  function clearSelectedVendor() {
    setSelectedVendor(null);
    setVendorSearch("");
    setVendors([]);
  }

  function resetForm() {
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  // -------------------------------------------------------
  // CREATE VENDOR
  // Requires purchases.create
  // -------------------------------------------------------

  async function saveVendor(event) {
    event.preventDefault();

    if (!canCreate) {
      setError("You do not have permission to create vendors.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        vendorCode: form.vendorCode.trim(),
        companyName: form.companyName.trim(),
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        website: form.website.trim(),
        taxNumber: form.taxNumber.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        notes: form.notes.trim(),
      };

      const data = await request("/api/vendors", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!data.vendor) {
        throw new Error("Vendor was saved, but no vendor details were returned.");
      }

      setMessage(
        `Vendor "${data.vendor.company_name}" saved successfully.`
      );

      setSelectedVendor(data.vendor);
      setVendorSearch(data.vendor.company_name);
      setForm(emptyForm);

      // Refresh existing vendors.
      if (canView) {
        const params = new URLSearchParams({
          search: "",
          status: "active",
        });

        const refreshed = await request(`/api/vendors?${params}`);

        setVendors(refreshed.vendors || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------------------------------------
  // LOADING
  // -------------------------------------------------------

  if (loading) {
    return (
      <main className="p-6 text-sm text-neutral-500">
        Loading vendor page...
      </main>
    );
  }

  // -------------------------------------------------------
  // ACCESS DENIED
  // Requires purchases.view
  // -------------------------------------------------------

  if (!canView) {
    return (
      <main className="mx-auto max-w-6xl p-4 md:p-8">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <h1 className="text-lg font-bold text-red-800">
            Access Denied
          </h1>

          <p className="mt-2 text-sm text-red-700">
            You do not have permission to view vendors.
            Please contact your administrator to request Purchases View permission.
          </p>

          <Link
            href="/dashboard"
            className="mt-4 inline-flex rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  // -------------------------------------------------------
  // MAIN PAGE
  // -------------------------------------------------------

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-neutral-500">
            <Link href="/dashboard/vendors" className="hover:underline">
              Vendors
            </Link>

            <span>/</span>
            <span>Add vendor</span>
          </div>

          <h1 className="text-2xl font-bold text-neutral-900">
            Add vendor
          </h1>

          <p className="mt-1 text-sm text-neutral-500">
            Search an existing vendor or manually register a new vendor.
          </p>
        </div>

        <Link
          href="/dashboard/vendors"
          className={buttonSecondary}
        >
          Vendor Directory
        </Link>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            className="shrink-0 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {message && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          <p>{message}</p>

          <button
            type="button"
            onClick={() => setMessage("")}
            className="shrink-0 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ---------------------------------------------------
          EXISTING VENDOR SEARCH
          Requires purchases.view
      --------------------------------------------------- */}

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-neutral-900">
          Select Existing Vendor
        </h2>

        <p className="mt-1 text-sm text-neutral-500">
          Search by company name, vendor code, contact person, phone or email.
        </p>

        <div className="relative mt-4">
          <input
            type="search"
            value={vendorSearch}
            onChange={(e) => {
              setVendorSearch(e.target.value);
              setSelectedVendor(null);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            onBlur={() => {
              setTimeout(() => setShowDropdown(false), 150);
            }}
            placeholder="Search existing vendors..."
            className={inputClass}
          />

          {showDropdown && (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-neutral-200 bg-white shadow-lg">
              {searching ? (
                <p className="p-3 text-sm text-neutral-500">
                  Searching vendors...
                </p>
              ) : vendors.length ? (
                vendors.map((vendor) => (
                  <button
                    type="button"
                    key={vendor.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectVendor(vendor)}
                    className="block w-full border-b border-neutral-100 px-4 py-3 text-left last:border-0 hover:bg-neutral-50"
                  >
                    <span className="block text-sm font-semibold text-neutral-900">
                      {vendor.company_name}
                    </span>

                    <span className="mt-1 block text-xs text-neutral-500">
                      {[
                        vendor.vendor_code,
                        vendor.contact_person,
                        vendor.phone,
                        vendor.email,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "No additional details"}
                    </span>
                  </button>
                ))
              ) : (
                <p className="p-3 text-sm text-neutral-500">
                  No existing vendors found.
                </p>
              )}
            </div>
          )}
        </div>

        {/* SELECTED VENDOR DETAILS */}

        {selectedVendor && (
          <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Selected Existing Vendor
                </p>

                <h3 className="mt-1 font-semibold text-neutral-900">
                  {selectedVendor.company_name}
                </h3>
              </div>

              <button
                type="button"
                onClick={clearSelectedVendor}
                className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
              >
                Clear Selection
              </button>
            </div>

            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <span className="text-neutral-500">Vendor Code</span>
                <p className="font-medium">
                  {selectedVendor.vendor_code || "—"}
                </p>
              </div>

              <div>
                <span className="text-neutral-500">Contact Person</span>
                <p className="font-medium">
                  {selectedVendor.contact_person || "—"}
                </p>
              </div>

              <div>
                <span className="text-neutral-500">Phone</span>
                <p className="font-medium">
                  {selectedVendor.phone || "—"}
                </p>
              </div>

              <div>
                <span className="text-neutral-500">Email</span>
                <p className="font-medium">
                  {selectedVendor.email || "—"}
                </p>
              </div>

              <div>
                <span className="text-neutral-500">City</span>
                <p className="font-medium">
                  {selectedVendor.city || "—"}
                </p>
              </div>

              <div>
                <span className="text-neutral-500">Country</span>
                <p className="font-medium">
                  {selectedVendor.country || "—"}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ---------------------------------------------------
          MANUAL VENDOR CREATION
          Requires purchases.create
      --------------------------------------------------- */}

      {canCreate && (
        <section className="rounded-xl border border-neutral-200 bg-white p-5">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-neutral-900">
              Register New Vendor Manually
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Enter the vendor information below and save it to the database.
            </p>
          </div>

          <form onSubmit={saveVendor}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["companyName", "Company Name", true],
                ["vendorCode", "Vendor Code", false],
                ["contactPerson", "Contact Person", false],
                ["phone", "Phone Number", false],
                ["email", "Email Address", false],
                ["website", "Website", false],
                ["taxNumber", "Tax Number", false],
                ["city", "City", false],
                ["country", "Country", false],
              ].map(([field, label, required]) => (
                <label key={field}>
                  <span className={labelClass}>
                    {label}
                    {required && (
                      <span className="text-red-600"> *</span>
                    )}
                  </span>

                  <input
                    required={required}
                    type={field === "email" ? "email" : "text"}
                    value={form[field]}
                    onChange={(e) => update(field, e.target.value)}
                    className={inputClass}
                    placeholder={`Enter ${label.toLowerCase()}`}
                  />
                </label>
              ))}

              <label className="sm:col-span-2 lg:col-span-3">
                <span className={labelClass}>Address</span>

                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => update("address", e.target.value)}
                  className={inputClass}
                  placeholder="Enter complete address"
                />
              </label>

              <label className="sm:col-span-2 lg:col-span-3">
                <span className={labelClass}>Notes</span>

                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  className={inputClass}
                  placeholder="Additional vendor information"
                />
              </label>
            </div>

            {/* FORM ACTIONS */}

            <div className="mt-6 flex flex-wrap gap-3 border-t border-neutral-100 pt-5">
              <button
                type="submit"
                disabled={saving}
                className={buttonPrimary}
              >
                {saving ? "Saving Vendor..." : "Save Vendor"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className={buttonSecondary}
              >
                Clear Form
              </button>
            </div>
          </form>
        </section>
      )}

    </main>
  );
}
