// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { css, ev, s } from '../../view/jsx';
import type { VM } from '../../view/types';

export function MapControls({ v }: { v: VM }) {
  return (
    <div data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","right":"16px","bottom":"16px","display":"flex","flexDirection":"column","alignItems":"center","gap":"10px"}}>
      <div className="card vc" role="group" aria-label="Pointer tool">
        <button type="button" className={v.toolSelCls} aria-pressed={v.isSelTool} aria-label="Select tool (V)" title="Select (V)" onClick={ev(v.pickSelect)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 3l14 8-6 1.6L10 19z" />
          </svg>
        </button>
        {" "}
        <button type="button" className={v.toolHandCls} aria-pressed={v.isHandTool} aria-label="Hand tool to pan (H)" title="Hand, pan the map (H, or hold Space)" onClick={ev(v.pickHand)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12" />
            <path d="M11 11.5V4a1.5 1.5 0 0 1 3 0v8" />
            <path d="M14 11.5V5.5a1.5 1.5 0 0 1 3 0V14" />
            <path d="M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-4.8-2.4L4.5 15a1.6 1.6 0 0 1 2.4-2.1L8 14" />
          </svg>
        </button>
      </div>
      {" "}
      <button type="button" className="card" aria-label="Face north" onClick={ev(v.faceNorth)} style={{"width":"46px","height":"46px","display":"grid","placeItems":"center","cursor":"pointer","padding":"0"}}>
        <span style={css(`display: block; width: 28px; height: 28px; transform: ${s(v.compassTf)}`)}>
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <path d="M14 3l4.5 11h-9z" fill="#1B2E4B" />
            <path d="M14 25l-4.5-11h9z" fill="#B7BEC8" />
            <text x="14" y="9.2" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#FFFFFF" fontFamily="Inter, sans-serif">
              {"N"}
            </text>
          </svg>
        </span>
      </button>
      {" "}
      <div className="card vc">
        <button type="button" aria-label="Zoom in" onClick={ev(v.zoomIn)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        {" "}
        <button type="button" aria-label="Zoom out" onClick={ev(v.zoomOut)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        {" "}
        <button type="button" aria-label="Top-down view" onClick={ev(v.topView)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="1.5" />
            <path d="M4 12h16M12 4v16" />
          </svg>
        </button>
        {" "}
        <button type="button" aria-label="Reset 3D view" onClick={ev(v.resetView)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7" />
            <path d="M3 4v5h5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
