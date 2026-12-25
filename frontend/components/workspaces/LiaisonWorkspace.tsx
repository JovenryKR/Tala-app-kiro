'use client';

import React, { useState } from 'react';
import { useTugonStore } from '@/lib/store';
import { getVisibleTransmittals } from '@/lib/permissions';
import { Card, CardHeader, StatTile } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { LockIcon, QrCodeIcon, TruckIcon } from '../ui/Icons';

/**
 * Liaison Dispatch & Custody Workspace
 * Strictly enforces Ruling 3.1 (Sealed W6 Envelope):
 * Liaison sees ONLY TR-YYYY-NNNNN, destination office, and delivery status — NEVER LS-YYYY-NNNN, subject, or counts.
 */
export function LiaisonWorkspace() {
  const session = useTugonStore((s) => s.session);
  const transmittals = useTugonStore((s) => s.transmittals);
  const cases = useTugonStore((s) => s.cases);
  const recordReceipt = useTugonStore((s) => s.recordTransmittalReceipt);

  const [receiptTargetId, setReceiptTargetId] = useState<string | null>(null);
  const [receivedPages, setReceivedPages] = useState(1);
  const [signature, setSignature] = useState('');
  const [notes, setNotes] = useState('');

  if (!session) return null;

  const visible = getVisibleTransmittals(
    session.user,
    session.activeRole,
    transmittals,
    cases
  );
  const inTransit = visible.filter((t) => t.status === 'in_transit');
  const received = visible.filter((t) => t.status === 'received');
  const partial = visible.filter((t) => t.status === 'partial');
  const activeTarget = visible.find((t) => t.id === receiptTargetId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">
          Dispatch, Routing & Custody
        </h1>
        <p className="text-xs text-ink-muted mt-0.5">
          QR-tracked physical handovers and receiving acknowledgments. Sealed W6 envelopes mask confidential metadata (Ruling 3.1).
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatTile label="In transit" value={inTransit.length} tone="accent" />
        <StatTile label="Verified receipts" value={received.length} tone="ontime" />
        <StatTile label="Partial / deficiency (T12)" value={partial.length} tone={partial.length > 0 ? 'overdue' : 'ontime'} />
      </div>

      <Card>
        <CardHeader
          title="Transmittal manifests"
          subtitle="Verify destination office and page count upon physical receipt (T11, T12)"
        />
        <div className="divide-y divide-line">
          {visible.map((tr) => (
            <div key={tr.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                    {tr.reference}
                  </span>
                  <span
                    className={`text-2xs px-2 py-0.5 rounded border capitalize font-medium ${
                      tr.status === 'received'
                        ? 'bg-status-green-bg border-status-green-border text-status-green'
                        : tr.status === 'partial'
                          ? 'bg-status-red-bg border-status-red-border text-status-red'
                          : 'bg-status-info-bg border-status-info-border text-status-info'
                    }`}
                  >
                    {tr.status.replace('_', ' ')}
                  </span>
                  {tr.isMaskedForPrivacy && (
                    <span className="inline-flex items-center gap-1 text-2xs px-2 py-0.5 rounded border border-status-restricted-border bg-status-restricted-bg text-status-restricted font-medium">
                      <LockIcon className="w-3 h-3" /> Sealed envelope
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-ink-secondary">
                  <TruckIcon className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                  <span>
                    {tr.fromOffice} → <strong>{tr.destinationOffice}</strong>
                  </span>
                </div>

                {/* Strictly hide case reference and subject when masked (Ruling 3.1) */}
                {!tr.isMaskedForPrivacy && tr.caseReference ? (
                  <div className="text-2xs text-ink-muted">
                    Matter <span className="font-mono">{tr.caseReference}</span> — {tr.caseSubject}
                  </div>
                ) : (
                  <div className="text-2xs text-ink-muted italic">
                    Contents and case identifier restricted per Ruling 3.1.
                  </div>
                )}

                <div className="flex items-center gap-2 text-2xs text-ink-muted font-mono">
                  <QrCodeIcon className="w-3.5 h-3.5" />
                  <span>{tr.qrPayload}</span>
                  <span className="font-sans">· {tr.expectedPages} expected page(s)</span>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                {tr.status === 'in_transit' ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setReceiptTargetId(tr.id);
                      setReceivedPages(tr.expectedPages);
                      setSignature('');
                      setNotes('');
                    }}
                  >
                    Record receipt
                  </Button>
                ) : (
                  <div className="text-right text-2xs text-ink-muted">
                    <div>Received: {tr.receivedPages}/{tr.expectedPages} pages</div>
                    {tr.receiptSignature && (
                      <div className="text-ink-secondary mt-0.5">{tr.receiptSignature}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {activeTarget && (
        <Modal
          open
          onClose={() => setReceiptTargetId(null)}
          title={`Confirm receipt — ${activeTarget.reference}`}
          subtitle={`Destination: ${activeTarget.destinationOffice}`}
          maxWidth="md"
          footer={
            <>
              <Button variant="secondary" onClick={() => setReceiptTargetId(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={!signature.trim()}
                onClick={() => {
                  recordReceipt(activeTarget.id, receivedPages, signature.trim(), notes.trim());
                  setReceiptTargetId(null);
                }}
              >
                Submit verified receipt
              </Button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div>
              <label htmlFor="receipt-pages" className="block font-medium text-ink mb-1">
                Pages counted (expected {activeTarget.expectedPages})
              </label>
              <input
                id="receipt-pages"
                type="number"
                min={0}
                max={activeTarget.expectedPages + 50}
                value={receivedPages}
                onChange={(e) => setReceivedPages(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-ink tabular-nums"
              />
              {receivedPages < activeTarget.expectedPages && (
                <p className="text-2xs text-status-red mt-1">
                  Partial receipt detected: a deficiency notice will be logged automatically (T12).
                </p>
              )}
            </div>
            <div>
              <label htmlFor="receipt-sig" className="block font-medium text-ink mb-1">
                Receiver printed name & timestamp *
              </label>
              <input
                id="receipt-sig"
                type="text"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="e.g. M. Velasco — 25 Dec 2026 10:15"
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-ink"
              />
            </div>
            <div>
              <label htmlFor="receipt-notes" className="block font-medium text-ink mb-1">
                Condition / remarks
              </label>
              <textarea
                id="receipt-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 rounded-control border border-line-strong bg-surface text-ink"
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
