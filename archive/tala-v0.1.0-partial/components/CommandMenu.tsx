'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons.tsx';

interface SavedView {
  id: string;
  label: string;
  href: string;
}

const SAFE_PATHS = new Set(['/', '/letters', '/reports', '/inbox', '/intake', '/receive']);
const MAX_VIEWS = 12;

function readViews(key: string): SavedView[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is SavedView =>
        x && typeof x.id === 'string' && typeof x.label === 'string' && typeof x.href === 'string' &&
        SAFE_PATHS.has(x.href.split('?')[0]),
    );
  } catch {
    return [];
  }
}

function writeViews(key: string, views: SavedView[]) {
  try {
    localStorage.setItem(key, JSON.stringify(views));
  } catch {
    /* ignore storage quota errors */
  }
}

export function CommandMenu({
  links,
  userId,
  workspace,
}: {
  links: [string, string, boolean][];
  userId: string;
  workspace: string;
}) {
  const router = useRouter();
  const storageKey = `tala-views-v1:${userId}`;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'jump' | 'help'>('jump');
  const [query, setQuery] = useState('');
  const [views, setViews] = useState<SavedView[]>([]);
  const [viewName, setViewName] = useState('');
  const [canSave, setCanSave] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTab('jump');
        setOpen(v => !v);
      } else if (e.key === '?' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setTab('help');
        setOpen(true);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setViewName('');
      setViews(readViews(storageKey));
      setCanSave(SAFE_PATHS.has(window.location.pathname));
      if (tab === 'jump') setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, tab, storageKey]);

  const hasDash = links.some(([h]) => h === '/');
  const q = query.trim().toLowerCase();
  const pageItems = links
    .map(([href, label]) => ({ href, label }))
    .filter(i => i.label.toLowerCase().includes(q));
  const viewShortcuts = hasDash
    ? [
        { href: '/?s=tasks&state=open', label: 'Task Tracker — My open tasks' },
        { href: '/?s=tasks&view=board', label: 'Task Tracker — Board' },
        { href: '/?s=tasks&view=schedule', label: 'Task Tracker — Schedule' },
      ].filter(i => i.label.toLowerCase().includes(q))
    : [];
  const savedItems = views.filter(v => v.label.toLowerCase().includes(q));

  function saveCurrent() {
    if (!canSave) return;
    const label = viewName.trim();
    if (!label) return;
    const href = window.location.pathname + window.location.search;
    const next: SavedView[] = [
      { id: `${Date.now()}`, label: label.slice(0, 60), href },
      ...views.filter(v => v.href !== href),
    ].slice(0, MAX_VIEWS);
    setViews(next);
    writeViews(storageKey, next);
    setViewName('');
  }

  function removeView(id: string) {
    const next = views.filter(v => v.id !== id);
    setViews(next);
    writeViews(storageKey, next);
  }

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        className="pill cmd-trigger"
        onClick={() => { setTab('jump'); setOpen(true); }}
        title="Jump to page (⌘K / Ctrl+K)"
        aria-keyshortcuts="Meta+K Control+K"
      >
        <Icon name="search" size={18} />
        <span>Jump</span>
        <kbd className="kbd" aria-hidden="true">⌘K</kbd>
      </button>
      {open && (
        <div
          className="cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quick jump and help"
          onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="cmd-panel stack">
            <div className="row">
              <div className="seg grow" role="tablist" aria-label="Command menu tabs">
                <button
                  type="button"
                  role="tab"
                  className={tab === 'jump' ? 'seg-on' : ''}
                  aria-selected={tab === 'jump'}
                  onClick={() => setTab('jump')}
                >
                  Jump &amp; Saved Views
                </button>
                <button
                  type="button"
                  role="tab"
                  className={tab === 'help' ? 'seg-on' : ''}
                  aria-selected={tab === 'help'}
                  onClick={() => setTab('help')}
                >
                  Help &amp; Shortcuts
                </button>
              </div>
              <button type="button" className="btn quiet" onClick={() => setOpen(false)}>Close</button>
            </div>

            {tab === 'jump' ? (
              <div className="stack" style={{ gap: 12 }}>
                <div>
                  <label htmlFor="cmd-q" className="sr">Go to page or saved view</label>
                  <input
                    id="cmd-q"
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Filter permitted pages, views, or shortcuts…"
                  />
                </div>

                {canSave && (
                  <form
                    className="row"
                    onSubmit={e => { e.preventDefault(); saveCurrent(); }}
                  >
                    <label htmlFor="cmd-save" className="sr">Save current view name</label>
                    <input
                      id="cmd-save"
                      type="text"
                      className="grow"
                      maxLength={60}
                      value={viewName}
                      onChange={e => setViewName(e.target.value)}
                      placeholder="Bookmark current filters (e.g. Overdue W4)"
                    />
                    <button type="submit" className="btn" disabled={!viewName.trim()}>Save current view</button>
                  </form>
                )}

                {savedItems.length > 0 && (
                  <div>
                    <p className="cmd-section">Saved views (this browser only)</p>
                    <ul className="plain" aria-label="Saved views">
                      {savedItems.map(v => (
                        <li key={v.id} className="cmd-row">
                          <button type="button" className="cmd-item" onClick={() => go(v.href)}>
                            <span>{v.label}</span>
                            <span className="sm mut">{v.href}</span>
                          </button>
                          <button
                            type="button"
                            className="btn quiet"
                            onClick={() => removeView(v.id)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <p className="cmd-section">Pages</p>
                  <ul className="plain" aria-label="Available pages">
                    {pageItems.map(i => (
                      <li key={i.href}>
                        <button type="button" className="cmd-item" onClick={() => go(i.href)}>
                          <span>{i.label}</span>
                          <span className="sm mut">{i.href}</span>
                        </button>
                      </li>
                    ))}
                    {viewShortcuts.map(i => (
                      <li key={i.href}>
                        <button type="button" className="cmd-item" onClick={() => go(i.href)}>
                          <span>{i.label}</span>
                          <span className="sm mut">{i.href}</span>
                        </button>
                      </li>
                    ))}
                    {!pageItems.length && !viewShortcuts.length && !savedItems.length && (
                      <li className="sm mut">No matching pages in your permissions.</li>
                    )}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="stack" style={{ gap: 12 }}>
                <p><strong>{workspace} Workspace</strong> — Only pages, counts, and actions permitted by your active appointment appear in TALA.</p>
                <div>
                  <p className="cmd-section">Keyboard shortcuts</p>
                  <dl className="help-grid">
                    <dt><kbd className="kbd">⌘K</kbd> / <kbd className="kbd">Ctrl+K</kbd></dt>
                    <dd>Open Quick Jump &amp; Saved Views</dd>
                    <dt><kbd className="kbd">?</kbd></dt>
                    <dd>Open Help &amp; Shortcuts</dd>
                    <dt><kbd className="kbd">Esc</kbd></dt>
                    <dd>Close this dialog</dd>
                    <dt><kbd className="kbd">Tab</kbd></dt>
                    <dd>Move between controls and links</dd>
                  </dl>
                </div>
                <div>
                  <p className="cmd-section">Status labels</p>
                  <p className="row">
                    <span className="tag late">Overdue</span>
                    <span className="tag soon">Due soon</span>
                    <span className="tag">On track</span>
                    <span className="tag ok">Completed on time</span>
                  </p>
                </div>
                <p className="sm mut">Saved views store only list URLs on this device and never save case records or restricted references. All permissions, workflow transitions, and official numbering are enforced by the server.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
