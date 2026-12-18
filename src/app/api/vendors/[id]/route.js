import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

async function getId(context) {
  const params = await context.params;
  const id = Number(params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(request, context) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) return NextResponse.json({ success: false, message: "Invalid vendor ID." }, { status: 400 });

    const result = await pool.query("SELECT * FROM inventory_vendors WHERE id = ? LIMIT 1", [id]);
    if (!result.rows.length) return NextResponse.json({ success: false, message: "Vendor not found." }, { status: 404 });

    return NextResponse.json({ success: true, vendor: result.rows[0] });
  } catch (error) {
    console.error("Vendor GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load vendor." }, { status: 500 });
  }
}

export async function PUT(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) return NextResponse.json({ success: false, message: "Invalid vendor ID." }, { status: 400 });

    const body = await request.json();
    const fields = {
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

    const limits = {
      vendor_code: 50, company_name: 180, contact_person: 150,
      phone: 50, email: 180, website: 255, tax_number: 100,
      city: 100, country: 100, notes: 10000,
    };

    if (!fields.company_name) {
      return NextResponse.json({ success: false, message: "Company name is required." }, { status: 400 });
    }

    for (const [field, max] of Object.entries(limits)) {
      if (fields[field].length > max) {
        return NextResponse.json({ success: false, message: `${field} exceeds ${max} characters.` }, { status: 400 });
      }
    }

    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      return NextResponse.json({ success: false, message: "Enter a valid email address." }, { status: 400 });
    }

    const result = await pool.query(`
      UPDATE inventory_vendors SET
        vendor_code = ?, company_name = ?, contact_person = ?, phone = ?,
        email = ?, website = ?, tax_number = ?, address = ?, city = ?,
        country = ?, notes = ?
      WHERE id = ?
    `, [
      fields.vendor_code || null, fields.company_name,
      fields.contact_person || null, fields.phone || null,
      fields.email || null, fields.website || null,
      fields.tax_number || null, fields.address || null,
      fields.city || null, fields.country || null,
      fields.notes || null, id,
    ]);

    const existing = await pool.query("SELECT id FROM inventory_vendors WHERE id = ?", [id]);
    if (!existing.rows.length) return NextResponse.json({ success: false, message: "Vendor not found." }, { status: 404 });

    return NextResponse.json({ success: true, message: "Vendor updated successfully." });
  } catch (error) {
    console.error("Vendor PUT error:", error);
    return NextResponse.json({
      success: false,
      message: error?.code === "ER_DUP_ENTRY" ? "Vendor code already exists." : "Unable to update vendor.",
    }, { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) return NextResponse.json({ success: false, message: "Invalid vendor ID." }, { status: 400 });

    const body = await request.json();
    if (typeof body.is_active !== "boolean") {
      return NextResponse.json({ success: false, message: "is_active must be true or false." }, { status: 400 });
    }

    const result = await pool.query(
      "UPDATE inventory_vendors SET is_active = ? WHERE id = ?",
      [body.is_active ? 1 : 0, id]
    );

    const existing = await pool.query("SELECT id FROM inventory_vendors WHERE id = ?", [id]);
    if (!existing.rows.length) return NextResponse.json({ success: false, message: "Vendor not found." }, { status: 404 });

    return NextResponse.json({
      success: true,
      message: body.is_active ? "Vendor activated." : "Vendor deactivated.",
    });
  } catch (error) {
    console.error("Vendor status error:", error);
    return NextResponse.json({ success: false, message: "Unable to update vendor status." }, { status: 500 });
  }
}