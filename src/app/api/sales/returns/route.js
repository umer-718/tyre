
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import {
  getAccessibleWarehouseIds,
  requireWarehouseAccess,
} from "@/lib/warehouse-access";

/* =========================================================
   HELPERS
========================================================= */

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function validId(value) {
  const number = Number(value);

  return (
    Number.isSafeInteger(number) &&
    number > 0
  );
}

function validQuantity(value) {
  const number = Number(value);

  return (
    Number.isFinite(number) &&
    number > 0 &&
    Math.abs(number * 1000 - Math.round(number * 1000)) < 1
  );
}

function validUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || "")
  );
}

function money(value) {
  return Math.round(
    (Number(value || 0) + Number.EPSILON) * 100
  ) / 100;
}

function placeholders(values) {
  return values.map(() => "?").join(", ");
}

/* =========================================================
   GET
=========================================================

GET /api/sales/returns
    Return history

GET /api/sales/returns?invoiceId=123
    Completed invoice items and returnable quantities

All authenticated users can VIEW these records.
Warehouse restrictions do not hide historical records.

========================================================= */

export async function GET(request) {
  try {
    // Authentication only. No inventory.view permission required.
    const user = await getCurrentUser();

    if (!user) {
      return errorResponse("Authentication required.", 401);
    }

    const { searchParams } = new URL(request.url);

    const invoiceId = searchParams.get("invoiceId");

    /* =====================================================
       COMPLETED INVOICE DETAILS FOR RETURN
    ===================================================== */

    if (invoiceId !== null) {
      if (!validId(invoiceId)) {
        return errorResponse("Invalid invoice ID.");
      }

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
            s.status

          FROM inventory_sales s

          WHERE s.id = ?
            AND s.status = 'COMPLETED'

          LIMIT 1
        `,
        [Number(invoiceId)]
      );

      const invoice = invoiceResult.rows[0];

      if (!invoice) {
        return errorResponse(
          "Completed invoice not found.",
          404
        );
      }

      // Return all invoice items, regardless of warehouse assignment.
      const itemsResult = await pool.query(
        `
          SELECT
            si.id AS sale_item_id,
            si.sale_id,
            si.product_id,

            p.name AS product_name,
            p.sku,

            si.warehouse_id,
            w.name AS warehouse_name,

            si.bin_id,
            b.code AS bin_code,
            b.rack_id,
            r.code AS rack_code,

            si.quantity AS sold_quantity,
            si.unit_price,
            si.discount_amount,
            si.line_total,

            COALESCE(
              (
                SELECT SUM(sri.quantity)
                FROM sales_return_items sri
                INNER JOIN sales_returns sr
                  ON sr.id = sri.return_id
                WHERE sri.sale_item_id = si.id
                  AND sr.status = 'COMPLETED'
              ),
              0
            ) AS returned_quantity,

            GREATEST(
              si.quantity - COALESCE(
                (
                  SELECT SUM(sri.quantity)
                  FROM sales_return_items sri
                  INNER JOIN sales_returns sr
                    ON sr.id = sri.return_id
                  WHERE sri.sale_item_id = si.id
                    AND sr.status = 'COMPLETED'
                ),
                0
              ),
              0
            ) AS returnable_quantity

          FROM inventory_sale_items si

          INNER JOIN inventory_products p
            ON p.id = si.product_id

          LEFT JOIN warehouses w
            ON w.id = si.warehouse_id

          LEFT JOIN warehouse_bins b
            ON b.id = si.bin_id

          LEFT JOIN warehouse_racks r
            ON r.id = b.rack_id

          WHERE si.sale_id = ?

          ORDER BY p.name ASC, si.id ASC
        `,
        [Number(invoiceId)]
      );

      return NextResponse.json({
        success: true,
        invoice,
        items: itemsResult.rows || [],
      });
    }

    /* =====================================================
       SALES RETURN HISTORY
    ===================================================== */

    const search = String(
      searchParams.get("search") || ""
    ).trim();

    const pageValue = Number(
      searchParams.get("page") || 1
    );

    const limitValue = Number(
      searchParams.get("limit") || 20
    );

    const page =
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? pageValue
        : 1;

    const limit =
      Number.isSafeInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 20;

    const offset = (page - 1) * limit;

    // No warehouse restriction for viewing return history.
    const conditions = [
      "sr.status = 'COMPLETED'",
    ];

    const values = [];

    if (search) {
      conditions.push(`
        (
          sr.return_number LIKE ?
          OR s.invoice_number LIKE ?
          OR s.customer_name LIKE ?
        )
      `);

      const term = `%${search}%`;

      values.push(term, term, term);
    }

    const whereSQL = `WHERE ${conditions.join(" AND ")}`;

    /* =====================================================
       TOTAL COUNT
    ===================================================== */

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

    /* =====================================================
       SUMMARY
    ===================================================== */

    const summaryResult = await pool.query(
      `
        SELECT
          COUNT(*) AS total_returns,
          COALESCE(SUM(sr.refund_total), 0) AS total_return_value

        FROM sales_returns sr

        INNER JOIN inventory_sales s
          ON s.id = sr.sale_id

        ${whereSQL}
      `,
      values
    );

    /* =====================================================
       RETURN HISTORY
    ===================================================== */

    const historyResult = await pool.query(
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

          s.invoice_number,
          s.customer_name,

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

    const total = Number(
      countResult.rows[0]?.total || 0
    );

    return NextResponse.json({
      success: true,

      returns: historyResult.rows || [],

      summary: {
        total_returns: Number(
          summaryResult.rows[0]?.total_returns || 0
        ),

        total_return_value: Number(
          summaryResult.rows[0]?.total_return_value || 0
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
    console.error("Sales returns GET error:", error);

    return errorResponse(
      "Unable to load sales returns.",
      500
    );
  }
}

/* =========================================================
   POST
=========================================================

Create sales return and restore inventory.

This operation remains permission-controlled and
warehouse-access-controlled.

========================================================= */

export async function POST(request) {
  let client;
  let requestKey = "";

  try {
    const access = await requirePermission(
      "inventory",
      "create"
    );

    if (access.response) {
      return access.response;
    }

    const body = await request.json();

    const invoiceId = Number(body.invoiceId);

    requestKey = String(body.requestKey || "");

    const reason = String(body.reason || "").trim();
    const notes = String(body.notes || "").trim();

    const refundMethod = String(
      body.refundMethod || "NONE"
    ).trim().toUpperCase();

    const allowedRefundMethods = [
      "NONE",
      "CASH",
      "BANK",
      "CREDIT_NOTE",
      "ACCOUNT_CREDIT",
    ];

    if (!validId(invoiceId)) {
      return errorResponse("Select a valid invoice.");
    }

    if (!validUuid(requestKey)) {
      return errorResponse("Invalid request key.");
    }

    if (!reason || reason.length > 2000) {
      return errorResponse(
        "Return reason is required and must not exceed 2000 characters."
      );
    }

    if (notes.length > 5000) {
      return errorResponse(
        "Notes cannot exceed 5000 characters."
      );
    }

    if (!allowedRefundMethods.includes(refundMethod)) {
      return errorResponse("Invalid refund method.");
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      body.items.length > 100
    ) {
      return errorResponse(
        "Select at least one product to return."
      );
    }

    const submittedItems = body.items.map((item) => ({
      saleItemId: Number(item.saleItemId),
      quantity: Number(item.quantity),
      warehouseId: Number(item.warehouseId),
      binId: Number(item.binId),
    }));

    const submittedIds = submittedItems.map(
      (item) => item.saleItemId
    );

    if (
      submittedItems.some(
        (item) =>
          !validId(item.saleItemId) ||
          !validQuantity(item.quantity) ||
          !validId(item.warehouseId) ||
          !validId(item.binId)
      )
    ) {
      return errorResponse(
        "One or more return item details are invalid."
      );
    }

    if (new Set(submittedIds).size !== submittedIds.length) {
      return errorResponse(
        "Duplicate invoice products were submitted."
      );
    }

    // Warehouse access is still required for stock-changing operations.
    const accessible = await getAccessibleWarehouseIds(
      access.user
    );

    if (
      Array.isArray(accessible) &&
      accessible.length === 0
    ) {
      return errorResponse(
        "You do not have warehouse access.",
        403
      );
    }

    client = await pool.connect();

    await client.query("BEGIN");

    /* =====================================================
       LOCK ORIGINAL INVOICE
    ===================================================== */

    const invoiceResult = await client.query(
      `
        SELECT
          id,
          invoice_number,
          customer_id,
          customer_name,
          status

        FROM inventory_sales

        WHERE id = ?

        FOR UPDATE
      `,
      [invoiceId]
    );

    const invoice = invoiceResult.rows[0];

    if (!invoice) {
      await client.query("ROLLBACK");

      return errorResponse(
        "Original invoice was not found.",
        404
      );
    }

    if (invoice.status !== "COMPLETED") {
      await client.query("ROLLBACK");

      return errorResponse(
        "Only completed invoices can be returned."
      );
    }

    /* =====================================================
       LOCK ORIGINAL INVOICE ITEMS
    ===================================================== */

    const saleItemsResult = await client.query(
      `
        SELECT
          id,
          sale_id,
          product_id,
          warehouse_id,
          quantity,
          unit_price,
          discount_amount,
          line_total

        FROM inventory_sale_items

        WHERE sale_id = ?
          AND id IN (${placeholders(submittedIds)})

        FOR UPDATE
      `,
      [invoiceId, ...submittedIds]
    );

    const saleItems = saleItemsResult.rows || [];

    if (saleItems.length !== submittedIds.length) {
      await client.query("ROLLBACK");

      return errorResponse(
        "One or more selected products do not belong to this invoice."
      );
    }

    const saleItemMap = new Map(
      saleItems.map((item) => [
        Number(item.id),
        item,
      ])
    );

    /* =====================================================
       PREVIOUSLY RETURNED QUANTITIES AND VALUES
    ===================================================== */

    const previousResult = await client.query(
      `
        SELECT
          sri.sale_item_id,

          COALESCE(SUM(sri.quantity), 0)
            AS returned_quantity,

          COALESCE(SUM(sri.line_total), 0)
            AS returned_line_total,

          COALESCE(SUM(sri.discount_amount), 0)
            AS returned_discount_amount

        FROM sales_return_items sri

        INNER JOIN sales_returns sr
          ON sr.id = sri.return_id

        WHERE sr.status = 'COMPLETED'
          AND sri.sale_item_id IN (
            ${placeholders(submittedIds)}
          )

        GROUP BY sri.sale_item_id
      `,
      submittedIds
    );

    const previousMap = new Map(
      (previousResult.rows || []).map((row) => [
        Number(row.sale_item_id),
        row,
      ])
    );

    /* =====================================================
       VALIDATE RETURN QUANTITIES AND DESTINATIONS
    ===================================================== */

    const preparedItems = [];

    const destinationWarehouseIds = [
      ...new Set(
        submittedItems.map((item) => item.warehouseId)
      ),
    ];

    for (const warehouseId of destinationWarehouseIds) {
      const warehouseAccess = await requireWarehouseAccess(
        access.user,
        warehouseId
      );

      if (warehouseAccess?.response) {
        await client.query("ROLLBACK");
        return warehouseAccess.response;
      }
    }

    for (const submitted of submittedItems) {
      const saleItem = saleItemMap.get(
        submitted.saleItemId
      );

      if (!saleItem) {
        await client.query("ROLLBACK");

        return errorResponse(
          "An invoice item could not be found."
        );
      }

      if (
        Array.isArray(accessible) &&
        !accessible.some(
          (id) => Number(id) === Number(saleItem.warehouse_id)
        )
      ) {
        await client.query("ROLLBACK");

        return errorResponse(
          "You cannot return an item from an inaccessible warehouse.",
          403
        );
      }

      const previous = previousMap.get(
        submitted.saleItemId
      ) || {};

      const soldQuantity = Number(saleItem.quantity);

      const previouslyReturned = Number(
        previous.returned_quantity || 0
      );

      const remainingQuantity = Math.max(
        0,
        soldQuantity - previouslyReturned
      );

      if (
        submitted.quantity >
        remainingQuantity + 1
      ) {
        await client.query("ROLLBACK");

        return errorResponse(
          `Return quantity exceeds the remaining quantity for sale item ${submitted.saleItemId}. Available: ${remainingQuantity}.`
        );
      }

      /* =================================================
         DESTINATION BIN VALIDATION
      ================================================= */

      const binResult = await client.query(
        `
          SELECT
            b.id,
            b.rack_id,
            r.warehouse_id

          FROM warehouse_bins b

          INNER JOIN warehouse_racks r
            ON r.id = b.rack_id

          INNER JOIN warehouses w
            ON w.id = r.warehouse_id

          WHERE b.id = ?
            AND r.warehouse_id = ?

            AND b.is_active = TRUE
            AND r.is_active = TRUE
            AND w.is_active = TRUE

          FOR UPDATE
        `,
        [
          submitted.binId,
          submitted.warehouseId,
        ]
      );

      if (!binResult.rows.length) {
        await client.query("ROLLBACK");

        return errorResponse(
          "A selected bin is invalid, inactive, or belongs to another warehouse."
        );
      }

      /* =================================================
         CALCULATE PROPORTIONAL RETURN VALUE
      ================================================= */

      const isFinalReturn =
        submitted.quantity >=
        remainingQuantity - 1;

      const previousLineTotal = Number(
        previous.returned_line_total || 0
      );

      const previousDiscount = Number(
        previous.returned_discount_amount || 0
      );

      const originalLineTotal = Number(
        saleItem.line_total || 0
      );

      const originalDiscount = Number(
        saleItem.discount_amount || 0
      );

      const returnLineTotal = isFinalReturn
        ? money(originalLineTotal - previousLineTotal)
        : money(
            originalLineTotal *
            submitted.quantity /
            soldQuantity
          );

      const returnDiscount = isFinalReturn
        ? money(originalDiscount - previousDiscount)
        : money(
            originalDiscount *
            submitted.quantity /
            soldQuantity
          );

      preparedItems.push({
        saleItemId: submitted.saleItemId,
        productId: Number(saleItem.product_id),

        warehouseId: submitted.warehouseId,
        binId: submitted.binId,

        quantity: submitted.quantity,

        unitPrice: money(saleItem.unit_price),
        discountAmount: Math.max(0, returnDiscount),
        lineTotal: Math.max(0, returnLineTotal),
      });
    }

    const refundTotal = money(
      preparedItems.reduce(
        (sum, item) => sum + item.lineTotal,
        0
      )
    );

    /* =====================================================
       CREATE RETURN HEADER
    ===================================================== */

    const returnNumber =
      `SR-${Date.now()}-${randomUUID()
        .slice(0, 8)
        .toUpperCase()}`;

    const returnInsert = await client.query(
      `
        INSERT INTO sales_returns (
          return_number,
          request_key,
          sale_id,
          customer_id,
          reason,
          notes,
          refund_method,
          refund_total,
          status,
          created_by
        )

        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?)
      `,
      [
        returnNumber,
        requestKey,
        invoiceId,
        invoice.customer_id || null,
        reason,
        notes || null,
        refundMethod,
        refundTotal,
        access.user.id,
      ]
    );

    const returnId = returnInsert.insertId;

    /* =====================================================
       RESTORE STOCK AND CREATE RETURN ITEMS
    ===================================================== */

    for (const item of preparedItems) {
      // Ensure warehouse stock row exists.
      await client.query(
        `
          INSERT IGNORE INTO inventory_stock (
            product_id,
            warehouse_id,
            quantity_on_hand,
            quantity_reserved
          )

          VALUES (?, ?, 0, 0)
        `,
        [
          item.productId,
          item.warehouseId,
        ]
      );

      // Lock stock row.
      const stockResult = await client.query(
        `
          SELECT
            id,
            quantity_on_hand,
            quantity_reserved

          FROM inventory_stock

          WHERE product_id = ?
            AND warehouse_id = ?

          FOR UPDATE
        `,
        [
          item.productId,
          item.warehouseId,
        ]
      );

      const stock = stockResult.rows[0];

      if (!stock) {
        throw new Error(
          "Unable to create or retrieve warehouse stock."
        );
      }

      const quantityBefore = Number(
        stock.quantity_on_hand
      );

      const quantityAfter =
        quantityBefore + item.quantity;

      await client.query(
        `
          UPDATE inventory_stock

          SET quantity_on_hand = ?,
              updated_at = CURRENT_TIMESTAMP

          WHERE id = ?
        `,
        [
          quantityAfter,
          stock.id,
        ]
      );

      // Restore stock in selected bin.
      await client.query(
        `
          INSERT INTO inventory_bin_stock (
            product_id,
            warehouse_id,
            bin_id,
            quantity
          )

          VALUES (?, ?, ?, ?)

          ON DUPLICATE KEY UPDATE
            quantity = quantity + VALUES(quantity),
            updated_at = CURRENT_TIMESTAMP
        `,
        [
          item.productId,
          item.warehouseId,
          item.binId,
          item.quantity,
        ]
      );

      // Save return item.
      await client.query(
        `
          INSERT INTO sales_return_items (
            return_id,
            sale_item_id,
            product_id,
            warehouse_id,
            bin_id,
            quantity,
            unit_price,
            discount_amount,
            line_total
          )

          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          returnId,
          item.saleItemId,
          item.productId,
          item.warehouseId,
          item.binId,
          item.quantity,
          item.unitPrice,
          item.discountAmount,
          item.lineTotal,
        ]
      );

      // Record stock movement.
      await client.query(
        `
          INSERT INTO inventory_stock_movements (
            product_id,
            warehouse_id,
            movement_type,
            quantity_change,
            quantity_before,
            quantity_after,
            reference,
            notes,
            created_by,
            request_key
          )

          VALUES (
            ?, ?,
            'RECEIVE',
            ?, ?, ?,
            ?, ?, ?, ?
          )
        `,
        [
          item.productId,
          item.warehouseId,
          item.quantity,
          quantityBefore,
          quantityAfter,
          returnNumber,
          `Sales return for invoice ${invoice.invoice_number}. Reason: ${reason}`,
          access.user.id,
          randomUUID(),
        ]
      );
    }

    /* =====================================================
       AUDIT LOG
    ===================================================== */

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )

        VALUES (
          ?,
          'SALES_RETURN_CREATED',
          'sales_return',
          ?,
          ?
        )
      `,
      [
        access.user.id,
        returnId,
        JSON.stringify({
          return_number: returnNumber,
          invoice_id: invoiceId,
          invoice_number: invoice.invoice_number,
          refund_total: refundTotal,
          refund_method: refundMethod,
          items: preparedItems,
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message: "Sales return created and stock restored successfully.",

        return: {
          id: returnId,
          return_number: returnNumber,
          invoice_number: invoice.invoice_number,
          refund_total: refundTotal,
          refund_method: refundMethod,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    // Handle a repeated submission with the same request key.
    if (error.code === "ER_DUP_ENTRY" && requestKey) {
      try {
        const existing = await pool.query(
          `
            SELECT
              id,
              return_number,
              refund_total,
              refund_method

            FROM sales_returns

            WHERE request_key = ?

            LIMIT 1
          `,
          [requestKey]
        );

        if (existing.rows.length) {
          return NextResponse.json({
            success: true,
            duplicate: true,
            message: "This return was already submitted.",
            return: existing.rows[0],
          });
        }
      } catch (lookupError) {
        console.error(
          "Sales return duplicate lookup error:",
          lookupError
        );
      }
    }

    console.error("Sales return POST error:", error);

    return errorResponse(
      error.code === "ER_DUP_ENTRY"
        ? "Duplicate return record."
        : "Unable to create sales return.",
      error.code === "ER_DUP_ENTRY" ? 409 : 500
    );
  } finally {
    client?.release();
  }
}
