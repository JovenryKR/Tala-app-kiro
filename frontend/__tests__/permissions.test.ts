import {
  canViewCase,
  getCategoryCounts,
  getNavigationForRole,
  getPermittedActions,
  getVisibleCases,
  getVisibleNotifications,
  getVisibleTransmittals,
} from '../lib/permissions';
import {
  DEMO_PERSONAS,
  INITIAL_CASES,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSMITTALS,
} from '../lib/mockData';
import { buildAuthorizedCsv, buildAuthorizedJson } from '../lib/export';

const getPersona = (id: string) => {
  const found = DEMO_PERSONAS.find((p) => p.id === id);
  if (!found) throw new Error(`Persona missing: ${id}`);
  return found;
};

describe('RBAC, W6 isolation, and institutional rulings', () => {
  const manager = getPersona('user-manager');
  const adminHead = getPersona('user-admin-head');
  const counsel = getPersona('user-counsel');
  const researcher = getPersona('user-researcher');
  const liaison = getPersona('user-liaison');
  const techAdmin = getPersona('user-tech-admin');
  const requester = getPersona('user-requester');

  const w6Case = INITIAL_CASES.find((c) => c.id === 'case-008')!;
  const w4Case = INITIAL_CASES.find((c) => c.id === 'case-001')!;
  const w1UnknownCase = INITIAL_CASES.find((c) => c.id === 'case-002')!;
  const w7Case = INITIAL_CASES.find((c) => c.id === 'case-009')!;

  test('T09: Non-members cannot view W6 cases directly, in lists, or in counts', () => {
    expect(canViewCase(researcher, 'legal_researcher', w6Case)).toBe(false);
    expect(canViewCase(adminHead, 'admin_head', w6Case)).toBe(false);
    expect(canViewCase(liaison, 'liaison', w6Case)).toBe(false);
    expect(canViewCase(techAdmin, 'tech_admin', w6Case)).toBe(false);

    // Members CAN view
    expect(canViewCase(manager, 'manager', w6Case)).toBe(true);
    expect(canViewCase(counsel, 'legal_counsel', w6Case)).toBe(true);

    // Counts exclude W6 for non-members
    expect(getCategoryCounts(researcher, 'legal_researcher', INITIAL_CASES).W6.total).toBe(0);
    expect(getCategoryCounts(liaison, 'liaison', INITIAL_CASES).W6.total).toBe(0);
    expect(getCategoryCounts(manager, 'manager', INITIAL_CASES).W6.total).toBe(2);
  });

  test('Ruling 3.1: Liaison sees ONLY TR-YYYY-NNNNN, destination, and status for sealed W6 envelopes', () => {
    const liaisonTransmittals = getVisibleTransmittals(
      liaison,
      'liaison',
      INITIAL_TRANSMITTALS,
      INITIAL_CASES
    );
    const sealed = liaisonTransmittals.find((t) => t.reference === 'TR-2026-00004');
    expect(sealed).toBeDefined();
    expect(sealed!.isMaskedForPrivacy).toBe(true);
    expect(sealed!.caseReference).toBeNull();
    expect(sealed!.caseSubject).toBeNull();
    expect(sealed!.caseId).toBeNull();
    expect(sealed!.destinationOffice).toBe('Sangguniang Panlalawigan');
    expect(sealed!.status).toBe('in_transit');
  });

  test('Tech Admin separation: zero confidential case access or notifications', () => {
    expect(getVisibleCases(techAdmin, 'tech_admin', INITIAL_CASES)).toHaveLength(0);
    const notifs = getVisibleNotifications(
      techAdmin,
      'tech_admin',
      INITIAL_NOTIFICATIONS,
      INITIAL_CASES
    );
    expect(notifs.every((n) => n.type === 'system')).toBe(true);
    const navIds = getNavigationForRole('tech_admin').map((n) => n.id);
    expect(navIds).toContain('admin');
    expect(navIds).not.toContain('cases');
  });

  test('Ruling N4: W4 drafter cannot initial own draft; Admin Head can', () => {
    const researcherActions = getPermittedActions(researcher, 'legal_researcher', w4Case);
    const initResearcher = researcherActions.find((a) => a.id === 'initial_w4');
    expect(initResearcher?.disabled).toBe(true);
    expect(initResearcher?.blockedReason).toContain('Ruling N4');

    const adminActions = getPermittedActions(adminHead, 'admin_head', w4Case);
    const initAdmin = adminActions.find((a) => a.id === 'initial_w4');
    expect(initAdmin?.disabled).toBe(false);
  });

  test('Ruling N1: W1 case with unknown SP authority blocks Manager signing', () => {
    const actions = getPermittedActions(manager, 'manager', w1UnknownCase);
    const signAction = actions.find((a) => a.id === 'sign_approve');
    expect(signAction).toBeDefined();
    expect(signAction!.disabled).toBe(true);
    expect(signAction!.blockedReason).toContain('Ruling N1');
  });

  test('Ruling 7.1: W7 turnover does not mark enactment', () => {
    expect(w7Case.turnoverRecordedAt).not.toBeNull();
    expect(w7Case.enactmentRecordedAt).toBeNull();
  });

  test('Exports strictly exclude unauthorized W6 records', () => {
    const csvOut = buildAuthorizedCsv(researcher, 'legal_researcher', INITIAL_CASES);
    expect(csvOut.content).not.toContain('LS-2026-0008');
    expect(csvOut.content).not.toContain('Procurement Irregularity');

    const jsonOut = buildAuthorizedJson(liaison, 'liaison', INITIAL_CASES);
    expect(jsonOut.content).not.toContain('LS-2026-0008');
    expect(jsonOut.content).not.toContain('LS-2026-0012');

    const managerJson = buildAuthorizedJson(manager, 'manager', INITIAL_CASES);
    expect(managerJson.content).toContain('LS-2026-0008');
  });

  test('Requester sees only own non-W6 submissions', () => {
    const reqCases = getVisibleCases(requester, 'requester', INITIAL_CASES);
    expect(reqCases.length).toBeGreaterThan(0);
    expect(reqCases.every((c) => c.categoryCode !== 'W6')).toBe(true);
    expect(reqCases.every((c) => c.requesterUserId === requester.id)).toBe(true);
  });

  test('W6 notifications are hidden from non-members and Liaison', () => {
    const researcherNotifs = getVisibleNotifications(
      researcher,
      'legal_researcher',
      INITIAL_NOTIFICATIONS,
      INITIAL_CASES
    );
    expect(researcherNotifs.some((n) => n.caseId === 'case-008')).toBe(false);

    const managerNotifs = getVisibleNotifications(
      manager,
      'manager',
      INITIAL_NOTIFICATIONS,
      INITIAL_CASES
    );
    expect(managerNotifs.some((n) => n.caseId === 'case-008')).toBe(true);
  });
});
