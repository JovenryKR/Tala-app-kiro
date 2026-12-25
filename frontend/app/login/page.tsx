'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DEMO_PERSONAS, OFFICES } from '@/lib/mockData';
import { ROLE_DEFINITIONS } from '@/lib/permissions';
import { useTugonStore } from '@/lib/store';
import { loginWithApi, parseApiError } from '@/lib/api';
import { RoleCode } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { AlertTriangleIcon, LockIcon, ShieldIcon } from '@/components/ui/Icons';

export default function LoginPage() {
  const router = useRouter();
  const hydrate = useTugonStore((s) => s.hydrate);
  const hydrated = useTugonStore((s) => s.hydrated);
  const loginDemoPersona = useTugonStore((s) => s.loginDemoPersona);
  const loginWithLiveSession = useTugonStore((s) => s.loginWithLiveSession);

  const [officeId, setOfficeId] = useState(OFFICES[0].code);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!hydrated) hydrate();
  }, [hydrated, hydrate]);

  const handleLiveLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await loginWithApi(username.trim(), password, officeId);
      const validRoles = (result.user.roles || ['legal_researcher']).filter(
        (r): r is RoleCode => r in ROLE_DEFINITIONS
      );
      const activeRole: RoleCode = validRoles[0] || 'legal_researcher';
      loginWithLiveSession({
        user: {
          id: result.user.id,
          username: result.user.username,
          email: result.user.email,
          fullName: result.user.fullName,
          title: ROLE_DEFINITIONS[activeRole].label,
          officeId: result.user.officeId,
          officeName:
            OFFICES.find((o) => o.id === result.user.officeId)?.name || 'HDMP Legal Services',
          roles: validRoles.length > 0 ? validRoles : [activeRole],
        },
        activeRole,
        token: result.token,
        isDemoMode: false,
        authenticatedAt: new Date().toISOString(),
      });
      router.push(ROLE_DEFINITIONS[activeRole].defaultRoute);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = (personaId: string) => {
    loginDemoPersona(personaId);
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId)!;
    router.push(ROLE_DEFINITIONS[persona.roles[0]].defaultRoute);
  };

  return (
    <main id="main-content" className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      <div className="lg:w-[460px] shrink-0 bg-surface border-b lg:border-b-0 lg:border-r border-line p-6 sm:p-10 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-md bg-accent text-accent-ink font-bold text-base flex items-center justify-center">
              T
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-ink leading-none">TUGON</h1>
              <p className="text-xs text-ink-muted mt-1">
                HDMP Legal Services & Administrative Monitoring
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-semibold text-ink tracking-tight">
              Sign in to your workspace
            </h2>
            <p className="text-xs text-ink-secondary mt-1.5 leading-relaxed">
              Your available navigation, records, and actions are strictly governed by your verified institutional authority.
            </p>
          </div>

          <form onSubmit={handleLiveLogin} className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-control border border-status-red-border bg-status-red-bg text-xs text-status-red"
              >
                <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-office" className="block text-xs font-medium text-ink mb-1.5">
                Office
              </label>
              <select
                id="login-office"
                value={officeId}
                onChange={(e) => setOfficeId(e.target.value)}
                className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-sm text-ink focus:border-accent focus:outline-none"
              >
                {OFFICES.map((office) => (
                  <option key={office.id} value={office.code}>
                    {office.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="login-username" className="block text-xs font-medium text-ink mb-1.5">
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. jane_manager"
                className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-ink mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Sign in with server auth
            </Button>
          </form>
        </div>

        <div className="mt-8 pt-4 border-t border-line flex items-start gap-2 text-2xs text-ink-muted leading-relaxed">
          <LockIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Server-enforced authorization, immutable audit logs, and W6 restricted-access isolation protect every record.
          </span>
        </div>
      </div>

      <div className="flex-1 p-6 sm:p-10 flex flex-col justify-center">
        <div className="max-w-3xl mx-auto w-full space-y-5">
          <div className="flex items-start gap-3 p-3.5 rounded-card border border-status-amber-border bg-status-amber-bg">
            <ShieldIcon className="w-4 h-4 text-status-amber shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-status-amber">
                Local Demo Mode — Role-Based Workspace Evaluation
              </div>
              <p className="text-2xs text-ink-secondary mt-0.5 leading-relaxed">
                Select any synthetic persona below to explore TUGON&apos;s role-specific workspaces without a running PostgreSQL backend. All records are fictional and marked as Demo Mode.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DEMO_PERSONAS.map((persona) => {
              const primaryRole = ROLE_DEFINITIONS[persona.roles[0]];
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => handleDemoSignIn(persona.id)}
                  className="text-left p-4 bg-surface border border-line rounded-card shadow-subtle hover:border-accent hover:bg-accent-soft/20 transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-accent">
                        {primaryRole.label}
                      </span>
                      {persona.roles.length > 1 && (
                        <span className="text-2xs px-1.5 py-0.5 rounded bg-subtle border border-line text-ink-muted">
                          Multi-role
                        </span>
                      )}
                      {persona.isProvisional && (
                        <span className="text-2xs px-1.5 py-0.5 rounded bg-status-info-bg border border-status-info-border text-status-info">
                          Provisional
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-ink mt-1.5">
                      {persona.fullName}
                    </div>
                    <div className="text-2xs text-ink-muted mt-0.5">
                      {primaryRole.workspaceTitle}
                    </div>
                  </div>
                  <p className="text-2xs text-ink-secondary leading-relaxed">
                    {primaryRole.workspaceDescription}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
