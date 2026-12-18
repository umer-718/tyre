
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

function normalizeName(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function isDuplicateError(error) {
  return (
    error?.code === "ER_DUP_ENTRY" ||
    error?.code === "23505"
  );
}

export async function GET() {
  try {
    const access = await requirePermission("inventory", "view");

    if (access.response) return access.response;

    const [categoriesResult, brandsResult] = await Promise.all([
      db.query(`
        SELECT id, name
        FROM inventory_categories
        ORDER BY name ASC
      `),
      db.query(`
        SELECT id, name
        FROM inventory_brands
        ORDER BY name ASC
      `),
    ]);

    return NextResponse.json({
      success: true,
      categories: categoriesResult.rows,
      brands: brandsResult.rows,
    });
  } catch (error) {
    console.error("Inventory options GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load product categories and brands.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("inventory", "create");

    if (access.response) return access.response;

    const body = await request.json();

    const type = String(body.type || "").trim().toLowerCase();
    const name = normalizeName(body.name);

    if (!["category", "brand"].includes(type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid option type.",
        },
        { status: 400 }
      );
    }

    if (!name || name.length > 150) {
      return NextResponse.json(
        {
          success: false,
          message: "Name is required and must not exceed 150 characters.",
        },
        { status: 400 }
      );
    }

    const table =
      type === "category"
        ? "inventory_categories"
        : "inventory_brands";

    const result = await db.query(
      `INSERT INTO ${table} (name) VALUES (?)`,
      [name]
    );

    const savedResult = await db.query(
      `SELECT id, name FROM ${table} WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    return NextResponse.json(
      {
        success: true,
        message: `${type === "category" ? "Category" : "Brand"} saved successfully.`,
        option: savedResult.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    if (isDuplicateError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: "This name already exists.",
        },
        { status: 409 }
      );
    }

    console.error("Inventory options POST error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save the category or brand.",
      },
      { status: 500 }
    );
  }
}
