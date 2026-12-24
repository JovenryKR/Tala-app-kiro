import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ToastContainer } from '@/components/shell/ToastContainer';

export const metadata: Metadata = {
  title: 'TUGON — Legal Services & Administrative Monitoring',
  description:
    'Enterprise government administrative, legal operations, document custody, and institutional accountability platform for HDMP.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#8a2c5e',
  width: 'device-width',
  initialScale: 1,
};

const themeInitScript = `
(function() {
  try {
    var raw = localStorage.getItem('tugon_ui_preferences_v1');
    var prefs = raw ? JSON.parse(raw) : {};
    var root = document.documentElement;
    root.setAttribute('data-accent', prefs.accent || 'rose');
    root.setAttribute('data-density', prefs.density || 'comfortable');
    var mode = prefs.appearance || 'light';
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (mode === 'dark' || (mode === 'system' && prefersDark)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
