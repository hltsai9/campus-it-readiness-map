// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { FLOOR_H } from '../../domain/constants';
import { clamp } from '../../domain/format';
import { projBox } from '../../domain/geometry';

export class CameraActions {
  animateTo(target, dur) {
    var self = this;
    cancelAnimationFrame(this._anim);
    if (this.props.animation === false) { this.setState({ view: Object.assign({}, target) }); return; }
    var from = Object.assign({}, this.state.view);
    var dRot = target.rot - from.rot;
    dRot = ((dRot % 360) + 540) % 360 - 180;
    var t0 = performance.now(), D = dur || 700;
    var step = function (now) {
      var k = clamp((now - t0) / D, 0, 1);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      self.setState({ view: {
        rot: from.rot + dRot * e,
        tilt: from.tilt + (target.tilt - from.tilt) * e,
        zoom: from.zoom * Math.pow(target.zoom / from.zoom, e),
        panX: from.panX + (target.panX - from.panX) * e,
        panY: from.panY + (target.panY - from.panY) * e
      } });
      if (k < 1) self._anim = requestAnimationFrame(step);
    };
    this._anim = requestAnimationFrame(step);
  }

  focusBuilding(id) {
    var b = this.findObj({ t: 'b', id: id });
    if (!b) return;
    this.setState({ sel: { t: 'b', id: id }, extra: [], filter: null, stepEdit: false, msEdit: false, budEdit: false, showTplPick: false, partSel: 0 });
    var me = this;
    requestAnimationFrame(function () { me.flyTo(b); });
  }
  flyTo(b) {
    var el = this._wheelEl;
    var vw = el ? el.clientWidth : 1000, vh = el ? el.clientHeight : 800;
    var d = this.state.data, v = this.state.view;
    var w = clamp(Number(b.w) || 100, 20, 1200), dd = clamp(Number(b.d) || 80, 20, 1200);
    var h = clamp(Math.round(Number(b.floors) || 1), 1, 40) * FLOOR_H;
    var rot = v.rot, tilt = 50;
    var zoom = clamp(Math.min(vw, vh) * 0.42 / Math.max(w, dd, 120), 0.7, 2.6);
    var r = rot * Math.PI / 180, t = tilt * Math.PI / 180;
    var gx = b.x - clamp(d.mapW, 400, 4000) / 2, gy = b.y - clamp(d.mapD, 400, 4000) / 2;
    var px = gx * Math.cos(r) - gy * Math.sin(r);
    var py = gx * Math.sin(r) + gy * Math.cos(r);
    var sy = py * Math.cos(t) - (h * 0.5) * Math.sin(t);
    this.animateTo({ rot: rot, tilt: tilt, zoom: zoom, panX: -px * zoom, panY: -sy * zoom + 70 }, 800);
  }

  backToCampus() {
    this.setState({ sel: null, extra: [] });
    var self = this;
    requestAnimationFrame(function () { self.fitView(null, false, 'track'); });
  }

  attachWheel() {
    var el = null;
    try { el = document.querySelector('[data-viewport]'); } catch (e) { el = null; }
    if (el && el !== this._wheelEl) {
      if (this._wheelEl) this._wheelEl.removeEventListener('wheel', this.onWheel);
      el.addEventListener('wheel', this.onWheel, { passive: false });
      this._wheelEl = el;
      var self = this;
      if (this._ro) this._ro.disconnect();
      if (window.ResizeObserver) {
        var last = el.clientWidth + 'x' + el.clientHeight;
        this._ro = new ResizeObserver(function () {
          var now = el.clientWidth + 'x' + el.clientHeight;
          if (now === last) return;
          last = now;
          if (self.atFit()) self.fitView(self._fitAngles, true);
        });
        this._ro.observe(el);
      }
    }
  }

  // True while the camera still sits where the last "fit" put it (not moved by hand, no building in focus).
  atFit() {
    var f = this._fitView, v = this.state.view;
    if (!f || !v || this.state.mode === 'edit') return false;
    if (this.state.sel && this.state.sel.t === 'b') return false;
    return Math.abs(f.panX - v.panX) < 1 && Math.abs(f.panY - v.panY) < 1 && Math.abs(f.zoom - v.zoom) < 0.002 && Math.abs(f.rot - v.rot) < 0.5 && Math.abs(f.tilt - v.tilt) < 0.5;
  }
  fitView(angles, instant, modeHint) {
    var el = this._wheelEl;
    var vw = el ? el.clientWidth : 1100, vh = el ? el.clientHeight : 800;
    var d = this.state.data;
    var a = angles || { rot: -28, tilt: 56 };
    var r = a.rot * Math.PI / 180, t = a.tilt * Math.PI / 180;
    var ex = Math.abs(d.mapW * Math.cos(r)) + Math.abs(d.mapD * Math.sin(r));
    var ey = (Math.abs(d.mapW * Math.sin(r)) + Math.abs(d.mapD * Math.cos(r))) * Math.cos(t) + 140 * Math.sin(t);
    var m = modeHint || this.state.mode;
    var leftOn = (this.props.leftCards ?? true) !== false;
    var side = (leftOn && m !== 'edit' && vw > 900) ? 330 : 0;
    var zoom = clamp(0.84 * Math.min((vw - side - 40) / ex, (vh - 80) / ey), 0.15, 3);
    var target = { rot: a.rot, tilt: a.tilt, zoom: zoom, panX: side / 2, panY: a.tilt > 0 ? 30 : 0 };
    if (!leftOn) {
      // Cards hidden: put what you see (the map plate, with room for its buildings) in the middle of the map area.
      var bb = projBox(d.mapW, d.mapD, a.rot, a.tilt, zoom);
      target.panX = -bb.cx; target.panY = -bb.cy;
    }
    this._fitView = target; this._fitAngles = angles || null;
    if (instant) this.setState({ view: target });
    else this.animateTo(target, 650);
  }
}
