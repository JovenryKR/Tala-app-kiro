/**
 * TUGON TypeScript type definitions
 * Shared across modules
 */

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  officeId: string;
  passwordHash?: string;
  deactivatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoleGrant {
  id: string;
  userId: string;
  roleId: string;
  roleCode: string;
  roleName: string;
  officeId: string;
  grantedAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
}

export interface AuthContext {
  userId: string;
  username: string;
  officeId: string;
  roles: string[]; // role codes: 'manager', 'legal_researcher', etc.
  isExpired: boolean;
}

export interface JWTPayload {
  userId: string;
  username: string;
  officeId: string;
  roles: string[];
  iat: number;
  exp: number;
}

export interface CaseRecord {
  id: string;
  reference: string;
  officeId: string;
  letterTypeCode: string;
  categoryCode: string;
  ownerUserId: string;
  status: 'open' | 'escalated' | 'closed' | 'archived';
  workflowVersionId: string | null;
  createdAt: Date;
  submittedAt: Date | null;
  registeredAt: Date | null;
  assignedAt: Date | null;
  dueDateTarget: Date | null;
  dueDateOriginal: Date | null;
  closedAt: Date | null;
  metadata: Record<string, unknown>;
  currentStepId: string | null;
  overdueNotifiedAt: Date | null;
}

export interface CaseHistoryEvent {
  id: string;
  caseId: string;
  eventType: string;
  actorUserId: string;
  actorRoleId: string;
  eventData: Record<string, unknown>;
  timestamp: Date;
  requestId: string | null;
  correlationId: string | null;
}

export interface Task {
  id: string;
  caseId: string;
  taskId: string;
  stepId: string;
  status: 'open' | 'in_progress' | 'returned' | 'completed' | 'cancelled';
  assignedToUserId: string | null;
  assignedAt: Date | null;
  assignedByUserId: string | null;
  dueAt: Date | null;
  completedAt: Date | null;
  documentVersionIds: string[];
  instructions: string | null;
  createdAt: Date;
}

export interface CaseMembership {
  id: string;
  caseId: string;
  userId: string;
  roleInCase: string | null;
  addedAt: Date;
  addedByUserId: string | null;
  removedAt: Date | null;
}

export interface ReferenceGenerationInput {
  officeId: string;
  series: string; // 'LS' for cases, 'TR' for transmittals
  year: number;
}

export interface ReferenceGenerationOutput {
  reference: string; // LS-2026-0001, TR-2026-00001
  number: number;
}

export interface APIResponse<T = unknown> {
  status: 'success' | 'error';
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  timestamp: Date;
}

export interface APIError {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, unknown>;
}

export class ApplicationError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApplicationError';
  }
}

export class AuthenticationError extends ApplicationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('UNAUTHENTICATED', message, 401, details);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends ApplicationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('FORBIDDEN', message, 403, details);
    this.name = 'AuthorizationError';
  }
}

export class ValidationError extends ApplicationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, 422, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('NOT_FOUND', message, 404, details);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends ApplicationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('CONFLICT', message, 409, details);
    this.name = 'ConflictError';
  }
}

export interface Letter {
  id: string;
  reference: string;
  caseId: string;
  letterTemplateId: string;
  composedByUserId: string;
  status: 'draft' | 'finalized' | 'sent' | 'archived';
  customMessage?: string;
  pageCount: number;
  fileSizeBytes: number;
  pdfStoragePath: string;
  qrCodeData: string;
  createdAt: Date;
  finalizedAt?: Date;
  sentAt?: Date;
  updatedAt: Date;
}

export interface LetterRecipient {
  id: string;
  letterId: string;
  recipientOfficeId: string;
  recipientRole?: string;
  status: 'pending' | 'sent' | 'received' | 'archived';
  sentAt?: Date;
  receivedAt?: Date;
  receiptSignature?: string;
  receivedByUserId?: string;
  createdAt: Date;
}

export interface LetterTemplate {
  id: string;
  code: string;
  name: string;
  categoryCode: string;
  bodyTemplate: string;
  createdAt: Date;
}
