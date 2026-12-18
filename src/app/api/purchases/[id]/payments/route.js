
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { requireWarehouseAccess } from "@/lib/warehouse-access";

const fail = (message, status = 400) =>
  NextResponse.json({ error: message }, { status });

function validId(value) {
  return /^\d+$/.test(String(value ?? "")) && Number(value) > 0;
}

function cents(value) {
  const str = String(value ?? "").trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(str)) return null;

  const [whole, decimal = ""] = str.split(".");
  return Number(whole) * 100 + Number((decimal + "00").slice(0, 2));
}

function amount(centsValue) {
  return (centsValue / 100).toFixed(2);
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""));
}

export async function GET(request, { params }) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const { id } = await params;
    if (!validId(id)) return fail("Invalid purchase ID.");

    const purchaseResult = await pool.query(
      `SELECT id, warehouse_id
       FROM inventory_purchases
       WHERE id = ?`,
      [id]
    );

    if (!purchaseResult.rows.length) return fail("Purchase not found.", 404);

    const warehouseAccess = await requireWarehouseAccess(
      access.user,
      purchaseResult.rows[0].warehouse_id
    );
    if (warehouseAccess) return warehouseAccess;

    const result = await pool.query(
      `SELECT id, payment_date, amount, payment_method,
              reference, notes, created_at
       FROM inventory_purchase_payments
       WHERE purchase_id = ?
       ORDER BY payment_date DESC, id DESC`,
      [id]
    );

    return NextResponse.json({ payments: result.rows });
  } catch (error) {
    console.error("PURCHASE PAYMENTS GET:", error);
    return fail("Unable to load payments.", 500);
  }
}

export async function POST(request, { params }) {
  const access = await requirePermission("inventory", "create");
  if (access.response) return access.response;

  const { id } = await params;
  if (!validId(id)) return fail("Invalid purchase ID.");

  let conn;

  try {
    const body = await request.json();

    const paymentDate = body.paymentDate;
    const paymentAmount = cents(body.amount);
    const paymentMethod = String(body.paymentMethod || "").trim();
    const reference = String(body.reference || "").trim() || null;
    const notes = String(body.notes || "").trim() || null;

    if (!validDate(paymentDate)) return fail("Enter a valid payment date.");
    if (paymentAmount === null || paymentAmount <= 0) {
      return fail("Payment amount must be greater than zero.");
    }
    if (!paymentMethod || paymentMethod.length > 40) {
      return fail("Select a valid payment method.");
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

    if (purchase.status !== "CONFIRMED") {
      await conn.query("ROLLBACK");
      return fail("Payments can only be added to confirmed purchases.");
    }

    const currentPaid = cents(purchase.amount_paid);
    const total = cents(purchase.grand_total);
    const newPaid = currentPaid + paymentAmount;

    if (newPaid > total) {
      await conn.query("ROLLBACK");
      return fail("Payment exceeds the outstanding purchase balance.");
    }

    await conn.query(
      `INSERT INTO inventory_purchase_payments
        (purchase_id, payment_date, amount, payment_method,
         reference, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        paymentDate,
        amount(paymentAmount),
        paymentMethod,
        reference,
        notes,
        access.user.id,
      ]
    );

    const balance = total - newPaid;
    const paymentStatus =
      balance === 0 ? "PAID" : newPaid > 0 ? "PARTIAL" : "UNPAID";

    await conn.query(
      `UPDATE inventory_purchases
       SET amount_paid = ?,
           balance_due = ?,
           payment_status = ?,
           updated_by = ?,
           updated_at = CURRENT_TIMESTAMP(3)
       WHERE id = ?`,
      [
        amount(newPaid),
        amount(balance),
        paymentStatus,
        access.user.id,
        id,
      ]
    );

    await conn.query(
      `INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
       VALUES (?, 'PURCHASE_PAYMENT_ADDED', 'PURCHASE', ?, ?)`,
      [
        access.user.id,
        String(id),
        JSON.stringify({
          paymentAmount: amount(paymentAmount),
          amountPaid: amount(newPaid),
          balanceDue: amount(balance),
          paymentStatus,
        }),
      ]
    );

    await conn.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Supplier payment recorded successfully.",
      amountPaid: amount(newPaid),
      balanceDue: amount(balance),
      paymentStatus,
    });
  } catch (error) {
    if (conn) {
      try {
        await conn.query("ROLLBACK");
      } catch {}
    }

    console.error("PURCHASE PAYMENT POST:", error);
    return fail(error.message || "Unable to record payment.", 500);
  } finally {
    conn?.release();
  }
}
