// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { ev } from '../../view/jsx';
import type { VM } from '../../view/types';
import { TrafficEditor } from './TrafficEditor';
import { LayoutEditor } from './LayoutEditor';
import { TemplateEditor } from './TemplateEditor';

export function EditPanel({ v }: { v: VM }) {
  return (
    <>
      {v.isEdit ? (
        <>
          <div style={{"padding":"8px 20px 0"}}>
            <div className="tabs" role="tablist" aria-label="Edit sections">
              <button type="button" role="tab" className={v.tabLayoutCls} aria-selected={v.tabIsLayout} onClick={ev(v.tabLayout)}>
                {"Map layout"}
              </button>
              {" "}
              <button type="button" role="tab" className={v.tabTrCls} aria-selected={v.tabIsTraffic} onClick={ev(v.tabTraffic)}>
                {"Traffic"}
              </button>
              {" "}
              <button type="button" role="tab" className={v.tabSopCls} aria-selected={v.tabIsSop} onClick={ev(v.tabSop)}>
                {"Construction templates"}
              </button>
            </div>
          </div>
          {" "}
          <TrafficEditor v={v} />
          {" "}
          <LayoutEditor v={v} />
          {" "}
          <TemplateEditor v={v} />
        </>
      ) : null}
    </>
  );
}
