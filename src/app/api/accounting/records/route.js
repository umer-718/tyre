import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/auth";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function getDateFilters(searchParams) {
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";

  const validDate = (value) =>
    !value || /^\d{4}-\d{2}-\d{2}$/.test(value);

  if (!validDate(from) || !validDate(to)) {
    throw new Error("Invalid date filter.");
  }

  if (from && to && from > to) {
    throw new Error("From date cannot be after To date.");
  }

  return { from, to };
}

function addDateConditions(column, from, to, conditions, values) {
  if (from) {
    conditions.push(`DATE(${column}) >= ?`);
    values.push(from);
  }

  if (to) {
    conditions.push(`DATE(${column}) <= ?`);
    values.push(to);
  }
}

function buildWhere(conditions) {
  return conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";
}

function numeric(value) {
  return Number(value || 0);
}

export async function GET(request) {
  try {
    const access = await requirePermission(
  "chart_of_accounts",
  "view"
);

if (access.response) return access.response;

    const { searchParams } = new URL(request.url);
    const { from, to } = getDateFilters(searchParams);

    /*
    =========================================================
    1. ALL CHART OF ACCOUNTS
    =========================================================
    */

    const accountsResult = await pool.query(
      `
        SELECT
          id,
          account_code,
          account_name,
          account_type,
          account_subtype,
          normal_balance,
          parent_account_id,
          description,
          is_group,
          allow_manual_journal,
          is_payment_account,
          is_system_account,
          is_active,
          created_at,
          updated_at
        FROM chart_of_accounts
        ORDER BY account_code ASC, account_name ASC
      `
    );

    const accounts = accountsResult.rows || [];

    /*
    =========================================================
    2. COMPLETED SALES LINKED TO COA ACCOUNTS
    =========================================================
    */

    const salesConditions = [
      "s.status = 'COMPLETED'",
      "s.payment_account_id IS NOT NULL",
    ];

    const salesValues = [];

    addDateConditions(
      "s.sale_date",
      from,
      to,
      salesConditions,
      salesValues
    );

    const salesWhere = buildWhere(salesConditions);

    const salesSummaryResult = await pool.query(
      `
        SELECT
          s.payment_account_id AS account_id,
          COUNT(*) AS transaction_count,
          COALESCE(SUM(s.grand_total), 0) AS invoice_value,
          MIN(s.sale_date) AS first_transaction,
          MAX(s.sale_date) AS last_transaction
        FROM inventory_sales s
        ${salesWhere}
        GROUP BY s.payment_account_id
      `,
      salesValues
    );

    const salesDetailsResult = await pool.query(
      `
        SELECT
          s.id,
          s.invoice_number,
          s.sale_date,
          s.currency,
          s.grand_total,
          s.status,
          s.payment_account_id AS account_id,
          coa.account_code,
          coa.account_name
        FROM inventory_sales s
        LEFT JOIN chart_of_accounts coa
          ON coa.id = s.payment_account_id
        ${salesWhere}
        ORDER BY s.sale_date DESC, s.id DESC
      `,
      salesValues
    );

    const salesByAccount = new Map();

    for (const row of salesSummaryResult.rows || []) {
      salesByAccount.set(String(row.account_id), {
        transaction_count: numeric(row.transaction_count),
        associated_invoice_value: numeric(row.invoice_value),
        first_transaction: row.first_transaction,
        last_transaction: row.last_transaction,
      });
    }

    const salesTransactions = (salesDetailsResult.rows || []).map(
      (row) => ({
        ...row,
        grand_total: numeric(row.grand_total),
      })
    );

    /*
    =========================================================
    3. SALES WITHOUT A COA ACCOUNT
    =========================================================
    */

    const unlinkedSalesConditions = [
      "s.status = 'COMPLETED'",
      "s.payment_account_id IS NULL",
    ];

    const unlinkedSalesValues = [];

    addDateConditions(
      "s.sale_date",
      from,
      to,
      unlinkedSalesConditions,
      unlinkedSalesValues
    );

    const unlinkedSalesResult = await pool.query(
      `
        SELECT
          COUNT(*) AS transaction_count,
          COALESCE(SUM(s.grand_total), 0) AS amount
        FROM inventory_sales s
        ${buildWhere(unlinkedSalesConditions)}
      `,
      unlinkedSalesValues
    );

    const unlinkedSales = unlinkedSalesResult.rows?.[0] || {};

    /*
    =========================================================
    4. CONFIRMED PURCHASES
    =========================================================
    */

    const purchaseConditions = [
      "p.status = 'CONFIRMED'",
    ];

    const purchaseValues = [];

    addDateConditions(
      "p.purchase_date",
      from,
      to,
      purchaseConditions,
      purchaseValues
    );

    const purchaseResult = await pool.query(
      `
        SELECT
          COUNT(*) AS transaction_count,
          COALESCE(SUM(p.subtotal), 0) AS subtotal,
          COALESCE(SUM(p.discount_total), 0) AS discount_total,
          COALESCE(SUM(p.tax_total), 0) AS tax_total,
          COALESCE(SUM(p.grand_total), 0) AS purchase_total,
          COALESCE(SUM(p.amount_paid), 0) AS amount_paid,
          COALESCE(SUM(p.balance_due), 0) AS balance_due
        FROM inventory_purchases p
        ${buildWhere(purchaseConditions)}
      `,
      purchaseValues
    );

    const purchases = purchaseResult.rows?.[0] || {};

    /*
    =========================================================
    5. SUPPLIER PAYMENTS
    =========================================================
    */

    const paymentConditions = [
      "p.status = 'CONFIRMED'",
    ];

    const paymentValues = [];

    addDateConditions(
      "pay.payment_date",
      from,
      to,
      paymentConditions,
      paymentValues
    );

    const paymentWhere = buildWhere(paymentConditions);

    const supplierPaymentSummaryResult = await pool.query(
      `
        SELECT
          COUNT(*) AS transaction_count,
          COALESCE(SUM(pay.amount), 0) AS payment_total
        FROM inventory_purchase_payments pay
        INNER JOIN inventory_purchases p
          ON p.id = pay.purchase_id
        ${paymentWhere}
      `,
      paymentValues
    );

    const supplierPaymentMethodsResult = await pool.query(
      `
        SELECT
          COALESCE(pay.payment_method, 'UNSPECIFIED') AS payment_method,
          COUNT(*) AS transaction_count,
          COALESCE(SUM(pay.amount), 0) AS amount
        FROM inventory_purchase_payments pay
        INNER JOIN inventory_purchases p
          ON p.id = pay.purchase_id
        ${paymentWhere}
        GROUP BY pay.payment_method
        ORDER BY payment_method ASC
      `,
      paymentValues
    );

    const supplierPayments =
      supplierPaymentSummaryResult.rows?.[0] || {};

    /*
    =========================================================
    6. COMPLETED SALES RETURNS
    =========================================================
    */

    const returnConditions = [
      "r.status = 'COMPLETED'",
    ];

    const returnValues = [];

    addDateConditions(
      "r.return_date",
      from,
      to,
      returnConditions,
      returnValues
    );

    const returnWhere = buildWhere(returnConditions);

    const salesReturnSummaryResult = await pool.query(
      `
        SELECT
          COUNT(*) AS transaction_count,
          COALESCE(SUM(r.refund_total), 0) AS refund_total
        FROM sales_returns r
        ${returnWhere}
      `,
      returnValues
    );

    const salesReturnMethodsResult = await pool.query(
      `
        SELECT
          COALESCE(r.refund_method, 'UNSPECIFIED') AS refund_method,
          COUNT(*) AS transaction_count,
          COALESCE(SUM(r.refund_total), 0) AS amount
        FROM sales_returns r
        ${returnWhere}
        GROUP BY r.refund_method
        ORDER BY refund_method ASC
      `,
      returnValues
    );

    const salesReturns =
      salesReturnSummaryResult.rows?.[0] || {};

    /*
    =========================================================
    7. BUILD ACCOUNT ACTIVITY
    =========================================================
    */

    const accountsWithActivity = accounts.map((account) => {
      const activity = salesByAccount.get(String(account.id));

      const transactionCount = activity?.transaction_count || 0;
      const invoiceValue = activity?.associated_invoice_value || 0;

      return {
        ...account,

        is_active: Number(account.is_active) === 1,
        is_group: Number(account.is_group) === 1,
        is_payment_account:
          Number(account.is_payment_account) === 1,
        is_system_account:
          Number(account.is_system_account) === 1,

        activity: {
          applied: transactionCount > 0,
          transaction_count: transactionCount,
          associated_invoice_value: invoiceValue,
          first_transaction: activity?.first_transaction || null,
          last_transaction: activity?.last_transaction || null,

          sources: transactionCount
            ? ["SALES"]
            : [],
        },
      };
    });

    const activeAccounts = accountsWithActivity.filter(
      (account) => account.is_active
    ).length;

    const appliedAccounts = accountsWithActivity.filter(
      (account) => account.activity.applied
    ).length;

    const totalLinkedSales = salesTransactions.reduce(
      (total, sale) => total + numeric(sale.grand_total),
      0
    );

    /*
    =========================================================
    8. RESPONSE
    =========================================================
    */

    return NextResponse.json({
      success: true,

      filters: {
        from,
        to,
      },

      accounts: accountsWithActivity,

      sales_transactions: salesTransactions,

      summary: {
        total_accounts: accountsWithActivity.length,
        active_accounts: activeAccounts,
        inactive_accounts:
          accountsWithActivity.length - activeAccounts,
        applied_accounts: appliedAccounts,
        unused_accounts:
          accountsWithActivity.length - appliedAccounts,

        sales: {
          transaction_count: salesTransactions.length,
          linked_invoice_count: salesTransactions.length,
          linked_invoice_value: totalLinkedSales,
        },

        unlinked_sales: {
          transaction_count: numeric(unlinkedSales.transaction_count),
          amount: numeric(unlinkedSales.amount),
        },

        purchases: {
          transaction_count: numeric(purchases.transaction_count),
          subtotal: numeric(purchases.subtotal),
          discount_total: numeric(purchases.discount_total),
          tax_total: numeric(purchases.tax_total),
          purchase_total: numeric(purchases.purchase_total),
          amount_paid: numeric(purchases.amount_paid),
          balance_due: numeric(purchases.balance_due),
        },

        supplier_payments: {
          transaction_count: numeric(supplierPayments.transaction_count),
          payment_total: numeric(supplierPayments.payment_total),
        },

        sales_returns: {
          transaction_count: numeric(salesReturns.transaction_count),
          refund_total: numeric(salesReturns.refund_total),
        },
      },

      unallocated_activity: {
        supplier_payment_methods: (
          supplierPaymentMethodsResult.rows || []
        ).map((row) => ({
          ...row,
          transaction_count: numeric(row.transaction_count),
          amount: numeric(row.amount),
        })),

        sales_return_methods: (
          salesReturnMethodsResult.rows || []
        ).map((row) => ({
          ...row,
          transaction_count: numeric(row.transaction_count),
          amount: numeric(row.amount),
        })),

        note:
          "Purchase invoices, supplier payments and sales returns do not currently store individual COA account IDs.",
      },
    });
  } catch (error) {
    console.error("ACCOUNTING RECORDS GET ERROR:", error);

    return errorResponse(
      error.message || "Unable to load accounting records.",
      500
    );
  }
}