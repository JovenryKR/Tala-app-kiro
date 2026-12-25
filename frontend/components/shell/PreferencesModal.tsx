'use client';

import React from 'react';
import { useTugonStore } from '@/lib/store';
import { ACCENT_THEMES, AppearanceMode, DensityMode, ExperienceMode } from '@/lib/theme';
import { Modal } from '../ui/Modal';
import { LockIcon, MoonIcon, SunIcon } from '../ui/Icons';

export function PreferencesModal() {
  const open = useTugonStore((s) => s.preferencesModalOpen);
  const setOpen = useTugonStore((s) => s.setPreferencesModalOpen);
  const prefs = useTugonStore((s) => s.preferences);
  const update = useTugonStore((s) => s.updatePreferences);

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Appearance & Preferences"
      subtitle="Personalize your workspace without affecting semantic status colors or institutional permissions."
      maxWidth="lg"
    >
      <div className="space-y-6">
        {/* Appearance */}
        <div>
          <label className="block text-xs font-semibold text-ink mb-2">Appearance</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Light', icon: <SunIcon className="w-4 h-4" /> },
                { id: 'dark', label: 'Dark', icon: <MoonIcon className="w-4 h-4" /> },
                { id: 'system', label: 'System', icon: null },
              ] as Array<{ id: AppearanceMode; label: string; icon: React.ReactNode }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ appearance: opt.id })}
                className={`flex items-center justify-center gap-2 h-10 rounded-control border text-xs font-medium transition-colors ${
                  prefs.appearance === opt.id
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-surface text-ink-secondary hover:bg-subtle'
                }`}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Accent theme */}
        <div>
          <label className="block text-xs font-semibold text-ink mb-2">
            Personal accent theme
          </label>
          <p className="text-2xs text-ink-muted mb-3">
            All presets are WCAG 2.2 AA contrast-verified. Overdue, Due Soon, On Time, and W6 Restricted colors remain locked for safety.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ACCENT_THEMES.map((theme) => {
              const selected = prefs.accent === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => update({ accent: theme.id })}
                  className={`flex items-center gap-3 p-3 rounded-control border text-left transition-colors ${
                    selected
                      ? 'border-accent bg-accent-soft/50'
                      : 'border-line bg-surface hover:bg-subtle'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: theme.light.primary }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-ink">{theme.label}</div>
                    <div className="text-2xs text-ink-muted truncate">{theme.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Density */}
        <div>
          <label className="block text-xs font-semibold text-ink mb-2">Content density</label>
          <div className="grid grid-cols-2 gap-2">
            {(['comfortable', 'compact'] as DensityMode[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => update({ density: d })}
                className={`p-3 rounded-control border text-left transition-colors ${
                  prefs.density === d
                    ? 'border-accent bg-accent-soft/50'
                    : 'border-line bg-surface hover:bg-subtle'
                }`}
              >
                <div className="text-xs font-semibold text-ink capitalize">{d}</div>
                <div className="text-2xs text-ink-muted mt-0.5">
                  {d === 'comfortable'
                    ? 'Balanced whitespace for daily reading & mobile touch.'
                    : 'Higher table density for rapid queue triage.'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Experience mode */}
        <div>
          <label className="block text-xs font-semibold text-ink mb-2">
            Progressive complexity preference
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['simplified', 'advanced'] as ExperienceMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => update({ experience: m })}
                className={`p-3 rounded-control border text-left transition-colors ${
                  prefs.experience === m
                    ? 'border-accent bg-accent-soft/50'
                    : 'border-line bg-surface hover:bg-subtle'
                }`}
              >
                <div className="text-xs font-semibold text-ink capitalize">{m}</div>
                <div className="text-2xs text-ink-muted mt-0.5">
                  {m === 'simplified'
                    ? 'Focused actions and fewer toolbar controls.'
                    : 'Full filtering, bulk controls, and multi-view tabs.'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Notification preferences */}
        <div className="pt-4 border-t border-line space-y-2.5">
          <div className="text-xs font-semibold text-ink">Notification rules</div>
          <label className="flex items-center justify-between gap-3 p-2.5 rounded-control border border-line bg-subtle/40 text-xs text-ink-secondary">
            <span className="flex items-center gap-2">
              <LockIcon className="w-3.5 h-3.5 text-ink-muted" />
              Mandatory escalations & deadline warnings
            </span>
            <input type="checkbox" checked disabled className="rounded" aria-label="Mandatory escalations always enabled" />
          </label>
          <label className="flex items-center justify-between gap-3 p-2.5 rounded-control border border-line text-xs text-ink-secondary cursor-pointer">
            <span>Daily email digest of open assignments</span>
            <input
              type="checkbox"
              checked={prefs.emailDigests}
              onChange={(e) => update({ emailDigests: e.target.checked })}
              className="rounded accent-[var(--accent-primary)]"
            />
          </label>
        </div>
      </div>
    </Modal>
  );
}
