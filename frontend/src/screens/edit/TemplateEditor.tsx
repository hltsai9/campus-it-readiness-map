// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function TemplateEditor({ v }: { v: VM }) {
  return (
    <>
      {v.tabIsSop ? (
        <>
          <div style={{"padding":"20px 20px 28px","display":"flex","flexDirection":"column","gap":"16px"}}>
            <div>
              <h2 className="hd" style={{"margin":"0","fontSize":"20px","fontWeight":"600"}}>
                {"Construction template editor"}
              </h2>
              {" "}
              <p className="muted" style={{"marginTop":"4px"}}>
                {"A template is a list of stages, each with its own steps. Buildings that start from a template get their own copy, which they can customize. Changing a template only affects buildings that start from it afterwards."}
              </p>
            </div>
            {" "}
            <div className="sopgrid">
              <div style={{"display":"flex","flexDirection":"column","gap":"10px"}}>
                <p className="subh">
                  {"Templates"}
                </p>
                {" "}
                <div className="tplpick">
                  {((v.tplRows) || []).map((tr2: any, i9: number) => (
                    <Fragment key={i9}>
                      <button type="button" className={tr2?.cls} onClick={ev(tr2?.pick)} style={{"flexDirection":"column","alignItems":"flex-start","gap":"2px"}}>
                        <span>
                          {tx(tr2?.name)}
                        </span>
                        <span className="mt-n2">
                          {tx(tr2?.ns)}{" stages · "}{tx(tr2?.n)}{" steps · "}{tx(tr2?.used)}{" buildings"}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
                {" "}
                <div style={{"display":"flex","gap":"6px","flexWrap":"wrap"}}>
                  <button type="button" className="btn" onClick={ev(v.newTpl)}>
                    {"New"}
                  </button>
                  {" "}
                  <button type="button" className="btn" onClick={ev(v.dupTpl)}>
                    {"Duplicate"}
                  </button>
                </div>
              </div>
              {" "}
              <div style={{"display":"flex","flexDirection":"column","gap":"12px","minWidth":"0"}}>
                {v.noTpl ? (
                  <>
                    <p className="muted">
                      {"No templates yet. Create one to get started."}
                    </p>
                  </>
                ) : null}
                {" "}
                {v.hasTpl ? (
                  <>
                    <label className="fld">
                      <span>
                        {"Template name"}
                      </span>
                      <input className="inp" type="text" value={v.tplEd?.name} onChange={ev(v.renameTpl)} />
                    </label>
                    {" "}
                    <p className="subh">
                      {"Stages and steps"}
                    </p>
                    {" "}
                    <div className="stgedlist">
                      {((v.sopStages) || []).map((sg: any, i11: number) => (
                        <Fragment key={i11}>
                          <div className="stged">
                            <div className="stged-head">
                              <span className="stgnum">
                                {tx(sg?.n)}
                              </span>
                              {" "}
                              <input className="inp stgname" type="text" aria-label={`Stage ${s(sg?.n)} name`} value={sg?.name} onChange={ev(sg?.rename)} />
                              {" "}
                              <span className="mt-n2">
                                {tx(sg?.count)}{" steps"}
                              </span>
                              {" "}
                              <button type="button" className="btn ibtn sm" aria-label={`Move stage ${s(sg?.n)} up`} disabled={sg?.first} onClick={ev(sg?.up)}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M6 15l6-6 6 6" />
                                </svg>
                              </button>
                              {" "}
                              <button type="button" className="btn ibtn sm" aria-label={`Move stage ${s(sg?.n)} down`} disabled={sg?.last} onClick={ev(sg?.down)}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M6 9l6 6 6-6" />
                                </svg>
                              </button>
                              {" "}
                              <button type="button" className="btn ibtn sm danger" aria-label={`Remove stage ${s(sg?.n)} and its steps`} onClick={ev(sg?.remove)}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                  <path d="M6 6l12 12M18 6L6 18" />
                                </svg>
                              </button>
                            </div>
                            {" "}
                            <div className="stged-body">
                              {((sg?.rows) || []).map((sr: any, i15: number) => (
                                <Fragment key={i15}>
                                  <div className="stedrow">
                                    <div className="stedline">
                                      <span className="mono snum">
                                        {tx(sr?.n)}
                                      </span>
                                      {" "}
                                      <input className="inp sm" type="text" aria-label={`Step ${s(sr?.n)} name`} value={sr?.name} onChange={ev(sr?.rename)} />
                                      {" "}
                                      <button type="button" className="btn ibtn sm" aria-label={`Move step ${s(sr?.n)} up`} disabled={sr?.first} onClick={ev(sr?.up)}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                          <path d="M6 15l6-6 6 6" />
                                        </svg>
                                      </button>
                                      {" "}
                                      <button type="button" className="btn ibtn sm" aria-label={`Move step ${s(sr?.n)} down`} disabled={sr?.last} onClick={ev(sr?.down)}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                          <path d="M6 9l6 6 6-6" />
                                        </svg>
                                      </button>
                                      {" "}
                                      <button type="button" className="btn ibtn sm danger" aria-label={`Remove step ${s(sr?.n)}`} onClick={ev(sr?.remove)}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                          <path d="M6 6l12 12M18 6L6 18" />
                                        </svg>
                                      </button>
                                    </div>
                                    {" "}
                                    <div className="stedlinks">
                                      {((sr?.links) || []).map((lk: any, i19: number) => (
                                        <Fragment key={i19}>
                                          <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.5fr) 34px","gap":"6px","alignItems":"center"}}>
                                            <input className="inp sm" type="text" placeholder="Label" aria-label={`Link label for step ${s(sr?.n)}`} value={lk?.label} onChange={ev(lk?.setLabel)} />
                                            {" "}
                                            <input className={lk?.urlCls} type="url" placeholder="https://…" aria-label={`Link address for step ${s(sr?.n)}`} value={lk?.url} onChange={ev(lk?.setUrl)} />
                                            {" "}
                                            <button type="button" className="btn ibtn sm danger" aria-label="Remove link" onClick={ev(lk?.remove)}>
                                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                                <path d="M6 6l12 12M18 6L6 18" />
                                              </svg>
                                            </button>
                                          </div>
                                        </Fragment>
                                      ))}
                                      {" "}
                                      <div>
                                        <button type="button" className="link-btn" style={{"fontSize":"12.5px","minHeight":"28px"}} onClick={ev(sr?.addLink)}>
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
                                            <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
                                          </svg>
                                          {"Add link"}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </Fragment>
                              ))}
                              {" "}
                              <div>
                                <button type="button" className="link-btn" onClick={ev(sg?.addStep)}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                    <path d="M12 5v14M5 12h14" />
                                  </svg>
                                  {"Add step to "}{tx(sg?.name)}
                                </button>
                              </div>
                            </div>
                          </div>
                        </Fragment>
                      ))}
                    </div>
                    {" "}
                    <div>
                      <button type="button" className="btn" onClick={ev(v.addTplStage)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                        {"Add stage"}
                      </button>
                    </div>
                    {" "}
                    <div style={{"display":"flex","gap":"8px","alignItems":"center","flexWrap":"wrap","paddingTop":"8px","borderTop":"1px solid #E4E7EC"}}>
                      {v.canAskDelTpl ? (
                        <>
                          <button type="button" className="link-btn" onClick={ev(v.askDelTpl)} style={{"color":"#B42318"}}>
                            {"Delete this template"}
                          </button>
                        </>
                      ) : null}
                      {" "}
                      {v.confirmDelTpl ? (
                        <>
                          <span style={{"fontSize":"13px","color":"#B42318"}}>
                            {"Delete “"}{tx(v.tplEd?.name)}{"”? Buildings keep their steps."}
                          </span>
                          {" "}
                          <button type="button" className="btn danger" onClick={ev(v.doDelTpl)}>
                            {"Delete"}
                          </button>
                          {" "}
                          <button type="button" className="btn" onClick={ev(v.cancelDelTpl)}>
                            {"Cancel"}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
