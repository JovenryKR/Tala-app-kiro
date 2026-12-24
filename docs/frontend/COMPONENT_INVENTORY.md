# Component Inventory

| Category | Component | Path | Responsibility |
|---|---|---|---|
| **UI Primitives** | `Icons` | `components/ui/Icons.tsx` | 35+ crisp inline 1.6px stroke SVG icons (zero external icon pack cost) |
| | `Button` | `components/ui/Button.tsx` | Variants (`primary`, `secondary`, `subtle`, `ghost`, `danger`), loading state, ≥44px mobile height |
| | `Badge` | `components/ui/Badge.tsx` | `TimelinessBadge` (icon+text), `StatusBadge`, `PriorityBadge`, `RestrictedBadge`, `RoleBadge` |
| | `Card`, `CardHeader`, `StatTile` | `components/ui/Card.tsx` | Restrained container surfaces and KPI tiles with definition tooltips |
| | `Modal`, `ConfirmDialog` | `components/ui/Modal.tsx` | Focus-aware `role="dialog"` with consequence lists for authoritative actions |
| | `Drawer` | `components/ui/Drawer.tsx` | Slide-over contextual panel with Escape handling |
| | `EmptyState`, `Skeleton`, `LoadingRows` | `components/ui/Feedback.tsx` | Clear empty, loading, and recovery states |
| **Application Shell** | `AppShell`, `Sidebar`, `TopBar` | `components/shell/` | Collapsible nav, mobile drawer, route guard, role switcher |
| | `CommandPalette` | `components/shell/CommandPalette.tsx` | Permission-filtered `⌘K` search & navigation |
| | `NotificationDrawer` | `components/shell/NotificationDrawer.tsx` | Categorized notices; mandatory escalations locked |
| | `PreferencesModal` | `components/shell/PreferencesModal.tsx` | Appearance, 5 accents, density, simplified/advanced toggle |
| | `HelpModal` | `components/shell/HelpModal.tsx` | Shortcuts cheat sheet & searchable institutional glossary |
| | `ConnectivityBanner`, `ToastContainer` | `components/shell/` | Offline notice, Demo Mode banner, `aria-live` toasts |
| **Work Items** | `CaseWorkbench`, `CaseDetailDrawer` | `components/work-items/` | Unified 3-part record workspace (tabs + right authority panel) |
| | `ProcessLane` | `components/ProcessLane.tsx` | Horizontal workflow stage lane with bottleneck highlight |
| | `LetterComposer` | `components/LetterComposer.tsx` | Template composer, A4/Long print preview, QR placeholder |
| **Views & Forms** | `QueueWorkspace`, `DataTableView`, `KanbanBoardView`, `CalendarView`, `WorkloadView` | `components/views/` | Single-source-of-truth multi-view engine & saved views |
| | `CaseIntakeForm` | `components/forms/CaseIntakeForm.tsx` | Conditional intake form with duplicate detection |
| **Workspaces** | `ExecutiveWorkspace`, `SupervisionWorkspace`, `LegalOperationsWorkspace`, `RecordsWorkspace`, `LiaisonWorkspace`, `PersonnelMyWork`, `ReviewApprovalWorkspace`, `AdminWorkspace`, `RequesterPortal` | `components/workspaces/` | Dedicated role-driven operational workspaces |
| **Legacy-Compat** | `Header`, `CategoryCard`, `CategoryTabs`, `CaseList`, `CaseRecord` | `components/` | Upgraded to semantic tokens & WCAG AA without breaking imports |
