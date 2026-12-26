
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

const fail = (message, status = 400) =>
  NextResponse.json({ success: false, error: message }, { status });

async function getId(context) {
  const params = await context.params;
  const id = Number(params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PUT(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access?.response) return access.response;

    const id = await getId(context);
    if (!id) return fail("Invalid customer ID.");

    const body = await request.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();

    if (!name) return fail("Customer name is required.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("Enter a valid email address.");
    }

    const result = await pool.query(
      `UPDATE customers
       SET name = ?, phone = ?, email = ?, address = ?, city = ?
       WHERE id = ?`,
      [
        name,
        phone || null,
        email || null,
        address || null,
        city || null,
        id,
      ]
    );

    if (!result.rowCount) return fail("Customer not found.", 404);

    const saved = await pool.query(
      `SELECT id, name, phone, email, address, city,
              is_active, created_at, updated_at
       FROM customers WHERE id = ?`,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: "Customer updated successfully.",
      customer: saved.rows?.[0],
    });
  } catch (error) {
    console.error("PUT customer error:", error);
    return fail("Unable to update customer.", 500);
  }
}

export async function PATCH(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access?.response) return access.response;

    const id = await getId(context);
    if (!id) return fail("Invalid customer ID.");

    const body = await request.json();
    const isActive = body.is_active;

    if (isActive !== true && isActive !== false) {
      return fail("A valid active status is required.");
    }

    const result = await pool.query(
      "UPDATE customers SET is_active = ? WHERE id = ?",
      [isActive ? 1 : 0, id]
    );

    if (!result.rowCount) return fail("Customer not found.", 404);

    return NextResponse.json({
      success: true,
      message: isActive ? "Customer activated." : "Customer deactivated.",
    });
  } catch (error) {
    console.error("PATCH customer error:", error);
    return fail("Unable to update customer status.", 500);
  }
}
