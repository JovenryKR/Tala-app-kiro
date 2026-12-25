export type AppearanceMode = 'light' | 'dark' | 'system';
export type AccentThemeId = 'rose' | 'navy' | 'sage' | 'slate' | 'amber';
export type DensityMode = 'comfortable' | 'compact';
export type ExperienceMode = 'simplified' | 'advanced';

export interface AccentThemeSpec {
  id: AccentThemeId;
  label: string;
  description: string;
  light: {
    primary: string;
    hover: string;
    soft: string;
    ink: string;
    border: string;
  };
  dark: {
    primary: string;
    hover: string;
    soft: string;
    ink: string;
    border: string;
  };
}

export const ACCENT_THEMES: AccentThemeSpec[] = [
  {
    id: 'rose',
    label: 'TUGON Rose',
    description: 'Default institutional identity (deep rose)',
    light: { primary: '#8a2c5e', hover: '#70224c', soft: '#fbeaf1', ink: '#ffffff', border: '#e6b8cd' },
    dark: { primary: '#d96ba2', hover: '#e587b6', soft: '#2e1925', ink: '#14080e', border: '#63314b' },
  },
  {
    id: 'navy',
    label: 'Civic Navy',
    description: 'Formal executive & legal registry blue',
    light: { primary: '#1e3a8a', hover: '#172d6b', soft: '#eff6ff', ink: '#ffffff', border: '#bfdbfe' },
    dark: { primary: '#7eb6ff', hover: '#9cc7ff', soft: '#13223b', ink: '#0b1628', border: '#26487d' },
  },
  {
    id: 'sage',
    label: 'Forest Sage',
    description: 'Calm, high-legibility institutional green',
    light: { primary: '#1e5631', hover: '#164024', soft: '#ecfdf3', ink: '#ffffff', border: '#b7e4c7' },
    dark: { primary: '#6dd39a', hover: '#8be0b0', soft: '#11261b', ink: '#091810', border: '#23593a' },
  },
  {
    id: 'slate',
    label: 'Judicial Slate',
    description: 'Neutral monochrome editorial focus',
    light: { primary: '#334155', hover: '#1e293b', soft: '#f1f5f9', ink: '#ffffff', border: '#cbd5e1' },
    dark: { primary: '#cbd5e1', hover: '#e2e8f0', soft: '#1e2430', ink: '#0f172a', border: '#475569' },
  },
  {
    id: 'amber',
    label: 'Bronze Amber',
    description: 'Warm archival ochre for extended reading',
    light: { primary: '#8c4a03', hover: '#6e3a02', soft: '#fef6e7', ink: '#ffffff', border: '#f3d29b' },
    dark: { primary: '#f6b756', hover: '#f9c97a', soft: '#2d200c', ink: '#1c1204', border: '#6d4a13' },
  },
];

export const SEMANTIC_STATUS_COLORS = {
  light: {
    canvas: '#f7f8fa',
    surface: '#ffffff',
    ink: '#161922',
    muted: '#525b6c',
    overdue: { ink: '#b42318', bg: '#fef3f2' },
    duesoon: { ink: '#9a5b00', bg: '#fffaeb' },
    ontime: { ink: '#2f6b45', bg: '#ecfdf3' },
    restricted: { ink: '#6b21a8', bg: '#faf5ff' },
    info: { ink: '#1d4ed8', bg: '#eff6ff' },
  },
  dark: {
    canvas: '#0f1115',
    surface: '#171a21',
    ink: '#f1f3f7',
    muted: '#9ca5b8',
    overdue: { ink: '#f97066', bg: '#2d1414' },
    duesoon: { ink: '#fdb022', bg: '#2b200d' },
    ontime: { ink: '#6ce9a6', bg: '#10261b' },
    restricted: { ink: '#d8b4fe', bg: '#251535' },
    info: { ink: '#84caff', bg: '#11223a' },
  },
} as const;

export interface UIPreferences {
  appearance: AppearanceMode;
  accent: AccentThemeId;
  density: DensityMode;
  experience: ExperienceMode;
  sidebarCollapsed: boolean;
  emailDigests: boolean;
  soundAlerts: boolean;
}

export const DEFAULT_UI_PREFERENCES: UIPreferences = {
  appearance: 'light',
  accent: 'rose',
  density: 'comfortable',
  experience: 'advanced',
  sidebarCollapsed: false,
  emailDigests: true,
  soundAlerts: false,
};

const PREFS_KEY = 'tugon_ui_preferences_v1';

export function loadPreferences(): UIPreferences {
  if (typeof window === 'undefined') return DEFAULT_UI_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_UI_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UIPreferences>;
    return {
      ...DEFAULT_UI_PREFERENCES,
      ...parsed,
    };
  } catch {
    return DEFAULT_UI_PREFERENCES;
  }
}

export function savePreferences(prefs: UIPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage quota or privacy mode fallback — ignore silently
  }
}

export function applyPreferencesToDOM(prefs: UIPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-accent', prefs.accent);
  root.setAttribute('data-density', prefs.density);

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark =
    prefs.appearance === 'dark' || (prefs.appearance === 'system' && prefersDark);

  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

/**
 * WCAG 2.1/2.2 relative luminance & contrast ratio calculator
 * Used directly by automated accessibility contract tests.
 */
export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
