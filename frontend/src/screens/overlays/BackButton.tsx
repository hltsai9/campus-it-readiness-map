// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { ev } from '../../view/jsx';
import type { VM } from '../../view/types';

export function BackButton({ v }: { v: VM }) {
  return (
    <>
      {v.showBack ? (
        <>
          <div data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","left":"16px","top":"16px"}}>
            <button type="button" className="backbtn" onClick={ev(v.backToCampus)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              {"Back to campus view"}
            </button>
          </div>
        </>
      ) : null}
    </>
  );
}
