/**
 * @file apps/web/src/app/layout.jsx
 *
 * ROOT layout — MUST render <html> and <body>.
 * Next.js requires exactly one root layout at apps/web/src/app/layout.jsx.
 */

import './globals.css';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { I18nProvider } from '@/contexts/I18nContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { QueryCacheBootstrap } from '@/lib/queryCacheBootstrap';
import { OfflinePill } from '@/components/layout/OfflinePill';
import { PwaRegistrar } from '@/components/PwaRegistrar';
import { appConfig } from '@babi/shared/config';

export const metadata = {
  title: appConfig.branding.fullTitle,
  description: appConfig.branding.tagline,
  manifest: '/manifest.json',
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('babi_theme');
    var theme = stored === 'light' ? 'light' : 'dark';
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <meta name="theme-color" content="#071426" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Rajdhani:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <I18nProvider>
            <ToastProvider>
              <AuthProvider>
                <QueryCacheBootstrap />
                <PwaRegistrar />
                {children}
                <OfflinePill />
              </AuthProvider>
            </ToastProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
