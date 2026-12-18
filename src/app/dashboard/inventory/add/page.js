
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

        <h2 className="mt-6 text-xl font-bold text-slate-900">
          Checking Permissions
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Please wait while we verify your inventory access.
        </p>
      </div>
    </main>
  );
}

function AccessDenied({ error }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Access Restricted
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          {error ||
            "You do not have permission to add inventory products. Please contact your administrator if you need access."}
        </p>

        <Link
          href="/dashboard/inventory"
          className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 sm:w-auto"
        >
          Back to Inventory
        </Link>
      </div>
    </main>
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

  return (
    <Link
      href={href}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/5 focus:outline-none focus:ring-4 focus:ring-blue-100"
    >
      <div
        className={`h-1.5 w-full ${
          isManual
            ? "bg-gradient-to-r from-blue-500 to-indigo-500"
            : "bg-gradient-to-r from-violet-500 to-blue-500"
        }`}
      />

      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${
              isManual
                ? "bg-blue-50 text-blue-700"
                : "bg-violet-50 text-violet-700"
            }`}
          >
            {number}
          </span>

          <span className="text-xs font-semibold text-slate-400">
            {isManual ? "Individual Entry" : "Bulk Entry"}
          </span>
        </div>

        <h2 className="mt-8 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h2>

        <p className="mt-3 min-h-[72px] text-sm leading-6 text-slate-500">
          {description}
        </p>

        <div className="my-6 h-px bg-slate-100" />

        <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
          What you can do
        </p>

        <ul className="space-y-3">
          {features.map((feature) => (
            <FeatureItem key={feature}>
              {feature}
            </FeatureItem>
          ))}
        </ul>

        <div
          className={`mt-8 rounded-xl px-5 py-4 text-center transition ${
            isManual
              ? "bg-blue-600 text-white group-hover:bg-blue-700"
              : "bg-violet-600 text-white group-hover:bg-violet-700"
          }`}
        >
          <span className="text-sm font-bold">{label}</span>
        </div>
      </div>
    </Link>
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

        if (!cancelled) {
          setAllowed(
            data.permissions?.some(
              (permission) =>
                permission.module_key === "inventory" &&
                permission.action === "create"
            ) || false
          );
        }
      } catch (err) {
        if (!cancelled) {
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
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-7">

        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 shadow-xl">
  <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
  <div className="pointer-events-none absolute -right-5 -top-12 h-60 w-60 rounded-full border border-white/10" />
  <div className="pointer-events-none absolute bottom-0 right-1/4 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />

  <div className="relative px-6 py-8 sm:px-9 sm:py-10 lg:px-11">

    <div className="mb-7">
      <Link
        href="/dashboard/inventory"
        className="inline-flex items-center justify-center rounded-xl border border-blue-400/40 bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:border-blue-300 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400/30"
      >
        Back to Inventory
      </Link>
    </div>

    <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-blue-300">
      Inventory Management
    </span>

    <div className="mt-5 max-w-2xl">
      <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
        Add New Products
      </h1>

      <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
        Expand your inventory catalogue by creating products
        individually or importing multiple products through
        an Excel or CSV file.
      </p>
    </div>

    <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
      <span className="text-xs font-medium text-slate-300">
        Manual Product Entry
      </span>

      <span className="hidden h-4 w-px bg-white/20 sm:block" />

      <span className="text-xs font-medium text-slate-300">
        Bulk Product Import
      </span>
    </div>
  </div>
</section>

        <section>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
                Choose Your Method
              </p>

              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                How would you like to add products?
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Select the method that best suits the number of
                products you want to add.
              </p>
            </div>

            
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <MethodCard
            number="OPTION 01"
            title="Add Manually"
            description="Create a single product by entering its information directly into the inventory management system."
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
            description="Save time by uploading a spreadsheet containing multiple products and reviewing the information before importing."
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
        </section>

        <section className="overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm">
          <div className="border-b border-amber-100 bg-amber-50/70 p-5 sm:p-6">
            <h3 className="font-bold text-slate-900">
              Important Product Information
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Please review these points before adding products
              to your inventory catalogue.
            </p>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">
                01
              </span>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Currency
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Product prices are stored in USD.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">
                02
              </span>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Unique SKU
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Every product must have a unique SKU.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">
                03
              </span>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Separate Management
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Product information and warehouse stock are
                  managed separately.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">
                04
              </span>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Stock Quantity
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Creating a product does not automatically
                  increase warehouse stock.
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t border-slate-200 py-5">
          <div className="flex flex-col justify-between gap-2 text-center sm:flex-row sm:text-left">
            <p className="text-xs font-medium text-slate-400">
              Inventory Management System
            </p>

            <p className="text-xs text-slate-400">
              Product Catalogue Management
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}
