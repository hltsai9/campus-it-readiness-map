// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { TR_KEY } from '../../domain/constants';
import { clamp, r1, uid } from '../../domain/format';
import { TR_COLORS, emptyTraffic, trArrowD, trClone, trDiff, trPathD, trSignName, trWhen } from '../../domain/traffic';

export class TrafficActions {
  trTab() { return this.state.mode === 'edit' && this.state.editTab === 'traffic'; }
  trEditable() { var s = this.state; return this.trTab() && (s.trView || 'cur') === 'cur' && !s.trCmp; }
  trData() { return this.state.data.traffic || emptyTraffic(); }
  trSet(fn) {
    this.setData(function (d) {
      var t = d.traffic || emptyTraffic(), nt = fn(t);
      if (!nt || nt === t) return null;
      return Object.assign({}, d, { traffic: nt });
    });
  }
  setTrOn(on) {
    this.setState({ trOn: !!on });
    try { window.localStorage.setItem(TR_KEY, on ? '1' : '0'); } catch (e) {}
  }
  groundPt(e) {
    var g = e.target && e.target.closest ? e.target.closest('.ground') : null;
    if (!g || e.target !== g) return null;
    var d = this.state.data;
    return [clamp(r1(e.offsetX), 0, d.mapW), clamp(r1(e.offsetY), 0, d.mapD)];
  }
  screenToMap(dx, dy) {
    var cur = this.state.view, t = cur.tilt * Math.PI / 180, r = cur.rot * Math.PI / 180;
    var sx = dx / cur.zoom, sy = dy / (cur.zoom * Math.max(0.25, Math.cos(t)));
    return [sx * Math.cos(r) + sy * Math.sin(r), -sx * Math.sin(r) + sy * Math.cos(r)];
  }
  trStartRoute() { this.setState({ trTool: 'route', trDraft: [], trSel: null }); }
  trPlace(kind) { this.setState({ trTool: kind, trDraft: null, trSel: null }); }
  trCancel() { this.setState({ trTool: null, trDraft: null }); }
  trUndoPt() { this.setState({ trDraft: (this.state.trDraft || []).slice(0, -1) }); }
  trFinishRoute() {
    var pts = this.state.trDraft || [];
    if (pts.length < 2) { this.setState({ trTool: null, trDraft: null }); return; }
    var id = uid('tr'), n = this.trData().routes.length;
    this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.concat([{ id: id, name: 'Route ' + (n + 1), color: TR_COLORS[n % TR_COLORS.length], pts: pts }]) }); });
    this.setState({ trTool: null, trDraft: null, trSel: 'r:' + id });
  }
  trClickAt(c) {
    var s = this.state;
    if (!this.trEditable()) return;
    var gp = c.gp;
    if (s.trTool === 'route') { if (gp) this.setState({ trDraft: (s.trDraft || []).concat([gp]) }); return; }
    if (s.trTool === 'closed' || s.trTool === 'detour') {
      if (!gp) return;
      var id = uid('tm'), kind = s.trTool;
      this.trSet(function (t) { return Object.assign({}, t, { marks: t.marks.concat([{ id: id, kind: kind, x: gp[0], y: gp[1], note: '' }]) }); });
      this.setState({ trTool: null, trSel: 'm:' + id });
      return;
    }
    this.setState({ trSel: c.route ? 'r:' + c.route : null });
  }
  trHandlePt(key) {
    var a = String(key).split(':'), t = this.trData();
    if (a[0] === 'd') { var dp = (this.state.trDraft || [])[Number(a[1])]; return dp ? dp.slice() : null; }
    if (a[0] === 'm') { var mk = t.marks.filter(function (m) { return m.id === a[1]; })[0]; return mk ? [mk.x, mk.y] : null; }
    if (a[0] === 'p') { var rt = t.routes.filter(function (r) { return r.id === a[1]; })[0]; var q = rt && rt.pts[Number(a[2])]; return q ? q.slice() : null; }
    return null;
  }
  trMoveHandle(key, x, y) {
    var a = String(key).split(':'), d = this.state.data;
    x = clamp(r1(x), 0, d.mapW); y = clamp(r1(y), 0, d.mapD);
    if (a[0] === 'd') { var dr = (this.state.trDraft || []).slice(); dr[Number(a[1])] = [x, y]; this.setState({ trDraft: dr }); return; }
    if (a[0] === 'm') { this.trPatchMark(a[1], { x: x, y: y }); return; }
    if (a[0] === 'p') {
      var k = Number(a[2]);
      this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.map(function (r) { if (r.id !== a[1]) return r; var pts = r.pts.slice(); pts[k] = [x, y]; return Object.assign({}, r, { pts: pts }); }) }); });
    }
  }
  trPatchRoute(id, patch) { this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.map(function (r) { return r.id === id ? Object.assign({}, r, patch) : r; }) }); }); }
  trDelRoute(id) { this.trSet(function (t) { return Object.assign({}, t, { routes: t.routes.filter(function (r) { return r.id !== id; }) }); }); if (this.state.trSel === 'r:' + id) this.setState({ trSel: null }); }
  trPatchMark(id, patch) { this.trSet(function (t) { return Object.assign({}, t, { marks: t.marks.map(function (m) { return m.id === id ? Object.assign({}, m, patch) : m; }) }); }); }
  trDelMark(id) { this.trSet(function (t) { return Object.assign({}, t, { marks: t.marks.filter(function (m) { return m.id !== id; }) }); }); if (this.state.trSel === 'm:' + id) this.setState({ trSel: null }); }
  trDelSel() {
    var k = this.state.trSel || '';
    if (k.indexOf('r:') === 0) this.trDelRoute(k.slice(2));
    else if (k.indexOf('m:') === 0) this.trDelMark(k.slice(2));
  }
  trSaveVersion() {
    var note = String(this.state.trNote || '').trim(), id = uid('tv'), at = new Date().toISOString();
    this.trSet(function (t) { return Object.assign({}, t, { versions: t.versions.concat([{ id: id, at: at, note: note, routes: trClone(t.routes), marks: trClone(t.marks) }]).slice(-80) }); });
    this.setState({ trNote: '' });
  }
  trRestore(vid) {
    var v = this.trData().versions.filter(function (x) { return x.id === vid; })[0];
    if (!v) return;
    this.trSet(function (t) { return Object.assign({}, t, { routes: trClone(v.routes), marks: trClone(v.marks) }); });
    this.setState({ trView: 'cur', trCmp: '', trSel: null, trTool: null, trDraft: null });
  }
  trOnKey(e) {
    var s = this.state, k = e.key;
    if (s.trTool === 'route') {
      if (k === 'Enter') { e.preventDefault(); this.trFinishRoute(); return true; }
      if (k === 'Escape') { this.trCancel(); return true; }
      if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); this.trUndoPt(); return true; }
      return true;
    }
    if (s.trTool) { if (k === 'Escape') this.trCancel(); return true; }
    if (k === 'Escape') { this.setState({ trSel: null }); return true; }
    if ((k === 'Delete' || k === 'Backspace') && s.trSel && this.trEditable()) { e.preventDefault(); this.trDelSel(); return true; }
    return true;
  }
  // everything the template needs to draw the traffic layer and its controls
  trRender(d, s, v, billTf, lblScale, isEdit) {
    var self = this, tr = d.traffic || emptyTraffic(), vers = tr.versions || [];
    var findV = function (id) { if (!id) return null; if (id === 'cur') return tr; for (var i = 0; i < vers.length; i++) if (vers[i].id === id) return vers[i]; return null; };
    var viewId = findV(s.trView) ? (s.trView || 'cur') : 'cur', shown = findV(viewId) || tr;
    var cmpId = s.trCmp && s.trCmp !== viewId && findV(s.trCmp) ? s.trCmp : '', cmpV = cmpId ? findV(cmpId) : null;
    var tab = isEdit && s.editTab === 'traffic', editable = tab && viewId === 'cur' && !cmpV;
    var show = !!s.trOn || tab, hide = s.trHide || {}, z = Math.max(v.zoom, 0.15);
    var lw = clamp(5 / z, 4, 18), lab = 'translateZ(4px) ' + billTf + ' scale(' + (lblScale * 0.9).toFixed(3) + ')';
    var hs = r1(clamp(15 / z, 9, 44)), ds = r1(clamp(12 / z, 7, 34));
    var lines = [], tags = [], signs = [], dots = [], hnd = [];
    var vName = function (id) { if (id === 'cur') return 'Current'; var x = findV(id); return x ? trWhen(x.at) + (x.note ? ' · ' + x.note : '') : ''; };
    var addLine = function (r, o) {
      if (!r || r.pts.length < 2) return;
      var w = lw * (o.thick ? 1.35 : 1);
      lines.push({ id: r.id, d: trPathD(r.pts), color: o.color, op: o.op == null ? 1 : o.op, w: r1(w), caseW: r1(w + lw * 0.7), dash: o.dash || 'none',
        flowW: o.noFlow ? 0 : r1(lw * 0.32), arr: o.noArrows ? '' : trArrowD(r.pts, lw * 15, lw * 1.25), hitW: r1(Math.max(w + 10, 18)) });
      if (o.tag) {
        tags.push({ x: r.pts[0][0], y: r.pts[0][1], tf: lab, text: o.tag, cls: 'trtag', bg: o.color });
        if (!o.noEnd) { var e = r.pts[r.pts.length - 1]; tags.push({ x: e[0], y: e[1], tf: lab, text: 'End', cls: 'trtag end', bg: o.color }); }
      }
    };
    var addSign = function (m, o) {
      signs.push({ x: m.x, y: m.y, tf: 'translateZ(3px) ' + billTf + ' scale(' + (lblScale * 0.9).toFixed(3) + ')', cls: 'trsign ' + m.kind, title: trSignName(m.kind), note: m.note, hasNote: !!m.note, op: o.op == null ? 1 : o.op, badge: o.badge || '', hasBadge: !!o.badge, bdgCls: 'trbdg ' + (o.st || '') });
      dots.push({ x: r1(m.x - ds / 2), y: r1(m.y - ds / 2), s: ds, bg: m.kind === 'detour' ? '#F79009' : '#D92D20', op: o.op == null ? 1 : o.op });
    };
    // always compare older to newer, whichever box each one was picked in
    var rank = function (id) { if (id === 'cur') return 1e9; for (var i = 0; i < vers.length; i++) if (vers[i].id === id) return i; return -1; };
    var fromId = cmpV && rank(cmpId) > rank(viewId) ? viewId : cmpId, toId = fromId === viewId ? cmpId : viewId;
    var diff = cmpV ? trDiff(findV(fromId), findV(toId)) : null;
    if (show) {
      if (diff) {
        diff.routes.forEach(function (x) {
          if (x.st === 'same') addLine(x.b, { color: x.b.color, op: 0.3, tag: x.b.name, noEnd: true });
          else if (x.st === 'add') addLine(x.b, { color: '#15803D', tag: 'New · ' + x.b.name, thick: true });
          else if (x.st === 'del') addLine(x.a, { color: '#B42318', dash: r1(lw * 1.8) + ' ' + r1(lw * 1.4), noFlow: true, op: 0.9, tag: 'Removed · ' + x.a.name, noEnd: true });
          else { addLine(x.a, { color: '#98A2B3', dash: r1(lw * 1.2) + ' ' + r1(lw * 1.2), noFlow: true, noArrows: true, op: 0.85 }); addLine(x.b, { color: '#D97706', tag: 'Changed · ' + x.b.name, thick: true }); }
        });
        diff.marks.forEach(function (x) {
          if (x.st === 'same') addSign(x.b, { op: 0.45 });
          else if (x.st === 'add') addSign(x.b, { badge: 'New', st: 'add' });
          else if (x.st === 'del') addSign(x.a, { badge: 'Removed', st: 'del', op: 0.6 });
          else addSign(x.b, { badge: 'Changed', st: 'chg' });
        });
      } else {
        shown.routes.forEach(function (r) {
          if (hide[r.id] && !tab) return;
          var on = editable && s.trSel === 'r:' + r.id;
          addLine(r, { color: r.color, tag: r.name, thick: on });
          if (on) r.pts.forEach(function (q, i) { hnd.push({ key: 'p:' + r.id + ':' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh' }); });
        });
        shown.marks.forEach(function (m) {
          addSign(m, {});
          if (editable) hnd.push({ key: 'm:' + m.id, x: r1(m.x - hs / 2), y: r1(m.y - hs / 2), s: hs, cls: 'trh' + (s.trSel === 'm:' + m.id ? ' dr' : '') });
        });
      }
      if (editable && s.trTool === 'route' && s.trDraft) {
        var dp = s.trDraft;
        if (dp.length >= 2) addLine({ id: 'draft', pts: dp }, { color: '#1B2E4B', dash: r1(lw * 1.6) + ' ' + r1(lw * 1.1), noFlow: true });
        dp.forEach(function (q, i) { hnd.push({ key: 'd:' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh dr' }); });
      }
    }
    // the card on the map: which version, compare, and routes to show
    var newest = vers.slice().reverse();
    var verOpts = [{ id: 'cur', label: 'Current' }].concat(newest.map(function (x) { return { id: x.id, label: vName(x.id) }; }));
    var cmpOpts = [{ id: '', label: 'Nothing' }].concat(verOpts.filter(function (o) { return o.id !== viewId; }));
    var routeRows = shown.routes.map(function (r) {
      var on = !hide[r.id];
      return { name: r.name, sw: r.color, on: on, cls: 'pillsw' + (on ? ' on' : ''), toggle: function () { var h = Object.assign({}, self.state.trHide || {}); if (h[r.id]) delete h[r.id]; else h[r.id] = true; self.setState({ trHide: h }); } };
    });
    var last = vers.length ? vers[vers.length - 1] : { routes: [], marks: [] };
    var pend = trDiff(last, tr).lines.length;
    var selKey = s.trSel || '';
    return {
      trShow: show, trLines: lines, trTags: tags, trSigns: signs, trDots: dots, trHnd: hnd,
      trOn: !!s.trOn, trSwCls: 'pillsw' + (s.trOn ? ' on' : ''), toggleTr: function () { self.setTrOn(!self.state.trOn); },
      trCardOn: !!s.trOn && !tab,
      trViewId: viewId, trCmpId: cmpId, trVerOpts: verOpts, trCmpOpts: cmpOpts, trHasVers: vers.length > 0,
      setTrView: function (e) { var val = e.target.value; self.setState({ trView: val, trCmp: self.state.trCmp === val ? '' : self.state.trCmp, trSel: null, trTool: null, trDraft: null }); },
      setTrCmp: function (e) { self.setState({ trCmp: e.target.value, trSel: null, trTool: null, trDraft: null }); },
      trComparing: !!diff, trNotComparing: !diff, trDiffLines: diff ? diff.lines.map(function (l) { return { text: l.text, k: 'k ' + l.st }; }) : [],
      trNoDiff: !!diff && diff.lines.length === 0,
      trCmpTitle: diff ? 'From ' + vName(fromId) + ' to ' + vName(toId) : '',
      trRouteRows: routeRows, trNoRoutes: shown.routes.length === 0, trSignCount: shown.marks.length,
      trSignText: shown.marks.length === 1 ? '1 sign on the map' : shown.marks.length + ' signs on the map',
      // edit tab
      tabIsTraffic: tab, tabTrCls: 'tab' + (tab ? ' on' : ''),
      tabTraffic: function () { self.setState({ editTab: 'traffic', sel: null, extra: [] }); },
      trEditable: editable, trPaused: tab && !editable,
      trPausedText: cmpV ? 'You are comparing versions, so editing is paused.' : 'You are looking at a saved version (' + vName(viewId) + '), so editing is paused.',
      trBackCur: function () { self.setState({ trView: 'cur', trCmp: '' }); },
      trToolNone: !s.trTool, trToolRoute: s.trTool === 'route', trToolSign: s.trTool === 'closed' || s.trTool === 'detour',
      trSignToolName: trSignName(s.trTool), trDraftN: (s.trDraft || []).length,
      trDraftText: (s.trDraft || []).length === 1 ? '1 point so far' : (s.trDraft || []).length + ' points so far',
      trCanFinish: (s.trDraft || []).length >= 2, trCantFinish: (s.trDraft || []).length < 2,
      trNewRoute: function () { self.trStartRoute(); }, trFinish: function () { self.trFinishRoute(); }, trUndo: function () { self.trUndoPt(); }, trCancelTool: function () { self.trCancel(); },
      trAddClosed: function () { self.trPlace('closed'); }, trAddDetour: function () { self.trPlace('detour'); },
      trRoutesEd: tr.routes.map(function (r) {
        var on = selKey === 'r:' + r.id;
        return { id: r.id, name: r.name, sw: r.color, on: on, cls: 'tritem' + (on ? ' on' : ''), nPts: r.pts.length + ' points', pickLabel: on ? 'Done' : 'Edit',
          pick: function () { self.setState({ trSel: on ? null : 'r:' + r.id, trTool: null, trDraft: null }); },
          rename: function (e) { self.trPatchRoute(r.id, { name: String(e.target.value || '').slice(0, 80) || 'Route' }); },
          del: function () { self.trDelRoute(r.id); },
          swatches: TR_COLORS.map(function (c) { return { c: c, cls: 'trcsw' + (c === r.color ? ' on' : ''), on: c === r.color, label: 'Route colour ' + c, pick: function () { self.trPatchRoute(r.id, { color: c }); } }; }) };
      }),
      trNoRoutesEd: tr.routes.length === 0,
      trMarksEd: tr.marks.map(function (m) {
        var on = selKey === 'm:' + m.id;
        return { id: m.id, title: trSignName(m.kind), note: m.note, cls: 'tritem' + (on ? ' on' : ''),
          pick: function () { self.setState({ trSel: on ? null : 'm:' + m.id, trTool: null, trDraft: null }); },
          setNote: function (e) { self.trPatchMark(m.id, { note: String(e.target.value || '').slice(0, 120) }); },
          del: function () { self.trDelMark(m.id); } };
      }),
      trNoMarksEd: tr.marks.length === 0,
      trPendText: pend === 0 ? (vers.length ? 'No changes since the last saved version.' : 'Nothing saved yet.') : (pend === 1 ? '1 change since the last saved version.' : pend + ' changes since the last saved version.'),
      trNote: s.trNote || '', setTrNote: function (e) { self.setState({ trNote: e.target.value }); },
      trSave: function () { self.trSaveVersion(); },
      trVersEd: newest.map(function (x) {
        return { when: trWhen(x.at), note: x.note || 'No note', counts: x.routes.length + (x.routes.length === 1 ? ' route' : ' routes') + ' · ' + x.marks.length + (x.marks.length === 1 ? ' sign' : ' signs'),
          isShown: viewId === x.id,
          view: function () { self.setState({ trView: x.id, trCmp: '', trSel: null, trTool: null, trDraft: null }); },
          cmp: function () { self.setState({ trView: 'cur', trCmp: x.id, trSel: null, trTool: null, trDraft: null }); },
          restore: function () { self.trRestore(x.id); } };
      }),
      trNoVers: vers.length === 0
    };
  }
}
