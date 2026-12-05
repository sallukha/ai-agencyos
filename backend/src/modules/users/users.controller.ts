 import type { NextFunction, Request, Response } from 'express';
import { findUserById } from './users.model.js';
import { findAgenciesForUser } from '../agencies/agencies.model.js'; // NEW

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.userId) return res.status(401).json({ error: { message: 'Authentication required.' } });
    const user = await findUserById(req.userId);
    if (!user) return res.status(404).json({ error: { message: 'User not found.' } });
    const agencies = await findAgenciesForUser(req.userId); // NEW
    return res.json({ data: { user, agencies } });
  } catch (error) {
    return next(error);
  }
}