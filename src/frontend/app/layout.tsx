import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TUGON - Legal Services Monitoring',
  description: 'Document monitoring system for HDMP Legal Services',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        <main id="main-content">{children}</main>
      </body>
    </html>
  );
}
