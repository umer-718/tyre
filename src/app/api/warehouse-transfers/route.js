import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import {
  getAccessibleWarehouseIds,
  requireWarehouseAccess
} from "@/lib/warehouse-access";

export async function GET(request) {
  const auth = await requirePermission("inventory", "view");
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = String(searchParams.get("status") || "").toUpperCase();
  const search = String(searchParams.get("search") || "").trim();

  if (status && !["PENDING", "APPROVED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "Invalid transfer status." }, { status: 400 });
  }

  try {
    const accessibleIds = await getAccessibleWarehouseIds(auth.user);
    const params = [];
    let where = "WHERE 1 = 1";

    if (Array.isArray(accessibleIds)) {
      if (!accessibleIds.length) {
        where += " AND 1 = 0";
      } else {
        const marks = accessibleIds.map(() => "?").join(",");
        where += ` AND wt.source_warehouse_id IN (${marks})
                   AND wt.destination_warehouse_id IN (${marks})`;
        params.push(...accessibleIds, ...accessibleIds);
      }
    }

    if (status) {
      where += " AND wt.status = ?";
      params.push(status);
    }

    if (search) {
      where += " AND (wt.transfer_code LIKE ? OR p.sku LIKE ? OR p.name LIKE ?)";
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const result = await pool.query(
      `SELECT wt.*, p.sku, p.name AS product_name,
              sw.name AS source_warehouse, dw.name AS destination_warehouse,
              sb.code AS source_bin_code, db.code AS destination_bin_code,
              requester.full_name AS requested_by_name,
              reviewer.full_name AS reviewed_by_name
       FROM warehouse_transfers wt
       JOIN inventory_products p ON p.id = wt.product_id
       JOIN warehouses sw ON sw.id = wt.source_warehouse_id
       JOIN warehouses dw ON dw.id = wt.destination_warehouse_id
       LEFT JOIN warehouse_bins sb ON sb.id = wt.source_bin_id
       LEFT JOIN warehouse_bins db ON db.id = wt.destination_bin_id
       LEFT JOIN users requester ON requester.id = wt.requested_by
       LEFT JOIN users reviewer ON reviewer.id = wt.reviewed_by
       ${where}
       ORDER BY wt.requested_at DESC, wt.id DESC`,
      params
    );

    return NextResponse.json({
      transfers: result.rows || [],
      total: result.rows?.length || 0
    });
  } catch (error) {
    console.error("Warehouse transfer history error:", error);
    return NextResponse.json({ error: "Failed to load warehouse transfers." }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = await requirePermission("inventory", "create");
  if (auth.response) return auth.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const user = auth.user;
  const productId = Number(body.productId);
  const sourceWarehouseId = Number(body.sourceWarehouseId);
  const destinationWarehouseId = Number(body.destinationWarehouseId);
  const quantity = Number(body.quantity);
  const sourceBinId = body.sourceBinId ? Number(body.sourceBinId) : null;
  const destinationBinId = body.destinationBinId ? Number(body.destinationBinId) : null;
  const notes = String(body.notes || "").trim();

  if (
    !Number.isInteger(productId) || productId <= 0 ||
    !Number.isInteger(sourceWarehouseId) || sourceWarehouseId <= 0 ||
    !Number.isInteger(destinationWarehouseId) || destinationWarehouseId <= 0 ||
    sourceWarehouseId === destinationWarehouseId ||
    !Number.isFinite(quantity) || quantity <= 0 ||
    !/^\d+(\.\d{1,3})?$/.test(String(body.quantity)) ||
    sourceBinId === null || destinationBinId === null ||
    (sourceBinId !== null && (!Number.isInteger(sourceBinId) || sourceBinId <= 0)) ||
    (destinationBinId !== null && (!Number.isInteger(destinationBinId) || destinationBinId <= 0))
  ) {
    return NextResponse.json({ error: "Invalid product, warehouse, bin, or quantity." }, { status: 400 });
  }

  const sourceAccess = await requireWarehouseAccess(user, sourceWarehouseId);
  if (sourceAccess) return sourceAccess;
  const destinationAccess = await requireWarehouseAccess(user, destinationWarehouseId);
  if (destinationAccess) return destinationAccess;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const product = await client.query(
      "SELECT id FROM inventory_products WHERE id = ? AND is_active = 1 FOR UPDATE",
      [productId]
    );
    if (!product.rows?.[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Active product not found." }, { status: 404 });
    }

    const warehouses = await client.query(
      "SELECT id FROM warehouses WHERE id IN (?, ?) AND is_active = 1 ORDER BY id FOR UPDATE",
      [sourceWarehouseId, destinationWarehouseId]
    );
    if ((warehouses.rows || []).length !== 2) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "One or both warehouses are inactive." }, { status: 400 });
    }

    const stock = await client.query(
      `SELECT quantity_available FROM inventory_stock
       WHERE product_id = ? AND warehouse_id = ? FOR UPDATE`,
      [productId, sourceWarehouseId]
    );
    if (Number(stock.rows?.[0]?.quantity_available ?? 0) < quantity) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Insufficient available source stock." }, { status: 409 });
    }

    if (sourceBinId !== null) {
      const bins = await client.query(
        `SELECT sb.id, ibs.quantity
         FROM warehouse_bins sb
         JOIN warehouse_racks sr ON sr.id = sb.rack_id
         JOIN warehouse_bins db ON db.id = ?
         JOIN warehouse_racks dr ON dr.id = db.rack_id
         LEFT JOIN inventory_bin_stock ibs
           ON ibs.bin_id = sb.id AND ibs.product_id = ? AND ibs.warehouse_id = ?
         WHERE sb.id = ? AND sr.warehouse_id = ?
           AND db.is_active = 1 AND dr.is_active = 1
           AND dr.warehouse_id = ?
           AND sb.is_active = 1 AND sr.is_active = 1
         FOR UPDATE`,
        [destinationBinId, productId, sourceWarehouseId, sourceBinId,
         sourceWarehouseId, destinationWarehouseId]
      );

      if (!bins.rows?.[0]) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Selected bins are invalid or inactive." }, { status: 400 });
      }

      if (Number(bins.rows[0].quantity || 0) < quantity) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Insufficient quantity in the selected source bin." }, { status: 409 });
      }
    }

    const transferReference = randomUUID();
    const transferCode = `TRF-${Date.now()}-${transferReference.slice(0, 8).toUpperCase()}`;

    const inserted = await client.query(
      `INSERT INTO warehouse_transfers
       (transfer_reference, transfer_code, product_id,
        source_warehouse_id, destination_warehouse_id,
        source_bin_id, destination_bin_id, quantity,
        status, notes, requested_by, requested_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, NOW())`,
      [transferReference, transferCode, productId,
       sourceWarehouseId, destinationWarehouseId,
       sourceBinId, destinationBinId, quantity, notes || null, user.id]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
       VALUES (?, ?, ?, ?, ?)`,
      [user.id, "WAREHOUSE_TRANSFER_REQUESTED", "warehouse_transfers",
       inserted.insertId, JSON.stringify({
         transfer_code: transferCode, product_id: productId,
         source_warehouse_id: sourceWarehouseId,
         destination_warehouse_id: destinationWarehouseId,
         source_bin_id: sourceBinId, destination_bin_id: destinationBinId,
         quantity
       })]
    );

    await client.query("COMMIT");
    return NextResponse.json({
      message: "Warehouse transfer request created.",
      transferId: inserted.insertId,
      transferCode
    }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Warehouse transfer request error:", error);
    return NextResponse.json({ error: "Failed to create warehouse transfer request." }, { status: 500 });
  } finally {
    client.release();
  }
}

