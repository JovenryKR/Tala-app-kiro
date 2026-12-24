# Frontend Requirements Traceability

| Requirement / Test ID | Description | Frontend Implementation | Automated Evidence |
|---|---|---|---|
| **T01** | Unique control number format (`LS-YYYY-NNNN`) | `CaseIntakeForm.tsx`, `store.ts:nextCaseReference` (server-authoritative when connected) | Unit verified |
| **T05** | Letter revision supersedes prior clearance | `LetterComposer.tsx`, `store.ts:saveLetterVersion` | `workflows.test.ts` PASS |
| **T07** | Mandatory communication / reply gates closure | `lib/permissions.ts:getPermittedActions`, `store.ts:transitionCaseStep` | `permissions.test.ts` / store logic |
| **T09** | W6 restricted isolation (direct link, search, counts, exports, notifications) | `lib/permissions.ts`, `CommandPalette.tsx`, `cases/[id]/page.tsx`, `lib/export.ts` | `permissions.test.ts` PASS |
| **T11 / T12** | Transmittal QR payload & partial receipt deficiency | `LiaisonWorkspace.tsx`, `store.ts:recordTransmittalReceipt` | Implemented (manual UAT pending) |
| **T13** | Role-based workflow transitions | `lib/permissions.ts:canTransitionStep`, `KanbanBoardView.tsx` | `workflows.test.ts` PASS |
| **T17** | Accessibility, responsive layout, contrast, non-color status | `globals.css`, `Badge.tsx`, `DataTableView.tsx`, `CaseList.tsx` | `accessibility.test.tsx` PASS |
| **T19** | Stale edit conflict detection & config rollback | `store.ts:transitionCaseStep`, `CaseWorkbench.tsx`, `AdminWorkspace.tsx` | `workflows.test.ts` PASS |
| **T20** | Authorized KPI drill-down | `ExecutiveWorkspace.tsx`, `analytics/page.tsx` | Implemented |
| **T21** | Daily intake reconciliation queue | `RecordsWorkspace.tsx` | Implemented |
| **Ruling N1** | W1 SP authority required before signing/closing | `CaseWorkbench.tsx`, `lib/permissions.ts` | `permissions.test.ts` PASS |
| **Ruling N4** | Admin Head initials W4; drafter blocked | `SupervisionWorkspace.tsx`, `lib/permissions.ts` | `permissions.test.ts` PASS |
| **Ruling 3.1** | Liaison W6 sealed envelope masking | `LiaisonWorkspace.tsx`, `lib/permissions.ts:getVisibleTransmittals` | `permissions.test.ts` PASS |
| **Ruling 7.1** | W7 turnover distinct from enactment | `CaseWorkbench.tsx` | `permissions.test.ts` PASS |
| **Zero-cost** | No paid dependencies introduced | Bespoke SVG icons, CSS tokens, existing OSS stack | `src/frontend/package.json` unchanged |
