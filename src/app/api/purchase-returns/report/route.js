import { NextResponse } from "next/server";

import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

const errorResponse = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

const getRows = (result) => result?.rows || [];

const placeholders = (values) => values.map(() => "?").join(", ");

function validDate(value) {
  if (!value) return false;

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
  );
}

export async function GET(request) {
  try {
    // -------------------------------------------------------
    // PURCHASE VIEW PERMISSION
    // -------------------------------------------------------

    const access = await requirePermission("purchases", "view");

    if (access.response) return access.response;

    if (!access.user) {
      return errorResponse("Unauthorized.", 401);
    }

    const { searchParams } = new URL(request.url);

    const returnId = searchParams.get("returnId");
    const search = String(searchParams.get("search") || "").trim();
    const from = String(searchParams.get("from") || "").trim();
    const to = String(searchParams.get("to") || "").trim();

    const settlement = String(
      searchParams.get("settlement") || "ALL"
    )
      .trim()
      .toUpperCase();

    const pageValue = Number(searchParams.get("page") || 1);
    const limitValue = Number(searchParams.get("limit") || 20);

    const page =
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? pageValue
        : 1;

    const limit =
      Number.isSafeInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 20;

    const offset = (page - 1) * limit;

    // -------------------------------------------------------
    // VALIDATION
    // -------------------------------------------------------

    if (from && !validDate(from)) {
      return errorResponse("Invalid from date.");
    }

    if (to && !validDate(to)) {
      return errorResponse("Invalid to date.");
    }

    if (from && to && from > to) {
      return errorResponse("From date cannot be after the to date.");
    }

    const allowedSettlements = [
      "ALL",
      "SUPPLIER_CREDIT",
      "PAYABLE_ADJUSTMENT",
      "REFUND",
    ];

    if (!allowedSettlements.includes(settlement)) {
      return errorResponse("Invalid settlement filter.");
    }

    // -------------------------------------------------------
    // WAREHOUSE ACCESS
    // -------------------------------------------------------

    const accessible = await getAccessibleWarehouseIds(access.user);

    const conditions = ["1 = 1"];
    const values = [];

    if (Array.isArray(accessible)) {
      if (!accessible.length) {
        conditions.push("1 = 0");
      } else {
        conditions.push(
          `pr.warehouse_id IN (${placeholders(accessible)})`
        );

        values.push(...accessible);
      }
    }

    // -------------------------------------------------------
    // DATE FILTERS
    // -------------------------------------------------------

    if (from) {
      conditions.push("DATE(pr.return_date) >= ?");
      values.push(from);
    }

    if (to) {
      conditions.push("DATE(pr.return_date) <= ?");
      values.push(to);
    }

    // -------------------------------------------------------
    // SETTLEMENT FILTER
    // -------------------------------------------------------

    if (settlement !== "ALL") {
      conditions.push("UPPER(pr.settlement) = ?");
      values.push(settlement);
    }

    // -------------------------------------------------------
    // SEARCH
    // Supports:
    // Return number
    // Purchase invoice
    // Supplier invoice
    // Supplier name
    // Return reason
    // Settlement
    // Notes
    // Product name
    // SKU
    // Barcode
    // -------------------------------------------------------

    if (search) {
      const term = `%${search}%`;

      conditions.push(`
        (
          pr.return_number LIKE ?
          OR p.invoice_number LIKE ?
          OR p.supplier_invoice_number LIKE ?
          OR v.company_name LIKE ?
          OR pr.reason LIKE ?
          OR pr.settlement LIKE ?
          OR pr.notes LIKE ?

          OR EXISTS (
            SELECT 1
            FROM inventory_purchase_return_items search_ri

            INNER JOIN inventory_products search_product
              ON search_product.id = search_ri.product_id

            WHERE search_ri.return_id = pr.id

              AND (
                search_product.name LIKE ?
                OR search_product.sku LIKE ?
                OR search_product.barcode LIKE ?
              )
          )
        )
      `);

      values.push(
        term, // Return number
        term, // Purchase invoice
        term, // Supplier invoice
        term, // Supplier name
        term, // Reason
        term, // Settlement
        term, // Notes
        term, // Product name
        term, // SKU
        term  // Barcode
      );
    }

    const whereSQL = `WHERE ${conditions.join(" AND ")}`;

    // -------------------------------------------------------
    // INDIVIDUAL RETURN DETAILS
    // -------------------------------------------------------

    if (returnId !== null) {
      const id = Number(returnId);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return errorResponse("Invalid purchase return ID.");
      }

      const detailConditions = ["pr.id = ?"];
      const detailValues = [id];

      if (Array.isArray(accessible)) {
        if (!accessible.length) {
          detailConditions.push("1 = 0");
        } else {
          detailConditions.push(
            `pr.warehouse_id IN (${placeholders(accessible)})`
          );

          detailValues.push(...accessible);
        }
      }

      // Return header
      const headerResult = await pool.query(
        `
          SELECT
            pr.id,
            pr.return_number,
            pr.purchase_id,
            pr.vendor_id,
            pr.warehouse_id,
            pr.return_date,
            pr.reason,
            pr.settlement,
            pr.total_amount,
            pr.notes,
            pr.created_by,
            pr.created_at,

            p.invoice_number,
            p.supplier_invoice_number,
            p.purchase_date,
            p.currency,
            p.grand_total AS invoice_grand_total,

            v.company_name AS supplier_name,
            w.name AS warehouse_name

          FROM inventory_purchase_returns pr

          INNER JOIN inventory_purchases p
            ON p.id = pr.purchase_id

          INNER JOIN inventory_vendors v
            ON v.id = pr.vendor_id

          INNER JOIN warehouses w
            ON w.id = pr.warehouse_id

          WHERE ${detailConditions.join(" AND ")}

          LIMIT 1
        `,
        detailValues
      );

      const returnRecord = getRows(headerResult)[0];

      if (!returnRecord) {
        return errorResponse(
          "Purchase return not found or warehouse access denied.",
          404
        );
      }

      // Return items, including product barcode
      const itemsResult = await pool.query(
        `
          SELECT
            ri.id,
            ri.return_id,
            ri.purchase_item_id,
            ri.product_id,
            ri.warehouse_id,
            ri.bin_id,
            ri.quantity,
            ri.unit_cost,
            ri.line_total,

            product.name AS product_name,
            product.sku,
            product.barcode,

            w.name AS warehouse_name,

            b.code AS bin_code,
            r.code AS rack_code

          FROM inventory_purchase_return_items ri

          INNER JOIN inventory_products product
            ON product.id = ri.product_id

          LEFT JOIN warehouses w
            ON w.id = ri.warehouse_id

          LEFT JOIN warehouse_bins b
            ON b.id = ri.bin_id

          LEFT JOIN warehouse_racks r
            ON r.id = b.rack_id

          WHERE ri.return_id = ?

          ORDER BY ri.id ASC
        `,
        [id]
      );

      return NextResponse.json({
        success: true,
        return: returnRecord,
        items: getRows(itemsResult),
      });
    }

    // -------------------------------------------------------
    // REPORT COUNT
    // -------------------------------------------------------

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total

        FROM inventory_purchase_returns pr

        INNER JOIN inventory_purchases p
          ON p.id = pr.purchase_id

        INNER JOIN inventory_vendors v
          ON v.id = pr.vendor_id

        ${whereSQL}
      `,
      values
    );

    // -------------------------------------------------------
    // REPORT SUMMARY
    // -------------------------------------------------------

    const summaryResult = await pool.query(
      `
        SELECT
          COUNT(*) AS total_returns,
          COALESCE(SUM(pr.total_amount), 0) AS total_return_value

        FROM inventory_purchase_returns pr

        INNER JOIN inventory_purchases p
          ON p.id = pr.purchase_id

        INNER JOIN inventory_vendors v
          ON v.id = pr.vendor_id

        ${whereSQL}
      `,
      values
    );

    // Use the same filters for the returned-item quantity.
    const quantityWhereSQL = whereSQL
      .replaceAll("pr.", "summary_pr.")
      .replaceAll("p.", "summary_p.")
      .replaceAll("v.", "summary_v.");

    const quantityResult = await pool.query(
      `
        SELECT
          COALESCE(SUM(ri.quantity), 0) AS total_quantity

        FROM inventory_purchase_return_items ri

        INNER JOIN inventory_purchase_returns summary_pr
          ON summary_pr.id = ri.return_id

        INNER JOIN inventory_purchases summary_p
          ON summary_p.id = summary_pr.purchase_id

        INNER JOIN inventory_vendors summary_v
          ON summary_v.id = summary_pr.vendor_id

        ${quantityWhereSQL}
      `,
      values
    );

    // -------------------------------------------------------
    // PAGINATED RETURN HISTORY
    // -------------------------------------------------------

    const historyResult = await pool.query(
      `
        SELECT
          pr.id,
          pr.return_number,
          pr.purchase_id,
          pr.return_date,
          pr.reason,
          pr.settlement,
          pr.total_amount,
          pr.notes,
          pr.created_at,

          p.invoice_number,
          p.supplier_invoice_number,
          p.currency,

          v.company_name AS supplier_name,

          w.name AS warehouse_name,

          (
            SELECT COUNT(*)
            FROM inventory_purchase_return_items ri
            WHERE ri.return_id = pr.id
          ) AS item_count,

          (
            SELECT COALESCE(SUM(ri.quantity), 0)
            FROM inventory_purchase_return_items ri
            WHERE ri.return_id = pr.id
          ) AS total_quantity

        FROM inventory_purchase_returns pr

        INNER JOIN inventory_purchases p
          ON p.id = pr.purchase_id

        INNER JOIN inventory_vendors v
          ON v.id = pr.vendor_id

        INNER JOIN warehouses w
          ON w.id = pr.warehouse_id

        ${whereSQL}

        ORDER BY pr.return_date DESC, pr.id DESC

        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    // -------------------------------------------------------
    // RESPONSE
    // -------------------------------------------------------

    const total = Number(getRows(countResult)[0]?.total || 0);

    const summary = getRows(summaryResult)[0] || {};

    const quantitySummary = getRows(quantityResult)[0] || {};

    return NextResponse.json({
      success: true,

      returns: getRows(historyResult),

      summary: {
        total_returns: Number(summary.total_returns || 0),
        total_return_value: Number(summary.total_return_value || 0),
        total_quantity: Number(quantitySummary.total_quantity || 0),
      },

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("PURCHASE RETURNS REPORT ERROR:", error);

    return errorResponse(
      "Unable to load purchase returns report.",
      500
    );
  }
}