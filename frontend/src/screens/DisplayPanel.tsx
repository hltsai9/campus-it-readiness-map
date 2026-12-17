// The Display button at the right of the map tab bar: the design's tweaks, plus map and template downloads.
import { useEffect, useRef, useState } from 'react';
import { TWEAK_LABELS, TWEAK_SPEC, type Tweaks } from '../domain/tweaks';
import { pack } from '../domain/normalize';
import { downloadJson, slugName } from '../domain/files';

interface Template {
  id: string;
  name: string;
  stages: unknown;
  steps: unknown;
}

interface Props {
  tweaks: Tweaks;
  onChange: (t: Tweaks) => void;
  onReset: () => void;
  getData: () => ({ templates?: Template[] } & Record<string, unknown>) | null;
  onOpen: () => void;
}

export function DisplayPanel({ tweaks, onChange, onReset, getData, onOpen }: Props) {
  const [open, setOpen] = useState(false);
  const [tplPick, setTplPick] = useState('');
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: PointerEvent) => {
      if (open && root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
  }, [open]);

  const templates: Template[] = getData()?.templates ?? [];
  const set = <K extends keyof Tweaks>(k: K, v: Tweaks[K]) => onChange({ ...tweaks, [k]: v });

  const downloadMap = () => {
    const data = getData();
    if (!data) return;
    const p = pack(data) as { maps: Array<Record<string, unknown>>; templates?: Template[]; activeMapId?: string; updatedAt?: string };
    const m = p.maps.find((x) => x.id === p.activeMapId) ?? p.maps[0];
    if (!m) return;
    const used = new Set<string>();
    ((m.buildings as Array<{ templateId?: string }>) || []).forEach((b) => b.templateId && used.add(b.templateId));
    const out = { ...m, updatedAt: p.updatedAt, templates: (p.templates || []).filter((t) => used.has(t.id)) };
    downloadJson(slugName(String(m.name || 'map'), 'map') + '.json', out);
  };
  const downloadTemplate = () => {
    const id = tplPick || templates[0]?.id;
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    downloadJson(slugName(t.name, 'sop') + '.json', { id: t.id, name: t.name, stages: t.stages, steps: t.steps });
  };

  const rows: JSX.Element[] = [];
  let lastSec = '';
  (Object.keys(TWEAK_SPEC) as (keyof Tweaks)[]).forEach((k) => {
    const sp = TWEAK_SPEC[k];
    if (sp.section !== lastSec) {
      lastSec = sp.section;
      rows.push(<p key={'sec-' + k} className="dctw-sec">{sp.section}</p>);
    }
    const v = tweaks[k];
    if (sp.editor === 'enum') {
      rows.push(
        <label key={k} className="dctw-row">
          {TWEAK_LABELS[k]}
          <select value={String(v)} onChange={(e) => set(k, e.target.value as Tweaks[typeof k])}>
            {sp.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>,
      );
    } else if (sp.editor === 'range') {
      rows.push(
        <label key={k} className="dctw-row">
          <span>{TWEAK_LABELS[k]}<span className="dctw-val">{Number(v).toFixed(2)}×</span></span>
          <input type="range" min={sp.min} max={sp.max} step={sp.step} value={Number(v)} onChange={(e) => set(k, Number(e.target.value) as Tweaks[typeof k])} />
        </label>,
      );
    } else {
      rows.push(
        <label key={k} className="dctw-row cb">
          <input type="checkbox" checked={!!v} onChange={(e) => set(k, e.target.checked as Tweaks[typeof k])} />
          {TWEAK_LABELS[k]}
        </label>,
      );
    }
  });

  return (
    <div className="dctw" ref={root}>
      <button
        type="button"
        className={'dctw-btn' + (open ? ' on' : '')}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => { setOpen(!open); onOpen(); }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="18" r="2" />
        </svg>
        Display
      </button>
      {open ? (
        <div className="dctw-pop" role="dialog" aria-label="Display settings">
          {rows}
          <button type="button" className="dctw-reset" onClick={onReset}>Reset to defaults</button>
          <div className="dctw-dl">
            <p className="dctw-sec">Map file</p>
            <button type="button" className="dctw-dlbtn" onClick={downloadMap}>Download this map (.json)</button>
            <p className="dctw-note">Saves only the map in the current tab, with the SOP templates it uses. Put the file in the demomap folder and add its name to demomap/index.json.</p>
          </div>
          <div className="dctw-dl">
            <p className="dctw-sec">SOP template file</p>
            <label className="dctw-row">
              Template
              <select value={tplPick} onChange={(e) => setTplPick(e.target.value)}>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
            <button type="button" className="dctw-dlbtn" onClick={downloadTemplate}>Download this template (.json)</button>
            <p className="dctw-note">Put the file in the demosop folder and add its name to demosop/index.json.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
