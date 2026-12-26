"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const addDays = (date, days) => {
  if (!date || !Number.isFinite(Number(days))) return "";
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + Number(days));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const addMonth = (date) => {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00`);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const emptyItem = {
  productId: "",
  binId: "",
  quantity: "1",
  unitCost: "",
  discountAmount: "0",
  taxAmount: "0",
};

const emptyForm = {
  invoiceNumber: `PUR-${Date.now()}`,
  supplierInvoiceNumber: "",
  vendorId: "",
  warehouseId: "",
  purchaseDate: today(),
  dueDate: "",
  creditTerms: "0",
  customDays: "30",
  currency: "USD",
  inventoryAccountId: "",
  notes: "",
  items: [{ ...emptyItem }],
};

const emptyPayment = {
  paymentDate: today(),
  amount: "",
  paymentMethod: "BANK_TRANSFER",
  accountId: "",
  reference: "",
  notes: "",
};

const emptyStockForm = {
  productId: "",
  warehouseId: "",
  quantity: "1",
  reference: "",
  notes: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100 disabled:bg-slate-100";

const buttonPrimary =
  "rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const labelClass = "mb-1.5 block text-sm font-semibold text-slate-700";

function money(value, currency = "USD") {
  const amount = Number(value || 0);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getNewestFirst(a, b) {
  const dateA = a?.created_at ? new Date(a.created_at).getTime() : NaN;
  const dateB = b?.created_at ? new Date(b.created_at).getTime() : NaN;
  if (Number.isFinite(dateA) && Number.isFinite(dateB) && dateA !== dateB) {
    return dateB - dateA;
  }
  return Number(b?.id || 0) - Number(a?.id || 0);
}

function validMoney(value) {
  return /^\d+(\.\d{1,2})?$/.test(String(value ?? ""));
}

function Field({ label, children, hint }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

function Status({ value }) {
  const styles = {
    DRAFT: "bg-slate-100 text-slate-700",
    CONFIRMED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-rose-50 text-rose-700",
    PAID: "bg-emerald-50 text-emerald-700",
    PARTIAL: "bg-amber-50 text-amber-700",
    UNPAID: "bg-rose-50 text-rose-700",
  };

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${styles[value] || styles.DRAFT}`}>
      {value || "—"}
    </span>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="font-semibold text-slate-700">{title}</p>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function Modal({ title, subtitle, onClose, children, footer }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-6 w-full max-w-xl overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1 text-lg text-slate-500 hover:bg-slate-100">
            ×
          </button>
        </div>
        <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 p-5">{footer}</div>}
      </div>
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
        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm ${disabled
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
            <p className="mt-2 text-xs text-slate-500">
              {filtered.length} matching products
            </p>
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
                  className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-100 ${String(value) === String(option.value)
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


function ProductSelector({ products, value, onChange }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
      const dateB = new Date(b.created_at || b.createdAt || 0).getTime();

      if (dateA !== dateB) return dateB - dateA;
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [products]);

  const selected = sortedProducts.find(
    (product) => String(product.id) === String(value)
  );

  const getSearchValues = (product) => [
    product.name,
    product.sku,
    product.brand,
    product.category,
    product.barcode,
    product.bar_code,
    product.ean,
    product.upc,
    product.id,
  ]
    .filter(Boolean)
    .map((item) => String(item).trim());

  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) return sortedProducts.slice(0, 100);

    return sortedProducts.filter((product) =>
      getSearchValues(product).some((item) =>
        item.toLowerCase().includes(term)
      )
    );
  }, [sortedProducts, query]);

  useEffect(() => {
    function handleOutside(event) {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutside);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
    };
  }, []);

  const selectProduct = (product) => {
    onChange(String(product.id));
    setQuery("");
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
      return;
    }

    if (event.key !== "Enter") return;

    event.preventDefault();

    const term = query.trim().toLowerCase();
    if (!term) return;

    // Prefer exact barcode, SKU, EAN or UPC match.
    const exactMatch = sortedProducts.find((product) =>
      getSearchValues(product).some(
        (item) => item.toLowerCase() === term
      )
    );

    if (exactMatch) {
      selectProduct(exactMatch);
      return;
    }

    // If there is only one result, select it.
    if (filteredProducts.length === 1) {
      selectProduct(filteredProducts[0]);
      return;
    }

    setOpen(true);
  };

  return (
    <div ref={wrapperRef} className="relative min-w-0 space-y-2">
      <label className="block text-sm font-semibold text-slate-700">
        Select Product / Scan Barcode
      </label>

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={open ? query : selected
            ? `${selected.name || "Unnamed Product"}${selected.sku ? ` (${selected.sku})` : ""}`
            : query
          }
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          placeholder="Scan barcode or search product name / SKU..."
          className={`${inputClass} pr-10`}
        />

        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 5v14M7 5v14M11 5v14M15 5v14M18 5v14M21 5v14" />
          </svg>
        </span>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 px-3 py-2">
            <p className="text-xs text-slate-500">
              {filteredProducts.length} matching product(s)
              {query.trim() && " · Press Enter to select an exact match"}
            </p>
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filteredProducts.length === 0 ? (
              <p className="px-3 py-5 text-center text-sm text-slate-500">
                No matching products found.
              </p>
            ) : (
              filteredProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectProduct(product)}
                  className={`block w-full rounded-lg px-3 py-3 text-left hover:bg-slate-50 ${String(value) === String(product.id)
                      ? "bg-slate-100"
                      : ""
                    }`}
                >
                  <p className="text-sm font-semibold text-slate-800">
                    {product.name || "Unnamed Product"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    SKU: {product.sku || "—"}
                    {product.brand ? ` · ${product.brand}` : ""}
                  </p>

                  {(product.barcode || product.bar_code || product.ean || product.upc) && (
                    <p className="mt-1 text-xs text-slate-500">
                      Barcode: {product.barcode || product.bar_code || product.ean || product.upc}
                    </p>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>{products.length.toLocaleString()} total products</span>
        <span>USB barcode scanner supported</span>
      </div>

      {selected && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-sm font-semibold text-emerald-900">
            {selected.name}
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            SKU: {selected.sku || "—"}
            {selected.brand ? ` · ${selected.brand}` : ""}
          </p>
        </div>
      )}
    </div>
  );
}

function SupplierSelector({ vendors, value, onChange }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const selected = vendors.find((vendor) => String(vendor.id) === String(value));

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return vendors;

    return vendors.filter((vendor) =>
      [
        vendor.company_name,
        vendor.vendor_code,
        vendor.contact_person,
        vendor.phone,
        vendor.email,
      ].filter(Boolean).join(" ").toLowerCase().includes(term)
    );
  }, [vendors, query]);

  useEffect(() => {
    const outside = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  return (
    <div className="relative min-w-0" ref={wrapperRef}>
      <span className={labelClass}>Supplier</span>
      <input
        className={inputClass}
        value={open ? query : selected ? `${selected.company_name}${selected.vendor_code ? ` (${selected.vendor_code})` : ""}` : query}
        placeholder="Search supplier, code, phone or email"
        autoComplete="off"
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "Enter" && filtered.length === 1) {
            event.preventDefault();
            onChange(String(filtered[0].id));
            setQuery("");
            setOpen(false);
          }
        }}
      />

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-xl">
          {filtered.length ? filtered.map((vendor) => {
            const blocked = Number(vendor.is_blocked) === 1 ||
              Number(vendor.outstanding_balance || 0) > 0;

            return (
              <button
                type="button"
                key={vendor.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(String(vendor.id));
                  setQuery("");
                  setOpen(false);
                }}
                className="block w-full rounded-md px-3 py-3 text-left hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">
                    {vendor.company_name}
                    {vendor.vendor_code ? ` (${vendor.vendor_code})` : ""}
                  </span>
                  {blocked && (
                    <span className="rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                      PAYMENT BLOCKED
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {[vendor.phone, vendor.email].filter(Boolean).join(" · ") || "No contact information"}
                </p>
                {blocked && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    Outstanding: {money(vendor.outstanding_balance, "USD")}
                  </p>
                )}
              </button>
            );
          }) : (
            <p className="px-3 py-5 text-center text-sm text-slate-500">No supplier found.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function PurchasesPage() {
  const [data, setData] = useState({
  purchases: [],
  vendors: [],
  products: [],
  warehouses: [],
  bins: [],
  accounts: [],
  vendorProductPrices: [],
  summary: {},
});

  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);

  const can = useCallback(
    (action) =>
      permissions.some(
        (permission) =>
          permission.module_key === "purchases" &&
          permission.action === action
      ),
    [permissions]
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [paymentPurchase, setPaymentPurchase] = useState(null);
  const [payment, setPayment] = useState(emptyPayment);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [detail, setDetail] = useState(null);

  const [popup, setPopup] = useState("");
  const [popupSaving, setPopupSaving] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(0);

  // Separate quick stock entry state.
  const [stockSaving, setStockSaving] = useState(false);
  const [stockForm, setStockForm] = useState(emptyStockForm);

  const [supplierForm, setSupplierForm] = useState({
    company_name: "",
    vendor_code: "",
    contact_person: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    country: "",
  });

  const [warehouseForm, setWarehouseForm] = useState({
    name: "",
    code: "",
    address: "",
  });

  const [rackForm, setRackForm] = useState({
    code: "",
    name: "",
  });

  const [binForm, setBinForm] = useState({
    rackId: "",
    code: "",
    name: "",
  });

  const [locationTab, setLocationTab] = useState("select");
  const [rackOptions, setRackOptions] = useState([]);

  const [locationBins, setLocationBins] = useState([]);

  // Bins from /api/purchases, topped up with bins from the location API.
  const allBins = useMemo(() => {
    const map = new Map();

    for (const bin of [...data.bins, ...locationBins]) {
      if (!bin?.id) continue;

      const key = String(bin.id);
      map.set(key, {
        ...map.get(key),
        ...bin,
        rack_id: bin.rack_id ?? bin.rackId,
        warehouse_id: bin.warehouse_id ?? bin.warehouseId,
      });
    }

    return [...map.values()];
  }, [data.bins, locationBins]);
  const load = useCallback(async () => {
    setLoading(true);

    try {
      const [purchaseResponse, vendorResponse, accountResponse] =
        await Promise.all([
          fetch("/api/purchases", { cache: "no-store" }),
          fetch("/api/vendors?status=active", { cache: "no-store" }),
          fetch("/api/chart-of-accounts", { cache: "no-store" }),
        ]);

      const accountResult = await accountResponse.json();

      const accountList =
        accountResponse.ok && accountResult.success
          ? accountResult.accounts || []
          : [];

      const result = await purchaseResponse.json();
      const vendorResult = await vendorResponse.json();

      if (!purchaseResponse.ok) {
        throw new Error(
          result.error || result.message || "Unable to load purchases."
        );
      }

      const vendorList =
        vendorResponse.ok && vendorResult.success
          ? vendorResult.vendors || []
          : result.vendors || [];

      setData({
        purchases: [...(result.purchases || [])].sort(getNewestFirst),
        vendors: [...vendorList].sort((a, b) =>
          String(a.company_name || "").localeCompare(
            String(b.company_name || "")
          )
        ),
        products: [...(result.products || [])].sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        ),
        warehouses: [...(result.warehouses || [])].sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        ),
        bins: [...(result.bins || [])],
        accounts: accountList,
        vendorProductPrices: result.vendorProductPrices || [],
        summary: result.summary || {},
      });
    } catch (err) {
      setError(err.message || "Unable to load purchase data.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      setPermissionsLoading(true);

      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Unable to load purchase permissions."
          );
        }

        if (!cancelled) {
          setPermissions(result.permissions || []);
        }
      } catch (err) {
        if (!cancelled) {
          setPermissions([]);
          setError(err.message || "Unable to load permissions.");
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

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!form.warehouseId) {
      setRackOptions([]);
      return;
    }

    let cancelled = false;
    const warehouseId = form.warehouseId;

    const fetchRacks = async () => {
      try {
        const response = await fetch(
          `/api/warehouse-locations?warehouseId=${encodeURIComponent(warehouseId)}`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || result.message || "Unable to load warehouse racks and bins."
          );
        }

        if (cancelled) return;

        const racks = (result.racks || []).map((rack) => ({
          ...rack,
          warehouse_id: rack.warehouse_id ?? Number(warehouseId),
        }));

        // Accept bins nested in each rack, or returned as a top-level list.
        const rawBins = [
          ...(result.bins || []),
          ...racks.flatMap((rack) =>
            (rack.bins || []).map((bin) => ({
              ...bin,
              rack_id: bin.rack_id ?? rack.id,
            }))
          ),
        ];

        const bins = rawBins.map((bin) => {
          const rackId = bin.rack_id ?? bin.rackId;
          const rack = racks.find((r) => String(r.id) === String(rackId));

          return {
            ...bin,
            rack_id: rackId,
            warehouse_id: bin.warehouse_id ?? Number(warehouseId),
            rack_code: bin.rack_code ?? rack?.code,
            rack_name: bin.rack_name ?? rack?.name,
          };
        });

        setRackOptions(racks);

        // Merge by id, so an empty response never removes known bins.
        setLocationBins((current) => {
          const ids = new Set(bins.map((bin) => String(bin.id)));
          return [...current.filter((bin) => !ids.has(String(bin.id))), ...bins];
        });
      } catch (err) {
        if (!cancelled) {
          setRackOptions([]);
          setError(err.message || "Unable to load warehouse racks and bins.");
        }
      }
    };
    fetchRacks();

    return () => {
      cancelled = true;
    };
  }, [form.warehouseId]);

  const selectedVendor = useMemo(
    () => data.vendors.find((vendor) => String(vendor.id) === String(form.vendorId)),
    [data.vendors, form.vendorId]
  );

  const getVendorProductPrice = (vendorId, productId) => {
  if (!vendorId || !productId) return null;

  const matchingPrices = data.vendorProductPrices.filter(
    (price) =>
      String(price.vendor_id) === String(vendorId) &&
      String(price.product_id) === String(productId) &&
      Number(price.is_active) === 1
  );

  if (!matchingPrices.length) return null;

  return matchingPrices.sort((a, b) => {
    const dateA = new Date(a.effective_from || a.created_at || 0).getTime();
    const dateB = new Date(b.effective_from || b.created_at || 0).getTime();

    if (dateA !== dateB) return dateB - dateA;

    return Number(b.id || 0) - Number(a.id || 0);
  })[0];
};

  const vendorBlocked = Boolean(
    selectedVendor &&
    (Number(selectedVendor.is_blocked) === 1 ||
      Number(selectedVendor.outstanding_balance || 0) > 0)
  );

  const selectedWarehouseBins = useMemo(() => {
    if (!form.warehouseId) return [];

    return allBins.filter(
      (bin) =>
        String(bin.warehouse_id) === String(form.warehouseId)
    );
  }, [allBins, form.warehouseId]);

  const visibleRackOptions = useMemo(() => {
    const map = new Map();

    for (const bin of selectedWarehouseBins) {
      if (bin.rack_id) {
        map.set(String(bin.rack_id), {
          id: bin.rack_id,
          code: bin.rack_code,
          name: bin.rack_name || bin.rack_code,
        });
      }
    }

    for (const rack of rackOptions) {
      if (String(rack.warehouse_id) === String(form.warehouseId)) {
        map.set(String(rack.id), rack);
      }
    }

    return [...map.values()];
  }, [selectedWarehouseBins, rackOptions, form.warehouseId]);

  const paymentMethodOptions = [
    { id: "CASH", name: "Cash" },
    { id: "BANK_TRANSFER", name: "Bank Transfer" },
    { id: "CARD", name: "Card" },
    { id: "CHEQUE", name: "Cheque" },
    { id: "ONLINE", name: "Online" },
    { id: "OTHER", name: "Other" },
  ];

  const inventoryAccountOptions = useMemo(() => {
    return data.accounts
      .filter(
        (account) =>
          Number(account.is_active) === 1 &&
          Number(account.is_group) === 0 &&
          account.account_type === "ASSET" &&
          account.normal_balance === "DEBIT"
      )
      .map((account) => ({
        value: String(account.id),
        label: `${account.account_code} - ${account.account_name}`,
        searchText: `${account.account_code} ${account.account_name}`,
      }));
  }, [data.accounts]);

  const paymentAccountOptions = useMemo(() => {
    return data.accounts
      .filter(
        (account) =>
          Number(account.is_active) === 1 &&
          Number(account.is_group) === 0 &&
          account.account_type === "ASSET" &&
          Number(account.is_payment_account) === 1
      )
      .map((account) => ({
        value: String(account.id),
        label: `${account.account_code} - ${account.account_name}`,
        searchText: `${account.account_code} ${account.account_name}`,
      }));
  }, [data.accounts]);

  const totals = useMemo(() => {


    let subtotal = 0;
    let discount = 0;
    let tax = 0;

    for (const item of form.items) {
      subtotal += Number(item.quantity || 0) * Number(item.unitCost || 0);
      discount += Number(item.discountAmount || 0);
      tax += Number(item.taxAmount || 0);
    }

    return {
      subtotal,
      discount,
      tax,
      grandTotal: subtotal - discount + tax,
    };
  }, [form.items]);

  const missingUnitCost = form.items.some(
    (item) => !(Number(item.unitCost) > 0)
  );

  const filteredPurchases = useMemo(() => {
    const term = search.trim().toLowerCase();
    const sorted = [...data.purchases].sort(getNewestFirst);
    if (!term) return sorted;

    return sorted.filter((purchase) =>
      [
        purchase.invoice_number,
        purchase.supplier_invoice_number,
        purchase.vendor_name,
        purchase.warehouse_name,
        purchase.status,
        purchase.payment_status,
      ].filter(Boolean).some((value) => String(value).toLowerCase().includes(term))
    );
  }, [data.purchases, search]);

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updateItem = (index, key, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      ),
    }));
  };

  const selectPurchaseProduct = (index, productId) => {
  const vendorPrice = getVendorProductPrice(
    form.vendorId,
    productId
  );

  setForm((current) => ({
    ...current,
    items: current.items.map((item, i) =>
      i === index
        ? {
            ...item,
            productId,
            unitCost: vendorPrice
              ? String(vendorPrice.purchase_price)
              : "",
          }
        : item
    ),
  }));
};

  const addItem = () => {
    setForm((current) => ({
      ...current,
      items: [...current.items, { ...emptyItem }],
    }));
  };

  const removeItem = (index) => {
    setForm((current) => ({
      ...current,
      items: current.items.length === 1
        ? current.items
        : current.items.filter((_, i) => i !== index),
    }));
  };

  const resetForm = () => {
    setForm({
      ...emptyForm,
      invoiceNumber: `PUR-${Date.now()}`,
      purchaseDate: today(),
      items: [{ ...emptyItem }],
    });
  };

  const updateCreditTerms = (value) => {
    setForm((current) => {
      let dueDate = "";
      if (value === "7") dueDate = addDays(current.purchaseDate, 7);
      else if (value === "15") dueDate = addDays(current.purchaseDate, 15);
      else if (value === "30") dueDate = addMonth(current.purchaseDate);
      else if (value === "CUSTOM") dueDate = addDays(current.purchaseDate, current.customDays || 0);

      return { ...current, creditTerms: value, dueDate };
    });
  };

  const updatePurchaseDate = (value) => {
    setForm((current) => {
      let dueDate = current.dueDate;
      if (current.creditTerms === "7") dueDate = addDays(value, 7);
      else if (current.creditTerms === "15") dueDate = addDays(value, 15);
      else if (current.creditTerms === "30") dueDate = addMonth(value);
      else if (current.creditTerms === "CUSTOM") dueDate = addDays(value, current.customDays || 0);
      return { ...current, purchaseDate: value, dueDate };
    });
  };

  // Open the independent Add Stock popup.
  const openAddStock = () => {
    setError("");
    setMessage("");
    setStockForm({
      ...emptyStockForm,
      warehouseId: form.warehouseId || "",
    });
    setPopup("add-stock");
  };

  // Immediately add stock without creating a purchase invoice.
  const saveAddedStock = async () => {
    setError("");
    setMessage("");

    if (!stockForm.productId) {
      setError("Please select a product.");
      return;
    }

    if (!stockForm.warehouseId) {
      setError("Please select a warehouse.");
      return;
    }

    const quantityText = String(stockForm.quantity).trim();

    if (
      !/^\d+(\.\d{1,3})?$/.test(quantityText) ||
      !Number.isFinite(Number(quantityText)) ||
      Number(quantityText) <= 0
    ) {
      setError("Enter a valid quantity greater than zero with up to 3 decimal places.");
      return;
    }

    const product = data.products.find(
      (item) => String(item.id) === String(stockForm.productId)
    );

    const warehouse = data.warehouses.find(
      (item) => String(item.id) === String(stockForm.warehouseId)
    );

    if (!product || !warehouse) {
      setError("The selected product or warehouse is no longer available.");
      return;
    }

    const quantity = Number(quantityText);

    if (!window.confirm(
      `Add ${quantity.toLocaleString("en-US")} units of ${product.name} to ${warehouse.name}?`
    )) {
      return;
    }

    setStockSaving(true);

    try {
      const response = await fetch("/api/stock/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: stockForm.productId,
          warehouseId: stockForm.warehouseId,
          quantity: quantityText,
          reference: stockForm.reference.trim(),
          notes: stockForm.notes.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || result.error || "Unable to add stock."
        );
      }

      setPopup("");
      setStockForm(emptyStockForm);

      setMessage(
        `Stock added successfully. New quantity on hand: ${Number(
          result.stock?.quantityOnHand || 0
        ).toLocaleString("en-US")}.`
      );

      await load();
    } catch (err) {
      setError(err.message || "Unable to add stock.");
    } finally {
      setStockSaving(false);
    }
  };

  const createSupplier = async () => {
    if (!supplierForm.company_name.trim()) {
      setError("Enter the supplier company name.");
      return;
    }

    setPopupSaving(true);
    setError("");

    try {
      const response = await fetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supplierForm),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || result.message || "Unable to create supplier.");
      }

      const vendor = result.vendor;
      await load();

      if (vendor?.id) updateForm("vendorId", String(vendor.id));

      setPopup("");
      setSupplierForm({
        company_name: "",
        vendor_code: "",
        contact_person: "",
        phone: "",
        email: "",
        address: "",
        city: "",
        country: "",
      });
      setMessage("Supplier created and selected.");
    } catch (err) {
      setError(err.message);
    } finally {
      setPopupSaving(false);
    }
  };

  const createWarehouse = async () => {
    if (!warehouseForm.name.trim() || !warehouseForm.code.trim()) {
      setError("Warehouse name and code are required.");
      return;
    }

    setPopupSaving(true);
    setError("");

    try {
      const response = await fetch("/api/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(warehouseForm),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || result.message || "Unable to create warehouse.");
      }

      const warehouse = result.warehouse;
      await load();

      if (warehouse?.id) {
        setForm((current) => ({
          ...current,
          warehouseId: String(warehouse.id),
          items: current.items.map((item) => ({ ...item, binId: "" })),
        }));
      }

      setWarehouseForm({ name: "", code: "", address: "" });
      setBinForm({ rackId: "", code: "", name: "" });
      setLocationTab("rack");
      setMessage("Warehouse created and selected. You can now select or create a rack.");
    } catch (err) {
      setError(err.message);
    } finally {
      setPopupSaving(false);
    }
  };

  const createRack = async () => {
    if (!form.warehouseId) {
      setError("Select a warehouse first.");
      return;
    }

    if (!rackForm.code.trim() || !rackForm.name.trim()) {
      setError("Rack code and name are required.");
      return;
    }

    setPopupSaving(true);
    setError("");

    try {
      const response = await fetch("/api/warehouse-locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: form.warehouseId,
          code: rackForm.code.trim(),
          name: rackForm.name.trim(),
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || result.message || "Unable to create rack.");
      }

      const rack = result.rack;

      if (rack?.id) {
        setRackOptions((current) => [
          ...current.filter((item) => String(item.id) !== String(rack.id)),
          {
            ...rack,
            warehouse_id: Number(form.warehouseId),
          },
        ]);

        setBinForm((current) => ({
          ...current,
          rackId: String(rack.id),
        }));
      }

      setRackForm({ code: "", name: "" });
      setLocationTab("bin");
      setMessage("Rack created successfully. Select or create a bin.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setPopupSaving(false);
    }
  };

  const openBinPopup = (index) => {
    setActiveItemIndex(index);
    setBinForm({ rackId: "", code: "", name: "" });
    setLocationTab(form.warehouseId ? "rack" : "select");
    setPopup("locations");
    setError("");
  };

  const selectWarehouseForLocation = (value) => {
    setForm((current) => ({
      ...current,
      warehouseId: value,
      items: current.items.map((item) => ({ ...item, binId: "" })),
    }));

    setBinForm({
      rackId: "",
      code: "",
      name: "",
    });
  };

  const selectExistingBin = (value) => {
    updateItem(activeItemIndex, "binId", value);
  };

  const createBin = async () => {
    if (!binForm.rackId || !binForm.code.trim()) {
      setError("Select a rack and enter a bin code.");
      return;
    }

    setPopupSaving(true);
    setError("");

    try {
      const response = await fetch("/api/warehouse-locations/bins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rackId: binForm.rackId,
          code: binForm.code.trim(),
          name: binForm.name.trim(),
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || result.message || "Unable to create bin.");
      }

      const newBin = result.bin;

      if (newBin?.id) {
        const rack = visibleRackOptions.find(
          (r) => String(r.id) === String(binForm.rackId)
        );

        setLocationBins((current) => [
          ...current.filter((bin) => String(bin.id) !== String(newBin.id)),
          {
            ...newBin,
            rack_id: newBin.rack_id ?? Number(binForm.rackId),
            warehouse_id: newBin.warehouse_id ?? Number(form.warehouseId),
            rack_code: newBin.rack_code ?? rack?.code,
            rack_name: newBin.rack_name ?? rack?.name,
          },
        ]);

        setForm((current) => ({
          ...current,
          items: current.items.map((item, index) =>
            index === activeItemIndex
              ? { ...item, binId: String(newBin.id) }
              : item
          ),
        }));
      }

      await load();

      setPopup("");
      setBinForm({ rackId: "", code: "", name: "" });
      setMessage(`Bin created and assigned to purchase item ${activeItemIndex + 1}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setPopupSaving(false);
    }
  };

  const savePurchase = async (status) => {
    if (!can("create")) {
      setError("You do not have permission to create purchases.");
      return;
    }

    if (status !== "DRAFT" && status !== "CONFIRMED") {
      setError("Invalid purchase status.");
      return;
    }

    setError("");
    setMessage("");

    if (!form.invoiceNumber.trim()) return setError("Enter a purchase invoice number.");
    if (!form.vendorId) return setError("Please select a supplier.");
    if (vendorBlocked) {
      return setError(
        `This supplier is blocked because of an outstanding confirmed purchase balance of ${money(selectedVendor?.outstanding_balance, form.currency)}. Record the supplier payment before creating another purchase.`
      );
    }
    if (!form.warehouseId) return setError("Please select a warehouse.");
    if (!form.purchaseDate) return setError("Please select a purchase date.");
    if (!form.items.length) return setError("Add at least one product.");
    if (totals.grandTotal < 0) return setError("The grand total cannot be negative.");

    for (let index = 0; index < form.items.length; index += 1) {
      const item = form.items[index];

      if (!item.productId || !item.binId) {
        return setError(
          `Select a product and assign a warehouse, rack and bin for purchase item ${index + 1}.`
        );
      }

      if (!/^\d+$/.test(String(item.quantity)) ||
        !Number.isSafeInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0) {
        return setError(`Quantity for item ${index + 1} must be a positive whole number.`);
      }

      const unitCost = item.unitCost === "" ? "0" : item.unitCost;

      if (status === "CONFIRMED" && Number(unitCost) <= 0) {
        return setError(
          `Enter a unit cost greater than zero for item ${index + 1} before confirming.`
        );
      }

      if (
        !validMoney(unitCost) ||
        !validMoney(item.discountAmount) ||
        !validMoney(item.taxAmount)
      ) {
        return setError(`Enter valid monetary amounts for item ${index + 1}.`);
      }

      if (Number(item.discountAmount) > Number(item.quantity) * Number(item.unitCost)) {
        return setError(`Discount for item ${index + 1} cannot exceed its subtotal.`);
      }
    }

    if (status === "CONFIRMED") {
      if (!window.confirm("Confirm this purchase? Warehouse and bin stock will increase immediately.")) return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          status,
          items: form.items.map((item) => ({
            productId: item.productId,
            binId: item.binId,
            quantity: Number(item.quantity),
            unitCost: item.unitCost === "" ? "0" : item.unitCost,
            discountAmount: item.discountAmount,
            taxAmount: item.taxAmount,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        if (response.status === 409 && result.blocked) {
          setError(result.error || "This supplier is blocked because of an outstanding payment.");
          await load();
          return;
        }
        throw new Error(result.error || result.message || "Unable to save purchase.");
      }

      setMessage(result.message || "Purchase saved successfully.");
      resetForm();
      await load();
    } catch (err) {
      setError(err.message || "Unable to save purchase.");
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (purchase) => {
    setError("");
    setDetail({ loading: true, purchase });

    try {
      const response = await fetch(`/api/purchases/${purchase.id}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load purchase.");
      setDetail({ ...result, loading: false });
    } catch (err) {
      setDetail(null);
      setError(err.message);
    }
  };

  const cancelPurchase = async (purchase) => {
    if (!can("update")) {
      setError("You do not have permission to update purchases.");
      return;
    }

    if (!window.confirm(`Cancel purchase ${purchase.invoice_number}? This will reverse its received stock.`)) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/purchases/${purchase.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to cancel purchase.");

      setMessage(result.message || "Purchase cancelled.");
      await load();
      setDetail(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const openPayment = (purchase) => {
    setError("");
    setMessage("");
    setPaymentPurchase(purchase);
    setPayment({ ...emptyPayment, paymentDate: today() });
  };

  const savePayment = async () => {
    if (!can("update")) {
      setError("You do not have permission to update purchases.");
      return;
    }

    if (!paymentPurchase) return;
    if (!paymentPurchase) return;
    if (!payment.paymentDate) return setError("Select a payment date.");

    if (!payment.amount || !validMoney(payment.amount) || Number(payment.amount) <= 0) {
      return setError("Enter a valid payment amount.");
    }
    if (!payment.accountId) {
      return setError("Please select a cash or bank payment account.");
    }

    if (Number(payment.amount) > Number(paymentPurchase.balance_due || 0) + 1) {
      return setError("Payment amount cannot exceed the outstanding balance.");
    }

    setError("");
    setMessage("");
    setPaymentSaving(true);

    try {
      const response = await fetch(`/api/purchases/${paymentPurchase.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payment),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to record payment.");

      setMessage(`Payment recorded. Remaining balance: ${money(result.balanceDue, paymentPurchase.currency)}`);
      setPaymentPurchase(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setPaymentSaving(false);
    }
  };

  if (permissionsLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-xl border border-slate-200 bg-white px-8 py-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            Checking purchase permissions...
          </p>
        </div>
      </main>
    );
  }

  if (!can("view")) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            You do not have permission to view purchases.
          </p>
          <Link
            href="/dashboard"
            className={`${buttonPrimary} mt-5 inline-flex`}
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-5 pb-16 md:px-7 md:py-7">
      <div className="mx-auto max-w-[1600px] space-y-5">

        <div className="flex flex-wrap items-center justify-between gap-3">
  <Link href="/dashboard" className={buttonSecondary}>
    Back to Dashboard
  </Link>

  {can("create") && (
    <button
      type="button"
      onClick={openAddStock}
      className={buttonPrimary}
    >
      + Add Stock
    </button>
  )}
</div>

        {error && (
          <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm text-red-700">{error}</p>
            <button type="button" onClick={() => setError("")} className="text-xs font-semibold text-red-700">Dismiss</button>
          </div>
        )}

        {message && (
          <div role="status" className="flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
            <p className="text-sm text-emerald-800">{message}</p>
            <button type="button" onClick={() => setMessage("")} className="text-xs font-semibold text-emerald-700">Dismiss</button>
          </div>
        )}

        {can("create") && (
          <section className="overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h1 className="text-lg font-bold text-slate-900">Create Purchase Invoice</h1>
              <p className="mt-1 text-sm text-slate-500">
                Create supplier purchases, scan products and receive stock into warehouse bins.
              </p>
            </div>

            <div className="space-y-6 p-5">
              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900">Invoice Information</h2>
                  <button
                    type="button"
                    onClick={() => setPopup("supplier")}
                    className={buttonSecondary}
                  >
                    + Add Supplier
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Field label="Purchase Invoice Number">
                    <input className={inputClass} value={form.invoiceNumber} onChange={(e) => updateForm("invoiceNumber", e.target.value)} />
                  </Field>
                  <div>
                    <SearchableDropdown
                      label="Inventory Account"
                      placeholder="Select inventory account"
                      options={inventoryAccountOptions}
                      value={form.inventoryAccountId}
                      onChange={(value) => updateForm("inventoryAccountId", value)}
                      emptyMessage="No active posting inventory accounts found."
                    />
                    <p className="mt-1 text-xs text-slate-400">
                      Account debited when the purchase is confirmed.
                    </p>
                  </div>

                  <div>
                    <SupplierSelector
  vendors={data.vendors}
  value={form.vendorId}
  onChange={(value) => {
    setForm((current) => ({
      ...current,
      vendorId: value,
      items: current.items.map((item) => {
        if (!item.productId) return item;

        const vendorPrice = getVendorProductPrice(
          value,
          item.productId
        );

        return {
          ...item,
          unitCost: vendorPrice
            ? String(vendorPrice.purchase_price)
            : "",
        };
      }),
    }));

    setError("");
  }}
/>
                  </div>

                  <Field label="Supplier Invoice Number">
                    <input className={inputClass} value={form.supplierInvoiceNumber} onChange={(e) => updateForm("supplierInvoiceNumber", e.target.value)} placeholder="Supplier invoice reference" />
                  </Field>

                  <Field label="Warehouse">
                    <div className="flex gap-2">
                      <select
                        className={inputClass}
                        value={form.warehouseId}
                        onChange={(e) => selectWarehouseForLocation(e.target.value)}
                      >
                        <option value="">Select warehouse</option>
                        {data.warehouses.map((warehouse) => (
                          <option key={warehouse.id} value={warehouse.id}>
                            {warehouse.name} ({warehouse.code})
                          </option>
                        ))}
                      </select>

                    </div>
                  </Field>

                  <Field label="Purchase Date">
                    <input type="date" className={inputClass} value={form.purchaseDate} onChange={(e) => updatePurchaseDate(e.target.value)} />
                  </Field>

                  <Field label="Credit Terms">
                    <select className={inputClass} value={form.creditTerms} onChange={(e) => updateCreditTerms(e.target.value)}>
                      <option value="0">Immediate / Cash</option>
                      <option value="7">7 Days</option>
                      <option value="15">15 Days</option>
                      <option value="30">1 Month</option>
                      <option value="CUSTOM">Custom Days</option>
                    </select>
                  </Field>

                  {form.creditTerms === "CUSTOM" && (
                    <Field label="Custom Credit Days">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        value={form.customDays}
                        onChange={(e) => {
                          const value = e.target.value;
                          setForm((current) => ({
                            ...current,
                            customDays: value,
                            dueDate: value === "" ? "" : addDays(current.purchaseDate, value),
                          }));
                        }}
                      />
                    </Field>
                  )}

                  <Field label="Due Date" hint="Automatically calculated from credit terms. You can change it manually.">
                    <input type="date" className={inputClass} value={form.dueDate} onChange={(e) => updateForm("dueDate", e.target.value)} />
                  </Field>

                  <Field label="Currency">
                    <select className={inputClass} value={form.currency} onChange={(e) => updateForm("currency", e.target.value)}>
                      {["USD", "PKR", "EUR", "GBP", "AED"].map((currency) => (
                        <option key={currency} value={currency}>{currency}</option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Notes">
                    <input className={inputClass} value={form.notes} onChange={(e) => updateForm("notes", e.target.value)} placeholder="Optional purchase notes" />
                  </Field>
                </div>

                {selectedVendor && (
                  <div className={`mt-4 rounded-lg border p-4 ${vendorBlocked ? "border-red-300 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}>
                    {vendorBlocked ? (
                      <>
                        <p className="font-bold text-red-800">Supplier Payment Blocked</p>
                        <p className="mt-1 text-sm text-red-700">
                          {selectedVendor.company_name} has an outstanding confirmed purchase balance.
                        </p>
                        <p className="mt-2 text-lg font-bold text-red-800">
                          Outstanding: {money(selectedVendor.outstanding_balance, form.currency)}
                        </p>
                        <p className="mt-1 text-xs text-red-700">
                          Record the outstanding supplier payment before creating another purchase.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-emerald-800">Supplier is clear for new purchases.</p>
                        <p className="mt-1 text-xs text-emerald-700">
                          No outstanding confirmed purchase balance is reported by the purchase API.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </section>

              <div className="border-t border-slate-100" />

              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Purchase Products</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Click the product field and scan a barcode or type a SKU. Press Enter to select.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveItemIndex(0);
                        setLocationTab("select");
                        setPopup("locations");
                        setError("");
                      }}
                      className={buttonSecondary}
                    >
                      + Add Warehouse
                    </button>

                    <button
                      type="button"
                      onClick={addItem}
                      className={buttonPrimary}
                    >
                      + Add Product
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {form.items.map((item, index) => {
                    const product = data.products.find(
                      (p) => String(p.id) === String(item.productId)
                    );

                    const selectedBin = allBins.find(
                      (bin) => String(bin.id) === String(item.binId)
                    );
                    const selectedRack = selectedBin
                      ? rackOptions.find(
                        (rack) => String(rack.id) === String(selectedBin.rack_id)
                      )
                      : null;

                    const selectedWarehouse = data.warehouses.find(
                      (warehouse) =>
                        String(warehouse.id) === String(form.warehouseId)
                    );

                    const rackCode =
                      selectedBin?.rack_code ||
                      selectedRack?.code ||
                      "";

                    const rackName =
                      selectedBin?.rack_name ||
                      selectedRack?.name ||
                      "";

                    const binCode = selectedBin?.code || "";
                    const binName = selectedBin?.name || "";
                    const lineSubtotal = Number(item.quantity || 0) * Number(item.unitCost || 0);
                    const lineTotal = lineSubtotal - Number(item.discountAmount || 0) + Number(item.taxAmount || 0);

                    return (
                      <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <h3 className="text-sm font-bold text-slate-800">Purchase Item {index + 1}</h3>
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            disabled={form.items.length === 1}
                            className="rounded-md border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-30"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="mb-4 grid gap-4 lg:grid-cols-2">
                          <ProductSelector
  products={data.products}
  value={item.productId}
  onChange={(value) => selectPurchaseProduct(index, value)}
/>

                          <div className="min-w-0">
                            <span className={labelClass}>Warehouse / Rack / Bin</span>

                            <button
                              type="button"
                              className={`${buttonSecondary} w-full`}
                              onClick={() => openBinPopup(index)}
                            >
                              {item.binId
                                ? "Change Warehouse / Rack / Bin"
                                : "Select Warehouse / Rack / Bin"}
                            </button>

                            {item.binId && (
                              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-emerald-800">
                                  Selected Storage Location
                                </p>

                                <div className="grid grid-cols-3 gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase text-emerald-700">
                                      Warehouse
                                    </p>
                                    <p className="mt-1 break-words text-xs font-bold text-emerald-950">
                                      {selectedWarehouse?.name || "—"}
                                    </p>
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase text-emerald-700">
                                      Rack
                                    </p>
                                    <p className="mt-1 break-words text-xs font-bold text-emerald-950">
                                      {rackCode || "—"}
                                    </p>
                                    {rackName && (
                                      <p className="mt-1 break-words text-[10px] text-emerald-700">
                                        {rackName}
                                      </p>
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase text-emerald-700">
                                      Bin
                                    </p>
                                    <p className="mt-1 break-words text-xs font-bold text-emerald-950">
                                      {binCode || "—"}
                                    </p>
                                    {binName && (
                                      <p className="mt-1 break-words text-[10px] text-emerald-700">
                                        {binName}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {!selectedBin && (
                                  <p className="mt-2 text-xs font-semibold text-amber-700">
                                    Location details are not loaded. Please reload the purchase page.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {product && (
                          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                            <p className="text-xs text-emerald-700">Selected product</p>
                            <p className="mt-1 text-sm font-semibold text-emerald-900">
                              {product.sku} — {product.name}
                            </p>
                          </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                          <Field label="Quantity" hint="Whole numbers only">
                            <input type="number" min="1" step="1" inputMode="numeric" className={inputClass} value={item.quantity} onChange={(e) => updateItem(index, "quantity", e.target.value)} />
                          </Field>

                          <Field label="Unit Cost *" hint="Required before confirming">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="Enter unit cost"
                              className={inputClass}
                              value={item.unitCost}
                              onChange={(e) => updateItem(index, "unitCost", e.target.value)}
                            />
                          </Field>

                          <Field label="Discount">
                            <input type="number" min="0" step="1" className={inputClass} value={item.discountAmount} onChange={(e) => updateItem(index, "discountAmount", e.target.value)} />
                          </Field>

                          <Field label="Tax">
                            <input type="number" min="0" step="1" className={inputClass} value={item.taxAmount} onChange={(e) => updateItem(index, "taxAmount", e.target.value)} />
                          </Field>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
                          <div>
                            <p className="text-xs text-slate-500">Product</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">
                              {product ? `${product.sku} — ${product.name}` : "No product selected"}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-slate-500">Line Total</p>
                            <p className="mt-1 text-lg font-bold text-slate-900">{money(lineTotal, form.currency)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="mb-3 text-sm font-bold text-slate-900">Invoice Summary</h3>
                  {[
                    ["Subtotal", totals.subtotal],
                    ["Discount", totals.discount],
                    ["Tax", totals.tax],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between py-1.5 text-sm">
                      <span className="text-slate-500">{label}</span>
                      <span className="font-semibold">{money(value, form.currency)}</span>
                    </div>
                  ))}
                  <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
                    <span className="font-bold text-slate-900">Grand Total</span>
                    <span className="text-lg font-bold text-slate-900">{money(totals.grandTotal, form.currency)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                <button type="button" onClick={resetForm} disabled={saving} className={buttonSecondary}>Reset Form</button>
                <button
                  type="button"
                  onClick={() => savePurchase("DRAFT")}
                  disabled={saving || vendorBlocked}
                  className={buttonSecondary}
                >
                  {saving ? "Saving..." : "Save as Draft"}
                </button>
                <button
                  type="button"
                  onClick={() => savePurchase("CONFIRMED")}
                  disabled={saving || vendorBlocked || missingUnitCost}
                  className={buttonPrimary}
                >
                  {saving ? "Processing..." : "Confirm and Receive Stock"}
                </button>
              </div>
            </div>
          </section>
        )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Purchase Invoices</h2>
            <p className="mt-1 text-sm text-slate-500">Review purchase invoices, supplier balances and stock receipts.</p>
          </div>
          <div className="w-full sm:max-w-sm">
            <label className={labelClass}>Search Purchases</label>
            <input className={inputClass} placeholder="Invoice, supplier, warehouse or status..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading && <p className="border-b border-slate-100 bg-slate-50 px-5 py-2 text-xs text-slate-500">Loading purchase records...</p>}

        <div className="space-y-3 p-4 lg:hidden">
          {filteredPurchases.length === 0 ? (
            <EmptyState title="No purchase invoices found" description="Purchase invoices will appear here after you save them." />
          ) : filteredPurchases.map((purchase) => (
            <article key={purchase.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <button type="button" onClick={() => openDetails(purchase)} className="text-left font-bold text-slate-900 hover:underline">{purchase.invoice_number}</button>
                <Status value={purchase.status} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-xs text-slate-400">Supplier</p><p className="mt-1 font-semibold">{purchase.vendor_name || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Date</p><p className="mt-1">{formatDate(purchase.purchase_date)}</p></div>
                <div><p className="text-xs text-slate-400">Warehouse</p><p className="mt-1">{purchase.warehouse_name || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Payment Status</p><div className="mt-1"><Status value={purchase.payment_status} /></div></div>
                <div><p className="text-xs text-slate-400">Total</p><p className="mt-1 font-bold">{money(purchase.grand_total, purchase.currency)}</p></div>
                <div><p className="text-xs text-slate-400">Balance Due</p><p className="mt-1 font-bold text-amber-700">{money(purchase.balance_due, purchase.currency)}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => openDetails(purchase)} className={buttonSecondary}>View Details</button>
                {can("update") &&
                  purchase.status === "CONFIRMED" &&
                  Number(purchase.balance_due) > 0 && (
                    <button type="button" onClick={() => openPayment(purchase)} className={buttonPrimary}>Record Payment</button>
                  )}
                {can("update") &&
                  purchase.status === "CONFIRMED" &&
                  Number(purchase.amount_paid) === 0 && (
                    <button type="button" onClick={() => cancelPurchase(purchase)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">Cancel Purchase</button>
                  )}
              </div>
            </article>
          ))}
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Purchase Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.length === 0 ? (
                <tr><td colSpan={9}><EmptyState title="No purchase invoices found" description="Purchase invoices will appear here after you save them." /></td></tr>
              ) : filteredPurchases.map((purchase) => (
                <tr key={purchase.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => openDetails(purchase)} className="font-bold text-slate-900 hover:underline">{purchase.invoice_number}</button>
                    {purchase.supplier_invoice_number && <p className="mt-1 text-xs text-slate-400">Supplier ref: {purchase.supplier_invoice_number}</p>}
                  </td>
                  <td className="px-4 py-3">{purchase.vendor_name || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(purchase.purchase_date)}</td>
                  <td className="px-4 py-3">{purchase.warehouse_name || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">{money(purchase.grand_total, purchase.currency)}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-amber-700">{money(purchase.balance_due, purchase.currency)}</td>
                  <td className="px-4 py-3"><Status value={purchase.status} /></td>
                  <td className="px-4 py-3"><Status value={purchase.payment_status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => openDetails(purchase)} className={buttonSecondary}>View</button>
                      {can("update") &&
                        purchase.status === "CONFIRMED" &&
                        Number(purchase.balance_due) > 0 && (
                          <button type="button" onClick={() => openPayment(purchase)} className={buttonPrimary}>Payment</button>
                        )}
                      {can("update") &&
                        purchase.status === "CONFIRMED" &&
                        Number(purchase.amount_paid) === 0 && (
                          <button type="button" onClick={() => cancelPurchase(purchase)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">Cancel</button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-500">
          Showing {filteredPurchases.length} of {data.purchases.length} purchase invoice(s)
        </div>
      </section>
    </div>

      {/* Independent Add Stock popup */ }
  {
    popup === "add-stock" && (
      <Modal
        title="Add Stock"
        subtitle="Add stock directly to a warehouse without creating a purchase invoice."
        onClose={() => !stockSaving && setPopup("")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPopup("")}
              disabled={stockSaving}
              className={buttonSecondary}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={saveAddedStock}
              disabled={stockSaving}
              className={buttonPrimary}
            >
              {stockSaving ? "Adding Stock..." : "Add Stock"}
            </button>
          </>
        }
      >
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
          <p className="text-sm font-semibold text-blue-900">
            Quick Warehouse Stock Entry
          </p>
          <p className="mt-1 text-xs text-blue-700">
            Select a product and destination warehouse, then enter the quantity to add.
          </p>
        </div>

        <ProductSelector
          products={data.products}
          value={stockForm.productId}
          onChange={(value) =>
            setStockForm((current) => ({
              ...current,
              productId: value,
            }))
          }
        />

        {stockForm.productId && (() => {
          const product = data.products.find(
            (item) => String(item.id) === String(stockForm.productId)
          );

          return product ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs text-emerald-700">Selected Product</p>
              <p className="mt-1 text-sm font-bold text-emerald-900">
                {product.sku || "N/A"} — {product.name}
              </p>
              {product.brand && (
                <p className="mt-1 text-xs text-emerald-700">
                  Brand: {product.brand}
                </p>
              )}
            </div>
          ) : null;
        })()}

        <Field label="Select Warehouse">
          <select
            className={inputClass}
            value={stockForm.warehouseId}
            onChange={(event) =>
              setStockForm((current) => ({
                ...current,
                warehouseId: event.target.value,
              }))
            }
          >
            <option value="">Choose destination warehouse</option>
            {data.warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name} ({warehouse.code})
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Quantity to Add"
          hint="Whole numbers or up to 3 decimal places."
        >
          <input
            type="number"
            min="1"
            step="1"
            inputMode="decimal"
            className={inputClass}
            placeholder="Enter quantity"
            value={stockForm.quantity}
            onChange={(event) =>
              setStockForm((current) => ({
                ...current,
                quantity: event.target.value,
              }))
            }
          />
        </Field>

        <Field label="Reference Number" hint="Optional">
          <input
            className={inputClass}
            value={stockForm.reference}
            onChange={(event) =>
              setStockForm((current) => ({
                ...current,
                reference: event.target.value,
              }))
            }
            placeholder="e.g. Opening stock or manual entry"
          />
        </Field>

        <Field label="Notes" hint="Optional">
          <textarea
            rows={3}
            className={inputClass}
            value={stockForm.notes}
            onChange={(event) =>
              setStockForm((current) => ({
                ...current,
                notes: event.target.value,
              }))
            }
            placeholder="Enter additional information..."
          />
        </Field>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-900">
            Stock will be updated immediately
          </p>
          <p className="mt-1 text-xs text-amber-800">
            The entered quantity is added to the selected warehouse&apos;s existing
            stock. A stock movement record is also saved. No purchase invoice
            or supplier transaction is created.
          </p>
        </div>
      </Modal>
    )
  }

  {
    popup === "supplier" && (
      <Modal
        title="Add Supplier"
        subtitle="Create a supplier and automatically select it for this purchase."
        onClose={() => !popupSaving && setPopup("")}
        footer={
          <>
            <button type="button" onClick={() => setPopup("")} disabled={popupSaving} className={buttonSecondary}>Cancel</button>
            <button type="button" onClick={createSupplier} disabled={popupSaving} className={buttonPrimary}>{popupSaving ? "Saving..." : "Create Supplier"}</button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company Name">
            <input className={inputClass} value={supplierForm.company_name} onChange={(e) => setSupplierForm((v) => ({ ...v, company_name: e.target.value }))} />
          </Field>
          <Field label="Supplier Code">
            <input className={inputClass} value={supplierForm.vendor_code} onChange={(e) => setSupplierForm((v) => ({ ...v, vendor_code: e.target.value }))} />
          </Field>
          <Field label="Contact Person">
            <input className={inputClass} value={supplierForm.contact_person} onChange={(e) => setSupplierForm((v) => ({ ...v, contact_person: e.target.value }))} />
          </Field>
          <Field label="Phone">
            <input className={inputClass} value={supplierForm.phone} onChange={(e) => setSupplierForm((v) => ({ ...v, phone: e.target.value }))} />
          </Field>
          <Field label="Email">
            <input type="email" className={inputClass} value={supplierForm.email} onChange={(e) => setSupplierForm((v) => ({ ...v, email: e.target.value }))} />
          </Field>
          <Field label="City">
            <input className={inputClass} value={supplierForm.city} onChange={(e) => setSupplierForm((v) => ({ ...v, city: e.target.value }))} />
          </Field>
          <Field label="Country">
            <input className={inputClass} value={supplierForm.country} onChange={(e) => setSupplierForm((v) => ({ ...v, country: e.target.value }))} />
          </Field>
          <Field label="Address">
            <input className={inputClass} value={supplierForm.address} onChange={(e) => setSupplierForm((v) => ({ ...v, address: e.target.value }))} />
          </Field>
        </div>
      </Modal>
    )
  }

  {
    popup === "locations" && (
      <Modal
        title="Warehouse Location Management"
        subtitle={`Assign a warehouse, rack and bin to purchase item ${activeItemIndex + 1}.`}
        onClose={() => !popupSaving && setPopup("")}
        footer={
          <button
            type="button"
            onClick={() => setPopup("")}
            disabled={popupSaving}
            className={buttonSecondary}
          >
            Close
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setLocationTab("select")}
            className={`rounded-md px-3 py-2 text-sm font-semibold ${locationTab === "select"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500"
              }`}
          >
            Select Warehouse
          </button>

          <button
            type="button"
            onClick={() => setLocationTab("warehouse")}
            className={`rounded-md px-3 py-2 text-sm font-semibold ${locationTab === "warehouse"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500"
              }`}
          >
            Create Warehouse
          </button>
        </div>

        {locationTab === "select" && (
          <div className="space-y-4">
            <Field label="Select Existing Warehouse">
              <select
                className={inputClass}
                value={form.warehouseId}
                onChange={(e) => selectWarehouseForLocation(e.target.value)}
              >
                <option value="">Select warehouse</option>
                {data.warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.code})
                  </option>
                ))}
              </select>
            </Field>

            <button
              type="button"
              onClick={() => setLocationTab("rack")}
              disabled={!form.warehouseId}
              className={`${buttonPrimary} w-full`}
            >
              Continue to Rack and Bin
            </button>
          </div>
        )}

        {locationTab === "warehouse" && (
          <div className="space-y-4">
            <Field label="Warehouse Name">
              <input
                className={inputClass}
                value={warehouseForm.name}
                onChange={(e) =>
                  setWarehouseForm((v) => ({ ...v, name: e.target.value }))
                }
                placeholder="e.g. Central Warehouse"
              />
            </Field>

            <Field label="Warehouse Code">
              <input
                className={inputClass}
                value={warehouseForm.code}
                onChange={(e) =>
                  setWarehouseForm((v) => ({ ...v, code: e.target.value }))
                }
                placeholder="e.g. WH-001"
              />
            </Field>

            <Field label="Address">
              <textarea
                rows={3}
                className={inputClass}
                value={warehouseForm.address}
                onChange={(e) =>
                  setWarehouseForm((v) => ({ ...v, address: e.target.value }))
                }
              />
            </Field>

            <button
              type="button"
              onClick={createWarehouse}
              disabled={popupSaving}
              className={`${buttonPrimary} w-full`}
            >
              {popupSaving ? "Creating..." : "Create Warehouse"}
            </button>
          </div>
        )}

        {locationTab === "rack" && (
          <div className="space-y-4">
            <Field label="Selected Warehouse">
              <select
                className={inputClass}
                value={form.warehouseId}
                onChange={(e) => selectWarehouseForLocation(e.target.value)}
              >
                <option value="">Select warehouse</option>
                {data.warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Select Existing Rack">
              <select
                className={inputClass}
                value={binForm.rackId}
                onChange={(e) =>
                  setBinForm((v) => ({ ...v, rackId: e.target.value }))
                }
              >
                <option value="">Select rack</option>
                {visibleRackOptions.map((rack) => (
                  <option key={rack.id} value={rack.id}>
                    {rack.code} — {rack.name}
                  </option>
                ))}
              </select>
            </Field>

            {visibleRackOptions.length === 0 && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                No rack exists for this warehouse. Create a rack below.
              </p>
            )}

            <div className="border-t border-slate-200 pt-4">
              <h4 className="mb-3 text-sm font-bold text-slate-900">
                Create New Rack
              </h4>

              <div className="space-y-3">
                <Field label="Rack Code">
                  <input
                    className={inputClass}
                    value={rackForm.code}
                    onChange={(e) =>
                      setRackForm((v) => ({ ...v, code: e.target.value }))
                    }
                    placeholder="e.g. RACK-A"
                  />
                </Field>

                <Field label="Rack Name">
                  <input
                    className={inputClass}
                    value={rackForm.name}
                    onChange={(e) =>
                      setRackForm((v) => ({ ...v, name: e.target.value }))
                    }
                    placeholder="e.g. Tyre Storage Rack A"
                  />
                </Field>

                <button
                  type="button"
                  onClick={createRack}
                  disabled={popupSaving || !form.warehouseId}
                  className={buttonSecondary}
                >
                  {popupSaving ? "Saving..." : "Create Rack"}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLocationTab("bin")}
              disabled={!binForm.rackId}
              className={`${buttonPrimary} w-full`}
            >
              Continue to Bin
            </button>
          </div>
        )}

        {locationTab === "bin" && (
          <div className="space-y-4">
            <Field label="Selected Rack">
              <select
                className={inputClass}
                value={binForm.rackId}
                onChange={(e) =>
                  setBinForm((v) => ({ ...v, rackId: e.target.value }))
                }
              >
                <option value="">Select rack</option>
                {visibleRackOptions.map((rack) => (
                  <option key={rack.id} value={rack.id}>
                    {rack.code} — {rack.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Select Existing Bin">
              <select
                className={inputClass}
                value={form.items[activeItemIndex]?.binId || ""}
                onChange={(e) => selectExistingBin(e.target.value)}
              >
                <option value="">Select bin</option>

                {selectedWarehouseBins
                  .filter((bin) => {
                    const binRackId = bin.rack_id ?? bin.rackId;

                    return (
                      !binForm.rackId ||
                      String(binRackId) === String(binForm.rackId)
                    );
                  })
                  .map((bin) => (
                    <option key={bin.id} value={bin.id}>
                      {bin.rack_code ? `${bin.rack_code} / ` : ""}
                      {bin.code || bin.name || `Bin ${bin.id}`}
                    </option>
                  ))}
              </select>

              <p className="mt-1 text-xs text-slate-500">
                {selectedWarehouseBins.length} bins available in this warehouse.
              </p>
            </Field>

            <div className="border-t border-slate-200 pt-4">
              <h4 className="mb-3 text-sm font-bold text-slate-900">
                Create New Bin
              </h4>

              <Field label="Bin Code">
                <input
                  className={inputClass}
                  value={binForm.code}
                  onChange={(e) =>
                    setBinForm((v) => ({ ...v, code: e.target.value }))
                  }
                  placeholder="e.g. BIN-001"
                />
              </Field>

              <div className="mt-3">
                <Field label="Bin Name">
                  <input
                    className={inputClass}
                    value={binForm.name}
                    onChange={(e) =>
                      setBinForm((v) => ({ ...v, name: e.target.value }))
                    }
                    placeholder="Optional bin name"
                  />
                </Field>
              </div>

              <button
                type="button"
                onClick={createBin}
                disabled={popupSaving || !binForm.rackId}
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {popupSaving ? "Saving..." : "Create Bin and Select"}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPopup("")}
              disabled={!form.items[activeItemIndex]?.binId}
              className={`${buttonPrimary} w-full`}
            >
              Use Selected Location
            </button>
          </div>
        )}
      </Modal>
    )
  }

  {
    paymentPurchase && (
      <Modal
        title="Record Supplier Payment"
        subtitle={`${paymentPurchase.invoice_number} · ${paymentPurchase.vendor_name || ""}`}
        onClose={() => !paymentSaving && setPaymentPurchase(null)}
        footer={
          <>
            <button type="button" onClick={() => setPaymentPurchase(null)} disabled={paymentSaving} className={buttonSecondary}>Close</button>
            <button type="button" onClick={savePayment} disabled={paymentSaving} className={buttonPrimary}>{paymentSaving ? "Saving..." : "Save Payment"}</button>
          </>
        }
      >
        <div className="rounded-lg bg-amber-50 p-3">
          <p className="text-xs text-amber-700">Outstanding Balance</p>
          <p className="mt-1 text-xl font-bold text-amber-800">{money(paymentPurchase.balance_due, paymentPurchase.currency)}</p>
        </div>
        <Field label="Payment Date">
          <input type="date" className={inputClass} value={payment.paymentDate} onChange={(e) => setPayment((v) => ({ ...v, paymentDate: e.target.value }))} />
        </Field>
        <Field label="Payment Amount">
          <input type="number" min="1" step="1" className={inputClass} value={payment.amount} onChange={(e) => setPayment((v) => ({ ...v, amount: e.target.value }))} />
        </Field>

        <SearchableDropdown
          label="Payment Account (Cash / Bank)"
          placeholder="Select cash or bank account"
          options={paymentAccountOptions}
          value={payment.accountId}
          onChange={(value) =>
            setPayment((current) => ({
              ...current,
              accountId: value,
            }))
          }
          emptyMessage="No active cash/bank payment accounts found."
        />
        <Field label="Payment Method">
          <select className={inputClass} value={payment.paymentMethod} onChange={(e) => setPayment((v) => ({ ...v, paymentMethod: e.target.value }))}>
            {paymentMethodOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </Field>
        <Field label="Reference">
          <input className={inputClass} value={payment.reference} onChange={(e) => setPayment((v) => ({ ...v, reference: e.target.value }))} />
        </Field>
        <Field label="Notes">
          <textarea rows={3} className={inputClass} value={payment.notes} onChange={(e) => setPayment((v) => ({ ...v, notes: e.target.value }))} />
        </Field>
      </Modal>
    )
  }

  {
    detail && (
      <div
        className="fixed inset-0 z-[90] overflow-y-auto bg-slate-950/50 p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setDetail(null);
        }}
      >
        <div className="mx-auto my-6 max-w-5xl overflow-hidden rounded-xl bg-white shadow-2xl">
          {detail.loading ? (
            <div className="p-16 text-center text-sm text-slate-500">Loading purchase details...</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Purchase Invoice</p>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">{detail.purchase?.invoice_number || "Purchase"}</h3>
                  <p className="mt-1 text-sm text-slate-500">{detail.purchase?.vendor_name || "—"}</p>
                </div>
                <button type="button" onClick={() => setDetail(null)} className={buttonSecondary}>Close</button>
              </div>

              <div className="grid gap-4 border-b border-slate-100 p-5 sm:grid-cols-2 xl:grid-cols-4">
                <div><p className="text-xs text-slate-400">Purchase Status</p><div className="mt-2"><Status value={detail.purchase?.status} /></div></div>
                <div><p className="text-xs text-slate-400">Payment Status</p><div className="mt-2"><Status value={detail.purchase?.payment_status} /></div></div>
                <div><p className="text-xs text-slate-400">Warehouse</p><p className="mt-2 text-sm font-semibold">{detail.purchase?.warehouse_name || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Purchase Date</p><p className="mt-2 text-sm font-semibold">{formatDate(detail.purchase?.purchase_date)}</p></div>
                <div><p className="text-xs text-slate-400">Supplier Invoice</p><p className="mt-2 text-sm font-semibold">{detail.purchase?.supplier_invoice_number || "—"}</p></div>
                <div><p className="text-xs text-slate-400">Due Date</p><p className="mt-2 text-sm font-semibold">{formatDate(detail.purchase?.due_date)}</p></div>
                <div><p className="text-xs text-slate-400">Currency</p><p className="mt-2 text-sm font-semibold">{detail.purchase?.currency || "USD"}</p></div>
              </div>

              <div className="p-5">
                <h4 className="mb-3 text-sm font-bold text-slate-900">Purchased Products</h4>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="p-3">Product</th>
                        <th className="p-3">Bin</th>
                        <th className="p-3 text-right">Quantity</th>
                        <th className="p-3 text-right">Unit Cost</th>
                        <th className="p-3 text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(detail.items || []).map((item) => (
                        <tr key={item.id}>
                          <td className="p-3">
                            <p className="font-semibold">{item.product_name || "Unknown product"}</p>
                            <p className="mt-1 text-xs text-slate-400">{item.sku || "N/A"}</p>
                          </td>
                          <td className="p-3">{item.rack_code || "—"} / {item.bin_code || "—"}</td>
                          <td className="p-3 text-right">{Number(item.quantity || 0).toLocaleString("en-US")}</td>
                          <td className="p-3 text-right">{money(item.unit_cost, detail.purchase?.currency)}</td>
                          <td className="p-3 text-right font-semibold">{money(item.line_total, detail.purchase?.currency)}</td>
                        </tr>
                      ))}
                      {(!detail.items || detail.items.length === 0) && (
                        <tr><td colSpan={5} className="p-8 text-center text-slate-500">No purchase items found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-6 border-t border-slate-100 p-5 lg:grid-cols-2">
                <div>
                  <h4 className="mb-3 text-sm font-bold text-slate-900">Payment History</h4>
                  {!detail.payments?.length ? (
                    <p className="rounded-lg border border-dashed border-slate-200 p-5 text-sm text-slate-500">No payments recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.payments.map((item) => (
                        <div key={item.id} className="rounded-lg border border-slate-200 p-3">
                          <div className="flex justify-between gap-3">
                            <span className="font-bold">{money(item.amount, detail.purchase?.currency)}</span>
                            <span className="text-xs text-slate-500">{formatDate(item.payment_date)}</span>
                          </div>
                          <p className="mt-2 text-xs text-slate-500">{item.payment_method || "—"}{item.reference ? ` · ${item.reference}` : ""}</p>
                          {item.notes && <p className="mt-2 text-xs text-slate-500">{item.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-fit rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h4 className="mb-3 text-sm font-bold">Financial Summary</h4>
                  {[
                    ["Subtotal", detail.purchase?.subtotal],
                    ["Discount", detail.purchase?.discount_total],
                    ["Tax", detail.purchase?.tax_total],
                    ["Grand Total", detail.purchase?.grand_total],
                    ["Amount Paid", detail.purchase?.amount_paid],
                    ["Balance Due", detail.purchase?.balance_due],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3 py-2 text-sm">
                      <span className="text-slate-500">{label}</span>
                      <span className="font-semibold">{money(value, detail.purchase?.currency)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }
    </main >
  );
}