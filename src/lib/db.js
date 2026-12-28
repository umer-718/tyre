
import mysql from "mysql2/promise";

const globalForMySQL = globalThis;

/* =========================================================
   SQL PLACEHOLDER CONVERSION
   Supports PostgreSQL-style $1 placeholders.
========================================================= */

function convertPlaceholders(sql, values = []) {
  const text = String(sql);

  if (!/\$\d+/.test(text)) {
    return {
      sql: text,
      parameters: values,
    };
  }

  const parameters = [];

  const convertedSql = text.replace(/\$(\d+)/g, (match, number) => {
    const index = Number(number) - 1;

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= values.length
    ) {
      throw new Error(`Missing SQL parameter: ${match}`);
    }

    parameters.push(values[index]);

    return "?";
  });

  return {
    sql: convertedSql,
    parameters,
  };
}

/* =========================================================
   TI DB PAGINATION COMPATIBILITY

   TiDB Cloud may reject prepared LIMIT/OFFSET parameters.

   Use mysql2.query() for those statements.
   mysql2 safely formats the supplied parameters.

   All other queries continue using execute().
========================================================= */

function hasParameterizedPagination(sql) {
  const text = String(sql);

  const paginationPattern =
    /\bLIMIT\s+(?:\?|\d+)(?:\s*,\s*(?:\?|\d+))?(?:\s+OFFSET\s+(?:\?|\d+))?/i;

  const match = text.match(paginationPattern);

  return Boolean(match && match[0].includes("?"));
}

async function runQuery(executor, sql, parameters = []) {
  if (hasParameterizedPagination(sql)) {
    return executor.query(sql, parameters);
  }

  return executor.execute(sql, parameters);
}

/* =========================================================
   ERROR NORMALIZATION
========================================================= */

function normalizeError(error) {
  if (error?.code === "ER_DUP_ENTRY") {
    error.pgCode = "23505";
  }

  return error;
}

/* =========================================================
   QUERY RESULT NORMALIZATION
========================================================= */

function createQueryResult(result, fields) {
  const isRows = Array.isArray(result);

  return {
    rows: isRows ? result : [],
    rowCount: isRows
      ? result.length
      : result.affectedRows || 0,
    insertId: isRows ? undefined : result.insertId,
    affectedRows: isRows ? undefined : result.affectedRows,
    fields: fields || [],
  };
}

/* =========================================================
   CONNECTION QUERY EXECUTION
========================================================= */

async function executeQuery(connection, sql, values = []) {
  const command = String(sql).trim().toUpperCase();

  if (
    command === "BEGIN" ||
    command === "BEGIN TRANSACTION"
  ) {
    await connection.beginTransaction();
    return createQueryResult([]);
  }

  if (command === "COMMIT") {
    await connection.commit();
    return createQueryResult([]);
  }

  if (command === "ROLLBACK") {
    await connection.rollback();
    return createQueryResult([]);
  }

  const converted = convertPlaceholders(sql, values);

  try {
    const [result, fields] = await runQuery(
      connection,
      converted.sql,
      converted.parameters
    );

    return createQueryResult(result, fields);
  } catch (error) {
    throw normalizeError(error);
  }
}

/* =========================================================
   MYSQL CONNECTION POOL
========================================================= */

const isTiDBCloud =
  process.env.MYSQL_HOST?.includes("tidbcloud.com");

const mysqlPool =
  globalForMySQL.tyreMySQLPool ||
  mysql.createPool({
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    database: process.env.MYSQL_DATABASE || "tyre_erp",
    user: process.env.MYSQL_USER || "root",

    password:
      process.env.MYSQL_PASSWORD ||
      process.env.DB_PASSWORD,

    waitForConnections: true,
    connectionLimit: 15,
    queueLimit: 0,

    connectTimeout: 10000,

    enableKeepAlive: true,
    keepAliveInitialDelay: 0,

    allowPublicKeyRetrieval: true,

    // TiDB Cloud requires secure TLS connections.
    ssl: isTiDBCloud
      ? {
          rejectUnauthorized: true,
          minVersion: "TLSv1.2",
        }
      : undefined,

    timezone: "Z",
    dateStrings: false,
  });

if (process.env.NODE_ENV !== "production") {
  globalForMySQL.tyreMySQLPool = mysqlPool;
}

/* =========================================================
   DATABASE WRAPPER
========================================================= */

const db = {
  async query(sql, values = []) {
    const converted = convertPlaceholders(sql, values);

    try {
      const [result, fields] = await runQuery(
        mysqlPool,
        converted.sql,
        converted.parameters
      );

      return createQueryResult(result, fields);
    } catch (error) {
      throw normalizeError(error);
    }
  },

  async connect() {
    const connection = await mysqlPool.getConnection();

    let released = false;

    return {
      query(sql, values = []) {
        if (released) {
          throw new Error(
            "Database connection has already been released."
          );
        }

        return executeQuery(connection, sql, values);
      },

      release() {
        if (released) return;

        released = true;
        connection.release();
      },
    };
  },

  async end() {
    return mysqlPool.end();
  },
};

export default db;
