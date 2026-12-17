// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { clamp, r1, uid } from '../../domain/format';

export class SelectionActions {
  selList() {
    var s = this.state;
    if (!s.sel) return [];
    var self = this;
    var list = s.mode === 'present' ? [s.sel] : [s.sel].concat(s.extra || []);
    return list.filter(function (o) { return !!self.findObj(o); });
  }
  isInSel(list, t, id) {
    for (var i = 0; i < list.length; i++) if (list[i].t === t && list[i].id === id) return true;
    return false;
  }
  ext(t, it) {
    if (t === 'g') return { hw: 0, hd: 0 };
    if (t === 'm') { var ma = (Number(it.ang) || 0) * Math.PI / 180, ml = clamp(Number(it.len) || 100, 20, 4000) / 2; return { hw: Math.abs(ml * Math.cos(ma)) + 4, hd: Math.abs(ml * Math.sin(ma)) + 4 }; }
    var lo = t === 'b' ? 20 : 10, hi = t === 'b' ? 1200 : 4000;
    var hw = clamp(Number(it.w) || 30, lo, hi) / 2, hd = clamp(Number(it.d) || 30, lo, hi) / 2;
    if (t === 'r' && it.shape === 'curve') return { hw: hw, hd: hw };
    var a = t === 'r' && it.shape !== 'round' ? (Number(it.ang) || 0) * Math.PI / 180 : 0;
    if (a) { var c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); return { hw: hw * c + hd * sn, hd: hw * sn + hd * c }; }
    return { hw: hw, hd: hd };
  }
  toggleSel(obj) {
    var list = this.selList();
    if (this.isInSel(list, obj.t, obj.id)) {
      var rest = list.filter(function (o) { return !(o.t === obj.t && o.id === obj.id); });
      this.setState({ sel: rest[0] || null, extra: rest.slice(1) });
    } else if (!list.length) {
      this.setState({ sel: obj, extra: [] });
    } else {
      this.setState({ sel: list[0], extra: list.slice(1).concat([obj]) });
    }
  }
  applyUpdates(upd) {
    this.setData(function (d) {
      var o = Object.assign({}, d);
      [['buildings', 'b'], ['roads', 'r'], ['greens', 'g'], ['movers', 'm']].forEach(function (kv) {
        o[kv[0]] = d[kv[0]].map(function (it) { var u = upd[kv[1] + ':' + it.id]; return u ? Object.assign({}, it, u) : it; });
      });
      return o;
    });
  }
  alignSel(kind) {
    var self = this, list = this.selList();
    if (list.length < 2) return;
    list = list.filter(function (o) { return o.t !== 'k'; });
    var items = list.map(function (o) { var it = self.findObj(o), e = self.ext(o.t, it); return { t: o.t, id: o.id, x: Number(it.x), y: Number(it.y), hw: e.hw, hd: e.hd, w: it.w, d: it.d }; });
    var L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
    items.forEach(function (i) { L = Math.min(L, i.x - i.hw); R = Math.max(R, i.x + i.hw); T = Math.min(T, i.y - i.hd); B = Math.max(B, i.y + i.hd); });
    var upd = {}, put = function (i, p) { upd[i.t + ':' + i.id] = Object.assign(upd[i.t + ':' + i.id] || {}, p); };
    var prim = items[0];
    items.forEach(function (i) {
      if (kind === 'left') put(i, { x: r1(L + i.hw) });
      if (kind === 'hcenter') put(i, { x: r1((L + R) / 2) });
      if (kind === 'right') put(i, { x: r1(R - i.hw) });
      if (kind === 'top') put(i, { y: r1(T + i.hd) });
      if (kind === 'vmiddle') put(i, { y: r1((T + B) / 2) });
      if (kind === 'bottom') put(i, { y: r1(B - i.hd) });
      if (kind === 'samew' && i !== prim && i.t !== 'g' && prim.t !== 'g') put(i, { w: prim.w });
      if (kind === 'samed' && i !== prim && i.t !== 'g' && prim.t !== 'g') put(i, { d: prim.d });
    });
    if ((kind === 'hdist' || kind === 'vdist') && items.length >= 3) {
      var hz = kind === 'hdist';
      var sorted = items.slice().sort(function (a, b) { return hz ? a.x - b.x : a.y - b.y; });
      var sum = 0; sorted.forEach(function (i) { sum += 2 * (hz ? i.hw : i.hd); });
      var gap = ((hz ? R - L : B - T) - sum) / (sorted.length - 1);
      var cur = hz ? L : T;
      sorted.forEach(function (i) {
        var half = hz ? i.hw : i.hd;
        if (hz) put(i, { x: r1(cur + half) }); else put(i, { y: r1(cur + half) });
        cur += 2 * half + gap;
      });
    }
    this.applyUpdates(upd);
  }
  selKey() { return this.selList().map(function (o) { return o.t + ':' + o.id; }).sort().join(','); }
  scaleSel(pct, how) {
    var self = this, f = Number(pct) / 100, upd = {}, n = 0, lim = 0, skip = 0;
    if (!isFinite(f) || f <= 0) return;
    var sc = function (v, lo, hi) { var raw = v * f, c = clamp(raw, lo, hi); if (Math.abs(c - raw) > 0.001) lim++; return c; };
    this.selList().forEach(function (o) {
      var it = self.findObj(o); if (!it) return;
      if (o.t === 'b') { upd['b:' + o.id] = { w: r1(sc(clamp(Number(it.w) || 30, 20, 1200), 20, 1200)), d: r1(sc(clamp(Number(it.d) || 30, 20, 1200), 20, 1200)) }; n++; }
      else if (o.t === 'r') {
        var lo = it.shape === 'fence' || it.shape === 'median' ? 2 : 10, rw = r1(sc(clamp(Number(it.w) || 30, lo, 4000), lo, 4000));
        upd['r:' + o.id] = it.shape === 'round' ? (Number(it.inner) > 0 ? { w: rw, d: rw, inner: r1(clamp(Number(it.inner) * f, 10, Math.max(10, rw - 20))) } : { w: rw, d: rw }) : { w: rw, d: r1(sc(clamp(Number(it.d) || 30, lo, 4000), lo, 4000)) }; n++;
      }
      else if (o.t === 'g') { upd['g:' + o.id] = { s: Math.round(sc(clamp(Number(it.s) || 1, 0.5, 2), 0.5, 2) * 100) / 100 }; n++; }
      else skip++;
    });
    if (!n) { this.setState({ sizeFor: this.selKey(), sizeNote: 'Cars, people and sky bridges keep their size, so nothing changed.' }); return; }
    this.applyUpdates(upd);
    var note = n + (n === 1 ? ' object' : ' objects') + (how ? ' made ' + how + '.' : ' resized to ' + Math.round(f * 100) + '% of their size.');
    if (lim) note += ' ' + lim + (lim === 1 ? ' size' : ' sizes') + ' stopped at the smallest or largest allowed (plants go from 50% to 200% of normal).';
    if (skip) note += ' Cars, people and sky bridges kept their size.';
    this.setState({ sizeFor: this.selKey(), sizeNote: note });
  }
  // Mirror the selection across its middle: 'x' flips left and right (east and west), 'y' flips top and bottom (north and south).
  mirrorSel(axis) {
    var self = this, d = this.state.data, list = this.selList(), items = list.filter(function (o) { return o.t !== 'k'; });
    if (!items.length) return;
    var na = function (a) { a = ((a % 360) + 540) % 360 - 180; return Math.round(a); };
    var L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
    items.forEach(function (o) { var it = self.findObj(o), e = self.ext(o.t, it); L = Math.min(L, Number(it.x) - e.hw); R = Math.max(R, Number(it.x) + e.hw); T = Math.min(T, Number(it.y) - e.hd); B = Math.max(B, Number(it.y) + e.hd); });
    var cx = (L + R) / 2, cy = (T + B) / 2, upd = {}, bIds = {};
    var flipCol = { tl: 'tr', tr: 'tl', ml: 'mr', mr: 'ml', bl: 'br', br: 'bl' }, flipRow = { tl: 'bl', bl: 'tl', tc: 'bc', bc: 'tc', tr: 'br', br: 'tr' };
    items.forEach(function (o) {
      var it = self.findObj(o), u = axis === 'x' ? { x: clamp(r1(2 * cx - Number(it.x)), 0, d.mapW) } : { y: clamp(r1(2 * cy - Number(it.y)), 0, d.mapD) };
      if (o.t === 'r' && it.shape === 'curve') { var csw = clamp(Number(it.sweep) || 90, 15, 270); u.ang = na((axis === 'x' ? 180 : 0) - (Number(it.ang) || 0) - csw); }
      else if (o.t === 'r' && it.shape !== 'round') u.ang = na(-(Number(it.ang) || 0));
      if (o.t === 'm') u.ang = na(axis === 'x' ? 180 - (Number(it.ang) || 0) : -(Number(it.ang) || 0));
      if (o.t === 'g') { if (axis === 'x') u.fx = !it.fx; else u.fz = !it.fz; }
      if (o.t === 'b') {
        bIds[o.id] = true;
        if ((it.logos || []).length) u.logos = it.logos.map(function (lg) {
          var n = Object.assign({}, lg), roof = lg.face === 'roof';
          if (axis === 'x') { if (lg.face === 'east') n.face = 'west'; else if (lg.face === 'west') n.face = 'east'; }
          else { if (lg.face === 'north') n.face = 'south'; else if (lg.face === 'south') n.face = 'north'; }
          if (roof && axis === 'y') { n.pos = flipRow[lg.pos] || lg.pos; n.oy = -(Number(lg.oy) || 0); }
          else { n.pos = flipCol[lg.pos] || lg.pos; n.ox = -(Number(lg.ox) || 0); }
          return n;
        });
      }
      upd[o.t + ':' + o.id] = u;
    });
    this.applyUpdates(upd);
    // a sky bridge between two mirrored buildings keeps its place on their walls
    this.setData(function (dd) {
      var bi = {}; dd.buildings.forEach(function (b) { bi[b.id] = b; });
      return Object.assign({}, dd, { skybridges: (dd.skybridges || []).map(function (k) {
        if (!bIds[k.a] || !bIds[k.b] || !Number(k.off)) return k;
        var A = bi[k.a], Bb = bi[k.b]; if (!A || !Bb) return k;
        var oy = Math.min(A.y + A.d / 2, Bb.y + Bb.d / 2) - Math.max(A.y - A.d / 2, Bb.y - Bb.d / 2), ox = Math.min(A.x + A.w / 2, Bb.x + Bb.w / 2) - Math.max(A.x - A.w / 2, Bb.x - Bb.w / 2);
        var flip = oy > 20 ? axis === 'y' : ox > 20 ? axis === 'x' : true;
        return flip ? Object.assign({}, k, { off: -Number(k.off) }) : k;
      }) });
    });
  }
  nudge(dx, dy) {
    var self = this, d = this.state.data, upd = {};
    this.selList().forEach(function (o) {
      if (o.t === 'k') return;
      var it = self.findObj(o);
      upd[o.t + ':' + o.id] = { x: clamp(r1(Number(it.x) + dx), 0, d.mapW), y: clamp(r1(Number(it.y) + dy), 0, d.mapD) };
    });
    this.applyUpdates(upd);
  }
  onKey(e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
    var k = e.key;
    if (k === ' ') { e.preventDefault(); if (!this.state.spaceHand) this.setState({ spaceHand: true }); return; }
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      if (k === 'v' || k === 'V') { this.setState({ tool: 'select' }); return; }
      if (k === 'h' || k === 'H') { this.setState({ tool: 'hand' }); return; }
    }
    if (this.state.mode !== 'edit') return;
    if (this.state.editTab === 'traffic') { this.trOnKey(e); return; }
    var list = this.selList();
    var mod = e.metaKey || e.ctrlKey, lk = String(k).toLowerCase();
    if (mod && lk === 'c' && list.length) { e.preventDefault(); this.copySel(); return; }
    if (mod && lk === 'v' && this.clip) { e.preventDefault(); this.pasteClip(); return; }
    if (mod && lk === 'd' && list.length) { e.preventDefault(); this.copySel(); this.pasteClip(); return; }
    if (k === 'Escape') { this.setState({ sel: null, extra: [] }); return; }
    if (!list.length) return;
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.deleteSel(); return; }
    var step = (this.state.snap || 1) * (e.shiftKey ? 10 : 1);
    var mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (mv) { e.preventDefault(); this.nudge(mv[0], mv[1]); }
  }

  // AutoCAD rules: left-to-right = window (object must be fully inside),
  // right-to-left = crossing (object only has to touch the box).
  copySel() {
    var self = this, list = this.selList(), d = this.state.data;
    if (!list.length) return;
    var pick = function (t) { return list.filter(function (o) { return o.t === t; }).map(function (o) { return JSON.parse(JSON.stringify(self.findObj(o))); }); };
    var bs = pick('b'), ids = {};
    bs.forEach(function (b) { ids[b.id] = true; });
    var ks = pick('k').concat((d.skybridges || []).filter(function (k) { return ids[k.a] && ids[k.b]; }).map(function (k) { return JSON.parse(JSON.stringify(k)); }));
    var seen = {}; ks = ks.filter(function (k) { if (seen[k.id] || !ids[k.a] || !ids[k.b]) return false; seen[k.id] = true; return true; });
    this.clip = { b: bs, r: pick('r'), g: pick('g'), m: pick('m'), k: ks, n: 0 };
    var n = bs.length + this.clip.r.length + this.clip.g.length + this.clip.m.length;
    this.setState({ clipInfo: n + (n === 1 ? ' object' : ' objects') + ' copied' + (ks.length ? ' with ' + ks.length + (ks.length === 1 ? ' sky bridge' : ' sky bridges') : '') + '. Paste puts the copies next to the originals.' });
  }
  pasteClip() {
    var c = this.clip;
    if (!c) return;
    c.n += 1;
    var off = 30 * c.n, d = this.state.data, map = {}, now = new Date().toISOString();
    var place = function (it) { return { x: clamp(Number(it.x) + off, 0, d.mapW), y: clamp(Number(it.y) + off, 0, d.mapD) }; };
    var nb = c.b.map(function (b) {
      var id = uid('b'); map[b.id] = id;
      return Object.assign(JSON.parse(JSON.stringify(b)), place(b), {
        id: id, code: (b.code || 'BLD') + '-COPY', name: (b.name || 'Building') + ' (copy)',
        parts: (b.parts || []).map(function (p) { return Object.assign({}, p, { done: [] }); }), blocked: false, blockNote: '', updatedAt: now,
        budget: { tranches: [], pos: [] },
        milestones: (b.milestones || []).map(function (m) { return Object.assign({}, m, { id: uid('m'), done: false }); })
      });
    });
    var nr = c.r.map(function (r) { return Object.assign({}, r, place(r), { id: uid('r') }); });
    var ng = c.g.map(function (g) { return Object.assign({}, g, place(g), { id: uid('g') }); });
    var nm = (c.m || []).map(function (m) { return Object.assign({}, m, place(m), { id: uid('m') }); });
    var nk = c.k.map(function (k) { return Object.assign({}, k, { id: uid('k'), a: map[k.a], b: map[k.b] }); });
    this.setData(function (dd) {
      return Object.assign({}, dd, {
        buildings: dd.buildings.concat(nb), roads: dd.roads.concat(nr), greens: dd.greens.concat(ng), movers: (dd.movers || []).concat(nm),
        skybridges: (dd.skybridges || []).concat(nk)
      });
    });
    var sel = nb.map(function (b) { return { t: 'b', id: b.id }; }).concat(nr.map(function (r) { return { t: 'r', id: r.id }; }), ng.map(function (g) { return { t: 'g', id: g.id }; }), nm.map(function (m) { return { t: 'm', id: m.id }; }));
    this.setState({ sel: sel[0] || null, extra: sel.slice(1), clipInfo: '' });
  }
  boxSelect(rc, base, cross) {
    var self = this, hits = base.slice(), nodes = [];
    try { nodes = document.querySelectorAll('.bld[data-obj], .road[data-obj], .gwrap[data-obj], .mpath[data-obj]'); } catch (err) { nodes = []; }
    var unite = function (a, r) {
      if (!r || (r.right - r.left < 0.5 && r.bottom - r.top < 0.5)) return a;
      if (!a) return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      return { l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom) };
    };
    Array.prototype.forEach.call(nodes, function (el) {
      var raw = el.getAttribute('data-obj') || '', k = raw.indexOf(':');
      if (k < 1) return;
      var o = { t: raw.slice(0, k), id: raw.slice(k + 1) };
      if (self.isInSel(hits, o.t, o.id) || !self.findObj(o)) return;
      var box = null, parts = [];
      if (o.t === 'b') { box = unite(box, el.getBoundingClientRect()); try { parts = el.querySelectorAll('.face, .roof'); } catch (err) { parts = []; } }
      else if (o.t === 'g') { try { parts = el.querySelectorAll('.bill-in'); } catch (err) { parts = []; } }
      else box = unite(box, el.getBoundingClientRect());
      Array.prototype.forEach.call(parts, function (pe) { box = unite(box, pe.getBoundingClientRect()); });
      if (!box) return;
      var inside = box.l >= rc.l && box.r <= rc.r && box.t >= rc.t && box.b <= rc.b;
      var touch = box.l <= rc.r && box.r >= rc.l && box.t <= rc.b && box.b >= rc.t;
      if (cross ? touch : inside) hits.push(o);
    });
    this.setState({ sel: hits[0] || null, extra: hits.slice(1) });
  }
  onKeyUp(e) {
    if (e.key === ' ' && this.state.spaceHand) this.setState({ spaceHand: false });
  }

  // nearest straight road to a point, as a lane (centre, angle, length) for a car; with walk, the nearest walkway's middle for a person
}
