// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { ev } from '../../view/jsx';
import type { VM } from '../../view/types';

export function EditHint({ v }: { v: VM }) {
  return (
    <>
      {v.isEdit ? (
        <>
          <div className="card" data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","left":"16px","top":"16px","maxWidth":"340px","padding":"12px 14px","display":"flex","gap":"10px","alignItems":"flex-start","cursor":"default"}}>
            <p className="muted" style={{"color":"#0E1726"}}>
              <strong style={{"fontWeight":"600"}}>
                {"Edit mode."}
              </strong>
              {" Drag buildings, roads and greenery to move them. Click one to edit its details in the side panel."}
            </p>
          </div>
        </>
      ) : null}
    </>
  );
}
