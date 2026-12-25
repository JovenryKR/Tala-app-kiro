/**
 * Letter/Document API endpoints
 * POST /letters - Compose new letter
 * GET /letters/:letterId - Get letter details
 * POST /letters/:letterId/send - Send letter to recipients
 * POST /letters/:letterId/receipt - Record delivery receipt
 * GET /letters/case/:caseId - List case letters
 * GET /templates - List letter templates
 */

import { Router, Request, Response } from 'express';
import {
  composeLetter,
  sendLetter,
  recordReceipt,
  getLetterById,
} from '@/modules/letters/service';
import { getLettersByCase, getLetterRecipients, listLetterTemplates } from '@/modules/letters/repository';
import { authenticate } from '@/modules/identity/middleware';
import { logger } from '@/utils/logger';
import { APIResponse, AuthenticationError, ValidationError } from '@/types/index';

const router = Router();

/**
 * POST /letters
 * Compose a new letter for a case
 */
router.post('/letters', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId, templateCode, customMessage, recipientOfficeIds } = req.body;
    const userId = req.auth?.userId;
    if (!userId) {
      throw new AuthenticationError('Not authenticated');
    }

    if (!caseId || !templateCode || !recipientOfficeIds || recipientOfficeIds.length === 0) {
      throw new ValidationError('Missing required fields: caseId, templateCode, recipientOfficeIds');
    }

    const result = await composeLetter(
      { caseId, templateCode, customMessage, recipientOfficeIds },
      userId
    );

    const response: APIResponse = {
      status: 'success',
      data: result,
      timestamp: new Date(),
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('Letter composition failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Letter composition failed';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
    });
  }
});

/**
 * GET /letters/:letterId
 * Get letter details with recipients
 */
router.get('/letters/:letterId', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { letterId } = req.params;

    const letter = await getLetterById(letterId);
    const recipients = await getLetterRecipients(letterId);

    const response: APIResponse = {
      status: 'success',
      data: {
        ...letter,
        recipients,
      },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Letter retrieval failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Letter not found';
    res.status(error instanceof ValidationError ? 400 : 404).json({
      status: 'error',
      message: errorMsg,
    });
  }
});

/**
 * GET /letters/case/:caseId
 * List all letters for a case
 */
router.get('/letters/case/:caseId', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;

    const letters = await getLettersByCase(caseId);

    const response: APIResponse = {
      status: 'success',
      data: letters,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Letter listing failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to list letters',
    });
  }
});

/**
 * POST /letters/:letterId/send
 * Send letter to recipients
 */
router.post('/letters/:letterId/send', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { letterId } = req.params;

    await sendLetter(letterId);

    const response: APIResponse = {
      status: 'success',
      data: { message: 'Letter sent to all recipients' },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Letter send failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Failed to send letter';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
    });
  }
});

/**
 * POST /letters/:letterId/receipt
 * Record delivery receipt (T12)
 */
router.post('/letters/:letterId/receipt', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { letterId } = req.params;
    const { letterRecipientId, signature } = req.body;
    const userId = req.auth?.userId;
    if (!userId) {
      throw new AuthenticationError('Not authenticated');
    }

    if (!letterRecipientId || !signature) {
      throw new ValidationError('Missing required fields: letterRecipientId, signature');
    }

    await recordReceipt(letterRecipientId, signature, userId);

    const response: APIResponse = {
      status: 'success',
      data: { message: 'Receipt recorded' },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Receipt recording failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Failed to record receipt';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
    });
  }
});

/**
 * GET /templates
 * List letter templates (optionally filtered by category)
 */
router.get('/templates', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { categoryCode } = req.query;

    const templates = await listLetterTemplates(categoryCode as string);

    const response: APIResponse = {
      status: 'success',
      data: templates,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Template listing failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to list templates',
    });
  }
});

export default router;
