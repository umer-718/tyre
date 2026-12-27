
import { NextResponse } from "next/server";

import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

/* =========================================================
   RESPONSE HELPERS
========================================================= */

function errorResponse(message, status = 400) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status }
  );
}

/**
 * Supports both:
 * 1. Your database wrapper: { rows: [...] }
 * 2. mysql2/promise: [rows, fields]
 * 3. A direct array of rows.
 */
function getRows(result) {
  if (Array.isArray(result?.rows)) {
    return result.rows;
  }

  if (
    Array.isArray(result) &&
    Array.isArray(result[0])
  ) {
    return result[0];
  }

  if (Array.isArray(result)) {
    return result;
  }

  return [];
}

function getFirstRow(result) {
  return getRows(result)[0] || null;
}


function validDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toNumber(value) {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number : 0;
}

/* =========================================================
   REPORT FILTER BUILDER

   Keeps aliases and parameter ordering consistent between
   the count, summary and history queries.
========================================================= */

function buildReportFilters({
  search,
  from,
  to,
  status,
  returnAlias = "sr",
  saleAlias = "s",
}) {
  const conditions = ["1 = 1"];
  const values = [];

  if (from) {
    conditions.push(
      `DATE(${returnAlias}.return_date) >= ?`
    );

    values.push(from);
  }

  if (to) {
    conditions.push(
      `DATE(${returnAlias}.return_date) <= ?`
    );

    values.push(to);
  }

  if (status) {
    conditions.push(
      `UPPER(${returnAlias}.status) = ?`
    );

    values.push(status);
  }

  if (search) {
    const term = `%${search}%`;

    conditions.push(`
      (
        ${returnAlias}.return_number LIKE ?
        OR ${saleAlias}.invoice_number LIKE ?
        OR ${saleAlias}.customer_name LIKE ?
        OR ${saleAlias}.customer_phone LIKE ?
        OR ${returnAlias}.reason LIKE ?
        OR ${returnAlias}.refund_method LIKE ?

        OR EXISTS (
          SELECT 1
          FROM sales_return_items search_sri

          LEFT JOIN inventory_products search_p
            ON search_p.id = search_sri.product_id

          WHERE search_sri.return_id = ${returnAlias}.id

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

  return {
    whereSQL: `WHERE ${conditions.join(" AND ")}`,
    values,
  };
}

/* =========================================================
   GET SALES RETURNS REPORT
========================================================= */

export async function GET(request) {
  try {
    /* -----------------------------------------------------
       SALES VIEW PERMISSION
    ----------------------------------------------------- */

    const permission = await requirePermission(
      "sales",
      "view"
    );

    if (permission.response) {
      return permission.response;
    }

    /* -----------------------------------------------------
       REQUEST PARAMETERS
    ----------------------------------------------------- */

    const { searchParams } = new URL(request.url);

    const returnId = searchParams.get("returnId");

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
    )
      .trim()
      .toUpperCase();

    const requestedPage = Number(
      searchParams.get("page") || 1
    );

    const requestedLimit = Number(
      searchParams.get("limit") || 25
    );

    const page =
      Number.isSafeInteger(requestedPage) &&
      requestedPage > 0
        ? requestedPage
        : 1;

    const limit =
      Number.isSafeInteger(requestedLimit) &&
      requestedLimit > 0
        ? Math.min(requestedLimit, 100)
        : 25;

    const offset = (page - 1) * limit;

    /* -----------------------------------------------------
       VALIDATE DATE RANGE
    ----------------------------------------------------- */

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

    /* =====================================================
       INDIVIDUAL RETURN DETAILS

       Called by:
       /api/sales/returns/report?returnId=123

       Returns:
       {
         success: true,
         return: {...},
         items: [...]
       }
    ===================================================== */

    if (returnId !== null) {
      const id = Number(returnId);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0
      ) {
        return errorResponse("Invalid return ID.");
      }

      /* ---------------------------------------------------
         RETURN HEADER + ORIGINAL INVOICE + CUSTOMER
      --------------------------------------------------- */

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

            COALESCE(s.currency, 'USD') AS currency,

            s.subtotal AS invoice_subtotal,
            s.discount_total AS invoice_discount,
            s.grand_total AS invoice_grand_total

          FROM sales_returns sr

          LEFT JOIN inventory_sales s
            ON s.id = sr.sale_id

          WHERE sr.id = ?

          LIMIT 1
        `,
        [id]
      );

      const returnRecord = getFirstRow(headerResult);

      if (!returnRecord) {
        return errorResponse(
          "Return record not found.",
          404
        );
      }

      /* ---------------------------------------------------
         RETURNED PRODUCT LINES

         LEFT JOIN ensures a return item is not omitted
         just because its product or location record is
         unavailable.
      --------------------------------------------------- */

      const itemsResult = await pool.query(
        `
          SELECT
            sri.id,
            sri.return_id,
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

          LEFT JOIN inventory_products p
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

      const items = getRows(itemsResult).map((item) => ({
        ...item,

        product_name:
          item.product_name || "Product unavailable",

        sku: item.sku || "",
        barcode: item.barcode || "",

        quantity: toNumber(item.quantity),
        unit_price: toNumber(item.unit_price),
        discount_amount: toNumber(
          item.discount_amount
        ),
        line_total: toNumber(item.line_total),
      }));

      /* ---------------------------------------------------
         RETURN DETAIL RESPONSE
      --------------------------------------------------- */

      return NextResponse.json({
        success: true,

        return: {
          ...returnRecord,

          refund_total: toNumber(
            returnRecord.refund_total
          ),

          currency: returnRecord.currency || "USD",
        },

        items,
      });
    }

    /* =====================================================
       RETURNS REPORT
    ===================================================== */

    const filters = buildReportFilters({
      search,
      from,
      to,
      status,
    });

    const { whereSQL, values } = filters;

    /* -----------------------------------------------------
       TOTAL RECORD COUNT
    ----------------------------------------------------- */

    const countResult = await pool.query(
      `
        SELECT
          COUNT(*) AS total

        FROM sales_returns sr

        LEFT JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}
      `,
      values
    );

    const total = toNumber(
      getFirstRow(countResult)?.total
    );

    /* -----------------------------------------------------
       REPORT SUMMARY

       The quantity query uses its own aliases and
       matching filter parameters.
    ----------------------------------------------------- */

    const quantityFilters = buildReportFilters({
      search,
      from,
      to,
      status,
      returnAlias: "quantity_sr",
      saleAlias: "quantity_s",
    });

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

              INNER JOIN sales_returns quantity_sr
                ON quantity_sr.id = sri.return_id

              LEFT JOIN inventory_sales quantity_s
                ON quantity_s.id = quantity_sr.sale_id

              ${quantityFilters.whereSQL}
            ),
            0
          ) AS total_quantity

        FROM sales_returns sr

        LEFT JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}
      `,
      [
        ...values,
        ...quantityFilters.values,
      ]
    );

    const summary = getFirstRow(summaryResult) || {};

    /* -----------------------------------------------------
       RETURN HISTORY

       Includes the summary fields required by the report.
    ----------------------------------------------------- */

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

          COALESCE(s.currency, 'USD') AS currency,

          (
            SELECT COUNT(*)

            FROM sales_return_items sri

            WHERE sri.return_id = sr.id
          ) AS item_count,

          (
            SELECT COALESCE(
              SUM(sri.quantity),
              0
            )

            FROM sales_return_items sri

            WHERE sri.return_id = sr.id
          ) AS total_quantity

        FROM sales_returns sr

        LEFT JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}

        ORDER BY
          sr.return_date DESC,
          sr.id DESC

        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    const returns = getRows(historyResult).map(
      (record) => ({
        ...record,

        refund_total: toNumber(
          record.refund_total
        ),

        item_count: toNumber(
          record.item_count
        ),

        total_quantity: toNumber(
          record.total_quantity
        ),

        currency: record.currency || "USD",
      })
    );

    /* -----------------------------------------------------
       FINAL RESPONSE
    ----------------------------------------------------- */

    return NextResponse.json({
      success: true,

      returns,

      summary: {
        total_returns: toNumber(
          summary.total_returns
        ),

        total_return_value: toNumber(
          summary.total_return_value
        ),

        total_quantity: toNumber(
          summary.total_quantity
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
    console.error(
      "Sales returns report GET error:",
      error
    );

    return errorResponse(
      error.message ||
        "Unable to load sales returns report.",
      500
    );
  }
}
