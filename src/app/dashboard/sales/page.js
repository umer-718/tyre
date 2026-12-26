"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

/* =========================================================
   HELPERS
========================================================= */

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100";

const buttonClass =
  "inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const sectionClass =
  "rounded-2xl border border-slate-200 bg-white shadow-sm";

function getArray(...values) {
  return values.find(Array.isArray) || [];
}

function getNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatMoney(value, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
    }).format(getNumber(value));
  } catch {
    return String(Math.round(getNumber(value)));
  }
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

function makeRequestKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    (character) => {
      const random = Math.floor(Math.random() * 16);
      const value =
        character === "x" ? random : (random & 3) | 8;

      return value.toString(16);
    }
  );
}

function isWholeNumber(value, minimum = 0) {
  const text = String(value ?? "").trim();

  return (
    /^\d+$/.test(text) &&
    Number.isSafeInteger(Number(text)) &&
    Number(text) >= minimum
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

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

/* =========================================================
   REUSABLE COMPONENTS
========================================================= */

function Field({ label, hint, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

function SectionHeader({ title, description, right }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>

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

function Message({ type = "error", children }) {
  if (!children) return null;

  const styles =
    type === "success"
      ? "border-green-200 bg-green-50 text-green-700"
      : type === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-red-200 bg-red-50 text-red-700";

  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}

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

  const selected = options.find(
    (option) => String(option.value) === String(value)
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return options;

    return options.filter((option) =>
      `${option.label} ${option.searchText || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [options, search]);

  useEffect(() => {
    function handleOutside(event) {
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

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative min-w-0">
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
        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
            : "border-slate-300 bg-white text-slate-800 hover:border-slate-500"
        }`}
      >
        <span className={selected ? "text-slate-800" : "text-slate-400"}>
          {selected?.label || placeholder}
        </span>

        <span className="text-xs text-slate-500">
          {open ? "Close" : "Select"}
        </span>
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-200 p-3">
            <input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Type to search..."
              className={inputClass}
            />
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                {emptyMessage}
              </p>
            ) : (
              filtered.map((option) => (
                <button
                  key={`${option.value}-${option.label}`}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-100 ${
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
   SALES PAGE
========================================================= */

export default function SalesPage() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const [chartAccounts, setChartAccounts] = useState([]);
  const [selectedPaymentAccountId, setSelectedPaymentAccountId] =
    useState("");

  const [chartAccountsLoading, setChartAccountsLoading] =
    useState(false);
  const [chartAccountsError, setChartAccountsError] = useState("");

  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedBinId, setSelectedBinId] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  const [bins, setBins] = useState([]);
  const [sales, setSales] = useState([]);

  /* CUSTOMER STATE */

  const [manualCustomer, setManualCustomer] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const [customerSaving, setCustomerSaving] = useState(false);
  const [customerError, setCustomerError] = useState("");
  const [customerSuccess, setCustomerSuccess] = useState("");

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

  const [summary, setSummary] = useState({
    sale_count: 0,
    units_sold: 0,
    revenue: 0,
  });

  /* =======================================================
     INLINE WAREHOUSE / RACK / BIN STATE
  ======================================================= */

  const [warehouseForm, setWarehouseForm] = useState({
    name: "",
    code: "",
    address: "",
  });

  const [rackForm, setRackForm] = useState({
    warehouseId: "",
    code: "",
    name: "",
  });

  const [binForm, setBinForm] = useState({
    rackId: "",
    code: "",
    name: "",
  });

  const [popupRacks, setPopupRacks] = useState([]);

  /* =======================================================
     INLINE STOCK RECEIVING STATE
  ======================================================= */

  const [stockForm, setStockForm] = useState({
    productId: "",
    warehouseId: "",
    binId: "",
    quantity: "1",
    reference: "",
    notes: "",
  });

  const [stockRacks, setStockRacks] = useState([]);

  const [popupSaving, setPopupSaving] = useState(false);
  const [popupError, setPopupError] = useState("");
  const [popupSuccess, setPopupSuccess] = useState("");

  /* =======================================================
     BARCODE / SKU STATE
  ======================================================= */

  const [skuInput, setSkuInput] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState("");

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);

  /* =======================================================
     PERMISSIONS
  ======================================================= */

  const hasPermission = (moduleKey, action) =>
    permissions.some(
      (permission) =>
        permission.module_key === moduleKey &&
        permission.action === action
    );

  const canView = hasPermission("sales", "view");
  const canCreateSale = hasPermission("sales", "create");

  const canCreateWarehouse = hasPermission("warehouses", "create");
  const canReceiveStock = hasPermission("inventory", "create");

  /* =======================================================
     SELECTED DATA
  ======================================================= */

  const selectedProduct = useMemo(
    () =>
      products.find(
        (product) => String(product.id) === String(selectedProductId)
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
        (customer) => String(customer.id) === String(selectedCustomerId)
      ) || null,
    [customers, selectedCustomerId]
  );

  const availableQuantity = getNumber(selectedBin?.sellable_quantity);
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

  const warehouseOptions = useMemo(
    () =>
      warehouses.map((warehouse) => ({
        value: String(warehouse.id),
        label: `${warehouse.name} (${warehouse.code})`,
        searchText: `${warehouse.name} ${warehouse.code}`,
      })),
    [warehouses]
  );

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: String(product.id),
        label: `${product.name || "Unnamed Product"}${
          product.sku ? ` (${product.sku})` : ""
        }`,
        searchText: `${product.name || ""} ${product.sku || ""} ${
          product.barcode || ""
        } ${product.id}`,
      })),
    [products]
  );

  const binOptions = useMemo(
    () =>
      bins
        .filter(
          (bin) =>
            !selectedWarehouseId ||
            String(bin.warehouse_id) === String(selectedWarehouseId)
        )
        .map((bin) => ({
          value: String(bin.bin_id),
          label: `${bin.warehouse_name || "Warehouse"}${
            bin.rack_name ? ` / ${bin.rack_name}` : ""
          } / ${bin.bin_code || bin.bin_name || `Bin ${bin.bin_id}`} - Available: ${getNumber(
            bin.sellable_quantity
          )}`,
          searchText: `${bin.warehouse_name || ""} ${
            bin.rack_name || ""
          } ${bin.bin_code || ""} ${bin.bin_name || ""}`,
        })),
    [bins, selectedWarehouseId]
  );

  const customerOptions = useMemo(
    () =>
      customers.map((customer) => ({
        value: String(customer.id),
        label: `${customer.name || "Customer"}${
          customer.phone ? ` - ${customer.phone}` : ""
        }`,
        searchText: `${customer.name || ""} ${customer.phone || ""} ${
          customer.email || ""
        }`,
      })),
    [customers]
  );

  const paymentAccountOptions = useMemo(
    () =>
      chartAccounts.map((account) => ({
        value: String(account.id),
        label: `${account.account_code || ""} - ${
          account.account_name || "Unnamed Account"
        }${
          account.account_type ? ` (${account.account_type})` : ""
        }`,
        searchText: [
          account.account_code,
          account.account_name,
          account.account_type,
          account.account_subtype,
        ]
          .filter(Boolean)
          .join(" "),
      })),
    [chartAccounts]
  );

  const filteredSales = useMemo(() => {
    const term = invoiceSearch.trim().toLowerCase();

    if (!term) return sales;

    return sales.filter((sale) =>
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
  }, [sales, invoiceSearch]);

  /* =======================================================
     LOAD CHART OF ACCOUNTS
  ======================================================= */

  const loadChartAccounts = useCallback(async () => {
    setChartAccountsLoading(true);
    setChartAccountsError("");

    try {
      const response = await fetch(
        "/api/chart-of-accounts?status=ACTIVE&purpose=sales_payment&limit=100",
        { cache: "no-store" }
      );

      const data = await readJson(response);

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to load Chart of Accounts."
        );
      }

      const accounts = getArray(data.accounts, data.data);

      const activePostingAccounts = accounts.filter((account) => {
        return (
          Number(account.is_active) === 1 &&
          Number(account.is_group) === 0 &&
          Number(account.is_payment_account) === 1 &&
          String(account.account_type).toUpperCase() === "ASSET"
        );
      });

      setChartAccounts(activePostingAccounts);

      setSelectedPaymentAccountId((current) => {
        const exists = activePostingAccounts.some(
          (account) => String(account.id) === String(current)
        );

        return exists ? current : "";
      });

      if (activePostingAccounts.length === 0) {
        setChartAccountsError(
          "No eligible payment accounts returned. Check the Chart of Accounts settings."
        );
      }
    } catch (err) {
      setChartAccounts([]);
      setSelectedPaymentAccountId("");
      setChartAccountsError(
        err.message || "Unable to load Chart of Accounts."
      );
    } finally {
      setChartAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChartAccounts();
  }, [loadChartAccounts]);

  /* =======================================================
     LOAD MAIN DATA
  ======================================================= */

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        productsResponse,
        permissionsResponse,
        customersResponse,
        warehousesResponse,
      ] = await Promise.all([
        fetch("/api/sales", { cache: "no-store" }),
        fetch("/api/permissions/current", { cache: "no-store" }),
        fetch("/api/customers", { cache: "no-store" }),
        fetch("/api/warehouses", { cache: "no-store" }),
      ]);

      const [
        productsData,
        permissionsData,
        customersData,
        warehousesData,
      ] = await Promise.all([
        readJson(productsResponse),
        readJson(permissionsResponse),
        readJson(customersResponse),
        readJson(warehousesResponse),
      ]);

      if (!productsResponse.ok || !productsData.success) {
        throw new Error(productsData.message || "Unable to load products.");
      }

      if (!permissionsResponse.ok) {
        throw new Error(
          permissionsData.message || "Unable to load permissions."
        );
      }

      if (!customersResponse.ok || !customersData.success) {
        throw new Error(customersData.message || "Unable to load customers.");
      }

      if (!warehousesResponse.ok || !warehousesData.success) {
        throw new Error(
          warehousesData.message || "Unable to load warehouses."
        );
      }

      const productList = sortNewestFirst(
        getArray(productsData.products)
      );

      const customerList = getArray(customersData.customers).filter(
        (customer) =>
          customer.is_active === true ||
          Number(customer.is_active) === 1
      );

      const warehouseList = getArray(warehousesData.warehouses).filter(
        (warehouse) =>
          warehouse.is_active === true ||
          Number(warehouse.is_active) === 1
      );

      setProducts(productList);
      setCustomers(customerList);
      setWarehouses(warehouseList);

      setPermissions(
        Array.isArray(permissionsData)
          ? permissionsData
          : getArray(
              permissionsData.permissions,
              permissionsData.data
            )
      );

      setSelectedWarehouseId((current) => {
        if (
          current &&
          warehouseList.some(
            (item) => String(item.id) === String(current)
          )
        ) {
          return current;
        }

        return "";
      });

      setSelectedProductId((current) => {
        if (
          current &&
          productList.some(
            (item) => String(item.id) === String(current)
          )
        ) {
          return current;
        }

        return "";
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
     LOAD PRODUCT STOCK AND SALES HISTORY
  ======================================================= */

  const loadSalesData = useCallback(async (productId) => {
    if (!productId) {
      setBins([]);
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

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load product stock and sales."
        );
      }

      const configuredSalePrice = Number(
        data.product?.active_sale_price ??
          data.product?.retail_price ??
          data.product?.regular_price ??
          0
      );

      setUnitPrice(
        Number.isSafeInteger(configuredSalePrice) &&
          configuredSalePrice >= 0
          ? String(configuredSalePrice)
          : ""
      );

      const nextBins = getArray(data.bins, data.stockBins);
      const nextSales = sortNewestFirst(
        getArray(data.sales, data.history)
      );

      setBins(nextBins);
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

        return exists ? current : "";
      });
    } catch (err) {
      setSalesError(
        err.message || "Unable to load product sales information."
      );
      setBins([]);
      setSales([]);
    } finally {
      setSalesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedProductId) {
      setBins([]);
      setSales([]);
      setSelectedBinId("");

      setSummary({
        sale_count: 0,
        units_sold: 0,
        revenue: 0,
      });

      return;
    }

    setSelectedBinId("");
    setSelectedCustomerId("");
    setManualCustomer(false);

    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setCustomerError("");
    setCustomerSuccess("");

    setQuantity("1");
    setDiscount("0");
    setNotes("");

    setSuccess("");
    setSalesError("");
    setSelectedInvoice(null);

    setUnitPrice("");

    loadSalesData(selectedProductId);
  }, [selectedProductId, products, loadSalesData]);

  /* =======================================================
     WAREHOUSE SELECTION
  ======================================================= */

  function handleWarehouseChange(value) {
    setSelectedWarehouseId(value);
    setSelectedBinId("");
    setSalesError("");
  }

  /* =======================================================
     SKU / BARCODE SEARCH
  ======================================================= */

  function findProductBySku(value) {
    const term = String(value || "").trim().toLowerCase();

    if (!term) {
      setSalesError("Enter a product SKU or barcode.");
      return;
    }

    const product = products.find(
      (item) =>
        String(item.sku || "").trim().toLowerCase() === term ||
        String(item.barcode || "").trim().toLowerCase() === term
    );

    if (!product) {
      setSalesError(`No product found for SKU/barcode: ${term}`);
      return;
    }

    setSelectedProductId(String(product.id));
    setSkuInput(product.sku || product.barcode || "");
    setSalesError("");
    setSuccess(`Product selected: ${product.name}`);
  }

  function handleSkuKeyDown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      findProductBySku(skuInput);
    }
  }

  /* =======================================================
     BARCODE CAMERA SCANNER
  ======================================================= */

  const stopScanner = useCallback(() => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setScannerOpen(false);
  }, []);

  useEffect(() => {
    if (!scannerOpen) return;

    let cancelled = false;

    async function startScanner() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera access is not supported. Use the manual SKU field or a USB barcode scanner."
          );
        }

        if (!("BarcodeDetector" in window)) {
          throw new Error(
            "This browser does not support camera barcode detection. Use the manual SKU field or a USB barcode scanner."
          );
        }

        const detector = new window.BarcodeDetector({
          formats: [
            "ean_13",
            "ean_8",
            "upc_a",
            "upc_e",
            "code_128",
            "code_39",
            "qr_code",
          ],
        });

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        scanTimerRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) {
            return;
          }

          try {
            const results = await detector.detect(videoRef.current);

            if (results.length > 0) {
              const code = results[0].rawValue;

              if (code) {
                setSkuInput(code);
                stopScanner();
                findProductBySku(code);
              }
            }
          } catch {
            // Continue scanning when a frame cannot be detected.
          }
        }, 350);
      } catch (err) {
        setScannerError(
          err.message || "Unable to start barcode scanner."
        );
      }
    }

    startScanner();

    return () => {
      cancelled = true;

      if (scanTimerRef.current) {
        clearInterval(scanTimerRef.current);
        scanTimerRef.current = null;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [scannerOpen, stopScanner]);

  /* =======================================================
     CUSTOMER
  ======================================================= */

  function handleCustomerChange(value) {
    setSelectedCustomerId(value);
    setCustomerError("");
    setCustomerSuccess("");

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
    setCustomerError("");
    setCustomerSuccess("");
  }

  function useSavedCustomer() {
    setManualCustomer(false);
    setSelectedCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setCustomerError("");
    setCustomerSuccess("");
  }

  /* =======================================================
     SAVE NEW CUSTOMER
  ======================================================= */

  async function handleSaveCustomer() {
    if (!canCreateSale) {
      setCustomerError(
        "You do not have Sales create permission to save a customer here."
      );
      return;
    }

    const name = customerName.trim();
    const phone = customerPhone.trim();
    const email = customerEmail.trim();

    if (!name) {
      setCustomerError("Enter the customer name.");
      return;
    }

    if (name.length > 180) {
      setCustomerError("Customer name cannot exceed 180 characters.");
      return;
    }

    if (phone.length > 50) {
      setCustomerError("Customer phone cannot exceed 50 characters.");
      return;
    }

    if (email.length > 180) {
      setCustomerError("Customer email cannot exceed 180 characters.");
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setCustomerError("Enter a valid customer email address.");
      return;
    }

    setCustomerSaving(true);
    setCustomerError("");
    setCustomerSuccess("");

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

      const data = await readJson(response);

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to save customer.");
      }

      const savedCustomer =
        data.customer ||
        data.data?.customer ||
        data.data ||
        null;

      if (!savedCustomer?.id) {
        throw new Error(
          "Customer may have been saved, but the API did not return the customer ID. Check the customers API response."
        );
      }

      const normalizedCustomer = {
        ...savedCustomer,
        id: savedCustomer.id,
        name: savedCustomer.name || name,
        phone: savedCustomer.phone || phone,
        email: savedCustomer.email || email,
        is_active:
          savedCustomer.is_active === undefined
            ? 1
            : savedCustomer.is_active,
      };

      setCustomers((current) => {
        const exists = current.some(
          (customer) =>
            String(customer.id) === String(normalizedCustomer.id)
        );

        if (exists) {
          return current.map((customer) =>
            String(customer.id) === String(normalizedCustomer.id)
              ? normalizedCustomer
              : customer
          );
        }

        return [normalizedCustomer, ...current];
      });

      setSelectedCustomerId(String(normalizedCustomer.id));
      setCustomerName(normalizedCustomer.name);
      setCustomerPhone(normalizedCustomer.phone || "");
      setCustomerEmail(normalizedCustomer.email || "");

      setManualCustomer(false);
      setCustomerSuccess(
        data.message || "Customer saved successfully and selected for this sale."
      );
    } catch (err) {
      setCustomerError(err.message || "Unable to save customer.");
    } finally {
      setCustomerSaving(false);
    }
  }

  /* =======================================================
     CREATE SALE
  ======================================================= */

  async function handleSubmitSale(event) {
    event.preventDefault();

    if (!selectedWarehouseId) {
      setSalesError("Select a warehouse first.");
      return;
    }

    if (!selectedProduct) {
      setSalesError("Please select a product.");
      return;
    }

    if (!canCreateSale) {
      setSalesError("You do not have Sales create permission.");
      return;
    }

    if (!selectedBin) {
      setSalesError("Select a valid stock bin.");
      return;
    }

    if (
      String(selectedBin.warehouse_id) !==
      String(selectedWarehouseId)
    ) {
      setSalesError(
        "The selected bin does not belong to this warehouse."
      );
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
      setSalesError("Discount cannot exceed the sale subtotal.");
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
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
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

    if (!selectedPaymentAccountId) {
      setSalesError(
        "Select a payment account from Chart of Accounts."
      );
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

        paymentAccountId: String(selectedPaymentAccountId),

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

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to complete sale.");
      }

      setSuccess(data.message || "Sale completed successfully.");

      setQuantity("1");
      setDiscount("0");
      setNotes("");

      setSelectedCustomerId("");
      setManualCustomer(false);

      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setCustomerError("");
      setCustomerSuccess("");

      await loadSalesData(selectedProduct.id);
    } catch (err) {
      setSalesError(err.message || "Unable to complete sale.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     LOAD RACKS
  ======================================================= */

  async function loadRacks(warehouseId, target = "popup") {
    if (!warehouseId) {
      if (target === "stock") {
        setStockRacks([]);
      } else {
        setPopupRacks([]);
      }

      return;
    }

    try {
      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(
          warehouseId
        )}`,
        { cache: "no-store" }
      );

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load racks.");
      }

      const list = getArray(data.racks);

      if (target === "stock") {
        setStockRacks(list);
      } else {
        setPopupRacks(list);
      }
    } catch (err) {
      setPopupError(err.message || "Unable to load racks.");
    }
  }

  useEffect(() => {
    if (rackForm.warehouseId) {
      loadRacks(rackForm.warehouseId, "popup");
    } else {
      setPopupRacks([]);
    }
  }, [rackForm.warehouseId]);

  useEffect(() => {
    if (stockForm.warehouseId) {
      loadRacks(stockForm.warehouseId, "stock");
    } else {
      setStockRacks([]);
    }
  }, [stockForm.warehouseId]);

  /* =======================================================
     CREATE WAREHOUSE
  ======================================================= */

  async function handleCreateWarehouse(event) {
    event.preventDefault();

    if (!canCreateWarehouse) {
      setPopupError(
        "You do not have permission to create warehouses."
      );
      return;
    }

    if (!warehouseForm.name.trim() || !warehouseForm.code.trim()) {
      setPopupError("Warehouse name and code are required.");
      return;
    }

    setPopupSaving(true);
    setPopupError("");
    setPopupSuccess("");

    try {
      const response = await fetch("/api/warehouses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: warehouseForm.name.trim(),
          code: warehouseForm.code.trim().toUpperCase(),
          address: warehouseForm.address.trim(),
        }),
      });

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create warehouse.");
      }

      const created = data.warehouse;

      setPopupSuccess(
        data.message || "Warehouse created successfully."
      );

      await loadData();

      if (created?.id) {
        const newId = String(created.id);

        setSelectedWarehouseId(newId);

        setRackForm((current) => ({
          ...current,
          warehouseId: newId,
        }));

        setStockForm((current) => ({
          ...current,
          warehouseId: newId,
        }));
      }

      setWarehouseForm({
        name: "",
        code: "",
        address: "",
      });
    } catch (err) {
      setPopupError(err.message || "Unable to create warehouse.");
    } finally {
      setPopupSaving(false);
    }
  }

  /* =======================================================
     CREATE RACK
  ======================================================= */

  async function handleCreateRack(event) {
    event.preventDefault();

    if (!canCreateWarehouse) {
      setPopupError("You do not have permission to create racks.");
      return;
    }

    if (!rackForm.warehouseId) {
      setPopupError("Select a warehouse.");
      return;
    }

    if (!rackForm.code.trim() || !rackForm.name.trim()) {
      setPopupError("Rack code and rack name are required.");
      return;
    }

    setPopupSaving(true);
    setPopupError("");
    setPopupSuccess("");

    try {
      const response = await fetch("/api/warehouse-locations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          warehouseId: String(rackForm.warehouseId),
          code: rackForm.code.trim().toUpperCase(),
          name: rackForm.name.trim(),
        }),
      });

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create rack.");
      }

      setPopupSuccess(data.message || "Rack created successfully.");

      await loadRacks(rackForm.warehouseId, "popup");
      await loadData();

      if (data.rack?.id) {
        setBinForm((current) => ({
          ...current,
          rackId: String(data.rack.id),
        }));
      }

      setRackForm((current) => ({
        ...current,
        code: "",
        name: "",
      }));
    } catch (err) {
      setPopupError(err.message || "Unable to create rack.");
    } finally {
      setPopupSaving(false);
    }
  }

  /* =======================================================
     CREATE BIN
  ======================================================= */

  async function handleCreateBin(event) {
    event.preventDefault();

    if (!canCreateWarehouse) {
      setPopupError("You do not have permission to create bins.");
      return;
    }

    if (!binForm.rackId) {
      setPopupError("Select a rack.");
      return;
    }

    if (!binForm.code.trim() || !binForm.name.trim()) {
      setPopupError("Bin code and bin name are required.");
      return;
    }

    setPopupSaving(true);
    setPopupError("");
    setPopupSuccess("");

    try {
      const response = await fetch("/api/warehouse-locations/bins", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rackId: String(binForm.rackId),
          code: binForm.code.trim().toUpperCase(),
          name: binForm.name.trim(),
        }),
      });

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to create bin.");
      }

      setPopupSuccess(data.message || "Bin created successfully.");

      await loadRacks(rackForm.warehouseId, "popup");

      setBinForm((current) => ({
        ...current,
        code: "",
        name: "",
      }));
    } catch (err) {
      setPopupError(err.message || "Unable to create bin.");
    } finally {
      setPopupSaving(false);
    }
  }

  /* =======================================================
     STOCK RECEIVING
  ======================================================= */

  const stockSelectedRack = stockRacks.find((rack) =>
    getArray(rack.bins).some(
      (bin) => String(bin.id) === String(stockForm.binId)
    )
  );

  const stockBinOptions = useMemo(() => {
    const result = [];

    for (const rack of stockRacks) {
      for (const bin of getArray(rack.bins)) {
        if (
          bin.is_active === false ||
          Number(bin.is_active) === 0
        ) {
          continue;
        }

        result.push({
          value: String(bin.id),
          label: `${rack.name || rack.code} / ${
            bin.name || bin.code
          } (${bin.code})`,
          searchText: `${rack.name} ${rack.code} ${bin.name} ${bin.code}`,
        });
      }
    }

    return result;
  }, [stockRacks]);

  async function handleReceiveStock(event) {
    event.preventDefault();

    if (!canReceiveStock) {
      setPopupError(
        "You do not have Inventory create permission."
      );
      return;
    }

    if (!stockForm.productId) {
      setPopupError("Select a product.");
      return;
    }

    if (!stockForm.warehouseId) {
      setPopupError("Select a warehouse.");
      return;
    }

    if (!stockForm.binId) {
      setPopupError("Select a rack and bin.");
      return;
    }

    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(
        String(stockForm.quantity).trim()
      ) ||
      Number(stockForm.quantity) <= 0
    ) {
      setPopupError(
        "Enter a quantity greater than zero with up to 3 decimal places."
      );
      return;
    }

    setPopupSaving(true);
    setPopupError("");
    setPopupSuccess("");

    try {
      const response = await fetch("/api/inventory/receive", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: String(stockForm.productId),
          warehouseId: String(stockForm.warehouseId),
          binId: String(stockForm.binId),
          quantity: String(stockForm.quantity),
          requestKey: makeRequestKey(),
          reference: stockForm.reference.trim(),
          notes: stockForm.notes.trim(),
        }),
      });

      const data = await readJson(response);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to receive stock.");
      }

      setPopupSuccess(
        data.message || "Stock received successfully."
      );

      const receivedProductId = String(stockForm.productId);
      const receivedWarehouseId = String(stockForm.warehouseId);

      await loadData();

      setSelectedWarehouseId(receivedWarehouseId);

      if (String(selectedProductId) === receivedProductId) {
        await loadSalesData(receivedProductId);
      } else {
        setSelectedProductId(receivedProductId);
      }

      setStockForm((current) => ({
        ...current,
        quantity: "1",
        reference: "",
        notes: "",
      }));
    } catch (err) {
      setPopupError(err.message || "Unable to receive stock.");
    } finally {
      setPopupSaving(false);
    }
  }

  /* =======================================================
     REFRESH
  ======================================================= */

  async function refreshAll() {
    await Promise.all([
      loadData(),
      loadChartAccounts(),
      selectedProductId
        ? loadSalesData(selectedProductId)
        : Promise.resolve(),
    ]);
  }

  /* =======================================================
     CLEAN UP CAMERA
  ======================================================= */

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) {
        clearInterval(scanTimerRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  /* =======================================================
     LOADING / ERROR / ACCESS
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
            className={`${buttonClass} mt-5`}
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  if (!canView) {
    return (
      <main className="min-h-screen bg-slate-50 p-5">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Sales Access Restricted
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            You need Sales view permission to access this page.
          </p>

          <Link href="/dashboard" className={`${buttonClass} mt-5`}>
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  /* =========================================================
     MAIN PAGE
  ========================================================= */

  return (
    <main className="min-h-screen bg-slate-50 p-3 sm:p-5 lg:p-6">
      <div className="mx-auto max-w-7xl space-y-5">

        {/* PAGE HEADER */}

        <div>
          <Link href="/dashboard" className={secondaryButtonClass}>
            Back to Dashboard
          </Link>
        </div>

        {/* =================================================
            CREATE SALE - FIRST SECTION
        ================================================= */}

        <section className={`${sectionClass} overflow-visible`}>
          <div className="border-b border-slate-200 p-5 sm:p-6">
            <h2 className="text-xl font-bold text-slate-900">
              Create Sale
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Complete all sale information below. Your selected warehouse,
              product, customer, stock location, payment account, and total
              remain together in one form.
            </p>
          </div>

          <div className="p-4 sm:p-6">
            {!canCreateSale ? (
              <Message type="warning">
                You have Sales view permission but do not have Sales create permission.
              </Message>
            ) : (
              <form onSubmit={handleSubmitSale} className="space-y-6">

                {/* PRODUCT AND WAREHOUSE */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <h3 className="mb-4 font-bold text-slate-900">
                    Sale Product and Warehouse
                  </h3>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <SearchableDropdown
                      label="Warehouse *"
                      placeholder="Select warehouse"
                      options={warehouseOptions}
                      value={selectedWarehouseId}
                      onChange={handleWarehouseChange}
                    />

                    <SearchableDropdown
                      label="Product *"
                      placeholder={
                        selectedWarehouseId
                          ? "Search product by name or SKU"
                          : "Select warehouse first"
                      }
                      options={productOptions}
                      value={selectedProductId}
                      onChange={setSelectedProductId}
                      disabled={!selectedWarehouseId}
                    />
                  </div>

                  {/* ALIGNED SKU / BARCODE SEARCH */}

                  <div className="mt-4 grid grid-cols-1 gap-3">
  <Field
    label="SKU / Barcode Search"
    hint="Enter a SKU or barcode and press Enter, or use the button below."
  >
    <input
      value={skuInput}
      onChange={(event) => {
        setSkuInput(event.target.value);
        setSalesError("");
      }}
      onKeyDown={handleSkuKeyDown}
      placeholder="Enter product SKU or barcode"
      className={inputClass}
    />
  </Field>

  <button
    type="button"
    onClick={() => findProductBySku(skuInput)}
    className={`${buttonClass} h-[46px] w-full`}
  >
    Find Product
  </button>
</div>

                  {scannerOpen && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-slate-900">
                            Barcode Scanner
                          </h4>

                          <p className="mt-1 text-xs text-slate-500">
                            Point the camera at the product barcode.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={stopScanner}
                          className={secondaryButtonClass}
                        >
                          Stop Scanner
                        </button>
                      </div>

                      <video
                        ref={videoRef}
                        muted
                        playsInline
                        className="max-h-64 w-full rounded-xl bg-black object-contain"
                      />

                      {scannerError && (
                        <div className="mt-3">
                          <Message>{scannerError}</Message>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedProduct && (
                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-slate-500">Product</p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {selectedProduct.name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">SKU</p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {selectedProduct.sku || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Regular Price
                        </p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {formatMoney(
                            selectedProduct.regular_price,
                            selectedProduct.currency
                          )}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* CUSTOMER */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Customer Information
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Choose an existing customer or create and save a new customer.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={useSavedCustomer}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                          !manualCustomer
                            ? "border-slate-800 bg-slate-800 text-white"
                            : "border-slate-300 bg-white text-slate-600"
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
                            : "border-slate-300 bg-white text-slate-600"
                        }`}
                      >
                        New Customer
                      </button>
                    </div>
                  </div>

                  {!manualCustomer ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <SearchableDropdown
                        label="Customer *"
                        placeholder="Search and select customer"
                        options={customerOptions}
                        value={selectedCustomerId}
                        onChange={handleCustomerChange}
                        emptyMessage="No active customers available."
                      />

                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Customer Details
                        </p>

                        {selectedCustomer ? (
                          <div className="mt-2 space-y-1 text-sm text-slate-700">
                            <p className="font-semibold text-slate-900">
                              {selectedCustomer.name || "—"}
                            </p>

                            <p>{selectedCustomer.phone || "No phone"}</p>
                            <p>{selectedCustomer.email || "No email"}</p>
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-slate-500">
                            Select a customer to display their details.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <Field label="Customer Name *">
                          <input
                            value={customerName}
                            onChange={(event) => {
                              setCustomerName(event.target.value);
                              setCustomerError("");
                              setCustomerSuccess("");
                            }}
                            required
                            maxLength={180}
                            placeholder="Customer name"
                            className={inputClass}
                          />
                        </Field>

                        <Field label="Phone">
                          <input
                            value={customerPhone}
                            onChange={(event) => {
                              setCustomerPhone(event.target.value);
                              setCustomerError("");
                              setCustomerSuccess("");
                            }}
                            maxLength={50}
                            placeholder="Phone number"
                            className={inputClass}
                          />
                        </Field>

                        <Field label="Email">
                          <input
                            type="email"
                            value={customerEmail}
                            onChange={(event) => {
                              setCustomerEmail(event.target.value);
                              setCustomerError("");
                              setCustomerSuccess("");
                            }}
                            maxLength={180}
                            placeholder="Email address"
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      {customerError && (
                        <Message>{customerError}</Message>
                      )}

                      {customerSuccess && (
                        <Message type="success">
                          {customerSuccess}
                        </Message>
                      )}

                      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-500">
                          Save this customer to reuse them in future sales.
                        </p>

                        <div className="flex flex-col-reverse gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={useSavedCustomer}
                            disabled={customerSaving}
                            className={secondaryButtonClass}
                          >
                            Cancel
                          </button>

                          <button
                            type="button"
                            onClick={handleSaveCustomer}
                            disabled={customerSaving || !customerName.trim()}
                            className={buttonClass}
                          >
                            {customerSaving
                              ? "Saving Customer..."
                              : "Save Customer"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* STOCK LOCATION */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <h3 className="mb-4 font-bold text-slate-900">
                    Stock Location
                  </h3>

                  {!selectedWarehouseId ? (
                    <Message type="warning">
                      Select a warehouse first.
                    </Message>
                  ) : !selectedProduct ? (
                    <Message type="warning">
                      Select a product to load its available stock.
                    </Message>
                  ) : salesLoading ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      Loading available stock...
                    </p>
                  ) : binOptions.length === 0 ? (
                    <Message type="warning">
                      No stocked bins found for this product in the selected warehouse.
                      Use the Receive Stock section below to add stock to a rack and bin.
                    </Message>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <SearchableDropdown
                        label="Rack / Bin *"
                        placeholder="Select stock bin"
                        options={binOptions}
                        value={selectedBinId}
                        onChange={setSelectedBinId}
                      />

                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-500">
                          Available Quantity
                        </p>

                        <p className="mt-2 text-2xl font-bold text-slate-900">
                          {selectedBin
                            ? availableQuantity.toLocaleString()
                            : "—"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Sellable quantity in the selected bin.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* PAYMENT AND SALE DETAILS */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <SectionHeader
                    title="Payment and Sale Details"
                    description="Select the payment account and enter the sale quantity, price, and discount."
                    right={
                      <button
                        type="button"
                        onClick={loadChartAccounts}
                        disabled={chartAccountsLoading}
                        className={secondaryButtonClass}
                      >
                        {chartAccountsLoading
                          ? "Refreshing..."
                          : "Refresh Accounts"}
                      </button>
                    }
                  />

                  <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <SearchableDropdown
                      label="Payment Account *"
                      placeholder={
                        chartAccountsLoading
                          ? "Loading accounts..."
                          : "Search and select account"
                      }
                      options={paymentAccountOptions}
                      value={selectedPaymentAccountId}
                      onChange={setSelectedPaymentAccountId}
                      disabled={chartAccountsLoading}
                      emptyMessage="No active posting accounts found."
                    />

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        Selected Payment Account
                      </p>

                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {paymentAccountOptions.find(
                          (account) =>
                            String(account.value) ===
                            String(selectedPaymentAccountId)
                        )?.label || "No account selected"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Active payment accounts are loaded from Chart of Accounts.
                      </p>
                    </div>
                  </div>

                  {chartAccountsError && (
                    <div className="mb-4">
                      <Message>{chartAccountsError}</Message>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Field
                      label="Quantity *"
                      hint={`Available stock: ${availableQuantity}`}
                    >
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

                  <div className="mt-4">
                    <Field label="Sale Notes">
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

                {/* TOTAL SUMMARY */}

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
                  <h3 className="mb-4 font-bold text-slate-900">
                    Sale Summary
                  </h3>

                  <div className="ml-auto max-w-md space-y-3">
                    <div className="flex justify-between gap-4 text-sm text-slate-600">
                      <span>Product</span>

                      <span className="text-right font-semibold text-slate-900">
                        {selectedProduct?.name || "Not selected"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4 text-sm text-slate-600">
                      <span>Quantity</span>

                      <span className="font-semibold text-slate-900">
                        {quantityNumber}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4 text-sm text-slate-600">
                      <span>Subtotal</span>

                      <span className="font-semibold text-slate-900">
                        {formatMoney(
                          subtotal,
                          selectedProduct?.currency || "USD"
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4 text-sm text-slate-600">
                      <span>Discount</span>

                      <span className="font-semibold text-slate-900">
                        {formatMoney(
                          discountNumber,
                          selectedProduct?.currency || "USD"
                        )}
                      </span>
                    </div>

                    <div className="border-t border-slate-300 pt-4">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-base font-bold text-slate-900">
                          Grand Total
                        </span>

                        <span className="text-2xl font-bold text-slate-900">
                          {formatMoney(
                            total,
                            selectedProduct?.currency || "USD"
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SALE MESSAGES */}

                {salesError && <Message>{salesError}</Message>}

                {success && (
                  <Message type="success">{success}</Message>
                )}

                {/* SALE ACTIONS */}

                <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setQuantity("1");
                      setDiscount("0");
                      setNotes("");
                      setSalesError("");
                    }}
                    disabled={saving}
                    className={secondaryButtonClass}
                  >
                    Reset Sale Details
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      salesLoading ||
                      !selectedWarehouseId ||
                      !selectedProduct ||
                      !selectedBin ||
                      !integerInputsValid ||
                      !Number.isSafeInteger(subtotal) ||
                      discountNumber > subtotal ||
                      quantityNumber > availableQuantity
                    }
                    className={buttonClass}
                  >
                    {saving ? "Processing Sale..." : "Complete Sale"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* =================================================
            WAREHOUSE AND STOCK MANAGEMENT - SECOND SECTION
        ================================================= */}

        {(canCreateWarehouse || canReceiveStock) && (
          <section className={`${sectionClass} p-5 sm:p-6`}>
            <SectionHeader
              title="Warehouse and Stock Management"
              description="Create storage locations and receive inventory before making a sale."
            />

            {popupError && (
              <div className="mb-4">
                <Message>{popupError}</Message>
              </div>
            )}

            {popupSuccess && (
              <div className="mb-4">
                <Message type="success">{popupSuccess}</Message>
              </div>
            )}

            {canCreateWarehouse && (
              <div className="space-y-5">
                {/* CREATE WAREHOUSE */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <h3 className="font-bold text-slate-900">
                    Create Warehouse
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Add a new warehouse to your inventory locations.
                  </p>

                  <form
                    onSubmit={handleCreateWarehouse}
                    className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3"
                  >
                    <Field label="Warehouse Name *">
                      <input
                        required
                        value={warehouseForm.name}
                        onChange={(event) =>
                          setWarehouseForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        placeholder="Example: Main Warehouse"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Warehouse Code *">
                      <input
                        required
                        value={warehouseForm.code}
                        onChange={(event) =>
                          setWarehouseForm((current) => ({
                            ...current,
                            code: event.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Example: MAIN"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Address">
                      <input
                        value={warehouseForm.address}
                        onChange={(event) =>
                          setWarehouseForm((current) => ({
                            ...current,
                            address: event.target.value,
                          }))
                        }
                        placeholder="Warehouse address"
                        className={inputClass}
                      />
                    </Field>

                    <div className="md:col-span-3">
                      <button
                        type="submit"
                        disabled={popupSaving}
                        className={buttonClass}
                      >
                        {popupSaving
                          ? "Creating Warehouse..."
                          : "Create Warehouse"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* CREATE RACK */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <h3 className="font-bold text-slate-900">
                    Create Rack
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Select a warehouse and add a rack inside it.
                  </p>

                  <form
                    onSubmit={handleCreateRack}
                    className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3"
                  >
                    <SearchableDropdown
                      label="Warehouse *"
                      placeholder="Select warehouse"
                      options={warehouseOptions}
                      value={rackForm.warehouseId}
                      onChange={(value) => {
                        setRackForm((current) => ({
                          ...current,
                          warehouseId: value,
                        }));

                        setBinForm({
                          rackId: "",
                          code: "",
                          name: "",
                        });
                      }}
                    />

                    <Field label="Rack Code *">
                      <input
                        required
                        value={rackForm.code}
                        onChange={(event) =>
                          setRackForm((current) => ({
                            ...current,
                            code: event.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Example: RACK-A"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Rack Name *">
                      <input
                        required
                        value={rackForm.name}
                        onChange={(event) =>
                          setRackForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        placeholder="Example: Tyre Rack A"
                        className={inputClass}
                      />
                    </Field>

                    <div className="md:col-span-3">
                      <button
                        type="submit"
                        disabled={popupSaving || !rackForm.warehouseId}
                        className={buttonClass}
                      >
                        {popupSaving ? "Creating Rack..." : "Create Rack"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* CREATE BIN */}

                <div className="rounded-xl border border-slate-200 p-4 sm:p-5">
                  <h3 className="font-bold text-slate-900">
                    Create Bin
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Add a bin inside an existing rack.
                  </p>

                  <form
                    onSubmit={handleCreateBin}
                    className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3"
                  >
                    <SearchableDropdown
                      label="Rack *"
                      placeholder={
                        rackForm.warehouseId
                          ? "Select rack"
                          : "Select warehouse first"
                      }
                      options={popupRacks.map((rack) => ({
                        value: String(rack.id),
                        label: `${rack.name} (${rack.code})`,
                        searchText: `${rack.name} ${rack.code}`,
                      }))}
                      value={binForm.rackId}
                      onChange={(value) =>
                        setBinForm((current) => ({
                          ...current,
                          rackId: value,
                        }))
                      }
                      disabled={!rackForm.warehouseId}
                      emptyMessage="No racks found. Create a rack first."
                    />

                    <Field label="Bin Code *">
                      <input
                        required
                        value={binForm.code}
                        onChange={(event) =>
                          setBinForm((current) => ({
                            ...current,
                            code: event.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Example: BIN-001"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Bin Name *">
                      <input
                        required
                        value={binForm.name}
                        onChange={(event) =>
                          setBinForm((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        placeholder="Example: Front Storage"
                        className={inputClass}
                      />
                    </Field>

                    <div className="md:col-span-3">
                      <button
                        type="submit"
                        disabled={popupSaving || !binForm.rackId}
                        className={buttonClass}
                      >
                        {popupSaving ? "Creating Bin..." : "Create Bin"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* RECEIVE STOCK */}

            {canReceiveStock && (
              <div className="mt-5 rounded-xl border border-slate-200 p-4 sm:p-5">
                <h3 className="font-bold text-slate-900">
                  Receive Stock
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Add inventory to a product and its selected warehouse, rack, and bin.
                  Stock receipts are recorded in inventory movements.
                </p>

                <form
                  onSubmit={handleReceiveStock}
                  className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
                >
                  <SearchableDropdown
                    label="Product *"
                    placeholder="Search product by name or SKU"
                    options={productOptions}
                    value={stockForm.productId}
                    onChange={(value) =>
                      setStockForm((current) => ({
                        ...current,
                        productId: value,
                      }))
                    }
                  />

                  <SearchableDropdown
                    label="Warehouse *"
                    placeholder="Select warehouse"
                    options={warehouseOptions}
                    value={stockForm.warehouseId}
                    onChange={(value) =>
                      setStockForm((current) => ({
                        ...current,
                        warehouseId: value,
                        binId: "",
                      }))
                    }
                  />

                  <SearchableDropdown
                    label="Rack / Bin *"
                    placeholder={
                      stockForm.warehouseId
                        ? "Select rack and bin"
                        : "Select warehouse first"
                    }
                    options={stockBinOptions}
                    value={stockForm.binId}
                    onChange={(value) =>
                      setStockForm((current) => ({
                        ...current,
                        binId: value,
                      }))
                    }
                    disabled={!stockForm.warehouseId}
                    emptyMessage="No active bins found. Create a rack and bin first."
                  />

                  <Field label="Quantity *">
                    <input
                      type="number"
                      min="1"
                      max="99999999999"
                      step="1"
                      required
                      value={stockForm.quantity}
                      onChange={(event) =>
                        setStockForm((current) => ({
                          ...current,
                          quantity: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Reference">
                    <input
                      value={stockForm.reference}
                      onChange={(event) =>
                        setStockForm((current) => ({
                          ...current,
                          reference: event.target.value,
                        }))
                      }
                      maxLength={150}
                      placeholder="Purchase order or receipt reference"
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Notes">
                    <input
                      value={stockForm.notes}
                      onChange={(event) =>
                        setStockForm((current) => ({
                          ...current,
                          notes: event.target.value,
                        }))
                      }
                      maxLength={5000}
                      placeholder="Optional receiving notes"
                      className={inputClass}
                    />
                  </Field>

                  {stockSelectedRack && (
                    <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600 md:col-span-2 lg:col-span-3">
                      Selected rack:{" "}
                      <strong>{stockSelectedRack.name}</strong>
                    </div>
                  )}

                  <div className="md:col-span-2 lg:col-span-3">
                    <button
                      type="submit"
                      disabled={popupSaving}
                      className={buttonClass}
                    >
                      {popupSaving
                        ? "Receiving Stock..."
                        : "Receive Stock"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}