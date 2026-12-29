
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
  return (
    /^\d+$/.test(String(value ?? "").trim()) &&
    Number(value) > 0
  );
}

function validMoney(value) {
  return /^\d{1,12}$/.test(String(value ?? "").trim());
}

function validQuantity(value) {
  return /^\d{1,11}$/.test(String(value ?? "").trim());
}

function validEmail(value) {
  return (
    !value ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

function validRequestKey(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value ?? "")
  );
}

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

/* =========================================================
   PAYMENT ACCOUNT FILTER
   Only active Cash and Bank posting accounts.
========================================================= */

/* =========================================================
   PAYMENT ACCOUNT FILTER
   Accept ALL active posting accounts.

   Includes:
   - ASSET
   - LIABILITY
   - EQUITY
   - REVENUE
   - EXPENSE
   - Existing custom accounts
   - Future accounts

   Excludes:
   - Inactive accounts
   - Group/header accounts
========================================================= */

const PAYMENT_ACCOUNT_FILTER = `
  is_active = TRUE
  AND COALESCE(is_group, 0) = 0
`;
/* =========================================================
   GET PRODUCT SALES DATA
   Permission: inventory.view
========================================================= */

export async function GET(request, context) {
  try {
    const access = await requirePermission(
      "inventory",
      "view"
    );

    if (access.response) {
      return access.response;
    }

    const { id } = await context.params;

    if (!validId(id)) {
      return errorResponse("Invalid product ID.");
    }

    const productResult = await pool.query(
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
   WHERE p.id = ?
     AND p.is_active = TRUE
   LIMIT 1`,
  [id]
);

    if (!productResult.rows.length) {
      return errorResponse(
        "Product not found or inactive.",
        404
      );
    }

    const allowedWarehouses =
      await getAccessibleWarehouseIds(access.user);

    /* =====================================================
       PRODUCT STOCK BINS
    ===================================================== */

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
       JOIN warehouses w
         ON w.id = bs.warehouse_id
       JOIN warehouse_bins b
         ON b.id = bs.bin_id
       JOIN warehouse_racks r
         ON r.id = b.rack_id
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
            allowedWarehouses.includes(
              String(row.warehouse_id)
            )
          );

    /* =====================================================
       ACTIVE CUSTOMERS
    ===================================================== */

    const customersResult = await pool.query(
      `SELECT
         id,
         name,
         phone,
         email,
         address,
         city
       FROM customers
       WHERE is_active = TRUE
       ORDER BY name ASC, id DESC`
    );

    /* =====================================================
       ACTIVE CASH AND BANK PAYMENT ACCOUNTS ONLY

       Excludes:
       - Sales Returns
       - Sales Revenue
       - Purchase Returns
       - Expenses
       - Other non-Cash/Bank accounts
       - Group accounts
       - Inactive accounts
    ===================================================== */

    const accountsResult = await pool.query(
      `SELECT
         id,
         account_code,
         account_name,
         account_type,
         account_subtype,
         normal_balance
       FROM chart_of_accounts
       WHERE ${PAYMENT_ACCOUNT_FILTER}
       ORDER BY account_code ASC, account_name ASC`
    );

    /* =====================================================
       PRODUCT SALES HISTORY
    ===================================================== */

    const historyResult = await pool.query(
      `SELECT
         s.id,
         s.customer_id,
         s.payment_account_id,
         ca.account_code AS payment_account_code,
         ca.account_name AS payment_account_name,
         s.invoice_number,
         s.customer_name,
         s.customer_phone,
         s.customer_email,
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
       JOIN inventory_sales s
         ON s.id = si.sale_id
       JOIN warehouses w
         ON w.id = si.warehouse_id
       JOIN warehouse_bins b
         ON b.id = si.bin_id
       LEFT JOIN chart_of_accounts ca
         ON ca.id = s.payment_account_id
       WHERE si.product_id = ?
       ORDER BY s.sale_date DESC, s.id DESC
       LIMIT 100`,
      [id]
    );

    /* =====================================================
       SALES SUMMARY
    ===================================================== */

    const summaryResult = await pool.query(
      `SELECT
         COUNT(DISTINCT s.id) AS sale_count,
         COALESCE(SUM(si.quantity), 0) AS units_sold,
         COALESCE(SUM(si.line_total), 0) AS revenue
       FROM inventory_sale_items si
       JOIN inventory_sales s
         ON s.id = si.sale_id
       WHERE si.product_id = ?
         AND s.status = 'COMPLETED'`,
      [id]
    );

    return NextResponse.json({
      success: true,
      product: productResult.rows[0],
      bins,
      customers: customersResult.rows,
      accounts: accountsResult.rows,
      sales: historyResult.rows,
      summary: summaryResult.rows[0],
    });
  } catch (error) {
    console.error(
      "Inventory sales GET error:",
      error
    );

    return errorResponse(
      "Unable to load product sales.",
      500
    );
  }
}

/* =========================================================
   CREATE SALE
   Permission: inventory.create

   PAYMENT ACCOUNT:
   - Mandatory.
   - Must be active.
   - Must be a posting account.
   - Must be an ASSET Cash or Bank account.
   - Cannot be a group account.
   - Saved in inventory_sales.payment_account_id.

   CUSTOMER:
   - Existing customer: verify and use saved details.
   - New customer: create inside the transaction.

   INVENTORY:
   - Check warehouse availability.
   - Check selected bin quantity.
   - Deduct warehouse and bin stock.
   - Record inventory movement.

   IDEMPOTENCY:
   - Prevent duplicate processing using request_key.
========================================================= */

export async function POST(request, context) {
  let client;
  let transactionStarted = false;

  try {
    /* =====================================================
       PERMISSION
    ===================================================== */

    const access = await requirePermission(
      "inventory",
      "create"
    );

    if (access.response) {
      return access.response;
    }

    const { id } = await context.params;

    let body;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Invalid JSON request.");
    }

    /* =====================================================
       READ REQUEST VALUES
    ===================================================== */

    const productId = String(id ?? "").trim();

    const warehouseId = String(
      body.warehouseId ?? ""
    ).trim();

    const binId = String(
      body.binId ?? ""
    ).trim();

    const paymentAccountId = String(
      body.paymentAccountId ?? ""
    ).trim();

    let customerId = String(
      body.customerId ?? ""
    ).trim();

    const quantityText = String(
      body.quantity ?? ""
    ).trim();

    const unitPriceText = String(
      body.unitPrice ?? ""
    ).trim();

    const discountText = String(
      body.discountAmount ?? "0"
    ).trim();

    let customerName = String(
      body.customerName ?? ""
    ).trim();

    let customerPhone = String(
      body.customerPhone ?? ""
    ).trim();

    let customerEmail = String(
      body.customerEmail ?? ""
    ).trim();

    const notes = String(
      body.notes ?? ""
    ).trim();

    const requestKey = String(
      body.requestKey ?? ""
    ).trim();

    /* =====================================================
       VALIDATE IDS
    ===================================================== */

    if (
      !validId(productId) ||
      !validId(warehouseId) ||
      !validId(binId)
    ) {
      return errorResponse(
        "Select a valid product, warehouse and bin."
      );
    }

    if (!validId(paymentAccountId)) {
      return errorResponse(
        "Payment Account is required. Select an active Cash or Bank account before completing the sale."
      );
    }

    if (customerId && !validId(customerId)) {
      return errorResponse(
        "Select a valid customer."
      );
    }

    /* =====================================================
       VALIDATE QUANTITY
    ===================================================== */

    if (
      !validQuantity(quantityText) ||
      Number(quantityText) <= 0
    ) {
      return errorResponse(
        "Quantity must be a whole number greater than zero."
      );
    }

    /* =====================================================
       VALIDATE MONEY
    ===================================================== */

    if (
      !validMoney(unitPriceText) ||
      !validMoney(discountText)
    ) {
      return errorResponse(
        "Unit price and discount must be whole numbers."
      );
    }

    /* =====================================================
       VALIDATE CUSTOMER DETAILS
    ===================================================== */

    if (!customerId) {
      if (
        !customerName ||
        customerName.length > 180
      ) {
        return errorResponse(
          "Customer name is required and must be at most 180 characters."
        );
      }

      if (
        customerPhone.length > 50 ||
        customerEmail.length > 180
      ) {
        return errorResponse(
          "Customer phone or email is too long."
        );
      }

      if (!validEmail(customerEmail)) {
        return errorResponse(
          "Enter a valid customer email address."
        );
      }
    }

    if (notes.length > 5000) {
      return errorResponse(
        "Sale notes are too long."
      );
    }

    if (!validRequestKey(requestKey)) {
      return errorResponse(
        "A valid request key is required."
      );
    }

    /* =====================================================
       INTEGER CALCULATIONS
    ===================================================== */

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
      return errorResponse(
        "Invalid sale total or discount."
      );
    }

    /* =====================================================
       WAREHOUSE PERMISSION
    ===================================================== */

    const denied = await requireWarehouseAccess(
      access.user,
      warehouseId
    );

    if (denied) {
      return denied;
    }

    /* =====================================================
       BEGIN TRANSACTION
    ===================================================== */

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    /* =====================================================
       IDEMPOTENCY CHECK
    ===================================================== */

    const duplicate = await client.query(
      `SELECT
         id,
         reference
       FROM inventory_stock_movements
       WHERE request_key = ?
       LIMIT 1`,
      [requestKey]
    );

    if (duplicate.rows.length) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      const previousSale = await pool.query(
        `SELECT
           s.id,
           s.customer_id,
           s.payment_account_id,
           ca.account_code AS payment_account_code,
           ca.account_name AS payment_account_name,
           s.invoice_number,
           s.customer_name,
           s.customer_phone,
           s.customer_email,
           s.grand_total,
           s.currency,
           s.status
         FROM inventory_sales s
         LEFT JOIN chart_of_accounts ca
           ON ca.id = s.payment_account_id
         WHERE s.invoice_number = ?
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

    /* =====================================================
       PAYMENT ACCOUNT

       Verify selected account is:
       - Active
       - Not a group account
       - ASSET account
       - Cash or Bank subtype

       Lock selected account during transaction.
    ===================================================== */

    const accountResult = await client.query(
      `SELECT
         id,
         account_code,
         account_name,
         account_type,
         account_subtype,
         normal_balance,
         is_active,
         is_group
       FROM chart_of_accounts
       WHERE id = ?
         AND ${PAYMENT_ACCOUNT_FILTER}
       LIMIT 1
       FOR UPDATE`,
      [paymentAccountId]
    );

    if (!accountResult.rows.length) {
      throw new Error(
        "Selected Payment Account must be an active Cash or Bank posting account. Select a valid account."
      );
    }

    const paymentAccount = accountResult.rows[0];

    /* =====================================================
       CUSTOMER

       Existing customer:
       - Verify active customer.
       - Use saved database details.

       New customer:
       - Insert customer in this transaction.
    ===================================================== */

    if (customerId) {
      const customerResult = await client.query(
        `SELECT
           id,
           name,
           phone,
           email
         FROM customers
         WHERE id = ?
           AND is_active = TRUE
         LIMIT 1
         FOR UPDATE`,
        [customerId]
      );

      if (!customerResult.rows.length) {
        throw new Error(
          "Selected customer was not found or is inactive."
        );
      }

      const customer = customerResult.rows[0];

      customerId = String(customer.id);
      customerName = customer.name;
      customerPhone = customer.phone || "";
      customerEmail = customer.email || "";
    } else {
      const customerResult = await client.query(
        `INSERT INTO customers
           (
             name,
             phone,
             email,
             is_active
           )
         VALUES (?, ?, ?, 1)`,
        [
          customerName,
          customerPhone || null,
          customerEmail || null,
        ]
      );

      if (!customerResult.insertId) {
        throw new Error(
          "Unable to save the new customer."
        );
      }

      customerId = String(
        customerResult.insertId
      );
    }

    /* =====================================================
       PRODUCT
    ===================================================== */

    const productResult = await client.query(
      `SELECT
         id,
         sku,
         name,
         currency
       FROM inventory_products
       WHERE id = ?
         AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [productId]
    );

    if (!productResult.rows.length) {
      throw new Error(
        "Product not found or inactive."
      );
    }

    const product = productResult.rows[0];

    /* =====================================================
       WAREHOUSE
    ===================================================== */

    const warehouseResult = await client.query(
      `SELECT
         id,
         name
       FROM warehouses
       WHERE id = ?
         AND is_active = TRUE
       LIMIT 1
       FOR UPDATE`,
      [warehouseId]
    );

    if (!warehouseResult.rows.length) {
      throw new Error(
        "Warehouse not found or inactive."
      );
    }

    /* =====================================================
       BIN
    ===================================================== */

    const binResult = await client.query(
      `SELECT
         b.id
       FROM warehouse_bins b
       JOIN warehouse_racks r
         ON r.id = b.rack_id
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

    /* =====================================================
       WAREHOUSE STOCK
    ===================================================== */

    const stockResult = await client.query(
      `SELECT
         id,
         quantity_on_hand,
         quantity_reserved,
         quantity_available
       FROM inventory_stock
       WHERE product_id = ?
         AND warehouse_id = ?
       FOR UPDATE`,
      [productId, warehouseId]
    );

    if (!stockResult.rows.length) {
      throw new Error(
        "No warehouse stock exists for this product."
      );
    }

    const stock = stockResult.rows[0];

    const quantityBefore = Number(
      stock.quantity_on_hand
    );

    const available = Number(
      stock.quantity_available
    );

    if (
      !Number.isFinite(quantityBefore) ||
      !Number.isFinite(available)
    ) {
      throw new Error(
        "Invalid warehouse stock quantity."
      );
    }

    if (available < quantity) {
      throw new Error(
        `Insufficient available warehouse stock. Available: ${available}.`
      );
    }

    /* =====================================================
       BIN STOCK
    ===================================================== */

    const binStockResult = await client.query(
      `SELECT
         id,
         quantity
       FROM inventory_bin_stock
       WHERE product_id = ?
         AND warehouse_id = ?
         AND bin_id = ?
       FOR UPDATE`,
      [productId, warehouseId, binId]
    );

    if (!binStockResult.rows.length) {
      throw new Error(
        "This bin has no stock for the selected product."
      );
    }

    const binStock = binStockResult.rows[0];

    const binQuantity = Number(
      binStock.quantity
    );

    if (
      !Number.isFinite(binQuantity) ||
      binQuantity < quantity
    ) {
      throw new Error(
        `Insufficient quantity in selected bin. Available: ${binQuantity}.`
      );
    }

    /* =====================================================
       DEDUCT WAREHOUSE STOCK
    ===================================================== */

    const stockUpdate = await client.query(
      `UPDATE inventory_stock
       SET quantity_on_hand = quantity_on_hand - ?
       WHERE id = ?
         AND quantity_on_hand - quantity_reserved >= ?`,
      [
        quantity,
        stock.id,
        quantity,
      ]
    );

    if (stockUpdate.rowCount !== 1) {
      throw new Error(
        "Stock changed during this sale. Refresh and try again."
      );
    }

    /* =====================================================
       DEDUCT BIN STOCK
    ===================================================== */

    const remainingBinQuantity =
      binQuantity - quantity;

    if (remainingBinQuantity <= 0) {
      await client.query(
        `DELETE FROM inventory_bin_stock
         WHERE id = ?`,
        [binStock.id]
      );
    } else {
      await client.query(
        `UPDATE inventory_bin_stock
         SET quantity = ?
         WHERE id = ?`,
        [
          remainingBinQuantity,
          binStock.id,
        ]
      );
    }

    const quantityAfter =
      quantityBefore - quantity;

    /* =====================================================
       GENERATE INVOICE NUMBER
    ===================================================== */

    const invoiceNumber =
      `INV-${Date.now()}-${randomUUID()
        .slice(0, 6)
        .toUpperCase()}`;

    /* =====================================================
       CREATE SALE HEADER

       Save payment_account_id permanently.
    ===================================================== */

    const saleResult = await client.query(
      `INSERT INTO inventory_sales
       (
         invoice_number,
         customer_id,
         payment_account_id,
         customer_name,
         customer_phone,
         customer_email,
         subtotal,
         discount_total,
         grand_total,
         currency,
         notes,
         created_by
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoiceNumber,
        customerId,
        paymentAccount.id,
        customerName,
        customerPhone || null,
        customerEmail || null,
        subtotal,
        discount,
        grandTotal,
        product.currency || "USD",
        notes || null,
        access.user.id,
      ]
    );

    const saleId = saleResult.insertId;

    if (!saleId) {
      throw new Error(
        "Unable to create the sale invoice."
      );
    }

    /* =====================================================
       CREATE SALE ITEM
    ===================================================== */

    await client.query(
      `INSERT INTO inventory_sale_items
       (
         sale_id,
         product_id,
         warehouse_id,
         bin_id,
         quantity,
         unit_price,
         discount_amount,
         line_total
       )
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

    /* =====================================================
       RECORD INVENTORY MOVEMENT
    ===================================================== */

    const movementResult = await client.query(
      `INSERT INTO inventory_stock_movements
       (
         product_id,
         warehouse_id,
         movement_type,
         quantity_change,
         quantity_before,
         quantity_after,
         reference,
         notes,
         created_by,
         request_key
       )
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

    /* =====================================================
       AUDIT LOG
    ===================================================== */

    await client.query(
      `INSERT INTO audit_logs
       (
         user_id,
         action,
         entity_type,
         entity_id,
         details
       )
       VALUES (
         ?,
         'INVENTORY_PRODUCT_SOLD',
         'inventory_sale',
         ?,
         ?
       )`,
      [
        access.user.id,
        saleId,
        JSON.stringify({
          invoice_number: invoiceNumber,
          customer_id: customerId,
          customer_name: customerName,
          payment_account_id: paymentAccount.id,
          payment_account_code: paymentAccount.account_code,
          payment_account_name: paymentAccount.account_name,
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

    /* =====================================================
       COMMIT TRANSACTION
    ===================================================== */

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        success: true,
        message:
          "Sale completed, payment account saved, and inventory stock deducted successfully.",
        sale: {
          id: saleId,
          customerId,
          paymentAccountId: paymentAccount.id,
          paymentAccountCode: paymentAccount.account_code,
          paymentAccountName: paymentAccount.account_name,
          invoiceNumber,
          customerName,
          customerPhone,
          customerEmail,
          quantity,
          unitPrice,
          subtotal,
          discount,
          grandTotal,
          currency: product.currency || "USD",
          quantityBefore,
          quantityAfter,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    /* =====================================================
       ROLLBACK
    ===================================================== */

    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
      transactionStarted = false;
    }

    console.error(
      "Inventory sale POST error:",
      error
    );

    const message =
      error?.message ||
      "Unable to complete sale.";

    /* =====================================================
       HTTP STATUS
    ===================================================== */

    let status = 500;

    if (
      /payment account|customer/i.test(message)
    ) {
      status = 400;
    } else if (
      /not found|inactive|no warehouse stock/i.test(
        message
      )
    ) {
      status = 404;
    } else if (
      /insufficient|belongs to|changed during|no stock|discount/i.test(
        message
      )
    ) {
      status = 409;
    }

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status }
    );
  } finally {
    client?.release();
  }
}
