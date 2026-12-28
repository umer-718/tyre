
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];

function normalizeRole(value) {
  return String(value ?? "").trim().toUpperCase();
}

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

async function requireRoleManagement(action = "manage") {
  const access = await requirePermission("settings", action);

  if (access.response) {
    return {
      error:
        access.response.status === 401
          ? "Authentication required."
          : "You do not have permission to perform this action.",
      status: access.response.status,
    };
  }

  const role = normalizeRole(
    access.user?.role ?? access.user?.role_name
  );

  if (!FULL_ACCESS_ROLES.includes(role)) {
    return {
      error: "Administrator or Manager access required.",
      status: 403,
    };
  }

  return { user: access.user };
}

function validRoleName(name) {
  return (
    typeof name === "string" &&
    /^[A-Z][A-Z0-9_]{1,49}$/.test(name)
  );
}

function isProtectedRole(name) {
  return FULL_ACCESS_ROLES.includes(normalizeRole(name));
}

function placeholders(values) {
  return values.map(() => "?").join(", ");
}

/*
|--------------------------------------------------------------------------
| GET - All authenticated roles can view roles and permissions
|--------------------------------------------------------------------------
*/

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return errorResponse("Authentication required.", 401);
    }

    const currentUserRole = normalizeRole(user.role);

    if (!["ADMIN", "MANAGER"].includes(currentUserRole)) {
      return errorResponse(
        "Administrator or Manager access required.",
        403
      );
    }

    const [
      rolesResult,
      modulesResult,
      permissionsResult,
      assignmentsResult,
    ] = await Promise.all([
      pool.query(
        `SELECT
           id,
           name,
           description,
           is_system,
           created_at
         FROM roles
         ORDER BY
           CASE
             WHEN UPPER(name) = 'ADMIN' THEN 0
             WHEN UPPER(name) = 'MANAGER' THEN 1
             WHEN UPPER(name) = 'EMPLOYEE' THEN 2
             ELSE 3
           END,
           name`
      ),

      pool.query(
        `SELECT
           id,
           module_key,
           name,
           description
         FROM modules
         ORDER BY id`
      ),

      pool.query(
        `SELECT
           p.id,
           p.module_id,
           p.action,
           p.description,
           m.module_key,
           m.name AS module_name
         FROM permissions p
         INNER JOIN modules m
           ON m.id = p.module_id
         ORDER BY m.id, p.id`
      ),

      pool.query(
        `SELECT role_id, permission_id
         FROM role_permissions
         ORDER BY role_id, permission_id`
      ),
    ]);

    const rolePermissions = {};

    for (const assignment of assignmentsResult.rows || []) {
      const roleId = String(assignment.role_id);

      if (!rolePermissions[roleId]) {
        rolePermissions[roleId] = [];
      }

      rolePermissions[roleId].push(
        Number(assignment.permission_id)
      );
    }

    const allPermissionIds = (
      permissionsResult.rows || []
    ).map((permission) => Number(permission.id));

    const accessibleRoles = (rolesResult.rows || []).filter((role) => {
      const roleName = normalizeRole(role.name);

      // ADMIN can see every role.
      if (currentUserRole === "ADMIN") {
        return true;
      }

      // MANAGER cannot see ADMIN.
      if (currentUserRole === "MANAGER") {
        return roleName !== "ADMIN";
      }

      return false;
    });

    const roles = accessibleRoles.map((role) => ({
      ...role,
      permissions: isProtectedRole(role.name)
        ? allPermissionIds
        : rolePermissions[String(role.id)] || [],
    }));

    return NextResponse.json({
  success: true,
  currentUserRole,
  roles,
  modules: modulesResult.rows || [],
  permissions: permissionsResult.rows || [],
});
  } catch (error) {
    console.error("Get roles error:", error);

    return errorResponse(
      "Unable to retrieve roles.",
      500
    );
  }
}

/*
|--------------------------------------------------------------------------
| POST - Create role
|--------------------------------------------------------------------------
*/

export async function POST(request) {
  const access = await requireRoleManagement("manage");

  if (access.error) {
    return errorResponse(access.error, access.status);
  }

  let client;

  try {
    const body = await request.json();

    const name = normalizeRole(body.name);
    const description = String(
      body.description || ""
    ).trim();

    if (!validRoleName(name)) {
      return errorResponse(
        "Role name must be 2-50 characters, start with a letter, and contain only letters, numbers, or underscores."
      );
    }

    if (isProtectedRole(name)) {
      return errorResponse(
        "This protected system role already exists.",
        409
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const insertResult = await client.query(
      `INSERT INTO roles (
         name,
         description,
         is_system
       )
       VALUES (?, ?, 0)`,
      [name, description || null]
    );

    const roleResult = await client.query(
      `SELECT
         id,
         name,
         description,
         is_system,
         created_at
       FROM roles
       WHERE id = ?`,
      [insertResult.insertId]
    );

    const role = roleResult.rows[0];

    await client.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         entity_type,
         entity_id,
         details
       )
       VALUES (?, 'ROLE_CREATED', 'roles', ?, ?)`,
      [
        access.user.id,
        String(role.id),
        JSON.stringify({ name: role.name }),
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message: "Role created successfully.",
        role,
      },
      { status: 201 }
    );
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => { });
    }

    if (
      error.code === "ER_DUP_ENTRY" ||
      error.code === "23505"
    ) {
      return errorResponse(
        "A role with this name already exists.",
        409
      );
    }

    console.error("Create role error:", error);

    return errorResponse(
      "Unable to create role.",
      500
    );
  } finally {
    client?.release();
  }
}

/*
|--------------------------------------------------------------------------
| PATCH - Update role and permissions
|--------------------------------------------------------------------------
*/

export async function PATCH(request) {
  const access = await requireRoleManagement("manage");

  if (access.error) {
    return errorResponse(access.error, access.status);
  }

  let client;

  try {
    const body = await request.json();

    const roleId = Number(body.roleId);

    if (!Number.isSafeInteger(roleId) || roleId <= 0) {
      return errorResponse(
        "A valid role ID is required."
      );
    }

    if (
      body.permissions !== undefined &&
      (
        !Array.isArray(body.permissions) ||
        body.permissions.some(
          (id) =>
            !Number.isSafeInteger(Number(id)) ||
            Number(id) <= 0
        )
      )
    ) {
      return errorResponse(
        "Invalid permissions list."
      );
    }

    const permissionIds =
      body.permissions === undefined
        ? undefined
        : [...new Set(body.permissions.map(Number))];

    const name =
      body.name === undefined
        ? undefined
        : normalizeRole(body.name);

    const description =
      body.description === undefined
        ? undefined
        : String(body.description).trim();

    if (
      name !== undefined &&
      !validRoleName(name)
    ) {
      return errorResponse("Invalid role name.");
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const roleResult = await client.query(
      `SELECT
         id,
         name,
         description,
         is_system
       FROM roles
       WHERE id = ?
       FOR UPDATE`,
      [roleId]
    );

    if (!roleResult.rowCount) {
      await client.query("ROLLBACK");

      return errorResponse("Role not found.", 404);
    }

    const role = roleResult.rows[0];
    const currentRoleName = normalizeRole(role.name);
    const protectedRole = isProtectedRole(role.name);

    if (
  normalizeRole(access.user.role) === "MANAGER" &&
  currentRoleName === "ADMIN"
) {
  await client.query("ROLLBACK");

  return errorResponse(
    "Managers cannot modify the ADMIN role.",
    403
  );
}

    if (
      protectedRole &&
      name !== undefined &&
      name !== currentRoleName
    ) {
      await client.query("ROLLBACK");

      return errorResponse(
        "Protected system role names cannot be changed.",
        403
      );
    }

    if (
      protectedRole &&
      permissionIds !== undefined
    ) {
      await client.query("ROLLBACK");

      return errorResponse(
        `${currentRoleName} permissions are protected.`,
        403
      );
    }

    if (
      role.is_system &&
      currentRoleName !== "EMPLOYEE" &&
      name !== undefined &&
      name !== currentRoleName
    ) {
      await client.query("ROLLBACK");

      return errorResponse(
        "System role names cannot be changed.",
        403
      );
    }

    if (
      name !== undefined ||
      description !== undefined ||
      currentRoleName === "EMPLOYEE"
    ) {
      const updatedSystem =
        currentRoleName === "EMPLOYEE"
          ? 0
          : Number(Boolean(role.is_system));

      await client.query(
        `UPDATE roles
         SET
           name = ?,
           description = ?,
           is_system = ?
         WHERE id = ?`,
        [
          name !== undefined ? name : role.name,
          description !== undefined
            ? description || null
            : role.description,
          updatedSystem,
          roleId,
        ]
      );
    }

    /*
    |--------------------------------------------------------------------------
    | Update role permissions
    |--------------------------------------------------------------------------
    */

    if (permissionIds !== undefined) {
      let validPermissions = {
        rows: [],
        rowCount: 0,
      };

      if (permissionIds.length > 0) {
        validPermissions = await client.query(
          `SELECT id
           FROM permissions
           WHERE id IN (${placeholders(permissionIds)})`,
          permissionIds
        );
      }

      if (
        Number(validPermissions.rowCount) !==
        permissionIds.length
      ) {
        await client.query("ROLLBACK");

        return errorResponse(
          "One or more permissions do not exist."
        );
      }

      await client.query(
        `DELETE FROM role_permissions
         WHERE role_id = ?`,
        [roleId]
      );

      if (permissionIds.length > 0) {
        const insertPlaceholders = permissionIds
          .map(() => "(?, ?)")
          .join(", ");

        const insertValues = permissionIds.flatMap(
          (permissionId) => [roleId, permissionId]
        );

        await client.query(
          `INSERT INTO role_permissions (
             role_id,
             permission_id
           )
           VALUES ${insertPlaceholders}`,
          insertValues
        );
      }
    }

    await client.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         entity_type,
         entity_id,
         details
       )
       VALUES (?, 'ROLE_UPDATED', 'roles', ?, ?)`,
      [
        access.user.id,
        String(roleId),
        JSON.stringify({
          previous_name: role.name,
          name: name ?? role.name,
          permissions_updated:
            permissionIds !== undefined,
          permission_count:
            permissionIds?.length,
        }),
      ]
    );

    const updated = await client.query(
      `SELECT
         id,
         name,
         description,
         is_system
       FROM roles
       WHERE id = ?`,
      [roleId]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Role updated successfully.",
      role: updated.rows[0],
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => { });
    }

    if (
      error.code === "ER_DUP_ENTRY" ||
      error.code === "23505"
    ) {
      return errorResponse(
        "A role with this name already exists.",
        409
      );
    }

    console.error("Update role error:", error);

    return errorResponse(
      "Unable to update role.",
      500
    );
  } finally {
    client?.release();
  }
}

/*
|--------------------------------------------------------------------------
| DELETE - Delete role
|--------------------------------------------------------------------------
*/

export async function DELETE(request) {
  const access = await requireRoleManagement("manage");

  if (access.error) {
    return errorResponse(access.error, access.status);
  }

  let client;

  try {
    const body = await request.json();
    const roleId = Number(body.roleId);

    if (!Number.isSafeInteger(roleId) || roleId <= 0) {
      return errorResponse(
        "A valid role ID is required."
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const roleResult = await client.query(
      `SELECT id, name, is_system
       FROM roles
       WHERE id = ?
       FOR UPDATE`,
      [roleId]
    );

    if (!roleResult.rowCount) {
      await client.query("ROLLBACK");

      return errorResponse("Role not found.", 404);
    }

    const role = roleResult.rows[0];
    const roleName = normalizeRole(role.name);

    if (
  normalizeRole(access.user.role) === "MANAGER" &&
  roleName === "ADMIN"
) {
  await client.query("ROLLBACK");

  return errorResponse(
    "Managers cannot delete the ADMIN role.",
    403
  );
}

    if (isProtectedRole(roleName)) {
      await client.query("ROLLBACK");

      return errorResponse(
        `${roleName} is a protected system role and cannot be deleted.`,
        403
      );
    }

    if (
      role.is_system &&
      roleName !== "EMPLOYEE"
    ) {
      await client.query("ROLLBACK");

      return errorResponse(
        "System roles cannot be deleted.",
        403
      );
    }

    const firstAdminResult = await client.query(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE is_first_admin = 1
         AND (
           role_id = ?
           OR requested_role_id = ?
         )`,
      [roleId, roleId]
    );

    if (
      Number(firstAdminResult.rows[0]?.total || 0) > 0
    ) {
      await client.query("ROLLBACK");

      return errorResponse(
        "This role is linked to the first administrator and cannot be deleted.",
        403
      );
    }

    const assignedUsersResult = await client.query(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE role_id = ?
          OR requested_role_id = ?`,
      [roleId, roleId]
    );

    const assignedUsers = Number(
      assignedUsersResult.rows[0]?.total || 0
    );

    if (assignedUsers > 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message:
            `This role is assigned to ${assignedUsers} user account(s). ` +
            "Reassign those accounts to another role before deleting it.",
          assignedUsers,
        },
        { status: 409 }
      );
    }

    await client.query(
      `DELETE FROM role_permissions
       WHERE role_id = ?`,
      [roleId]
    );

    await client.query(
      `INSERT INTO audit_logs (
         user_id,
         action,
         entity_type,
         entity_id,
         details
       )
       VALUES (?, 'ROLE_DELETED', 'roles', ?, ?)`,
      [
        access.user.id,
        String(roleId),
        JSON.stringify({ name: role.name }),
      ]
    );

    await client.query(
      `DELETE FROM roles
       WHERE id = ?`,
      [roleId]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Role deleted successfully.",
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => { });
    }

    console.error("Delete role error:", error);

    return errorResponse(
      "Unable to delete role.",
      500
    );
  } finally {
    client?.release();
  }
}
