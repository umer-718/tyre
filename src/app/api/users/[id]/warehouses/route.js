
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function validUserId(value) {
  return /^\d+$/.test(String(value)) &&
    Number(value) > 0 &&
    Number.isSafeInteger(Number(value));
}

function normalizeRole(value) {
  return String(value ?? "").trim().toUpperCase();
}

/*
|--------------------------------------------------------------------------
| ADMIN authorization for warehouse assignment updates
|--------------------------------------------------------------------------
*/

async function authorizeAdmin(action) {
  const access = await requirePermission(
    "users",
    action
  );

  if (access.response) {
    return { response: access.response };
  }

  if (
    normalizeRole(access.user?.role ?? access.user?.role_name) !==
    "ADMIN"
  ) {
    return {
      response: errorResponse(
        "Administrator access required.",
        403
      ),
    };
  }

  return { user: access.user };
}

/*
|--------------------------------------------------------------------------
| GET - View user warehouse assignments
|--------------------------------------------------------------------------
*/

export async function GET(request, { params }) {
  try {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return errorResponse(
        "Authentication required.",
        401
      );
    }

    const { id } = await params;

    if (!validUserId(id)) {
      return errorResponse(
        "Invalid user ID."
      );
    }

    const userId = Number(id);

    const userResult = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.status,
         r.name AS role

       FROM users u

       INNER JOIN roles r
         ON r.id = u.role_id

       WHERE u.id = ?`,
      [userId]
    );

    if (!userResult.rowCount) {
      return errorResponse(
        "User not found.",
        404
      );
    }

    const result = await pool.query(
      `SELECT
         w.id,
         w.name,
         w.code,
         w.is_active,

         CASE
           WHEN uwa.user_id IS NOT NULL THEN 1
           ELSE 0
         END AS assigned

       FROM warehouses w

       LEFT JOIN user_warehouse_access uwa
         ON uwa.warehouse_id = w.id
        AND uwa.user_id = ?

       ORDER BY w.name`,
      [userId]
    );

    return NextResponse.json({
      success: true,
      user: userResult.rows[0],
      warehouses: result.rows || [],
    });
  } catch (error) {
    console.error(
      "User warehouse GET error:",
      error
    );

    return errorResponse(
      "Unable to load user warehouse access.",
      500
    );
  }
}

/*
|--------------------------------------------------------------------------
| PUT - Update user warehouse assignments
|--------------------------------------------------------------------------
*/

export async function PUT(request, { params }) {
  const access = await authorizeAdmin("update");

  if (access.response) {
    return access.response;
  }

  const { id } = await params;

  if (!validUserId(id)) {
    return errorResponse(
      "Invalid user ID."
    );
  }

  const userId = Number(id);

  let body;

  try {
    body = await request.json();
  } catch {
    return errorResponse(
      "Invalid request body."
    );
  }

  const warehouseIds = body.warehouseIds;

  if (
    !Array.isArray(warehouseIds) ||
    warehouseIds.some(
      (value) =>
        !/^\d+$/.test(String(value)) ||
        !Number.isSafeInteger(Number(value)) ||
        Number(value) <= 0
    )
  ) {
    return errorResponse(
      "warehouseIds must be an array of valid warehouse IDs."
    );
  }

  const ids = [
    ...new Set(warehouseIds.map(Number)),
  ];

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const userResult = await client.query(
      `SELECT
         u.id,
         r.name AS role

       FROM users u

       INNER JOIN roles r
         ON r.id = u.role_id

       WHERE u.id = ?

       FOR UPDATE`,
      [userId]
    );

    if (!userResult.rowCount) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "User not found.",
        404
      );
    }

    const targetRole = normalizeRole(
      userResult.rows[0].role
    );

    if (targetRole === "ADMIN") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "Admin accounts automatically have access to all warehouses.",
        400
      );
    }

    /*
    |--------------------------------------------------------------------------
    | Validate selected warehouses
    |--------------------------------------------------------------------------
    */

    if (ids.length > 0) {
      const warehousePlaceholders = ids
        .map(() => "?")
        .join(", ");

      const valid = await client.query(
        `SELECT id
         FROM warehouses
         WHERE id IN (${warehousePlaceholders})
           AND is_active = 1`,
        ids
      );

      if (
        Number(valid.rowCount) !== ids.length
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return errorResponse(
          "One or more warehouses do not exist or are inactive."
        );
      }
    }

    /*
    |--------------------------------------------------------------------------
    | Replace warehouse assignments
    |--------------------------------------------------------------------------
    */

    await client.query(
      `DELETE FROM user_warehouse_access
       WHERE user_id = ?`,
      [userId]
    );

    if (ids.length > 0) {
      const insertPlaceholders = ids
        .map(() => "(?, ?)")
        .join(", ");

      const insertValues = ids.flatMap(
        (warehouseId) => [
          userId,
          warehouseId,
        ]
      );

      await client.query(
        `INSERT INTO user_warehouse_access (
           user_id,
           warehouse_id
         )
         VALUES ${insertPlaceholders}`,
        insertValues
      );
    }

    /*
    |--------------------------------------------------------------------------
    | Audit log
    |--------------------------------------------------------------------------
    */

    await client.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         entity_type,
         entity_id,
         details
       )
       VALUES (
         ?,
         'USER_WAREHOUSES_UPDATED',
         'user',
         ?,
         ?
       )`,
      [
        access.user.id,
        String(userId),
        JSON.stringify({
          warehouseIds: ids,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message:
        "User warehouse access updated successfully.",
      warehouseIds: ids,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error(
      "User warehouse PUT error:",
      error
    );

    return errorResponse(
      "Unable to update warehouse assignments.",
      500
    );
  } finally {
    client?.release();
  }
}
