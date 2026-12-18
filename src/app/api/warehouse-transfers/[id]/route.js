import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { requireWarehouseAccess } from "@/lib/warehouse-access";

export async function PATCH(request, context) {
  const auth = await requirePermission("inventory", "approve");
  if (auth.response) return auth.response;

  const user = auth.user;
  const { id } = await context.params;
  const transferId = Number(id);

  if (!Number.isInteger(transferId) || transferId <= 0) {
    return NextResponse.json({ error: "Invalid transfer ID." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const action = String(body.action || "").toUpperCase();
  const reviewNotes = String(body.reviewNotes || "").trim();

  if (!["APPROVE", "REJECT"].includes(action)) {
    return NextResponse.json({ error: "Action must be APPROVE or REJECT." }, { status: 400 });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      "SELECT * FROM warehouse_transfers WHERE id = ? FOR UPDATE",
      [transferId]
    );
    const transfer = result.rows?.[0];

    if (!transfer) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Transfer not found." }, { status: 404 });
    }

    if (transfer.status !== "PENDING") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "This transfer has already been reviewed." }, { status: 409 });
    }

    const sourceAccess = await requireWarehouseAccess(user, transfer.source_warehouse_id);
    if (sourceAccess) {
      await client.query("ROLLBACK");
      return sourceAccess;
    }
    const destinationAccess = await requireWarehouseAccess(user, transfer.destination_warehouse_id);
    if (destinationAccess) {
      await client.query("ROLLBACK");
      return destinationAccess;
    }

    if (action === "REJECT") {
      await client.query(
        `UPDATE warehouse_transfers
         SET status = 'REJECTED', review_notes = ?, reviewed_by = ?, reviewed_at = NOW()
         WHERE id = ?`,
        [reviewNotes || null, user.id, transferId]
      );

      await client.query(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
         VALUES (?, ?, ?, ?, ?)`,
        [user.id, "WAREHOUSE_TRANSFER_REJECTED", "warehouse_transfers",
         transferId, JSON.stringify({ transfer_code: transfer.transfer_code, review_notes: reviewNotes })]
      );

      await client.query("COMMIT");
      return NextResponse.json({ message: "Transfer rejected successfully." });
    }

    await client.query(
      `INSERT IGNORE INTO inventory_stock
       (product_id, warehouse_id, quantity_on_hand, quantity_reserved)
       VALUES (?, ?, 0, 0)`,
      [transfer.product_id, transfer.destination_warehouse_id]
    );

    const stocks = await client.query(
      `SELECT id, warehouse_id, quantity_on_hand, quantity_available
       FROM inventory_stock
       WHERE product_id = ? AND warehouse_id IN (?, ?)
       ORDER BY warehouse_id FOR UPDATE`,
      [transfer.product_id, transfer.source_warehouse_id, transfer.destination_warehouse_id]
    );

    const source = stocks.rows?.find(r => Number(r.warehouse_id) === Number(transfer.source_warehouse_id));
    const destination = stocks.rows?.find(r => Number(r.warehouse_id) === Number(transfer.destination_warehouse_id));
    const quantity = Number(transfer.quantity);

    if (!source || !destination || !Number.isFinite(quantity) || quantity <= 0 ||
        Number(source.quantity_available) < quantity) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Insufficient available stock to approve this transfer." }, { status: 409 });
    }

    if (!transfer.source_bin_id || !transfer.destination_bin_id) {
      throw new Error("Both source and destination rack/bin locations are required.");
    }

    if (transfer.source_bin_id && transfer.destination_bin_id) {
      if (!transfer.source_bin_id || !transfer.destination_bin_id) {
        throw new Error("Both transfer bins must be selected.");
      }

      const binResult = await client.query(
        `SELECT ibs.id, ibs.quantity, sb.id AS source_bin,
                db.id AS destination_bin
         FROM warehouse_bins sb
         JOIN warehouse_racks sr ON sr.id = sb.rack_id
         JOIN warehouse_bins db ON db.id = ?
         JOIN warehouse_racks dr ON dr.id = db.rack_id
         LEFT JOIN inventory_bin_stock ibs
           ON ibs.bin_id = sb.id AND ibs.product_id = ? AND ibs.warehouse_id = ?
         WHERE sb.id = ? AND sb.is_active = 1 AND sr.is_active = 1
           AND sr.warehouse_id = ?
           AND db.is_active = 1 AND dr.is_active = 1
           AND dr.warehouse_id = ?
         FOR UPDATE`,
        [transfer.destination_bin_id, transfer.product_id,
         transfer.source_warehouse_id, transfer.source_bin_id,
         transfer.source_warehouse_id, transfer.destination_warehouse_id]
      );

      const bin = binResult.rows?.[0];
      if (!bin || Number(bin.quantity || 0) < quantity) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Source bin no longer has sufficient stock, or a selected bin is inactive." }, { status: 409 });
      }

      const remaining = Number(bin.quantity) - quantity;
      if (remaining <= 0) {
        await client.query(
          "DELETE FROM inventory_bin_stock WHERE id = ?",
          [bin.id]
        );
      } else {
        await client.query(
          "UPDATE inventory_bin_stock SET quantity = ?, updated_at = NOW() WHERE id = ?",
          [remaining, bin.id]
        );
      }

      await client.query(
        `INSERT INTO inventory_bin_stock (product_id, warehouse_id, bin_id, quantity)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity), updated_at = NOW()`,
        [transfer.product_id, transfer.destination_warehouse_id,
         transfer.destination_bin_id, quantity]
      );
    }

    const sourceBefore = Number(source.quantity_on_hand);
    const destinationBefore = Number(destination.quantity_on_hand);

    await client.query(
      "UPDATE inventory_stock SET quantity_on_hand = quantity_on_hand - ?, updated_at = NOW() WHERE id = ?",
      [quantity, source.id]
    );
    await client.query(
      "UPDATE inventory_stock SET quantity_on_hand = quantity_on_hand + ?, updated_at = NOW() WHERE id = ?",
      [quantity, destination.id]
    );

    await client.query(
      `INSERT INTO inventory_stock_movements
       (product_id, warehouse_id, movement_type, quantity_change,
        quantity_before, quantity_after, reference, transfer_reference, notes, created_by)
       VALUES (?, ?, 'TRANSFER_OUT', ?, ?, ?, ?, ?, ?, ?)`,
      [transfer.product_id, transfer.source_warehouse_id, -quantity,
       sourceBefore, sourceBefore - quantity, transfer.transfer_code,
       transfer.transfer_reference, reviewNotes || transfer.notes || "Warehouse transfer", user.id]
    );

    await client.query(
      `INSERT INTO inventory_stock_movements
       (product_id, warehouse_id, movement_type, quantity_change,
        quantity_before, quantity_after, reference, transfer_reference, notes, created_by)
       VALUES (?, ?, 'TRANSFER_IN', ?, ?, ?, ?, ?, ?, ?)`,
      [transfer.product_id, transfer.destination_warehouse_id, quantity,
       destinationBefore, destinationBefore + quantity, transfer.transfer_code,
       transfer.transfer_reference, reviewNotes || transfer.notes || "Warehouse transfer", user.id]
    );

    await client.query(
      `UPDATE warehouse_transfers
       SET status = 'APPROVED', review_notes = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [reviewNotes || null, user.id, transferId]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
       VALUES (?, ?, ?, ?, ?)`,
      [user.id, "WAREHOUSE_TRANSFER_APPROVED", "warehouse_transfers",
       transferId, JSON.stringify({
         transfer_code: transfer.transfer_code,
         product_id: transfer.product_id,
         source_warehouse_id: transfer.source_warehouse_id,
         destination_warehouse_id: transfer.destination_warehouse_id,
         source_bin_id: transfer.source_bin_id,
         destination_bin_id: transfer.destination_bin_id,
         quantity
       })]
    );

    await client.query("COMMIT");
    return NextResponse.json({ message: "Transfer approved and stock moved successfully." });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Warehouse transfer review error:", error);
    return NextResponse.json({ error: error.message || "Failed to review transfer." }, { status: 500 });
  } finally {
    client.release();
  }
}
