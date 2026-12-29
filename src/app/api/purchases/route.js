
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import {
  requireWarehouseAccess,
  getAccessibleWarehouseIds,
} from "@/lib/warehouse-access";

const fail = (message, status = 400) =>
  NextResponse.json({ error: message }, { status });

function validId(value) {
  return /^\d+$/.test(String(value ?? "")) && Number(value) > 0;
}

function validQuantity(value) {
  return (
    /^\d{1,11}$/.test(String(value ?? "")) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

function moneyCents(value) {
  const str = String(value ?? "").trim();

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(str)) {
    return null;
  }

  const [whole, decimal = ""] = str.split(".");

  return (
    Number(whole) * 100 +
    Number((decimal + "00").slice(0, 2))
  );
}

function moneyValue(value) {
  return (value / 100).toFixed(2);
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""))) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

async function audit(conn, userId, action, id, details) {
  await conn.query(
    `INSERT INTO audit_logs
      (user_id, action, entity_type, entity_id, details)
     VALUES (?, ?, 'PURCHASE', ?, ?)`,
    [userId, action, String(id), JSON.stringify(details)]
  );
}

// =========================================================
// VENDOR PRODUCT PRICE HISTORY
//
// Maintains one current active price per vendor/product.
// Previous prices remain available as historical records.
// Only confirmed purchases update vendor prices.
// =========================================================

async function updateVendorProductPrice(
  conn,
  {
    vendorId,
    productId,
    purchasePrice,
    currency,
    purchaseDate,
    invoiceNumber,
    userId,
  }
) {
  const currentResult = await conn.query(
    `SELECT id, purchase_price, currency
     FROM vendor_product_prices
     WHERE vendor_id = ?
       AND product_id = ?
       AND is_active = 1
     ORDER BY created_at DESC, id DESC
     LIMIT 1
     FOR UPDATE`,
    [vendorId, productId]
  );

  const current = currentResult.rows[0] || null;

  const oldPrice =
    current && current.purchase_price !== null
      ? Number(current.purchase_price)
      : null;

  const newPrice = Number(moneyValue(purchasePrice));

  const priceChanged =
    !current ||
    oldPrice === null ||
    oldPrice.toFixed(2) !== newPrice.toFixed(2) ||
    current.currency !== currency;

  if (!priceChanged) {
    return {
      productId,
      oldPrice,
      newPrice,
      currency,
      changed: false,
    };
  }

  // Deactivate every currently active price for this vendor/product.
  // Preserve existing historical effective_to dates.
  await conn.query(
    `UPDATE vendor_product_prices
     SET is_active = 0,
         effective_to = CASE
           WHEN effective_to IS NULL OR effective_to > ?
           THEN ?
           ELSE effective_to
         END,
         updated_at = CURRENT_TIMESTAMP(3)
     WHERE vendor_id = ?
       AND product_id = ?
       AND is_active = 1`,
    [
      purchaseDate,
      purchaseDate,
      vendorId,
      productId,
    ]
  );

  // Insert the new current vendor-specific purchase price.
  await conn.query(
    `INSERT INTO vendor_product_prices
      (
        vendor_id,
        product_id,
        purchase_price,
        currency,
        minimum_quantity,
        effective_from,
        effective_to,
        is_active,
        notes
      )
     VALUES (?, ?, ?, ?, 1.000, ?, NULL, 1, ?)`,
    [
      vendorId,
      productId,
      moneyValue(purchasePrice),
      currency,
      purchaseDate,
      `Updated from confirmed purchase invoice ${invoiceNumber}`,
    ]
  );

  // Permanently record the vendor price change.
  await conn.query(
    `INSERT INTO product_price_history
      (
        product_id,
        entity_type,
        entity_id,
        price_type,
        old_price,
        new_price,
        currency,
        changed_by,
        change_reason
      )
     VALUES (?, 'VENDOR', ?, 'PURCHASE', ?, ?, ?, ?, ?)`,
    [
      productId,
      vendorId,
      oldPrice === null ? null : oldPrice.toFixed(2),
      moneyValue(purchasePrice),
      currency,
      userId,
      `Vendor purchase price updated from invoice ${invoiceNumber}`,
    ]
  );

  return {
    productId,
    oldPrice,
    newPrice,
    currency,
    changed: true,
  };
}

// =========================================================
// GET CURRENT VENDOR PRODUCT PRICES
// =========================================================

async function getVendorProductPrices() {
  const result = await pool.query(
    `SELECT
        vpp.id,
        vpp.vendor_id,
        v.company_name AS vendor_name,
        vpp.product_id,
        p.sku,
        p.name AS product_name,
        vpp.purchase_price,
        vpp.currency,
        vpp.minimum_quantity,
        vpp.effective_from,
        vpp.effective_to,
        vpp.is_active,
        vpp.updated_at
     FROM vendor_product_prices vpp
     INNER JOIN inventory_vendors v
       ON v.id = vpp.vendor_id
     INNER JOIN inventory_products p
       ON p.id = vpp.product_id
     WHERE vpp.is_active = 1
       AND (vpp.effective_from IS NULL OR vpp.effective_from <= CURDATE())
       AND (vpp.effective_to IS NULL OR vpp.effective_to >= CURDATE())
     ORDER BY v.company_name, p.name`
  );

  return result.rows;
}

// =========================================================
// FIFO COST LAYER
// =========================================================

async function createPurchaseCostLayer(conn, line, purchase, userId) {
  if (line.unitCost <= 0) {
    throw new Error(
      `Purchase item ${line.purchaseItemId} has zero unit cost.`
    );
  }

  const itemResult = await conn.query(
    `SELECT id, product_id, warehouse_id, quantity, unit_cost
     FROM inventory_purchase_items
     WHERE id = ? AND purchase_id = ?
     FOR UPDATE`,
    [line.purchaseItemId, purchase.id]
  );

  if (!itemResult.rows.length) {
    throw new Error("Purchase item not found for FIFO creation.");
  }

  const item = itemResult.rows[0];

  if (
    Number(item.product_id) !== Number(line.productId) ||
    Number(item.warehouse_id) !== Number(line.warehouseId) ||
    Number(item.quantity) !== Number(line.quantity) ||
    Number(item.unit_cost) !== Number(moneyValue(line.unitCost))
  ) {
    throw new Error("Purchase item does not match its FIFO receipt.");
  }

  const existing = await conn.query(
    `SELECT id
     FROM inventory_cost_layers
     WHERE source_type = 'PURCHASE'
       AND source_id = ?
     LIMIT 1
     FOR UPDATE`,
    [line.purchaseItemId]
  );

  if (existing.rows.length) {
    throw new Error(
      `FIFO layer already exists for purchase item ${line.purchaseItemId}.`
    );
  }

  await conn.query(
    `INSERT INTO inventory_cost_layers
      (
        product_id,
        warehouse_id,
        source_type,
        source_id,
        original_quantity,
        remaining_quantity,
        unit_cost,
        received_at,
        created_by
      )
     VALUES (?, ?, 'PURCHASE', ?, ?, ?, ?, CURRENT_TIMESTAMP(3), ?)`,
    [
      line.productId,
      line.warehouseId,
      line.purchaseItemId,
      line.quantity,
      line.quantity,
      moneyValue(line.unitCost),
      userId,
    ]
  );
}

// =========================================================
// STOCK RECEIPT
// =========================================================

async function receiveLine(conn, line, purchase, userId) {
  const {
    productId,
    warehouseId,
    binId,
    quantity,
    purchaseItemId,
  } = line;

  const productResult = await conn.query(
    `SELECT id
     FROM inventory_products
     WHERE id = ? AND is_active = 1
     FOR UPDATE`,
    [productId]
  );

  if (!productResult.rows.length) {
    throw new Error(`Product ${productId} is unavailable.`);
  }

  const binResult = await conn.query(
    `SELECT b.id
     FROM warehouse_bins b
     INNER JOIN warehouse_racks r ON r.id = b.rack_id
     WHERE b.id = ?
       AND r.warehouse_id = ?
       AND b.is_active = 1
       AND r.is_active = 1
     FOR UPDATE`,
    [binId, warehouseId]
  );

  if (!binResult.rows.length) {
    throw new Error(
      "The selected bin does not belong to the selected warehouse."
    );
  }

  await conn.query(
    `INSERT IGNORE INTO inventory_stock
      (product_id, warehouse_id, quantity_on_hand, quantity_reserved)
     VALUES (?, ?, 0, 0)`,
    [productId, warehouseId]
  );

  const stockResult = await conn.query(
    `SELECT id, quantity_on_hand
     FROM inventory_stock
     WHERE product_id = ? AND warehouse_id = ?
     FOR UPDATE`,
    [productId, warehouseId]
  );

  if (!stockResult.rows.length) {
    throw new Error("Unable to lock warehouse stock.");
  }

  const stock = stockResult.rows[0];

  const before = Number(stock.quantity_on_hand);
  const after = before + quantity;

  await conn.query(
    `UPDATE inventory_stock
     SET quantity_on_hand = ?,
         updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    [after, stock.id]
  );

  await conn.query(
    `INSERT INTO inventory_bin_stock
      (product_id, warehouse_id, bin_id, quantity)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       quantity = quantity + VALUES(quantity),
       updated_at = CURRENT_TIMESTAMP(3)`,
    [productId, warehouseId, binId, quantity]
  );

  const movementResult = await conn.query(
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
     VALUES (?, ?, 'RECEIVE', ?, ?, ?, ?, ?, ?, ?)`,
    [
      productId,
      warehouseId,
      quantity,
      before,
      after,
      purchase.invoice_number,
      `Purchase received: ${purchase.invoice_number}`,
      userId,
      randomUUID(),
    ]
  );

  await conn.query(
    `INSERT INTO inventory_purchase_movement_links
      (purchase_id, purchase_item_id, movement_id, movement_role)
     VALUES (?, ?, ?, 'RECEIVE')`,
    [purchase.id, purchaseItemId, movementResult.insertId]
  );

  await createPurchaseCostLayer(conn, line, purchase, userId);
}

// =========================================================
// GET PURCHASES
// =========================================================

export async function GET() {
  try {
    const access = await requirePermission("inventory", "view");

    if (access.response) return access.response;

    const warehouseIds = await getAccessibleWarehouseIds(access.user);

    let condition = "";
    let params = [];

    if (warehouseIds !== null) {
      if (!warehouseIds.length) {
        condition = " AND p.warehouse_id = -1 ";
      } else {
        condition = ` AND p.warehouse_id IN (${warehouseIds.map(() => "?").join(",")}) `;
        params = warehouseIds;
      }
    }

    const purchaseResult = await pool.query(
      `SELECT
          p.*,
          v.company_name AS vendor_name,
          v.vendor_code,
          w.name AS warehouse_name,
          (
            SELECT COUNT(*)
            FROM inventory_purchase_items pi
            WHERE pi.purchase_id = p.id
          ) AS item_count
       FROM inventory_purchases p
       INNER JOIN inventory_vendors v ON v.id = p.vendor_id
       INNER JOIN warehouses w ON w.id = p.warehouse_id
       WHERE 1 = 1 ${condition}
       ORDER BY p.created_at DESC
       LIMIT 500`,
      params
    );

    const vendorResult = await pool.query(
      `SELECT
          v.id,
          v.vendor_code,
          v.company_name,
          v.contact_person,
          v.phone,
          v.email,
          COALESCE(
            (
              SELECT SUM(p.balance_due)
              FROM inventory_purchases p
              WHERE p.vendor_id = v.id
                AND p.status = 'CONFIRMED'
                AND p.balance_due > 0
            ), 0
          ) AS outstanding_balance,
          CASE WHEN EXISTS (
            SELECT 1
            FROM inventory_purchases p
            WHERE p.vendor_id = v.id
              AND p.status = 'CONFIRMED'
              AND p.balance_due > 0
          ) THEN 1 ELSE 0 END AS is_blocked
       FROM inventory_vendors v
       WHERE v.is_active = 1
       ORDER BY v.company_name`
    );

    const productResult = await pool.query(
  `SELECT
      id,
      sku,
      barcode,
      name,
      regular_price,
      currency
   FROM inventory_products
   WHERE is_active = 1
   ORDER BY name`
);

    let warehouseResult;

    if (warehouseIds === null) {
      warehouseResult = await pool.query(
        `SELECT id, name, code
         FROM warehouses
         WHERE is_active = 1
         ORDER BY name`
      );
    } else if (warehouseIds.length) {
      warehouseResult = await pool.query(
        `SELECT id, name, code
         FROM warehouses
         WHERE is_active = 1
           AND id IN (${warehouseIds.map(() => "?").join(",")})
         ORDER BY name`,
        warehouseIds
      );
    } else {
      warehouseResult = { rows: [] };
    }

    const binResult = await pool.query(
      `SELECT
          b.id,
          b.rack_id,
          b.code,
          b.name,
          r.warehouse_id,
          r.code AS rack_code,
          r.name AS rack_name
       FROM warehouse_bins b
       INNER JOIN warehouse_racks r ON r.id = b.rack_id
       WHERE b.is_active = 1
         AND r.is_active = 1
       ORDER BY r.warehouse_id, r.code, b.code`
    );

    const allowed =
      warehouseIds === null
        ? null
        : new Set(warehouseIds.map(String));

    const bins =
      allowed === null
        ? binResult.rows
        : binResult.rows.filter((bin) =>
            allowed.has(String(bin.warehouse_id))
          );

    const summaryResult = await pool.query(
      `SELECT
          COUNT(*) AS total_purchases,
          COALESCE(SUM(
            CASE WHEN status = 'CONFIRMED'
            THEN grand_total ELSE 0 END
          ), 0) AS confirmed_total,
          COALESCE(SUM(
            CASE WHEN status = 'CONFIRMED'
            THEN balance_due ELSE 0 END
          ), 0) AS outstanding_total,
          COALESCE(SUM(
            CASE WHEN payment_status = 'UNPAID'
              AND status = 'CONFIRMED'
            THEN 1 ELSE 0 END
          ), 0) AS unpaid_count
       FROM inventory_purchases p
       WHERE 1 = 1 ${condition}`,
      params
    );

    const vendorProductPrices = await getVendorProductPrices();

    return NextResponse.json({
      purchases: purchaseResult.rows,
      vendors: vendorResult.rows,
      products: productResult.rows,
      warehouses: warehouseResult.rows,
      bins,
      vendorProductPrices,
      summary: summaryResult.rows[0] || {},
    });
  } catch (error) {
    console.error("PURCHASES GET:", error);

    return fail("Unable to load purchases.", 500);
  }
}

// =========================================================
// CREATE PURCHASE
// =========================================================

export async function POST(request) {
  const access = await requirePermission("inventory", "create");

  if (access.response) return access.response;

  const user = access.user;
  let conn;

  try {
    const body = await request.json();

    const vendorId = Number(body.vendorId);
    const warehouseId = Number(body.warehouseId);

    const invoiceNumber = String(body.invoiceNumber || "").trim();

    const supplierInvoiceNumber =
      String(body.supplierInvoiceNumber || "").trim() || null;

    const purchaseDate = body.purchaseDate;
    const dueDate = body.dueDate || null;

    const status =
      body.status === "CONFIRMED" ? "CONFIRMED" : "DRAFT";

    const currency = String(body.currency || "USD")
      .trim()
      .toUpperCase();

    const notes = String(body.notes || "").trim() || null;

    const items = Array.isArray(body.items) ? body.items : [];

    if (!validId(vendorId)) {
      return fail("Select a valid supplier.");
    }

    if (!validId(warehouseId)) {
      return fail("Select a valid warehouse.");
    }

    if (!invoiceNumber || invoiceNumber.length > 80) {
      return fail("Enter a valid purchase invoice number.");
    }

    if (!validDate(purchaseDate)) {
      return fail("Enter a valid purchase date.");
    }

    if (dueDate && !validDate(dueDate)) {
      return fail("Enter a valid due date.");
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      return fail("Invalid currency.");
    }

    if (!items.length) {
      return fail("Add at least one product.");
    }

    const warehouseAccess = await requireWarehouseAccess(
      user,
      warehouseId
    );

    if (warehouseAccess) return warehouseAccess;

    const prepared = [];

    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;
    let grandTotal = 0;

    for (const item of items) {
      const productId = Number(item.productId);
      const binId = Number(item.binId);
      const quantity = Number(item.quantity);

      const unitCost = moneyCents(item.unitCost);
      const discount = moneyCents(item.discountAmount || "0");
      const tax = moneyCents(item.taxAmount || "0");

      if (!validId(productId)) {
        return fail("Select a valid product.");
      }

      if (!validId(binId)) {
        return fail("Select a bin for every item.");
      }

      if (!validQuantity(item.quantity)) {
        return fail("Quantities must be positive whole numbers.");
      }

      if (
        unitCost === null ||
        discount === null ||
        tax === null
      ) {
        return fail(
          "Enter valid amounts with up to two decimal places."
        );
      }

      if (status === "CONFIRMED" && unitCost <= 0) {
        return fail(
          "A purchase with zero unit cost cannot be confirmed. Enter a positive unit cost for every item."
        );
      }

      const gross = quantity * unitCost;
      const lineTotal = gross - discount + tax;

      if (discount > gross || lineTotal < 0) {
        return fail("An item's discount or total is invalid.");
      }

      prepared.push({
        productId,
        warehouseId,
        binId,
        quantity,
        unitCost,
        discount,
        tax,
        lineTotal,
      });

      subtotal += gross;
      discountTotal += discount;
      taxTotal += tax;
      grandTotal += lineTotal;
    }

    if (
      ![subtotal, discountTotal, taxTotal, grandTotal].every(
        Number.isSafeInteger
      )
    ) {
      return fail("Purchase amount is too large.");
    }

    // If the same product appears more than once with different
    // prices, the latest vendor price would be ambiguous.
    // Invoice lines themselves may still have separate bins,
    // provided their unit costs are identical.
    const productPrices = new Map();

    for (const line of prepared) {
      const key = String(line.productId);

      if (
        productPrices.has(key) &&
        productPrices.get(key) !== line.unitCost
      ) {
        return fail(
          "The same product has different purchase prices on multiple invoice lines. Use one consistent unit cost per product in a single invoice."
        );
      }

      productPrices.set(key, line.unitCost);
    }

    conn = await pool.connect();

    await conn.query("BEGIN");

    // Lock vendor to serialize vendor price updates.
    const vendorResult = await conn.query(
      `SELECT id, company_name
       FROM inventory_vendors
       WHERE id = ? AND is_active = 1
       FOR UPDATE`,
      [vendorId]
    );

    if (!vendorResult.rows.length) {
      await conn.query("ROLLBACK");

      return fail("Supplier is inactive or unavailable.");
    }

    const outstandingResult = await conn.query(
      `SELECT
          COALESCE(SUM(balance_due), 0) AS outstanding_balance,
          COUNT(*) AS unpaid_purchase_count
       FROM inventory_purchases
       WHERE vendor_id = ?
         AND status = 'CONFIRMED'
         AND balance_due > 0`,
      [vendorId]
    );

    const outstandingBalance = Number(
      outstandingResult.rows[0]?.outstanding_balance || 0
    );

    const unpaidPurchaseCount = Number(
      outstandingResult.rows[0]?.unpaid_purchase_count || 0
    );

    if (outstandingBalance > 0) {
      await conn.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          blocked: true,
          vendorId,
          vendorName: vendorResult.rows[0].company_name,
          outstandingBalance: outstandingBalance.toFixed(2),
          unpaidPurchaseCount,
          error: `Supplier is blocked. Outstanding balance is ${outstandingBalance.toFixed(2)} ${currency}. Clear the outstanding payment before creating another purchase.`,
        },
        { status: 409 }
      );
    }

    const warehouseResult = await conn.query(
      `SELECT id
       FROM warehouses
       WHERE id = ? AND is_active = 1
       FOR UPDATE`,
      [warehouseId]
    );

    if (!warehouseResult.rows.length) {
      await conn.query("ROLLBACK");

      return fail("Warehouse is inactive or unavailable.");
    }

    const duplicate = await conn.query(
      `SELECT id
       FROM inventory_purchases
       WHERE invoice_number = ?
       LIMIT 1`,
      [invoiceNumber]
    );

    if (duplicate.rows.length) {
      await conn.query("ROLLBACK");

      return fail("Purchase invoice number already exists.", 409);
    }

    if (supplierInvoiceNumber) {
      const supplierDuplicate = await conn.query(
        `SELECT id
         FROM inventory_purchases
         WHERE vendor_id = ?
           AND supplier_invoice_number = ?
         LIMIT 1`,
        [vendorId, supplierInvoiceNumber]
      );

      if (supplierDuplicate.rows.length) {
        await conn.query("ROLLBACK");

        return fail(
          "This supplier invoice number is already recorded.",
          409
        );
      }
    }

    const inserted = await conn.query(
      `INSERT INTO inventory_purchases
        (
          invoice_number,
          vendor_id,
          supplier_invoice_number,
          purchase_date,
          due_date,
          warehouse_id,
          subtotal,
          discount_total,
          tax_total,
          grand_total,
          amount_paid,
          balance_due,
          currency,
          status,
          payment_status,
          notes,
          created_by,
          updated_by
        )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'UNPAID', ?, ?, ?)`,
      [
        invoiceNumber,
        vendorId,
        supplierInvoiceNumber,
        purchaseDate,
        dueDate,
        warehouseId,
        moneyValue(subtotal),
        moneyValue(discountTotal),
        moneyValue(taxTotal),
        moneyValue(grandTotal),
        moneyValue(grandTotal),
        currency,
        status,
        notes,
        user.id,
        user.id,
      ]
    );

    const purchase = {
      id: inserted.insertId,
      invoice_number: invoiceNumber,
    };

    // Save invoice line snapshots.
    // These unit costs are never changed by future vendor price updates.
    for (const line of prepared) {
      const itemResult = await conn.query(
        `INSERT INTO inventory_purchase_items
          (
            purchase_id,
            product_id,
            warehouse_id,
            bin_id,
            quantity,
            unit_cost,
            discount_amount,
            tax_amount,
            line_total
          )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          purchase.id,
          line.productId,
          line.warehouseId,
          line.binId,
          line.quantity,
          moneyValue(line.unitCost),
          moneyValue(line.discount),
          moneyValue(line.tax),
          moneyValue(line.lineTotal),
        ]
      );

      line.purchaseItemId = itemResult.insertId;
    }

    const vendorPriceUpdates = [];

    if (status === "CONFIRMED") {
      // Update vendor prices once per product.
      // The original invoice line prices remain unchanged.
      for (const [productId, unitCost] of productPrices.entries()) {
        const update = await updateVendorProductPrice(conn, {
          vendorId,
          productId: Number(productId),
          purchasePrice: unitCost,
          currency,
          purchaseDate,
          invoiceNumber,
          userId: user.id,
        });

        if (update.changed) {
          vendorPriceUpdates.push(update);
        }
      }

      // Receive stock and create FIFO layers.
      for (const line of prepared) {
        await receiveLine(conn, line, purchase, user.id);
      }
    }

    await audit(
      conn,
      user.id,
      status === "CONFIRMED"
        ? "PURCHASE_CONFIRMED"
        : "PURCHASE_CREATED",
      purchase.id,
      {
        invoiceNumber,
        vendorId,
        warehouseId,
        status,
        itemCount: prepared.length,
        grandTotal: moneyValue(grandTotal),
        fifoLayersCreated:
          status === "CONFIRMED" ? prepared.length : 0,
        vendorPriceUpdates,
      }
    );

    await conn.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message:
          status === "CONFIRMED"
            ? "Purchase confirmed, stock received, FIFO cost layers created, and vendor prices updated where necessary."
            : "Purchase draft created. Vendor prices were not changed.",
        purchaseId: purchase.id,
        invoiceNumber,
        fifoLayersCreated:
          status === "CONFIRMED" ? prepared.length : 0,
        vendorPriceUpdates,
      },
      { status: 201 }
    );
  } catch (error) {
    if (conn) {
      try {
        await conn.query("ROLLBACK");
      } catch {}
    }

    console.error("PURCHASES POST:", error);

    if (error?.code === "ER_DUP_ENTRY") {
      return fail(
        "Duplicate purchase or FIFO cost layer detected.",
        409
      );
    }

    return fail(
      error.message || "Unable to save purchase.",
      500
    );
  } finally {
    conn?.release();
  }
}
