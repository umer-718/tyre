"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const emptyForm = {
  vendorId: "",
  purchasePrice: "0",
  currency: "USD",
  minimumOrderQuantity: "1",
  leadTimeDays: "",
  vendorProductCode: "",
  isPrimary: false,
  notes: "",
};

const emptyVendorForm = {
  companyName: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const paymentMethods = [
  "CASH",
  "BANK_TRANSFER",
  "CARD",
  "CHEQUE",
  "ONLINE",
  "OTHER",
];

function formatMoney(value, currency = "USD") {
  const amount = Number(value || 0);

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `${currency || "USD"} ${amount.toFixed(2)}`;
  }
}

function formatDate(value) {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  options = [],
  value,
  onChange,
  disabled = false,
  placeholder = "Select an option",
  searchPlaceholder = "Type to search...",
  emptyMessage = "No matching results found.",
  getOptionLabel,
  getOptionValue,
  getSearchText,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  const selectedOption = useMemo(
    () =>
      options.find(
        (option) =>
          String(getOptionValue(option)) === String(value)
      ),
    [options, value, getOptionValue]
  );

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return options;

    return options.filter((option) =>
      String(getSearchText(option) || "")
        .toLowerCase()
        .includes(query)
    );
  }, [options, search, getSearchText]);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [open]);

  function selectOption(option) {
    onChange(String(getOptionValue(option)));
    setOpen(false);
    setSearch("");
  }

  function toggleDropdown() {
    if (disabled) return;

    setOpen((current) => !current);
    setSearch("");
  }

  return (
    <div ref={dropdownRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleDropdown}
        className={`${inputClass} flex min-h-[42px] items-center justify-between gap-3 text-left ${
          open ? "border-blue-500 ring-4 ring-blue-500/10" : ""
        }`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {selectedOption
            ? getOptionLabel(selectedOption)
            : placeholder}
        </span>

        <span className="shrink-0 text-xs font-semibold text-slate-400">
          {open ? "Close" : "Search"}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-white p-3">
            <input
              type="search"
              autoComplete="off"
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setOpen(false);
                  setSearch("");
                }
              }}
              placeholder={searchPlaceholder}
              className={inputClass}
            />

            <p className="mt-2 text-xs text-slate-400">
              {filteredOptions.length} matching result
              {filteredOptions.length === 1 ? "" : "s"}
            </p>
          </div>

          <div role="listbox" className="max-h-64 overflow-y-auto p-1.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const optionValue = String(getOptionValue(option));
                const isSelected = optionValue === String(value);

                return (
                  <button
                    key={optionValue}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => selectOption(option)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      isSelected
                        ? "bg-blue-50 font-semibold text-blue-700"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {getOptionLabel(option)}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  {emptyMessage}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Try another search term.
                </p>
              </div>
            )}
          </div>

          {value && (
            <div className="border-t border-slate-100 p-2">
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                  setSearch("");
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                Clear selection
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   FIELD
========================================================= */

function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="block text-sm font-semibold text-slate-700">
        {label}
      </span>

      {children}

      {hint && (
        <span className="block text-xs text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   STATUS BADGE
========================================================= */

function StatusBadge({ primary }) {
  return primary ? (
    <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      Primary supplier
    </span>
  ) : (
    <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
      Alternative supplier
    </span>
  );
}

/* =========================================================
   MESSAGE
========================================================= */

function Message({ type, children, onClose }) {
  if (!children) return null;

  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <p>{children}</p>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold underline underline-offset-2"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

/* =========================================================
   DETAIL ROW
========================================================= */

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="break-words text-sm font-semibold text-slate-800 sm:max-w-[65%] sm:text-right">
        {value || "Not specified"}
      </span>
    </div>
  );
}

/* =========================================================
   VENDOR DETAIL MODAL
========================================================= */

function VendorDetailsModal({
  assignment,
  vendor,
  productName,
  productSku,
  onClose,
}) {
  if (!assignment) return null;

  const name =
    assignment.company_name ||
    assignment.vendor_name ||
    vendor?.company_name ||
    "Unnamed vendor";

  const currency = assignment.currency || "USD";

  const contact =
    assignment.contact_person || vendor?.contact_person;

  const phone = assignment.phone || vendor?.phone;
  const email = assignment.email || vendor?.email;
  const address = assignment.address || vendor?.address;

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-details-title"
        className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="bg-gradient-to-r from-slate-950 to-blue-950 px-5 py-6 text-white sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">
                Supplier information
              </p>

              <h2
                id="vendor-details-title"
                className="mt-2 text-2xl font-bold"
              >
                {name}
              </h2>

              <p className="mt-1 text-sm text-slate-300">
                Vendor ID: {assignment.vendor_id}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close vendor details"
              className="rounded-lg border border-white/20 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Close
            </button>
          </div>
        </div>

        <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5 sm:p-7">
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900">
                Vendor contact information
              </h3>

              <StatusBadge primary={Boolean(assignment.is_primary)} />
            </div>

            <div className="rounded-xl border border-slate-200 px-4">
              <DetailRow label="Company name" value={name} />
              <DetailRow label="Contact person" value={contact} />
              <DetailRow label="Phone number" value={phone} />
              <DetailRow label="Email address" value={email} />
              <DetailRow label="Business address" value={address} />
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-base font-bold text-slate-900">
              Product assignment
            </h3>

            <div className="rounded-xl border border-slate-200 px-4">
              <DetailRow label="Product" value={productName} />
              <DetailRow label="Product SKU" value={productSku} />
              <DetailRow
                label="Purchase price"
                value={formatMoney(
                  assignment.purchase_price,
                  currency
                )}
              />
              <DetailRow
                label="Minimum order quantity"
                value={assignment.minimum_order_quantity ?? "—"}
              />
              <DetailRow
                label="Lead time"
                value={
                  assignment.lead_time_days == null
                    ? "Not specified"
                    : `${assignment.lead_time_days} days`
                }
              />
              <DetailRow
                label="Vendor product code"
                value={assignment.vendor_product_code}
              />
              <DetailRow
                label="Supplier status"
                value={
                  assignment.is_primary
                    ? "Primary supplier"
                    : "Alternative supplier"
                }
              />
            </div>
          </section>

          {assignment.notes && (
            <section>
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Additional notes
              </h3>

              <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                {assignment.notes}
              </div>
            </section>
          )}

          <section>
            <div className="mb-3">
              <h3 className="text-base font-bold text-slate-900">
                Vendor payments
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Payment records are not available through the current
                vendor-assignment API.
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Vendor payment integration requires a vendor-specific
                payment API.
              </p>
              <p className="mt-1 text-sm leading-6 text-amber-800">
                No payment has been recorded or changed. Purchase invoice
                payments must remain separate from vendor account
                payments.
              </p>
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className={primaryButton}
          >
            Close details
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   PRODUCT KEYED BOUNDARY
========================================================= */

export default function VendorPanel({
  product,
  canManage = true,
  onChange,
}) {
  const productId = product?.id ?? null;

  return (
    <VendorPanelContent
      key={String(productId ?? "missing-product")}
      productId={productId}
      productName={product?.name || "Unnamed product"}
      productSku={product?.sku || "—"}
      canManage={canManage}
      onChange={onChange}
    />
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

function VendorPanelContent({
  productId,
  productName,
  productSku,
  canManage,
  onChange,
}) {
  const [vendors, setVendors] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [vendorForm, setVendorForm] = useState(emptyVendorForm);

  const [editingId, setEditingId] = useState(null);
  const [manualVendor, setManualVendor] = useState(false);

  const [selectedAssignment, setSelectedAssignment] = useState(null);

  const [loading, setLoading] = useState(Boolean(productId));
  const [saving, setSaving] = useState(false);
  const [savingVendor, setSavingVendor] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const requestControllerRef = useRef(null);

  /* =======================================================
     API REQUEST HELPER
  ======================================================= */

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
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }, []);

  /* =======================================================
     LOAD VENDORS AND ASSIGNMENTS
  ======================================================= */

  const loadData = useCallback(
    async (showLoading = true) => {
      if (!productId) {
        setLoading(false);
        return;
      }

      const controller = new AbortController();

      requestControllerRef.current?.abort();
      requestControllerRef.current = controller;

      if (showLoading) setLoading(true);

      try {
        setError("");

        const encodedProductId = encodeURIComponent(productId);

        const [vendorData, assignmentData] = await Promise.all([
          request("/api/vendors?status=active", {
            signal: controller.signal,
          }),
          request(`/api/inventory/${encodedProductId}/vendors`, {
            signal: controller.signal,
          }),
        ]);

        if (controller.signal.aborted) return;

        setVendors(vendorData.vendors || []);

        setAssignments(
          assignmentData.vendors ||
            assignmentData.assignments ||
            assignmentData.productVendors ||
            []
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.message || "Unable to load supplier information."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);

        if (requestControllerRef.current === controller) {
          requestControllerRef.current = null;
        }
      }
    },
    [productId, request]
  );

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (!cancelled) loadData();
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      requestControllerRef.current?.abort();
    };
  }, [loadData]);

  /* =======================================================
     DERIVED DATA
  ======================================================= */

  const selectedVendor = useMemo(
    () =>
      vendors.find(
        (vendor) => String(vendor.id) === String(form.vendorId)
      ),
    [vendors, form.vendorId]
  );

  const primaryCount = useMemo(
    () =>
      assignments.filter((item) => Boolean(item.is_primary)).length,
    [assignments]
  );

  const update = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const updateVendor = (field, value) => {
    setVendorForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  /* =======================================================
     VENDOR SELECTION
  ======================================================= */

  function openManualVendor() {
    setError("");
    setMessage("");
    setManualVendor(true);
    setVendorForm(emptyVendorForm);

    setForm((current) => ({
      ...current,
      vendorId: "",
    }));
  }

  function cancelManualVendor() {
    setManualVendor(false);
    setVendorForm(emptyVendorForm);
  }

  function handleVendorChange(value) {
    update("vendorId", value);
    setManualVendor(false);
  }

  /* =======================================================
     VIEW VENDOR
  ======================================================= */

  function openVendorDetails(item) {
    setSelectedAssignment(item);
  }

  /* =======================================================
     EDIT ASSIGNMENT
  ======================================================= */

  function editAssignment(item) {
    setEditingId(item.vendor_id);
    setManualVendor(false);

    setForm({
      vendorId: String(item.vendor_id),
      purchasePrice: String(item.purchase_price ?? 0),
      currency: item.currency || "USD",
      minimumOrderQuantity: String(
        item.minimum_order_quantity ?? 1
      ),
      leadTimeDays:
        item.lead_time_days == null
          ? ""
          : String(item.lead_time_days),
      vendorProductCode: item.vendor_product_code || "",
      isPrimary: Boolean(item.is_primary),
      notes: item.notes || "",
    });

    setMessage("");
    setError("");

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function resetForm() {
    setEditingId(null);
    setManualVendor(false);
    setVendorForm(emptyVendorForm);
    setForm(emptyForm);
  }

  /* =======================================================
     CREATE VENDOR MANUALLY
  ======================================================= */

  async function createManualVendor() {
    if (!canManage) return;

    setError("");
    setMessage("");

    if (!vendorForm.companyName.trim()) {
      setError("Vendor company name is required.");
      return;
    }

    if (
      vendorForm.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        vendorForm.email.trim()
      )
    ) {
      setError("Enter a valid vendor email address.");
      return;
    }

    setSavingVendor(true);

    try {
      const result = await request("/api/vendors", {
        method: "POST",
        body: JSON.stringify({
          companyName: vendorForm.companyName.trim(),
          contactPerson: vendorForm.contactPerson.trim(),
          phone: vendorForm.phone.trim(),
          email: vendorForm.email.trim(),
          address: vendorForm.address.trim(),
        }),
      });

      const createdVendor =
        result.vendor ||
        result.data?.vendor ||
        result.data ||
        result;

      const newVendorId =
        createdVendor.id ||
        createdVendor.vendorId ||
        result.vendorId;

      if (!newVendorId) {
        throw new Error(
          "Vendor was created, but the API did not return its ID."
        );
      }

      const vendorList = await request(
        "/api/vendors?status=active"
      );

      setVendors(vendorList.vendors || []);

      setForm((current) => ({
        ...current,
        vendorId: String(newVendorId),
      }));

      setManualVendor(false);
      setVendorForm(emptyVendorForm);

      setMessage(
        "Vendor created successfully. Complete the supplier details below to assign it to this product."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingVendor(false);
    }
  }

  /* =======================================================
     SAVE SUPPLIER ASSIGNMENT
  ======================================================= */

  async function save(event) {
    event.preventDefault();

    if (!canManage || !productId) return;

    setError("");
    setMessage("");

    if (!form.vendorId) {
      setError("Please select or add a vendor first.");
      return;
    }

    if (
      !Number.isFinite(Number(form.purchasePrice)) ||
      Number(form.purchasePrice) < 0
    ) {
      setError("Enter a valid purchase price.");
      return;
    }

    if (
      !Number.isFinite(Number(form.minimumOrderQuantity)) ||
      Number(form.minimumOrderQuantity) < 1
    ) {
      setError("Minimum order quantity must be at least 1.");
      return;
    }

    if (
      form.leadTimeDays !== "" &&
      (!Number.isFinite(Number(form.leadTimeDays)) ||
        Number(form.leadTimeDays) < 0)
    ) {
      setError("Enter a valid lead time.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(form.currency.trim().toUpperCase())) {
      setError("Enter a valid three-letter currency code.");
      return;
    }

    setSaving(true);

    try {
      const encodedProductId = encodeURIComponent(productId);

      await request(
        `/api/inventory/${encodedProductId}/vendors`,
        {
          method: "POST",
          body: JSON.stringify({
            vendorId: Number(form.vendorId),
            purchasePrice: Number(form.purchasePrice),
            currency: form.currency.trim().toUpperCase(),
            minimumOrderQuantity: Number(
              form.minimumOrderQuantity
            ),
            leadTimeDays:
              form.leadTimeDays === ""
                ? null
                : Number(form.leadTimeDays),
            vendorProductCode: form.vendorProductCode.trim(),
            isPrimary: form.isPrimary,
            notes: form.notes.trim(),
          }),
        }
      );

      setMessage("Supplier assignment saved successfully.");

      resetForm();

      await loadData(false);

      onChange?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     REMOVE ASSIGNMENT
  ======================================================= */

  async function removeAssignment(item) {
    if (!canManage || !productId) return;

    const vendorName =
      item.company_name ||
      item.vendor_name ||
      "this supplier";

    if (!window.confirm(`Remove ${vendorName} from this product?`)) {
      return;
    }

    setError("");
    setMessage("");
    setRemovingId(String(item.vendor_id));

    try {
      const encodedProductId = encodeURIComponent(productId);
      const encodedVendorId = encodeURIComponent(item.vendor_id);

      await request(
        `/api/inventory/${encodedProductId}/vendors?vendorId=${encodedVendorId}`,
        { method: "DELETE" }
      );

      setMessage("Supplier assignment removed.");

      if (String(editingId) === String(item.vendor_id)) {
        resetForm();
      }

      if (
        String(selectedAssignment?.vendor_id) ===
        String(item.vendor_id)
      ) {
        setSelectedAssignment(null);
      }

      await loadData(false);

      onChange?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingId(null);
    }
  }

  /* =======================================================
     NO PRODUCT
  ======================================================= */

  if (!productId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
        <h3 className="text-lg font-semibold text-slate-800">
          No product selected
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Open supplier management from a product detail page.
        </p>
      </div>
    );
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <section className="space-y-6">
      {/* HEADER */}

      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
              Procurement management
            </p>

            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Vendor relationships
            </h2>

            <p className="mt-2 max-w-xl text-sm text-slate-300">
              Manage suppliers, purchasing terms, prices and delivery
              information for this product.
            </p>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
            <p className="text-xs text-slate-300">Current product</p>

            <p className="mt-1 max-w-[240px] truncate font-semibold text-white">
              {productName}
            </p>

            <p className="mt-1 text-xs text-slate-300">
              SKU: {productSku}
            </p>
          </div>
        </div>
      </div>

      {/* MESSAGES */}

      <Message type="error" onClose={() => setError("")}>
        {error}
      </Message>

      <Message type="success" onClose={() => setMessage("")}>
        {message}
      </Message>

      {/* SUMMARY */}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Active vendors"
          value={vendors.length}
          description="Available vendors"
        />

        <StatCard
          label="Assigned suppliers"
          value={assignments.length}
          description="Linked to this product"
        />

        <StatCard
          label="Primary suppliers"
          value={primaryCount}
          description="Preferred supplier records"
        />
      </div>

      {/* ASSIGNMENT FORM */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Supplier configuration
              </p>

              <h3 className="mt-1 text-lg font-bold text-slate-900">
                {editingId ? "Edit supplier terms" : "Assign a supplier"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Select a vendor and configure its purchasing conditions.
              </p>
            </div>

            {editingId && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Editing assignment
              </span>
            )}
          </div>
        </div>

        {!canManage && (
          <div className="mx-5 mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:mx-6">
            You have read-only access to supplier assignments.
          </div>
        )}

        <form onSubmit={save} className="space-y-6 p-5 sm:p-6">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Vendor information
              </h4>

              <p className="mt-1 text-xs text-slate-500">
                Choose an existing vendor or create a new one manually.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1 sm:max-w-xl">
                <Field label="Select vendor">
                  <SearchableDropdown
                    options={vendors}
                    value={form.vendorId}
                    onChange={handleVendorChange}
                    disabled={
                      !canManage ||
                      Boolean(editingId) ||
                      manualVendor
                    }
                    placeholder="Choose an existing vendor"
                    searchPlaceholder="Search by company, contact, phone or email..."
                    emptyMessage="No matching vendors found."
                    getOptionValue={(vendor) => vendor.id}
                    getOptionLabel={(vendor) =>
                      vendor.company_name || "Unnamed vendor"
                    }
                    getSearchText={(vendor) =>
                      [
                        vendor.company_name,
                        vendor.contact_person,
                        vendor.phone,
                        vendor.email,
                        vendor.id,
                      ]
                        .filter(Boolean)
                        .join(" ")
                    }
                  />
                </Field>
              </div>

              {!editingId && canManage && (
                <button
                  type="button"
                  onClick={
                    manualVendor
                      ? cancelManualVendor
                      : openManualVendor
                  }
                  className={
                    manualVendor ? secondaryButton : primaryButton
                  }
                >
                  {manualVendor
                    ? "Cancel manual entry"
                    : "Add vendor manually"}
                </button>
              )}
            </div>

            <p className="text-xs text-slate-400">
              {vendors.length} active vendor
              {vendors.length === 1 ? "" : "s"} available. Type in the
              dropdown search field to find a vendor.
            </p>
          </div>

          {/* MANUAL VENDOR FORM */}

          {manualVendor && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:p-5">
              <div className="mb-5">
                <h4 className="font-bold text-slate-900">
                  Create a new vendor
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  Enter the vendor&apos;s contact details. After saving,
                  the vendor will be selected automatically.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Company name *">
                  <input
                    required
                    maxLength={180}
                    value={vendorForm.companyName}
                    onChange={(e) =>
                      updateVendor("companyName", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter company name"
                  />
                </Field>

                <Field label="Contact person">
                  <input
                    maxLength={180}
                    value={vendorForm.contactPerson}
                    onChange={(e) =>
                      updateVendor("contactPerson", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Contact person's name"
                  />
                </Field>

                <Field label="Phone number">
                  <input
                    maxLength={50}
                    type="tel"
                    value={vendorForm.phone}
                    onChange={(e) =>
                      updateVendor("phone", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter phone number"
                  />
                </Field>

                <Field label="Email address">
                  <input
                    type="email"
                    maxLength={180}
                    value={vendorForm.email}
                    onChange={(e) =>
                      updateVendor("email", e.target.value)
                    }
                    className={inputClass}
                    placeholder="vendor@example.com"
                  />
                </Field>

                <Field
                  label="Business address"
                  className="sm:col-span-2"
                >
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={vendorForm.address}
                    onChange={(e) =>
                      updateVendor("address", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter vendor business address"
                  />
                </Field>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={createManualVendor}
                  disabled={
                    savingVendor ||
                    !vendorForm.companyName.trim()
                  }
                  className={primaryButton}
                >
                  {savingVendor ? "Saving vendor..." : "Save new vendor"}
                </button>

                <button
                  type="button"
                  onClick={cancelManualVendor}
                  disabled={savingVendor}
                  className={secondaryButton}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* SELECTED VENDOR DETAILS */}

          {!manualVendor && selectedVendor && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Selected vendor
                  </p>

                  <h4 className="mt-1 text-base font-bold text-slate-900">
                    {selectedVendor.company_name}
                  </h4>
                </div>

                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
                  Vendor ID: {selectedVendor.id}
                </span>
              </div>

              <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                {selectedVendor.contact_person && (
                  <p>
                    <span className="font-semibold text-slate-700">
                      Contact:
                    </span>{" "}
                    {selectedVendor.contact_person}
                  </p>
                )}

                {selectedVendor.phone && (
                  <p>
                    <span className="font-semibold text-slate-700">
                      Phone:
                    </span>{" "}
                    {selectedVendor.phone}
                  </p>
                )}

                {selectedVendor.email && (
                  <p className="break-all">
                    <span className="font-semibold text-slate-700">
                      Email:
                    </span>{" "}
                    {selectedVendor.email}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="border-t border-slate-100" />

          {/* PURCHASING TERMS */}

          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Purchasing terms
            </h4>

            <p className="mt-1 text-xs text-slate-500">
              Set pricing, minimum order quantity and delivery expectations.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Purchase price">
              <input
                type="number"
                min="0"
                step="0.01"
                required
                disabled={!canManage}
                value={form.purchasePrice}
                onChange={(e) =>
                  update("purchasePrice", e.target.value)
                }
                className={inputClass}
                placeholder="0"
              />
            </Field>

            <Field label="Currency" hint="Three-letter code, e.g. USD">
              <input
                required
                maxLength={3}
                disabled={!canManage}
                value={form.currency}
                onChange={(e) =>
                  update("currency", e.target.value.toUpperCase())
                }
                className={inputClass}
                placeholder="USD"
              />
            </Field>

            <Field label="Minimum order quantity">
              <input
                type="number"
                min="1"
                step="1"
                required
                disabled={!canManage}
                value={form.minimumOrderQuantity}
                onChange={(e) =>
                  update("minimumOrderQuantity", e.target.value)
                }
                className={inputClass}
                placeholder="1"
              />
            </Field>

            <Field label="Lead time (days)">
              <input
                type="number"
                min="0"
                step="1"
                disabled={!canManage}
                value={form.leadTimeDays}
                onChange={(e) =>
                  update("leadTimeDays", e.target.value)
                }
                className={inputClass}
                placeholder="e.g. 7"
              />
            </Field>

            <Field
              label="Vendor product code"
              className="sm:col-span-2"
            >
              <input
                disabled={!canManage}
                maxLength={150}
                value={form.vendorProductCode}
                onChange={(e) =>
                  update("vendorProductCode", e.target.value)
                }
                className={inputClass}
                placeholder="Vendor's own product reference"
              />
            </Field>

            <div className="flex items-center sm:col-span-2">
              <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={form.isPrimary}
                  onChange={(e) =>
                    update("isPrimary", e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-blue-600"
                />

                <span>
                  <span className="block text-sm font-semibold text-slate-800">
                    Set as primary supplier
                  </span>

                  <span className="mt-0.5 block text-xs text-slate-500">
                    Mark this vendor as the preferred supplier.
                  </span>
                </span>
              </label>
            </div>

            <Field
              label="Additional notes"
              className="sm:col-span-2 xl:col-span-4"
            >
              <textarea
                rows={3}
                maxLength={5000}
                disabled={!canManage}
                value={form.notes}
                onChange={(e) =>
                  update("notes", e.target.value)
                }
                className={inputClass}
                placeholder="Add payment terms, delivery instructions or other notes..."
              />
            </Field>
          </div>

          {/* FORM ACTIONS */}

          {canManage && (
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={
                  saving ||
                  savingVendor ||
                  !form.vendorId ||
                  manualVendor
                }
                className={primaryButton}
              >
                {saving
                  ? "Saving assignment..."
                  : editingId
                    ? "Update supplier assignment"
                    : "Assign supplier to product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className={secondaryButton}
                >
                  Cancel editing
                </button>
              )}

              {!vendors.length && !manualVendor && !editingId && (
                <p className="text-xs text-slate-500">
                  No active vendors are available. Create a vendor
                  manually to continue.
                </p>
              )}
            </div>
          )}
        </form>
      </div>

      {/* ASSIGNED SUPPLIERS */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Product sourcing
            </p>

            <h3 className="mt-1 text-lg font-bold text-slate-900">
              Assigned suppliers
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              All vendors currently linked to this product.
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
            {assignments.length} assigned
          </span>
        </div>

        {loading ? (
          <div className="space-y-3 p-5 sm:p-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-xl border border-slate-100 p-5"
              >
                <div className="h-4 w-40 rounded bg-slate-200" />
                <div className="mt-3 h-3 w-64 rounded bg-slate-100" />
                <div className="mt-5 h-8 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : !assignments.length ? (
          <div className="px-5 py-14 text-center sm:px-6">
            <div className="mx-auto max-w-md">
              <h4 className="text-base font-bold text-slate-800">
                No suppliers assigned yet
              </h4>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                This product does not have any linked suppliers. Select
                an existing vendor or create one manually using the
                form above.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
            {assignments.map((item) => {
              const vendorName =
                item.company_name ||
                item.vendor_name ||
                "Unnamed vendor";

              const isEditing =
                String(editingId) === String(item.vendor_id);

              return (
                <article
                  key={item.id || item.vendor_id}
                  className={`rounded-2xl border p-4 transition sm:p-5 ${
                    isEditing
                      ? "border-blue-300 bg-blue-50/40 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="break-words text-base font-bold text-slate-900">
                        {vendorName}
                      </h4>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.vendor_code ||
                          item.contact_person ||
                          `Vendor ID: ${item.vendor_id}`}
                      </p>
                    </div>

                    <StatusBadge primary={Boolean(item.is_primary)} />
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">
                        Purchase price
                      </p>

                      <p className="mt-1 break-words text-lg font-bold tabular-nums text-slate-900">
                        {formatMoney(
                          item.purchase_price,
                          item.currency || "USD"
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">
                        Minimum order
                      </p>

                      <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                        {item.minimum_order_quantity ?? "—"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">
                        Lead time
                      </p>

                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {item.lead_time_days == null
                          ? "Not specified"
                          : `${item.lead_time_days} days`}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">
                        Vendor product code
                      </p>

                      <p className="mt-1 break-words text-sm font-bold text-slate-800">
                        {item.vendor_product_code || "Not specified"}
                      </p>
                    </div>
                  </div>

                  {item.notes && (
                    <div className="mt-3 rounded-xl border border-slate-100 bg-white p-3">
                      <p className="text-xs font-semibold text-slate-500">
                        Notes
                      </p>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">
                        {item.notes}
                      </p>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => openVendorDetails(item)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                    >
                      View supplier
                    </button>

                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => editAssignment(item)}
                          className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          Edit supplier
                        </button>

                        <button
                          type="button"
                          disabled={
                            removingId === String(item.vendor_id)
                          }
                          onClick={() => removeAssignment(item)}
                          className="rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {removingId === String(item.vendor_id)
                            ? "Removing..."
                            : "Remove supplier"}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* VIEW SUPPLIER MODAL */}

      {selectedAssignment && (
        <VendorDetailsModal
          assignment={selectedAssignment}
          vendor={vendors.find(
            (item) =>
              String(item.id) ===
              String(selectedAssignment.vendor_id)
          )}
          productName={productName}
          productSku={productSku}
          onClose={() => setSelectedAssignment(null)}
        />
      )}
    </section>
  );
}