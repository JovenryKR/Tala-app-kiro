import fs from 'fs';
import path from 'path';
import {
  ACCENT_THEMES,
  contrastRatio,
  SEMANTIC_STATUS_COLORS,
} from '../lib/theme';

describe('T17: Design system contrast, semantic HTML, and PWA contract', () => {
  test('All 5 user accent themes meet WCAG 2.2 AA (>= 4.5:1) in Light mode', () => {
    for (const theme of ACCENT_THEMES) {
      const btnContrast = contrastRatio(theme.light.ink, theme.light.primary);
      const textOnSurface = contrastRatio(
        theme.light.primary,
        SEMANTIC_STATUS_COLORS.light.surface
      );
      expect(btnContrast).toBeGreaterThanOrEqual(4.5);
      expect(textOnSurface).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('All 5 user accent themes meet WCAG 2.2 AA (>= 4.5:1) in Dark mode', () => {
    for (const theme of ACCENT_THEMES) {
      const btnContrast = contrastRatio(theme.dark.ink, theme.dark.primary);
      const textOnSurface = contrastRatio(
        theme.dark.primary,
        SEMANTIC_STATUS_COLORS.dark.surface
      );
      expect(btnContrast).toBeGreaterThanOrEqual(4.5);
      expect(textOnSurface).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('Locked semantic status tokens meet WCAG 2.2 AA (>= 4.5:1) on both Light & Dark', () => {
    const keys: Array<'overdue' | 'duesoon' | 'ontime' | 'restricted' | 'info'> = [
      'overdue',
      'duesoon',
      'ontime',
      'restricted',
      'info',
    ];
    for (const k of keys) {
      const lightRatio = contrastRatio(
        SEMANTIC_STATUS_COLORS.light[k].ink,
        SEMANTIC_STATUS_COLORS.light[k].bg
      );
      const darkRatio = contrastRatio(
        SEMANTIC_STATUS_COLORS.dark[k].ink,
        SEMANTIC_STATUS_COLORS.dark[k].bg
      );
      expect(lightRatio).toBeGreaterThanOrEqual(4.5);
      expect(darkRatio).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('Primary and muted text meet WCAG 2.2 AA contrast on canvas and surface', () => {
    expect(
      contrastRatio(SEMANTIC_STATUS_COLORS.light.ink, SEMANTIC_STATUS_COLORS.light.surface)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(SEMANTIC_STATUS_COLORS.light.muted, SEMANTIC_STATUS_COLORS.light.surface)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(SEMANTIC_STATUS_COLORS.dark.ink, SEMANTIC_STATUS_COLORS.dark.surface)
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(SEMANTIC_STATUS_COLORS.dark.muted, SEMANTIC_STATUS_COLORS.dark.surface)
    ).toBeGreaterThanOrEqual(4.5);
  });

  test('Data tables do NOT use role="presentation" (semantic HTML regression guard)', () => {
    const caseListSrc = fs.readFileSync(
      path.join(__dirname, '../components/CaseList.tsx'),
      'utf-8'
    );
    const dataTableSrc = fs.readFileSync(
      path.join(__dirname, '../components/views/DataTableView.tsx'),
      'utf-8'
    );
    const caseListTableTag = caseListSrc.match(/<table[^>]*>/)?.[0] ?? '';
    const dataTableTag = dataTableSrc.match(/<table[^>]*>/)?.[0] ?? '';
    expect(caseListTableTag).not.toBe('');
    expect(dataTableTag).not.toBe('');
    expect(caseListTableTag).not.toContain('role="presentation"');
    expect(dataTableTag).not.toContain('role="presentation"');
    expect(caseListSrc).toContain('scope="col"');
    expect(dataTableSrc).toContain('scope="col"');
  });

  test('Color is not the sole status indicator (TimelinessBadge pairs icon + text label)', () => {
    const badgeSrc = fs.readFileSync(
      path.join(__dirname, '../components/ui/Badge.tsx'),
      'utf-8'
    );
    expect(badgeSrc).toContain("label: 'Overdue'");
    expect(badgeSrc).toContain("label: 'Due soon'");
    expect(badgeSrc).toContain("label: 'On time'");
    expect(badgeSrc).toContain('AlertTriangleIcon');
  });

  test('PWA manifest.json is valid and declares standalone display + icon', () => {
    const manifestPath = path.join(__dirname, '../public/manifest.json');
    const raw = fs.readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(raw) as {
      name: string;
      short_name: string;
      display: string;
      start_url: string;
      icons: Array<{ src: string }>;
    };
    expect(manifest.short_name).toBe('TUGON');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/dashboard');
    expect(manifest.icons.length).toBeGreaterThan(0);
  });
});
