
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

export default function VendorsPage() {
  const [vendors, setVendors] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // PURCHASES PERMISSIONS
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
  const canUpdate = can("update");
  const canDelete = can("delete");

  // API REQUEST HELPER
  const request = async (url, options = {}) => {
    const response = await fetch(url, {
      cache: "no-store",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  };

  // LOAD CURRENT USER PERMISSIONS
  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      try {
        const data = await request("/api/permissions/current");

        if (active) {
          setPermissions(data.permissions || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setPermissionsLoaded(true);
        }
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  // LOAD VENDORS
  const loadVendors = useCallback(async () => {
    if (!canView) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        status,
      });

      const data = await request(`/api/vendors?${params}`);

      setVendors(data.vendors || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [canView, search, status]);

  useEffect(() => {
    if (!permissionsLoaded) return;

    if (canView) {
      loadVendors();
    } else {
      setLoading(false);
      setVendors([]);
    }
  }, [permissionsLoaded, canView, loadVendors]);

  // FORM FIELD UPDATE
  function update(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // CREATE VENDOR
  function startCreate() {
    if (!canCreate) {
      setError("You do not have permission to create vendors.");
      return;
    }

    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
    setMessage("");
  }

  // EDIT VENDOR
  function startEdit(vendor) {
    if (!canUpdate) {
      setError("You do not have permission to update vendors.");
      return;
    }

    setEditingId(vendor.id);

    setForm({
      vendorCode: vendor.vendor_code || "",
      companyName: vendor.company_name || "",
      contactPerson: vendor.contact_person || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      website: vendor.website || "",
      taxNumber: vendor.tax_number || "",
      address: vendor.address || "",
      city: vendor.city || "",
      country: vendor.country || "",
      notes: vendor.notes || "",
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  // SAVE VENDOR
  async function save(event) {
    event.preventDefault();

    if (editingId && !canUpdate) {
      setError("You do not have permission to update vendors.");
      return;
    }

    if (!editingId && !canCreate) {
      setError("You do not have permission to create vendors.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const data = {
        vendorCode: form.vendorCode.trim() || null,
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

      await request(
        editingId
          ? `/api/vendors/${editingId}`
          : "/api/vendors",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(data),
        }
      );

      setMessage(
        editingId ? "Vendor updated successfully." : "Vendor created successfully."
      );

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadVendors();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ACTIVATE / DEACTIVATE VENDOR
  async function toggleActive(vendor) {
    if (!canUpdate) {
      setError("You do not have permission to update vendors.");
      return;
    }

    const nextActive = !Boolean(vendor.is_active);
    const action = nextActive ? "reactivate" : "deactivate";

    if (
      !window.confirm(
        `${action[0].toUpperCase() + action.slice(1)} ${vendor.company_name}?`
      )
    ) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await request(`/api/vendors/${vendor.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: nextActive,
        }),
      });

      setMessage(
        nextActive
          ? "Vendor reactivated successfully."
          : "Vendor deactivated successfully."
      );

      await loadVendors();
    } catch (err) {
      setError(err.message);
    }
  }

  // PERMISSION LOADING
  if (!permissionsLoaded || loading) {
    return (
      <main className="mx-auto max-w-7xl p-4 md:p-8">
        <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">
          Loading vendor directory...
        </div>
      </main>
    );
  }

  // VIEW PERMISSION
  if (!canView) {
    return (
      <main className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          You do not have permission to view the vendor directory.
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/inventory"
            className="text-sm text-neutral-500 hover:underline"
          >
            Inventory
          </Link>

          <h1 className="mt-2 text-2xl font-bold text-neutral-900">
            Vendor directory
          </h1>

          <p className="mt-1 text-sm text-neutral-500">
            Manage supplier records and their availability across inventory products.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700"
          >
            Add vendor
          </button>
        )}
      </div>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {/* CREATE / EDIT FORM */}
      {showForm && (editingId ? canUpdate : canCreate) && (
        <form
          onSubmit={save}
          className="rounded-xl border border-neutral-200 bg-white p-5"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              {editingId ? "Edit vendor" : "New vendor"}
            </h2>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm text-neutral-500 hover:text-neutral-900"
            >
              Close
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["companyName", "Company name", true],
              ["vendorCode", "Vendor code"],
              ["contactPerson", "Contact person"],
              ["phone", "Phone"],
              ["email", "Email"],
              ["website", "Website"],
              ["taxNumber", "Tax number"],
              ["city", "City"],
              ["country", "Country"],
            ].map(([field, label, required]) => (
              <label key={field} className="space-y-1 text-sm">
                <span className="font-medium text-neutral-700">
                  {label}
                </span>

                <input
                  required={Boolean(required)}
                  type={field === "email" ? "email" : "text"}
                  value={form[field]}
                  onChange={(e) => update(field, e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2"
                />
              </label>
            ))}

            <label className="space-y-1 text-sm sm:col-span-2 lg:col-span-3">
              <span className="font-medium text-neutral-700">
                Address
              </span>

              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm sm:col-span-2 lg:col-span-3">
              <span className="font-medium text-neutral-700">
                Notes
              </span>

              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2"
              />
            </label>
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save changes"
                  : "Create vendor"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-neutral-300 px-5 py-2.5 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-wrap gap-3 rounded-xl border border-neutral-200 bg-white p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, code, contact, email..."
          className="min-w-[220px] flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        />

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        >
          <option value="all">All vendors</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* VENDOR TABLE */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-neutral-500">
            Loading vendors...
          </p>
        ) : !vendors.length ? (
          <p className="p-6 text-sm text-neutral-500">
            No vendors found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-neutral-200 text-sm">
              <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-100">
                {vendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-neutral-900">
                        {vendor.company_name}
                      </p>

                      <p className="text-xs text-neutral-500">
                        {vendor.vendor_code || "No vendor code"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p>{vendor.contact_person || "—"}</p>

                      <p className="text-xs text-neutral-500">
                        {vendor.phone || vendor.email || ""}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      {[vendor.city, vendor.country]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>

                    <td className="px-4 py-3 tabular-nums">
                      {vendor.product_count ?? 0}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          vendor.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {vendor.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {canUpdate && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(vendor)}
                            className="mr-3 font-medium text-blue-700 hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleActive(vendor)}
                            className="font-medium text-red-700 hover:underline"
                          >
                            {vendor.is_active
                              ? "Deactivate"
                              : "Reactivate"}
                          </button>
                        </>
                      )}

                      {canDelete && (
                        <span className="ml-2 text-xs text-neutral-400">
                          Delete permission enabled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
