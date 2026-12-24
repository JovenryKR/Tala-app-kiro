export type RoleCode =
  | 'manager'
  | 'admin_head'
  | 'legal_counsel'
  | 'legal_researcher'
  | 'records'
  | 'liaison'
  | 'tech_admin'
  | 'requester';

export type CategoryCode = 'W1' | 'W2' | 'W3' | 'W4' | 'W5' | 'W6' | 'W7';

export type CaseStatus = 'open' | 'escalated' | 'closed' | 'archived';
export type Timeliness = 'on-time' | 'due-soon' | 'overdue';
export type Priority = 'urgent' | 'high' | 'normal' | 'low';
export type WorkflowStepCode =
  | 'STEP_SUBMIT'
  | 'STEP_REVIEW'
  | 'STEP_APPROVE'
  | 'STEP_DISPATCH'
  | 'STEP_CLOSE';

export type SpAuthorityState = 'confirmed' | 'not_applicable' | 'unknown';
export type ViewMode = 'table' | 'board' | 'calendar' | 'workload';

export interface RoleDefinition {
  code: RoleCode;
  label: string;
  shortLabel: string;
  workspaceTitle: string;
  workspaceDescription: string;
  defaultRoute: string;
}

export interface UserPersona {
  id: string;
  username: string;
  email: string;
  fullName: string;
  title: string;
  officeId: string;
  officeName: string;
  roles: RoleCode[];
  delegatedFrom?: {
    userName: string;
    role: RoleCode;
    expiresAt: string;
    reason: string;
  };
  isProvisional?: boolean;
}

export interface UserSession {
  user: UserPersona;
  activeRole: RoleCode;
  token: string | null;
  isDemoMode: boolean;
  authenticatedAt: string;
}

export interface CategoryMeta {
  code: CategoryCode;
  number: number;
  name: string;
  shortName: string;
  description: string;
  isRestricted?: boolean;
  defaultTargetDays: number;
}

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
  assigneeName: string;
  dueDate: string;
  isPersonalFocus?: boolean;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  title: string;
  letterType: string;
  status: 'draft' | 'awaiting_clearance' | 'cleared' | 'signed' | 'released' | 'superseded';
  authorId: string;
  authorName: string;
  clearedByName?: string;
  signedByName?: string;
  paperSize: 'A4' | 'Long';
  body: string;
  savedAt: string;
  isAuthoritative: boolean;
  changeNote?: string;
}

export interface CaseComment {
  id: string;
  authorName: string;
  authorRole: RoleCode;
  body: string;
  createdAt: string;
  isInternal: boolean;
}

export interface CaseHistoryEntry {
  id: string;
  timestamp: string;
  eventType: string;
  actorName: string;
  actorRole: RoleCode;
  summary: string;
  requestId?: string;
}

export interface CaseItem {
  id: string;
  reference: string;
  officeId: string;
  categoryCode: CategoryCode;
  letterTypeCode: string;
  letterTypeName: string;
  subject: string;
  description: string;
  originatingOffice: string;
  destinationOffice: string;
  status: CaseStatus;
  priority: Priority;
  timeliness: Timeliness;
  currentStepCode: WorkflowStepCode;
  currentStepLabel: string;
  revision: number;
  // Distinct institutional responsibilities (Section 11)
  ownerUserId: string;
  ownerName: string;
  assigneeUserId: string;
  assigneeName: string;
  custodianName: string;
  drafterUserId?: string;
  // Dates
  createdAt: string;
  dueDateOriginal: string;
  dueDateTarget: string;
  acknowledgedAt: string | null;
  requiresReply?: boolean;
  replyReceived?: boolean;
  // Institutional rulings & evidence
  spAuthorityApplies?: SpAuthorityState; // W1 Ruling N1
  turnoverRecordedAt?: string | null; // W7 Ruling 7.1
  enactmentRecordedAt?: string | null; // W7 Ruling 7.1
  followThroughRequested?: boolean;
  intakeVerified?: boolean;
  isDuplicateSuspect?: boolean;
  memberUserIds: string[]; // W6 membership check (T09)
  requiredAction: string;
  blockers: string[];
  linkedCaseIds: string[];
  subtasks: SubtaskItem[];
  documents: DocumentVersion[];
  comments: CaseComment[];
  history: CaseHistoryEntry[];
  requesterVisibleStatus?: string;
  requesterUserId?: string;
}

export interface TransmittalItem {
  id: string;
  reference: string; // TR-YYYY-NNNNN
  caseId: string;
  caseReference: string;
  caseSubject: string;
  categoryCode: CategoryCode;
  isSealedW6: boolean;
  fromOffice: string;
  destinationOffice: string;
  carrierUserId: string;
  carrierName: string;
  status: 'draft' | 'in_transit' | 'received' | 'partial';
  expectedPages: number;
  receivedPages: number | null;
  createdAt: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
  receivedByName: string | null;
  receiptSignature: string | null;
  receiptNotes: string | null;
  qrPayload: string;
  custodyTrail: Array<{
    sequence: number;
    timestamp: string;
    fromOffice: string;
    toOffice: string;
    actorName: string;
    note: string;
  }>;
}

export type MaskedTransmittal = Omit<
  TransmittalItem,
  'caseId' | 'caseReference' | 'caseSubject'
> & {
  caseId: string | null;
  caseReference: string | null;
  caseSubject: string | null;
  isMaskedForPrivacy: boolean;
};

export type NotificationType =
  | 'assignment'
  | 'acknowledgment'
  | 'review'
  | 'approval'
  | 'deadline'
  | 'escalation'
  | 'mention'
  | 'system';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  caseId?: string;
  caseReference?: string;
  categoryCode?: CategoryCode;
  createdAt: string;
  read: boolean;
  archived: boolean;
  isMandatory: boolean; // Escalations/mandatory notices cannot be muted
  actionLabel?: string;
  actionRoute?: string;
}

export interface SavedView {
  id: string;
  name: string;
  scope: 'personal' | 'institutional';
  filters: {
    category?: CategoryCode | 'ALL';
    status?: CaseStatus | 'ALL';
    timeliness?: Timeliness | 'ALL';
    assignee?: string;
    search?: string;
  };
  viewMode: ViewMode;
  visibleColumns: string[];
}

export interface ConfigRevision {
  id: string;
  version: string;
  title: string;
  status: 'active' | 'draft' | 'superseded';
  effectiveDate: string;
  publishedBy: string;
  summary: string;
  impactNotes: string[];
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

export interface LetterTemplateMeta {
  code: string;
  name: string;
  categoryCode: CategoryCode;
  paperDefault: 'A4' | 'Long';
  bodyTemplate: string;
}
