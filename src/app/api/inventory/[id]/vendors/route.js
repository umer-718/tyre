import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

async function getProductId(context) {
  const params = await context.params;
  const id = Number(params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validDecimal(value, maxDecimals = 2) {
  const text = String(value ?? "").trim();
  const pattern = maxDecimals === 2
    ? /^\d{1,11}(\.\d{1,2})?$/
    : /^\d{1,11}(\.\d{1,3})?$/;
  return pattern.test(text) && Number.isFinite(Number(text)) && Number(text) >= 0;
}

export async function GET(request, context) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const productId = await getProductId(context);
    if (!productId) return NextResponse.json({ success: false, message: "Invalid product ID." }, { status: 400 });

    const result = await pool.query(`
      SELECT pv.*, v.vendor_code, v.company_name, v.contact_person,
        v.phone, v.email, v.website, v.city, v.country, v.is_active
      FROM inventory_product_vendors pv
      INNER JOIN inventory_vendors v ON v.id = pv.vendor_id
      WHERE pv.product_id = ?
      ORDER BY pv.is_primary DESC, v.company_name ASC
    `, [productId]);

    return NextResponse.json({ success: true, vendors: result.rows });
  } catch (error) {
    console.error("Product vendors GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load product vendors." }, { status: 500 });
  }
}

export async function POST(request, context) {
  let client;
  let started = false;

  try {
    const access = await requirePermission("inventory", "update");
    if (access.response) return access.response;

    const productId = await getProductId(context);
    if (!productId) return NextResponse.json({ success: false, message: "Invalid product ID." }, { status: 400 });

    const body = await request.json();

    const vendorId = Number(body.vendor_id ?? body.vendorId);
    const price = body.purchase_price ?? body.purchasePrice ?? 0;
    const moq = body.minimum_order_quantity ?? body.minimumOrderQuantity ?? 1;
    const currency = String(body.currency || "USD").trim().toUpperCase();

    const rawLeadTime = body.lead_time_days ?? body.leadTimeDays;
    const leadTime = rawLeadTime === "" || rawLeadTime == null
      ? null
      : Number(rawLeadTime);

    const vendorCode = String(
      body.vendor_product_code ?? body.vendorProductCode ?? ""
    ).trim();

    const notes = String(body.notes || "").trim();
    const isPrimary = Boolean(body.is_primary ?? body.isPrimary);

    if (!Number.isSafeInteger(vendorId) || vendorId <= 0 ||
        !validDecimal(price, 2) || !validDecimal(moq, 3) ||
        !/^[A-Z]{3}$/.test(currency) ||
        (leadTime !== null && (!Number.isInteger(leadTime) || leadTime < 0 || leadTime > 3650)) ||
        vendorCode.length > 100 || notes.length > 10000) {
      return NextResponse.json({ success: false, message: "Invalid vendor assignment details." }, { status: 400 });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    started = true;

    const product = await client.query("SELECT id FROM inventory_products WHERE id = ? LIMIT 1 FOR UPDATE", [productId]);
    const vendor = await client.query("SELECT id, is_active FROM inventory_vendors WHERE id = ? LIMIT 1 FOR UPDATE", [vendorId]);

    if (!product.rows.length || !vendor.rows.length) {
      await client.query("ROLLBACK");
      started = false;
      return NextResponse.json({ success: false, message: "Product or vendor not found." }, { status: 404 });
    }

    if (!vendor.rows[0].is_active) {
      await client.query("ROLLBACK");
      started = false;
      return NextResponse.json({ success: false, message: "Activate this vendor before assigning it." }, { status: 409 });
    }

    if (isPrimary) {
      await client.query("UPDATE inventory_product_vendors SET is_primary = 0 WHERE product_id = ?", [productId]);
    }

    await client.query(`
      INSERT INTO inventory_product_vendors
        (product_id, vendor_id, purchase_price, currency,
         minimum_order_quantity, lead_time_days, vendor_product_code,
         is_primary, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        purchase_price = VALUES(purchase_price),
        currency = VALUES(currency),
        minimum_order_quantity = VALUES(minimum_order_quantity),
        lead_time_days = VALUES(lead_time_days),
        vendor_product_code = VALUES(vendor_product_code),
        is_primary = VALUES(is_primary),
        notes = VALUES(notes)
    `, [
      productId, vendorId, Number(price), currency, Number(moq),
      leadTime, vendorCode || null, isPrimary ? 1 : 0, notes || null,
    ]);
    
    await client.query(
  `INSERT INTO audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    details
  )
  VALUES (?, ?, 'inventory_product', ?, ?)`,
  [
    access.user.id,
    "INVENTORY_PRODUCT_VENDOR_ASSIGNED",
    String(productId),
    JSON.stringify({
      vendor_id: vendorId,
      purchase_price: Number(price),
      currency,
      minimum_order_quantity: Number(moq),
      is_primary: isPrimary,
    }),
  ]
);

    await client.query("COMMIT");
    started = false;

    return NextResponse.json({ success: true, message: "Product vendor saved successfully." });
  } catch (error) {
    if (client && started) {
      try { await client.query("ROLLBACK"); } catch {}
    }
    console.error("Product vendors POST error:", error);
    return NextResponse.json({ success: false, message: "Unable to save product vendor." }, { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 });
  } finally {
    if (client) client.release();
  }
}

export async function DELETE(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access.response) return access.response;

    const productId = await getProductId(context);
    const vendorId = Number(new URL(request.url).searchParams.get("vendorId"));

    if (!productId || !Number.isSafeInteger(vendorId) || vendorId <= 0) {
      return NextResponse.json({ success: false, message: "Invalid product or vendor ID." }, { status: 400 });
    }

    const result = await pool.query(
      "DELETE FROM inventory_product_vendors WHERE product_id = ? AND vendor_id = ?",
      [productId, vendorId]
    );

    if (!result.affectedRows) {
      return NextResponse.json({ success: false, message: "Vendor assignment not found." }, { status: 404 });
    }
    await pool.query(
  `INSERT INTO audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    details
  )
  VALUES (?, ?, 'inventory_product', ?, ?)`,
  [
    access.user.id,
    "INVENTORY_PRODUCT_VENDOR_REMOVED",
    String(productId),
    JSON.stringify({
      vendor_id: vendorId,
    }),
  ]
);
    return NextResponse.json({ success: true, message: "Vendor unassigned from product." });
  } catch (error) {
    console.error("Product vendors DELETE error:", error);
    return NextResponse.json({ success: false, message: "Unable to remove product vendor." }, { status: 500 });
  }
}