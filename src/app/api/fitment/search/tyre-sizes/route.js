import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const access = await requirePermission("fitment", "view");
    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);

    const variantId = searchParams.get("variantId");
    const modelId = searchParams.get("modelId");
    const manufacturerId = searchParams.get("manufacturerId");

    if (!variantId && !modelId && !manufacturerId) {
      return NextResponse.json(
        {
          success: false,
          message: "Provide variantId, modelId or manufacturerId.",
        },
        { status: 400 }
      );
    }

    let sql = `
      SELECT
        b.id AS manufacturer_id,
        b.name AS manufacturer_name,
        m.id AS model_id,
        m.name AS model_name,
        v.id AS variant_id,
        v.variant_name,
        v.year_start,
        v.year_end,
        f.id AS fitment_id,
        f.tyre_size,
        f.width,
        f.aspect_ratio,
        f.rim_diameter,
        f.fitment_type,
        f.is_approved,
        f.product_id,
        p.sku AS product_sku,
        p.name AS product_name,
        COALESCE(stock.available_stock, 0) AS available_stock
      FROM vehicle_fitments f
      JOIN vehicle_variants v ON v.id = f.variant_id
      JOIN vehicle_models m ON m.id = v.model_id
      JOIN vehicle_manufacturers b ON b.id = m.manufacturer_id
      LEFT JOIN inventory_products p
        ON p.id = f.product_id AND p.is_active = 1
      LEFT JOIN (
        SELECT product_id, SUM(quantity_available) AS available_stock
        FROM inventory_stock
        GROUP BY product_id
      ) stock ON stock.product_id = f.product_id
      WHERE f.is_active = 1
        AND f.is_approved = 1
        AND v.is_active = 1
        AND m.is_active = 1
        AND b.is_active = 1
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
      sql += " AND v.id = ?";
      params.push(id);
    }

    if (modelId) {
      const id = Number(modelId);
      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid model ID." },
          { status: 400 }
        );
      }
      sql += " AND m.id = ?";
      params.push(id);
    }

    if (manufacturerId) {
      const id = Number(manufacturerId);
      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid manufacturer ID." },
          { status: 400 }
        );
      }
      sql += " AND b.id = ?";
      params.push(id);
    }

    sql += `
      ORDER BY
        b.name, m.name, v.year_start DESC,
        CASE WHEN f.fitment_type = 'OE' THEN 0 ELSE 1 END,
        f.tyre_size
    `;

    const result = await pool.query(sql, params);

    return NextResponse.json({
      success: true,
      total: result.rows.length,
      fitments: result.rows,
    });

  } catch (error) {
    console.error("Vehicle tyre-size lookup error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to find compatible tyre sizes." },
      { status: 500 }
    );
  }
}