import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { z } from 'zod';
import { pool } from '../../database/pool.js';
import { appUrl, sendMail } from '../../integrations/email/mailer.js';
import { findUserByEmail } from './auth.model.js';

const forgotSchema = z.object({ email: z.string().trim().email().max(254) });
const resetSchema = z.object({ token: z.string().min(32).max(128), password: z.string().min(8).max(128) });
const RESET_TTL_MS = 60 * 60 * 1000;
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

// Chhota in-memory limiter (ek api instance ke liye). Bade scale par Redis se badlenge.
const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { message: 'Please enter a valid email address.' } });
    const email = parsed.data.email.toLowerCase();
    // Jawab hamesha ek jaisa: email hai ya nahi, koi andaza na laga sake
    const reply = () =>
      res.json({ data: { message: 'If an account exists for this email, a reset link has been sent.' } });

    if (limited(`ip:${req.ip}`, 20, 15 * 60 * 1000) || limited(`mail:${email}`, 3, 60 * 60 * 1000)) return reply();

    const user = await findUserByEmail(email);
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      await pool.query('DELETE FROM "PasswordResetToken" WHERE "userId" = $1 AND "usedAt" IS NULL', [user.id]);
      await pool.query(
        'INSERT INTO "PasswordResetToken" ("userId", "tokenHash", "expiresAt") VALUES ($1, $2, $3)',
        [user.id, hashToken(token), new Date(Date.now() + RESET_TTL_MS)],
      );
      const link = `${appUrl()}/reset-password?token=${token}`;
      void sendMail({
        to: user.email,
        subject: 'Reset your Postwells password',
        text:
          `Hi ${user.name},\n\n` +
          `Use this link to set a new password. It works once and expires in 1 hour:\n${link}\n\n` +
          `If you did not ask for this, you can ignore this email. Your password stays the same.`,
      }).catch((error) => console.error('Reset email failed:', error instanceof Error ? error.message : error));
    }
    return reply();
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: { message: 'Please check the submitted fields.', fields: parsed.error.flatten().fieldErrors } });
    }
    if (limited(`reset:${req.ip}`, 20, 15 * 60 * 1000)) {
      return res.status(429).json({ error: { message: 'Too many attempts. Please try again later.' } });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const found = await client.query<{ id: string; userId: string }>(
        `SELECT id, "userId" FROM "PasswordResetToken"
          WHERE "tokenHash" = $1 AND "usedAt" IS NULL AND "expiresAt" > NOW() FOR UPDATE`,
        [hashToken(parsed.data.token)],
      );
      const row = found.rows[0];
      if (!row) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: { message: 'This reset link is invalid or has expired. Please request a new one.' } });
      }
      await client.query('UPDATE "User" SET "passwordHash" = $1, "updatedAt" = NOW() WHERE id = $2', [passwordHash, row.userId]);
      await client.query('UPDATE "PasswordResetToken" SET "usedAt" = NOW() WHERE id = $1', [row.id]);
      // Purane saare logins band
      await client.query('DELETE FROM "RefreshSession" WHERE "userId" = $1', [row.userId]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
    return res.json({ data: { message: 'Your password has been changed. Please sign in.' } });
  } catch (error) {
    return next(error);
  }
}
