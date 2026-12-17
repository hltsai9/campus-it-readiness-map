// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function BuildingDetail({ v }: { v: VM }) {
  return (
    <>
      {v.trackDetail ? (
        <>
          <div style={{"padding":"14px 20px 28px","display":"flex","flexDirection":"column","gap":"18px"}}>
            <div>
              <button type="button" className="link-btn" onClick={ev(v.clearSel)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                {"All buildings"}
              </button>
            </div>
            {" "}
            <div>
              <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                <span className="mono" style={{"fontSize":"13px","fontWeight":"700","color":"#475467"}}>
                  {tx(v.selB?.code)}
                </span>
                {" "}
                <span className="chip">
                  <span className="sw" style={css(`background: ${s(v.selB?.roof)}`)} />
                  {tx(v.selB?.statusLabel)}
                </span>
              </div>
              {" "}
              <h2 className="hd" style={{"margin":"6px 0 0","fontSize":"24px","fontWeight":"600"}}>
                {tx(v.selB?.name)}
              </h2>
              {" "}
              <p className="muted" style={{"marginTop":"2px"}}>
                {tx(v.selB?.type)}{" · "}{tx(v.selB?.floors)}{" floors · "}{tx(v.selB?.bstateLabel)}
              </p>
            </div>
            {" "}
            <div>
              <div style={{"display":"flex","justifyContent":"space-between","fontSize":"13px"}}>
                <span>
                  {"Overall progress"}
                </span>
                {" "}
                <span className="mono" style={{"fontWeight":"600"}}>
                  {tx(v.selB?.pct)}{"%"}
                </span>
              </div>
              {" "}
              <span className="bar" style={{"marginTop":"8px","height":"8px"}}>
                <span className="bar-fill" style={css(`width: ${s(v.selB?.pct)}%; background: ${s(v.selB?.roof)}`)} />
              </span>
              {" "}
              {v.selB?.split ? (
                <>
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"14px","marginTop":"12px"}}>
                    {((v.selParts) || []).map((sp: any, i10: number) => (
                      <Fragment key={i10}>
                        <div>
                          <div style={{"display":"flex","justifyContent":"space-between","fontSize":"12.5px"}}>
                            <span style={{"fontWeight":"600"}}>
                              {tx(sp?.name)}
                            </span>
                            <span className="mono">
                              {tx(sp?.pct)}{"%"}
                            </span>
                          </div>
                          {" "}
                          <span className="bar" style={{"marginTop":"6px"}}>
                            <span className="bar-fill" style={css(`width: ${s(sp?.pct)}%; background: ${s(sp?.roof)}`)} />
                          </span>
                          {" "}
                          <span style={{"display":"block","marginTop":"4px","fontSize":"12px","color":"#475467"}}>
                            {tx(sp?.stage)}
                          </span>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            {" "}
            <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"12px","padding":"12px 0","borderTop":"1px solid #E4E7EC","borderBottom":"1px solid #E4E7EC"}}>
              <div style={{"display":"flex","flexDirection":"column","gap":"3px","minWidth":"0"}}>
                <span style={{"fontSize":"12px","color":"#475467"}}>
                  {"Target date"}
                </span>
                <span style={css(`font-size: 13px; font-weight: 500; color: ${s(v.selB?.targetColor)}`)}>
                  {tx(v.selB?.targetText)}
                </span>
              </div>
              {" "}
              <div style={{"display":"flex","flexDirection":"column","gap":"3px","minWidth":"0"}}>
                <span style={{"fontSize":"12px","color":"#475467"}}>
                  {"Owner"}
                </span>
                <span style={{"fontSize":"13px","fontWeight":"500","overflow":"hidden","textOverflow":"ellipsis"}}>
                  {tx(v.selB?.ownerText)}
                </span>
              </div>
              {" "}
              <div style={{"display":"flex","flexDirection":"column","gap":"3px","minWidth":"0"}}>
                <span style={{"fontSize":"12px","color":"#475467"}}>
                  {"Last update"}
                </span>
                <span style={{"fontSize":"13px","fontWeight":"500"}}>
                  {tx(v.selB?.updatedText)}
                </span>
              </div>
            </div>
            {" "}
            <div>
              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"8px"}}>
                <h3 className="sh" style={{"margin":"0"}}>
                  {"Milestones"}
                </h3>
                {" "}
                <button type="button" className="link-btn" onClick={ev(v.ms?.toggleEdit)}>
                  {tx(v.ms?.editLabel)}
                </button>
              </div>
              {" "}
              {v.ms?.summary ? (
                <>
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"2px"}}>
                    {tx(v.ms?.summaryText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.ms?.viewing ? (
                <>
                  {v.ms?.empty ? (
                    <>
                      <p className="muted" style={{"marginTop":"8px"}}>
                        {"No milestones yet. Choose Edit to add target dates, such as rooms handed over, network live or go-live."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <div style={{"display":"flex","flexDirection":"column","marginTop":"6px"}}>
                    {((v.ms?.rows) || []).map((m: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className="ms">
                          <span className={m?.dotCls} />
                          {" "}
                          <span className="msname">
                            {tx(m?.name)}
                          </span>
                          {" "}
                          <span className="msdate" style={css(`color: ${s(m?.color)}`)}>
                            {tx(m?.dateText)}
                          </span>
                          {" "}
                          <span className="msmeta">
                            <span style={css(`color: ${s(m?.color)}; font-weight: 500`)}>
                              {tx(m?.state)}
                            </span>
                            {" · "}{tx(m?.basis)}
                          </span>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : null}
              {" "}
              {v.ms?.editing ? (
                <>
                  <div style={{"display":"flex","flexDirection":"column","marginTop":"6px","borderTop":"1px solid #EEF0F3"}}>
                    {((v.ms?.edRows) || []).map((m: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className="msed">
                          <div style={{"display":"flex","flexDirection":"column","gap":"6px","minWidth":"0"}}>
                            <input className="inp sm" type="text" placeholder="Milestone name" aria-label="Milestone name" value={m?.name} onChange={ev(m?.setName)} />
                            {" "}
                            <div className="row2">
                              <input className="inp sm" type="date" aria-label="Milestone date" value={m?.date} onChange={ev(m?.setDate)} />
                              {" "}
                              <div className="selwrap">
                                <select className="inp sm" aria-label="Milestone reached when" value={m?.stepId} onChange={ev(m?.setStep)}>
                                  <option value="">
                                    {"Mark reached by hand"}
                                  </option>
                                  {" "}
                                  {((v.ms?.stepOpts) || []).map((o: any, i17: number) => (
                                    <Fragment key={i17}>
                                      <option value={o?.id}>
                                        {tx(o?.label)}
                                      </option>
                                    </Fragment>
                                  ))}
                                </select>
                                {" "}
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M6 9l6 6 6-6" />
                                </svg>
                              </div>
                            </div>
                            {" "}
                            {m?.manual ? (
                              <>
                                <label className="ckrow" style={{"minHeight":"28px","fontSize":"13px"}}>
                                  <input type="checkbox" checked={m?.done} onChange={ev(m?.toggleDone)} />
                                  {"Reached"}
                                </label>
                              </>
                            ) : null}
                          </div>
                          {" "}
                          <button type="button" className="btn ibtn sm danger" aria-label="Remove milestone" onClick={ev(m?.remove)}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                              <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                          </button>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                  {" "}
                  <div style={{"marginTop":"10px"}}>
                    <button type="button" className="btn" onClick={ev(v.ms?.add)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      {"Add milestone"}
                    </button>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12px","marginTop":"8px"}}>
                    {"Link a milestone to a construction step and it is reached automatically when that step is ticked."}
                  </p>
                </>
              ) : null}
            </div>
            {" "}
            <div>
              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"8px"}}>
                <h3 className="sh" style={{"margin":"0"}}>
                  {"Budget"}
                </h3>
                {" "}
                <button type="button" className="link-btn" onClick={ev(v.bud?.toggleEdit)}>
                  {tx(v.bud?.editLabel)}
                </button>
              </div>
              {" "}
              <div className="fld" style={{"marginTop":"8px"}}>
                <span id="lbl-bud-phases">
                  {"Funding phases"}
                </span>
                <div role="group" aria-labelledby="lbl-bud-phases" style={{"display":"flex","flexWrap":"wrap","gap":"6px 14px","marginTop":"2px"}}>
                  {((v.bud?.phaseChecks) || []).map((pc: any, i9: number) => (
                    <label key={i9} style={{"display":"flex","alignItems":"center","gap":"6px","fontSize":"13px","cursor":"pointer"}}>
                      <input type="checkbox" checked={!!pc?.on} onChange={ev(pc?.toggle)} />
                      {tx(pc?.label)}
                    </label>
                  ))}
                  {v.bud?.noPhaseOpts ? (
                    <span className="muted" style={{"fontSize":"12.5px"}}>
                      {"No phases yet. Set them up in the Phases list."}
                    </span>
                  ) : null}
                </div>
              </div>
              {v.bud?.manyPhases ? (
                <label className="fld" style={{"marginTop":"8px"}}>
                  <span>
                    {"Showing phase"}
                  </span>
                  <select className="inp" value={v.bud?.shownId} onChange={ev(v.bud?.setShown)}>
                    {((v.bud?.shownOpts) || []).map((so: any, i9: number) => (
                      <option key={i9} value={so?.id}>
                        {tx(so?.label)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {v.bud?.noPhase ? (
                <>
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"8px"}}>
                    {tx(v.bud?.noPhaseText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.inPhase ? (
                <>
                  <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"8px","marginTop":"10px"}}>
                    <span style={{"fontSize":"12.5px","color":"#344054"}}>
                      <span style={{"fontWeight":"600","color":"#0E1726"}}>
                        {tx(v.bud?.phaseName)}
                      </span>
                      {" · "}{tx(v.bud?.phaseLine)}
                    </span>
                    {" "}
                    <button type="button" className="link-btn" onClick={ev(v.bud?.openPhase)}>
                      {"Open phase"}
                    </button>
                  </div>
                  {" "}
                  <div className="bstat" style={{"marginTop":"8px"}}>
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#C3C9D1"}} />
                        {"Planned"}
                      </span>
                      <span className="v">
                        {tx(v.bud?.planned)}
                      </span>
                      <span className="s">
                        {"Whole phase"}
                      </span>
                    </div>
                    {" "}
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#9CC5B2"}} />
                        {"Received"}
                      </span>
                      <span className="v">
                        {tx(v.bud?.received)}
                      </span>
                      <span className="s">
                        {tx(v.bud?.recSub)}
                      </span>
                    </div>
                    {" "}
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#6F95C6"}} />
                        {"On POs"}
                      </span>
                      <span className="v">
                        {tx(v.bud?.committed)}
                      </span>
                      <span className="s">
                        {tx(v.bud?.comSub)}
                      </span>
                    </div>
                    {" "}
                    <div>
                      <span className="k">
                        <span className="sw" style={{"background":"#1B2E4B"}} />
                        {"Paid"}
                      </span>
                      <span className="v">
                        {tx(v.bud?.paid)}
                      </span>
                      <span className="s">
                        {tx(v.bud?.paidSub)}
                      </span>
                    </div>
                  </div>
                  {" "}
                  <div className="bbar" role="img" aria-label={`Phase budget received ${s(v.bud?.received)}, on purchase orders ${s(v.bud?.committed)}, paid ${s(v.bud?.paid)}, of ${s(v.bud?.planned)} planned`}>
                    <span style={css(`width: ${s(v.bud?.wRec)}%; background: #9CC5B2`)} />
                    {" "}
                    <span style={css(`width: ${s(v.bud?.wCom)}%; top: 3px; bottom: 3px; background: #6F95C6`)} />
                    {" "}
                    <span style={css(`width: ${s(v.bud?.wPaid)}%; top: 3px; bottom: 3px; background: #1B2E4B`)} />
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"6px"}}>
                    {tx(v.bud?.ownText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.over ? (
                <>
                  <p className="bwarn red">
                    {tx(v.bud?.overText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.ahead ? (
                <>
                  <p className="bwarn amber">
                    {tx(v.bud?.aheadText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.late ? (
                <>
                  <p className="bwarn amber">
                    {tx(v.bud?.lateText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.early ? (
                <>
                  <p className="bwarn amber">
                    {tx(v.bud?.earlyText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.poGap ? (
                <>
                  <p className="bwarn amber">
                    {tx(v.bud?.poGapText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.budgetGap ? (
                <>
                  <p className="bwarn amber">
                    {tx(v.bud?.budgetGapText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.noTarget ? (
                <>
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"8px"}}>
                    {"Some tranches have no gate step. Set the lead building's target date in Edit mode to see when they are due."}
                  </p>
                </>
              ) : null}
              {" "}
              {v.bud?.hasRows ? (
                <>
                  <p className="subh" style={{"marginTop":"16px"}}>
                    {"Phase tranches"}
                  </p>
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
                      {((v.bud?.rows) || []).map((br: any, i11: number) => (
                        <Fragment key={i11}>
                          <tr>
                            <td>
                              <input type="checkbox" aria-label={`Received tranche ${s(br?.label)}`} checked={br?.received} onChange={ev(br?.toggle)} />
                            </td>
                            {" "}
                            <th scope="row" className="mono" style={{"textAlign":"left"}}>
                              {tx(br?.label)}
                            </th>
                            {" "}
                            <td>
                              {tx(br?.gateText)}
                            </td>
                            {" "}
                            <td className="mono" style={{"textAlign":"right"}}>
                              {tx(br?.amount)}
                            </td>
                            {" "}
                            <td style={css(`color: ${s(br?.color)}; font-weight: 500`)}>
                              {tx(br?.state)}
                            </td>
                          </tr>
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                  {" "}
                  <p className="muted" style={{"fontSize":"12px","marginTop":"6px"}}>
                    {"Amounts and gate steps are set on the phase. Choose Open phase to change them."}
                  </p>
                </>
              ) : null}
              {" "}
              <p className="subh" style={{"marginTop":"16px"}}>
                {"This building's purchase orders"}
              </p>
              {" "}
              {v.bud?.viewing ? (
                <>
                  {v.bud?.noPos ? (
                    <>
                      <p className="muted" style={{"fontSize":"12.5px","marginTop":"4px"}}>
                        {"No purchase orders yet. Choose Edit to add them, or upload a PO list on the phase."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <table className="ptable ttable" style={{"marginTop":"6px"}}>
                    <thead>
                      <tr>
                        <th scope="col" style={{"width":"18%"}}>
                          {"PO / PR"}
                        </th>
                        <th scope="col" style={{"width":"34%"}}>
                          {"Description"}
                        </th>
                        <th scope="col" style={{"width":"16%","textAlign":"right"}}>
                          {"Amount"}
                        </th>
                        <th scope="col" style={{"width":"16%","textAlign":"right"}}>
                          {"Paid"}
                        </th>
                        <th scope="col" style={{"width":"16%"}}>
                          {"Paid %"}
                        </th>
                      </tr>
                    </thead>
                    {" "}
                    <tbody>
                      {((v.bud?.pos) || []).map((po: any, i11: number) => (
                        <Fragment key={i11}>
                          <tr>
                            <th scope="row" className="mono" style={{"textAlign":"left","fontWeight":"600"}}>
                              {tx(po?.ref)}
                            </th>
                            {" "}
                            <td>
                              {tx(po?.desc)}
                              {po?.hasMeta ? (
                                <>
                                  <span style={{"display":"block","fontSize":"11.5px","color":"#475467"}}>
                                    {tx(po?.meta)}
                                  </span>
                                </>
                              ) : null}
                              {po?.hasNotes ? (
                                <>
                                  <span style={{"display":"block","fontSize":"11.5px","color":"#475467","fontStyle":"italic"}}>
                                    {tx(po?.notes)}
                                  </span>
                                </>
                              ) : null}
                              <span style={{"display":"block","fontSize":"11.5px","color":"#475467"}}>
                                {tx(po?.whereText)}
                              </span>
                            </td>
                            {" "}
                            <td className="mono" style={{"textAlign":"right"}}>
                              {tx(po?.amount)}
                            </td>
                            {" "}
                            <td className="mono" style={{"textAlign":"right"}}>
                              {tx(po?.paid)}
                            </td>
                            {" "}
                            <td>
                              <div style={{"display":"flex","alignItems":"center","gap":"6px"}}>
                                <span className="bar">
                                  <span className="bar-fill" style={css(`width: ${s(po?.pct)}%; background: ${s(po?.barColor)}`)} />
                                </span>
                                <span className="mono" style={{"fontSize":"11.5px","width":"32px","textAlign":"right"}}>
                                  {tx(po?.pct)}{"%"}
                                </span>
                              </div>
                            </td>
                          </tr>
                        </Fragment>
                      ))}
                    </tbody>
                    {" "}
                    <tfoot>
                      <tr>
                        <th scope="row" style={{"textAlign":"left"}}>
                          {"Total"}
                        </th>
                        <td>
                          <br />
                        </td>
                        <td className="mono" style={{"textAlign":"right","fontWeight":"600"}}>
                          {tx(v.bud?.poTotal)}
                        </td>
                        <td className="mono" style={{"textAlign":"right","fontWeight":"600"}}>
                          {tx(v.bud?.paidTotal)}
                        </td>
                        <td>
                          <br />
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </>
              ) : null}
              {" "}
              {v.bud?.editing ? (
                <>
                  <div style={{"display":"flex","flexDirection":"column","gap":"10px","marginTop":"6px"}}>
                    {((v.bud?.pos) || []).map((po: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className="poed">
                          <label className="fld">
                            <span>
                              {"PO / PR number"}
                            </span>
                            <input className="inp sm mono" type="text" value={po?.refRaw} onChange={ev(po?.setRef)} />
                          </label>
                          {" "}
                          <label className="fld" style={{"gridColumn":"span 2"}}>
                            <span>
                              {"Description / category"}
                            </span>
                            <input className="inp sm" type="text" value={po?.descRaw} onChange={ev(po?.setDesc)} />
                          </label>
                          {" "}
                          <button type="button" className="btn ibtn sm danger" aria-label="Remove purchase order" onClick={ev(po?.remove)} style={{"alignSelf":"end"}}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                              <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                          </button>
                          {" "}
                          <label className="fld">
                            <span>
                              {"Amount ($)"}
                            </span>
                            <input className="inp sm mono" type="number" min="0" step="1000" value={po?.amountRaw} onChange={ev(po?.setAmount)} />
                          </label>
                          {" "}
                          <label className="fld">
                            <span>
                              {"Paid ($)"}
                            </span>
                            <input className="inp sm mono" type="number" min="0" step="1000" value={po?.paidRaw} onChange={ev(po?.setPaid)} />
                          </label>
                          {" "}
                          <label className="fld">
                            <span>
                              {"Supplier"}
                            </span>
                            <input className="inp sm" type="text" value={po?.supplierRaw} onChange={ev(po?.setSupplier)} />
                          </label>
                          {" "}
                          <span />
                          {" "}
                          <label className="fld">
                            <span>
                              {"Source"}
                            </span>
                            <input className="inp sm" type="text" value={po?.sourceRaw} onChange={ev(po?.setSource)} />
                          </label>
                          {" "}
                          <label className="fld">
                            <span>
                              {"Owner"}
                            </span>
                            <input className="inp sm" type="text" value={po?.ownerRaw} onChange={ev(po?.setOwner)} />
                          </label>
                          {" "}
                          <label className="fld">
                            <span>
                              {"Notes"}
                            </span>
                            <input className="inp sm" type="text" value={po?.notesRaw} onChange={ev(po?.setNotes)} />
                          </label>
                          <label className="fld" style={{"gridColumn":"1 / -1"}}>
                            <span>
                              {"Paid by phase"}
                            </span>
                            <select className="inp sm" value={po?.phaseIdRaw} onChange={ev(po?.setPhase)}>
                              <option value="">
                                {"No phase"}
                              </option>
                              {((po?.phaseOpts) || []).map((pho: any, i12: number) => (
                                <option key={i12} value={pho?.id}>
                                  {tx(pho?.label)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="fld" style={{"gridColumn":"1 / -1"}}>
                            <span>
                              {"Buildings it serves, with an optional share (blank = split evenly)"}
                            </span>
                            <div style={{"display":"flex","flexDirection":"column","gap":"4px"}}>
                              {((po?.bOpts) || []).map((bo: any, i12: number) => (
                                <div key={i12} style={{"display":"flex","alignItems":"center","gap":"8px","fontSize":"13px"}}>
                                  <label style={{"display":"flex","alignItems":"center","gap":"6px","flex":"1 1 auto","cursor":"pointer"}}>
                                    <input type="checkbox" checked={!!bo?.on} disabled={!!bo?.locked} onChange={ev(bo?.toggle)} />
                                    {tx(bo?.label)}
                                  </label>
                                  {bo?.on ? (
                                    <>
                                      <input className="inp sm mono" type="number" min="0" max="100" step="1" placeholder={bo?.evenText} aria-label={bo?.shareLabel} value={bo?.shareRaw} onChange={ev(bo?.setShare)} style={{"width":"72px"}} />
                                      <span className="muted" style={{"fontSize":"12px"}}>
                                        {"%"}
                                      </span>
                                    </>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </Fragment>
                    ))}
                    {" "}
                    <div>
                      <button type="button" className="btn" onClick={ev(v.bud?.addPo)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                        {"Add purchase order"}
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
            {" "}
            <div className={v.selB?.blockCls}>
              <label style={{"display":"flex","alignItems":"center","gap":"10px","minHeight":"32px","fontSize":"14px","fontWeight":"500","cursor":"pointer"}}>
                <input type="checkbox" checked={v.selB?.blocked} onChange={ev(v.tr?.toggleBlocked)} style={{"width":"17px","height":"17px","margin":"0","accentColor":"#A4461C"}} />
                {" Flag as blocked "}
              </label>
              {" "}
              {v.selB?.blocked ? (
                <>
                  <label className="fld" style={{"marginTop":"10px"}}>
                    <span>
                      {"What is blocking progress?"}
                    </span>
                    {" "}
                    <textarea className="inp" rows={3} value={v.selB?.blockNote} onChange={ev(v.tr?.note)} />
                  </label>
                </>
              ) : null}
            </div>
            {" "}
            <div>
              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"8px"}}>
                <h3 className="sh" style={{"margin":"0"}}>
                  {"Construction checklist"}
                </h3>
                {" "}
                <div style={{"display":"flex","gap":"2px"}}>
                  {v.notStepEdit ? (
                    <>
                      <button type="button" className="link-btn" onClick={ev(v.tr?.all)}>
                        {"Tick all"}
                      </button>
                      {" "}
                      <button type="button" className="link-btn" onClick={ev(v.tr?.none)}>
                        {"Clear"}
                      </button>
                    </>
                  ) : null}
                  {" "}
                  <button type="button" className="link-btn" onClick={ev(v.toggleStepEdit)}>
                    {tx(v.stepEditLabel)}
                  </button>
                </div>
              </div>
              {" "}
              <p className="muted" style={{"fontSize":"12.5px","marginTop":"2px"}}>
                {"Template: "}
                <span style={{"color":"#0E1726","fontWeight":"600"}}>
                  {tx(v.selB?.tplLabel)}
                </span>
                {" · "}{tx(v.selB?.tplNote)}
              </p>
              {" "}
              {v.selB?.split ? (
                <>
                  {v.notStepEdit ? (
                    <>
                      <div className="tabs" role="tablist" aria-label="Building part" style={{"marginTop":"10px"}}>
                        {((v.partTabs) || []).map((pt: any, i12: number) => (
                          <Fragment key={i12}>
                            <button type="button" role="tab" className={pt?.cls} aria-selected={pt?.on} onClick={ev(pt?.pick)}>
                              {tx(pt?.name)}{" · "}{tx(pt?.pct)}{"%"}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}
              {" "}
              {v.stepEdit ? (
                <>
                  <div style={{"display":"flex","flexDirection":"column","gap":"12px","marginTop":"12px"}}>
                    <p className="subh">
                      {"Start from a template"}
                    </p>
                    {" "}
                    <div className="tplpick">
                      {((v.tplChoices) || []).map((tc: any, i11: number) => (
                        <Fragment key={i11}>
                          <button type="button" className={tc?.cls} onClick={ev(tc?.pick)}>
                            <span>
                              {tx(tc?.name)}
                            </span>
                            <span className="mt-n2">
                              {tx(tc?.n)}{" steps"}
                            </span>
                          </button>
                        </Fragment>
                      ))}
                      {" "}
                      <button type="button" className={v.blankCls} onClick={ev(v.pickBlank)}>
                        <span>
                          {"Blank, no template"}
                        </span>
                        <span className="mt-n2">
                          {"0 steps"}
                        </span>
                      </button>
                    </div>
                    {" "}
                    <p className="muted" style={{"fontSize":"12px","marginTop":"6px"}}>
                      {"Choosing one replaces this building’s steps with a fresh copy. Ticks on steps that exist in both are kept."}
                    </p>
                    {" "}
                    <p className="subh" style={{"marginTop":"8px"}}>
                      {"Stages and steps for this building"}
                    </p>
                    {" "}
                    <div className="stgedlist">
                      {((v.bsStages) || []).map((sg: any, i11: number) => (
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
                      <button type="button" className="btn" onClick={ev(v.addBStage)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                        {"Add stage"}
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
              {" "}
              {v.notStepEdit ? (
                <>
                  {v.selB?.noSteps ? (
                    <>
                      <p className="muted" style={{"marginTop":"10px"}}>
                        {"This building has no construction steps yet. Choose Customize steps to start from a template or add your own."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  <div style={{"display":"flex","flexDirection":"column","marginTop":"8px","borderTop":"1px solid #E4E7EC"}}>
                    {((v.selStages) || []).map((sg: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className="stage">
                          <button type="button" className={sg?.headCls} aria-expanded={sg?.open} onClick={ev(sg?.toggle)}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(sg?.chev)}; transition: transform .15s`)}>
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                            {" "}
                            <span className="stgno">
                              {tx(sg?.n)}
                            </span>
                            {" "}
                            <span className="stgtitle">
                              {tx(sg?.name)}
                            </span>
                            {" "}
                            <span className="bar">
                              <span className="bar-fill" style={css(`width: ${s(sg?.pct)}%; background: ${s(sg?.barColor)}`)} />
                            </span>
                            {" "}
                            <span className="stgstate">
                              {tx(sg?.stateText)}
                            </span>
                          </button>
                          {" "}
                          {sg?.open ? (
                            <>
                              <div className="stgsteps">
                                {((sg?.steps) || []).map((st: any, i16: number) => (
                                  <Fragment key={i16}>
                                    <label className={st?.cls}>
                                      <input type="checkbox" checked={st?.done} onChange={ev(st?.toggle)} />
                                      {" "}
                                      <span className="snum mono">
                                        {tx(st?.n)}
                                      </span>
                                      {" "}
                                      <span className="sname">
                                        {tx(st?.name)}{" "}
                                        {st?.hasLinks ? (
                                          <>
                                            <span className="slinks">
                                              {((st?.links) || []).map((lk: any, i23: number) => (
                                                <Fragment key={i23}>
                                                  <a href={lk?.href} target="_blank" rel="noopener noreferrer">
                                                    {tx(lk?.text)}
                                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                      <path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
                                                    </svg>
                                                  </a>
                                                </Fragment>
                                              ))}
                                            </span>
                                          </>
                                        ) : null}
                                      </span>
                                      {" "}
                                      <span className="stag" style={css(`color: ${s(st?.tagColor)}`)}>
                                        {tx(st?.tag)}
                                      </span>
                                    </label>
                                  </Fragment>
                                ))}
                              </div>
                            </>
                          ) : null}
                        </div>
                      </Fragment>
                    ))}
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
