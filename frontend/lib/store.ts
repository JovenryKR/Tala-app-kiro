'use client';

import { create } from 'zustand';
import {
  CaseItem,
  CategoryCode,
  ConfigRevision,
  DocumentVersion,
  NotificationItem,
  RoleCode,
  SavedView,
  SpAuthorityState,
  ToastMessage,
  TransmittalItem,
  UserPersona,
  UserSession,
  WorkflowStepCode,
} from './types';
import {
  DEMO_PERSONAS,
  INITIAL_CASES,
  INITIAL_CONFIG_REVISIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SAVED_VIEWS,
  INITIAL_TRANSMITTALS,
  WORKFLOW_STEPS,
} from './mockData';
import {
  applyPreferencesToDOM,
  DEFAULT_UI_PREFERENCES,
  loadPreferences,
  savePreferences,
  UIPreferences,
} from './theme';
import { setApiToken } from './api';
import { canTransitionStep } from './permissions';

const SESSION_KEY = 'tugon_active_session_v1';

interface AppState {
  // Hydration flag
  hydrated: boolean;
  // Session & auth
  session: UserSession | null;
  // Preferences
  preferences: UIPreferences;
  // Connectivity
  isOnline: boolean;
  // Authoritative client state (single source of truth across all views)
  cases: CaseItem[];
  transmittals: TransmittalItem[];
  notifications: NotificationItem[];
  savedViews: SavedView[];
  configRevisions: ConfigRevision[];
  favoriteCaseIds: string[];
  recentCaseIds: string[];
  // UI overlays
  commandPaletteOpen: boolean;
  notificationDrawerOpen: boolean;
  preferencesModalOpen: boolean;
  helpModalOpen: boolean;
  activeDrawerCaseId: string | null;
  toasts: ToastMessage[];
  // Actions
  hydrate: () => void;
  setOnline: (online: boolean) => void;
  loginDemoPersona: (personaId: string) => void;
  loginWithLiveSession: (session: UserSession) => void;
  switchActiveRole: (role: RoleCode) => void;
  logout: () => void;
  updatePreferences: (patch: Partial<UIPreferences>) => void;
  toggleFavoriteCase: (caseId: string) => void;
  recordRecentCase: (caseId: string) => void;
  openCaseDrawer: (caseId: string | null) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setNotificationDrawerOpen: (open: boolean) => void;
  setPreferencesModalOpen: (open: boolean) => void;
  setHelpModalOpen: (open: boolean) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  // Authoritative case workflow actions
  acknowledgeCase: (caseId: string) => void;
  transitionCaseStep: (
    caseId: string,
    targetStep: WorkflowStepCode,
    note?: string,
    expectedRevision?: number
  ) => { ok: boolean; error?: string; conflict?: boolean };
  setSpAuthority: (caseId: string, state: SpAuthorityState) => void;
  recordW7Turnover: (caseId: string, note: string) => void;
  recordW7Enactment: (caseId: string, note: string) => void;
  toggleSubtask: (caseId: string, subtaskId: string) => void;
  addComment: (caseId: string, body: string, isInternal?: boolean) => void;
  saveLetterVersion: (
    caseId: string,
    doc: Omit<DocumentVersion, 'id' | 'versionNumber' | 'savedAt' | 'isAuthoritative'>
  ) => void;
  createCase: (payload: {
    categoryCode: CategoryCode;
    letterTypeCode: string;
    letterTypeName: string;
    subject: string;
    description: string;
    originatingOffice: string;
    destinationOffice: string;
    priority: CaseItem['priority'];
    spAuthorityApplies?: SpAuthorityState;
    requiresReply?: boolean;
    memberUserIds?: string[];
  }) => CaseItem;
  recordTransmittalReceipt: (
    transmittalId: string,
    receivedPages: number,
    signature: string,
    notes: string
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  archiveNotification: (id: string) => void;
  saveCustomView: (view: Omit<SavedView, 'id'>) => void;
  deleteSavedView: (id: string) => void;
  publishConfigRevision: (id: string) => void;
  rollbackConfigRevision: (id: string) => void;
  bulkAcknowledge: (caseIds: string[]) => void;
  bulkReassign: (caseIds: string[], targetUser: UserPersona) => void;
}

function nowIso(): string {
  return new Date().toISOString();
}

function nextCaseReference(cases: CaseItem[]): string {
  const nums = cases
    .map((c) => {
      const m = c.reference.match(/LS-\d{4}-(\d+)/);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const max = nums.length > 0 ? Math.max(...nums) : 0;
  return `LS-2026-${String(max + 1).padStart(4, '0')}`;
}

export const useTugonStore = create<AppState>((set, get) => ({
  hydrated: false,
  session: null,
  preferences: DEFAULT_UI_PREFERENCES,
  isOnline: true,
  cases: INITIAL_CASES,
  transmittals: INITIAL_TRANSMITTALS,
  notifications: INITIAL_NOTIFICATIONS,
  savedViews: INITIAL_SAVED_VIEWS,
  configRevisions: INITIAL_CONFIG_REVISIONS,
  favoriteCaseIds: ['case-001', 'case-004'],
  recentCaseIds: ['case-001', 'case-002'],
  commandPaletteOpen: false,
  notificationDrawerOpen: false,
  preferencesModalOpen: false,
  helpModalOpen: false,
  activeDrawerCaseId: null,
  toasts: [],

  hydrate: () => {
    const prefs = loadPreferences();
    applyPreferencesToDOM(prefs);
    let restored: UserSession | null = null;
    if (typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          restored = JSON.parse(raw) as UserSession;
          if (restored.token) setApiToken(restored.token);
        }
      } catch {
        restored = null;
      }
    }
    set({
      hydrated: true,
      preferences: prefs,
      session: restored,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    });
  },

  setOnline: (online) => set({ isOnline: online }),

  loginDemoPersona: (personaId) => {
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId) || DEMO_PERSONAS[0];
    const session: UserSession = {
      user: persona,
      activeRole: persona.roles[0],
      token: null,
      isDemoMode: true,
      authenticatedAt: nowIso(),
    };
    setApiToken(null);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage error
      }
    }
    set({ session, activeDrawerCaseId: null });
  },

  loginWithLiveSession: (session) => {
    setApiToken(session.token);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage error
      }
    }
    set({ session, activeDrawerCaseId: null });
  },

  switchActiveRole: (role) => {
    const current = get().session;
    if (!current || !current.user.roles.includes(role)) return;
    const updated: UserSession = { ...current, activeRole: role };
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
    }
    set({ session: updated, activeDrawerCaseId: null });
    get().pushToast({
      tone: 'info',
      title: 'Workspace context switched',
      description: `Now operating under "${role.replace('_', ' ')}" authority.`,
    });
  },

  logout: () => {
    setApiToken(null);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch {
        // Ignore
      }
    }
    set({
      session: null,
      activeDrawerCaseId: null,
      commandPaletteOpen: false,
      notificationDrawerOpen: false,
    });
  },

  updatePreferences: (patch) => {
    const next: UIPreferences = { ...get().preferences, ...patch };
    savePreferences(next);
    applyPreferencesToDOM(next);
    set({ preferences: next });
  },

  toggleFavoriteCase: (caseId) => {
    const favs = get().favoriteCaseIds;
    set({
      favoriteCaseIds: favs.includes(caseId)
        ? favs.filter((id) => id !== caseId)
        : [caseId, ...favs].slice(0, 8),
    });
  },

  recordRecentCase: (caseId) => {
    const recents = get().recentCaseIds;
    set({
      recentCaseIds: [caseId, ...recents.filter((id) => id !== caseId)].slice(0, 6),
    });
  },

  openCaseDrawer: (caseId) => {
    if (caseId) get().recordRecentCase(caseId);
    set({ activeDrawerCaseId: caseId });
  },

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setNotificationDrawerOpen: (open) => set({ notificationDrawerOpen: open }),
  setPreferencesModalOpen: (open) => set({ preferencesModalOpen: open }),
  setHelpModalOpen: (open) => set({ helpModalOpen: open }),

  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, 4500);
    }
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  acknowledgeCase: (caseId) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              acknowledgedAt: nowIso(),
              revision: c.revision + 1,
              history: [
                ...c.history,
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowIso(),
                  eventType: 'acknowledged',
                  actorName: session.user.fullName,
                  actorRole: session.activeRole,
                  summary: 'Assignment acknowledged',
                },
              ],
            }
          : c
      ),
    }));
    get().pushToast({ tone: 'success', title: 'Assignment acknowledged' });
  },

  transitionCaseStep: (caseId, targetStep, note, expectedRevision) => {
    const session = get().session;
    if (!session) return { ok: false, error: 'Not authenticated' };

    const targetCase = get().cases.find((c) => c.id === caseId);
    if (!targetCase) return { ok: false, error: 'Case not found' };

    // T19 Concurrency Check
    if (expectedRevision !== undefined && expectedRevision !== targetCase.revision) {
      return {
        ok: false,
        conflict: true,
        error: `Stale edit conflict (T19): expected revision ${expectedRevision}, current is ${targetCase.revision}. Reload latest state.`,
      };
    }

    // T13 Role-based transition validation
    const permission = canTransitionStep(session.activeRole, targetStep);
    if (!permission.allowed) {
      return { ok: false, error: permission.reason };
    }

    // Ruling N4 check for W4
    if (
      targetCase.categoryCode === 'W4' &&
      targetCase.currentStepCode === 'STEP_REVIEW' &&
      targetStep === 'STEP_APPROVE' &&
      (targetCase.drafterUserId === session.user.id || session.activeRole !== 'admin_head')
    ) {
      return {
        ok: false,
        error: 'Ruling N4: Only Admin Head may initial W4 correspondence; drafters cannot clear their own work.',
      };
    }

    // Ruling N1 check for W1
    if (
      targetCase.categoryCode === 'W1' &&
      (targetStep === 'STEP_DISPATCH' || targetStep === 'STEP_CLOSE') &&
      targetCase.spAuthorityApplies === 'unknown'
    ) {
      return {
        ok: false,
        error: 'Ruling N1: Confirm SP authority applicability before signing or closing a W1 agreement.',
      };
    }

    // T07 check for required reply/communication
    if (targetStep === 'STEP_CLOSE' && targetCase.requiresReply && !targetCase.replyReceived) {
      return {
        ok: false,
        error: 'Closure blocked: required reply or communication evidence has not been recorded (T07).',
      };
    }

    const stepMeta = WORKFLOW_STEPS.find((s) => s.code === targetStep)!;
    const isClosing = targetStep === 'STEP_CLOSE';
    const isReturning = targetStep === 'STEP_SUBMIT' && targetCase.currentStepCode !== 'STEP_SUBMIT';

    set((state) => ({
      cases: state.cases.map((c) => {
        if (c.id !== caseId) return c;
        const nextDocs = isReturning
          ? c.documents.map((d) =>
              d.isAuthoritative && d.status !== 'released'
                ? { ...d, status: 'superseded' as const, isAuthoritative: false }
                : d
            )
          : targetStep === 'STEP_DISPATCH'
            ? c.documents.map((d) =>
                d.isAuthoritative
                  ? { ...d, status: 'signed' as const, signedByName: session.user.fullName }
                  : d
              )
            : targetStep === 'STEP_APPROVE'
              ? c.documents.map((d) =>
                  d.isAuthoritative
                    ? { ...d, status: 'cleared' as const, clearedByName: session.user.fullName }
                    : d
                )
              : c.documents;

        return {
          ...c,
          currentStepCode: targetStep,
          currentStepLabel: stepMeta.label,
          status: isClosing ? 'closed' : isReturning ? 'open' : c.status,
          timeliness: isClosing ? 'on-time' : c.timeliness,
          revision: c.revision + 1,
          documents: nextDocs,
          requiredAction: isClosing
            ? 'Closed with verified evidence.'
            : isReturning
              ? 'Revised draft required — prior clearance superseded (T05).'
              : `Proceed with ${stepMeta.label}`,
          history: [
            ...c.history,
            {
              id: `h-${Date.now()}`,
              timestamp: nowIso(),
              eventType: isReturning ? 'returned' : isClosing ? 'closed' : 'transitioned',
              actorName: session.user.fullName,
              actorRole: session.activeRole,
              summary: note || `Moved to ${stepMeta.label}`,
            },
          ],
        };
      }),
    }));

    get().pushToast({
      tone: 'success',
      title: isReturning ? 'Returned for revision' : `Moved to ${stepMeta.label}`,
      description: `${targetCase.reference} updated (rev ${targetCase.revision + 1}).`,
    });
    return { ok: true };
  },

  setSpAuthority: (caseId, stateValue) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) => {
        if (c.id !== caseId) return c;
        const blockers =
          stateValue === 'unknown'
            ? ['SP authority applicability is currently Unknown — signing and closure are blocked (Ruling N1).']
            : c.blockers.filter((b) => !b.includes('Ruling N1'));
        return {
          ...c,
          spAuthorityApplies: stateValue,
          blockers,
          revision: c.revision + 1,
          requiredAction:
            stateValue === 'unknown'
              ? 'Set SP authority applicability before Manager signature (Ruling N1)'
              : 'Ready for Manager signature (SP authority recorded)',
          history: [
            ...c.history,
            {
              id: `h-${Date.now()}`,
              timestamp: nowIso(),
              eventType: 'sp_authority_set',
              actorName: session.user.fullName,
              actorRole: session.activeRole,
              summary: `SP authority set to "${stateValue}" (Ruling N1)`,
            },
          ],
        };
      }),
    }));
    get().pushToast({
      tone: 'success',
      title: 'SP authority updated',
      description: `Recorded as "${stateValue.replace('_', ' ')}".`,
    });
  },

  recordW7Turnover: (caseId, note) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              turnoverRecordedAt: nowIso(),
              revision: c.revision + 1,
              history: [
                ...c.history,
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowIso(),
                  eventType: 'turnover',
                  actorName: session.user.fullName,
                  actorRole: session.activeRole,
                  summary: `Focal turnover recorded (distinct from enactment per Ruling 7.1): ${note}`,
                },
              ],
            }
          : c
      ),
    }));
    get().pushToast({
      tone: 'success',
      title: 'Focal turnover recorded',
      description: 'Formal enactment remains a separate step (Ruling 7.1).',
    });
  },

  recordW7Enactment: (caseId, note) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              enactmentRecordedAt: nowIso(),
              revision: c.revision + 1,
              history: [
                ...c.history,
                {
                  id: `h-${Date.now()}`,
                  timestamp: nowIso(),
                  eventType: 'enactment',
                  actorName: session.user.fullName,
                  actorRole: session.activeRole,
                  summary: `Formal enactment/adoption recorded: ${note}`,
                },
              ],
            }
          : c
      ),
    }));
    get().pushToast({ tone: 'success', title: 'Enactment recorded' });
  },

  toggleSubtask: (caseId, subtaskId) => {
    set((state) => ({
      cases: state.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              subtasks: c.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s
              ),
            }
          : c
      ),
    }));
  },

  addComment: (caseId, body, isInternal = true) => {
    const session = get().session;
    if (!session || !body.trim()) return;
    set((state) => ({
      cases: state.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              comments: [
                ...c.comments,
                {
                  id: `cmt-${Date.now()}`,
                  authorName: session.user.fullName,
                  authorRole: session.activeRole,
                  body: body.trim(),
                  createdAt: nowIso(),
                  isInternal,
                },
              ],
            }
          : c
      ),
    }));
  },

  saveLetterVersion: (caseId, doc) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) => {
        if (c.id !== caseId) return c;
        const maxVer = c.documents.reduce((m, d) => Math.max(m, d.versionNumber), 0);
        const nextVer = maxVer + 1;
        const supersededDocs = c.documents.map((d) => ({
          ...d,
          isAuthoritative: false,
          status:
            d.status === 'cleared' || d.status === 'awaiting_clearance' || d.status === 'draft'
              ? ('superseded' as const)
              : d.status,
        }));
        const created: DocumentVersion = {
          ...doc,
          id: `doc-${Date.now()}`,
          versionNumber: nextVer,
          savedAt: nowIso(),
          isAuthoritative: true,
        };
        return {
          ...c,
          revision: c.revision + 1,
          documents: [...supersededDocs, created],
          history: [
            ...c.history,
            {
              id: `h-${Date.now()}`,
              timestamp: nowIso(),
              eventType: 'document_saved',
              actorName: session.user.fullName,
              actorRole: session.activeRole,
              summary: `Saved ${doc.title} v${nextVer}; prior draft/clearance superseded (T05)`,
            },
          ],
        };
      }),
    }));
    get().pushToast({
      tone: 'success',
      title: 'New document version saved',
      description: 'Fresh review clearance is required for this version (T05).',
    });
  },

  createCase: (payload) => {
    const session = get().session;
    const reference = nextCaseReference(get().cases);
    const due = new Date();
    due.setDate(due.getDate() + (payload.categoryCode === 'W6' ? 15 : payload.categoryCode === 'W1' ? 10 : 5));
    const creatorName = session?.user.fullName || 'System';
    const creatorId = session?.user.id || 'system';
    const creatorRole = session?.activeRole || 'records';

    const newCase: CaseItem = {
      id: `case-${Date.now()}`,
      reference,
      officeId: session?.user.officeId || 'office-hdmp-legal',
      categoryCode: payload.categoryCode,
      letterTypeCode: payload.letterTypeCode,
      letterTypeName: payload.letterTypeName,
      subject: payload.subject,
      description: payload.description,
      originatingOffice: payload.originatingOffice,
      destinationOffice: payload.destinationOffice,
      status: 'open',
      priority: payload.priority,
      timeliness: 'on-time',
      currentStepCode: 'STEP_SUBMIT',
      currentStepLabel: 'Submission & Intake',
      revision: 1,
      ownerUserId: creatorId,
      ownerName: creatorName,
      assigneeUserId: creatorId,
      assigneeName: creatorName,
      custodianName: `${creatorName} (Intake)`,
      drafterUserId: creatorId,
      createdAt: nowIso(),
      dueDateOriginal: due.toISOString(),
      dueDateTarget: due.toISOString(),
      acknowledgedAt: nowIso(),
      spAuthorityApplies: payload.categoryCode === 'W1' ? payload.spAuthorityApplies || 'unknown' : undefined,
      requiresReply: payload.requiresReply,
      replyReceived: false,
      intakeVerified: creatorRole === 'records',
      memberUserIds:
        payload.categoryCode === 'W6'
          ? Array.from(new Set([creatorId, ...(payload.memberUserIds || [])]))
          : [],
      requiredAction:
        payload.categoryCode === 'W1' && (payload.spAuthorityApplies || 'unknown') === 'unknown'
          ? 'Confirm SP authority applicability before signing (Ruling N1)'
          : 'Complete initial evaluation and draft',
      blockers:
        payload.categoryCode === 'W1' && (payload.spAuthorityApplies || 'unknown') === 'unknown'
          ? ['SP authority applicability is Unknown (Ruling N1).']
          : [],
      linkedCaseIds: [],
      subtasks: [],
      documents: [],
      comments: [],
      requesterUserId: creatorRole === 'requester' ? creatorId : undefined,
      requesterVisibleStatus: 'Received — queued for screening',
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp: nowIso(),
          eventType: 'submitted',
          actorName: creatorName,
          actorRole: creatorRole,
          summary: `Registered with authoritative control number ${reference}`,
        },
      ],
    };

    set((state) => ({ cases: [newCase, ...state.cases] }));
    get().pushToast({
      tone: 'success',
      title: `Created ${reference}`,
      description: 'Transaction registered and added to operational queues.',
    });
    return newCase;
  },

  recordTransmittalReceipt: (transmittalId, receivedPages, signature, notes) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      transmittals: state.transmittals.map((tr) => {
        if (tr.id !== transmittalId) return tr;
        const isPartial = receivedPages < tr.expectedPages;
        return {
          ...tr,
          status: isPartial ? 'partial' : 'received',
          receivedPages,
          receivedAt: nowIso(),
          receivedByName: session.user.fullName,
          receiptSignature: signature,
          receiptNotes: notes,
          custodyTrail: [
            ...tr.custodyTrail,
            {
              sequence: tr.custodyTrail.length + 1,
              timestamp: nowIso(),
              fromOffice: `Carrier: ${tr.carrierName}`,
              toOffice: tr.destinationOffice,
              actorName: session.user.fullName,
              note: isPartial
                ? `Partial receipt logged (${receivedPages}/${tr.expectedPages} pages) — deficiency flagged (T12)`
                : `Full receipt verified (${receivedPages}/${tr.expectedPages} pages)`,
            },
          ],
        };
      }),
    }));
    get().pushToast({
      tone: 'success',
      title: 'Receipt recorded',
      description: 'Custody trail updated with verification details.',
    });
  },

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  archiveNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id && !n.isMandatory ? { ...n, archived: true, read: true } : n
      ),
    })),

  saveCustomView: (view) => {
    const created: SavedView = { ...view, id: `view-${Date.now()}` };
    set((state) => ({ savedViews: [...state.savedViews, created] }));
    get().pushToast({ tone: 'success', title: `Saved view "${view.name}"` });
  },

  deleteSavedView: (id) =>
    set((state) => ({ savedViews: state.savedViews.filter((v) => v.id !== id) })),

  publishConfigRevision: (id) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      configRevisions: state.configRevisions.map((r) => {
        if (r.id === id) {
          return { ...r, status: 'active' as const, publishedBy: `${session.user.fullName} (${session.activeRole})` };
        }
        if (r.status === 'active') return { ...r, status: 'superseded' as const };
        return r;
      }),
    }));
    get().pushToast({
      tone: 'success',
      title: 'Configuration published',
      description: 'In-flight cases remain pinned to their creation route version (T19).',
    });
  },

  rollbackConfigRevision: (id) => {
    set((state) => ({
      configRevisions: state.configRevisions.map((r) => {
        if (r.id === id) return { ...r, status: 'active' as const };
        if (r.status === 'active') return { ...r, status: 'superseded' as const };
        return r;
      }),
    }));
    get().pushToast({
      tone: 'warning',
      title: 'Configuration rolled back',
      description: 'Active definition restored for future cases.',
    });
  },

  bulkAcknowledge: (caseIds) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) =>
        caseIds.includes(c.id) && !c.acknowledgedAt
          ? {
              ...c,
              acknowledgedAt: nowIso(),
              revision: c.revision + 1,
              history: [
                ...c.history,
                {
                  id: `h-${Date.now()}-${c.id}`,
                  timestamp: nowIso(),
                  eventType: 'acknowledged',
                  actorName: session.user.fullName,
                  actorRole: session.activeRole,
                  summary: 'Bulk acknowledgment recorded',
                },
              ],
            }
          : c
      ),
    }));
    get().pushToast({ tone: 'success', title: `Acknowledged ${caseIds.length} record(s)` });
  },

  bulkReassign: (caseIds, targetUser) => {
    const session = get().session;
    if (!session) return;
    set((state) => ({
      cases: state.cases.map((c) =>
        caseIds.includes(c.id)
          ? {
              ...c,
              assigneeUserId: targetUser.id,
              assigneeName: targetUser.fullName,
              revision: c.revision + 1,
              history: [
                ...c.history,
                {
                  id: `h-${Date.now()}-${c.id}`,
                  timestamp: nowIso(),
                  eventType: 'reassigned',
                  actorName: session.user.fullName,
                  actorRole: session.activeRole,
                  summary: `Reassigned to ${targetUser.fullName}`,
                },
              ],
            }
          : c
      ),
    }));
    get().pushToast({
      tone: 'success',
      title: `Reassigned ${caseIds.length} record(s)`,
      description: `Assigned to ${targetUser.fullName}.`,
    });
  },
}));
