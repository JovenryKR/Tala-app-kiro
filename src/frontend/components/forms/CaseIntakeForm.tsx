'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CATEGORIES, DEMO_PERSONAS, OFFICES } from '@/lib/mockData';
import { useTugonStore } from '@/lib/store';
import { CategoryCode, Priority, SpAuthorityState } from '@/lib/types';
import { Card, CardHeader } from '../ui/Card';
import { Button } from '../ui/Button';
import { AlertTriangleIcon, CheckCircleIcon, LockIcon } from '../ui/Icons';

/**
 * Guided Transaction Intake & Receiving Form (/intake)
 * Features conditional category fields (W1 SP authority, W4 reply tracking, W6 member roster),
 * real-time duplicate detection, and server-authoritative control number confirmation.
 */
export function CaseIntakeForm() {
  const router = useRouter();
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const createCase = useTugonStore((s) => s.createCase);

  const [categoryCode, setCategoryCode] = useState<CategoryCode>('W4');
  const [letterTypeCode, setLetterTypeCode] = useState('09');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [originatingOffice, setOriginatingOffice] = useState(OFFICES[1].name);
  const [destinationOffice, setDestinationOffice] = useState(OFFICES[2].name);
  const [priority, setPriority] = useState<Priority>('normal');
  const [spAuthorityApplies, setSpAuthorityApplies] = useState<SpAuthorityState>('unknown');
  const [requiresReply, setRequiresReply] = useState(false);
  const [memberUserIds, setMemberUserIds] = useState<string[]>(['user-manager', 'user-counsel']);
  const [attachmentName, setAttachmentName] = useState('');
  const [error, setError] = useState('');
  const [createdRef, setCreatedRef] = useState<{ id: string; reference: string } | null>(null);

  const duplicateMatches = useMemo(() => {
    const q = subject.trim().toLowerCase();
    if (q.length < 6) return [];
    return cases
      .filter(
        (c) =>
          c.categoryCode !== 'W6' &&
          c.subject.toLowerCase().includes(q.slice(0, 14))
      )
      .slice(0, 3);
  }, [cases, subject]);

  if (!session) return null;

  const isLiaison = session.activeRole === 'liaison';
  const allowedCategories = CATEGORIES.filter((c) =>
    isLiaison ? c.code !== 'W6' : true
  );

  const selectedCategoryMeta = CATEGORIES.find((c) => c.code === categoryCode);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setError('Enter a clear transaction subject.');
      return;
    }
    setError('');

    const created = createCase({
      categoryCode,
      letterTypeCode,
      letterTypeName: `${letterTypeCode} ${selectedCategoryMeta?.shortName || 'Document'}`,
      subject: subject.trim(),
      description: description.trim() || 'Registered via TUGON Intake & Receiving.',
      originatingOffice,
      destinationOffice,
      priority,
      spAuthorityApplies: categoryCode === 'W1' ? spAuthorityApplies : undefined,
      requiresReply: categoryCode === 'W4' || categoryCode === 'W3' ? requiresReply : undefined,
      memberUserIds: categoryCode === 'W6' ? memberUserIds : undefined,
    });

    setCreatedRef({ id: created.id, reference: created.reference });
  };

  if (createdRef) {
    return (
      <Card className="max-w-2xl mx-auto p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-status-green-bg border border-status-green-border text-status-green flex items-center justify-center mx-auto">
          <CheckCircleIcon className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-ink">Transaction Registered</h1>
          <p className="text-xs text-ink-muted mt-1">
            Authoritative control number issued (server-unique per T01):
          </p>
          <div className="mt-2 font-mono text-2xl font-semibold text-accent tabular-nums">
            {createdRef.reference}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button variant="primary" onClick={() => router.push(`/cases/${createdRef.id}`)}>
            Open case record
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setCreatedRef(null);
              setSubject('');
              setDescription('');
            }}
          >
            Register another
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">
          Intake & Transaction Registration
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Control numbers (`LS-YYYY-NNNN`) and working-day deadlines are generated automatically. Duplicate subjects trigger warnings before submission.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Register incoming transaction"
          subtitle="Fields adapt dynamically based on the selected W1–W7 service category"
        />
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-control border border-status-red-border bg-status-red-bg text-xs text-status-red"
            >
              <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="intake-cat" className="block text-xs font-medium text-ink mb-1">
                Service category *
              </label>
              <select
                id="intake-cat"
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value as CategoryCode)}
                className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink focus:border-accent focus:outline-none"
              >
                {allowedCategories.map((cat) => (
                  <option key={cat.code} value={cat.code}>
                    {cat.code} — {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="intake-type" className="block text-xs font-medium text-ink mb-1">
                Letter type code
              </label>
              <input
                id="intake-type"
                type="text"
                value={letterTypeCode}
                onChange={(e) => setLetterTypeCode(e.target.value)}
                className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-xs font-mono text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="intake-subject" className="block text-xs font-medium text-ink mb-1">
              Transaction subject *
            </label>
            <input
              id="intake-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Concise institutional subject line"
              className="w-full h-10 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink focus:border-accent focus:outline-none"
            />
            {duplicateMatches.length > 0 && (
              <div className="mt-2 p-3 rounded-control border border-status-amber-border bg-status-amber-bg text-xs text-status-amber space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangleIcon className="w-3.5 h-3.5" />
                  <span>Possible duplicate transaction detected</span>
                </div>
                {duplicateMatches.map((m) => (
                  <div key={m.id} className="text-2xs text-ink-secondary pl-5">
                    <span className="font-mono font-medium">{m.reference}</span> — {m.subject}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="intake-origin" className="block text-xs font-medium text-ink mb-1">
                Originating office
              </label>
              <select
                id="intake-origin"
                value={originatingOffice}
                onChange={(e) => setOriginatingOffice(e.target.value)}
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
              >
                {OFFICES.map((o) => (
                  <option key={o.id} value={o.name}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="intake-dest" className="block text-xs font-medium text-ink mb-1">
                Destination office
              </label>
              <select
                id="intake-dest"
                value={destinationOffice}
                onChange={(e) => setDestinationOffice(e.target.value)}
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
              >
                {OFFICES.map((o) => (
                  <option key={o.id} value={o.name}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="intake-prio" className="block text-xs font-medium text-ink mb-1">
                Priority
              </label>
              <select
                id="intake-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Conditional: W1 SP Authority */}
          {categoryCode === 'W1' && (
            <div className="p-3.5 rounded-control border border-line bg-subtle/40 space-y-2">
              <div className="text-xs font-semibold text-ink">
                SP Authority Applicability (Ruling N1)
              </div>
              <select
                aria-label="SP authority applicability"
                value={spAuthorityApplies}
                onChange={(e) => setSpAuthorityApplies(e.target.value as SpAuthorityState)}
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
              >
                <option value="unknown">Unknown (blocks signing until Legal confirms)</option>
                <option value="confirmed">SP authority required</option>
                <option value="not_applicable">Not applicable</option>
              </select>
            </div>
          )}

          {/* Conditional: W4 / W3 Requires Reply */}
          {(categoryCode === 'W4' || categoryCode === 'W3') && (
            <label className="flex items-center gap-2.5 p-3 rounded-control border border-line bg-subtle/40 text-xs text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={requiresReply}
                onChange={(e) => setRequiresReply(e.target.checked)}
                className="rounded accent-[var(--accent-primary)]"
              />
              <span>Requires reply or delivery receipt confirmation before closure (T07)</span>
            </label>
          )}

          {/* Conditional: W6 Membership Roster */}
          {categoryCode === 'W6' && (
            <div className="p-3.5 rounded-control border border-status-restricted-border bg-status-restricted-bg space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-status-restricted">
                <LockIcon className="w-3.5 h-3.5" />
                <span>Restricted W6 Initial Member Roster (T09)</span>
              </div>
              <p className="text-2xs text-ink-secondary">
                Only checked personnel (plus you) can see this case exists, its subject, or its counts.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {DEMO_PERSONAS.filter((p) => !['liaison', 'tech_admin', 'requester'].includes(p.roles[0])).map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={memberUserIds.includes(p.id)}
                      onChange={() =>
                        setMemberUserIds((prev) =>
                          prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        )
                      }
                      className="rounded accent-[var(--accent-primary)]"
                    />
                    <span>{p.fullName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="intake-desc" className="block text-xs font-medium text-ink mb-1">
              Summary & intake notes
            </label>
            <textarea
              id="intake-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-control border border-line-strong bg-surface text-xs text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="intake-file" className="block text-xs font-medium text-ink mb-1">
              Supporting packet attachment (optional · max 50 MB per D05 demo setting)
            </label>
            <input
              id="intake-file"
              type="file"
              onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
              className="text-xs text-ink-secondary"
            />
            {attachmentName && (
              <p className="text-2xs text-ink-muted mt-1">Selected: {attachmentName}</p>
            )}
          </div>

          <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
            <span className="text-2xs text-ink-muted">
              Target SLA: {selectedCategoryMeta?.defaultTargetDays ?? 5} working days (excludes PH holidays)
            </span>
            <Button type="submit" variant="primary" size="lg">
              Register & issue control number
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
