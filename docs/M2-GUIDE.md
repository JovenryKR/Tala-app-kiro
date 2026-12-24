# TUGON M2: Dashboard UI

**Version:** 0.1-M2 · **Date:** 21 December 2026 · **Status:** Complete, mock data ready

## What M2 delivers

### 1. Dashboard Header

- **TUGON wordmark** with subtitle "Legal Services Monitoring Dashboard"
- **User menu** showing name, office, roles
- **As of date selector** to view cases on a chosen date
- **Sign out button**
- Sticky header with pink gradient background (spec colours)

### 2. Category Cards (8 cards)

**W1–W7 services + Task Tracker:**

| # | Service | Icon |
|---|---|---|
| 1 | Agreements & Legal Instruments | 📋 |
| 2 | Hospital Administrative Requests | 🏥 |
| 3 | Authority to Engage in Private Practice | 👨‍⚕️ |
| 4 | Communications & Correspondence | ✉️ |
| 5 | Fact-Finding & Document Submission | 🔍 |
| 6 | Legal Affairs & Investigations | 🔒 (Restricted) |
| 7 | Ordinances, Resolutions & EOs | 📜 |
| 8 | Task Tracker | ✅ |

**Each card shows:**
- Open count
- Overdue count (highlighted in red)
- Selection state (deep rose for selected, pastel pink for others)
- Responsive: 4-column on mobile (375px), 8-column on desktop (1280px)

### 3. Process Lane

Horizontal workflow showing each step:
- Step name, acting role, target duration
- Open cases per step
- **Bottleneck indicator**: Most overdue step highlighted in red
- Horizontal scroll on mobile

### 4. Case List (Searchable)

**Features:**
- Search by reference, subject, or owner
- Sortable columns: Reference, Subject, Step, Status
- Status badges: open, escalated, closed, archived
- Timeliness indicators: 🔴 overdue, 🟡 due soon, 🟢 on time
- Expandable rows with inline record view

### 5. Case Record (Inline Expandable)

When expanded, shows:
- **Key information**: Letter type, owner, current step, due date
- **Location**: Held by, destination
- **History**: Collapsible timeline of events (submitted, registered, cleared, signed, released, etc.)
- **Close button** to collapse

---

## Layout (Responsive)

### Mobile (375px)

```
┌─────────────────┐
│ TUGON           │
│ <user> <logout> │
├─────────────────┤
│ 📋 🏥 👨 ✉️      │  (4-column grid)
│ 🔍 🔒 📜 ✅      │
├─────────────────┤
│ Process Lane    │
│ (scrolls →)     │
├─────────────────┤
│ Cases (search)  │
│ LS-2026-0001 ▶  │
│ LS-2026-0002 ▼  │
│ ├─ Details...   │
│ LS-2026-0003 ▶  │
└─────────────────┘
```

### Desktop (1280px)

```
┌─────────────────────────────────────────┐
│ TUGON              Jane Manager <logout> │
│ Legal Services Monitoring Dashboard      │
├─────────────────────────────────────────┤
│ 📋 🏥 👨 ✉️ 🔍 🔒 📜 ✅                   │  (8-column grid)
├─────────────────────────────────────────┤
│ Process Lane: Review → Prepare → Endorse│
│ (5 steps, no scroll)                    │
├─────────────────────────────────────────┤
│ Cases (search box)                      │
│ ┌─────────────────────────────────────┐ │
│ │ Ref │ Subject │ Step │ Status │ 🔽 │ │
│ ├─────────────────────────────────────┤ │
│ │LS26 │MOA City │Review│ 🔴 Overdue│▶ │ │
│ ├─────────────────────────────────────┤ │
│ │ [expanded row with full details]    │ │
│ ├─────────────────────────────────────┤ │
│ │LS27 │MOU Prov │Coord │ 🟡 Due soon│▶ │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

---

## Accessibility (T17)

### Keyboard Navigation

| Key | Action |
|---|---|
| **Tab** | Move focus through interactive elements |
| **Shift+Tab** | Move focus backwards |
| **Enter** / **Space** | Expand/collapse category or case |
| **Escape** | Close expanded record |
| **↑ ↓** | Navigate case list (optional, Playwright handles) |

### Screen Reader

- `role="banner"` on header
- `role="tablist"` on category cards with `role="tab"`
- `aria-selected="true/false"` on selected category
- `role="table"` with proper `<thead>`, `<tbody>`, `<th scope="col">`
- `aria-label` on all buttons and interactive elements
- `aria-expanded` on expandable rows

### Visual

- **Focus outline**: 3px solid tugon-rose with 2px offset
- **Colour contrast**: 4.5:1 for normal text (WCAG AA)
- **Status indicators**: Always paired with text, not colour alone
  - 🔴 Red = Overdue
  - 🟡 Amber = Due soon
  - 🟢 Green = On time
- **Touch targets**: Min 44px on mobile

### Responsive

- **375px (mobile)**: 4-column grid, single-column form, horizontal table scroll
- **1280px (desktop)**: 8-column grid, full-width table
- **Typography**: Clamp font sizes for smooth scaling

---

## Components (React/TypeScript)

| Component | Purpose | Accessibility |
|---|---|---|
| `Header` | Logo, user menu, sign out | role="banner" |
| `CategoryCard` | Individual service card | role="tab", aria-selected |
| `CategoryTabs` | 8-card grid/flex | role="tablist" |
| `ProcessLane` | Workflow steps | role="region", aria-label |
| `CaseRecord` | Expandable record | Collapsible sections, role="region" |
| `CaseList` | Searchable table | role="table", proper thead/tbody |

---

## Running M2 locally

### Prerequisites (from M1)

```bash
# PostgreSQL running
brew services start postgresql@15

# Backend running
cd tugon-app
npm run dev              # Backend on :3000
```

### Frontend setup

```bash
cd tugon-app/src/frontend
npm install
npm run dev             # Frontend on :3001
```

### Open in browser

```
http://localhost:3001/dashboard
```

### Verify responsiveness

**Browser DevTools:**
- Ctrl+Shift+M to toggle device mode
- Set to 375px wide (mobile) and test layout
- Set to 1280px wide (desktop) and verify full grid

### Manual accessibility check

**Keyboard navigation:**
```
1. Click in page
2. Press Tab repeatedly → focus should move through:
   - Header sign-out button
   - Category cards (all 8)
   - Case list search box
   - Each case row
3. Press Enter on a case → record expands inline
4. Press Escape → record closes
```

**Screen reader (macOS VoiceOver):**
```
1. Cmd+F5 to enable VoiceOver
2. VoiceOver+Right Arrow to navigate
3. Verify header is announced with role
4. Verify categories announced as "tab, unselected/selected"
5. Verify case table rows are announced with status and indicators
```

---

## Mock data

Dashboard uses MOCK_CATEGORIES, MOCK_STEPS, and MOCK_CASES (see dashboard/page.tsx).

**To replace with real data (M3+):**
1. Create API client (`src/frontend/lib/api.ts`)
2. Add `useEffect` to fetch cases/tasks from `/cases` endpoint
3. Display empty state if no cases
4. Show loading spinner while fetching

---

## Tests (T17)

Accessibility testing with Playwright (after frontend deployed):

```bash
npm run test:e2e -- accessibility
```

**Checks:**
- Keyboard Tab through all interactive elements
- Enter/Space expands records
- Escape closes records
- Screen reader announces ARIA labels correctly
- Layout correct at 375px and 1280px
- Focus outline visible on all interactive elements
- Color contrast 4.5:1 or better
- Status indicators use icon + text

---

## Known limitations (M2)

- **Mock data only** — no real API integration yet (M3+)
- **No pagination** — shows all cases (fixture is small)
- **No filtering** — letter type filter UI stubbed only
- **No sorting** — columns are view-only
- **No real "As of date" logic** — displays but doesn't recalculate
- **No Task Tracker details** — tab 8 shows same layout as W1-W7
- **No real authentication** — assumed logged-in user

---

## What's next (M3)

After M2 is verified:

1. **Letter composer** — UI to write, preview, submit letters
2. **PDF rendering** — Save and print A4 and Long formats
3. **Letter totals** — Monthly/yearly/all-years counters
4. **API integration** — Replace mock data with real `/cases` endpoint
5. **Authentication** — Redirect to login if not authenticated

---

## Git log

```
(next commit)  M2: Dashboard UI - header, cards, process lane, case list
```
