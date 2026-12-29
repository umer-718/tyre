"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-600 focus:ring-2 focus:ring-slate-100";

const buttonClass =
  "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

function numberValue(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number : 0;
}

function formatMoney(value, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(numberValue(value));
  } catch {
    return `${numberValue(value).toFixed(2)} ${currency}`;
  }
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    cache: "no-store",
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function getActiveRacks(racks = []) {
  return racks.filter((rack) => Boolean(rack.is_active));
}

function getActiveBins(rack) {
  return (rack?.bins || []).filter((bin) => Boolean(bin.is_active));
}

const emptyWarehouseForm = {
  name: "",
  code: "",
  address: "",
  rackCode: "",
  rackName: "",
  binCode: "",
  binName: "",
};

export default function SalesReturnsPage() {
  const [activeTab, setActiveTab] = useState("new");

  const [warehouses, setWarehouses] = useState([]);
  const [locationCache, setLocationCache] = useState({});

  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceResults, setInvoiceResults] = useState([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [selections, setSelections] = useState({});

  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [refundMethod, setRefundMethod] = useState("NONE");
  const [submitting, setSubmitting] = useState(false);

  const [history, setHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState("");
  const [historySummary, setHistorySummary] = useState({
    total_returns: 0,
    total_return_value: 0,
  });

  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadingWarehouses, setLoadingWarehouses] = useState(true);

  // Sales and warehouse permissions
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const hasPermission = (moduleKey, action) =>
    permissions.some(
      (permission) =>
        permission.module_key === moduleKey &&
        permission.action === action
    );

  const canViewSales = hasPermission("sales", "view");
  const canCreateSale = hasPermission("sales", "create");
  const canCreateWarehouse = hasPermission("warehouses", "create");

  // Warehouse popup

  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [warehouseMode, setWarehouseMode] = useState("existing");
  const [savingWarehouse, setSavingWarehouse] = useState(false);

  const [warehouseForm, setWarehouseForm] = useState(emptyWarehouseForm);

  const [modalWarehouseId, setModalWarehouseId] = useState("");
  const [modalRackId, setModalRackId] = useState("");
  const [modalBinId, setModalBinId] = useState("");
  const [modalRacks, setModalRacks] = useState([]);
  const [loadingModalLocations, setLoadingModalLocations] = useState(false);

  // This location is remembered even if the invoice has not yet been selected.
  const [preferredLocation, setPreferredLocation] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Load warehouses
  |--------------------------------------------------------------------------
  */

  const loadWarehouses = useCallback(async () => {
    const data = await fetchJson("/api/warehouses");

    const activeWarehouses = (data.warehouses || []).filter(
      (warehouse) => Boolean(warehouse.is_active)
    );

    setWarehouses(activeWarehouses);

    return activeWarehouses;
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Load warehouse racks and bins
  |--------------------------------------------------------------------------
  */

  const loadLocations = useCallback(
    async (warehouseId, forceRefresh = false) => {
      if (!warehouseId) return [];

      const key = String(warehouseId);

      if (
        !forceRefresh &&
        Object.prototype.hasOwnProperty.call(locationCache, key)
      ) {
        return locationCache[key];
      }

      const data = await fetchJson(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(key)}`
      );

      const racks = data.racks || [];

      setLocationCache((previous) => ({
        ...previous,
        [key]: racks,
      }));

      return racks;
    },
    [locationCache]
  );

  /*
  |--------------------------------------------------------------------------
  | Load invoices
  |--------------------------------------------------------------------------
  */

  const loadInvoices = useCallback(async (search = "") => {
    try {
      setInvoiceLoading(true);
      setError("");
      setNotice("");

      const query = new URLSearchParams({
        search: String(search || "").trim(),
        page: "1",
        limit: "100",
        status: "COMPLETED",
      });

      const data = await fetchJson(
        `/api/sales/invoices?${query.toString()}`
      );

      setInvoiceResults(data.invoices || []);

      if (!data.invoices?.length) {
        setNotice(
          String(search || "").trim()
            ? "No completed invoices matched your search."
            : "No completed sales invoices found."
        );
      }
    } catch (err) {
      setError(err.message);
      setInvoiceResults([]);
    } finally {
      setInvoiceLoading(false);
    }
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Load return history
  |--------------------------------------------------------------------------
  */

  const loadHistory = useCallback(async (search = "") => {
    try {
      setLoadingHistory(true);
      setError("");

      const query = new URLSearchParams({
        page: "1",
        limit: "100",
        search,
      });

      const data = await fetchJson(
        `/api/sales/returns?${query.toString()}`
      );

      setHistory(data.returns || []);

      setHistorySummary(
        data.summary || {
          total_returns: 0,
          total_return_value: 0,
        }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  /*
|--------------------------------------------------------------------------
| Load current user's permissions
|--------------------------------------------------------------------------
*/

  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      try {
        const data = await fetchJson("/api/permissions/current");

        if (cancelled) return;

        const userPermissions = data.permissions || [];

        setPermissions(userPermissions);

        const canView = userPermissions.some(
          (permission) =>
            permission.module_key === "sales" &&
            permission.action === "view"
        );

        const canCreate = userPermissions.some(
          (permission) =>
            permission.module_key === "sales" &&
            permission.action === "create"
        );

        if (canView && !canCreate) {
          setActiveTab("history");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load permissions.");
        }
      } finally {
        if (!cancelled) {
          setPermissionsLoaded(true);
        }
      }
    }

    loadPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Initial page data
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!permissionsLoaded || !canViewSales) return;

    let cancelled = false;

    async function initialize() {
      setLoadingWarehouses(true);

      const results = await Promise.allSettled([
        loadWarehouses(),
        canCreateSale ? loadInvoices("") : Promise.resolve(),
        loadHistory(""),
      ]);

      if (cancelled) return;

      if (results[0].status === "rejected") {
        setError(
          results[0].reason?.message || "Unable to load warehouses."
        );
      }

      setLoadingWarehouses(false);
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [
    permissionsLoaded,
    canViewSales,
    canCreateSale,
    loadWarehouses,
    loadInvoices,
    loadHistory,
  ]);

  /*
  |--------------------------------------------------------------------------
  | New return tab
  |--------------------------------------------------------------------------
  */

  function openNewReturnTab() {
    if (!canCreateSale) {
      setError("You do not have permission to create sales returns.");
      return;
    }

    setActiveTab("new");
    setError("");
    setNotice("");

    setSelectedInvoice(null);
    setInvoiceItems([]);
    setSelections({});
    setInvoiceSearch("");

    loadInvoices("");
  }

  function searchInvoices(event) {
    event.preventDefault();
    loadInvoices(invoiceSearch);
  }

  /*
  |--------------------------------------------------------------------------
  | Warehouse popup
  |--------------------------------------------------------------------------
  */

  async function openWarehouseModal() {

    if (!canViewSales) {
      setError("You do not have permission to access sales returns.");
      return;
    }
    setError("");
    setNotice("");

    setWarehouseForm({ ...emptyWarehouseForm });

    setWarehouseMode("existing");
    setModalWarehouseId("");
    setModalRackId("");
    setModalBinId("");
    setModalRacks([]);

    setShowWarehouseModal(true);

    try {
      const activeWarehouses = await loadWarehouses();

      if (activeWarehouses.length) {
        const firstWarehouse = activeWarehouses[0];

        setModalWarehouseId(String(firstWarehouse.id));

        const racks = getActiveRacks(
          await loadLocations(firstWarehouse.id)
        );

        setModalRacks(racks);

        const firstRack =
          racks.find((rack) => getActiveBins(rack).length > 0) ||
          racks[0];

        if (firstRack) {
          setModalRackId(String(firstRack.id));

          const bins = getActiveBins(firstRack);

          if (bins.length) {
            setModalBinId(String(bins[0].id));
          }
        }
      }
    } catch (err) {
      setError(err.message);
    }
  }

  function closeWarehouseModal() {
    if (savingWarehouse) return;
    setShowWarehouseModal(false);
  }

  function updateWarehouseForm(field, value) {
    setWarehouseForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function changeModalWarehouse(warehouseId) {
    setModalWarehouseId(String(warehouseId));
    setModalRackId("");
    setModalBinId("");
    setModalRacks([]);

    if (!warehouseId) return;

    try {
      setLoadingModalLocations(true);

      const racks = getActiveRacks(
        await loadLocations(warehouseId)
      );

      setModalRacks(racks);

      const firstRack =
        racks.find((rack) => getActiveBins(rack).length > 0) ||
        racks[0];

      if (firstRack) {
        setModalRackId(String(firstRack.id));

        const bins = getActiveBins(firstRack);

        if (bins.length) {
          setModalBinId(String(bins[0].id));
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingModalLocations(false);
    }
  }

  function changeModalRack(rackId) {
    setModalRackId(String(rackId));
    setModalBinId("");

    const rack = modalRacks.find(
      (item) => Number(item.id) === Number(rackId)
    );

    const bins = getActiveBins(rack);

    if (bins.length) {
      setModalBinId(String(bins[0].id));
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Apply selected warehouse, rack and bin
  |--------------------------------------------------------------------------
  */

  function applyModalLocation() {
    const warehouse = warehouses.find(
      (item) => Number(item.id) === Number(modalWarehouseId)
    );

    const rack = modalRacks.find(
      (item) => Number(item.id) === Number(modalRackId)
    );

    const bin = getActiveBins(rack).find(
      (item) => Number(item.id) === Number(modalBinId)
    );

    if (!warehouse || !rack || !bin) {
      setError("Select a valid warehouse, rack and bin.");
      return;
    }

    const location = {
      warehouseId: String(warehouse.id),
      rackId: String(rack.id),
      binId: String(bin.id),
    };

    setPreferredLocation(location);

    const checkedIds = invoiceItems
      .filter(
        (item) => selections[String(item.sale_item_id)]?.selected
      )
      .map((item) => String(item.sale_item_id));

    const targetIds = checkedIds.length
      ? checkedIds
      : invoiceItems.map((item) => String(item.sale_item_id));

    if (targetIds.length) {
      setSelections((previous) => {
        const updated = { ...previous };

        for (const id of targetIds) {
          updated[id] = {
            ...updated[id],
            ...location,
          };
        }

        return updated;
      });
    }

    setShowWarehouseModal(false);

    setNotice(
      `Location selected: ${warehouse.name} / ${rack.code} / ${bin.code}. ${targetIds.length
        ? "The location has been applied to the return products."
        : "It will be used as the default location when you select an invoice."
      }`
    );

    setError("");
  }

  /*
  |--------------------------------------------------------------------------
  | Create new warehouse, rack and bin
  |--------------------------------------------------------------------------
  */

  async function createWarehouseAndLocations(event) {
    event.preventDefault();
    if (!canCreateWarehouse) {
      setError("You do not have permission to create warehouses.");
      return;
    }
    const name = warehouseForm.name.trim();
    const code = warehouseForm.code.trim().toUpperCase();
    const address = warehouseForm.address.trim();

    const rackCode = warehouseForm.rackCode.trim().toUpperCase();
    const rackName = warehouseForm.rackName.trim();

    const binCode = warehouseForm.binCode.trim().toUpperCase();
    const binName = warehouseForm.binName.trim();

    if (!name || !code || !rackCode || !binCode) {
      setError(
        "Warehouse name, warehouse code, rack code and bin code are required."
      );
      return;
    }

    if (!/^[A-Z0-9_-]{2,30}$/.test(code)) {
      setError("Warehouse code must contain 2 to 30 valid characters.");
      return;
    }

    if (!/^[A-Z0-9_-]{1,30}$/.test(rackCode)) {
      setError("Rack code must contain 1 to 30 valid characters.");
      return;
    }

    if (!/^[A-Z0-9_-]{1,30}$/.test(binCode)) {
      setError("Bin code must contain 1 to 30 valid characters.");
      return;
    }

    try {
      setSavingWarehouse(true);
      setError("");
      setNotice("");

      const warehouseData = await fetchJson("/api/warehouses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          code,
          address,
        }),
      });

      const newWarehouse = warehouseData.warehouse;

      if (!newWarehouse?.id) {
        throw new Error(
          "Warehouse was created, but its ID was not returned."
        );
      }

      const rackData = await fetchJson("/api/warehouse-locations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          warehouseId: Number(newWarehouse.id),
          code: rackCode,
          name: rackName,
        }),
      });

      const newRack = rackData.rack;

      if (!newRack?.id) {
        throw new Error(
          "Warehouse was created, but the rack ID was not returned."
        );
      }

      const binData = await fetchJson(
        "/api/warehouse-locations/bins",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rackId: Number(newRack.id),
            code: binCode,
            name: binName,
          }),
        }
      );

      const newBin = binData.bin;

      if (!newBin?.id) {
        throw new Error(
          "Warehouse and rack were created, but the bin ID was not returned."
        );
      }

      await loadWarehouses();

      const refreshedRacks = await loadLocations(
        newWarehouse.id,
        true
      );

      setLocationCache((previous) => ({
        ...previous,
        [String(newWarehouse.id)]: refreshedRacks,
      }));

      const location = {
        warehouseId: String(newWarehouse.id),
        rackId: String(newRack.id),
        binId: String(newBin.id),
      };

      setPreferredLocation(location);

      const checkedIds = invoiceItems
        .filter(
          (item) => selections[String(item.sale_item_id)]?.selected
        )
        .map((item) => String(item.sale_item_id));

      const targetIds = checkedIds.length
        ? checkedIds
        : invoiceItems.map((item) => String(item.sale_item_id));

      if (targetIds.length) {
        setSelections((previous) => {
          const updated = { ...previous };

          for (const id of targetIds) {
            updated[id] = {
              ...updated[id],
              ...location,
            };
          }

          return updated;
        });
      }

      setShowWarehouseModal(false);

      setNotice(
        `Warehouse "${newWarehouse.name}", rack "${rackCode}" and bin "${binCode}" created successfully.`
      );

      setWarehouseForm({ ...emptyWarehouseForm });
    } catch (err) {
      setError(
        `${err.message} If the warehouse or rack was already created, check the warehouse list before trying again.`
      );
    } finally {
      setSavingWarehouse(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Select invoice and load returnable items
  |--------------------------------------------------------------------------
  */

  async function selectInvoice(invoice) {
    try {
      setError("");
      setNotice("");
      setInvoiceLoading(true);

      const data = await fetchJson(
        `/api/sales/returns?invoiceId=${invoice.id}`
      );

      const items = data.items || [];

      const uniqueWarehouseIds = [
        ...new Set(items.map((item) => Number(item.warehouse_id))),
      ];

      const locationResults = await Promise.all(
        uniqueWarehouseIds.map(async (warehouseId) => ({
          warehouseId,
          racks: await loadLocations(warehouseId),
        }))
      );

      const locationMap = {};

      for (const result of locationResults) {
        locationMap[String(result.warehouseId)] = result.racks;
      }

      const initialSelections = {};

      for (const item of items) {
        const originalWarehouseId = String(item.warehouse_id);

        let warehouseId = originalWarehouseId;

        const racks = getActiveRacks(
          locationMap[originalWarehouseId] || []
        );

        let selectedRack = racks.find(
          (rack) => Number(rack.id) === Number(item.rack_id)
        );

        if (
          !selectedRack ||
          !getActiveBins(selectedRack).length
        ) {
          selectedRack =
            racks.find((rack) => getActiveBins(rack).length > 0) ||
            racks[0];
        }

        const bins = getActiveBins(selectedRack);

        let selectedBin =
          bins.find(
            (bin) => Number(bin.id) === Number(item.bin_id)
          ) || bins[0];

        if (preferredLocation) {
          const preferredWarehouse = warehouses.find(
            (warehouse) =>
              Number(warehouse.id) ===
              Number(preferredLocation.warehouseId)
          );

          if (preferredWarehouse) {
            const preferredRacks = getActiveRacks(
              locationCache[preferredLocation.warehouseId] || []
            );

            const preferredRack = preferredRacks.find(
              (rack) =>
                Number(rack.id) === Number(preferredLocation.rackId)
            );

            const preferredBin = getActiveBins(preferredRack).find(
              (bin) =>
                Number(bin.id) === Number(preferredLocation.binId)
            );

            if (preferredRack && preferredBin) {
              warehouseId = preferredLocation.warehouseId;
              selectedRack = preferredRack;
              selectedBin = preferredBin;
            }
          }
        }

        initialSelections[String(item.sale_item_id)] = {
          selected: false,
          quantity: String(
            Math.min(1, numberValue(item.returnable_quantity))
          ),
          warehouseId,
          rackId: selectedRack ? String(selectedRack.id) : "",
          binId: selectedBin ? String(selectedBin.id) : "",
        };
      }

      setSelectedInvoice(data.invoice);
      setInvoiceItems(items);
      setSelections(initialSelections);

      setReason("");
      setNotes("");
      setRefundMethod("NONE");

      // Clear invoice search results after selection.
      // The invoice selection section is hidden while selectedInvoice exists.
      setInvoiceResults([]);
      setInvoiceSearch("");
      setActiveTab("new");
    } catch (err) {
      setError(err.message);
    } finally {
      setInvoiceLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Change product warehouse
  |--------------------------------------------------------------------------
  */

  async function changeWarehouse(saleItemId, warehouseId) {
    try {
      const racks = getActiveRacks(
        await loadLocations(warehouseId)
      );

      const selectedRack =
        racks.find((rack) => getActiveBins(rack).length > 0) ||
        racks[0];

      const bins = getActiveBins(selectedRack);

      setSelections((previous) => ({
        ...previous,
        [String(saleItemId)]: {
          ...previous[String(saleItemId)],
          warehouseId: String(warehouseId),
          rackId: selectedRack ? String(selectedRack.id) : "",
          binId: bins[0] ? String(bins[0].id) : "",
        },
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Change product rack
  |--------------------------------------------------------------------------
  */

  function changeRack(saleItemId, rackId, warehouseId) {
    const racks = locationCache[String(warehouseId)] || [];

    const rack = racks.find(
      (item) => Number(item.id) === Number(rackId)
    );

    const bins = getActiveBins(rack);

    setSelections((previous) => ({
      ...previous,
      [String(saleItemId)]: {
        ...previous[String(saleItemId)],
        rackId: String(rackId),
        binId: bins[0] ? String(bins[0].id) : "",
      },
    }));
  }

  /*
  |--------------------------------------------------------------------------
  | Update product selection
  |--------------------------------------------------------------------------
  */

  function updateSelection(saleItemId, field, value) {
    setSelections((previous) => ({
      ...previous,
      [String(saleItemId)]: {
        ...previous[String(saleItemId)],
        [field]: value,
      },
    }));
  }

  /*
  |--------------------------------------------------------------------------
  | Selected products and estimated return amount
  |--------------------------------------------------------------------------
  */

  const selectedItems = useMemo(() => {
    return invoiceItems.filter((item) => {
      const selection = selections[String(item.sale_item_id)];

      return (
        selection?.selected &&
        numberValue(item.returnable_quantity) > 0
      );
    });
  }, [invoiceItems, selections]);

  const estimatedTotal = useMemo(() => {
    return selectedItems.reduce((total, item) => {
      const selection = selections[String(item.sale_item_id)];

      const soldQuantity = numberValue(item.sold_quantity);
      const quantity = numberValue(selection?.quantity);

      if (!soldQuantity || !quantity) return total;

      return (
        total +
        (numberValue(item.line_total) * quantity) / soldQuantity
      );
    }, 0);
  }, [selectedItems, selections]);

  /*
  |--------------------------------------------------------------------------
  | Submit return
  |--------------------------------------------------------------------------
  */

  async function submitReturn(event) {
    event.preventDefault();
    if (!canCreateSale) {
      setError("You do not have permission to create sales returns.");
      return;
    }
    if (!selectedInvoice) {
      setError("Select an original invoice first.");
      return;
    }

    if (!reason.trim()) {
      setError("Enter the return reason.");
      return;
    }

    if (!selectedItems.length) {
      setError("Select at least one product.");
      return;
    }

    const returnItems = [];

    for (const item of selectedItems) {
      const selection = selections[String(item.sale_item_id)];

      const quantity = Number(selection.quantity);
      const available = numberValue(item.returnable_quantity);

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > available
      ) {
        setError(
          `Invalid return quantity for ${item.product_name}.`
        );
        return;
      }

      if (
        !selection.warehouseId ||
        !selection.rackId ||
        !selection.binId
      ) {
        setError(
          `Select warehouse, rack and bin for ${item.product_name}.`
        );
        return;
      }

      returnItems.push({
        saleItemId: Number(item.sale_item_id),
        quantity,
        warehouseId: Number(selection.warehouseId),
        binId: Number(selection.binId),
      });
    }

    try {
      setSubmitting(true);
      setError("");
      setNotice("");

      const requestKey =
        globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(16).slice(2)}`;

      const data = await fetchJson("/api/sales/returns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          invoiceId: Number(selectedInvoice.id),
          requestKey,
          reason: reason.trim(),
          notes: notes.trim(),
          refundMethod,
          items: returnItems,
        }),
      });

      setNotice(
        `Return ${data.return.return_number} created successfully. Stock has been restored.`
      );

      setSelectedInvoice(null);
      setInvoiceItems([]);
      setSelections({});

      setInvoiceSearch("");
      setInvoiceResults([]);

      setReason("");
      setNotes("");
      setRefundMethod("NONE");

      await Promise.all([
        loadHistory(historySearch),
        loadInvoices(""),
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  /*
|--------------------------------------------------------------------------
| Page
|--------------------------------------------------------------------------
*/

  if (!permissionsLoaded) {
    return (
      <div className="flex min-h-[300px] items-center justify-center p-6">
        <p className="text-sm font-medium text-slate-500">
          Loading permissions...
        </p>
      </div>
    );
  }

  if (!canViewSales) {
    return (
      <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-6 md:m-6">
        <h2 className="text-lg font-bold text-red-800">
          Access Denied
        </h2>
        <p className="mt-2 text-sm text-red-700">
          You do not have permission to view Sales Returns.
          Contact your administrator to request access.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Sales Returns
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage customer returns and restore warehouse stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/sales"
            className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
          >
            Back to Sales
          </Link>

          {canCreateSale && (
            <button
              type="button"
              onClick={openNewReturnTab}
              className={`${buttonClass} ${activeTab === "new"
                  ? "bg-black text-white"
                  : "border border-slate-300 bg-white text-slate-700"
                }`}
            >
              New Return
            </button>
          )}

          {/* <button
            type="button"
            onClick={() => {
              setActiveTab("history");
              setError("");
              setNotice("");
              loadHistory(historySearch);
            }}
            className={`${buttonClass} ${
              activeTab === "history"
                ? "bg-black text-white"
                : "border border-slate-300 bg-white text-slate-700"
            }`}
          >
            Return History
          </button> */}
        </div>
      </div>

      {/* Messages */}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* NEW RETURN */}

      {activeTab === "new" && (
        <div className="space-y-6">
          {/* Invoice selection: hidden after selecting an invoice */}

          {!selectedInvoice && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    1. Select Original Sales Invoice
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Completed sales invoices are displayed automatically.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openWarehouseModal}
                    disabled={loadingWarehouses || savingWarehouse}
                    className={`${buttonClass} bg-black text-white`}
                  >
                    Add / Select Warehouse
                  </button>

                  <button
                    type="button"
                    onClick={() => loadInvoices("")}
                    disabled={invoiceLoading || loadingWarehouses}
                    className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}
                  >
                    {invoiceLoading ? "Loading..." : "Show All Invoices"}
                  </button>
                </div>
              </div>

              {preferredLocation && (
                <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <span className="font-semibold">
                    Default return location selected.
                  </span>{" "}
                  This location will be used when you select an invoice.
                </div>
              )}

              <form
                onSubmit={searchInvoices}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <input
                  className={inputClass}
                  value={invoiceSearch}
                  onChange={(event) =>
                    setInvoiceSearch(event.target.value)
                  }
                  placeholder="Invoice number, customer name, phone, product name, SKU or barcode..."
                />

                <button
                  type="submit"
                  disabled={invoiceLoading || loadingWarehouses}
                  className={`${buttonClass} bg-black text-white`}
                >
                  {invoiceLoading ? "Loading..." : "Search Invoices"}
                </button>
              </form>

              <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {invoiceResults.map((invoice) => (
                      <tr key={invoice.id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {invoice.invoice_number}
                        </td>

                        <td className="px-4 py-3 text-slate-700">
                          {invoice.customer_name || "Walk-in customer"}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {formatDate(invoice.sale_date)}
                        </td>

                        <td className="px-4 py-3 font-medium">
                          {formatMoney(
                            invoice.grand_total,
                            invoice.currency
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => selectInvoice(invoice)}
                            disabled={invoiceLoading}
                            className="rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white"
                          >
                            Select Invoice
                          </button>
                        </td>
                      </tr>
                    ))}

                    {!invoiceResults.length && !invoiceLoading && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-sm text-slate-500"
                        >
                          {error
                            ? "Unable to load invoices. Check the error message above."
                            : "No completed invoices found."}
                        </td>
                      </tr>
                    )}

                    {invoiceLoading && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-sm text-slate-500"
                        >
                          Loading invoices...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                Showing {invoiceResults.length} invoice(s).
              </p>
            </section>
          )}

          {/* Selected invoice */}

          {selectedInvoice && (
            <>
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      1. Original Invoice Details
                    </h2>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {selectedInvoice.invoice_number}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {selectedInvoice.customer_name || "Walk-in customer"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(selectedInvoice.sale_date)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      Original Invoice Total
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {formatMoney(
                        selectedInvoice.grand_total,
                        selectedInvoice.currency
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInvoice(null);
                        setInvoiceItems([]);
                        setSelections({});
                        setInvoiceSearch("");
                        setError("");
                        setNotice("");
                        loadInvoices("");
                      }}
                      className="mt-3 text-xs font-semibold text-red-600 hover:underline"
                    >
                      Change Invoice
                    </button>
                  </div>
                </div>
              </section>

              {/* Invoice items */}

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      2. Select Products and Return Quantities
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Select the destination warehouse, rack and bin for returned stock.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openWarehouseModal}
                    className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}
                  >
                    Change Return Location
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1150px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-3">Select</th>
                        <th className="px-3 py-3">Product</th>
                        <th className="px-3 py-3">Sold</th>
                        <th className="px-3 py-3">Returned</th>
                        <th className="px-3 py-3">Available</th>
                        <th className="px-3 py-3">Return Qty</th>
                        <th className="px-3 py-3">Warehouse</th>
                        <th className="px-3 py-3">Rack</th>
                        <th className="px-3 py-3">Bin</th>
                        <th className="px-3 py-3">Return Value</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {invoiceItems.map((item) => {
                        const key = String(item.sale_item_id);
                        const selection = selections[key] || {};

                        const available = numberValue(
                          item.returnable_quantity
                        );

                        const racks = getActiveRacks(
                          locationCache[String(selection.warehouseId)] || []
                        );

                        const selectedRack = racks.find(
                          (rack) =>
                            Number(rack.id) === Number(selection.rackId)
                        );

                        const bins = getActiveBins(selectedRack);

                        const quantity = numberValue(selection.quantity);
                        const sold = numberValue(item.sold_quantity);

                        const estimatedValue =
                          sold > 0
                            ? (numberValue(item.line_total) * quantity) / sold
                            : 0;

                        return (
                          <tr key={key}>
                            <td className="px-3 py-3">
                              <input
                                type="checkbox"
                                checked={Boolean(selection.selected)}
                                disabled={available <= 0}
                                onChange={(event) =>
                                  updateSelection(
                                    item.sale_item_id,
                                    "selected",
                                    event.target.checked
                                  )
                                }
                                className="h-4 w-4 accent-black"
                              />
                            </td>

                            <td className="px-3 py-3">
  <p className="font-semibold text-slate-900">
    {item.product_name}
  </p>

  <p className="mt-1 text-xs text-slate-500">
    SKU: {item.sku || "-"}
  </p>

  <p className="mt-1 text-xs text-slate-500">
    Barcode:{" "}
    <span className="font-medium text-slate-700">
      {item.barcode || "-"}
    </span>
  </p>
</td>

                            <td className="px-3 py-3">
                              {item.sold_quantity}
                            </td>

                            <td className="px-3 py-3">
                              {item.returned_quantity}
                            </td>

                            <td className="px-3 py-3 font-semibold">
                              {item.returnable_quantity}
                            </td>

                            <td className="px-3 py-3">
                              <input
                                type="number"
                                min="1"
                                max={available}
                                step="1"
                                disabled={
                                  available <= 0 || !selection.selected
                                }
                                value={selection.quantity || ""}
                                onChange={(event) =>
                                  updateSelection(
                                    item.sale_item_id,
                                    "quantity",
                                    event.target.value
                                  )
                                }
                                className="w-24 rounded-lg border border-slate-300 px-2 py-2 text-sm disabled:bg-slate-100"
                              />
                            </td>

                            <td className="px-3 py-3">
                              <select
                                disabled={!selection.selected}
                                value={selection.warehouseId || ""}
                                onChange={(event) =>
                                  changeWarehouse(
                                    item.sale_item_id,
                                    event.target.value
                                  )
                                }
                                className="w-40 rounded-lg border border-slate-300 px-2 py-2 text-sm disabled:bg-slate-100"
                              >
                                <option value="">Select warehouse</option>

                                {warehouses.map((warehouse) => (
                                  <option
                                    key={warehouse.id}
                                    value={warehouse.id}
                                  >
                                    {warehouse.name}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className="px-3 py-3">
                              <select
                                disabled={
                                  !selection.selected || !racks.length
                                }
                                value={selection.rackId || ""}
                                onChange={(event) =>
                                  changeRack(
                                    item.sale_item_id,
                                    event.target.value,
                                    selection.warehouseId
                                  )
                                }
                                className="w-32 rounded-lg border border-slate-300 px-2 py-2 text-sm disabled:bg-slate-100"
                              >
                                <option value="">Select rack</option>

                                {racks.map((rack) => (
                                  <option key={rack.id} value={rack.id}>
                                    {rack.code} - {rack.name}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className="px-3 py-3">
                              <select
                                disabled={
                                  !selection.selected || !bins.length
                                }
                                value={selection.binId || ""}
                                onChange={(event) =>
                                  updateSelection(
                                    item.sale_item_id,
                                    "binId",
                                    event.target.value
                                  )
                                }
                                className="w-32 rounded-lg border border-slate-300 px-2 py-2 text-sm disabled:bg-slate-100"
                              >
                                <option value="">Select bin</option>

                                {bins.map((bin) => (
                                  <option key={bin.id} value={bin.id}>
                                    {bin.code} - {bin.name}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className="px-3 py-3 font-semibold text-slate-900">
                              {formatMoney(
                                estimatedValue,
                                selectedInvoice.currency
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {invoiceItems.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No products found in this invoice.
                  </p>
                )}
              </section>

              {/* Return details */}

              <form
                onSubmit={submitReturn}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h2 className="mb-4 text-base font-semibold text-slate-900">
                  3. Return Details and Confirmation
                </h2>

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Return Reason *
                    </label>

                    <textarea
                      required
                      maxLength={2000}
                      rows={4}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="Enter the reason for returning these products..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Additional Notes
                    </label>

                    <textarea
                      maxLength={5000}
                      rows={4}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Optional notes..."
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Refund / Credit Method
                    </label>

                    <select
                      value={refundMethod}
                      onChange={(event) =>
                        setRefundMethod(event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="NONE">No refund recorded</option>
                      <option value="CASH">Cash</option>
                      <option value="BANK">Bank</option>
                      <option value="CREDIT_NOTE">Credit Note</option>
                      <option value="ACCOUNT_CREDIT">
                        Customer Account Credit
                      </option>
                    </select>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium uppercase text-slate-500">
                      Selected Products
                    </p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {selectedItems.length}
                    </p>

                    <p className="mt-3 text-xs font-medium uppercase text-slate-500">
                      Estimated Return Value
                    </p>

                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {formatMoney(
                        estimatedTotal,
                        selectedInvoice.currency
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-col justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
                  <p className="max-w-xl text-xs text-slate-500">
                    Stock will be restored to the selected warehouse and bin
                    when the return is successfully submitted.
                  </p>

                  <button
                    type="submit"
                    disabled={
                      !canCreateSale ||
                      submitting ||
                      selectedItems.length === 0 ||
                      !reason.trim()
                    }
                    className={`${buttonClass} bg-black px-6 text-white`}
                  >
                    {submitting
                      ? "Processing Return..."
                      : "Confirm Sales Return"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}

      {/* RETURN HISTORY */}

      {activeTab === "history" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">Total Returns</p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {historySummary.total_returns}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">Total Return Value</p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatMoney(historySummary.total_return_value)}
              </p>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                loadHistory(historySearch);
              }}
              className="mb-5 flex flex-col gap-3 sm:flex-row"
            >
              <input
                className={inputClass}
                value={historySearch}
                onChange={(event) =>
                  setHistorySearch(event.target.value)
                }
                placeholder="Search return number, invoice or customer..."
              />

              <button
                type="submit"
                disabled={loadingHistory}
                className={`${buttonClass} bg-black text-white`}
              >
                {loadingHistory ? "Loading..." : "Search"}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-3">Return Number</th>
                    <th className="px-3 py-3">Invoice</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Products</th>
                    <th className="px-3 py-3">Quantity</th>
                    <th className="px-3 py-3">Return Value</th>
                    <th className="px-3 py-3">Method</th>
                    <th className="px-3 py-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {item.return_number}
                      </td>

                      <td className="px-3 py-3">
                        {item.invoice_number}
                      </td>

                      <td className="px-3 py-3">
                        {item.customer_name || "Walk-in customer"}
                      </td>

                      <td className="px-3 py-3 text-slate-600">
                        {formatDate(item.return_date)}
                      </td>

                      <td className="px-3 py-3">{item.item_count}</td>

                      <td className="px-3 py-3">{item.total_quantity}</td>

                      <td className="px-3 py-3 font-semibold">
                        {formatMoney(item.refund_total)}
                      </td>

                      <td className="px-3 py-3">{item.refund_method}</td>

                      <td className="px-3 py-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!history.length && !loadingHistory && (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-3 py-10 text-center text-slate-500"
                      >
                        No sales returns found.
                      </td>
                    </tr>
                  )}

                  {loadingHistory && (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-3 py-10 text-center text-slate-500"
                      >
                        Loading return history...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* WAREHOUSE POPUP */}

      {showWarehouseModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeWarehouseModal();
            }
          }}
        >
          <div className="my-6 w-full max-w-2xl rounded-xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Return Stock Location
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Select an existing storage location or create a new warehouse.
                </p>
              </div>

              <button
                type="button"
                onClick={closeWarehouseModal}
                disabled={savingWarehouse}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="p-5">
              {/* Popup options */}

              <div className="mb-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWarehouseMode("existing");
                    setError("");
                  }}
                  className={`rounded-lg border px-3 py-3 text-sm font-semibold ${warehouseMode === "existing"
                      ? "border-black bg-black text-white"
                      : "border-slate-300 bg-white text-slate-700"
                    }`}
                >
                  Select Existing Warehouse
                </button>
                {canCreateWarehouse && (
                  <button
                    type="button"
                    onClick={() => {
                      setWarehouseMode("create");
                      setError("");
                    }}
                    className={`rounded-lg border px-3 py-3 text-sm font-semibold ${warehouseMode === "create"
                        ? "border-black bg-black text-white"
                        : "border-slate-300 bg-white text-slate-700"
                      }`}
                  >
                    Create New Warehouse
                  </button>
                )}</div>

              {/* Existing warehouse selection */}

              {warehouseMode === "existing" && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Select Warehouse *
                    </label>

                    <select
                      value={modalWarehouseId}
                      onChange={(event) =>
                        changeModalWarehouse(event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">Select warehouse</option>

                      {warehouses.map((warehouse) => (
                        <option
                          key={warehouse.id}
                          value={warehouse.id}
                        >
                          {warehouse.name} ({warehouse.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Select Rack *
                    </label>

                    <select
                      value={modalRackId}
                      onChange={(event) =>
                        changeModalRack(event.target.value)
                      }
                      disabled={
                        !modalWarehouseId ||
                        loadingModalLocations ||
                        !modalRacks.length
                      }
                      className={inputClass}
                    >
                      <option value="">
                        {loadingModalLocations
                          ? "Loading racks..."
                          : "Select rack"}
                      </option>

                      {modalRacks.map((rack) => (
                        <option key={rack.id} value={rack.id}>
                          {rack.code} - {rack.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Select Bin *
                    </label>

                    <select
                      value={modalBinId}
                      onChange={(event) =>
                        setModalBinId(event.target.value)
                      }
                      disabled={!modalRackId || loadingModalLocations}
                      className={inputClass}
                    >
                      <option value="">Select bin</option>

                      {getActiveBins(
                        modalRacks.find(
                          (rack) =>
                            Number(rack.id) === Number(modalRackId)
                        )
                      ).map((bin) => (
                        <option key={bin.id} value={bin.id}>
                          {bin.code} - {bin.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!warehouses.length && !loadingWarehouses && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      No active warehouses found. Choose Create New Warehouse
                      to create one.
                    </p>
                  )}

                  {modalWarehouseId &&
                    modalRackId &&
                    !getActiveBins(
                      modalRacks.find(
                        (rack) =>
                          Number(rack.id) === Number(modalRackId)
                      )
                    ).length && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                        This rack has no active bins. Select another rack or
                        create a bin before using this location.
                      </p>
                    )}

                  <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
                    <button
                      type="button"
                      onClick={closeWarehouseModal}
                      className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={applyModalLocation}
                      disabled={
                        !modalWarehouseId ||
                        !modalRackId ||
                        !modalBinId ||
                        loadingModalLocations
                      }
                      className={`${buttonClass} bg-black text-white`}
                    >
                      Apply Location
                    </button>
                  </div>
                </div>
              )}

              {/* Create new warehouse */}

              {warehouseMode === "create" && canCreateWarehouse && (
                <form
                  onSubmit={createWarehouseAndLocations}
                  className="space-y-5"
                >
                  <section>
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">
                      Warehouse Details
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Warehouse Name *
                        </label>

                        <input
                          required
                          maxLength={150}
                          value={warehouseForm.name}
                          onChange={(event) =>
                            updateWarehouseForm("name", event.target.value)
                          }
                          placeholder="Example: Main Warehouse"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Warehouse Code *
                        </label>

                        <input
                          required
                          maxLength={30}
                          value={warehouseForm.code}
                          onChange={(event) =>
                            updateWarehouseForm(
                              "code",
                              event.target.value.toUpperCase()
                            )
                          }
                          placeholder="Example: MAIN01"
                          className={inputClass}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Address
                        </label>

                        <textarea
                          rows={2}
                          value={warehouseForm.address}
                          onChange={(event) =>
                            updateWarehouseForm(
                              "address",
                              event.target.value
                            )
                          }
                          placeholder="Warehouse address"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </section>

                  <div className="border-t border-slate-200" />

                  <section>
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">
                      First Rack
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Rack Code *
                        </label>

                        <input
                          required
                          maxLength={30}
                          value={warehouseForm.rackCode}
                          onChange={(event) =>
                            updateWarehouseForm(
                              "rackCode",
                              event.target.value.toUpperCase()
                            )
                          }
                          placeholder="Example: RACK-A"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Rack Name
                        </label>

                        <input
                          maxLength={100}
                          value={warehouseForm.rackName}
                          onChange={(event) =>
                            updateWarehouseForm(
                              "rackName",
                              event.target.value
                            )
                          }
                          placeholder="Example: Tyre Rack A"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </section>

                  <div className="border-t border-slate-200" />

                  <section>
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-700">
                      First Bin
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Bin Code *
                        </label>

                        <input
                          required
                          maxLength={30}
                          value={warehouseForm.binCode}
                          onChange={(event) =>
                            updateWarehouseForm(
                              "binCode",
                              event.target.value.toUpperCase()
                            )
                          }
                          placeholder="Example: BIN-001"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                          Bin Name
                        </label>

                        <input
                          maxLength={100}
                          value={warehouseForm.binName}
                          onChange={(event) =>
                            updateWarehouseForm(
                              "binName",
                              event.target.value
                            )
                          }
                          placeholder="Example: Upper Shelf"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </section>

                  <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
                    <button
                      type="button"
                      onClick={closeWarehouseModal}
                      disabled={savingWarehouse}
                      className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={savingWarehouse}
                      className={`${buttonClass} bg-black px-6 text-white`}
                    >
                      {savingWarehouse
                        ? "Creating Warehouse and Locations..."
                        : "Create Warehouse, Rack and Bin"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}