import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

async function getId(context) {
  const params = await context.params;
  const id = Number(params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PUT(request, context) {
  try {
    const access = await requirePermission("fitment", "update");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid manufacturer ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const country = String(body.country || "").trim();
    const description = String(body.description || "").trim();

    if (!name || name.length > 150 ||
        country.length > 100 || description.length > 10000) {
      return NextResponse.json(
        { success: false, message: "Invalid manufacturer details." },
        { status: 400 }
      );
    }

    const result = await pool.query(`
      UPDATE vehicle_manufacturers
      SET name = ?, country = ?, description = ?
      WHERE id = ?
    `, [name, country || null, description || null, id]);

    if (!result.affectedRows) {
      return NextResponse.json(
        { success: false, message: "Manufacturer not found." },
        { status: 404 }
      );
    }

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_MANUFACTURER_UPDATED',
        'vehicle_manufacturer', ?, ?)
    `, [access.user.id, id, JSON.stringify({ name, country })]);

    return NextResponse.json({
      success: true,
      message: "Manufacturer updated successfully.",
    });
  } catch (error) {
    console.error("Manufacturer PUT error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update manufacturer." },
      { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 }
    );
  }
}

export async function DELETE(request, context) {
  try {
    const access = await requirePermission("fitment", "delete");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid manufacturer ID." },
        { status: 400 }
      );
    }

    const existing = await pool.query(
      "SELECT id, name FROM vehicle_manufacturers WHERE id = ?",
      [id]
    );

    if (!existing.rows.length) {
      return NextResponse.json(
        { success: false, message: "Manufacturer not found." },
        { status: 404 }
      );
    }

    const models = await pool.query(
      "SELECT COUNT(*) AS total FROM vehicle_models WHERE manufacturer_id = ?",
      [id]
    );

    if (Number(models.rows[0].total) > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot delete manufacturer with existing models. Deactivate it instead.",
        },
        { status: 409 }
      );
    }

    await pool.query(
      "DELETE FROM vehicle_manufacturers WHERE id = ?",
      [id]
    );

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_MANUFACTURER_DELETED',
        'vehicle_manufacturer', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({ name: existing.rows[0].name }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Manufacturer deleted successfully.",
    });
  } catch (error) {
    console.error("Manufacturer DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete manufacturer." },
      { status: 500 }
    );
  }
}