
"use client";

import Link from "next/link";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";

import SalesPanel from "../SalesPanel";
import VendorPanel from "../VendorPanel";
import HistoryPanel from "../HistoryPanel";
import BinManagementPanel from "../BinManagementPanel";

const TABS = [
  { id: "Details", label: "Details", module: "inventory" },
  { id: "Sales", label: "Sales", module: "sales" },
  { id: "Vendors", label: "Vendors", module: "purchasing" },
  { id: "History", label: "History", module: "inventory" },
  { id: "Stores", label: "Stores", module: "warehouses" },
  { id: "Bins", label: "Bins", module: "warehouses" },
];

function getPermission(permissions, module, action) {
  return permissions.some(
    (permission) =>
      permission.module_key === module &&
      permission.action === action
  );
}

function SectionCard({
  title,
  subtitle,
  children,
  action,
  className = "",
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-5 text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        {action}
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function InfoField({
  label,
  value,
  editing = false,
  children,
  className = "",
}) {
  return (
    <div className={className}>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>

      {editing ? (
        children
      ) : (
        <div className="flex min-h-[48px] items-center break-words rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm font-semibold leading-6 text-slate-800">
          {value !== null &&
          value !== undefined &&
          String(value).trim() !== "" ? (
            value
          ) : (
            <span className="font-normal text-slate-400">
              Not provided
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color = "blue",
  description,
}) {
  const colors = {
    blue: {
      background: "bg-blue-50",
      text: "text-blue-700",
      border: "border-blue-100",
      bar: "bg-blue-500",
    },
    violet: {
      background: "bg-violet-50",
      text: "text-violet-700",
      border: "border-violet-100",
      bar: "bg-violet-500",
    },
    emerald: {
      background: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-100",
      bar: "bg-emerald-500",
    },
  };

  const selected = colors[color] || colors.blue;

  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <span
          className={`h-2.5 w-2.5 rounded-full ${selected.bar}`}
        />
      </div>

      <p className="mt-4 break-words text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs leading-5 text-slate-500">
          {description}
        </p>
      )}

      <div
        className={`mt-5 h-1 w-full rounded-full ${selected.background}`}
      >
        <div
          className={`h-1 w-1/3 rounded-full ${selected.bar}`}
        />
      </div>
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
      <div className="mx-auto max-w-lg">
        <span className="inline-flex rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-400 shadow-sm">
          No records
        </span>

        <h3 className="mt-5 text-base font-bold text-slate-800">
          {title}
        </h3>

        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function AttributeCard({ name, value }) {
  let displayValue = "";

  if (Array.isArray(value)) {
    displayValue = value.join(", ");
  } else if (typeof value === "object" && value !== null) {
    displayValue = JSON.stringify(value);
  } else {
    displayValue = String(value ?? "");
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 transition duration-200 hover:border-blue-200 hover:bg-blue-50/30">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {name}
      </p>

      <p className="mt-2 break-words text-sm font-semibold leading-6 text-slate-800">
        {displayValue || "Not provided"}
      </p>
    </div>
  );
}

function InventoryProductContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const id = params.id;

  const [product, setProduct] = useState(null);
  const [form, setForm] = useState(null);
  const [attributesText, setAttributesText] = useState("{}");

  const [manualEditing, setManualEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("Details");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [permissions, setPermissions] = useState([]);
  const [permissionLoading, setPermissionLoading] = useState(true);
  const [permissionError, setPermissionError] = useState("");

  const requestedEdit = searchParams.get("edit") === "1";

  const hasPermission = useCallback(
    (module, action) =>
      getPermission(permissions, module, action),
    [permissions]
  );

  const canViewInventory = hasPermission("inventory", "view");
  const canEdit = hasPermission("inventory", "update");
  const canDelete = hasPermission("inventory", "delete");

  const canViewSales = hasPermission("sales", "view");
  const canCreateSales = hasPermission("sales", "create");

  const canViewPurchasing = hasPermission("purchasing", "view");
  const canCreatePurchasing = hasPermission("purchasing", "create");
  const canUpdatePurchasing = hasPermission("purchasing", "update");
  const canDeletePurchasing = hasPermission("purchasing", "delete");

  const canViewWarehouses = hasPermission("warehouses", "view");

  const editing = canEdit && (manualEditing || requestedEdit);

  const visibleTabs = useMemo(
    () =>
      TABS.filter((tab) =>
        hasPermission(tab.module, "view")
      ),
    [hasPermission]
  );

  const effectiveActiveTab = visibleTabs.some(
    (tab) => tab.id === activeTab
  )
    ? activeTab
    : visibleTabs[0]?.id || null;

  const loadProduct = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/inventory/${id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load product.");
      }

      const item = data.product;

      setProduct(item);

      setForm({
        sku: item.sku || "",
        name: item.name || "",
        regularPrice: String(item.regular_price ?? ""),
        description: item.description || "",
        brand: item.brand || "",
        category: item.category || "",
        tags: Array.isArray(item.tags)
          ? item.tags.join(", ")
          : "",
        imageUrl: item.image_url || "",
        isActive: Boolean(item.is_active),
      });

      setAttributesText(
        JSON.stringify(item.attributes || {}, null, 2)
      );
    } catch (err) {
      setError(err.message || "Unable to load product.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    async function fetchPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to verify permissions."
          );
        }

        if (!cancelled) {
          setPermissions(
            Array.isArray(data.permissions)
              ? data.permissions
              : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setPermissionError(
            err.message || "Unable to verify permissions."
          );
          setPermissions([]);
        }
      } finally {
        if (!cancelled) {
          setPermissionLoading(false);
        }
      }
    }

    fetchPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
  if (permissionLoading || !canViewInventory) return;

  let cancelled = false;

  const timer = setTimeout(() => {
    if (!cancelled) {
      loadProduct();
    }
  }, 0);

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}, [permissionLoading, canViewInventory, id, loadProduct]);

  useEffect(() => {
    if (permissionLoading || !requestedEdit) return;

    if (!canEdit) {
      router.replace(`/dashboard/inventory/${id}`);
    }
  }, [
    permissionLoading,
    requestedEdit,
    canEdit,
    id,
    router,
  ]);

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function formatUSD(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(Number(value || 0));
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("en-US");
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!canEdit) {
      setError("You do not have permission to update this product.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    let attributes;

    try {
      attributes = JSON.parse(attributesText || "{}");

      if (
        !attributes ||
        typeof attributes !== "object" ||
        Array.isArray(attributes)
      ) {
        throw new Error(
          "Attributes must be a valid JSON object."
        );
      }
    } catch (err) {
      setError(err.message || "Invalid attributes JSON.");
      setSaving(false);
      return;
    }

    const regularPrice = Number(form.regularPrice);

    if (
      !form.sku.trim() ||
      !form.name.trim() ||
      form.name.trim().length > 300 ||
      !Number.isFinite(regularPrice) ||
      regularPrice < 0
    ) {
      setError("Enter a valid SKU, product name and price.");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch(`/api/inventory/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: form.sku.trim(),
          name: form.name.trim(),
          regularPrice,
          description: form.description,
          brand: form.brand,
          category: form.category,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          imageUrl: form.imageUrl,
          attributes,
          isActive: form.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update product."
        );
      }

      setProduct(data.product);
      setMessage(
        data.message || "Product updated successfully."
      );

      setManualEditing(false);

      router.replace(`/dashboard/inventory/${id}`);

      await loadProduct();
    } catch (err) {
      setError(err.message || "Unable to update product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!canDelete) {
      setError("You do not have permission to archive this product.");
      return;
    }

    if (!product || !product.is_active) return;

    const confirmed = window.confirm(
      `Archive "${product.name}"?\n\nSKU: ${product.sku}\n\nStock records and product history will be preserved.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/inventory/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to archive product."
        );
      }

      router.push("/dashboard/inventory");
      router.refresh();
    } catch (err) {
      setError(err.message || "Unable to archive product.");
      setSaving(false);
    }
  }

  function cancelEditing() {
    setError("");
    setMessage("");
    setManualEditing(false);

    router.replace(`/dashboard/inventory/${id}`);

    loadProduct();
  }

  function handleTabChange(tab) {
    if (editing && tab !== "Details") {
      const confirmed = window.confirm(
        "Leave Details editing? Unsaved changes will be lost."
      );

      if (!confirmed) return;

      cancelEditing();
    }

    setActiveTab(tab);
    setError("");
    setMessage("");
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  // Permission loading
  if (permissionLoading) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto flex max-w-7xl items-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span className="text-sm font-medium text-slate-600">
            Verifying your permissions...
          </span>
        </div>
      </main>
    );
  }

  // Permission API error
  if (permissionError) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border border-red-200 bg-white p-8">
          <h2 className="font-bold text-red-700">
            Permission verification failed
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            {permissionError}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  // Access denied
  if (!canViewInventory) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to view inventory products.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  // Product loading
  if (loading) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-16 animate-pulse rounded-2xl bg-white" />
          <div className="h-72 animate-pulse rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  // Product not found
  if (!product || !form) {
    return (
      <main className="min-h-[60vh] bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="text-lg font-bold text-slate-900">
            Product unavailable
          </h2>

          <p className="mt-2 text-sm text-red-600">
            {error || "Product not found."}
          </p>

          <Link
            href="/dashboard/inventory"
            className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
          >
            Back to Inventory
          </Link>
        </div>
      </main>
    );
  }

  const attributes = product.attributes || {};
  const warehouseStock = product.warehouse_stock || [];

  const totalOnHand = warehouseStock.reduce(
    (sum, stock) =>
      sum + Number(stock.quantity_on_hand || 0),
    0
  );

  const totalReserved = warehouseStock.reduce(
    (sum, stock) =>
      sum + Number(stock.quantity_reserved || 0),
    0
  );

  const totalAvailable = warehouseStock.reduce(
    (sum, stock) =>
      sum + Number(stock.quantity_available || 0),
    0
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto w-full max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">

       

        {/* PRODUCT HEADER */}
<section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-5 text-white shadow-xl sm:p-8">
  <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[45px] border-white/[0.04]" />
  <div className="pointer-events-none absolute -bottom-44 right-48 h-80 w-80 rounded-full border-[40px] border-white/[0.04]" />

  <div className="relative z-10">
    <div className="mb-6">
      <Link
        href="/dashboard/inventory"
        className="inline-flex items-center justify-center rounded-xl border border-blue-400/40 bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:border-blue-300 hover:bg-blue-500"
      >
        Back to Inventory
      </Link>
    </div>

    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-lg">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="px-2 text-center text-xs font-bold uppercase tracking-wider text-slate-300">
              No image
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-200">
              Inventory Product
            </span>

            <span
              className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                product.is_active
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "bg-slate-400/15 text-slate-300"
              }`}
            >
              {product.is_active ? "Active" : "Archived"}
            </span>
          </div>

          <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
            <span>
              SKU:{" "}
              <strong className="text-white">{product.sku}</strong>
            </span>

            <span>
              Product ID:{" "}
              <strong className="text-white">#{product.id}</strong>
            </span>

            {product.brand && (
              <span>
                Brand:{" "}
                <strong className="text-white">{product.brand}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[160px] rounded-2xl border border-white/10 bg-white/[0.07] px-5 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Regular Price
          </p>

          <p className="mt-1 text-2xl font-bold text-white">
            {formatUSD(product.regular_price)}
          </p>
        </div>

        {!editing && canEdit && (
          <button
            type="button"
            onClick={() => {
              setActiveTab("Details");
              setManualEditing(true);
              router.replace(`/dashboard/inventory/${id}?edit=1`);
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500"
          >
            Edit Product
          </button>
        )}

        {!editing && canDelete && product.is_active && (
          <button
            type="button"
            onClick={handleArchive}
            disabled={saving}
            className="rounded-xl border border-red-300/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
          >
            Archive Product
          </button>
        )}
      </div>
    </div>
  </div>
</section>

        {/* FEEDBACK */}
        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <p className="leading-6">{error}</p>

            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 rounded-lg px-2 py-1 font-bold text-red-500 transition hover:bg-red-100 hover:text-red-800"
              aria-label="Dismiss error"
            >
              Close
            </button>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <p className="leading-6">{message}</p>

            <button
              type="button"
              onClick={() => setMessage("")}
              className="shrink-0 rounded-lg px-2 py-1 font-bold text-emerald-600 transition hover:bg-emerald-100 hover:text-emerald-800"
              aria-label="Dismiss message"
            >
              Close
            </button>
          </div>
        )}

        {/* TAB NAVIGATION */}
        {visibleTabs.length > 0 ? (
          <div className="sticky top-0 z-20 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-sm backdrop-blur-xl">
            <nav
              className="flex gap-2 overflow-x-auto"
              aria-label="Product sections"
            >
              {visibleTabs.map((tab) => {
                const isActive = effectiveActiveTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`min-w-[100px] shrink-0 rounded-xl px-5 py-3 text-sm font-semibold transition duration-200 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        ) : (
          <EmptyState
            title="No product sections available"
            description="Your account does not currently have access to any product sections."
          />
        )}

        {/* DETAILS TAB */}
        {effectiveActiveTab === "Details" && (
          <form onSubmit={handleSave} className="space-y-6">

            {/* PRODUCT INFORMATION */}
            <SectionCard
              title="Product Information"
              subtitle="View and manage the basic information of this product."
              action={
                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                    product.is_active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {product.is_active
                    ? "Active Product"
                    : "Archived Product"}
                </span>
              }
            >
              {editing && (
                <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-sm font-bold text-blue-800">
                    Editing product information
                  </p>

                  <p className="mt-1 text-xs leading-5 text-blue-700">
                    Update the fields below and save your changes when finished.
                  </p>
                </div>
              )}

              {!editing && (
                <div className="mb-6 grid gap-4 sm:grid-cols-[160px_1fr]">
                  <div className="flex min-h-[150px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full max-h-[180px] w-full object-contain p-2"
                      />
                    ) : (
                      <div className="px-4 text-center">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Product Image
                        </p>
                        <p className="mt-2 text-sm text-slate-400">
                          No image available
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Product Name
                    </p>

                    <h2 className="mt-2 break-words text-2xl font-bold text-slate-900">
                      {product.name}
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                      SKU: {product.sku}
                    </p>

                    <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Regular Price
                    </p>

                    <p className="mt-1 text-2xl font-bold text-blue-700">
                      {formatUSD(product.regular_price)}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <InfoField
                  label="SKU *"
                  value={product.sku}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.sku}
                    onChange={(e) =>
                      updateField("sku", e.target.value)
                    }
                    required
                    maxLength={80}
                  />
                </InfoField>

                <InfoField
                  label="Product Name *"
                  value={product.name}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.name}
                    onChange={(e) =>
                      updateField("name", e.target.value)
                    }
                    required
                    maxLength={300}
                  />
                </InfoField>

                <InfoField
                  label="Regular Price (USD) *"
                  value={formatUSD(product.regular_price)}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={form.regularPrice}
                    onChange={(e) =>
                      updateField("regularPrice", e.target.value)
                    }
                    required
                  />
                </InfoField>

                <InfoField
                  label="Brand"
                  value={product.brand}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.brand}
                    onChange={(e) =>
                      updateField("brand", e.target.value)
                    }
                    placeholder="Enter brand name"
                  />
                </InfoField>

                <InfoField
                  label="Category"
                  value={product.category}
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.category}
                    onChange={(e) =>
                      updateField("category", e.target.value)
                    }
                    placeholder="Enter product category"
                  />
                </InfoField>

                <InfoField
                  label="Tags"
                  value={
                    Array.isArray(product.tags)
                      ? product.tags.join(", ")
                      : ""
                  }
                  editing={editing}
                >
                  <input
                    className={inputClass}
                    value={form.tags}
                    onChange={(e) =>
                      updateField("tags", e.target.value)
                    }
                    placeholder="Example: Tire, Armstrong"
                  />
                </InfoField>

                <InfoField
                  label="Image URL"
                  value={product.image_url}
                  editing={editing}
                  className="sm:col-span-2 xl:col-span-3"
                >
                  <input
                    className={inputClass}
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) =>
                      updateField("imageUrl", e.target.value)
                    }
                    placeholder="https://example.com/image.jpg"
                  />
                </InfoField>

                <InfoField
                  label="Description"
                  value={product.description}
                  editing={editing}
                  className="sm:col-span-2 xl:col-span-3"
                >
                  <textarea
                    className={`${inputClass} min-h-[120px] resize-y`}
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Enter product description..."
                  />
                </InfoField>

                {editing && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2 xl:col-span-3">
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) =>
                          updateField("isActive", e.target.checked)
                        }
                        className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />

                      <span>
                        <span className="block text-sm font-bold text-slate-800">
                          Product is active
                        </span>

                        <span className="mt-1 block text-xs text-slate-500">
                          Enable or disable this product.
                        </span>
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* PRODUCT ATTRIBUTES */}
            <SectionCard
              title="Product Attributes"
              subtitle="Additional specifications and product characteristics."
            >
              {editing ? (
                <div>
                  <div className="mb-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-800">
                      Product specifications
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Add product-specific information using a valid JSON object.
                    </p>
                  </div>

                  <textarea
                    className={`${inputClass} min-h-64 font-mono text-xs leading-6`}
                    rows={12}
                    value={attributesText}
                    onChange={(e) =>
                      setAttributesText(e.target.value)
                    }
                    spellCheck={false}
                    placeholder={'{\n  "Season": "Summer",\n  "Size": "205/55R16"\n}'}
                  />

                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    Example: {"{ \"Season\": \"Summer\", \"Size\": \"205/55R16\" }"}
                  </p>
                </div>
              ) : Object.keys(attributes).length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(attributes).map(
                    ([name, value]) => (
                      <AttributeCard
                        key={name}
                        name={name}
                        value={value}
                      />
                    )
                  )}
                </div>
              ) : (
                <EmptyState
                  title="No attributes available"
                  description="No additional specifications have been added to this product. Product characteristics can be added when editing the product."
                />
              )}
            </SectionCard>

            {/* EDIT ACTIONS */}
            {editing && (
              <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-xl">
                <p className="hidden text-xs text-slate-500 sm:block">
                  Save your changes before leaving this page.
                </p>

                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}

        {/* SALES TAB */}
        {effectiveActiveTab === "Sales" && canViewSales && (
          <SectionCard
            title="Product Sales"
            subtitle="Manage sales activity and product sales records."
          >
            <SalesPanel
              key={product.id}
              product={product}
              canCreate={canCreateSales}
              onSaleComplete={loadProduct}
            />
          </SectionCard>
        )}

        {/* VENDORS TAB */}
        {effectiveActiveTab === "Vendors" && canViewPurchasing && (
          <SectionCard
            title="Product Vendors"
            subtitle="Manage supplier relationships and purchasing information."
          >
            <VendorPanel
              key={product.id}
              product={product}
              canManage={
                canCreatePurchasing ||
                canUpdatePurchasing ||
                canDeletePurchasing
              }
              canView={canViewPurchasing}
              canCreate={canCreatePurchasing}
              canUpdate={canUpdatePurchasing}
              canDelete={canDeletePurchasing}
              onChange={loadProduct}
            />
          </SectionCard>
        )}

        {/* STORES TAB */}
        {effectiveActiveTab === "Stores" && canViewWarehouses && (
          <div className="space-y-6">

            {/* STORE OVERVIEW */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Warehouse Stock Overview
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Monitor product quantities across your accessible warehouses.
                  </p>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                  {warehouseStock.length}{" "}
                  {warehouseStock.length === 1
                    ? "Warehouse"
                    : "Warehouses"}
                </span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Total On Hand"
                  value={formatNumber(totalOnHand)}
                  color="blue"
                  description="Physical stock across accessible warehouses."
                />

                <StatCard
                  label="Total Reserved"
                  value={formatNumber(totalReserved)}
                  color="violet"
                  description="Quantity currently reserved for operations."
                />

                <StatCard
                  label="Total Available"
                  value={formatNumber(totalAvailable)}
                  color="emerald"
                  description="Quantity available for further operations."
                />
              </div>
            </div>

            {/* STOCK DISTRIBUTION */}
            <SectionCard
              title="Warehouse Breakdown"
              subtitle="Detailed product quantities and availability by warehouse."
              action={
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  {warehouseStock.length} Records
                </span>
              }
            >
              {warehouseStock.length > 0 ? (
                <>
                  <div className="mb-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Stock across warehouses
                      </p>

                      <p className="mt-2 text-xl font-bold text-slate-900">
                        {formatNumber(totalOnHand)}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Total physical quantity
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                        Available inventory
                      </p>

                      <p className="mt-2 text-xl font-bold text-emerald-800">
                        {formatNumber(totalAvailable)}
                      </p>

                      <p className="mt-1 text-xs text-emerald-700">
                        Quantity not currently reserved
                      </p>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead>
                          <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <th className="px-5 py-4">
                              Warehouse
                            </th>

                            <th className="px-5 py-4 text-right">
                              On Hand
                            </th>

                            <th className="px-5 py-4 text-right">
                              Reserved
                            </th>

                            <th className="px-5 py-4 text-right">
                              Available
                            </th>

                            <th className="px-5 py-4">
                              Availability
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100 bg-white">
                          {warehouseStock.map((stock, index) => {
                            const onHand = Number(
                              stock.quantity_on_hand || 0
                            );

                            const reserved = Number(
                              stock.quantity_reserved || 0
                            );

                            const available = Number(
                              stock.quantity_available || 0
                            );

                            const percentage =
                              onHand > 0
                                ? Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      (available / onHand) * 100
                                    )
                                  )
                                : 0;

                            return (
                              <tr
                                key={
                                  stock.warehouse_id ??
                                  `warehouse-${index}`
                                }
                                className="transition hover:bg-slate-50"
                              >
                                <td className="px-5 py-5">
                                  <div className="font-bold text-slate-800">
                                    {stock.warehouse ||
                                      "Unnamed Warehouse"}
                                  </div>

                                  {stock.warehouse_id && (
                                    <p className="mt-1 text-xs text-slate-400">
                                      Warehouse ID: {stock.warehouse_id}
                                    </p>
                                  )}
                                </td>

                                <td className="px-5 py-5 text-right font-semibold tabular-nums text-slate-700">
                                  {formatNumber(onHand)}
                                </td>

                                <td className="px-5 py-5 text-right font-semibold tabular-nums text-violet-700">
                                  {formatNumber(reserved)}
                                </td>

                                <td className="px-5 py-5 text-right font-bold tabular-nums text-emerald-700">
                                  {formatNumber(available)}
                                </td>

                                <td className="px-5 py-5">
                                  <div className="min-w-[110px]">
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                      <span className="text-xs font-semibold text-slate-600">
                                        {percentage.toFixed(0)}%
                                      </span>

                                      <span className="text-[10px] text-slate-400">
                                        Available
                                      </span>
                                    </div>

                                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className="h-full rounded-full bg-emerald-500 transition-all"
                                        style={{
                                          width: `${percentage}%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>

                        <tfoot>
                          <tr className="bg-slate-50 font-bold text-slate-800">
                            <td className="px-5 py-4">
                              Total
                            </td>

                            <td className="px-5 py-4 text-right tabular-nums">
                              {formatNumber(totalOnHand)}
                            </td>

                            <td className="px-5 py-4 text-right tabular-nums text-violet-700">
                              {formatNumber(totalReserved)}
                            </td>

                            <td className="px-5 py-4 text-right tabular-nums text-emerald-700">
                              {formatNumber(totalAvailable)}
                            </td>

                            <td className="px-5 py-4">
                              <span className="text-xs text-slate-400">
                                All warehouses
                              </span>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-5 text-slate-400">
                    Warehouse quantities reflect the stock data returned by your inventory API and the warehouses accessible to your account.
                  </p>
                </>
              ) : (
                <EmptyState
                  title="No warehouse stock available"
                  description="There are currently no warehouse stock records available for this product. Stock will appear here when warehouse inventory records are available."
                />
              )}
            </SectionCard>
          </div>
        )}

        {/* BINS TAB */}
        {effectiveActiveTab === "Bins" && canViewWarehouses && (
          <SectionCard
            title="Bin Management"
            subtitle="Manage this product's storage locations, racks and bins."
          >
            <BinManagementPanel
              key={product.id}
              product={product}
              permissions={permissions}
              onChange={loadProduct}
            />
          </SectionCard>
        )}

        {/* HISTORY TAB */}
        {effectiveActiveTab === "History" && canViewInventory && (
          <div className="space-y-6">

            {/* HISTORY HEADER */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-5 py-6 text-white sm:px-7">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-blue-200">
                      Product Activity
                    </p>

                    <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                      Product History
                    </h2>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                      Review recorded changes and activities associated with this product.
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                      Product SKU
                    </p>

                    <p className="mt-1 text-sm font-bold text-white">
                      {product.sku}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Product
                  </p>

                  <p className="mt-2 break-words text-sm font-bold text-slate-800">
                    {product.name}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Product ID
                  </p>

                  <p className="mt-2 text-sm font-bold text-slate-800">
                    #{product.id}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Current Status
                  </p>

                  <p
                    className={`mt-2 text-sm font-bold ${
                      product.is_active
                        ? "text-emerald-700"
                        : "text-slate-600"
                    }`}
                  >
                    {product.is_active ? "Active" : "Archived"}
                  </p>
                </div>
              </div>
            </section>

            {/* HISTORY RECORDS */}
            <SectionCard
              title="Activity Records"
              subtitle="View the recorded product activity below."
            >
              <div className="history-panel-wrapper">
                <HistoryPanel
                  key={product.id}
                  product={product}
                />
              </div>
            </SectionCard>
          </div>
        )}

        {/* FALLBACK */}
        {!effectiveActiveTab && (
          <EmptyState
            title="No accessible sections"
            description="Your account does not currently have access to any sections of this product."
          />
        )}

        {/* FOOTER */}
        <footer className="border-t border-slate-200 py-6 text-center">
          <p className="text-xs font-semibold tracking-wide text-slate-500">
            TYRE ERP Management System
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            Product Workspace
          </p>
        </footer>
      </div>

      <style jsx global>{`
        .history-panel-wrapper {
          width: 100%;
          min-width: 0;
        }

        .history-panel-wrapper > * {
          min-width: 0;
        }

        .history-panel-wrapper table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }

        .history-panel-wrapper th {
          background: #f8fafc;
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          padding: 14px 16px;
          border-bottom: 1px solid #e2e8f0;
        }

        .history-panel-wrapper td {
          padding: 14px 16px;
          border-bottom: 1px solid #f1f5f9;
          color: #475569;
          font-size: 13px;
          vertical-align: middle;
        }

        .history-panel-wrapper tbody tr {
          transition: background-color 0.2s ease;
        }

        .history-panel-wrapper tbody tr:hover {
          background: #f8fafc;
        }

        .history-panel-wrapper input,
        .history-panel-wrapper select,
        .history-panel-wrapper textarea {
          max-width: 100%;
          border-radius: 10px;
        }

        .history-panel-wrapper button {
          transition: all 0.2s ease;
        }

        @media (max-width: 640px) {
          .history-panel-wrapper th,
          .history-panel-wrapper td {
            padding: 11px 12px;
          }
        }
      `}</style>
    </main>
  );
}

export default function InventoryProductPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[60vh] bg-slate-50 p-8">
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-64 animate-pulse rounded-2xl bg-white" />
          </div>
        </main>
      }
    >
      <InventoryProductContent />
    </Suspense>
  );
}
