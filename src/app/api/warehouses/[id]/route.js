import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function PATCH(request, { params }) {
  try {
    const access = await requirePermission("warehouses", "update");
    if (access.response) return access.response;

    const { id } = await params;

    if (!/^\d+$/.test(String(id))) {
      return NextResponse.json(
        { success: false, message: "Invalid warehouse ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const fields = [];
    const values = [];

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name || name.length > 150) {
        return NextResponse.json(
          { success: false, message: "Invalid warehouse name." },
          { status: 400 }
        );
      }
      values.push(name);
      fields.push(`name = $${values.length}`);
    }

    if (body.code !== undefined) {
      const code = String(body.code).trim().toUpperCase();
      if (!/^[A-Z0-9_-]{2,30}$/.test(code)) {
        return NextResponse.json(
          { success: false, message: "Invalid warehouse code." },
          { status: 400 }
        );
      }
      values.push(code);
      fields.push(`code = $${values.length}`);
    }

    if (body.address !== undefined) {
      values.push(String(body.address).trim() || null);
      fields.push(`address = $${values.length}`);
    }

    if (body.is_active !== undefined) {
      if (typeof body.is_active !== "boolean") {
        return NextResponse.json(
          { success: false, message: "is_active must be true or false." },
          { status: 400 }
        );
      }
      values.push(body.is_active);
      fields.push(`is_active = $${values.length}`);
    }

    if (fields.length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields supplied." },
        { status: 400 }
      );
    }

    values.push(id);

    const result = await pool.query(
      `UPDATE warehouses
       SET ${fields.join(", ")}
       WHERE id = $${values.length}`,
      values
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Warehouse not found." },
        { status: 404 }
      );
    }

    const warehouseResult = await pool.query(
      `SELECT id, name, code, address, is_active, created_at
       FROM warehouses
       WHERE id = $1`,
      [id]
    );

    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'WAREHOUSE_UPDATED', 'warehouse', $2, $3)`,
      [access.user.id, id, JSON.stringify(body)]
    );

    return NextResponse.json({
      success: true,
      message: "Warehouse updated successfully.",
      warehouse: warehouseResult.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "That warehouse code is already in use." },
        { status: 409 }
      );
    }

    console.error("Warehouse PATCH error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update warehouse." },
      { status: 500 }
    );
  }
}
