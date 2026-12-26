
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

/*
|--------------------------------------------------------------------------
| GET - View all users
|--------------------------------------------------------------------------
*/

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return errorResponse("Authentication required.", 401);
    }

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.phone,
         u.employee_code,
         u.status,
         u.is_first_admin,
         u.created_at,
         u.last_login_at,
         r.name AS role,
         requested_role.name AS requested_role

       FROM users u

       INNER JOIN roles r
         ON r.id = u.role_id

       LEFT JOIN roles requested_role
         ON requested_role.id = u.requested_role_id

       ORDER BY
         CASE
           WHEN u.status = 'PENDING' THEN 0
           ELSE 1
         END,
         u.created_at DESC`
    );

    return NextResponse.json({
      success: true,
      users: result.rows || [],
    });
  } catch (error) {
    console.error("Get users error:", error);

    return errorResponse(
      "Unable to retrieve users.",
      500
    );
  }
}

/*
|--------------------------------------------------------------------------
| POST - Approve or reject registration
|--------------------------------------------------------------------------
*/

export async function POST(request) {
  const access = await requirePermission(
    "users",
    "approve"
  );

  if (access.response) {
    return access.response;
  }

  let client;

  try {
    const body = await request.json();

    const userId = Number(body.userId);
    const decision = String(
      body.decision || ""
    ).trim().toUpperCase();

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return errorResponse(
        "A valid user ID is required."
      );
    }

    if (!["APPROVE", "REJECT"].includes(decision)) {
      return errorResponse(
        "Decision must be APPROVE or REJECT."
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const pendingResult = await client.query(
      `SELECT
         id,
         full_name,
         email,
         role_id,
         requested_role_id
       FROM users
       WHERE id = ?
         AND status = 'PENDING'
       FOR UPDATE`,
      [userId]
    );

    if (!pendingResult.rowCount) {
      await client.query("ROLLBACK");

      return errorResponse(
        "Pending registration not found.",
        404
      );
    }

    const pendingUser = pendingResult.rows[0];

    if (decision === "APPROVE") {
      if (!pendingUser.requested_role_id) {
        await client.query("ROLLBACK");

        return errorResponse(
          "The requested role is missing."
        );
      }

      const roleResult = await client.query(
        `SELECT id, name
         FROM roles
         WHERE id = ?`,
        [pendingUser.requested_role_id]
      );

      if (!roleResult.rowCount) {
        await client.query("ROLLBACK");

        return errorResponse(
          "The requested role no longer exists."
        );
      }

      await client.query(
        `UPDATE users
         SET
           role_id = requested_role_id,
           status = 'ACTIVE',
           approved_by = ?,
           approved_at = NOW(),
           updated_at = NOW()
         WHERE id = ?`,
        [access.user.id, userId]
      );
    } else {
      await client.query(
        `UPDATE users
         SET
           status = 'REJECTED',
           updated_at = NOW()
         WHERE id = ?`,
        [userId]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         entity_type,
         entity_id,
         details
       )
       VALUES (?, ?, 'users', ?, ?)`,
      [
        access.user.id,
        decision === "APPROVE"
          ? "USER_REGISTRATION_APPROVED"
          : "USER_REGISTRATION_REJECTED",
        String(userId),
        JSON.stringify({
          target_user: pendingUser.email,
          requested_role_id:
            pendingUser.requested_role_id,
          decision,
        }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message:
        decision === "APPROVE"
          ? "Registration approved successfully."
          : "Registration rejected successfully.",
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("User decision error:", error);

    return errorResponse(
      "Unable to process this registration.",
      500
    );
  } finally {
    client?.release();
  }
}
