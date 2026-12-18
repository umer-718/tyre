import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const search = String(new URL(request.url).searchParams.get("search") || "").trim();
    const status = String(new URL(request.url).searchParams.get("status") || "all");

    const filters = [];
    const values = [];

    if (search) {
      filters.push("(company_name LIKE ? OR vendor_code LIKE ? OR contact_person LIKE ? OR phone LIKE ? OR email LIKE ?)");
      const term = `%${search}%`;
      values.push(term, term, term, term, term);
    }

    if (status === "active") filters.push("is_active = 1");
    if (status === "inactive") filters.push("is_active = 0");

    const result = await pool.query(`
      SELECT v.*,
        COUNT(DISTINCT pv.product_id) AS product_count
      FROM inventory_vendors v
      LEFT JOIN inventory_product_vendors pv ON pv.vendor_id = v.id
      ${filters.length ? `WHERE ${filters.join(" AND ")}` : ""}
      GROUP BY v.id
      ORDER BY v.company_name ASC
    `, values);

    return NextResponse.json({ success: true, vendors: result.rows });
  } catch (error) {
    console.error("Vendors GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load vendors." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("inventory", "create");
    if (access.response) return access.response;

    const body = await request.json();
    const vendor = {
      vendor_code: String((body.vendor_code ?? body.vendorCode ?? "")).trim(),
      company_name: String((body.company_name ?? body.companyName ?? body.name ?? "")).trim(),
      contact_person: String((body.contact_person ?? body.contactPerson ?? "")).trim(),
      phone: String((body.phone ?? "")).trim(),
      email: String((body.email ?? "")).trim(),
      website: String((body.website ?? "")).trim(),
      tax_number: String((body.tax_number ?? body.taxNumber ?? "")).trim(),
      address: String((body.address ?? "")).trim(),
      city: String((body.city ?? "")).trim(),
      country: String((body.country ?? "")).trim(),
      notes: String((body.notes ?? "")).trim(),
    };

    if (!vendor.company_name || vendor.company_name.length > 180) {
      return NextResponse.json({ success: false, message: "Company name is required (maximum 180 characters)." }, { status: 400 });
    }

    const limits = {
      vendor_code: 50, contact_person: 150, phone: 50, email: 180,
      website: 255, tax_number: 100, city: 100, country: 100, notes: 10000,
    };

    for (const [field, max] of Object.entries(limits)) {
      if (vendor[field].length > max) {
        return NextResponse.json({ success: false, message: `${field} exceeds ${max} characters.` }, { status: 400 });
      }
    }

    if (vendor.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vendor.email)) {
      return NextResponse.json({ success: false, message: "Enter a valid email address." }, { status: 400 });
    }

    const result = await pool.query(`
      INSERT INTO inventory_vendors
        (vendor_code, company_name, contact_person, phone, email, website,
         tax_number, address, city, country, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      vendor.vendor_code || null, vendor.company_name,
      vendor.contact_person || null, vendor.phone || null,
      vendor.email || null, vendor.website || null,
      vendor.tax_number || null, vendor.address || null,
      vendor.city || null, vendor.country || null,
      vendor.notes || null, access.user?.id || null,
    ]);

    const saved = await pool.query(
      "SELECT * FROM inventory_vendors WHERE id = ?",
      [result.insertId]
    );

    return NextResponse.json({
      success: true,
      message: "Vendor created successfully.",
      vendor: saved.rows[0],
    }, { status: 201 });
  } catch (error) {
    console.error("Vendors POST error:", error);
    return NextResponse.json({
      success: false,
      message: error?.code === "ER_DUP_ENTRY" ? "Vendor code already exists." : "Unable to create vendor.",
    }, { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 });
  }
}