import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { getAccessibleWarehouseIds } from "@/lib/warehouse-access";

function validId(value) {
  return /^\d+$/.test(String(value)) && Number(value) > 0;
}

function addAmountsByCurrency(rows, amountField) {
  const totals = new Map();

  for (const row of rows) {
    const currency = String(row.currency || "USD").toUpperCase();
    const amount = Math.round(Number(row[amountField] || 0) * 100);

    if (!totals.has(currency)) {
      totals.set(currency, 0);
    }

    totals.set(currency, totals.get(currency) + amount);
  }

  return totals;
}

function money(value) {
  return (Number(value || 0) / 100).toFixed(2);
}

export async function GET(request, { params }) {
  try {
    const access = await requirePermission("inventory", "view");

    if (access.response) {
      return access.response;
    }

    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid supplier ID." },
        { status: 400 }
      );
    }

    const vendorResult = await pool.query(
      `SELECT
         id,
         vendor_code,
         company_name,
         contact_person,
         phone,
         email,
         website,
         tax_number,
         address,
         city,
         country,
         notes,
         is_active,
         created_at,
         updated_at
       FROM inventory_vendors
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    const vendor = vendorResult.rows[0];

    if (!vendor) {
      return NextResponse.json(
        { success: false, message: "Supplier not found." },
        { status: 404 }
      );
    }

    const warehouseIds = await getAccessibleWarehouseIds(access.user);

    // An empty array means this user has no accessible warehouses.
    if (Array.isArray(warehouseIds) && warehouseIds.length === 0) {
      return NextResponse.json({
        success: true,
        vendor,
        summary: [],
        purchases: [],
        payments: [],
      });
    }

    let warehouseCondition = "";
    let purchaseValues = [id];

    if (Array.isArray(warehouseIds)) {
      const placeholders = warehouseIds
        .map((_, index) => `$${index + 2}`)
        .join(", ");

      warehouseCondition = `AND p.warehouse_id IN (${placeholders})`;
      purchaseValues = [id, ...warehouseIds];
    }

    // Only confirmed invoices are included in the supplier account.
    const purchaseResult = await pool.query(
      `SELECT
         p.id,
         p.invoice_number,
         p.supplier_invoice_number,
         p.vendor_id,
         p.purchase_date,
         p.due_date,
         p.warehouse_id,
         w.name AS warehouse_name,
         p.subtotal,
         p.discount_total,
         p.tax_total,
         p.grand_total,
         p.amount_paid,
         p.balance_due,
         p.currency,
         p.status,
         p.payment_status,
         p.notes,
         p.created_at
       FROM inventory_purchases p
       LEFT JOIN warehouses w
         ON w.id = p.warehouse_id
       WHERE p.vendor_id = $1
         AND p.status = 'CONFIRMED'
         ${warehouseCondition}
       ORDER BY p.purchase_date DESC, p.id DESC`,
      purchaseValues
    );

    const purchases = purchaseResult.rows;
    const purchaseIds = purchases.map((purchase) => String(purchase.id));

    let items = [];
    let payments = [];

    if (purchaseIds.length > 0) {
      const idPlaceholders = purchaseIds
        .map((_, index) => `$${index + 1}`)
        .join(", ");

      const itemResult = await pool.query(
        `SELECT
           pi.id,
           pi.purchase_id,
           pi.product_id,
           ip.sku,
           ip.name AS product_name,
           pi.warehouse_id,
           pi.bin_id,
           pi.quantity,
           pi.unit_cost,
           pi.discount_amount,
           pi.tax_amount,
           pi.line_total
         FROM inventory_purchase_items pi
         LEFT JOIN inventory_products ip
           ON ip.id = pi.product_id
         WHERE pi.purchase_id IN (${idPlaceholders})
         ORDER BY pi.id ASC`,
        purchaseIds
      );

      items = itemResult.rows;

      const paymentResult = await pool.query(
        `SELECT
           pp.id,
           pp.purchase_id,
           p.invoice_number,
           p.supplier_invoice_number,
           p.currency,
           pp.payment_date,
           pp.amount,
           pp.payment_method,
           pp.reference,
           pp.notes,
           pp.created_at
         FROM inventory_purchase_payments pp
         JOIN inventory_purchases p
           ON p.id = pp.purchase_id
         WHERE pp.purchase_id IN (${idPlaceholders})
         ORDER BY pp.payment_date DESC, pp.id DESC`,
        purchaseIds
      );

      payments = paymentResult.rows;
    }

    const itemsByPurchase = new Map();

    for (const item of items) {
      const key = String(item.purchase_id);

      if (!itemsByPurchase.has(key)) {
        itemsByPurchase.set(key, []);
      }

      itemsByPurchase.get(key).push(item);
    }

    const purchasesWithItems = purchases.map((purchase) => ({
      ...purchase,
      items: itemsByPurchase.get(String(purchase.id)) || [],
    }));

    // Keep financial totals separate by currency.
    const totalsByCurrency = new Map();

    for (const purchase of purchases) {
      const currency = String(purchase.currency || "USD").toUpperCase();

      if (!totalsByCurrency.has(currency)) {
        totalsByCurrency.set(currency, {
          currency,
          totalPurchasesCents: 0,
          totalPaidCents: 0,
          outstandingBalanceCents: 0,
          invoiceCount: 0,
          unpaidInvoiceCount: 0,
        });
      }

      const total = totalsByCurrency.get(currency);

      total.totalPurchasesCents += Math.round(
        Number(purchase.grand_total || 0) * 100
      );

      total.totalPaidCents += Math.round(
        Number(purchase.amount_paid || 0) * 100
      );

      total.outstandingBalanceCents += Math.round(
        Number(purchase.balance_due || 0) * 100
      );

      total.invoiceCount += 1;

      if (Number(purchase.balance_due || 0) > 0) {
        total.unpaidInvoiceCount += 1;
      }
    }

    const summary = Array.from(totalsByCurrency.values()).map((total) => ({
      currency: total.currency,
      totalPurchases: money(total.totalPurchasesCents),
      totalPaid: money(total.totalPaidCents),
      outstandingBalance: money(total.outstandingBalanceCents),
      invoiceCount: total.invoiceCount,
      unpaidInvoiceCount: total.unpaidInvoiceCount,
    }));

    return NextResponse.json({
      success: true,
      vendor,
      summary,
      purchases: purchasesWithItems,
      payments,
    });
  } catch (error) {
    console.error("GET /api/vendors/[id]/account error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load supplier account.",
      },
      { status: 500 }
    );
  }
}