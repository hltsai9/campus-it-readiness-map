// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { clamp } from './format';

export var LOGO_POS = { tl: [0, 1], tc: [0.5, 1], tr: [1, 1], ml: [0, 0.5], mc: [0.5, 0.5], mr: [1, 0.5], bl: [0, 0], bc: [0.5, 0], br: [1, 0] };
export var LOGO_FACES = [['north', 'North'], ['south', 'South'], ['east', 'East'], ['west', 'West'], ['roof', 'Roof']];
export var LOGO_POS_LIST = [['tl', 'Top left'], ['tc', 'Top centre'], ['tr', 'Top right'], ['ml', 'Middle left'], ['mc', 'Centre'], ['mr', 'Middle right'], ['bl', 'Bottom left'], ['bc', 'Bottom centre'], ['br', 'Bottom right']];
export function normLogos(arr, num) {
  return (Array.isArray(arr) ? arr : []).filter(function (l) {
    return l && l.id && /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(String(l.src || ''));
  }).slice(0, 8).map(function (l) {
    return {
      id: String(l.id), src: String(l.src), iw: clamp(num(l.iw, 512), 1, 4096), ih: clamp(num(l.ih, 512), 1, 4096),
      face: ['north', 'south', 'east', 'west', 'roof'].indexOf(l.face) >= 0 ? l.face : 'south',
      pos: LOGO_POS[l.pos] ? l.pos : 'mc', size: clamp(num(l.size, 30), 5, 90), ox: clamp(num(l.ox, 0), -50, 50), oy: clamp(num(l.oy, 0), -50, 50)
    };
  });
}
// Where a logo sits on a side that is Wf wide and Hf tall: size and centre, measured from the lower left corner.
export function logoPlace(lg, Wf, Hf) {
  var asp = (Number(lg.iw) || 1) / (Number(lg.ih) || 1);
  var lw = Wf * (Number(lg.size) || 30) / 100, lh = lw / asp;
  if (lh > Hf * 0.9) { lh = Hf * 0.9; lw = lh * asp; }
  var mg = Math.min(Wf, Hf) * 0.06, a = LOGO_POS[lg.pos] || LOGO_POS.mc;
  return {
    lw: lw, lh: lh,
    u: mg + a[0] * (Wf - lw - 2 * mg) + lw / 2 + (Number(lg.ox) || 0) / 100 * Wf,
    v: mg + a[1] * (Hf - lh - 2 * mg) + lh / 2 + (Number(lg.oy) || 0) / 100 * Hf
  };
}
// The CSS look: each logo is an <img> placed with matrix3d inside the building box (x east, y south, z up).
export function logoCss(lg, w, d, h) {
  var F = {
    south: [[0, d, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0], w, h], north: [[w, 0, 0], [-1, 0, 0], [0, 0, 1], [0, -1, 0], w, h],
    east: [[w, d, 0], [0, -1, 0], [0, 0, 1], [1, 0, 0], d, h], west: [[0, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], d, h],
    roof: [[0, d, h], [1, 0, 0], [0, -1, 0], [0, 0, 1], w, d]
  }[lg.face] || null;
  if (!F) return null;
  var p = logoPlace(lg, F[4], F[5]), o = F[0], r = F[1], up = F[2], n = F[3];
  var ox = p.u - p.lw / 2, oy = p.v + p.lh / 2;
  var O = [0, 1, 2].map(function (i) { return o[i] + ox * r[i] + oy * up[i] + 0.6 * n[i]; });
  var f = function (x) { return (Math.round(x * 1000) / 1000); };
  return {
    id: lg.id, src: lg.src, w: f(p.lw), h: f(p.lh),
    tf: 'matrix3d(' + [r[0], r[1], r[2], 0, -up[0], -up[1], -up[2], 0, n[0], n[1], n[2], 0, f(O[0]), f(O[1]), f(O[2]), 1].join(',') + ')'
  };
}
