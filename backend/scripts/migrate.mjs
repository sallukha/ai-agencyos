import 'dotenv/config';
import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const schemaPath = fileURLToPath(new URL('../src/database/schema.sql', import.meta.url));
try {
  await pool.query(await readFile(schemaPath, 'utf8'));
  console.info('PostgreSQL auth schema is ready.');
} catch (error) {
  console.error('Could not apply PostgreSQL auth schema.', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
