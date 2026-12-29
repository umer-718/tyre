
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

function normalizeTags(value) {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  return [
    ...new Set(values.map((tag) => String(tag).trim()).filter(Boolean)),
  ].slice(0, 100);
}

function normalizeAttributes(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const attributes = {};
  const existingNames = new Set();

  for (const [key, rawValue] of Object.entries(value)) {
    const name = String(key).trim();

    const attributeValue = Array.isArray(rawValue)
      ? rawValue
          .map((item) => String(item).trim())
          .filter(Boolean)
          .join(", ")
      : String(rawValue ?? "").trim();

    if (!name || name.length > 150 || attributeValue.length > 2000) {
      return null;
    }

    const normalizedName = name.toLowerCase();

    if (existingNames.has(normalizedName)) {
      return null;
    }

    existingNames.add(normalizedName);

    if (attributeValue) {
      attributes[name] = attributeValue;
    }
  }

  return attributes;
}
function validateImageUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
      return undefined;
    }

    return url.toString();
  } catch {
    return undefined;
  }
}

function isDuplicateError(error) {
  return error?.code === "ER_DUP_ENTRY" || error?.code === "23505";
}

function positiveInteger(value) {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

function normalizeOpeningStock(value) {
  if (value == null) return null;

  if (typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid opening stock information.");
  }

  const quantityText = String(value.quantity ?? "").trim();

  if (
    !quantityText ||
    !/^\d{1,11}(\.\d{1,3})?$/.test(quantityText)
  ) {
    throw new Error(
      "Opening stock must be a valid positive quantity with up to 3 decimal places."
    );
  }

  const quantity = Number(quantityText);

  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error("Opening stock cannot be negative.");
  }

  // Zero opening stock does not require warehouse or bin allocation.
  if (quantity === 0) return null;

  const warehouseId = positiveInteger(value.warehouseId);
  const rackId = positiveInteger(value.rackId);
  const binId = positiveInteger(value.binId);

  if (!warehouseId || !rackId || !binId) {
    throw new Error(
      "Select a warehouse, rack, and bin for opening stock."
    );
  }

  return {
    warehouseId,
    rackId,
    binId,
    quantity: quantityText,
  };
}

export async function GET(request) {
  try {
    const access = await requirePermission("inventory", "view");

    if (access.response) return access.response;

    const { searchParams } = new URL(request.url);

    const search = String(searchParams.get("search") || "").trim();

    const status = String(
      searchParams.get("status") || "ACTIVE"
    ).toUpperCase();

    const limitParam = String(
      searchParams.get("limit") || "20"
    ).trim().toLowerCase();

    const isUnlimited = limitParam === "all";

    const requestedPage = Number.parseInt(
      searchParams.get("page") || "1",
      10
    );

    const requestedLimit = Number.parseInt(limitParam, 10);

    const page = Math.max(
      Number.isSafeInteger(requestedPage) ? requestedPage : 1,
      1
    );

    const limit = isUnlimited
      ? null
      : Math.min(
          Math.max(
            Number.isSafeInteger(requestedLimit) ? requestedLimit : 20,
            1
          ),
          100
        );

    const effectivePage = isUnlimited ? 1 : page;

    if (!["ACTIVE", "INACTIVE", "ALL"].includes(status)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product status filter.",
        },
        { status: 400 }
      );
    }

    const offset = (effectivePage - 1) * (limit || 1);

    if (!Number.isSafeInteger(offset)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid pagination parameters.",
        },
        { status: 400 }
      );
    }

    const warehouseIds = await getAccessibleWarehouseIds(access.user);

    const conditions = [];
    const filterValues = [];

    if (search) {
      conditions.push(`
  (
    LOWER(p.sku) LIKE LOWER(?)
    OR LOWER(COALESCE(p.barcode, '')) LIKE LOWER(?)
    OR LOWER(p.name) LIKE LOWER(?)
    OR LOWER(COALESCE(p.brand, '')) LIKE LOWER(?)
    OR LOWER(COALESCE(p.category, '')) LIKE LOWER(?)
  )
`);

      const searchValue = `%${search}%`;

      filterValues.push(
  searchValue,
  searchValue,
  searchValue,
  searchValue,
  searchValue
);
    }

    if (status === "ACTIVE") {
      conditions.push("p.is_active = TRUE");
    } else if (status === "INACTIVE") {
      conditions.push("p.is_active = FALSE");
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    let stockCondition = "";
    const stockValues = [];

    if (Array.isArray(warehouseIds)) {
      if (warehouseIds.length === 0) {
        stockCondition = "AND 1 = 0";
      } else {
        const placeholders = warehouseIds.map(() => "?").join(", ");

        stockCondition = `
          AND s.warehouse_id IN (${placeholders})
        `;

        stockValues.push(...warehouseIds);
      }
    }

    let binLocationCondition = "";
    const binLocationValues = [];

    if (Array.isArray(warehouseIds)) {
      if (warehouseIds.length === 0) {
        binLocationCondition = "AND ibs.warehouse_id IN (0)";
      } else {
        binLocationCondition = `
          AND ibs.warehouse_id IN (
            ${warehouseIds.map(() => "?").join(", ")}
          )
        `;

        binLocationValues.push(...warehouseIds);
      }
    }

    const countSql = `
      SELECT COUNT(*) AS total
      FROM inventory_products p
      ${whereClause}
    `;

    const countResult = await pool.query(countSql, filterValues);

    const total = Number(countResult.rows[0]?.total || 0);

    const effectiveLimit = isUnlimited
      ? Math.max(total, 1)
      : limit;

    const productsSql = `
      SELECT
        p.id,
p.sku,
p.barcode,
p.name,
        p.description,
        p.regular_price,
        p.currency,
        p.brand,
        p.category,
        p.tags,
        p.image_url,
        p.attributes,
        p.is_active,
        p.created_at,
        p.updated_at,
        COALESCE(stock.total_on_hand, 0) AS total_on_hand,
        COALESCE(stock.total_reserved, 0) AS total_reserved,
        COALESCE(stock.total_available, 0) AS total_available,
        COALESCE(stock.warehouse_stock, JSON_ARRAY()) AS warehouse_stock,
        COALESCE(bin_locations.locations, JSON_ARRAY()) AS bin_locations
      FROM inventory_products p

      LEFT JOIN (
        SELECT
          s.product_id,
          SUM(s.quantity_on_hand) AS total_on_hand,
          SUM(s.quantity_reserved) AS total_reserved,
          SUM(s.quantity_available) AS total_available,
          JSON_ARRAYAGG(JSON_OBJECT(
            "warehouse_id", s.warehouse_id,
            "warehouse", w.name,
            "quantity_on_hand", s.quantity_on_hand,
            "quantity_reserved", s.quantity_reserved,
            "quantity_available", s.quantity_available
          )) AS warehouse_stock
        FROM inventory_stock s
        JOIN warehouses w ON w.id = s.warehouse_id
        WHERE 1 = 1
          ${stockCondition}
        GROUP BY s.product_id
      ) stock ON stock.product_id = p.id

      LEFT JOIN (
        SELECT
          ibs.product_id,
          JSON_ARRAYAGG(JSON_OBJECT(
            "warehouse", w.name,
            "rack", r.code,
            "bin", b.code,
            "quantity", ibs.quantity
          )) AS locations
        FROM inventory_bin_stock ibs
        JOIN warehouse_bins b ON b.id = ibs.bin_id
        JOIN warehouse_racks r ON r.id = b.rack_id
        JOIN warehouses w ON w.id = ibs.warehouse_id
        WHERE 1 = 1
          ${binLocationCondition}
        GROUP BY ibs.product_id
      ) bin_locations ON bin_locations.product_id = p.id

      ${whereClause}

      ORDER BY p.id DESC
      LIMIT ${effectiveLimit} OFFSET ${isUnlimited ? 0 : offset}
    `;

    const productsResult = await pool.query(productsSql, [
      ...stockValues,
      ...binLocationValues,
      ...filterValues,
    ]);

    return NextResponse.json({
      success: true,
      products: productsResult.rows,
      pagination: {
        page: effectivePage,
        limit: isUnlimited ? "all" : limit,
        total,
        totalPages: isUnlimited
          ? total > 0 ? 1 : 0
          : Math.ceil(total / limit),
        unlimited: isUnlimited,
      },
    });
  } catch (error) {
    console.error("Inventory GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load inventory products.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission("inventory", "create");

    if (access.response) return access.response;

    const body = await request.json();

    const sku = String(body.sku || "").trim();
const barcode = String(body.barcode ?? "").trim() || null;
const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const brand = String(body.brand || "").trim();
    const category = String(body.category || "").trim();

    const priceText = String(body.regularPrice ?? "").trim();
    const regularPrice = Number(priceText);

    if (barcode !== null && barcode.length > 100) {
  return NextResponse.json(
    {
      success: false,
      message: "Barcode must be at most 100 characters.",
    },
    { status: 400 }
  );
}

    if (!sku || sku.length > 80) {
      return NextResponse.json(
        {
          success: false,
          message: "SKU is required and must be at most 80 characters.",
        },
        { status: 400 }
      );
    }

    if (!name || name.length > 300) {
      return NextResponse.json(
        {
          success: false,
          message: "Product name is required and must be at most 300 characters.",
        },
        { status: 400 }
      );
    }

    if (
      !priceText ||
      !/^\d{1,12}(\.\d{1,2})?$/.test(priceText) ||
      !Number.isFinite(regularPrice) ||
      regularPrice < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid non-negative price with up to 2 decimal places.",
        },
        { status: 400 }
      );
    }

    if (brand.length > 150 || category.length > 150) {
      return NextResponse.json(
        {
          success: false,
          message: "Brand and category must be at most 150 characters.",
        },
        { status: 400 }
      );
    }

    if (description.length > 20000) {
      return NextResponse.json(
        {
          success: false,
          message: "Description is too long.",
        },
        { status: 400 }
      );
    }

    const tags = normalizeTags(body.tags);
    const attributes = normalizeAttributes(body.attributes);

    if (!attributes) {
      return NextResponse.json(
        {
          success: false,
          message: "Attributes must be a valid object with valid names and values.",
        },
        { status: 400 }
      );
    }

    const imageUrl = validateImageUrl(
      String(body.imageUrl || "").trim()
    );

    if (imageUrl === undefined) {
      return NextResponse.json(
        {
          success: false,
          message: "Image must be a valid HTTP or HTTPS URL.",
        },
        { status: 400 }
      );
    }

    let initialStock;

    try {
      initialStock = normalizeOpeningStock(body.initialStock);
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    // Check warehouse access before beginning product creation.
    if (initialStock) {
      const accessibleWarehouseIds =
        await getAccessibleWarehouseIds(access.user);

      if (
        Array.isArray(accessibleWarehouseIds) &&
        !accessibleWarehouseIds.includes(initialStock.warehouseId) &&
        !accessibleWarehouseIds
          .map(Number)
          .includes(initialStock.warehouseId)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "You do not have access to the selected warehouse.",
          },
          { status: 403 }
        );
      }
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // Validate that the warehouse, rack and bin belong together.
    if (initialStock) {
      const locationResult = await client.query(
        `
          SELECT
            w.id AS warehouse_id,
            r.id AS rack_id,
            b.id AS bin_id
          FROM warehouses w
          INNER JOIN warehouse_racks r
            ON r.warehouse_id = w.id
          INNER JOIN warehouse_bins b
            ON b.rack_id = r.id
          WHERE
            w.id = ?
            AND r.id = ?
            AND b.id = ?
            AND r.is_active = 1
            AND b.is_active = 1
          LIMIT 1
        `,
        [
          initialStock.warehouseId,
          initialStock.rackId,
          initialStock.binId,
        ]
      );

      if (!locationResult.rows[0]) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return NextResponse.json(
          {
            success: false,
            message:
              "The selected bin does not belong to the selected rack and warehouse, or the location is inactive.",
          },
          { status: 400 }
        );
      }
    }

    // Create product.
    const insertResult = await client.query(
  `
    INSERT INTO inventory_products (
      sku,
      barcode,
      name,
      description,
      regular_price,
      currency,
      brand,
      category,
      tags,
      image_url,
      attributes,
      created_by,
      updated_by
    )
    VALUES (?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?)
  `,
  [
    sku,
    barcode,
    name,
    description || null,
    regularPrice,
    brand || null,
    category || null,
    JSON.stringify(tags),
    imageUrl,
    JSON.stringify(attributes),
    access.user.id,
    access.user.id,
  ]
);

    const productResult = await client.query(
      `
        SELECT *
        FROM inventory_products
        WHERE id = ?
        LIMIT 1
      `,
      [insertResult.insertId]
    );

    const product = productResult.rows[0];

    if (!product) {
      throw new Error(
        "Product was inserted but could not be retrieved."
      );
    }

    // Save opening stock in warehouse stock.
    if (initialStock) {
      await client.query(
        `
          INSERT INTO inventory_stock (
            product_id,
            warehouse_id,
            quantity_on_hand,
            quantity_reserved
          )
          VALUES (?, ?, ?, 0)
        `,
        [
          product.id,
          initialStock.warehouseId,
          initialStock.quantity,
        ]
      );

      // Save the same quantity as its bin allocation.
      // This is a location breakdown, not additional stock.
      await client.query(
        `
          INSERT INTO inventory_bin_stock (
            product_id,
            warehouse_id,
            bin_id,
            quantity
          )
          VALUES (?, ?, ?, ?)
        `,
        [
          product.id,
          initialStock.warehouseId,
          initialStock.binId,
          initialStock.quantity,
        ]
      );
    }

    await client.query(
      `
        INSERT INTO inventory_product_history (
          product_id,
          sku,
          action,
          after_data,
          created_by,
          notes
        )
        VALUES (?, ?, 'CREATED', ?, ?, ?)
      `,
      [
        product.id,
        product.sku,
        JSON.stringify(product),
        access.user.id,
        initialStock
          ? `Product created with opening stock of ${initialStock.quantity}.`
          : "Product created manually.",
      ]
    );

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )
        VALUES (?, 'INVENTORY_PRODUCT_CREATED', 'inventory_product', ?, ?)
      `,
      [
        access.user.id,
        product.id,
        JSON.stringify({
          sku: product.sku,
          name: product.name,
          openingStock: initialStock
            ? {
                warehouseId: initialStock.warehouseId,
                rackId: initialStock.rackId,
                binId: initialStock.binId,
                quantity: initialStock.quantity,
              }
            : null,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        success: true,
        message: initialStock
          ? "Product and opening stock created successfully."
          : "Product created successfully.",
        product,
        openingStock: initialStock
          ? {
              warehouseId: initialStock.warehouseId,
              rackId: initialStock.rackId,
              binId: initialStock.binId,
              quantity: initialStock.quantity,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (isDuplicateError(error)) {
  const errorMessage = String(error.message || "").toLowerCase();

  const message =
    errorMessage.includes("barcode")
      ? "This barcode is already assigned to another product."
      : "This SKU already exists. Each product must have a unique SKU.";

  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status: 409 }
  );
}

    console.error("Inventory POST error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create product.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
