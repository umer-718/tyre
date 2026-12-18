
import mysql from "mysql2/promise";

const globalForMySQL = globalThis;

/**
 * Supports both:
 * 1. MySQL placeholders: ?, ?, ? with the supplied values.
 * 2. PostgreSQL-style placeholders: $1, $2, $3.
 *
 * PostgreSQL-style parameters are reordered according to their
 * appearance in the SQL statement.
 */
function convertPlaceholders(sql, values = []) {
  const text = String(sql);

  // Preserve native MySQL ? placeholders and their parameter array.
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

function normalizeError(error) {
  if (error?.code === "ER_DUP_ENTRY") {
    error.pgCode = "23505";
  }

  return error;
}

function createQueryResult(result, fields) {
  const isRows = Array.isArray(result);

  return {
    rows: isRows ? result : [],
    rowCount: isRows ? result.length : result.affectedRows || 0,
    insertId: isRows ? undefined : result.insertId,
    affectedRows: isRows ? undefined : result.affectedRows,
    fields: fields || [],
  };
}

async function executeQuery(connection, sql, values = []) {
  const command = String(sql).trim().toUpperCase();

  if (command === "BEGIN" || command === "BEGIN TRANSACTION") {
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
    // Use prepared statements so MySQL receives the actual parameter
    // values instead of literal question-mark placeholders.
    const [result, fields] = await connection.execute(
      converted.sql,
      converted.parameters
    );

    return createQueryResult(result, fields);
  } catch (error) {
    throw normalizeError(error);
  }
}

const pool =
  globalForMySQL.tyreMySQLPool ||
  mysql.createPool({
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    database: process.env.MYSQL_DATABASE || "tyre_erp",
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD,
    allowPublicKeyRetrieval: true,
    waitForConnections: true,
    enableKeepAlive: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000,
    timezone: "Z",
    dateStrings: false,
  });

if (process.env.NODE_ENV !== "production") {
  globalForMySQL.tyreMySQLPool = pool;
}

const db = {
  async query(sql, values = []) {
    const connection = await pool.getConnection();

    try {
      return await executeQuery(connection, sql, values);
    } finally {
      connection.release();
    }
  },

  async connect() {
    const connection = await pool.getConnection();

    return {
      query(sql, values = []) {
        return executeQuery(connection, sql, values);
      },

      release() {
        connection.release();
      },
    };
  },

  async end() {
    return pool.end();
  },
};

export default db;
