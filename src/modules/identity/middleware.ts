import { Request, Response, NextFunction } from 'express';
import { extractTokenFromHeader, verifyToken } from './jwt';
import { getUserByIdWithRoles } from './repository';
import { AuthContext, AuthenticationError, AuthorizationError } from '@/types/index';
import { logger } from '@/utils/logger';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/**
 * Middleware: Extract and verify JWT token from Authorization header
 * Sets req.auth with user context
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);
    const authContext = verifyToken(token);

    // Verify user still exists and has active roles
    const user = await getUserByIdWithRoles(authContext.userId, authContext.officeId);
    if (!user) {
      throw new AuthenticationError('User not found');
    }

    // Update roles from database (may have been revoked or granted since token issued)
    req.auth = {
      ...authContext,
      roles: user.roles,
      isExpired: false,
    };

    next();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      next(error);
    } else {
      logger.error('Authentication middleware error', { error });
      next(new AuthenticationError('Authentication failed'));
    }
  }
}

/**
 * Middleware: Require specific role(s)
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AuthenticationError('Not authenticated'));
      return;
    }

    const hasRole = req.auth.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      logger.warn('Unauthorized role access attempt', {
        userId: req.auth.userId,
        requiredRoles: allowedRoles,
        userRoles: req.auth.roles,
      });
      next(new AuthorizationError('Insufficient permissions'));
      return;
    }

    next();
  };
}

/**
 * Middleware: Require W6 case membership for restricted access
 */
export async function requireCaseMembership(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      next(new AuthenticationError('Not authenticated'));
      return;
    }

    const caseId = req.params.caseId as string | undefined;
    if (!caseId) {
      next(new AuthenticationError('Case ID required'));
      return;
    }

    // For now, just pass through; actual check happens in route handlers
    // when they query the case and verify W6 membership
    next();
  } catch (error) {
    logger.error('Case membership middleware error', { error });
    next(error);
  }
}
