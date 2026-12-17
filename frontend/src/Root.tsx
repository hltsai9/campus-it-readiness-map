// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.
import type { VM } from './view/types';
import { AppView } from './screens/AppView';

export function Root({ v }: { v: VM }) {
  return (
    <>
    <AppView v={v} />
    </>
  );
}
