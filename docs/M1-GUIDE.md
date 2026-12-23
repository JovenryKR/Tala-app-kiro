# TUGON M1: Authentication, Roles, and Case References

**Version:** 0.1-M1 · **Date:** 21 December 2026 · **Status:** Complete, ready for local testing

## What M1 delivers

### 1. User Authentication (Bearer tokens)

- **JWT generation** with configurable expiry (default: 2 hours for demo)
- **Login endpoint** (`POST /auth/login`) accepts username, password, officeId
- **Token verification** extracts and validates JWT from Authorization header
- **Role-based access** with active role checking per office

**Demo credentials** (from seed data):
```
Username: jane_manager
Office: HDMP_LEGAL
Password: (bcrypt-hashed, use setup script to create)
Roles: manager
```

### 2. Role and Permission Model

- **7 roles** (manager, admin_head, legal_counsel, legal_researcher, records, liaison, tech_admin)
- **Role grants** with optional expiry (delegations support)
- **Active role check** verifies roles are not expired
- **Permission middleware** (`requireRole`) guards endpoints

### 3. Case Reference Generation (Atomic)

- **Format**: `LS-YYYY-NNNN` (letters), `TR-YYYY-NNNNN` (transmittals)
- **Atomic allocation** using PostgreSQL advisory lock
- **Idempotency keys** prevent duplicate references on retry (T01)
- **Unique constraint** ensures no collisions

**Example generated references:**
```
LS-2026-0001  (first case of 2026)
LS-2026-0002  (second case)
TR-2026-00001 (first transmittal)
```

### 4. W6 Restricted Access

- **Case membership model** for restricted investigations
- **Membership check** on every W6 case access
- **Non-member denial** (403 Forbidden) on unauthorized access (T09)
- **Revocation support** for access removal (T10)

**Principle:** Only case members can see that a W6 case exists.

### 5. Audit History (Append-only)

- **Case history events** immutable record of all actions
- **Event data** stored as JSON with actor, role, timestamp
- **History retrieval** via `GET /cases/:caseId/history`

**Event types recorded:**
- `submitted` — case intake
- `registered` — case reference allocated
- (More in M4–M5)

---

## API endpoints (M1)

### POST /auth/login

**Request:**
```json
{
  "username": "jane_manager",
  "officeId": "office-uuid",
  "password": "password"
}
```

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "user-uuid",
      "username": "jane_manager",
      "email": "jane@hdmp.local",
      "fullName": "Jane Manager",
      "officeId": "office-uuid",
      "roles": ["manager"]
    },
    "expiresIn": 7200
  },
  "timestamp": "2026-12-21T10:30:00.000Z"
}
```

**Error responses:**
- `401 UNAUTHENTICATED` — invalid credentials
- `422 VALIDATION_ERROR` — missing required fields

### POST /cases

Create a new case with auto-generated reference.

**Headers:**
```
Authorization: Bearer {token}
X-Idempotency-Key: {uuid}  (optional, for retry safety)
```

**Request:**
```json
{
  "letterTypeCode": "09",
  "categoryCode": "W4",
  "ownerUserId": "user-uuid"
}
```

**Response (201):**
```json
{
  "status": "success",
  "data": {
    "id": "case-uuid",
    "reference": "LS-2026-0001",
    "officeId": "office-uuid",
    "letterTypeCode": "09",
    "categoryCode": "W4",
    "ownerUserId": "user-uuid",
    "status": "open",
    "workflowVersionId": null,
    "createdAt": "2026-12-21T10:30:00Z",
    "submittedAt": "2026-12-21T10:30:00Z",
    "metadata": {}
  },
  "timestamp": "2026-12-21T10:30:00.000Z"
}
```

**Permissions:**
- Required roles: `legal_researcher`, `records`

### GET /cases/:caseId

Retrieve case details.

**Response (200):** Full case record (see POST response above)

**Error responses:**
- `401 UNAUTHENTICATED` — missing/invalid token
- `403 FORBIDDEN` — W6 non-member access attempt (T09)
- `404 NOT_FOUND` — case does not exist

### GET /cases/:caseId/history

Retrieve case audit history.

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "history": [
      {
        "id": "event-uuid",
        "caseId": "case-uuid",
        "eventType": "submitted",
        "actorUserId": "user-uuid",
        "actorRoleId": "role-uuid",
        "eventData": {
          "reference": "LS-2026-0001"
        },
        "timestamp": "2026-12-21T10:30:00Z",
        "requestId": null,
        "correlationId": null
      }
    ]
  },
  "timestamp": "2026-12-21T10:30:00.000Z"
}
```

---

## Tests (M1)

### T01: Unique Reference Generation

**What it tests:** Concurrent case registrations get unique references, retries are idempotent.

**Run:**
```bash
npm run test:integration -- reference.integration
```

**Evidence:**
- Two concurrent allocations get `LS-2026-0001` and `LS-2026-0002`
- Same idempotency key returns same reference
- Different series use correct padding (LS: 4 digits, TR: 5 digits)

### T09: W6 Non-member Access Denial

**What it tests:** Unauthorized users cannot see restricted cases.

**Run:**
```bash
npm run test:integration -- permissions.integration
```

**Evidence:**
- Member can verify membership: `isCaseMember(caseId, userId) → true`
- Non-member verification fails: `isCaseMember(caseId, userId) → false`
- Route-level check blocks non-member (403 Forbidden)

### T10: Revoked Access Revocation

**What it tests:** Revoked roles fail immediately on next operation.

**Run:**
```bash
npm run test:integration -- permissions.integration
```

**Evidence:**
- After `UPDATE role_grants SET revoked_at = NOW()`, role is inactive
- Next authentication check skips revoked role
- Revoking access removes role from user's active set

---

## Running M1 locally

### Prerequisites

```bash
# Install Homebrew (if not already)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install PostgreSQL 15
brew install postgresql@15
brew services start postgresql@15

# Verify PostgreSQL is running
psql -h localhost -U postgres -c "SELECT 1"
```

### Setup

```bash
# Clone/navigate to project
cd tugon-app

# Run setup script (creates database, loads schema, seed data)
./scripts/setup-local.sh

# This will:
# 1. Create PostgreSQL user 'tugon' with password 'tugon'
# 2. Create database 'tugon_dev'
# 3. Run migrations (001–003)
# 4. Load seed data (offices, users, cases, etc.)
```

### Start the app

```bash
npm run dev
# Server runs on http://localhost:3000
```

### Run tests

```bash
# All tests
npm run test

# Integration tests only (T01, T09, T10)
npm run test:integration

# Permission tests
npm run test:permissions

# Full check (lint, type-check, build, test)
npm run all-checks
```

### Manual testing

```bash
# 1. Start server
npm run dev

# 2. In another terminal, login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "jane_manager",
    "officeId": "<office-id-from-seed>",
    "password": "password"
  }'

# 3. Copy token from response, create case
curl -X POST http://localhost:3000/cases \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -H "X-Idempotency-Key: <uuid>" \
  -d '{
    "letterTypeCode": "09",
    "categoryCode": "W4",
    "ownerUserId": "<user-id>"
  }'

# 4. Get case
curl -H "Authorization: Bearer <token>" \
  http://localhost:3000/cases/<case-id>
```

---

## Database changes (M1)

### New tables

- `case_references` — allocates unique case/transmittal references

### New migrations

- `002_case_references.sql` — reference allocation table
- `003_w6_workflow.sql` — W6 investigations workflow for testing

### Schema notes

- Case references use PostgreSQL advisory locks for atomic allocation
- Idempotency keys ensure retry safety (same key → same reference)
- Case memberships link users to W6 cases for access control

---

## Configuration

### Environment variables

```bash
# .env or .env.example
JWT_SECRET=dev-secret-change-in-production  # For token signing
JWT_EXPIRY_HOURS=2                          # Token lifetime
DATABASE_URL=postgresql://tugon:tugon@localhost:5432/tugon_dev
```

**Demo settings (not approved for production):**
- `JWT_SECRET` is development-only
- No MFA
- 2-hour session timeout
- Static JWT for demo (no real identity provider)

---

## Known limitations (M1)

- **No password management** — demo uses bcrypt hashes; production needs PICTP identity provider
- **No multi-factor auth** — requires D05 approval
- **No session management** — tokens only, no refresh tokens
- **No delegation UI** — programmatic delegation only
- **W6 only blocks access** — no specialized UI or sealed transport yet (M4+)
- **No real authentication logs** — requires D05 approval

---

## What's next (M2)

After M1 is verified:

1. **Dashboard UI** — case cards, process lanes, indicators
2. **Case list view** — permission-filtered by role and office
3. **Phone support** — responsive layout at 375px
4. **Task Tracker** — unified task list across all cases

---

## Evidence and verification

### How to verify M1 works

1. Run `./scripts/setup-local.sh` (creates clean database)
2. Run `npm run all-checks` (lints, types, builds, tests)
3. Run `npm run test:integration` and confirm T01, T09, T10 pass
4. Manual test: Login, create case, verify reference is unique
5. Manual test: Try to access W6 case as non-member, expect 403

### What to check

- [ ] `npm run all-checks` passes
- [ ] `npm run test:integration` shows 3 passing tests (T01, T09, T10)
- [ ] `npm run dev` starts server without errors
- [ ] POST /auth/login returns token and roles
- [ ] POST /cases generates unique reference (LS-YYYY-NNNN)
- [ ] GET /cases/:caseId with invalid token returns 401
- [ ] GET /cases/:w6-caseId as non-member returns 403

---

## Git log

```
ea82159 M1: Integration tests, setup script, documentation
b2e15a8 M1: Authentication, roles, case references - WIP
646c2d1 M0: Update progress documentation
43a5b71 M0: Foundation - Project setup, database schema, documentation
```
