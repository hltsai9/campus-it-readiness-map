// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function TrafficEditor({ v }: { v: VM }) {
  return (
    <>
      {v.tabIsTraffic ? (
        <>
          <div style={{"padding":"20px 20px 28px","display":"flex","flexDirection":"column","gap":"26px"}}>
            {v.trPaused ? (
              <>
                <div className="trwarn">
                  {tx(v.trPausedText)}{" "}
                  <button type="button" className="btn" onClick={ev(v.trBackCur)} style={{"marginTop":"8px"}}>
                    {"Back to current"}
                  </button>
                </div>
              </>
            ) : null}
            {" "}
            {v.trEditable ? (
              <>
                <section>
                  <h3 className="sh">
                    {"Draw on the traffic layer"}
                  </h3>
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","margin":"0 0 10px"}}>
                    {"The traffic layer sits on top of the map. Drawing here never moves buildings, roads or plants."}
                  </p>
                  {" "}
                  {v.trToolNone ? (
                    <>
                      <div style={{"display":"flex","flexWrap":"wrap","gap":"8px"}}>
                        <button type="button" className="btn" onClick={ev(v.trNewRoute)}>
                          {"New route"}
                        </button>
                        {" "}
                        <button type="button" className="btn" onClick={ev(v.trAddClosed)}>
                          {"Road closed sign"}
                        </button>
                        {" "}
                        <button type="button" className="btn" onClick={ev(v.trAddDetour)}>
                          {"Detour sign"}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.trToolRoute ? (
                    <>
                      <div className="trtip">
                        {"Click on the map to add points in the order people drive. Press Enter or Finish route when done, Backspace to undo a point, Esc to cancel. "}{tx(v.trDraftText)}{"."}
                      </div>
                      {" "}
                      <div style={{"display":"flex","flexWrap":"wrap","gap":"8px","marginTop":"10px"}}>
                        {v.trCanFinish ? (
                          <>
                            <button type="button" className="btn primary" onClick={ev(v.trFinish)}>
                              {"Finish route"}
                            </button>
                          </>
                        ) : null}
                        {" "}
                        {v.trCantFinish ? (
                          <>
                            <button type="button" className="btn" disabled>
                              {"Finish route"}
                            </button>
                          </>
                        ) : null}
                        {" "}
                        <button type="button" className="btn" onClick={ev(v.trUndo)}>
                          {"Undo point"}
                        </button>
                        {" "}
                        <button type="button" className="btn" onClick={ev(v.trCancelTool)}>
                          {"Cancel"}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {v.trToolSign ? (
                    <>
                      <div className="trtip">
                        {"Click on the map where the "}{tx(v.trSignToolName)}{" sign goes."}
                      </div>
                      {" "}
                      <div style={{"marginTop":"10px"}}>
                        <button type="button" className="btn" onClick={ev(v.trCancelTool)}>
                          {"Cancel"}
                        </button>
                      </div>
                    </>
                  ) : null}
                </section>
                {" "}
                <section>
                  <h3 className="sh">
                    {"Routes"}
                  </h3>
                  {" "}
                  {v.trNoRoutesEd ? (
                    <>
                      <p className="muted" style={{"fontSize":"12.5px","margin":"0"}}>
                        {"No routes yet."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <div className="trlist">
                    {((v.trRoutesEd) || []).map((re: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className={re?.cls}>
                          <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                            <span className="trsw" style={css(`width: 14px; height: 14px; border-radius: 3px; flex: none; background: ${s(re?.sw)}`)} />
                            {" "}
                            <input className="inp sm" type="text" aria-label="Route name" value={re?.name} onChange={ev(re?.rename)} style={{"flex":"1 1 auto","minWidth":"0"}} />
                            {" "}
                            <button type="button" className="btn" onClick={ev(re?.pick)}>
                              {tx(re?.pickLabel)}
                            </button>
                          </div>
                          {" "}
                          {re?.on ? (
                            <>
                              <div style={{"display":"flex","gap":"6px","flexWrap":"wrap"}}>
                                {((re?.swatches) || []).map((sw: any, i16: number) => (
                                  <Fragment key={i16}>
                                    <button type="button" className={sw?.cls} aria-label={sw?.label} aria-pressed={sw?.on} onClick={ev(sw?.pick)} style={css(`background: ${s(sw?.c)}`)} />
                                  </Fragment>
                                ))}
                              </div>
                              {" "}
                              <p className="muted" style={{"fontSize":"12px","margin":"0"}}>
                                {tx(re?.nPts)}{". Drag the round handles on the map to move points."}
                              </p>
                              {" "}
                              <div>
                                <button type="button" className="btn danger" onClick={ev(re?.del)}>
                                  {"Delete route"}
                                </button>
                              </div>
                            </>
                          ) : null}
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </section>
                {" "}
                <section>
                  <h3 className="sh">
                    {"Signs"}
                  </h3>
                  {" "}
                  {v.trNoMarksEd ? (
                    <>
                      <p className="muted" style={{"fontSize":"12.5px","margin":"0"}}>
                        {"No Road closed or Detour signs yet."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <div className="trlist">
                    {((v.trMarksEd) || []).map((me: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className={me?.cls}>
                          <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                            <span style={{"fontWeight":"600","fontSize":"12.5px","flex":"none"}}>
                              {tx(me?.title)}
                            </span>
                            {" "}
                            <input className="inp sm" type="text" placeholder="Note, e.g. Until Jan 10" aria-label="Sign note" value={me?.note} onChange={ev(me?.setNote)} style={{"flex":"1 1 auto","minWidth":"0"}} />
                            {" "}
                            <button type="button" className="btn danger" onClick={ev(me?.del)} aria-label="Delete sign">
                              {"Delete"}
                            </button>
                          </div>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12px","margin":"8px 0 0"}}>
                    {"Drag a sign's round handle on the map to move it."}
                  </p>
                </section>
              </>
            ) : null}
            {" "}
            <section>
              <h3 className="sh">
                {"History"}
              </h3>
              {" "}
              <p style={{"fontSize":"12.5px","margin":"0 0 8px"}}>
                {tx(v.trPendText)}
              </p>
              {" "}
              {v.trEditable ? (
                <>
                  <label className="fld">
                    <span>
                      {"What changed?"}
                    </span>
                    <input className="inp" type="text" placeholder="e.g. Gate 2 closed for trenching" aria-label="Version note" value={v.trNote} onChange={ev(v.setTrNote)} />
                  </label>
                  {" "}
                  <div style={{"marginTop":"8px"}}>
                    <button type="button" className="btn primary" onClick={ev(v.trSave)}>
                      {"Save version"}
                    </button>
                  </div>
                </>
              ) : null}
              {" "}
              {v.trNoVers ? (
                <>
                  <p className="muted" style={{"fontSize":"12.5px","margin":"12px 0 0"}}>
                    {"Saved versions show here, newest first."}
                  </p>
                </>
              ) : null}
              {" "}
              <div className="trlist" style={{"marginTop":"12px"}}>
                {((v.trVersEd) || []).map((ve: any, i8: number) => (
                  <Fragment key={i8}>
                    <div className="tritem">
                      <div>
                        <div style={{"fontWeight":"600","fontSize":"12.5px"}}>
                          {tx(ve?.when)}
                        </div>
                        <div style={{"fontSize":"12.5px"}}>
                          {tx(ve?.note)}
                        </div>
                        <div className="muted" style={{"fontSize":"12px"}}>
                          {tx(ve?.counts)}
                        </div>
                      </div>
                      {" "}
                      <div style={{"display":"flex","flexWrap":"wrap","gap":"6px"}}>
                        <button type="button" className="btn" onClick={ev(ve?.view)}>
                          {"View"}
                        </button>
                        {" "}
                        <button type="button" className="btn" onClick={ev(ve?.cmp)}>
                          {"Compare with current"}
                        </button>
                        {" "}
                        <button type="button" className="btn" onClick={ev(ve?.restore)}>
                          {"Restore"}
                        </button>
                      </div>
                    </div>
                  </Fragment>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
