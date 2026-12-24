# Information Architecture & Navigation (Phase D)

## Navigation Groups (Permission-Filtered in `lib/permissions.ts`)

### Personal
- **Workspace Home** (`/dashboard`) — Role-dispatched default overview
- **My Work** (`/my-work`) — Personal assigned, unacknowledged, overdue, due-soon, and completed work
- **Request Portal** (`/portal`) — Requester role only

### Operations
- **Intake & Receiving** (`/intake`) — Records, Researcher, Liaison, Admin Head
- **Cases & Queues** (`/cases`, `/queues`) — Shared multi-view operational workbench
- **Reviews & Approvals** (`/approvals`) — Manager, Admin Head, Legal Counsel
- **Routing & Custody** (`/custody`) — Liaison, Records, Admin Head, Manager

### Management
- **Reports & Analytics** (`/analytics`) — Manager, Admin Head, Records

### Administration
- **System Administration** (`/admin`) — Tech Admin, Records

## Global Shell Utilities
- Collapsible sidebar with **Pinned** and **Recent** records (strictly W6-filtered).
- Sticky top utility bar with breadcrumbs, **Global Search / Command Palette (`⌘K`)**, permission-gated Quick Create, Active Role Context Switcher, Notification Center drawer, Preferences modal, Help/Shortcuts (`?`), and Sign Out.
- Unauthorized navigation items are omitted from the sidebar, search results, and protected by `AppShell` route guards.
