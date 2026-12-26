
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

const jsonError = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

const clean = (value) => String(value ?? "").trim();

const validId = (value) =>
  /^\d+$/.test(String(value ?? "")) && Number(value) > 0;

const validQuantity = (value) => {
  const n = Number(value);

  return (
    Number.isFinite(n) &&
    n > 0 &&
    Math.abs(n * 1000 - Math.round(n * 1000)) < 0.000001
  );
};

const units = (value) => Math.round(Number(value || 0) * 1000);

const money = (value) =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

const REASONS = [
  "DAMAGED",
  "DEFECTIVE",
  "WRONG_ITEM",
  "QUALITY_ISSUE",
  "EXCESS_QUANTITY",
  "OTHER",
];

const SETTLEMENTS = [
  "SUPPLIER_CREDIT",
  "PAYABLE_ADJUSTMENT",
  "REFUND",
];

const getRows = (result) => result?.rows || [];

const getUserId = (user) => user?.id ?? user?.user_id ?? null;

function makeReturnNumber() {
  const date = new Date();

  const stamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");

  return `PR-${stamp}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

// =========================================================
// PURCHASE PERMISSION AUTHORIZATION
// Module: purchases
// =========================================================

async function authorize(action) {
  const auth = await requirePermission("purchases", action);

  if (auth?.response) {
    return {
      user: null,
      response: auth.response,
    };
  }

  if (!auth?.user) {
    return {
      user: null,
      response: jsonError("Unauthorized.", 401),
    };
  }

  return {
    user: auth.user,
    response: null,
  };
}

// =========================================================
// WAREHOUSE ACCESS
// =========================================================

async function warehouseAccess(user) {
  const ids = await getAccessibleWarehouseIds(user);

  if (ids === null || ids === undefined) return null;

  return Array.isArray(ids)
    ? ids.map(Number).filter(
        (id) => Number.isInteger(id) && id > 0
      )
    : [];
}

/*
|--------------------------------------------------------------------------
| GET: Search purchase invoices and load invoice details
|
| Permission: purchases.view
|
| Search supports:
| - Purchase invoice number
| - Supplier invoice number
| - Supplier name
| - Product name
| - Product SKU
| - Product barcode
|--------------------------------------------------------------------------
*/

export async function GET(request) {
  try {
    const { user, response } = await authorize("view");

    if (response) return response;

    const { searchParams } = new URL(request.url);

    const purchaseId = searchParams.get("purchaseId");
    const search = clean(searchParams.get("search"));

    const warehouseIds = await warehouseAccess(user);

    if (
      Array.isArray(warehouseIds) &&
      warehouseIds.length === 0
    ) {
      if (purchaseId) {
        return jsonError(
          "Purchase invoice not found or warehouse access denied.",
          404
        );
      }

      return NextResponse.json({
        success: true,
        invoices: [],
      });
    }

    const warehouseCondition =
      warehouseIds === null
        ? ""
        : ` AND p.warehouse_id IN (${warehouseIds
            .map(() => "?")
            .join(",")})`;

    const warehouseParams =
      warehouseIds === null ? [] : warehouseIds;

    // =====================================================
    // LOAD INDIVIDUAL PURCHASE INVOICE
    // =====================================================

    if (purchaseId) {
      if (!validId(purchaseId)) {
        return jsonError("Invalid purchase invoice ID.");
      }

      const invoiceResult = await pool.query(
        `SELECT
            p.id,
            p.invoice_number,
            p.supplier_invoice_number,
            p.vendor_id,
            v.company_name AS supplier_name,
            v.company_name AS vendor_name,
            p.warehouse_id,
            w.name AS warehouse_name,
            p.purchase_date,
            p.due_date,
            p.grand_total,
            p.amount_paid,
            p.balance_due,
            p.currency,
            p.status,
            p.payment_status
         FROM inventory_purchases p
         INNER JOIN inventory_vendors v
           ON v.id = p.vendor_id
         INNER JOIN warehouses w
           ON w.id = p.warehouse_id
         WHERE p.id = ?
           AND p.status = 'CONFIRMED'
           ${warehouseCondition}
         LIMIT 1`,
        [Number(purchaseId), ...warehouseParams]
      );

      const invoice = getRows(invoiceResult)[0];

      if (!invoice) {
        return jsonError(
          "Confirmed purchase invoice not found or warehouse access denied.",
          404
        );
      }

      // -----------------------------------------------
      // LOAD ORIGINAL PURCHASE ITEMS
      // Include barcode for identification.
      // -----------------------------------------------

      const itemsResult = await pool.query(
        `SELECT
            pi.id,
            pi.product_id,
            pi.warehouse_id,
            pi.bin_id,
            pi.quantity,
            pi.unit_cost,
            pr.name AS product_name,
            pr.sku,
            pr.barcode,
            COALESCE((
              SELECT SUM(ri.quantity)
              FROM inventory_purchase_return_items ri
              INNER JOIN inventory_purchase_returns r
                ON r.id = ri.return_id
              WHERE ri.purchase_item_id = pi.id
            ), 0) AS returned_quantity
         FROM inventory_purchase_items pi
         INNER JOIN inventory_products pr
           ON pr.id = pi.product_id
         WHERE pi.purchase_id = ?
         ORDER BY pi.id ASC`,
        [Number(purchaseId)]
      );

      const items = getRows(itemsResult).map((item) => {
        const purchased = Number(item.quantity || 0);
        const returned = Number(item.returned_quantity || 0);

        return {
          ...item,
          quantity: purchased,
          returned_quantity: returned,
          returnable_quantity: Math.max(
            0,
            purchased - returned
          ),
        };
      });

      return NextResponse.json({
        success: true,
        invoice,
        items,
      });
    }

    // =====================================================
    // SEARCH PURCHASE INVOICES
    // =====================================================

    const searchCondition = search
      ? ` AND (
            p.invoice_number LIKE ?
            OR p.supplier_invoice_number LIKE ?
            OR v.company_name LIKE ?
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
          )`
      : "";

    const searchTerm = `%${search}%`;

    const searchParamsValues = search
      ? [
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm,
        ]
      : [];

    const result = await pool.query(
      `SELECT
          p.id,
          p.invoice_number,
          p.supplier_invoice_number,
          p.vendor_id,
          v.company_name AS supplier_name,
          v.company_name AS vendor_name,
          p.warehouse_id,
          w.name AS warehouse_name,
          p.purchase_date,
          p.grand_total,
          p.currency,
          p.status,
          p.payment_status
       FROM inventory_purchases p
       INNER JOIN inventory_vendors v
         ON v.id = p.vendor_id
       INNER JOIN warehouses w
         ON w.id = p.warehouse_id
       WHERE p.status = 'CONFIRMED'
         ${warehouseCondition}
         ${searchCondition}
       ORDER BY p.purchase_date DESC, p.id DESC
       LIMIT 100`,
      [...warehouseParams, ...searchParamsValues]
    );

    return NextResponse.json({
      success: true,
      invoices: getRows(result),
    });
  } catch (error) {
    console.error("PURCHASE RETURNS GET ERROR:", error);

    return jsonError(
      "Unable to load purchase return information.",
      500
    );
  }
}

/*
|--------------------------------------------------------------------------
| POST: Process purchase return
|
| Permission: purchases.create
|
| Preserves:
| - Purchase invoice locking
| - Warehouse authorization
| - Return quantity validation
| - Stock deduction
| - Original bin stock deduction
| - Stock movement history
| - Supplier payable adjustment
|--------------------------------------------------------------------------
*/

export async function POST(request) {
  let client;

  try {
    const { user, response } = await authorize("create");

    if (response) return response;

    const userId = getUserId(user);

    if (!userId) {
      return jsonError("Unable to identify current user.", 401);
    }

    const body = await request.json();

    const purchaseId = body.purchaseId;
    const returnDate = clean(body.returnDate);
    const reason = clean(body.reason).toUpperCase();
    const settlement = clean(body.settlement).toUpperCase();
    const notes = clean(body.notes);

    if (!validId(purchaseId)) {
      return jsonError("Select a valid purchase invoice.");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(returnDate)) {
      return jsonError("Enter a valid return date.");
    }

    if (!REASONS.includes(reason)) {
      return jsonError("Invalid purchase return reason.");
    }

    if (!SETTLEMENTS.includes(settlement)) {
      return jsonError("Invalid settlement method.");
    }

    if (notes.length > 5000) {
      return jsonError(
        "Return notes cannot exceed 5000 characters."
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return jsonError("Add at least one product to return.");
    }

    if (body.items.length > 500) {
      return jsonError("Too many return items.");
    }

    // =====================================================
    // VALIDATE REQUESTED ITEMS
    // =====================================================

    const requestedItems = new Map();

    for (const item of body.items) {
      if (
        !validId(item.purchaseItemId) ||
        !validQuantity(item.quantity)
      ) {
        return jsonError(
          "One or more return items have invalid quantities."
        );
      }

      const itemId = Number(item.purchaseItemId);

      if (requestedItems.has(itemId)) {
        return jsonError(
          "Duplicate purchase item in return request."
        );
      }

      requestedItems.set(itemId, Number(item.quantity));
    }

    // =====================================================
    // BEGIN TRANSACTION
    // =====================================================

    client = await pool.connect();

    await client.query("BEGIN");

    // Lock purchase to prevent concurrent returns against the same invoice.
    const purchaseResult = await client.query(
      `SELECT
          id,
          invoice_number,
          vendor_id,
          warehouse_id,
          grand_total,
          amount_paid,
          balance_due,
          currency,
          status,
          payment_status
       FROM inventory_purchases
       WHERE id = ?
       FOR UPDATE`,
      [Number(purchaseId)]
    );

    const purchase = getRows(purchaseResult)[0];

    if (!purchase || purchase.status !== "CONFIRMED") {
      throw new Error(
        "Only confirmed purchase invoices can be returned."
      );
    }

    // =====================================================
    // VERIFY WAREHOUSE ACCESS
    // =====================================================

    const accessibleWarehouses = await warehouseAccess(user);

    if (
      Array.isArray(accessibleWarehouses) &&
      !accessibleWarehouses.includes(Number(purchase.warehouse_id))
    ) {
      throw new Error(
        "You do not have access to this purchase warehouse."
      );
    }

    // =====================================================
    // LOCK PURCHASE ITEMS
    // =====================================================

    const purchaseItemsResult = await client.query(
      `SELECT
          id,
          purchase_id,
          product_id,
          warehouse_id,
          bin_id,
          quantity,
          unit_cost
       FROM inventory_purchase_items
       WHERE purchase_id = ?
       FOR UPDATE`,
      [Number(purchaseId)]
    );

    const purchaseItems = getRows(purchaseItemsResult);

    const purchaseItemMap = new Map(
      purchaseItems.map((item) => [
        Number(item.id),
        item,
      ])
    );

    const returnLines = [];

    let totalReturn = 0;

    // =====================================================
    // VALIDATE EACH RETURN ITEM AND LOCK STOCK
    // =====================================================

    for (const [purchaseItemId, quantity] of requestedItems) {
      const originalItem = purchaseItemMap.get(purchaseItemId);

      if (!originalItem) {
        throw new Error(
          `Purchase item ${purchaseItemId} does not belong to this invoice.`
        );
      }

      const returnedResult = await client.query(
        `SELECT COALESCE(SUM(quantity), 0) AS returned_quantity
         FROM inventory_purchase_return_items
         WHERE purchase_item_id = ?`,
        [purchaseItemId]
      );

      const previouslyReturned = Number(
        getRows(returnedResult)[0]?.returned_quantity || 0
      );

      const purchased = Number(originalItem.quantity || 0);

      const remaining = purchased - previouslyReturned;

      if (units(quantity) > units(remaining)) {
        throw new Error(
          `Return quantity exceeds the remaining returnable quantity for purchase item ${purchaseItemId}.`
        );
      }

      const productId = Number(originalItem.product_id);
      const warehouseId = Number(originalItem.warehouse_id);
      const binId = Number(originalItem.bin_id);

      // -----------------------------------------------
      // LOCK WAREHOUSE STOCK
      // -----------------------------------------------

      const stockResult = await client.query(
        `SELECT
            id,
            quantity_on_hand,
            quantity_reserved,
            quantity_available
         FROM inventory_stock
         WHERE product_id = ?
           AND warehouse_id = ?
         FOR UPDATE`,
        [productId, warehouseId]
      );

      const stock = getRows(stockResult)[0];

      if (!stock) {
        throw new Error(
          `Warehouse stock record is missing for product ${productId}.`
        );
      }

      if (units(quantity) > units(stock.quantity_available)) {
        throw new Error(
          `Insufficient available stock for product ${productId}. Reserved stock cannot be returned.`
        );
      }

      // -----------------------------------------------
      // LOCK ORIGINAL BIN STOCK
      // -----------------------------------------------

      const binResult = await client.query(
        `SELECT id, quantity
         FROM inventory_bin_stock
         WHERE product_id = ?
           AND warehouse_id = ?
           AND bin_id = ?
         FOR UPDATE`,
        [productId, warehouseId, binId]
      );

      const binStock = getRows(binResult)[0];

      if (
        !binStock ||
        units(quantity) > units(binStock.quantity)
      ) {
        throw new Error(
          `Insufficient stock in the original purchase bin for product ${productId}.`
        );
      }

      const unitCost = Number(originalItem.unit_cost || 0);

      const lineTotal = money(quantity * unitCost);

      const quantityBefore = Number(stock.quantity_on_hand);

      const quantityAfter = money(
        quantityBefore - quantity
      );

      totalReturn = money(totalReturn + lineTotal);

      returnLines.push({
        purchaseItemId,
        productId,
        warehouseId,
        binId,
        quantity,
        unitCost,
        lineTotal,
        quantityBefore,
        quantityAfter,
        binQuantityAfter: money(
          Number(binStock.quantity) - quantity
        ),
      });
    }

    if (totalReturn <= 0) {
      throw new Error(
        "Purchase return total must be greater than zero."
      );
    }

    // =====================================================
    // VALIDATE SUPPLIER PAYABLE ADJUSTMENT
    // =====================================================

    const currentBalanceDue = Number(
      purchase.balance_due || 0
    );

    if (
      settlement === "PAYABLE_ADJUSTMENT" &&
      totalReturn > currentBalanceDue
    ) {
      throw new Error(
        "Return value exceeds outstanding supplier payable. Choose Supplier Credit Note or Refund instead."
      );
    }

    // =====================================================
    // CREATE PURCHASE RETURN HEADER
    // =====================================================

    const returnNumber = makeReturnNumber();

    const insertReturnResult = await client.query(
      `INSERT INTO inventory_purchase_returns (
          return_number,
          purchase_id,
          vendor_id,
          warehouse_id,
          return_date,
          reason,
          settlement,
          total_amount,
          notes,
          created_by
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        returnNumber,
        Number(purchase.id),
        Number(purchase.vendor_id),
        Number(purchase.warehouse_id),
        returnDate,
        reason,
        settlement,
        totalReturn,
        notes || null,
        userId,
      ]
    );

    const returnId = insertReturnResult.insertId;

    // =====================================================
    // PROCESS EACH RETURN ITEM
    // =====================================================

    for (const line of returnLines) {
      // -----------------------------------------------
      // DEDUCT WAREHOUSE STOCK
      // -----------------------------------------------

      const stockUpdate = await client.query(
        `UPDATE inventory_stock
         SET quantity_on_hand = quantity_on_hand - ?,
             updated_at = CURRENT_TIMESTAMP(3)
         WHERE product_id = ?
           AND warehouse_id = ?
           AND quantity_on_hand - quantity_reserved >= ?`,
        [
          line.quantity,
          line.productId,
          line.warehouseId,
          line.quantity,
        ]
      );

      if (stockUpdate.affectedRows !== 1) {
        throw new Error(
          `Unable to deduct warehouse stock for product ${line.productId}.`
        );
      }

      // -----------------------------------------------
      // DEDUCT ORIGINAL BIN STOCK
      // -----------------------------------------------

      if (line.binQuantityAfter <= 0) {
        await client.query(
          `DELETE FROM inventory_bin_stock
           WHERE product_id = ?
             AND warehouse_id = ?
             AND bin_id = ?`,
          [
            line.productId,
            line.warehouseId,
            line.binId,
          ]
        );
      } else {
        await client.query(
          `UPDATE inventory_bin_stock
           SET quantity = ?,
               updated_at = CURRENT_TIMESTAMP(3)
           WHERE product_id = ?
             AND warehouse_id = ?
             AND bin_id = ?`,
          [
            line.binQuantityAfter,
            line.productId,
            line.warehouseId,
            line.binId,
          ]
        );
      }

      // -----------------------------------------------
      // RECORD STOCK MOVEMENT
      // -----------------------------------------------

      const movementResult = await client.query(
        `INSERT INTO inventory_stock_movements (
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
         VALUES (?, ?, 'ISSUE', ?, ?, ?, ?, ?, ?, ?)`,
        [
          line.productId,
          line.warehouseId,
          -line.quantity,
          line.quantityBefore,
          line.quantityAfter,
          returnNumber,
          `Purchase return ${returnNumber}; original invoice ${purchase.invoice_number}; reason ${reason}`,
          userId,
          randomUUID(),
        ]
      );

      // -----------------------------------------------
      // RECORD RETURN ITEM
      // -----------------------------------------------

      await client.query(
        `INSERT INTO inventory_purchase_return_items (
            return_id,
            purchase_item_id,
            product_id,
            warehouse_id,
            bin_id,
            quantity,
            unit_cost,
            line_total,
            movement_id
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          returnId,
          line.purchaseItemId,
          line.productId,
          line.warehouseId,
          line.binId,
          line.quantity,
          line.unitCost,
          line.lineTotal,
          movementResult.insertId,
        ]
      );
    }

    // =====================================================
    // SUPPLIER PAYABLE ADJUSTMENT
    // =====================================================

    if (settlement === "PAYABLE_ADJUSTMENT") {
      const newBalanceDue = Math.max(
        0,
        money(currentBalanceDue - totalReturn)
      );

      let paymentStatus = "UNPAID";

      if (newBalanceDue <= 0) {
        paymentStatus = "PAID";
      } else if (Number(purchase.amount_paid || 0) > 0) {
        paymentStatus = "PARTIAL";
      }

      await client.query(
        `UPDATE inventory_purchases
         SET balance_due = ?,
             payment_status = ?,
             updated_by = ?
         WHERE id = ?`,
        [
          newBalanceDue,
          paymentStatus,
          userId,
          Number(purchase.id),
        ]
      );
    }

    // =====================================================
    // COMMIT TRANSACTION
    // =====================================================

    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message: "Purchase return processed successfully.",
        return: {
          id: returnId,
          return_number: returnNumber,
          purchase_id: Number(purchase.id),
          invoice_number: purchase.invoice_number,
          total_amount: totalReturn,
          currency: purchase.currency,
          settlement,
          items_count: returnLines.length,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "PURCHASE RETURN ROLLBACK ERROR:",
          rollbackError
        );
      }
    }

    console.error("PURCHASE RETURNS POST ERROR:", error);

    return jsonError(
      error.message || "Unable to process purchase return.",
      400
    );
  } finally {
    if (client) {
      client.release();
    }
  }
}
