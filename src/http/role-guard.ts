import type { RequestHandler } from 'express';
import type { UserRole } from '../auth/users';
import { ForbiddenError } from '../errors';
import { requireAuth } from './auth';

const ROLE_RANK: Record<UserRole, number> = { viewer: 0, analyst: 1, admin: 2 };

/** Route-level authorization (SEC-01): denies access below the minimum required role. */
export function requireRole(minimum: UserRole): RequestHandler {
  return (req, _res, next) => {
    try {
      const auth = requireAuth(req);
      if (ROLE_RANK[auth.role] < ROLE_RANK[minimum]) {
        throw new ForbiddenError(`This capability requires ${minimum} access or higher.`);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
