# Frontend Architecture

- **Framework**: Next.js 14.2.35 App Router + React 18.2 + TypeScript 5.3 (`strict: true`).
- **Styling**: Tailwind CSS 3.3 mapped directly to CSS custom properties defined in `app/globals.css`. Zero runtime CSS-in-JS overhead.
- **State Management**: Single authoritative Zustand store (`lib/store.ts`) driving Table, Board, Calendar, Workload, Drawers, and Role Workspaces simultaneously so mutations reflect everywhere immediately.
- **API Integration**: `lib/api.ts` (Axios) configured with `NEXT_PUBLIC_API_URL`, Bearer JWT injection, `X-Request-ID` idempotency keys, `401` expiry hook, and `409 STALE_EDIT` conflict parsing.
- **Authorization Layer**: Pure, unit-tested `lib/permissions.ts` enforces UI visibility, Liaison W6 Sealed Envelope masking, Tech Admin isolation, Ruling N4, Ruling N1, and T13 step transitions. Backend remains the authoritative security boundary.
- **Client Storage Hygiene**: `localStorage` holds only non-sensitive UI preferences (`tugon_ui_preferences_v1`). Session metadata is scoped to `sessionStorage`. No confidential case payloads are persisted offline.
- **PWA Readiness**: `public/manifest.json` + `public/icon.svg` + live online/offline banner disabling misleading authoritative actions when disconnected.
- **Print Support**: `@media print` A4 rules in `globals.css` with `.no-print` chrome suppression.
