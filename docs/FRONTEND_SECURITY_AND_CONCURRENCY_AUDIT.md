# Frontend Security and Concurrency Audit

## 1. Authorization & Secrecy Boundaries
- **UI as presentation only:** Every page, query, API route, export, file download, and command enforces server-side visibility (`visible()` in `src/server/scope.ts`) plus PostgreSQL row-level security.
- **Zero leakage via `CommandMenu` (`⌘K`):** Indexes only `shell.links`, which are computed on the server from verified appointments. It never queries hidden routes or unauthorized case counts.
- **Service 6 (Restricted) Secrecy:** Tested end-to-end by `tests/e2e/secrecy.test.ts` across all outsider accounts (`hospital`, `manager`, `liaison`, `plo`, `focal`, `hrreceiver`, `sysadmin`, `assistant`, `receiver`), verifying identical 404 responses for real restricted IDs vs. random UUIDs across case pages, letter pages, files, slips, search, exports, API commands, and uploads.
- **Cross-Origin Protection:** State-changing POST endpoints validate `Origin` (403 on `http://elsewhere.example`).
- **Unauthenticated Access:** Direct access to `/`, `/intake`, `/settings`, `/case/[id]`, `/api/export/cases`, and `/api/files/[id]` without a session redirects to `/login` or returns `401`.
- **Safe Client Storage:** `localStorage` stores only non-sensitive UI preferences (`tala-prefs-v1`: theme, accent, density) and the user-scoped offline receipt queue (`tugon-waiting-receipts`, keyed by `user.id` so one user's queued receipt is never sent under another user's session).

## 2. Concurrency & Operational Reliability
- **Idempotent Submissions:** `ActionForm`, `SendForm`, and `ReceiveForm` generate and reuse an `Idempotency-Key` header per distinct payload (`newKey()` using `crypto.getRandomValues`, safe on HTTP LAN origins without `randomUUID`).
- **Upload Deduplication:** `ActionForm` caches `{ file, id }` across retries so correcting a form field never uploads the same attachment twice.
- **No Optimistic Success for Authoritative Actions:** All workflow transitions, clearances, signatures, registrations, and receipts wait for the server response before announcing success (`announce()`) and refreshing RSC data (`router.refresh()`).
- **Optimistic Version Control on Letters:** `Composer` tracks `baseVersion` and warns before navigating away with unsaved edits (`beforeunload`, click interception, and Navigation API `navigate` handler).
- **Offline Receipt Handling:** `WaitingReceipts` clearly displays *"Not confirmed yet... saved on this device only"* and replays queued receipts on reconnect while signed in as the same user.
- **No Workflow Bypass in Board View:** The Task Tracker `Board` view (`?s=tasks&view=board`) is strictly read-only grouping with direct links to `/case/[id]`; it intentionally omits drag-and-drop so no transition bypasses server validation, clearance, or audit logging.
