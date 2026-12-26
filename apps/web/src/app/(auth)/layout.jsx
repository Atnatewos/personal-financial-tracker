/**
 * @file apps/web/src/app/(auth)/layout.jsx
 *
 * Shared layout for /login and /register — brand from `appConfig.branding`,
 * gradient endpoint from `theme.colors.accentDark`.
 */

import { appConfig } from '@babi/shared/config';
import { theme } from '@babi/shared/config';

export default function AuthLayout({ children }) {
  const { branding } = appConfig;
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background: `radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--color-accent) 14%, transparent), transparent 60%), var(--color-bg)`,
      }}
    >
      <div
        className="w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        <div className="mb-6 text-center">
          <div
            className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${theme.colors.electric}, ${theme.colors.accentDark})`,
            }}
          >
            <span className="font-heading font-bold text-2xl italic text-white">
              {branding.mark}
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl mt-3">
            <span style={{ color: 'var(--color-text)' }}>{branding.title} </span>
            <span style={{ color: 'var(--color-accent)' }}>{branding.titleAccent}</span>
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
            {branding.tagline}
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}