import { describe, expect, it } from 'vitest';
import { fitCamera, projectedBox } from '../src/domain/fitCamera';

const sizes: Array<[number, number]> = [[1300, 900], [1400, 900], [3600, 2200], [5000, 4000]];
const screens: Array<[number, number, number]> = [[1440, 790, 330], [1920, 970, 330], [900, 700, 0]];

describe('fitCamera', () => {
  for (const depthScale of [false, true]) {
    for (const [mapW, mapD] of sizes) {
      for (const [vw, vh, side] of screens) {
        it(`centers and fits a ${mapW}×${mapD} map in ${vw}×${vh} (side ${side}${depthScale ? ', realistic' : ''})`, () => {
          const f = fitCamera({ mapW, mapD, rot: -28, tilt: 56, vw, vh, side, depthScale });
          const b = projectedBox(mapW, mapD, -28, 56, f.zoom, f.panX, f.panY, depthScale);
          if (f.zoom > 0.15 + 1e-9) {
            expect(Math.abs((b.x0 + b.x1) / 2 - side / 2)).toBeLessThan(2);
            expect(Math.abs((b.y0 + b.y1) / 2)).toBeLessThan(2);
            expect(b.x1 - b.x0).toBeLessThanOrEqual(vw - side - 40);
            expect(b.y1 - b.y0).toBeLessThanOrEqual(vh - 80);
          }
        });
      }
    }
  }
  it('fits a top-down view', () => {
    const f = fitCamera({ mapW: 3600, mapD: 2200, rot: 0, tilt: 0, vw: 1440, vh: 790, side: 330 });
    const b = projectedBox(3600, 2200, 0, 0, f.zoom, f.panX, f.panY);
    expect(Math.abs((b.x0 + b.x1) / 2 - 165)).toBeLessThan(1);
    expect(Math.abs((b.y0 + b.y1) / 2)).toBeLessThan(1);
  });
});
