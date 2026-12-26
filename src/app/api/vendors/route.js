
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

const jsonError = (message, status = 400) =>
  NextResponse.json(
    {
      success: false,
      message,
    },
    { status }
  );

function clean(value) {
  return String(value ?? "").trim();
}

export async function GET(request) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const url = new URL(request.url);

    const search = clean(url.searchParams.get("search"));
    const status = clean(url.searchParams.get("status") || "all").toLowerCase();

    if (!["all", "active", "inactive"].includes(status)) {
      return jsonError("Invalid supplier status filter.");
    }

    const filters = [];
    const values = [];

    if (search) {
      const term = `%${search}%`;

      filters.push(`
        (
          v.company_name LIKE ?
          OR v.vendor_code LIKE ?
          OR v.contact_person LIKE ?
          OR v.phone LIKE ?
          OR v.email LIKE ?
        )
      `);

      values.push(term, term, term, term, term);
    }

    if (status === "active") {
      filters.push("v.is_active = 1");
    }

    if (status === "inactive") {
      filters.push("v.is_active = 0");
    }

    const whereClause = filters.length
      ? `WHERE ${filters.join(" AND ")}`
      : "";

    const result = await pool.query(
      `
        SELECT
          v.*,
          COUNT(DISTINCT pv.product_id) AS product_count
        FROM inventory_vendors v
        LEFT JOIN inventory_product_vendors pv
          ON pv.vendor_id = v.id
        ${whereClause}
        GROUP BY v.id
        ORDER BY v.company_name ASC
      `,
      values
    );

    return NextResponse.json({
      success: true,
      vendors: result.rows || [],
      count: result.rows?.length || 0,
    });
  } catch (error) {
    console.error("Vendors GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load suppliers.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("inventory", "create");
    if (access.response) return access.response;

    let body;

    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid request body.");
    }

    const vendor = {
      vendor_code: clean(body.vendor_code ?? body.vendorCode),
      company_name: clean(
        body.company_name ?? body.companyName ?? body.name
      ),
      contact_person: clean(
        body.contact_person ?? body.contactPerson
      ),
      phone: clean(body.phone),
      email: clean(body.email),
      website: clean(body.website),
      tax_number: clean(body.tax_number ?? body.taxNumber),
      address: clean(body.address),
      city: clean(body.city),
      country: clean(body.country),
      notes: clean(body.notes),
    };

    // Required company name.
    if (!vendor.company_name) {
      return jsonError("Supplier/company name is required.");
    }

    if (vendor.company_name.length > 180) {
      return jsonError(
        "Company name cannot exceed 180 characters."
      );
    }

    // Field length validation.
    const limits = {
      vendor_code: 50,
      contact_person: 150,
      phone: 50,
      email: 180,
      website: 255,
      tax_number: 100,
      address: 500,
      city: 100,
      country: 100,
      notes: 10000,
    };

    for (const [field, maxLength] of Object.entries(limits)) {
      if (vendor[field].length > maxLength) {
        return jsonError(
          `${field.replaceAll("_", " ")} cannot exceed ${maxLength} characters.`
        );
      }
    }

    // Email validation.
    if (
      vendor.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vendor.email)
    ) {
      return jsonError("Enter a valid email address.");
    }

    // Website validation.
    if (vendor.website) {
      try {
        const website = new URL(
          /^https?:\/\//i.test(vendor.website)
            ? vendor.website
            : `https://${vendor.website}`
        );

        if (!["http:", "https:"].includes(website.protocol)) {
          return jsonError("Enter a valid website URL.");
        }
      } catch {
        return jsonError("Enter a valid website URL.");
      }
    }

    // Insert supplier.
    const result = await pool.query(
      `
        INSERT INTO inventory_vendors (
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
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        vendor.vendor_code || null,
        vendor.company_name,
        vendor.contact_person || null,
        vendor.phone || null,
        vendor.email || null,
        vendor.website || null,
        vendor.tax_number || null,
        vendor.address || null,
        vendor.city || null,
        vendor.country || null,
        vendor.notes || null,
        access.user?.id || null,
      ]
    );

    if (!result.insertId) {
      throw new Error("Supplier was not created.");
    }

    // Fetch newly created supplier.
    const saved = await pool.query(
      `
        SELECT *
        FROM inventory_vendors
        WHERE id = ?
        LIMIT 1
      `,
      [result.insertId]
    );

    if (!saved.rows?.length) {
      throw new Error("Supplier was created but could not be retrieved.");
    }

    return NextResponse.json(
      {
        success: true,
        message: "Supplier created successfully.",
        vendor: saved.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Vendors POST error:", error);

    if (error?.code === "ER_DUP_ENTRY") {
      return jsonError("Vendor code already exists.", 409);
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create supplier.",
      },
      { status: 500 }
    );
  }
}
