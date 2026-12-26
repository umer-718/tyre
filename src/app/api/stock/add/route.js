
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import {
  getAccessibleWarehouseIds,
  requireWarehouseAccess,
} from "@/lib/warehouse-access";

export async function POST(request) {
  const auth = await requirePermission("inventory", "create");

  if (auth?.response) return auth.response;

  const user = auth.user;

  let client;

  try {
    const body = await request.json();

    const productId = Number(body.productId);
    const warehouseId = Number(body.warehouseId);
    const quantity = Number(body.quantity);
    const reference = String(body.reference || "").trim();
    const notes = String(body.notes || "").trim();

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { success: false, message: "Select a valid product." },
        { status: 400 }
      );
    }

    if (!Number.isSafeInteger(warehouseId) || warehouseId <= 0) {
      return NextResponse.json(
        { success: false, message: "Select a valid warehouse." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 999999999) {
      return NextResponse.json(
        { success: false, message: "Enter a valid quantity greater than zero." },
        { status: 400 }
      );
    }

    if (String(body.quantity).includes(".") &&
        String(body.quantity).split(".")[1].length > 3) {
      return NextResponse.json(
        { success: false, message: "Quantity can have a maximum of 3 decimal places." },
        { status: 400 }
      );
    }

    const access = await requireWarehouseAccess(user, warehouseId);
    if (access?.response) return access.response;

    client = await pool.connect();
    await client.query("BEGIN");

    const productResult = await client.query(
      `SELECT id, sku, name
       FROM inventory_products
       WHERE id = $1 AND is_active = TRUE
       FOR SHARE`,
      [productId]
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "Product not found or inactive." },
        { status: 404 }
      );
    }

    const warehouseResult = await client.query(
      `SELECT id, name
       FROM warehouses
       WHERE id = $1 AND is_active = TRUE
       FOR SHARE`,
      [warehouseId]
    );

    if (warehouseResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { success: false, message: "Warehouse not found or inactive." },
        { status: 404 }
      );
    }

    const stockResult = await client.query(
      `INSERT INTO inventory_stock
         (product_id, warehouse_id, quantity_on_hand, quantity_reserved)
       VALUES ($1, $2, $3, 0)
       ON CONFLICT (product_id, warehouse_id)
       DO UPDATE SET
         quantity_on_hand =
           inventory_stock.quantity_on_hand + EXCLUDED.quantity_on_hand,
         updated_at = NOW()
       RETURNING
         id,
         quantity_on_hand,
         quantity_reserved,
         quantity_available`,
      [productId, warehouseId, quantity]
    );

    const stock = stockResult.rows[0];
    const quantityAfter = Number(stock.quantity_on_hand);
    const quantityBefore = quantityAfter - quantity;

    await client.query(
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
           created_by
         )
       VALUES ($1, $2, 'ADJUSTMENT', $3, $4, $5, $6, $7, $8)`,
      [
        productId,
        warehouseId,
        quantity,
        quantityBefore,
        quantityAfter,
        reference || "MANUAL STOCK ADD",
        notes || null,
        user.id,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Stock added successfully.",
      stock: {
        quantityOnHand: quantityAfter,
        quantityReserved: Number(stock.quantity_reserved),
        quantityAvailable: Number(stock.quantity_available),
      },
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {}
    }

    console.error("ADD_STOCK_ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to add stock.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
