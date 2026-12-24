/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Semantic surface & text tokens (CSS variable driven)
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        elevated: 'var(--bg-elevated)',
        line: 'var(--border-hairline)',
        'line-strong': 'var(--border-strong)',
        ink: 'var(--text-ink)',
        'ink-secondary': 'var(--text-secondary)',
        'ink-muted': 'var(--text-muted)',

        // Per-user customizable accent tokens
        accent: {
          DEFAULT: 'var(--accent-primary)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
          ink: 'var(--accent-ink)',
          border: 'var(--accent-border)',
        },

        // Preserved TUGON brand tokens (backward compatibility)
        'tugon-rose': 'var(--accent-primary)',
        'tugon-pink': 'var(--accent-soft)',
        'tugon-mint': '#2F6B45',
        'tugon-mint-bg': 'var(--status-ontime-bg)',

        // Locked semantic status tokens (never overridden by user accent theme)
        'status-red': 'var(--status-overdue-ink)',
        'status-red-bg': 'var(--status-overdue-bg)',
        'status-red-border': 'var(--status-overdue-border)',
        'status-amber': 'var(--status-duesoon-ink)',
        'status-amber-bg': 'var(--status-duesoon-bg)',
        'status-amber-border': 'var(--status-duesoon-border)',
        'status-green': 'var(--status-ontime-ink)',
        'status-green-bg': 'var(--status-ontime-bg)',
        'status-green-border': 'var(--status-ontime-border)',
        'status-restricted': 'var(--status-restricted-ink)',
        'status-restricted-bg': 'var(--status-restricted-bg)',
        'status-restricted-border': 'var(--status-restricted-border)',
        'status-info': 'var(--status-info-ink)',
        'status-info-bg': 'var(--status-info-bg)',
        'status-info-border': 'var(--status-info-border)',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"Inter"',
          '"Segoe UI"',
          'Roboto',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          '"SFMono-Regular"',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      spacing: {
        'density-y': 'var(--density-pad-y)',
        'density-x': 'var(--density-pad-x)',
        'row-h': 'var(--density-row-h)',
      },
      borderRadius: {
        card: '0.625rem', // 10px - restrained Apple HIG radius
        control: '0.5rem', // 8px
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(16, 24, 40, 0.04)',
        popover: '0 8px 24px -4px rgba(16, 24, 40, 0.12), 0 2px 6px -2px rgba(16, 24, 40, 0.06)',
        drawer: '-8px 0 32px -4px rgba(16, 24, 40, 0.12)',
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
    },
  },
  plugins: [],
};
