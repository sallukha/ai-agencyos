import 'dotenv/config';
import bcrypt from 'bcrypt';
import pg from 'pg';

const { SEED_USER_NAME, SEED_USER_EMAIL, SEED_USER_PASSWORD, DATABASE_URL } = process.env;
if (!SEED_USER_NAME && !SEED_USER_EMAIL && !SEED_USER_PASSWORD) {
  console.info('No seed user configured. Set SEED_USER_NAME, SEED_USER_EMAIL and SEED_USER_PASSWORD to create one.');
  process.exit(0);
}
if (!SEED_USER_NAME || !SEED_USER_EMAIL || !SEED_USER_PASSWORD || SEED_USER_NAME.trim().length < 2 || SEED_USER_PASSWORD.length < 8) {
  console.error('Set a valid seed name, email and password (at least 8 characters).');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: DATABASE_URL });
try {
  const email = SEED_USER_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(SEED_USER_PASSWORD, 12);
  await pool.query(
    `INSERT INTO "User" (id, name, email, "passwordHash", "updatedAt") VALUES (gen_random_uuid()::text, $1, $2, $3, NOW())
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, "passwordHash" = EXCLUDED."passwordHash", "updatedAt" = NOW()`,
    [SEED_USER_NAME.trim(), email, passwordHash],
  );
  console.info(`Auth seed user is ready: ${email}`);
} catch (error) {
  console.error('Could not seed auth user.', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
