
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];

function normalizeRole(value) {
  return String(value ?? "").trim().toUpperCase();
}

async function requireAdmin(action = "view") {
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

  const currentRole = normalizeRole(
    access.user?.role ?? access.user?.role_name
  );

  if (!FULL_ACCESS_ROLES.includes(currentRole)) {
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

export async function GET() {
  try {
    const access = await requireAdmin("view");

    if (access.error) {
      return NextResponse.json(
        { success: false, message: access.error },
        { status: access.status }
      );
    }

    const [
      rolesResult,
      modulesResult,
      permissionsResult,
      assignmentsResult,
    ] = await Promise.all([
      pool.query(
        `SELECT id, name, description, is_system, created_at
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
        `SELECT id, module_key, name, description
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
         JOIN modules m ON m.id = p.module_id
         ORDER BY m.id, p.id`
      ),

      pool.query(
        `SELECT role_id, permission_id
         FROM role_permissions
         ORDER BY role_id, permission_id`
      ),
    ]);

    const rolePermissions = {};

    for (const assignment of assignmentsResult.rows) {
      const roleId = String(assignment.role_id);

      if (!rolePermissions[roleId]) {
        rolePermissions[roleId] = [];
      }

      rolePermissions[roleId].push(assignment.permission_id);
    }

    const allPermissionIds = permissionsResult.rows.map(
      (permission) => permission.id
    );

    const roles = rolesResult.rows.map((role) => ({
      ...role,
      permissions: isProtectedRole(role.name)
        ? allPermissionIds
        : rolePermissions[String(role.id)] || [],
    }));

    return NextResponse.json({
      success: true,
      roles,
      modules: modulesResult.rows,
      permissions: permissionsResult.rows,
    });
  } catch (error) {
    console.error("Get roles error:", error.message);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve roles." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const access = await requireAdmin("manage");

  if (access.error) {
    return NextResponse.json(
      { success: false, message: access.error },
      { status: access.status }
    );
  }

  let client;

  try {
    const body = await request.json();
    const name = normalizeRole(body.name);
    const description = String(body.description || "").trim();

    if (!validRoleName(name)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Role name must be 2-50 characters, start with a letter, and contain only letters, numbers, or underscores.",
        },
        { status: 400 }
      );
    }

    if (isProtectedRole(name)) {
      return NextResponse.json(
        {
          success: false,
          message: "This protected system role already exists.",
        },
        { status: 409 }
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const insertResult = await client.query(
      `INSERT INTO roles (name, description, is_system)
       VALUES ($1, $2, FALSE)`,
      [name, description || null]
    );

    const roleResult = await client.query(
      `SELECT id, name, description, is_system, created_at
       FROM roles
       WHERE id = $1`,
      [insertResult.insertId]
    );

    const role = roleResult.rows[0];

    await client.query(
      `INSERT INTO audit_logs
         (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'ROLE_CREATED', 'roles', $2, $3)`,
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
      await client.query("ROLLBACK").catch(() => {});
    }

    if (error.code === "23505" || error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { success: false, message: "A role with this name already exists." },
        { status: 409 }
      );
    }

    console.error("Create role error:", error.message);

    return NextResponse.json(
      { success: false, message: "Unable to create role." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

export async function PATCH(request) {
  const access = await requireAdmin("manage");

  if (access.error) {
    return NextResponse.json(
      { success: false, message: access.error },
      { status: access.status }
    );
  }

  let client;

  try {
    const body = await request.json();
    const roleId = Number(body.roleId);

    if (!Number.isSafeInteger(roleId) || roleId <= 0) {
      return NextResponse.json(
        { success: false, message: "A valid role ID is required." },
        { status: 400 }
      );
    }

    if (
      body.permissions !== undefined &&
      (!Array.isArray(body.permissions) ||
        body.permissions.some(
          (id) => !Number.isSafeInteger(Number(id)) || Number(id) <= 0
        ))
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid permissions list." },
        { status: 400 }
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

    if (name !== undefined && !validRoleName(name)) {
      return NextResponse.json(
        { success: false, message: "Invalid role name." },
        { status: 400 }
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const roleResult = await client.query(
      `SELECT id, name, description, is_system
       FROM roles
       WHERE id = $1
       FOR UPDATE`,
      [roleId]
    );

    if (!roleResult.rowCount) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Role not found." },
        { status: 404 }
      );
    }

    const role = roleResult.rows[0];
    const protectedRole = isProtectedRole(role.name);

    if (protectedRole && name !== undefined && name !== normalizeRole(role.name)) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Protected system role names cannot be changed." },
        { status: 403 }
      );
    }

    if (protectedRole && permissionIds !== undefined) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message: `${normalizeRole(role.name)} permissions are protected.`,
        },
        { status: 403 }
      );
    }

    // EMPLOYEE is intentionally treated as a normal, editable role.
    // Other system roles remain protected from renaming.
    if (
      role.is_system &&
      normalizeRole(role.name) !== "EMPLOYEE" &&
      name !== undefined &&
      name !== normalizeRole(role.name)
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "System role names cannot be changed." },
        { status: 403 }
      );
    }

    if (name !== undefined || description !== undefined) {
      await client.query(
        `UPDATE roles
         SET name = COALESCE($2, name),
             description = COALESCE($3, description),
             is_system = CASE
               WHEN UPPER(name) = 'EMPLOYEE' THEN FALSE
               ELSE is_system
             END
         WHERE id = $1`,
        [roleId, name ?? null, description ?? null]
      );
    }

    if (permissionIds !== undefined) {
      const permissionPlaceholders = permissionIds.map(() => "?").join(", ");

      const validPermissions = permissionIds.length
        ? await client.query(
            `SELECT id
             FROM permissions
             WHERE id IN (${permissionPlaceholders})`,
            permissionIds
          )
        : { rows: [], rowCount: 0 };

      if (validPermissions.rowCount !== permissionIds.length) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { success: false, message: "One or more permissions do not exist." },
          { status: 400 }
        );
      }

      await client.query(
        "DELETE FROM role_permissions WHERE role_id = $1",
        [roleId]
      );

      if (permissionIds.length > 0) {
        const permissionInsertPlaceholders = permissionIds
          .map(() => "(?, ?)")
          .join(", ");

        const permissionValues = permissionIds.flatMap(
          (permissionId) => [roleId, permissionId]
        );

        await client.query(
          `INSERT INTO role_permissions (role_id, permission_id)
           VALUES ${permissionInsertPlaceholders}`,
          permissionValues
        );
      }
    }

    await client.query(
      `INSERT INTO audit_logs
         (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'ROLE_UPDATED', 'roles', $2, $3)`,
      [
        access.user.id,
        String(roleId),
        JSON.stringify({
          role: role.name,
          name: name ?? role.name,
          permissions_updated: permissionIds !== undefined,
          permission_count: permissionIds?.length,
        }),
      ]
    );

    const updated = await client.query(
      `SELECT id, name, description, is_system
       FROM roles
       WHERE id = $1`,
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
      await client.query("ROLLBACK").catch(() => {});
    }

    if (error.code === "23505" || error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { success: false, message: "A role with this name already exists." },
        { status: 409 }
      );
    }

    console.error("Update role error:", error.message);

    return NextResponse.json(
      { success: false, message: "Unable to update role." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

export async function DELETE(request) {
  const access = await requireAdmin("manage");

  if (access.error) {
    return NextResponse.json(
      { success: false, message: access.error },
      { status: access.status }
    );
  }

  let client;

  try {
    const body = await request.json();
    const roleId = Number(body.roleId);

    if (!Number.isSafeInteger(roleId) || roleId <= 0) {
      return NextResponse.json(
        { success: false, message: "A valid role ID is required." },
        { status: 400 }
      );
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const roleResult = await client.query(
      `SELECT id, name, is_system
       FROM roles
       WHERE id = $1
       FOR UPDATE`,
      [roleId]
    );

    if (!roleResult.rowCount) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Role not found." },
        { status: 404 }
      );
    }

    const role = roleResult.rows[0];
    const roleName = normalizeRole(role.name);

    if (isProtectedRole(roleName)) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message: `${roleName} is a protected system role and cannot be deleted.`,
        },
        { status: 403 }
      );
    }

    // EMPLOYEE is no longer protected. It can be deleted like any
    // other ordinary role, provided no accounts are assigned to it.
    if (role.is_system && roleName !== "EMPLOYEE") {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "System roles cannot be deleted." },
        { status: 403 }
      );
    }

    const firstAdminResult = await client.query(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE is_first_admin = TRUE
         AND (role_id = $1 OR requested_role_id = $1)`,
      [roleId]
    );

    if (Number(firstAdminResult.rows[0]?.total || 0) > 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message:
            "This role is linked to the first administrator and cannot be deleted.",
        },
        { status: 403 }
      );
    }

    const assignedUsersResult = await client.query(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE role_id = $1 OR requested_role_id = $1`,
      [roleId]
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
      "DELETE FROM role_permissions WHERE role_id = $1",
      [roleId]
    );

    await client.query(
      `INSERT INTO audit_logs
         (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'ROLE_DELETED', 'roles', $2, $3)`,
      [
        access.user.id,
        String(roleId),
        JSON.stringify({ name: role.name }),
      ]
    );

    await client.query(
      "DELETE FROM roles WHERE id = $1",
      [roleId]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Role deleted successfully.",
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Delete role error:", error.message);

    return NextResponse.json(
      { success: false, message: "Unable to delete role." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
