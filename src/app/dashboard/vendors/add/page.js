
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";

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

// -------------------------------------------------------
// EXCEL IMPORT HELPERS
// -------------------------------------------------------

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizeValue(value) {
  return String(value ?? "").trim().toLowerCase();
}

function normalizePhone(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function getExcelValue(row, aliases) {
  const keys = Object.keys(row || {});

  for (const alias of aliases) {
    const matchingKey = keys.find(
      (key) => normalizeHeader(key) === normalizeHeader(alias)
    );

    if (matchingKey !== undefined) {
      return String(row[matchingKey] ?? "").trim();
    }
  }

  return "";
}

function parseExcelVendor(row, index) {
  return {
    excelRow: index + 2,
    vendorCode: getExcelValue(row, [
      "vendor code",
      "vendor_code",
      "code",
      "supplier code",
      "supplier_code",
      "account code",
    ]),
    companyName: getExcelValue(row, [
      "company name",
      "company_name",
      "vendor name",
      "supplier name",
      "company",
      "name",
    ]),
    contactPerson: getExcelValue(row, [
      "contact person",
      "contact_person",
      "contact name",
      "person",
      "representative",
    ]),
    phone: getExcelValue(row, [
      "phone",
      "phone number",
      "mobile",
      "mobile number",
      "contact number",
      "telephone",
    ]),
    email: getExcelValue(row, [
      "email",
      "email address",
      "vendor email",
      "supplier email",
    ]),
    website: getExcelValue(row, [
      "website",
      "web site",
      "url",
    ]),
    taxNumber: getExcelValue(row, [
      "tax number",
      "tax_number",
      "tax id",
      "ntn",
      "gst number",
      "registration number",
    ]),
    address: getExcelValue(row, [
      "address",
      "full address",
      "street address",
    ]),
    city: getExcelValue(row, [
      "city",
      "town",
    ]),
    country: getExcelValue(row, [
      "country",
    ]),
    notes: getExcelValue(row, [
      "notes",
      "note",
      "description",
      "remarks",
    ]),
  };
}

function findVendorDuplicate(vendor, existingVendors) {
  const vendorCode = normalizeValue(vendor.vendorCode);
  const email = normalizeValue(vendor.email);
  const phone = normalizePhone(vendor.phone);

  if (!vendorCode && !email && !phone) {
    return null;
  }

  return (
    existingVendors.find((existing) => {
      const existingCode = normalizeValue(
        existing.vendor_code || existing.vendorCode
      );

      const existingEmail = normalizeValue(existing.email);
      const existingPhone = normalizePhone(existing.phone);

      return (
        (vendorCode && existingCode && vendorCode === existingCode) ||
        (email && existingEmail && email === existingEmail) ||
        (phone && existingPhone && phone === existingPhone)
      );
    }) || null
  );
}

function getVendorPayload(vendor) {
  return {
    vendorCode: vendor.vendorCode?.trim() || "",
    companyName: vendor.companyName?.trim() || "",
    contactPerson: vendor.contactPerson?.trim() || "",
    phone: vendor.phone?.trim() || "",
    email: vendor.email?.trim() || "",
    website: vendor.website?.trim() || "",
    taxNumber: vendor.taxNumber?.trim() || "",
    address: vendor.address?.trim() || "",
    city: vendor.city?.trim() || "",
    country: vendor.country?.trim() || "",
    notes: vendor.notes?.trim() || "",
  };
}

export default function AddVendorPage() {
  const fileInputRef = useRef(null);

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

  // Import state
  const [showImport, setShowImport] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importFileName, setImportFileName] = useState("");
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);
  const [duplicateMode, setDuplicateMode] = useState("skip");

  const [importProgress, setImportProgress] = useState({
    current: 0,
    total: 0,
  });

  const [importResults, setImportResults] = useState(null);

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

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const wasEditing = Boolean(editingId);

    try {
      const payload = getVendorPayload(form);

      const data = await request(
        wasEditing
          ? `/api/vendors/${editingId}`
          : "/api/vendors",
        {
          method: wasEditing ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      const savedVendor = getVendorFromResponse(data);

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      setSuccess(
        data.message ||
          (wasEditing
            ? `Vendor "${companyName}" updated successfully.`
            : `Vendor "${companyName}" created successfully.`)
      );

      await loadVendors();

      if (savedVendor?.id) {
        setVendors((current) =>
          current.map((vendor) =>
            String(vendor.id) === String(savedVendor.id)
              ? { ...vendor, ...savedVendor }
              : vendor
          )
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // -------------------------------------------------------
  // ACTIVATE / DEACTIVATE VENDOR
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
  // IMPORT: OPEN / CLOSE
  // -------------------------------------------------------

  function openImport() {
    if (!canCreate) {
      setError("You do not have Purchases create permission.");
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
  // IMPORT: READ EXCEL / CSV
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
        throw new Error(
          "Please select an Excel (.xlsx, .xls) or CSV file."
        );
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
        throw new Error("No vendor records were found in the file.");
      }

      const parsedRows = rawRows.map((row, index) => {
        const vendor = parseExcelVendor(row, index);
        const validationErrors = [];

        if (!vendor.companyName) {
          validationErrors.push("Company name is required.");
        }

        if (
          vendor.email &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vendor.email)
        ) {
          validationErrors.push("Invalid email address.");
        }

        const duplicate = findVendorDuplicate(vendor, vendors);

        return {
          ...vendor,
          id: `${index}-${Date.now()}`,
          duplicate,
          action: duplicate ? "skip" : "import",
          validationErrors,
        };
      });

      setImportRows(parsedRows);
    } catch (err) {
      setImportError(
        err.message || "Unable to read the selected file."
      );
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
          action: mode === "update" ? "update" : "skip",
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
  // IMPORT: COUNTS
  // -------------------------------------------------------

  const importCounts = useMemo(() => {
    const validRows = importRows.filter(
      (row) => row.validationErrors.length === 0
    );

    const invalid = importRows.filter(
      (row) => row.validationErrors.length > 0
    ).length;

    const duplicates = validRows.filter(
      (row) => row.duplicate
    ).length;

    const newVendors = validRows.filter(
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
      newVendors,
      updates,
      skipped,
      ready: newVendors + updates,
    };
  }, [importRows]);

  // -------------------------------------------------------
  // IMPORT: EXECUTE
  // -------------------------------------------------------

  async function runVendorImport() {
    if (!canCreate) {
      setImportError("You do not have Purchases create permission.");
      return;
    }

    const rowsToProcess = importRows.filter(
      (row) =>
        row.validationErrors.length === 0 &&
        row.action !== "skip"
    );

    if (!rowsToProcess.length) {
      setImportError(
        "There are no valid vendor records selected for import."
      );
      return;
    }

    const hasUpdates = rowsToProcess.some(
      (row) => row.action === "update"
    );

    if (hasUpdates && !canUpdate) {
      setImportError(
        "You do not have Purchases update permission. Change duplicate rows to Skip or ask an administrator for permission."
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
          const payload = getVendorPayload(row);

          let response;

          if (row.action === "update" && row.duplicate?.id) {
            response = await request(
              `/api/vendors/${row.duplicate.id}`,
              {
                method: "PUT",
                body: JSON.stringify(payload),
              }
            );

            results.updated += 1;
          } else {
            response = await request("/api/vendors", {
              method: "POST",
              body: JSON.stringify(payload),
            });

            results.imported += 1;
          }
        } catch (err) {
          results.failed += 1;

          results.errors.push({
            row: row.excelRow,
            vendor: row.companyName,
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
        `Vendor import completed. ${results.imported} imported, ${results.updated} updated, ${results.failed} failed.`
      );

      await loadVendors();
    } catch (err) {
      setImportError(err.message || "Vendor import failed.");
    } finally {
      setImporting(false);
    }
  }

  // -------------------------------------------------------
  // DOWNLOAD ERROR REPORT
  // -------------------------------------------------------

  function downloadImportErrors() {
    if (!importResults?.errors?.length) return;

    const worksheet = XLSX.utils.json_to_sheet(
      importResults.errors.map((item) => ({
        "Excel Row": item.row,
        "Company Name": item.vendor,
        Error: item.reason,
      }))
    );

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Import Errors"
    );

    XLSX.writeFile(workbook, "vendor-import-errors.xlsx");
  }

  // -------------------------------------------------------
  // DOWNLOAD EXCEL TEMPLATE
  // -------------------------------------------------------

  function downloadVendorTemplate() {
    const sampleRows = [
      {
        "Vendor Code": "VEN-001",
        "Company Name": "ABC Tyres",
        "Contact Person": "Ali Khan",
        Phone: "03001234567",
        Email: "abc@example.com",
        Website: "https://example.com",
        "Tax Number": "1234567-8",
        Address: "Main Road",
        City: "Faisalabad",
        Country: "Pakistan",
        Notes: "Sample vendor",
      },
      {
        "Vendor Code": "VEN-002",
        "Company Name": "XYZ Traders",
        "Contact Person": "Ahmed",
        Phone: "03111234567",
        Email: "xyz@example.com",
        Website: "",
        "Tax Number": "",
        Address: "Market Road",
        City: "Lahore",
        Country: "Pakistan",
        Notes: "",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Vendors"
    );

    XLSX.writeFile(workbook, "vendor-import-template.xlsx");
  }

  // -------------------------------------------------------
  // SUMMARY COUNTS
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
            href="/dashboard/purchases"
            className={`${primaryButton} mt-6`}
          >
            Back to Purchases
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
              href="/dashboard/purchases"
              className={`${primaryButton} mt-6`}
            >
              Back to Purchases
            </Link>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Vendor Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create, import, search, update and manage your vendors.
            </p>
          </div>

          {canCreate && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openImport}
                className={secondaryButton}
              >
                Import Suppliers
              </button>

              <button
                type="button"
                onClick={openAdd}
                className={primaryButton}
              >
                Add Vendor
              </button>
            </div>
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

        {/* VENDOR LIST */}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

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

          {/* VENDOR TABLE */}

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
                      Loading vendors...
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
                          {vendor.vendor_code || vendor.vendorCode || "—"}
                        </td>

                        <td className="px-4 py-3">
                          {vendor.contact_person || vendor.contactPerson || "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {vendor.phone || "—"}
                        </td>

                        <td className="px-4 py-3">
                          {vendor.email || "—"}
                        </td>

                        <td className="px-4 py-3">
                          {[vendor.city, vendor.country]
                            .filter(Boolean)
                            .join(", ") || "—"}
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
                                disabled={updatingStatusId === vendor.id}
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
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Close
              </button>
            </div>

            <form onSubmit={saveVendor}>
              <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">

                <section>
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                    Company Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>
                        Company Name *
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
                      <span className={labelClass}>Vendor Code</span>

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
                      <span className={labelClass}>Tax Number</span>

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
                      <span className={labelClass}>Website</span>

                      <input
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

                <section>
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-700">
                    Contact Information
                  </h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>Contact Person</span>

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
                      <span className={labelClass}>Phone Number</span>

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
                      <span className={labelClass}>Email Address</span>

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
                      placeholder="Enter additional information..."
                      maxLength={2000}
                    />
                  </label>
                </section>
              </div>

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

      {/* ---------------------------------------------------
          IMPORT VENDORS MODAL
      --------------------------------------------------- */}

      {showImport && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 sm:p-5">
          <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">

            {/* IMPORT HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Import Vendors
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Upload an Excel or CSV file to import vendor records.
                </p>
              </div>

              <button
                type="button"
                onClick={closeImport}
                disabled={importing}
                className={secondaryButton}
              >
                Close
              </button>
            </div>

            {/* IMPORT CONTENT */}

            <div className="flex-1 space-y-5 overflow-y-auto p-5">

              {/* FILE UPLOAD */}

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      Select Vendor Excel File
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
                  Supported Excel Columns
                </p>

                <p className="mt-1">
                  Vendor Code, Company Name, Contact Person, Phone, Email,
                  Website, Tax Number, Address, City, Country and Notes.
                </p>

                <p className="mt-2 text-xs text-blue-800">
                  Company Name is required. All other fields are optional.
                  The first worksheet is read.
                </p>
              </div>

              {/* IMPORT ERROR */}

              {importError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {importError}
                </div>
              )}

              {/* DUPLICATE OPTIONS */}

              {importRows.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Duplicate Vendor Handling
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Duplicate matching checks Vendor Code, Email and Phone
                    against the vendors currently returned by your vendor list.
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
                      Skip duplicate vendors
                    </option>

                    <option value="update">
                      Update existing vendors
                    </option>

                    <option value="ask">
                      Choose action for each duplicate
                    </option>
                  </select>

                  {!canUpdate && (
                    <p className="mt-2 text-xs text-amber-700">
                      Your account does not have Purchases update permission.
                      Duplicate vendors must be skipped.
                    </p>
                  )}
                </div>
              )}

              {/* IMPORT SUMMARY */}

              {importRows.length > 0 && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">
                        Total Rows
                      </p>

                      <p className="mt-1 text-xl font-bold">
                        {importCounts.total}
                      </p>
                    </div>

                    <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                      <p className="text-xs text-green-700">
                        New Vendors
                      </p>

                      <p className="mt-1 text-xl font-bold text-green-800">
                        {importCounts.newVendors}
                      </p>
                    </div>

                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                      <p className="text-xs text-blue-700">
                        Updates
                      </p>

                      <p className="mt-1 text-xl font-bold text-blue-800">
                        {importCounts.updates}
                      </p>
                    </div>

                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs text-amber-700">
                        Duplicates
                      </p>

                      <p className="mt-1 text-xl font-bold text-amber-800">
                        {importCounts.duplicates}
                      </p>
                    </div>

                    <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                      <p className="text-xs text-red-700">
                        Invalid Rows
                      </p>

                      <p className="mt-1 text-xl font-bold text-red-800">
                        {importCounts.invalid}
                      </p>
                    </div>
                  </div>

                  {/* PREVIEW TABLE */}

                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Vendor Import Preview
                      </h3>

                      <p className="text-xs text-slate-500">
                        Review your records before importing.
                      </p>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full min-w-[1200px] text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-3">Excel Row</th>
                            <th className="px-3 py-3">Vendor Code</th>
                            <th className="px-3 py-3">Company Name</th>
                            <th className="px-3 py-3">Contact Person</th>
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
                                {row.excelRow}
                              </td>

                              <td className="px-3 py-3">
                                {row.vendorCode || "—"}
                              </td>

                              <td className="px-3 py-3 font-medium">
                                {row.companyName || "—"}

                                {row.duplicate && (
                                  <p className="mt-1 text-xs text-amber-700">
                                    Existing: {getVendorName(row.duplicate)}
                                  </p>
                                )}
                              </td>

                              <td className="px-3 py-3">
                                {row.contactPerson || "—"}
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
                                  <>
                                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                                      Invalid
                                    </span>

                                    <p className="mt-1 max-w-[180px] text-xs text-red-600">
                                      {row.validationErrors.join(" ")}
                                    </p>
                                  </>
                                ) : row.duplicate ? (
                                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                                    Duplicate
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                                    Ready
                                  </span>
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
                                    <option value="skip">
                                      Skip
                                    </option>

                                    <option
                                      value="update"
                                      disabled={!canUpdate}
                                    >
                                      Update
                                    </option>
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
                      Importing vendors...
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
                      <p className="text-xs text-green-700">
                        Imported
                      </p>

                      <p className="text-xl font-bold text-green-800">
                        {importResults.imported}
                      </p>
                    </div>

                    <div className="rounded-lg bg-blue-50 p-3">
                      <p className="text-xs text-blue-700">
                        Updated
                      </p>

                      <p className="text-xl font-bold text-blue-800">
                        {importResults.updated}
                      </p>
                    </div>

                    <div className="rounded-lg bg-amber-50 p-3">
                      <p className="text-xs text-amber-700">
                        Skipped
                      </p>

                      <p className="text-xl font-bold text-amber-800">
                        {importResults.skipped}
                      </p>
                    </div>

                    <div className="rounded-lg bg-red-50 p-3">
                      <p className="text-xs text-red-700">
                        Failed
                      </p>

                      <p className="text-xl font-bold text-red-800">
                        {importResults.failed}
                      </p>
                    </div>
                  </div>

                  {importResults.errors.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
                      <div>
                        <p className="text-sm font-semibold text-red-800">
                          Some vendor records could not be imported.
                        </p>

                        <p className="mt-1 text-xs text-red-700">
                          Download the error report to review failed rows.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={downloadImportErrors}
                        className={secondaryButton}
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
                  className={secondaryButton}
                >
                  {importResults ? "Close" : "Cancel"}
                </button>

                {importRows.length > 0 && !importResults && (
                  <button
                    type="button"
                    onClick={runVendorImport}
                    disabled={
                      importing ||
                      importCounts.ready === 0 ||
                      !canCreate
                    }
                    className={primaryButton}
                  >
                    {importing
                      ? `Importing ${importProgress.current}/${importProgress.total}...`
                      : `Import ${importCounts.ready} Vendors`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
