// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { Fragment } from 'react';
import { ev, tx } from '../../view/jsx';
import type { VM } from '../../view/types';
import { BuildingsList } from './BuildingsList';
import { UnpaidList } from './UnpaidList';
import { PhasesList } from './PhasesList';

export function TrackingLists({ v }: { v: VM }) {
  return (
    <>
      {v.trackList ? (
        <>
          <div className="tabs" role="tablist" aria-label="Tracking lists" style={{"padding":"0 12px"}}>
            {((v.listTabs) || []).map((lt: any, i6: number) => (
              <Fragment key={i6}>
                <button type="button" role="tab" className={lt?.cls} aria-selected={lt?.on} onClick={ev(lt?.pick)}>
                  {tx(lt?.label)}
                </button>
              </Fragment>
            ))}
          </div>
          {" "}
          <BuildingsList v={v} />
          {" "}
          <UnpaidList v={v} />
          {" "}
          <PhasesList v={v} />
        </>
      ) : null}
    </>
  );
}
