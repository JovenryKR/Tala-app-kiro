'use client';

import React, { useState } from 'react';
import { useTugonStore } from '@/lib/store';
import { getVisibleCases } from '@/lib/permissions';
import { Card, CardHeader } from '../ui/Card';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/Badge';
import { PlusIcon, ShieldIcon } from '../ui/Icons';
import { CategoryCode } from '@/lib/types';

/**
 * Provisional Authorized Requester Portal (/portal)
 * Strictly isolates internal notes, W6 cases, and operational queues.
 */
export function RequesterPortal() {
  const session = useTugonStore((s) => s.session);
  const cases = useTugonStore((s) => s.cases);
  const createCase = useTugonStore((s) => s.createCase);

  const [subject, setSubject] = useState('');
  const [categoryCode, setCategoryCode] = useState<CategoryCode>('W4');
  const [description, setDescription] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  if (!session) return null;

  const myRequests = getVisibleCases(session.user, session.activeRole, cases);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    const created = createCase({
      categoryCode,
      letterTypeCode: categoryCode === 'W4' ? '09' : '04',
      letterTypeName: categoryCode === 'W4' ? '09 Response Letter' : '04 Admin Request',
      subject: subject.trim(),
      description: description.trim() || 'Submitted via Authorized Requester Portal.',
      originatingOffice: 'HDMP Clinical Units',
      destinationOffice: 'HDMP Legal Services',
      priority: 'normal',
    });
    setSubmittedRef(created.reference);
    setSubject('');
    setDescription('');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-start gap-3 p-3.5 rounded-card border border-status-info-border bg-status-info-bg text-xs text-status-info">
        <ShieldIcon className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Provisional Portal:</strong> Only your submitted requests and public status milestones are displayed. Internal comments, routing discussions, and confidential records are never exposed.
        </span>
      </div>

      <div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">Service Request Portal</h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Submit new requests and track processing status for your office.
        </p>
      </div>

      <Card>
        <CardHeader title="Submit a new service request" subtitle="Control numbers are issued automatically upon registration" />
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {submittedRef && (
            <div role="status" className="p-3 rounded-control border border-status-green-border bg-status-green-bg text-xs text-status-green">
              Request received. Your tracking control number is <strong className="font-mono">{submittedRef}</strong>.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="req-subject" className="block text-xs font-medium text-ink mb-1">
                Request subject *
              </label>
              <input
                id="req-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the document or legal assistance needed"
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
              />
            </div>
            <div>
              <label htmlFor="req-cat" className="block text-xs font-medium text-ink mb-1">
                Service type
              </label>
              <select
                id="req-cat"
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value as CategoryCode)}
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
              >
                <option value="W4">Correspondence / Memo</option>
                <option value="W2">Hospital Admin Inquiry</option>
                <option value="W1">Agreement Review</option>
                <option value="W3">Private Practice Request</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-desc" className="block text-xs font-medium text-ink mb-1">
              Details & context
            </label>
            <textarea
              id="req-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include relevant dates, prior memo numbers, or clarification requests"
              className="w-full p-3 rounded-control border border-line-strong bg-surface text-xs text-ink"
            />
          </div>

          <Button type="submit" variant="primary" leftIcon={<PlusIcon className="w-3.5 h-3.5" />}>
            Submit request
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader title="My submitted requests" subtitle={`${myRequests.length} request(s)`} />
        <div className="divide-y divide-line">
          {myRequests.length === 0 ? (
            <p className="p-5 text-xs text-ink-muted">You have not submitted any requests yet.</p>
          ) : (
            myRequests.map((c) => (
              <div key={c.id} className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-xs font-semibold text-accent tabular-nums">
                    {c.reference}
                  </div>
                  <div className="text-sm font-medium text-ink mt-0.5">{c.subject}</div>
                  <div className="text-2xs text-ink-muted mt-0.5">
                    Status: {c.requesterVisibleStatus || c.currentStepLabel}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
