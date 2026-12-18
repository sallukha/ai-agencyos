import pg from 'pg';
import { env } from '../config/env.js';

const sslEnabled = env.DATABASE_SSL ?? env.NODE_ENV === 'production';

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: sslEnabled ? { rejectUnauthorized: true } : false,
});

pool.on('error', (error) => console.error('Unexpected PostgreSQL pool error', error));
