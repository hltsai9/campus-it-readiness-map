// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { css, ev, s } from '../view/jsx';
import type { VM } from '../view/types';
import { CssScene } from './CssScene';
import { KpiCard } from '../screens/overlays/KpiCard';
import { BackButton } from '../screens/overlays/BackButton';
import { EditHint } from '../screens/overlays/EditHint';
import { AttentionCard } from '../screens/overlays/AttentionCard';
import { ViewSwitcher } from '../screens/overlays/ViewSwitcher';
import { TrafficCard } from '../screens/overlays/TrafficCard';
import { MapControls } from '../screens/overlays/MapControls';

export function MapViewport({ v }: { v: VM }) {
  return (
    <div className={v.vpCls} data-viewport="1" tabIndex={0} aria-label="3D campus map" onKeyDown={ev(v.onKey)} onKeyUp={ev(v.onKeyUp)} onBlur={ev(v.onVpBlur)} onPointerDown={ev(v.onDown)} onPointerMove={ev(v.onMove)} onPointerUp={ev(v.onUp)} onPointerCancel={ev(v.onUp)} onContextMenu={ev(v.noMenu)} style={{"position":"relative","flex":"999 1 560px","minWidth":"0","minHeight":"0","overflow":"hidden","perspective":"2200px","touchAction":"none","userSelect":"none","background":"linear-gradient(180deg, #F5F6F8 0%, #E7EAEE 100%)"}}>
      {v.isReal ? (
        <>
          <canvas className="realcv" data-realcv="1" aria-hidden="true" />
        </>
      ) : null}
      {" "}
      <CssScene v={v} />
      {" "}
      <KpiCard v={v} />
      {" "}
      <BackButton v={v} />
      {" "}
      <EditHint v={v} />
      {" "}
      <AttentionCard v={v} />
      {" "}
      {v.hasMarquee ? (
        <>
          <div className={v.mq?.cls} style={css(`left: ${s(v.mq?.x)}px; top: ${s(v.mq?.y)}px; width: ${s(v.mq?.w)}px; height: ${s(v.mq?.h)}px`)} />
        </>
      ) : null}
      {" "}
      <ViewSwitcher v={v} />
      {" "}
      <TrafficCard v={v} />
      {" "}
      <MapControls v={v} />
    </div>
  );
}
