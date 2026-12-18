import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

async function authorizeAdmin(action) {
  const access = await requirePermission("users", action);

  if (access.response) {
    return { response: access.response };
  }

  if (access.user.role !== "ADMIN") {
    return {
      response: NextResponse.json(
        { success: false, message: "Administrator access required." },
        { status: 403 }
      ),
    };
  }

  return { user: access.user };
}

export async function GET(request, { params }) {
  try {
    const access = await authorizeAdmin("view");
    if (access.response) return access.response;

    const { id } = await params;

    if (!/^\d+$/.test(String(id))) {
      return NextResponse.json(
        { success: false, message: "Invalid user ID." },
        { status: 400 }
      );
    }

    const userResult = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.status, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [id]
    );

    if (userResult.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    const result = await pool.query(
      `SELECT w.id, w.name, w.code, w.is_active,
              (uwa.user_id IS NOT NULL) AS assigned
       FROM warehouses w
       LEFT JOIN user_warehouse_access uwa
         ON uwa.warehouse_id = w.id AND uwa.user_id = $1
       ORDER BY w.name`,
      [id]
    );

    return NextResponse.json({
      success: true,
      user: userResult.rows[0],
      warehouses: result.rows,
    });
  } catch (error) {
    console.error("User warehouse GET error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load user warehouse access." },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  const access = await authorizeAdmin("update");
  if (access.response) return access.response;

  const { id } = await params;

  if (!/^\d+$/.test(String(id))) {
    return NextResponse.json(
      { success: false, message: "Invalid user ID." },
      { status: 400 }
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body." },
      { status: 400 }
    );
  }

  const warehouseIds = body.warehouseIds;

  if (
    !Array.isArray(warehouseIds) ||
    warehouseIds.some(
      (value) => !/^\d+$/.test(String(value))
    )
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "warehouseIds must be an array of valid warehouse IDs.",
      },
      { status: 400 }
    );
  }

  const ids = [...new Set(warehouseIds.map(String))];
  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const userResult = await client.query(
      `SELECT u.id, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1
       FOR UPDATE OF u`,
      [id]
    );

    if (userResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    if (userResult.rows[0].role === "ADMIN") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "Admin accounts automatically have access to all warehouses.",
        },
        { status: 400 }
      );
    }

    if (ids.length > 0) {
      const warehousePlaceholders = ids.map(() => "?").join(", ");

      const valid = await client.query(
        `SELECT id
         FROM warehouses
         WHERE id IN (${warehousePlaceholders})
           AND is_active = TRUE`,
        ids
      );

      if (valid.rowCount !== ids.length) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return NextResponse.json(
          {
            success: false,
            message: "One or more warehouses do not exist or are inactive.",
          },
          { status: 400 }
        );
      }
    }

    await client.query(
      "DELETE FROM user_warehouse_access WHERE user_id = $1",
      [id]
    );

    if (ids.length > 0) {
      const warehouseInsertPlaceholders = ids
        .map(() => "(?, ?)")
        .join(", ");

      const warehouseValues = ids.flatMap(
        (warehouseId) => [id, warehouseId]
      );

      await client.query(
        `INSERT INTO user_warehouse_access (user_id, warehouse_id)
         VALUES ${warehouseInsertPlaceholders}`,
        warehouseValues
      );
    }

    await client.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'USER_WAREHOUSES_UPDATED', 'user', $2, $3)`,
      [
        access.user.id,
        id,
        JSON.stringify({ warehouseIds: ids }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: "User warehouse access updated successfully.",
      warehouseIds: ids,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("User warehouse PUT error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update warehouse assignments." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
