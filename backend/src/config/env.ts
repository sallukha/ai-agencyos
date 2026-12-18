import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: z.enum(['true', 'false']).optional().transform((value) => value === undefined ? undefined : value === 'true'),
  JWT_ACCESS_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:3000'),
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().default(10),
  // Kitne proxy (nginx, Caddy) app ke aage khade hain. Local mein 1 (sirf nginx),
  // server par Caddy + nginx ke saath 2.
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
});

const parsed = schema.parse(process.env);

// Production mein example wale secrets ya ek jaise secrets chalne hi nahi denge.
if (parsed.NODE_ENV === 'production') {
  const placeholder = [parsed.JWT_ACCESS_SECRET, parsed.REFRESH_TOKEN_SECRET].some((s) =>
    s.includes('replace-this'),
  );
  if (placeholder) {
    throw new Error('Set real random JWT secrets in .env before running in production.');
  }
  if (parsed.JWT_ACCESS_SECRET === parsed.REFRESH_TOKEN_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and REFRESH_TOKEN_SECRET must be different.');
  }
}

export const env = parsed;