// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { ev, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function ViewSwitcher({ v }: { v: VM }) {
  return (
    <div data-ov="1" onPointerDown={ev(v.stop)} style={{"position":"absolute","right":"16px","top":"16px","display":"flex","flexDirection":"column","alignItems":"flex-end","gap":"8px"}}>
      <div className="card lblseg" role="group" aria-label="Map view">
        <span>
          {"View"}
        </span>
        {" "}
        {v.showOvBtn ? (
          <>
            <button type="button" className={v.viewOvCls} aria-pressed={v.isOv} onClick={ev(v.setViewOv)}>
              {"Overview"}
            </button>
          </>
        ) : null}
        {" "}
        <button type="button" className={v.viewSopCls} aria-pressed={v.isSop} onClick={ev(v.setViewSop)}>
          {"Construction progress"}
        </button>
        {" "}
        <button type="button" className={v.viewBudCls} aria-pressed={v.isBud} onClick={ev(v.setViewBud)}>
          {"Budget"}
        </button>
      </div>
      {" "}
      <div className="card lblseg" role="group" aria-label="Building labels">
        <span>
          {"Labels"}
        </span>
        {" "}
        <button type="button" className={v.lblCardsCls} aria-pressed={v.lblIsCards} onClick={ev(v.setLblCards)}>
          {"Cards"}
        </button>
        {" "}
        <button type="button" className={v.lblNamesCls} aria-pressed={v.lblIsNames} onClick={ev(v.setLblNames)}>
          {"Names"}
        </button>
      </div>
      {" "}
      <div className="card lblseg" role="group" aria-label="Map look">
        <span>
          {"Look"}
        </span>
        {" "}
        <button type="button" className={v.lookCurCls} aria-pressed={v.isCurLook} onClick={ev(v.setLookCur)}>
          {"Current"}
        </button>
        {" "}
        <button type="button" className={v.lookRealCls} aria-pressed={v.isReal} onClick={ev(v.setLookReal)}>
          {"Realistic 3D"}
        </button>
      </div>
      {" "}
      {v.isReal ? (
        <>
          <div className="card lblseg" role="group" aria-label="Light">
            <span>
              {"Light"}
            </span>
            {" "}
            <button type="button" className={v.lightDayCls} aria-pressed={v.isDay} onClick={ev(v.setLightDay)}>
              {"Daylight"}
            </button>
            {" "}
            <button type="button" className={v.lightDuskCls} aria-pressed={v.isDusk} onClick={ev(v.setLightDusk)}>
              {"Dusk"}
            </button>
          </div>
        </>
      ) : null}
      {" "}
      <div className="card lblseg" style={{"padding":"3px 10px 3px 3px"}}>
        <span>
          {"Traffic"}
        </span>
        {" "}
        <button type="button" className={v.trSwCls} role="switch" aria-checked={v.trOn} aria-label="Show the traffic layer" onClick={ev(v.toggleTr)} style={{"height":"34px","padding":"0 2px"}}>
          <span className="trk">
            <span className="knb" />
          </span>
        </button>
      </div>
      {" "}
      {v.realErr ? (
        <>
          <div className="card" style={{"maxWidth":"280px","padding":"10px 12px","fontSize":"12.5px","lineHeight":"1.5","color":"#344054"}}>
            {"Realistic 3D can't start in this browser, so the map stays in the current look."}
          </div>
        </>
      ) : null}
      {" "}
      <button type="button" className="card" aria-label="Map controls help" aria-expanded={v.hintOpen} onClick={ev(v.toggleHint)} style={{"width":"40px","height":"40px","display":"grid","placeItems":"center","padding":"0","cursor":"pointer","color":"#344054"}}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5h.01" />
        </svg>
      </button>
      {" "}
      {v.hintOpen ? (
        <>
          <div className="card" style={{"maxWidth":"280px","padding":"10px 12px","fontSize":"12.5px","lineHeight":"1.6","color":"#344054","whiteSpace":"pre-line","cursor":"default"}}>
            {tx(v.hint)}
          </div>
        </>
      ) : null}
    </div>
  );
}
