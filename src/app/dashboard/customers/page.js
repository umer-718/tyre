
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // -------------------------------------------------------
  // SALES PERMISSIONS
  // -------------------------------------------------------

  const hasPermission = (action) =>
    permissions.some(
      (permission) =>
        permission.module_key === "sales" &&
        permission.action === action
    );

  const canView = hasPermission("view");
  const canCreate = hasPermission("create");
  const canUpdate = hasPermission("update");

  // -------------------------------------------------------
  // LOAD CURRENT USER PERMISSIONS
  // -------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        setPermissionsLoading(true);

        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load permissions."
          );
        }

        const permissionList = Array.isArray(data)
          ? data
          : data.permissions || [];

        if (!cancelled) {
          setPermissions(permissionList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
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
  }, []);

  // -------------------------------------------------------
  // LOAD CUSTOMERS
  // -------------------------------------------------------

    // -------------------------------------------------------
  // LOAD CUSTOMERS
  // -------------------------------------------------------

  const loadCustomers = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/customers?search=${encodeURIComponent(search)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to load customers."
        );
      }

      setCustomers(data.customers || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (permissionsLoading || !canView) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/customers?search=${encodeURIComponent(search)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load customers."
          );
        }

        if (!cancelled) {
          setCustomers(data.customers || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, permissionsLoading, canView]);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!permissionsLoading && !canView) {
      setLoading(false);
      setCustomers([]);
      return;
    }

    const timer = setTimeout(loadCustomers, 250);

    return () => clearTimeout(timer);
  }, [loadCustomers, permissionsLoading, canView]);

  // -------------------------------------------------------
  // OPEN ADD CUSTOMER
  // -------------------------------------------------------

  function openAdd() {
    if (!canCreate) {
      setError("You do not have Sales create permission.");
      return;
    }

    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // -------------------------------------------------------
  // OPEN EDIT CUSTOMER
  // -------------------------------------------------------

  function openEdit(customer) {
    if (!canUpdate) {
      setError("You do not have Sales update permission.");
      return;
    }

    setEditingId(customer.id);

    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      city: customer.city || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // -------------------------------------------------------
  // FORM FIELD HANDLER
  // -------------------------------------------------------

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // -------------------------------------------------------
  // SAVE CUSTOMER
  // -------------------------------------------------------

  async function saveCustomer(event) {
    event.preventDefault();

    if (editingId && !canUpdate) {
      setError("You do not have Sales update permission.");
      return;
    }

    if (!editingId && !canCreate) {
      setError("You do not have Sales create permission.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        editingId
          ? `/api/customers/${editingId}`
          : "/api/customers",
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to save customer."
        );
      }

      setSuccess(data.message || "Customer saved successfully.");
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadCustomers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------------------------------------
  // ACTIVATE / DEACTIVATE CUSTOMER
  // -------------------------------------------------------

  async function toggleStatus(customer) {
    if (!canUpdate) {
      setError("You do not have Sales update permission.");
      return;
    }

    const nextStatus = !Boolean(customer.is_active);

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `/api/customers/${customer.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to update customer status."
        );
      }

      setSuccess(data.message || "Customer status updated.");

      await loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  }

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
            You need Sales view permission to access Customers.
          </p>

          <Link
  href="/dashboard/sales"
  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
>
  Back to Sales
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
          <Link
  href="/dashboard/sales"
  className="mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
>
  Back to Sales
</Link>

          {canCreate && (
            <button
              type="button"
              onClick={openAdd}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Add Customer
            </button>
          )}
        </div>

        {/* CUSTOMERS SECTION */}

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold">
            Customers
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Create and manage your customer records.
          </p>

          <div className="mt-5">
            <input
              className={inputClass}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer name, phone, email, city or ID..."
            />
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          {/* CUSTOMERS TABLE */}

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-3">ID</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Phone</th>
                  <th className="px-3 py-3">Email</th>
                  <th className="px-3 py-3">City</th>
                  <th className="px-3 py-3">Status</th>

                  {canUpdate && (
                    <th className="px-3 py-3">Actions</th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={canUpdate ? 7 : 6}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      Loading customers...
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canUpdate ? 7 : 6}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-3 py-3">
                        {customer.id}
                      </td>

                      <td className="px-3 py-3 font-semibold">
                        {customer.name}
                      </td>

                      <td className="px-3 py-3">
                        {customer.phone || "—"}
                      </td>

                      <td className="px-3 py-3">
                        {customer.email || "—"}
                      </td>

                      <td className="px-3 py-3">
                        {customer.city || "—"}
                      </td>

                      <td className="px-3 py-3">
                        <span
                          className={
                            customer.is_active
                              ? "rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700"
                              : "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                          }
                        >
                          {customer.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {canUpdate && (
                        <td className="px-3 py-3">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(customer)}
                              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleStatus(customer)}
                              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100"
                            >
                              {customer.is_active
                                ? "Deactivate"
                                : "Activate"}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ADD / EDIT CUSTOMER MODAL */}

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form
              onSubmit={saveCustomer}
              className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">
                  {editingId ? "Edit Customer" : "Add Customer"}
                </h2>

                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                >
                  Close
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium sm:col-span-2">
                  Customer Name *

                  <input
                    required
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    className={`${inputClass} mt-1`}
                    placeholder="Enter customer name"
                  />
                </label>

                <label className="text-sm font-medium">
                  Phone

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={updateField}
                    className={`${inputClass} mt-1`}
                    placeholder="Phone number"
                  />
                </label>

                <label className="text-sm font-medium">
                  Email

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={updateField}
                    className={`${inputClass} mt-1`}
                    placeholder="Email address"
                  />
                </label>

                <label className="text-sm font-medium">
                  City

                  <input
                    name="city"
                    value={form.city}
                    onChange={updateField}
                    className={`${inputClass} mt-1`}
                    placeholder="City"
                  />
                </label>

                <label className="text-sm font-medium">
                  Address

                  <input
                    name="address"
                    value={form.address}
                    onChange={updateField}
                    className={`${inputClass} mt-1`}
                    placeholder="Address"
                  />
                </label>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Customer"
                      : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
