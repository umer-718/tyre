
import { NextResponse } from "next/server";

import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function normalizeRole(role) {
  return String(role || "").trim().toUpperCase();
}

export async function GET(request) {
  try {
    /*
    |--------------------------------------------------------------------------
    | Authentication and role authorization
    |--------------------------------------------------------------------------
    */

    const user = await getCurrentUser();

    if (!user) {
      return errorResponse("Authentication required.", 401);
    }

    const currentRole = normalizeRole(user.role);

    if (!["ADMIN", "MANAGER"].includes(currentRole)) {
      return errorResponse(
        "You do not have permission to view audit logs.",
        403
      );
    }

    const { searchParams } = new URL(request.url);

    /*
    |--------------------------------------------------------------------------
    | Pagination
    |--------------------------------------------------------------------------
    */

    const pageValue = Number(searchParams.get("page") || 1);
    const limitValue = Number(searchParams.get("limit") || 20);

    const page =
      Number.isSafeInteger(pageValue) && pageValue > 0
        ? pageValue
        : 1;

    const limit =
      Number.isSafeInteger(limitValue) && limitValue > 0
        ? Math.min(100, Math.max(10, limitValue))
        : 20;

    const offset = (page - 1) * limit;

    /*
    |--------------------------------------------------------------------------
    | Filters
    |--------------------------------------------------------------------------
    */

    const from = String(searchParams.get("from") || "").trim();
    const to = String(searchParams.get("to") || "").trim();
    const userId = String(searchParams.get("userId") || "").trim();
    const action = String(searchParams.get("action") || "").trim();

    const entityType = String(
      searchParams.get("entityType") || ""
    ).trim();

    const search = String(
      searchParams.get("search") || ""
    ).trim();

    if (
      (from && !validDate(from)) ||
      (to && !validDate(to))
    ) {
      return errorResponse("Invalid date filter.");
    }

    if (from && to && from > to) {
      return errorResponse(
        "Start date cannot be after end date."
      );
    }

    if (userId && !/^\d+$/.test(userId)) {
      return errorResponse("Invalid user ID.");
    }

    if (
      action.length > 100 ||
      entityType.length > 100 ||
      search.length > 200
    ) {
      return errorResponse("A filter value is too long.");
    }

    /*
    |--------------------------------------------------------------------------
    | Build MySQL filters
    |--------------------------------------------------------------------------
    */

    const conditions = [];
    const values = [];

    const addCondition = (sql, value) => {
      conditions.push(sql);
      values.push(value);
    };

    /*
      MANAGER cannot see logs created by ADMIN.

      This condition is applied to BOTH the count query
      and the records query.

      ADMIN can see every user's logs.
    */

    if (currentRole === "MANAGER") {
      conditions.push(`
        (
          al.user_id IS NULL
          OR UPPER(TRIM(COALESCE(r.name, ''))) <> 'ADMIN'
        )
      `);
    }

    if (from) {
      addCondition(
        "al.created_at >= ?",
        `${from} 00:00:00`
      );
    }

    if (to) {
      addCondition(
        "al.created_at < DATE_ADD(?, INTERVAL 1 DAY)",
        `${to} 00:00:00`
      );
    }

    if (userId) {
      addCondition("al.user_id = ?", Number(userId));
    }

    if (action) {
      addCondition(
        "LOWER(al.action) LIKE LOWER(?)",
        `%${action}%`
      );
    }

    if (entityType) {
      addCondition(
        "LOWER(al.entity_type) LIKE LOWER(?)",
        `%${entityType}%`
      );
    }

    if (search) {
      const term = `%${search}%`;

      conditions.push(`
        (
          LOWER(al.action) LIKE LOWER(?)
          OR LOWER(al.entity_type) LIKE LOWER(?)
          OR CAST(al.entity_id AS CHAR) LIKE ?
          OR LOWER(COALESCE(u.full_name, '')) LIKE LOWER(?)
          OR LOWER(COALESCE(u.email, '')) LIKE LOWER(?)
          OR CAST(al.details AS CHAR) LIKE ?
        )
      `);

      values.push(
        term,
        term,
        term,
        term,
        term,
        term
      );
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    /*
    |--------------------------------------------------------------------------
    | Total records
    |--------------------------------------------------------------------------
    */

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total

        FROM audit_logs al

        LEFT JOIN users u
          ON u.id = al.user_id

        LEFT JOIN roles r
          ON r.id = u.role_id

        ${whereClause}
      `,
      values
    );

    const total = Number(
      countResult.rows?.[0]?.total || 0
    );

    /*
    |--------------------------------------------------------------------------
    | Audit log history
    |--------------------------------------------------------------------------
    */

    const result = await pool.query(
      `
        SELECT
          al.id,
          al.user_id,

          COALESCE(
            u.full_name,
            'System / Deleted User'
          ) AS user_name,

          u.email,

          al.action,
          al.entity_type,
          al.entity_id,
          al.details,
          al.ip_address,
          al.user_agent,
          al.created_at

        FROM audit_logs al

        LEFT JOIN users u
          ON u.id = al.user_id

        LEFT JOIN roles r
          ON r.id = u.role_id

        ${whereClause}

        ORDER BY
          al.created_at DESC,
          al.id DESC

        LIMIT ?
        OFFSET ?
      `,
      [...values, limit, offset]
    );

    /*
    |--------------------------------------------------------------------------
    | Response
    |--------------------------------------------------------------------------
    */

    return NextResponse.json({
      success: true,

      logs: result.rows || [],

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Audit logs GET error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load audit logs.",
      },
      { status: 500 }
    );
  }
}
