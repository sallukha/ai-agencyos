 
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { agenciesRouter } from './modules/agencies/agencies.routes.js'; // NEW
import { reviewRouter } from './modules/approvals/review.routes.js';
import { pool } from './database/pool.js';

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed', error);
    res.status(503).json({ status: 'error' });
  }
});
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/agencies', agenciesRouter); // NEW
app.use('/api/v1/review', reviewRouter); // public: client review link (bina login)
app.use('/api/v1', usersRouter);
app.use((_req, res) => res.status(404).json({ error: { message: 'Route not found.' } }));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled request error', error);
  res.status(500).json({ error: { message: 'The server could not complete this request.' } });
});
const server = app.listen(env.PORT, () => console.log(`Auth API listening on port ${env.PORT}`));
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));