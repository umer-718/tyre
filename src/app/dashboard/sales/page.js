
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";

/* =========================================================
   HELPERS
========================================================= */

function formatMoney(value, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(Number(value || 0));
  } catch {
    return String(Math.round(Number(value || 0)));
  }
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

function getPermissions(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.permissions)) return data.permissions;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getArray(...values) {
  return values.find(Array.isArray) || [];
}

function getNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function isWholeNumber(value, minimum = 0) {
  const text = String(value ?? "").trim();

  return (
    /^\d+$/.test(text) &&
    Number.isSafeInteger(Number(text)) &&
    Number(text) >= minimum
  );
}

function makeRequestKey() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    (character) => {
      const random = Math.floor(Math.random() * 16);
      const value =
        character === "x" ? random : (random & 0x3) | 0x8;

      return value.toString(16);
    }
  );
}

function sortNewestFirst(items) {
  return [...items].sort((a, b) => {
    const dateA = new Date(
      a.created_at || a.sale_date || a.updated_at || 0
    ).getTime();

    const dateB = new Date(
      b.created_at || b.sale_date || b.updated_at || 0
    ).getTime();

    if (
      Number.isFinite(dateA) &&
      Number.isFinite(dateB) &&
      dateA !== dateB
    ) {
      return dateB - dateA;
    }

    return Number(b.id || 0) - Number(a.id || 0);
  });
}

/* =========================================================
   SEARCHABLE DROPDOWN
========================================================= */

function SearchableDropdown({
  label,
  placeholder = "Select an option",
  options = [],
  value,
  onChange,
  disabled = false,
  emptyMessage = "No matching records found.",
}) {
  const wrapperRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return options;

    return options.filter((option) =>
      `${option.label} ${option.searchText || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [options, search]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
        setSearch("");
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      {label && (
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          {label}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen((current) => !current);
          setSearch("");
        }}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-left text-sm outline-none transition ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
            : "border-slate-300 text-slate-800 hover:border-slate-400 focus:border-slate-500"
        }`}
      >
        <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>
          {selectedOption?.label || placeholder}
        </span>

        <span className="shrink-0 text-xs text-slate-500">
          {open ? "Close" : "Select"}
        </span>
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-200 p-3">
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Type to search..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500"
              />

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setSearch("");
                }}
                className="rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                {emptyMessage}
              </p>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={`${option.value}-${option.label}`}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-slate-100 ${
                    String(value) === String(option.value)
                      ? "bg-slate-100 font-semibold text-slate-900"
                      : "text-slate-700"
                  }`}
                >
                  {option.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p className="mt-2 break-words text-2xl font-bold text-slate-900">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-xs text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   FORM INPUT
========================================================= */

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

const dashboardButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2";

/* =========================================================
   SALES PAGE
========================================================= */

export default function SalesPage() {
  const [products, setProducts] = useState([]);
  const [permissions, setPermissions] = useState([]);

  const [selectedProductId, setSelectedProductId] = useState("");

  const [bins, setBins] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);

  const [summary, setSummary] = useState({
    sale_count: 0,
    units_sold: 0,
    revenue: 0,
  });

  const [selectedBinId, setSelectedBinId] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  const [manualCustomer, setManualCustomer] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [salesLoading, setSalesLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [salesError, setSalesError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoiceSearch, setInvoiceSearch] = useState("");

  /* =======================================================
     INVENTORY PERMISSIONS
  ======================================================= */

  const canView = permissions.some(
    (permission) =>
      permission.module_key === "inventory" &&
      permission.action === "view"
  );

  const canCreate = permissions.some(
    (permission) =>
      permission.module_key === "inventory" &&
      permission.action === "create"
  );

  /* =======================================================
     SORT PRODUCTS AND SALES
  ======================================================= */

  const newestProducts = useMemo(
    () => sortNewestFirst(products),
    [products]
  );

  const newestSales = useMemo(
    () => sortNewestFirst(sales),
    [sales]
  );

  /* =======================================================
     SELECTED DATA
  ======================================================= */

  const selectedProduct = useMemo(
    () =>
      products.find(
        (product) =>
          String(product.id) === String(selectedProductId)
      ) || null,
    [products, selectedProductId]
  );

  const selectedBin = useMemo(
    () =>
      bins.find(
        (bin) => String(bin.bin_id) === String(selectedBinId)
      ) || null,
    [bins, selectedBinId]
  );

  const selectedCustomer = useMemo(
    () =>
      customers.find(
        (customer) =>
          String(customer.id) === String(selectedCustomerId)
      ) || null,
    [customers, selectedCustomerId]
  );

  const availableQuantity = getNumber(
    selectedBin?.sellable_quantity
  );

  const quantityNumber = getNumber(quantity);
  const priceNumber = getNumber(unitPrice);
  const discountNumber = getNumber(discount);

  const subtotal = quantityNumber * priceNumber;
  const total = Math.max(0, subtotal - discountNumber);

  const integerInputsValid =
    isWholeNumber(quantity, 1) &&
    isWholeNumber(unitPrice, 0) &&
    isWholeNumber(discount, 0);

  /* =======================================================
     DROPDOWN OPTIONS
  ======================================================= */

  const productOptions = useMemo(
    () =>
      newestProducts.map((product) => ({
        value: String(product.id),
        label: `${product.name || "Unnamed Product"}${
          product.sku ? ` (${product.sku})` : ""
        }`,
        searchText: `${product.name || ""} ${
          product.sku || ""
        } ${product.id || ""}`,
      })),
    [newestProducts]
  );

  const binOptions = useMemo(
    () =>
      bins.map((bin) => ({
        value: String(bin.bin_id),
        label: `${bin.warehouse_name || "Warehouse"}${
          bin.rack_name ? ` / ${bin.rack_name}` : ""
        } / ${
          bin.bin_code || bin.bin_name || `Bin ${bin.bin_id}`
        } — Available: ${getNumber(bin.sellable_quantity)}`,
        searchText: `${bin.warehouse_name || ""} ${
          bin.rack_name || ""
        } ${bin.bin_code || ""} ${bin.bin_name || ""} ${
          bin.bin_id || ""
        }`,
      })),
    [bins]
  );

  const customerOptions = useMemo(
    () =>
      customers.map((customer) => ({
        value: String(customer.id),
        label: `${customer.name || "Customer"}${
          customer.phone ? ` — ${customer.phone}` : ""
        }`,
        searchText: `${customer.name || ""} ${
          customer.phone || ""
        } ${customer.email || ""} ${customer.id || ""}`,
      })),
    [customers]
  );

  const filteredSales = useMemo(() => {
    const term = invoiceSearch.trim().toLowerCase();

    if (!term) return newestSales;

    return newestSales.filter((sale) =>
      [
        sale.invoice_number,
        sale.customer_name,
        sale.id,
        sale.status,
        sale.warehouse_name,
        sale.bin_code,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [newestSales, invoiceSearch]);

  /* =======================================================
     LOAD PRODUCTS AND PERMISSIONS
  ======================================================= */

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productsResponse, permissionsResponse] =
        await Promise.all([
          fetch("/api/sales", { cache: "no-store" }),
          fetch("/api/permissions/current", {
            cache: "no-store",
          }),
        ]);

      const productsData = await productsResponse.json();
      const permissionsData = await permissionsResponse.json();

      if (!productsResponse.ok || !productsData.success) {
        throw new Error(
          productsData.message || "Unable to load products."
        );
      }

      if (!permissionsResponse.ok) {
        throw new Error(
          permissionsData.message || "Unable to load permissions."
        );
      }

      const productList = sortNewestFirst(
        getArray(productsData.products)
      );

      setProducts(productList);
      setPermissions(getPermissions(permissionsData));

      setSelectedProductId((current) => {
        const exists = productList.some(
          (product) => String(product.id) === String(current)
        );

        if (exists) return current;

        return productList.length
          ? String(productList[0].id)
          : "";
      });
    } catch (err) {
      setError(err.message || "Unable to load Sales.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /* =======================================================
     LOAD PRODUCT SALES DATA
  ======================================================= */

  const loadSalesData = useCallback(async (productId) => {
    if (!productId) {
      setBins([]);
      setCustomers([]);
      setSales([]);

      setSummary({
        sale_count: 0,
        units_sold: 0,
        revenue: 0,
      });

      return;
    }

    setSalesLoading(true);
    setSalesError("");

    try {
      const response = await fetch(
        `/api/inventory/${productId}/sales`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Unable to load product sales information."
        );
      }

      const nextBins = getArray(data.bins, data.stockBins);
      const nextCustomers = getArray(data.customers);
      const nextSales = sortNewestFirst(
        getArray(data.sales, data.history)
      );

      setBins(nextBins);
      setCustomers(nextCustomers);
      setSales(nextSales);

      setSummary(
        data.summary || {
          sale_count: 0,
          units_sold: 0,
          revenue: 0,
        }
      );

      setSelectedBinId((current) => {
        const exists = nextBins.some(
          (bin) => String(bin.bin_id) === String(current)
        );

        if (exists) return current;

        return nextBins.length
          ? String(nextBins[0].bin_id)
          : "";
      });
    } catch (err) {
      setSalesError(
        err.message || "Unable to load sales information."
      );

      setBins([]);
      setCustomers([]);
      setSales([]);

      setSummary({
        sale_count: 0,
        units_sold: 0,
        revenue: 0,
      });
    } finally {
      setSalesLoading(false);
    }
  }, []);

  /* =======================================================
     PRODUCT CHANGE
  ======================================================= */

  useEffect(() => {
    if (!selectedProductId) {
      setBins([]);
      setCustomers([]);
      setSales([]);
      return;
    }

    setSelectedBinId("");
    setSelectedCustomerId("");

    setManualCustomer(false);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");

    setQuantity("1");
    setDiscount("0");
    setNotes("");

    setSuccess("");
    setSalesError("");
    setSelectedInvoice(null);

    const product = products.find(
      (item) =>
        String(item.id) === String(selectedProductId)
    );

    const regularPrice = Number(product?.regular_price ?? 0);

    setUnitPrice(
      Number.isSafeInteger(regularPrice) && regularPrice >= 0
        ? String(regularPrice)
        : ""
    );

    loadSalesData(selectedProductId);
  }, [selectedProductId, products, loadSalesData]);

  /* =======================================================
     CUSTOMER SELECTION
  ======================================================= */

  function handleCustomerChange(value) {
    setSelectedCustomerId(value);

    const customer = customers.find(
      (item) => String(item.id) === String(value)
    );

    if (customer) {
      setCustomerName(customer.name || "");
      setCustomerPhone(customer.phone || "");
      setCustomerEmail(customer.email || "");
    }
  }

  function enableManualCustomer() {
    setManualCustomer(true);
    setSelectedCustomerId("");

    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
  }

  function useSavedCustomer() {
    setManualCustomer(false);
    setSelectedCustomerId("");

    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
  }

  /* =======================================================
     CREATE SALE
  ======================================================= */

  const handleSubmitSale = async (event) => {
    event.preventDefault();

    if (!selectedProduct) {
      setSalesError("Please select a product.");
      return;
    }

    if (!canCreate) {
      setSalesError(
        "You do not have Inventory create permission."
      );
      return;
    }

    if (!selectedBin) {
      setSalesError("Please select a valid warehouse stock bin.");
      return;
    }

    if (!isWholeNumber(quantity, 1)) {
      setSalesError(
        "Quantity must be a whole number greater than zero."
      );
      return;
    }

    if (!isWholeNumber(unitPrice, 0)) {
      setSalesError("Unit price must be a whole number.");
      return;
    }

    if (!isWholeNumber(discount, 0)) {
      setSalesError("Discount must be a whole number.");
      return;
    }

    if (quantityNumber > availableQuantity) {
      setSalesError(
        `Insufficient stock. Available quantity is ${availableQuantity}.`
      );
      return;
    }

    if (!Number.isSafeInteger(subtotal)) {
      setSalesError("Sale subtotal is too large.");
      return;
    }

    if (discountNumber > subtotal) {
      setSalesError(
        "Discount cannot exceed the sale subtotal."
      );
      return;
    }

    if (!manualCustomer && !selectedCustomerId) {
      setSalesError(
        "Select a customer or enter a new customer."
      );
      return;
    }

    if (manualCustomer && !customerName.trim()) {
      setSalesError("Enter the customer name.");
      return;
    }

    if (
      customerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        customerEmail.trim()
      )
    ) {
      setSalesError("Enter a valid customer email address.");
      return;
    }

    if (customerName.trim().length > 180) {
      setSalesError("Customer name cannot exceed 180 characters.");
      return;
    }

    if (customerPhone.trim().length > 50) {
      setSalesError("Customer phone cannot exceed 50 characters.");
      return;
    }

    if (customerEmail.trim().length > 180) {
      setSalesError("Customer email cannot exceed 180 characters.");
      return;
    }

    if (notes.trim().length > 5000) {
      setSalesError("Notes cannot exceed 5000 characters.");
      return;
    }

    setSaving(true);
    setSalesError("");
    setSuccess("");

    try {
      const payload = {
        customerId: manualCustomer ? "" : selectedCustomerId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),

        warehouseId: String(selectedBin.warehouse_id),
        binId: String(selectedBin.bin_id),

        quantity: String(quantityNumber),
        unitPrice: String(priceNumber),
        discountAmount: String(discountNumber),

        notes: notes.trim(),
        requestKey: makeRequestKey(),
      };

      const response = await fetch(
        `/api/inventory/${selectedProduct.id}/sales`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to complete sale."
        );
      }

      setSuccess(
        data.message || "Sale completed successfully."
      );

      setQuantity("1");
      setDiscount("0");
      setNotes("");

      setSelectedCustomerId("");
      setManualCustomer(false);

      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");

      await loadSalesData(selectedProduct.id);
    } catch (err) {
      setSalesError(
        err.message || "Unable to complete sale."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     REFRESH
  ======================================================= */

  async function refreshAll() {
    await loadData();

    if (selectedProductId) {
      await loadSalesData(selectedProductId);
    }
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-5">
        <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading Sales...
        </div>
      </main>
    );
  }

  /* =======================================================
     ERROR
  ======================================================= */

  if (error) {
    return (
      <main className="min-h-screen bg-slate-50 p-5">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-8">
          <h1 className="text-lg font-bold text-slate-900">
            Unable to Load Sales
          </h1>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={loadData}
            className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  /* =======================================================
     ACCESS CONTROL
  ======================================================= */

  if (!canView) {
    return (
      <main className="min-h-screen bg-slate-50 p-5">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Sales Access Restricted
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            You need Inventory view permission to access Sales.
          </p>

          <Link href="/dashboard" className={`${dashboardButtonClass} mt-5`}>
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}

        <section className="overflow-hidden rounded-2xl bg-[#102744] text-white shadow-sm">
          <div className="p-5 sm:p-6">
            <Link href="/dashboard" className={dashboardButtonClass}>
              Back to Dashboard
            </Link>

            <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
                  Inventory / Sales
                </p>

                <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  Sales Management
                </h1>

                <p className="mt-2 text-sm text-blue-100">
                  Manage sales transactions, customers and sales history.
                </p>
              </div>

              <button
                type="button"
                onClick={refreshAll}
                disabled={salesLoading || saving}
                className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                Refresh
              </button>
            </div>
          </div>
        </section>

        {/* PRODUCT SELECTION */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">
              Select Product
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Search by product name, SKU or product ID.
            </p>
          </div>

          <div className="max-w-2xl">
            <SearchableDropdown
              label="Product"
              placeholder="Search and select product"
              options={productOptions}
              value={selectedProductId}
              onChange={setSelectedProductId}
              emptyMessage="No matching products found."
            />
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Products are displayed newest first.
          </p>
        </section>

        {!selectedProduct ? (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-lg font-bold text-slate-800">
              No Product Selected
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Select a product above to display its sales information.
            </p>
          </section>
        ) : (
          <>
            {/* PRODUCT INFORMATION */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SummaryCard
                label="Product"
                value={selectedProduct.name}
              />

              <SummaryCard
                label="SKU"
                value={selectedProduct.sku || "—"}
              />

              <SummaryCard
                label="Regular Price"
                value={formatMoney(
                  selectedProduct.regular_price,
                  selectedProduct.currency
                )}
              />
            </section>

            {salesError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {salesError}
              </div>
            )}

            {success && (
              <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {success}
              </div>
            )}

            {/* SALES SUMMARY */}

            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Sales Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Sales performance for {selectedProduct.name}.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard
                  label="Completed Sales"
                  value={getNumber(summary.sale_count).toLocaleString()}
                  description="Completed transactions"
                />

                <SummaryCard
                  label="Units Sold"
                  value={getNumber(summary.units_sold).toLocaleString()}
                  description="Total units sold"
                />

                <SummaryCard
                  label="Revenue"
                  value={formatMoney(
                    summary.revenue,
                    selectedProduct.currency
                  )}
                  description="Total completed sales revenue"
                />
              </div>
            </section>

            {/* CREATE SALE */}

            <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Create Sale
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Create a sale and deduct stock from the selected bin.
                    </p>
                  </div>

                  <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                    {canCreate
                      ? "Inventory View & Create"
                      : "Inventory View Only"}
                  </span>
                </div>
              </div>

              <div className="p-5">
                {!canCreate ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                    You have Inventory view permission but do not have
                    Inventory create permission to create transactions.
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitSale}
                    className="space-y-6"
                  >
                    {/* CUSTOMER */}

                    <div>
                      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Customer Information
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            Select an existing customer or enter a new one.
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={useSavedCustomer}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                              !manualCustomer
                                ? "border-slate-800 bg-slate-800 text-white"
                                : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            Existing Customer
                          </button>

                          <button
                            type="button"
                            onClick={enableManualCustomer}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                              manualCustomer
                                ? "border-slate-800 bg-slate-800 text-white"
                                : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            New Customer
                          </button>
                        </div>
                      </div>

                      {!manualCustomer ? (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <SearchableDropdown
                            label="Customer"
                            placeholder="Search and select customer"
                            options={customerOptions}
                            value={selectedCustomerId}
                            onChange={handleCustomerChange}
                            emptyMessage="No customers found."
                          />

                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase text-slate-500">
                              Customer Details
                            </p>

                            {selectedCustomer ? (
                              <div className="mt-2 space-y-1 text-sm text-slate-700">
                                <p className="font-semibold text-slate-900">
                                  {selectedCustomer.name || "—"}
                                </p>

                                <p>
                                  {selectedCustomer.phone || "No phone"}
                                </p>

                                <p>
                                  {selectedCustomer.email || "No email"}
                                </p>
                              </div>
                            ) : (
                              <p className="mt-2 text-sm text-slate-500">
                                Select a customer to display details.
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <Field label="Customer Name *">
                            <input
                              value={customerName}
                              onChange={(event) =>
                                setCustomerName(event.target.value)
                              }
                              required
                              maxLength={180}
                              placeholder="Enter customer name"
                              className={inputClass}
                            />
                          </Field>

                          <Field label="Phone">
                            <input
                              value={customerPhone}
                              onChange={(event) =>
                                setCustomerPhone(event.target.value)
                              }
                              maxLength={50}
                              placeholder="Enter phone number"
                              className={inputClass}
                            />
                          </Field>

                          <Field label="Email">
                            <input
                              type="email"
                              value={customerEmail}
                              onChange={(event) =>
                                setCustomerEmail(event.target.value)
                              }
                              maxLength={180}
                              placeholder="Enter email address"
                              className={inputClass}
                            />
                          </Field>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-200" />

                    {/* STOCK LOCATION */}

                    <div>
                      <h3 className="mb-4 text-sm font-bold text-slate-900">
                        Inventory Location
                      </h3>

                      {salesLoading ? (
                        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                          Loading available stock...
                        </p>
                      ) : bins.length === 0 ? (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                          No stocked bins found for this product in your
                          accessible warehouses. Sales history remains
                          available below.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <SearchableDropdown
                            label="Warehouse / Rack / Bin"
                            placeholder="Search stock location"
                            options={binOptions}
                            value={selectedBinId}
                            onChange={setSelectedBinId}
                          />

                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase text-slate-500">
                              Available Quantity
                            </p>

                            <p className="mt-2 text-2xl font-bold text-slate-900">
                              {selectedBin
                                ? availableQuantity.toLocaleString()
                                : "—"}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Sellable stock in selected bin
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-200" />

                    {/* SALE DETAILS */}

                    <div>
                      <h3 className="mb-4 text-sm font-bold text-slate-900">
                        Sale Details
                      </h3>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="Quantity *">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            max={availableQuantity || undefined}
                            required
                            value={quantity}
                            onChange={(event) =>
                              setQuantity(event.target.value)
                            }
                            className={inputClass}
                          />

                          <p className="mt-1 text-xs text-slate-500">
                            Available: {availableQuantity}
                          </p>
                        </Field>

                        <Field label="Unit Price *">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={unitPrice}
                            onChange={(event) =>
                              setUnitPrice(event.target.value)
                            }
                            className={inputClass}
                          />
                        </Field>

                        <Field label="Discount">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={discount}
                            onChange={(event) =>
                              setDiscount(event.target.value)
                            }
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      {!integerInputsValid && (
                        <p className="mt-3 text-xs font-medium text-red-600">
                          Enter whole numbers only. Decimal values are not accepted.
                        </p>
                      )}

                      <div className="mt-4">
                        <Field label="Notes">
                          <textarea
                            rows={3}
                            maxLength={5000}
                            value={notes}
                            onChange={(event) =>
                              setNotes(event.target.value)
                            }
                            placeholder="Optional sale notes..."
                            className={inputClass}
                          />
                        </Field>
                      </div>
                    </div>

                    {/* TOTALS */}

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                      <div className="ml-auto max-w-sm space-y-3">
                        <div className="flex items-center justify-between text-sm text-slate-600">
                          <span>Subtotal</span>

                          <span className="font-semibold text-slate-900">
                            {formatMoney(subtotal, selectedProduct.currency)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-sm text-slate-600">
                          <span>Discount</span>

                          <span className="font-semibold text-slate-900">
                            {formatMoney(
                              discountNumber,
                              selectedProduct.currency
                            )}
                          </span>
                        </div>

                        <div className="border-t border-slate-300 pt-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-900">
                              Grand Total
                            </span>

                            <span className="text-2xl font-bold text-slate-900">
                              {formatMoney(total, selectedProduct.currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* SUBMIT */}

                    <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => {
                          setQuantity("1");
                          setDiscount("0");
                          setNotes("");
                        }}
                        disabled={saving}
                        className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Reset Sale Details
                      </button>

                      <button
                        type="submit"
                        disabled={
                          saving ||
                          salesLoading ||
                          bins.length === 0 ||
                          !selectedBinId ||
                          !integerInputsValid ||
                          !Number.isSafeInteger(subtotal) ||
                          discountNumber > subtotal ||
                          quantityNumber > availableQuantity
                        }
                        className="rounded-xl bg-[#102744] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#193958] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {saving ? "Processing Sale..." : "Complete Sale"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>

            {/* SALES HISTORY */}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Sales History
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Recent sales transactions for {selectedProduct.name}.
                    </p>
                  </div>

                  <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                    {filteredSales.length} Records
                  </span>
                </div>

                <div className="mt-4 max-w-md">
                  <input
                    type="text"
                    value={invoiceSearch}
                    onChange={(event) =>
                      setInvoiceSearch(event.target.value)
                    }
                    placeholder="Search invoice, customer or status..."
                    className={inputClass}
                  />
                </div>
              </div>

              {salesLoading ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Loading sales history...
                </div>
              ) : filteredSales.length === 0 ? (
                <div className="p-10 text-center">
                  <h3 className="font-semibold text-slate-800">
                    No Sales Found
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    No matching sales transactions were found.
                  </p>
                </div>
              ) : (
                <>
                  {/* MOBILE SALES CARDS */}

                  <div className="space-y-3 p-4 md:hidden">
                    {filteredSales.map((sale, index) => (
                      <div
                        key={`${sale.id}-${index}`}
                        className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedInvoice(sale)}
                              className="text-left font-bold text-slate-900 hover:text-blue-800 hover:underline"
                            >
                              {sale.invoice_number || `Sale #${sale.id}`}
                            </button>

                            <p className="mt-1 text-xs text-slate-500">
                              {formatDate(sale.sale_date)}
                            </p>
                          </div>

                          <span className="rounded-lg bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                            {sale.status || "Completed"}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-xs text-slate-500">
                              Customer
                            </p>

                            <p className="mt-1 font-medium text-slate-800">
                              {sale.customer_name || "Walk-in Customer"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">
                              Quantity
                            </p>

                            <p className="mt-1 font-medium text-slate-800">
                              {sale.quantity ?? "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">
                              Unit Price
                            </p>

                            <p className="mt-1 font-medium text-slate-800">
                              {formatMoney(
                                sale.unit_price,
                                sale.currency || selectedProduct.currency
                              )}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">
                              Line Total
                            </p>

                            <p className="mt-1 font-bold text-slate-900">
                              {formatMoney(
                                sale.line_total ?? sale.grand_total,
                                sale.currency || selectedProduct.currency
                              )}
                            </p>
                          </div>

                          <div className="col-span-2">
                            <p className="text-xs text-slate-500">
                              Warehouse / Bin
                            </p>

                            <p className="mt-1 font-medium text-slate-800">
                              {sale.warehouse_name || "—"}
                              {sale.bin_code ? ` / ${sale.bin_code}` : ""}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(sale)}
                          className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          View Invoice
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* DESKTOP TABLE */}

                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[950px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-4 font-semibold">
                            Invoice
                          </th>

                          <th className="px-5 py-4 font-semibold">
                            Date
                          </th>

                          <th className="px-5 py-4 font-semibold">
                            Customer
                          </th>

                          <th className="px-5 py-4 text-right font-semibold">
                            Quantity
                          </th>

                          <th className="px-5 py-4 text-right font-semibold">
                            Unit Price
                          </th>

                          <th className="px-5 py-4 text-right font-semibold">
                            Line Total
                          </th>

                          <th className="px-5 py-4 font-semibold">
                            Warehouse / Bin
                          </th>

                          <th className="px-5 py-4 font-semibold">
                            Status
                          </th>

                          <th className="px-5 py-4 text-center font-semibold">
                            Action
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {filteredSales.map((sale, index) => (
                          <tr
                            key={`${sale.id}-${index}`}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => setSelectedInvoice(sale)}
                                className="font-semibold text-slate-900 hover:text-blue-800 hover:underline"
                              >
                                {sale.invoice_number || `#${sale.id}`}
                              </button>
                            </td>

                            <td className="px-5 py-4 text-slate-600">
                              {formatDate(sale.sale_date)}
                            </td>

                            <td className="px-5 py-4 text-slate-700">
                              {sale.customer_name || "Walk-in Customer"}
                            </td>

                            <td className="px-5 py-4 text-right text-slate-700">
                              {sale.quantity ?? "—"}
                            </td>

                            <td className="px-5 py-4 text-right text-slate-700">
                              {formatMoney(
                                sale.unit_price,
                                sale.currency || selectedProduct.currency
                              )}
                            </td>

                            <td className="px-5 py-4 text-right font-bold text-slate-900">
                              {formatMoney(
                                sale.line_total ?? sale.grand_total,
                                sale.currency || selectedProduct.currency
                              )}
                            </td>

                            <td className="px-5 py-4 text-slate-700">
                              {sale.warehouse_name || "—"}
                              {sale.bin_code ? ` / ${sale.bin_code}` : ""}
                            </td>

                            <td className="px-5 py-4">
                              <span className="rounded-lg bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                {sale.status || "Completed"}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-center">
                              <button
                                type="button"
                                onClick={() => setSelectedInvoice(sale)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
              )}
            </section>
          </>
        )}
      </div>

      {/* =====================================================
          INVOICE DETAIL POPUP
      ===================================================== */}

      {selectedInvoice && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInvoice(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-popup-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-[#102744] p-5 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
                  Sales / Invoice Details
                </p>

                <h2
                  id="invoice-popup-title"
                  className="mt-1 text-xl font-bold"
                >
                  {selectedInvoice.invoice_number ||
                    `Sale #${selectedInvoice.id}`}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              {/* INVOICE INFORMATION */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Invoice Number
                  </p>

                  <p className="mt-2 break-all text-base font-bold text-slate-900">
                    {selectedInvoice.invoice_number ||
                      `Sale #${selectedInvoice.id}`}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Sale Date
                  </p>

                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {formatDate(selectedInvoice.sale_date)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Customer
                  </p>

                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {selectedInvoice.customer_name || "Walk-in Customer"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Status
                  </p>

                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {selectedInvoice.status || "Completed"}
                  </p>
                </div>
              </div>

              {/* PRODUCT DETAILS */}

              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Product Details
                </h3>

                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">Product</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedProduct?.name || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">SKU</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedProduct?.sku || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Quantity</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedInvoice.quantity ?? "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Unit Price</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatMoney(
                          selectedInvoice.unit_price,
                          selectedInvoice.currency || selectedProduct?.currency
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* LOCATION */}

              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  Inventory Location
                </h3>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedInvoice.warehouse_name || "—"}
                    {selectedInvoice.bin_code
                      ? ` / ${selectedInvoice.bin_code}`
                      : ""}
                  </p>
                </div>
              </div>

              {/* FINANCIAL DETAILS */}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="mb-4 text-sm font-bold text-slate-900">
                  Invoice Summary
                </h3>

                <div className="ml-auto max-w-sm space-y-3">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-slate-600">Quantity</span>
                    <span className="font-semibold text-slate-900">
                      {selectedInvoice.quantity ?? "—"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-slate-600">Unit Price</span>
                    <span className="font-semibold text-slate-900">
                      {formatMoney(
                        selectedInvoice.unit_price,
                        selectedInvoice.currency || selectedProduct?.currency
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-slate-600">Discount</span>
                    <span className="font-semibold text-slate-900">
                      {formatMoney(
                        selectedInvoice.discount_amount,
                        selectedInvoice.currency || selectedProduct?.currency
                      )}
                    </span>
                  </div>

                  <div className="border-t border-slate-300 pt-3">
                    <div className="flex justify-between gap-3">
                      <span className="font-bold text-slate-900">
                        Total
                      </span>

                      <span className="text-xl font-bold text-slate-900">
                        {formatMoney(
                          selectedInvoice.line_total ??
                            selectedInvoice.grand_total,
                          selectedInvoice.currency || selectedProduct?.currency
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* NOTES */}

              {selectedInvoice.notes && (
                <div>
                  <h3 className="mb-2 text-sm font-bold text-slate-900">
                    Notes
                  </h3>

                  <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
                    {selectedInvoice.notes}
                  </div>
                </div>
              )}

              <div className="flex justify-end border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="rounded-xl bg-[#102744] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#193958]"
                >
                  Close Invoice
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
