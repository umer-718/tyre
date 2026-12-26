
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

function getRows(result) {
  if (Array.isArray(result?.rows)) return result.rows;
  if (Array.isArray(result?.[0])) return result[0];
  return [];
}

function getInsertId(result) {
  return result?.insertId ?? result?.[0]?.insertId;
}

export async function GET() {
  try {
    const access = await requirePermission("inventory", "view");
    if (access.response) return access.response;

    const [categoriesResult, brandsResult] = await Promise.all([
      db.query(`
        SELECT id, name, parent_id
        FROM inventory_categories
        ORDER BY
          CASE WHEN parent_id IS NULL THEN 0 ELSE 1 END,
          name ASC
      `),
      db.query(`
        SELECT id, name, image_url
        FROM inventory_brands
        ORDER BY name ASC
      `),
    ]);

    return NextResponse.json({
      success: true,
      categories: getRows(categoriesResult),
      brands: getRows(brandsResult),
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
    const imageUrl = String(body.imageUrl || "").trim();

    if (!["category", "brand"].includes(type)) {
      return NextResponse.json(
        { success: false, message: "Invalid option type." },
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

    if (imageUrl && (
      imageUrl.length > 2048 ||
      !imageUrl.startsWith("/uploads/inventory/")
    )) {
      return NextResponse.json(
        { success: false, message: "Invalid image path." },
        { status: 400 }
      );
    }

    if (type === "category") {
      const categoryType = String(
        body.categoryType || "parent"
      ).trim().toLowerCase();

      if (!["parent", "subcategory"].includes(categoryType)) {
        return NextResponse.json(
          { success: false, message: "Invalid category type." },
          { status: 400 }
        );
      }

      let parentId = null;

      if (categoryType === "subcategory") {
        parentId = Number(body.parentId);

        if (!Number.isSafeInteger(parentId) || parentId <= 0) {
          return NextResponse.json(
            {
              success: false,
              message: "Please select a valid parent category.",
            },
            { status: 400 }
          );
        }

        const parentResult = await db.query(
          `
            SELECT id
            FROM inventory_categories
            WHERE id = ?
              AND parent_id IS NULL
            LIMIT 1
          `,
          [parentId]
        );

        if (!getRows(parentResult).length) {
          return NextResponse.json(
            {
              success: false,
              message: "Selected parent category does not exist.",
            },
            { status: 400 }
          );
        }
      }

      const result = await db.query(
        `
          INSERT INTO inventory_categories (name, parent_id)
          VALUES (?, ?)
        `,
        [name, parentId]
      );

      const savedResult = await db.query(
        `
          SELECT id, name, parent_id
          FROM inventory_categories
          WHERE id = ?
          LIMIT 1
        `,
        [getInsertId(result)]
      );

      const option = getRows(savedResult)[0];

      return NextResponse.json(
        {
          success: true,
          message:
            categoryType === "subcategory"
              ? "Subcategory saved successfully."
              : "Parent category saved successfully.",
          option,
        },
        { status: 201 }
      );
    }

    const result = await db.query(
      `
        INSERT INTO inventory_brands (name, image_url)
        VALUES (?, ?)
      `,
      [name, imageUrl || null]
    );

    const savedResult = await db.query(
      `
        SELECT id, name, image_url
        FROM inventory_brands
        WHERE id = ?
        LIMIT 1
      `,
      [getInsertId(result)]
    );

    return NextResponse.json(
      {
        success: true,
        message: "Brand saved successfully.",
        option: getRows(savedResult)[0],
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
