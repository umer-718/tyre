
import { NextResponse } from "next/server";

import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function validDate(value) {
  if (!value) return false;

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
  );
}

export async function GET(request) {
  try {
    // --------------------------------------------------
    // SALES VIEW PERMISSION
    // --------------------------------------------------

    const permission = await requirePermission("sales", "view");

    if (permission.response) {
      return permission.response;
    }

    const { searchParams } = new URL(request.url);

    const returnId = searchParams.get("returnId");
    const search = String(searchParams.get("search") || "").trim();
    const from = String(searchParams.get("from") || "").trim();
    const to = String(searchParams.get("to") || "").trim();

    const status = String(searchParams.get("status") || "")
      .trim()
      .toUpperCase();

    const pageValue = Number(searchParams.get("page") || 1);
    const limitValue = Number(searchParams.get("limit") || 25);

    const page =
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? pageValue
        : 1;

    const limit =
      Number.isSafeInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 25;

    const offset = (page - 1) * limit;

    // --------------------------------------------------
    // VALIDATE DATES
    // --------------------------------------------------

    if (from && !validDate(from)) {
      return errorResponse("Invalid from date.");
    }

    if (to && !validDate(to)) {
      return errorResponse("Invalid to date.");
    }

    if (from && to && from > to) {
      return errorResponse(
        "From date cannot be after the to date."
      );
    }

    // --------------------------------------------------
    // REPORT FILTERS
    // --------------------------------------------------

    const conditions = ["1 = 1"];
    const values = [];

    if (from) {
      conditions.push("DATE(sr.return_date) >= ?");
      values.push(from);
    }

    if (to) {
      conditions.push("DATE(sr.return_date) <= ?");
      values.push(to);
    }

    if (status) {
      conditions.push("UPPER(sr.status) = ?");
      values.push(status);
    }

    // Search return, invoice, customer, product, SKU and barcode.
    if (search) {
      const term = `%${search}%`;

      conditions.push(`
        (
          sr.return_number LIKE ?
          OR s.invoice_number LIKE ?
          OR s.customer_name LIKE ?
          OR s.customer_phone LIKE ?
          OR sr.reason LIKE ?
          OR sr.refund_method LIKE ?

          OR EXISTS (
            SELECT 1
            FROM sales_return_items search_sri

            INNER JOIN inventory_products search_p
              ON search_p.id = search_sri.product_id

            WHERE search_sri.return_id = sr.id

              AND (
                search_p.name LIKE ?
                OR search_p.sku LIKE ?
                OR search_p.barcode LIKE ?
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

    const whereSQL = `WHERE ${conditions.join(" AND ")}`;

    // --------------------------------------------------
    // INDIVIDUAL RETURN DETAILS
    // --------------------------------------------------

    if (returnId !== null) {
      const id = Number(returnId);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return errorResponse("Invalid return ID.");
      }

      const headerResult = await pool.query(
        `
          SELECT
            sr.id,
            sr.return_number,
            sr.sale_id,
            sr.return_date,
            sr.reason,
            sr.notes,
            sr.refund_method,
            sr.refund_total,
            sr.status,
            sr.created_at,
            sr.created_by,

            s.invoice_number,
            s.sale_date,
            s.customer_id,
            s.customer_name,
            s.customer_phone,
            s.customer_email,
            s.currency,
            s.subtotal AS invoice_subtotal,
            s.discount_total AS invoice_discount,
            s.grand_total AS invoice_grand_total

          FROM sales_returns sr

          INNER JOIN inventory_sales s
            ON s.id = sr.sale_id

          WHERE sr.id = ?

          LIMIT 1
        `,
        [id]
      );

      const returnRecord = headerResult.rows[0];

      if (!returnRecord) {
        return errorResponse("Return record not found.", 404);
      }

      // --------------------------------------------------
      // RETURN ITEMS INCLUDING BARCODE
      // --------------------------------------------------

      const itemsResult = await pool.query(
        `
          SELECT
            sri.id,
            sri.sale_item_id,
            sri.product_id,

            p.name AS product_name,
            p.sku,
            p.barcode,

            sri.warehouse_id,
            w.name AS warehouse_name,

            sri.bin_id,
            b.code AS bin_code,
            r.code AS rack_code,

            sri.quantity,
            sri.unit_price,
            sri.discount_amount,
            sri.line_total

          FROM sales_return_items sri

          INNER JOIN inventory_products p
            ON p.id = sri.product_id

          LEFT JOIN warehouses w
            ON w.id = sri.warehouse_id

          LEFT JOIN warehouse_bins b
            ON b.id = sri.bin_id

          LEFT JOIN warehouse_racks r
            ON r.id = b.rack_id

          WHERE sri.return_id = ?

          ORDER BY sri.id ASC
        `,
        [id]
      );

      return NextResponse.json({
        success: true,
        return: returnRecord,
        items: itemsResult.rows || [],
      });
    }

    // --------------------------------------------------
    // TOTAL RETURN COUNT
    // --------------------------------------------------

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total

        FROM sales_returns sr

        INNER JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}
      `,
      values
    );

    // --------------------------------------------------
    // REPORT SUMMARY
    // --------------------------------------------------

    const summaryWhereSQL = whereSQL
      .replaceAll("sr.", "summary_sr.")
      .replaceAll("s.", "summary_s.");

    const summaryResult = await pool.query(
      `
        SELECT
          COUNT(*) AS total_returns,

          COALESCE(
            SUM(sr.refund_total),
            0
          ) AS total_return_value,

          COALESCE(
            (
              SELECT SUM(sri.quantity)

              FROM sales_return_items sri

              INNER JOIN sales_returns summary_sr
                ON summary_sr.id = sri.return_id

              INNER JOIN inventory_sales summary_s
                ON summary_s.id = summary_sr.sale_id

              ${summaryWhereSQL}
            ),
            0
          ) AS total_quantity

        FROM sales_returns sr

        INNER JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}
      `,
      [...values, ...values]
    );

    // --------------------------------------------------
    // RETURN HISTORY
    // --------------------------------------------------

    const historyResult = await pool.query(
      `
        SELECT
          sr.id,
          sr.return_number,
          sr.sale_id,
          sr.return_date,
          sr.reason,
          sr.refund_method,
          sr.refund_total,
          sr.status,
          sr.created_at,

          s.invoice_number,
          s.customer_name,
          s.customer_phone,
          s.currency,

          (
            SELECT COUNT(*)

            FROM sales_return_items sri

            WHERE sri.return_id = sr.id
          ) AS item_count,

          (
            SELECT COALESCE(SUM(sri.quantity), 0)

            FROM sales_return_items sri

            WHERE sri.return_id = sr.id
          ) AS total_quantity

        FROM sales_returns sr

        INNER JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}

        ORDER BY sr.return_date DESC, sr.id DESC

        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    // --------------------------------------------------
    // RESPONSE
    // --------------------------------------------------

    const total = Number(countResult.rows[0]?.total || 0);
    const summary = summaryResult.rows[0] || {};

    return NextResponse.json({
      success: true,

      returns: historyResult.rows || [],

      summary: {
        total_returns: Number(summary.total_returns || 0),

        total_return_value: Number(
          summary.total_return_value || 0
        ),

        total_quantity: Number(
          summary.total_quantity || 0
        ),
      },

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Sales returns report GET error:", error);

    return errorResponse(
      "Unable to load sales returns report.",
      500
    );
  }
}
