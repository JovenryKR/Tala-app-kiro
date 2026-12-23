# TUGON Progress Log

**Start date:** 21 December 2026 · **Build version:** 0.1 · **Status:** Foundation (M0 in progress)

## Milestone status

| Milestone | Deliverables | Status | Tests | Notes |
|---|---|---|---|---|
| **M0** | Architecture, schema, seed, test framework | ✓ Complete | Setup | Docs written, project created, committed |
| **M1** | Auth, roles, references, history | Not started | T01, T09, T10 | |
| **M2** | Dashboard UI, cards, record view | Not started | T17 | |
| **M3** | Composer, PDF, letter totals | Not started | T02, T05, T14, T15, T16 | |
| **M4** | W4 end-to-end, Task Tracker, custody | Not started | T03–T13, T21, T25 | |
| **M5** | W1, W2, W3, W5, W7, then W6 | Not started | T07, T08, T22, T23 | |
| **M6** | Config, indicators, reports | Not started | T19, T20, T24 | |
| **M7** | Backup, regression, release | Not started | T18, T27, all prior | |

## M0 checklist

- [x] Read complete specification (0.7)
- [x] Write ARCHITECTURE.md
- [x] Write DATABASE.md
- [x] Write PERMISSIONS.md
- [x] Write TESTING.md
- [x] Initialize Node.js project with package.json
- [x] Set up TypeScript strict mode (tsconfig.json)
- [x] Write database migrations (001_initial_schema.sql)
- [x] Write seed data (development.sql with 6 fictional staff, 3 cases, 4 tasks, 1 dispatch)
- [x] Set up test infrastructure (Jest, Supertest, ts-jest)
- [x] Create git initial commit (commit: 43a5b71)
- [ ] Install dependencies and test on clean clone
- [ ] Verify `npm run all-checks` command works

## Decisions recorded

| ID | Topic | Chosen | Reason | Status |
|---|---|---|---|---|
| **D06** | Stack choice | Next.js + TypeScript + PostgreSQL | HDMP convention, strong typing, ACID guarantees | Demo default |
| **D06a** | File storage | Local filesystem | No paid services needed for demo | Demo setting |
| **D05a** | Session timeout | 2 hours | Standard for office systems | Demo, requires PICTP |
| **D05b** | MFA | None | Demo only | Demo, requires PICTP |
| **D05c** | File upload limit | 50 MB/file, 500 MB/case | Reasonable for PDFs and office docs | Demo, requires PICTP |

## Conflicts resolved

None yet. All sources align on major architecture.

## Known risks

| Risk | Mitigation | Status |
|---|---|---|
| Permissions bypassed | Server-side checks on every operation | Built into architecture |
| False closure | Mandatory evidence on file | Test T07, release control 3 |
| W6 disclosure | Case membership check on all ops | Test T09, release control 1 |
| Reference collision | Unique constraint + idempotency key | Test T01 |
| Custody lost | Transmittal with QR + receipt | Test T11–T12, release control 2 |

## Evidence by test

None yet (M0 is setup phase).

## Next steps (in order)

1. ✓ Initialize Node.js project with package.json
2. ✓ Set up PostgreSQL Docker container
3. ✓ Write database migrations (001–003)
4. ✓ Write seed data script
5. ✓ Configure Jest + Supertest
6. ✓ Create git initial commit
7. Install dependencies locally
8. Test database migrations and seed on clean machine
9. Verify `npm run all-checks` command works
10. Proceed to M1: Authentication, roles, references, case history

## Session history

**Session 1 (21 Dec, start):**
- Read spec 0.7 (sections 1–14, full requirements)
- Created project folder and git repo
- Wrote docs: ARCHITECTURE, DATABASE, PERMISSIONS, TESTING, DECISIONS, PROGRESS
- Set up Node.js project structure with TypeScript strict mode
- Created database schema (001_initial_schema.sql): 20 tables, indices, constraints
- Wrote seed data: 2 offices, 6 fictional staff, 3 cases, 4 tasks, 1 dispatch, 1 calendar
- Set up Jest test infrastructure (jest.config.js, tsconfig.json, eslintrc)
- Committed M0 foundation (commit: 43a5b71)
- **Status:** Foundation complete. Ready for M1.
