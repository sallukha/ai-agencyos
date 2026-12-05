import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

declare global { namespace Express { interface Request { userId?: string } } }
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.header('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: { message: 'Authentication required.' } });
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      return res.status(401).json({ error: { message: 'Invalid or expired access token.' } });
    }
    req.userId = payload.sub;
    next();
  }
  catch { return res.status(401).json({ error: { message: 'Invalid or expired access token.' } }); }
}
