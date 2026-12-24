# Design System Specification (Phase E)

## Token Architecture (`app/globals.css` & `lib/theme.ts`)

### Neutral Surfaces (Light / Dark)
- Canvas: `#f7f8fa` / `#0f1115`
- Surface: `#ffffff` / `#171a21`
- Subtle: `#f0f2f6` / `#1f242e`
- Hairline border: `#e2e6ee` / `#2a303c`
- Primary ink: `#161922` / `#f1f3f7`
- Muted ink: `#525b6c` / `#9ca5b8`

### Per-User Accent Presets (All WCAG 2.2 AA `≥4.5:1` Verified)
1. **TUGON Rose** (Default): `#8a2c5e` (light) / `#d96ba2` (dark)
2. **Civic Navy**: `#1e3a8a` / `#7eb6ff`
3. **Forest Sage**: `#1e5631` / `#6dd39a`
4. **Judicial Slate**: `#334155` / `#cbd5e1`
5. **Bronze Amber**: `#8c4a03` / `#f6b756`

### Locked Semantic Status Colors (Never Overridden by Accent)
- **Overdue**: `#b42318` on `#fef3f2` (dark `#f97066` on `#2d1414`)
- **Due soon**: `#9a5b00` on `#fffaeb` (dark `#fdb022` on `#2b200d`)
- **On time**: `#2f6b45` on `#ecfdf3` (dark `#6ce9a6` on `#10261b`)
- **Restricted (W6)**: `#6b21a8` on `#faf5ff` (dark `#d8b4fe` on `#251535`)
- **Info**: `#1d4ed8` on `#eff6ff` (dark `#84caff` on `#11223a`)

### Density & Typography
- System sans stack (`-apple-system`, `SF Pro Text`, `Inter`, `Segoe UI`) with `tabular-nums` for control numbers, dates, and KPIs.
- **Comfortable** (default): `--density-row-h: 3rem`, `--density-pad-y: 0.75rem`.
- **Compact**: `--density-row-h: 2.375rem`, `--density-pad-y: 0.4375rem`.
- Focus ring: `2px solid var(--accent-primary)` with `2px` offset.
- Reduced motion: `@media (prefers-reduced-motion: reduce)` collapses transitions and animations.
