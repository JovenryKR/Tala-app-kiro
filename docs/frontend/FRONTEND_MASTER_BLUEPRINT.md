# TUGON Frontend Master Blueprint

**Workstream:** TALA — Comprehensive Frontend Redesign & Role-Based Product Experience  
**Date:** 25 December 2026 · **Status:** Implemented & locally verified (not deployed)

## Mission

Transform TUGON's frontend from a single mock dashboard into a permission-driven, accessible, high-clarity enterprise platform for government administrative services, legal operations, document custody, and institutional accountability.

## Core Design & Architectural Pillars

1. **Preserve Approved Requirements & Stack**: Built on the existing Next.js 14.2.35 (App Router), React 18, TypeScript strict, Tailwind CSS 3.3, Zustand 4.4, Axios 1.6, and date-fns 2.30 stack. Zero paid or commercial dependencies added.
2. **Role-Based Product Experience**: Distinct workspaces for `manager`, `admin_head`, `legal_counsel`, `legal_researcher`, `records`, `liaison`, `tech_admin`, and provisional `requester`, with multi-role context switching and explicit active-authority indicators.
3. **Hardened Institutional Rulings**:
   - **Ruling N4**: Admin Head initials W4 correspondence; drafters cannot clear their own work.
   - **Ruling N1**: W1 agreements require explicit SP authority determination before signing or closure.
   - **Ruling 3.1**: Liaison sees only `TR-YYYY-NNNNN`, destination office, and delivery status for sealed W6 envelopes — zero case refs, subjects, or counts.
   - **Ruling 7.1**: W7 focal turnover is visually and logically distinct from formal enactment/adoption.
   - **T09**: Non-members never see W6 records in navigation, search, counts, KPIs, notifications, or exports.
4. **Original TUGON Visual Identity**: Apple-HIG-inspired restraint using hairline borders, tabular numerals, calm whitespace, crisp inline SVG iconography, Light/Dark appearances, 5 WCAG-AA-verified user accent presets, Comfortable/Compact density, and locked semantic status colors.

## Implementation Summary

| Route | Purpose | Primary Roles |
|---|---|---|
| `/` | Session-aware entry redirect | All |
| `/login` | Server auth login + labeled Local Demo Persona access | All |
| `/dashboard` | Role-dispatched default workspace | All |
| `/my-work` | Personal assignment & acknowledgment hub | Operational roles |
| `/cases` & `/queues` | Multi-view queues (Table, Board, Calendar, Workload) | Operational roles |
| `/cases/[id]` | Unified deep-linked Case Workbench (W6-gated) | Authorized members |
| `/approvals` | Centralized Review & Approval decision queue | Manager, Admin Head, Legal Counsel |
| `/custody` | QR transmittals, handovers & sealed W6 masking | Liaison, Records, Admin Head, Manager |
| `/intake` | Guided registration with conditional fields & duplicate checks | Records, Researcher, Liaison, Admin Head |
| `/analytics` | Documented KPIs, volume breakdown & authorized export | Manager, Admin Head, Records |
| `/admin` | Versioned config, personnel, holidays & health (no case content) | Tech Admin, Records |
| `/portal` | Provisional Authorized Requester Portal | Requester |

## Verification Snapshot

- Backend: `npm run type-check`, `npm run build`, `npm run test:unit` (3/3 suites, 4/4 tests PASS).
- Frontend Tests: `npx jest --config src/frontend/jest.config.cjs --forceExit` (3/3 suites, 20/20 tests PASS).
- Frontend Build: `cd src/frontend && npm run type-check && npm run lint && npm run build` (0 errors, 0 ESLint warnings, 15/15 pages compiled, 87.3 kB shared First Load JS).
