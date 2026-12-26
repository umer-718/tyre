"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getRange(type) {
  const end = new Date();
  const start = new Date(end);

  if (type === "TODAY") {
    return {
      from: localDate(end),
      to: localDate(end),
    };
  }

  if (type === "WEEK") {
    start.setDate(start.getDate() - 6);
  } else if (type === "MONTH") {
    start.setDate(start.getDate() - 29);
  } else if (type === "YEAR") {
    start.setDate(start.getDate() - 364);
  }

  return {
    from: localDate(start),
    to: localDate(end),
  };
}

function money(value, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function number(value) {
  return new Intl.NumberFormat("en-US").format(
    Number(value || 0)
  );
}

function dateLabel(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function dateTimeLabel(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function SectionTitle({ title, description }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-bold text-slate-900">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-sm text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function MetricCard({
  title,
  value,
  description,
  color = "blue",
}) {
  const colors = {
  blue: "border-blue-100 bg-blue-50/60 text-blue-700",
  green: "border-green-100 bg-green-50/60 text-green-700",
  amber: "border-amber-100 bg-amber-50/60 text-amber-700",
  slate: "border-slate-200 bg-slate-50 text-slate-700",
  red: "border-red-100 bg-red-50/60 text-red-700",
};

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-3 break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <span
          className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${colors[color]}`}
        >
          ERP
        </span>
      </div>
    </div>
  );
}

function EmptyState({ children = "No data available for this period." }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-400">
      {children}
    </div>
  );
}

function SalesChart({ data }) {
  const chartData = useMemo(() => {
    if (!data?.length) return [];

    return data;
  }, [data]);

  const maxValue = Math.max(
    ...chartData.map((item) => Number(item.sales || 0)),
    1
  );

  if (!chartData.length) {
    return <EmptyState>No sales recorded in this date range.</EmptyState>;
  }

  return (
    <div className="w-full">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-700">
            Sales revenue
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Completed invoices by sale date
          </p>
        </div>

        <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
          {chartData.length} active dates
        </span>
      </div>

      <div className="flex h-64 items-end gap-2 overflow-x-auto border-b border-slate-100 pb-2">
        {chartData.map((item, index) => {
          const value = Number(item.sales || 0);
          const height = Math.max(
            (value / maxValue) * 100,
            value > 0 ? 3 : 0
          );

          return (
            <div
              key={`${item.date}-${index}`}
              className="group flex h-full min-w-7 flex-1 flex-col items-center justify-end"
            >
              <div className="mb-2 hidden rounded-md bg-slate-900 px-2 py-1 text-[10px] text-white group-hover:block">
                {money(value)}
              </div>

              <div
                title={`${dateLabel(item.date)}: ${money(value)}`}
                className="w-full max-w-12 rounded-t-md bg-blue-500 transition-all duration-300 hover:bg-blue-700"
                style={{ height: `${height}%` }}
              />

              <span className="mt-2 whitespace-nowrap text-[10px] text-slate-400">
                {new Date(`${String(item.date).slice(0, 10)}T00:00:00`).toLocaleDateString(
                  "en-GB",
                  { day: "2-digit", month: "short" }
                )}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
        <span>Daily sales activity</span>
        <span>Currency as recorded in invoices</span>
      </div>
    </div>
  );
}

function PaymentBreakdown({ data }) {
  if (!data?.length) {
    return <EmptyState>No payment records found.</EmptyState>;
  }

  const total = data.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return (
    <div className="space-y-5">
      {data.map((item, index) => {
        const amount = Number(item.amount || 0);
        const percentage =
          total > 0 ? (amount / total) * 100 : 0;

        return (
          <div key={`${item.method}-${index}`}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {item.method}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {number(item.orders)} transactions
                </p>
              </div>

              <p className="shrink-0 text-sm font-bold text-slate-900">
                {money(amount)}
              </p>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function DashboardAnalytics() {
  const initialRange = useMemo(() => getRange("TODAY"), []);

  const [dateRange, setDateRange] = useState(initialRange);
  const [preset, setPreset] = useState("TODAY");
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        from: dateRange.from,
        to: dateRange.to,
      });

      const response = await fetch(
        `/api/dashboard/analytics?${params.toString()}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load dashboard."
        );
      }

      setDashboard(result.dashboard);
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, [dateRange.from, dateRange.to]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function changePreset(value) {
    setPreset(value);
    setDateRange(getRange(value));
  }

  function changeCustomDate(field, value) {
    setPreset("CUSTOM");

    setDateRange((current) => ({
      ...current,
      [field]: value,
    }));
  }

  const sales = dashboard?.sales;
  const inventory = dashboard?.inventory;
  const canViewSales = dashboard?.permissions?.sales;
  const canViewInventory = dashboard?.permissions?.inventory;

  return (
    <main className="min-w-0 w-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">
              Tyre ERP
            </p>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Dashboard
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Business performance and operational overview.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                From
              </label>
              <input
                type="date"
                value={dateRange.from}
                max={dateRange.to}
                onChange={(event) =>
                  changeCustomDate("from", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 sm:w-40"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                To
              </label>
              <input
                type="date"
                value={dateRange.to}
                min={dateRange.from}
                max={localDate()}
                onChange={(event) =>
                  changeCustomDate("to", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 sm:w-40"
              />
            </div>

            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        <div className="mb-7 flex flex-wrap gap-2">
          {[
            ["TODAY", "Today"],
            ["WEEK", "This Week"],
            ["MONTH", "This Month"],
            ["YEAR", "This Year"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => changePreset(value)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                preset === value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading && !dashboard ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <>
            {canViewSales && sales && (
              <>
                <section className="mb-8">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                        Sales overview
                      </h2>
                      <p className="mt-1 text-xs text-slate-400">
                        Based on completed invoices in the selected period.
                      </p>
                    </div>
                    <span className="rounded-lg border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
                      Live database
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard
                      title="Net Sales"
                      value={money(sales.netSales)}
                      description="Sales less completed refunds"
                      color="blue"
                    />

                    <MetricCard
                      title="Total Orders"
                      value={number(sales.totalOrders)}
                      description="Completed invoices"
                      color="slate"
                    />

                    <MetricCard
                      title="Average Order"
                      value={money(sales.averageOrder)}
                      description="Average completed invoice value"
                      color="green"
                    />

                    <MetricCard
                      title="Customers"
                      value={number(sales.totalCustomers)}
                      description="Active registered customers"
                      color="amber"
                    />
                  </div>
                </section>

                <section className="mb-8 grid gap-5 xl:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
                    <SectionTitle
                      title="Sales performance"
                      description="Daily revenue from completed sales."
                    />

                    <SalesChart data={sales.trend} />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <SectionTitle
                      title="Payment breakdown"
                      description="Sales grouped by payment account."
                    />

                    <PaymentBreakdown data={sales.paymentBreakdown} />
                  </div>
                </section>

                <section className="mb-8 grid gap-4 sm:grid-cols-3">
                  <MetricCard
                    title="Gross Sales"
                    value={money(sales.grossSales)}
                    description="Before refunds"
                    color="blue"
                  />

                  <MetricCard
                    title="Sales Returns"
                    value={number(sales.totalReturns)}
                    description="Completed return transactions"
                    color="amber"
                  />

                  <MetricCard
                    title="Refund Amount"
                    value={money(sales.refundTotal)}
                    description="Completed refunds in selected period"
                    color="red"
                  />
                </section>

                <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                    <SectionTitle
                      title="Recent sales"
                      description="Latest completed invoices in the selected date range."
                    />
                  </div>

                  {!sales.recentSales?.length ? (
                    <div className="p-5">
                      <EmptyState>No completed invoices found.</EmptyState>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-5 py-4">Invoice</th>
                            <th className="px-5 py-4">Customer</th>
                            <th className="px-5 py-4">Date</th>
                            <th className="px-5 py-4">Payment Account</th>
                            <th className="px-5 py-4 text-right">Total</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {sales.recentSales.map((sale) => (
                            <tr
                              key={sale.id}
                              className="hover:bg-slate-50"
                            >
                              <td className="px-5 py-4 font-bold text-blue-700">
                                {sale.invoice_number}
                              </td>

                              <td className="px-5 py-4 font-medium text-slate-800">
                                {sale.customer_name}
                              </td>

                              <td className="px-5 py-4 text-slate-500">
                                {dateTimeLabel(sale.sale_date)}
                              </td>

                              <td className="px-5 py-4 text-slate-600">
                                {sale.payment_account}
                              </td>

                              <td className="px-5 py-4 text-right font-bold text-slate-900">
                                {money(sale.grand_total, sale.currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}

            {canViewSales && canViewInventory && inventory && (
              <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
                  <SectionTitle
                    title="Top-selling products"
                    description="Products ranked by quantity sold in the selected period."
                  />
                </div>

                {!inventory.topProducts?.length ? (
                  <div className="p-5">
                    <EmptyState>No product sales found.</EmptyState>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-4">Product</th>
                          <th className="px-5 py-4">SKU</th>
                          <th className="px-5 py-4">Brand</th>
                          <th className="px-5 py-4 text-right">Quantity Sold</th>
                          <th className="px-5 py-4 text-right">Sales Amount</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {inventory.topProducts.map((product) => (
                          <tr
                            key={product.id}
                            className="hover:bg-slate-50"
                          >
                            <td className="px-5 py-4 font-semibold text-slate-800">
                              {product.name}
                            </td>

                            <td className="px-5 py-4 text-slate-500">
                              {product.sku || "—"}
                            </td>

                            <td className="px-5 py-4 text-slate-500">
                              {product.brand || "—"}
                            </td>

                            <td className="px-5 py-4 text-right font-bold text-slate-800">
                              {number(product.quantity_sold)}
                            </td>

                            <td className="px-5 py-4 text-right font-bold text-slate-900">
                              {money(product.sales_amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {!canViewSales && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <h2 className="font-bold text-slate-900">
                  Dashboard overview
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Your account does not currently have permission to view sales analytics.
                </p>
              </div>
            )}

            {canViewSales && !canViewInventory && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500">
                Product analytics are unavailable because your account does not have Inventory view permission.
              </div>
            )}
          </>
        )}

        <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          Tyre ERP Management System
        </footer>
      </div>
    </main>
  );
}