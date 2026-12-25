/**
 * Workflow API routes
 * POST /cases/:caseId/workflow/init - Initialize workflow
 * POST /cases/:caseId/workflow/transition - Move to next step (T13)
 * GET /cases/:caseId/workflow/status - Get current workflow state
 * GET /cases/:caseId/tasks - List case tasks
 * POST /cases/:caseId/tasks - Create task
 * POST /cases/:caseId/tasks/:taskId/complete - Complete task
 * GET /dashboard/escalations - Get escalated cases (T14, T15)
 * GET /notifications - Get pending notifications (T16)
 */

import { Router, Request, Response } from 'express';
import {
  initializeWorkflow,
  transitionStep,
  createTask,
  completeTask,
  getApproachingDueCases,
  escalateOverdueTasks,
  getEscalatedCases,
  acknowledgeEscalation,
  getWorkflowStatus,
} from '@/modules/workflow/service';
import { getTasksByCase, getTasksByUser, getWorkflowHistory, getPendingNotifications } from '@/modules/workflow/repository';
import { getVisibleDashboardSummary } from '@/modules/cases/repository';
import { authenticate } from '@/modules/identity/middleware';
import { logger } from '@/utils/logger';
import { APIResponse, AuthenticationError, ValidationError } from '@/types/index';

const router = Router();

/**
 * POST /cases/:caseId/workflow/init
 * Initialize workflow for case
 */
router.post('/cases/:caseId/workflow/init', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;
    const { categoryCode } = req.body;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    if (!categoryCode) {
      throw new ValidationError('Missing categoryCode');
    }

    const workflow = await initializeWorkflow(caseId, categoryCode, userId);

    const response: APIResponse = {
      status: 'success',
      data: workflow,
      timestamp: new Date(),
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('Workflow init failed', error);
    const errorMsg = error instanceof ValidationError ? error.message : 'Failed to initialize workflow';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
      timestamp: new Date(),
    });
  }
});

/**
 * POST /cases/:caseId/workflow/transition
 * Transition to next workflow step (T13: permission check)
 */
router.post('/cases/:caseId/workflow/transition', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;
    const { targetStepCode } = req.body;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    if (!targetStepCode) {
      throw new ValidationError('Missing targetStepCode');
    }

    const updated = await transitionStep(caseId, userId, targetStepCode);

    const response: APIResponse = {
      status: 'success',
      data: updated,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Workflow transition failed', error);
    const errorMsg = error instanceof Error ? error.message : 'Failed to transition workflow';
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: errorMsg,
      timestamp: new Date(),
    });
  }
});

/**
 * GET /cases/:caseId/workflow/status
 * Get current workflow state
 */
router.get('/cases/:caseId/workflow/status', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;

    const status = await getWorkflowStatus(caseId);

    const response: APIResponse = {
      status: 'success',
      data: status,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Workflow status fetch failed', error);
    res.status(error instanceof ValidationError ? 404 : 500).json({
      status: 'error',
      message: 'Failed to get workflow status',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /cases/:caseId/tasks
 * List tasks for case
 */
router.get('/cases/:caseId/tasks', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;
    const { status } = req.query;

    const tasks = await getTasksByCase(caseId, status as string);

    const response: APIResponse = {
      status: 'success',
      data: tasks,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Task list fetch failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to list tasks',
      timestamp: new Date(),
    });
  }
});

/**
 * POST /cases/:caseId/tasks
 * Create task for step
 */
router.post('/cases/:caseId/tasks', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { caseId } = req.params;
    const { stepId, assignToUserId, dueDate } = req.body;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    if (!stepId || !assignToUserId || !dueDate) {
      throw new ValidationError('Missing required fields');
    }

    const task = await createTask(caseId, stepId, assignToUserId, userId, new Date(dueDate));

    const response: APIResponse = {
      status: 'success',
      data: task,
      timestamp: new Date(),
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('Task creation failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create task',
      timestamp: new Date(),
    });
  }
});

/**
 * POST /cases/:caseId/tasks/:taskId/complete
 * Complete task
 */
router.post('/cases/:caseId/tasks/:taskId/complete', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { taskId } = req.params;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    const task = await completeTask(taskId, userId);

    const response: APIResponse = {
      status: 'success',
      data: task,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Task completion failed', error);
    res.status(error instanceof ValidationError ? 400 : 500).json({
      status: 'error',
      message: 'Failed to complete task',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /dashboard/summary
 * Permission-filtered category counts excluding W6 for non-members and Liaison
 */
router.get('/dashboard/summary', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.auth) {
      throw new AuthenticationError('Not authenticated');
    }

    const categories = await getVisibleDashboardSummary(
      req.auth.officeId,
      req.auth.userId,
      req.auth.roles
    );

    const response: APIResponse = {
      status: 'success',
      data: { categories },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Dashboard summary fetch failed', error);
    res.status(error instanceof AuthenticationError ? 401 : 500).json({
      status: 'error',
      message: 'Failed to get dashboard summary',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /dashboard/escalations
 * Get escalated cases for manager (T14, T15)
 */
router.get('/dashboard/escalations', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    // First, run escalation job
    const escalatedCount = await escalateOverdueTasks();

    // Get escalated cases
    const escalations = await getEscalatedCases(userId);

    const response: APIResponse = {
      status: 'success',
      data: {
        escalations,
        recentlyEscalated: escalatedCount,
      },
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Escalation fetch failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get escalations',
      timestamp: new Date(),
    });
  }
});

/**
 * POST /escalations/:escalationId/acknowledge
 * Acknowledge escalation
 */
router.post('/escalations/:escalationId/acknowledge', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { escalationId } = req.params;
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    const escalation = await acknowledgeEscalation(escalationId, userId);

    const response: APIResponse = {
      status: 'success',
      data: escalation,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Escalation acknowledgement failed', error);
    res.status(error instanceof ValidationError ? 404 : 500).json({
      status: 'error',
      message: 'Failed to acknowledge escalation',
      timestamp: new Date(),
    });
  }
});

/**
 * GET /notifications
 * Get pending notifications (T16)
 */
router.get('/notifications', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AuthenticationError('Not authenticated');

    const notifications = await getPendingNotifications(userId);

    const response: APIResponse = {
      status: 'success',
      data: notifications,
      timestamp: new Date(),
    };

    res.json(response);
  } catch (error) {
    logger.error('Notifications fetch failed', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get notifications',
      timestamp: new Date(),
    });
  }
});

export default router;
