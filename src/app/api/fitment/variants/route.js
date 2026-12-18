import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const access = await requirePermission("fitment", "view");
    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);
    const modelId = searchParams.get("modelId");

    let sql = `
      SELECT
        v.*,
        m.name AS model_name,
        b.name AS manufacturer_name,
        COUNT(DISTINCT f.id) AS fitment_count
      FROM vehicle_variants v
      JOIN vehicle_models m ON m.id = v.model_id
      JOIN vehicle_manufacturers b ON b.id = m.manufacturer_id
      LEFT JOIN vehicle_fitments f ON f.variant_id = v.id
    `;

    const params = [];

    if (modelId) {
      const parsedId = Number(modelId);
      if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid model ID." },
          { status: 400 }
        );
      }

      sql += " WHERE v.model_id = ?";
      params.push(parsedId);
    }

    sql += " GROUP BY v.id ORDER BY m.name, v.year_start DESC, v.variant_name";

    const result = await pool.query(sql, params);

    return NextResponse.json({
      success: true,
      variants: result.rows,
    });
  } catch (error) {
    console.error("Fitment variants GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load vehicle variants." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("fitment", "create");
    if (access.response) return access.response;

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
      INSERT INTO vehicle_variants
        (model_id, variant_name, year_start, year_end,
         engine, body_type, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      modelId,
      variantName,
      yearStart,
      yearEnd,
      engine || null,
      bodyType || null,
      description || null,
    ]);

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_VARIANT_CREATED', 'vehicle_variant', ?, ?)
    `, [
      access.user.id,
      result.insertId,
      JSON.stringify({ modelId, variantName, yearStart, yearEnd }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Vehicle variant created successfully.",
      id: result.insertId,
    }, { status: 201 });

  } catch (error) {
    console.error("Fitment variants POST error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.code === "ER_DUP_ENTRY"
          ? "This variant already exists for the selected model and year."
          : "Unable to create vehicle variant.",
      },
      { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 }
    );
  }
}