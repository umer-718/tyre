import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function getRows(result) {
  if (Array.isArray(result?.rows)) return result.rows;
  if (Array.isArray(result)) return result;
  return [];
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function GET(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const today = new Date().toISOString().slice(0, 10);

    const requestedFrom = searchParams.get("from");
    const requestedTo = searchParams.get("to");

    const from = validDate(requestedFrom) ? requestedFrom : today;
    const to = validDate(requestedTo) ? requestedTo : today;

    if (from > to) {
      return NextResponse.json(
        { success: false, message: "Invalid date range." },
        { status: 400 }
      );
    }

    const days =
      (Date.parse(`${to}T00:00:00Z`) -
        Date.parse(`${from}T00:00:00Z`)) /
      86400000;

    if (days > 366) {
      return NextResponse.json(
        { success: false, message: "Date range cannot exceed 366 days." },
        { status: 400 }
      );
    }

    const [canViewSales, canViewInventory] = await Promise.all([
      hasPermission(user.id, "sales", "view"),
      hasPermission(user.id, "inventory", "view"),
    ]);

    const dashboard = {
      permissions: {
        sales: Boolean(canViewSales),
        inventory: Boolean(canViewInventory),
      },
      sales: null,
      inventory: null,
    };

    if (canViewSales) {
      const salesParams = [from, to];

      const [
        summaryResult,
        trendResult,
        recentResult,
        paymentResult,
        returnResult,
        customerResult,
      ] = await Promise.all([
        pool.query(
          `SELECT
             COUNT(*) AS total_orders,
             COALESCE(SUM(grand_total), 0) AS gross_sales,
             COALESCE(AVG(grand_total), 0) AS average_order,
             COUNT(DISTINCT customer_id) AS unique_customers
           FROM inventory_sales
           WHERE status = 'COMPLETED'
             AND sale_date >= ?
             AND sale_date < DATE_ADD(?, INTERVAL 1 DAY)`,
          salesParams
        ),

        pool.query(
          `SELECT
             DATE(sale_date) AS sale_day,
             COUNT(*) AS total_orders,
             COALESCE(SUM(grand_total), 0) AS gross_sales
           FROM inventory_sales
           WHERE status = 'COMPLETED'
             AND sale_date >= ?
             AND sale_date < DATE_ADD(?, INTERVAL 1 DAY)
           GROUP BY DATE(sale_date)
           ORDER BY sale_day ASC`,
          salesParams
        ),

        pool.query(
          `SELECT
             s.id,
             s.invoice_number,
             s.customer_name,
             s.sale_date,
             s.grand_total,
             s.currency,
             s.status,
             COALESCE(a.account_name, 'Not specified') AS payment_account
           FROM inventory_sales s
           LEFT JOIN chart_of_accounts a
             ON a.id = s.payment_account_id
           WHERE s.status = 'COMPLETED'
             AND s.sale_date >= ?
             AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)
           ORDER BY s.sale_date DESC, s.id DESC
           LIMIT 10`,
          salesParams
        ),

        pool.query(
          `SELECT
             COALESCE(a.account_name, 'Not specified') AS payment_method,
             COUNT(s.id) AS total_orders,
             COALESCE(SUM(s.grand_total), 0) AS total_amount
           FROM inventory_sales s
           LEFT JOIN chart_of_accounts a
             ON a.id = s.payment_account_id
           WHERE s.status = 'COMPLETED'
             AND s.sale_date >= ?
             AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)
           GROUP BY a.id, a.account_name
           ORDER BY total_amount DESC`,
          salesParams
        ),

        pool.query(
          `SELECT
             COUNT(*) AS total_returns,
             COALESCE(SUM(refund_total), 0) AS refund_total
           FROM sales_returns
           WHERE status = 'COMPLETED'
             AND return_date >= ?
             AND return_date < DATE_ADD(?, INTERVAL 1 DAY)`,
          salesParams
        ),

        pool.query(
          `SELECT COUNT(*) AS total_customers
           FROM customers
           WHERE is_active = 1`
        ),
      ]);

      const summary = getRows(summaryResult)[0] || {};
      const returns = getRows(returnResult)[0] || {};

      const grossSales = Number(summary.gross_sales || 0);
      const refundTotal = Number(returns.refund_total || 0);

      dashboard.sales = {
        totalOrders: Number(summary.total_orders || 0),
        grossSales,
        refundTotal,
        netSales: grossSales - refundTotal,
        averageOrder: Number(summary.average_order || 0),
        uniqueCustomers: Number(summary.unique_customers || 0),
        totalCustomers: Number(
          getRows(customerResult)[0]?.total_customers || 0
        ),
        totalReturns: Number(returns.total_returns || 0),
        trend: getRows(trendResult).map((row) => ({
          date: row.sale_day,
          orders: Number(row.total_orders || 0),
          sales: Number(row.gross_sales || 0),
        })),
        recentSales: getRows(recentResult),
        paymentBreakdown: getRows(paymentResult).map((row) => ({
          method: row.payment_method,
          orders: Number(row.total_orders || 0),
          amount: Number(row.total_amount || 0),
        })),
      };
    }

    if (canViewSales && canViewInventory) {
      const productsResult = await pool.query(
        `SELECT
           p.id,
           p.sku,
           p.name,
           p.brand,
           COALESCE(SUM(si.quantity), 0) AS quantity_sold,
           COALESCE(SUM(si.line_total), 0) AS sales_amount
         FROM inventory_sale_items si
         INNER JOIN inventory_sales s
           ON s.id = si.sale_id
         INNER JOIN inventory_products p
           ON p.id = si.product_id
         WHERE s.status = 'COMPLETED'
           AND s.sale_date >= ?
           AND s.sale_date < DATE_ADD(?, INTERVAL 1 DAY)
         GROUP BY p.id, p.sku, p.name, p.brand
         ORDER BY quantity_sold DESC, sales_amount DESC
         LIMIT 10`,
        [from, to]
      );

      dashboard.inventory = {
        topProducts: getRows(productsResult),
      };
    }

    return NextResponse.json({
      success: true,
      filters: { from, to },
      dashboard,
    });
  } catch (error) {
    console.error("Dashboard analytics GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load dashboard analytics.",
      },
      { status: 500 }
    );
  }
}