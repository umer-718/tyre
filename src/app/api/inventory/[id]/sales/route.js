
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import {
  requireWarehouseAccess,
  getAccessibleWarehouseIds,
} from "@/lib/warehouse-access";

/* =========================================================
   VALIDATION
========================================================= */

function validId(value) {
  return /^\d+$/.test(String(value ?? "")) && Number(value) > 0;
}

function validMoney(value) {
  return /^\d{1,12}$/.test(String(value ?? "").trim());
}

function validQuantity(value) {
  return /^\d{1,11}$/.test(String(value ?? "").trim());
}

function validEmail(value) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validRequestKey(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

/* =========================================================
   GET PRODUCT SALES DATA
   Permission: inventory.view
========================================================= */

export async function GET(request, context) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const { id } = await context.params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const productResult = await pool.query(
      `SELECT id, sku, name, regular_price, currency
       FROM inventory_products
       WHERE id = ? AND is_active = TRUE
       LIMIT 1`,
      [id]
    );

    if (!productResult.rows.length) {
      return NextResponse.json(
        { success: false, message: "Product not found or inactive." },
        { status: 404 }
      );
    }

    const allowedWarehouses = await getAccessibleWarehouseIds(access.user);

    const binsResult = await pool.query(
      `SELECT
         bs.id AS stock_id,
         bs.product_id,
         bs.warehouse_id,
         w.name AS warehouse_name,
         r.id AS rack_id,
         r.code AS rack_code,
         r.name AS rack_name,
         b.id AS bin_id,
         b.code AS bin_code,
         b.name AS bin_name,
         bs.quantity AS bin_quantity,
         COALESCE(s.quantity_on_hand, 0) AS quantity_on_hand,
         COALESCE(s.quantity_reserved, 0) AS quantity_reserved,
         COALESCE(s.quantity_available, 0) AS quantity_available,
         LEAST(
           bs.quantity,
           GREATEST(COALESCE(s.quantity_available, 0), 0)
         ) AS sellable_quantity
       FROM inventory_bin_stock bs
       JOIN warehouses w ON w.id = bs.warehouse_id
       JOIN warehouse_bins b ON b.id = bs.bin_id
       JOIN warehouse_racks r ON r.id = b.rack_id
       JOIN inventory_stock s
         ON s.product_id = bs.product_id
        AND s.warehouse_id = bs.warehouse_id
       WHERE bs.product_id = ?
         AND bs.quantity > 0
         AND w.is_active = TRUE
         AND r.is_active = TRUE
         AND b.is_active = TRUE
       ORDER BY w.name, r.code, b.code`,
      [id]
    );

    const bins =
      allowedWarehouses === null
        ? binsResult.rows
        : binsResult.rows.filter((row) =>
            allowedWarehouses.includes(String(row.warehouse_id))
          );

    const customersResult = await pool.query(
      `SELECT id, name, phone, email
       FROM customers
       WHERE is_active = TRUE
       ORDER BY name ASC, id DESC`
    );

    const historyResult = await pool.query(
      `SELECT
         s.id,
         s.invoice_number,
         s.customer_name,
         s.customer_phone,
         s.sale_date,
         s.currency,
         s.grand_total,
         s.status,
         si.quantity,
         si.unit_price,
         si.discount_amount,
         si.line_total,
         w.name AS warehouse_name,
         b.code AS bin_code
       FROM inventory_sale_items si
       JOIN inventory_sales s ON s.id = si.sale_id
       JOIN warehouses w ON w.id = si.warehouse_id
       JOIN warehouse_bins b ON b.id = si.bin_id
       WHERE si.product_id = ?
       ORDER BY s.sale_date DESC, s.id DESC
       LIMIT 100`,
      [id]
    );

    const summaryResult = await pool.query(
      `SELECT
         COUNT(DISTINCT s.id) AS sale_count,
         COALESCE(SUM(si.quantity), 0) AS units_sold,
         COALESCE(SUM(si.line_total), 0) AS revenue
       FROM inventory_sale_items si
       JOIN inventory_sales s ON s.id = si.sale_id
       WHERE si.product_id = ?
         AND s.status = 'COMPLETED'`,
      [id]
    );

    return NextResponse.json({
      success: true,
      product: productResult.rows[0],
      bins,
      customers: customersResult.rows,
      sales: historyResult.rows,
      summary: summaryResult.rows[0],
    });
  } catch (error) {
    console.error("Inventory sales GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load product sales.",
      },
      { status: 500 }
    );
  }
}

/* =========================================================
   CREATE SALE
   Permission: inventory.create
========================================================= */

export async function POST(request, context) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission("inventory", "create");
    if (access.response) return access.response;

    const { id } = await context.params;
    const body = await request.json();

    const productId = String(id || "");
    const warehouseId = String(body.warehouseId || "");
    const binId = String(body.binId || "");
    const customerId = String(body.customerId || "").trim();

    const quantityText = String(body.quantity ?? "").trim();
    const unitPriceText = String(body.unitPrice ?? "").trim();
    const discountText = String(body.discountAmount ?? "0").trim();

    let customerName = String(body.customerName || "").trim();
    let customerPhone = String(body.customerPhone || "").trim();
    let customerEmail = String(body.customerEmail || "").trim();

    const notes = String(body.notes || "").trim();
    const requestKey = String(body.requestKey || "").trim();

    /* Validate IDs */

    if (!validId(productId) || !validId(warehouseId) || !validId(binId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Select a valid product, warehouse and bin.",
        },
        { status: 400 }
      );
    }

    /* Validate integer quantity */

    if (!validQuantity(quantityText) || Number(quantityText) <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Quantity must be a whole number greater than zero.",
        },
        { status: 400 }
      );
    }

    /* Validate integer prices and discounts */

    if (!validMoney(unitPriceText) || !validMoney(discountText)) {
      return NextResponse.json(
        {
          success: false,
          message: "Unit price and discount must be whole numbers.",
        },
        { status: 400 }
      );
    }

    if (customerId && !validId(customerId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Select a valid customer.",
        },
        { status: 400 }
      );
    }

    /* Customer validation */

    if (!customerId) {
      if (!customerName || customerName.length > 180) {
        return NextResponse.json(
          {
            success: false,
            message: "Customer name is required and must be at most 180 characters.",
          },
          { status: 400 }
        );
      }

      if (
        customerPhone.length > 50 ||
        customerEmail.length > 180 ||
        notes.length > 5000
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Customer details or notes are too long.",
          },
          { status: 400 }
        );
      }

      if (!validEmail(customerEmail)) {
        return NextResponse.json(
          {
            success: false,
            message: "Enter a valid customer email address.",
          },
          { status: 400 }
        );
      }
    } else if (notes.length > 5000) {
      return NextResponse.json(
        {
          success: false,
          message: "Sale notes are too long.",
        },
        { status: 400 }
      );
    }

    if (!validRequestKey(requestKey)) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid request key is required.",
        },
        { status: 400 }
      );
    }

    /* Integer calculations */

    const quantity = Number(quantityText);
    const unitPrice = Number(unitPriceText);
    const discount = Number(discountText);

    const subtotal = quantity * unitPrice;
    const grandTotal = subtotal - discount;

    if (
      !Number.isSafeInteger(subtotal) ||
      !Number.isSafeInteger(grandTotal) ||
      discount > subtotal ||
      grandTotal < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid sale total or discount.",
        },
        { status: 400 }
      );
    }

    /* Warehouse permission */

    const denied = await requireWarehouseAccess(access.user, warehouseId);
    if (denied) return denied;

    /* Begin transaction */

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    /* Idempotency */

    const duplicate = await client.query(
      `SELECT id, reference
       FROM inventory_stock_movements
       WHERE request_key = ?
       LIMIT 1`,
      [requestKey]
    );

    if (duplicate.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      const previousSale = await pool.query(
        `SELECT id, invoice_number, customer_name, grand_total, currency
         FROM inventory_sales
         WHERE invoice_number = ?
         LIMIT 1`,
        [duplicate.rows[0].reference]
      );

      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "This sale was already processed.",
        sale: previousSale.rows[0] || null,
      });
    }

    /* Customer */

    if (customerId) {
      const customerResult = await client.query(
        `SELECT id, name, phone, email
         FROM customers
         WHERE id = ? AND is_active = TRUE
         LIMIT 1
         FOR UPDATE`,
        [customerId]
      );

      if (!customerResult.rows.length) {
        throw new Error("Selected customer was not found or is inactive.");
      }

      const customer = customerResult.rows[0];

      customerName = customer.name;
      customerPhone = customer.phone || "";
      customerEmail = customer.email || "";
    } else {
      const customerResult = await client.query(
        `INSERT INTO customers (name, phone, email)
         VALUES (?, ?, ?)`,
        [
          customerName,
          customerPhone || null,
          customerEmail || null,
        ]
      );

      if (!customerResult.insertId) {
        throw new Error("Unable to save the new customer.");
      }
    }

    /* Product */

    const productResult = await client.query(
      `SELECT id, sku, name, currency
       FROM inventory_products
       WHERE id = ? AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [productId]
    );

    if (!productResult.rows.length) {
      throw new Error("Product not found or inactive.");
    }

    /* Warehouse */

    const warehouseResult = await client.query(
      `SELECT id, name
       FROM warehouses
       WHERE id = ? AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [warehouseId]
    );

    if (!warehouseResult.rows.length) {
      throw new Error("Warehouse not found or inactive.");
    }

    /* Bin */

    const binResult = await client.query(
      `SELECT b.id
       FROM warehouse_bins b
       JOIN warehouse_racks r ON r.id = b.rack_id
       WHERE b.id = ?
         AND r.warehouse_id = ?
         AND b.is_active = TRUE
         AND r.is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [binId, warehouseId]
    );

    if (!binResult.rows.length) {
      throw new Error(
        "Selected bin is inactive or does not belong to this warehouse."
      );
    }

    /* Warehouse stock */

    const stockResult = await client.query(
      `SELECT id, quantity_on_hand, quantity_reserved, quantity_available
       FROM inventory_stock
       WHERE product_id = ? AND warehouse_id = ?
       FOR UPDATE`,
      [productId, warehouseId]
    );

    if (!stockResult.rows.length) {
      throw new Error("No warehouse stock exists for this product.");
    }

    const stock = stockResult.rows[0];
    const quantityBefore = Number(stock.quantity_on_hand);
    const available = Number(stock.quantity_available);

    if (available < quantity) {
      throw new Error(
        `Insufficient available warehouse stock. Available: ${available}.`
      );
    }

    /* Bin stock */

    const binStockResult = await client.query(
      `SELECT id, quantity
       FROM inventory_bin_stock
       WHERE product_id = ? AND warehouse_id = ? AND bin_id = ?
       FOR UPDATE`,
      [productId, warehouseId, binId]
    );

    if (!binStockResult.rows.length) {
      throw new Error("This bin has no stock for the selected product.");
    }

    const binStock = binStockResult.rows[0];
    const binQuantity = Number(binStock.quantity);

    if (binQuantity < quantity) {
      throw new Error(
        `Insufficient quantity in selected bin. Available: ${binQuantity}.`
      );
    }

    /* Deduct warehouse stock */

    const stockUpdate = await client.query(
      `UPDATE inventory_stock
       SET quantity_on_hand = quantity_on_hand - ?
       WHERE id = ?
         AND quantity_on_hand - quantity_reserved >= ?`,
      [quantity, stock.id, quantity]
    );

    if (stockUpdate.rowCount !== 1) {
      throw new Error(
        "Stock changed during this sale. Refresh and try again."
      );
    }

    /* Deduct bin stock */

    const remainingBinQuantity = binQuantity - quantity;

    if (remainingBinQuantity <= 0) {
      await client.query(
        `DELETE FROM inventory_bin_stock WHERE id = ?`,
        [binStock.id]
      );
    } else {
      await client.query(
        `UPDATE inventory_bin_stock
         SET quantity = ?
         WHERE id = ?`,
        [remainingBinQuantity, binStock.id]
      );
    }

    const quantityAfter = quantityBefore - quantity;

    const invoiceNumber =
      `INV-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

    /* Create sale */

    const saleResult = await client.query(
      `INSERT INTO inventory_sales
       (invoice_number, customer_name, customer_phone, customer_email,
        subtotal, discount_total, grand_total, currency, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceNumber,
        customerName,
        customerPhone || null,
        customerEmail || null,
        subtotal,
        discount,
        grandTotal,
        productResult.rows[0].currency || "USD",
        notes || null,
        access.user.id,
      ]
    );

    const saleId = saleResult.insertId;

    /* Create sale item */

    await client.query(
      `INSERT INTO inventory_sale_items
       (sale_id, product_id, warehouse_id, bin_id,
        quantity, unit_price, discount_amount, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        saleId,
        productId,
        warehouseId,
        binId,
        quantity,
        unitPrice,
        discount,
        grandTotal,
      ]
    );

    /* Record inventory movement */

    const movementResult = await client.query(
      `INSERT INTO inventory_stock_movements
       (product_id, warehouse_id, movement_type,
        quantity_change, quantity_before, quantity_after,
        reference, notes, created_by, request_key)
       VALUES (?, ?, 'ISSUE', ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        warehouseId,
        -quantity,
        quantityBefore,
        quantityAfter,
        invoiceNumber,
        notes || `Sale to ${customerName}`,
        access.user.id,
        requestKey,
      ]
    );

    /* Audit log */

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES (?, 'INVENTORY_PRODUCT_SOLD', 'inventory_sale', ?, ?)`,
      [
        access.user.id,
        saleId,
        JSON.stringify({
          invoice_number: invoiceNumber,
          product_id: productId,
          warehouse_id: warehouseId,
          bin_id: binId,
          quantity,
          unit_price: unitPrice,
          subtotal,
          discount,
          grand_total: grandTotal,
          movement_id: movementResult.insertId,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        success: true,
        message: "Sale completed and inventory stock deducted successfully.",
        sale: {
          id: saleId,
          invoiceNumber,
          customerName,
          quantity,
          unitPrice,
          subtotal,
          discount,
          grandTotal,
          currency: productResult.rows[0].currency || "USD",
          quantityBefore,
          quantityAfter,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Inventory sale POST error:", error);

    const message = error.message || "Unable to complete sale.";

    const status =
      /not found|inactive|no warehouse stock/i.test(message)
        ? 404
        : /insufficient|belongs to|changed during|no stock|discount/i.test(
            message
          )
          ? 409
          : /customer/i.test(message)
            ? 400
            : 500;

    return NextResponse.json(
      { success: false, message },
      { status }
    );
  } finally {
    client?.release();
  }
}
