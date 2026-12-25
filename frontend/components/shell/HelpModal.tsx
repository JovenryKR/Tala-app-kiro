'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';

const SHORTCUTS = [
  { keys: '⌘K / Ctrl+K', action: 'Open global search & command palette' },
  { keys: '?', action: 'Open help & keyboard shortcuts' },
  { keys: 'Escape', action: 'Close open dialog, drawer, or search' },
  { keys: 'Tab / Shift+Tab', action: 'Navigate interactive controls in logical order' },
  { keys: 'Enter / Space', action: 'Activate buttons, rows, or toggle panels' },
];

const GLOSSARY = [
  {
    term: 'Accountable Owner vs. Assignee vs. Custodian',
    desc: 'Owner holds overall responsibility for the matter; Assignee executes the current step; Custodian physically or digitally holds the active document packet.',
  },
  {
    term: 'W4 Initialing (Ruling N4)',
    desc: 'Admin Head initials correspondence drafts before Manager signature. Legal Researchers who drafted the document cannot clear their own work.',
  },
  {
    term: 'W1 SP Authority (Ruling N1)',
    desc: 'Legal agreements require explicit confirmation of whether Sangguniang Panlalawigan authority applies. "Unknown" blocks signing and closure.',
  },
  {
    term: 'W6 Sealed Envelope (Ruling 3.1)',
    desc: 'Liaison officers carrying sealed W6 envelopes see only the transmittal reference (TR-YYYY-NNNNN), destination office, and delivery status — never the case reference or subject.',
  },
  {
    term: 'W7 Turnover vs. Enactment (Ruling 7.1)',
    desc: 'Recording focal turnover completes TUGON handoff, while legislative enactment/adoption remains tracked as a separate follow-through step.',
  },
];

export function HelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filteredGlossary = GLOSSARY.filter(
    (g) => !q || g.term.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q)
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Help, Shortcuts & Institutional Guide"
      subtitle="Quick reference for TUGON workflows, terminology, and keyboard controls"
      maxWidth="lg"
    >
      <div className="space-y-5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search institutional rules or terminology…"
          className="w-full h-9 px-3 rounded-control border border-line bg-surface text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />

        <div>
          <h3 className="text-xs font-semibold text-ink mb-2">Keyboard shortcuts</h3>
          <div className="border border-line rounded-control divide-y divide-line">
            {SHORTCUTS.map((s) => (
              <div key={s.keys} className="flex items-center justify-between gap-4 px-3 py-2 text-xs">
                <span className="text-ink-secondary">{s.action}</span>
                <kbd className="px-2 py-0.5 font-mono text-2xs bg-subtle border border-line rounded text-ink shrink-0">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-ink mb-2">Key institutional rules</h3>
          <div className="space-y-2">
            {filteredGlossary.map((g) => (
              <div key={g.term} className="p-3 rounded-control border border-line bg-subtle/40">
                <div className="text-xs font-semibold text-ink">{g.term}</div>
                <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{g.desc}</p>
              </div>
            ))}
            {filteredGlossary.length === 0 && (
              <p className="text-xs text-ink-muted">No matching topics.</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
