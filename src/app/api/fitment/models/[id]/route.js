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
        { success: false, message: "Invalid model ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const manufacturerId = Number(body.manufacturer_id);
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();

    if (!Number.isSafeInteger(manufacturerId) || manufacturerId <= 0 ||
        !name || name.length > 150 || description.length > 10000) {
      return NextResponse.json(
        { success: false, message: "Invalid model ." },
        { status: 400 }
      );
    }

    const result = await pool.query(`
      UPDATE vehicle_models
      SET manufacturer_id = ?, name = ?, description = ?
      WHERE id = ?
    `, [manufacturerId, name, description || null, id]);

    if (!result.affectedRows) {
      return NextResponse.json(
        { success: false, message: "Vehicle model not found." },
        { status: 404 }
      );
    }

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, )
      VALUES (?, 'FITMENT_MODEL_UPDATED', 'vehicle_model', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({ manufacturerId, name }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Vehicle model updated successfully.",
    });
  } catch (error) {
    console.error("Fitment models PUT error:", error);
    return NextResponse.json(
      { success: false, message: error?.code === "ER_DUP_ENTRY"
        ? "This model already exists for the manufacturer."
        : "Unable to update vehicle model." },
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
        { success: false, message: "Invalid model ID." },
        { status: 400 }
      );
    }

    const existing = await pool.query(
      "SELECT id, name FROM vehicle_models WHERE id = ?",
      [id]
    );

    if (!existing.rows.length) {
      return NextResponse.json(
        { success: false, message: "Vehicle model not found." },
        { status: 404 }
      );
    }

    const variants = await pool.query(
      "SELECT COUNT(*) AS total FROM vehicle_variants WHERE model_id = ?",
      [id]
    );

    if (Number(variants.rows[0].total) > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot delete a model with existing variants. Deactivate it instead.",
        },
        { status: 409 }
      );
    }

    await pool.query("DELETE FROM vehicle_models WHERE id = ?", [id]);

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, )
      VALUES (?, 'FITMENT_MODEL_DELETED', 'vehicle_model', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({ name: existing.rows[0].name }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Vehicle model deleted successfully.",
    });
  } catch (error) {
    console.error("Fitment models DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete vehicle model." },
      { status: 500 }
    );
  }
}