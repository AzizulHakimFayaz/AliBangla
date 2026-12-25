import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

async function runMigrations() {
  const migrationsDir = path.resolve(process.cwd(), 'drizzle/migrations');
  const files = (await fs.readdir(migrationsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  // Auto-create database if permissions allow (skipped gracefully on cPanel / scoped users when DB already exists)
  try {
    const parsedUrl = new URL(env.DATABASE_URL);
    const dbName = parsedUrl.pathname.replace(/^\/+/, '') || 'alibangla';
    const serverUrl = new URL(env.DATABASE_URL);
    serverUrl.pathname = '/';

    const bootstrapConn = await mysql.createConnection({
      uri: serverUrl.toString(),
      timezone: 'Z',
      allowPublicKeyRetrieval: true,
    });
    try {
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } finally {
      await bootstrapConn.end();
    }
  } catch {
    // Database already created (e.g., via HeidiSQL or cPanel)
  }

  const conn = await mysql.createConnection({
    uri: env.DATABASE_URL,
    timezone: 'Z',
    allowPublicKeyRetrieval: true,
    multipleStatements: true,
  });

  try {
    await conn.query("SET time_zone = '+00:00'");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS _schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [appliedRows] = await conn.query<mysql.RowDataPacket[]>(
      'SELECT filename FROM _schema_migrations'
    );
    const applied = new Set(appliedRows.map((r) => String(r.filename)));

    for (const file of files) {
      if (applied.has(file)) continue;
      const sqlContent = await fs.readFile(path.join(migrationsDir, file), 'utf8');
      console.log(`Applying migration: ${file}`);
      await conn.query(sqlContent);
      await conn.query('INSERT INTO _schema_migrations (filename) VALUES (?)', [file]);
    }

    console.log('Migrations complete.');
  } finally {
    await conn.end();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
