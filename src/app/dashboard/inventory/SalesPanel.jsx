
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100";

const labelClass =
  "mb-1.5 block text-sm font-semibold text-slate-700";

function SearchableCustomerDropdown({ customers, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    function handleOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener("pointerdown", handleOutside);
    return () =>
      document.removeEventListener("pointerdown", handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone,
        customer.email,
      ]
        .filter(Boolean)
        .some((item) => String(item).toLowerCase().includes(search))
    );
  }, [customers, query]);

  const selected = customers.find(
    (customer) => String(customer.id) === String(value)
  );

  return (
    <div ref={ref} className="relative">
      <input
        className={inputClass}
        value={open ? query : selected?.name || ""}
        placeholder="Search customer by name, phone or email..."
        onFocus={() => {
          setOpen(true);
          setQuery("");
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            setQuery("");
          }

          if (event.key === "Enter" && filtered.length === 1) {
            event.preventDefault();
            onChange(String(filtered[0].id));
            setOpen(false);
            setQuery("");
          }
        }}
      />

      {open && (
        <div className="absolute z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-xl">
          {filtered.length > 0 ? (
            filtered.map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => {
                  onChange(String(customer.id));
                  setOpen(false);
                  setQuery("");
                }}
                className="block w-full rounded-md px-3 py-3 text-left hover:bg-slate-50"
              >
                <span className="block text-sm font-semibold text-slate-800">
                  {customer.name}
                </span>

                <span className="mt-1 block text-xs text-slate-500">
                  {customer.phone || "No phone"}
                  {customer.email ? ` · ${customer.email}` : ""}
                </span>
              </button>
            ))
          ) : (
            <p className="p-4 text-center text-sm text-slate-500">
              No customers found.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function SalesPanel() {
  const [customers, setCustomers] = useState([]);
  const [selectedId, setSelectedId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(selectedId)
  );

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/customers", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load customers."
        );
      }

      setCustomers(
        Array.isArray(result.customers) ? result.customers : []
      );
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function openCreateModal() {
    setForm({
      name: "",
      phone: "",
      email: "",
    });
    setError("");
    setSuccess("");
    setShowModal(true);
  }

  async function createCustomer(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim();

    if (!name) {
      setError("Customer name is required.");
      return;
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setError("Enter a valid email address.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          phone,
          email,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to create customer."
        );
      }

      const createdCustomer = result.customer;

      if (!createdCustomer?.id) {
        throw new Error(
          "Customer was created, but the API did not return its ID."
        );
      }

      await loadCustomers();

      setSelectedId(String(createdCustomer.id));
      setShowModal(false);
      setSuccess("Customer created successfully.");

      setForm({
        name: "",
        phone: "",
        email: "",
      });
    } catch (err) {
      setError(err.message || "Unable to create customer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Customers
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and select an existing customer or create a new one.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            + New Customer
          </button>
        </div>

        {error && !showModal && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-3 font-semibold"
            >
              Close
            </button>
          </div>
        )}

        {success && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <div className="mt-6">
          <label className={labelClass}>
            Search Customers
          </label>

          {loading ? (
            <p className="py-3 text-sm text-slate-500">
              Loading customers...
            </p>
          ) : (
            <SearchableCustomerDropdown
              customers={customers}
              value={selectedId}
              onChange={setSelectedId}
            />
          )}
        </div>

        {selectedCustomer && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="font-bold text-slate-900">
              {selectedCustomer.name}
            </h3>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Phone
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {selectedCustomer.phone || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Email
                </p>
                <p className="mt-1 break-all text-sm text-slate-700">
                  {selectedCustomer.email || "Not provided"}
                </p>
              </div>
            </div>
          </div>
        )}

        {!loading && customers.length === 0 && (
          <p className="mt-4 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">
            No customers available. Create your first customer.
          </p>
        )}

        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-sm text-slate-500">
            Total customers:{" "}
            <strong className="text-slate-900">
              {customers.length}
            </strong>
          </p>
        </div>
      </section>

      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowModal(false);
            }
          }}
        >
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Create New Customer
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the customer's basic information.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowModal(false)}
                className="rounded-lg border px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={createCustomer} className="space-y-4 p-5">
              <label className="block">
                <span className={labelClass}>
                  Customer Name *
                </span>
                <input
                  autoFocus
                  required
                  maxLength={200}
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  placeholder="Enter customer name"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>
                  Phone Number
                </span>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={updateField}
                  placeholder="Enter phone number"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>
                  Email Address
                </span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  placeholder="Enter email address"
                  className={inputClass}
                />
              </label>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !form.name.trim()}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
