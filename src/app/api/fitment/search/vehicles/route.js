import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const access = await requirePermission("fitment", "view");
    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);
    const tyreSize = String(searchParams.get("tyreSize") || "")
      .trim().toUpperCase();

    const yearValue = searchParams.get("year");
    const year = yearValue ? Number(yearValue) : null;

    if (!/^[0-9]{3}\/[0-9]{2,3}R[0-9]{2}(?:\.[0-9])?$/.test(tyreSize)) {
      return NextResponse.json(
        { success: false, message: "Enter a valid tyre size, e.g. 205/55R16." },
        { status: 400 }
      );
    }

    if (year !== null &&
        (!Number.isInteger(year) || year < 1886 || year > 2155)) {
      return NextResponse.json(
        { success: false, message: "Invalid vehicle year." },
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
      WHERE f.tyre_size = ?
        AND f.is_active = 1
        AND f.is_approved = 1
        AND v.is_active = 1
        AND m.is_active = 1
        AND b.is_active = 1
    `;

    const params = [tyreSize];

    if (year !== null) {
      sql += " AND v.year_start <= ? AND (v.year_end IS NULL OR v.year_end >= ?)";
      params.push(year, year);
    }

    sql += `
      ORDER BY b.name, m.name, v.year_start DESC, f.fitment_type
    `;

    const result = await pool.query(sql, params);

    return NextResponse.json({
      success: true,
      tyreSize,
      total: result.rows.length,
      vehicles: result.rows,
    });

  } catch (error) {
    console.error("Vehicle tyre-size search error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to search compatible vehicles." },
      { status: 500 }
    );
  }
}