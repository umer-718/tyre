import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { createHash } from "crypto";
import pool from "@/lib/db";

const COOKIE_NAME = "tyre_session";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token || !process.env.AUTH_SECRET) {
      return null;
    }

    const secret = new TextEncoder().encode(process.env.AUTH_SECRET);

    const { payload } = await jwtVerify(token, secret);

    if (!payload.sub) {
      return null;
    }

    const tokenHash = hashToken(token);

    const result = await pool.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.phone,
        u.status,
        r.name AS role
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token_hash = $1
         AND s.user_id = $2
         AND s.revoked_at IS NULL
         AND s.expires_at > NOW()
         AND u.status = 'ACTIVE'
       LIMIT 1`,
      [tokenHash, payload.sub]
    );

    if (!result.rowCount) {
      return null;
    }

    return result.rows[0];
  } catch {
    return null;
  }
}