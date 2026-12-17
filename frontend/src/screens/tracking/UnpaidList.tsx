// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { ev, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function UnpaidList({ v }: { v: VM }) {
  return (
    <>
      {v.tabUnpaid ? (
        <>
          <div style={{"padding":"16px 20px 24px","display":"flex","flexDirection":"column","gap":"14px"}}>
            <div>
              <h2 className="hd" style={{"margin":"0","fontSize":"18px","fontWeight":"600"}}>
                {"Waiting to be paid"}
              </h2>
              {" "}
              <p className="muted" style={{"marginTop":"4px"}}>
                {"Every PO with money still to pay. Select a row to open its building."}
              </p>
            </div>
            {" "}
            {v.unpaid?.any ? (
              <>
                <div className="bstat" style={{"gridTemplateColumns":"repeat(2, minmax(0, 1fr))"}}>
                  <div>
                    <span className="k">
                      {"Still to pay"}
                    </span>
                    <span className="v">
                      {tx(v.unpaid?.totalText)}
                    </span>
                    <span className="s">
                      {tx(v.unpaid?.countText)}
                    </span>
                  </div>
                </div>
              </>
            ) : null}
            {" "}
            {v.unpaid?.empty ? (
              <>
                <p className="muted">
                  {"Every PO on this map is fully paid."}
                </p>
              </>
            ) : null}
            {" "}
            {((v.unpaid?.groups) || []).map((ug: any, i6: number) => (
              <Fragment key={i6}>
                <div>
                  <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"8px","paddingBottom":"6px","borderBottom":"1px solid #D5DAE1"}}>
                    <span className="subh">
                      {tx(ug?.name)}
                    </span>
                    {" "}
                    <span className="mono" style={{"fontSize":"12.5px","fontWeight":"600"}}>
                      {tx(ug?.total)}{" "}
                      <span style={{"fontWeight":"400","color":"#475467"}}>
                        {"· "}{tx(ug?.count)}
                      </span>
                    </span>
                  </div>
                  {" "}
                  {((ug?.rows) || []).map((ur: any, i9: number) => (
                    <Fragment key={i9}>
                      <button type="button" className="brow" style={{"padding":"10px 0"}} onClick={ev(ur?.pick)}>
                        <span style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"8px"}}>
                          <span style={{"display":"flex","alignItems":"baseline","gap":"8px","minWidth":"0"}}>
                            <span className="mono" style={{"fontWeight":"700","fontSize":"12.5px"}}>
                              {tx(ur?.ref)}
                            </span>
                            {" "}
                            <span className="mono" style={{"fontSize":"12px","color":"#475467"}}>
                              {tx(ur?.code)}
                            </span>
                          </span>
                          {" "}
                          <span className="mono" style={{"fontSize":"13px","fontWeight":"600"}}>
                            {tx(ur?.unpaid)}
                          </span>
                        </span>
                        {" "}
                        <span style={{"display":"block","marginTop":"4px","fontSize":"12.5px","color":"#344054"}}>
                          {tx(ur?.desc)}
                        </span>
                        {" "}
                        <span style={{"display":"block","marginTop":"2px","fontSize":"12px","color":"#475467"}}>
                          {tx(ur?.paidText)}
                          {ur?.hasSupplier ? (
                            <>
                              {" · "}{tx(ur?.supplier)}
                            </>
                          ) : null}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
              </Fragment>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
