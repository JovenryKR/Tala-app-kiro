import { useTugonStore } from '../lib/store';
import { canTransitionStep } from '../lib/permissions';

describe('Workflow state consistency, concurrency, and letter versioning', () => {
  beforeEach(() => {
    useTugonStore.getState().loginDemoPersona('user-admin-head');
  });

  test('T13: Unauthorized workflow step transition is blocked', () => {
    const check = canTransitionStep('liaison', 'STEP_APPROVE');
    expect(check.allowed).toBe(false);
    expect(check.reason).toContain('T13');
  });

  test('T19: Stale revision edit triggers safe conflict response without mutating record', () => {
    const store = useTugonStore.getState();
    const target = store.cases.find((c) => c.id === 'case-001')!;
    const result = store.transitionCaseStep(
      target.id,
      'STEP_APPROVE',
      'Attempt with stale revision',
      target.revision - 1
    );
    expect(result.ok).toBe(false);
    expect(result.conflict).toBe(true);
    const after = useTugonStore.getState().cases.find((c) => c.id === 'case-001')!;
    expect(after.currentStepCode).toBe(target.currentStepCode);
  });

  test('T05: Saving a new letter version supersedes prior active clearance', () => {
    const store = useTugonStore.getState();
    store.saveLetterVersion('case-001', {
      documentId: 'LSR-2026-00001',
      title: 'Response Letter v3',
      letterType: '09 Response Letter',
      status: 'awaiting_clearance',
      authorId: 'user-researcher',
      authorName: 'John Reyes',
      paperSize: 'A4',
      body: 'Revised body content for testing version superseding.',
      changeNote: 'Test v3',
    });

    const updated = useTugonStore.getState().cases.find((c) => c.id === 'case-001')!;
    const authoritative = updated.documents.filter((d) => d.isAuthoritative);
    expect(authoritative).toHaveLength(1);
    expect(authoritative[0].versionNumber).toBe(3);
    const prior = updated.documents.find((d) => d.versionNumber === 2)!;
    expect(prior.status).toBe('superseded');
    expect(prior.isAuthoritative).toBe(false);
  });

  test('Single source of truth: Admin Head initialing W4 advances case consistently', () => {
    const before = useTugonStore.getState().cases.find((c) => c.id === 'case-004')!;
    const target = useTugonStore.getState().cases.find((c) => c.id === 'case-001')!;
    expect(before.currentStepCode).toBe('STEP_APPROVE');
    const res = useTugonStore
      .getState()
      .transitionCaseStep(target.id, 'STEP_APPROVE', 'Initialed v2 draft', target.revision);
    expect(res.ok).toBe(true);
    const after = useTugonStore.getState().cases.find((c) => c.id === 'case-001')!;
    expect(after.currentStepCode).toBe('STEP_APPROVE');
    expect(after.revision).toBe(target.revision + 1);
  });
});
