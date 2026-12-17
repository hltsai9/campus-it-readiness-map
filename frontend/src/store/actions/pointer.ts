// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { clamp, r1 } from '../../domain/format';

export class PointerActions {
  onDown(e) {
    if (e.button === 2 || e.button === 1) e.preventDefault();
    var tgt = e.target && e.target.closest ? e.target.closest('[data-obj]') : null;
    var obj = null;
    if (tgt) {
      var raw = tgt.getAttribute('data-obj') || '';
      var k = raw.indexOf(':');
      if (k > 0) obj = { t: raw.slice(0, k), id: raw.slice(k + 1) };
    }
    var isEdit = this.state.mode === 'edit';
    try { e.currentTarget.focus({ preventScroll: true }); } catch (err) {}
    var handTool = this.state.tool === 'hand' || this.state.spaceHand;
    if (handTool && e.button === 0) {
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'pan', x0: e.clientX, y0: e.clientY, obj: null, moved: false, hand: true, view: Object.assign({}, this.state.view) };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    if (this.trTab() && e.button === 0 && !e.altKey) {
      cancelAnimationFrame(this._anim);
      var trd = { kind: 'orbit', x0: e.clientX, y0: e.clientY, obj: null, moved: false, view: Object.assign({}, this.state.view) };
      var hh = this.trEditable() && e.target && e.target.closest ? e.target.closest('[data-trh]') : null;
      var hp = hh ? this.trHandlePt(hh.getAttribute('data-trh')) : null;
      if (hp) {
        var hk = hh.getAttribute('data-trh');
        trd.kind = 'trh'; trd.trh = hk; trd.ox = hp[0]; trd.oy = hp[1];
        if (hk.indexOf('m:') === 0) this.setState({ trSel: hk });
      } else {
        var rr = e.target && e.target.closest ? e.target.closest('[data-trr]') : null;
        trd.trClick = { gp: this.groundPt(e), route: rr ? rr.getAttribute('data-trr') : null };
      }
      this.drag = trd;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    var multiKey = e.shiftKey || e.metaKey || e.ctrlKey;
    if (isEdit && obj && obj.t !== 'k' && multiKey && e.button === 0 && this.findObj(obj)) {
      this.toggleSel(obj);
      return;
    }
    if (this.state.mode === 'track' && obj && obj.t === 'b' && multiKey && e.button === 0 && this.findObj(obj) && !this.findObj(obj).nonIT) {
      var before = this.selList().length;
      this.toggleSel(obj);
      var after = this.selList().length, me = this;
      if (before < 2 && after >= 2) requestAnimationFrame(function () { me.fitView(null, false, 'track'); });
      return;
    }
    if (isEdit && !obj && e.button === 0 && !e.altKey) {
      var vr = e.currentTarget.getBoundingClientRect();
      cancelAnimationFrame(this._anim);
      this.drag = { kind: 'box', x0: e.clientX, y0: e.clientY, obj: null, moved: false, add: multiKey, vr: { left: vr.left, top: vr.top },
        base: multiKey ? this.selList() : [], view: Object.assign({}, this.state.view) };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    var pan = (e.shiftKey && !isEdit) || e.button === 1 || e.button === 2;
    var kind = pan ? 'pan' : (isEdit && obj && !e.altKey ? 'move' : 'orbit');
    var dr = { kind: kind, x0: e.clientX, y0: e.clientY, obj: obj, moved: false, view: Object.assign({}, this.state.view) };
    if (kind === 'move' && obj.t === 'k') { dr.kind = 'orbit'; dr.pickK = true; }
    if (dr.kind === 'move') {
      var self = this;
      if (!this.findObj(obj)) dr.kind = 'orbit';
      else {
        var list = this.selList();
        if (!this.isInSel(list, obj.t, obj.id)) { list = [obj]; this.setState({ sel: obj, extra: [] }); }
        dr.group = list.map(function (o) { var it = self.findObj(o), ex = self.ext(o.t, it); return { t: o.t, id: o.id, ox: Number(it.x), oy: Number(it.y), hw: ex.hw, hd: ex.hd }; });
        var gl = Infinity, gr = -Infinity, gt = Infinity, gb = -Infinity;
        dr.group.forEach(function (g) { gl = Math.min(gl, g.ox - g.hw); gr = Math.max(gr, g.ox + g.hw); gt = Math.min(gt, g.oy - g.hd); gb = Math.max(gb, g.oy + g.hd); });
        dr.gb = { l: gl, r: gr, t: gt, b: gb };
        var d0 = this.state.data, xs = [0, d0.mapW / 2, d0.mapW], ys = [0, d0.mapD / 2, d0.mapD];
        [['buildings', 'b'], ['roads', 'r'], ['greens', 'g'], ['movers', 'm']].forEach(function (kv) {
          d0[kv[0]].forEach(function (it) {
            if (self.isInSel(list, kv[1], it.id)) return;
            var ex = self.ext(kv[1], it), x = Number(it.x), y = Number(it.y);
            if (kv[1] === 'g') { xs.push(x); ys.push(y); return; }
            xs.push(x - ex.hw, x, x + ex.hw); ys.push(y - ex.hd, y, y + ex.hd);
          });
        });
        dr.snapXs = xs; dr.snapYs = ys;
      }
    }
    cancelAnimationFrame(this._anim);
    this.drag = dr;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  }
  onMove(e) {
    var dr = this.drag;
    if (!dr) return;
    var dx = e.clientX - dr.x0, dy = e.clientY - dr.y0;
    if (!dr.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    dr.moved = true;
    var v = dr.view;
    if (dr.kind === 'box') {
      var bx = Math.min(e.clientX, dr.x0), by = Math.min(e.clientY, dr.y0);
      dr.rect = { l: bx, t: by, r: Math.max(e.clientX, dr.x0), b: Math.max(e.clientY, dr.y0) };
      dr.cross = e.clientX < dr.x0;
      this.setState({ marquee: { cls: dr.cross ? 'marquee cross' : 'marquee', x: Math.round(bx - dr.vr.left), y: Math.round(by - dr.vr.top), w: Math.round(dr.rect.r - dr.rect.l), h: Math.round(dr.rect.b - dr.rect.t) } });
      return;
    }
    if (dr.kind === 'trh') {
      var gm = this.screenToMap(dx, dy), grd = this.state.snap || 0;
      var nx = dr.ox + gm[0], ny = dr.oy + gm[1];
      if (grd > 0) { nx = Math.round(nx / grd) * grd; ny = Math.round(ny / grd) * grd; }
      this.trMoveHandle(dr.trh, nx, ny);
      return;
    }
    if (dr.kind === 'orbit') {
      this.setState({ view: Object.assign({}, this.state.view, { rot: v.rot - dx * 0.35, tilt: clamp(v.tilt - dy * 0.3, 0, 78) }) });
    } else if (dr.kind === 'pan') {
      this.setState({ view: Object.assign({}, this.state.view, { panX: v.panX + dx, panY: v.panY + dy }) });
    } else if (dr.kind === 'move') {
      var cur = this.state.view, d = this.state.data;
      var t = cur.tilt * Math.PI / 180, r = cur.rot * Math.PI / 180;
      var sx = dx / cur.zoom, sy = dy / (cur.zoom * Math.max(0.25, Math.cos(t)));
      var gx = sx * Math.cos(r) + sy * Math.sin(r);
      var gy = -sx * Math.sin(r) + sy * Math.cos(r);
      var grid = this.state.snap || 0, thr = 8 / Math.max(cur.zoom, 0.2);
      var best = function (moving, cands) {
        var bd = null, bc = null;
        moving.forEach(function (m) { cands.forEach(function (c) { var df = c - m; if (Math.abs(df) <= thr && (bd === null || Math.abs(df) < Math.abs(bd))) { bd = df; bc = c; } }); });
        return bd === null ? null : { d: bd, c: bc };
      };
      var gb = dr.gb, p0 = dr.group[0], guideX = null, guideY = null;
      var sxr = this.state.smart ? best([gb.l + gx, (gb.l + gb.r) / 2 + gx, gb.r + gx], dr.snapXs) : null;
      if (sxr) { gx += sxr.d; guideX = sxr.c; }
      else if (grid > 0) gx = Math.round((p0.ox + gx) / grid) * grid - p0.ox;
      else gx = Math.round(gx);
      var syr = this.state.smart ? best([gb.t + gy, (gb.t + gb.b) / 2 + gy, gb.b + gy], dr.snapYs) : null;
      if (syr) { gy += syr.d; guideY = syr.c; }
      else if (grid > 0) gy = Math.round((p0.oy + gy) / grid) * grid - p0.oy;
      else gy = Math.round(gy);
      var upd = {};
      dr.group.forEach(function (g) { upd[g.t + ':' + g.id] = { x: clamp(r1(g.ox + gx), 0, d.mapW), y: clamp(r1(g.oy + gy), 0, d.mapD) }; });
      this.applyUpdates(upd);
      this.setState({ guides: { x: guideX, y: guideY } });
    }
  }
  onUp(e) {
    var dr = this.drag;
    this.drag = null;
    if (!dr) return;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (err) {}
    if (this.state.guides) this.setState({ guides: null });
    if (dr.kind === 'box') {
      this.setState({ marquee: null });
      if (!dr.moved) { if (!dr.add) this.setState({ sel: null, extra: [] }); return; }
      this.boxSelect(dr.rect, dr.base, !!dr.cross);
      return;
    }
    if (!dr.moved && dr.trClick) { this.trClickAt(dr.trClick); return; }
    if (dr.moved || dr.hand) return;
    var m = this.state.mode;
    if (m === 'track' && dr.obj && dr.obj.t === 'b' && !(this.findObj(dr.obj) || {}).nonIT) this.focusBuilding(dr.obj.id);
    else if (m === 'edit' && dr.pickK) this.setState({ sel: dr.obj, extra: [] });
    else if (m === 'edit' && !dr.obj) this.setState({ sel: null, extra: [] });
  }
  onWheel(e) {
    if (e.target && e.target.closest && e.target.closest('[data-ov]')) return;
    e.preventDefault();
    var v = this.state.view;
    this.setState({ view: Object.assign({}, v, { zoom: clamp(v.zoom * Math.exp(-e.deltaY * 0.0015), 0.15, 3) }) });
  }
  zoomBy(f) {
    var v = this.state.view;
    this.setState({ view: Object.assign({}, v, { zoom: clamp(v.zoom * f, 0.15, 3) }) });
  }
}
