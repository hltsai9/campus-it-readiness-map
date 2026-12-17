// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function TrafficCard({ v }: { v: VM }) {
  return (
    <>
      {v.trCardOn ? (
        <>
          <div className="card trcard" data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","right":"76px","bottom":"16px","maxHeight":"max(170px, calc(100% - 400px))"}}>
            <p style={{"margin":"0 0 8px","fontSize":"13px","fontWeight":"600","color":"#101828"}}>
              {"Traffic routes"}
            </p>
            {" "}
            <label className="fld">
              <span>
                {"Show"}
              </span>
              {" "}
              <select className="inp sm" aria-label="Traffic version to show" value={v.trViewId} onChange={ev(v.setTrView)}>
                {((v.trVerOpts) || []).map((o: any, i8: number) => (
                  <Fragment key={i8}>
                    <option value={o?.id}>
                      {tx(o?.label)}
                    </option>
                  </Fragment>
                ))}
              </select>
            </label>
            {" "}
            {v.trHasVers ? (
              <>
                <label className="fld" style={{"marginTop":"8px"}}>
                  <span>
                    {"Compare with"}
                  </span>
                  {" "}
                  <select className="inp sm" aria-label="Traffic version to compare with" value={v.trCmpId} onChange={ev(v.setTrCmp)}>
                    {((v.trCmpOpts) || []).map((o: any, i10: number) => (
                      <Fragment key={i10}>
                        <option value={o?.id}>
                          {tx(o?.label)}
                        </option>
                      </Fragment>
                    ))}
                  </select>
                </label>
              </>
            ) : null}
            {" "}
            {v.trComparing ? (
              <>
                <p className="muted" style={{"margin":"10px 0 4px","fontSize":"12px"}}>
                  {tx(v.trCmpTitle)}
                </p>
                {" "}
                {v.trNoDiff ? (
                  <>
                    <p style={{"margin":"0"}}>
                      {"No differences."}
                    </p>
                  </>
                ) : null}
                {" "}
                {((v.trDiffLines) || []).map((dl: any, i8: number) => (
                  <Fragment key={i8}>
                    <div className="trln">
                      <span className={dl?.k} />
                      <span>
                        {tx(dl?.text)}
                      </span>
                    </div>
                  </Fragment>
                ))}
              </>
            ) : null}
            {" "}
            {v.trNotComparing ? (
              <>
                <div style={{"marginTop":"10px"}}>
                  {v.trNoRoutes ? (
                    <>
                      <p className="muted" style={{"margin":"0"}}>
                        {"No routes yet. Draw them in Edit, under Traffic."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {((v.trRouteRows) || []).map((rr: any, i9: number) => (
                    <Fragment key={i9}>
                      <div className="trrow">
                        <span className="trsw" style={css(`background: ${s(rr?.sw)}`)} />
                        <span style={{"flex":"1 1 auto","minWidth":"0","overflow":"hidden","textOverflow":"ellipsis","whiteSpace":"nowrap"}}>
                          {tx(rr?.name)}
                        </span>
                        <button type="button" className={rr?.cls} role="switch" aria-checked={rr?.on} aria-label="Show this route" onClick={ev(rr?.toggle)}>
                          <span className="trk">
                            <span className="knb" />
                          </span>
                        </button>
                      </div>
                    </Fragment>
                  ))}
                  {" "}
                  <p className="muted" style={{"margin":"6px 0 0","fontSize":"12px"}}>
                    {tx(v.trSignText)}
                  </p>
                </div>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </>
  );
}
