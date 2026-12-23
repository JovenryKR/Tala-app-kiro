# TUGON — Legal Services Document Monitoring System

**Version:** 0.1-M0 · **Status:** Foundation Build · **Date:** 21 December 2026

TUGON is a web application for HDMP's Legal Services office. It answers five questions for any legal matter: who has it, what is due, where the paper is, what blocks progress, and what proves completion.

## Quick start

### Prerequisites

- Node.js 20 LTS
- PostgreSQL 15
- npm or pnpm

### Setup

1. **Clone and install:**
   ```bash
   cd tugon-app
   cp .env.example .env
   npm install
   ```

2. **Set up database:**
   ```bash
   npm run db:reset
   ```
   This creates the database, runs migrations, and loads seed data.

3. **Start development server:**
   ```bash
   npm run dev
   ```
   Server runs on http://localhost:3000

4. **Run tests:**
   ```bash
   npm run test
   ```

5. **Run all checks (lint, type-check, build, tests):**
   ```bash
   npm run all-checks
   ```

### Development

**TypeScript with strict mode.** All code is typed; no `any`.

```bash
npm run type-check    # Check types without building
npm run lint          # Lint and auto-fix
npm run build         # Compile to dist/
npm run dev           # Watch mode with tsx
```

## Architecture

TUGON is a **modular monolith** with clear module boundaries:

```
Identity:   Users, roles, delegations, case membership (W6 restricted access)
Cases:      Case records, metadata, status, history
Workflow:   Workflow definitions, tasks, deadlines, transitions
Records:    Document versions, clearances, approvals, letter totals
Logistics:  Dispatch, transmittals, receipts, custody tracking
Reporting:  Read-only projections for dashboard and task tracker
Configuration: Letter types, routes, templates, signatories (all versioned)
```

Each module owns its tables. Coordination happens via events (transactional outbox pattern for future work).

**Key principle:** Deny permissions by default. Every API operation checks:
1. Is the user authenticated?
2. Does the user have the required role?
3. Can the user see this data? (W6 membership check, office scope, etc.)

See `docs/ARCHITECTURE.md` for full details.

## Database

PostgreSQL with append-only audit logs. See `docs/DATABASE.md` for schema.

**Common commands:**
```bash
npm run db:migrate    # Run pending migrations
npm run db:seed       # Load development seed data
npm run db:reset      # Drop, create, migrate, seed (clean slate)
```

## Testing

Three test suites:

1. **Unit tests:** Business logic without database
   ```bash
   npm run test:unit
   ```

2. **Integration tests:** Modules with PostgreSQL (transactional rollback)
   ```bash
   npm run test:integration
   ```

3. **Permission tests:** Every role and boundary
   ```bash
   npm run test:permissions
   ```

**Run all with coverage:**
```bash
npm run test:coverage
```

**Run regression suite (before each release):**
```bash
npm run test:regression
```

This runs: db reset → all integration + permission tests → generates results summary.

## Configuration

Configuration is **versioned data, not code.** Administrators publish configurations for:

- **Letter types:** 09 (Response letter), 10 (Endorsement), etc.
- **Routes:** Workflow steps for each service (W1–W7)
- **Templates:** Letter headers, footers
- **Print profiles:** A4 and Long paper sizes
- **Role appointments:** Who is the Manager on a given date
- **Holiday calendars:** Working day calculations

Changes are dated and versionable. Prior configurations are preserved; cases stay on their creation version. See `docs/TESTING.md` for the configuration acceptance drill (T24).

## Decisions pending with HDMP and PICTP

| ID | Topic | Default (demo) | Status |
|---|---|---|---|
| **D05** | Account delegation, MFA, session timeout | No MFA; 2 hour timeout | Pending PICTP review |
| **D06** | Stack, hosting, backup operator | Node.js, PostgreSQL, local FS | Demo default |
| **D07** | W1–W7 route cards, signing authority | Plan §9 | Pending Legal review |
| **D08** | Pilot staff, success criteria, stop authority | Fictional staff | Pending HDMP manager |

See `docs/PROGRESS.md` for full decision log.

## Milestones (M0–M7)

| Milestone | Deliverable | Status |
|---|---|---|
| **M0** | Architecture, schema, seed, test framework | In progress |
| **M1** | Authentication, roles, case references | Not started |
| **M2** | Dashboard UI | Not started |
| **M3** | Letter composer, PDF, counting | Not started |
| **M4** | W4 correspondence end-to-end | Not started |
| **M5** | Remaining services (W1–W3, W5–W7) | Not started |
| **M6** | Configuration UI, reports, indicators | Not started |
| **M7** | Backup/restore, regression, release candidate | Not started |

See `docs/PROGRESS.md` for current status and test results.

## Documentation

| File | Purpose |
|---|---|
| `docs/ARCHITECTURE.md` | System design, module boundaries, risk mitigations |
| `docs/DATABASE.md` | PostgreSQL schema, tables, relationships, indices |
| `docs/PERMISSIONS.md` | Role-based access, W6 restriction, permission checks |
| `docs/TESTING.md` | Test strategy, T01–T28 coverage, release controls |
| `docs/PROGRESS.md` | Current status, completed work, evidence |
| `docs/DECISIONS.md` | Conflict resolutions, choices made, reasons |

## Limitations and known risks

**Not yet implemented:**
- W6 (restricted investigations) — in M5 behind feature flag
- W1 SP authority matrix — pending legal approval
- Configuration UI — in M6
- Real authentication — demo mode uses static users
- Real file storage — local filesystem only

**Demo mode:**
- No real identity provider (uses static JWT)
- No multi-factor authentication
- 2-hour session timeout (not approved for production)
- Fictional staff and office data
- Local file storage (not S3)

**Before pilot:**
- Decisions D05–D08 must be approved by HDMP and PICTP
- All release controls must pass
- Tests T01–T25 must have recorded evidence
- Configuration must be validated with Legal Services

## Contributing

1. Create a branch: `git checkout -b feature/name`
2. Write tests first (see `docs/TESTING.md`)
3. Implement feature with full types and strict mode
4. Run all checks: `npm run all-checks`
5. Commit with descriptive message
6. Push and create a pull request (when CI/CD is set up)

## Support and troubleshooting

**Database connection refused:**
```bash
docker run --name tugon-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:15
npm run db:reset
```

**Tests timing out:**
- Increase Jest timeout: `npm run test -- --testTimeout=60000`
- Check PostgreSQL container is running: `docker ps`

**Permission denied on startup:**
- Ensure `storage/files/` is writable: `chmod 755 storage/files/`
- Check `.env` has correct DATABASE_URL

## License

HDMP Proprietary. See LICENSE file.

## Contact

Built for HDMP Legal Services, Provincial Government of Palawan.
