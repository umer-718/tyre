
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import {
  requireWarehouseAccess,
  getAccessibleWarehouseIds,
} from "@/lib/warehouse-access";

// export const dynamic = "force-dynamic";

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
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(str)) return null;

  const [whole, decimal = ""] = str.split(".");
  return Number(whole) * 100 + Number((decimal + "00").slice(0, 2));
}

function moneyValue(cents) {
  return (cents / 100).toFixed(2);
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""));
}

async function audit(conn, userId, action, id, details) {
  await conn.query(
    `INSERT INTO audit_logs
      (user_id, action, entity_type, entity_id, details)
     VALUES (?, ?, 'PURCHASE', ?, ?)`,
    [userId, action, String(id), JSON.stringify(details)]
  );
}

async function receiveLine(conn, line, purchase, userId) {
  const { productId, warehouseId, binId, quantity, purchaseItemId } = line;

  const productResult = await conn.query(
    `SELECT id FROM inventory_products
     WHERE id = ? AND is_active = 1 FOR UPDATE`,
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
    throw new Error("The selected bin does not belong to the selected warehouse.");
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
     SET quantity_on_hand = ?, updated_at = CURRENT_TIMESTAMP(3)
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

  const requestKey = randomUUID();

  const movementResult = await conn.query(
    `INSERT INTO inventory_stock_movements
      (product_id, warehouse_id, movement_type,
       quantity_change, quantity_before, quantity_after,
       reference, notes, created_by, request_key)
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
      requestKey,
    ]
  );

  await conn.query(
    `INSERT INTO inventory_purchase_movement_links
      (purchase_id, purchase_item_id, movement_id, movement_role)
     VALUES (?, ?, ?, 'RECEIVE')`,
    [purchase.id, purchaseItemId, movementResult.insertId]
  );
}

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
      `SELECT p.*,
              v.company_name AS vendor_name,
              v.vendor_code,
              w.name AS warehouse_name,
              (SELECT COUNT(*) FROM inventory_purchase_items pi
               WHERE pi.purchase_id = p.id) AS item_count
       FROM inventory_purchases p
       INNER JOIN inventory_vendors v ON v.id = p.vendor_id
       INNER JOIN warehouses w ON w.id = p.warehouse_id
       WHERE 1 = 1 ${condition}
       ORDER BY p.created_at DESC
       LIMIT 500`,
      params
    );

    const vendorResult = await pool.query(
      `SELECT id, vendor_code, company_name, contact_person, phone, email
       FROM inventory_vendors
       WHERE is_active = 1
       ORDER BY company_name`
    );

    const productResult = await pool.query(
      `SELECT id, sku, name, regular_price, currency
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
      `SELECT b.id, b.code, b.name,
              r.warehouse_id, r.code AS rack_code
       FROM warehouse_bins b
       INNER JOIN warehouse_racks r ON r.id = b.rack_id
       WHERE b.is_active = 1 AND r.is_active = 1
       ORDER BY r.warehouse_id, r.code, b.code`
    );

    const allowed = warehouseIds === null
      ? null
      : new Set(warehouseIds.map(String));

    const bins = allowed === null
      ? binResult.rows
      : binResult.rows.filter((bin) =>
          allowed.has(String(bin.warehouse_id))
        );

    const summaryResult = await pool.query(
      `SELECT
         COUNT(*) AS total_purchases,
         COALESCE(SUM(CASE WHEN status = 'CONFIRMED'
           THEN grand_total ELSE 0 END), 0) AS confirmed_total,
         COALESCE(SUM(CASE WHEN status = 'CONFIRMED'
           THEN balance_due ELSE 0 END), 0) AS outstanding_total,
         COALESCE(SUM(CASE WHEN payment_status = 'UNPAID'
           AND status = 'CONFIRMED' THEN 1 ELSE 0 END), 0) AS unpaid_count
       FROM inventory_purchases p
       WHERE 1 = 1 ${condition}`,
      params
    );

    return NextResponse.json({
      purchases: purchaseResult.rows,
      vendors: vendorResult.rows,
      products: productResult.rows,
      warehouses: warehouseResult.rows,
      bins,
      summary: summaryResult.rows[0] || {},
    });
  } catch (error) {
    console.error("PURCHASES GET:", error);
    return fail("Unable to load purchases.", 500);
  }
}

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
    const status = body.status === "CONFIRMED" ? "CONFIRMED" : "DRAFT";
    const currency = String(body.currency || "USD").trim().toUpperCase();
    const notes = String(body.notes || "").trim() || null;
    const items = Array.isArray(body.items) ? body.items : [];

    if (!validId(vendorId)) return fail("Select a valid supplier.");
    if (!validId(warehouseId)) return fail("Select a valid warehouse.");
    if (!invoiceNumber || invoiceNumber.length > 80) {
      return fail("Enter a valid purchase invoice number.");
    }
    if (!validDate(purchaseDate)) return fail("Enter a valid purchase date.");
    if (dueDate && !validDate(dueDate)) return fail("Enter a valid due date.");
    if (!/^[A-Z]{3}$/.test(currency)) return fail("Invalid currency.");
    if (!items.length) return fail("Add at least one product.");

    const warehouseAccess = await requireWarehouseAccess(user, warehouseId);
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

      if (!validId(productId)) return fail("Select a valid product.");
      if (!validId(binId)) return fail("Select a bin for every item.");
      if (!validQuantity(item.quantity)) {
        return fail("Quantities must be positive whole numbers.");
      }
      if (unitCost === null || discount === null || tax === null) {
        return fail("Enter valid amounts with up to two decimal places.");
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

    if (![subtotal, discountTotal, taxTotal, grandTotal].every(Number.isSafeInteger)) {
      return fail("Purchase amount is too large.");
    }

    conn = await pool.connect();
    await conn.query("BEGIN");

    const vendorResult = await conn.query(
      `SELECT id FROM inventory_vendors
       WHERE id = ? AND is_active = 1 FOR UPDATE`,
      [vendorId]
    );

    if (!vendorResult.rows.length) {
      await conn.query("ROLLBACK");
      return fail("Supplier is inactive or unavailable.");
    }

    const warehouseResult = await conn.query(
      `SELECT id FROM warehouses
       WHERE id = ? AND is_active = 1 FOR UPDATE`,
      [warehouseId]
    );

    if (!warehouseResult.rows.length) {
      await conn.query("ROLLBACK");
      return fail("Warehouse is inactive or unavailable.");
    }

    const duplicate = await conn.query(
      `SELECT id FROM inventory_purchases
       WHERE invoice_number = ? LIMIT 1`,
      [invoiceNumber]
    );

    if (duplicate.rows.length) {
      await conn.query("ROLLBACK");
      return fail("Purchase invoice number already exists.", 409);
    }

    if (supplierInvoiceNumber) {
      const supplierDuplicate = await conn.query(
        `SELECT id FROM inventory_purchases
         WHERE vendor_id = ? AND supplier_invoice_number = ?
         LIMIT 1`,
        [vendorId, supplierInvoiceNumber]
      );

      if (supplierDuplicate.rows.length) {
        await conn.query("ROLLBACK");
        return fail("This supplier invoice number is already recorded.", 409);
      }
    }

    const inserted = await conn.query(
      `INSERT INTO inventory_purchases
        (invoice_number, vendor_id, supplier_invoice_number,
         purchase_date, due_date, warehouse_id,
         subtotal, discount_total, tax_total, grand_total,
         amount_paid, balance_due, currency, status,
         payment_status, notes, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?,
               'UNPAID', ?, ?, ?)`,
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

    for (const line of prepared) {
      const itemResult = await conn.query(
        `INSERT INTO inventory_purchase_items
          (purchase_id, product_id, warehouse_id, bin_id,
           quantity, unit_cost, discount_amount, tax_amount, line_total)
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

    if (status === "CONFIRMED") {
      for (const line of prepared) {
        await receiveLine(conn, line, purchase, user.id);
      }
    }

    await audit(
      conn,
      user.id,
      status === "CONFIRMED" ? "PURCHASE_CONFIRMED" : "PURCHASE_CREATED",
      purchase.id,
      {
        invoiceNumber,
        vendorId,
        warehouseId,
        status,
        itemCount: prepared.length,
        grandTotal: moneyValue(grandTotal),
      }
    );

    await conn.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message: status === "CONFIRMED"
          ? "Purchase confirmed and stock received."
          : "Purchase draft created.",
        purchaseId: purchase.id,
        invoiceNumber,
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

    if (error?.pgCode === "23505" || error?.code === "ER_DUP_ENTRY") {
      return fail("Purchase invoice number already exists.", 409);
    }

    return fail(error.message || "Unable to save purchase.", 500);
  } finally {
    conn?.release();
  }
}
