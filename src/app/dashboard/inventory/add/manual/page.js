
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const defaultAttributes = [
  { name: "Season", value: "" },
  { name: "Vehicle Type", value: "" },
  { name: "Size", value: "" },
  { name: "Models", value: "" },
  { name: "Load Index", value: "" },
  { name: "Speed Rating", value: "" },
  { name: "Temperature", value: "" },
  { name: "Tread-Wear", value: "" },
  { name: "Traction", value: "" },
  { name: "Road-Hazard", value: "" },
  { name: "Mileage Warranty", value: "" },
];

const initialForm = {
  sku: "",
  name: "",
  regularPrice: "",
  description: "",
  brand: "",
  category: "",
  tags: "",
  imageUrl: "",
};

function SectionHeading({ title, description }) {
  return (
    <div className="mb-6 border-b border-slate-100 pb-5">
      <h2 className="text-lg font-bold tracking-tight text-slate-900">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function Field({ label, required, hint, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-xs leading-5 text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

function OptionModal({
  type,
  name,
  setName,
  saving,
  error,
  onClose,
  onSave,
}) {
  if (!type) return null;

  const title =
    type === "category" ? "Add New Category" : "Add New Brand";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="option-modal-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="border-b border-slate-100 px-6 py-5">
          <h2
            id="option-modal-title"
            className="text-xl font-bold text-slate-900"
          >
            {title}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Enter a name to save it to your inventory database.
          </p>
        </div>

        <form onSubmit={onSave} className="space-y-5 p-6">
          <Field
            label={
              type === "category" ? "Category Name" : "Brand Name"
            }
            required
          >
            <input
              autoFocus
              type="text"
              maxLength={150}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={
                type === "category"
                  ? "Enter category name"
                  : "Enter brand name"
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
            />
          </Field>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ManualProductPage() {
  const router = useRouter();

  const [form, setForm] = useState(initialForm);
  const [attributes, setAttributes] = useState(defaultAttributes);

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  const [modalType, setModalType] = useState(null);
  const [optionName, setOptionName] = useState("");
  const [optionSaving, setOptionSaving] = useState(false);
  const [optionError, setOptionError] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50";

  const selectClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50";

  // Load categories and brands.
  // The mounted flag prevents state updates after unmounting.
  const loadOptions = useCallback(async (isMounted = () => true) => {
    if (isMounted()) {
      setOptionsLoading(true);
      setOptionsError("");
    }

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

      if (!isMounted()) return;

      setCategories(data.categories || []);
      setBrands(data.brands || []);
    } catch (err) {
      if (!isMounted()) return;

      setOptionsError(
        err.message || "Unable to load categories and brands."
      );
    } finally {
      if (isMounted()) {
        setOptionsLoading(false);
      }
    }
  }, []);

  // ESLint-safe effect: the asynchronous function is invoked inside
  // the effect, and cleanup prevents updates after unmounting.
  useEffect(() => {
    let active = true;

    const isMounted = () => active;

    async function fetchOptions() {
      await loadOptions(isMounted);
    }

    fetchOptions();

    return () => {
      active = false;
    };
  }, [loadOptions]);

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function updateAttribute(index, field, value) {
    setAttributes((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addAttribute() {
    if (attributes.length >= 12) return;

    setAttributes((current) => [
      ...current,
      { name: "", value: "" },
    ]);
  }

  function removeAttribute(index) {
  const confirmed = window.confirm(
    "Do you want to remove this attribute?"
  );

  if (!confirmed) return;

  setAttributes((current) =>
    current.filter((_, i) => i !== index)
  );
}

  function openOptionModal(type) {
    setModalType(type);
    setOptionName("");
    setOptionError("");
  }

  function closeOptionModal() {
    if (optionSaving) return;

    setModalType(null);
    setOptionName("");
    setOptionError("");
  }

  async function handleOptionSave(event) {
    event.preventDefault();

    const name = optionName.trim();

    if (!name) {
      setOptionError("Please enter a name.");
      return;
    }

    setOptionSaving(true);
    setOptionError("");

    try {
      const response = await fetch("/api/inventory/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: modalType,
          name,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save.");
      }

      const savedOption = data.option;

      if (modalType === "category") {
        setCategories((current) => {
          const exists = current.some(
            (item) => item.id === savedOption.id
          );

          if (exists) return current;

          return [...current, savedOption].sort((a, b) =>
            a.name.localeCompare(b.name)
          );
        });

        setForm((current) => ({
          ...current,
          category: savedOption.name,
        }));
      } else {
        setBrands((current) => {
          const exists = current.some(
            (item) => item.id === savedOption.id
          );

          if (exists) return current;

          return [...current, savedOption].sort((a, b) =>
            a.name.localeCompare(b.name)
          );
        });

        setForm((current) => ({
          ...current,
          brand: savedOption.name,
        }));
      }

      setModalType(null);
      setOptionName("");
      setOptionError("");
    } catch (err) {
      setOptionError(err.message || "Unable to save.");
    } finally {
      setOptionSaving(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    const attributeObject = {};

    for (const item of attributes) {
      const name = item.name.trim();
      const value = item.value.trim();

      if (name && value) {
        attributeObject[name] = value;
      }
    }

    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          regularPrice: form.regularPrice,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          attributes: attributeObject,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not save the product."
        );
      }

      router.push("/dashboard/inventory");
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7">
  <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-6 py-8 shadow-xl sm:px-9 sm:py-10">
    <div className="mb-6">
      <div className="mb-6">
  <button
    type="button"
    onClick={() => router.push("/dashboard/inventory/add")}
    className="inline-flex items-center justify-center rounded-xl border border-blue-500 bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:border-blue-700 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400/30"
  >
    Back to Add Products
  </button>
</div>
    </div>

    <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
      Inventory Management
    </span>

    <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Add Product Manually
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
          Create and organize a new product in your inventory
          catalogue. Enter product details, pricing, category,
          brand and specifications.
        </p>
      </div>

      <div className="shrink-0 rounded-xl border border-white/15 bg-white/10 px-5 py-3">
        <p className="text-xs font-medium text-slate-300">
          Product Currency
        </p>
        <p className="mt-1 text-lg font-bold text-white">
          USD ($)
        </p>
      </div>
    </div>
  </div>
</div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <SectionHeading
              title="Basic Product Information"
              description="Enter the main identification and pricing details for your product."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <Field label="SKU" required>
                <input
                  className={inputClass}
                  value={form.sku}
                  onChange={(e) => updateField("sku", e.target.value)}
                  required
                  maxLength={80}
                  placeholder="Example: ARM-2055516"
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
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                    $
                  </span>
                  <input
                    className={`${inputClass} pl-9`}
                    type="number"
                    min="0"
                    step="1"
                    value={form.regularPrice}
                    onChange={(e) =>
                      updateField("regularPrice", e.target.value)
                    }
                    required
                    placeholder="00"
                  />
                </div>
              </Field>

              <Field label="Category" required>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    className={`${selectClass} min-w-0 flex-1`}
                    value={form.category}
                    onChange={(e) =>
                      updateField("category", e.target.value)
                    }
                    required
                    disabled={optionsLoading}
                  >
                    <option value="">
                      {optionsLoading
                        ? "Loading categories..."
                        : "Select a category"}
                    </option>

                    {categories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => openOptionModal("category")}
                    className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
                  >
                    Add Category
                  </button>
                </div>
              </Field>

              <Field label="Brand" required>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    className={`${selectClass} min-w-0 flex-1`}
                    value={form.brand}
                    onChange={(e) =>
                      updateField("brand", e.target.value)
                    }
                    required
                    disabled={optionsLoading}
                  >
                    <option value="">
                      {optionsLoading
                        ? "Loading brands..."
                        : "Select a brand"}
                    </option>

                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.name}>
                        {brand.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => openOptionModal("brand")}
                    className="shrink-0 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-bold text-violet-700 transition hover:border-violet-300 hover:bg-violet-100"
                  >
                    Add Brand
                  </button>
                </div>
              </Field>

              <Field
                label="Tags"
                hint="Separate multiple tags with commas."
              >
                <input
                  className={inputClass}
                  value={form.tags}
                  onChange={(e) => updateField("tags", e.target.value)}
                  placeholder="Passenger, Premium, All Season"
                />
              </Field>

              <Field label="Product Image URL">
                <input
                  className={inputClass}
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) =>
                    updateField("imageUrl", e.target.value)
                  }
                  placeholder="https://example.com/product-image.jpg"
                />
              </Field>

              <div className="md:col-span-2">
                <Field label="Product Description">
                  <textarea
                    className={inputClass}
                    rows={5}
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
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {optionsError}
                <button
                  type="button"
                  onClick={() => loadOptions()}
                  className="ml-2 font-bold underline"
                  disabled={optionsLoading}
                >
                  {optionsLoading ? "Loading..." : "Try again"}
                </button>
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <SectionHeading
              title="Product Specifications"
              description="Enter tyre specifications and other product characteristics. You can add or remove attributes as required."
            />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                {attributes.length} of 12 attributes
              </p>

              <button
                type="button"
                onClick={addAttribute}
                disabled={attributes.length >= 12}
                className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Add Attribute
              </button>
            </div>

            <div className="space-y-3">
              {attributes.map((attribute, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 md:grid-cols-[1fr_1.5fr_auto] md:items-end"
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

                  <button
                    type="button"
                    onClick={() => removeAttribute(index)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Maximum 12 attributes. Empty attributes will not be saved.
            </p>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Save Product
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Review your information before saving the product
                  to the inventory catalogue.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs text-slate-500">
                  Product Currency
                </p>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  USD ($)
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => router.push("/dashboard/inventory")}
                disabled={saving}
                className="rounded-xl border border-blue-200 bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:border-blue-700 hover:bg-blue-700 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || optionsLoading}
                className="rounded-xl bg-slate-950 px-8 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving Product..." : "Save Product"}
              </button>
            </div>
          </section>
        </form>

        <footer className="mt-7 border-t border-slate-200 py-5 text-center">
          <p className="text-xs font-medium text-slate-400">
            Inventory Management System
          </p>
        </footer>
      </div>

      <OptionModal
        type={modalType}
        name={optionName}
        setName={setOptionName}
        saving={optionSaving}
        error={optionError}
        onClose={closeOptionModal}
        onSave={handleOptionSave}
      />
    </main>
  );
}
