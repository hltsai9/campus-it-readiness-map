// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, s, tx } from '../view/jsx';
import type { VM } from '../view/types';

export function CssScene({ v }: { v: VM }) {
  return (
    <div style={css(`position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform-style: preserve-3d; transform: ${s(v.camTf)}`)}>
      <div className="ground" style={css(`left: ${s(v.gLeft)}px; top: ${s(v.gTop)}px; width: ${s(v.mapW)}px; height: ${s(v.mapD)}px; background-size: ${s(v.gridBg)}px ${s(v.gridBg)}px`)}>
        <div className="slab" style={css(`top: ${s(v.mapD)}px; width: ${s(v.mapW)}px; height: 16px; transform: rotateX(-90deg); background: #B2B9C3`)} />
        {" "}
        <div className="slab" style={css(`width: ${s(v.mapW)}px; height: 16px; transform: rotateX(-90deg)`)} />
        {" "}
        <div className="slab" style={css(`width: 16px; height: ${s(v.mapD)}px; transform: rotateY(90deg)`)} />
        {" "}
        <div className="slab" style={css(`left: ${s(v.mapW)}px; width: 16px; height: ${s(v.mapD)}px; transform: rotateY(90deg); background: #A7AFBA`)} />
        {" "}
        {((v.roads) || []).map((r: any, i4: number) => (
          <Fragment key={i4}>
            <div className={r?.cls} data-obj={`r:${s(r?.id)}`} style={css(`left: ${s(r?.left)}px; top: ${s(r?.top)}px; width: ${s(r?.w)}px; height: ${s(r?.d)}px; transform: translateZ(${s(r?.z)}px) rotate(${s(r?.ang)}deg)`)}>
              {r?.horiz ? (
                <>
                  <div className="dash-h" />
                </>
              ) : null}
              {" "}
              {r?.vert ? (
                <>
                  <div className="dash-v" />
                </>
              ) : null}
              {" "}
              {r?.isRound ? (
                <>
                  <div className="rb-ring" style={css(r?.ringSt)} />
                  <div className="rb-island" style={css(r?.islSt)} />
                </>
              ) : null}
              {" "}
              {r?.isLot ? (
                <>
                  <div className="lot-row a" />
                  <div className="lot-row b" />
                </>
              ) : null}
              {" "}
              {r?.isPond ? (
                <>
                  <div className="pond-w">
                    <div className="pond-r" />
                  </div>
                </>
              ) : null}
              {" "}
              {r?.isSolar ? (
                <>
                  <div className="solar-sh" />
                  <div className="solar-p" />
                </>
              ) : null}
              {" "}
              {r?.isYard ? (
                <>
                  {((r?.yItems) || []).map((yi: any, i9: number) => (
                    <Fragment key={i9}>
                      <div className="yard-i" style={css(yi?.st)} />
                    </Fragment>
                  ))}
                </>
              ) : null}
              {" "}
              {r?.isFence ? (
                <>
                  <div className={r?.fenceCls} />
                </>
              ) : null}
              {" "}
              {r?.isCurve ? (
                <>
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <path d={r?.arcD} fill="none" stroke="#4A515C" strokeWidth={r?.arcEdge} />
                    <path d={r?.arcD} fill="none" stroke="#5B6370" strokeWidth={r?.arcW} />
                    <path d={r?.arcD} fill="none" stroke="rgba(255,255,255,.85)" strokeWidth={r?.arcDashW} strokeDasharray={r?.arcDash} />
                  </svg>
                </>
              ) : null}
              {" "}
              {r?.sel ? (
                <>
                  <div className="selbox" />
                </>
              ) : null}
            </div>
          </Fragment>
        ))}
        {" "}
        {((v.blds) || []).map((b: any, i4: number) => (
          <Fragment key={i4}>
            <div className="bld" data-obj={`b:${s(b?.id)}`} style={css(`left: ${s(b?.left)}px; top: ${s(b?.top)}px; width: ${s(b?.w)}px; height: ${s(b?.d)}px`)}>
              <div className="foot" style={css(`transform: translate(9px, 12px) translateZ(1px); opacity: ${s(b?.op)}`)} />
              {" "}
              <div className={b?.fcls} style={css(`width: ${s(b?.w)}px; height: ${s(b?.h)}px; transform: rotateX(90deg); background-color: ${s(b?.cN)}; opacity: ${s(b?.op)}`)}>
                {b?.offOp ? (
                  <>
                    <div className="occ">
                      {((b?.occN) || []).map((pp: any, i11: number) => (
                        <Fragment key={i11}>
                          <span className={pp?.cls} style={css(`left: ${s(pp?.left)}px; bottom: ${s(pp?.bottom)}px; background: ${s(pp?.color)}; animation-delay: ${s(pp?.delay)}s`)} />
                        </Fragment>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className={b?.fcls} style={css(`top: ${s(b?.d)}px; width: ${s(b?.w)}px; height: ${s(b?.h)}px; transform: rotateX(90deg); background-color: ${s(b?.cS)}; opacity: ${s(b?.op)}`)}>
                {b?.offOp ? (
                  <>
                    <div className="occ">
                      {((b?.occS) || []).map((pp: any, i11: number) => (
                        <Fragment key={i11}>
                          <span className={pp?.cls} style={css(`left: ${s(pp?.left)}px; bottom: ${s(pp?.bottom)}px; background: ${s(pp?.color)}; animation-delay: ${s(pp?.delay)}s`)} />
                        </Fragment>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className={b?.fvcls} style={css(`width: ${s(b?.h)}px; height: ${s(b?.d)}px; transform: rotateY(-90deg); background-color: ${s(b?.cW)}; opacity: ${s(b?.op)}`)} />
              {" "}
              <div className={b?.fvcls} style={css(`left: ${s(b?.w)}px; width: ${s(b?.h)}px; height: ${s(b?.d)}px; transform: rotateY(-90deg); background-color: ${s(b?.cE)}; opacity: ${s(b?.op)}`)} />
              {" "}
              <div className={b?.roofCls} style={css(`transform: translateZ(${s(b?.h)}px); background-color: ${s(b?.roof)}; border-color: ${s(b?.edge)}; opacity: ${s(b?.op)}`)}>
                {b?.split ? (
                  <>
                    <div className={b?.aCls} style={css(`left: ${s(b?.ax)}%; top: ${s(b?.ay)}%; width: ${s(b?.aw)}%; height: ${s(b?.ah)}%; background: ${s(b?.roofA)}`)} />
                    <div className={b?.bCls} style={css(`left: ${s(b?.bx)}%; top: ${s(b?.by)}%; width: ${s(b?.aw)}%; height: ${s(b?.ah)}%; background: ${s(b?.roofB)}`)} />
                  </>
                ) : null}
                <div className={b?.rtop} />
                {b?.fabOp ? (
                  <>
                    <div className="fabglow" />
                    <div className={b?.fabCls}>
                      <div className="waf" />
                      <div className="waf" />
                      <div className="waf" />
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              {b?.uc ? (
                <>
                  <div className="cr3" style={css(`left: ${s(b?.craneL)}px; top: ${s(b?.craneT)}px; opacity: ${s(b?.op)}`)}>
                    <div className="crmast">
                      <div className="crf" style={css(`width: 12px; height: ${s(b?.crH)}px; transform: rotateX(90deg)`)} />
                      {" "}
                      <div className="crf" style={css(`top: 12px; width: 12px; height: ${s(b?.crH)}px; transform: rotateX(90deg)`)} />
                      {" "}
                      <div className="crf v" style={css(`width: ${s(b?.crH)}px; height: 12px; transform: rotateY(-90deg)`)} />
                      {" "}
                      <div className="crf v" style={css(`left: 12px; width: ${s(b?.crH)}px; height: 12px; transform: rotateY(-90deg)`)} />
                      {" "}
                      <div className="crcab" style={css(`transform: translateZ(${s(b?.crH)}px)`)} />
                    </div>
                    {" "}
                    <div className="crtop" style={css(`transform: translateZ(${s(b?.crH)}px)`)}>
                      <div className="crslew">
                        <div className="crjib" style={css(`left: -${s(b?.crCj)}px; width: ${s(b?.crSpan)}px`)} />
                        {" "}
                        <div className="crjibside" style={css(`left: -${s(b?.crCj)}px; width: ${s(b?.crSpan)}px; top: -4px`)} />
                        {" "}
                        <div className="crjibside" style={css(`left: -${s(b?.crCj)}px; width: ${s(b?.crSpan)}px; top: 4px`)} />
                        {" "}
                        <div className="crties" style={css(`left: -${s(b?.crCj)}px; width: ${s(b?.crSpan)}px`)}>
                          <span className="crtie" style={css(`width: ${s(b?.tie1L)}px; transform: rotate(${s(b?.tie1A)}deg)`)} />
                          {" "}
                          <span className="crtie" style={css(`left: ${s(b?.crSpan)}px; width: ${s(b?.tie2L)}px; transform: rotate(${s(b?.tie2A)}deg)`)} />
                          {" "}
                          <span className="crpeak" style={css(`left: ${s(b?.crCj)}px`)} />
                        </div>
                        {" "}
                        <div className="crweight" style={css(`left: -${s(b?.crCj)}px`)} />
                        {" "}
                        <div className="crrun" style={css(`width: ${s(b?.crJl)}px`)}>
                          <div className="crtrolley">
                            <div className="crcable" style={css(`height: ${s(b?.crCable)}px`)} />
                            {" "}
                            <div className="crcable x" style={css(`height: ${s(b?.crCable)}px`)} />
                            {" "}
                            <div className="crload" style={css(`transform: translateZ(-${s(b?.crCable)}px)`)} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  {" "}
                  {((b?.workers) || []).map((wk: any, i9: number) => (
                    <Fragment key={i9}>
                      <div className={wk?.cls} style={css(`left: ${s(wk?.left)}px; top: ${s(wk?.top)}px; opacity: ${s(b?.op)}`)}>
                        <div className="bill" style={css(`transform: ${s(b?.billTf)}`)}>
                          <div className="bill-in">
                            <svg width="9" height="17" viewBox="0 0 9 17" aria-hidden="true">
                              <path d="M1.5 4 a3 3 0 0 1 6 0 z" fill="#F2B705" />
                              <circle cx="4.5" cy="5" r="1.8" fill="#C8A27E" />
                              <rect x="2.3" y="7" width="4.4" height="5" rx="1" fill="#F07C1B" />
                              <rect x="2.6" y="12" width="1.5" height="5" fill="#2D3B52" />
                              <rect x="4.9" y="12" width="1.5" height="5" fill="#2D3B52" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </Fragment>
                  ))}
                  {" "}
                  <div className="wkpath" style={css(`left: 0; top: ${s(b?.walkT)}px; width: ${s(b?.walkW)}px; opacity: ${s(b?.op)}`)}>
                    <div className="wkrun" style={css(`animation-duration: ${s(b?.walkDur)}s`)}>
                      <div className="bill" style={css(`transform: ${s(b?.billTf)}`)}>
                        <div className="bill-in">
                          <svg width="9" height="17" viewBox="0 0 9 17" aria-hidden="true">
                            <path d="M1.5 4 a3 3 0 0 1 6 0 z" fill="#F2B705" />
                            <circle cx="4.5" cy="5" r="1.8" fill="#C8A27E" />
                            <rect x="2.3" y="7" width="4.4" height="5" rx="1" fill="#F07C1B" />
                            <rect x="2.6" y="12" width="1.5" height="5" fill="#2D3B52" />
                            <rect x="4.9" y="12" width="1.5" height="5" fill="#2D3B52" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
              {" "}
              {b?.showRoofName ? (
                <>
                  <div className="roofname" style={css(`transform: translateZ(${s(b?.hz)}px); opacity: ${s(b?.op)}`)}>
                    <span style={css(`font-size: ${s(b?.nfs)}px; width: ${s(b?.nmax)}px; transform: rotate(${s(b?.nrot)}deg)`)}>
                      {tx(b?.rname)}
                    </span>
                  </div>
                </>
              ) : null}
              {" "}
              {((b?.logos) || []).map((lg: any, i7: number) => (
                <Fragment key={i7}>
                  <img className="blogo" src={lg?.src} alt="" style={css(`width: ${s(lg?.w)}px; height: ${s(lg?.h)}px; transform: ${s(lg?.tf)}; opacity: ${s(b?.op)}`)} />
                </Fragment>
              ))}
            </div>
          </Fragment>
        ))}
        {" "}
        {((v.bridges) || []).map((k: any, i4: number) => (
          <Fragment key={i4}>
            <div className="kb" data-obj={`k:${s(k?.id)}`} style={css(`left: ${s(k?.x)}px; top: ${s(k?.y)}px; transform: translateZ(${s(k?.z)}px) rotateZ(${s(k?.ang)}deg)`)}>
              <div className="kf" style={css(`top: ${s(k?.y0)}px; width: ${s(k?.len)}px; height: ${s(k?.w)}px; background-color: ${s(k?.cBot)}; opacity: ${s(k?.op)}`)} />
              {" "}
              <div className="kf side" style={css(`top: ${s(k?.y0)}px; width: ${s(k?.len)}px; height: ${s(k?.t)}px; transform: rotateX(90deg); background-color: ${s(k?.c1)}; opacity: ${s(k?.op)}`)} />
              {" "}
              <div className="kf side" style={css(`top: ${s(k?.y1)}px; width: ${s(k?.len)}px; height: ${s(k?.t)}px; transform: rotateX(90deg); background-color: ${s(k?.c2)}; opacity: ${s(k?.op)}`)} />
              {" "}
              <div className={k?.topCls} style={css(`top: ${s(k?.y0)}px; width: ${s(k?.len)}px; height: ${s(k?.w)}px; transform: translateZ(${s(k?.t)}px); background-color: ${s(k?.cTop)}; opacity: ${s(k?.op)}`)} />
            </div>
          </Fragment>
        ))}
        {" "}
        {((v.greens) || []).map((g: any, i4: number) => (
          <Fragment key={i4}>
            <div className="gwrap" data-obj={`g:${s(g?.id)}`} style={css(`left: ${s(g?.x)}px; top: ${s(g?.y)}px`)}>
              {g?.shadow ? (
                <>
                  <div className="gshadow" style={{"transform":"translate(6px, 4px) translateZ(0.8px)"}} />
                </>
              ) : null}
              {" "}
              <div className="bill" style={css(`transform: ${s(g?.tf)}`)}>
                <div className="bill-in">
                  {g?.sel ? (
                    <>
                      <div className="gsel" />
                    </>
                  ) : null}
                  {" "}
                  {g?.isTree ? (
                    <>
                      <svg width="28" height="42" viewBox="0 0 28 42" aria-hidden="true">
                        <rect x="12.5" y="26" width="3" height="16" fill="#6E6457" />
                        <circle cx="14" cy="16" r="12.5" fill="#62806E" />
                        <circle cx="10.5" cy="12" r="7" fill="#7C9A88" />
                      </svg>
                    </>
                  ) : null}
                  {" "}
                  {g?.isPlant ? (
                    <>
                      <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
                        <ellipse cx="13" cy="10" rx="12" ry="6" fill="#6C8A77" />
                        <ellipse cx="9" cy="8" rx="6.5" ry="4.5" fill="#8AA696" />
                      </svg>
                    </>
                  ) : null}
                  {" "}
                  {g?.isBarrel ? (
                    <>
                      <svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true">
                        <ellipse cx="10" cy="16.5" rx="8" ry="1.5" fill="rgba(14,23,38,.18)" />
                        <ellipse cx="10" cy="10" rx="8.5" ry="7.5" fill="#6E9A4E" />
                        <g stroke="#E6C15A" strokeWidth="1" fill="none">
                          <path d="M10 2.6V17.4" />
                          <path d="M6 3.6Q4 10 6 16.6" />
                          <path d="M14 3.6Q16 10 14 16.6" />
                          <path d="M3 6Q1.6 10 3 14" />
                          <path d="M17 6Q18.4 10 17 14" />
                        </g>
                        <ellipse cx="10" cy="3.6" rx="3.2" ry="1.4" fill="#F2D46B" />
                      </svg>
                    </>
                  ) : null}
                  {" "}
                  {g?.isAgave ? (
                    <>
                      <svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true">
                        <ellipse cx="15" cy="18.6" rx="10" ry="1.4" fill="rgba(14,23,38,.16)" />
                        <g fill="#7FA6A0" stroke="#5E8580" strokeWidth=".6">
                          <path d="M15 18L2 8.5L15 15.5z" />
                          <path d="M15 18L28 8.5L15 15.5z" />
                          <path d="M15 18L6 2.5L16 15z" />
                          <path d="M15 18L24 2.5L14 15z" />
                        </g>
                        <g fill="#93BAB3" stroke="#5E8580" strokeWidth=".6">
                          <path d="M15 18L11 1L17 16z" />
                          <path d="M15 18L19 1L13 16z" />
                          <path d="M15 18L0.5 14L15 16.5z" />
                          <path d="M15 18L29.5 14L15 16.5z" />
                        </g>
                      </svg>
                    </>
                  ) : null}
                  {" "}
                  {g?.isImg ? (
                    <>
                      <img className="gimg" src={g?.src} width={g?.iw} height={g?.ih} alt="" />
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </Fragment>
        ))}
        {" "}
        {((v.movers) || []).map((m: any, i4: number) => (
          <Fragment key={i4}>
            <div className="mv" style={css(`left: ${s(m?.x)}px; top: ${s(m?.y)}px; transform: translateZ(1.2px) rotate(${s(m?.ang)}deg)`)}>
              <div className={m?.cls} data-obj={`m:${s(m?.id)}`} style={css(`left: ${s(m?.half)}px; width: ${s(m?.len)}px`)}>
                <div className={m?.runCls} style={css(`animation-duration: ${s(m?.dur)}s; animation-delay: ${s(m?.delay)}s`)}>
                  {m?.isCar ? (
                    <>
                      <div className={m?.carCls} style={css(`background-color: ${s(m?.color)}`)} />
                    </>
                  ) : null}
                  {" "}
                  {m?.isPerson ? (
                    <>
                      <div className="pbill">
                        <div className="bill" style={css(`transform: ${s(m?.ptf)}`)}>
                          <div className="bill-in">
                            <svg width="8" height="15" viewBox="0 0 8 15" aria-hidden="true">
                              <circle cx="4" cy="2.2" r="1.9" fill="#C8A27E" />
                              <rect x="1.8" y="4.3" width="4.4" height="5.4" rx="1.2" fill={m?.color} />
                              <rect className="leg" x="2.2" y="9.3" width="1.5" height="5.5" fill="#2D3B52" style={css(`animation-duration: ${s(m?.legDur)}s`)} />
                              <rect className="leg b" x="4.3" y="9.3" width="1.5" height="5.5" fill="#2D3B52" style={css(`animation-duration: ${s(m?.legDur)}s`)} />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </Fragment>
        ))}
        {" "}
        {((v.netCars) || []).map((nc: any, i4: number) => (
          <Fragment key={i4}>
            <div className="ncar" data-ncar={nc?.id}>
              <div className="carbody" style={css(`background-color: ${s(nc?.color)}`)} />
            </div>
          </Fragment>
        ))}
        {" "}
        {((v.guidesX) || []).map((gv: any, i4: number) => (
          <Fragment key={i4}>
            <div className="guide-v" style={css(`left: ${s(gv?.x)}px; height: ${s(gv?.h)}px`)} />
          </Fragment>
        ))}
        {" "}
        {((v.guidesY) || []).map((gh: any, i4: number) => (
          <Fragment key={i4}>
            <div className="guide-h" style={css(`top: ${s(gh?.y)}px; width: ${s(gh?.w)}px`)} />
          </Fragment>
        ))}
        {" "}
        {v.trShow ? (
          <>
            {((v.trLines) || []).map((tl: any, i6: number) => (
              <Fragment key={i6}>
                <svg className="trsvg" width={v.mapW} height={v.mapD} aria-hidden="true" opacity={tl?.op}>
                  <path className="trcase" d={tl?.d} strokeWidth={tl?.caseW} strokeDasharray={tl?.dash} />
                  <path d={tl?.d} stroke={tl?.color} strokeWidth={tl?.w} strokeDasharray={tl?.dash} />
                  <path className="trflow" d={tl?.d} strokeWidth={tl?.flowW} />
                  <path className="trarr" d={tl?.arr} fill={tl?.color} />
                  <path className="trhit" d={tl?.d} strokeWidth={tl?.hitW} data-trr={tl?.id} />
                </svg>
              </Fragment>
            ))}
            {" "}
            {((v.trDots) || []).map((td: any, i6: number) => (
              <Fragment key={i6}>
                <div className="trdot" style={css(`left: ${s(td?.x)}px; top: ${s(td?.y)}px; width: ${s(td?.s)}px; height: ${s(td?.s)}px; background: ${s(td?.bg)}; opacity: ${s(td?.op)}`)} />
              </Fragment>
            ))}
            {" "}
            {((v.trHnd) || []).map((th: any, i6: number) => (
              <Fragment key={i6}>
                <div className={th?.cls} data-trh={th?.key} style={css(`left: ${s(th?.x)}px; top: ${s(th?.y)}px; width: ${s(th?.s)}px; height: ${s(th?.s)}px`)} />
              </Fragment>
            ))}
            {" "}
            {((v.trSigns) || []).map((ts: any, i6: number) => (
              <Fragment key={i6}>
                <div className="trpos" style={css(`left: ${s(ts?.x)}px; top: ${s(ts?.y)}px; transform: ${s(ts?.tf)}; opacity: ${s(ts?.op)}`)}>
                  <div className={ts?.cls}>
                    {ts?.hasBadge ? (
                      <>
                        <span className={ts?.bdgCls}>
                          {tx(ts?.badge)}
                        </span>
                      </>
                    ) : null}
                    {" "}
                    {ts?.hasNote ? (
                      <>
                        <span className="nt">
                          {tx(ts?.note)}
                        </span>
                      </>
                    ) : null}
                    {" "}
                    <span className="bd">
                      {tx(ts?.title)}
                    </span>
                    <span className="bar" />
                    <span className="post" />
                  </div>
                </div>
              </Fragment>
            ))}
            {" "}
            {((v.trTags) || []).map((tt: any, i6: number) => (
              <Fragment key={i6}>
                <div className="trpos" style={css(`left: ${s(tt?.x)}px; top: ${s(tt?.y)}px; transform: ${s(tt?.tf)}`)}>
                  <div className={tt?.cls} style={css(`background: ${s(tt?.bg)}`)}>
                    {tx(tt?.text)}
                  </div>
                </div>
              </Fragment>
            ))}
          </>
        ) : null}
        {" "}
        {((v.labels) || []).map((l: any, i4: number) => (
          <Fragment key={i4}>
            <div className="lblpos" data-obj={`b:${s(l?.id)}`} style={css(`left: ${s(l?.cx)}px; top: ${s(l?.cy)}px; transform: ${s(l?.tf)}`)}>
              <div className={l?.cls}>
                <div className="lbl-card">
                  <div className="lbl-top">
                    <span className="lbl-code">
                      {tx(l?.code)}
                    </span>
                    {" "}
                    {l?.showName ? (
                      <>
                        <span className="lbl-name">
                          {tx(l?.name)}
                        </span>
                      </>
                    ) : null}
                  </div>
                  {" "}
                  <div className="lbl-status">
                    <span className="sw" style={css(`background: ${s(l?.roof)}`)} />
                    {" "}
                    <span style={css(`color: ${s(l?.text)}; font-weight: 600`)}>
                      {tx(l?.statusLabel)}
                    </span>
                    {" "}
                    <span className="lbl-pct">
                      {tx(l?.pctText)}
                    </span>
                  </div>
                  {" "}
                  {l?.isBudCard ? (
                    <>
                      <div className="lbb">
                        <div className="lbb-bar" role="img" aria-label={l?.barLabel}>
                          <span style={css(`width: ${s(l?.wRec)}%; background: #9CC5B2`)} />
                          {" "}
                          <span style={css(`width: ${s(l?.wCom)}%; top: 3px; bottom: 3px; background: #6F95C6`)} />
                          {" "}
                          <span style={css(`width: ${s(l?.wPaid)}%; top: 3px; bottom: 3px; background: #1B2E4B`)} />
                        </div>
                        {" "}
                        <div className="lbb-row">
                          <div className="lbb-dots" role="img" aria-label={l?.dotsLabel}>
                            {((l?.dots) || []).map((dt: any, i14: number) => (
                              <Fragment key={i14}>
                                <span className={dt?.cls} />
                              </Fragment>
                            ))}
                          </div>
                          {" "}
                          <span className="lbb-paid">
                            {tx(l?.paidText)}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {l?.isOvCard ? (
                    <>
                      <div className="lbo" role="img" aria-label={l?.ovLabel}>
                        <div className="lbo-row">
                          <span className="lbo-k">
                            {"Done"}
                          </span>
                          <span className="lbo-bar">
                            <span style={css(`width: ${s(l?.ovDone)}%; background: #4E9A7C`)} />
                          </span>
                          <span className="lbo-v">
                            {tx(l?.ovDone)}{"%"}
                          </span>
                        </div>
                        {" "}
                        <div className="lbo-row">
                          <span className="lbo-k">
                            {"Used"}
                          </span>
                          <span className="lbo-bar">
                            <span style={css(`width: ${s(l?.ovUsed)}%; background: #1B2E4B`)} />
                          </span>
                          <span className="lbo-v">
                            {tx(l?.ovUsedText)}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {l?.hasParts ? (
                    <>
                      <div className="lbl-parts">
                        {tx(l?.partsText)}
                      </div>
                    </>
                  ) : null}
                  {" "}
                  {l?.hasMs ? (
                    <>
                      <div className={l?.msCls}>
                        {tx(l?.msText)}
                      </div>
                    </>
                  ) : null}
                </div>
                {" "}
                <div className="lbl-stem" />
              </div>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
