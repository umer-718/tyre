
import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/permissions";
import pool from "@/lib/db";
import { requireWarehouseAccess } from "@/lib/warehouse-access";
import { randomUUID } from "crypto";

const fail = (message, status = 400) =>
  NextResponse.json({ error: message }, { status });

function validId(value) {
  return /^\d+$/.test(String(value ?? "")) && Number(value) > 0;
}

// =========================================================
// GET PURCHASE DETAILS
// Permission: purchases.view
// =========================================================

export async function GET(request, { params }) {
  try {
    const access = await requirePermission("purchases", "view");
    if (access.response) return access.response;

    const { id } = await params;

    if (!validId(id)) {
      return fail("Invalid purchase ID.");
    }

    const purchaseResult = await pool.query(
      `SELECT p.*, v.company_name AS vendor_name,
              v.vendor_code, v.phone AS vendor_phone,
              v.email AS vendor_email,
              w.name AS warehouse_name
       FROM inventory_purchases p
       INNER JOIN inventory_vendors v ON v.id = p.vendor_id
       INNER JOIN warehouses w ON w.id = p.warehouse_id
       WHERE p.id = ?
       LIMIT 1`,
      [id]
    );

    if (!purchaseResult.rows.length) {
      return fail("Purchase not found.", 404);
    }

    const purchase = purchaseResult.rows[0];

    const warehouseAccess = await requireWarehouseAccess(
      access.user,
      purchase.warehouse_id
    );

    if (warehouseAccess) return warehouseAccess;

    const [itemsResult, paymentsResult] = await Promise.all([
      // Purchase items including product barcode
      pool.query(
        `SELECT
            pi.*,
            ip.sku,
            ip.barcode,
            ip.name AS product_name,
            b.code AS bin_code,
            r.code AS rack_code
         FROM inventory_purchase_items pi
         INNER JOIN inventory_products ip
           ON ip.id = pi.product_id
         INNER JOIN warehouse_bins b
           ON b.id = pi.bin_id
         INNER JOIN warehouse_racks r
           ON r.id = b.rack_id
         WHERE pi.purchase_id = ?
         ORDER BY pi.id`,
        [id]
      ),

      // Purchase payment history
      pool.query(
        `SELECT
            id,
            payment_date,
            amount,
            payment_method,
            reference,
            notes,
            created_at
         FROM inventory_purchase_payments
         WHERE purchase_id = ?
         ORDER BY payment_date DESC, id DESC`,
        [id]
      ),
    ]);

    return NextResponse.json({
      purchase,
      items: itemsResult.rows,
      payments: paymentsResult.rows,
    });
  } catch (error) {
    console.error("PURCHASE DETAIL GET:", error);
    return fail("Unable to load purchase details.", 500);
  }
}

// =========================================================
// CANCEL PURCHASE
// Permission: purchases.delete
// =========================================================

export async function PATCH(request, { params }) {
  const access = await requirePermission("purchases", "delete");
  if (access.response) return access.response;

  const { id } = await params;

  if (!validId(id)) {
    return fail("Invalid purchase ID.");
  }

  let conn;

  try {
    const body = await request.json();

    if (body.action !== "CANCEL") {
      return fail("Unsupported purchase action.");
    }

    conn = await pool.connect();
    await conn.query("BEGIN");

    const purchaseResult = await conn.query(
      `SELECT *
       FROM inventory_purchases
       WHERE id = ?
       FOR UPDATE`,
      [id]
    );

    if (!purchaseResult.rows.length) {
      await conn.query("ROLLBACK");
      return fail("Purchase not found.", 404);
    }

    const purchase = purchaseResult.rows[0];

    const warehouseAccess = await requireWarehouseAccess(
      access.user,
      purchase.warehouse_id
    );

    if (warehouseAccess) {
      await conn.query("ROLLBACK");
      return warehouseAccess;
    }

    if (purchase.status === "CANCELLED") {
      await conn.query("ROLLBACK");
      return fail("This purchase is already cancelled.");
    }

    if (purchase.status !== "CONFIRMED") {
      await conn.query("ROLLBACK");
      return fail("Only confirmed purchases can be cancelled.");
    }

    if (Number(purchase.amount_paid) > 0) {
      await conn.query("ROLLBACK");
      return fail(
        "This purchase has supplier payments. Record the supplier refund or resolve the payment before cancelling."
      );
    }

    const itemsResult = await conn.query(
      `SELECT *
       FROM inventory_purchase_items
       WHERE purchase_id = ?
       ORDER BY id
       FOR UPDATE`,
      [id]
    );

    if (!itemsResult.rows.length) {
      throw new Error("Purchase has no items to reverse.");
    }

    for (const item of itemsResult.rows) {
      const quantity = Number(item.quantity);

      // -----------------------------------------------------
      // LOCK AND VALIDATE FIFO LAYER
      // -----------------------------------------------------

      const layerResult = await conn.query(
        `SELECT *
         FROM inventory_cost_layers
         WHERE source_type = 'PURCHASE'
           AND source_id = ?
         FOR UPDATE`,
        [item.id]
      );

      if (!layerResult.rows.length) {
        throw new Error(
          `Cannot cancel purchase: FIFO layer is missing for purchase item ${item.id}.`
        );
      }

      const layer = layerResult.rows[0];

      if (
        Number(layer.product_id) !== Number(item.product_id) ||
        Number(layer.warehouse_id) !== Number(item.warehouse_id) ||
        Number(layer.original_quantity) !== quantity
      ) {
        throw new Error(
          `FIFO layer does not match purchase item ${item.id}.`
        );
      }

      const remaining = Number(layer.remaining_quantity);

      if (remaining !== quantity) {
        throw new Error(
          `Cannot cancel purchase. Product ${item.product_id} has already consumed ${quantity - remaining} units from this FIFO layer. Process the related sale or transfer reversal first.`
        );
      }

      // -----------------------------------------------------
      // LOCK STOCK
      // -----------------------------------------------------

      const stockResult = await conn.query(
        `SELECT id, quantity_on_hand, quantity_reserved
         FROM inventory_stock
         WHERE product_id = ?
           AND warehouse_id = ?
         FOR UPDATE`,
        [item.product_id, item.warehouse_id]
      );

      if (!stockResult.rows.length) {
        throw new Error("Warehouse stock record is missing.");
      }

      const stock = stockResult.rows[0];

      const before = Number(stock.quantity_on_hand);
      const reserved = Number(stock.quantity_reserved);
      const after = before - quantity;

      if (after < reserved || after < 0) {
        throw new Error(
          `Cannot cancel: product ${item.product_id} has insufficient unreserved stock.`
        );
      }

      // -----------------------------------------------------
      // LOCK BIN STOCK
      // -----------------------------------------------------

      const binResult = await conn.query(
        `SELECT id, quantity
         FROM inventory_bin_stock
         WHERE product_id = ?
           AND warehouse_id = ?
           AND bin_id = ?
         FOR UPDATE`,
        [item.product_id, item.warehouse_id, item.bin_id]
      );

      if (
        !binResult.rows.length ||
        Number(binResult.rows[0].quantity) < quantity
      ) {
        throw new Error(
          `Cannot cancel: original bin does not contain enough stock for product ${item.product_id}.`
        );
      }

      const binStock = binResult.rows[0];
      const binAfter = Number(binStock.quantity) - quantity;

      // -----------------------------------------------------
      // REVERSE STOCK
      // -----------------------------------------------------

      await conn.query(
        `UPDATE inventory_stock
         SET quantity_on_hand = ?,
             updated_at = CURRENT_TIMESTAMP(3)
         WHERE id = ?`,
        [after, stock.id]
      );

      if (binAfter === 0) {
        await conn.query(
          `DELETE FROM inventory_bin_stock
           WHERE id = ?`,
          [binStock.id]
        );
      } else {
        await conn.query(
          `UPDATE inventory_bin_stock
           SET quantity = ?,
               updated_at = CURRENT_TIMESTAMP(3)
           WHERE id = ?`,
          [binAfter, binStock.id]
        );
      }

      // -----------------------------------------------------
      // REVERSE FIFO LAYER
      // -----------------------------------------------------

      await conn.query(
        `UPDATE inventory_cost_layers
         SET remaining_quantity = 0
         WHERE id = ?
           AND remaining_quantity = original_quantity`,
        [layer.id]
      );

      // -----------------------------------------------------
      // RECORD STOCK MOVEMENT
      // -----------------------------------------------------

      const movement = await conn.query(
        `INSERT INTO inventory_stock_movements
          (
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
          item.product_id,
          item.warehouse_id,
          -quantity,
          before,
          after,
          purchase.invoice_number,
          `Purchase cancellation reversal: ${purchase.invoice_number}`,
          access.user.id,
          randomUUID(),
        ]
      );

      await conn.query(
        `INSERT INTO inventory_purchase_movement_links
          (purchase_id, purchase_item_id, movement_id, movement_role)
         VALUES (?, ?, ?, 'REVERSAL')`,
        [id, item.id, movement.insertId]
      );
    }

    // -----------------------------------------------------
    // CANCEL PURCHASE
    // -----------------------------------------------------

    await conn.query(
      `UPDATE inventory_purchases
       SET status = 'CANCELLED',
           updated_by = ?,
           updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ?`,
      [access.user.id, id]
    );

    await conn.query(
      `INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
       VALUES (?, 'PURCHASE_CANCELLED', 'PURCHASE', ?, ?)`,
      [
        access.user.id,
        String(id),
        JSON.stringify({
          invoiceNumber: purchase.invoice_number,
          stockReversed: true,
          fifoLayersReversed: itemsResult.rows.length,
        }),
      ]
    );

    await conn.query("COMMIT");

    return NextResponse.json({
      success: true,
      message:
        "Purchase cancelled, stock reversed, and FIFO layers closed successfully.",
      fifoLayersReversed: itemsResult.rows.length,
    });
  } catch (error) {
    if (conn) {
      try {
        await conn.query("ROLLBACK");
      } catch {}
    }

    console.error("PURCHASE CANCEL:", error);

    return fail(error.message || "Unable to cancel purchase.", 400);
  } finally {
    conn?.release();
  }
}
