# Frontend Decision Log

| ID | Decision | Rationale | Reversibility |
|---|---|---|---|
| **FD-01** | Keep Next.js 14 + React 18 + Tailwind + Zustand without adding paid or new runtime packages | Preserves zero-cost constraint, existing build scripts, and lean bundle (`87.3 kB` shared) | Reversible |
| **FD-02** | Build bespoke inline SVG icon library (`components/ui/Icons.tsx`) | Eliminates network installs, avoids emoji UI chrome, enforces consistent stroke weight | Reversible |
| **FD-03** | Default to Apple-HIG-inspired neutral palette with TUGON Rose (`#8a2c5e`) default accent + 4 AA-verified presets | Preserves institutional brand identity while enabling accessible personalization without breaking semantic colors | Reversible |
| **FD-04** | Dual-mode API integration (Live Server Auth + labeled Local Demo Mode) | Allows end-to-end UX validation without running PostgreSQL while never misrepresenting synthetic records as live server data | Reversible |
| **FD-05** | Separate `src/frontend/jest.config.cjs` from backend `jest.config.js` | Lets frontend tests use DOM libs cleanly without disturbing backend Node test suites | Reversible |
| **FD-06** | Fix backend `req.auth`, `passwordHash`, and `roles.code` join defects alongside minimal read endpoints (`GET /auth/me`, `GET /cases`, `GET /dashboard/summary`) | Least-disruptive compatibility repair so real backend integration works as designed | Low-risk bugfix |
| **FD-07** | Place `requester` portal behind explicit "Provisional" banner | Clearly marks feature pending institutional approval (D08) without blocking design review | Reversible |
