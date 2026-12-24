'use client';
import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentTone = 'plum' | 'indigo' | 'teal' | 'slate';
export type DensityMode = 'comfortable' | 'compact';

const KEY = 'tala-prefs-v1';

interface Prefs {
  theme: ThemeMode;
  accent: AccentTone;
  density: DensityMode;
}

const DEFAULTS: Prefs = { theme: 'light', accent: 'plum', density: 'comfortable' };

function applyPrefs(p: Prefs) {
  const root = document.documentElement;
  root.dataset.theme = p.theme;
  root.dataset.accent = p.accent;
  root.dataset.density = p.density;
}

function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      accent: parsed.accent === 'indigo' || parsed.accent === 'teal' || parsed.accent === 'slate' ? parsed.accent : 'plum',
      density: parsed.density === 'compact' ? 'compact' : 'comfortable',
    };
  } catch {
    return DEFAULTS;
  }
}

export function Preferences() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);

  useEffect(() => {
    const initial = readPrefs();
    setPrefs(initial);
    applyPrefs(initial);
  }, []);

  function update(patch: Partial<Prefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    applyPrefs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore storage quota errors */
    }
  }

  return (
    <div className="prefs stack" style={{ gap: 8 }}>
      <div>
        <span className="lab">Appearance</span>
        <div className="seg" role="group" aria-label="Appearance mode">
          <button type="button" className={prefs.theme === 'light' ? 'seg-on' : ''} aria-pressed={prefs.theme === 'light'} onClick={() => update({ theme: 'light' })}>Light</button>
          <button type="button" className={prefs.theme === 'dark' ? 'seg-on' : ''} aria-pressed={prefs.theme === 'dark'} onClick={() => update({ theme: 'dark' })}>Dark</button>
        </div>
      </div>
      <div>
        <span className="lab">Accent</span>
        <div className="seg" role="group" aria-label="Accent color">
          {([['plum', 'Rose'], ['indigo', 'Indigo'], ['teal', 'Teal'], ['slate', 'Slate']] as const).map(([k, label]) => (
            <button key={k} type="button" className={prefs.accent === k ? 'seg-on' : ''} aria-pressed={prefs.accent === k} onClick={() => update({ accent: k })}>{label}</button>
          ))}
        </div>
      </div>
      <div>
        <span className="lab">Density</span>
        <div className="seg" role="group" aria-label="Interface density">
          <button type="button" className={prefs.density === 'comfortable' ? 'seg-on' : ''} aria-pressed={prefs.density === 'comfortable'} onClick={() => update({ density: 'comfortable' })}>Comfortable</button>
          <button type="button" className={prefs.density === 'compact' ? 'seg-on' : ''} aria-pressed={prefs.density === 'compact'} onClick={() => update({ density: 'compact' })}>Compact</button>
        </div>
      </div>
    </div>
  );
}

