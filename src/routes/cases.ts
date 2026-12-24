import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, requireRole } from '@/modules/identity/middleware';
import {
  createCase,
  getCaseById,
  isCaseMember,
  getCaseHistory,
  listVisibleCases,
  getVisibleDashboardSummary,
} from '@/modules/cases/repository';
import { generateReference } from '@/modules/cases/reference';
import {
  ValidationError,
  AuthorizationError,
  NotFoundError,
  APIResponse,
  CaseRecord,
} from '@/types/index';
import { logger } from '@/utils/logger';

const router = Router();
router.use(authenticate);

interface CreateCaseRequest {
  letterTypeCode: string;
  categoryCode: string;
  ownerUserId: string;
}

/**
 * POST /cases
 * Create a new case with auto-generated reference
 * Requires: legal_researcher or records role
 */
router.post('/', requireRole('legal_researcher', 'records'), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const { letterTypeCode, categoryCode, ownerUserId } = req.body as CreateCaseRequest;

    if (!letterTypeCode || !categoryCode || !ownerUserId) {
      throw new ValidationError('Missing required fields: letterTypeCode, categoryCode, ownerUserId');
    }

    if (!['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'].includes(categoryCode)) {
      throw new ValidationError('Invalid categoryCode');
    }

    // Generate reference (T01: atomic allocation with idempotency)
    const idempotencyKey = req.headers['x-idempotency-key'] as string | undefined || uuidv4();
    const refResult = await generateReference(
      {
        officeId: req.auth.officeId,
        series: 'LS',
        year: new Date().getFullYear(),
      },
      idempotencyKey
    );

    // Create case
    // For now, workflow_version_id is null; M4 will assign workflows
    const caseRecord = await createCase(
      refResult.reference,
      req.auth.officeId,
      letterTypeCode,
      categoryCode,
      ownerUserId,
      null, // workflow_version_id
      req.auth.userId,
      req.auth.roles[0] // actor_role_id (use first active role)
    );

    logger.info('Case created via API', {
      reference: caseRecord.reference,
      officeId: req.auth.officeId,
    });

    const response: APIResponse<CaseRecord> = {
      status: 'success',
      data: caseRecord,
      timestamp: new Date(),
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('Case creation error', { error });
    if (error instanceof ValidationError || error instanceof AuthorizationError) {
      res.status(error.statusCode).json({
        status: 'error',
        error: { code: error.code, message: error.message },
        timestamp: new Date(),
      });
    } else {
      res.status(500).json({
        status: 'error',
        error: { code: 'INTERNAL_ERROR', message: 'Case creation failed' },
        timestamp: new Date(),
      });
    }
  }
});

/**
 * GET /cases
 * List cases strictly filtered by office scope, W6 membership, and role
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const { categoryCode, status, search } = req.query;
    const cases = await listVisibleCases(req.auth.officeId, req.auth.userId, req.auth.roles, {
      categoryCode: typeof categoryCode === 'string' ? categoryCode : undefined,
      status: typeof status === 'string' ? status : undefined,
      search: typeof search === 'string' ? search : undefined,
    });

    const response: APIResponse<CaseRecord[]> = {
      status: 'success',
      data: cases,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Case list retrieval error', { error });
    res.status(error instanceof AuthorizationError ? error.statusCode : 500).json({
      status: 'error',
      error: {
        code: error instanceof AuthorizationError ? error.code : 'INTERNAL_ERROR',
        message: error instanceof AuthorizationError ? error.message : 'Case listing failed',
      },
      timestamp: new Date(),
    });
  }
});

/**
 * GET /cases/dashboard/summary
 * Permission-filtered category counts excluding W6 for non-members and Liaison
 */
router.get('/dashboard/summary', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const summary = await getVisibleDashboardSummary(
      req.auth.officeId,
      req.auth.userId,
      req.auth.roles
    );

    const response: APIResponse = {
      status: 'success',
      data: { categories: summary },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Dashboard summary retrieval error', { error });
    res.status(error instanceof AuthorizationError ? error.statusCode : 500).json({
      status: 'error',
      error: {
        code: error instanceof AuthorizationError ? error.code : 'INTERNAL_ERROR',
        message: error instanceof AuthorizationError ? error.message : 'Summary retrieval failed',
      },
      timestamp: new Date(),
    });
  }
});

/**
 * GET /cases/:caseId
 * Retrieve case details
 * Permission: User must be case owner or member (W6 check)
 */
router.get('/:caseId', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const { caseId } = req.params;
    const caseRecord = await getCaseById(caseId);

    if (!caseRecord) {
      throw new NotFoundError('Case not found');
    }

    // Permission check: If W6 (restricted), user must be member
    if (caseRecord.categoryCode === 'W6') {
      const isMember = await isCaseMember(caseId, req.auth.userId);
      if (!isMember) {
        logger.warn('Unauthorized W6 case access attempt', {
          userId: req.auth.userId,
          caseId,
        });
        throw new AuthorizationError('Access denied (T09)');
      }
    }

    const response: APIResponse<CaseRecord> = {
      status: 'success',
      data: caseRecord,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Case retrieval error', { error });
    if (error instanceof ValidationError || error instanceof AuthorizationError || error instanceof NotFoundError) {
      res.status(error.statusCode).json({
        status: 'error',
        error: { code: error.code, message: error.message },
        timestamp: new Date(),
      });
    } else {
      res.status(500).json({
        status: 'error',
        error: { code: 'INTERNAL_ERROR', message: 'Case retrieval failed' },
        timestamp: new Date(),
      });
    }
  }
});

/**
 * GET /cases
 * List cases strictly filtered by office scope, W6 membership, and role
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const { categoryCode, status, search } = req.query;
    const cases = await listVisibleCases(req.auth.officeId, req.auth.userId, req.auth.roles, {
      categoryCode: typeof categoryCode === 'string' ? categoryCode : undefined,
      status: typeof status === 'string' ? status : undefined,
      search: typeof search === 'string' ? search : undefined,
    });

    const response: APIResponse<CaseRecord[]> = {
      status: 'success',
      data: cases,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Case list retrieval error', { error });
    res.status(error instanceof AuthorizationError ? error.statusCode : 500).json({
      status: 'error',
      error: {
        code: error instanceof AuthorizationError ? error.code : 'INTERNAL_ERROR',
        message: error instanceof AuthorizationError ? error.message : 'Case listing failed',
      },
      timestamp: new Date(),
    });
  }
});

/**
 * GET /cases/dashboard/summary
 * Permission-filtered category counts excluding W6 for non-members and Liaison
 */
router.get('/dashboard/summary', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const summary = await getVisibleDashboardSummary(
      req.auth.officeId,
      req.auth.userId,
      req.auth.roles
    );

    const response: APIResponse = {
      status: 'success',
      data: { categories: summary },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Dashboard summary retrieval error', { error });
    res.status(error instanceof AuthorizationError ? error.statusCode : 500).json({
      status: 'error',
      error: {
        code: error instanceof AuthorizationError ? error.code : 'INTERNAL_ERROR',
        message: error instanceof AuthorizationError ? error.message : 'Summary retrieval failed',
      },
      timestamp: new Date(),
    });
  }
});

/**
 * GET /cases/:caseId/history
 * Retrieve case audit history (T01 reference generation, T09 permission checks)
 */
router.get('/:caseId/history', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthorizationError('Not authenticated');
    }

    const { caseId } = req.params;
    const caseRecord = await getCaseById(caseId);

    if (!caseRecord) {
      throw new NotFoundError('Case not found');
    }

    // Permission check for W6
    if (caseRecord.categoryCode === 'W6') {
      const isMember = await isCaseMember(caseId, req.auth.userId);
      if (!isMember) {
        logger.warn('Unauthorized W6 history access attempt', {
          userId: req.auth.userId,
          caseId,
        });
        throw new AuthorizationError('Access denied');
      }
    }

    const history = await getCaseHistory(caseId);

    const response: APIResponse = {
      status: 'success',
      data: { history },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Case history retrieval error', { error });
    if (error instanceof ValidationError || error instanceof AuthorizationError || error instanceof NotFoundError) {
      res.status(error.statusCode).json({
        status: 'error',
        error: { code: error.code, message: error.message },
        timestamp: new Date(),
      });
    } else {
      res.status(500).json({
        status: 'error',
        error: { code: 'INTERNAL_ERROR', message: 'History retrieval failed' },
        timestamp: new Date(),
      });
    }
  }
});

export default router;
