
import { NextResponse } from "next/server";

import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/* =========================================================
   HELPERS
========================================================= */

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function validDate(value) {
  if (!value) return true;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function validPage(value) {
  return (
    Number.isSafeInteger(value) &&
    value > 0
  );
}

/* =========================================================
   GET SALES INVOICE REPORT
=========================================================

GET /api/sales/invoices/report

Query parameters:
- search
- from
- to
- status
- page
- limit

All authenticated users can view all invoices.
Warehouse assignment does not restrict historical visibility.

Search supports:
- Invoice number
- Customer name
- Customer phone
- Customer email
- Product name
- Product SKU
- Product barcode

========================================================= */

export async function GET(request) {
  try {
    /* =====================================================
       AUTHENTICATION

       All authenticated roles can view invoices.
       No inventory.view permission is required here.
    ===================================================== */

    const user = await getCurrentUser();

    if (!user) {
      return errorResponse(
        "Authentication required.",
        401
      );
    }

    /* =====================================================
       QUERY PARAMETERS
    ===================================================== */

    const { searchParams } = new URL(request.url);

    const search = String(
      searchParams.get("search") || ""
    ).trim();

    const from = String(
      searchParams.get("from") || ""
    ).trim();

    const to = String(
      searchParams.get("to") || ""
    ).trim();

    const status = String(
      searchParams.get("status") || ""
    ).trim().toUpperCase();

    const pageValue = Number(
      searchParams.get("page") || 1
    );

    const limitValue = Number(
      searchParams.get("limit") || 25
    );

    const page = validPage(pageValue)
      ? pageValue
      : 1;

    const limit =
      Number.isSafeInteger(limitValue) &&
      limitValue > 0
        ? Math.min(limitValue, 100)
        : 25;

    const offset = (page - 1) * limit;

    /* =====================================================
       VALIDATION
    ===================================================== */

    if (!validDate(from) || !validDate(to)) {
      return errorResponse(
        "Invalid date filter."
      );
    }

    if (from && to && from > to) {
      return errorResponse(
        "The start date cannot be after the end date."
      );
    }

    if (
      status &&
      !["COMPLETED", "VOIDED"].includes(status)
    ) {
      return errorResponse(
        "Invalid invoice status."
      );
    }

    /* =====================================================
       FILTER CONDITIONS

       No warehouse-access condition is applied.
    ===================================================== */

    const conditions = [];
    const values = [];

    if (from) {
      conditions.push(
        "DATE(s.sale_date) >= ?"
      );

      values.push(from);
    }

    if (to) {
      conditions.push(
        "DATE(s.sale_date) <= ?"
      );

      values.push(to);
    }

    if (status) {
      conditions.push(
        "s.status = ?"
      );

      values.push(status);
    }

    /* =====================================================
       SEARCH FILTER

       Barcode search added to product search.
    ===================================================== */

    if (search) {
      conditions.push(`
        (
          s.invoice_number LIKE ?
          OR s.customer_name LIKE ?
          OR s.customer_phone LIKE ?
          OR s.customer_email LIKE ?

          OR EXISTS (
            SELECT 1

            FROM inventory_sale_items search_si

            INNER JOIN inventory_products search_p
              ON search_p.id = search_si.product_id

            WHERE search_si.sale_id = s.id

              AND (
                search_p.name LIKE ?
                OR search_p.sku LIKE ?
                OR search_p.barcode LIKE ?
              )
          )
        )
      `);

      const term = `%${search}%`;

      values.push(
        term,
        term,
        term,
        term,
        term,
        term,
        term
      );
    }

    const whereSQL = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    /* =====================================================
       TOTAL RECORD COUNT
    ===================================================== */

    const countResult = await pool.query(
      `
        SELECT
          COUNT(*) AS total

        FROM inventory_sales s

        ${whereSQL}
      `,
      values
    );

    const totalRecords = Number(
      countResult.rows[0]?.total || 0
    );

    /* =====================================================
       INVOICE SUMMARY

       Tax is not included because the current invoice
       creation code does not store a tax field.
    ===================================================== */

    const summaryResult = await pool.query(
      `
        SELECT
          COUNT(*) AS total_invoices,

          COALESCE(
            SUM(s.subtotal),
            0
          ) AS total_subtotal,

          COALESCE(
            SUM(s.discount_total),
            0
          ) AS total_discount,

          COALESCE(
            SUM(s.grand_total),
            0
          ) AS total_sales,

          COALESCE(
            AVG(s.grand_total),
            0
          ) AS average_invoice

        FROM inventory_sales s

        ${whereSQL}
      `,
      values
    );

    /* =====================================================
       INVOICE LIST

       All invoice items and warehouse names are included.
    ===================================================== */

    const invoiceResult = await pool.query(
      `
        SELECT
          s.id,
          s.invoice_number,
          s.customer_id,
          s.customer_name,
          s.customer_phone,
          s.customer_email,
          s.sale_date,
          s.subtotal,
          s.discount_total,
          s.grand_total,
          s.currency,
          s.status,
          s.notes,

          COUNT(DISTINCT si.id) AS item_count,

          COALESCE(
            SUM(si.quantity),
            0
          ) AS total_quantity,

          GROUP_CONCAT(
            DISTINCT w.name
            ORDER BY w.name
            SEPARATOR ', '
          ) AS warehouse_names

        FROM inventory_sales s

        LEFT JOIN inventory_sale_items si
          ON si.sale_id = s.id

        LEFT JOIN warehouses w
          ON w.id = si.warehouse_id

        ${whereSQL}

        GROUP BY
          s.id,
          s.invoice_number,
          s.customer_id,
          s.customer_name,
          s.customer_phone,
          s.customer_email,
          s.sale_date,
          s.subtotal,
          s.discount_total,
          s.grand_total,
          s.currency,
          s.status,
          s.notes

        ORDER BY
          s.sale_date DESC,
          s.id DESC

        LIMIT ? OFFSET ?
      `,
      [
        ...values,
        limit,
        offset,
      ]
    );

    const invoices = invoiceResult.rows || [];

    /* =====================================================
       LINE ITEMS FOR DISPLAYED INVOICES

       Barcode is included in invoice item response.
       No warehouse filtering is applied.
    ===================================================== */

    let items = [];

    if (invoices.length > 0) {
      const invoiceIds = invoices.map(
        (invoice) => invoice.id
      );

      const invoicePlaceholders = invoiceIds
        .map(() => "?")
        .join(", ");

      const itemsResult = await pool.query(
        `
          SELECT
            si.id,
            si.sale_id,
            si.product_id,

            p.name AS product_name,
            p.sku,
            p.barcode,

            si.warehouse_id,
            w.name AS warehouse_name,

            si.bin_id,
            b.code AS bin_code,

            si.quantity,
            si.unit_price,
            si.discount_amount,
            si.line_total

          FROM inventory_sale_items si

          LEFT JOIN inventory_products p
            ON p.id = si.product_id

          LEFT JOIN warehouses w
            ON w.id = si.warehouse_id

          LEFT JOIN warehouse_bins b
            ON b.id = si.bin_id

          WHERE si.sale_id IN (
            ${invoicePlaceholders}
          )

          ORDER BY
            si.sale_id DESC,
            si.id ASC
        `,
        invoiceIds
      );

      items = itemsResult.rows || [];
    }

    /* =====================================================
       FORMAT SUMMARY
    ===================================================== */

    const summary = summaryResult.rows[0] || {};

    /* =====================================================
       RESPONSE
    ===================================================== */

    return NextResponse.json({
      success: true,

      invoices,

      items,

      summary: {
        total_invoices: Number(
          summary.total_invoices || 0
        ),

        total_subtotal: Number(
          summary.total_subtotal || 0
        ),

        total_discount: Number(
          summary.total_discount || 0
        ),

        total_sales: Number(
          summary.total_sales || 0
        ),

        average_invoice: Number(
          summary.average_invoice || 0
        ),
      },

      pagination: {
        page,
        limit,
        totalRecords,
        totalPages: Math.ceil(
          totalRecords / limit
        ),
      },
    });
  } catch (error) {
    console.error(
      "Sales invoices report GET error:",
      error
    );

    return errorResponse(
      "Unable to load sales invoices report.",
      500
    );
  }
}
