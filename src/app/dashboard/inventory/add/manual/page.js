
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const defaultAttributes = [
  { name: "Performance", value: "" },
  { name: "Season", value: "" },
  { name: "Vehicle Type", value: "" },
  { name: "Size", value: "" },
  { name: "Models", value: "" },
  { name: "Load Index", value: "" },
  { name: "Speed Rating", value: "" },
  { name: "Temperature", value: "" },
  { name: "Tread-Wear", value: "" },
  { name: "Traction", value: "" },
  { name: "Road-Hazard", value: "" }

];

const initialForm = {
  sku: "",
  barcode: "",
  name: "",
  regularPrice: "",
  description: "",
  brand: "",
  category: "",
  tags: "",
  imageUrl: "",
};

const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

async function uploadInventoryImage(file) {
  if (!file) {
    throw new Error("Please select an image.");
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Please select a JPG, PNG, WEBP or GIF image.");
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image size must not exceed 5 MB.");
  }

  const body = new FormData();
  body.append("file", file);

  const response = await fetch("/api/inventory/upload", {
    method: "POST",
    body,
  });

  const data = await response.json();

  if (!response.ok || !data.success || !data.imageUrl) {
    throw new Error(data.message || "Unable to upload image.");
  }

  return data.imageUrl;
}

function SectionHeading({ title, description }) {
  return (
    <div className="mb-5 border-b border-slate-100 pb-3">
      <h2 className="text-base font-bold tracking-tight text-slate-900">
        {title}
      </h2>

      <p className="mt-1 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function Field({ label, required, hint, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-[11px] leading-4 text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

/* SEARCHABLE SELECT */

function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder,
  searchPlaceholder,
  disabled,
  className = "",
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const selected = options.find(
    (item) => String(item.value) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return options;

    return options.filter((item) =>
      String(item.label || "")
        .toLowerCase()
        .includes(search)
    );
  }, [options, query]);

  function closeDropdown() {
    setOpen(false);
    setQuery("");
  }

  return (
    <div
      className={`relative min-w-0 ${open ? "z-[120]" : "z-0"
        } ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;

          setOpen((current) => !current);
          setQuery("");
        }}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm outline-none transition hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60"
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.imageUrl && (
            <img
              src={selected.imageUrl}
              alt=""
              className="h-8 w-8 shrink-0 rounded-md border border-slate-200 object-cover"
            />
          )}

          <span
            className={
              selected
                ? "truncate text-slate-800"
                : "truncate text-slate-400"
            }
          >
            {selected ? selected.label : placeholder}
          </span>
        </span>

        <span className="shrink-0 text-xs font-medium text-slate-400">
          {open ? "Close" : "Select"}
        </span>
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close dropdown"
            className="fixed inset-0 z-[121] cursor-default bg-transparent"
            onClick={closeDropdown}
          />

          <div className="absolute left-0 right-0 top-full z-[122] mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
            <div className="border-b border-slate-100 bg-white p-2">
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder || "Search..."}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
              />
            </div>

            <div className="max-h-64 overflow-y-auto bg-white p-1.5">
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-slate-400">
                  No matching results found.
                </p>
              ) : (
                filteredOptions.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      onChange(item.value);
                      closeDropdown();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs transition hover:bg-blue-50 ${String(value) === String(item.value)
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-slate-700"
                      }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-md border border-slate-200 object-cover"
                        />
                      )}

                      <span className="min-w-0 truncate">
                        {item.label}
                      </span>
                    </span>

                    {String(value) === String(item.value) && (
                      <span className="shrink-0 text-[10px] font-semibold text-blue-700">
                        Selected
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-slate-100 bg-white px-3 py-2">
              <p className="text-[10px] text-slate-400">
                {filteredOptions.length} result(s)
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* GENERAL MODAL */

function ModalShell({
  title,
  description,
  onClose,
  children,
  width = "max-w-lg",
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`relative my-auto w-full ${width} overflow-visible rounded-xl border border-slate-200 bg-white shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-3 rounded-t-xl border-b border-slate-100 bg-white px-4 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">
              {title}
            </h2>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="overflow-visible p-4">{children}</div>
      </div>
    </div>
  );
}

/* CATEGORY AND BRAND MODAL */

function OptionModal({
  type,
  name,
  setName,
  categories,
  categoryType,
  setCategoryType,
  parentId,
  setParentId,
  imageUrl,
  setImageUrl,
  imageUploading,
  setImageUploading,
  saving,
  error,
  setError,
  onClose,
  onSave,
}) {
  if (!type) return null;

  const parentCategories = categories
    .filter((category) => category.parent_id == null)
    .sort((a, b) => a.name.localeCompare(b.name));

  async function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    try {
      setImageUploading(true);

      const uploadedUrl = await uploadInventoryImage(file);

      setImageUrl(uploadedUrl);
    } catch (uploadError) {
      setError(
        uploadError.message || "Unable to upload brand image."
      );
    } finally {
      setImageUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving &&
          !imageUploading
        ) {
          onClose();
        }
      }}
    >
      <div className="relative my-auto w-full max-w-md overflow-visible rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="rounded-t-xl border-b border-slate-100 bg-white px-4 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {type === "category" ? "Create Category" : "Create Brand"}
          </h2>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            {type === "category"
              ? "Create a new parent category or add a subcategory to an existing parent."
              : "Enter a brand name and optionally upload its image."}
          </p>
        </div>

        <form
          onSubmit={onSave}
          className="relative space-y-4 overflow-visible p-4"
        >
          {type === "category" && (
            <>
              <Field label="Category Type" required>
                <select
                  className={inputClass}
                  value={categoryType}
                  onChange={(event) => {
                    const nextType = event.target.value;

                    setCategoryType(nextType);
                    setParentId("");
                    setError("");
                  }}
                >
                  <option value="parent">Parent Category</option>
                  <option value="subcategory">Subcategory</option>
                </select>
              </Field>

              {categoryType === "subcategory" && (
                <Field
                  label="Parent Category"
                  required
                  hint="Select the existing parent category for this subcategory."
                >
                  {parentCategories.length > 0 ? (
                    <SearchableSelect
                      value={parentId}
                      onChange={(value) => {
                        setParentId(value);
                        setError("");
                      }}
                      options={parentCategories.map((item) => ({
                        value: String(item.id),
                        label: item.name,
                      }))}
                      placeholder="Select parent category"
                      searchPlaceholder="Search parent category..."
                    />
                  ) : (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs font-semibold text-amber-800">
                        No parent categories available.
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-amber-700">
                        Create a parent category first, then you can add a subcategory.
                      </p>
                    </div>
                  )}
                </Field>
              )}
            </>
          )}

          <Field
            label={
              type === "category"
                ? categoryType === "parent"
                  ? "Parent Category Name"
                  : "Subcategory Name"
                : "Brand Name"
            }
            required
          >
            <input
              autoFocus
              className={inputClass}
              maxLength={150}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={
                type === "brand"
                  ? "Enter brand name"
                  : categoryType === "parent"
                    ? "Enter parent category name"
                    : "Enter subcategory name"
              }
            />
          </Field>

          {type === "brand" && (
            <Field
              label="Brand Image"
              hint="Supported formats: JPG, PNG, WEBP and GIF. Maximum size: 5 MB."
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={imageUploading || saving}
                onChange={handleImageChange}
                className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700"
              />

              {imageUploading && (
                <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
                  <p className="text-xs font-semibold text-blue-700">
                    Uploading brand image. Please wait.
                  </p>
                </div>
              )}

              {imageUrl && (
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[120px_1fr] sm:items-center">
                    <div className="h-32 w-full overflow-hidden rounded-lg border border-slate-200 bg-white sm:h-[120px] sm:w-[120px]">
                      <img
                        src={imageUrl}
                        alt="Brand preview"
                        className="block h-full w-full object-cover object-center"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        Brand image uploaded
                      </p>

                      <p className="mt-1 break-all text-[10px] text-slate-400">
                        {imageUrl}
                      </p>

                      <button
                        type="button"
                        disabled={saving || imageUploading}
                        onClick={() => {
                          setImageUrl("");
                          setError("");
                        }}
                        className="mt-3 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Remove Image
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </Field>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || imageUploading}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                imageUploading ||
                !name.trim() ||
                (type === "category" &&
                  categoryType === "subcategory" &&
                  (!parentId || parentCategories.length === 0))
              }
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {imageUploading
                ? "Uploading Image..."
                : saving
                  ? "Saving..."
                  : type === "category"
                    ? "Save Category"
                    : "Save Brand"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* LOCATION MODAL */

function LocationModal({ type, saving, error, onClose, onSave }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  if (!type) return null;

  const title = {
    warehouse: "Add Warehouse",
    rack: "Add Rack",
    bin: "Add Bin",
  }[type];

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="my-auto w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="border-b border-slate-100 px-4 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {title}
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Enter the details to create this location.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();

            onSave({
              code: code.trim().toUpperCase(),
              name: name.trim(),
              address: address.trim(),
            });
          }}
          className="space-y-4 p-4"
        >
          <Field label="Location Code" required>
            <input
              autoFocus
              required
              maxLength={30}
              value={code}
              onChange={(event) =>
                setCode(event.target.value.toUpperCase())
              }
              className={inputClass}
              placeholder={
                type === "warehouse"
                  ? "WH-01"
                  : type === "rack"
                    ? "RACK-01"
                    : "BIN-01"
              }
            />
          </Field>

          <Field label="Location Name" required>
            <input
              required
              maxLength={150}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
              placeholder={`Enter ${type} name`}
            />
          </Field>

          {type === "warehouse" && (
            <Field label="Address">
              <textarea
                rows={3}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className={inputClass}
                placeholder="Enter warehouse address"
              />
            </Field>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || !code.trim() || !name.trim()}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Location"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* MAIN PAGE */

export default function ManualProductPage() {
  const router = useRouter();

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [canViewInventory, setCanViewInventory] = useState(false);
  const [canCreateInventory, setCanCreateInventory] = useState(false);
  const [permissionError, setPermissionError] = useState("");

  const [form, setForm] = useState(initialForm);
  const [attributes, setAttributes] = useState(() =>
    defaultAttributes.map((item) => ({ ...item }))
  );

  const [productImageUploading, setProductImageUploading] = useState(false);

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  const [modalType, setModalType] = useState(null);
  const [optionName, setOptionName] = useState("");
  const [optionImageUrl, setOptionImageUrl] = useState("");
  const [optionImageUploading, setOptionImageUploading] = useState(false);
  const [optionSaving, setOptionSaving] = useState(false);
  const [optionError, setOptionError] = useState("");
  const [categoryType, setCategoryType] = useState("subcategory");
  const [parentId, setParentId] = useState("");

  const [warehouses, setWarehouses] = useState([]);
  const [racks, setRacks] = useState([]);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
  const [selectedRackId, setSelectedRackId] = useState("");
  const [selectedBinId, setSelectedBinId] = useState("");
  const [openingStock, setOpeningStock] = useState("");

  const [entryMode, setEntryMode] = useState("new");

  // const [existingProductSearch, setExistingProductSearch] = useState("");
  const [existingProducts, setExistingProducts] = useState([]);
  const [selectedExistingProductId, setSelectedExistingProductId] = useState("");
  const [existingProductSearching, setExistingProductSearching] = useState(false);
  const [existingProductSearchError, setExistingProductSearchError] = useState("");
  const [existingProductsLoaded, setExistingProductsLoaded] = useState(false);
  const [existingStockQuantity, setExistingStockQuantity] = useState("");

  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState("");

  const [actionModal, setActionModal] = useState(null);

  const [locationModalType, setLocationModalType] = useState(null);
  const [locationSaving, setLocationSaving] = useState(false);
  const [locationModalError, setLocationModalError] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /* PERMISSIONS */

  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      setPermissionLoading(true);
      setPermissionError("");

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

        const permissions = Array.isArray(data.permissions)
          ? data.permissions
          : [];

        const hasPermission = (moduleKey, action) =>
          permissions.some(
            (permission) =>
              (permission.module_key === moduleKey ||
                permission.module === moduleKey) &&
              permission.action === action
          );

        if (active) {
          setCanViewInventory(
            hasPermission("inventory", "view")
          );

          setCanCreateInventory(
            hasPermission("inventory", "create")
          );
        }
      } catch (err) {
        if (active) {
          setPermissionError(
            err.message || "Unable to verify permissions."
          );
        }
      } finally {
        if (active) setPermissionLoading(false);
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  /* LOAD CATEGORIES AND BRANDS */

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    setOptionsError("");

    try {
      const response = await fetch("/api/inventory/options", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load categories and brands."
        );
      }

      setCategories(
        Array.isArray(data.categories) ? data.categories : []
      );

      setBrands(
        Array.isArray(data.brands) ? data.brands : []
      );
    } catch (err) {
      setOptionsError(
        err.message || "Unable to load categories and brands."
      );
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  /* LOAD WAREHOUSES */

  const loadWarehouses = useCallback(async () => {
    setLocationsLoading(true);
    setLocationsError("");

    try {
      const response = await fetch("/api/warehouses", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load warehouses."
        );
      }

      setWarehouses(
        (data.warehouses || []).filter(
          (item) => item.is_active !== false
        )
      );
    } catch (err) {
      setLocationsError(
        err.message || "Unable to load warehouses."
      );
    } finally {
      setLocationsLoading(false);
    }
  }, []);

  /* LOAD RACKS AND BINS */

  const loadRacks = useCallback(async (warehouseId) => {
    if (!warehouseId) {
      setRacks([]);
      return [];
    }

    setLocationsLoading(true);
    setLocationsError("");

    try {
      const response = await fetch(
        `/api/warehouse-locations?warehouseId=${encodeURIComponent(
          warehouseId
        )}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load racks and bins."
        );
      }

      const loadedRacks = Array.isArray(data.racks)
        ? data.racks
        : [];

      setRacks(loadedRacks);

      return loadedRacks;
    } catch (err) {
      setRacks([]);
      setLocationsError(
        err.message || "Unable to load racks and bins."
      );

      return [];
    } finally {
      setLocationsLoading(false);
    }
  }, []);

  async function searchExistingProducts() {
    if (existingProductSearching || existingProductsLoaded) return;

    setExistingProductSearching(true);
    setExistingProductSearchError("");

    try {
      const response = await fetch(
        "/api/inventory?status=ACTIVE&limit=10000",
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load inventory products."
        );
      }

      const products = Array.isArray(data.products)
        ? data.products
        : [];

      setExistingProducts(products);
      setExistingProductsLoaded(true);

      if (products.length === 0) {
        setExistingProductSearchError(
          "No active inventory products were found."
        );
      }
    } catch (err) {
      setExistingProductSearchError(
        err.message || "Unable to load inventory products."
      );
    } finally {
      setExistingProductSearching(false);
    }
  }
  useEffect(() => {
  if (entryMode !== "existing" || existingProductsLoaded) return;

  const timer = setTimeout(() => {
    searchExistingProducts();
  }, 0);

  return () => clearTimeout(timer);
}, [entryMode, existingProductsLoaded]);
  useEffect(() => {
    if (
      permissionLoading ||
      !canViewInventory ||
      permissionError
    ) {
      return;
    }

    const timer = setTimeout(() => {
  loadOptions();
  loadWarehouses();
}, 0);

return () => clearTimeout(timer);
  }, [
    permissionLoading,
    canViewInventory,
    permissionError,
    loadOptions,
    loadWarehouses,
  ]);

  /* FORM HELPERS */

  function updateField(name, value) {
    if (!canCreateInventory) return;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateAttribute(index, field, value) {
    if (!canCreateInventory) return;

    setAttributes((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  /* UNLIMITED ATTRIBUTES */

  function addAttribute() {
    if (!canCreateInventory) return;

    setAttributes((current) => [
      ...current,
      { name: "", value: "" },
    ]);
  }

  function removeAttribute(index) {
    if (!canCreateInventory) return;

    const attribute = attributes[index];

    if (!attribute) return;

    const confirmed = window.confirm(
      `Remove the attribute "${attribute.name || `Attribute ${index + 1}`}"?`
    );

    if (!confirmed) return;

    setAttributes((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  /* PRODUCT IMAGE */

  async function handleProductImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    try {
      setProductImageUploading(true);

      const uploadedUrl = await uploadInventoryImage(file);

      updateField("imageUrl", uploadedUrl);
    } catch (err) {
      setError(err.message || "Product image upload failed.");
    } finally {
      setProductImageUploading(false);
      event.target.value = "";
    }
  }

  /* CATEGORY AND BRAND MODAL */

  function openOptionModal(type) {
    if (!canCreateInventory) return;

    setModalType(type);
    setOptionName("");
    setOptionError("");
    setOptionImageUrl("");
    setCategoryType("subcategory");
    setParentId("");
  }

  function closeOptionModal() {
    if (optionSaving || optionImageUploading) return;

    setModalType(null);
    setOptionName("");
    setOptionError("");
    setOptionImageUrl("");
  }

  async function handleOptionSave(event) {
    event.preventDefault();

    if (
      !canCreateInventory ||
      optionSaving ||
      optionImageUploading
    ) {
      return;
    }

    const name = optionName.trim();

    if (!name) {
      setOptionError("Please enter a name.");
      return;
    }

    if (
      modalType === "category" &&
      categoryType === "subcategory" &&
      !parentId
    ) {
      setOptionError("Please select a parent category.");
      return;
    }

    setOptionSaving(true);
    setOptionError("");

    try {
      const response = await fetch("/api/inventory/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: modalType,
          name,
          categoryType,
          parentId:
            modalType === "category" &&
              categoryType === "subcategory"
              ? Number(parentId)
              : null,
          imageUrl:
            modalType === "brand" ? optionImageUrl : "",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.option) {
        throw new Error(data.message || "Unable to save.");
      }

      const savedOption = data.option;

      if (modalType === "category") {
        setCategories((current) =>
          current.some(
            (item) => Number(item.id) === Number(savedOption.id)
          )
            ? current
            : [...current, savedOption].sort((a, b) =>
              a.name.localeCompare(b.name)
            )
        );

        setForm((current) => ({
          ...current,
          category: savedOption.name,
        }));
      } else {
        setBrands((current) =>
          current.some(
            (item) => Number(item.id) === Number(savedOption.id)
          )
            ? current
            : [...current, savedOption].sort((a, b) =>
              a.name.localeCompare(b.name)
            )
        );

        setForm((current) => ({
          ...current,
          brand: savedOption.name,
        }));
      }

      setModalType(null);
      setOptionName("");
      setOptionImageUrl("");
      setOptionError("");
    } catch (err) {
      setOptionError(err.message || "Unable to save.");
    } finally {
      setOptionSaving(false);
    }
  }

  /* WAREHOUSE SELECTION */

  function handleWarehouseChange(value) {
    setSelectedWarehouseId(value);
    setSelectedRackId("");
    setSelectedBinId("");
    setRacks([]);

    if (value) loadRacks(value);
  }

  function handleRackChange(value) {
    setSelectedRackId(value);
    setSelectedBinId("");
  }

  /* LOCATION MODALS */

  function closeLocationModal() {
    if (locationSaving) return;

    setLocationModalType(null);
    setLocationModalError("");
  }

  async function handleLocationSave(values) {
    if (!canCreateInventory || locationSaving) return;

    setLocationSaving(true);
    setLocationModalError("");

    try {
      let endpoint;
      let payload;

      if (locationModalType === "warehouse") {
        endpoint = "/api/warehouses";
        payload = values;
      } else if (locationModalType === "rack") {
        if (!selectedWarehouseId) {
          throw new Error("Select a warehouse first.");
        }

        endpoint = "/api/warehouse-locations";
        payload = {
          ...values,
          warehouseId: Number(selectedWarehouseId),
        };
      } else {
        if (!selectedRackId) {
          throw new Error("Select a rack first.");
        }

        endpoint = "/api/warehouse-locations/bins";
        payload = {
          ...values,
          rackId: Number(selectedRackId),
        };
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to create location."
        );
      }

      if (locationModalType === "warehouse") {
        const created = data.warehouse;

        if (!created?.id) {
          throw new Error(
            "Warehouse was created but its details were not returned."
          );
        }

        setWarehouses((current) => [
          created,
          ...current.filter(
            (item) => Number(item.id) !== Number(created.id)
          ),
        ]);

        setSelectedWarehouseId(String(created.id));
        setSelectedRackId("");
        setSelectedBinId("");
        setRacks([]);
      } else if (locationModalType === "rack") {
        const created = data.rack;

        if (!created?.id) {
          throw new Error(
            "Rack was created but its details were not returned."
          );
        }

        const updatedRacks = await loadRacks(selectedWarehouseId);

        const rackExists = updatedRacks.some(
          (item) => Number(item.id) === Number(created.id)
        );

        if (!rackExists) {
          throw new Error(
            "Rack created, but it could not be loaded."
          );
        }

        setSelectedRackId(String(created.id));
        setSelectedBinId("");
      } else {
        const created = data.bin;

        if (!created?.id) {
          throw new Error(
            "Bin was created but its details were not returned."
          );
        }

        const updatedRacks = await loadRacks(selectedWarehouseId);

        const binExists = updatedRacks.some((rack) =>
          (rack.bins || []).some(
            (bin) => Number(bin.id) === Number(created.id)
          )
        );

        if (!binExists) {
          throw new Error(
            "Bin created, but it could not be loaded."
          );
        }

        setSelectedBinId(String(created.id));
      }

      setLocationModalType(null);
      setLocationModalError("");
    } catch (err) {
      setLocationModalError(
        err.message || "Unable to create location."
      );
    } finally {
      setLocationSaving(false);
    }
  }

  function openLocationCreate(type) {
    if (!canCreateInventory) return;

    setLocationModalError("");
    setLocationModalType(type);
  }

  /* ACTION MODALS */

  function closeActionModal() {
    setActionModal(null);
  }

  function openWarehousePopup() {
    if (!canViewInventory) return;

    setLocationsError("");
    setActionModal("warehouse");
    loadWarehouses();
  }

  function openBinPopup() {
    if (!canViewInventory) return;

    setLocationsError("");
    setActionModal("bin");

    if (selectedWarehouseId) {
      loadRacks(selectedWarehouseId);
    } else {
      loadWarehouses();
    }
  }

  function openStockPopup() {
    if (!canCreateInventory) return;

    setError("");
    setActionModal("stock");
  }

  function confirmStock() {
    if (!canCreateInventory) return;

    const quantity =
      openingStock === "" ? 0 : Number(openingStock);

    if (!Number.isFinite(quantity) || quantity < 0) {
      setError("Enter a valid non-negative stock quantity.");
      return;
    }

    if (
      quantity > 0 &&
      (!selectedWarehouseId || !selectedRackId || !selectedBinId)
    ) {
      setError(
        "Select a warehouse, rack and bin before confirming stock."
      );
      return;
    }

    setError("");
    closeActionModal();
  }

  /* ATTRIBUTE VALIDATION */

  function buildAttributeObject() {
    const attributeObject = {};
    const attributeNames = new Set();

    for (let index = 0; index < attributes.length; index += 1) {
      const item = attributes[index];

      const name = String(item.name || "").trim();
      const value = String(item.value || "").trim();

      // Ignore completely empty rows.
      if (!name && !value) continue;

      // Do not allow a name without a value or vice versa.
      if (!name || !value) {
        throw new Error(
          `Please complete both the name and value for Attribute ${index + 1}, or remove the empty row.`
        );
      }

      if (name.length > 150) {
        throw new Error(
          `Attribute "${name}" exceeds the maximum name length of 150 characters.`
        );
      }

      if (value.length > 2000) {
        throw new Error(
          `The value for "${name}" exceeds the maximum length of 2,000 characters.`
        );
      }

      // Prevent duplicate names, including differences in letter case.
      const normalizedName = name.toLowerCase();

      if (attributeNames.has(normalizedName)) {
        throw new Error(
          `Duplicate attribute name "${name}". Each attribute must have a unique name.`
        );
      }

      attributeNames.add(normalizedName);
      attributeObject[name] = value;
    }

    return attributeObject;
  }

  /* SAVE PRODUCT */

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !canCreateInventory ||
      saving ||
      productImageUploading
    ) {
      return;
    }

    setSaving(true);
    setError("");

    const barcode = String(form.barcode || "").trim();

    if (barcode.length > 100) {
      setError("Barcode must be at most 100 characters.");
      setSaving(false);
      return;
    }

    let attributeObject;

    try {
      attributeObject = buildAttributeObject();
    } catch (err) {
      setError(err.message || "Please check product attributes.");
      setSaving(false);
      return;
    }

    const quantity =
      openingStock === "" ? 0 : Number(openingStock);

    if (!Number.isFinite(quantity) || quantity < 0) {
      setError(
        "Opening stock must be a valid non-negative quantity."
      );
      setSaving(false);
      return;
    }

    if (
      quantity > 0 &&
      (!selectedWarehouseId || !selectedRackId || !selectedBinId)
    ) {
      setError(
        "Select a warehouse, rack and bin before entering opening stock."
      );
      setSaving(false);
      return;
    }

    const initialStock =
      quantity > 0
        ? {
          warehouseId: Number(selectedWarehouseId),
          rackId: Number(selectedRackId),
          binId: Number(selectedBinId),
          quantity,
        }
        : null;

    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          barcode,
          regularPrice: form.regularPrice,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          attributes: attributeObject,
          initialStock,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not save the product."
        );
      }

      if (quantity > 0 && !data.openingStock) {
        throw new Error(
          "The product was created, but the API did not confirm its opening stock. Check the product and stock records before trying again."
        );
      }

      if (
        quantity > 0 &&
        Number(data.openingStock.quantity) !== quantity
      ) {
        throw new Error(
          "The saved opening stock does not match the quantity entered. Check the inventory records before trying again."
        );
      }

      router.push("/dashboard/inventory");
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setSaving(false);
    }
  }
  async function handleExistingStockSubmit(event) {
    event.preventDefault();

    if (!canCreateInventory || saving) return;

    setError("");

    if (!selectedExistingProductId) {
      setError("Please search and select an existing product.");
      return;
    }

    if (!selectedWarehouseId || !selectedRackId || !selectedBinId) {
      setError("Select a warehouse, rack and bin.");
      return;
    }

    const quantityText = String(existingStockQuantity).trim();

    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(quantityText) ||
      Number(quantityText) <= 0
    ) {
      setError(
        "Enter a quantity greater than zero with up to 3 decimal places."
      );
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/inventory/receive", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: Number(selectedExistingProductId),
          warehouseId: Number(selectedWarehouseId),
          binId: Number(selectedBinId),
          quantity: quantityText,
          requestKey: crypto.randomUUID(),
          reference: "OPENING STOCK",
          notes: "Opening stock received for an existing product.",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to receive opening stock."
        );
      }

      if (data.duplicate) {
        throw new Error(
          "This stock receipt was already processed. Check inventory before trying again."
        );
      }

      if (
        !data.receipt ||
        Number(data.receipt.productId) !== Number(selectedExistingProductId) ||
        Number(data.receipt.quantity) !== Number(quantityText)
      ) {
        throw new Error(
          "The API did not confirm the expected stock receipt. Check inventory records before retrying."
        );
      }

      router.push("/dashboard/inventory");
      router.refresh();
    } catch (err) {
      setError(
        err.message || "Unable to receive stock for this product."
      );
      setSaving(false);
    }
  }
  /* DROPDOWN OPTIONS */

  const existingProductOptions = useMemo(
    () =>
      existingProducts.map((product) => ({
        value: String(product.id),
        label: [
          product.name || "Unnamed Product",
          `SKU: ${product.sku || "N/A"}`,
          `Barcode: ${product.barcode || "N/A"}`,
          `Brand: ${product.brand || "N/A"}`,
          `Category: ${product.category || "N/A"}`,
        ].join(" | "),
      })),
    [existingProducts]
  );

  const selectedExistingProduct = existingProducts.find(
    (product) =>
      String(product.id) === String(selectedExistingProductId)
  );

  const categoryOptions = useMemo(() => {
    return categories
      .filter((category) => category.parent_id != null)
      .map((category) => {
        const parent = categories.find(
          (item) => Number(item.id) === Number(category.parent_id)
        );

        return {
          value: category.name,
          label: parent
            ? `${category.name} (${parent.name})`
            : category.name,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [categories]);

  const brandOptions = useMemo(
    () =>
      brands.map((brand) => ({
        value: brand.name,
        label: brand.name,
        imageUrl: brand.image_url || "",
      })),
    [brands]
  );

  const warehouseOptions = useMemo(
    () =>
      warehouses.map((item) => ({
        value: String(item.id),
        label: `${item.name} (${item.code})`,
      })),
    [warehouses]
  );

  const rackOptions = useMemo(
    () =>
      racks.map((item) => ({
        value: String(item.id),
        label: `${item.name} (${item.code})`,
      })),
    [racks]
  );

  const selectedRack = racks.find(
    (item) => String(item.id) === String(selectedRackId)
  );

  const binOptions = useMemo(
    () =>
      (selectedRack?.bins || []).map((item) => ({
        value: String(item.id),
        label: `${item.name} (${item.code})`,
      })),
    [selectedRack]
  );

  const selectedWarehouse = warehouses.find(
    (item) => String(item.id) === String(selectedWarehouseId)
  );

  const selectedBin = (selectedRack?.bins || []).find(
    (item) => String(item.id) === String(selectedBinId)
  );

  const locationSummary = selectedWarehouse
    ? `${selectedWarehouse.name}${selectedRack ? ` / ${selectedRack.name}` : ""
    }${selectedBin ? ` / ${selectedBin.name}` : ""}`
    : "No warehouse selected";

  /* PERMISSION LOADING */

  if (permissionLoading) {
    return (
      <div className="flex min-h-[300px] w-full items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-8 py-7 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="mt-3 text-sm font-semibold text-slate-700">
            Checking inventory permissions
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Please wait while we verify your access.
          </p>
        </div>
      </div>
    );
  }

  /* PERMISSION ERROR */

  if (permissionError) {
    return (
      <div className="flex min-h-[300px] w-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-base font-bold text-red-700">
            Permission Verification Failed
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            {permissionError}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  /* VIEW ACCESS DENIED */

  if (!canViewInventory) {
    return (
      <div className="flex min-h-[300px] w-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            You do not have permission to view the Inventory module.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-bold text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-x-hidden px-3 py-4 text-slate-900 sm:px-5 lg:px-6">
      <div className="mx-auto w-full max-w-7xl space-y-5">
        {/* PAGE HEADER */}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Add New Product
            </h1>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Create a product record, manage its specifications and assign its storage location.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard/inventory/add")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              Back to Add Products
            </button>

            {!canCreateInventory && (
              <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                View-only access. Product creation is disabled.
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setEntryMode("new");
              setError("");
            }}
            className={`rounded-lg border px-4 py-3 text-left transition ${entryMode === "new"
              ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
              : "border-slate-200 bg-white hover:border-blue-300"
              }`}
          >
            <span className="block text-sm font-bold text-slate-900">
              New Product
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              Create a product and optionally assign its opening stock.
            </span>
          </button>

          {canCreateInventory && (
            <button
              type="button"
              onClick={() => {
                setEntryMode("existing");
                setError("");
              }}
              className={`rounded-lg border px-4 py-3 text-left transition ${entryMode === "existing"
                ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100"
                : "border-slate-200 bg-white hover:border-emerald-300"
                }`}
            >
              <span className="block text-sm font-bold text-slate-900">
                Existing Product
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                Find an existing product and add its opening stock.
              </span>
            </button>
          )}
        </div>

        {entryMode === "new" ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset
              disabled={!canCreateInventory}
              className="space-y-5 disabled:cursor-not-allowed"
            >
              {/* BASIC PRODUCT INFORMATION */}

              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <SectionHeading
                  title="Basic Product Information"
                  description="Enter the product identification, pricing, category, brand and image details."
                />

                <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
                  <Field
                    label="SKU"
                    required
                    hint="Enter the internal product SKU. This is separate from the barcode."
                  >
                    <input
                      className={inputClass}
                      value={form.sku}
                      onChange={(e) => updateField("sku", e.target.value)}
                      required
                      maxLength={80}
                      placeholder="Enter product SKU"
                      autoComplete="off"
                    />
                  </Field>

                  <Field
                    label="Barcode"
                    hint="Scan the product barcode or enter it manually. The barcode is independent of the SKU."
                  >
                    <input
                      className={inputClass}
                      type="text"
                      inputMode="none"
                      value={form.barcode}
                      onChange={(e) => updateField("barcode", e.target.value)}
                      maxLength={100}
                      placeholder="Scan or enter barcode"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </Field>

                  <Field label="Product Name" required>
                    <input
                      className={inputClass}
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      required
                      maxLength={300}
                      placeholder="Enter product name"
                    />
                  </Field>

                  <Field label="Regular Price (USD)" required>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                        $
                      </span>

                      <input
                        className={`${inputClass} pl-7`}
                        type="number"
                        min="0"
                        step="1"
                        value={form.regularPrice}
                        onChange={(e) =>
                          updateField("regularPrice", e.target.value)
                        }
                        required
                        placeholder="0"
                      />
                    </div>
                  </Field>

                  {/* CATEGORY */}

                  <Field label="Category" required>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <SearchableSelect
                        className="flex-1"
                        value={form.category}
                        onChange={(value) =>
                          updateField("category", value)
                        }
                        options={categoryOptions}
                        placeholder={
                          optionsLoading
                            ? "Loading categories..."
                            : "Search or select category"
                        }
                        searchPlaceholder="Search category name..."
                        disabled={optionsLoading}
                      />

                      {canCreateInventory && (
                        <button
                          type="button"
                          onClick={() => openOptionModal("category")}
                          className="min-h-[42px] shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                        >
                          Add Category
                        </button>
                      )}
                    </div>
                  </Field>

                  {/* BRAND */}

                  <Field label="Brand" required>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <SearchableSelect
                        className="flex-1"
                        value={form.brand}
                        onChange={(value) => updateField("brand", value)}
                        options={brandOptions}
                        placeholder={
                          optionsLoading
                            ? "Loading brands..."
                            : "Search or select brand"
                        }
                        searchPlaceholder="Search brand name..."
                        disabled={optionsLoading}
                      />

                      {canCreateInventory && (
                        <button
                          type="button"
                          onClick={() => openOptionModal("brand")}
                          className="min-h-[42px] shrink-0 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                        >
                          Add Brand
                        </button>
                      )}
                    </div>
                  </Field>

                  {/* TAGS */}

                  <Field
                    label="Product Tags"
                    hint="Separate multiple tags with commas."
                  >
                    <input
                      className={inputClass}
                      value={form.tags}
                      onChange={(e) => updateField("tags", e.target.value)}
                      placeholder="Passenger, Premium, All Season"
                    />
                  </Field>

                  {/* PRODUCT IMAGE */}

                  <div className="min-w-0">
                    <Field
                      label="Product Image"
                      hint="Supported formats: JPG, PNG, WEBP and GIF. Maximum size: 5 MB."
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={productImageUploading}
                        onChange={handleProductImageChange}
                        className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700"
                      />
                    </Field>

                    {productImageUploading && (
                      <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
                        <p className="text-xs font-semibold text-blue-700">
                          Uploading product image. Please wait.
                        </p>
                      </div>
                    )}

                    {form.imageUrl ? (
                      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr] sm:items-center">
                          <div className="h-40 w-full overflow-hidden rounded-lg border border-slate-200 bg-white sm:h-40 sm:w-40">
                            <img
                              src={form.imageUrl}
                              alt="Product preview"
                              className="block h-full w-full object-cover object-center"
                            />
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800">
                              Product image selected
                            </p>

                            <p className="mt-1 break-all text-[11px] text-slate-400">
                              {form.imageUrl}
                            </p>

                            <button
                              type="button"
                              disabled={productImageUploading}
                              onClick={() => updateField("imageUrl", "")}
                              className="mt-3 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              Remove Image
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 flex min-h-[120px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                        <p className="text-sm font-semibold text-slate-600">
                          No product image selected
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Choose an image above to see its preview here.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* WAREHOUSE AND STOCK */}

                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Warehouse and Stock
                    </label>

                    {canCreateInventory && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button
                          type="button"
                          onClick={openWarehousePopup}
                          className="min-h-[42px] rounded-lg border border-blue-200 bg-blue-50 px-2 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                        >
                          Warehouses
                        </button>

                        <button
                          type="button"
                          onClick={openBinPopup}
                          className="min-h-[42px] rounded-lg border border-violet-200 bg-violet-50 px-2 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                        >
                          Rack and Bin
                        </button>

                        <button
                          type="button"
                          onClick={openStockPopup}
                          className="min-h-[42px] rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          Opening Stock
                        </button>
                      </div>
                    )}

                    <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Selected Location
                        </p>

                        <p className="mt-1 break-words text-xs font-semibold text-slate-700">
                          {locationSummary}
                        </p>
                      </div>

                      <div className="border-t border-slate-200 pt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Opening Stock Quantity
                        </p>

                        <p className="mt-1 text-sm font-bold text-slate-800">
                          {openingStock || "0"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* DESCRIPTION */}

                  <div className="md:col-span-2">
                    <Field label="Product Description">
                      <textarea
                        className={inputClass}
                        rows={4}
                        maxLength={20000}
                        value={form.description}
                        onChange={(e) =>
                          updateField("description", e.target.value)
                        }
                        placeholder="Enter detailed product information..."
                      />
                    </Field>
                  </div>
                </div>

                {optionsError && (
                  <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <p>{optionsError}</p>

                    <button
                      type="button"
                      onClick={loadOptions}
                      className="mt-2 font-bold underline"
                      disabled={optionsLoading}
                    >
                      {optionsLoading ? "Loading..." : "Try Again"}
                    </button>
                  </div>
                )}
              </section>

              {/* PRODUCT SPECIFICATIONS - UNLIMITED */}

              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-base font-bold tracking-tight text-slate-900">
                      Product Specifications
                    </h2>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Add tyre specifications and any other product characteristics.
                      You can add as many attributes as required.
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                      {attributes.length} attributes
                    </span>

                    {canCreateInventory && (
                      <button
                        type="button"
                        onClick={addAttribute}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                      >
                        <span className="text-base leading-none">+</span>
                        Add Attribute
                      </button>
                    )}
                  </div>
                </div>

                {attributes.length > 0 ? (
                  <div className="space-y-3">
                    {attributes.map((attribute, index) => (
                      <div
                        key={index}
                        className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 md:grid-cols-[1fr_1.5fr_auto] md:items-end"
                      >
                        <Field label={`Attribute ${index + 1} Name`}>
                          <input
                            className={inputClass}
                            value={attribute.name}
                            onChange={(e) =>
                              updateAttribute(index, "name", e.target.value)
                            }
                            maxLength={150}
                            placeholder="Example: Season"
                          />
                        </Field>

                        <Field label="Specification Value">
                          <input
                            className={inputClass}
                            value={attribute.value}
                            onChange={(e) =>
                              updateAttribute(index, "value", e.target.value)
                            }
                            maxLength={2000}
                            placeholder="Example: All Season"
                          />
                        </Field>

                        {canCreateInventory && (
                          <button
                            type="button"
                            onClick={() => removeAttribute(index)}
                            className="min-h-[42px] rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      No specifications added
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Add an attribute to describe this product.
                    </p>

                    {canCreateInventory && (
                      <button
                        type="button"
                        onClick={addAttribute}
                        className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        Add First Attribute
                      </button>
                    )}
                  </div>
                )}

                {canCreateInventory && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[11px] leading-5 text-slate-500">

                    </p>

                    <button
                      type="button"
                      onClick={addAttribute}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                    >
                      <span className="text-base leading-none">+</span>
                      Add Another Attribute
                    </button>
                  </div>
                )}
              </section>
            </fieldset>

            {/* FORM ERRORS */}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs leading-5 text-red-700"
              >
                {error}
              </div>
            )}

            {/* FORM ACTIONS */}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => router.push("/dashboard/inventory")}
                disabled={saving}
                className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>

              {canCreateInventory && (
                <button
                  type="submit"
                  disabled={
                    saving ||
                    optionsLoading ||
                    productImageUploading
                  }
                  className="rounded-lg bg-blue-600 px-7 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {productImageUploading
                    ? "Uploading Image..."
                    : saving
                      ? "Saving Product..."
                      : "Save Product"}
                </button>
              )}
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleExistingStockSubmit}
            className="space-y-5"
          >
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <SectionHeading
                title="Select Existing Product"
                description="Click the dropdown to view all active inventory products. Search by product name, SKU, barcode, brand or category."
              />

              <div className="space-y-4">
                <Field
                  label="Choose Product"
                  required
                  hint={
                    existingProductSearching
                      ? "Loading inventory products..."
                      : `${existingProducts.length} product(s) available. Click the dropdown and type to search.`
                  }
                >
                  <SearchableSelect
                    value={selectedExistingProductId}
                    onChange={(value) => {
                      setSelectedExistingProductId(value);
                      setError("");
                    }}
                    options={existingProductOptions}
                    placeholder={
                      existingProductSearching
                        ? "Loading products..."
                        : existingProducts.length > 0
                          ? "Click here to select or search a product"
                          : "No products available"
                    }
                    searchPlaceholder="Search name, SKU, barcode, brand or category..."
                    disabled={existingProductSearching || existingProducts.length === 0}
                  />
                </Field>

                {existingProductSearching && (
                  <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-3 text-xs font-medium text-blue-700">
                    Loading all active inventory products...
                  </div>
                )}

                {existingProductSearchError && (
                  <div
                    className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-800 sm:flex-row sm:items-center sm:justify-between"
                    role="status"
                  >
                    <span>{existingProductSearchError}</span>

                    <button
                      type="button"
                      onClick={() => {
                        setExistingProductsLoaded(false);
                        setExistingProductSearchError("");
                      }}
                      className="shrink-0 font-bold underline"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {selectedExistingProduct && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                          Selected Product
                        </p>

                        <h3 className="mt-2 text-base font-bold text-slate-900">
                          {selectedExistingProduct.name}
                        </h3>
                      </div>

                      <span className="w-fit rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-[10px] font-bold text-emerald-700">
                        Product Selected
                      </span>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          SKU
                        </p>
                        <p className="mt-1 text-xs font-semibold text-slate-800">
                          {selectedExistingProduct.sku || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Barcode
                        </p>
                        <p className="mt-1 break-all text-xs font-semibold text-slate-800">
                          {selectedExistingProduct.barcode || "Not assigned"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Brand
                        </p>
                        <p className="mt-1 text-xs font-semibold text-slate-800">
                          {selectedExistingProduct.brand || "N/A"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase text-slate-500">
                          Category
                        </p>
                        <p className="mt-1 text-xs font-semibold text-slate-800">
                          {selectedExistingProduct.category || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <SectionHeading
                title="Stock Destination"
                description="Choose the warehouse, rack and bin where the existing product will be stored."
              />

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Warehouse" required>
                  <SearchableSelect
                    value={selectedWarehouseId}
                    onChange={handleWarehouseChange}
                    options={warehouseOptions}
                    placeholder="Select warehouse"
                    searchPlaceholder="Search warehouse..."
                    disabled={locationsLoading}
                  />
                </Field>

                <Field label="Rack" required>
                  <SearchableSelect
                    value={selectedRackId}
                    onChange={handleRackChange}
                    options={rackOptions}
                    placeholder={
                      !selectedWarehouseId
                        ? "Select warehouse first"
                        : "Select rack"
                    }
                    searchPlaceholder="Search rack..."
                    disabled={!selectedWarehouseId || locationsLoading}
                  />
                </Field>

                <Field label="Bin" required>
                  <SearchableSelect
                    value={selectedBinId}
                    onChange={setSelectedBinId}
                    options={binOptions}
                    placeholder={
                      !selectedRackId
                        ? "Select rack first"
                        : "Select bin"
                    }
                    searchPlaceholder="Search bin..."
                    disabled={!selectedRackId || locationsLoading}
                  />
                </Field>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={openWarehousePopup}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  Manage Warehouses
                </button>

                <button
                  type="button"
                  onClick={openBinPopup}
                  className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 hover:bg-violet-100"
                >
                  Manage Racks and Bins
                </button>

                <button
                  type="button"
                  onClick={openStockPopup}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  View Stock Location
                </button>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Selected Storage Location
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {locationSummary}
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <SectionHeading
                title="Opening Stock Quantity"
                description="Enter the quantity to add to the selected existing product and warehouse."
              />

              <Field
                label="Quantity"
                required
                hint="Positive quantities only. Up to 3 decimal places are supported."
              >
                <input
                  className={inputClass}
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={existingStockQuantity}
                  onChange={(event) => {
                    setExistingStockQuantity(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter opening stock quantity"
                />
              </Field>

              <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Quantity to Receive
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-800">
                  {existingStockQuantity || "0"}
                </p>
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs leading-5 text-red-700"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => router.push("/dashboard/inventory")}
                disabled={saving}
                className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  saving ||
                  existingProductSearching ||
                  !selectedExistingProductId
                }
                className="rounded-lg bg-emerald-600 px-7 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Receiving Stock..." : "Receive Opening Stock"}
              </button>
            </div>
          </form>
        )}
      </div>



      {/* WAREHOUSE MANAGEMENT */}

      {actionModal === "warehouse" && (
        <ModalShell
          title="Warehouse Management"
          description="Select an existing warehouse or create a new warehouse."
          onClose={closeActionModal}
        >
          <div className="space-y-4">
            <Field label="Select Warehouse">
              <SearchableSelect
                value={selectedWarehouseId}
                onChange={handleWarehouseChange}
                options={warehouseOptions}
                placeholder={
                  locationsLoading
                    ? "Loading warehouses..."
                    : "Choose warehouse"
                }
                searchPlaceholder="Search warehouses..."
                disabled={locationsLoading}
              />
            </Field>

            {selectedWarehouse && (
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                  Selected Warehouse
                </p>

                <p className="mt-1 text-sm font-bold text-blue-900">
                  {selectedWarehouse.name}
                </p>

                <p className="mt-1 text-xs text-blue-700">
                  Code: {selectedWarehouse.code}
                </p>
              </div>
            )}

            {canCreateInventory && (
              <button
                type="button"
                onClick={() => openLocationCreate("warehouse")}
                className="w-full rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
              >
                Add New Warehouse
              </button>
            )}

            {locationsError && (
              <p className="text-xs text-red-600">
                {locationsError}
              </p>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={closeActionModal}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* RACK AND BIN MANAGEMENT */}

      {actionModal === "bin" && (
        <ModalShell
          title="Rack and Bin Management"
          description="Select the storage location where this product will be kept."
          onClose={closeActionModal}
        >
          <div className="space-y-4">
            <Field label="Warehouse" required>
              <SearchableSelect
                value={selectedWarehouseId}
                onChange={handleWarehouseChange}
                options={warehouseOptions}
                placeholder="Select warehouse"
                searchPlaceholder="Search warehouse..."
                disabled={locationsLoading}
              />
            </Field>

            <Field label="Rack" required>
              <SearchableSelect
                value={selectedRackId}
                onChange={handleRackChange}
                options={rackOptions}
                placeholder={
                  !selectedWarehouseId
                    ? "Select warehouse first"
                    : "Select rack"
                }
                searchPlaceholder="Search rack..."
                disabled={!selectedWarehouseId || locationsLoading}
              />
            </Field>

            {canCreateInventory && (
              <button
                type="button"
                disabled={!selectedWarehouseId || locationsLoading}
                onClick={() => openLocationCreate("rack")}
                className="w-full rounded-lg border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Add New Rack
              </button>
            )}

            <Field label="Bin" required>
              <SearchableSelect
                value={selectedBinId}
                onChange={setSelectedBinId}
                options={binOptions}
                placeholder={
                  !selectedRackId ? "Select rack first" : "Select bin"
                }
                searchPlaceholder="Search bin..."
                disabled={!selectedRackId || locationsLoading}
              />
            </Field>

            {canCreateInventory && (
              <button
                type="button"
                disabled={!selectedRackId || locationsLoading}
                onClick={() => openLocationCreate("bin")}
                className="w-full rounded-lg border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Add New Bin
              </button>
            )}

            {locationsError && (
              <p className="text-xs text-red-600">
                {locationsError}
              </p>
            )}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Selected Storage Location
              </p>

              <p className="mt-2 break-words text-xs font-semibold text-slate-800">
                {locationSummary}
              </p>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => {
                  if (
                    !selectedWarehouseId ||
                    !selectedRackId ||
                    !selectedBinId
                  ) {
                    setLocationsError(
                      "Select a warehouse, rack and bin before confirming."
                    );
                    return;
                  }

                  setLocationsError("");
                  closeActionModal();
                }}
                className="rounded-lg bg-violet-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-700"
              >
                Confirm Location
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* OPENING STOCK */}

      {canCreateInventory && actionModal === "stock" && (
        <ModalShell
          title="Opening Stock"
          description="Enter the initial quantity for this product and confirm its storage destination."
          onClose={closeActionModal}
        >
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Stock Destination
              </p>

              <p className="mt-2 break-words text-xs font-semibold text-slate-800">
                {locationSummary}
              </p>

              {!selectedWarehouseId ||
                !selectedRackId ||
                !selectedBinId ? (
                <p className="mt-2 text-[11px] leading-5 text-amber-700">
                  Select a warehouse, rack and bin before confirming a positive stock quantity.
                </p>
              ) : (
                <p className="mt-2 text-[11px] text-emerald-700">
                  Storage location selected.
                </p>
              )}
            </div>

            <Field
              label="Opening Stock Quantity"
              required
              hint="Enter 0 if the product has no initial stock."
            >
              <input
                autoFocus
                className={inputClass}
                type="number"
                min="0"
                step="1"
                value={openingStock}
                onChange={(event) => {
                  setOpeningStock(event.target.value);
                  setError("");
                }}
                placeholder="Enter quantity"
              />
            </Field>

            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                Opening Quantity
              </p>

              <p className="mt-1 text-xl font-extrabold text-emerald-800">
                {openingStock || "0"}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeActionModal}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmStock}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Confirm Stock
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* CATEGORY AND BRAND MODAL */}

      {canCreateInventory && (
        <OptionModal
          type={modalType}
          name={optionName}
          setName={setOptionName}
          categories={categories}
          categoryType={categoryType}
          setCategoryType={setCategoryType}
          parentId={parentId}
          setParentId={setParentId}
          imageUrl={optionImageUrl}
          setImageUrl={(value) => {
            setOptionImageUrl(value);
            setOptionError("");
          }}
          imageUploading={optionImageUploading}
          setImageUploading={setOptionImageUploading}
          saving={optionSaving}
          error={optionError}
          setError={setOptionError}
          onClose={closeOptionModal}
          onSave={handleOptionSave}
        />
      )}

      {/* WAREHOUSE, RACK AND BIN CREATION */}

      {canCreateInventory && (
        <LocationModal
          type={locationModalType}
          saving={locationSaving}
          error={locationModalError}
          onClose={closeLocationModal}
          onSave={handleLocationSave}
        />
      )}
    </div>
  );
}
