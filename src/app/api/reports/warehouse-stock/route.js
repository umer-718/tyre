import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

export async function GET(request) {
  try {
    const auth = await requirePermission("inventory", "view");
    if (auth.response) return auth.response;

    const { searchParams } = new URL(request.url);
    const warehouseId = searchParams.get("warehouseId");
    const search = (searchParams.get("search") || "").trim();

    const accessibleIds = await getAccessibleWarehouseIds(auth.user);

    if (
      warehouseId &&
      accessibleIds !== null &&
      !accessibleIds.map(String).includes(String(warehouseId))
    ) {
      return NextResponse.json(
        { success: false, message: "You do not have access to this warehouse." },
        { status: 403 }
      );
    }

    const conditions = ["p.is_active = 1", "w.is_active = 1"];
    const params = [];

    if (accessibleIds !== null) {
      if (!accessibleIds.length) {
        return NextResponse.json({
          success: true,
          rows: [],
          totals: {
            products: 0, warehouses: 0, onHand: 0,
            reserved: 0, available: 0
          }
        });
      }

      conditions.push(`w.id IN (${accessibleIds.map(() => "?").join(",")})`);
      params.push(...accessibleIds);
    }

    if (warehouseId) {
      conditions.push("w.id = ?");
      params.push(warehouseId);
    }

    if (search) {
      conditions.push("(p.sku LIKE ? OR p.name LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    const result = await pool.query(
      `SELECT
         p.id AS product_id,
         p.sku,
         p.name AS product_name,
         w.id AS warehouse_id,
         w.name AS warehouse_name,
         w.code AS warehouse_code,
         COALESCE(s.quantity_on_hand, 0) AS quantity_on_hand,
         COALESCE(s.quantity_reserved, 0) AS quantity_reserved,
         COALESCE(s.quantity_available, 0) AS quantity_available,
         COALESCE(bs.allocated_quantity, 0) AS allocated_quantity,
         GREATEST(
           COALESCE(s.quantity_on_hand, 0) -
           COALESCE(bs.allocated_quantity, 0), 0
         ) AS unallocated_quantity,
         GREATEST(
           COALESCE(bs.allocated_quantity, 0) -
           COALESCE(s.quantity_on_hand, 0), 0
         ) AS overallocated_quantity,
         COALESCE(bs.bin_locations, JSON_ARRAY()) AS bin_locations
       FROM inventory_products p
       CROSS JOIN warehouses w
       LEFT JOIN inventory_stock s
         ON s.product_id = p.id AND s.warehouse_id = w.id
       LEFT JOIN (
         SELECT
           ibs.product_id,
           ibs.warehouse_id,
           SUM(ibs.quantity) AS allocated_quantity,
           JSON_ARRAYAGG(JSON_OBJECT(
             'rack', r.code,
             'bin', b.code,
             'quantity', ibs.quantity
           )) AS bin_locations
         FROM inventory_bin_stock ibs
         JOIN warehouse_bins b ON b.id = ibs.bin_id
         JOIN warehouse_racks r ON r.id = b.rack_id
         GROUP BY ibs.product_id, ibs.warehouse_id
       ) bs
         ON bs.product_id = p.id AND bs.warehouse_id = w.id
       WHERE ${conditions.join(" AND ")}
       ORDER BY p.sku, w.name`,
      params
    );

    const rows = result.rows;

    const totals = rows.reduce((acc, row) => {
      acc.onHand += Number(row.quantity_on_hand || 0);
      acc.reserved += Number(row.quantity_reserved || 0);
      acc.available += Number(row.quantity_available || 0);
      return acc;
    }, {
      products: new Set(rows.map(row => String(row.product_id))).size,
      warehouses: new Set(rows.map(row => String(row.warehouse_id))).size,
      onHand: 0,
      reserved: 0,
      available: 0
    });

    return NextResponse.json({ success: true, rows, totals });
  } catch (error) {
    console.error("Warehouse stock report error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to generate warehouse stock report." },
      { status: 500 }
    );
  }
}