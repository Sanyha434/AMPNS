import mysql from "mysql2/promise";
import fs from "fs";
import path from "path";
import { config } from "./config";
import { backfillDepartmentCodes, ensureDefaultDepartments } from "./lib/departments";

export const pool = mysql.createPool({
  host: config.mysql.host,
  port: config.mysql.port,
  user: config.mysql.user,
  password: config.mysql.password,
  database: config.mysql.database,
  waitForConnections: true,
  connectionLimit: 10,
  multipleStatements: true,
});

export async function query<T = any>(sql: string, params: unknown[] = []): Promise<T> {
  const [rows] = await pool.query(sql, params);
  return rows as T;
}

export async function queryOne<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T[]>(sql, params);
  return rows[0] ?? null;
}

export async function ensureSchema() {
  const schemaPath = path.resolve(process.cwd(), "../../mysql/init.sql");
  const alt = path.resolve(process.cwd(), "mysql/init.sql");
  const file = fs.existsSync(schemaPath) ? schemaPath : fs.existsSync(alt) ? alt : null;
  if (!file) return;
  const sql = fs.readFileSync(file, "utf8");
  const conn = await mysql.createConnection({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    multipleStatements: true,
  });
  await conn.query(sql);
  await conn.query(`USE \`${config.mysql.database}\``);

  // MySQL 8 does not support ADD COLUMN IF NOT EXISTS (MariaDB does).
  async function addColumnIfMissing(table: string, column: string, definition: string) {
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT 1 AS ok FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
      [config.mysql.database, table, column],
    );
    if (!rows.length) {
      await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN ${column} ${definition}`);
    }
  }

  await addColumnIfMissing("Users", "PasswordResetTokenHash", "VARCHAR(255) DEFAULT NULL");
  await addColumnIfMissing("Users", "PasswordResetExpiresAt", "DATETIME DEFAULT NULL");
  await addColumnIfMissing("Jobs", "LinkedInJobUrl", "VARCHAR(500) DEFAULT NULL");
  try {
    await conn.query("ALTER TABLE Users MODIFY COLUMN Role ENUM('admin', 'alumni', 'student', 'viewer') NOT NULL");
  } catch (err) {
    console.log("Role enum migration skipped:", (err as Error).message);
  }
  try {
    await conn.query("ALTER TABLE Users DROP COLUMN IsEventManager");
  } catch (err) {
    if (!/check that column|unknown column|doesn't exist|1091/i.test((err as Error).message)) {
      console.log("IsEventManager drop skipped:", (err as Error).message);
    }
  }
  await conn.end();

  await ensureDefaultDepartments();
  await backfillDepartmentCodes();
}
