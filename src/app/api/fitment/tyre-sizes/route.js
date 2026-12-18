import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

function errorResponse(error, message) {
  console.error("Tyre fitment API error:", error);
  return NextResponse.json(
    {
      success: false,
      message: error?.code === "ER_DUP_ENTRY"
        ? "This tyre size and fitment type already exist for this variant."
        : message,
    },
    { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 }
  );
}

export async function GET(request) {
  try {
    const access = await requirePermission("fitment", "view");
    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);
    const variantId = searchParams.get("variantId");

    let sql = `
      SELECT
        f.*,
        v.variant_name,
        v.year_start,
        v.year_end,
        m.name AS model_name,
        b.name AS manufacturer_name,
        p.sku AS product_sku,
        p.name AS product_name
      FROM vehicle_fitments f
      JOIN vehicle_variants v ON v.id = f.variant_id
      JOIN vehicle_models m ON m.id = v.model_id
      JOIN vehicle_manufacturers b ON b.id = m.manufacturer_id
      LEFT JOIN inventory_products p ON p.id = f.product_id
    `;

    const params = [];

    if (variantId) {
      const id = Number(variantId);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid variant ID." },
          { status: 400 }
        );
      }

      sql += " WHERE f.variant_id = ?";
      params.push(id);
    }

    sql += " ORDER BY b.name, m.name, v.year_start DESC, f.tyre_size";

    const result = await pool.query(sql, params);

    return NextResponse.json({
      success: true,
      fitments: result.rows,
    });
  } catch (error) {
    return errorResponse(error, "Unable to load tyre fitments.");
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("fitment", "create");
    if (access.response) return access.response;

    const body = await request.json();

    const variantId = Number(body.variant_id);
    const tyreSize = String(body.tyre_size || "").trim().toUpperCase();
    const width = Number(body.width);
    const aspectRatio = Number(body.aspect_ratio);
    const rimDiameter = Number(body.rim_diameter);
    const fitmentType = String(body.fitment_type || "OE").toUpperCase();
    const notes = String(body.notes || "").trim();

    const productId = body.product_id == null || body.product_id === ""
      ? null
      : Number(body.product_id);

    const validationErrors = [];

    if (!Number.isSafeInteger(variantId) || variantId <= 0) validationErrors.push("variant_id");
    if (!/^[0-9]{3}\/[0-9]{2,3}R[0-9]{2}(?:\.[0-9])?$/.test(tyreSize)) validationErrors.push("tyre_size");
    if (!Number.isInteger(width) || width < 100 || width > 400) validationErrors.push("width");
    if (!Number.isInteger(aspectRatio) || aspectRatio < 20 || aspectRatio > 100) validationErrors.push("aspect_ratio");
    if (!Number.isFinite(rimDiameter) || rimDiameter < 10 || rimDiameter > 30) validationErrors.push("rim_diameter");
    if (!["OE", "ALTERNATIVE"].includes(fitmentType)) validationErrors.push("fitment_type");
    if (notes.length > 5000) validationErrors.push("notes");
    if (productId !== null && (!Number.isSafeInteger(productId) || productId <= 0)) validationErrors.push("product_id");

    if (validationErrors.length) {
      return NextResponse.json(
        { success: false, message: "Invalid tyre fitment details.", invalid_fields: validationErrors, received: { variant_id: body.variant_id, tyre_size: body.tyre_size, width: body.width, aspect_ratio: body.aspect_ratio, rim_diameter: body.rim_diameter, fitment_type: body.fitment_type } },
        { status: 400 }
      );
    }

    const variant = await pool.query(
      "SELECT id FROM vehicle_variants WHERE id = ? AND is_active = 1",
      [variantId]
    );

    if (!variant.rows.length) {
      return NextResponse.json(
        { success: false, message: "Active vehicle variant not found." },
        { status: 404 }
      );
    }

    if (productId !== null) {
      const product = await pool.query(
        "SELECT id FROM inventory_products WHERE id = ? AND is_active = 1",
        [productId]
      );

      if (!product.rows.length) {
        return NextResponse.json(
          { success: false, message: "Active inventory product not found." },
          { status: 404 }
        );
      }
    }

    const result = await pool.query(`
      INSERT INTO vehicle_fitments
        (variant_id, tyre_size, width, aspect_ratio, rim_diameter,
         fitment_type, is_approved, product_id, notes,
         created_by, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `, [
      variantId,
      tyreSize,
      width,
      aspectRatio,
      rimDiameter,
      fitmentType,
      productId,
      notes || null,
      access.user.id,
      access.user.id,
    ]);

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_TYRE_SIZE_CREATED', 'vehicle_fitment', ?, ?)
    `, [
      access.user.id,
      result.insertId,
      JSON.stringify({ variantId, tyreSize, fitmentType, productId }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Tyre fitment created. Approval is required before it is approved.",
      id: result.insertId,
    }, { status: 201 });

  } catch (error) {
    return errorResponse(error, "Unable to create tyre fitment.");
  }
}