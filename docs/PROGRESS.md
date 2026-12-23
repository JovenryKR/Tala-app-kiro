# TUGON Progress Log

**Start date:** 21 December 2026 · **Build version:** 0.1 · **Status:** Foundation (M0 in progress)

## M1 checklist

- [x] TypeScript types (User, RoleGrant, AuthContext, CaseRecord, errors)
- [x] JWT generation and verification (bearer token)
- [x] Identity module: user repository, role grants, delegation
- [x] Authentication middleware with role checking
- [x] Case reference generation (LS-YYYY-NNNN format, atomic)
- [x] Idempotency key support for reference retry (T01)
- [x] W6 case membership model (T09, T10)
- [x] Case repository with history tracking
- [x] API routes: POST /auth/login, POST /cases, GET /cases/:caseId
- [x] Case history event recording (append-only)
- [x] Database migrations (002_case_references.sql, 003_w6_workflow.sql)
- [x] Integration test scaffolds (T01, T09, T10)
- [x] Setup script for local development
- [ ] Run integration tests on local database
- [ ] Verify all three test scenarios pass with evidence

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

**Session 2 (continuing):**
- Implemented TypeScript types for auth, cases, errors, API responses
- Built JWT module: generateToken, verifyToken, extractFromHeader
- Created Identity module: user repository, role grants, delegation expiry, case membership
- Implemented authentication middleware (authenticate, requireRole, requireCaseMembership)
- Built reference generation with atomic allocation and idempotency keys (T01)
- Created case repository with history tracking (append-only events)
- Implemented W6 case membership model for restricted access (T09, T10)
- Created API routes:
  - POST /auth/login (bearer token + roles)
  - POST /cases (auto-reference generation)
  - GET /cases/:caseId (W6 membership check)
  - GET /cases/:caseId/history (audit trail)
- Added database migrations:
  - 002_case_references.sql (atomic reference allocation table)
  - 003_w6_workflow.sql (W6 investigations workflow for testing)
- Created integration test scaffolds with database transaction support
  - T01: Unique reference generation (concurrent allocations, idempotency)
  - T09: W6 non-member access denial
  - T10: Revoked role access revocation
- Added local setup script (scripts/setup-local.sh)
- Committed M1 progress (commit: b2e15a8)
- **Status:** M1 core complete; integration tests ready to run with database.
