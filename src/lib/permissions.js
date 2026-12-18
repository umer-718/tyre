
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/* =========================================================
   ROLE CONFIGURATION
========================================================= */

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

/* =========================================================
   GET USER PERMISSIONS

   ADMIN and MANAGER:
   Automatically receive all permissions.

   CUSTOM ROLES / EMPLOYEE:
   Receive only permissions assigned through Role Management.

   Hidden modules are included automatically.
   Settings permissions are included when assigned.
========================================================= */

export async function getUserPermissions(userId) {
  if (!userId) return [];

  const result = await pool.query(
    `SELECT
       m.module_key,
       m.name AS module_name,
       p.action
     FROM users u
     JOIN roles r
       ON r.id = u.role_id
     JOIN permissions p
       ON 1 = 1
     JOIN modules m
       ON m.id = p.module_id
     LEFT JOIN role_permissions rp
       ON rp.role_id = u.role_id
       AND rp.permission_id = p.id
     WHERE u.id = $1
       AND u.status = 'ACTIVE'
       AND (
         UPPER(TRIM(r.name)) IN ('ADMIN', 'MANAGER')
         OR rp.permission_id IS NOT NULL
       )
     ORDER BY
       m.module_key,
       p.id`,
    [userId]
  );

  return result.rows;
}

/* =========================================================
   CHECK SINGLE PERMISSION

   Full-access roles:
   Always allowed.

   Other roles:
   Must have the exact module/action permission assigned.
========================================================= */

export async function hasPermission(userId, moduleKey, action) {
  if (!userId || !moduleKey || !action) {
    return false;
  }

  const result = await pool.query(
    `SELECT
       CASE
         WHEN EXISTS (
           SELECT 1
           FROM users u
           JOIN roles r
             ON r.id = u.role_id
           WHERE u.id = $1
             AND u.status = 'ACTIVE'
             AND UPPER(TRIM(r.name)) IN ('ADMIN', 'MANAGER')
         )
         THEN TRUE

         WHEN EXISTS (
           SELECT 1
           FROM users u
           JOIN role_permissions rp
             ON rp.role_id = u.role_id
           JOIN permissions p
             ON p.id = rp.permission_id
           JOIN modules m
             ON m.id = p.module_id
           WHERE u.id = $1
             AND u.status = 'ACTIVE'
             AND LOWER(TRIM(m.module_key)) = LOWER(TRIM($2))
             AND LOWER(TRIM(p.action)) = LOWER(TRIM($3))
         )
         THEN TRUE

         ELSE FALSE
       END AS allowed`,
    [userId, moduleKey, action]
  );

  const allowed = result.rows[0]?.allowed;

  return allowed === true || Number(allowed) === 1;
}

/* =========================================================
   REQUIRE PERMISSION

   Use this function in API routes.

   Example:
   const access = await requirePermission("settings", "view");

   if (access.response) {
     return access.response;
   }

   ADMIN and MANAGER bypass individual permission assignments.
   Other roles must have the requested permission.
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
