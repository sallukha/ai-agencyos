import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { createRefreshSession, createUser, deleteRefreshSession, findRefreshSession, findUserByEmail, rotateRefreshSession } from './auth.model.js';

const signupSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), password: z.string().min(8).max(128) });
const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) });
const refreshSchema = z.object({ refreshToken: z.string().min(32).max(512).optional() });
const REFRESH_COOKIE = 'agencyos_refresh';
const REFRESH_MS = 30 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api/v1/auth', maxAge: REFRESH_MS };
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
const makeRefreshToken = (userId: string) => jwt.sign({ type: 'refresh' }, env.REFRESH_TOKEN_SECRET, { subject: userId, jwtid: crypto.randomUUID(), expiresIn: '30d' });
const makeAccessToken = (userId: string) => jwt.sign({}, env.JWT_ACCESS_SECRET, { subject: userId, jwtid: crypto.randomUUID(), expiresIn: '15m' });

function invalidInput(res: Response, error: z.ZodError) {
  return res.status(400).json({ error: { message: 'Please check the submitted fields.', fields: error.flatten().fieldErrors } });
}

async function issueSession(userId: string, res: Response) {
  const token = makeRefreshToken(userId);
  await createRefreshSession(userId, hashToken(token), new Date(Date.now() + REFRESH_MS));
  res.cookie(REFRESH_COOKIE, token, cookieOptions);
  return makeAccessToken(userId);
}

export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) return invalidInput(res, parsed.error);
    const email = parsed.data.email.toLowerCase();
    let user;
    try { user = await createUser(parsed.data.name.trim(), email, await bcrypt.hash(parsed.data.password, 12)); }
    catch (error) {
      if ((error as { code?: string }).code === '23505') return res.status(409).json({ error: { message: 'An account with this email already exists.' } });
      throw error;
    }
    return res.status(201).json({ data: { user, accessToken: await issueSession(user.id, res) } });
  } catch (error) { return next(error); }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return invalidInput(res, parsed.error);
    const user = await findUserByEmail(parsed.data.email.toLowerCase());
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return res.status(401).json({ error: { message: 'Email or password is incorrect.' } });
    return res.json({ data: { user: { id: user.id, name: user.name, email: user.email }, accessToken: await issueSession(user.id, res) } });
  } catch (error) { return next(error); }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = refreshSchema.safeParse(req.body);
    if (!parsed.success) return invalidInput(res, parsed.error);
    const oldToken = req.cookies?.[REFRESH_COOKIE] ?? parsed.data.refreshToken;
    if (!oldToken) return res.status(401).json({ error: { message: 'Refresh session is missing or expired.' } });
    let payload: jwt.JwtPayload;
    try { payload = jwt.verify(oldToken, env.REFRESH_TOKEN_SECRET) as jwt.JwtPayload; }
    catch {
      res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
      return res.status(401).json({ error: { message: 'Refresh session is invalid or expired.' } });
    }
    if (payload.type !== 'refresh' || typeof payload.sub !== 'string') return res.status(401).json({ error: { message: 'Refresh session is invalid.' } });
    const session = await findRefreshSession(hashToken(oldToken));
    if (!session || session.userId !== payload.sub || new Date(session.expiresAt) <= new Date()) return res.status(401).json({ error: { message: 'Refresh session has expired. Please sign in again.' } });
    const nextToken = makeRefreshToken(session.userId);
    const rotated = await rotateRefreshSession(hashToken(oldToken), hashToken(nextToken), session.userId, new Date(Date.now() + REFRESH_MS));
    if (!rotated) return res.status(401).json({ error: { message: 'Refresh session is no longer valid.' } });
    res.cookie(REFRESH_COOKIE, nextToken, cookieOptions);
    return res.json({ data: { accessToken: makeAccessToken(session.userId) } });
  } catch (error) { return next(error); }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = refreshSchema.safeParse(req.body);
    if (!parsed.success) return invalidInput(res, parsed.error);
    const token = req.cookies?.[REFRESH_COOKIE] ?? parsed.data.refreshToken;
    if (token) await deleteRefreshSession(hashToken(token));
    res.clearCookie(REFRESH_COOKIE, { ...cookieOptions, maxAge: undefined });
    return res.json({ data: { message: 'Signed out successfully.' } });
  } catch (error) { return next(error); }
}
