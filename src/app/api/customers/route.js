
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

const fail = (message, status = 400) =>
  NextResponse.json({ success: false, error: message }, { status });

export async function GET(request) {
  try {
    const access = await requirePermission("inventory", "view");
    if (access?.response) return access.response;

    const { searchParams } = new URL(request.url);
    const search = String(searchParams.get("search") || "").trim();
    const status = String(searchParams.get("status") || "all");

    const values = [];
    let sql = `
      SELECT
        id, name, phone, email, address, city,
        is_active, created_at, updated_at
      FROM customers
      WHERE 1 = 1
    `;

    if (search) {
      sql += ` AND (
        name LIKE ? OR phone LIKE ? OR email LIKE ?
        OR city LIKE ? OR CAST(id AS CHAR) LIKE ?
      )`;
      const term = `%${search}%`;
      values.push(term, term, term, term, term);
    }

    if (status === "active") sql += " AND is_active = 1";
    if (status === "inactive") sql += " AND is_active = 0";

    sql += " ORDER BY id DESC";

    const result = await pool.query(sql, values);
    return NextResponse.json({
      success: true,
      customers: result.rows || [],
    });
  } catch (error) {
    console.error("GET customers error:", error);
    return fail("Unable to load customers.", 500);
  }
}

export async function POST(request) {
  try {
    const access = await requirePermission("inventory", "create");
    if (access?.response) return access.response;

    const body = await request.json();

    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim();
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();

    if (!name) return fail("Customer name is required.");
    if (name.length > 180) return fail("Customer name is too long.");
    if (phone.length > 50) return fail("Phone number is too long.");
    if (email.length > 180) return fail("Email is too long.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("Enter a valid email address.");
    }

    const result = await pool.query(
      `INSERT INTO customers
        (name, phone, email, address, city, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        name,
        phone || null,
        email || null,
        address || null,
        city || null,
      ]
    );

    const customerId = result.insertId;

    const saved = await pool.query(
      `SELECT id, name, phone, email, address, city,
              is_active, created_at, updated_at
       FROM customers WHERE id = ?`,
      [customerId]
    );

    return NextResponse.json({
      success: true,
      message: "Customer saved successfully.",
      customer: saved.rows?.[0] || null,
    }, { status: 201 });
  } catch (error) {
    console.error("POST customer error:", error);
    return fail("Unable to save customer.", 500);
  }
}
