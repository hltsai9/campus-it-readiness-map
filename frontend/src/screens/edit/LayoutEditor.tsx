// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { css, ev, s, tx } from '../../view/jsx';
import type { VM } from '../../view/types';

export function LayoutEditor({ v }: { v: VM }) {
  return (
    <>
      {v.tabIsLayout ? (
        <>
          <div style={{"padding":"20px 20px 28px","display":"flex","flexDirection":"column","gap":"26px"}}>
            <section>
              <h3 className="sh">
                {"This map"}
              </h3>
              {" "}
              <label className="fld">
                <span>
                  {"Map name"}
                </span>
                <input className="inp" type="text" value={v.mapName} onChange={ev(v.renameMap)} />
              </label>
              {" "}
              <div style={{"display":"flex","gap":"8px","flexWrap":"wrap","marginTop":"10px"}}>
                <button type="button" className="btn" onClick={ev(v.addMapBlank)}>
                  {"New blank map"}
                </button>
                {" "}
                <button type="button" className="btn" onClick={ev(v.addMapDup)}>
                  {"Duplicate map"}
                </button>
              </div>
              {" "}
              <div style={{"display":"flex","gap":"8px","alignItems":"center","flexWrap":"wrap","marginTop":"8px"}}>
                {v.canAskDelMap ? (
                  <>
                    <button type="button" className="link-btn" onClick={ev(v.askDelMap)} style={{"color":"#B42318"}}>
                      {"Delete this map"}
                    </button>
                  </>
                ) : null}
                {" "}
                {v.confirmDelMap ? (
                  <>
                    <span style={{"fontSize":"13px","color":"#B42318"}}>
                      {"Delete “"}{tx(v.mapName)}{"” and its buildings?"}
                    </span>
                    {" "}
                    <button type="button" className="btn danger" onClick={ev(v.doDelMap)}>
                      {"Delete"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.cancelDelMap)}>
                      {"Cancel"}
                    </button>
                  </>
                ) : null}
                {" "}
                {v.onlyOneMap ? (
                  <>
                    <span className="muted" style={{"fontSize":"12.5px"}}>
                      {"This is the only map, so it can’t be deleted."}
                    </span>
                  </>
                ) : null}
              </div>
            </section>
            {" "}
            <section>
              <div className="addhead">
                <h3 className="sh">
                  {"Add to map"}
                </h3>
                {" "}
                <button type="button" className={v.addNameCls} role="switch" aria-checked={v.addNameOn} onClick={ev(v.toggleAddName)}>
                  {"Show names"}
                  <span className="trk">
                    <span className="knb" />
                  </span>
                </button>
              </div>
              {" "}
              <div className="addgrp">
                <button type="button" className="addgh" aria-expanded={v.ag?.site?.open} onClick={ev(v.ag?.site?.toggle)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(v.ag?.site?.chev)}; transition: transform .15s`)}>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  <span>
                    {"Site"}
                  </span>
                  <span className="addgn">
                    {"13"}
                  </span>
                </button>
                {" "}
                {v.ag?.site?.open ? (
                  <>
                    <div className={v.addGridCls}>
                      <button type="button" className="btn" onClick={ev(v.addBuilding)} title="Building">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 21V7l8-4 8 4v14" />
                          <path d="M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01" />
                        </svg>
                        {"Building"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addRoad)} title="Road">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M6 21L9 3M18 21L15 3M12 5v2M12 11v2M12 17v2" />
                        </svg>
                        {"Road"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addCurve)} title="Curved road">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 21C3 11 11 3 21 3" />
                          <path d="M9 21C9 14 14 9 21 9" />
                        </svg>
                        {"Curved road"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addMedian)} title="Road median">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 4h18M3 20h18" />
                          <rect x="3" y="10" width="18" height="4" rx="2" />
                        </svg>
                        {"Road median"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addWalk)} title="Walkway">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M8 21L10 3M16 21L14 3M9.4 8h5.2M8.8 13h6.4M8.2 18h7.6" />
                        </svg>
                        {"Walkway"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addFence)} title="Metal fence">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 20V6M10 20V6M16 20V6M22 20V6M7 20V9M13 20V9M19 20V9M2 9h21M2 17h21" />
                        </svg>
                        {"Metal fence"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addRoundabout)} title="Roundabout">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="5" />
                          <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
                        </svg>
                        {"Roundabout"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addLot)} title="Parking lot">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="16" rx="1" />
                          <path d="M7 4v5M11 4v5M15 4v5M7 15v5M11 15v5M15 15v5" />
                        </svg>
                        {"Parking lot"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addSolar)} title="Solar parking">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 9l2-5h12l2 5zM9 4l-1 5M15 4l1 5M5 6.5h14M8 9v10M16 9v10M3 19h18" />
                        </svg>
                        {"Solar parking"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addYard)} title="Laydown yard">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="16" rx="1" strokeDasharray="3 2" />
                          <rect x="6" y="12" width="7" height="4" />
                          <path d="M15 16l2-6 2 6z" />
                        </svg>
                        {"Laydown yard"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.tank)} title="Storage tank">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <ellipse cx="12" cy="6" rx="7" ry="2.5" />
                          <path d="M5 6v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M16 7v13" />
                        </svg>
                        {"Storage tank"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addPond)} title="Pond">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <ellipse cx="12" cy="12" rx="9" ry="6.5" />
                          <path d="M8 11.5c1.2-1 2.4-1 3.6 0s2.4 1 3.6 0M9.5 14.5c.9-.7 1.8-.7 2.7 0" />
                        </svg>
                        {"Pond"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addBridge)} title="Sky bridge">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 20V9h5v11M16 20V9h5v11M8 12h8M8 15h8" />
                        </svg>
                        {"Sky bridge"}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className="addgrp">
                <button type="button" className="addgh" aria-expanded={v.ag?.trees?.open} onClick={ev(v.ag?.trees?.toggle)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(v.ag?.trees?.chev)}; transition: transform .15s`)}>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  <span>
                    {"Trees"}
                  </span>
                  <span className="addgn">
                    {"6"}
                  </span>
                </button>
                {" "}
                {v.ag?.trees?.open ? (
                  <>
                    <div className={v.addGridCls}>
                      <button type="button" className="btn" onClick={ev(v.addTree)} title="Tree">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 22v-5" />
                          <path d="M12 3l6 9h-3l4 5H5l4-5H6z" />
                        </svg>
                        {"Tree"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.paloverde)} title="Palo verde">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21v-6M12 15l-4-4M12 15l4-5M3 9c2-3 5-4 9-4s7 1 9 4c-3 2-15 2-18 0z" />
                        </svg>
                        {"Palo verde"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.mesquite)} title="Mesquite">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M11 21c1-3-1-4 0-7M11 14l-4-3M11 14l5-3M2 9q10-7 20 0q-10 3-20 0z" />
                        </svg>
                        {"Mesquite"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.ironwood)} title="Ironwood">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21v-6M5 11a7 6 0 1 1 14 0a7 5 0 0 1-14 0z" />
                        </svg>
                        {"Ironwood"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.dwillow)} title="Desert willow">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21V3M12 8c-3 0-6 2-7 6M12 8c3 0 6 2 7 6M12 12c-2 0-4 2-4 4M12 12c2 0 4 2 4 4" />
                        </svg>
                        {"Desert willow"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.palm)} title="Palm tree">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 22c0-5 .5-9 0-12" />
                          <path d="M12 10C9 6 5 6 3 10M12 10c3-4 7-4 9 0M12 10c-1-4-4-6-7-6M12 10c1-4 4-6 7-6" />
                        </svg>
                        {"Palm tree"}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className="addgrp">
                <button type="button" className="addgh" aria-expanded={v.ag?.cacti?.open} onClick={ev(v.ag?.cacti?.toggle)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(v.ag?.cacti?.chev)}; transition: transform .15s`)}>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  <span>
                    {"Cacti"}
                  </span>
                  <span className="addgn">
                    {"4"}
                  </span>
                </button>
                {" "}
                {v.ag?.cacti?.open ? (
                  <>
                    <div className={v.addGridCls}>
                      <button type="button" className="btn" onClick={ev(v.addG?.saguaro)} title="Saguaro">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M10 21V5a2 2 0 0 1 4 0v16M10 14H7a1.5 1.5 0 0 1-1.5-1.5V9M14 11h3a1.5 1.5 0 0 0 1.5-1.5V7" />
                        </svg>
                        {"Saguaro"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addBarrel)} title="Golden barrel">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                          <ellipse cx="12" cy="13" rx="8" ry="7" />
                          <path d="M12 6v14M8 7q-2 6 0 12M16 7q2 6 0 12" />
                        </svg>
                        {"Golden barrel"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.pear)} title="Prickly pear">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M7 16a4 5 0 1 0 8 0a4 5 0 1 0-8 0zM14 8a3 4 0 1 0 6 0a3 4 0 1 0-6 0zM4 8a2.5 3.5 0 1 0 5 0a2.5 3.5 0 1 0-5 0z" />
                        </svg>
                        {"Prickly pear"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.cholla)} title="Cholla">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21v-7M12 14l-4-4V6M12 14l4-5V5M12 14V9" />
                        </svg>
                        {"Cholla"}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className="addgrp">
                <button type="button" className="addgh" aria-expanded={v.ag?.succ?.open} onClick={ev(v.ag?.succ?.toggle)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(v.ag?.succ?.chev)}; transition: transform .15s`)}>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  <span>
                    {"Succulents"}
                  </span>
                  <span className="addgn">
                    {"4"}
                  </span>
                </button>
                {" "}
                {v.ag?.succ?.open ? (
                  <>
                    <div className={v.addGridCls}>
                      <button type="button" className="btn" onClick={ev(v.addAgave)} title="Agave">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21L4 9l8 9 8-9zM12 21L9 3l3 15 3-15z" />
                        </svg>
                        {"Agave"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.ocotillo)} title="Ocotillo">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21L5 4M12 21L9 3M12 21V2M12 21l3-19M12 21l7-17" />
                        </svg>
                        {"Ocotillo"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.spoon)} title="Desert spoon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 20L4 6M12 20L2 12M12 20L8 4M12 20V3M12 20l4-16M12 20l8-14M12 20l10-8" />
                        </svg>
                        {"Desert spoon"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.ryucca)} title="Red yucca">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M10 21q-4-5-5-8M10 21q-1-5 0-8M10 21q3-4 4-7M11 21q4-8 7-18M17 6l2 1M16 9l2 1M15 12l2 1" />
                        </svg>
                        {"Red yucca"}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className="addgrp">
                <button type="button" className="addgh" aria-expanded={v.ag?.shrubs?.open} onClick={ev(v.ag?.shrubs?.toggle)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(v.ag?.shrubs?.chev)}; transition: transform .15s`)}>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  <span>
                    {"Shrubs and flowers"}
                  </span>
                  <span className="addgn">
                    {"3"}
                  </span>
                </button>
                {" "}
                {v.ag?.shrubs?.open ? (
                  <>
                    <div className={v.addGridCls}>
                      <button type="button" className="btn" onClick={ev(v.addPlant)} title="Plant">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21v-8" />
                          <path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 13c0-3-2.5-5-6-5 0 3 2.5 5 6 5z" />
                        </svg>
                        {"Plant"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.creosote)} title="Creosote bush">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 21v-7M12 14l-5-5M12 14l5-6M12 14V7M4 15a8 7 0 0 1 16 0" />
                        </svg>
                        {"Creosote bush"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addG?.brittle)} title="Brittlebush">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 20a9 6 0 0 1 18 0zM8 9v5M12 7v6M16 9v5M7 7.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM11 5.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM15 7.5a1 1 0 1 0 2 0a1 1 0 1 0-2 0z" />
                        </svg>
                        {"Brittlebush"}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              <div className="addgrp">
                <button type="button" className="addgh" aria-expanded={v.ag?.moving?.open} onClick={ev(v.ag?.moving?.toggle)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transform: ${s(v.ag?.moving?.chev)}; transition: transform .15s`)}>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  <span>
                    {"Moving"}
                  </span>
                  <span className="addgn">
                    {"2"}
                  </span>
                </button>
                {" "}
                {v.ag?.moving?.open ? (
                  <>
                    <div className={v.addGridCls}>
                      <button type="button" className="btn" onClick={ev(v.addCar)} title="Moving car">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 16V11l2-5h10l2 5v5" />
                          <path d="M3 16h18v3H3z" />
                          <circle cx="7.5" cy="19" r="1.5" />
                          <circle cx="16.5" cy="19" r="1.5" />
                        </svg>
                        {"Moving car"}
                      </button>
                      {" "}
                      <button type="button" className="btn" onClick={ev(v.addPerson)} title="Walking person">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="4.5" r="2" />
                          <path d="M12 7v7M8 11l4-3 4 3M9 21l3-7 3 7" />
                        </svg>
                        {"Walking person"}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
              {" "}
              {v.bridgeHint ? (
                <>
                  <p className="muted" style={{"fontSize":"12.5px","marginTop":"8px"}}>
                    {"Shift-click two buildings on the map, then choose Sky bridge to connect them."}
                  </p>
                </>
              ) : null}
            </section>
            {" "}
            <section>
              <h3 className="sh">
                {"Alignment"}
              </h3>
              {" "}
              <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px","alignItems":"end"}}>
                <div className="fld">
                  <span id="lbl-snap">
                    {"Snap to grid"}
                  </span>
                  {" "}
                  <div className="dd">
                    <button type="button" className={v.snapBtnCls} aria-haspopup="listbox" aria-expanded={v.ddSnapOpen} aria-labelledby="lbl-snap" onClick={ev(v.toggleDDSnap)}>
                      <span className="ddval">
                        {tx(v.snapLabel)}
                      </span>
                      {" "}
                      <svg className="ddchev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    {" "}
                    {v.ddSnapOpen ? (
                      <>
                        <div className="ddscrim" onClick={ev(v.closeDD)} />
                        {" "}
                        <div className="ddlist" role="listbox" aria-labelledby="lbl-snap">
                          {((v.snapOpts) || []).map((so: any, i13: number) => (
                            <Fragment key={i13}>
                              <button type="button" role="option" aria-selected={so?.on} className={so?.cls} onClick={ev(so?.pick)}>
                                <span className="ddtext">
                                  {tx(so?.label)}
                                </span>
                                {" "}
                                {so?.on ? (
                                  <>
                                    <svg className="ddcheck" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <path d="M5 12.5l4.5 4.5L19 7" />
                                    </svg>
                                  </>
                                ) : null}
                              </button>
                            </Fragment>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
                {" "}
                <button type="button" className="btn" onClick={ev(v.topView)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="4" width="16" height="16" rx="1.5" />
                    <path d="M4 12h16M12 4v16" />
                  </svg>
                  {"Plan view"}
                </button>
              </div>
              {" "}
              <label className="ckrow" style={{"marginTop":"8px"}}>
                <input type="checkbox" checked={v.smartOn} onChange={ev(v.toggleSmart)} />
                {"Snap to edges and centres of other objects"}
              </label>
              {" "}
              <p className="muted" style={{"marginTop":"6px","fontSize":"12.5px"}}>
                {"Shift-click to select several objects, then line them up below. Arrow keys nudge the selection by one grid step; hold Shift for ten."}
              </p>
            </section>
            {" "}
            <section>
              <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"8px","marginBottom":"10px"}}>
                <h3 className="sh" style={{"margin":"0"}}>
                  {"Selected"}
                </h3>
                {" "}
                <div style={{"display":"flex","gap":"2px"}}>
                  <button type="button" className="link-btn" disabled={v.noSelection} onClick={ev(v.copySel)} title="Copy (Ctrl/Cmd+C)">
                    {"Copy"}
                  </button>
                  {" "}
                  <button type="button" className="link-btn" disabled={v.clipEmpty} onClick={ev(v.pasteClip)} title="Paste (Ctrl/Cmd+V)">
                    {"Paste"}
                  </button>
                  {" "}
                  <button type="button" className="link-btn" disabled={v.noSelection} onClick={ev(v.dupSel)} title="Duplicate (Ctrl/Cmd+D)">
                    {"Duplicate"}
                  </button>
                </div>
              </div>
              {" "}
              {v.clipNote ? (
                <>
                  <p className="muted" style={{"fontSize":"12.5px","margin":"-4px 0 10px"}}>
                    {tx(v.clipText)}
                  </p>
                </>
              ) : null}
              {" "}
              {v.selNone ? (
                <>
                  <p className="muted">
                    {"Click a building, road, tree or plant on the map to edit it. New items appear in the middle of the map."}
                  </p>
                </>
              ) : null}
              {" "}
              {v.selMulti ? (
                <>
                  <p style={{"margin":"0 0 12px","fontSize":"13.5px"}}>
                    {tx(v.selCount)}{" objects selected"}
                  </p>
                  {" "}
                  {v.canBridge ? (
                    <>
                      <div style={{"marginBottom":"14px"}}>
                        <button type="button" className="btn primary" onClick={ev(v.addBridge)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 20V9h5v11M16 20V9h5v11M8 12h8M8 15h8" />
                          </svg>
                          {"Connect with sky bridge"}
                        </button>
                      </div>
                    </>
                  ) : null}
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","marginBottom":"6px"}}>
                    {"Align"}
                  </p>
                  {" "}
                  <div className="align-grid">
                    <button type="button" className="btn" onClick={ev(v.al?.left)}>
                      {"Left edges"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.hcenter)}>
                      {"Centres ↔"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.right)}>
                      {"Right edges"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.top)}>
                      {"Top edges"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.vmiddle)}>
                      {"Centres ↕"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.bottom)}>
                      {"Bottom edges"}
                    </button>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","margin":"12px 0 6px"}}>
                    {"Spacing and size"}
                  </p>
                  {" "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"6px"}}>
                    <button type="button" className="btn" disabled={v.cantDist} onClick={ev(v.al?.hdist)}>
                      {"Space evenly ↔"}
                    </button>
                    {" "}
                    <button type="button" className="btn" disabled={v.cantDist} onClick={ev(v.al?.vdist)}>
                      {"Space evenly ↕"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.samew)}>
                      {"Match width"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.al?.samed)}>
                      {"Match depth"}
                    </button>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12px","marginTop":"8px"}}>
                    {"Edges are measured from the outer bounds of the selection. Match width and depth copy the first object you selected."}
                  </p>
                  {" "}
                  <p className="muted" style={{"fontSize":"12.5px","margin":"14px 0 6px"}}>
                    {"Resize all selected"}
                  </p>
                  {" "}
                  <div style={{"display":"flex","gap":"6px","alignItems":"center"}}>
                    <button type="button" className="btn" onClick={ev(v.sizeDown)} title="Make the selected objects 10% smaller">
                      {"−10%"}
                    </button>
                    {" "}
                    <label style={{"display":"flex","alignItems":"center","gap":"4px","flex":"1","minWidth":"0"}}>
                      <input className="inp" type="number" min="10" max="1000" step="5" value={v.sizePct} onChange={ev(v.setSizePct)} aria-label="New size in percent" style={{"minWidth":"0"}} />
                      <span className="muted" style={{"fontSize":"13px"}}>
                        {"%"}
                      </span>
                    </label>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.sizeUp)} title="Make the selected objects 10% larger">
                      {"+10%"}
                    </button>
                    {" "}
                    <button type="button" className="btn primary" onClick={ev(v.sizeApply)}>
                      {"Apply"}
                    </button>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12px","marginTop":"6px"}}>
                    {tx(v.sizeText)}
                  </p>
                  {" "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"6px","marginTop":"12px"}}>
                    <button type="button" className="btn" onClick={ev(v.mirrorX)} title="Flip east and west">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 3v18M9 7L4 12l5 5V7zM15 7l5 5-5 5V7z" />
                      </svg>
                      {"Mirror left–right"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.mirrorY)} title="Flip north and south">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 12h18M7 9l5-5 5 5H7zM7 15l5 5 5-5H7z" />
                      </svg>
                      {"Mirror top–bottom"}
                    </button>
                  </div>
                  {" "}
                  <p className="muted" style={{"fontSize":"12px","marginTop":"6px"}}>
                    {tx(v.mirrorHint)}
                  </p>
                  {" "}
                  <div style={{"display":"flex","marginTop":"14px"}}>
                    <button type="button" className="btn danger" onClick={ev(v.deleteSel)} style={{"marginLeft":"auto"}}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                      {"Delete selected"}
                    </button>
                  </div>
                </>
              ) : null}
              {" "}
              {v.selSingle ? (
                <>
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px","marginBottom":"12px"}}>
                    <label className="fld">
                      <span>
                        {"Centre X (E–W)"}
                      </span>
                      <input className="inp" type="number" step="5" value={v.selPos?.x} onChange={ev(v.setPosX)} />
                    </label>
                    {" "}
                    <label className="fld">
                      <span>
                        {"Centre Y (N–S)"}
                      </span>
                      <input className="inp" type="number" step="5" value={v.selPos?.y} onChange={ev(v.setPosY)} />
                    </label>
                  </div>
                  {" "}
                  {v.canMirror1 ? (
                    <>
                      <div style={{"margin":"-4px 0 14px"}}>
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"6px","marginTop":"0"}}>
                          <button type="button" className="btn" onClick={ev(v.mirrorX)} title="Flip east and west">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 3v18M9 7L4 12l5 5V7zM15 7l5 5-5 5V7z" />
                            </svg>
                            {"Mirror left–right"}
                          </button>
                          {" "}
                          <button type="button" className="btn" onClick={ev(v.mirrorY)} title="Flip north and south">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M3 12h18M7 9l5-5 5 5H7zM7 15l5 5 5-5H7z" />
                            </svg>
                            {"Mirror top–bottom"}
                          </button>
                        </div>
                        {" "}
                        <p className="muted" style={{"fontSize":"12px","marginTop":"6px"}}>
                          {tx(v.mirrorHint)}
                        </p>
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}
              {" "}
              {v.selIsB ? (
                <>
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px"}}>
                    <label className="fld">
                      <span>
                        {"Code"}
                      </span>
                      <input className="inp mono" type="text" value={v.edB?.code} onChange={ev(v.ed?.code)} />
                    </label>
                    {" "}
                    <label className="fld">
                      <span>
                        {"Floors"}
                      </span>
                      <input className="inp" type="number" min="1" max="40" value={v.edB?.floors} onChange={ev(v.ed?.floors)} />
                    </label>
                    {" "}
                    <label className="fld" style={{"gridColumn":"span 2"}}>
                      <span>
                        {"Name"}
                      </span>
                      <input className="inp" type="text" value={v.edB?.name} onChange={ev(v.ed?.name)} />
                    </label>
                    {" "}
                    <div className="fld" style={{"gridColumn":"span 2"}}>
                      <span id="lbl-type">
                        {"Type"}
                      </span>
                      {" "}
                      <div className="dd">
                        <button type="button" className={v.typeBtnCls} aria-haspopup="listbox" aria-expanded={v.ddTypeOpen} aria-labelledby="lbl-type" onClick={ev(v.toggleDDType)}>
                          <span className={v.edTypeSw} />
                          {" "}
                          <span className="ddval">
                            {tx(v.edB?.type)}
                          </span>
                          {" "}
                          <svg className="ddchev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </button>
                        {" "}
                        {v.ddTypeOpen ? (
                          <>
                            <div className="ddscrim" onClick={ev(v.closeDD)} />
                            {" "}
                            <div className="ddlist" role="listbox" aria-labelledby="lbl-type">
                              {((v.typeOpts) || []).map((to: any, i15: number) => (
                                <Fragment key={i15}>
                                  <button type="button" role="option" aria-selected={to?.on} className={to?.cls} onClick={ev(to?.pick)}>
                                    <span className={to?.sw} />
                                    {" "}
                                    <span className="ddtext">
                                      <span>
                                        {tx(to?.label)}
                                      </span>
                                      <span className="ddhint">
                                        {tx(to?.hint)}
                                      </span>
                                    </span>
                                    {" "}
                                    {to?.on ? (
                                      <>
                                        <svg className="ddcheck" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                          <path d="M5 12.5l4.5 4.5L19 7" />
                                        </svg>
                                      </>
                                    ) : null}
                                  </button>
                                </Fragment>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </div>
                    {" "}
                    <div className="fld" style={{"gridColumn":"span 2"}}>
                      <span>
                        {"Building status"}
                      </span>
                      {" "}
                      <div className="tabs" role="group" aria-label="Building status" style={{"border":"1px solid #D5DAE1"}}>
                        {((v.bstates) || []).map((bs: any, i12: number) => (
                          <Fragment key={i12}>
                            <button type="button" className={bs?.cls} aria-pressed={bs?.on} onClick={ev(bs?.pick)}>
                              {tx(bs?.label)}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      {" "}
                      <span style={{"fontWeight":"400"}}>
                        {tx(v.bstateHint)}
                      </span>
                    </div>
                    {" "}
                    <label className="fld">
                      <span>
                        {"Width (E–W)"}
                      </span>
                      <input className="inp" type="number" min="20" max="1200" step="5" value={v.edB?.w} onChange={ev(v.ed?.w)} />
                    </label>
                    {" "}
                    <label className="fld">
                      <span>
                        {"Depth (N–S)"}
                      </span>
                      <input className="inp" type="number" min="20" max="1200" step="5" value={v.edB?.d} onChange={ev(v.ed?.d)} />
                    </label>
                    {" "}
                    <label className="fld" style={{"gridColumn":"span 2"}}>
                      <span>
                        {"Owner"}
                      </span>
                      <input className="inp" type="text" value={v.edB?.owner} onChange={ev(v.ed?.owner)} />
                    </label>
                    {" "}
                    <label className="fld" style={{"gridColumn":"span 2"}}>
                      <span>
                        {"Target date"}
                      </span>
                      <input className="inp" type="date" value={v.edB?.target} onChange={ev(v.ed?.target)} />
                    </label>
                  </div>
                  {" "}
                  <div style={{"display":"flex","gap":"8px","marginTop":"14px"}}>
                    <button type="button" className="btn" onClick={ev(v.rotateSel)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                        <path d="M20 4v7h-7" />
                      </svg>
                      {"Rotate 90°"}
                    </button>
                    {" "}
                    <button type="button" className="btn danger" onClick={ev(v.deleteSel)} style={{"marginLeft":"auto"}}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                      {"Delete building"}
                    </button>
                  </div>
                  {" "}
                  <div style={{"marginTop":"20px","paddingTop":"16px","borderTop":"1px solid #E4E7EC","display":"flex","flexDirection":"column","gap":"6px"}}>
                    <label className="ckrow">
                      <input type="checkbox" checked={v.edNonIT} onChange={ev(v.toggleNonIT)} />
                      {"Not an IT building"}
                    </label>
                    {" "}
                    <p className="muted" style={{"fontSize":"12px"}}>
                      {"Shown on the map in grey with no card. Left out of readiness, budget totals, the building list and Needs attention. Its construction and budget data are kept."}
                    </p>
                  </div>
                  {" "}
                  <div style={{"marginTop":"20px","paddingTop":"16px","borderTop":"1px solid #E4E7EC","display":"flex","flexDirection":"column","gap":"10px"}}>
                    <p className="subh">
                      {"Logos"}
                    </p>
                    {" "}
                    <p className="muted" style={{"fontSize":"12px"}}>
                      {"Put one or more pictures on a wall or the roof. They show in both looks."}
                    </p>
                    {" "}
                    {((v.logoRows) || []).map((lg: any, i10: number) => (
                      <Fragment key={i10}>
                        <div className={lg?.cls}>
                          <div className="lghead">
                            <img className="lgthumb" src={lg?.src} alt="" />
                            {" "}
                            <div className="lgtext">
                              <b>
                                {tx(lg?.title)}
                              </b>
                              <small>
                                {tx(lg?.summary)}
                              </small>
                            </div>
                            {" "}
                            <button type="button" className="btn sm" aria-expanded={lg?.open} onClick={ev(lg?.toggle)}>
                              {tx(lg?.toggleLabel)}
                            </button>
                            {" "}
                            <button type="button" className="btn danger icon" aria-label={lg?.removeLabel} title="Remove logo" onClick={ev(lg?.remove)}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                              </svg>
                            </button>
                          </div>
                          {" "}
                          {lg?.open ? (
                            <>
                              <div className="fld">
                                <span>
                                  {"Side of the building"}
                                </span>
                                {" "}
                                <div className="tabs" role="group" aria-label="Side of the building" style={{"border":"1px solid #D5DAE1"}}>
                                  {((lg?.faces) || []).map((fc: any, i17: number) => (
                                    <Fragment key={i17}>
                                      <button type="button" className={fc?.cls} aria-pressed={fc?.on} onClick={ev(fc?.pick)}>
                                        {tx(fc?.label)}
                                      </button>
                                    </Fragment>
                                  ))}
                                </div>
                              </div>
                              {" "}
                              <div className="fld">
                                <span>
                                  {"Position on that side"}
                                </span>
                                {" "}
                                <div style={{"display":"flex","alignItems":"center","gap":"14px"}}>
                                  <div className="lgpos" role="group" aria-label="Position on that side">
                                    {((lg?.spots) || []).map((sp: any, i18: number) => (
                                      <Fragment key={i18}>
                                        <button type="button" className={sp?.cls} aria-pressed={sp?.on} aria-label={sp?.label} title={sp?.label} onClick={ev(sp?.pick)}>
                                          <span />
                                        </button>
                                      </Fragment>
                                    ))}
                                  </div>
                                  {" "}
                                  <span style={{"fontWeight":"400","lineHeight":"1.5"}}>
                                    {tx(lg?.posHint)}
                                  </span>
                                </div>
                              </div>
                              {" "}
                              <label className="fld">
                                <span>
                                  {tx(lg?.sizeLabel)}
                                </span>
                                <input className="rng" type="range" min="5" max="90" step="1" value={lg?.size} onChange={ev(lg?.setSize)} />
                              </label>
                              {" "}
                              <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"8px"}}>
                                <label className="fld">
                                  <span>
                                    {"Shift right (%)"}
                                  </span>
                                  <input className="inp" type="number" min="-50" max="50" step="1" value={lg?.ox} onChange={ev(lg?.setOx)} />
                                </label>
                                {" "}
                                <label className="fld">
                                  <span>
                                    {"Shift up (%)"}
                                  </span>
                                  <input className="inp" type="number" min="-50" max="50" step="1" value={lg?.oy} onChange={ev(lg?.setOy)} />
                                </label>
                              </div>
                              {" "}
                              <p className="muted" style={{"fontSize":"12px"}}>
                                {"Shifts are a share of that side's width or height. Use a minus number to shift left or down."}
                              </p>
                            </>
                          ) : null}
                        </div>
                      </Fragment>
                    ))}
                    {" "}
                    {v.canAddLogo ? (
                      <>
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"8px"}}>
                          <label className="btn filebtn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                            </svg>
                            {"Upload a logo"}
                            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" onChange={ev(v.addLogo)} />
                          </label>
                          {" "}
                          {v.demoLogoOn ? (
                            <>
                              <button type="button" className="btn" aria-expanded={v.lgPickOpen} onClick={ev(v.toggleLgPick)}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M3 6.5V18a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8.5a1 1 0 0 0-1-1h-8l-2-2.5H4a1 1 0 0 0-1 1z" />
                                </svg>
                                {"From logo folder"}
                              </button>
                            </>
                          ) : null}
                        </div>
                        {" "}
                        {v.lgPickShow ? (
                          <>
                            <div className="lgpick" role="group" aria-label="Logos in the logo folder">
                              {((v.demoLogoItems) || []).map((dl: any, i15: number) => (
                                <Fragment key={i15}>
                                  <button type="button" className="lgpk" title={dl?.label} aria-label={dl?.label} onClick={ev(dl?.pick)}>
                                    <img className="lgthumb" src={dl?.url} alt="" />
                                    <span>
                                      {tx(dl?.name)}
                                    </span>
                                  </button>
                                </Fragment>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </>
                    ) : null}
                    {" "}
                    {v.logoMsgOn ? (
                      <>
                        <p className="muted" style={{"fontSize":"12px","color":"#B42318"}}>
                          {tx(v.logoMsg)}
                        </p>
                      </>
                    ) : null}
                  </div>
                  {" "}
                  {v.showSplit ? (
                    <>
                      <div style={{"marginTop":"20px","paddingTop":"16px","borderTop":"1px solid #E4E7EC","display":"flex","flexDirection":"column","gap":"8px"}}>
                        <p className="subh">
                          {"Build-out in two parts"}
                        </p>
                        {" "}
                        <label className="ckrow">
                          <input type="checkbox" checked={v.isSplit} onChange={ev(v.toggleSplit)} />
                          {"Track the first half and second half separately"}
                        </label>
                        {" "}
                        {v.isSplit ? (
                          <>
                            <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"8px"}}>
                              {((v.splitParts) || []).map((sp: any, i15: number) => (
                                <Fragment key={i15}>
                                  <label className="fld">
                                    <span>
                                      {"Part name"}
                                    </span>
                                    <input className="inp" type="text" value={sp?.name} onChange={ev(sp?.rename)} />
                                  </label>
                                </Fragment>
                              ))}
                            </div>
                            {" "}
                            <div className="fld">
                              <span>
                                {"Halves"}
                              </span>
                              {" "}
                              <div className="tabs" role="group" aria-label="How the building is divided" style={{"border":"1px solid #D5DAE1"}}>
                                <button type="button" className={v.splitEwCls} aria-pressed={v.splitIsEw} onClick={ev(v.setSplitEw)}>
                                  {"North / south"}
                                </button>
                                {" "}
                                <button type="button" className={v.splitNsCls} aria-pressed={v.splitIsNs} onClick={ev(v.setSplitNs)}>
                                  {"West / east"}
                                </button>
                              </div>
                            </div>
                            {" "}
                            <p className="muted" style={{"fontSize":"12px"}}>
                              {tx(v.splitHint)}
                            </p>
                            {" "}
                            <p className="muted" style={{"fontSize":"12px"}}>
                              {"Each part has its own ticks against the same construction steps. The roof shows each half in its own status colour."}
                            </p>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  {" "}
                  <div style={{"marginTop":"20px","paddingTop":"16px","borderTop":"1px solid #E4E7EC","display":"flex","flexDirection":"column","gap":"8px"}}>
                    <p className="subh">
                      {"Construction template"}
                    </p>
                    {" "}
                    <p className="muted" style={{"fontSize":"12.5px"}}>
                      {tx(v.tgtSum?.tplLabel)}{" · "}{tx(v.tgtSum?.tplNote)}{" · "}{tx(v.tgtStepCount)}{" steps"}
                    </p>
                    {" "}
                    {v.showTplPick ? (
                      <>
                        <div className="tplpick">
                          {((v.tplChoices) || []).map((tc: any, i13: number) => (
                            <Fragment key={i13}>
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
                      </>
                    ) : null}
                    {" "}
                    {v.notShowTplPick ? (
                      <>
                        <div>
                          <button type="button" className="btn" onClick={ev(v.toggleTplPick)}>
                            {"Choose template"}
                          </button>
                        </div>
                      </>
                    ) : null}
                    {" "}
                    <p className="muted" style={{"fontSize":"12px"}}>
                      {"To change individual steps, open this building in Tracking mode and choose Customize steps."}
                    </p>
                  </div>
                </>
              ) : null}
              {" "}
              {v.selIsR ? (
                <>
                  <p style={{"margin":"0 0 12px","fontSize":"13.5px","fontWeight":"600"}}>
                    {tx(v.edR?.kindLabel)}
                  </p>
                  {" "}
                  {v.edR?.isRound ? (
                    <>
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px"}}>
                        <label className="fld">
                          <span>
                            {"Diameter"}
                          </span>
                          <input className="inp" type="number" min="40" max="600" step="5" value={v.edR?.w} onChange={ev(v.edRoad?.diam)} />
                        </label>
                        {" "}
                        <label className="fld">
                          <span>
                            {"Inner circle"}
                          </span>
                          <input className="inp" type="number" min="10" max={v.edR?.innerMax} step="5" value={v.edR?.inner} onChange={ev(v.edRoad?.inner)} />
                        </label>
                      </div>
                      {" "}
                      <p className="muted" style={{"fontSize":"12px","marginTop":"6px"}}>
                        {"The ring between the inner circle and the outer edge is the road."}
                      </p>
                    </>
                  ) : null}
                  {" "}
                  {v.edR?.notRound ? (
                    <>
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px"}}>
                        {v.edR?.notCurve ? (
                          <>
                            <label className="fld">
                              <span>
                                {"Length"}
                              </span>
                              <input className="inp" type="number" min="10" max="4000" step="5" value={v.edR?.w} onChange={ev(v.edRoad?.w)} />
                            </label>
                          </>
                        ) : null}
                        {" "}
                        {v.edR?.isCurve ? (
                          <>
                            <label className="fld">
                              <span>
                                {"Radius"}
                              </span>
                              <input className="inp" type="number" min="20" max="1500" step="5" value={v.edR?.rad} onChange={ev(v.edRoad?.rad)} aria-label="Curve radius" />
                            </label>
                            <label className="fld">
                              <span>
                                {"Width"}
                              </span>
                              <input className="inp" type="number" min="6" max="120" step="1" value={v.edR?.cw} onChange={ev(v.edRoad?.cwid)} aria-label="Curved road width" />
                            </label>
                            {" "}
                            <label className="fld" style={{"gridColumn":"span 2"}}>
                              <span>
                                {"Bend (degrees, 90 = a quarter turn)"}
                              </span>
                              {" "}
                              <div style={{"display":"grid","gridTemplateColumns":"90px minmax(0, 1fr)","gap":"8px","alignItems":"center"}}>
                                <input className="inp" type="number" min="15" max="270" step="5" value={v.edR?.sweep} onChange={ev(v.edRoad?.sweep)} aria-label="Bend in degrees" />
                                {" "}
                                <input className="rng" type="range" min="15" max="270" step="5" value={v.edR?.sweep} onChange={ev(v.edRoad?.sweep)} aria-label="Bend slider" style={{"height":"28px"}} />
                              </div>
                            </label>
                          </>
                        ) : null}
                        {" "}
                        {v.edR?.hasWidth ? (
                          <>
                            <label className="fld">
                              <span>
                                {"Width"}
                              </span>
                              <input className="inp" type="number" min="10" max="4000" step="5" value={v.edR?.d} onChange={ev(v.edRoad?.d)} />
                            </label>
                          </>
                        ) : null}
                        {" "}
                        <label className="fld" style={{"gridColumn":"span 2"}}>
                          <span>
                            {"Angle (degrees, 0 = east–west)"}
                          </span>
                          {" "}
                          <div style={{"display":"grid","gridTemplateColumns":"40px 36px minmax(0, 1fr) 36px 40px","gap":"6px"}}>
                            <button type="button" className="btn ibtn" aria-label="Rotate 15 degrees left" onClick={ev(v.edRoad?.ccw)}>
                              {"−15"}
                            </button>
                            {" "}
                            <button type="button" className="btn ibtn" style={{"width":"36px"}} aria-label="Rotate 1 degree left" onClick={ev(v.edRoad?.ccw1)}>
                              {"−1"}
                            </button>
                            {" "}
                            <input className="inp" type="number" min="-180" max="180" step="1" value={v.edR?.ang} onChange={ev(v.edRoad?.ang)} />
                            {" "}
                            <button type="button" className="btn ibtn" style={{"width":"36px"}} aria-label="Rotate 1 degree right" onClick={ev(v.edRoad?.cw1)}>
                              {"+1"}
                            </button>
                            {" "}
                            <button type="button" className="btn ibtn" aria-label="Rotate 15 degrees right" onClick={ev(v.edRoad?.cw)}>
                              {"+15"}
                            </button>
                          </div>
                          {" "}
                          <input className="rng" type="range" min="-180" max="180" step="1" value={v.edR?.ang} onChange={ev(v.edRoad?.ang)} aria-label="Angle in degrees" style={{"height":"28px"}} />
                        </label>
                        {" "}
                        {v.edR?.isYard ? (
                          <>
                            <button type="button" className={v.edR?.gravelCls} role="switch" aria-checked={v.edR?.gravel} onClick={ev(v.edR?.toggleGravel)} style={{"gridColumn":"span 2"}}>
                              <span className="trk">
                                <span className="knb" />
                              </span>
                              {"Gravel ground"}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                  {" "}
                  <div style={{"display":"flex","gap":"8px","marginTop":"14px"}}>
                    {v.edR?.notRound ? (
                      <>
                        <button type="button" className="btn" onClick={ev(v.rotateSel)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                            <path d="M20 4v7h-7" />
                          </svg>
                          {"Rotate 90°"}
                        </button>
                      </>
                    ) : null}
                    {" "}
                    <button type="button" className="btn danger" onClick={ev(v.deleteSel)} style={{"marginLeft":"auto"}}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                      {"Delete "}{tx(v.edR?.kindLower)}
                    </button>
                  </div>
                </>
              ) : null}
              {" "}
              {v.selIsG ? (
                <>
                  <label className="fld">
                    <span>
                      {tx(v.edG?.kindLabel)}{" size · "}{tx(v.edG?.sText)}
                    </span>
                    <input type="range" min="0.5" max="2" step="0.1" value={v.edG?.s} onChange={ev(v.edGreen?.s)} style={{"accentColor":"#1B2E4B","height":"32px"}} />
                  </label>
                  {" "}
                  <div style={{"display":"flex","marginTop":"12px"}}>
                    <button type="button" className="btn danger" onClick={ev(v.deleteSel)} style={{"marginLeft":"auto"}}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                      {"Delete "}{tx(v.edG?.kindLower)}
                    </button>
                  </div>
                </>
              ) : null}
              {" "}
              {v.selIsM ? (
                <>
                  <p style={{"margin":"0 0 12px","fontSize":"13.5px","fontWeight":"600"}}>
                    {"Moving "}{tx(v.edMv?.title)}
                  </p>
                  {" "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"12px"}}>
                    <div className="fld">
                      <span>
                        {"Speed"}
                      </span>
                      <div className="tabs" role="group" aria-label="Speed" style={{"border":"1px solid #D5DAE1"}}>
                        {((v.edMv?.speeds) || []).map((o: any, i12: number) => (
                          <Fragment key={i12}>
                            <button type="button" className={o?.cls} aria-pressed={o?.on} onClick={ev(o?.pick)}>
                              {tx(o?.label)}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    {" "}
                    <div className="fld">
                      <span>
                        {"Direction"}
                      </span>
                      <div className="tabs" role="group" aria-label="Direction" style={{"border":"1px solid #D5DAE1"}}>
                        {((v.edMv?.dirs) || []).map((o: any, i12: number) => (
                          <Fragment key={i12}>
                            <button type="button" className={o?.cls} aria-pressed={o?.on} onClick={ev(o?.pick)}>
                              {tx(o?.label)}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    {" "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px"}}>
                      <label className="fld">
                        <span>
                          {"Path length"}
                        </span>
                        <input className="inp" type="number" min="20" max="4000" step="10" value={v.edMv?.len} onChange={ev(v.edMv?.setLen)} />
                      </label>
                      {" "}
                      <label className="fld">
                        <span>
                          {"Angle"}
                        </span>
                        {" "}
                        <div style={{"display":"grid","gridTemplateColumns":"40px minmax(0, 1fr) 40px","gap":"6px"}}>
                          <button type="button" className="btn ibtn" aria-label="Rotate 15 degrees left" onClick={ev(v.edMv?.ccw)}>
                            {"−15"}
                          </button>
                          {" "}
                          <input className="inp" type="number" min="-180" max="180" value={v.edMv?.ang} onChange={ev(v.edMv?.setAng)} />
                          {" "}
                          <button type="button" className="btn ibtn" aria-label="Rotate 15 degrees right" onClick={ev(v.edMv?.cw)}>
                            {"+15"}
                          </button>
                        </div>
                      </label>
                    </div>
                    {" "}
                    {v.edMv?.isCar ? (
                      <>
                        <div className="fld">
                          <span>
                            {"Colour"}
                          </span>
                          <div style={{"display":"flex","gap":"8px","flexWrap":"wrap"}}>
                            {((v.edMv?.colors) || []).map((o: any, i14: number) => (
                              <Fragment key={i14}>
                                <button type="button" className={o?.cls} aria-label={o?.label} aria-pressed={o?.on} onClick={ev(o?.pick)} style={css(`background: ${s(o?.c)}`)} />
                              </Fragment>
                            ))}
                          </div>
                        </div>
                        {" "}
                        <div>
                          <button type="button" className="btn" onClick={ev(v.edMv?.snap)}>
                            {"Snap to nearest road"}
                          </button>
                        </div>
                      </>
                    ) : null}
                    {" "}
                    <p className="muted" style={{"fontSize":"12px"}}>
                      {"Drag the dashed path to move it. Cars drive along it and loop; people walk back and forth."}
                    </p>
                  </div>
                  {" "}
                  <div style={{"display":"flex","marginTop":"14px"}}>
                    <button type="button" className="btn danger" onClick={ev(v.deleteSel)} style={{"marginLeft":"auto"}}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                      {"Delete "}{tx(v.edMv?.title)}
                    </button>
                  </div>
                </>
              ) : null}
              {" "}
              {v.selIsK ? (
                <>
                  <p style={{"margin":"0 0 12px","fontSize":"13.5px"}}>
                    {"Sky bridge between "}
                    <span style={{"fontWeight":"600"}}>
                      {tx(v.edK?.aName)}
                    </span>
                    {" and "}
                    <span style={{"fontWeight":"600"}}>
                      {tx(v.edK?.bName)}
                    </span>
                  </p>
                  {" "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px"}}>
                    <label className="fld">
                      <span>
                        {"Floor level (1–"}{tx(v.edK?.maxLevel)}{")"}
                      </span>
                      <input className="inp" type="number" min="1" max={v.edK?.maxLevel} value={v.edK?.level} onChange={ev(v.edBridge?.level)} />
                    </label>
                    {" "}
                    <label className="fld">
                      <span>
                        {"Width"}
                      </span>
                      <input className="inp" type="number" min="6" max="60" step="2" value={v.edK?.w} onChange={ev(v.edBridge?.w)} />
                    </label>
                  </div>
                  {" "}
                  <div className="fld" style={{"marginTop":"12px"}}>
                    <span>
                      {"Position along the walls"}
                    </span>
                    {" "}
                    {v.edK?.canShift ? (
                      <>
                        <div style={{"display":"grid","gridTemplateColumns":"40px 36px minmax(0, 1fr) 36px 40px","gap":"6px"}}>
                          <button type="button" className="btn ibtn" aria-label="Move 10 back" onClick={ev(v.edBridge?.nudgeM10)}>
                            {"−10"}
                          </button>
                          {" "}
                          <button type="button" className="btn ibtn" style={{"width":"36px"}} aria-label="Move 1 back" onClick={ev(v.edBridge?.nudgeM1)}>
                            {"−1"}
                          </button>
                          {" "}
                          <input className="inp" type="number" min={v.edK?.minOff} max={v.edK?.maxOff} step="1" value={v.edK?.off} onChange={ev(v.edBridge?.off)} aria-label="Position along the walls" />
                          {" "}
                          <button type="button" className="btn ibtn" style={{"width":"36px"}} aria-label="Move 1 forward" onClick={ev(v.edBridge?.nudgeP1)}>
                            {"+1"}
                          </button>
                          {" "}
                          <button type="button" className="btn ibtn" aria-label="Move 10 forward" onClick={ev(v.edBridge?.nudgeP10)}>
                            {"+10"}
                          </button>
                        </div>
                        {" "}
                        <input className="rng" type="range" min={v.edK?.minOff} max={v.edK?.maxOff} step="1" value={v.edK?.off} onChange={ev(v.edBridge?.off)} aria-label="Bridge position slider" style={{"height":"28px"}} />
                      </>
                    ) : null}
                    {" "}
                    <p className="muted" style={{"fontSize":"12px","fontWeight":"400"}}>
                      {tx(v.edK?.offHint)}
                    </p>
                  </div>
                  {" "}
                  <div style={{"display":"flex","flexWrap":"wrap","gap":"8px","marginTop":"14px"}}>
                    <button type="button" className="btn" onClick={ev(v.edBridge?.another)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      {"Add another bridge"}
                    </button>
                    {" "}
                    <button type="button" className="btn danger" onClick={ev(v.deleteSel)} style={{"marginLeft":"auto"}}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                      </svg>
                      {"Delete sky bridge"}
                    </button>
                  </div>
                </>
              ) : null}
            </section>
            {" "}
            <section>
              <h3 className="sh">
                {"Map size"}
              </h3>
              {" "}
              <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"12px"}}>
                <label className="fld">
                  <span>
                    {"Width (E–W)"}
                  </span>
                  <input className="inp" type="number" min="400" max="4000" step="50" value={v.mapW} onChange={ev(v.setMapW)} />
                </label>
                {" "}
                <label className="fld">
                  <span>
                    {"Depth (N–S)"}
                  </span>
                  <input className="inp" type="number" min="400" max="4000" step="50" value={v.mapD} onChange={ev(v.setMapD)} />
                </label>
              </div>
              {" "}
              <div style={{"marginTop":"10px"}}>
                <button type="button" className="link-btn" onClick={ev(v.resetView)}>
                  {"Fit map to view"}
                </button>
              </div>
            </section>
            {" "}
            <section>
              <h3 className="sh">
                {"Data"}
              </h3>
              {" "}
              <p className="muted">
                {"Changes save automatically in this browser. Export the data to back it up or hand it to a teammate."}
              </p>
              {" "}
              <div style={{"display":"flex","gap":"8px","flexWrap":"wrap","marginTop":"12px"}}>
                <button type="button" className="btn" onClick={ev(v.openExport)}>
                  {"Export JSON"}
                </button>
                {" "}
                <button type="button" className="btn" onClick={ev(v.openImport)}>
                  {"Import JSON"}
                </button>
              </div>
              {" "}
              <div style={{"display":"flex","gap":"8px","alignItems":"center","flexWrap":"wrap","marginTop":"10px"}}>
                {v.notConfirming ? (
                  <>
                    <button type="button" className="link-btn" onClick={ev(v.askReset)} style={{"color":"#B42318"}}>
                      {"Reset to sample data"}
                    </button>
                  </>
                ) : null}
                {" "}
                {v.confirmReset ? (
                  <>
                    <span style={{"fontSize":"13px","color":"#B42318"}}>
                      {"Replace all map data with the sample?"}
                    </span>
                    {" "}
                    <button type="button" className="btn danger" onClick={ev(v.doReset)}>
                      {"Reset"}
                    </button>
                    {" "}
                    <button type="button" className="btn" onClick={ev(v.cancelReset)}>
                      {"Cancel"}
                    </button>
                  </>
                ) : null}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
