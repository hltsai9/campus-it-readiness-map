// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import { s } from '../view/jsx';
import type { VM } from '../view/types';
import { Header } from './Header';
import { MapTabs } from './MapTabs';
import { MapViewport } from '../map/MapViewport';
import { SidePanel } from './SidePanel';
import { Modal } from './Modal';

export function AppView({ v }: { v: VM }) {
  return (
    <div className={`app mode-${s(v.mode)} ${s(v.fontCls)} ${s(v.motionCls)}`} style={{"display":"flex","flexDirection":"column","background":"#F2F4F7","color":"#0E1726"}}>
      <Header v={v} />
      {" "}
      <MapTabs v={v} />
      {" "}
      <div className="main" style={{"flex":"1 1 0","display":"flex","minHeight":"0"}}>
        <MapViewport v={v} />
        {" "}
        <SidePanel v={v} />
      </div>
      {" "}
      <Modal v={v} />
    </div>
  );
}
