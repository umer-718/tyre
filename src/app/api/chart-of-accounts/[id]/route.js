
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

function positiveId(value) {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

/* =====================================================
   GET: VIEW SINGLE ACCOUNT
===================================================== */

export async function GET(request, { params }) {
  try {
    const access = await requirePermission(
      "chart_of_accounts",
      "view"
    );

    if (access.response) return access.response;

    const { id } = await params;
    const accountId = positiveId(id);

    if (!accountId) {
      return NextResponse.json(
        { success: false, message: "Invalid account ID." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
        SELECT
          c.*,
          p.account_code AS parent_account_code,
          p.account_name AS parent_account_name,
          (
            SELECT COUNT(*)
            FROM chart_of_accounts child
            WHERE child.parent_account_id = c.id
          ) AS child_count
        FROM chart_of_accounts c
        LEFT JOIN chart_of_accounts p
          ON p.id = c.parent_account_id
        WHERE c.id = ?
        LIMIT 1
      `,
      [accountId]
    );

    if (!result.rows[0]) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      account: result.rows[0],
    });
  } catch (error) {
    console.error("Account GET error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load account." },
      { status: 500 }
    );
  }
}

/* =====================================================
   PUT: UPDATE ACCOUNT
===================================================== */

export async function PUT(request, { params }) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission(
      "chart_of_accounts",
      "update"
    );

    if (access.response) return access.response;

    const { id } = await params;
    const accountId = positiveId(id);

    if (!accountId) {
      return NextResponse.json(
        { success: false, message: "Invalid account ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const currentResult = await client.query(
      `
        SELECT *
        FROM chart_of_accounts
        WHERE id = ?
        FOR UPDATE
      `,
      [accountId]
    );

    const current = currentResult.rows[0];

    if (!current) {
      throw new Error("ACCOUNT_NOT_FOUND");
    }

    const accountName =
      body.accountName !== undefined
        ? String(body.accountName).trim()
        : current.account_name;

    const accountSubtype =
      body.accountSubtype !== undefined
        ? String(body.accountSubtype).trim()
        : current.account_subtype || "";

    const description =
      body.description !== undefined
        ? String(body.description).trim()
        : current.description || "";

    const normalBalance =
      body.normalBalance !== undefined
        ? String(body.normalBalance).trim().toUpperCase()
        : current.normal_balance;

    const isActive =
      body.isActive !== undefined
        ? body.isActive === true
        : Boolean(current.is_active);

    if (!accountName || accountName.length > 150) {
      throw new Error("INVALID_ACCOUNT_NAME");
    }

    if (accountSubtype.length > 100) {
      throw new Error("INVALID_SUBTYPE");
    }

    if (description.length > 10000) {
      throw new Error("INVALID_DESCRIPTION");
    }

    if (!["DEBIT", "CREDIT"].includes(normalBalance)) {
      throw new Error("INVALID_BALANCE");
    }

    if (current.is_system_account) {
      if (
        accountName !== current.account_name ||
        normalBalance !== current.normal_balance ||
        accountSubtype !== (current.account_subtype || "")
      ) {
        throw new Error("SYSTEM_ACCOUNT_PROTECTED");
      }
    }

    if (current.is_group && !isActive) {
      const children = await client.query(
        `
          SELECT id
          FROM chart_of_accounts
          WHERE parent_account_id = ?
            AND is_active = 1
          LIMIT 1
        `,
        [accountId]
      );

      if (children.rows.length) {
        throw new Error("ACTIVE_CHILDREN_EXIST");
      }
    }

    if (!current.is_group && normalBalance !== current.normal_balance) {
      throw new Error("BALANCE_CHANGE_NOT_ALLOWED");
    }

    const oldValues = { ...current };

    await client.query(
      `
        UPDATE chart_of_accounts
        SET
          account_name = ?,
          account_subtype = ?,
          description = ?,
          normal_balance = ?,
          is_active = ?
        WHERE id = ?
      `,
      [
        accountName,
        accountSubtype || null,
        description || null,
        normalBalance,
        isActive ? 1 : 0,
        accountId,
      ]
    );

    const updatedResult = await client.query(
      `
        SELECT *
        FROM chart_of_accounts
        WHERE id = ?
      `,
      [accountId]
    );

    const updated = updatedResult.rows[0];

    await client.query(
      `
        INSERT INTO chart_of_accounts_history (
          account_id,
          action,
          old_values,
          new_values,
          changed_by
        )
        VALUES (?, 'UPDATE', ?, ?, ?)
      `,
      [
        accountId,
        JSON.stringify(oldValues),
        JSON.stringify(updated),
        access.user.id,
      ]
    );

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )
        VALUES (?, 'ACCOUNT_UPDATED', 'chart_of_account', ?, ?)
      `,
      [
        access.user.id,
        accountId,
        JSON.stringify({
          accountCode: current.account_code,
          accountName: updated.account_name,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: "Account updated successfully.",
      account: updated,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    const errors = {
      ACCOUNT_NOT_FOUND: ["Account not found.", 404],
      INVALID_ACCOUNT_NAME: ["Enter a valid account name.", 400],
      INVALID_SUBTYPE: ["Account subtype is too long.", 400],
      INVALID_DESCRIPTION: ["Account description is too long.", 400],
      INVALID_BALANCE: ["Invalid normal balance.", 400],
      SYSTEM_ACCOUNT_PROTECTED: [
        "System account name, type and balance are protected.",
        403,
      ],
      ACTIVE_CHILDREN_EXIST: [
        "Deactivate or move active child accounts before deactivating this group.",
        400,
      ],
      BALANCE_CHANGE_NOT_ALLOWED: [
        "The normal balance of a posting account cannot be changed.",
        400,
      ],
    };

    if (errors[error.message]) {
      const [message, status] = errors[error.message];

      return NextResponse.json(
        { success: false, message },
        { status }
      );
    }

    console.error("Account PUT error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update account." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

/* =====================================================
   DELETE: SAFE ACCOUNT DEACTIVATION
   Physical deletion is intentionally prohibited.
===================================================== */

export async function DELETE(request, { params }) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission(
      "chart_of_accounts",
      "delete"
    );

    if (access.response) return access.response;

    const { id } = await params;
    const accountId = positiveId(id);

    if (!accountId) {
      return NextResponse.json(
        { success: false, message: "Invalid account ID." },
        { status: 400 }
      );
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const result = await client.query(
      `
        SELECT *
        FROM chart_of_accounts
        WHERE id = ?
        FOR UPDATE
      `,
      [accountId]
    );

    const account = result.rows[0];

    if (!account) {
      throw new Error("ACCOUNT_NOT_FOUND");
    }

    if (account.is_system_account) {
      throw new Error("SYSTEM_ACCOUNT_PROTECTED");
    }

    if (!account.is_active) {
      throw new Error("ALREADY_INACTIVE");
    }

    const children = await client.query(
      `
        SELECT id
        FROM chart_of_accounts
        WHERE parent_account_id = ?
          AND is_active = 1
        LIMIT 1
      `,
      [accountId]
    );

    if (children.rows.length) {
      throw new Error("ACTIVE_CHILDREN_EXIST");
    }

    await client.query(
      `
        UPDATE chart_of_accounts
        SET is_active = 0
        WHERE id = ?
      `,
      [accountId]
    );

    const updatedResult = await client.query(
      `
        SELECT *
        FROM chart_of_accounts
        WHERE id = ?
      `,
      [accountId]
    );

    const updated = updatedResult.rows[0];

    await client.query(
      `
        INSERT INTO chart_of_accounts_history (
          account_id,
          action,
          old_values,
          new_values,
          changed_by
        )
        VALUES (?, 'DEACTIVATE', ?, ?, ?)
      `,
      [
        accountId,
        JSON.stringify(account),
        JSON.stringify(updated),
        access.user.id,
      ]
    );

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )
        VALUES (?, 'ACCOUNT_DEACTIVATED', 'chart_of_account', ?, ?)
      `,
      [
        access.user.id,
        accountId,
        JSON.stringify({
          accountCode: account.account_code,
          accountName: account.account_name,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: "Account deactivated successfully.",
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    const errors = {
      ACCOUNT_NOT_FOUND: ["Account not found.", 404],
      SYSTEM_ACCOUNT_PROTECTED: [
        "System accounts cannot be deactivated.",
        403,
      ],
      ALREADY_INACTIVE: ["Account is already inactive.", 400],
      ACTIVE_CHILDREN_EXIST: [
        "This account has active child accounts. Deactivate them first.",
        400,
      ],
    };

    if (errors[error.message]) {
      const [message, status] = errors[error.message];

      return NextResponse.json(
        { success: false, message },
        { status }
      );
    }

    console.error("Account DELETE error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to deactivate account." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
