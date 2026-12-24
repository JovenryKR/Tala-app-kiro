'use client';
import { useState } from 'react';

export type HistoryGroup = 'workflow' | 'letters' | 'paper' | 'tasks';
export interface HistoryItem {
  id: string;
  group: HistoryGroup;
  text: string;
  meta: string;
  highlight?: boolean;
}

const LABELS: [HistoryGroup, string][] = [
  ['workflow', 'Workflow'],
  ['letters', 'Letters'],
  ['paper', 'Paper'],
  ['tasks', 'Tasks'],
];

export function HistoryFilter({ items }: { items: HistoryItem[] }) {
  const [filter, setFilter] = useState<'all' | HistoryGroup>('all');
  const counts = {
    workflow: items.filter(i => i.group === 'workflow').length,
    letters: items.filter(i => i.group === 'letters').length,
    paper: items.filter(i => i.group === 'paper').length,
    tasks: items.filter(i => i.group === 'tasks').length,
  };
  const visible = filter === 'all' ? items : items.filter(i => i.group === filter);
  const available = LABELS.filter(([k]) => counts[k] > 0);

  return (
    <div className="stack" style={{ gap: 10 }}>
      {available.length > 1 && (
        <div className="seg" role="group" aria-label="Filter history">
          <button
            type="button"
            className={filter === 'all' ? 'seg-on' : ''}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            All ({items.length})
          </button>
          {available.map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={filter === k ? 'seg-on' : ''}
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {label} ({counts[k]})
            </button>
          ))}
        </div>
      )}
      <ol className="line">
        {visible.map(e => (
          <li key={e.id} style={e.highlight ? { borderColor: 'var(--pri)' } : undefined}>
            {e.text}
            <small>{e.meta}</small>
          </li>
        ))}
      </ol>
    </div>
  );
}
