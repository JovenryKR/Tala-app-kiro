'use client';

import React, { useEffect, useState } from 'react';
import { LETTER_TEMPLATES, OFFICES } from '@/lib/mockData';
import { composeLetterViaApi, fetchTemplatesFromApi } from '@/lib/api';
import { useTugonStore } from '@/lib/store';
import { CategoryCode, LetterTemplateMeta } from '@/lib/types';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { AlertTriangleIcon, PrinterIcon, QrCodeIcon } from './ui/Icons';

interface LetterComposerProps {
  caseId: string;
  categoryCode: string;
  caseReference: string;
  onClose: () => void;
  onSuccess: (letter: unknown) => void;
}

/**
 * Accessible Letter & Official Correspondence Composer
 * Supports A4 and Legal (8.5×13") paper previews, QR notice, and version tracking (T05).
 */
export default function LetterComposer({
  caseId,
  categoryCode,
  caseReference,
  onClose,
  onSuccess,
}: LetterComposerProps) {
  const session = useTugonStore((s) => s.session);
  const saveLetterVersion = useTugonStore((s) => s.saveLetterVersion);
  const pushToast = useTugonStore((s) => s.pushToast);

  const [templates, setTemplates] = useState<LetterTemplateMeta[]>(() =>
    LETTER_TEMPLATES.filter((t) => t.categoryCode === categoryCode || categoryCode === 'ALL')
  );
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [customBody, setCustomBody] = useState('');
  const [changeNote, setChangeNote] = useState('');
  const [paperSize, setPaperSize] = useState<'A4' | 'Long'>('A4');
  const [recipientOfficeIds, setRecipientOfficeIds] = useState<string[]>([OFFICES[1].id]);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const localMatches = LETTER_TEMPLATES.filter((t) => t.categoryCode === categoryCode);
    const fallback = localMatches.length > 0 ? localMatches : LETTER_TEMPLATES;

    if (session && !session.isDemoMode) {
      fetchTemplatesFromApi(categoryCode)
        .then((remote) => {
          if (!active) return;
          if (Array.isArray(remote) && remote.length > 0) {
            const mapped: LetterTemplateMeta[] = remote.map((r) => ({
              code: r.code,
              name: r.name,
              categoryCode: (r.category_code || categoryCode) as CategoryCode,
              paperDefault: 'A4',
              bodyTemplate: r.body_template || '',
            }));
            setTemplates(mapped);
            setSelectedCode(mapped[0].code);
            setCustomBody(
              mapped[0].bodyTemplate
                .replace(/\{\{case_reference\}\}/g, caseReference)
                .replace(/\{\{date\}\}/g, new Date().toLocaleDateString('en-PH'))
            );
            return;
          }
          setTemplates(fallback);
          setSelectedCode(fallback[0].code);
          setCustomBody(
            fallback[0].bodyTemplate
              .replace(/\{\{case_reference\}\}/g, caseReference)
              .replace(/\{\{date\}\}/g, new Date().toLocaleDateString('en-PH'))
          );
        })
        .catch(() => {
          if (!active) return;
          setTemplates(fallback);
          setSelectedCode(fallback[0].code);
          setCustomBody(
            fallback[0].bodyTemplate
              .replace(/\{\{case_reference\}\}/g, caseReference)
              .replace(/\{\{date\}\}/g, new Date().toLocaleDateString('en-PH'))
          );
        });
    } else {
      setTemplates(fallback);
      setSelectedCode(fallback[0].code);
      setPaperSize(fallback[0].paperDefault);
      setCustomBody(
        fallback[0].bodyTemplate
          .replace(/\{\{case_reference\}\}/g, caseReference)
          .replace(/\{\{date\}\}/g, new Date().toLocaleDateString('en-PH'))
      );
    }

    return () => {
      active = false;
    };
  }, [categoryCode, caseReference, session]);

  const handleTemplateChange = (code: string) => {
    setSelectedCode(code);
    const tpl = templates.find((t) => t.code === code);
    if (tpl) {
      setPaperSize(tpl.paperDefault);
      setCustomBody(
        tpl.bodyTemplate
          .replace(/\{\{case_reference\}\}/g, caseReference)
          .replace(/\{\{date\}\}/g, new Date().toLocaleDateString('en-PH'))
      );
    }
  };

  const toggleOffice = (id: string) => {
    setRecipientOfficeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!selectedCode) {
      setError('Select a letter template.');
      return;
    }
    if (!customBody.trim()) {
      setError('Letter body cannot be empty (Decision D04 count definition).');
      return;
    }
    if (recipientOfficeIds.length === 0) {
      setError('Select at least one recipient office.');
      return;
    }

    setLoading(true);
    setError('');

    const chosenTemplate = templates.find((t) => t.code === selectedCode);

    try {
      if (session && !session.isDemoMode) {
        const result = await composeLetterViaApi({
          caseId,
          templateCode: selectedCode,
          customMessage: customBody,
          recipientOfficeIds,
        });
        onSuccess(result);
        pushToast({
          tone: 'success',
          title: 'Letter saved to server',
          description: `Generated PDF version for ${caseReference}.`,
        });
      } else {
        saveLetterVersion(caseId, {
          documentId: `LSR-${caseReference.slice(3)}`,
          title: chosenTemplate?.name || 'Official Correspondence',
          letterType: chosenTemplate?.name || selectedCode,
          status: 'awaiting_clearance',
          authorId: session?.user.id || 'user-researcher',
          authorName: session?.user.fullName || 'Drafter',
          paperSize,
          body: customBody,
          changeNote: changeNote.trim() || 'Saved via Letter Composer — awaiting fresh clearance.',
        });
        onSuccess({ caseId, templateCode: selectedCode, status: 'awaiting_clearance' });
      }
      onClose();
    } catch {
      setError('Failed to save letter. Verify server connectivity or retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Compose Official Letter"
      subtitle={`Matter ${caseReference} · Saving a new version supersedes prior clearance (T05)`}
      maxWidth="2xl"
      footer={
        <>
          <Button
            variant="ghost"
            leftIcon={<PrinterIcon className="w-3.5 h-3.5" />}
            onClick={() => setShowPreview((v) => !v)}
          >
            {showPreview ? 'Edit draft' : 'Preview print layout'}
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            loading={loading}
            disabled={!selectedCode || recipientOfficeIds.length === 0}
          >
            Save version & route for clearance
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-control border border-status-red-border bg-status-red-bg text-xs text-status-red"
          >
            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!showPreview ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="composer-template" className="block text-xs font-medium text-ink mb-1.5">
                  Template
                </label>
                <select
                  id="composer-template"
                  value={selectedCode}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink focus:border-accent focus:outline-none"
                >
                  {templates.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="composer-paper" className="block text-xs font-medium text-ink mb-1.5">
                  Paper format (D03)
                </label>
                <select
                  id="composer-paper"
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as 'A4' | 'Long')}
                  className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="Long">Long (8.5 × 13 in)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="composer-body" className="block text-xs font-medium text-ink mb-1.5">
                Correspondence body
              </label>
              <textarea
                id="composer-body"
                rows={8}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                className="w-full p-3 rounded-control border border-line-strong bg-surface text-xs text-ink font-sans leading-relaxed focus:border-accent focus:outline-none"
              />
              <p className="text-2xs text-ink-muted mt-1">
                Notice: Electronic review is not a legally valid digital signature until approved institutional signing controls are active.
              </p>
            </div>

            <div>
              <label htmlFor="composer-note" className="block text-xs font-medium text-ink mb-1.5">
                Revision note (optional)
              </label>
              <input
                id="composer-note"
                type="text"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="e.g. Updated citations per supervisor feedback"
                className="w-full h-9 px-3 rounded-control border border-line-strong bg-surface text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-ink mb-2">
                Recipient offices (at least one required)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OFFICES.map((office) => (
                  <label
                    key={office.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-control border border-line bg-subtle/40 text-xs text-ink-secondary cursor-pointer hover:bg-subtle"
                  >
                    <input
                      type="checkbox"
                      checked={recipientOfficeIds.includes(office.id)}
                      onChange={() => toggleOffice(office.id)}
                      className="rounded accent-[var(--accent-primary)]"
                    />
                    <span>{office.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="border border-line-strong bg-white text-black rounded-card p-8 space-y-6 shadow-subtle print-surface">
            <div className="border-b-2 border-black pb-3 flex items-start justify-between">
              <div>
                <div className="text-xs font-semibold tracking-wide">
                  HDMP LEGAL SERVICES
                </div>
                <div className="text-[11px] text-gray-600">
                  Official Draft Specimen ({paperSize}) — Not yet signed
                </div>
              </div>
              <div className="text-right text-[11px] font-mono tabular-nums">
                <div>{caseReference}</div>
                <div>{new Date().toLocaleDateString('en-PH')}</div>
              </div>
            </div>

            <div className="whitespace-pre-wrap text-xs leading-relaxed min-h-[200px]">
              {customBody}
            </div>

            <div className="pt-6 border-t border-gray-300 flex items-end justify-between text-[10px] text-gray-600">
              <div className="flex items-center gap-2">
                <div className="w-12 h-12 border border-gray-400 flex items-center justify-center">
                  <QrCodeIcon className="w-7 h-7 text-gray-700" />
                </div>
                <div>
                  <div className="font-mono font-semibold text-black">
                    letter://{caseReference}
                  </div>
                  <div>Custody tracking QR placeholder</div>
                </div>
              </div>
              <div className="text-right">
                <div>Prepared by: {session?.user.fullName}</div>
                <div>Status: Awaiting clearance (unsigned draft)</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
