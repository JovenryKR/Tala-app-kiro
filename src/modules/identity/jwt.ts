import jwt from 'jsonwebtoken';
import { JWTPayload, AuthContext, AuthenticationError } from '@/types/index.js';
import { logger } from '@/utils/logger.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRY_HOURS = parseInt(process.env.JWT_EXPIRY_HOURS || '2');

export function generateToken(
  userId: string,
  username: string,
  officeId: string,
  roles: string[]
): string {
  const payload: JWTPayload = {
    userId,
    username,
    officeId,
    roles,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + JWT_EXPIRY_HOURS * 3600,
  };

  return jwt.sign(payload, JWT_SECRET);
}

export function verifyToken(token: string): AuthContext {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

    return {
      userId: decoded.userId,
      username: decoded.username,
      officeId: decoded.officeId,
      roles: decoded.roles,
      isExpired: decoded.exp < Math.floor(Date.now() / 1000),
    };
  } catch (error) {
    logger.debug('Token verification failed', { error });
    throw new AuthenticationError('Invalid or expired token');
  }
}

export function extractTokenFromHeader(authHeader: string | undefined): string {
  if (!authHeader) {
    throw new AuthenticationError('Missing Authorization header');
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    throw new AuthenticationError('Invalid Authorization header format');
  }

  return parts[1];
}
