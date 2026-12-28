
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/* =========================================================
   HELPERS
========================================================= */

function toNumber(value) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function parsePositiveInteger(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

function parseBinLocations(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

/* =========================================================
   GET: WAREHOUSE STOCK REPORT

   Returns ONE ROW PER PRODUCT.

   Includes:
   - All active warehouses
   - Active products only
   - Products without stock records
   - Combined stock quantities
   - All warehouse/rack/bin locations
   - Newly created products first

   This endpoint is READ-ONLY.
========================================================= */

export async function GET(request) {
  try {
    /* =====================================================
       AUTHENTICATION
    ===================================================== */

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

    /* =====================================================
       QUERY PARAMETERS
    ===================================================== */

    const { searchParams } = new URL(request.url);

    const search = String(
      searchParams.get("search") || ""
    ).trim();

    const warehouseParam = searchParams.get("warehouseId");

    let warehouseId = null;

    if (warehouseParam) {
      warehouseId = parsePositiveInteger(warehouseParam);

      if (!warehouseId) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid warehouse selection.",
          },
          { status: 400 }
        );
      }
    }

    /* =====================================================
       WAREHOUSE FILTERS

       These filters are used independently inside both
       stock and bin aggregation queries.
    ===================================================== */

    const warehouseCondition = warehouseId
      ? "AND w.id = ?"
      : "";

    const stockValues = warehouseId ? [warehouseId] : [];
    const binValues = warehouseId ? [warehouseId] : [];

    /* =====================================================
       PRODUCT SEARCH
    ===================================================== */

    const productConditions = [
  "p.is_active = 1"
];

const productValues = [];

if (search) {
      productConditions.push(`
        (
          LOWER(COALESCE(p.sku, '')) LIKE LOWER(?)
          OR LOWER(COALESCE(p.name, '')) LIKE LOWER(?)
          OR LOWER(COALESCE(p.brand, '')) LIKE LOWER(?)
          OR LOWER(COALESCE(p.category, '')) LIKE LOWER(?)
        )
      `);

      const searchValue = `%${search}%`;

      productValues.push(
        searchValue,
        searchValue,
        searchValue,
        searchValue
      );
    }

    const productWhere = productConditions.length
      ? `WHERE ${productConditions.join(" AND ")}`
      : "";

    /* =====================================================
       REPORT QUERY

       IMPORTANT:

       1. Products are selected directly from
          inventory_products.

       2. Stock is aggregated by product_id.

       3. Bin locations are aggregated by product_id.

       4. No CROSS JOIN is used.

       Result: one row per product, not one row per
       product/warehouse combination.
    ===================================================== */

    const reportSql = `
      SELECT
        p.id AS product_id,
        p.sku,
        p.name AS product_name,
        p.description,
        p.image_url,
        p.brand,
        p.category,
        p.regular_price,
        p.currency,
        p.is_active,
        p.created_at,
        p.updated_at,

        COALESCE(
          stock_data.quantity_on_hand,
          0
        ) AS quantity_on_hand,

        COALESCE(
          stock_data.quantity_reserved,
          0
        ) AS quantity_reserved,

        COALESCE(
          stock_data.quantity_available,
          0
        ) AS quantity_available,

        COALESCE(
          bin_data.allocated_quantity,
          0
        ) AS allocated_quantity,

        GREATEST(
          COALESCE(stock_data.quantity_on_hand, 0)
            - COALESCE(bin_data.allocated_quantity, 0),
          0
        ) AS unallocated_quantity,

        GREATEST(
          COALESCE(bin_data.allocated_quantity, 0)
            - COALESCE(stock_data.quantity_on_hand, 0),
          0
        ) AS overallocated_quantity,

        COALESCE(
          bin_data.bin_locations,
          JSON_ARRAY()
        ) AS bin_locations

      FROM inventory_products p

      /* =================================================
         AGGREGATE STOCK BY PRODUCT
      ================================================= */

      LEFT JOIN (
        SELECT
          s.product_id,

          SUM(
            COALESCE(s.quantity_on_hand, 0)
          ) AS quantity_on_hand,

          SUM(
            COALESCE(s.quantity_reserved, 0)
          ) AS quantity_reserved,

          SUM(
            COALESCE(
              s.quantity_available,
              COALESCE(s.quantity_on_hand, 0)
                - COALESCE(s.quantity_reserved, 0)
            )
          ) AS quantity_available

        FROM inventory_stock s

        INNER JOIN warehouses w
          ON w.id = s.warehouse_id
          AND w.is_active = 1

        WHERE 1 = 1
          ${warehouseCondition}

        GROUP BY s.product_id

      ) stock_data
        ON stock_data.product_id = p.id

      /* =================================================
         AGGREGATE ALL BIN LOCATIONS BY PRODUCT

         Each location includes its warehouse details.
      ================================================= */

      LEFT JOIN (
        SELECT
          ibs.product_id,

          SUM(
            COALESCE(ibs.quantity, 0)
          ) AS allocated_quantity,

          JSON_ARRAYAGG(
            JSON_OBJECT(
              'warehouse_id', w.id,
              'warehouse_name', w.name,
              'warehouse_code', w.code,
              'rack', r.code,
              'bin', b.code,
              'bin_id', b.id,
              'quantity', ibs.quantity
            )
          ) AS bin_locations

        FROM inventory_bin_stock ibs

        INNER JOIN warehouses w
          ON w.id = ibs.warehouse_id
          AND w.is_active = 1

        INNER JOIN warehouse_bins b
          ON b.id = ibs.bin_id

        INNER JOIN warehouse_racks r
          ON r.id = b.rack_id

        WHERE 1 = 1
          ${warehouseCondition}

        GROUP BY ibs.product_id

      ) bin_data
        ON bin_data.product_id = p.id

      ${productWhere}

      /* =================================================
         ORDERING

         Newest products first.
         Product ID is used as a secondary ordering rule.
      ================================================= */

      ORDER BY
        p.created_at DESC,
        p.id DESC
    `;

    const reportValues = [
      ...stockValues,
      ...binValues,
      ...productValues,
    ];

    const result = await pool.query(
      reportSql,
      reportValues
    );

    /* =====================================================
       NORMALIZE PRODUCT ROWS

       Exactly one row per product.
    ===================================================== */

    const rows = result.rows.map((row) => {
      const quantityOnHand = toNumber(
        row.quantity_on_hand
      );

      const quantityReserved = toNumber(
        row.quantity_reserved
      );

      const quantityAvailable = toNumber(
        row.quantity_available
      );

      const allocatedQuantity = toNumber(
        row.allocated_quantity
      );

      const unallocatedQuantity = toNumber(
        row.unallocated_quantity
      );

      const overallocatedQuantity = toNumber(
        row.overallocated_quantity
      );

      return {
        ...row,

        product_id: Number(row.product_id),

        is_active:
          row.is_active === true ||
          Number(row.is_active) === 1
            ? 1
            : 0,

        regular_price: toNumber(row.regular_price),

        quantity_on_hand: quantityOnHand,
        quantity_reserved: quantityReserved,
        quantity_available: quantityAvailable,

        allocated_quantity: allocatedQuantity,
        unallocated_quantity: unallocatedQuantity,
        overallocated_quantity: overallocatedQuantity,

        // Additional frontend-compatible aliases.
        on_hand: quantityOnHand,
        reserved: quantityReserved,
        available: quantityAvailable,

        allocated: allocatedQuantity,
        unallocated: unallocatedQuantity,
        overallocated: overallocatedQuantity,

        bin_locations: parseBinLocations(
          row.bin_locations
        ),
      };
    });

    /* =====================================================
       WAREHOUSE COUNT

       Count active warehouses included in this report.
    ===================================================== */

    const warehouseCountSql = `
      SELECT COUNT(*) AS total
      FROM warehouses w
      WHERE w.is_active = 1
      ${warehouseId ? "AND w.id = ?" : ""}
    `;

    const warehouseCountResult = await pool.query(
      warehouseCountSql,
      warehouseId ? [warehouseId] : []
    );

    const warehouseCount = toNumber(
      warehouseCountResult.rows?.[0]?.total
    );

    /* =====================================================
       REPORT TOTALS

       Each product is counted once.

       Stock is already aggregated across the selected
       warehouses, so totals do not duplicate quantities.
    ===================================================== */

    const totals = {
      products: rows.length,
      warehouses: warehouseCount,

      on_hand: 0,
      reserved: 0,
      available: 0,

      allocated: 0,
      unallocated: 0,
      overallocated: 0,

      total_products: rows.length,
      total_warehouses: warehouseCount,

      total_on_hand: 0,
      total_reserved: 0,
      total_available: 0,

      total_allocated: 0,
      total_unallocated: 0,
      total_overallocated: 0,
    };

    for (const row of rows) {
      totals.on_hand += row.quantity_on_hand;
      totals.reserved += row.quantity_reserved;
      totals.available += row.quantity_available;

      totals.allocated += row.allocated_quantity;
      totals.unallocated += row.unallocated_quantity;
      totals.overallocated += row.overallocated_quantity;
    }

    totals.total_on_hand = totals.on_hand;
    totals.total_reserved = totals.reserved;
    totals.total_available = totals.available;

    totals.total_allocated = totals.allocated;
    totals.total_unallocated = totals.unallocated;
    totals.total_overallocated = totals.overallocated;

    /* =====================================================
       RESPONSE
    ===================================================== */

    return NextResponse.json({
      success: true,
      rows,
      totals,
    });

  } catch (error) {
    console.error(
      "Warehouse Stock Report GET error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load warehouse stock report.",
      },
      { status: 500 }
    );
  }
}
