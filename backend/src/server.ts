import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { agenciesRouter } from './modules/agencies/agencies.routes.js';
import { reviewRouter } from './modules/approvals/review.routes.js';
import { pool } from './database/pool.js';

const app = express();
app.disable('x-powered-by');

// Proxy ke peeche asli visitor ki IP X-Forwarded-For se aati hai.
// Iske bina rate limit sabko ek hi IP samjhega.
app.set('trust proxy', env.TRUST_PROXY_HOPS);

app.use(helmet()); // security headers
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Health check limit aur log se pehle, kyunki Docker ise har 10 second mein dekhta hai.
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed', error);
    res.status(503).json({ status: 'error' });
  }
});

// Log: method, path, status, time. Lambe secret jaise token path se hata dete hain,
// taaki logs mein client link ya reset token na rahe. Query string bhi nahi likhte.
const safePath = (url: string) => url.split('?')[0].replace(/\/[A-Za-z0-9_-]{32,}/g, '/:secret');
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${safePath(req.originalUrl)} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

// Rate limits: IP ke hisaab se, 15 minute ki window.
const tooMany = { error: { message: 'Too many attempts. Please wait a few minutes and try again.' } };
const common = { windowMs: 15 * 60 * 1000, standardHeaders: 'draft-7' as const, legacyHeaders: false, message: tooMany };

// Poori API par dheela limit.
const apiLimiter = rateLimit({ ...common, limit: 1000 });
// Login, signup, reset par sirf fail hue requests ginte hain (401, 400...), 20 se zyada par roko.
const authLimiter = rateLimit({ ...common, limit: 20, skipSuccessfulRequests: true });
// Client review link: galat token guess karne wale fail requests (404) ginte hain.
const reviewLimiter = rateLimit({ ...common, limit: 30, skipSuccessfulRequests: true });

app.use('/api', apiLimiter);
app.use('/api/v1/auth', authLimiter, authRouter);
app.use('/api/v1/agencies', agenciesRouter);
app.use('/api/v1/review', reviewLimiter, reviewRouter); // public: client review link (bina login)
app.use('/api/v1', usersRouter);

app.use((_req, res) => res.status(404).json({ error: { message: 'Route not found.' } }));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const type = (error as { type?: string } | null)?.type;
  if (type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'The request body is not valid JSON.' } });
  }
  if (type === 'entity.too.large') {
    return res.status(413).json({ error: { message: 'The request body is too large.' } });
  }
  console.error('Unhandled request error', error);
  return res.status(500).json({ error: { message: 'The server could not complete this request.' } });
});
const server = app.listen(env.PORT, () => console.log(`Auth API listening on port ${env.PORT}`));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
}