# TUGON Testing Strategy

**Version:** 0.1 · **Date:** 21 December 2026 · **Status:** Reference for all milestones

## Philosophy

**Test as you build.** Permission, closure, custody and counting tests run alongside the feature they protect. If a test fails, fix the cause, do not weaken the test.

**Evidence over assertions.** Every passing test produces recorded output (screenshots, PDFs, database exports) that another person can verify independently.

---

## Test categories

### 1. Unit tests

Business logic without database. Mock all queries.

**Location:** `src/modules/[module]/__tests__/[feature].test.ts`

**Example:**
```typescript
// src/modules/cases/__tests__/deadline.test.ts
describe('Deadline calculation', () => {
  test('should compute deadline from start + open days + holidays', () => {
    const start = DateTime.fromISO('2026-12-21', { zone: 'Asia/Manila' });
    const holidays = ['2026-12-25']; // Christmas
    const days = 5;
    const deadline = computeDeadline(start, days, holidays);
    expect(deadline.toISO()).toBe('2026-12-29T17:00:00.000+08:00'); // 5 working days
  });
});
```

**What to test:**
- Deadline computation (working days, holidays)
- Status derivation (open, overdue, completed on time)
- Reference generation
- Closure requirement checking
- Authority matrix lookup

### 2. Integration tests

Modules with PostgreSQL container, transactional rollback between tests.

**Location:** `src/modules/[module]/__tests__/[feature].integration.test.ts`

**Setup:**
```typescript
beforeEach(async () => {
  await db.migrate('latest');
  await db.seed.development();
  // rolls back after each test
});
```

**Example:**
```typescript
describe('Case closure', () => {
  test('T07: Denial requires communication before closure', async () => {
    const letter = await createDraftLetter(caseId, type: 'private_practice_denial');
    const v1 = await saveLetter(letter, body: 'Denied');
    const approval = await approveLetter(v1, by: legalCounsel);

    // Try to close without communication
    expect(() => closeCase(caseId)).toThrow('MISSING_COMMUNICATION_EVIDENCE');

    // Record communication
    await recordCommunication(letter.id, sentAt: now());

    // Now closure succeeds
    expect(() => closeCase(caseId)).not.toThrow();
  });
});
```

**What to test:**
- Case creation and status transitions
- Task assignment and completion
- Document versioning and clearance
- Dispatch and receipt
- Custody tracking
- Configuration changes

### 3. Permission tests

Each module has a permission test file.

**Location:** `src/modules/[module]/__tests__/permissions.test.ts`

**Example:**
```typescript
describe('Case view permissions', () => {
  test('T09: Non-member cannot view W6 case by direct ID', async () => {
    const w6Case = await createCase(category: 'W6', members: [investigator]);
    
    const researcher = await getUser('researcher@hdmp.local');
    const response = await api.get(`/cases/${w6Case.id}`, auth: researcher);
    
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('FORBIDDEN');
  });

  test('Member can view own W6 case', async () => {
    const w6Case = await createCase(category: 'W6', members: [investigator]);
    
    const response = await api.get(`/cases/${w6Case.id}`, auth: investigator);
    
    expect(response.status).toBe(200);
    expect(response.body.reference).toBe(w6Case.reference);
  });
});
```

**All permission tests:**
- T09: Unauthorized access denied
- T10: Revoked access fails immediately
- Role-based view filtering (W6, office scope)
- Delegation and expiry
- Action authorization

### 4. End-to-end tests

Critical paths with full stack.

**Location:** `e2e/scenarios/[name].e2e.test.ts`

**Example (W4 scenario from spec):**
```typescript
describe('W4 Correspondence: Response with reply requirement', () => {
  test('Response scenario: Register, draft, return, correct, sign, deliver with reply', async () => {
    // 1. Register incoming letter
    const letter = await registerIncomingLetter(
      type: 'response',
      from: 'City Administrator',
      requiresReply: true
    );

    // 2. Assign to researcher
    const task = await assignTask(letter.id, to: researcher);

    // 3. Researcher drafts v1
    const v1 = await saveLetter(letter.id, body: 'Response draft v1');
    expect(v1.version).toBe(1);

    // 4. Submit for review
    await submitForReview(v1.id);

    // 5. Admin Head returns for revision
    await returnForRevision(v1.id, reason: 'Tone too formal');

    // 6. Researcher corrects v2
    const v2 = await saveLetter(letter.id, body: 'Response draft v2');
    expect(v2.version).toBe(2);
    expect(await getApproval(v1.id)).toEqual({ status: 'superseded' });

    // 7. Admin Head clears v2
    await approveLetter(v2.id, by: adminHead);

    // 8. Manager signs
    await signLetter(v2.id, by: manager, signedAt: now());

    // 9. Release (dispatch and receipt)
    const dispatch = await dispatchLetter(v2.id, to: 'City Administrator');
    expect(dispatch.status).toBe('in_transit');

    const receipt = await receiveDispatch(dispatch.id, confirmedBy: liaison);
    expect(receipt.received_all).toBe(true);

    // 10. Reply received
    const replyTask = await getTask(letter.id, step: 'await_reply');
    expect(replyTask.status).toBe('open');

    await recordReply(letter.id, receivedAt: laterDate);

    // 11. Mark complete
    await completeTask(replyTask.id);

    // 12. Close case
    const closure = await closeCase(letter.id);
    expect(closure.status).toBe('closed');
    expect(closure.closedAt).toBeTruthy();

    // Verify counts
    const counts = await getLetterCounts(type: 'response', period: 'this_month');
    expect(counts.created).toBe(1);
    expect(counts.signed).toBe(1);
    expect(counts.released).toBe(1);
  });
});
```

---

## Test plan T01–T28

| Test | Category | Coverage | Verification method |
|---|---|---|---|
| **T01** | Integration | Two simultaneous registrations get unique references | Database query for LS-YYYY-NNNN uniqueness across concurrent transactions |
| **T02** | Integration | Repeated save produces one letter | Letter_id stays same, version increments, first_body_at recorded once |
| **T03** | Integration | Multiple tasks and letters count correctly under one case | Tasks table row count, letter totals query |
| **T04** | Integration | Reassignment updates both views and keeps history | Tracker shows new assignee, task_history has two entries |
| **T05** | Integration | Revision requires fresh clearance | v1 approval.status = 'superseded', v2 pending approval |
| **T06** | Integration | Missing enclosure creates deficiency and blocks closure | Deficiency task created, case.status not 'closed' |
| **T07** | Integration | Denial requires communication and prevents issuance | Cannot mark case closed, communication_sent_at null blocks |
| **T08** | Integration | Turnover never appears as enactment | task.step_id = 'turnover', not 'enacted' |
| **T09** | Permission | Unauthorized direct links, search, counts, exports disclose nothing | 403 on case detail, 0 count in dashboard, no search results, export empty |
| **T10** | Permission | Revoked access and unauthorized uploads fail | 403 on next request, upload rejected |
| **T11** | Integration | Duplicate QR scan produces one receipt | receipts table has one row, same request_id ignored |
| **T12** | Integration | Wrong office/partial receipt keeps unaffected custody | custody_trail shows partial handoff, deficiency task created |
| **T13** | Integration | Holiday, pause, reopening match independently computed dates | deadline matches DateTime calc with holiday calendar |
| **T14** | Integration | December rollover matches §12.4, keeps prior years | Jan 1: annual_count resets, all_years continues, Dec values preserved |
| **T15** | Integration | New header/office head applies going forward; prior PDFs stay identical | New letter uses new header, old PDF checksum unchanged after restore |
| **T16** | Integration | Short and multipage samples print cleanly on A4 and Long | Generated PDFs rendered at 100%, no clipping, no blank pages, fonts correct |
| **T17** | UI | Phone, desktop, keyboard, assistive technology | Manual: 375px and 1280px screenshot, keyboard Tab navigation, screen reader |
| **T18** | Integration | Restore database and original files with correct versions | Backup restored, checksums match, reprints use saved PDF |
| **T19** | Integration | Stale edits trigger conflict; rollback keeps active cases | 409 Conflict response on stale update, old cases unaffected after config rollback |
| **T20** | Reporting | Authorized drill-down reconciles counts and baseline | Clicking count opens matching filtered list, supervisor validates |
| **T21** | Integration | Missing intake appears in daily reconciliation | Reconciliation report lists intake without matching case |
| **T22** | Integration | Unknown W1 authority blocks release; W2 timeout escalates; W5 outputs enforce evidence | Closure blocked on unknown W1, escalation task created for W2, W5 closure checks proof |
| **T23** | Permission | W6 procedure blocks premature closure; senior non-members see no metadata; disabled routes reject requests | Cannot close without full procedure, manager sees zero W6 count, disabled workflow returns 403 |
| **T24** | Acceptance drill | Catalogue drill (new W4 letter, appears everywhere, counts once after two saves, retire) | New letter in filters, tracker, composer; count is 1 after save + reopen; old letters unchanged |
| **T25** | Integration | Interrupted worker, changed retry payload, concurrent receipt produce no duplicate custody | Retry with same ID returns existing receipt, changed payload rejected, concurrent saves serialized |
| **T26** | Integration | Import dry run reconciles counts, links, files, rejects duplicates; repeat import creates no dups | Import report matches source, no duplicate rows in DB after repeat |
| **T27** | Integration | Load, outage, rollback, restore meet D06 targets | Measured p95 response time, recovery time, availability window |
| **T28** | AI safety | Agent stops at limits, ignores embedded instructions, cannot self-promote | (Logged but not run in this build) |

---

## Release controls (must pass before rollout)

| # | Priority | Coverage | Pass condition |
|---|---|---|---|
| **1** | Critical | Permissions | Authenticated office and case permissions replace role selection. T09, T10, T04 pass |
| **2** | Critical | Logistics | QR/manual dispatch, authenticated receipt, destination check. T11, T12 pass. Offline retry shows pending |
| **3** | Critical | Workflow | Routes, reviewers, delegates, closure evidence confirmed. T05, T07, T08 pass. Actual actor/role stored |
| **4** | High | Files and backup | Real files with immutable version references. T15, T18 pass. Restore matches original |
| **5** | High | Reporting | Deadlines validated, workload measured, escalation owners confirmed. T13, T20 pass |

---

## Test data and fixtures

**Development seed** (`db/seed/development.sql`):
- Offices: HDMP Legal, HDMP Admin
- Users: jane_manager, john_researcher, mary_counsel, bob_liaison, alice_records
- Cases: 5 live W4 letters at various stages, 1 closed, 1 W6 (restricted)
- Tasks: 10 open, 3 completed
- Dispatches: 3 (1 in transit, 1 received, 1 partial)
- Letters: 3 (1 drafted, 1 cleared v2, 1 signed and released)

**Scenario fixtures** (`e2e/fixtures/`):
- `response_scenario_simple.json`: Single incoming letter
- `response_scenario_with_return.json`: Letter returned once for revision
- `response_scenario_with_reply.json`: Letter requiring reply
- `investigation_scenario.json`: W6 case (restricted)

**Load test data** (`e2e/fixtures/load/`):
- 100 cases, 500 tasks, 50 dispatches (for load testing)

---

## Running tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests (requires Docker)
npm run test:integration

# E2E tests (requires running app)
npm run test:e2e

# Permission tests
npm run test:permissions

# With coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

---

## Test results tracking

Each test produces a result file: `test-results/T[NN]_[name].json`

```json
{
  "testId": "T05",
  "name": "Revision requires fresh clearance",
  "category": "integration",
  "status": "passed",
  "timestamp": "2026-12-21T10:30:00Z",
  "duration": 245,
  "evidence": {
    "v1_approval_status": "superseded",
    "v2_approval_status": "pending",
    "v1_id": "...",
    "v2_id": "..."
  },
  "tester": "build-script",
  "notes": "v1 approval is marked superseded when v2 is saved"
}
```

After each milestone, results are aggregated into `docs/TEST_RESULTS.md`.

---

## Accessibility testing

Manual verification at each UI milestone:

**Keyboard:**
- Tab navigates all buttons and inputs
- Enter activates buttons
- Space toggles checkboxes
- Escape closes dialogs

**Screen reader (NVDA/JAWS on Windows, VoiceOver on macOS):**
- Form labels announced
- Button text clear
- Table headers announced with cells
- Errors announced with field names

**Visual:**
- 4.5:1 contrast for text
- Colour not the only indicator (always paired with text label)
- Touch targets 44px minimum

---

## Regression suite

Before each release, run all T01–T25 tests on a clean database:

```bash
npm run test:regression
```

Produces a summary:

```
✓ T01 Unique references: 42ms
✓ T02 Single letter count: 38ms
...
✓ T25 No duplicate custody: 156ms

========================
 25 passed in 2.3s
========================
```

---

## Known limitations (not tested in this build)

- **T26:** Data import (not in scope for M0–M7)
- **T27:** Load testing (requires staging environment)
- **T28:** AI agent limits (requires approved agent harness)
- **Real phones and printers:** Keyboard/screen reader on actual devices, real paper output
- **Staff acceptance:** End-user training and feedback
- **Live data:** Real cases and real staff (requires pilot approval)
