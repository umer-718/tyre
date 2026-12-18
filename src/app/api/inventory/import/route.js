
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

// export const runtime = "nodejs";

const DB_BATCH_SIZE = 100;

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
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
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
    errors.push(
      "Description must be at most 20000 characters."
    );
  }

  if (brand.length > 150) {
    errors.push("Brand must be at most 150 characters.");
  }

  if (category.length > 150) {
    errors.push("Category must be at most 150 characters.");
  }

  const attributes = normalizeAttributes(
    row.attributes || {}
  );

  if (!attributes) {
    errors.push("Product attributes must be a valid object.");
  }

  const imageUrl = validImageUrl(
    String(row.imageUrl ?? "").trim()
  );

  if (imageUrl === undefined) {
    errors.push(
      "Image must be a valid HTTP or HTTPS URL."
    );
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

    // No fixed product-count limit.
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

    // Detect duplicate SKUs inside the uploaded file.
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

    // Check existing SKUs in manageable database batches.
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

    const batchId = randomUUID();

    client = await pool.connect();

    await client.query("BEGIN");

    let importedCount = 0;

    // Insert products in smaller batches while keeping
    // the entire import inside one database transaction.
    const productChunks = chunkArray(
      validatedRows,
      DB_BATCH_SIZE
    );

    for (const productChunk of productChunks) {
      for (const row of productChunk) {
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

        const productResult = await client.query(
          `
            SELECT *
            FROM inventory_products
            WHERE id = ?
            LIMIT 1
          `,
          [productId]
        );

        if (!productResult.rowCount) {
          throw new Error(
            `Unable to retrieve imported product: ${row.sku}`
          );
        }

        const product = productResult.rows[0];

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
            "Product imported from Excel/CSV.",
          ]
        );

        importedCount++;
      }
    }

    // Record one audit entry for the complete import.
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
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: `${importedCount} products imported successfully.`,
      batchId,
      importedCount,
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
        message: "Unable to import products.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
