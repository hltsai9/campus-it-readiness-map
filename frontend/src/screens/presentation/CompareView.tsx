// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function CompareView({ v }: { v: VM }) {
  return (
    <>
      {v.comparing ? (
        <>
          <div style={{"padding":"14px 20px 28px","display":"flex","flexDirection":"column","gap":"20px"}}>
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
              <h2 className="hd" style={{"margin":"0","fontSize":"22px","fontWeight":"600"}}>
                {"Comparing "}{tx(v.cmp?.count)}{" buildings"}
              </h2>
              {" "}
              <p className="muted" style={{"marginTop":"4px"}}>
                {"Shift-click buildings on the map to add or remove them. Click a building's code to open it."}
              </p>
              {" "}
              <div style={{"display":"flex","flexWrap":"wrap","gap":"6px","marginTop":"10px"}}>
                {((v.cmp?.rows) || []).map((cr: any, i8: number) => (
                  <Fragment key={i8}>
                    <span className="cmpchip">
                      <span className="sw" style={css(`background: ${s(cr?.roof)}`)} />
                      {tx(cr?.code)}
                      <button type="button" aria-label={`Remove ${s(cr?.code)} from comparison`} onClick={ev(cr?.remove)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                      </button>
                    </span>
                  </Fragment>
                ))}
              </div>
            </div>
            {" "}
            <section>
              <h3 className="sh">
                {"Progress"}
              </h3>
              {" "}
              <table className="ptable">
                <thead>
                  <tr>
                    <th scope="col" style={{"width":"26%"}}>
                      {"Building"}
                    </th>
                    <th scope="col" style={{"width":"30%"}}>
                      {"Progress"}
                    </th>
                    <th scope="col" style={{"width":"20%"}}>
                      {"Current stage"}
                    </th>
                    <th scope="col" style={{"width":"24%"}}>
                      {"Next milestone"}
                    </th>
                  </tr>
                </thead>
                {" "}
                <tbody>
                  {((v.cmp?.rows) || []).map((cr: any, i9: number) => (
                    <Fragment key={i9}>
                      <tr>
                        <th scope="row" style={{"textAlign":"left","fontWeight":"400"}}>
                          <div style={{"display":"flex","flexDirection":"column","gap":"2px"}}>
                            <button type="button" className="link-btn mono" style={{"padding":"0","minHeight":"24px","justifyContent":"flex-start","fontWeight":"700"}} onClick={ev(cr?.focus)}>
                              {tx(cr?.code)}
                            </button>
                            <span style={{"fontSize":"12px","color":"#475467"}}>
                              {tx(cr?.name)}
                            </span>
                          </div>
                        </th>
                        {" "}
                        <td>
                          <div style={{"display":"flex","flexDirection":"column","gap":"4px"}}>
                            <div style={{"display":"flex","alignItems":"center","gap":"8px"}}>
                              <span className="bar">
                                <span className="bar-fill" style={css(`width: ${s(cr?.pct)}%; background: ${s(cr?.roof)}`)} />
                              </span>
                              <span className="mono" style={{"fontWeight":"600","width":"36px","textAlign":"right"}}>
                                {tx(cr?.pct)}{"%"}
                              </span>
                            </div>
                            {cr?.hasParts ? (
                              <>
                                <span style={{"fontSize":"11.5px","color":"#475467"}}>
                                  {tx(cr?.parts)}
                                </span>
                              </>
                            ) : null}
                          </div>
                        </td>
                        {" "}
                        <td>
                          {tx(cr?.stage)}
                        </td>
                        {" "}
                        <td style={css(`color: ${s(cr?.msColor)}; font-size: 12.5px`)}>
                          {tx(cr?.ms)}
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </section>
            {" "}
            <section>
              <h3 className="sh">
                {"Budget"}
              </h3>
              {" "}
              <table className="ptable">
                <thead>
                  <tr>
                    <th scope="col" style={{"width":"26%"}}>
                      {"Building"}
                    </th>
                    <th scope="col" style={{"width":"28%","textAlign":"right"}}>
                      {"Received / planned"}
                    </th>
                    <th scope="col" style={{"width":"16%","textAlign":"right"}}>
                      {"On POs"}
                    </th>
                    <th scope="col" style={{"width":"14%","textAlign":"right"}}>
                      {"Paid"}
                    </th>
                    <th scope="col" style={{"width":"16%"}}>
                      {"Flags"}
                    </th>
                  </tr>
                </thead>
                {" "}
                <tbody>
                  {((v.cmp?.rows) || []).map((cr: any, i9: number) => (
                    <Fragment key={i9}>
                      <tr>
                        <th scope="row" className="mono" style={{"textAlign":"left"}}>
                          {tx(cr?.code)}
                        </th>
                        {" "}
                        <td className="mono" style={{"textAlign":"right"}}>
                          {tx(cr?.bRec)}
                        </td>
                        {" "}
                        <td className="mono" style={{"textAlign":"right"}}>
                          {tx(cr?.bCom)}
                        </td>
                        {" "}
                        <td className="mono" style={{"textAlign":"right"}}>
                          {tx(cr?.bPaid)}
                        </td>
                        {" "}
                        <td>
                          <div style={{"display":"flex","flexDirection":"column","gap":"2px","fontSize":"11.5px","fontWeight":"600"}}>
                            {cr?.bLate ? (
                              <>
                                <span style={{"color":"#7A4D0B"}}>
                                  {"Tranche late"}
                                </span>
                              </>
                            ) : null}
                            {cr?.bOver ? (
                              <>
                                <span style={{"color":"#912018"}}>
                                  {"POs over received"}
                                </span>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </section>
            {" "}
            <section>
              <h3 className="sh">
                {"Progress by stage"}
              </h3>
              {" "}
              <div className="heatwrap">
                <table className="ptable heat">
                  <thead>
                    <tr>
                      <th scope="col">
                        {"Building"}
                      </th>
                      {((v.cmp?.cols) || []).map((cc: any, i11: number) => (
                        <Fragment key={i11}>
                          <th scope="col" style={{"textAlign":"center"}}>
                            {tx(cc?.name)}
                          </th>
                        </Fragment>
                      ))}
                    </tr>
                  </thead>
                  {" "}
                  <tbody>
                    {((v.cmp?.matrix) || []).map((mr: any, i10: number) => (
                      <Fragment key={i10}>
                        <tr>
                          <th scope="row" className="mono" style={{"textAlign":"left"}}>
                            {tx(mr?.code)}
                          </th>
                          {((mr?.cells) || []).map((mc: any, i13: number) => (
                            <Fragment key={i13}>
                              <td className="hc" style={css(`background: ${s(mc?.bg)}; color: ${s(mc?.color)}`)}>
                                {tx(mc?.text)}
                              </td>
                            </Fragment>
                          ))}
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            {" "}
            <section>
              <h3 className="sh">
                {"Milestone timeline"}
              </h3>
              {" "}
              {v.cmp?.hasTl ? (
                <>
                  <div className="tlwrap">
                    {((v.cmp?.tl) || []).map((tl: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className="tlrow">
                          <span className="mono" style={{"fontSize":"12.5px","fontWeight":"700"}}>
                            {tx(tl?.code)}
                          </span>
                          {" "}
                          <div className="tltrack">
                            {((tl?.dots) || []).map((dt: any, i14: number) => (
                              <Fragment key={i14}>
                                <span className={dt?.cls} style={css(`left: ${s(dt?.left)}%`)} title={dt?.tip} role="img" aria-label={dt?.tip} />
                              </Fragment>
                            ))}
                          </div>
                        </div>
                      </Fragment>
                    ))}
                    {" "}
                    <div className="tlaxis">
                      {((v.cmp?.ticks) || []).map((tk: any, i11: number) => (
                        <Fragment key={i11}>
                          <span className="tltick" style={css(`left: ${s(tk?.left)}%`)}>
                            {tx(tk?.label)}
                          </span>
                        </Fragment>
                      ))}
                      {" "}
                      <span className="tltoday" style={css(`left: ${s(v.cmp?.todayLeft)}%; top: -200px`)} aria-hidden="true" />
                    </div>
                  </div>
                  {" "}
                  <div style={{"display":"flex","gap":"16px","flexWrap":"wrap","marginTop":"8px","fontSize":"12px","color":"#475467"}}>
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}>
                      <span className="msdot done" style={{"margin":"0"}} />
                      {"Reached"}
                    </span>
                    {" "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}>
                      <span className="msdot next" style={{"margin":"0"}} />
                      {"Upcoming"}
                    </span>
                    {" "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}>
                      <span className="msdot late" style={{"margin":"0"}} />
                      {"Late"}
                    </span>
                    {" "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"6px"}}>
                      <span style={{"width":"0","height":"14px","borderLeft":"2px dashed #B42318"}} />
                      {"Today"}
                    </span>
                    {" "}
                    <span>
                      {"Hover a dot to see the milestone."}
                    </span>
                  </div>
                </>
              ) : null}
              {" "}
              {v.cmp?.noTl ? (
                <>
                  <p className="muted">
                    {"None of these buildings has dated milestones yet."}
                  </p>
                </>
              ) : null}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
