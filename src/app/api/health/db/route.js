
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT
        DATABASE() AS database_name,
        CURRENT_USER() AS username,
        VERSION() AS version
    `);

    return NextResponse.json({
      success: true,
      message: "MySQL connected successfully",
      database: result.rows[0].database_name,
      username: result.rows[0].username,
      version: result.rows[0].version,
    });
  } catch (error) {
    console.error("MySQL connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "MySQL connection failed",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
