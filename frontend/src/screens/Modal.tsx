// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { ev, tx } from '../view/jsx';
import type { VM } from '../view/types';

export function Modal({ v }: { v: VM }) {
  return (
    <>
      {v.hasModal ? (
        <>
          <div className="modal-bg" onClick={ev(v.closeModal)}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={ev(v.stop)}>
              {v.modalExport ? (
                <>
                  <h2 id="modal-title" className="hd" style={{"margin":"0","fontSize":"20px","fontWeight":"600"}}>
                    {"Export map data"}
                  </h2>
                  {" "}
                  <p className="muted">
                    {"Copy this JSON to back up the map, or paste it into Import in another browser."}
                  </p>
                  {" "}
                  <textarea className="inp mono" rows={14} value={v.exportText} onChange={ev(v.noop)} style={{"fontSize":"12px"}} />
                  {" "}
                  <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px"}}>
                    <button type="button" className="btn" onClick={ev(v.closeModal)}>
                      {"Close"}
                    </button>
                    {" "}
                    <button type="button" className="btn primary" onClick={ev(v.copyExport)}>
                      {tx(v.copyLabel)}
                    </button>
                  </div>
                </>
              ) : null}
              {" "}
              {v.modalImport ? (
                <>
                  <h2 id="modal-title" className="hd" style={{"margin":"0","fontSize":"20px","fontWeight":"600"}}>
                    {"Import map data"}
                  </h2>
                  {" "}
                  <p className="muted">
                    {"Paste JSON exported from this map. It replaces all maps and construction templates."}
                  </p>
                  {" "}
                  <textarea className="inp mono" rows={14} value={v.importText} onChange={ev(v.setImportText)} style={{"fontSize":"12px"}} />
                  {" "}
                  {v.hasImportErr ? (
                    <>
                      <p style={{"margin":"0","fontSize":"13px","color":"#B42318"}}>
                        {tx(v.importErr)}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <div style={{"display":"flex","justifyContent":"flex-end","gap":"8px"}}>
                    <button type="button" className="btn" onClick={ev(v.closeModal)}>
                      {"Cancel"}
                    </button>
                    {" "}
                    <button type="button" className="btn primary" onClick={ev(v.applyImport)}>
                      {"Replace map data"}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
