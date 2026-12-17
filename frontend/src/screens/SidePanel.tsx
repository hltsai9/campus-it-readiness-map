// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { css, ev, s } from '../view/jsx';
import type { VM } from '../view/types';
import { TrackingLists } from './tracking/TrackingLists';
import { CompareView } from './presentation/CompareView';
import { BuildingDetail } from './tracking/BuildingDetail';
import { EditPanel } from './edit/EditPanel';

export function SidePanel({ v }: { v: VM }) {
  return (
    <>
      {v.showPanel ? (
        <>
          <div className={v.gripCls} role="separator" aria-orientation="vertical" aria-label="Resize the panel" title="Drag to resize the panel. Double-click to reset." onPointerDown={ev(v.gripDown)} onPointerMove={ev(v.gripMove)} onPointerUp={ev(v.gripUp)} onPointerCancel={ev(v.gripUp)} onDoubleClick={ev(v.gripReset)} />
          {" "}
          <aside className={v.panelCls} style={css(v.panelStyle)} aria-label={v.panelLabel}>
            <TrackingLists v={v} />
            {" "}
            <CompareView v={v} />
            {" "}
            <BuildingDetail v={v} />
            {" "}
            <EditPanel v={v} />
          </aside>
        </>
      ) : null}
    </>
  );
}
