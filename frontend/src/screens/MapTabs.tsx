// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { ev, tx } from '../view/jsx';
import type { VM } from '../view/types';

export function MapTabs({ v }: { v: VM }) {
  return (
    <div className="maptabs" role="tablist" aria-label="Maps">
      {((v.mapTabs) || []).map((mt: any, i3: number) => (
        <Fragment key={i3}>
          <button type="button" role="tab" className={mt?.cls} aria-selected={mt?.on} onClick={ev(mt?.pick)}>
            {tx(mt?.name)}
            <span className="mt-n">
              {tx(mt?.pct)}{"%"}
            </span>
          </button>
        </Fragment>
      ))}
      {" "}
      {v.isEdit ? (
        <>
          <button type="button" className="maptab add" onClick={ev(v.addMapBlank)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            {"New map"}
          </button>
        </>
      ) : null}
    </div>
  );
}
