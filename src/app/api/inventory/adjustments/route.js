// import { NextResponse } from "next/server";
// import { randomUUID } from "node:crypto";
// import pool from "@/lib/db";
// import { requirePermission } from "@/lib/permissions";
// import { getAccessibleWarehouseIds, requireWarehouseAccess } from "@/lib/warehouse-access";

// const validId = (v) => /^\d+$/.test(String(v ?? "")) && Number(v) > 0;

// export async function GET(request) {
//   try {
//     const auth = await requirePermission("inventory", "view");
//     if (auth.response) return auth.response;

//     const { searchParams } = new URL(request.url);
//     const productId = searchParams.get("productId");
//     const warehouseId = searchParams.get("warehouseId");
//     const accessible = await getAccessibleWarehouseIds(auth.user);

//     const conditions = ["m.movement_type = 'ADJUSTMENT'"];
//     const params = [];

//     if (productId) {
//       if (!validId(productId)) {
//         return NextResponse.json({ success: false, message: "Invalid product." }, { status: 400 });
//       }
//       conditions.push("m.product_id = ?");
//       params.push(productId);
//     }

//     if (warehouseId) {
//       if (!validId(warehouseId)) {
//         return NextResponse.json({ success: false, message: "Invalid warehouse." }, { status: 400 });
//       }
//       const denied = await requireWarehouseAccess(auth.user, warehouseId);
//       if (denied) return denied;
//       conditions.push("m.warehouse_id = ?");
//       params.push(warehouseId);
//     } else if (Array.isArray(accessible)) {
//       if (!accessible.length) conditions.push("1 = 0");
//       else {
//         conditions.push(`m.warehouse_id IN (${accessible.map(() => "?").join(",")})`);
//         params.push(...accessible);
//       }
//     }

//     const result = await pool.query(
//       `SELECT m.*, p.sku, p.name AS product_name, w.name AS warehouse_name,
//               u.full_name AS created_by_name
//        FROM inventory_stock_movements m
//        JOIN inventory_products p ON p.id = m.product_id
//        JOIN warehouses w ON w.id = m.warehouse_id
//        LEFT JOIN users u ON u.id = m.created_by
//        WHERE ${conditions.join(" AND ")}
//        ORDER BY m.created_at DESC, m.id DESC
//        LIMIT 200`,
//       params
//     );

//     return NextResponse.json({ success: true, adjustments: result.rows || [] });
//   } catch (error) {
//     console.error("Adjustment history error:", error);
//     return NextResponse.json({ success: false, message: "Unable to load adjustment history." }, { status: 500 });
//   }
// }

// export async function POST(request) {
//   let client;
//   let started = false;

//   try {
//     const auth = await requirePermission("inventory", "update");
//     if (auth.response) return auth.response;

//     const body = await request.json();

//     const productId = String(body.productId || "");
//     const warehouseId = String(body.warehouseId || "");
//     const binId = body.binId ? String(body.binId) : null;
//     const deltaText = String(body.quantityChange ?? "").trim();
//     const reason = String(body.reason || "").trim();
//     const reference = String(body.reference || "").trim();

//     if (!validId(productId) || !validId(warehouseId)) {
//       return NextResponse.json({ success: false, message: "Select a valid product and warehouse." }, { status: 400 });
//     }

//     if (!binId || !validId(binId)) {
//       return NextResponse.json({ success: false, message: "Select a valid bin." }, { status: 400 });
//     }

//     if (!/^-?\d{1,11}(\.\d{1,3})?$/.test(deltaText) ||
//         !Number.isFinite(Number(deltaText)) || Number(deltaText) === 0) {
//       return NextResponse.json({ success: false, message: "Enter a non-zero adjustment, positive or negative, with up to 3 decimal places." }, { status: 400 });
//     }

//     if (!reason || reason.length > 2000 || reference.length > 150) {
//       return NextResponse.json({ success: false, message: "A reason is required (maximum 2,000 characters); reference must be at most 150 characters." }, { status: 400 });
//     }

//     const denied = await requireWarehouseAccess(auth.user, warehouseId);
//     if (denied) return denied;

//     const delta = Number(deltaText);
//     const requestKey = randomUUID();

//     client = await pool.connect();
//     await client.query("BEGIN");
//     started = true;

//     const product = await client.query(
//       "SELECT id FROM inventory_products WHERE id = ? AND is_active = TRUE FOR UPDATE",
//       [productId]
//     );
//     if (!product.rows?.length) {
//       await client.query("ROLLBACK");
//       started = false;
//       return NextResponse.json({ success: false, message: "Active product not found." }, { status: 404 });
//     }

//     const warehouse = await client.query(
//       "SELECT id FROM warehouses WHERE id = ? AND is_active = TRUE FOR UPDATE",
//       [warehouseId]
//     );
//     if (!warehouse.rows?.length) {
//       await client.query("ROLLBACK");
//       started = false;
//       return NextResponse.json({ success: false, message: "Active warehouse not found." }, { status: 404 });
//     }

//     await client.query(
//       `INSERT IGNORE INTO inventory_stock
//        (product_id, warehouse_id, quantity_on_hand, quantity_reserved)
//        VALUES (?, ?, 0, 0)`,
//       [productId, warehouseId]
//     );

//     const stockResult = await client.query(
//       `SELECT id, quantity_on_hand, quantity_reserved
//        FROM inventory_stock
//        WHERE product_id = ? AND warehouse_id = ?
//        FOR UPDATE`,
//       [productId, warehouseId]
//     );

//     const stock = stockResult.rows?.[0];
//     if (!stock) throw new Error("Unable to lock warehouse stock.");

//     const before = Number(stock.quantity_on_hand);
//     const reserved = Number(stock.quantity_reserved);
//     const after = before + delta;

//     if (after < reserved || after < 0) {
//       await client.query("ROLLBACK");
//       started = false;
//       return NextResponse.json({
//         success: false,
//         message: `Adjustment denied. Stock cannot fall below reserved quantity (${reserved}).`
//       }, { status: 409 });
//     }

//     const allocations = await client.query(
//       `SELECT id FROM inventory_bin_stock
//        WHERE product_id = ? AND warehouse_id = ?
//        LIMIT 1`,
//       [productId, warehouseId]
//     );

//     if (allocations.rows?.length && !binId) {
//       await client.query("ROLLBACK");
//       started = false;
//       return NextResponse.json({
//         success: false,
//         message: "This product has bin allocations. Select a bin to adjust its stock accurately."
//       }, { status: 400 });
//     }

//     let binBefore = null;
//     let binAfter = null;

//     if (binId) {
//       const binResult = await client.query(
//         `SELECT b.id
//          FROM warehouse_bins b
//          JOIN warehouse_racks r ON r.id = b.rack_id
//          WHERE b.id = ? AND r.warehouse_id = ?
//            AND b.is_active = TRUE AND r.is_active = TRUE
//          FOR UPDATE`,
//         [binId, warehouseId]
//       );

//       if (!binResult.rows?.length) {
//         await client.query("ROLLBACK");
//         started = false;
//         return NextResponse.json({ success: false, message: "Selected bin is inactive or belongs to another warehouse." }, { status: 400 });
//       }

//       const binStockResult = await client.query(
//         `SELECT id, quantity FROM inventory_bin_stock
//          WHERE product_id = ? AND warehouse_id = ? AND bin_id = ?
//          FOR UPDATE`,
//         [productId, warehouseId, binId]
//       );

//       const binStock = binStockResult.rows?.[0];
//       binBefore = Number(binStock?.quantity || 0);
//       binAfter = binBefore + delta;

//       if (binAfter < 0) {
//         await client.query("ROLLBACK");
//         started = false;
//         return NextResponse.json({ success: false, message: "Adjustment denied. Bin stock cannot become negative." }, { status: 409 });
//       }

//       if (delta > 0) {
//         await client.query(
//           `INSERT INTO inventory_bin_stock (product_id, warehouse_id, bin_id, quantity)
//            VALUES (?, ?, ?, ?)
//            ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
//           [productId, warehouseId, binId, deltaText]
//         );
//       } else if (binAfter === 0) {
//         if (binStock?.id) {
//           await client.query("DELETE FROM inventory_bin_stock WHERE id = ?", [binStock.id]);
//         }
//       } else {
//         await client.query(
//           "UPDATE inventory_bin_stock SET quantity = ?, updated_at = NOW() WHERE id = ?",
//           [binAfter, binStock.id]
//         );
//       }
//     }

//     await client.query(
//       `UPDATE inventory_stock
//        SET quantity_on_hand = ?, updated_at = NOW()
//        WHERE id = ?`,
//       [after, stock.id]
//     );

//     const movement = await client.query(
//       `INSERT INTO inventory_stock_movements
//        (product_id, warehouse_id, movement_type, quantity_change,
//         quantity_before, quantity_after, reference, notes, created_by, request_key)
//        VALUES (?, ?, 'ADJUSTMENT', ?, ?, ?, ?, ?, ?, ?)`,
//       [
//         productId, warehouseId, deltaText, before, after,
//         reference || null,
//         JSON.stringify({
//           reason,
//           bin_id: binId,
//           bin_quantity_before: binBefore,
//           bin_quantity_after: binAfter
//         }),
//         auth.user.id,
//         requestKey
//       ]
//     );

//     await client.query(
//       `INSERT INTO audit_logs
//        (user_id, action, entity_type, entity_id, details)
//        VALUES (?, 'INVENTORY_STOCK_ADJUSTED', 'inventory_product', ?, ?)`,
//       [
//         auth.user.id,
//         productId,
//         JSON.stringify({
//           product_id: productId,
//           warehouse_id: warehouseId,
//           bin_id: binId,
//           quantity_change: deltaText,
//           quantity_before: before,
//           quantity_after: after,
//           reason,
//           reference: reference || null,
//           movement_id: movement.insertId
//         })
//       ]
//     );

//     await client.query("COMMIT");
//     started = false;

//     return NextResponse.json({
//       success: true,
//       message: "Stock adjusted successfully.",
//       adjustment: {
//         movementId: movement.insertId,
//         productId,
//         warehouseId,
//         binId,
//         quantityChange: deltaText,
//         quantityBefore: before,
//         quantityAfter: after,
//         binQuantityBefore: binBefore,
//         binQuantityAfter: binAfter
//       }
//     }, { status: 201 });
//   } catch (error) {
//     if (client && started) await client.query("ROLLBACK").catch(() => {});
//     console.error("Stock adjustment error:", error);
//     return NextResponse.json({
//       success: false,
//       message: "Unable to adjust stock. No partial changes were saved."
//     }, { status: 500 });
//   } finally {
//     client?.release();
//   }
// }


import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import {
  getAccessibleWarehouseIds,
  requireWarehouseAccess,
} from "@/lib/warehouse-access";

const validId = (value) =>
  /^\d+$/.test(String(value ?? "")) && Number(value) > 0;

export async function GET(request) {
  try {
    const auth = await requirePermission("inventory", "view");
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    const warehouseId = searchParams.get("warehouseId");

    const accessible = await getAccessibleWarehouseIds(auth.user);

    const conditions = ["m.movement_type = 'ADJUSTMENT'"];
    const params = [];

    if (productId) {
      if (!validId(productId)) {
        return NextResponse.json(
          { success: false, message: "Invalid product." },
          { status: 400 }
        );
      }

      conditions.push("m.product_id = ?");
      params.push(productId);
    }

    if (warehouseId) {
      if (!validId(warehouseId)) {
        return NextResponse.json(
          { success: false, message: "Invalid warehouse." },
          { status: 400 }
        );
      }

      const denied = await requireWarehouseAccess(auth.user, warehouseId);
      if (denied) return denied;

      conditions.push("m.warehouse_id = ?");
      params.push(warehouseId);
    } else if (Array.isArray(accessible)) {
      if (!accessible.length) {
        conditions.push("1 = 0");
      } else {
        conditions.push(
          `m.warehouse_id IN (${accessible.map(() => "?").join(",")})`
        );
        params.push(...accessible);
      }
    }

    const result = await pool.query(
      `SELECT
         m.*,
         p.sku,
         p.name AS product_name,
         w.name AS warehouse_name,
         u.full_name AS created_by_name
       FROM inventory_stock_movements m
       JOIN inventory_products p ON p.id = m.product_id
       JOIN warehouses w ON w.id = m.warehouse_id
       LEFT JOIN users u ON u.id = m.created_by
       WHERE ${conditions.join(" AND ")}
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 200`,
      params
    );

    return NextResponse.json({
      success: true,
      adjustments: result.rows || [],
    });
  } catch (error) {
    console.error("Adjustment history error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load adjustment history." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let client;
  let started = false;

  try {
    const auth = await requirePermission("inventory", "update");
    if (auth.response) return auth.response;

    const body = await request.json();

    const productId = String(body.productId || "");
    const warehouseId = String(body.warehouseId || "");
    const binId = String(body.binId || "");
    const deltaText = String(body.quantityChange ?? "").trim();
    const reason = String(body.reason || "").trim();
    const reference = String(body.reference || "").trim();

    if (!validId(productId) || !validId(warehouseId)) {
      return NextResponse.json(
        { success: false, message: "Select a valid product and warehouse." },
        { status: 400 }
      );
    }

    if (!validId(binId)) {
      return NextResponse.json(
        { success: false, message: "Select a valid bin." },
        { status: 400 }
      );
    }

    if (
      !/^-?\d{1,11}(\.\d{1,3})?$/.test(deltaText) ||
      !Number.isFinite(Number(deltaText)) ||
      Number(deltaText) === 0
    ) {
      return NextResponse.json(
        { success: false, message: "Enter a non-zero adjustment with up to 3 decimal places." },
        { status: 400 }
      );
    }

    if (
      !reason ||
      reason.length > 2000 ||
      reference.length > 150
    ) {
      return NextResponse.json(
        { success: false, message: "A reason is required (maximum 2,000 characters); reference must be at most 150 characters." },
        { status: 400 }
      );
    }

    const denied = await requireWarehouseAccess(auth.user, warehouseId);
    if (denied) return denied;

    const delta = Number(deltaText);
    const requestKey = randomUUID();

    client = await pool.connect();
    await client.query("BEGIN");
    started = true;

    const product = await client.query(
      `SELECT id
       FROM inventory_products
       WHERE id = ? AND is_active = TRUE
       FOR UPDATE`,
      [productId]
    );

    if (!product.rows.length) {
      await client.query("ROLLBACK");
      started = false;

      return NextResponse.json(
        { success: false, message: "Active product not found." },
        { status: 404 }
      );
    }

    const warehouse = await client.query(
      `SELECT id
       FROM warehouses
       WHERE id = ? AND is_active = TRUE
       FOR UPDATE`,
      [warehouseId]
    );

    if (!warehouse.rows.length) {
      await client.query("ROLLBACK");
      started = false;

      return NextResponse.json(
        { success: false, message: "Active warehouse not found." },
        { status: 404 }
      );
    }

    const binResult = await client.query(
      `SELECT b.id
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
      started = false;

      return NextResponse.json(
        { success: false, message: "Selected bin is inactive or belongs to another warehouse." },
        { status: 400 }
      );
    }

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

    const before = Number(stock.quantity_on_hand);
    const reserved = Number(stock.quantity_reserved);
    const after = before + delta;

    if (after < reserved || after < 0) {
      await client.query("ROLLBACK");
      started = false;

      return NextResponse.json(
        {
          success: false,
          message: `Adjustment denied. Stock cannot fall below reserved quantity (${reserved}).`,
        },
        { status: 409 }
      );
    }

    // Lock all allocations for this product in this warehouse.
    const allocationsResult = await client.query(
      `SELECT id, bin_id, quantity
       FROM inventory_bin_stock
       WHERE product_id = ? AND warehouse_id = ?
       FOR UPDATE`,
      [productId, warehouseId]
    );

    const allocations = allocationsResult.rows || [];

    const binStock = allocations.find(
      (row) => Number(row.bin_id) === Number(binId)
    );

    const binBefore = Number(binStock?.quantity || 0);
    const binAfter = binBefore + delta;

    if (binAfter < 0) {
      await client.query("ROLLBACK");
      started = false;

      return NextResponse.json(
        {
          success: false,
          message: `Adjustment denied. Selected bin contains only ${binBefore} units.`,
        },
        { status: 409 }
      );
    }

    // Ensure all bin allocations remain within the warehouse balance.
    const allocatedBefore = allocations.reduce(
      (total, row) => total + Number(row.quantity),
      0
    );

    const allocatedAfter = allocatedBefore + delta;

    if (allocatedAfter > after) {
      await client.query("ROLLBACK");
      started = false;

      return NextResponse.json(
        {
          success: false,
          message: "Adjustment denied. Bin allocations cannot exceed the resulting warehouse stock.",
        },
        { status: 409 }
      );
    }

    // Update the selected bin.
    if (delta > 0) {
      await client.query(
        `INSERT INTO inventory_bin_stock
         (product_id, warehouse_id, bin_id, quantity)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           quantity = quantity + VALUES(quantity),
           updated_at = NOW()`,
        [productId, warehouseId, binId, deltaText]
      );
    } else if (binAfter === 0) {
      if (binStock?.id) {
        await client.query(
          `DELETE FROM inventory_bin_stock
           WHERE id = ?`,
          [binStock.id]
        );
      }
    } else {
      await client.query(
        `UPDATE inventory_bin_stock
         SET quantity = ?, updated_at = NOW()
         WHERE id = ?`,
        [binAfter, binStock.id]
      );
    }

    await client.query(
      `UPDATE inventory_stock
       SET quantity_on_hand = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [after, stock.id]
    );

    const movement = await client.query(
      `INSERT INTO inventory_stock_movements
       (product_id, warehouse_id, movement_type,
        quantity_change, quantity_before, quantity_after,
        reference, notes, created_by, request_key)
       VALUES (?, ?, 'ADJUSTMENT', ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        warehouseId,
        deltaText,
        before,
        after,
        reference || null,
        JSON.stringify({
          reason,
          bin_id: binId,
          bin_quantity_before: binBefore,
          bin_quantity_after: binAfter,
          total_bin_allocated_before: allocatedBefore,
          total_bin_allocated_after: allocatedAfter,
        }),
        auth.user.id,
        requestKey,
      ]
    );

    const movementId = movement.insertId;

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES (?, 'INVENTORY_STOCK_ADJUSTED', 'inventory_product', ?, ?)`,
      [
        auth.user.id,
        productId,
        JSON.stringify({
          product_id: productId,
          warehouse_id: warehouseId,
          bin_id: binId,
          quantity_change: deltaText,
          quantity_before: before,
          quantity_after: after,
          reason,
          reference: reference || null,
          movement_id: movementId,
        }),
      ]
    );

    await client.query("COMMIT");
    started = false;

    return NextResponse.json(
      {
        success: true,
        message: "Stock adjusted successfully.",
        adjustment: {
          movementId,
          productId,
          warehouseId,
          binId,
          quantityChange: deltaText,
          quantityBefore: before,
          quantityAfter: after,
          binQuantityBefore: binBefore,
          binQuantityAfter: binAfter,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && started) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Stock adjustment error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to adjust stock. No partial stock changes were saved.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
