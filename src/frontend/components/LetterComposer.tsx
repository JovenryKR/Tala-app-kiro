'use client';

import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface LetterTemplate {
  id: string;
  code: string;
  name: string;
  category_code: string;
}

interface LetterComposerProps {
  caseId: string;
  categoryCode: string;
  caseReference: string;
  onClose: () => void;
  onSuccess: (letter: any) => void;
}

export default function LetterComposer({
  caseId,
  categoryCode,
  caseReference,
  onClose,
  onSuccess,
}: LetterComposerProps) {
  const [templates, setTemplates] = useState<LetterTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [customMessage, setCustomMessage] = useState('');
  const [recipientOffices, setRecipientOffices] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load templates on mount
  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const response = await axios.get(`/templates?categoryCode=${categoryCode}`);
        setTemplates(response.data.data || []);
        if (response.data.data && response.data.data.length > 0) {
          setSelectedTemplate(response.data.data[0].code);
        }
      } catch (err) {
        setError('Failed to load templates');
      }
    };

    loadTemplates();
  }, [categoryCode]);

  const handleCompose = async () => {
    if (!selectedTemplate || recipientOffices.length === 0) {
      setError('Please select a template and at least one recipient office');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/letters', {
        caseId,
        templateCode: selectedTemplate,
        customMessage: customMessage || undefined,
        recipientOfficeIds: recipientOffices,
      });

      onSuccess(response.data.data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to compose letter');
    } finally {
      setLoading(false);
    }
  };

  const toggleRecipient = (officeId: string) => {
    setRecipientOffices((prev) =>
      prev.includes(officeId) ? prev.filter((id) => id !== officeId) : [...prev, officeId]
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-white to-pink-50 border-b border-pink-200 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Compose Letter</h2>
              <p className="text-sm text-gray-600 mt-1">Case: {caseReference}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Template Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Letter Template *
            </label>
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-tugon-rose"
              disabled={loading}
            >
              <option value="">Select template...</option>
              {templates.map((t) => (
                <option key={t.id} value={t.code}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Custom Message */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Custom Message (optional)
            </label>
            <textarea
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Add any additional message to include in the letter..."
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-tugon-rose"
              disabled={loading}
            />
          </div>

          {/* Recipients */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Recipient Offices * (at least one required)
            </label>
            <div className="space-y-2 bg-gray-50 p-4 rounded-lg">
              {/* Mock office list - in real app would fetch from API */}
              {[
                { id: 'office-1', name: 'HDMP Legal Division' },
                { id: 'office-2', name: 'HDMP Administrative' },
                { id: 'office-3', name: 'Provincial Government Archives' },
              ].map((office) => (
                <label key={office.id} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recipientOffices.includes(office.id)}
                    onChange={() => toggleRecipient(office.id)}
                    className="w-4 h-4 rounded border-gray-300"
                    disabled={loading}
                  />
                  <span className="text-sm text-gray-700">{office.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleCompose}
            className="px-6 py-2 rounded-lg bg-tugon-rose text-white font-medium hover:bg-rose-700 disabled:opacity-50"
            disabled={loading || !selectedTemplate || recipientOffices.length === 0}
          >
            {loading ? 'Composing...' : 'Compose & Send'}
          </button>
        </div>
      </div>
    </div>
  );
}
