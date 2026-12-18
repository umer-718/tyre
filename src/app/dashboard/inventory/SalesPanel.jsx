"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/* =========================================================
   HELPERS
========================================================= */

function money(value, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(Number(value || 0));
  } catch {
    return `${currency || "USD"} ${Number(value || 0).toFixed(2)}`;
  }
}

function newRequestKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function displayValue(value, fallback = "Not available") {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  return String(value);
}

function getInvoiceNumber(sale) {
  return (
    sale?.invoice_number ||
    sale?.invoiceNumber ||
    `Sale #${sale?.id ?? "N/A"}`
  );
}

const initialForm = (productPrice) => ({
  customerId: "",
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  binId: "",
  quantity: "1",
  unitPrice: String(productPrice ?? "0"),
  discountAmount: "0",
  notes: "",
});

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700";

/* =========================================================
   DETAIL ROW
========================================================= */

function DetailRow({ label, value, valueClass = "" }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 py-3 last:border-0">
      <span className="text-sm text-slate-500">
        {label}
      </span>

      <span
        className={`max-w-[65%] break-words text-right text-sm font-semibold text-slate-800 ${valueClass}`}
      >
        {displayValue(value)}
      </span>
    </div>
  );
}

/* =========================================================
   DETAIL SECTION
========================================================= */

function DetailSection({ title, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
        <h4 className="text-sm font-bold text-slate-900">
          {title}
        </h4>
      </div>

      <div className="px-4">
        {children}
      </div>
    </section>
  );
}

/* =========================================================
   SALE VIEW MODAL
========================================================= */

function SaleViewModal({
  sale,
  productName,
  productSku,
  productCurrency,
  onClose,
}) {
  useEffect(() => {
    if (!sale) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sale, onClose]);

  if (!sale) return null;

  const currency =
    sale.currency || productCurrency || "USD";

  const invoiceNumber = getInvoiceNumber(sale);

  const quantity = Number(sale.quantity || 0);
  const unitPrice = Number(sale.unit_price || 0);

  const subtotal =
    sale.subtotal !== undefined && sale.subtotal !== null
      ? Number(sale.subtotal)
      : quantity * unitPrice;

  const discount = Number(
    sale.discount_amount ?? sale.discount ?? 0
  );

  const total = Number(
    sale.grand_total ??
      sale.line_total ??
      Math.max(0, subtotal - discount)
  );

  const status = String(
    sale.status || "Unknown"
  ).toUpperCase();

  const saleDate = sale.sale_date || sale.created_at;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sale-view-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* HEADER */}

        <div className="shrink-0 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-200">
                Sales management
              </p>

              <h3
                id="sale-view-title"
                className="mt-2 text-xl font-bold text-white sm:text-2xl"
              >
                Invoice and inventory details
              </h3>

              <p className="mt-1 break-all text-sm text-slate-300">
                {invoiceNumber}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice details"
              className="shrink-0 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Close
            </button>
          </div>
        </div>

        {/* CONTENT */}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50 p-4 sm:p-6">
          {/* STATUS AND TOTAL */}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Invoice status
              </p>

              <span
                className={`mt-2 inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                  status === "COMPLETED"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {status}
              </span>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
                Invoice total
              </p>

              <p className="mt-2 text-2xl font-extrabold text-blue-900">
                {money(total, currency)}
              </p>
            </div>
          </div>

          {/* INVOICE INFORMATION */}

          <DetailSection title="Invoice information">
            <DetailRow
              label="Invoice number"
              value={invoiceNumber}
            />

            <DetailRow
              label="Sale ID"
              value={sale.id}
            />

            <DetailRow
              label="Sale date"
              value={formatDate(saleDate)}
            />

            <DetailRow
              label="Status"
              value={status}
            />

            <DetailRow
              label="Currency"
              value={currency}
            />
          </DetailSection>

          {/* CUSTOMER INFORMATION */}

          <DetailSection title="Customer information">
            <DetailRow
              label="Customer name"
              value={sale.customer_name || "Walk-in customer"}
            />

            <DetailRow
              label="Customer phone"
              value={sale.customer_phone}
            />

            <DetailRow
              label="Customer email"
              value={sale.customer_email}
            />

            <DetailRow
              label="Customer ID"
              value={sale.customer_id}
            />
          </DetailSection>

          {/* PRODUCT INFORMATION */}

          <DetailSection title="Product information">
            <DetailRow
              label="Product name"
              value={
                sale.product_name ||
                sale.name ||
                productName
              }
            />

            <DetailRow
              label="Product SKU"
              value={
                sale.product_sku ||
                sale.sku ||
                productSku
              }
            />

            <DetailRow
              label="Product ID"
              value={sale.product_id}
            />

            <DetailRow
              label="Quantity sold"
              value={`${quantity.toLocaleString("en-US")} units`}
            />

            <DetailRow
              label="Unit selling price"
              value={money(unitPrice, currency)}
            />
          </DetailSection>

          {/* INVENTORY INFORMATION */}

          <DetailSection title="Inventory and stock allocation">
            <DetailRow
              label="Warehouse"
              value={sale.warehouse_name}
            />

            <DetailRow
              label="Warehouse ID"
              value={sale.warehouse_id}
            />

            <DetailRow
              label="Rack"
              value={sale.rack_code}
            />

            <DetailRow
              label="Bin"
              value={sale.bin_code}
            />

            <DetailRow
              label="Bin ID"
              value={sale.bin_id}
            />

            <DetailRow
              label="Stock ID"
              value={sale.stock_id}
            />

            <DetailRow
              label="Quantity sold"
              value={`${quantity.toLocaleString("en-US")} units`}
            />

            <DetailRow
              label="Remaining stock after sale"
              value={
                sale.quantity_after ??
                sale.stock_after ??
                sale.remaining_quantity
              }
            />
          </DetailSection>

          {/* FINANCIAL INFORMATION */}

          <DetailSection title="Financial breakdown">
            <DetailRow
              label="Quantity"
              value={quantity.toLocaleString("en-US")}
            />

            <DetailRow
              label="Unit price"
              value={money(unitPrice, currency)}
            />

            <DetailRow
              label="Subtotal"
              value={money(subtotal, currency)}
            />

            <DetailRow
              label="Discount"
              value={money(discount, currency)}
              valueClass="text-red-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <span className="text-base font-bold text-slate-900">
                Grand total
              </span>

              <span className="text-2xl font-extrabold text-blue-700">
                {money(total, currency)}
              </span>
            </div>
          </DetailSection>

          {/* ADDITIONAL INFORMATION */}

          <DetailSection title="Additional information">
            <DetailRow
              label="Created at"
              value={formatDate(sale.created_at)}
            />

            <DetailRow
              label="Updated at"
              value={formatDate(sale.updated_at)}
            />

            <div className="py-3">
              <p className="text-sm font-medium text-slate-500">
                Sale notes
              </p>

              <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                {sale.notes || "No additional notes recorded."}
              </p>
            </div>
          </DetailSection>

          <p className="text-xs leading-5 text-slate-400">
            Historical inventory values are displayed only when returned
            by the sales API. Missing values are shown as unavailable.
          </p>
        </div>

        {/* FOOTER */}

        <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Invoice: {invoiceNumber}
            </p>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
            >
              Close details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  id,
  value,
  options,
  onChange,
  placeholder = "Search and select...",
  searchPlaceholder = "Type to search...",
  disabled = false,
  emptyMessage = "No matching results found.",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return options;

    return options.filter((option) => {
      const searchableText = [
        option.label,
        option.searchText,
        option.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(search);
    });
  }, [options, query]);

  const closeDropdown = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        closeDropdown();
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        closeDropdown();
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, closeDropdown]);

  function selectOption(option) {
    onChange(option.value);
    closeDropdown();
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        id={id}
        type="text"
        value={open ? query : selectedOption?.label || ""}
        disabled={disabled}
        autoComplete="off"
        placeholder={open ? searchPlaceholder : placeholder}
        onFocus={() => {
          if (!disabled) {
            setOpen(true);
            setQuery("");
          }
        }}
        onClick={() => {
          if (!disabled) {
            setOpen(true);
          }
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && filteredOptions.length === 1) {
            event.preventDefault();
            selectOption(filteredOptions[0]);
          }
        }}
        className={inputClass}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        aria-autocomplete="list"
      />

      {open && !disabled && (
        <div
          id={`${id}-options`}
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div
            role="listbox"
            className="max-h-64 overflow-y-auto p-1.5"
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected =
                  String(option.value) === String(value);

                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => selectOption(option)}
                    className={`w-full rounded-lg px-3 py-3 text-left transition ${
                      isSelected
                        ? "bg-blue-50 text-blue-800"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="block text-sm font-semibold">
                      {option.label}
                    </span>

                    {option.description && (
                      <span className="mt-1 block text-xs text-slate-500">
                        {option.description}
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-5 text-center">
                <p className="text-sm font-semibold text-slate-600">
                  {emptyMessage}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Try a different search term.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50 p-2.5">
            <button
              type="button"
              onClick={closeDropdown}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  label,
  value,
  description,
  accent = "blue",
}) {
  const accents = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          {description && (
            <p className="mt-1 text-xs text-slate-400">
              {description}
            </p>
          )}
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold ${
            accents[accent] || accents.blue
          }`}
        >
          {accent === "blue"
            ? "01"
            : accent === "green"
              ? "02"
              : "03"}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SECTION HEADING
========================================================= */

function SectionHeading({ title, description, right }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h4 className="text-base font-bold text-slate-900">
          {title}
        </h4>

        {description && (
          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        )}
      </div>

      {right}
    </div>
  );
}

/* =========================================================
   MAIN SALES COMPONENT
========================================================= */

function SalesPanelContent({
  productId,
  productName,
  productSku,
  productPrice,
  productCurrency,
  productIsActive,
  canCreate,
  onSaleComplete,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(productId));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  const [customerChoice, setCustomerChoice] = useState("");
  const [manualCustomer, setManualCustomer] = useState(false);

  const [form, setForm] = useState(() =>
    initialForm(productPrice)
  );

  const [selectedSale, setSelectedSale] = useState(null);

  const requestControllerRef = useRef(null);

  /* =======================================================
     DERIVED DATA
  ======================================================= */

  const currency =
    data?.product?.currency || productCurrency || "USD";

  const bins = Array.isArray(data?.bins) ? data.bins : [];

  const customers = Array.isArray(data?.customers)
    ? data.customers
    : [];

  const sales = Array.isArray(data?.sales) ? data.sales : [];

  const customerOptions = useMemo(
    () =>
      customers.map((customer) => ({
        value: String(customer.id),
        label: customer.name || "Unnamed customer",
        searchText: [
          customer.name,
          customer.phone,
          customer.email,
          customer.id,
        ]
          .filter(Boolean)
          .join(" "),
        description: [
          customer.phone,
          customer.email,
        ]
          .filter(Boolean)
          .join(" | "),
      })),
    [customers]
  );

  const binOptions = useMemo(
    () =>
      bins.map((bin) => ({
        value: String(bin.bin_id),
        label: `${bin.warehouse_name || "Warehouse"} / ${bin.rack_code || "No rack"} / ${bin.bin_code || "No bin"}`,
        searchText: [
          bin.warehouse_name,
          bin.rack_code,
          bin.bin_code,
          bin.bin_id,
          bin.stock_id,
        ]
          .filter(Boolean)
          .join(" "),
        description: `Bin available: ${Number(
          bin.sellable_quantity || 0
        ).toLocaleString("en-US")} | Warehouse available: ${Number(
          bin.quantity_available || 0
        ).toLocaleString("en-US")}`,
      })),
    [bins]
  );

  const selectedBin = useMemo(
    () =>
      bins.find(
        (bin) => String(bin.bin_id) === String(form.binId)
      ),
    [bins, form.binId]
  );

  const subtotal =
    Math.round(
      Number(form.quantity || 0) *
        Number(form.unitPrice || 0) *
        100
    ) / 100;

  const discount = Number(form.discountAmount || 0);

  const grandTotal = Math.max(
    0,
    Math.round((subtotal - discount) * 100) / 100
  );

  /* =======================================================
     FETCH SALES DATA
  ======================================================= */

  const fetchSalesData = useCallback(
    async (signal) => {
      if (!productId) {
        throw new Error("Product information is unavailable.");
      }

      const response = await fetch(
        `/api/inventory/${encodeURIComponent(productId)}/sales`,
        {
          cache: "no-store",
          signal,
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load sales."
        );
      }

      return result;
    },
    [productId]
  );

  /* =======================================================
     LOAD / REFRESH SALES
  ======================================================= */

  const loadSales = useCallback(
    async (showRefresh = false) => {
      if (!productId) {
        setLoading(false);
        setError("Product information is unavailable.");
        return;
      }

      requestControllerRef.current?.abort();

      const controller = new AbortController();
      requestControllerRef.current = controller;

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const result = await fetchSalesData(controller.signal);

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (err) {
        if (
          !controller.signal.aborted &&
          err.name !== "AbortError"
        ) {
          setError(err.message || "Unable to load sales.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);

          if (requestControllerRef.current === controller) {
            requestControllerRef.current = null;
          }
        }
      }
    },
    [fetchSalesData, productId]
  );

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSales();
    }, 0);

    return () => {
      clearTimeout(timer);
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
    };
  }, [loadSales]);

  /* =======================================================
     FORM HANDLERS
  ======================================================= */

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleCustomerChange(value) {
    setCustomerChoice(value);

    if (!value) {
      setForm((current) => ({
        ...current,
        customerId: "",
        customerName: "",
        customerPhone: "",
        customerEmail: "",
      }));

      return;
    }

    const customer = customers.find(
      (item) => String(item.id) === String(value)
    );

    if (!customer) {
      setCustomerChoice("");

      setForm((current) => ({
        ...current,
        customerId: "",
        customerName: "",
        customerPhone: "",
        customerEmail: "",
      }));

      return;
    }

    setManualCustomer(false);

    setForm((current) => ({
      ...current,
      customerId: String(customer.id),
      customerName: customer.name || "",
      customerPhone: customer.phone || "",
      customerEmail: customer.email || "",
    }));
  }

  function openManualCustomer() {
    setError("");
    setCustomerChoice("");
    setManualCustomer(true);

    setForm((current) => ({
      ...current,
      customerId: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
    }));
  }

  function cancelManualCustomer() {
    setManualCustomer(false);

    setForm((current) => ({
      ...current,
      customerId: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
    }));
  }

  function handleBinChange(value) {
    setForm((current) => ({
      ...current,
      binId: value,
    }));
  }

  /* =======================================================
     SUBMIT SALE
  ======================================================= */

  async function submitSale(event) {
    event.preventDefault();

    setError("");
    setSuccess(null);

    if (!productId) {
      setError("Product information is unavailable.");
      return;
    }

    if (!manualCustomer && !customerChoice) {
      setError(
        "Please select an existing customer or add a customer manually."
      );
      return;
    }

    if (manualCustomer && !form.customerName.trim()) {
      setError("Customer name is required.");
      return;
    }

    if (!selectedBin) {
      setError(
        "Select a warehouse and bin containing this product."
      );
      return;
    }

    const quantity = Number(form.quantity);
    const unitPrice = Number(form.unitPrice);

    if (
      !Number.isFinite(quantity) ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      setError("Enter a valid whole-number sale quantity.");
      return;
    }

    if (quantity > Number(selectedBin.sellable_quantity)) {
      setError(
        "Sale quantity exceeds the selected bin quantity."
      );
      return;
    }

    if (
      !Number.isFinite(unitPrice) ||
      unitPrice < 0
    ) {
      setError("Enter a valid unit selling price.");
      return;
    }

    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > subtotal
    ) {
      setError("Discount cannot exceed the subtotal.");
      return;
    }

    if (
      manualCustomer &&
      form.customerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.customerEmail.trim()
      )
    ) {
      setError("Enter a valid customer email address.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        `/api/inventory/${encodeURIComponent(productId)}/sales`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            warehouseId: selectedBin.warehouse_id,
            binId: selectedBin.bin_id,

            customerId: manualCustomer ? "" : form.customerId,

            customerName: form.customerName.trim(),
            customerPhone: form.customerPhone.trim(),
            customerEmail: form.customerEmail.trim(),

            quantity: form.quantity,
            unitPrice: form.unitPrice,
            discountAmount: form.discountAmount || "0",
            notes: form.notes.trim(),
            requestKey: newRequestKey(),
          }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to complete sale."
        );
      }

      setSuccess(result.sale);

      setCustomerChoice("");
      setManualCustomer(false);
      setForm(initialForm(productPrice));

      await loadSales(true);

      if (onSaleComplete) {
        await onSaleComplete();
      }
    } catch (err) {
      setError(err.message || "Unable to complete sale.");
    } finally {
      setSubmitting(false);
    }
  }

  /* =======================================================
     LOADING STATE
  ======================================================= */

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="mt-3 h-3 w-64 rounded bg-slate-100" />

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 rounded-xl bg-slate-100"
              />
            ))}
          </div>
        </div>

        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />

        <p className="text-center text-sm text-slate-500">
          Loading product sales...
        </p>
      </div>
    );
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="space-y-6 pb-4">
      {/* PRODUCT HEADER */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 px-5 py-6 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
                Inventory management
              </p>

              <h3 className="mt-2 text-2xl font-bold text-white">
                Product Sales
              </h3>

              <p className="mt-2 text-sm text-slate-300">
                Manage sales, customers, stock allocation and revenue.
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadSales(true)}
              disabled={refreshing}
              className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              {refreshing ? "Refreshing..." : "Refresh data"}
            </button>
          </div>
        </div>

        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 sm:px-7">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Product
            </p>

            <p className="mt-1 font-semibold text-slate-900">
              {productName || "Unnamed product"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              SKU
            </p>

            <p className="mt-1 font-semibold text-slate-900">
              {productSku || "Not available"}
            </p>
          </div>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5"
        >
          <div>
            <p className="text-sm font-semibold text-red-800">
              Something needs your attention
            </p>

            <p className="mt-1 text-sm text-red-700">
              {error}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50">
          <div className="border-b border-emerald-100 px-5 py-4">
            <p className="text-base font-bold text-emerald-900">
              Sale completed successfully
            </p>

            <p className="mt-1 text-sm text-emerald-700">
              The sale has been saved and the stock has been updated.
            </p>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-medium text-emerald-700">
                Invoice number
              </p>

              <p className="mt-1 font-bold text-emerald-950">
                {success.invoiceNumber ||
                  success.invoice_number ||
                  "Not available"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-emerald-700">
                Customer
              </p>

              <p className="mt-1 font-bold text-emerald-950">
                {success.customerName ||
                  success.customer_name ||
                  "Not available"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-emerald-700">
                Quantity sold
              </p>

              <p className="mt-1 font-bold text-emerald-950">
                {success.quantity ?? "Not available"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-emerald-700">
                Sale total
              </p>

              <p className="mt-1 text-lg font-bold text-emerald-950">
                {money(
                  success.grandTotal ?? success.grand_total,
                  success.currency || currency
                )}
              </p>
            </div>
          </div>

          <div className="border-t border-emerald-100 px-5 py-3 text-sm text-emerald-800">
            Remaining warehouse stock:{" "}
            <strong>
              {displayValue(
                success.quantityAfter ?? success.quantity_after
              )}
            </strong>
          </div>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          label="Completed sales"
          value={Number(
            data?.summary?.sale_count || 0
          ).toLocaleString("en-US")}
          description="Total recorded transactions"
          accent="blue"
        />

        <SummaryCard
          label="Units sold"
          value={Number(
            data?.summary?.units_sold || 0
          ).toLocaleString("en-US")}
          description="Total product quantity sold"
          accent="green"
        />

        <SummaryCard
          label="Total revenue"
          value={money(data?.summary?.revenue, currency)}
          description="Revenue generated by this product"
          accent="violet"
        />
      </div>

      {/* CREATE SALE FORM */}

      {canCreate && productIsActive !== false && productIsActive !== 0 && (
        <form
          onSubmit={submitSale}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-5 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-lg font-bold text-slate-900">
                  Create new sale
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  Complete the details below to record a product sale.
                </p>
              </div>

              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                New transaction
              </span>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              Stock is deducted only after the sale has been successfully
              saved.
            </p>
          </div>

          <div className="space-y-7 p-5 sm:p-7">
            {/* CUSTOMER SECTION */}

            <section>
              <SectionHeading
                title="Customer information"
                description="Search and select a saved customer or enter new customer details."
                right={
                  <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                    {customers.length} saved customer
                    {customers.length === 1 ? "" : "s"}
                  </span>
                }
              />

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      className={labelClass}
                      htmlFor="sale-customer"
                    >
                      Search and select customer
                    </label>

                    <SearchableDropdown
                      id="sale-customer"
                      value={customerChoice}
                      options={customerOptions}
                      onChange={handleCustomerChange}
                      disabled={manualCustomer}
                      placeholder="Select an existing customer"
                      searchPlaceholder="Search by customer name, phone or email..."
                      emptyMessage="No customers found."
                    />

                    <p className="mt-1.5 text-xs text-slate-500">
                      Type a customer name, phone number or email to find a customer.
                    </p>
                  </div>

                  {!manualCustomer ? (
                    <button
                      type="button"
                      onClick={openManualCustomer}
                      className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                    >
                      Add customer manually
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={cancelManualCustomer}
                      className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      Cancel manual entry
                    </button>
                  )}
                </div>

                {manualCustomer && (
                  <div className="mt-5 rounded-xl border border-blue-200 bg-white p-4 sm:p-5">
                    <div className="mb-4">
                      <h5 className="font-bold text-slate-900">
                        New customer details
                      </h5>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Customer information will be saved automatically
                        when this sale is completed.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      <label className="text-sm">
                        <span className={labelClass}>
                          Customer name *
                        </span>

                        <input
                          required
                          name="customerName"
                          value={form.customerName}
                          onChange={updateField}
                          maxLength={180}
                          className={inputClass}
                          placeholder="Enter customer name"
                        />
                      </label>

                      <label className="text-sm">
                        <span className={labelClass}>
                          Phone number
                        </span>

                        <input
                          name="customerPhone"
                          value={form.customerPhone}
                          onChange={updateField}
                          maxLength={50}
                          className={inputClass}
                          placeholder="Enter phone number"
                        />
                      </label>

                      <label className="text-sm">
                        <span className={labelClass}>
                          Email address
                        </span>

                        <input
                          type="email"
                          name="customerEmail"
                          value={form.customerEmail}
                          onChange={updateField}
                          maxLength={180}
                          className={inputClass}
                          placeholder="customer@example.com"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {!manualCustomer && customerChoice && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Selected customer
                    </p>

                    <p className="mt-2 font-bold text-emerald-950">
                      {form.customerName}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-emerald-800">
                      <span>
                        Phone: {form.customerPhone || "Not provided"}
                      </span>

                      <span>
                        Email: {form.customerEmail || "Not provided"}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* STOCK LOCATION */}

            <section>
              <SectionHeading
                title="Stock allocation"
                description="Search for a warehouse, rack or bin containing available stock."
              />

              <div className="mt-4">
                <label
                  className={labelClass}
                  htmlFor="sale-bin"
                >
                  Search warehouse / rack / bin *
                </label>

                <SearchableDropdown
                  id="sale-bin"
                  value={form.binId}
                  options={binOptions}
                  onChange={handleBinChange}
                  placeholder="Select a stocked bin"
                  searchPlaceholder="Search warehouse, rack or bin..."
                  emptyMessage="No stocked bins found."
                />

                <p className="mt-1.5 text-xs text-slate-500">
                  Type a warehouse name, rack code or bin code to find available stock.
                </p>

                {selectedBin && (
                  <div className="mt-3 grid gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Selected warehouse
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedBin.warehouse_name}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Selected bin
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedBin.rack_code} / {selectedBin.bin_code}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Sellable quantity
                      </p>

                      <p className="mt-1 text-sm font-bold text-blue-800">
                        {Number(
                          selectedBin.sellable_quantity || 0
                        ).toLocaleString("en-US")}{" "}
                        units
                      </p>
                    </div>
                  </div>
                )}

                {!bins.length && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-900">
                      No available stock
                    </p>

                    <p className="mt-1 text-sm text-amber-800">
                      No active bin with sellable stock is available for this
                      product.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* PRICING */}

            <section>
              <SectionHeading
                title="Sale details"
                description="Enter the selling quantity, unit price and any discount."
              />

              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <label className="text-sm">
                  <span className={labelClass}>
                    Quantity *
                  </span>

                  <input
                    required
                    type="number"
                    min="1"
                    max={
                      selectedBin
                        ? Number(selectedBin.sellable_quantity)
                        : undefined
                    }
                    step="1"
                    name="quantity"
                    value={form.quantity}
                    onChange={updateField}
                    className={inputClass}
                    placeholder="Enter quantity"
                  />

                  {selectedBin && (
                    <span className="mt-1.5 block text-xs text-slate-500">
                      Maximum available: {selectedBin.sellable_quantity}
                    </span>
                  )}
                </label>

                <label className="text-sm">
                  <span className={labelClass}>
                    Unit selling price ({currency}) *
                  </span>

                  <input
                    required
                    type="number"
                    min="0"
                    step="any"
                    name="unitPrice"
                    value={form.unitPrice}
                    onChange={updateField}
                    className={inputClass}
                    placeholder="0"
                  />
                </label>

                <label className="text-sm">
                  <span className={labelClass}>
                    Discount ({currency})
                  </span>

                  <input
                    type="number"
                    min="0"
                    max={subtotal}
                    step="any"
                    name="discountAmount"
                    value={form.discountAmount}
                    onChange={updateField}
                    className={inputClass}
                    placeholder="0"
                  />

                  <span className="mt-1.5 block text-xs text-slate-500">
                    Cannot exceed the sale subtotal.
                  </span>
                </label>
              </div>
            </section>

            {/* NOTES */}

            <section>
              <SectionHeading
                title="Additional information"
                description="Add any instructions or notes related to this sale."
              />

              <label className="mt-4 block text-sm">
                <span className={labelClass}>
                  Sale notes
                </span>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  rows={3}
                  maxLength={5000}
                  className={`${inputClass} resize-y`}
                  placeholder="Enter optional sale notes..."
                />

                <span className="mt-1.5 block text-right text-xs text-slate-400">
                  {form.notes.length}/5000 characters
                </span>
              </label>
            </section>

            {/* PAYMENT SUMMARY */}

            <section className="overflow-hidden rounded-2xl border border-slate-200">
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                <h5 className="font-bold text-slate-900">
                  Payment summary
                </h5>

                <p className="mt-1 text-xs text-slate-500">
                  Review the calculated amount before completing the sale.
                </p>
              </div>

              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">Quantity</span>

                  <span className="font-semibold text-slate-800">
                    {Number(form.quantity || 0).toLocaleString("en-US")} units
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">
                    Unit selling price
                  </span>

                  <span className="font-semibold text-slate-800">
                    {money(form.unitPrice, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">Subtotal</span>

                  <span className="font-semibold text-slate-800">
                    {money(subtotal, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">Discount</span>

                  <span className="font-semibold text-red-600">
                    - {money(discount, currency)}
                  </span>
                </div>

                <div className="border-t border-dashed border-slate-200 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Grand total
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Final amount after discount
                      </p>
                    </div>

                    <p className="text-2xl font-extrabold tracking-tight text-blue-700 sm:text-3xl">
                      {money(grandTotal, currency)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* FORM ACTIONS */}

            <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
              <p className="max-w-md text-xs leading-5 text-slate-500">
                Please verify the customer, stock location and total before
                submitting this transaction.
              </p>

              <button
                type="submit"
                disabled={
                  submitting ||
                  !bins.length ||
                  !selectedBin ||
                  (!manualCustomer && !customerChoice) ||
                  (manualCustomer && !form.customerName.trim()) ||
                  !Number.isInteger(Number(form.quantity)) ||
                  Number(form.quantity) <= 0 ||
                  Number(form.quantity) >
                    Number(selectedBin?.sellable_quantity || 0) ||
                  !Number.isFinite(Number(form.unitPrice)) ||
                  Number(form.unitPrice) < 0 ||
                  !Number.isFinite(discount) ||
                  discount < 0 ||
                  discount > subtotal
                }
                className="rounded-xl bg-blue-700 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 hover:shadow-md disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
              >
                {submitting ? "Processing sale..." : "Complete sale"}
              </button>
            </div>

            {customers.length === 0 && (
              <p className="text-xs text-slate-500">
                No saved customers are available. Use Add customer manually
                to enter customer information.
              </p>
            )}
          </div>
        </form>
      )}

      {/* INACTIVE PRODUCT */}

      {canCreate &&
        (productIsActive === false || productIsActive === 0) && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h4 className="font-bold text-amber-900">
              Product is inactive
            </h4>

            <p className="mt-1 text-sm text-amber-800">
              New sales cannot be created while this product is inactive.
            </p>
          </div>
        )}

      {/* VIEW ONLY */}

      {!canCreate && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <h4 className="font-bold text-slate-800">
            View-only access
          </h4>

          <p className="mt-1 text-sm leading-6 text-slate-600">
            You can view product sales and transaction history, but you do
            not have permission to create new sales.
          </p>
        </div>
      )}

      {/* SALES HISTORY */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h4 className="text-lg font-bold text-slate-900">
              Sales history
            </h4>

            <p className="mt-1 text-sm text-slate-500">
              Latest 100 sales recorded for this product.
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {sales.length} transaction
            {sales.length === 1 ? "" : "s"}
          </span>
        </div>

        {sales.length > 0 ? (
          <>
            {/* MOBILE SALES CARDS */}

            <div className="space-y-3 p-4 md:hidden">
              {sales.map((sale) => (
                <div
                  key={`${sale.id}-${sale.invoice_number || "sale"}`}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">
                        Invoice
                      </p>

                      {/* CLICKABLE MOBILE INVOICE NUMBER */}

                      <button
                        type="button"
                        onClick={() => setSelectedSale(sale)}
                        className="mt-1 block max-w-full break-all text-left font-bold text-blue-700 underline decoration-blue-300 underline-offset-4 transition hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        title="Open invoice and inventory details"
                      >
                        {getInvoiceNumber(sale)}
                      </button>

                      <p className="mt-1 text-xs text-slate-400">
                        Select invoice to view full details
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        String(sale.status).toUpperCase() === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {sale.status || "Unknown"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-400">
                        Customer
                      </p>

                      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                        {sale.customer_name || "Walk-in customer"}
                      </p>

                      {sale.customer_phone && (
                        <p className="mt-1 text-xs text-slate-500">
                          {sale.customer_phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Date
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        {formatDate(sale.sale_date || sale.created_at)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Warehouse / Bin
                      </p>

                      <p className="mt-1 text-sm font-medium text-slate-700">
                        {sale.warehouse_name || "N/A"} /{" "}
                        {sale.bin_code || "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Quantity
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {sale.quantity}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Unit price
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        {money(sale.unit_price, sale.currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Total amount
                      </p>

                      <p className="mt-1 text-base font-bold text-blue-700">
                        {money(
                          sale.grand_total ?? sale.line_total,
                          sale.currency || currency
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedSale(sale)}
                      className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
                    >
                      View invoice and inventory details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP SALES TABLE */}

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Invoice</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Warehouse / Bin</th>
                    <th className="px-5 py-4 text-right">Quantity</th>
                    <th className="px-5 py-4 text-right">Unit price</th>
                    <th className="px-5 py-4 text-right">Total</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {sales.map((sale) => (
                    <tr
                      key={`${sale.id}-${sale.invoice_number || "sale"}`}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4">
                        {/* CLICKABLE DESKTOP INVOICE NUMBER */}

                        <button
                          type="button"
                          onClick={() => setSelectedSale(sale)}
                          className="max-w-[190px] break-all text-left font-semibold text-blue-700 underline decoration-blue-300 underline-offset-4 transition hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                          title="Open invoice and inventory details"
                        >
                          {getInvoiceNumber(sale)}
                        </button>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {formatDate(sale.sale_date || sale.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {sale.customer_name || "Walk-in customer"}
                        </p>

                        {sale.customer_phone && (
                          <p className="mt-1 text-xs text-slate-400">
                            {sale.customer_phone}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        <p>{sale.warehouse_name || "N/A"}</p>

                        <p className="mt-1 text-xs text-slate-400">
                          Bin: {sale.bin_code || "N/A"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-right font-medium text-slate-700">
                        {Number(sale.quantity).toLocaleString("en-US")}
                      </td>

                      <td className="px-5 py-4 text-right text-slate-600">
                        {money(sale.unit_price, sale.currency)}
                      </td>

                      <td className="px-5 py-4 text-right font-bold text-slate-900">
                        {money(
                          sale.grand_total ?? sale.line_total,
                          sale.currency || currency
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            String(sale.status).toUpperCase() === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {sale.status || "Unknown"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedSale(sale)}
                          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-sm font-bold text-slate-400">
              00
            </div>

            <h5 className="mt-4 font-bold text-slate-800">
              No sales recorded yet
            </h5>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Sales transactions for this product will appear here after
              the first successful sale.
            </p>
          </div>
        )}

        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <p className="text-xs text-slate-500">
            Showing the latest {sales.length} of up to 100 recorded
            transactions.
          </p>
        </div>
      </section>

      {/* INVOICE / INVENTORY VIEW POPUP */}

      {selectedSale && (
        <SaleViewModal
          sale={selectedSale}
          productName={productName}
          productSku={productSku}
          productCurrency={currency}
          onClose={() => setSelectedSale(null)}
        />
      )}
    </div>
  );
}

/* =========================================================
   PRODUCT KEYED BOUNDARY
========================================================= */

export default function SalesPanel({
  product,
  canCreate,
  onSaleComplete,
}) {
  const productId = product?.id ?? null;
  const productName = product?.name || "";
  const productSku = product?.sku || "";
  const productPrice = product?.regular_price ?? "0";
  const productCurrency = product?.currency || "USD";
  const productIsActive = product?.is_active;

  return (
    <SalesPanelContent
      key={productId ?? "missing-product"}
      productId={productId}
      productName={productName}
      productSku={productSku}
      productPrice={productPrice}
      productCurrency={productCurrency}
      productIsActive={productIsActive}
      canCreate={canCreate}
      onSaleComplete={onSaleComplete}
    />
  );
}