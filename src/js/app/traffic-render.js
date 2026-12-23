class Component extends DCLogic { // one part of the app class, see src/README.md
  // everything the template needs to draw the traffic layer and its controls
  trRender(d, s, v, billTf, lblScale, isEdit) {
    var self = this, tr = d.traffic || emptyTraffic(), vers = tr.versions || [];
    var findV = function (id) { if (!id) return null; if (id === 'cur') return tr; for (var i = 0; i < vers.length; i++) if (vers[i].id === id) return vers[i]; return null; };
    var viewId = findV(s.trView) ? (s.trView || 'cur') : 'cur', shown = findV(viewId) || tr;
    var cmpId = s.trCmp && s.trCmp !== viewId && findV(s.trCmp) ? s.trCmp : '', cmpV = cmpId ? findV(cmpId) : null;
    var tab = isEdit && s.editTab === 'traffic', editable = tab && viewId === 'cur' && !cmpV;
    var show = !!s.trOn || tab, hide = s.trHide || {}, z = Math.max(v.zoom, 0.15);
    // time of day: Now (the times the clock is in), All times, or one time of day
    var pers = tr.periods || [], perById = {}, nowM = trNowMin();
    pers.forEach(function (p) { perById[p.id] = p; });
    var perNow = pers.filter(function (p) { return trPerAt(p, nowM); });
    var tSel = s.trTime || 'now';
    if (tSel !== 'now' && tSel !== 'all' && !perById[tSel]) tSel = 'now';
    var tSet = !pers.length || tSel === 'all' ? null : tSel === 'now' ? perNow.map(function (p) { return p.id; }) : [tSel];
    var rPers = function (r) { return (r.periods || []).filter(function (id) { return perById[id]; }); };
    var atTime = function (r) { if (!tSet) return true; var ps = rPers(r); if (!ps.length) return true; for (var i = 0; i < ps.length; i++) if (tSet.indexOf(ps[i]) >= 0) return true; return false; };
    var whenTxt = function (r) { var ps = rPers(r); return ps.length ? ps.map(function (id) { return perById[id].name; }).join(', ') : 'All day'; };
    var perNames = perNow.map(function (p) { return p.name + ' (' + trSpan(p) + ')'; }).join(' and ');
    var timeOpts = [{ id: 'now', label: 'Now' + (perNow.length ? ' · ' + perNow.map(function (p) { return p.name; }).join(', ') : '') }, { id: 'all', label: 'All times of day' }]
      .concat(pers.map(function (p) { return { id: p.id, label: p.name + ' · ' + trSpan(p) }; }));
    var timeNote = !pers.length ? '' : tSel === 'all' ? 'Showing the routes for every time of day.'
      : tSel === 'now' ? (perNow.length ? 'Showing the routes for right now: ' + perNames + '.' : 'No time of day covers right now, so only all-day routes show.')
      : 'Showing the ' + perById[tSel].name + ' routes (' + trSpan(perById[tSel]) + ') and all-day routes.';
    var lw = clamp(5 / z, 4, 18), lab = 'translateZ(4px) ' + billTf + ' scale(' + (lblScale * 0.9).toFixed(3) + ')';
    var hs = r1(clamp(15 / z, 9, 44)), ds = r1(clamp(12 / z, 7, 34));
    var lines = [], tags = [], signs = [], dots = [], hnd = [], clAreas = [], props = [];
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
          if (!on && !atTime(r)) return;
          addLine(r, { color: r.color, tag: r.name, thick: on });
          if (on) r.pts.forEach(function (q, i) { hnd.push({ key: 'p:' + r.id + ':' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh' }); });
        });
        shown.marks.forEach(function (m) {
          addSign(m, {});
          if (editable) hnd.push({ key: 'm:' + m.id, x: r1(m.x - hs / 2), y: r1(m.y - hs / 2), s: hs, cls: 'trh' + (s.trSel === 'm:' + m.id ? ' dr' : '') });
        });
      }
      // closures: true-size cones and barricades, with the closed area or cone line drawn so it shows at any zoom
      (tr.closures || []).forEach(function (c) {
        var on = editable && s.trSel === 'c:' + c.id;
        if (!on && !atTime(c)) return;
        var g = closureGeom(c, d);
        if (!g) return;
        if (g.area) clAreas.push({ d: trPathD(g.area) + ' Z', cls: 'clarea' + (on ? ' on' : ''), w: r1(lw * 0.45), dash: 'none' });
        if (g.line) clAreas.push({ d: trPathD(g.line), cls: 'clline' + (on ? ' on' : ''), w: r1(lw * 0.9), dash: r1(lw * 1.1) + ' ' + r1(lw * 0.9) });
        g.items.forEach(function (it) {
          var cone = it.k === 'cone', wm = cone ? CONE_M : BARR_M;
          props.push({ x: r1(it.x), y: r1(it.y), src: cone ? CONE_SRC : BARR_SRC, w: Math.round(wm[0] * U_PER_M * 10), h: Math.round(wm[1] * U_PER_M * 10), tf: 'translateZ(2.7px) ' + billTf + ' scale(0.1)' });
        });
        if (on) {
          if (g.line) g.line.forEach(function (q, i) { hnd.push({ key: 'c:' + c.id + ':' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh' }); });
          else hnd.push({ key: 'c:' + c.id + ':0', x: r1(g.mid[0] - hs / 2), y: r1(g.mid[1] - hs / 2), s: hs, cls: 'trh dr' });
        }
      });
      if (editable && (s.trTool === 'route' || s.trTool === 'cline') && s.trDraft) {
        var dp = s.trDraft;
        if (dp.length >= 2) addLine({ id: 'draft', pts: dp }, { color: s.trTool === 'cline' ? '#F26B1D' : '#1B2E4B', dash: r1(lw * 1.6) + ' ' + r1(lw * 1.1), noFlow: true, noArrows: s.trTool === 'cline' });
        dp.forEach(function (q, i) { hnd.push({ key: 'd:' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh dr' }); });
      }
    }
    // the card on the map: which version, compare, and routes to show
    var newest = vers.slice().reverse();
    var verOpts = [{ id: 'cur', label: 'Current' }].concat(newest.map(function (x) { return { id: x.id, label: vName(x.id) }; }));
    var cmpOpts = [{ id: '', label: 'Nothing' }].concat(verOpts.filter(function (o) { return o.id !== viewId; }));
    var routeRows = shown.routes.filter(function (r) { return diff || atTime(r); }).map(function (r) {
      var on = !hide[r.id];
      return { name: r.name, sw: r.color, on: on, when: whenTxt(r), hasWhen: pers.length > 0, cls: 'pillsw' + (on ? ' on' : ''), toggle: function () { var h = Object.assign({}, self.state.trHide || {}); if (h[r.id]) delete h[r.id]; else h[r.id] = true; self.setState({ trHide: h }); } };
    });
    var last = vers.length ? vers[vers.length - 1] : { routes: [], marks: [] };
    var pend = trDiff(last, tr).lines.length;
    var selKey = s.trSel || '';
    return {
      trShow: show, trLines: lines, trTags: tags, trSigns: signs, trDots: dots, trHnd: hnd, trClAreas: clAreas, trProps: props,
      trAddCline: function () { self.setState({ trTool: 'cline', trDraft: [], trSel: null, trClMsg: '' }); },
      trAddClane: function () { self.setState({ trTool: 'clane', trDraft: null, trSel: null, trClMsg: '' }); },
      trToolCline: s.trTool === 'cline', trToolClane: s.trTool === 'clane', trClMsg: s.trClMsg || '', trHasClMsg: !!s.trClMsg && s.trTool === 'clane',
      trNoClosuresEd: !(tr.closures || []).length,
      trClosuresEd: (tr.closures || []).map(function (c) {
        var on = selKey === 'c:' + c.id, g = closureGeom(c, d), nc = 0, nb = 0;
        (g ? g.items : []).forEach(function (it) { if (it.k === 'cone') nc++; else nb++; });
        var what = c.kind === 'lane'
          ? (g ? 'Lane closure · ' + g.sides[g.side === 'A' ? 'dirA' : 'dirB'] + 'bound lane ' + (g.lane + 1) + ' of ' + g.nLanes : 'Lane closure · its road is gone')
          : 'Cone line';
        return { id: c.id, name: c.name, on: on, cls: 'tritem' + (on ? ' on' : ''), pickLabel: on ? 'Done' : 'Edit', isLane: c.kind === 'lane', isLine: c.kind !== 'lane',
          what: what, counts: nc + (nc === 1 ? ' cone' : ' cones') + (nb ? ', ' + nb + (nb === 1 ? ' barricade' : ' barricades') : ''),
          sp: c.sp, len: c.len || 0, when: whenTxt(c), hasPers: pers.length > 0,
          pers: pers.map(function (p) { var has = (c.periods || []).indexOf(p.id) >= 0; return { name: p.name, span: trSpan(p), on: has, cls: 'trchip' + (has ? ' on' : ''), toggle: function () { self.trToggleClosurePeriod(c.id, p.id); } }; }),
          pick: function () { self.setState({ trSel: on ? null : 'c:' + c.id, trTool: null, trDraft: null }); },
          rename: function (e) { self.trPatchClosure(c.id, { name: String(e.target.value || '').slice(0, 80) || 'Closure' }); },
          setSp: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) self.trPatchClosure(c.id, { sp: clamp(n, 1, 30) }); },
          setLen: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) self.trPatchClosure(c.id, { len: clamp(n, 5, 500) }); },
          del: function () { self.trDelClosure(c.id); } };
      }),
      trClosureText: (function () { var n = (tr.closures || []).filter(function (c) { return atTime(c); }).length; return n === 0 ? '' : n === 1 ? '1 closure with cones' : n + ' closures with cones'; })(),
      trOn: !!s.trOn, trSwCls: 'pillsw' + (s.trOn ? ' on' : ''), toggleTr: function () { self.setTrOn(!self.state.trOn); },
      trCardOn: !!s.trOn && !tab,
      trViewId: viewId, trCmpId: cmpId, trVerOpts: verOpts, trCmpOpts: cmpOpts, trHasVers: vers.length > 0,
      setTrView: function (e) { var val = e.target.value; self.setState({ trView: val, trCmp: self.state.trCmp === val ? '' : self.state.trCmp, trSel: null, trTool: null, trDraft: null }); },
      setTrCmp: function (e) { self.setState({ trCmp: e.target.value, trSel: null, trTool: null, trDraft: null }); },
      trComparing: !!diff, trNotComparing: !diff, trDiffLines: diff ? diff.lines.map(function (l) { return { text: l.text, k: 'k ' + l.st }; }) : [],
      trNoDiff: !!diff && diff.lines.length === 0,
      trCmpTitle: diff ? 'From ' + vName(fromId) + ' to ' + vName(toId) : '',
      trRouteRows: routeRows, trNoRoutes: shown.routes.length === 0, trSignCount: shown.marks.length,
      trNoRoutesNow: shown.routes.length > 0 && routeRows.length === 0,
      trHasPeriods: pers.length > 0, trTimeOpts: timeOpts, trTimeId: tSel, trTimeNote: timeNote,
      trOtherTimes: (function () { var n = shown.routes.filter(function (r) { return !atTime(r); }).length; return n === 0 ? '' : n === 1 ? '1 more route runs at other times of day.' : n + ' more routes run at other times of day.'; })(),
      setTrTime: function (e) { self.setState({ trTime: e.target.value }); },
      trPeriodsEd: pers.map(function (p) {
        var n = tr.routes.filter(function (r) { return (r.periods || []).indexOf(p.id) >= 0; }).length;
        return { id: p.id, name: p.name, from: p.from, to: p.to, span: trSpan(p), used: n === 1 ? '1 route' : n + ' routes',
          rename: function (e) { self.trPatchPeriod(p.id, { name: String(e.target.value || '').slice(0, 60) || 'Time of day' }); },
          setFrom: function (e) { if (/^\d{2}:\d{2}$/.test(e.target.value)) self.trPatchPeriod(p.id, { from: e.target.value }); },
          setTo: function (e) { if (/^\d{2}:\d{2}$/.test(e.target.value)) self.trPatchPeriod(p.id, { to: e.target.value }); },
          del: function () { self.trDelPeriod(p.id); } };
      }),
      trNoPeriods: pers.length === 0,
      trAddPeriod: function () { self.trAddPeriod(); },
      trSignText: shown.marks.length === 1 ? '1 sign on the map' : shown.marks.length + ' signs on the map',
      // edit tab
      tabIsTraffic: tab, tabTrCls: 'tab' + (tab ? ' on' : ''),
      tabTraffic: function () { self.setState({ editTab: 'traffic', sel: null, extra: [], trTool: null, trDraft: null, trSel: null }); },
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
          when: whenTxt(r), hasPers: pers.length > 0,
          pers: pers.map(function (p) { var has = (r.periods || []).indexOf(p.id) >= 0; return { name: p.name, span: trSpan(p), on: has, cls: 'trchip' + (has ? ' on' : ''), toggle: function () { self.trToggleRoutePeriod(r.id, p.id); } }; }),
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
