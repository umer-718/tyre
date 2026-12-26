
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

const jsonError = (message, status = 400) =>
  NextResponse.json({ success: false, message }, { status });

async function getId(context) {
  const params = await context.params;
  const id = Number(params.id);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function normalizeFields(body) {
  return {
    vendor_code: String(body.vendor_code ?? body.vendorCode ?? "").trim(),
    company_name: String(
      body.company_name ?? body.companyName ?? body.name ?? ""
    ).trim(),
    contact_person: String(
      body.contact_person ?? body.contactPerson ?? ""
    ).trim(),
    phone: String(body.phone ?? "").trim(),
    email: String(body.email ?? "").trim(),
    website: String(body.website ?? "").trim(),
    tax_number: String(body.tax_number ?? body.taxNumber ?? "").trim(),
    address: String(body.address ?? "").trim(),
    city: String(body.city ?? "").trim(),
    country: String(body.country ?? "").trim(),
    notes: String(body.notes ?? "").trim(),
  };
}

function validateFields(fields) {
  const limits = {
    vendor_code: 50,
    company_name: 180,
    contact_person: 150,
    phone: 50,
    email: 180,
    website: 255,
    tax_number: 100,
    city: 100,
    country: 100,
    notes: 10000,
  };

  if (!fields.company_name) {
    return "Company name is required.";
  }

  for (const [field, max] of Object.entries(limits)) {
    if (fields[field].length > max) {
      return `${field} exceeds ${max} characters.`;
    }
  }

  if (
    fields.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)
  ) {
    return "Enter a valid email address.";
  }

  if (fields.website) {
    try {
      const website = new URL(
        /^https?:\/\//i.test(fields.website)
          ? fields.website
          : `https://${fields.website}`
      );

      if (!["http:", "https:"].includes(website.protocol)) {
        return "Enter a valid website URL.";
      }
    } catch {
      return "Enter a valid website URL.";
    }
  }

  return null;
}

/* =========================================================
   GET VENDOR
========================================================= */

export async function GET(request, context) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) return jsonError("Invalid vendor ID.");

    const result = await pool.query(
      "SELECT * FROM inventory_vendors WHERE id = ? LIMIT 1",
      [id]
    );

    if (!result.rows.length) {
      return jsonError("Vendor not found.", 404);
    }

    return NextResponse.json({
      success: true,
      vendor: result.rows[0],
    });
  } catch (error) {
    console.error("Vendor GET error:", error);

    return jsonError("Unable to load vendor.", 500);
  }
}

/* =========================================================
   UPDATE VENDOR
========================================================= */

export async function PUT(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) return jsonError("Invalid vendor ID.");

    const body = await request.json();
    const fields = normalizeFields(body);

    const validationError = validateFields(fields);

    if (validationError) {
      return jsonError(validationError);
    }

    const existing = await pool.query(
      "SELECT id FROM inventory_vendors WHERE id = ? LIMIT 1",
      [id]
    );

    if (!existing.rows.length) {
      return jsonError("Vendor not found.", 404);
    }

    await pool.query(
      `
        UPDATE inventory_vendors SET
          vendor_code = ?,
          company_name = ?,
          contact_person = ?,
          phone = ?,
          email = ?,
          website = ?,
          tax_number = ?,
          address = ?,
          city = ?,
          country = ?,
          notes = ?
        WHERE id = ?
      `,
      [
        fields.vendor_code || null,
        fields.company_name,
        fields.contact_person || null,
        fields.phone || null,
        fields.email || null,
        fields.website || null,
        fields.tax_number || null,
        fields.address || null,
        fields.city || null,
        fields.country || null,
        fields.notes || null,
        id,
      ]
    );

    const updated = await pool.query(
      "SELECT * FROM inventory_vendors WHERE id = ? LIMIT 1",
      [id]
    );

    return NextResponse.json({
      success: true,
      message: "Vendor updated successfully.",
      vendor: updated.rows[0],
    });
  } catch (error) {
    console.error("Vendor PUT error:", error);

    if (error?.code === "ER_DUP_ENTRY") {
      return jsonError("Vendor code already exists.", 409);
    }

    return jsonError("Unable to update vendor.", 500);
  }
}

/* =========================================================
   ACTIVATE / DEACTIVATE VENDOR
========================================================= */

export async function PATCH(request, context) {
  try {
    const access = await requirePermission("inventory", "update");
    if (access.response) return access.response;

    const id = await getId(context);
    if (!id) return jsonError("Invalid vendor ID.");

    const body = await request.json();

    if (typeof body.is_active !== "boolean") {
      return jsonError("is_active must be true or false.");
    }

    const existing = await pool.query(
      "SELECT id FROM inventory_vendors WHERE id = ? LIMIT 1",
      [id]
    );

    if (!existing.rows.length) {
      return jsonError("Vendor not found.", 404);
    }

    await pool.query(
      "UPDATE inventory_vendors SET is_active = ? WHERE id = ?",
      [body.is_active ? 1 : 0, id]
    );

    return NextResponse.json({
      success: true,
      message: body.is_active
        ? "Vendor activated successfully."
        : "Vendor deactivated successfully.",
    });
  } catch (error) {
    console.error("Vendor PATCH error:", error);

    return jsonError("Unable to update vendor status.", 500);
  }
}
