/**
 * Transmittal API routes
 * POST /cases/:caseId/transmittals - Create transmittal (T11)
 * GET /transmittals/:transmittalId - Get details
 * POST /transmittals/:transmittalId/send - Send to recipients
 * POST /transmittals/:transmittalId/receipt - Record receipt (T12)
 * GET /transmittals/:transmittalId/chain - Get custody chain
 * GET /transmittals/case/:caseId - List case transmittals
 * GET /dashboard/transmittals - Dashboard stats
 */

import { Router, Request, Response } from 'express';
import {
  createTransmittal,
  sendTransmittal,
  recordReceipt,
  getTransmittalById,
  getCustodyChain,
} from '@/modules/transmittals/service';
import {
  getTransmittalsByCase,
  getTransmittalRecipients,
  getDashboardTransmittals,
  searchTransmittals,
} from '@/modules/transmittals/repository';
import { authenticate } from '@/modules/identity/middleware';
import { logger } from '@/utils/logger';
import { APIResponse, AuthenticationError, ValidationError } from '@/types/index';

const router = Router();

/**
 * POST /cases/:caseId/transmittals
 * Create transmittal for case (T11: QR code)
 */
router.post('/cases/:caseId/transmittals', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;
    const { recipientOfficeIds, coverLetter, documentIds } = req.body;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    if (!recipientOfficeIds || recipientOfficeIds.length === 0) {
      throw new ValidationError('At least one recipient office required');
    }

    const result = await createTransmittal(
      { caseId, recipientOfficeIds, coverLetter, documentIds },
      userId
    );

    const response: APIResponse = {
      status: 'success',
      data: result,
      timestamp: new Date(),
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('Transmittal creation failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Failed to create transmittal';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
      timestamp: new Date(),
    });
  }
});

/**
 * GET /transmittals/search
 * Search transmittals by reference or case (registered BEFORE /:transmittalId to prevent route shadowing)
 */
router.get('/transmittals/search', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, status } = req.query;

    if (!q) {
      throw new ValidationError('Search query required');
    }

    const results = await searchTransmittals(
      q as string,
      status as string,
      20,
      req.auth ? { userId: req.auth.userId, roles: req.auth.roles } : undefined
    );

    const response: APIResponse = {
      status: 'success',
      data: results,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Search failed', error);
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: 'Search failed',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /transmittals/:transmittalId
 * Get transmittal details with recipients and manifest
 */
router.get('/transmittals/:transmittalId', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { transmittalId } = req.params;

    const transmittal = await getTransmittalById(transmittalId);

    const response: APIResponse = {
      status: 'success',
      data: transmittal,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Transmittal retrieval failed', error);
    res.status(error instanceof ValidationError ? 404 : 500).json({
      status: 'error',
      message: 'Failed to get transmittal',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /transmittals/case/:caseId
 * List transmittals for case
 */
router.get('/transmittals/case/:caseId', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;
    const { status } = req.query;

    const transmittals = await getTransmittalsByCase(caseId, status as string);

    const response: APIResponse = {
      status: 'success',
      data: transmittals,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Transmittal list failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to list transmittals',
      timestamp: new Date(),
    });
  }
});

/**
 * POST /transmittals/:transmittalId/send
 * Send transmittal to recipients
 */
router.post('/transmittals/:transmittalId/send', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { transmittalId } = req.params;

    await sendTransmittal(transmittalId);

    const response: APIResponse = {
      status: 'success',
      data: { message: 'Transmittal sent to all recipients' },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Transmittal send failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Failed to send transmittal';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
      timestamp: new Date(),
    });
  }
});

/**
 * POST /transmittals/:transmittalId/receipt
 * Record receipt with signature (T12)
 */
router.post('/transmittals/:transmittalId/receipt', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { transmittalId } = req.params;
    const { transmittalRecipientId, signature, notes } = req.body;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    if (!transmittalRecipientId || !signature) {
      throw new ValidationError('Missing required fields: transmittalRecipientId, signature');
    }

    const result = await recordReceipt(transmittalRecipientId, signature, notes, userId);

    const response: APIResponse = {
      status: 'success',
      data: result,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Receipt recording failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Failed to record receipt';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
      timestamp: new Date(),
    });
  }
});

/**
 * GET /transmittals/search
 * Search transmittals by reference or case (registered BEFORE /:transmittalId to prevent route shadowing)
 */
router.get('/transmittals/search', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, status } = req.query;

    if (!q) {
      throw new ValidationError('Search query required');
    }

    const results = await searchTransmittals(
      q as string,
      status as string,
      20,
      req.auth ? { userId: req.auth.userId, roles: req.auth.roles } : undefined
    );

    const response: APIResponse = {
      status: 'success',
      data: results,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Search failed', error);
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: 'Search failed',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /transmittals/:transmittalId/chain
 * Get custody chain for transmittal
 */
router.get('/transmittals/:transmittalId/chain', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { transmittalId } = req.params;

    const chain = await getCustodyChain(transmittalId);

    const response: APIResponse = {
      status: 'success',
      data: chain,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Custody chain retrieval failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get custody chain',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /dashboard/transmittals
 * Transmittal dashboard stats
 */
router.get('/dashboard/transmittals', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await getDashboardTransmittals();

    const response: APIResponse = {
      status: 'success',
      data: stats,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Dashboard stats failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get dashboard stats',
      timestamp: new Date(),
    });
  }
});

export default router;
