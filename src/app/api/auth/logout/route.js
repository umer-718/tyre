
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import pool from "@/lib/db";

const COOKIE_NAME = "tyre_session";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request) {
  let client;
  let transactionStarted = false;

  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (token) {
      const tokenHash = hashToken(token);

      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      // Lock the matching session while it is being revoked.
      const sessionResult = await client.query(
        `SELECT user_id
         FROM user_sessions
         WHERE token_hash = $1
           AND revoked_at IS NULL
         LIMIT 1
         FOR UPDATE`,
        [tokenHash]
      );

      if (sessionResult.rowCount > 0) {
        const userId = sessionResult.rows[0].user_id;

        await client.query(
          `UPDATE user_sessions
           SET revoked_at = NOW()
           WHERE token_hash = $1
             AND revoked_at IS NULL`,
          [tokenHash]
        );

        await client.query(
          `INSERT INTO audit_logs (
            user_id,
            action,
            entity_type,
            entity_id,
            details,
            user_agent
          )
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            userId,
            "USER_LOGOUT",
            "users",
            String(userId),
            JSON.stringify({ method: "USER_LOGOUT" }),
            request.headers.get("user-agent"),
          ]
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;
    }

    const response = NextResponse.json({
      success: true,
      message: "Logged out successfully.",
    });

    response.cookies.set(COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Logout error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to log out." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
