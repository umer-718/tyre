import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

const DB_BATCH_SIZE = 100;

/* -------------------------------------------------------
   PRODUCT VALIDATION HELPERS
------------------------------------------------------- */

function normalizeTags(value) {
  const values = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  return [
    ...new Set(
      values
        .map((tag) => String(tag).trim())
        .filter(Boolean)
    ),
  ].slice(0, 100);
}

function normalizeAttributes(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const attributes = {};

  for (const [key, rawValue] of Object.entries(value)) {
    const name = String(key).trim();

    const attributeValue = Array.isArray(rawValue)
      ? rawValue
          .map((item) => String(item).trim())
          .filter(Boolean)
          .join(", ")
      : String(rawValue ?? "").trim();

    if (
      !name ||
      name.length > 150 ||
      attributeValue.length > 2000
    ) {
      return null;
    }

    if (attributeValue) {
      attributes[name] = attributeValue;
    }
  }

  return attributes;
}

function validImageUrl(value) {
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

function validPrice(value) {
  const text = String(value ?? "").trim();

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) {
    return false;
  }

  const number = Number(text);

  return Number.isFinite(number) && number >= 0;
}

function validateRow(row, index) {
  row = row && typeof row === "object" ? row : {};

  const sku = String(row.sku ?? "").trim();
  const name = String(row.name ?? "").trim();
  const priceText = String(row.regularPrice ?? "").trim();
  const regularPrice = Number(priceText);
  const description = String(row.description ?? "").trim();
  const brand = String(row.brand ?? "").trim();
  const category = String(row.category ?? "").trim();

  const errors = [];

  if (!sku) {
    errors.push("SKU is required.");
  } else if (sku.length > 80) {
    errors.push("SKU must be at most 80 characters.");
  }

  if (!name) {
    errors.push("Product name is required.");
  } else if (name.length > 300) {
    errors.push("Product name must be at most 300 characters.");
  }

  if (!validPrice(priceText)) {
    errors.push(
      "Regular price must be a valid non-negative amount with up to 2 decimal places."
    );
  }

  if (description.length > 20000) {
    errors.push("Description must be at most 20000 characters.");
  }

  if (brand.length > 150) {
    errors.push("Brand must be at most 150 characters.");
  }

  if (category.length > 150) {
    errors.push("Category must be at most 150 characters.");
  }

  const attributes = normalizeAttributes(row.attributes || {});

  if (!attributes) {
    errors.push("Product attributes must be a valid object.");
  }

  const imageUrl = validImageUrl(
    String(row.imageUrl ?? "").trim()
  );

  if (imageUrl === undefined) {
    errors.push("Image must be a valid HTTP or HTTPS URL.");
  }

  return {
    index: index + 1,
    sku,
    name,
    regularPrice,
    description,
    brand,
    category,
    tags: normalizeTags(row.tags),
    imageUrl,
    attributes: attributes || {},
    errors,
  };
}

/* -------------------------------------------------------
   OPENING STOCK VALIDATION
------------------------------------------------------- */

function normalizeOpeningStock(value) {
  if (value == null) {
    return {
      enabled: false,
      quantity: 0,
      warehouseId: null,
      rackId: null,
      binId: null,
      error: null,
    };
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    return {
      error: "Opening stock information is invalid.",
    };
  }

  const quantityText = String(value.quantity ?? "0").trim();

  if (!/^\d{1,11}(\.\d{1,3})?$/.test(quantityText)) {
    return {
      error:
        "Opening stock quantity must be non-negative with up to 3 decimal places.",
    };
  }

  const quantity = Number(quantityText);

  if (!Number.isFinite(quantity) || quantity < 0) {
    return {
      error: "Opening stock quantity is invalid.",
    };
  }

  if (quantity === 0) {
    return {
      enabled: false,
      quantity: 0,
      warehouseId: null,
      rackId: null,
      binId: null,
      error: null,
    };
  }

  const warehouseId = Number(value.warehouseId);
  const rackId = Number(value.rackId);
  const binId = Number(value.binId);

  if (
    !Number.isSafeInteger(warehouseId) ||
    warehouseId <= 0 ||
    !Number.isSafeInteger(rackId) ||
    rackId <= 0 ||
    !Number.isSafeInteger(binId) ||
    binId <= 0
  ) {
    return {
      error:
        "Select a valid warehouse, rack, and bin for opening stock.",
    };
  }

  return {
    enabled: true,
    quantity,
    warehouseId,
    rackId,
    binId,
    error: null,
  };
}

/* -------------------------------------------------------
   DATABASE HELPERS
------------------------------------------------------- */

function isDuplicateError(error) {
  return (
    error?.code === "ER_DUP_ENTRY" ||
    error?.code === "23505"
  );
}

function chunkArray(items, size) {
  const chunks = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

async function validateStockLocation(client, stock) {
  if (!stock.enabled) return;

  const result = await client.query(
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
        AND w.is_active = 1
        AND r.is_active = 1
        AND b.is_active = 1
      LIMIT 1
    `,
    [
      stock.warehouseId,
      stock.rackId,
      stock.binId,
    ]
  );

  if (!result.rows?.length) {
    throw new Error(
      "The selected warehouse, rack, and bin are invalid or inactive. Please select a valid stock location."
    );
  }
}

/* -------------------------------------------------------
   GET: WAREHOUSE / RACK / BIN OPTIONS
------------------------------------------------------- */

export async function GET(request) {
  try {
    const access = await requirePermission(
      "inventory",
      "create"
    );

    if (access.response) {
      return access.response;
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    if (type === "warehouses") {
      const result = await pool.query(`
        SELECT id, name, code
        FROM warehouses
        WHERE is_active = 1
        ORDER BY name
      `);

      return NextResponse.json({
        success: true,
        warehouses: result.rows || [],
      });
    }

    if (type === "racks") {
      const warehouseId = Number(
        searchParams.get("warehouseId")
      );

      if (
        !Number.isSafeInteger(warehouseId) ||
        warehouseId <= 0
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "A valid warehouse is required.",
          },
          { status: 400 }
        );
      }

      const result = await pool.query(
        `
          SELECT id, warehouse_id, code, name
          FROM warehouse_racks
          WHERE warehouse_id = ?
            AND is_active = 1
          ORDER BY code
        `,
        [warehouseId]
      );

      return NextResponse.json({
        success: true,
        racks: result.rows || [],
      });
    }

    if (type === "bins") {
      const rackId = Number(searchParams.get("rackId"));

      if (!Number.isSafeInteger(rackId) || rackId <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: "A valid rack is required.",
          },
          { status: 400 }
        );
      }

      const result = await pool.query(
        `
          SELECT
            b.id,
            b.rack_id,
            b.code,
            b.name
          FROM warehouse_bins b
          INNER JOIN warehouse_racks r
            ON r.id = b.rack_id
          WHERE b.rack_id = ?
            AND b.is_active = 1
            AND r.is_active = 1
          ORDER BY b.code
        `,
        [rackId]
      );

      return NextResponse.json({
        success: true,
        bins: result.rows || [],
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: "Invalid location request.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error(
      "Inventory import locations error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load warehouse locations.",
      },
      { status: 500 }
    );
  }
}

/* -------------------------------------------------------
   POST: IMPORT PRODUCTS + OPENING STOCK
------------------------------------------------------- */

export async function POST(request) {
  let client;

  try {
    const access = await requirePermission(
      "inventory",
      "create"
    );

    if (access.response) {
      return access.response;
    }

    const body = await request.json();

    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "No product rows were found in the selected file.",
        },
        { status: 400 }
      );
    }

    const stock = normalizeOpeningStock(body.initialStock);

    if (stock.error) {
      return NextResponse.json(
        {
          success: false,
          message: stock.error,
        },
        { status: 400 }
      );
    }

    const validatedRows = body.rows.map(validateRow);

    const invalidRows = validatedRows.filter(
      (row) => row.errors.length > 0
    );

    if (invalidRows.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `${invalidRows.length} row(s) contain validation errors.`,
          errors: invalidRows.map((row) => ({
            row: row.index,
            sku: row.sku,
            errors: row.errors,
          })),
        },
        { status: 400 }
      );
    }

    /* Check duplicate SKUs inside the uploaded file. */

    const seenSkus = new Set();
    const duplicateFileSkus = new Set();

    for (const row of validatedRows) {
      const normalizedSku = row.sku.toLowerCase();

      if (seenSkus.has(normalizedSku)) {
        duplicateFileSkus.add(row.sku);
      }

      seenSkus.add(normalizedSku);
    }

    if (duplicateFileSkus.size > 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Duplicate SKUs were found inside the selected file.",
          duplicateSkus: [...duplicateFileSkus],
        },
        { status: 409 }
      );
    }

    /* Check existing SKUs in database batches. */

    const skuChunks = chunkArray(
      validatedRows.map((row) => row.sku),
      DB_BATCH_SIZE
    );

    const existingSkus = [];

    for (const skuChunk of skuChunks) {
      const placeholders = skuChunk
        .map(() => "?")
        .join(", ");

      const existingResult = await pool.query(
        `
          SELECT sku
          FROM inventory_products
          WHERE LOWER(TRIM(sku)) IN (${placeholders})
        `,
        skuChunk.map((sku) => sku.toLowerCase())
      );

      if (existingResult.rows?.length) {
        existingSkus.push(
          ...existingResult.rows.map((row) => row.sku)
        );
      }
    }

    if (existingSkus.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Some SKUs already exist in the inventory.",
          duplicateSkus: existingSkus,
        },
        { status: 409 }
      );
    }

    /* Start transaction. */

    const batchId = randomUUID();

    client = await pool.connect();

    await client.query("BEGIN");

    await validateStockLocation(client, stock);

    let importedCount = 0;
    let stockCreatedCount = 0;

    const productChunks = chunkArray(
      validatedRows,
      DB_BATCH_SIZE
    );

    for (const productChunk of productChunks) {
      for (const row of productChunk) {
        /* Insert product. */

        const insertResult = await client.query(
          `
            INSERT INTO inventory_products (
              sku,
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
            VALUES (?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            row.sku,
            row.name,
            row.description || null,
            row.regularPrice,
            row.brand || null,
            row.category || null,
            JSON.stringify(row.tags),
            row.imageUrl,
            JSON.stringify(row.attributes),
            access.user.id,
            access.user.id,
          ]
        );

        const productId = insertResult.insertId;

        if (!productId) {
          throw new Error(
            `Unable to obtain the product ID for SKU ${row.sku}.`
          );
        }

        const productResult = await client.query(
          `
            SELECT *
            FROM inventory_products
            WHERE id = ?
            LIMIT 1
          `,
          [productId]
        );

        if (!productResult.rows?.length) {
          throw new Error(
            `Unable to retrieve imported product: ${row.sku}`
          );
        }

        const product = productResult.rows[0];

        /* Create warehouse stock and bin stock. */

        if (stock.enabled) {
          await client.query(
            `
              INSERT INTO inventory_stock (
                product_id,
                warehouse_id,
                quantity_on_hand,
                quantity_reserved
              )
              VALUES (?, ?, ?, 0.)
            `,
            [
              product.id,
              stock.warehouseId,
              stock.quantity,
            ]
          );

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
              stock.warehouseId,
              stock.binId,
              stock.quantity,
            ]
          );

          stockCreatedCount++;
        }

        /* Product history. */

        await client.query(
          `
            INSERT INTO inventory_product_history (
              product_id,
              sku,
              action,
              after_data,
              import_batch_id,
              created_by,
              notes
            )
            VALUES (?, ?, 'IMPORTED', ?, ?, ?, ?)
          `,
          [
            product.id,
            product.sku,
            JSON.stringify(product),
            batchId,
            access.user.id,
            stock.enabled
              ? `Product imported with opening stock of ${stock.quantity} at warehouse ${stock.warehouseId}, rack ${stock.rackId}, bin ${stock.binId}.`
              : "Product imported from Excel/CSV.",
          ]
        );

        importedCount++;
      }
    }

    /* One audit entry for the complete import. */

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )
        VALUES (
          ?,
          'INVENTORY_PRODUCTS_IMPORTED',
          'inventory_import',
          NULL,
          ?
        )
      `,
      [
        access.user.id,
        JSON.stringify({
          batchId,
          importedCount,
          currency: "USD",
          openingStock: stock.enabled
            ? {
                warehouseId: stock.warehouseId,
                rackId: stock.rackId,
                binId: stock.binId,
                quantityPerProduct: stock.quantity,
                stockCreatedCount,
              }
            : null,
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: stock.enabled
        ? `${importedCount} products imported and opening stock created successfully for all products.`
        : `${importedCount} products imported successfully.`,
      batchId,
      importedCount,
      stockCreatedCount,
      openingStock: stock.enabled
        ? {
            warehouseId: stock.warehouseId,
            rackId: stock.rackId,
            binId: stock.binId,
            quantityPerProduct: stock.quantity,
            totalQuantity: Number(
              (stock.quantity * importedCount).toFixed(3)
            ),
          }
        : null,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (isDuplicateError(error)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "One or more SKUs already exist in the inventory.",
        },
        { status: 409 }
      );
    }

    console.error("Inventory import error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error?.message || "Unable to import products.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}