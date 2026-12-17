// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { ev, tx } from '../view/jsx';
import type { VM } from '../view/types';

export function Header({ v }: { v: VM }) {
  return (
    <header style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"16px","flexWrap":"wrap","padding":"12px 20px","background":"#0F1E33","borderBottom":"1px solid #0A1626"}}>
      <div style={{"display":"flex","alignItems":"center","gap":"12px","minWidth":"0"}}>
        <div style={{"width":"36px","height":"36px","background":"#1B2E4B","border":"1px solid rgba(255,255,255,.22)","color":"#FFFFFF","display":"grid","placeItems":"center","flex":"none"}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 21h19" />
            <path d="M4 21V11h5v10" />
            <path d="M9 21V5h6v16" />
            <path d="M15 21v-7h5v7" />
            <path d="M11.3 8.5h1.4M11.3 11.5h1.4M11.3 14.5h1.4M6 14h1M6 17h1M17 17h1" />
            <circle cx="18.5" cy="6.5" r="2.2" fill="#6FCF97" stroke="none" />
          </svg>
        </div>
        {" "}
        <div style={{"minWidth":"0"}}>
          <h1 className="hd" style={{"margin":"0","fontSize":"18px","fontWeight":"600","color":"#FFFFFF"}}>
            {"Campus IT Readiness"}
          </h1>
          {" "}
          <p style={{"margin":"2px 0 0","fontSize":"12.5px","color":"#A9B6C8"}}>
            {tx(v.mapName)}{" · IT infrastructure build-out against the construction steps · "}{tx(v.nBuildings)}{" buildings · "}{tx(v.nTemplates)}{" construction templates"}
          </p>
        </div>
      </div>
      {" "}
      <nav aria-label="Map mode" style={{"display":"flex","gap":"2px","padding":"3px","background":"rgba(255,255,255,.07)","border":"1px solid rgba(255,255,255,.12)"}}>
        <button type="button" className={v.segPresent} aria-pressed={v.isPresent} onClick={ev(v.setPresent)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="12" rx="2" />
            <path d="M8 20h8M12 16v4" />
          </svg>
          {" Presentation "}
        </button>
        {" "}
        <button type="button" className={v.segTrack} aria-pressed={v.isTrack} onClick={ev(v.setTrack)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="4" width="16" height="17" rx="2" />
            <path d="M9 2h6v4H9zM9 13l2 2 4-4" />
          </svg>
          {" Tracking "}
        </button>
        {" "}
        <button type="button" className={v.segEdit} aria-pressed={v.isEdit} onClick={ev(v.setEdit)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 20h4L19 9l-4-4L4 16v4z" />
            <path d="M13.5 6.5l4 4" />
          </svg>
          {" Edit "}
        </button>
      </nav>
      {" "}
      <div style={{"display":"flex","alignItems":"center","gap":"10px","fontSize":"12.5px","color":"#A9B6C8"}}>
        {v.isSample ? (
          <>
            <span style={{"fontSize":"12px","color":"#E6D3A3","padding":"2px 8px","border":"1px solid rgba(230,211,163,.4)"}}>
              {"Sample data"}
            </span>
          </>
        ) : null}
        {" "}
        <span>
          {"Updated "}{tx(v.updatedText)}
        </span>
      </div>
    </header>
  );
}
