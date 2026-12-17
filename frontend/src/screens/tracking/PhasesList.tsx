// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function PhasesList({ v }: { v: VM }) {
  return (
    <>
      {v.tabPhases ? (
        <>
          <div style={{"padding":"16px 20px 28px","display":"flex","flexDirection":"column","gap":"16px"}}>
            <div style={{"display":"flex","alignItems":"flex-start","justifyContent":"space-between","gap":"10px"}}>
              <div>
                <h2 className="hd" style={{"margin":"0","fontSize":"18px","fontWeight":"600"}}>
                  {"Budget phases"}
                </h2>
                {" "}
                <p className="muted" style={{"marginTop":"4px"}}>
                  {"Each phase holds the money tranches for a group of buildings. A tranche is due when the lead building ticks its gate step."}
                </p>
              </div>
              {" "}
              <button type="button" className="btn" onClick={ev(v.addPhase)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {"New phase"}
              </button>
            </div>
            {" "}
            {v.noPhases ? (
              <>
                <p className="muted">
                  {"No phases yet. Choose New phase to group buildings and set their tranches."}
                </p>
              </>
            ) : null}
            {" "}
            {((v.phCards) || []).map((pc: any, i6: number) => (
              <Fragment key={i6}>
                <div className="phcard">
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"8px"}}>
                    <h3 className="sh" style={{"margin":"0"}}>
                      {tx(pc?.name)}
                    </h3>
                    {" "}
                    <button type="button" className="link-btn" onClick={ev(pc?.toggleEdit)}>
                      {tx(pc?.editLabel)}
                    </button>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"2px"}}>
                    {tx(pc?.countText)}{" · lead "}{tx(pc?.leadText)}
                  </p>
                  {" "}
                  <p style={{"margin":"4px 0 0","fontSize":"12.5px","color":"#344054"}}>
                    {tx(pc?.membersText)}
                  </p>
                  {" "}
                  {pc?.leadWarn ? (
                    <>
                      <p className="bwarn amber">
                        {tx(pc?.leadWarnText)}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {pc?.noLeadWarn ? (
                    <>
                      <p className="bwarn amber">
                        {"This phase has no fab, so the first building leads it. Pick a lead in Edit if another building should release the money."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <div className="bstat" style={{"marginTop":"10px"}}>
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#C3C9D1"}} />
                        {"Planned"}
                      </span>
                      <span className="v">
                        {tx(pc?.planned)}
                      </span>
                      <span className="s">
                        {"All tranches"}
                      </span>
                    </div>
                    {" "}
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#9CC5B2"}} />
                        {"Received"}
                      </span>
                      <span className="v">
                        {tx(pc?.received)}
                      </span>
                      <span className="s">
                        {tx(pc?.recSub)}
                      </span>
                    </div>
                    {" "}
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#6F95C6"}} />
                        {"On POs"}
                      </span>
                      <span className="v">
                        {tx(pc?.used)}
                      </span>
                      <span className="s">
                        {tx(pc?.usedSub)}
                      </span>
                    </div>
                    {" "}
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#1B2E4B"}} />
                        {"Paid"}
                      </span>
                      <span className="v">
                        {tx(pc?.paid)}
                      </span>
                      <span className="s">
                        {tx(pc?.paidSub)}
                      </span>
                    </div>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"6px"}}>
                    {tx(pc?.readyText)}
                  </p>
                  {" "}
                  {pc?.over ? (
                    <>
                      <p className="bwarn red">
                        {tx(pc?.overText)}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {pc?.ahead ? (
                    <>
                      <p className="bwarn amber">
                        {tx(pc?.aheadText)}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {pc?.early ? (
                    <>
                      <p className="bwarn amber">
                        {tx(pc?.earlyText)}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {pc?.budgetGap ? (
                    <>
                      <p className="bwarn amber">
                        {tx(pc?.budgetGapText)}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {pc?.viewing ? (
                    <>
                      <p className="subh" style={{"marginTop":"14px"}}>
                        {"Tranches"}
                      </p>
                      {" "}
                      {pc?.noTranches ? (
                        <>
                          <p className="muted" style={{"fontSize":"12.5px","marginTop":"4px"}}>
                            {"No tranches yet. Choose Edit to add them."}
                          </p>
                        </>
                      ) : null}
                      {" "}
                      <table className="ptable ttable" style={{"marginTop":"6px"}}>
                        <thead>
                          <tr>
                            <th scope="col" style={{"width":"11%"}}>
                              {"Got it"}
                            </th>
                            <th scope="col" style={{"width":"9%"}}>
                              {"#"}
                            </th>
                            <th scope="col" style={{"width":"34%"}}>
                              {"Due at"}
                            </th>
                            <th scope="col" style={{"width":"20%","textAlign":"right"}}>
                              {"Amount"}
                            </th>
                            <th scope="col" style={{"width":"26%"}}>
                              {"Status"}
                            </th>
                          </tr>
                        </thead>
                        {" "}
                        <tbody>
                          {((pc?.rows) || []).map((pr: any, i13: number) => (
                            <Fragment key={i13}>
                              <tr>
                                <td>
                                  <input type="checkbox" aria-label={`Received tranche ${s(pr?.label)}`} checked={pr?.received} onChange={ev(pr?.toggle)} />
                                </td>
                                {" "}
                                <th scope="row" className="mono" style={{"textAlign":"left"}}>
                                  {tx(pr?.label)}
                                </th>
                                {" "}
                                <td>
                                  {tx(pr?.gateText)}
                                </td>
                                {" "}
                                <td className="mono" style={{"textAlign":"right"}}>
                                  {tx(pr?.amount)}
                                </td>
                                {" "}
                                <td style={css(`color: ${s(pr?.color)}; font-weight: 500`)}>
                                  {tx(pr?.state)}
                                </td>
                              </tr>
                            </Fragment>
                          ))}
                        </tbody>
                      </table>
                      {" "}
                      <p className="subh" style={{"marginTop":"16px"}}>
                        {"PO list"}
                      </p>
                      {" "}
                      <p className="muted" style={{"fontSize":"12.5px","marginTop":"2px"}}>
                        {"Upload a CSV with these columns: Phase, Building, Source, PO / PR number, Owner, Description / category, Supplier, Notes, Amount, Paid. Paid can be an amount, a percent such as 40%, or yes / no. From Excel, use File, Save As, CSV. The template comes filled with this phase's current POs."}
                      </p>
                      {" "}
                      <div style={{"display":"flex","gap":"8px","flexWrap":"wrap","marginTop":"8px"}}>
                        <label className="btn filebtn">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                          </svg>
                          {"Upload PO list"}
                          <input type="file" accept=".csv,text/csv" onChange={ev(pc?.poUpload?.onFile)} />
                        </label>
                        {" "}
                        <button type="button" className="btn" onClick={ev(pc?.poUpload?.download)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 4v12M7 11l5 5 5-5M5 20h14" />
                          </svg>
                          {"Download template"}
                        </button>
                      </div>
                      {" "}
                      {pc?.poUpload?.hasDone ? (
                        <>
                          <div className="bwarn green" style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                            <span style={{"flex":"1"}}>
                              {tx(pc?.poUpload?.doneText)}
                            </span>
                            <button type="button" className="btn ibtn sm" aria-label="Close message" onClick={ev(pc?.poUpload?.closeDone)}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M6 6l12 12M18 6L6 18" />
                              </svg>
                            </button>
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {pc?.poUpload?.err ? (
                        <>
                          <div className="bwarn red" style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                            <span style={{"flex":"1"}}>
                              {tx(pc?.poUpload?.fileName)}{": "}{tx(pc?.poUpload?.errText)}
                            </span>
                            <button type="button" className="btn ibtn sm" aria-label="Close message" onClick={ev(pc?.poUpload?.cancel)}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M6 6l12 12M18 6L6 18" />
                              </svg>
                            </button>
                          </div>
                        </>
                      ) : null}
                      {" "}
                      {pc?.poUpload?.preview ? (
                        <>
                          <div className="poprev">
                            <p className="subh">
                              {"Check before saving: "}{tx(pc?.poUpload?.fileName)}
                            </p>
                            {" "}
                            <p style={{"margin":"4px 0 0","fontSize":"12.5px","color":"#344054"}}>
                              {tx(pc?.poUpload?.summary)}
                            </p>
                            {" "}
                            {pc?.poUpload?.hasAdds ? (
                              <>
                                <p className="poprev-h">
                                  {"Add"}
                                </p>
                                {" "}
                                {((pc?.poUpload?.adds) || []).map((x: any, i16: number) => (
                                  <Fragment key={i16}>
                                    <p className="poprev-r">
                                      {tx(x?.text)}
                                    </p>
                                  </Fragment>
                                ))}
                              </>
                            ) : null}
                            {" "}
                            {pc?.poUpload?.hasUpdates ? (
                              <>
                                <p className="poprev-h">
                                  {"Update"}
                                </p>
                                {" "}
                                {((pc?.poUpload?.updates) || []).map((x: any, i16: number) => (
                                  <Fragment key={i16}>
                                    <p className="poprev-r">
                                      {tx(x?.text)}
                                    </p>
                                  </Fragment>
                                ))}
                              </>
                            ) : null}
                            {" "}
                            {pc?.poUpload?.hasRemoves ? (
                              <>
                                <p className="poprev-h">
                                  {"Remove"}
                                </p>
                                {" "}
                                {((pc?.poUpload?.removes) || []).map((x: any, i16: number) => (
                                  <Fragment key={i16}>
                                    <p className="poprev-r">
                                      {tx(x?.text)}
                                    </p>
                                  </Fragment>
                                ))}
                              </>
                            ) : null}
                            {" "}
                            {pc?.poUpload?.hasFlagged ? (
                              <>
                                <p className="poprev-h" style={{"color":"#7A4D0B"}}>
                                  {tx(pc?.poUpload?.flaggedHead)}
                                </p>
                                {" "}
                                {((pc?.poUpload?.flagged) || []).map((x: any, i16: number) => (
                                  <Fragment key={i16}>
                                    <p className="poprev-r">
                                      {tx(x?.text)}
                                    </p>
                                  </Fragment>
                                ))}
                              </>
                            ) : null}
                            {" "}
                            {pc?.poUpload?.hasOther ? (
                              <>
                                <p className="poprev-r" style={{"marginTop":"8px"}}>
                                  {tx(pc?.poUpload?.otherText)}
                                </p>
                              </>
                            ) : null}
                            {" "}
                            {pc?.poUpload?.canRemove ? (
                              <>
                                <label className="ckrow" style={{"marginTop":"8px","fontSize":"13px"}}>
                                  <input type="checkbox" checked={pc?.poUpload?.removeMissing} onChange={ev(pc?.poUpload?.toggleRemove)} />
                                  {tx(pc?.poUpload?.removeLabel)}
                                </label>
                              </>
                            ) : null}
                            {" "}
                            <div style={{"display":"flex","gap":"8px","marginTop":"10px"}}>
                              <button type="button" className="btn primary" disabled={pc?.poUpload?.applyDisabled} onClick={ev(pc?.poUpload?.apply)}>
                                {"Apply"}
                              </button>
                              {" "}
                              <button type="button" className="btn" onClick={ev(pc?.poUpload?.cancel)}>
                                {"Cancel"}
                              </button>
                            </div>
                          </div>
                        </>
                      ) : null}
                    </>
                  ) : null}
                  {" "}
                  {pc?.editing ? (
                    <>
                      <div style={{"display":"flex","flexDirection":"column","gap":"12px","marginTop":"14px"}}>
                        <label className="fld">
                          <span>
                            {"Phase name"}
                          </span>
                          <input className="inp" type="text" value={pc?.name} onChange={ev(pc?.rename)} />
                        </label>
                        {" "}
                        <div>
                          <p className="subh">
                            {"Buildings in this phase"}
                          </p>
                          {" "}
                          <p className="muted" style={{"fontSize":"12px","marginTop":"2px"}}>
                            {"A building belongs to one phase. Ticking one that is in another phase moves it here."}
                          </p>
                          {" "}
                          <div className="phmembers">
                            {((pc?.memberRows) || []).map((mr: any, i14: number) => (
                              <Fragment key={i14}>
                                <label className="ckrow" style={{"fontSize":"13px"}}>
                                  <input type="checkbox" checked={mr?.on} onChange={ev(mr?.toggle)} />
                                  {tx(mr?.label)}
                                  {mr?.hasOther ? (
                                    <>
                                      <span style={{"marginLeft":"6px","fontSize":"12px","color":"#475467"}}>
                                        {tx(mr?.otherText)}
                                      </span>
                                    </>
                                  ) : null}
                                </label>
                              </Fragment>
                            ))}
                          </div>
                        </div>
                        {" "}
                        <label className="fld">
                          <span>
                            {"Lead building (its steps release the money)"}
                          </span>
                          {" "}
                          <select className="inp" value={pc?.leadId} onChange={ev(pc?.setLead)}>
                            <option value="">
                              {"Pick for me (first fab)"}
                            </option>
                            {" "}
                            {((pc?.leadOpts) || []).map((lo: any, i14: number) => (
                              <Fragment key={i14}>
                                <option value={lo?.id}>
                                  {tx(lo?.label)}
                                </option>
                              </Fragment>
                            ))}
                          </select>
                        </label>
                        {" "}
                        <div>
                          <p className="subh">
                            {"Tranches"}
                          </p>
                          {" "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"8px","marginTop":"6px"}}>
                            {((pc?.rows) || []).map((pr: any, i14: number) => (
                              <Fragment key={i14}>
                                <div className="phtr">
                                  <span className="mono" style={{"fontWeight":"700","fontSize":"12.5px"}}>
                                    {tx(pr?.label)}
                                  </span>
                                  {" "}
                                  <label className="fld">
                                    <span>
                                      {"Amount ($)"}
                                    </span>
                                    <input className="inp sm mono" type="number" min="0" step="1000" value={pr?.amountRaw} onChange={ev(pr?.setAmount)} />
                                  </label>
                                  {" "}
                                  <label className="fld">
                                    <span>
                                      {"Due when the lead ticks"}
                                    </span>
                                    {" "}
                                    <select className="inp sm" value={pr?.gateId} onChange={ev(pr?.setGate)}>
                                      <option value="">
                                        {"No gate: months before target"}
                                      </option>
                                      {" "}
                                      {((pc?.leadSteps) || []).map((ls: any, i19: number) => (
                                        <Fragment key={i19}>
                                          <option value={ls?.id}>
                                            {tx(ls?.label)}
                                          </option>
                                        </Fragment>
                                      ))}
                                    </select>
                                  </label>
                                  {" "}
                                  <button type="button" className="btn ibtn sm danger" aria-label={`Remove tranche ${s(pr?.label)}`} onClick={ev(pr?.remove)}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                      <path d="M6 6l12 12M18 6L6 18" />
                                    </svg>
                                  </button>
                                  {" "}
                                  {pr?.noGate ? (
                                    <>
                                      <label className="fld" style={{"gridColumn":"2 / 4","flexDirection":"row","alignItems":"center","gap":"6px"}}>
                                        <input className="inp sm" type="number" min="0" max="120" aria-label={`Months before target for tranche ${s(pr?.label)}`} value={pr?.months} onChange={ev(pr?.setMonths)} style={{"width":"64px"}} />
                                        <span>
                                          {"months before the lead's target date"}
                                        </span>
                                      </label>
                                    </>
                                  ) : null}
                                </div>
                              </Fragment>
                            ))}
                            {" "}
                            <div>
                              <button type="button" className="btn" onClick={ev(pc?.addTranche)}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                  <path d="M12 5v14M5 12h14" />
                                </svg>
                                {"Add tranche"}
                              </button>
                            </div>
                          </div>
                        </div>
                        {" "}
                        {pc?.canAskDel ? (
                          <>
                            <div>
                              <button type="button" className="btn danger" onClick={ev(pc?.askDel)}>
                                {"Delete phase"}
                              </button>
                            </div>
                          </>
                        ) : null}
                        {" "}
                        {pc?.confirmDel ? (
                          <>
                            <div className="bwarn red" style={{"display":"flex","flexDirection":"column","gap":"8px"}}>
                              <span>
                                {"Delete "}{tx(pc?.name)}{" and its tranches? Its buildings keep their POs and leave the phase."}
                              </span>
                              {" "}
                              <div style={{"display":"flex","gap":"8px"}}>
                                <button type="button" className="btn danger" onClick={ev(pc?.doDel)}>
                                  {"Delete phase"}
                                </button>
                                <button type="button" className="btn" onClick={ev(pc?.cancelDel)}>
                                  {"Cancel"}
                                </button>
                              </div>
                            </div>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              </Fragment>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
