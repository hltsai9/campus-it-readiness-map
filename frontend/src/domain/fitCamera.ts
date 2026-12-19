// Fitting the whole map plate into the map area, for the CSS camera:
// perspective 2200px on the viewport, then translate(pan) · scale(zoom) · rotateX(tilt) · rotateZ(rot)
// on a scene anchored at the middle of the viewport. scale() is 2D, so depth is not scaled by zoom
// (the Realistic 3D camera does scale it: see depthScale),
// and the pan is applied before the perspective divide, so it is magnified by it too.
//
// Large maps get strong perspective (the near edge looks much bigger than the far edge), so the map's
// middle is not the middle of what you see. This finds the zoom and pan that put the projected outline
// (the plate plus room for buildings) in the middle of the free map area, whatever the map size.

const PERSPECTIVE = 2200;
const ROOM_FOR_BUILDINGS = 140;

export interface FitInput {
  mapW: number;
  mapD: number;
  rot: number;
  tilt: number;
  /** Map area (viewport) size in px. */
  vw: number;
  vh: number;
  /** Width in px covered by the cards on the left (0 when none). */
  side: number;
  /** Move the result down by this many px (to clear cards above a narrow map area). */
  dy?: number;
  /** Realistic 3D: its three.js camera scales depth by the zoom too, so its perspective is weaker. */
  depthScale?: boolean;
  minZoom?: number;
  maxZoom?: number;
}

export interface FitResult {
  zoom: number;
  panX: number;
  panY: number;
}

export interface ScreenBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Screen box (px from the viewport middle) of the map plate, with room for buildings, for one camera. */
export function projectedBox(mapW: number, mapD: number, rot: number, tilt: number, zoom: number, panX: number, panY: number, depthScale = false): ScreenBox {
  const r = (rot * Math.PI) / 180, t = (tilt * Math.PI) / 180;
  const hw = mapW / 2, hd = mapD / 2;
  const box: ScreenBox = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const [cx, cy] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) {
    for (const h of [0, ROOM_FOR_BUILDINGS]) {
      const xr = cx * Math.cos(r) - cy * Math.sin(r);
      const yr = cx * Math.sin(r) + cy * Math.cos(r);
      const yt = yr * Math.cos(t) - h * Math.sin(t);
      const zt = yr * Math.sin(t) + h * Math.cos(t);
      const k = PERSPECTIVE / Math.max(PERSPECTIVE - (depthScale ? zt * zoom : zt), 200);
      const sx = (panX + xr * zoom) * k, sy = (panY + yt * zoom) * k;
      box.x0 = Math.min(box.x0, sx); box.x1 = Math.max(box.x1, sx);
      box.y0 = Math.min(box.y0, sy); box.y1 = Math.max(box.y1, sy);
    }
  }
  return box;
}

/** Zoom and pan that fit the map into the area right of the cards, centered in it. */
export function fitCamera(o: FitInput): FitResult {
  const minZoom = o.minZoom ?? 0.15, maxZoom = o.maxZoom ?? 3;
  const mapW = Math.max(Number(o.mapW) || 1400, 1), mapD = Math.max(Number(o.mapD) || 900, 1);
  // Free area, as in the original fit: 40px side margin, 80px for the controls above and below.
  const availW = Math.max(o.vw - o.side - 40, 50), availH = Math.max(o.vh - 80, 50);
  const targetX = o.side / 2, targetY = o.dy ?? 0;
  const clampZ = (z: number) => Math.min(maxZoom, Math.max(minZoom, z));

  const ds = !!o.depthScale;
  const box = (z: number, px: number, py: number) => projectedBox(mapW, mapD, o.rot, o.tilt, z, px, py, ds);
  let zoom = 1, panX = 0, panY = 0;
  // Size and position depend on each other through the perspective, so settle them in a few rounds.
  for (let i = 0; i < 8; i++) {
    const b = box(zoom, panX, panY);
    const w = b.x1 - b.x0, h = b.y1 - b.y0;
    const next = clampZ(zoom * 0.84 * Math.min(availW / Math.max(w, 1), availH / Math.max(h, 1)));
    const nb = box(next, panX, panY);
    // Moving the pan by d moves every point by d·k; k is 1 at the plate's middle, so use a mean of the box's ends.
    const pb = box(next, panX + 1, panY + 1);
    const kx = ((pb.x0 - nb.x0) + (pb.x1 - nb.x1)) / 2 || 1;
    const ky = ((pb.y0 - nb.y0) + (pb.y1 - nb.y1)) / 2 || 1;
    zoom = next;
    panX += (targetX - (nb.x0 + nb.x1) / 2) / kx;
    panY += (targetY - (nb.y0 + nb.y1) / 2) / ky;
  }
  return { zoom, panX, panY };
}
