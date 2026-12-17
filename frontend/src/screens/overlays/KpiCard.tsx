// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function KpiCard({ v }: { v: VM }) {
  return (
    <>
      {v.showKpi ? (
        <>
          <div className={v.kpiCls} data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","left":"16px","top":"16px","padding":"16px","display":"flex","flexDirection":"column","gap":"12px","cursor":"default"}}>
            <p className="kicker">
              {tx(v.kpiTitle)}
            </p>
            {" "}
            {v.notOv ? (
              <>
                <div style={{"display":"flex","alignItems":"baseline","gap":"8px","marginTop":"-4px"}}>
                  <span className="hd mono" style={{"fontSize":"42px","fontWeight":"600","lineHeight":"1"}}>
                    {tx(v.kpiNum)}{"%"}
                  </span>
                  {" "}
                  <span style={{"fontSize":"13px","color":"#475467"}}>
                    {tx(v.kpiSub)}
                  </span>
                </div>
              </>
            ) : null}
            {" "}
            {v.isOv ? (
              <>
                <div className="hstrip">
                  {((v.headline) || []).map((hl: any, i9: number) => (
                    <Fragment key={i9}>
                      <div>
                        <span className="k">
                          {tx(hl?.k)}
                        </span>
                        <span className="v mono">
                          {tx(hl?.v)}
                        </span>
                        <span className="s">
                          {tx(hl?.s)}
                        </span>
                      </div>
                    </Fragment>
                  ))}
                </div>
              </>
            ) : null}
            {" "}
            <div style={{"display":"flex","height":"6px","overflow":"hidden","gap":"2px","background":"#E4E7EC"}}>
              {((v.segs) || []).map((sg: any, i7: number) => (
                <Fragment key={i7}>
                  <span style={css(`display: block; width: ${s(sg?.w)}%; background: ${s(sg?.color)}`)} />
                </Fragment>
              ))}
            </div>
            {" "}
            <div style={css(`display: grid; grid-template-columns: repeat(${s(v.tileCols)}, minmax(0, 1fr)); gap: 6px`)}>
              {((v.tiles) || []).map((t: any, i7: number) => (
                <Fragment key={i7}>
                  <button type="button" className={t?.cls} aria-pressed={t?.on} onClick={ev(t?.toggle)}>
                    <span className="sw" style={css(`background: ${s(t?.color)}`)} />
                    {" "}
                    <span>
                      {tx(t?.label)}
                    </span>
                    {" "}
                    <span className="tile-n">
                      {tx(t?.count)}
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
            {" "}
            <p style={{"margin":"0","fontSize":"12px","color":"#475467"}}>
              {tx(v.filterHint)}
            </p>
            {" "}
            {v.campusBudget ? (
              <>
                <p style={{"margin":"0","paddingTop":"10px","borderTop":"1px solid #E4E7EC","fontSize":"12.5px","color":"#344054"}}>
                  <span style={{"fontWeight":"600","color":"#0E1726"}}>
                    {"IT budget"}
                  </span>
                  {" · "}{tx(v.campusBudgetText)}
                </p>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </>
  );
}
