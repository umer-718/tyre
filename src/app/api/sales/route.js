import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const result = await pool.query(
  `SELECT
     p.id,
     p.sku,
     p.name,
     p.barcode,
     p.regular_price,
     p.currency,
     COALESCE(pp.retail_price, p.regular_price, 0) AS retail_price,
     pp.sale_price,
     pp.sale_start_date,
     pp.sale_end_date,
     CASE
       WHEN pp.sale_price IS NOT NULL
        AND (
          pp.sale_start_date IS NULL
          OR pp.sale_start_date <= CURDATE()
        )
        AND (
          pp.sale_end_date IS NULL
          OR pp.sale_end_date >= CURDATE()
        )
       THEN pp.sale_price
       ELSE NULL
     END AS active_sale_price
   FROM inventory_products p
   LEFT JOIN product_prices pp
     ON pp.product_id = p.id
    AND pp.is_active = TRUE
   WHERE p.is_active = 1
   ORDER BY p.name ASC, p.id DESC`
);

    return NextResponse.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error("Sales dashboard GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load Sales dashboard products.",
      },
      { status: 500 }
    );
  }
}