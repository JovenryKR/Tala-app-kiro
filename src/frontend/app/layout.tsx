import type { Metadata, Viewport } from 'next';
import './globals.css';
import './hdmp.css';
export const metadata: Metadata = { title: { default: 'TALA', template: '%s | TALA' }, description: 'Legal Services Monitoring Dashboard', robots: { index: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fff5f8' };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
