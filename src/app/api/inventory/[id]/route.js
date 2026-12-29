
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
    ...new Set(
      values.map((tag) => String(tag).trim()).filter(Boolean)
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
      ? rawValue.map((item) => String(item).trim()).filter(Boolean).join(", ")
      : String(rawValue ?? "").trim();

    if (!name || name.length > 150 || attributeValue.length > 2000) {
      return null;
    }

    if (attributeValue) {
      attributes[name] = attributeValue;
    }
  }

  return attributes;
}

function normalizeImageUrl(value) {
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

function isDuplicateError(error) {
  return error?.code === "ER_DUP_ENTRY" || error?.code === "23505";
}

function parseJson(value, fallback) {
  if (value == null) return fallback;

  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function getValidProductId(id) {
  const value = String(id ?? "");

  if (!/^\d+$/.test(value)) {
    return null;
  }

  const productId = Number(value);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return null;
  }

  return productId;
}

function prepareProduct(product) {
  if (!product) return product;

  return {
    ...product,
    barcode: product.barcode || "",
    tags: parseJson(product.tags, []),
    attributes: parseJson(product.attributes, {}),
    is_active: Boolean(product.is_active),
  };
}

export async function GET(request, { params }) {
  try {
    const access = await requirePermission("inventory", "view");

    if (access.response) return access.response;

    const { id } = await params;
    const productId = getValidProductId(id);

    if (!productId) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const result = await pool.query(`
      SELECT *
      FROM inventory_products
      WHERE id = ${productId}
      LIMIT 1
    `);

    if (!result.rows.length) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    const product = prepareProduct(result.rows[0]);

    const warehouseIds = await getAccessibleWarehouseIds(access.user);
    let warehouseCondition = "";
    const warehouseValues = [productId];

    if (Array.isArray(warehouseIds)) {
      if (warehouseIds.length === 0) {
        warehouseCondition = "AND 1 = 0";
      } else {
        warehouseCondition = `
          AND s.warehouse_id IN (${warehouseIds.map(() => "?").join(", ")})
        `;
        warehouseValues.push(...warehouseIds);
      }
    }

    const warehouseStockResult = await pool.query(
      `
        SELECT
          s.warehouse_id,
          w.name AS warehouse,
          s.quantity_on_hand,
          s.quantity_reserved,
          s.quantity_available
        FROM inventory_stock s
        JOIN warehouses w ON w.id = s.warehouse_id
        WHERE s.product_id = ?
          ${warehouseCondition}
        ORDER BY w.name
      `,
      warehouseValues
    );

    product.warehouse_stock = warehouseStockResult.rows;

    // Fetch actual product bin allocations.
    // Apply the same warehouse access restrictions as warehouse stock.
    let binWarehouseCondition = "";
    const binWarehouseValues = [productId];

    if (Array.isArray(warehouseIds)) {
      if (warehouseIds.length === 0) {
        binWarehouseCondition = "AND ibs.warehouse_id IN (NULL)";
      } else {
        binWarehouseCondition = `
          AND ibs.warehouse_id IN (${warehouseIds.map(() => "?").join(", ")})
        `;

        binWarehouseValues.push(...warehouseIds);
      }
    }

    const binLocationsResult = await pool.query(
      `
        SELECT
          ibs.id,
          ibs.product_id,
          ibs.warehouse_id,
          w.name AS warehouse,
          r.code AS rack,
          b.code AS bin,
          ibs.bin_id,
          ibs.quantity
        FROM inventory_bin_stock ibs
        INNER JOIN warehouse_bins b
          ON b.id = ibs.bin_id
        INNER JOIN warehouse_racks r
          ON r.id = b.rack_id
        INNER JOIN warehouses w
          ON w.id = ibs.warehouse_id
        WHERE ibs.product_id = ?
          AND ibs.quantity > 0
          ${binWarehouseCondition}
        ORDER BY w.name, r.code, b.code
      `,
      binWarehouseValues
    );

    product.bin_locations = binLocationsResult.rows;

    return NextResponse.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Inventory product GET error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load product." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission("inventory", "update");

    if (access.response) return access.response;

    const { id } = await params;
    const productId = getValidProductId(id);

    if (!productId) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const existingResult = await client.query(`
      SELECT *
      FROM inventory_products
      WHERE id = ${productId}
      LIMIT 1
      FOR UPDATE
    `);

    if (!existingResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    const existing = existingResult.rows[0];

    const sku = body.sku !== undefined
      ? String(body.sku).trim()
      : existing.sku;

    const barcode = body.barcode !== undefined
      ? String(body.barcode ?? "").trim() || null
      : existing.barcode || null;

    const name = body.name !== undefined
      ? String(body.name).trim()
      : existing.name;

    const description = body.description !== undefined
      ? String(body.description).trim()
      : existing.description || "";

    const brand = body.brand !== undefined
      ? String(body.brand).trim()
      : existing.brand || "";

    const category = body.category !== undefined
      ? String(body.category).trim()
      : existing.category || "";

    const price = body.regularPrice !== undefined
      ? body.regularPrice
      : existing.regular_price;

    const regularPrice = Number(price);

    if (!sku || sku.length > 80) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "SKU is required and must be at most 80 characters.",
        },
        { status: 400 }
      );
    }

    if (barcode !== null && barcode.length > 100) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "Barcode must be at most 100 characters.",
        },
        { status: 400 }
      );
    }

    if (!name || name.length > 300) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "Product name is required and must be at most 300 characters.",
        },
        { status: 400 }
      );
    }

    if (!validPrice(price)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid non-negative price with up to 2 decimal places.",
        },
        { status: 400 }
      );
    }

    if (
      brand.length > 150 ||
      category.length > 150 ||
      description.length > 20000
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "One or more product fields exceed their allowed length.",
        },
        { status: 400 }
      );
    }

    const tags = body.tags !== undefined
      ? normalizeTags(body.tags)
      : parseJson(existing.tags, []);

    const attributes = body.attributes !== undefined
      ? normalizeAttributes(body.attributes)
      : parseJson(existing.attributes, {});

    if (!attributes || Array.isArray(attributes)) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Attributes must be a valid object." },
        { status: 400 }
      );
    }

    const imageUrl = body.imageUrl !== undefined
      ? normalizeImageUrl(String(body.imageUrl || "").trim())
      : existing.image_url;

    if (imageUrl === undefined) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "Image must be a valid HTTP or HTTPS URL.",
        },
        { status: 400 }
      );
    }

    const isActive = body.isActive !== undefined
      ? body.isActive
      : Boolean(existing.is_active);

    if (typeof isActive !== "boolean") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Invalid product status." },
        { status: 400 }
      );
    }

    await client.query(
      `
        UPDATE inventory_products
        SET
          sku = ?,
          barcode = ?,
          name = ?,
          description = ?,
          regular_price = ?,
          brand = ?,
          category = ?,
          tags = ?,
          image_url = ?,
          attributes = ?,
          is_active = ?,
          updated_by = ?,
          updated_at = NOW()
        WHERE id = ?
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
        isActive ? 1 : 0,
        access.user.id,
        productId,
      ]
    );

    const updatedResult = await client.query(`
      SELECT *
      FROM inventory_products
      WHERE id = ${productId}
      LIMIT 1
    `);

    if (!updatedResult.rows.length) {
      throw new Error("Updated product could not be retrieved.");
    }

    const product = updatedResult.rows[0];

    const action = Boolean(existing.is_active) === Boolean(product.is_active)
      ? "UPDATED"
      : product.is_active
        ? "RESTORED"
        : "ARCHIVED";

    await client.query(
      `
        INSERT INTO inventory_product_history (
          product_id,
          sku,
          action,
          before_data,
          after_data,
          created_by,
          notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        product.id,
        product.sku,
        action,
        JSON.stringify(existing),
        JSON.stringify(product),
        access.user.id,
        action === "ARCHIVED"
          ? "Product archived."
          : action === "RESTORED"
            ? "Product restored."
            : "Product details updated.",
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
        VALUES (?, ?, 'inventory_product', ?, ?)
      `,
      [
        access.user.id,
        `INVENTORY_PRODUCT_${action}`,
        product.id,
        JSON.stringify({
          sku: product.sku,
          barcode: product.barcode || null,
          name: product.name,
          is_active: Boolean(product.is_active),
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: action === "ARCHIVED"
        ? "Product archived successfully."
        : action === "RESTORED"
          ? "Product restored successfully."
          : "Product updated successfully.",
      product: prepareProduct(product),
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (isDuplicateError(error)) {
      const duplicateMessage = String(error?.message || "").toLowerCase();

      const message = duplicateMessage.includes("barcode")
        ? "This barcode is already assigned to another product."
        : "This SKU already exists.";

      return NextResponse.json(
        { success: false, message },
        { status: 409 }
      );
    }

    console.error("Inventory product PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update product." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

export async function DELETE(request, { params }) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission("inventory", "delete");

    if (access.response) return access.response;

    const { id } = await params;
    const productId = getValidProductId(id);

    if (!productId) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const existingResult = await client.query(`
      SELECT *
      FROM inventory_products
      WHERE id = ${productId}
      LIMIT 1
      FOR UPDATE
    `);

    if (!existingResult.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    const existing = existingResult.rows[0];

    if (!existing.is_active) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Product is already archived." },
        { status: 409 }
      );
    }

    await client.query(
      `
        UPDATE inventory_products
        SET
          is_active = FALSE,
          updated_by = ?,
          updated_at = NOW()
        WHERE id = ?
      `,
      [access.user.id, productId]
    );

    const updatedResult = await client.query(`
      SELECT *
      FROM inventory_products
      WHERE id = ${productId}
      LIMIT 1
    `);

    if (!updatedResult.rows.length) {
      throw new Error("Archived product could not be retrieved.");
    }

    const product = updatedResult.rows[0];

    await client.query(
      `
        INSERT INTO inventory_product_history (
          product_id,
          sku,
          action,
          before_data,
          after_data,
          created_by,
          notes
        )
        VALUES (?, ?, 'ARCHIVED', ?, ?, ?, ?)
      `,
      [
        product.id,
        product.sku,
        JSON.stringify(existing),
        JSON.stringify(product),
        access.user.id,
        "Product archived from inventory catalogue.",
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
        VALUES (?, 'INVENTORY_PRODUCT_ARCHIVED', 'inventory_product', ?, ?)
      `,
      [
        access.user.id,
        product.id,
        JSON.stringify({
          sku: product.sku,
          barcode: product.barcode || null,
          name: product.name,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: "Product archived successfully.",
      product: prepareProduct(product),
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Inventory product DELETE error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to archive product." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
