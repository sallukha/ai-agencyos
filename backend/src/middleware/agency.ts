import type { NextFunction, Request, Response } from 'express';
import { pool } from '../database/pool.js';

export type AgencyRole = 'OWNER' | 'ADMIN' | 'EDITOR' | 'APPROVER' | 'VIEWER';

declare global {
  namespace Express {
    interface Request {
      agencyId?: string;
      role?: AgencyRole;
      tempRole?: AgencyRole;
    }
  }
}

export async function requireMember(req: Request, res: Response, next: NextFunction) {
  if (!req.userId) return res.status(401).json({ error: { message: 'Authentication required.' } });

  const agencyId = req.params.agencyId;
  if (typeof agencyId !== 'string' || agencyId.length === 0) {
    return res.status(400).json({ error: { message: 'Agency ID is required.' } });
  }

  try {
    const { rows } = await pool.query<{ role: AgencyRole; tempRole: AgencyRole | null }>(
      `SELECT role,
              CASE WHEN "tempRole" IS NOT NULL AND "tempRoleExpiresAt" > NOW()
                   THEN "tempRole" END AS "tempRole"
       FROM "AgencyMember"
       WHERE "agencyId" = $1 AND "userId" = $2 AND status = 'ACTIVE'
       LIMIT 1`,
      [agencyId, req.userId],
    );
    const membership = rows[0];
    if (!membership) {
      return res.status(404).json({ error: { message: 'Agency not found.' } });
    }

    req.agencyId = agencyId;
    req.role = membership.role;
    req.tempRole = membership.tempRole ?? undefined;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireRole(...allowedRoles: AgencyRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const held = [req.role, req.tempRole].filter(
      (role): role is AgencyRole => role !== undefined,
    );
    if (!held.some((role) => allowedRoles.includes(role))) {
      return res.status(403).json({ error: { message: 'You do not have permission to perform this action.' } });
    }
    return next();
  };
}
