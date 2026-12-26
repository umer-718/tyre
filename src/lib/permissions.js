import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/* =========================================================
   HELPERS
========================================================= */

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

/* =========================================================
   GET USER PERMISSIONS
   ADMIN / MANAGER: All permissions
   OTHER ROLES: Assigned permissions only
========================================================= */

export async function getUserPermissions(userId) {
  if (!userId) return [];

  const result = await db.query(
    `
    SELECT
      m.module_key,
      m.name AS module_name,
      p.action
    FROM users u
    INNER JOIN roles r
      ON r.id = u.role_id
    INNER JOIN role_permissions rp
      ON rp.role_id = u.role_id
    INNER JOIN permissions p
      ON p.id = rp.permission_id
    INNER JOIN modules m
      ON m.id = p.module_id
    WHERE u.id = ?
      AND UPPER(TRIM(u.status)) = 'ACTIVE'
      AND UPPER(TRIM(r.name)) NOT IN ('ADMIN', 'MANAGER')

    UNION

    SELECT
      m.module_key,
      m.name AS module_name,
      p.action
    FROM users u
    INNER JOIN roles r
      ON r.id = u.role_id
    INNER JOIN permissions p
      ON 1 = 1
    INNER JOIN modules m
      ON m.id = p.module_id
    WHERE u.id = ?
      AND UPPER(TRIM(u.status)) = 'ACTIVE'
      AND UPPER(TRIM(r.name)) IN ('ADMIN', 'MANAGER')

    ORDER BY module_key, action
    `,
    [userId, userId]
  );

  return result?.rows || [];
}

/* =========================================================
   CHECK SINGLE PERMISSION
========================================================= */

export async function hasPermission(userId, moduleKey, action) {
  if (!userId || !moduleKey || !action) {
    return false;
  }

  const result = await db.query(
    `
    SELECT EXISTS (
      SELECT 1
      FROM users u
      INNER JOIN roles r
        ON r.id = u.role_id
      INNER JOIN permissions p
        ON LOWER(TRIM(p.action)) = LOWER(TRIM(?))
      INNER JOIN modules m
        ON m.id = p.module_id
      LEFT JOIN role_permissions rp
        ON rp.role_id = u.role_id
        AND rp.permission_id = p.id
      WHERE u.id = ?
        AND UPPER(TRIM(u.status)) = 'ACTIVE'
        AND LOWER(TRIM(m.module_key)) = LOWER(TRIM(?))
        AND (
          UPPER(TRIM(r.name)) IN ('ADMIN', 'MANAGER')
          OR rp.permission_id IS NOT NULL
        )
    ) AS allowed
    `,
    [action, userId, moduleKey]
  );

  return Number(result?.rows?.[0]?.allowed ?? 0) === 1;
}

/* =========================================================
   REQUIRE PERMISSION
========================================================= */

export async function requirePermission(moduleKey, action) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      ),
    };
  }

  const allowed = await hasPermission(
    user.id,
    moduleKey,
    action
  );

  if (!allowed) {
    return {
      user,
      response: NextResponse.json(
        {
          success: false,
          message: "You do not have permission to perform this action.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    user,
    response: null,
  };
}