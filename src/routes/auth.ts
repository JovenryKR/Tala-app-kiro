import { Router, Request, Response } from 'express';
import { query } from '@/db/client';
import { generateToken } from '@/modules/identity/jwt';
import { authenticate } from '@/modules/identity/middleware';
import { getUserByUsername, getUserById, getActivRoleGrants } from '@/modules/identity/repository';
import { AuthenticationError, ValidationError, APIResponse } from '@/types/index';
import { logger } from '@/utils/logger';
import bcrypt from 'bcryptjs';

const router = Router();

interface LoginRequest {
  username: string;
  password: string;
  officeId: string;
}

interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
    fullName: string;
    officeId: string;
    roles: string[];
  };
  expiresIn: number;
}

/**
 * GET /auth/offices
 * List available offices for login selector
 */
router.get('/offices', async (_req: Request, res: Response): Promise<void> => {
  try {
    const result = await query('SELECT id, code, name FROM offices ORDER BY name ASC');
    res.json({
      status: 'success',
      data: result.rows,
      timestamp: new Date(),
    });
  } catch (error) {
    logger.error('Offices list error', { error });
    res.status(500).json({
      status: 'error',
      error: { code: 'INTERNAL_ERROR', message: 'Failed to load offices' },
      timestamp: new Date(),
    });
  }
});

/**
 * POST /auth/login
 * Demo: Authenticate user and return JWT
 *
 * Note: In production, this would integrate with PICTP's identity provider.
 * This endpoint uses bcrypt-hashed passwords for demo only.
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password, officeId } = req.body as LoginRequest;

    if (!username || !password || !officeId) {
      throw new ValidationError('Missing required fields: username, password, officeId');
    }

    const user = await getUserByUsername(username);
    if (!user) {
      logger.warn('Login failed: user not found', { username });
      throw new AuthenticationError('Invalid username or password');
    }

    // Resolve office by UUID or office code (e.g. HDMP_LEGAL)
    const officeResult = await query(
      'SELECT id FROM offices WHERE id::text = $1 OR code = $1 LIMIT 1',
      [officeId]
    );
    const resolvedOfficeId: string | undefined = officeResult.rows[0]?.id;

    if (!resolvedOfficeId || user.officeId !== resolvedOfficeId) {
      logger.warn('Login failed: office mismatch', { username, providedOffice: officeId });
      throw new AuthenticationError('Invalid username or password');
    }

    // Demo: Compare password with hashed value
    // In production, use real identity provider
    if (!user.passwordHash) {
      logger.warn('Login failed: password not set', { username });
      throw new AuthenticationError('Invalid username or password');
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      logger.warn('Login failed: password mismatch', { username });
      throw new AuthenticationError('Invalid username or password');
    }

    // Get active roles
    const roles = await getActivRoleGrants(user.id, resolvedOfficeId);

    // Generate token
    const token = generateToken(user.id, user.username, resolvedOfficeId, roles);

    const response: APIResponse<LoginResponse> = {
      status: 'success',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          officeId: user.officeId,
          roles,
        },
        expiresIn: parseInt(process.env.JWT_EXPIRY_HOURS || '2') * 3600,
      },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Login error', { error });
    if (error instanceof ValidationError || error instanceof AuthenticationError) {
      res.status(error.statusCode).json({
        status: 'error',
        error: {
          code: error.code,
          message: error.message,
        },
        timestamp: new Date(),
      });
    } else {
      res.status(500).json({
        status: 'error',
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Login failed',
        },
        timestamp: new Date(),
      });
    }
  }
});

/**
 * GET /auth/me
 * Return authenticated user profile, office, and active roles
 */
router.get('/me', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthenticationError('Not authenticated');
    }

    const user = await getUserById(req.auth.userId);
    if (!user) {
      throw new AuthenticationError('User not found');
    }

    const response: APIResponse = {
      status: 'success',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        officeId: user.officeId,
        roles: req.auth.roles,
      },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Auth me error', { error });
    if (error instanceof AuthenticationError) {
      res.status(error.statusCode).json({
        status: 'error',
        error: { code: error.code, message: error.message },
        timestamp: new Date(),
      });
    } else {
      res.status(500).json({
        status: 'error',
        error: { code: 'INTERNAL_ERROR', message: 'Failed to load profile' },
        timestamp: new Date(),
      });
    }
  }
});

export default router;
