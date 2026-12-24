import {
  CaseItem,
  CategoryCode,
  MaskedTransmittal,
  NotificationItem,
  RoleCode,
  RoleDefinition,
  TransmittalItem,
  UserPersona,
  WorkflowStepCode,
} from './types';

export const ROLE_DEFINITIONS: Record<RoleCode, RoleDefinition> = {
  manager: {
    code: 'manager',
    label: 'Manager',
    shortLabel: 'Manager',
    workspaceTitle: 'Executive Oversight',
    workspaceDescription: 'Institutional performance, pending signatures, bottlenecks, and escalations.',
    defaultRoute: '/dashboard',
  },
  admin_head: {
    code: 'admin_head',
    label: 'Admin Head',
    shortLabel: 'Admin Head',
    workspaceTitle: 'Operational Supervision',
    workspaceDescription: 'Unassigned intake, W4 initialing queue, team workload balancing, and coordination.',
    defaultRoute: '/dashboard',
  },
  legal_counsel: {
    code: 'legal_counsel',
    label: 'Legal Counsel',
    shortLabel: 'Counsel',
    workspaceTitle: 'Legal Review & Counsel',
    workspaceDescription: 'Legal soundness review, SP authority checks, and authorized W6 investigations.',
    defaultRoute: '/dashboard',
  },
  legal_researcher: {
    code: 'legal_researcher',
    label: 'Legal Researcher',
    shortLabel: 'Researcher',
    workspaceTitle: 'Legal Operations',
    workspaceDescription: 'Assigned matters, correspondence drafting, revision tracking, and deadlines.',
    defaultRoute: '/dashboard',
  },
  records: {
    code: 'records',
    label: 'Records Officer',
    shortLabel: 'Records',
    workspaceTitle: 'Records & Registry',
    workspaceDescription: 'Intake verification, duplicate detection, control numbering, reconciliation, and release.',
    defaultRoute: '/dashboard',
  },
  liaison: {
    code: 'liaison',
    label: 'Liaison Officer',
    shortLabel: 'Liaison',
    workspaceTitle: 'Dispatch & Custody',
    workspaceDescription: 'Physical routing, QR transmittals, handover logs, and receiving acknowledgments.',
    defaultRoute: '/dashboard',
  },
  tech_admin: {
    code: 'tech_admin',
    label: 'Technical Administrator',
    shortLabel: 'Tech Admin',
    workspaceTitle: 'System Administration',
    workspaceDescription: 'Personnel, roles, versioned workflows, templates, audit monitoring, and exports.',
    defaultRoute: '/admin',
  },
  requester: {
    code: 'requester',
    label: 'Authorized Requester',
    shortLabel: 'Requester',
    workspaceTitle: 'Service Portal',
    workspaceDescription: 'Submit requests, attach records, and track permitted status updates.',
    defaultRoute: '/portal',
  },
};

export interface NavItemSpec {
  id: string;
  label: string;
  href: string;
  section: 'Personal' | 'Operations' | 'Management' | 'Administration';
  iconName:
    | 'home'
    | 'checkSquare'
    | 'inbox'
    | 'calendar'
    | 'layers'
    | 'folder'
    | 'shield'
    | 'truck'
    | 'plus'
    | 'barChart'
    | 'users'
    | 'settings'
    | 'activity';
  allowedRoles: RoleCode[];
}

export const NAV_ITEMS: NavItemSpec[] = [
  {
    id: 'home',
    label: 'Workspace Home',
    href: '/dashboard',
    section: 'Personal',
    iconName: 'home',
    allowedRoles: [
      'manager',
      'admin_head',
      'legal_counsel',
      'legal_researcher',
      'records',
      'liaison',
      'requester',
    ],
  },
  {
    id: 'my-work',
    label: 'My Work',
    href: '/my-work',
    section: 'Personal',
    iconName: 'checkSquare',
    allowedRoles: [
      'manager',
      'admin_head',
      'legal_counsel',
      'legal_researcher',
      'records',
      'liaison',
    ],
  },
  {
    id: 'portal',
    label: 'Request Portal',
    href: '/portal',
    section: 'Personal',
    iconName: 'inbox',
    allowedRoles: ['requester'],
  },
  {
    id: 'intake',
    label: 'Intake & Receiving',
    href: '/intake',
    section: 'Operations',
    iconName: 'plus',
    allowedRoles: ['records', 'legal_researcher', 'liaison', 'admin_head'],
  },
  {
    id: 'cases',
    label: 'Cases & Queues',
    href: '/cases',
    section: 'Operations',
    iconName: 'folder',
    allowedRoles: [
      'manager',
      'admin_head',
      'legal_counsel',
      'legal_researcher',
      'records',
      'liaison',
    ],
  },
  {
    id: 'approvals',
    label: 'Reviews & Approvals',
    href: '/approvals',
    section: 'Operations',
    iconName: 'shield',
    allowedRoles: ['manager', 'admin_head', 'legal_counsel'],
  },
  {
    id: 'custody',
    label: 'Routing & Custody',
    href: '/custody',
    section: 'Operations',
    iconName: 'truck',
    allowedRoles: ['liaison', 'records', 'admin_head', 'manager'],
  },
  {
    id: 'analytics',
    label: 'Reports & Analytics',
    href: '/analytics',
    section: 'Management',
    iconName: 'barChart',
    allowedRoles: ['manager', 'admin_head', 'records'],
  },
  {
    id: 'admin',
    label: 'System Administration',
    href: '/admin',
    section: 'Administration',
    iconName: 'settings',
    allowedRoles: ['tech_admin', 'records'],
  },
];

export function getNavigationForRole(role: RoleCode): NavItemSpec[] {
  return NAV_ITEMS.filter((item) => item.allowedRoles.includes(role));
}

export function canAccessRoute(role: RoleCode, pathname: string): boolean {
  if (pathname === '/dashboard' || pathname === '/login' || pathname === '/') return true;
  if (pathname.startsWith('/cases/')) {
    return ['manager', 'admin_head', 'legal_counsel', 'legal_researcher', 'records', 'liaison', 'requester'].includes(role);
  }
  const match = NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  if (!match) return true;
  return match.allowedRoles.includes(role);
}

/**
 * Core Case Visibility Policy (PERMISSIONS.md + DECISIONS.md)
 * - Tech Admin: strictly zero confidential case content
 * - Liaison: NEVER sees W6 case records, references, or counts (Ruling 3.1)
 * - Requester: ONLY sees own submitted cases
 * - All others: W6 visible ONLY when user is an active case member (T09)
 */
export function canViewCase(
  user: UserPersona,
  activeRole: RoleCode,
  caseItem: CaseItem
): boolean {
  if (caseItem.officeId !== user.officeId) return false;
  if (activeRole === 'tech_admin') return false;

  if (activeRole === 'requester') {
    return caseItem.categoryCode !== 'W6' && caseItem.requesterUserId === user.id;
  }

  if (caseItem.categoryCode === 'W6') {
    if (activeRole === 'liaison') return false;
    return caseItem.memberUserIds.includes(user.id);
  }

  return true;
}

export function getVisibleCases(
  user: UserPersona,
  activeRole: RoleCode,
  cases: CaseItem[]
): CaseItem[] {
  return cases.filter((c) => canViewCase(user, activeRole, c));
}

/**
 * Filter notifications so restricted W6 matters never leak to non-members or Liaison
 */
export function getVisibleNotifications(
  user: UserPersona,
  activeRole: RoleCode,
  notifications: NotificationItem[],
  allCases: CaseItem[]
): NotificationItem[] {
  if (activeRole === 'tech_admin') {
    return notifications.filter((n) => n.type === 'system');
  }
  return notifications.filter((n) => {
    if (!n.caseId) return true;
    const target = allCases.find((c) => c.id === n.caseId);
    if (!target) return false;
    if (activeRole === 'liaison' && target.categoryCode === 'W6') return false;
    return canViewCase(user, activeRole, target);
  });
}

/**
 * Enforce Liaison W6 Sealed Envelope Rule (Ruling 3.1)
 * Liaison sees ONLY transmittal reference (TR-YYYY-NNNNN), destination office, and delivery status.
 */
export function getVisibleTransmittals(
  user: UserPersona,
  activeRole: RoleCode,
  transmittals: TransmittalItem[],
  allCases: CaseItem[]
): MaskedTransmittal[] {
  if (activeRole === 'tech_admin' || activeRole === 'requester') {
    return [];
  }

  return transmittals
    .map((tr): MaskedTransmittal | null => {
      if (!tr.isSealedW6) {
        return { ...tr, isMaskedForPrivacy: false };
      }

      const linkedCase = allCases.find((c) => c.id === tr.caseId);
      const isMember = linkedCase ? linkedCase.memberUserIds.includes(user.id) : false;

      if (activeRole === 'liaison' && tr.carrierUserId === user.id) {
        return {
          ...tr,
          caseId: null,
          caseReference: null,
          caseSubject: null,
          custodyTrail: tr.custodyTrail.map((entry) => ({
            ...entry,
            note: 'Sealed envelope transit event (contents restricted)',
          })),
          isMaskedForPrivacy: true,
        };
      }

      if (isMember && activeRole !== 'liaison') {
        return { ...tr, isMaskedForPrivacy: false };
      }

      return null;
    })
    .filter((item): item is MaskedTransmittal => item !== null);
}

export interface PermittedAction {
  id: string;
  label: string;
  description: string;
  tone: 'primary' | 'secondary' | 'danger';
  disabled: boolean;
  blockedReason?: string;
  targetStep?: WorkflowStepCode;
}

/**
 * Action Authorization Engine
 * Enforces:
 * - Ruling N4: W4 drafter CANNOT initial/clear their own draft (Admin Head initials)
 * - Ruling N1: W1 unknown SP authority blocks signing and closure
 * - Ruling 7.1: W7 turnover does not automatically mark enactment
 * - T13: Role-gated step transitions
 */
export function getPermittedActions(
  user: UserPersona,
  activeRole: RoleCode,
  caseItem: CaseItem
): PermittedAction[] {
  if (activeRole === 'tech_admin' || activeRole === 'requester') return [];
  if (caseItem.status === 'closed' || caseItem.status === 'archived') return [];

  const actions: PermittedAction[] = [];
  const isDrafter = caseItem.drafterUserId === user.id;

  // Acknowledge assignment
  if (!caseItem.acknowledgedAt && caseItem.assigneeUserId === user.id) {
    actions.push({
      id: 'acknowledge',
      label: 'Acknowledge assignment',
      description: 'Confirm receipt of this assigned matter and start tracking.',
      tone: 'primary',
      disabled: false,
    });
  }

  // W4 Initialing (Ruling N4: Admin Head initials; drafter blocked)
  if (
    caseItem.categoryCode === 'W4' &&
    caseItem.currentStepCode === 'STEP_REVIEW' &&
    (activeRole === 'admin_head' || activeRole === 'legal_researcher')
  ) {
    const blockedBySelf = isDrafter || activeRole !== 'admin_head';
    actions.push({
      id: 'initial_w4',
      label: 'Initial correspondence',
      description: 'Clear draft quality and advance to Manager signature (Ruling N4).',
      tone: 'primary',
      disabled: blockedBySelf,
      blockedReason: blockedBySelf
        ? 'Ruling N4: Admin Head must initial W4 letters. Drafters cannot clear their own work.'
        : undefined,
      targetStep: 'STEP_APPROVE',
    });
  }

  // Legal Counsel clearance
  if (
    activeRole === 'legal_counsel' &&
    caseItem.currentStepCode === 'STEP_REVIEW' &&
    caseItem.categoryCode !== 'W4'
  ) {
    actions.push({
      id: 'clear_legal',
      label: 'Clear legal review',
      description: 'Record legal review clearance and forward for approval.',
      tone: 'primary',
      disabled: false,
      targetStep: 'STEP_APPROVE',
    });
  }

  // Manager Sign / Approve (Ruling N1 check for W1)
  if (activeRole === 'manager' && caseItem.currentStepCode === 'STEP_APPROVE') {
    const w1Blocked =
      caseItem.categoryCode === 'W1' && caseItem.spAuthorityApplies === 'unknown';
    actions.push({
      id: 'sign_approve',
      label: 'Approve & sign',
      description: 'Record formal signature/approval and release for dispatch.',
      tone: 'primary',
      disabled: w1Blocked,
      blockedReason: w1Blocked
        ? 'Ruling N1: Confirm whether SP authority applies before signing this W1 instrument.'
        : undefined,
      targetStep: 'STEP_DISPATCH',
    });
  }

  // Return for revision
  if (
    ['manager', 'admin_head', 'legal_counsel'].includes(activeRole) &&
    ['STEP_REVIEW', 'STEP_APPROVE'].includes(caseItem.currentStepCode)
  ) {
    actions.push({
      id: 'return_revision',
      label: 'Return for revision',
      description: 'Send back to drafter with comments; supersedes prior clearance (T05).',
      tone: 'danger',
      disabled: false,
      targetStep: 'STEP_SUBMIT',
    });
  }

  // Researcher submit draft for review
  if (
    activeRole === 'legal_researcher' &&
    caseItem.currentStepCode === 'STEP_SUBMIT'
  ) {
    actions.push({
      id: 'submit_review',
      label: 'Submit for review',
      description: 'Route completed draft to supervisor/counsel for review.',
      tone: 'primary',
      disabled: false,
      targetStep: 'STEP_REVIEW',
    });
  }

  // W7 Turnover (Ruling 7.1)
  if (
    caseItem.categoryCode === 'W7' &&
    !caseItem.turnoverRecordedAt &&
    ['records', 'liaison', 'manager', 'admin_head'].includes(activeRole)
  ) {
    actions.push({
      id: 'record_turnover',
      label: 'Record focal turnover',
      description: 'Log focal receipt (distinct from formal enactment per Ruling 7.1).',
      tone: 'secondary',
      disabled: false,
    });
  }

  // Case Closure check
  if (
    ['manager', 'records'].includes(activeRole) &&
    caseItem.currentStepCode === 'STEP_DISPATCH'
  ) {
    const w1Blocked =
      caseItem.categoryCode === 'W1' && caseItem.spAuthorityApplies === 'unknown';
    const replyBlocked = Boolean(caseItem.requiresReply && !caseItem.replyReceived);
    const isBlocked = w1Blocked || replyBlocked;
    actions.push({
      id: 'close_case',
      label: 'Close case',
      description: 'Verify mandatory closure evidence and finalize case record.',
      tone: 'primary',
      disabled: isBlocked,
      blockedReason: w1Blocked
        ? 'Ruling N1: SP authority applicability must be set before closure.'
        : replyBlocked
          ? 'Closure blocked: required reply has not been recorded yet.'
          : undefined,
      targetStep: 'STEP_CLOSE',
    });
  }

  return actions;
}

export function canTransitionStep(
  activeRole: RoleCode,
  targetStep: WorkflowStepCode
): { allowed: boolean; reason?: string } {
  const stepRoles: Record<WorkflowStepCode, RoleCode[]> = {
    STEP_SUBMIT: ['records', 'legal_researcher', 'admin_head', 'manager', 'legal_counsel'],
    STEP_REVIEW: ['legal_researcher', 'admin_head', 'legal_counsel', 'manager'],
    STEP_APPROVE: ['admin_head', 'legal_counsel', 'manager'],
    STEP_DISPATCH: ['manager', 'admin_head', 'liaison', 'records'],
    STEP_CLOSE: ['manager', 'records'],
  };
  const allowedRoles = stepRoles[targetStep] || [];
  if (allowedRoles.includes(activeRole)) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `Role "${ROLE_DEFINITIONS[activeRole].label}" is not authorized to move cases to ${targetStep} (T13).`,
  };
}

export function getCategoryCounts(
  user: UserPersona,
  activeRole: RoleCode,
  cases: CaseItem[]
): Record<CategoryCode, { open: number; overdue: number; total: number }> {
  const visible = getVisibleCases(user, activeRole, cases);
  const base: Record<CategoryCode, { open: number; overdue: number; total: number }> = {
    W1: { open: 0, overdue: 0, total: 0 },
    W2: { open: 0, overdue: 0, total: 0 },
    W3: { open: 0, overdue: 0, total: 0 },
    W4: { open: 0, overdue: 0, total: 0 },
    W5: { open: 0, overdue: 0, total: 0 },
    W6: { open: 0, overdue: 0, total: 0 },
    W7: { open: 0, overdue: 0, total: 0 },
  };
  for (const c of visible) {
    base[c.categoryCode].total += 1;
    if (c.status === 'open' || c.status === 'escalated') {
      base[c.categoryCode].open += 1;
      if (c.timeliness === 'overdue') {
        base[c.categoryCode].overdue += 1;
      }
    }
  }
  return base;
}
