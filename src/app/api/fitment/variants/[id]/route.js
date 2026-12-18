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
        { success: false, message: "Invalid variant ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    const modelId = Number(body.model_id);
    const variantName = String(body.variant_name || "").trim();
    const yearStart = Number(body.year_start);
    const yearEnd = body.year_end === "" || body.year_end == null
      ? null
      : Number(body.year_end);

    const engine = String(body.engine || "").trim();
    const bodyType = String(body.body_type || "").trim();
    const description = String(body.description || "").trim();

    if (
      !Number.isSafeInteger(modelId) || modelId <= 0 ||
      !variantName || variantName.length > 150 ||
      !Number.isInteger(yearStart) || yearStart < 1886 || yearStart > 2155 ||
      (yearEnd !== null &&
        (!Number.isInteger(yearEnd) || yearEnd < yearStart || yearEnd > 2155)) ||
      engine.length > 100 ||
      bodyType.length > 100 ||
      description.length > 10000
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid vehicle variant details." },
        { status: 400 }
      );
    }

    const model = await pool.query(
      "SELECT id FROM vehicle_models WHERE id = ? AND is_active = 1",
      [modelId]
    );

    if (!model.rows.length) {
      return NextResponse.json(
        { success: false, message: "Active vehicle model not found." },
        { status: 404 }
      );
    }

    const result = await pool.query(`
      UPDATE vehicle_variants
      SET model_id = ?, variant_name = ?, year_start = ?,
          year_end = ?, engine = ?, body_type = ?, description = ?
      WHERE id = ?
    `, [
      modelId,
      variantName,
      yearStart,
      yearEnd,
      engine || null,
      bodyType || null,
      description || null,
      id,
    ]);

    if (!result.affectedRows) {
      const exists = await pool.query(
        "SELECT id FROM vehicle_variants WHERE id = ?",
        [id]
      );

      if (!exists.rows.length) {
        return NextResponse.json(
          { success: false, message: "Vehicle variant not found." },
          { status: 404 }
        );
      }
    }

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_VARIANT_UPDATED', 'vehicle_variant', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({ modelId, variantName, yearStart, yearEnd }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Vehicle variant updated successfully.",
    });

  } catch (error) {
    console.error("Fitment variants PUT error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.code === "ER_DUP_ENTRY"
          ? "This variant already exists for the selected model and year."
          : "Unable to update vehicle variant.",
      },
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
        { success: false, message: "Invalid variant ID." },
        { status: 400 }
      );
    }

    const existing = await pool.query(
      "SELECT id, variant_name FROM vehicle_variants WHERE id = ?",
      [id]
    );

    if (!existing.rows.length) {
      return NextResponse.json(
        { success: false, message: "Vehicle variant not found." },
        { status: 404 }
      );
    }

    const fitments = await pool.query(
      "SELECT COUNT(*) AS total FROM vehicle_fitments WHERE variant_id = ?",
      [id]
    );

    if (Number(fitments.rows[0].total) > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Cannot delete a variant with existing tyre fitments. Deactivate it instead.",
        },
        { status: 409 }
      );
    }

    await pool.query(
      "DELETE FROM vehicle_variants WHERE id = ?",
      [id]
    );

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_VARIANT_DELETED', 'vehicle_variant', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({ variantName: existing.rows[0].variant_name }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Vehicle variant deleted successfully.",
    });

  } catch (error) {
    console.error("Fitment variants DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete vehicle variant." },
      { status: 500 }
    );
  }
}