
import { redirect } from "next/navigation";

import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export const instant = false;

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];
const TIME_ZONE = "Asia/Karachi";

// ========================================================
// HELPERS
// ========================================================

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

function getUserRole(user) {
  return normalizeRole(
    user?.role_name ?? user?.role ?? user?.roleName
  );
}

function getUserName(user) {
  return (
    user?.full_name ||
    user?.name ||
    user?.username ||
    user?.email?.split("@")[0] ||
    "User"
  );
}

function getDateString(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getDateOffset(dateString, offset) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: TIME_ZONE,
    }).format(new Date())
  );

  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function number(value) {
  return new Intl.NumberFormat("en-US").format(
    Number(value || 0)
  );
}

function formatDate(value) {
  if (!value) return "—";

  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(value));

  const date = dateOnly
    ? new Date(`${value}T12:00:00.000Z`)
    : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

function formatTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: TIME_ZONE,
  }).format(date);
}

// ========================================================
// MYSQL RESULT NORMALIZATION
// ========================================================

async function getRows(sql, params = []) {
  const result = await pool.query(sql, params);

  // Native mysql2/promise SELECT result: [rows, fields].
  if (
    Array.isArray(result) &&
    Array.isArray(result[0])
  ) {
    return result[0];
  }

  // Custom database wrapper: { rows: [...] }.
  if (Array.isArray(result?.rows)) {
    return result.rows;
  }

  // Direct rows array.
  if (
    Array.isArray(result) &&
    (
      result.length === 0 ||
      (
        typeof result[0] === "object" &&
        result[0] !== null
      )
    )
  ) {
    return result;
  }

  console.error("Unexpected MySQL query result:", result);

  return [];
}

// ========================================================
// DASHBOARD DATABASE QUERIES
// ========================================================

async function getSalesSummary() {
  const today = getDateString(new Date());
  const tomorrow = getDateOffset(today, 1);

  const rows = await getRows(
    `
      SELECT
        COUNT(*) AS total_invoices,

        COALESCE(SUM(grand_total), 0) AS total_sales,

        COALESCE(AVG(grand_total), 0) AS average_sale,

        COALESCE(
          SUM(
            CASE
              WHEN sale_date >= ?
               AND sale_date < ?
              THEN grand_total
              ELSE 0
            END
          ),
          0
        ) AS today_sales,

        COALESCE(
          SUM(
            CASE
              WHEN sale_date >= ?
               AND sale_date < ?
              THEN 1
              ELSE 0
            END
          ),
          0
        ) AS today_invoices

      FROM inventory_sales
      WHERE UPPER(TRIM(status)) = 'COMPLETED'
    `,
    [today, tomorrow, today, tomorrow]
  );

  return rows[0] || {};
}

async function getCustomerCount() {
  const rows = await getRows(`
    SELECT COUNT(*) AS total_customers
    FROM customers
    WHERE is_active = 1
  `);

  return Number(rows[0]?.total_customers || 0);
}

// ========================================================
// LAST SEVEN DAYS SALES TREND
// Only days with positive completed sales are returned.
// ========================================================

async function getSalesTrend() {
  try {
    const todayParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const parts = Object.fromEntries(
      todayParts.map((part) => [part.type, part.value])
    );

    const today = new Date(
      Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day)
      )
    );

    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - 6);

    const end = new Date(today);
    end.setUTCDate(end.getUTCDate() + 1);

    const toDateString = (date) =>
      date.toISOString().slice(0, 10);

    const startDate = toDateString(start);
    const endDate = toDateString(end);

    const rows = await getRows(
      `
        SELECT
          DATE_FORMAT(sale_date, '%Y-%m-%d') AS sale_day,
          COALESCE(SUM(grand_total), 0) AS total_sales,
          COUNT(*) AS total_invoices

        FROM inventory_sales

        WHERE UPPER(TRIM(status)) = 'COMPLETED'
          AND sale_date >= ?
          AND sale_date < ?

        GROUP BY DATE_FORMAT(sale_date, '%Y-%m-%d')
        ORDER BY sale_day ASC
      `,
      [
        `${startDate} 00:00:00`,
        `${endDate} 00:00:00`,
      ]
    );

    const result = rows
      .map((row) => ({
        sale_day: String(row.sale_day).slice(0, 10),
        total_sales: Number(row.total_sales || 0),
        total_invoices: Number(row.total_invoices || 0),
      }))
      // Exclude zero-dollar days and days without invoices.
      .filter(
        (item) =>
          item.total_invoices > 0 &&
          item.total_sales > 0
      );

    return result;
  } catch (error) {
    console.error("Dashboard sales trend query failed:", error);
    throw error;
  }
}

// ========================================================
// TOP SELLING PRODUCTS
// ========================================================

async function getTopProducts() {
  return getRows(`
    SELECT
      p.id,
      p.name,
      p.sku,

      COALESCE(SUM(si.quantity), 0) AS quantity_sold,

      COALESCE(SUM(si.line_total), 0) AS revenue

    FROM inventory_sale_items si

    INNER JOIN inventory_sales s
      ON s.id = si.sale_id

    INNER JOIN inventory_products p
      ON p.id = si.product_id

    WHERE UPPER(TRIM(s.status)) = 'COMPLETED'

    GROUP BY
      p.id,
      p.name,
      p.sku

    ORDER BY
      quantity_sold DESC,
      revenue DESC

    LIMIT 8
  `);
}

// ========================================================
// PAYMENT BREAKDOWN
// ========================================================

async function getPaymentBreakdown() {
  return getRows(`
    SELECT
      CASE
        WHEN s.payment_account_id IS NULL
          THEN 'Unassigned Payment Account'

        WHEN ca.account_name IS NOT NULL
          THEN ca.account_name

        ELSE CONCAT('Account #', s.payment_account_id)
      END AS account_name,

      COALESCE(SUM(s.grand_total), 0) AS total

    FROM inventory_sales s

    LEFT JOIN chart_of_accounts ca
      ON ca.id = s.payment_account_id

    WHERE UPPER(TRIM(s.status)) = 'COMPLETED'

    GROUP BY
      s.payment_account_id,
      ca.account_name

    ORDER BY total DESC
  `);
}

// ========================================================
// RECENT SALES
// ========================================================

async function getRecentSales() {
  return getRows(`
    SELECT
      id,
      invoice_number,
      customer_name,
      sale_date,
      grand_total,
      payment_account_id

    FROM inventory_sales

    WHERE UPPER(TRIM(status)) = 'COMPLETED'

    ORDER BY
      sale_date DESC,
      id DESC

    LIMIT 8
  `);
}

// ========================================================
// REUSABLE COMPONENTS
// ========================================================

function Panel({ children, className = "" }) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

function PanelHeader({ title, description }) {
  return (
    <div className="border-b border-slate-100 px-4 py-3">
      <h2 className="text-sm font-bold text-slate-800">
        {title}
      </h2>

      {description && (
        <p className="mt-1 text-xs text-slate-400">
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
  accent = "blue",
}) {
  const accents = {
    blue: "border-t-blue-500",
    green: "border-t-emerald-500",
    orange: "border-t-orange-500",
    purple: "border-t-violet-500",
  };

  return (
    <div
      className={`min-w-0 rounded-xl border border-slate-200 border-t-4 ${
        accents[accent] || accents.blue
      } bg-white p-4 shadow-sm`}
    >
      <p className="text-sm font-medium text-slate-500">
        {title}
      </p>

      <p className="mt-2 break-words text-2xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-400">
        {description}
      </p>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-[90px] items-center justify-center px-4 py-5 text-center">
      <p className="text-sm text-slate-400">
        {message}
      </p>
    </div>
  );
}

// ========================================================
// SALES PERFORMANCE
// ========================================================

function SalesChart({ data = [] }) {
  const chartData = Array.isArray(data) ? data : [];

  if (!chartData.length) {
    return (
      <EmptyState message="No completed sales recorded in the last seven days." />
    );
  }

  const maxValue = Math.max(
    ...chartData.map((item) =>
      Number(item.total_sales || 0)
    ),
    1
  );

  return (
    <div className="space-y-3 px-4 py-3">
      {chartData.map((item) => {
        const amount = Number(item.total_sales || 0);
        const percentage = (amount / maxValue) * 100;

        return (
          <div key={item.sale_day}>
            <div className="mb-1 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500">
                {formatDate(item.sale_day)}
              </span>

              <div className="text-right">
                <span className="text-xs font-bold text-slate-800">
                  {money(amount)}
                </span>

                <span className="ml-2 text-[10px] text-slate-400">
                  ({number(item.total_invoices)} invoices)
                </span>
              </div>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500 transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ========================================================
// TOP SELLING PRODUCTS
// Compact table; panel uses its own content height.
// ========================================================

function TopProducts({ products = [] }) {
  if (!products.length) {
    return (
      <EmptyState message="No product sales records found." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Product</th>
            <th className="px-4 py-2.5 text-right">Quantity</th>
            <th className="px-4 py-2.5 text-right">Revenue</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {products.map((product) => (
            <tr key={product.id}>
              <td className="max-w-[220px] px-4 py-3">
                <p className="truncate font-semibold text-slate-700">
                  {product.name}
                </p>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  {product.sku || "No SKU"}
                </p>
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-600">
                {number(product.quantity_sold)}
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                {money(product.revenue)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ========================================================
// PAYMENT BREAKDOWN
// ========================================================

function PaymentBreakdown({ payments = [] }) {
  const total = payments.reduce(
    (sum, item) => sum + Number(item.total || 0),
    0
  );

  if (!payments.length) {
    return (
      <EmptyState message="No payment records found." />
    );
  }

  return (
    <div className="space-y-4 px-4 py-4">
      {payments.map((item, index) => {
        const amount = Number(item.total || 0);

        const percentage =
          total > 0 ? (amount / total) * 100 : 0;

        return (
          <div key={`${item.account_name}-${index}`}>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-xs font-medium text-slate-600">
                {item.account_name}
              </p>

              <p className="shrink-0 text-xs font-bold text-slate-800">
                {money(amount)}
              </p>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <p className="mt-1 text-right text-[10px] text-slate-400">
              {percentage.toFixed(1)}%
            </p>
          </div>
        );
      })}

      <div className="border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Total sales
          </span>

          <span className="text-sm font-bold text-slate-900">
            {money(total)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ========================================================
// RECENT SALES
// ========================================================

function RecentSales({ sales = [] }) {
  if (!sales.length) {
    return (
      <EmptyState message="No completed invoices found." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-4 py-3">Invoice</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3 text-right">Amount</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {sales.map((sale) => (
            <tr key={sale.id}>
              <td className="whitespace-nowrap px-4 py-3 font-semibold text-blue-700">
                {sale.invoice_number}
              </td>

              <td className="max-w-[180px] truncate px-4 py-3 text-slate-600">
                {sale.customer_name || "Walk-in Customer"}
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                <p>{formatDate(sale.sale_date)}</p>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  {formatTime(sale.sale_date)}
                </p>
              </td>

              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                {money(sale.grand_total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ========================================================
// DASHBOARD PAGE
// ========================================================

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const role = getUserRole(user);
  const hasFullAccess = FULL_ACCESS_ROLES.includes(role);

  let canViewSales = hasFullAccess;
  let canViewInventory = hasFullAccess;

  if (!hasFullAccess) {
    [canViewSales, canViewInventory] = await Promise.all([
      hasPermission(user.id, "sales", "view"),
      hasPermission(user.id, "inventory", "view"),
    ]);
  }

  const userName = getUserName(user);

  let summary = {};
  let customers = 0;
  let trend = [];
  let products = [];
  let payments = [];
  let recentSales = [];

  if (canViewSales) {
    const results = await Promise.allSettled([
      getSalesSummary(),
      getCustomerCount(),
      getSalesTrend(),
      getPaymentBreakdown(),
      getRecentSales(),
    ]);

    const [
      summaryResult,
      customersResult,
      trendResult,
      paymentsResult,
      recentSalesResult,
    ] = results;

    if (summaryResult.status === "fulfilled") {
      summary = summaryResult.value;
    } else {
      console.error(
        "Dashboard summary query failed:",
        summaryResult.reason
      );
    }

    if (customersResult.status === "fulfilled") {
      customers = customersResult.value;
    } else {
      console.error(
        "Dashboard customer query failed:",
        customersResult.reason
      );
    }

    if (trendResult.status === "fulfilled") {
      trend = Array.isArray(trendResult.value)
        ? trendResult.value
        : [];
    } else {
      console.error(
        "Dashboard sales trend query failed:",
        trendResult.reason
      );
    }

    if (paymentsResult.status === "fulfilled") {
      payments = paymentsResult.value;
    } else {
      console.error(
        "Dashboard payment query failed:",
        paymentsResult.reason
      );
    }

    if (recentSalesResult.status === "fulfilled") {
      recentSales = recentSalesResult.value;
    } else {
      console.error(
        "Dashboard recent sales query failed:",
        recentSalesResult.reason
      );
    }
  }

  if (canViewSales && canViewInventory) {
    try {
      products = await getTopProducts();
    } catch (error) {
      console.error(
        "Dashboard product query failed:",
        error
      );
    }
  }

  return (
    // No extra horizontal padding or max-width centering.
    <div className="w-full min-w-0 space-y-4 px-4 sm:px-5 lg:px-6">
      <header className="px-0 py-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {getGreeting()}, {userName}!
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Here is an overview of your business performance.
        </p>
      </header>

      {!canViewSales && !canViewInventory ? (
        <Panel className="p-8">
          <div className="text-center">
            <h2 className="font-bold text-slate-800">
              Dashboard analytics unavailable
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Your account does not have permission to view dashboard analytics.
            </p>
          </div>
        </Panel>
      ) : (
        <>
          {canViewSales && (
            <>
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  title="Today's Sales"
                  value={money(summary.today_sales)}
                  description={`${number(summary.today_invoices)} completed invoices today`}
                  accent="orange"
                />

                <MetricCard
                  title="Total Invoices"
                  value={number(summary.total_invoices)}
                  description="All completed invoices"
                  accent="green"
                />

                <MetricCard
                  title="Total Sales"
                  value={money(summary.total_sales)}
                  description="Lifetime completed sales revenue"
                  accent="purple"
                />

                <MetricCard
                  title="Average Sale"
                  value={money(summary.average_sale)}
                  description="Average completed invoice value"
                  accent="blue"
                />
              </section>

              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MetricCard
                  title="Active Customers"
                  value={number(customers)}
                  description="Registered active customers"
                  accent="blue"
                />

                <MetricCard
                  title="Invoices Today"
                  value={number(summary.today_invoices)}
                  description="Completed invoices recorded today"
                  accent="green"
                />
              </section>

              <Panel>
                <PanelHeader
                  title="Sales Performance"
                  description="Completed sales with revenue over the last seven days"
                />

                <SalesChart data={trend} />
              </Panel>

              {/* items-start prevents Top Selling Products from
                  stretching to match Payment Account panel height. */}
              <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                {canViewInventory && (
                  <Panel className="self-start">
                    <PanelHeader
                      title="Top Selling Products"
                      description="Best-selling products across all completed sales"
                    />

                    <TopProducts products={products} />
                  </Panel>
                )}

                <Panel className="self-start">
                  <PanelHeader
                    title="Sales by Payment Account"
                    description="All completed sales grouped by linked payment account"
                  />

                  <PaymentBreakdown payments={payments} />
                </Panel>
              </section>

          
            </>
          )}

          {!canViewSales && canViewInventory && (
            <Panel>
              <PanelHeader
                title="Inventory Analytics"
                description="Sales analytics require sales view permission"
              />

              <EmptyState message="You do not have permission to view sales information." />
            </Panel>
          )}
        </>
      )}

      <footer className="border-t border-slate-200 py-3 text-center text-xs text-slate-400">
        Tyre ERP Management System
      </footer>
    </div>
  );
}
