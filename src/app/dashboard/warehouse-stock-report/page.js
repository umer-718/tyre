
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const PRODUCTS_PER_PAGE = 40;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100";

function formatQuantity(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number.toFixed(3) : "0.000";
}

function formatPrice(value, currency = "USD") {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number)) return "-";
  return `${currency} ${number.toFixed(2)}`;
}

function parseBinLocations(value) {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

function getLocations(row) {
  const bins = parseBinLocations(row.bin_locations);

  return bins.length
    ? bins
    : [
        {
          warehouse_name: row.warehouse_name || "No warehouse allocation",
          warehouse_code: row.warehouse_code || "-",
          rack: "Unallocated",
          bin: "-",
          quantity: row.unallocated_quantity ?? 0,
        },
      ];
}

function getProductName(row) {
  return row.product_name || row.name || "Unnamed product";
}

function getProductId(row) {
  return String(row.product_id || row.id || "");
}

function getProductImage(row) {
  return row.image_url || row.image || "";
}

function getStock(row, key) {
  const aliases = {
    onHand: ["quantity_on_hand", "total_on_hand", "on_hand"],
    reserved: ["quantity_reserved", "total_reserved", "reserved"],
    available: ["quantity_available", "total_available", "available"],
    allocated: ["allocated_quantity", "total_allocated"],
    unallocated: ["unallocated_quantity", "total_unallocated"],
    overallocated: ["overallocated_quantity", "total_overallocated"],
  };

  for (const field of aliases[key] || []) {
    if (row[field] !== undefined && row[field] !== null) {
      return Number(row[field]) || 0;
    }
  }

  return 0;
}

function isActive(row) {
  return (
    row.is_active === true ||
    Number(row.is_active) === 1 ||
    String(row.status || "").toUpperCase() === "ACTIVE"
  );
}

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */

function SummaryCard({ label, value, description, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
    violet: "bg-violet-50 text-violet-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
            tones[tone] || tones.slate
          }`}
        >
          Stock
        </span>
      </div>

      <p className="mt-4 break-words text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-slate-400">
        {description}
      </p>
    </div>
  );
}

function ProductImage({ row }) {
  const [failed, setFailed] = useState(false);
  const image = getProductImage(row);

  if (!image || failed) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-bold tracking-wider text-slate-400">
        TYRE
      </div>
    );
  }

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
      <img
        src={image}
        alt={getProductName(row)}
        className="h-full w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
        active
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {active ? "Active" : "Archived"}
    </span>
  );
}

function StockValue({ label, value, color = "slate" }) {
  const colors = {
    slate: "text-slate-800",
    amber: "text-amber-700",
    green: "text-emerald-700",
    blue: "text-blue-700",
    red: "text-rose-700",
  };

  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={`mt-1 text-sm font-bold tabular-nums ${
          colors[color] || colors.slate
        }`}
      >
        {formatQuantity(value)}
      </p>
    </div>
  );
}

function LocationList({ row }) {
  const locations = getLocations(row);

  return (
    <div className="min-w-[220px] space-y-2">
      {locations.map((location, index) => (
        <div
          key={`${location.warehouse_id || location.warehouse_code || "warehouse"}-${location.bin_id || location.bin || "bin"}-${index}`}
          className="rounded-xl border border-slate-200 bg-slate-50 p-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-xs font-bold text-slate-800">
              {location.warehouse_name || "Warehouse"}
            </p>

            <span className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-slate-500">
              {location.warehouse_code || "-"}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>
              Rack:{" "}
              <strong className="text-slate-700">
                {location.rack || "-"}
              </strong>
            </span>

            <span>
              Bin:{" "}
              <strong className="text-slate-700">
                {location.bin || "-"}
              </strong>
            </span>
          </div>

          <div className="mt-2 border-t border-slate-200 pt-2">
            <p className="text-xs font-semibold text-slate-700">
              Quantity: {formatQuantity(location.quantity)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-4 rounded-xl border border-slate-100 p-4"
        >
          <div className="h-14 w-14 rounded-xl bg-slate-100" />

          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded bg-slate-100" />
            <div className="h-3 w-1/4 rounded bg-slate-100" />
          </div>

          <div className="hidden h-10 w-28 rounded bg-slate-100 sm:block" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ search, warehouseId }) {
  const filtered = Boolean(search || warehouseId);

  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
        <span className="text-2xl text-slate-400">0</span>
      </div>

      <h3 className="mt-5 text-base font-bold text-slate-800">
        {filtered ? "No matching products" : "No stock records found"}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {filtered
          ? "Try another search term or remove your warehouse filter."
          : "There are currently no products available in this report."}
      </p>
    </div>
  );
}

/* =========================================================
   STOCK TABLE
========================================================= */

function StockTable({ rows, loading, search, warehouseId }) {
  if (loading) return <LoadingSkeleton />;

  if (!rows.length) {
    return <EmptyState search={search} warehouseId={warehouseId} />;
  }

  return (
    <>
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[1450px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="px-5 py-4 font-bold">Product</th>
              <th className="px-4 py-4 font-bold">SKU</th>
              <th className="px-4 py-4 font-bold">Brand</th>
              <th className="px-4 py-4 font-bold">Category</th>
              <th className="px-4 py-4 text-right font-bold">Price</th>
              <th className="px-4 py-4 text-right font-bold">On Hand</th>
              <th className="px-4 py-4 text-right font-bold">Reserved</th>
              <th className="px-4 py-4 text-right font-bold">Available</th>
              <th className="px-4 py-4 font-bold">Warehouse Locations</th>
              <th className="px-4 py-4 font-bold">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr
                key={`${getProductId(row)}-${row.warehouse_id || "all"}-${index}`}
                className="transition hover:bg-blue-50/30"
              >
                <td className="px-5 py-4">
                  <div className="flex min-w-[230px] items-center gap-3">
                    <ProductImage row={row} />

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">
                        {getProductName(row)}
                      </p>

                      <p className="mt-1 line-clamp-2 max-w-[250px] text-xs leading-5 text-slate-400">
                        {row.description || "No description available"}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4 font-semibold text-slate-700">
                  {row.sku || "-"}
                </td>

                <td className="px-4 py-4 text-slate-600">
                  {row.brand || "-"}
                </td>

                <td className="px-4 py-4 text-slate-600">
                  {row.category || "-"}
                </td>

                <td className="px-4 py-4 text-right font-medium tabular-nums text-slate-700">
                  {formatPrice(row.regular_price, row.currency)}
                </td>

                <td className="px-4 py-4 text-right font-semibold tabular-nums text-slate-800">
                  {formatQuantity(getStock(row, "onHand"))}
                </td>

                <td className="px-4 py-4 text-right tabular-nums text-amber-700">
                  {formatQuantity(getStock(row, "reserved"))}
                </td>

                <td className="px-4 py-4 text-right font-bold tabular-nums text-emerald-700">
                  {formatQuantity(getStock(row, "available"))}
                </td>

                <td className="px-4 py-4">
                  <LocationList row={row} />
                </td>

                <td className="px-4 py-4">
                  <StatusBadge active={isActive(row)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 p-3 xl:hidden">
        {rows.map((row, index) => (
          <article
            key={`${getProductId(row)}-${row.warehouse_id || "all"}-${index}`}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <ProductImage row={row} />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900">
                    {getProductName(row)}
                  </h3>

                  <StatusBadge active={isActive(row)} />
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  SKU:{" "}
                  <strong className="text-slate-700">
                    {row.sku || "-"}
                  </strong>
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {row.brand || "-"} / {row.category || "-"}
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {formatPrice(row.regular_price, row.currency)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
              <StockValue label="On Hand" value={getStock(row, "onHand")} />
              <StockValue label="Reserved" value={getStock(row, "reserved")} color="amber" />
              <StockValue label="Available" value={getStock(row, "available")} color="green" />
              <StockValue label="Allocated" value={getStock(row, "allocated")} color="blue" />
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Warehouse Locations
              </p>

              <LocationList row={row} />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3">
              <StockValue label="Unallocated" value={getStock(row, "unallocated")} />
              <StockValue label="Overallocated" value={getStock(row, "overallocated")} color="red" />

              <div className="hidden sm:block">
                <StockValue label="Available" value={getStock(row, "available")} color="green" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function WarehouseStockReportPage() {
  const router = useRouter();
  const searchContainerRef = useRef(null);

  const [rows, setRows] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [totals, setTotals] = useState({});
  const [warehouses, setWarehouses] = useState([]);

  const [warehouseId, setWarehouseId] = useState("");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [warehousesLoading, setWarehousesLoading] = useState(true);

  const activeWarehouses = useMemo(
    () =>
      warehouses.filter(
        (warehouse) =>
          warehouse.is_active === true ||
          Number(warehouse.is_active) === 1
      ),
    [warehouses]
  );

  /* =====================================================
     PRODUCT DROPDOWN OPTIONS
     Preserve original API ordering.
  ===================================================== */

  const productOptions = useMemo(() => {
    const unique = new Map();

    for (const product of allProducts) {
      const id = getProductId(product);

      if (!id || unique.has(id)) continue;

      unique.set(id, product);
    }

    return Array.from(unique.values());
  }, [allProducts]);

  const filteredProductOptions = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return productOptions;

    return productOptions.filter((product) => {
      const searchable = [
        getProductName(product),
        product.sku,
        product.barcode,
        product.brand,
        product.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [productOptions, search]);

  /* =====================================================
     CLOSE DROPDOWN WHEN CLICKING OUTSIDE
  ===================================================== */

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  /* =====================================================
     DEBOUNCED SEARCH
  ===================================================== */

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  /* =====================================================
     LOAD WAREHOUSES
  ===================================================== */

  useEffect(() => {
    let cancelled = false;

    async function loadWarehouses() {
      setWarehousesLoading(true);

      try {
        const response = await fetch("/api/warehouses", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load warehouses.");
        }

        if (!cancelled) {
          setWarehouses(
            Array.isArray(data.warehouses) ? data.warehouses : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load warehouses.");
        }
      } finally {
        if (!cancelled) {
          setWarehousesLoading(false);
        }
      }
    }

    loadWarehouses();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =====================================================
     LOAD STOCK REPORT
  ===================================================== */

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams();

      if (warehouseId) {
        query.set("warehouseId", warehouseId);
      }

      if (appliedSearch) {
        query.set("search", appliedSearch);
      }

      const response = await fetch(
        `/api/reports/warehouse-stock?${query.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load report.");
      }

      const reportRows = Array.isArray(data.rows) ? data.rows : [];

      setRows(reportRows);
      setTotals(data.totals || {});

      // Preserve the complete initial unfiltered product list.
      if (!appliedSearch && !warehouseId) {
        setAllProducts(reportRows);
      }
    } catch (err) {
      setError(err.message || "Unable to load warehouse stock report.");
      setRows([]);
      setTotals({});
    } finally {
      setLoading(false);
    }
  }, [warehouseId, appliedSearch]);

  useEffect(() => {
  const timer = setTimeout(() => {
    loadReport();
  }, 0);

  return () => clearTimeout(timer);
}, [loadReport]);

  /* =====================================================
     SELECT PRODUCT FROM DROPDOWN
  ===================================================== */

  function selectProduct(product) {
    const value = product.sku || getProductName(product);

    setSearch(value);
    setAppliedSearch(value);
    setDropdownOpen(false);
  }

  function clearSearch() {
    setSearch("");
    setAppliedSearch("");
    setDropdownOpen(false);
  }

  /* =====================================================
     CSV EXPORT
  ===================================================== */

  function exportCSV() {
    if (!rows.length || exporting) return;

    setExporting(true);

    try {
      const headers = [
        "SKU",
        "Product",
        "Brand",
        "Category",
        "Price",
        "Warehouse",
        "Warehouse Code",
        "Rack",
        "Bin",
        "Bin Quantity",
        "Allocated",
        "Unallocated",
        "Overallocated",
        "On Hand",
        "Reserved",
        "Available",
        "Status",
      ];

      const values = rows.flatMap((row) =>
        getLocations(row).map((location) => [
          row.sku,
          getProductName(row),
          row.brand,
          row.category,
          row.regular_price,
          location.warehouse_name,
          location.warehouse_code,
          location.rack,
          location.bin,
          location.quantity,
          getStock(row, "allocated"),
          getStock(row, "unallocated"),
          getStock(row, "overallocated"),
          getStock(row, "onHand"),
          getStock(row, "reserved"),
          getStock(row, "available"),
          isActive(row) ? "Active" : "Archived",
        ])
      );

      const escapeCSV = (value) => {
        let text = String(value ?? "");

        if (/^[=+\-@\t\r]/.test(text)) {
          text = `'${text}`;
        }

        return `"${text.replace(/"/g, '""')}"`;
      };

      const csv = [headers, ...values]
        .map((line) => line.map(escapeCSV).join(","))
        .join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "warehouse-stock-report.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch {
      setError("Unable to export the CSV report.");
    } finally {
      setExporting(false);
    }
  }

  /* =====================================================
     PDF PRINT / SAVE
  ===================================================== */

  function exportPDF() {
    if (!rows.length || loading) return;

    setDropdownOpen(false);

    window.requestAnimationFrame(() => {
      window.print();
    });
  }

  /* =====================================================
     SUMMARY
  ===================================================== */

  const summaryCards = [
    {
      label: "Products",
      value: totals.products ?? rows.length,
      description: "Products in this report",
      tone: "blue",
    },
    {
      label: "Warehouses",
      value: totals.warehouses ?? activeWarehouses.length,
      description: "Warehouses represented",
      tone: "violet",
    },
    {
      label: "Total On Hand",
      value: formatQuantity(totals.on_hand),
      description: "Physical stock quantity",
      tone: "slate",
    },
    {
      label: "Total Reserved",
      value: formatQuantity(totals.reserved),
      description: "Stock reserved for orders",
      tone: "amber",
    },
    {
      label: "Total Available",
      value: formatQuantity(totals.available),
      description: "Stock available for use",
      tone: "green",
    },
  ];

  const hasFilters = Boolean(search || warehouseId);

  function clearFilters() {
    clearSearch();
    setWarehouseId("");
  }

  const selectedWarehouseName =
    activeWarehouses.find(
      (warehouse) => String(warehouse.id) === String(warehouseId)
    )?.name || "All Active Warehouses";

  /* =====================================================
     PDF PAGINATION
     20 UNIQUE PRODUCTS PER PRINT PAGE.
     ALL LOCATIONS ARE KEPT WITH THEIR PRODUCT.
  ===================================================== */

  const printablePages = useMemo(() => {
    const pages = [];

    for (let index = 0; index < rows.length; index += PRODUCTS_PER_PAGE) {
      pages.push(rows.slice(index, index + PRODUCTS_PER_PAGE));
    }

    return pages;
  }, [rows]);

  const reportGeneratedAt = new Date().toLocaleString();

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <>
      {/* =================================================
          PRINT-ONLY PDF REPORT
      ================================================= */}

      <div className="print-report">
  <section className="print-document">
    <div className="print-header">
      <h1>TYRE ERP</h1>
      <h2>Warehouse Stock Report</h2>

      <div className="print-meta">
        <p><strong>Generated:</strong> {reportGeneratedAt}</p>
        <p><strong>Warehouse:</strong> {selectedWarehouseName}</p>
        <p><strong>Product Search:</strong> {appliedSearch || "All products"}</p>
        <p><strong>Total Products:</strong> {rows.length}</p>
      </div>
    </div>

    <div className="print-summary">
      {summaryCards.map((card) => (
        <div className="print-summary-card" key={card.label}>
          <p>{card.label}</p>
          <strong>{card.value}</strong>
        </div>
      ))}
    </div>

    <table className="print-table">
      <thead>
        <tr>
          <th>SKU</th>
          <th>Product</th>
          <th>Brand</th>
          <th>Category</th>
          <th>Price</th>
          <th>Warehouse</th>
          <th>Rack</th>
          <th>Bin</th>
          <th>Bin Qty</th>
          <th>Allocated</th>
          <th>Unallocated</th>
          <th>Overallocated</th>
          <th>On Hand</th>
          <th>Reserved</th>
          <th>Available</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
        {rows.map((row, index) => {
          const locations = getLocations(row);

          return (
            <tr key={`${getProductId(row)}-${index}`}>
              <td>{row.sku || "-"}</td>
              <td>{getProductName(row)}</td>
              <td>{row.brand || "-"}</td>
              <td>{row.category || "-"}</td>
              <td>{formatPrice(row.regular_price, row.currency)}</td>

              <td>
                {locations.map((location, i) => (
                  <div key={i} className="print-location">
                    {location.warehouse_name || "-"}
                  </div>
                ))}
              </td>

              <td>
                {locations.map((location, i) => (
                  <div key={i} className="print-location">
                    {location.rack || "-"}
                  </div>
                ))}
              </td>

              <td>
                {locations.map((location, i) => (
                  <div key={i} className="print-location">
                    {location.bin || "-"}
                  </div>
                ))}
              </td>

              <td>
                {locations.map((location, i) => (
                  <div key={i} className="print-location">
                    {formatQuantity(location.quantity)}
                  </div>
                ))}
              </td>

              <td>{formatQuantity(getStock(row, "allocated"))}</td>
              <td>{formatQuantity(getStock(row, "unallocated"))}</td>
              <td>{formatQuantity(getStock(row, "overallocated"))}</td>
              <td>{formatQuantity(getStock(row, "onHand"))}</td>
              <td>{formatQuantity(getStock(row, "reserved"))}</td>
              <td>{formatQuantity(getStock(row, "available"))}</td>
              <td>{isActive(row) ? "Active" : "Archived"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>

    <div className="print-footer">
      <p>TYRE ERP — Warehouse Stock Report</p>
      <p>All quantities displayed to three decimal places.</p>
    </div>
  </section>
</div>

      {/* =================================================
          NORMAL SCREEN REPORT
      ================================================= */}

      <main className="screen-report min-h-screen bg-slate-50 px-3 py-5 sm:px-5 sm:py-7 lg:px-8">
        <div className="mx-auto max-w-[1750px] space-y-6">

          <div>
            <button
              type="button"
              onClick={() => router.push("/dashboard/inventory")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              Back to Inventory
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-rose-800">
                  Unable to complete the request
                </p>

                <p className="mt-1 text-sm text-rose-700">{error}</p>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* SUMMARY */}

          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Stock Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Key inventory figures for the current report.
                </p>
              </div>

              <p className="text-xs text-slate-400">
                {loading ? "Updating figures..." : "Latest report figures"}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              {summaryCards.map((card) => (
                <SummaryCard key={card.label} {...card} />
              ))}
            </div>
          </section>

          {/* REPORT */}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Product Stock Details
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Search products and view their warehouse allocations.
                </p>
              </div>

              <div className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
                {loading ? "Loading..." : `${rows.length} products`}
              </div>
            </div>

            {/* FILTERS */}

            <div className="border-b border-slate-100 bg-slate-50/70 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(230px,1fr)]">

                {/* PRODUCT SEARCH */}

                <div ref={searchContainerRef} className="relative">
                  <label
                    htmlFor="stock-search"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Search products
                  </label>

                  <div className="relative">
                    <input
                      id="stock-search"
                      type="search"
                      autoComplete="off"
                      value={search}
                      onFocus={() => setDropdownOpen(true)}
                      onClick={() => setDropdownOpen(true)}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setDropdownOpen(true);
                      }}
                      placeholder="Click to select a product or search by name, SKU, barcode..."
                      className={`${inputClass} pr-20`}
                      role="combobox"
                      aria-expanded={dropdownOpen}
                      aria-controls="stock-product-options"
                      aria-autocomplete="list"
                    />

                    <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
                      {search && (
                        <button
                          type="button"
                          onClick={clearSearch}
                          aria-label="Clear search"
                          className="rounded-md px-2 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          Clear
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDropdownOpen((open) => !open)}
                        aria-label="Toggle product dropdown"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                      >
                        <svg
                          className={`h-4 w-4 transition-transform ${
                            dropdownOpen ? "rotate-180" : ""
                          }`}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.22 7.22a.75.75 0 011.06 0L10 10.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 8.28a.75.75 0 010-1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {dropdownOpen && (
                    <div
                      id="stock-product-options"
                      role="listbox"
                      className="absolute left-0 right-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
                    >
                      <div className="sticky top-0 z-10 mb-1 flex items-center justify-between border-b border-slate-100 bg-white px-3 py-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Inventory products
                        </span>

                        <span className="text-xs text-slate-400">
                          {filteredProductOptions.length} found
                        </span>
                      </div>

                      {productOptions.length === 0 ? (
                        <p className="px-3 py-6 text-center text-sm text-slate-500">
                          No products are available in the stock report.
                        </p>
                      ) : filteredProductOptions.length === 0 ? (
                        <p className="px-3 py-6 text-center text-sm text-slate-500">
                          No products match your search.
                        </p>
                      ) : (
                        filteredProductOptions.map((product) => (
                          <button
                            key={getProductId(product)}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => selectProduct(product)}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                          >
                            <ProductImage row={product} />

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-slate-800">
                                {getProductName(product)}
                              </span>

                              <span className="mt-1 block truncate text-xs text-slate-500">
                                SKU: {product.sku || "-"}
                                {" · "}
                                Barcode: {product.barcode || "-"}
                              </span>

                              <span className="mt-1 block truncate text-xs text-slate-400">
                                Brand: {product.brand || "-"}
                                {" · "}
                                Category: {product.category || "-"}
                              </span>
                            </span>

                            <span className="shrink-0 text-xs font-semibold text-blue-600">
                              Select
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  <p className="mt-1.5 text-xs text-slate-400">
                    Click the field to browse products, or type to filter by
                    name, SKU, barcode, brand or category.
                  </p>
                </div>

                {/* WAREHOUSE FILTER */}

                <div>
                  <label
                    htmlFor="warehouse-filter"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Filter by warehouse
                  </label>

                  <select
                    id="warehouse-filter"
                    value={warehouseId}
                    onChange={(event) => setWarehouseId(event.target.value)}
                    className={inputClass}
                    disabled={warehousesLoading}
                  >
                    <option value="">
                      {warehousesLoading
                        ? "Loading warehouses..."
                        : "All active warehouses"}
                    </option>

                    {activeWarehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name} ({warehouse.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* EXPORT ACTIONS */}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Stock information is read-only on this report.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                    >
                      Clear all filters
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={exportPDF}
                    disabled={!rows.length || loading}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M7 8V3h10v5" />
                      <path d="M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
                      <path d="M7 14h10v7H7z" />
                    </svg>

                    Preview / Save PDF
                  </button>

                  <button
                    type="button"
                    onClick={exportCSV}
                    disabled={!rows.length || exporting || loading}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {exporting ? "Exporting..." : "Export CSV"}
                  </button>
                </div>
              </div>
            </div>

            {/* TABLE */}

            <StockTable
              rows={rows}
              loading={loading}
              search={search}
              warehouseId={warehouseId}
            />

            {/* FOOTER */}

            <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-slate-500">
                Archived products are retained when returned by the report API.
              </p>

              <p className="text-xs font-medium text-slate-400">
                All stock quantities are shown to 3 decimal places.
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* =================================================
          PRINT STYLES
      ================================================= */}

      <style jsx global>{`
  .print-report {
    display: none;
  }

  @media print {
    @page {
      size: A4 landscape;
      margin: 5mm;
    }

    html,
    body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      height: auto !important;
      background: white !important;
      overflow: visible !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    /* Remove dashboard layout space completely. */
    .screen-report {
      display: none !important;
    }

    body * {
      visibility: hidden !important;
    }

    .print-report,
    .print-report * {
      visibility: visible !important;
    }

    .print-report {
      display: block !important;
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      background: white !important;
      color: #111827 !important;
      font-family: Arial, Helvetica, sans-serif !important;
      font-size: 7px !important;
    }

    .print-document {
      width: 100% !important;
      height: auto !important;
    }

    .print-header {
      margin-bottom: 6px;
      border-bottom: 2px solid #1e293b;
      padding-bottom: 5px;
    }

    .print-header h1 {
      font-size: 17px;
      font-weight: 800;
    }

    .print-header h2 {
      margin-top: 2px;
      font-size: 12px;
      font-weight: 700;
    }

    .print-meta {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3px 10px;
      margin-top: 5px;
      font-size: 7px;
    }

    .print-summary {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 5px;
      margin: 6px 0;
    }

    .print-summary-card {
      border: 1px solid #cbd5e1;
      padding: 4px;
    }

    .print-summary-card p {
      font-size: 6px;
      font-weight: 700;
    }

    .print-summary-card strong {
      display: block;
      margin-top: 2px;
      font-size: 9px;
    }

    .print-table {
      width: 100% !important;
      border-collapse: collapse !important;
      table-layout: fixed !important;
      font-size: 5.5px !important;
    }

    .print-table thead {
      display: table-header-group !important;
    }

    .print-table th,
    .print-table td {
      border: 1px solid #cbd5e1 !important;
      padding: 2px !important;
      vertical-align: top !important;
      overflow-wrap: anywhere !important;
    }

    .print-table th {
      background: #e2e8f0 !important;
      font-weight: 700 !important;
    }

    .print-table tbody tr {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }

    .print-location {
      margin-bottom: 2px;
      padding-bottom: 1px;
      border-bottom: 1px dotted #cbd5e1;
    }

    .print-footer {
      display: flex;
      justify-content: space-between;
      margin-top: 5px;
      border-top: 1px solid #cbd5e1;
      padding-top: 4px;
      font-size: 6px;
    }
  }
`}</style>
    </>
  );
}
