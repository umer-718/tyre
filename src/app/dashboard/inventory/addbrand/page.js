"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

/* -------------------------------------------------------
   BRAND HELPERS
------------------------------------------------------- */

function getBrandImage(brand) {
  return brand?.image_url || brand?.imageUrl || "";
}

function getBrandName(brand) {
  return String(brand?.name || "");
}

/* -------------------------------------------------------
   REUSABLE BRAND LOGO

   No image = no logo component rendered.
------------------------------------------------------- */

function BrandImage({ brand, size = "md" }) {
  const image = getBrandImage(brand);
  const [imageError, setImageError] = useState(false);

  if (!image || imageError) return null;

  const sizeClass =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-24 w-24"
        : "h-14 w-14";

  return (
    <div
      className={`${sizeClass} relative shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white`}
    >
      <img
        src={image}
        alt={`${getBrandName(brand)} logo`}
        className="absolute inset-0 h-full w-full object-cover"
        onError={() => setImageError(true)}
      />
    </div>
  );
}
/* -------------------------------------------------------
   SEARCHABLE BRAND SELECT
------------------------------------------------------- */

function SearchableBrandSelect({
  options,
  value,
  onChange,
  onAddNew,
  loading,
  disabled,
  canCreate,
}) {
  const wrapperRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = options.find(
    (item) => String(item.id) === String(value)
  );

  const filteredOptions = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return options;

    return options.filter((item) =>
      getBrandName(item).toLowerCase().includes(search)
    );
  }, [options, query]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => {
          setOpen((current) => !current);
          setQuery("");
        }}
        className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-left outline-none transition hover:border-blue-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-3">
            <BrandImage brand={selected} size="sm" />

            <span className="block truncate text-sm font-semibold text-slate-800">
              {selected.name}
            </span>
          </span>
        ) : (
          <span className="text-sm text-slate-400">
            {loading ? "Loading brands..." : "Search or select a brand"}
          </span>
        )}

        <span className="shrink-0 text-xs font-medium text-slate-500">
          {open ? "Close" : "Select"}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-3">
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search brands by name..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {filteredOptions.length > 0 ? (
              <div className="space-y-1">
                {filteredOptions.map((brand) => {
                  const isSelected =
                    String(value) === String(brand.id);

                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => {
                        onChange(String(brand.id));
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`flex min-h-[54px] w-full items-center gap-3 rounded-lg p-2.5 text-left transition ${
                        isSelected
                          ? "border border-blue-200 bg-blue-50"
                          : "border border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <BrandImage brand={brand} size="sm" />

                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                        {brand.name}
                      </span>

                      {isSelected && (
                        <span className="shrink-0 rounded-md bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                          Selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 py-6 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  No brands found
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Try another search term.
                </p>
              </div>
            )}
          </div>

          {canCreate &&
            query.trim() &&
            !options.some(
              (brand) =>
                getBrandName(brand).toLowerCase() ===
                query.trim().toLowerCase()
            ) && (
              <div className="border-t border-slate-100 bg-slate-50 p-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddNew(query.trim());
                    setOpen(false);
                    setQuery("");
                  }}
                  className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Create brand: {query.trim()}
                </button>
              </div>
            )}

          <div className="border-t border-slate-100 px-3 py-2">
            <p className="text-xs text-slate-500">
              {filteredOptions.length} brand(s) found
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   MAIN PAGE
------------------------------------------------------- */

export default function AddBrandPage() {
  const router = useRouter();

  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [canViewInventory, setCanViewInventory] = useState(false);
  const [canCreateInventory, setCanCreateInventory] = useState(false);

  const [brands, setBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState("");

  const [newBrand, setNewBrand] = useState("");
  const [newBrandImage, setNewBrandImage] = useState("");
  const [previewImage, setPreviewImage] = useState("");
  const [imageFileName, setImageFileName] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);

  const selectedBrandData = useMemo(
    () =>
      brands.find(
        (brand) => String(brand.id) === String(selectedBrand)
      ) || null,
    [brands, selectedBrand]
  );

  /* -------------------------------------------------------
     PERMISSIONS
  ------------------------------------------------------- */

  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load permissions."
          );
        }

        const permissions = Array.isArray(data.permissions)
          ? data.permissions
          : [];

        const hasPermission = (action) =>
          permissions.some((permission) => {
            const moduleName = String(
              permission.module_key ?? permission.module ?? ""
            ).toLowerCase();

            const permissionAction = String(
              permission.action || ""
            ).toLowerCase();

            return (
              moduleName === "inventory" &&
              permissionAction === action
            );
          });

        if (active) {
          setCanViewInventory(hasPermission("view"));
          setCanCreateInventory(hasPermission("create"));
        }
      } catch (err) {
        console.error("Inventory permissions error:", err);

        if (active) {
          setCanViewInventory(false);
          setCanCreateInventory(false);
        }
      } finally {
        if (active) {
          setPermissionLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  /* -------------------------------------------------------
     LOAD EXISTING BRANDS
  ------------------------------------------------------- */

  async function loadBrands() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/inventory/options", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load brands.");
      }

      const loadedBrands = Array.isArray(data.brands)
        ? data.brands
        : [];

      const sortedBrands = [...loadedBrands].sort((a, b) =>
        getBrandName(a).localeCompare(getBrandName(b))
      );

      setBrands(sortedBrands);
    } catch (err) {
      setError(err.message || "Unable to load brands.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!permissionLoading && canViewInventory) {
      loadBrands();
    }
  }, [permissionLoading, canViewInventory]);

  /* -------------------------------------------------------
     IMAGE PREVIEW CLEANUP
  ------------------------------------------------------- */

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  /* -------------------------------------------------------
     RESET CREATE FORM
  ------------------------------------------------------- */

  function resetCreateForm() {
    setNewBrand("");
    setNewBrandImage("");
    setImageFileName("");
    setPreviewImage("");
    setError("");
    setSuccess("");
    setShowCreateForm(false);

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  /* -------------------------------------------------------
     SELECT BRAND
  ------------------------------------------------------- */

  function handleBrandSelect(value) {
    setSelectedBrand(value);
    setError("");
    setSuccess("");
    resetCreateForm();
  }

  /* -------------------------------------------------------
     PREPARE NEW BRAND IMAGE
  ------------------------------------------------------- */

  function handleImageSelection(event) {
    if (!canCreateInventory) return;

    const file = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, WEBP or GIF image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Brand logo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);

    previewUrlRef.current = previewUrl;

    setPreviewImage(previewUrl);
    setImageFileName(file.name);
    setNewBrandImage("");
  }

  /* -------------------------------------------------------
     UPLOAD BRAND IMAGE
  ------------------------------------------------------- */

  async function uploadBrandImage() {
    if (!canCreateInventory) {
      throw new Error("You do not have permission to upload images.");
    }

    const file = fileInputRef.current?.files?.[0];

    if (!file) {
      return newBrandImage;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/inventory/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.imageUrl) {
        throw new Error(
          data.message || "Unable to upload brand logo."
        );
      }

      setNewBrandImage(data.imageUrl);

      return data.imageUrl;
    } finally {
      setUploading(false);
    }
  }

  /* -------------------------------------------------------
     SAVE BRAND
  ------------------------------------------------------- */

  async function saveBrand(name) {
    if (!canCreateInventory) return;

    const brandName = String(name || "").trim();

    if (!brandName) {
      setError("Please enter a brand name.");
      return;
    }

    if (brandName.length > 150) {
      setError("Brand name cannot exceed 150 characters.");
      return;
    }

    const duplicate = brands.find(
      (brand) =>
        getBrandName(brand).trim().toLowerCase() ===
        brandName.toLowerCase()
    );

    if (duplicate) {
      setSelectedBrand(String(duplicate.id));
      setError("");
      setSuccess(
        "This brand already exists. The existing brand has been selected."
      );
      resetCreateForm();
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      let imageUrl = newBrandImage;

      if (fileInputRef.current?.files?.[0]) {
        imageUrl = await uploadBrandImage();
      }

      const response = await fetch("/api/inventory/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "brand",
          name: brandName,
          imageUrl: imageUrl || null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save brand.");
      }

      const savedBrand = data.option;

      if (savedBrand) {
        const normalizedBrand = {
          ...savedBrand,
          image_url:
            savedBrand.image_url ||
            savedBrand.imageUrl ||
            imageUrl ||
            "",
        };

        setBrands((current) => {
          const exists = current.some(
            (item) =>
              String(item.id) === String(normalizedBrand.id)
          );

          if (exists) {
            return current.map((item) =>
              String(item.id) === String(normalizedBrand.id)
                ? normalizedBrand
                : item
            );
          }

          return [...current, normalizedBrand].sort((a, b) =>
            getBrandName(a).localeCompare(getBrandName(b))
          );
        });

        setSelectedBrand(String(normalizedBrand.id));
      } else {
        await loadBrands();
      }

      resetCreateForm();

      setSuccess(
        data.message || "Brand and logo saved successfully."
      );
    } catch (err) {
      setError(err.message || "Unable to save brand.");
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  /* -------------------------------------------------------
     OPEN CREATE FORM
  ------------------------------------------------------- */

  function openCreateForm(name = "") {
    if (!canCreateInventory) return;

    resetCreateForm();
    setNewBrand(name);
    setShowCreateForm(true);
  }

  /* -------------------------------------------------------
     PERMISSION LOADING
  ------------------------------------------------------- */

  if (permissionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="mt-4 text-sm font-semibold text-slate-700">
            Checking your permissions
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Please wait.
          </p>
        </div>
      </main>
    );
  }

  /* -------------------------------------------------------
     ACCESS DENIED
  ------------------------------------------------------- */

  if (!canViewInventory) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-600">
            !
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            You do not have permission to view Inventory.
            Please contact your administrator if you need access.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-6 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Return to Dashboard
          </button>
        </div>
      </main>
    );
  }

  /* -------------------------------------------------------
     MAIN UI
  ------------------------------------------------------- */

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* PAGE HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Inventory Management
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Brand Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Manage your product brands, upload brand logos, and select
              existing brands for your inventory products.
            </p>
          </div>

          <Link
            href="/dashboard/inventory"
            className="inline-flex w-fit items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
          >
            Back to Inventory
          </Link>
        </div>

        {/* SUMMARY */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Registered brands
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {brands.length.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Brands available in your inventory.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Brands with logos
            </p>

            <p className="mt-2 text-3xl font-bold text-blue-700">
              {brands
                .filter((brand) => getBrandImage(brand))
                .length.toLocaleString()}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Existing brands with an uploaded image.
            </p>
          </div>
        </div>

        {/* BRAND SELECTION */}

        <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <h2 className="text-lg font-bold text-slate-900">
              Select an Existing Brand
            </h2>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Search your registered brands. Logos are displayed when available.
            </p>
          </div>

          <div className="p-5 sm:p-7">
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Brand
            </label>

            <SearchableBrandSelect
              options={brands}
              value={selectedBrand}
              onChange={handleBrandSelect}
              onAddNew={openCreateForm}
              loading={loading}
              disabled={loading}
              canCreate={canCreateInventory}
            />

            {selectedBrandData && (
              <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <BrandImage brand={selectedBrandData} size="lg" />

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-lg font-bold text-slate-900">
                      {selectedBrandData.name}
                    </h3>
                  </div>

                  <span className="w-fit rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700">
                    Brand selected
                  </span>
                </div>
              </div>
            )}

            {!loading && brands.length === 0 && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-800">
                  No brands are registered yet.
                </p>

                <p className="mt-1 text-sm text-amber-700">
                  Create your first brand using the button below.
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                {loading
                  ? "Loading registered brands..."
                  : `${brands.length.toLocaleString()} registered brand(s)`}
              </p>

              {canCreateInventory && (
                <button
                  type="button"
                  onClick={() => openCreateForm()}
                  className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Add New Brand
                </button>
              )}
            </div>
          </div>
        </section>

        {/* CREATE BRAND FORM */}

        {showCreateForm && canCreateInventory && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
                New brand
              </p>

              <h2 className="mt-1 text-lg font-bold text-slate-900">
                Create Brand
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Enter the brand name and optionally upload its logo.
              </p>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              {/* BRAND NAME */}

              <div>
                <label
                  htmlFor="newBrand"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Brand Name <span className="text-red-500">*</span>
                </label>

                <input
                  id="newBrand"
                  type="text"
                  maxLength={150}
                  value={newBrand}
                  onChange={(event) => {
                    setNewBrand(event.target.value);
                    setError("");
                    setSuccess("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();

                      if (!saving && !uploading) {
                        saveBrand(newBrand);
                      }
                    }
                  }}
                  placeholder="Example: Michelin, Armstrong, Bridgestone"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Maximum 150 characters.
                </p>
              </div>

              {/* BRAND LOGO */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Brand Logo
                </label>

                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:p-5">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    {/* WIDE LOGO PREVIEW */}

                    <div className="flex h-48 w-full max-w-md shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
  {previewImage ? (
    <img
      src={previewImage}
      alt="Brand logo preview"
      className="h-full w-full object-cover"
    />
  ) : (
    <p className="text-sm font-medium text-slate-400">
      Logo Preview
    </p>
  )}
</div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800">
                        Upload brand image
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        The image is fitted inside the preview area without
                        stretching or cropping. Original proportions are preserved.
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        JPG, PNG, WEBP or GIF. Maximum size: 5 MB.
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={saving || uploading}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                        >
                          Choose Logo
                        </button>

                        {previewImage && (
                          <button
                            type="button"
                            onClick={() => {
                              if (previewUrlRef.current) {
                                URL.revokeObjectURL(
                                  previewUrlRef.current
                                );
                                previewUrlRef.current = "";
                              }

                              setPreviewImage("");
                              setNewBrandImage("");
                              setImageFileName("");

                              if (fileInputRef.current) {
                                fileInputRef.current.value = "";
                              }
                            }}
                            disabled={saving || uploading}
                            className="rounded-lg border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            Remove Logo
                          </button>
                        )}
                      </div>

                      {imageFileName && (
                        <p className="mt-3 break-all text-xs text-slate-600">
                          Selected file: {imageFileName}
                        </p>
                      )}
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImageSelection}
                    className="hidden"
                    disabled={saving || uploading}
                  />
                </div>
              </div>

              {/* ERROR */}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3"
                >
                  <p className="text-sm font-semibold text-red-800">
                    Unable to continue
                  </p>

                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-red-700">
                    {error}
                  </p>
                </div>
              )}

              {/* SUCCESS */}

              {success && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                >
                  {success}
                </div>
              )}

              {/* ACTIONS */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={resetCreateForm}
                  disabled={saving || uploading}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => saveBrand(newBrand)}
                  disabled={
                    saving ||
                    uploading ||
                    !newBrand.trim()
                  }
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {uploading
                    ? "Uploading Logo..."
                    : saving
                      ? "Saving Brand..."
                      : "Save Brand"}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* FEEDBACK */}

        {!showCreateForm && (error || success) && (
          <div
            role={error ? "alert" : "status"}
            className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {error || success}
          </div>
        )}

        {/* EXISTING BRAND GALLERY */}

        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Registered Brands
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  All brands currently available in your inventory.
                </p>
              </div>

              <button
                type="button"
                onClick={loadBrands}
                disabled={loading}
                className="w-fit rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? "Refreshing..." : "Refresh Brands"}
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {loading ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-500">
                  Loading registered brands...
                </p>
              </div>
            ) : brands.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  No brands available
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Your registered brands will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {brands.map((brand) => (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => handleBrandSelect(String(brand.id))}
                    className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition ${
                      String(selectedBrand) === String(brand.id)
                        ? "border-blue-300 bg-blue-50"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <BrandImage brand={brand} />

                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                      {brand.name}
                    </span>

                    {String(selectedBrand) === String(brand.id) && (
                      <span className="shrink-0 rounded-md bg-blue-100 px-2 py-1 text-[10px] font-bold text-blue-700">
                        Selected
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* PERMISSION INFORMATION */}

        {!canCreateInventory && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-800">
              Read-only access
            </p>

            <p className="mt-1 text-sm leading-6 text-amber-700">
              You can view and select existing brands, but you do not have
              permission to create new brands or upload brand logos.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}