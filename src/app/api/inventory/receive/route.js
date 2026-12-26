import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { requireWarehouseAccess } from "@/lib/warehouse-access";

function validId(value) {
  return /^\d+$/.test(String(value ?? "")) && Number(value) > 0;
}

function isDuplicate(error) {
  return error?.code === "ER_DUP_ENTRY" || error?.pgCode === "23505";
}

function validUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(request) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission("inventory", "create");
    if (access.response) return access.response;

    const body = await request.json();

    const productId = String(body.productId || "");
    const warehouseId = String(body.warehouseId || "");
    const binId = String(body.binId || "");
    const quantityText = String(body.quantity ?? "").trim();
    const requestKey = String(body.requestKey || "").trim();
    const reference = String(body.reference || "").trim();
    const notes = String(body.notes || "").trim();

    if (!validId(productId) || !validId(warehouseId)) {
      return NextResponse.json(
        { success: false, message: "Select a valid product and warehouse." },
        { status: 400 }
      );
    }

    if (!validId(binId)) {
      return NextResponse.json(
        { success: false, message: "Select a valid rack and bin." },
        { status: 400 }
      );
    }

    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(quantityText) ||
      Number(quantityText) <= 0
    ) {
      return NextResponse.json(
        { success: false, message: "Enter a quantity greater than zero with up to 3 decimal places." },
        { status: 400 }
      );
    }

    if (!validUuid(requestKey)) {
      return NextResponse.json(
        { success: false, message: "A valid request key is required." },
        { status: 400 }
      );
    }

    if (reference.length > 150 || notes.length > 5000) {
      return NextResponse.json(
        { success: false, message: "Reference or notes are too long." },
        { status: 400 }
      );
    }

    const denied = await requireWarehouseAccess(access.user, warehouseId);
    if (denied) return denied;

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    // Protect against processing the same request twice.
    const existing = await client.query(
      `SELECT id, product_id, warehouse_id,
              quantity_before, quantity_after
       FROM inventory_stock_movements
       WHERE request_key = ?
       LIMIT 1`,
      [requestKey]
    );

    if (existing.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "This stock receipt was already processed.",
        movement: existing.rows[0],
      });
    }

    const productResult = await client.query(
      `SELECT id, sku, name
       FROM inventory_products
       WHERE id = ? AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [productId]
    );

    if (!productResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Product not found or inactive." },
        { status: 404 }
      );
    }

    const warehouseResult = await client.query(
      `SELECT id, name
       FROM warehouses
       WHERE id = ? AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [warehouseId]
    );

    if (!warehouseResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Warehouse not found or inactive." },
        { status: 404 }
      );
    }

    // Ensure that the bin belongs to the selected warehouse.
    const binResult = await client.query(
      `SELECT b.id, b.code, r.code AS rack_code
       FROM warehouse_bins b
       JOIN warehouse_racks r ON r.id = b.rack_id
       WHERE b.id = ?
         AND r.warehouse_id = ?
         AND b.is_active = TRUE
         AND r.is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [binId, warehouseId]
    );

    if (!binResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "The selected bin is inactive or does not belong to this warehouse." },
        { status: 400 }
      );
    }

    // Create stock balance if it does not exist.
    await client.query(
      `INSERT IGNORE INTO inventory_stock
       (product_id, warehouse_id, quantity_on_hand, quantity_reserved)
       VALUES (?, ?, 0, 0)`,
      [productId, warehouseId]
    );

    const stockResult = await client.query(
      `SELECT id, quantity_on_hand, quantity_reserved
       FROM inventory_stock
       WHERE product_id = ? AND warehouse_id = ?
       FOR UPDATE`,
      [productId, warehouseId]
    );

    const stock = stockResult.rows[0];

    if (!stock) {
      throw new Error("Unable to lock warehouse stock.");
    }

    const quantityBefore = Number(stock.quantity_on_hand);
    const quantity = Number(quantityText);
    const quantityAfter = quantityBefore + quantity;

    await client.query(
      `UPDATE inventory_stock
       SET quantity_on_hand = quantity_on_hand + ?,
           updated_at = NOW()
       WHERE id = ?`,
      [quantityText, stock.id]
    );

    // Increase the selected bin's quantity.
    await client.query(
      `INSERT INTO inventory_bin_stock
       (product_id, warehouse_id, bin_id, quantity)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         quantity = quantity + VALUES(quantity),
         updated_at = NOW()`,
      [productId, warehouseId, binId, quantityText]
    );

    const movementResult = await client.query(
      `INSERT INTO inventory_stock_movements
       (product_id, warehouse_id, movement_type,
        quantity_change, quantity_before, quantity_after,
        reference, notes, created_by, request_key)
       VALUES (?, ?, 'RECEIVE', ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        warehouseId,
        quantityText,
        quantityBefore,
        quantityAfter,
        reference || null,
        notes || null,
        access.user.id,
        requestKey,
      ]
    );

    const movementId = movementResult.insertId;

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES (?, 'INVENTORY_STOCK_RECEIVED', 'inventory_product', ?, ?)`,
      [
        access.user.id,
        productId,
        JSON.stringify({
          product_id: productId,
          warehouse_id: warehouseId,
          bin_id: binId,
          quantity: quantityText,
          quantity_before: quantityBefore,
          quantity_after: quantityAfter,
          reference: reference || null,
          movement_id: movementId,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        success: true,
        message: "Stock received successfully.",
        receipt: {
          productId,
          warehouseId,
          binId,
          quantity: quantityText,
          quantityBefore,
          quantityAfter,
          movementId,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    // A concurrent retry may have inserted the same request key.
    if (isDuplicate(error)) {
      try {
        const body = await request.clone().json();

        const result = await pool.query(
          `SELECT id, product_id, warehouse_id,
                  quantity_before, quantity_after
           FROM inventory_stock_movements
           WHERE request_key = ?
           LIMIT 1`,
          [body.requestKey]
        );

        if (result.rows.length) {
          return NextResponse.json({
            success: true,
            duplicate: true,
            message: "This stock receipt was already processed.",
            movement: result.rows[0],
          });
        }
      } catch {}
    }

    console.error("Stock receipt error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to receive stock. No partial stock changes were saved.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
