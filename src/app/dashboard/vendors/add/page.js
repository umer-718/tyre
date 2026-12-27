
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
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-slate-700 focus:ring-2 focus:ring-slate-200";

const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700";

const primaryButton =
  "inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function isActive(vendor) {
  return (
    vendor?.is_active === true ||
    vendor?.is_active === 1 ||
    vendor?.is_active === "1"
  );
}

function getVendorName(vendor) {
  return vendor?.company_name || vendor?.companyName || "Unnamed Vendor";
}

function getVendorList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.vendors)) return data.vendors;
  if (Array.isArray(data?.data?.vendors)) return data.data.vendors;
  return [];
}

function getVendorFromResponse(data) {
  return data?.vendor || data?.data?.vendor || data?.data || null;
}

export default function AddVendorPage() {
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);

  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // -------------------------------------------------------
  // PURCHASE PERMISSIONS
  // -------------------------------------------------------

  const hasPermission = useCallback(
    (action) =>
      permissions.some(
        (permission) =>
          permission.module_key === "purchases" &&
          permission.action === action
      ),
    [permissions]
  );

  const canView = hasPermission("view");
  const canCreate = hasPermission("create");
  const canUpdate = hasPermission("update");

  // -------------------------------------------------------
  // API REQUEST HELPER
  // -------------------------------------------------------

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      cache: "no-store",
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });

    let data = {};

    try {
      data = await response.json();
    } catch {
      if (response.ok) {
        throw new Error("The server returned an invalid response.");
      }
    }

    if (!response.ok || data?.success === false) {
      throw new Error(
        data?.error ||
          data?.message ||
          "The request could not be completed."
      );
    }

    return data;
  }, []);

  // -------------------------------------------------------
  // LOAD CURRENT USER PERMISSIONS
  // -------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const data = await request("/api/permissions/current");

        if (!cancelled) {
          setPermissions(
            Array.isArray(data)
              ? data
              : data.permissions || data.data?.permissions || []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setPermissions([]);
        }
      } finally {
        if (!cancelled) {
          setPermissionsLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      cancelled = true;
    };
  }, [request]);

  // -------------------------------------------------------
  // LOAD VENDORS
  // -------------------------------------------------------

  const loadVendors = useCallback(async () => {
    if (!canView) {
      setVendors([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const params = new URLSearchParams({
        search: search.trim(),
        status: statusFilter,
      });

      const data = await request(`/api/vendors?${params.toString()}`);

      setVendors(getVendorList(data));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, search, statusFilter, request]);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!canView) {
      setVendors([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      loadVendors();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadVendors, permissionsLoading, canView]);

  // -------------------------------------------------------
  // FORM HELPERS
  // -------------------------------------------------------

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function openAdd() {
    if (!canCreate) {
      setError("You do not have Purchases create permission.");
      return;
    }

    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEdit(vendor) {
    if (!canUpdate) {
      setError("You do not have Purchases update permission.");
      return;
    }

    setEditingId(vendor.id);

    setForm({
      vendorCode: vendor.vendor_code || vendor.vendorCode || "",
      companyName: vendor.company_name || vendor.companyName || "",
      contactPerson: vendor.contact_person || vendor.contactPerson || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      website: vendor.website || "",
      taxNumber: vendor.tax_number || vendor.taxNumber || "",
      address: vendor.address || "",
      city: vendor.city || "",
      country: vendor.country || "",
      notes: vendor.notes || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function clearForm() {
    setForm(emptyForm);
    setError("");
    setSuccess("");
  }

  // -------------------------------------------------------
  // SAVE VENDOR
  // CREATE: purchases.create
  // UPDATE: purchases.update
  // -------------------------------------------------------

  async function saveVendor(event) {
    event.preventDefault();

    if (editingId && !canUpdate) {
      setError("You do not have Purchases update permission.");
      return;
    }

    if (!editingId && !canCreate) {
      setError("You do not have Purchases create permission.");
      return;
    }

    const companyName = form.companyName.trim();

    if (!companyName) {
      setError("Company name is required.");
      return;
    }

    const email = form.email.trim();

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        vendorCode: form.vendorCode.trim(),
        companyName,
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email,
        website: form.website.trim(),
        taxNumber: form.taxNumber.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        notes: form.notes.trim(),
      };

      const data = await request(
        editingId
          ? `/api/vendors/${editingId}`
          : "/api/vendors",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      const savedVendor = getVendorFromResponse(data);

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      setSuccess(
        data.message ||
          (editingId
            ? `Vendor "${companyName}" updated successfully.`
            : `Vendor "${companyName}" created successfully.`)
      );

      // Refresh the table using the current search and status filter.
      await loadVendors();

      // If the newly saved vendor is not visible because of the
      // current filter/search, the success message still confirms it.
      if (savedVendor?.id) {
        setVendors((current) => {
          const exists = current.some(
            (vendor) => String(vendor.id) === String(savedVendor.id)
          );

          if (!exists) return current;

          return current.map((vendor) =>
            String(vendor.id) === String(savedVendor.id)
              ? { ...vendor, ...savedVendor }
              : vendor
          );
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------------------------------------
  // ACTIVATE / DEACTIVATE VENDOR
  // Requires purchases.update
  // -------------------------------------------------------

  async function toggleVendorStatus(vendor) {
    if (!canUpdate) {
      setError("You do not have Purchases update permission.");
      return;
    }

    const nextStatus = !isActive(vendor);
    const vendorName = getVendorName(vendor);

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} "${vendorName}"?`
    );

    if (!confirmed) return;

    setUpdatingStatusId(vendor.id);
    setError("");
    setSuccess("");

    try {
      const data = await request(`/api/vendors/${vendor.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          is_active: nextStatus,
        }),
      });

      setSuccess(
        data.message ||
          `Vendor "${vendorName}" ${
            nextStatus ? "activated" : "deactivated"
          } successfully.`
      );

      await loadVendors();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  }

  // -------------------------------------------------------
  // SUMMARY COUNTS
  // Counts are based on currently loaded results.
  // -------------------------------------------------------

  const activeCount = vendors.filter(isActive).length;
  const inactiveCount = vendors.length - activeCount;

  // -------------------------------------------------------
  // PERMISSION LOADING SCREEN
  // -------------------------------------------------------

  if (permissionsLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Checking permissions...
        </p>
      </main>
    );
  }

  // -------------------------------------------------------
  // VIEW PERMISSION RESTRICTION
  // -------------------------------------------------------

  if (!canView) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Access Restricted
          </h1>

          <p className="mt-3 text-sm text-slate-600">
            You need Purchases view permission to access vendor management.
          </p>

          <Link
            href="/dashboard"
            className={`${primaryButton} mt-6`}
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
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5">

        {/* PAGE HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/dashboard"
              className="text-sm font-medium text-slate-500 hover:text-slate-900"
            >
               Back to Dashboard
            </Link>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Vendor Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create, search, update, activate and deactivate your vendors.
            </p>
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={openAdd}
              className={primaryButton}
            >
              <span className="mr-2 text-base">+</span>
              Add Vendor
            </button>
          )}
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
              className="shrink-0 font-semibold hover:text-red-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUCCESS MESSAGE */}

        {success && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          >
            <p>{success}</p>

            <button
              type="button"
              onClick={() => setSuccess("")}
              className="shrink-0 font-semibold hover:text-green-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}

        {/* VENDOR LIST */}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          {/* SECTION HEADER */}

          <div className="border-b border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Vendors
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Search and manage your registered vendors.
                </p>
              </div>

              <button
                type="button"
                onClick={loadVendors}
                disabled={loading}
                className={secondaryButton}
              >
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {/* SEARCH AND FILTER */}

            <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_200px]">
              <div>
                <label
                  htmlFor="vendor-search"
                  className={labelClass}
                >
                  Search Vendors
                </label>

                <input
                  id="vendor-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className={inputClass}
                  placeholder="Search company, code, contact, phone or email..."
                />
              </div>

              <div>
                <label
                  htmlFor="vendor-status"
                  className={labelClass}
                >
                  Vendor Status
                </label>

                <select
                  id="vendor-status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="all">All Vendors</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>
            </div>
          </div>

          {/* TABLE */}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Vendor Code</th>
                  <th className="px-4 py-3">Contact Person</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>

                  {canUpdate && (
                    <th className="px-4 py-3 text-right">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {loading ? (
                  <tr>
                    <td
                      colSpan={canUpdate ? 9 : 8}
                      className="px-4 py-12 text-center text-slate-500"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
                        Loading vendors...
                      </div>
                    </td>
                  </tr>
                ) : vendors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canUpdate ? 9 : 8}
                      className="px-4 py-12 text-center"
                    >
                      <p className="font-semibold text-slate-700">
                        No vendors found
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Try changing your search or status filter.
                      </p>

                      {canCreate && (
                        <button
                          type="button"
                          onClick={openAdd}
                          className={`${primaryButton} mt-4`}
                        >
                          Add Your First Vendor
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  vendors.map((vendor) => {
                    const active = isActive(vendor);

                    return (
                      <tr
                        key={vendor.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {vendor.id}
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {getVendorName(vendor)}
                          </p>

                          {vendor.website && (
                            <p className="mt-1 max-w-[180px] truncate text-xs text-slate-500">
                              {vendor.website}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {vendor.vendor_code || "—"}
                        </td>

                        <td className="px-4 py-3">
                          {vendor.contact_person || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {vendor.phone || "—"}
                        </td>

                        <td className="px-4 py-3">
                          {vendor.email || "—"}
                        </td>

                        <td className="px-4 py-3">
                          <span>
                            {[vendor.city, vendor.country]
                              .filter(Boolean)
                              .join(", ") || "—"}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={
                              active
                                ? "inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700"
                                : "inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
                            }
                          >
                            {active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        {canUpdate && (
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEdit(vendor)}
                                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleVendorStatus(vendor)}
                                disabled={
                                  updatingStatusId === vendor.id
                                }
                                className={
                                  active
                                    ? "rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                                    : "rounded-md border border-green-200 bg-white px-3 py-1.5 text-xs font-semibold text-green-700 transition hover:bg-green-50 disabled:opacity-50"
                                }
                              >
                                {updatingStatusId === vendor.id
                                  ? "Updating..."
                                  : active
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs text-slate-500">
              {loading
                ? "Loading records..."
                : `Showing ${vendors.length} vendor${vendors.length === 1 ? "" : "s"}`}
            </p>

            <p className="text-xs text-slate-500">
              Vendor records are archived by deactivation, not deleted.
            </p>
          </div>
        </section>
      </div>

      {/* ---------------------------------------------------
          ADD / EDIT VENDOR MODAL
      --------------------------------------------------- */}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Vendor" : "Add New Vendor"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {editingId
                    ? "Update the vendor information below."
                    : "Enter the vendor information to create a new record."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            {/* MODAL FORM */}

            <form onSubmit={saveVendor}>
              <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">

                {/* COMPANY INFORMATION */}

                <section>
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                    Company Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>
                        Company Name
                        <span className="ml-1 text-red-600">*</span>
                      </span>

                      <input
                        required
                        autoFocus
                        name="companyName"
                        value={form.companyName}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter company name"
                        maxLength={200}
                      />
                    </label>

                    <label>
                      <span className={labelClass}>
                        Vendor Code
                      </span>

                      <input
                        name="vendorCode"
                        value={form.vendorCode}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter vendor code"
                        maxLength={100}
                      />
                    </label>

                    <label>
                      <span className={labelClass}>
                        Tax Number
                      </span>

                      <input
                        name="taxNumber"
                        value={form.taxNumber}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter tax number"
                        maxLength={100}
                      />
                    </label>

                    <label>
                      <span className={labelClass}>
                        Website
                      </span>

                      <input
                        type="text"
                        name="website"
                        value={form.website}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="https://example.com"
                        maxLength={255}
                      />
                    </label>
                  </div>
                </section>

                <div className="border-t border-slate-100" />

                {/* CONTACT INFORMATION */}

                <section>
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                    Contact Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>
                        Contact Person
                      </span>

                      <input
                        name="contactPerson"
                        value={form.contactPerson}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter contact person"
                        maxLength={150}
                      />
                    </label>

                    <label>
                      <span className={labelClass}>
                        Phone Number
                      </span>

                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter phone number"
                        maxLength={50}
                      />
                    </label>

                    <label className="sm:col-span-2">
                      <span className={labelClass}>
                        Email Address
                      </span>

                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter email address"
                        maxLength={150}
                      />
                    </label>
                  </div>
                </section>

                <div className="border-t border-slate-100" />

                {/* ADDRESS INFORMATION */}

                <section>
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                    Address Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>City</span>

                      <input
                        name="city"
                        value={form.city}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter city"
                        maxLength={100}
                      />
                    </label>

                    <label>
                      <span className={labelClass}>Country</span>

                      <input
                        name="country"
                        value={form.country}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter country"
                        maxLength={100}
                      />
                    </label>

                    <label className="sm:col-span-2">
                      <span className={labelClass}>Full Address</span>

                      <textarea
                        rows={2}
                        name="address"
                        value={form.address}
                        onChange={updateField}
                        className={inputClass}
                        placeholder="Enter complete address"
                        maxLength={1000}
                      />
                    </label>
                  </div>
                </section>

                <div className="border-t border-slate-100" />

                {/* NOTES */}

                <section>
                  <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">
                    Additional Information
                  </h3>

                  <label>
                    <span className={labelClass}>Notes</span>

                    <textarea
                      rows={3}
                      name="notes"
                      value={form.notes}
                      onChange={updateField}
                      className={inputClass}
                      placeholder="Enter any additional information about this vendor..."
                      maxLength={2000}
                    />
                  </label>
                </section>
              </div>

              {/* MODAL FOOTER */}

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={clearForm}
                  disabled={saving}
                  className={secondaryButton}
                >
                  Clear Form
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className={secondaryButton}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={primaryButton}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Vendor"
                      : "Save Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
