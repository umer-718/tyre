import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

export async function GET(request) {
  try {
    const access = await requirePermission("settings", "view");

    if (access.response) return access.response;

    if (access.user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Administrator access required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(10, Number.parseInt(searchParams.get("limit") || "20", 10)));

    if (!Number.isSafeInteger(page) || !Number.isSafeInteger(limit)) {
      return NextResponse.json(
        { success: false, message: "Invalid pagination values." },
        { status: 400 }
      );
    }

    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const userId = searchParams.get("userId") || "";
    const action = searchParams.get("action") || "";
    const entityType = searchParams.get("entityType") || "";
    const search = searchParams.get("search") || "";

    const validDate = (value) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
    };

    if ((from && !validDate(from)) || (to && !validDate(to))) {
      return NextResponse.json(
        { success: false, message: "Invalid date filter." },
        { status: 400 }
      );
    }

    if (from && to && from > to) {
      return NextResponse.json(
        { success: false, message: "Start date cannot be after end date." },
        { status: 400 }
      );
    }

    if (userId && !/^\d+$/.test(userId)) {
      return NextResponse.json(
        { success: false, message: "Invalid user ID." },
        { status: 400 }
      );
    }

    if (action.length > 100 || entityType.length > 100 || search.length > 200) {
      return NextResponse.json(
        { success: false, message: "A filter value is too long." },
        { status: 400 }
      );
    }

    const conditions = [];
    const values = [];

    const addCondition = (sql, value) => {
      values.push(value);
      conditions.push(sql.replace("?", `$${values.length}`));
    };

    if (from) {
      addCondition("al.created_at >= DATE(?)", from);
    }

    if (to) {
      addCondition("al.created_at < DATE_ADD(DATE(?), INTERVAL 1 DAY)", to);
    }

    if (userId) {
      addCondition("al.user_id = ?", userId);
    }

    if (action) {
      addCondition("LOWER(al.action) LIKE LOWER(?)", `%${action}%`);
    }

    if (entityType) {
      addCondition("LOWER(al.entity_type) LIKE LOWER(?)", `%${entityType}%`);
    }

    if (search) {
      values.push(`%${search}%`);
      const parameter = `$${values.length}`;

      conditions.push(`(
        LOWER(al.action) LIKE LOWER(${parameter})
        OR LOWER(al.entity_type) LIKE LOWER(${parameter})
        OR CAST(al.entity_id AS CHAR) LIKE ${parameter}
        OR LOWER(COALESCE(u.full_name, '')) LIKE LOWER(${parameter})
        OR LOWER(COALESCE(u.email, '')) LIKE LOWER(${parameter})
        OR CAST(al.details AS CHAR) LIKE ${parameter}
      )`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ${whereClause}`,
      values
    );

    const total = Number(countResult.rows?.[0]?.total || 0);
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT
         al.id,
         al.user_id,
         COALESCE(u.full_name, 'System / Deleted User') AS user_name,
         u.email,
         al.action,
         al.entity_type,
         al.entity_id,
         al.details,
         al.ip_address,
         al.user_agent,
         al.created_at
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ${whereClause}
       ORDER BY al.created_at DESC, al.id DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return NextResponse.json({
      success: true,
      logs: result.rows,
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
      { success: false, message: "Unable to load audit logs." },
      { status: 500 }
    );
  }
}