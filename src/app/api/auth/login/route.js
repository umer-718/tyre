
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { createHash } from "crypto";
import pool from "@/lib/db";

const COOKIE_NAME = "tyre_session";
const SESSION_DAYS = 7;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request) {
  let client;
  let transactionStarted = false;

  try {
    const body = await request.json();

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Enter your email and password." },
        { status: 400 }
      );
    }

    const secretValue = process.env.AUTH_SECRET;

    if (!secretValue) {
      throw new Error("AUTH_SECRET is not configured.");
    }

    client = await pool.connect();

    const result = await client.query(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.password_hash,
        u.status,
        r.name AS role_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1
       LIMIT 1`,
      [email]
    );

    if (!result.rowCount) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.status === "PENDING") {
      return NextResponse.json(
        {
          success: false,
          message: "Your registration is awaiting Administrator approval.",
        },
        { status: 403 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        {
          success: false,
          message: "Your account is not active. Contact your Administrator.",
        },
        { status: 403 }
      );
    }

    const secret = new TextEncoder().encode(secretValue);

    const expiresAt = new Date(
      Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
    );

    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(String(user.id))
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(secret);

    const tokenHash = hashToken(token);

    await client.query("BEGIN");
    transactionStarted = true;

    await client.query(
      `INSERT INTO user_sessions (
        user_id,
        token_hash,
        expires_at
      )
      VALUES ($1, $2, $3)`,
      [user.id, tokenHash, expiresAt]
    );

    await client.query(
      `UPDATE users
       SET last_login_at = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [user.id]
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
        user.id,
        "USER_LOGIN",
        "users",
        String(user.id),
        JSON.stringify({ role: user.role_name }),
        request.headers.get("user-agent"),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role_name,
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Login error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to log in. Please try again." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
