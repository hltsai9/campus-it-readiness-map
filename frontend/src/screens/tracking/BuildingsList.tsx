// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function BuildingsList({ v }: { v: VM }) {
  return (
    <>
      {v.tabBuildings ? (
        <>
          <div style={{"padding":"16px 20px 8px"}}>
            <h2 className="hd" style={{"margin":"0","fontSize":"18px","fontWeight":"600"}}>
              {"Buildings"}
            </h2>
            {" "}
            <p className="muted" style={{"marginTop":"4px"}}>
              {"Select a building on the map or in this list to update its construction progress. Shift-click several to compare them. Stuck items are listed first."}
            </p>
          </div>
          {" "}
          <div style={{"display":"flex","flexDirection":"column","padding":"8px 0 24px","borderTop":"1px solid #E4E7EC","marginTop":"8px"}}>
            {((v.listRows) || []).map((row: any, i6: number) => (
              <Fragment key={i6}>
                <button type="button" className="brow" onClick={ev(row?.pick)}>
                  <span style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"8px"}}>
                    <span style={{"display":"flex","alignItems":"baseline","gap":"8px","minWidth":"0"}}>
                      <span className="mono" style={{"fontWeight":"700","fontSize":"13px"}}>
                        {tx(row?.code)}
                      </span>
                      {" "}
                      <span style={{"fontSize":"13px","color":"#344054","whiteSpace":"nowrap","overflow":"hidden","textOverflow":"ellipsis"}}>
                        {tx(row?.name)}
                      </span>
                    </span>
                    {" "}
                    <span className="chip">
                      <span className="sw" style={css(`background: ${s(row?.roof)}`)} />
                      {tx(row?.statusLabel)}
                    </span>
                  </span>
                  {" "}
                  <span style={{"display":"flex","alignItems":"center","gap":"10px","marginTop":"9px"}}>
                    <span className="bar">
                      <span className="bar-fill" style={css(`width: ${s(row?.pct)}%; background: ${s(row?.roof)}`)} />
                    </span>
                    {" "}
                    <span className="mono" style={{"fontSize":"12px","fontWeight":"600","color":"#344054","width":"38px","textAlign":"right"}}>
                      {tx(row?.pct)}{"%"}
                    </span>
                  </span>
                  {" "}
                  {row?.hasMs ? (
                    <>
                      <span style={css(`display: block; margin-top: 7px; font-size: 12px; color: ${s(row?.msColor)}`)}>
                        {tx(row?.msText)}
                      </span>
                    </>
                  ) : null}
                  {" "}
                  {row?.hasNote ? (
                    <>
                      <span style={{"display":"block","marginTop":"7px","fontSize":"12px","lineHeight":"1.4","color":"#A4461C"}}>
                        {tx(row?.note)}
                      </span>
                    </>
                  ) : null}
                </button>
              </Fragment>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
