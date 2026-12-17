// Shown only when the app runs on its server (phase 2): whether edits are saved, the one-time
// "Move my browser data to the server" button, and the change history with Undo.
import { useEffect, useRef, useState } from 'react';
import type { SaveState } from '../storage/types';
import type { ServerStorage } from '../storage/serverStorage';
import { browserSavedData } from '../storage/browserStorage';
import type { ApiChange } from '../shared/types';

const MOVED_KEY = 'campus-it-readiness:moved-to-server';

function when(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
const ACTION: Record<string, string> = { create: 'Added', update: 'Changed', delete: 'Deleted', undo: 'Undid a change to', import: 'Imported' };
const KIND: Record<string, string> = { map: 'map', template: 'template', logo: 'logo' };

export function ServerPanel({ storage }: { storage: ServerStorage }) {
  const [state, setState] = useState<SaveState>('idle');
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState(false);
  const [changes, setChanges] = useState<ApiChange[] | null>(null);
  const [busy, setBusy] = useState('');
  const [moveNote, setMoveNote] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const browserData = browserSavedData();
  const moved = (() => { try { return window.localStorage.getItem(MOVED_KEY); } catch { return null; } })();

  useEffect(() => storage.onStatus((s, m) => { setState(s); setMsg(m || ''); }), [storage]);
  useEffect(() => {
    if (!open) return;
    storage.changes(40).then(setChanges).catch((e) => setMsg(String(e.message || e)));
    const onDoc = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
  }, [open, storage]);

  const undo = async (c: ApiChange) => {
    if (state === 'saving') return;
    setBusy(c.id);
    try {
      await storage.undo(c.id);
      window.location.reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
      setBusy('');
    }
  };
  const move = async () => {
    if (!browserData) return;
    setBusy('move');
    try {
      const r = await storage.importData(browserData);
      try { window.localStorage.setItem(MOVED_KEY, new Date().toISOString()); } catch { /* ignore */ }
      setMoveNote(`Moved ${r.maps} ${r.maps === 1 ? 'map' : 'maps'} and ${r.templates} ${r.templates === 1 ? 'template' : 'templates'}. Reloading…`);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      setMoveNote(e instanceof Error ? e.message : String(e));
      setBusy('');
    }
  };

  const pill = state === 'saving' ? 'Saving…' : state === 'error' ? "Couldn't save" : 'Saved on the server';
  return (
    <div className="srv" ref={root}>
      <button type="button" className={'srv-btn' + (state === 'error' ? ' err' : '')} aria-expanded={open} onClick={() => setOpen(!open)} title={msg || storage.label}>
        <span className={'srv-dot ' + state} aria-hidden="true" />
        {pill}
      </button>
      {open ? (
        <div className="srv-pop" role="dialog" aria-label="Server and change history">
          <p className="srv-sec">Saving</p>
          <p className="srv-note">{storage.label}. Each map and template is a file in the demomap and demosop folders.</p>
          {state === 'error' ? <p className="srv-err">{msg}</p> : null}
          {browserData ? (
            <div className="srv-box">
              <p className="srv-sec">Data saved in this browser</p>
              <p className="srv-note">
                {moved ? `You moved it on ${when(moved)}. ` : ''}
                This browser still holds {browserData.maps.length} {browserData.maps.length === 1 ? 'map' : 'maps'} from before the server. Moving adds them to the server, replacing maps with the same id. Every change is logged, so it can be undone below.
              </p>
              <button type="button" className="srv-act" disabled={busy === 'move'} onClick={move}>Move my browser data to the server</button>
              {moveNote ? <p className="srv-note">{moveNote}</p> : null}
            </div>
          ) : null}
          <p className="srv-sec">Change history</p>
          {changes === null ? <p className="srv-note">Loading…</p> : null}
          {changes && !changes.length ? <p className="srv-note">No changes yet.</p> : null}
          <ul className="srv-list">
            {(changes || []).map((c) => (
              <li key={c.id}>
                <span>
                  <b>{ACTION[c.action] || c.action} {KIND[c.kind] || c.kind}</b> {c.name || c.key}
                  <span className="srv-meta">{when(c.at)} · {c.user}</span>
                </span>
                {c.kind !== 'logo' ? (
                  <button type="button" className="srv-undo" disabled={!!busy} onClick={() => undo(c)} aria-label={`Undo: ${ACTION[c.action] || c.action} ${c.name || c.key}`}>
                    {busy === c.id ? '…' : 'Undo'}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
