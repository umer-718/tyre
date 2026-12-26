import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getUserPermissions } from "@/lib/permissions";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    // Check the actual role of the logged-in user.
    const userResult = await pool.query(
      `SELECT
         u.id AS user_id,
         u.role_id,
         u.status,
         r.name AS role_name
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?`,
      [user.id]
    );

    const permissions = await getUserPermissions(user.id);

    const coaPermissions = permissions.filter(
      (permission) =>
        String(permission.module_key).trim().toLowerCase() ===
        "chart_of_accounts"
    );

    const accountingPermissions = permissions.filter(
      (permission) =>
        String(permission.module_key).trim().toLowerCase() ===
        "accounting_reports"
    );

    return NextResponse.json({
      success: true,
      diagnostic: {
        loggedInUserId: user.id,
        databaseUser: userResult.rows?.[0] || null,
        coaPermissions,
        accountingPermissions,
      },
      permissions: permissions.map((permission) => ({
        module: permission.module_key,
        moduleName: permission.module_name,
        action: permission.action,
      })),
    });
  } catch (error) {
    console.error("PERMISSIONS DIAGNOSTIC ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load permissions.",
        error: error.message,
      },
      { status: 500 }
    );
  }
}