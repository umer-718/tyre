
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
};

const buttonClass =
  "rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButtonClass =
  "rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function normalizePhone(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function getCustomerField(row, aliases) {
  const keys = Object.keys(row || {});

  for (const alias of aliases) {
    const matchedKey = keys.find(
      (key) => normalizeHeader(key) === normalizeHeader(alias)
    );

    if (matchedKey !== undefined && row[matchedKey] !== undefined) {
      return String(row[matchedKey] ?? "").trim();
    }
  }

  return "";
}

function parseCustomerRow(row, index) {
  return {
    rowNumber: index + 2,
    name: getCustomerField(row, [
      "name",
      "customer name",
      "customer",
      "client name",
      "full name",
    ]),
    phone: getCustomerField(row, [
      "phone",
      "phone number",
      "mobile",
      "mobile number",
      "contact",
      "contact number",
    ]),
    email: getCustomerField(row, [
      "email",
      "email address",
      "customer email",
    ]),
    address: getCustomerField(row, [
      "address",
      "street address",
      "customer address",
    ]),
    city: getCustomerField(row, [
      "city",
      "town",
      "location",
    ]),
  };
}

function findDuplicate(customer, existingCustomers) {
  const phone = normalizePhone(customer.phone);
  const email = normalize(customer.email);

  if (!phone && !email) return null;

  return (
    existingCustomers.find((existing) => {
      const existingPhone = normalizePhone(existing.phone);
      const existingEmail = normalize(existing.email);

      return (
        (email && existingEmail && email === existingEmail) ||
        (phone && existingPhone && phone === existingPhone)
      );
    }) || null
  );
}

export default function CustomersPage() {
  const fileInputRef = useRef(null);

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

  // Import state
  const [showImport, setShowImport] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importFileName, setImportFileName] = useState("");
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({
    current: 0,
    total: 0,
  });
  const [duplicateMode, setDuplicateMode] = useState("skip");
  const [importResults, setImportResults] = useState(null);

  // -------------------------------------------------------
  // SALES PERMISSIONS
  // -------------------------------------------------------

  const hasPermission = useCallback(
    (action) =>
      permissions.some(
        (permission) =>
          permission.module_key === "sales" &&
          permission.action === action
      ),
    [permissions]
  );

  const canView = hasPermission("view");
  const canCreate = hasPermission("create");
  const canUpdate = hasPermission("update");

  // -------------------------------------------------------
  // LOAD PERMISSIONS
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
          throw new Error(data.error || "Unable to load permissions.");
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

  const loadCustomers = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/customers?search=${encodeURIComponent(search)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!canView) {
      setCustomers([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const timer = setTimeout(() => {
      loadCustomers();
    }, 250);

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
        editingId ? `/api/customers/${editingId}` : "/api/customers",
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
        throw new Error(data.error || "Unable to save customer.");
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

      const response = await fetch(`/api/customers/${customer.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_active: nextStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update customer status.");
      }

      setSuccess(data.message || "Customer status updated.");

      await loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  }

  // -------------------------------------------------------
  // IMPORT: OPEN / CLOSE
  // -------------------------------------------------------

  function openImport() {
    if (!canCreate) {
      setError("You do not have Sales create permission.");
      return;
    }

    setImportRows([]);
    setImportFileName("");
    setImportError("");
    setImportResults(null);
    setDuplicateMode("skip");
    setImportProgress({ current: 0, total: 0 });
    setShowImport(true);
  }

  function closeImport() {
    if (importing) return;

    setShowImport(false);
    setImportRows([]);
    setImportFileName("");
    setImportError("");
    setImportResults(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // -------------------------------------------------------
  // IMPORT: READ EXCEL / CSV FILE
  // -------------------------------------------------------

  async function handleImportFile(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setImportError("");
    setImportResults(null);
    setImportRows([]);
    setImportFileName(file.name);

    try {
      const extension = file.name.split(".").pop()?.toLowerCase();

      if (!["xlsx", "xls", "csv"].includes(extension)) {
        throw new Error("Please select an Excel (.xlsx, .xls) or CSV file.");
      }

      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: false,
      });

      const firstSheetName = workbook.SheetNames[0];

      if (!firstSheetName) {
        throw new Error("The selected file does not contain a worksheet.");
      }

      const worksheet = workbook.Sheets[firstSheetName];

      const rawRows = XLSX.utils.sheet_to_json(worksheet, {
        defval: "",
        raw: false,
      });

      if (!rawRows.length) {
        throw new Error("No customer records were found in the file.");
      }

      const parsedRows = rawRows.map((row, index) => {
        const customer = parseCustomerRow(row, index);

        const validationErrors = [];

        if (!customer.name) {
          validationErrors.push("Customer name is required.");
        }

        if (
          customer.email &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)
        ) {
          validationErrors.push("Invalid email address.");
        }

        const duplicate = findDuplicate(customer, customers);

        let action = "import";

        if (duplicate) {
          action = duplicateMode === "update" ? "update" : "skip";
        }

        return {
          ...customer,
          id: `${index}-${Date.now()}`,
          duplicate,
          action,
          validationErrors,
          status: validationErrors.length ? "Invalid" : duplicate ? "Duplicate" : "Ready",
        };
      });

      setImportRows(parsedRows);
    } catch (err) {
      setImportError(err.message || "Unable to read the selected file.");
    } finally {
      event.target.value = "";
    }
  }

  // -------------------------------------------------------
  // IMPORT: DUPLICATE HANDLING
  // -------------------------------------------------------

  function changeDuplicateMode(mode) {
    setDuplicateMode(mode);

    setImportRows((current) =>
      current.map((row) => {
        if (!row.duplicate || row.validationErrors.length) {
          return row;
        }

        return {
          ...row,
          action:
            mode === "ask"
              ? "skip"
              : mode === "update"
                ? "update"
                : "skip",
        };
      })
    );
  }

  function updateImportRowAction(rowId, action) {
    setImportRows((current) =>
      current.map((row) =>
        row.id === rowId ? { ...row, action } : row
      )
    );
  }

  // -------------------------------------------------------
  // IMPORT: PREVIEW COUNTS
  // -------------------------------------------------------

  const importCounts = useMemo(() => {
    const validRows = importRows.filter(
      (row) => row.validationErrors.length === 0
    );

    const invalid = importRows.filter(
      (row) => row.validationErrors.length > 0
    ).length;

    const duplicates = validRows.filter((row) => row.duplicate).length;

    const newCustomers = validRows.filter(
      (row) => !row.duplicate && row.action === "import"
    ).length;

    const updates = validRows.filter(
      (row) => row.duplicate && row.action === "update"
    ).length;

    const skipped = validRows.filter(
      (row) => row.action === "skip"
    ).length;

    return {
      total: importRows.length,
      invalid,
      duplicates,
      newCustomers,
      updates,
      skipped,
      ready: newCustomers + updates,
    };
  }, [importRows]);

  // -------------------------------------------------------
  // IMPORT: RUN IMPORT
  // -------------------------------------------------------

  async function runCustomerImport() {
    if (!canCreate) {
      setImportError("You do not have Sales create permission.");
      return;
    }

    const rowsToProcess = importRows.filter(
      (row) =>
        row.validationErrors.length === 0 &&
        row.action !== "skip"
    );

    if (!rowsToProcess.length) {
      setImportError("There are no valid customer records selected for import.");
      return;
    }

    const hasUpdates = rowsToProcess.some(
      (row) => row.action === "update"
    );

    if (hasUpdates && !canUpdate) {
      setImportError(
        "Some duplicate rows are set to Update, but you do not have Sales update permission. Change those rows to Skip or ask an administrator for permission."
      );
      return;
    }

    setImporting(true);
    setImportError("");
    setImportResults(null);
    setImportProgress({
      current: 0,
      total: rowsToProcess.length,
    });

    const results = {
      imported: 0,
      updated: 0,
      skipped: importCounts.skipped + importCounts.invalid,
      failed: 0,
      errors: [],
    };

    try {
      for (let index = 0; index < rowsToProcess.length; index += 1) {
        const row = rowsToProcess[index];

        try {
          const payload = {
            name: row.name,
            phone: row.phone,
            email: row.email,
            address: row.address,
            city: row.city,
          };

          let response;

          if (row.action === "update" && row.duplicate?.id) {
            response = await fetch(`/api/customers/${row.duplicate.id}`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(payload),
            });
          } else {
            response = await fetch("/api/customers", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(payload),
            });
          }

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Customer could not be imported.");
          }

          if (row.action === "update") {
            results.updated += 1;
          } else {
            results.imported += 1;
          }
        } catch (err) {
          results.failed += 1;
          results.errors.push({
            row: row.rowNumber,
            customer: row.name,
            reason: err.message || "Import failed.",
          });
        }

        setImportProgress({
          current: index + 1,
          total: rowsToProcess.length,
        });
      }

      setImportResults(results);

      setSuccess(
        `Customer import completed. ${results.imported} imported, ${results.updated} updated, ${results.failed} failed.`
      );

      await loadCustomers();
    } catch (err) {
      setImportError(err.message || "Customer import failed.");
    } finally {
      setImporting(false);
    }
  }

  // -------------------------------------------------------
  // EXPORT IMPORT ERROR REPORT
  // -------------------------------------------------------

  function downloadImportErrors() {
    if (!importResults?.errors?.length) return;

    const worksheet = XLSX.utils.json_to_sheet(
      importResults.errors.map((item) => ({
        "Excel Row": item.row,
        "Customer Name": item.customer,
        Error: item.reason,
      }))
    );

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Import Errors"
    );

    XLSX.writeFile(workbook, "customer-import-errors.xlsx");
  }

  // -------------------------------------------------------
  // DOWNLOAD SAMPLE TEMPLATE
  // -------------------------------------------------------

  function downloadCustomerTemplate() {
    const sampleRows = [
      {
        "Customer Name": "ABC Tyres",
        Phone: "03001234567",
        Email: "abc@example.com",
        Address: "Main Road",
        City: "Faisalabad",
      },
      {
        "Customer Name": "XYZ Traders",
        Phone: "03111234567",
        Email: "xyz@example.com",
        Address: "Market Road",
        City: "Lahore",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Customers"
    );

    XLSX.writeFile(workbook, "customer-import-template.xlsx");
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
            className="mt-5 inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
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
            className="inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Back to Sales
          </Link>

          <div className="flex flex-wrap gap-2">
            {canCreate && (
              <>
                <button
                  type="button"
                  onClick={openImport}
                  className={buttonClass}
                >
                  Import Customers
                </button>

                <button
                  type="button"
                  onClick={openAdd}
                  className={primaryButtonClass}
                >
                  Add Customer
                </button>
              </>
            )}
          </div>
        </div>

        {/* CUSTOMERS SECTION */}

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold">
            Customers
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Create, import and manage your customer records.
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
                              {customer.is_active ? "Deactivate" : "Activate"}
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
                  className={buttonClass}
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
                  className={buttonClass}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className={primaryButtonClass}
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

        {/* IMPORT CUSTOMERS MODAL */}

        {showImport && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 sm:p-5">
            <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">

              {/* IMPORT HEADER */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Import Customers
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Upload an Excel or CSV file to import customer records.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeImport}
                  disabled={importing}
                  className={buttonClass}
                >
                  Close
                </button>
              </div>

              {/* IMPORT BODY */}

              <div className="flex-1 space-y-5 overflow-y-auto p-5">

                {/* FILE UPLOAD */}

                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        Select customer file
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Supported formats: .xlsx, .xls and .csv
                      </p>
                    </div>

                    
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleImportFile}
                    disabled={importing}
                    className="mt-4 block w-full cursor-pointer text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-700"
                  />

                  {importFileName && (
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      Selected file: {importFileName}
                    </p>
                  )}
                </div>

                {/* IMPORT INSTRUCTIONS */}

                <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
                  <p className="font-semibold">
                    Supported customer columns
                  </p>

                  <p className="mt-1">
                    Customer Name, Phone, Email, Address and City.
                    Customer Name is required. Other fields are optional.
                  </p>

                  <p className="mt-2 text-xs text-blue-800">
                    The first worksheet is read. Column names can use common
                    alternatives such as Customer, Mobile Number or Email Address.
                  </p>
                </div>

                {/* DUPLICATE HANDLING */}

                {importRows.length > 0 && (
                  <div className="rounded-xl border border-slate-200 p-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Duplicate customer handling
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Duplicate matching checks phone number and email against
                      the customers currently loaded in the customer list.
                    </p>

                    <select
                      value={duplicateMode}
                      onChange={(event) =>
                        changeDuplicateMode(event.target.value)
                      }
                      disabled={importing}
                      className={`${inputClass} mt-3 max-w-sm`}
                    >
                      <option value="skip">
                        Skip duplicate customers
                      </option>

                      <option value="update">
                        Update existing customers
                      </option>

                      <option value="ask">
                        Choose action for each duplicate
                      </option>
                    </select>
                  </div>
                )}

                {/* IMPORT ERROR */}

                {importError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {importError}
                  </div>
                )}

                {/* PREVIEW SUMMARY */}

                {importRows.length > 0 && (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      <div className="rounded-lg border border-slate-200 p-3">
                        <p className="text-xs text-slate-500">Total rows</p>
                        <p className="mt-1 text-xl font-bold">
                          {importCounts.total}
                        </p>
                      </div>

                      <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                        <p className="text-xs text-green-700">New customers</p>
                        <p className="mt-1 text-xl font-bold text-green-800">
                          {importCounts.newCustomers}
                        </p>
                      </div>

                      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                        <p className="text-xs text-blue-700">Updates</p>
                        <p className="mt-1 text-xl font-bold text-blue-800">
                          {importCounts.updates}
                        </p>
                      </div>

                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs text-amber-700">Duplicates</p>
                        <p className="mt-1 text-xl font-bold text-amber-800">
                          {importCounts.duplicates}
                        </p>
                      </div>

                      <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                        <p className="text-xs text-red-700">Invalid rows</p>
                        <p className="mt-1 text-xl font-bold text-red-800">
                          {importCounts.invalid}
                        </p>
                      </div>
                    </div>

                    {/* PREVIEW TABLE */}

                    <div>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Customer Import Preview
                        </h3>

                        <p className="text-xs text-slate-500">
                          Review records before importing.
                        </p>
                      </div>

                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full min-w-[1050px] text-left text-sm">
                          <thead className="bg-slate-50 text-slate-600">
                            <tr>
                              <th className="px-3 py-3">Excel Row</th>
                              <th className="px-3 py-3">Customer</th>
                              <th className="px-3 py-3">Phone</th>
                              <th className="px-3 py-3">Email</th>
                              <th className="px-3 py-3">City</th>
                              <th className="px-3 py-3">Status</th>
                              <th className="px-3 py-3">Action</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {importRows.map((row) => (
                              <tr key={row.id}>
                                <td className="px-3 py-3">
                                  {row.rowNumber}
                                </td>

                                <td className="px-3 py-3 font-medium">
                                  {row.name || "—"}
                                  {row.duplicate && (
                                    <p className="mt-1 text-xs text-amber-700">
                                      Matches: {row.duplicate.name}
                                    </p>
                                  )}
                                </td>

                                <td className="px-3 py-3">
                                  {row.phone || "—"}
                                </td>

                                <td className="px-3 py-3">
                                  {row.email || "—"}
                                </td>

                                <td className="px-3 py-3">
                                  {row.city || "—"}
                                </td>

                                <td className="px-3 py-3">
                                  {row.validationErrors.length > 0 ? (
                                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                                      Invalid
                                    </span>
                                  ) : row.duplicate ? (
                                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                                      Duplicate
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                                      Ready
                                    </span>
                                  )}

                                  {row.validationErrors.length > 0 && (
                                    <p className="mt-1 max-w-[180px] text-xs text-red-600">
                                      {row.validationErrors.join(" ")}
                                    </p>
                                  )}
                                </td>

                                <td className="px-3 py-3">
                                  {row.validationErrors.length > 0 ? (
                                    <span className="text-xs text-slate-400">
                                      Cannot import
                                    </span>
                                  ) : row.duplicate ? (
                                    <select
                                      value={row.action}
                                      onChange={(event) =>
                                        updateImportRowAction(
                                          row.id,
                                          event.target.value
                                        )
                                      }
                                      disabled={importing}
                                      className="rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                                    >
                                      <option value="skip">Skip</option>
                                      <option value="update">Update</option>
                                    </select>
                                  ) : (
                                    <span className="text-xs font-medium text-green-700">
                                      Import
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                {/* IMPORT PROGRESS */}

                {importing && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-blue-900">
                        Importing customers...
                      </span>

                      <span className="text-blue-800">
                        {importProgress.current} / {importProgress.total}
                      </span>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
                      <div
                        className="h-full rounded-full bg-blue-700 transition-all"
                        style={{
                          width: `${
                            importProgress.total
                              ? (importProgress.current /
                                  importProgress.total) *
                                100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* IMPORT RESULTS */}

                {importResults && (
                  <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <h3 className="font-semibold text-slate-900">
                      Import Results
                    </h3>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg bg-green-50 p-3">
                        <p className="text-xs text-green-700">Imported</p>
                        <p className="text-xl font-bold text-green-800">
                          {importResults.imported}
                        </p>
                      </div>

                      <div className="rounded-lg bg-blue-50 p-3">
                        <p className="text-xs text-blue-700">Updated</p>
                        <p className="text-xl font-bold text-blue-800">
                          {importResults.updated}
                        </p>
                      </div>

                      <div className="rounded-lg bg-amber-50 p-3">
                        <p className="text-xs text-amber-700">Skipped</p>
                        <p className="text-xl font-bold text-amber-800">
                          {importResults.skipped}
                        </p>
                      </div>

                      <div className="rounded-lg bg-red-50 p-3">
                        <p className="text-xs text-red-700">Failed</p>
                        <p className="text-xl font-bold text-red-800">
                          {importResults.failed}
                        </p>
                      </div>
                    </div>

                    {importResults.errors.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
                        <div>
                          <p className="text-sm font-semibold text-red-800">
                            Some customer records could not be imported.
                          </p>

                          <p className="mt-1 text-xs text-red-700">
                            Download the error report to review failed rows.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={downloadImportErrors}
                          className={buttonClass}
                        >
                          Download Error Report
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* IMPORT FOOTER */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">
                  {importRows.length
                    ? `${importCounts.ready} records selected for import or update.`
                    : "Choose an Excel or CSV file to begin."}
                </p>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeImport}
                    disabled={importing}
                    className={buttonClass}
                  >
                    {importResults ? "Close" : "Cancel"}
                  </button>

                  {importRows.length > 0 && !importResults && (
                    <button
                      type="button"
                      onClick={runCustomerImport}
                      disabled={
                        importing ||
                        importCounts.ready === 0 ||
                        !canCreate
                      }
                      className={primaryButtonClass}
                    >
                      {importing
                        ? `Importing ${importProgress.current}/${importProgress.total}...`
                        : `Import ${importCounts.ready} Customers`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
