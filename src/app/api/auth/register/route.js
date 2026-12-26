
// import { NextResponse } from "next/server";
// import bcrypt from "bcryptjs";
// import pool from "@/lib/db";

// // Public registration options.
// // The first account must be ADMIN.
// // After the first account exists, ADMIN is excluded.
// export async function GET() {
//   try {
//     const usersResult = await pool.query(
//       "SELECT EXISTS (SELECT 1 FROM users) AS has_users"
//     );

//     const hasUsers = Boolean(Number(usersResult.rows[0]?.has_users));

//     const rolesResult = await pool.query(
//       `SELECT id, name, description
//        FROM roles
//        WHERE name ${hasUsers ? "<>" : "="} 'ADMIN'
//        ORDER BY
//          CASE
//            WHEN name = 'MANAGER' THEN 0
//            WHEN name = 'EMPLOYEE' THEN 1
//            ELSE 2
//          END,
//          name`
//     );

//     return NextResponse.json({
//       success: true,
//       isFirstRegistration: !hasUsers,
//       roles: rolesResult.rows,
//     });
//   } catch (error) {
//     console.error("Registration roles error:", error);

//     return NextResponse.json(
//       { success: false, message: "Unable to load registration roles." },
//       { status: 500 }
//     );
//   }
// }

// export async function POST(request) {
//   let client;
//   let transactionStarted = false;
//   let registrationLockAcquired = false;

//   try {
//     const body = await request.json();

//     const fullName = String(body.fullName || "").trim();
//     const email = String(body.email || "").trim().toLowerCase();
//     const password = String(body.password || "");
//     const phone = String(body.phone || "").trim() || null;
//     const accountType = String(body.accountType || "").trim().toUpperCase();

//     if (fullName.length < 2 || fullName.length > 150) {
//       return NextResponse.json(
//         { success: false, message: "Enter a valid full name." },
//         { status: 400 }
//       );
//     }

//     if (
//       email.length > 255 ||
//       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
//     ) {
//       return NextResponse.json(
//         { success: false, message: "Enter a valid email address." },
//         { status: 400 }
//       );
//     }

//     if (
//       password.length < 10 ||
//       Buffer.byteLength(password, "utf8") > 72
//     ) {
//       return NextResponse.json(
//         {
//           success: false,
//           message:
//             "Password must be at least 10 characters and no more than 72 bytes.",
//         },
//         { status: 400 }
//       );
//     }

//     if (phone && phone.length > 30) {
//       return NextResponse.json(
//         { success: false, message: "Phone number is too long." },
//         { status: 400 }
//       );
//     }

//     if (!accountType || accountType.length > 50) {
//       return NextResponse.json(
//         { success: false, message: "Select a valid account type." },
//         { status: 400 }
//       );
//     }

//     const passwordHash = await bcrypt.hash(password, 12);

//     client = await pool.connect();

//     // MySQL named lock replaces PostgreSQL advisory transaction lock.
//     // The lock is connection-scoped and released in finally.
//     const lockResult = await client.query(
//       "SELECT GET_LOCK($1, 10) AS lock_acquired",
//       ["tyre_erp_first_admin_registration"]
//     );

//     if (Number(lockResult.rows[0]?.lock_acquired) !== 1) {
//       throw new Error("Could not acquire registration lock.");
//     }

//     registrationLockAcquired = true;

//     await client.query("BEGIN");
//     transactionStarted = true;

//     const existingUsers = await client.query(
//       "SELECT id FROM users LIMIT 1"
//     );

//     const isFirstUser = existingUsers.rowCount === 0;

//     if (isFirstUser && accountType !== "ADMIN") {
//       await client.query("ROLLBACK");
//       transactionStarted = false;

//       return NextResponse.json(
//         {
//           success: false,
//           message: "The first account must be an Administrator.",
//         },
//         { status: 400 }
//       );
//     }

//     if (!isFirstUser && accountType === "ADMIN") {
//       await client.query("ROLLBACK");
//       transactionStarted = false;

//       return NextResponse.json(
//         {
//           success: false,
//           message:
//             "Additional Administrator accounts must be created through Admin approval.",
//         },
//         { status: 403 }
//       );
//     }

//     const requestedRoleResult = await client.query(
//       `SELECT id, name
//        FROM roles
//        WHERE name = $1
//        LIMIT 1`,
//       [accountType]
//     );

//     if (!requestedRoleResult.rowCount) {
//       await client.query("ROLLBACK");
//       transactionStarted = false;

//       return NextResponse.json(
//         { success: false, message: "The selected role does not exist." },
//         { status: 400 }
//       );
//     }

//     const requestedRole = requestedRoleResult.rows[0];

//     if (!isFirstUser && requestedRole.name === "ADMIN") {
//       await client.query("ROLLBACK");
//       transactionStarted = false;

//       return NextResponse.json(
//         {
//           success: false,
//           message:
//             "Administrator cannot be requested through public registration.",
//         },
//         { status: 403 }
//       );
//     }

//     let assignedRoleId = requestedRole.id;
//     let status = "ACTIVE";

//     if (!isFirstUser) {
//       const employeeRole = await client.query(
//         "SELECT id FROM roles WHERE name = 'EMPLOYEE' LIMIT 1"
//       );

//       if (!employeeRole.rowCount) {
//         throw new Error("EMPLOYEE role is missing from the database.");
//       }

//       // Pending accounts receive the basic Employee role until approval.
//       assignedRoleId = employeeRole.rows[0].id;
//       status = "PENDING";
//     }

//     // MySQL does not support PostgreSQL RETURNING.
//     const insertResult = await client.query(
//       `INSERT INTO users (
//         full_name,
//         email,
//         password_hash,
//         role_id,
//         requested_role_id,
//         phone,
//         status,
//         is_first_admin
//       )
//       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
//       [
//         fullName,
//         email,
//         passwordHash,
//         assignedRoleId,
//         requestedRole.id,
//         phone,
//         status,
//         isFirstUser,
//       ]
//     );

//     const newUserId = insertResult.insertId;

//     if (!newUserId) {
//       throw new Error("User creation did not return an insert ID.");
//     }

//     const userResult = await client.query(
//       `SELECT
//         id,
//         full_name,
//         email,
//         status,
//         is_first_admin,
//         created_at
//        FROM users
//        WHERE id = $1
//        LIMIT 1`,
//       [newUserId]
//     );

//     if (!userResult.rowCount) {
//       throw new Error("Created user could not be retrieved.");
//     }

//     const user = userResult.rows[0];

//     await client.query(
//       `INSERT INTO audit_logs (
//         user_id,
//         action,
//         entity_type,
//         entity_id,
//         details,
//         user_agent
//       )
//       VALUES ($1, $2, $3, $4, $5, $6)`,
//       [
//         user.id,
//         isFirstUser
//           ? "FIRST_ADMIN_REGISTERED"
//           : "USER_REGISTRATION_PENDING",
//         "users",
//         String(user.id),
//         JSON.stringify({
//           requested_role: requestedRole.name,
//           registration_type: isFirstUser
//             ? "FIRST_ADMIN"
//             : "PENDING_APPROVAL",
//         }),
//         request.headers.get("user-agent"),
//       ]
//     );

//     await client.query("COMMIT");
//     transactionStarted = false;

//     return NextResponse.json(
//       {
//         success: true,
//         message: isFirstUser
//           ? "Administrator account created successfully. You can now log in."
//           : "Registration submitted successfully. Please wait for Admin approval before logging in.",
//         user,
//       },
//       { status: 201 }
//     );
//   } catch (error) {
//     if (client && transactionStarted) {
//       await client.query("ROLLBACK").catch(() => {});
//       transactionStarted = false;
//     }

//     if (
//       error.code === "ER_DUP_ENTRY" ||
//       error.pgCode === "23505"
//     ) {
//       return NextResponse.json(
//         {
//           success: false,
//           message: "An account with this email already exists.",
//         },
//         { status: 409 }
//       );
//     }

//     console.error("Registration error:", error);

//     return NextResponse.json(
//       {
//         success: false,
//         message: "Unable to create account. Please try again.",
//       },
//       { status: 500 }
//     );
//   } finally {
//     if (client && registrationLockAcquired) {
//       await client
//         .query(
//           "SELECT RELEASE_LOCK($1)",
//           ["tyre_erp_first_admin_registration"]
//         )
//         .catch((error) => {
//           console.error("Registration lock release error:", error.message);
//         });
//     }

//     client?.release();
//   }
// }


import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";

const ADMIN_ROLE = "ADMIN";
const MANAGER_ROLE = "MANAGER";
const EMPLOYEE_ROLE = "EMPLOYEE";

function normalizeRole(value) {
  return String(value ?? "").trim().toUpperCase();
}

function errorResponse(message, status) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

// Public registration options.
export async function GET() {
  try {
    const usersResult = await pool.query(
      "SELECT EXISTS (SELECT 1 FROM users) AS has_users"
    );

    const hasUsers = Boolean(
      Number(usersResult.rows[0]?.has_users)
    );

    const rolesResult = await pool.query(
      hasUsers
        ? `SELECT id, name, description
           FROM roles
           WHERE UPPER(TRIM(name)) NOT IN ('ADMIN', 'MANAGER')
           ORDER BY
             CASE
               WHEN UPPER(TRIM(name)) = 'EMPLOYEE' THEN 0
               WHEN UPPER(TRIM(name)) = 'ACCOUNTANT' THEN 1
               ELSE 2
             END,
             name`
        : `SELECT id, name, description
           FROM roles
           WHERE UPPER(TRIM(name)) = 'ADMIN'
           ORDER BY name`
    );

    return NextResponse.json({
      success: true,
      isFirstRegistration: !hasUsers,
      roles: rolesResult.rows,
    });
  } catch (error) {
    console.error("Registration roles error:", error);

    return errorResponse(
      "Unable to load registration roles.",
      500
    );
  }
}

export async function POST(request) {
  let client;
  let transactionStarted = false;
  let registrationLockAcquired = false;

  try {
    const body = await request.json();

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim() || null;
    const accountType = normalizeRole(body.accountType);

    if (fullName.length < 2 || fullName.length > 150) {
      return errorResponse(
        "Enter a valid full name.",
        400
      );
    }

    if (
      email.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return errorResponse(
        "Enter a valid email address.",
        400
      );
    }

    if (
      password.length < 10 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return errorResponse(
        "Password must be at least 10 characters and no more than 72 bytes.",
        400
      );
    }

    if (phone && phone.length > 30) {
      return errorResponse(
        "Phone number is too long.",
        400
      );
    }

    if (!accountType || accountType.length > 50) {
      return errorResponse(
        "Select a valid account type.",
        400
      );
    }

    client = await pool.connect();

    // Prevent simultaneous first-admin registrations.
    const lockResult = await client.query(
      "SELECT GET_LOCK($1, 10) AS lock_acquired",
      ["tyre_erp_first_admin_registration"]
    );

    if (Number(lockResult.rows[0]?.lock_acquired) !== 1) {
      throw new Error(
        "Could not acquire registration lock."
      );
    }

    registrationLockAcquired = true;

    await client.query("BEGIN");
    transactionStarted = true;

    const existingUsers = await client.query(
      "SELECT id FROM users LIMIT 1"
    );

    const isFirstUser = existingUsers.rowCount === 0;

    // First registration must be ADMIN.
    if (isFirstUser && accountType !== ADMIN_ROLE) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "The first account must be an Administrator.",
        400
      );
    }

    // ADMIN and MANAGER are never public registration options
    // after the first administrator has been created.
    if (!isFirstUser && accountType === ADMIN_ROLE) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "Additional Administrator accounts must be created through Admin approval.",
        403
      );
    }

    if (!isFirstUser && accountType === MANAGER_ROLE) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "Manager accounts can only be created or assigned by an Administrator.",
        403
      );
    }

    const requestedRoleResult = await client.query(
      `SELECT id, name
       FROM roles
       WHERE UPPER(TRIM(name)) = $1
       LIMIT 1`,
      [accountType]
    );

    if (!requestedRoleResult.rowCount) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "The selected role does not exist.",
        400
      );
    }

    const requestedRole = requestedRoleResult.rows[0];

    const requestedRoleName = normalizeRole(
      requestedRole.name
    );

    // Extra server-side protection.
    if (
      !isFirstUser &&
      [ADMIN_ROLE, MANAGER_ROLE].includes(requestedRoleName)
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return errorResponse(
        "This protected role cannot be requested through public registration.",
        403
      );
    }

    let assignedRoleId = requestedRole.id;
    let status = "ACTIVE";

    if (!isFirstUser) {
      const employeeRole = await client.query(
        `SELECT id
         FROM roles
         WHERE UPPER(TRIM(name)) = 'EMPLOYEE'
         LIMIT 1`
      );

      if (!employeeRole.rowCount) {
        throw new Error(
          "EMPLOYEE role is missing from the database."
        );
      }

      // All subsequent registrations receive the basic
      // Employee role until administrator approval.
      assignedRoleId = employeeRole.rows[0].id;
      status = "PENDING";
    }

    const passwordHash = await bcrypt.hash(
      password,
      12
    );

    const insertResult = await client.query(
      `INSERT INTO users (
        full_name,
        email,
        password_hash,
        role_id,
        requested_role_id,
        phone,
        status,
        is_first_admin
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        fullName,
        email,
        passwordHash,
        assignedRoleId,
        requestedRole.id,
        phone,
        status,
        isFirstUser,
      ]
    );

    const newUserId = insertResult.insertId;

    if (!newUserId) {
      throw new Error(
        "User creation did not return an insert ID."
      );
    }

    const userResult = await client.query(
      `SELECT
         id,
         full_name,
         email,
         status,
         is_first_admin,
         created_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [newUserId]
    );

    if (!userResult.rowCount) {
      throw new Error(
        "Created user could not be retrieved."
      );
    }

    const user = userResult.rows[0];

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
        isFirstUser
          ? "FIRST_ADMIN_REGISTERED"
          : "USER_REGISTRATION_PENDING",
        "users",
        String(user.id),
        JSON.stringify({
          requested_role: requestedRoleName,
          registration_type: isFirstUser
            ? "FIRST_ADMIN"
            : "PENDING_APPROVAL",
        }),
        request.headers.get("user-agent"),
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      {
        success: true,
        message: isFirstUser
          ? "Administrator account created successfully. You can now log in."
          : "Registration submitted successfully. Please wait for Admin approval before logging in.",
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
      transactionStarted = false;
    }

    if (
      error.code === "ER_DUP_ENTRY" ||
      error.pgCode === "23505"
    ) {
      return errorResponse(
        "An account with this email already exists.",
        409
      );
    }

    console.error("Registration error:", error);

    return errorResponse(
      "Unable to create account. Please try again.",
      500
    );
  } finally {
    if (client && registrationLockAcquired) {
      await client
        .query(
          "SELECT RELEASE_LOCK($1)",
          ["tyre_erp_first_admin_registration"]
        )
        .catch((error) => {
          console.error(
            "Registration lock release error:",
            error.message
          );
        });
    }

    client?.release();
  }
}
