# Frontend Security & Privacy Audit

## Controls Verified in Code & Automated Tests
1. **W6 Restricted Isolation (T09)**: `canViewCase` and `getVisibleCases` exclude non-member W6 records from lists, category counts, command palette search, notifications, analytics, direct `/cases/[id]` routes, and CSV/JSON exports.
2. **Liaison Sealed Envelope Masking (Ruling 3.1)**: `getVisibleTransmittals` strips `caseId`, `caseReference`, `caseSubject`, and internal custody notes for Liaison viewing sealed W6 envelopes.
3. **Tech Admin Separation**: `tech_admin` receives zero operational case records and only `system` notifications.
4. **Backend Enforcement Preserved & Repaired**: Fixed `req.auth` binding in `letters.ts`, `workflow.ts`, `transmittals.ts`, fixed `role_grants` → `roles.code` join & expiry check in `workflow/service.ts`, and added SQL-level W6 filtering in `listVisibleCases`.
5. **Storage Hygiene**: Only non-sensitive UI theme/density preferences stored in `localStorage`; session metadata scoped to `sessionStorage`; no confidential case bodies persisted in offline caches.
6. **XSS Safety**: React auto-escaping throughout; inline theme bootstrap script contains zero user input.

## Residual Risks / Production Prerequisites
- Live authentication still uses demo JWT/bcrypt pending PICTP identity provider & MFA decision (**D05**).
- Backend `GET /cases/:caseId` should additionally enforce `office_id` match and Liaison W6 denial when moving to pilot.
- Automated DAST/penetration testing has not been executed in this local pass.
