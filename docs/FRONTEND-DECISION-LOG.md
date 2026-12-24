# Frontend Decision Log

| Decision | Choice Made | Supporting Reference | Alternatives Considered | Trade-offs |
|---|---|---|---|---|
| Styling architecture | Centralized `:root` CSS custom properties in `src/app/globals.css` | Apple HIG, Web Vitals (zero runtime CSS-in-JS) | Tailwind CSS or CSS Modules | Preserves zero-dependency build and all existing selectors; requires disciplined class naming |
| Typography stack | Native Apple/Windows/Linux system font stack (`-apple-system`, `SF Pro Display/Text`, `Segoe UI`) | Apple HIG (Typography), Web Vitals (0 font CLS) | Self-hosting Montserrat/Inter WOFF2 | Zero network font overhead and instant rendering; slight OS-native variance |
| Inline action dismissal | Added `Cancel` button inside expanded `<details className="act">` in `ActionForm.tsx` | Nielsen Heuristic #3 (User Control & Freedom) | Modal dialogs for every action | Keeps page context and zero-JS `<details>` progressive enhancement while fixing the dismissal gap |
| Password toggle label | Used `aria-label="Show typed characters"` / `"Hide typed characters"` | WCAG 2.2 AA + Playwright `getByLabel` uniqueness | `aria-label="Show password"` | Prevents ambiguous substring match with `<label>Password</label>` |
| Pre-existing test mismatch | Left `seed/demo-accounts.json` (`Maria Lopez`) and `tests/e2e/screens.test.ts:25` (`Carmen Olivar`) untouched | Non-negotiable constraint: preserve user data & scope | Editing seed data or test expectations | Documented transparently in `FRONTEND-TEST-REPORT.md` |
