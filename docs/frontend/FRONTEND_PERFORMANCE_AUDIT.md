# Frontend Performance Audit

**Test Environment:** Local macOS workstation, Next.js 14.2.35 production build (`next build`).

## Exact Production Bundle Metrics (from `next build`)

| Route | Route JS | First Load JS |
|---|---|---|
| Shared baseline (all routes) | — | **87.3 kB** |
| `/` | 640 B | 128 kB |
| `/_not-found` | 875 B | 88.2 kB |
| `/login` | 2.43 kB | 132 kB |
| `/custody` | 2.64 kB | 150 kB |
| `/analytics` | 3.59 kB | 151 kB |
| `/intake` | 3.62 kB | 151 kB |
| `/portal` | 2.94 kB | 151 kB |
| `/admin` | 1.74 kB | 153 kB |
| `/cases/[id]` *(dynamic)* | 942 B | 157 kB |
| `/approvals` | 2.24 kB | 158 kB |
| `/my-work` | 2.52 kB | 158 kB |
| `/cases` & `/queues` | 292 B | 165 kB |
| `/dashboard` | 6.27 kB | 168 kB |

## Engineering Practices Applied
- **Zero new heavy runtime libraries** (inline SVG icons replace full icon packs; CSS custom properties avoid CSS-in-JS runtime).
- **Route-based code splitting** via Next.js App Router (every route stays ≤168 kB First Load JS).
- **No optimistic updates** on authoritative administrative actions.
- **Recommended next optimization when scaling beyond 1,000+ cases**: add server-side pagination, debounced API search, and table row virtualization (`@tanstack/react-virtual` OSS evaluation).
- **Not yet measured**: Live Core Web Vitals (LCP, INP, CLS) over throttled network against live PostgreSQL + API server.
