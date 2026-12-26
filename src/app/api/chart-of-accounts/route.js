
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";

const ACCOUNT_TYPES = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "REVENUE",
  "EXPENSE",
];

const NORMAL_BALANCES = ["DEBIT", "CREDIT"];

/* =====================================================
   HELPERS
===================================================== */

function validText(value, maxLength) {
  const text = String(value ?? "").trim();
  return text && text.length <= maxLength ? text : null;
}

function validAccountCode(value) {
  const code = String(value ?? "").trim();

  return /^[A-Za-z0-9_-]{1,20}$/.test(code)
    ? code
    : null;
}

function positiveId(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

function isDuplicateError(error) {
  return (
    error?.code === "ER_DUP_ENTRY" ||
    error?.pgCode === "23505"
  );
}

function isPaymentAccountValue(value) {
  return (
    value === true ||
    value === 1 ||
    value === "1"
  );
}

/* =====================================================
   GET: LIST CHART OF ACCOUNTS

   ALL AUTHENTICATED ROLES CAN VIEW ACCOUNTS.

   CREATE / UPDATE / DELETE REMAIN RBAC CONTROLLED.
===================================================== */

export async function GET(request) {
  try {
    const access = await requirePermission(
  "chart_of_accounts",
  "view"
);

if (access.response) return access.response;

    const { searchParams } = new URL(request.url);

    const search = String(
      searchParams.get("search") || ""
    ).trim();

    const accountType = String(
      searchParams.get("type") || "ALL"
    ).trim().toUpperCase();

    const status = String(
      searchParams.get("status") || "ACTIVE"
    ).trim().toUpperCase();

    const purpose = String(
      searchParams.get("purpose") || ""
    ).trim().toLowerCase();

    const requestedLimit = Number.parseInt(
      searchParams.get("limit") || "100",
      10
    );

    const requestedPage = Number.parseInt(
      searchParams.get("page") || "1",
      10
    );

    const limit = Math.min(
      Math.max(
        Number.isSafeInteger(requestedLimit)
          ? requestedLimit
          : 100,
        1
      ),
      500
    );

    const page = Math.max(
      Number.isSafeInteger(requestedPage)
        ? requestedPage
        : 1,
      1
    );

    if (
      accountType !== "ALL" &&
      !ACCOUNT_TYPES.includes(accountType)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid account type.",
        },
        { status: 400 }
      );
    }

    if (
      !["ACTIVE", "INACTIVE", "ALL"].includes(status)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid account status.",
        },
        { status: 400 }
      );
    }

    if (purpose && purpose !== "sales_payment") {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid account purpose.",
        },
        { status: 400 }
      );
    }

    const conditions = [];
    const values = [];

    /* SEARCH */

    if (search) {
      conditions.push(`
        (
          LOWER(c.account_code) LIKE LOWER(?)
          OR LOWER(c.account_name) LIKE LOWER(?)
          OR LOWER(COALESCE(c.description, '')) LIKE LOWER(?)
        )
      `);

      const searchValue = `%${search}%`;

      values.push(
        searchValue,
        searchValue,
        searchValue
      );
    }

    /* ACCOUNT TYPE */

    if (accountType !== "ALL") {
      conditions.push("c.account_type = ?");
      values.push(accountType);
    }

    /* ACCOUNT STATUS */

    if (status === "ACTIVE") {
      conditions.push("c.is_active = 1");
    } else if (status === "INACTIVE") {
      conditions.push("c.is_active = 0");
    }

    /* SALES PAYMENT ACCOUNTS */

    if (purpose === "sales_payment") {
      conditions.push("c.is_payment_account = 1");
      conditions.push("c.account_type = 'ASSET'");
      conditions.push("COALESCE(c.is_group, 0) = 0");
      conditions.push("c.is_active = 1");
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    /* COUNT */

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total
        FROM chart_of_accounts c
        ${whereClause}
      `,
      values
    );

    const total = Number(
      countResult.rows[0]?.total || 0
    );

    /* PAGINATION */

    const offset = (page - 1) * limit;

    if (!Number.isSafeInteger(offset)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid pagination.",
        },
        { status: 400 }
      );
    }

    /* FETCH ACCOUNTS */

    const result = await pool.query(
      `
        SELECT
          c.id,
          c.account_code,
          c.account_name,
          c.account_type,
          c.account_subtype,
          c.normal_balance,
          c.parent_account_id,

          p.account_code AS parent_account_code,
          p.account_name AS parent_account_name,

          c.description,
          c.is_group,
          c.allow_manual_journal,
          c.is_payment_account,
          c.is_system_account,
          c.is_active,

          c.created_at,
          c.updated_at,

          (
            SELECT COUNT(*)
            FROM chart_of_accounts child
            WHERE child.parent_account_id = c.id
          ) AS child_count

        FROM chart_of_accounts c

        LEFT JOIN chart_of_accounts p
          ON p.id = c.parent_account_id

        ${whereClause}

        ORDER BY c.account_code ASC

        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    return NextResponse.json({
      success: true,
      accounts: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(
      "Chart of Accounts GET error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load chart of accounts.",
      },
      { status: 500 }
    );
  }
}

/* =====================================================
   POST: CREATE ACCOUNT

   CREATION REQUIRES ROLE PERMISSION.
===================================================== */

export async function POST(request) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission(
      "chart_of_accounts",
      "create"
    );

    if (access.response) return access.response;

    const body = await request.json();

    const accountCode = validAccountCode(
      body.accountCode
    );

    const accountName = validText(
      body.accountName,
      150
    );

    const accountType = String(
      body.accountType || ""
    ).trim().toUpperCase();

    const accountSubtype = String(
      body.accountSubtype || ""
    ).trim();

    const normalBalance = String(
      body.normalBalance || ""
    ).trim().toUpperCase();

    const parentAccountId =
      body.parentAccountId == null ||
      body.parentAccountId === ""
        ? null
        : positiveId(body.parentAccountId);

    const description = String(
      body.description || ""
    ).trim();

    const isGroup = body.isGroup === true;

    const allowManualJournal =
      body.allowManualJournal === undefined
        ? !isGroup
        : body.allowManualJournal === true;

    const isPaymentAccount =
      isPaymentAccountValue(
        body.isPaymentAccount
      );

    /* VALIDATION */

    if (!accountCode) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Account code is required and must contain only letters, numbers, underscores or hyphens (maximum 20 characters).",
        },
        { status: 400 }
      );
    }

    if (!accountName) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Account name is required and must not exceed 150 characters.",
        },
        { status: 400 }
      );
    }

    if (!ACCOUNT_TYPES.includes(accountType)) {
      return NextResponse.json(
        {
          success: false,
          message: "Select a valid account type.",
        },
        { status: 400 }
      );
    }

    if (!NORMAL_BALANCES.includes(normalBalance)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Select DEBIT or CREDIT as normal balance.",
        },
        { status: 400 }
      );
    }

    if (
      parentAccountId === null &&
      body.parentAccountId != null &&
      body.parentAccountId !== ""
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid parent account.",
        },
        { status: 400 }
      );
    }

    if (accountSubtype.length > 100) {
      return NextResponse.json(
        {
          success: false,
          message: "Account subtype is too long.",
        },
        { status: 400 }
      );
    }

    if (description.length > 10000) {
      return NextResponse.json(
        {
          success: false,
          message: "Account description is too long.",
        },
        { status: 400 }
      );
    }

    if (
      isPaymentAccount &&
      (accountType !== "ASSET" || isGroup)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Only non-group Asset accounts can be enabled for Sales payments.",
        },
        { status: 400 }
      );
    }

    /* TRANSACTION */

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    /* VALIDATE PARENT */

    if (parentAccountId !== null) {
      const parentResult = await client.query(
        `
          SELECT
            id,
            account_type,
            normal_balance,
            is_group,
            is_active
          FROM chart_of_accounts
          WHERE id = ?
          FOR UPDATE
        `,
        [parentAccountId]
      );

      const parent = parentResult.rows[0];

      if (!parent) {
        throw new Error("PARENT_NOT_FOUND");
      }

      if (!Number(parent.is_active)) {
        throw new Error("PARENT_INACTIVE");
      }

      if (!Number(parent.is_group)) {
        throw new Error("PARENT_NOT_GROUP");
      }

      if (parent.account_type !== accountType) {
        throw new Error("PARENT_TYPE_MISMATCH");
      }
    }

    if (isGroup && allowManualJournal) {
      throw new Error("GROUP_MANUAL_JOURNAL");
    }

    /* INSERT ACCOUNT */

    const result = await client.query(
      `
        INSERT INTO chart_of_accounts (
          account_code,
          account_name,
          account_type,
          account_subtype,
          normal_balance,
          parent_account_id,
          description,
          is_group,
          allow_manual_journal,
          is_payment_account,
          is_system_account,
          is_active
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)
      `,
      [
        accountCode,
        accountName,
        accountType,
        accountSubtype || null,
        normalBalance,
        parentAccountId,
        description || null,
        isGroup ? 1 : 0,
        allowManualJournal ? 1 : 0,
        isPaymentAccount ? 1 : 0,
      ]
    );

    const accountId = result.insertId;

    /* FETCH CREATED ACCOUNT */

    const accountResult = await client.query(
      `
        SELECT *
        FROM chart_of_accounts
        WHERE id = ?
        LIMIT 1
      `,
      [accountId]
    );

    const account = accountResult.rows[0];

    if (!account) {
      throw new Error("ACCOUNT_FETCH_FAILED");
    }

    /* ACCOUNT HISTORY */

    await client.query(
      `
        INSERT INTO chart_of_accounts_history (
          account_id,
          action,
          old_values,
          new_values,
          changed_by
        )
        VALUES (?, 'CREATE', NULL, ?, ?)
      `,
      [
        accountId,
        JSON.stringify(account),
        access.user.id,
      ]
    );

    /* AUDIT LOG */

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )
        VALUES (?, 'ACCOUNT_CREATED', 'chart_of_account', ?, ?)
      `,
      [
        access.user.id,
        accountId,
        JSON.stringify({
          accountCode,
          accountName,
          accountType,
          parentAccountId,
          isPaymentAccount,
        }),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully.",
        account,
      },
      { status: 201 }
    );

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (isDuplicateError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: "This account code already exists.",
        },
        { status: 409 }
      );
    }

    const validationErrors = {
      PARENT_NOT_FOUND:
        "Selected parent account does not exist.",

      PARENT_INACTIVE:
        "Selected parent account is inactive.",

      PARENT_NOT_GROUP:
        "Only group accounts can have child accounts.",

      PARENT_TYPE_MISMATCH:
        "Parent and child account types must match.",

      GROUP_MANUAL_JOURNAL:
        "Group accounts cannot allow manual journal entries.",

      ACCOUNT_FETCH_FAILED:
        "Account was created but could not be retrieved.",
    };

    if (validationErrors[error.message]) {
      return NextResponse.json(
        {
          success: false,
          message: validationErrors[error.message],
        },
        { status: 400 }
      );
    }

    console.error(
      "Chart of Accounts POST error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create account.",
      },
      { status: 500 }
    );

  } finally {
    client?.release();
  }
}
