
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

const fail = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

function validDate(value) {
  return !value || /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// =========================================================
// GET PURCHASE INVOICE REPORT
// Permission: purchases.view
// =========================================================

export async function GET(request) {
  try {
    const access = await requirePermission("purchases", "view");
    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);

    const search = String(searchParams.get("search") || "").trim();
    const from = String(searchParams.get("from") || "").trim();
    const to = String(searchParams.get("to") || "").trim();

    const status = String(
      searchParams.get("status") || "ALL"
    ).toUpperCase();

    const paymentStatus = String(
      searchParams.get("paymentStatus") || "ALL"
    ).toUpperCase();

    const pageInput = Number.parseInt(
      searchParams.get("page") || "1",
      10
    );

    const limitInput = Number.parseInt(
      searchParams.get("limit") || "20",
      10
    );

    const page = Math.max(
      Number.isSafeInteger(pageInput) ? pageInput : 1,
      1
    );

    const limit = Math.min(
      Math.max(
        Number.isSafeInteger(limitInput) ? limitInput : 20,
        1
      ),
      100
    );

    if (!validDate(from) || !validDate(to)) {
      return fail("Invalid date filter.");
    }

    if (from && to && from > to) {
      return fail("The From date cannot be later than the To date.");
    }

    if (!["ALL", "DRAFT", "CONFIRMED", "CANCELLED"].includes(status)) {
      return fail("Invalid purchase status.");
    }

    if (!["ALL", "UNPAID", "PARTIAL", "PAID"].includes(paymentStatus)) {
      return fail("Invalid payment status.");
    }

    // -----------------------------------------------------
    // WAREHOUSE ACCESS
    // -----------------------------------------------------

    const warehouseIds = await getAccessibleWarehouseIds(access.user);

    const conditions = [];
    const values = [];

    if (Array.isArray(warehouseIds)) {
      if (warehouseIds.length === 0) {
        conditions.push("1 = 0");
      } else {
        conditions.push(
          `p.warehouse_id IN (${warehouseIds.map(() => "?").join(",")})`
        );

        values.push(...warehouseIds);
      }
    }

    // -----------------------------------------------------
    // DATE FILTERS
    // -----------------------------------------------------

    if (from) {
      conditions.push("p.purchase_date >= ?");
      values.push(from);
    }

    if (to) {
      conditions.push(
        "p.purchase_date < DATE_ADD(?, INTERVAL 1 DAY)"
      );

      values.push(to);
    }

    // -----------------------------------------------------
    // PURCHASE STATUS FILTER
    // -----------------------------------------------------

    if (status !== "ALL") {
      conditions.push("p.status = ?");
      values.push(status);
    }

    // -----------------------------------------------------
    // PAYMENT STATUS FILTER
    // -----------------------------------------------------

    if (paymentStatus !== "ALL") {
      conditions.push("p.payment_status = ?");
      values.push(paymentStatus);
    }

    // -----------------------------------------------------
    // SEARCH FILTER
    // -----------------------------------------------------

    if (search) {
      const term = `%${search}%`;

      conditions.push(`
        (
          p.invoice_number LIKE ?
          OR p.supplier_invoice_number LIKE ?
          OR v.company_name LIKE ?
          OR v.vendor_code LIKE ?
          OR v.phone LIKE ?
          OR v.email LIKE ?
          OR EXISTS (
            SELECT 1
            FROM inventory_purchase_items spi
            INNER JOIN inventory_products sip
              ON sip.id = spi.product_id
            WHERE spi.purchase_id = p.id
              AND (
                sip.sku LIKE ?
                OR sip.name LIKE ?
                OR sip.barcode LIKE ?
              )
          )
        )
      `);

      values.push(
        term,
        term,
        term,
        term,
        term,
        term,
        term,
        term,
        term
      );
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // -----------------------------------------------------
    // TOTAL RECORD COUNT
    // -----------------------------------------------------

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total
        FROM inventory_purchases p
        INNER JOIN inventory_vendors v
          ON v.id = p.vendor_id
        ${where}
      `,
      values
    );

    const total = Number(countResult.rows[0]?.total || 0);

    const offset = (page - 1) * limit;

    // -----------------------------------------------------
    // FETCH PURCHASE INVOICES
    // -----------------------------------------------------

    const result = await pool.query(
      `
        SELECT
          p.id,
          p.invoice_number,
          p.supplier_invoice_number,
          p.purchase_date,
          p.due_date,
          p.warehouse_id,
          p.subtotal,
          p.discount_total,
          p.tax_total,
          p.grand_total,
          p.amount_paid,
          p.balance_due,
          p.currency,
          p.status,
          p.payment_status,

          v.company_name AS vendor_name,
          v.vendor_code,
          v.phone AS vendor_phone,
          v.email AS vendor_email,

          w.name AS warehouse_name,

          COALESCE(item_summary.item_count, 0) AS item_count,
          COALESCE(item_summary.total_quantity, 0) AS total_quantity

        FROM inventory_purchases p

        INNER JOIN inventory_vendors v
          ON v.id = p.vendor_id

        INNER JOIN warehouses w
          ON w.id = p.warehouse_id

        LEFT JOIN (
          SELECT
            purchase_id,
            COUNT(*) AS item_count,
            SUM(quantity) AS total_quantity
          FROM inventory_purchase_items
          GROUP BY purchase_id
        ) item_summary
          ON item_summary.purchase_id = p.id

        ${where}

        ORDER BY p.purchase_date DESC, p.id DESC

        LIMIT ${limit} OFFSET ${offset}
      `,
      values
    );

    return NextResponse.json({
      success: true,
      invoices: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("PURCHASE INVOICE REPORT:", error);

    return fail("Unable to load purchase invoice report.", 500);
  }
}
