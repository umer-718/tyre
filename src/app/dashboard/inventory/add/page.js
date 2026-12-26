
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

function LoadingScreen() {
  return (
    <div className="flex w-full min-w-0 items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

        <h2 className="mt-5 text-base font-bold text-slate-900">
          Checking your access
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Please wait while we verify your inventory permissions.
        </p>
      </div>
    </div>
  );
}

function AccessDenied({ error }) {
  return (
    <div className="flex w-full min-w-0 items-center justify-center p-5 sm:p-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          Access Restricted
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {error ||
            "You do not have permission to access this inventory page. Please contact your administrator."}
        </p>

        <Link
          href="/dashboard/inventory"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          Back to Inventory
        </Link>
      </div>
    </div>
  );
}

function FeatureItem({ children }) {
  return (
    <li className="text-sm leading-6 text-slate-600">
      {children}
    </li>
  );
}

function MethodCard({
  number,
  title,
  description,
  href,
  label,
  features,
  type,
}) {
  const isManual = type === "manual";

  const theme = isManual
    ? {
        badge: "bg-blue-50 text-blue-700",
        button: "bg-blue-600 hover:bg-blue-700 focus:ring-blue-100",
        border: "hover:border-blue-300",
        accent: "bg-blue-600",
        focus: "focus:ring-blue-100",
      }
    : {
        badge: "bg-violet-50 text-violet-700",
        button: "bg-violet-600 hover:bg-violet-700 focus:ring-violet-100",
        border: "hover:border-violet-300",
        accent: "bg-violet-600",
        focus: "focus:ring-violet-100",
      };

  return (
    <Link
      href={href}
      className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg focus:outline-none focus:ring-4 ${theme.border} ${theme.focus}`}
    >
      <div className={`h-1.5 w-full ${theme.accent}`} />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${theme.badge}`}
          >
            {number}
          </span>

          <span className="text-xs font-medium text-slate-400">
            {isManual ? "Single product" : "Multiple products"}
          </span>
        </div>

        <h2 className="mt-6 text-xl font-bold tracking-tight text-slate-900">
          {title}
        </h2>

        <p className="mt-3 min-h-[72px] text-sm leading-6 text-slate-500">
          {description}
        </p>

        <div className="my-5 h-px bg-slate-100" />

        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Features
        </h3>

        <ul className="space-y-2">
          {features.map((feature) => (
            <FeatureItem key={feature}>
              {feature}
            </FeatureItem>
          ))}
        </ul>

        <div
          className={`mt-7 flex min-h-12 items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-white transition focus:ring-4 ${theme.button}`}
        >
          {label}
        </div>
      </div>
    </Link>
  );
}

function InformationItem({ number, title, description }) {
  return (
    <div className="flex min-w-0 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">
        {number}
      </div>

      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-slate-800">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-6 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function AddInventoryPage() {
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function checkPermissions() {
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
          permissions.some((permission) => {
            const permissionModule = String(
              permission.module_key ?? permission.module ?? ""
            )
              .trim()
              .toLowerCase();

            const permissionAction = String(
              permission.action ?? ""
            )
              .trim()
              .toLowerCase();

            return (
              permissionModule === moduleKey.toLowerCase() &&
              permissionAction === action.toLowerCase()
            );
          });

        const canViewInventory = hasPermission("inventory", "view");
        const canCreateInventory = hasPermission("inventory", "create");

        if (cancelled) return;

        if (!canViewInventory) {
          setAllowed(false);
          setError(
            "You do not have permission to view inventory."
          );
        } else if (!canCreateInventory) {
          setAllowed(false);
          setError(
            "You can view inventory, but you do not have permission to create products."
          );
        } else {
          setAllowed(true);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setAllowed(false);
          setError(
            err.message || "Unable to verify permissions."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    checkPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!allowed) {
    return <AccessDenied error={error} />;
  }

  return (
    <div className="w-full min-w-0 space-y-6 p-4 text-slate-900 sm:p-6 lg:p-7">

      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
            <Link
              href="/dashboard"
              className="transition hover:text-blue-600"
            >
              Dashboard
            </Link>

            <span>/</span>

            <Link
              href="/dashboard/inventory"
              className="transition hover:text-blue-600"
            >
              Inventory
            </Link>

            <span>/</span>

            <span className="text-blue-600">Add Product</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Add Products
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Choose how you want to add products to your inventory.
            You can create products individually or import several
            products using a spreadsheet.
          </p>
        </div>

        <Link
          href="/dashboard/inventory"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
        >
          Back to Inventory
        </Link>
      </div>

      {/* Selection instructions */}
      <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">
            Select an Adding Method
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-600">
            Adding one product? Choose manual entry. Adding a large
            product catalogue? Use Excel or CSV import to save time.
          </p>
        </div>
      </section>

      {/* Method cards */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            How Would You Like to Add Products?
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select one of the following options to continue.
          </p>
        </div>

        <div className="grid min-w-0 gap-5 lg:grid-cols-2">
          <MethodCard
            number="OPTION 01"
            title="Add Manually"
            description="Create a single product by entering its details directly into the inventory system."
            href="/dashboard/inventory/add/manual"
            label="Create a Product"
            type="manual"
            features={[
              "Enter product name and unique SKU",
              "Specify brand, model and categories",
              "Add pricing and product descriptions",
              "Upload product images and tyre attributes",
            ]}
          />

          <MethodCard
            number="OPTION 02"
            title="Import Excel / CSV"
            description="Upload a spreadsheet containing multiple products and review the information before importing."
            href="/dashboard/inventory/import"
            label="Upload Product File"
            type="import"
            features={[
              "Import multiple products together",
              "Upload Excel or CSV files",
              "Review detected columns and product data",
              "Validate information before importing",
            ]}
          />
        </div>
      </section>

      {/* Important information */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-slate-900">
            Important Product Information
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Keep these inventory rules in mind before creating products.
          </p>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
          <InformationItem
            number="01"
            title="Currency"
            description="Product prices are stored in USD."
          />

          <InformationItem
            number="02"
            title="Unique SKU"
            description="Every product must have a unique SKU."
          />

          <InformationItem
            number="03"
            title="Separate Management"
            description="Product information and warehouse stock are managed separately."
          />

          <InformationItem
            number="04"
            title="Stock Quantity"
            description="Creating a product does not automatically increase warehouse stock."
          />
        </div>
      </section>

      {/* Helpful note */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-600">
          <span className="font-semibold text-slate-800">
            Need to manage existing products?
          </span>{" "}
          Return to your inventory list to view, edit or manage products.
        </p>

        <Link
          href="/dashboard/inventory"
          className="shrink-0 text-sm font-semibold text-blue-600 transition hover:text-blue-800"
        >
          Open Inventory
        </Link>
      </div>
    </div>
  );
}
