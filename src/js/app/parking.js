class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- parking layer ----
  pkTab() { return this.state.mode === 'edit' && this.state.editTab === 'parking'; }
  pkData() { return this.state.data.parking || emptyParking(); }
  pkSet(fn) {
    this.setData(function (d) {
      var p = d.parking || emptyParking(), np = fn(p);
      if (!np || np === p) return null;
      return Object.assign({}, d, { parking: np });
    });
  }
  setPkOn(on) {
    this.setState({ pkOn: !!on });
    try { window.localStorage.setItem(PK_KEY, on ? '1' : '0'); } catch (e) {}
  }
  pkStart(tool) { this.setState({ trTool: tool, trDraft: [], trSel: null }); }
  pkFinish() {
    var s = this.state, pts = s.trDraft || [], tool = s.trTool, isRoute = tool === 'proute';
    if (!PK_TOOLS[tool] || pts.length < (isRoute ? 2 : 3)) { this.setState({ trTool: null, trDraft: null }); return; }
    var pk = this.pkData(), g0 = pk.groups[0] ? pk.groups[0].id : '', id;
    if (isRoute) {
      id = uid('pr');
      this.pkSet(function (p) { return Object.assign({}, p, { routes: p.routes.concat([{ id: id, group: g0, name: '', pts: pts }]) }); });
      this.setState({ trTool: null, trDraft: null, trSel: 'q:' + id });
    } else {
      id = uid('pz');
      var kind = tool === 'nzone' ? 'none' : 'park';
      this.pkSet(function (p) { return Object.assign({}, p, { zones: p.zones.concat([{ id: id, kind: kind, group: kind === 'park' ? g0 : '', name: '', note: '', pts: pts }]) }); });
      this.setState({ trTool: null, trDraft: null, trSel: 'z:' + id });
    }
  }
  pkClickAt(c) {
    var s = this.state;
    if (PK_TOOLS[s.trTool]) { if (c.gp) this.setState({ trDraft: (s.trDraft || []).concat([c.gp]) }); return; }
    this.setState({ trSel: c.pk || null });
  }
  pkAddGroup() {
    var pk = this.pkData(), n = pk.groups.length, id = uid('pg');
    var used = {}; pk.groups.forEach(function (g) { used[g.color] = true; });
    var col = PK_COLORS.filter(function (c) { return !used[c]; })[0] || PK_COLORS[n % PK_COLORS.length];
    this.pkSet(function (p) { return Object.assign({}, p, { groups: p.groups.concat([{ id: id, name: ['Staff', 'Visitors', 'Contractors', 'Accessible'][n] || 'Group ' + (n + 1), color: col }]) }); });
  }
  pkPatchGroup(id, patch) { this.pkSet(function (p) { return Object.assign({}, p, { groups: p.groups.map(function (g) { return g.id === id ? Object.assign({}, g, patch) : g; }) }); }); }
  pkDelGroup(id) {
    this.pkSet(function (p) {
      var un = function (x) { return x.group === id ? Object.assign({}, x, { group: '' }) : x; };
      return Object.assign({}, p, { groups: p.groups.filter(function (g) { return g.id !== id; }), zones: p.zones.map(un), routes: p.routes.map(un) });
    });
    if (this.state.pkFor === id) this.setState({ pkFor: '' });
  }
  pkPatchZone(id, patch) { this.pkSet(function (p) { return Object.assign({}, p, { zones: p.zones.map(function (z) { return z.id === id ? Object.assign({}, z, patch) : z; }) }); }); }
  pkDelZone(id) { this.pkSet(function (p) { return Object.assign({}, p, { zones: p.zones.filter(function (z) { return z.id !== id; }) }); }); if (this.state.trSel === 'z:' + id) this.setState({ trSel: null }); }
  pkPatchRoute(id, patch) { this.pkSet(function (p) { return Object.assign({}, p, { routes: p.routes.map(function (r) { return r.id === id ? Object.assign({}, r, patch) : r; }) }); }); }
  pkDelRoute(id) { this.pkSet(function (p) { return Object.assign({}, p, { routes: p.routes.filter(function (r) { return r.id !== id; }) }); }); if (this.state.trSel === 'q:' + id) this.setState({ trSel: null }); }
  // everything the template needs to draw the parking layer, its card and its edit tab
  pkRender(d, s, v, billTf, lblScale, isEdit) {
    var self = this, pk = d.parking || emptyParking(), tab = isEdit && s.editTab === 'parking';
    var show = !!s.pkOn || tab, hide = s.pkHide || {}, gById = {};
    pk.groups.forEach(function (g) { gById[g.id] = g; });
    var focus = s.pkFor && gById[s.pkFor] ? s.pkFor : '';
    var z = Math.max(v.zoom, 0.15), lw = clamp(4.5 / z, 3.5, 16), lab = 'translateZ(4px) ' + billTf + ' scale(' + (lblScale * clamp(0.8 / z, 0.9, 2.2)).toFixed(3) + ')'; // zone names stay readable when zoomed out
    var hs = r1(clamp(15 / z, 9, 44)), selKey = tab ? (s.trSel || '') : '';
    var zones = [], lines = [], tags = [], hnd = [];
    var gName = function (id) { return gById[id] ? gById[id].name : 'No group'; };
    var zName = function (zn) { return zn.name || (zn.kind === 'none' ? 'No parking' : (gById[zn.group] ? gById[zn.group].name + ' parking' : 'Parking')); };
    var rName = function (rt) { return rt.name || (gById[rt.group] ? gById[rt.group].name + ' route' : 'Parking route'); };
    if (show) {
      pk.zones.forEach(function (zn) {
        var none = zn.kind === 'none', g = gById[zn.group], key = none ? 'none' : (g ? zn.group : '_'), on = selKey === 'z:' + zn.id;
        if (!tab && hide[key]) return;
        var col = none ? '#D92D20' : (g ? g.color : '#667085'), dim = !tab && !!focus && !none && zn.group !== focus;
        zones.push({ id: zn.id, key: 'z:' + zn.id, d: trPathD(zn.pts) + ' Z', none: none, col: col, pid: 'pkh-' + zn.id,
          fillSt: 'fill: ' + (none ? 'url(#pkh-' + zn.id + ')' : col) + '; fill-opacity: ' + (none ? 1 : 0.26), op: dim ? 0.25 : 1,
          sw: r1(lw * (on ? 0.75 : 0.42)), dash: none ? r1(lw * 1.3) + ' ' + r1(lw * 0.8) : 'none' });
        var c = pkCentroid(zn.pts);
        tags.push({ x: r1(c[0]), y: r1(c[1]), tf: lab, cls: 'pktag' + (none ? ' none' : ''), bg: col, icon: none ? '✕' : 'P', text: zName(zn), sub: zn.note, hasSub: !!zn.note, op: dim ? 0.35 : 1 });
        if (on) zn.pts.forEach(function (q, i) { hnd.push({ key: 'z:' + zn.id + ':' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh' }); });
      });
      pk.routes.forEach(function (rt) {
        var g = gById[rt.group], key = g ? rt.group : '_', on = selKey === 'q:' + rt.id;
        if (!tab && (hide[key] || (focus && rt.group !== focus))) return;
        var col = g ? g.color : '#667085', w = lw * (on ? 1.3 : 1);
        lines.push({ id: rt.id, key: 'q:' + rt.id, d: trPathD(rt.pts), color: col, w: r1(w), caseW: r1(w + lw * 0.7), dash: r1(lw * 1.7) + ' ' + r1(lw * 0.9), arr: trArrowD(rt.pts, lw * 15, lw * 1.2), hitW: r1(Math.max(w + 10, 18)) });
        tags.push({ x: rt.pts[0][0], y: rt.pts[0][1], tf: lab, cls: 'pktag rt', bg: col, icon: '→', text: rName(rt), sub: '', hasSub: false, op: 1 });
        if (on) rt.pts.forEach(function (q, i) { hnd.push({ key: 'q:' + rt.id + ':' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh' }); });
      });
      if (tab && PK_TOOLS[s.trTool] && s.trDraft) {
        var dp = s.trDraft, closed = s.trTool !== 'proute' && dp.length >= 3 ? dp.concat([dp[0]]) : dp;
        if (closed.length >= 2) lines.push({ id: 'draft', key: '', d: trPathD(closed), color: s.trTool === 'nzone' ? '#D92D20' : '#1B2E4B', w: r1(lw * 0.8), caseW: r1(lw * 1.4), dash: r1(lw * 1.6) + ' ' + r1(lw * 1.1), arr: '', hitW: 0 });
        dp.forEach(function (q, i) { hnd.push({ key: 'd:' + i, x: r1(q[0] - hs / 2), y: r1(q[1] - hs / 2), s: hs, cls: 'trh dr' }); });
      }
    }
    var cnt = function (k) { return pk.zones.filter(function (zn) { return zn.kind === 'none' ? k === 'none' : (gById[zn.group] ? zn.group : '_') === k; }).length; };
    var zTxt = function (n) { return n === 1 ? '1 zone' : n + ' zones'; };
    var row = function (key, name, sw, swCls) {
      var on = !hide[key];
      return { name: name, sw: sw, swCls: swCls, count: zTxt(cnt(key)), on: on, cls: 'pillsw' + (on ? ' on' : ''),
        toggle: function () { var h = Object.assign({}, self.state.pkHide || {}); if (h[key]) delete h[key]; else h[key] = true; self.setState({ pkHide: h }); } };
    };
    var rows = pk.groups.map(function (g) { return row(g.id, g.name, g.color, 'trsw'); });
    if (cnt('_')) rows.push(row('_', 'No group', '#667085', 'trsw'));
    var gOpts = [{ id: '', label: 'No group' }].concat(pk.groups.map(function (g) { return { id: g.id, label: g.name }; }));
    var where = focus ? pk.zones.filter(function (zn) { return zn.kind === 'park' && zn.group === focus; }).map(function (zn) { return { text: zName(zn), note: zn.note, hasNote: !!zn.note }; }) : [];
    var nRoutesF = focus ? pk.routes.filter(function (rt) { return rt.group === focus; }).length : 0;
    var tool = PK_TOOLS[s.trTool] ? s.trTool : '', nd = (s.trDraft || []).length, need = tool === 'proute' ? 2 : 3;
    return {
      tab: tab, tabCls: 'tab' + (tab ? ' on' : ''),
      tabPick: function () { self.setState({ editTab: 'parking', sel: null, extra: [], trTool: null, trDraft: null, trSel: null }); },
      show: show, zones: zones, lines: lines, tags: tags, hnd: hnd,
      on: !!s.pkOn, swCls: 'pillsw' + (s.pkOn ? ' on' : ''), toggle: function () { self.setPkOn(!self.state.pkOn); },
      cardOn: !!s.pkOn && !tab, empty: pk.groups.length + pk.zones.length + pk.routes.length === 0,
      forId: focus, forOpts: [{ id: '', label: 'Everyone' }].concat(pk.groups.map(function (g) { return { id: g.id, label: g.name }; })),
      setFor: function (e) { self.setState({ pkFor: e.target.value }); },
      focusOn: !!focus, focusName: focus ? gById[focus].name : '', where: where, noWhere: !!focus && where.length === 0,
      routeNote: !focus ? '' : nRoutesF ? 'Follow the dashed ' + gById[focus].name + ' route on the map to get there.' : '',
      hasRouteNote: !!focus && nRoutesF > 0,
      rows: rows, hasRows: rows.length > 0, noneRow: row('none', 'No-parking zones', '', 'pkswn'),
      // edit tab
      toolNone: !tool, toolOn: !!tool,
      toolTip: tool === 'proute' ? 'Click on the map to add points along the way people drive to their parking, in order. Press Enter or Finish when done, Backspace to undo a point, Esc to cancel.'
        : 'Click on the map to add the corners of the ' + (tool === 'nzone' ? 'no-parking' : 'parking') + ' zone, going around it. Press Enter or Finish when done, Backspace to undo a point, Esc to cancel.',
      draftText: nd === 1 ? '1 point so far' : nd + ' points so far', canFinish: nd >= need, cantFinish: nd < need,
      newPark: function () { self.pkStart('pzone'); }, newNone: function () { self.pkStart('nzone'); }, newRoute: function () { self.pkStart('proute'); },
      finish: function () { self.pkFinish(); }, undo: function () { self.trUndoPt(); }, cancel: function () { self.trCancel(); },
      addGroup: function () { self.pkAddGroup(); }, noGroups: pk.groups.length === 0,
      groupsEd: pk.groups.map(function (g) {
        var nz = pk.zones.filter(function (zn) { return zn.group === g.id; }).length, nr = pk.routes.filter(function (rt) { return rt.group === g.id; }).length;
        return { id: g.id, name: g.name, sw: g.color, used: zTxt(nz) + ' · ' + (nr === 1 ? '1 route' : nr + ' routes'),
          rename: function (e) { self.pkPatchGroup(g.id, { name: String(e.target.value || '').slice(0, 60) || 'Group' }); },
          del: function () { self.pkDelGroup(g.id); },
          swatches: PK_COLORS.map(function (c) { return { c: c, cls: 'trcsw' + (c === g.color ? ' on' : ''), on: c === g.color, label: 'Group colour ' + c, pick: function () { self.pkPatchGroup(g.id, { color: c }); } }; }) };
      }),
      zonesEd: pk.zones.map(function (zn) {
        var on = selKey === 'z:' + zn.id, park = zn.kind === 'park';
        return { id: zn.id, title: zn.name || (park ? 'Parking zone' : 'No-parking zone'), sub: [park ? (gById[zn.group] ? gById[zn.group].name : '') : 'No parking', zn.note].filter(Boolean).join(' · '), park: park, none: !park, name: zn.name, cls: 'tritem' + (on ? ' on' : ''), on: on, pickLabel: on ? 'Done' : 'Edit',
          sw: park ? (gById[zn.group] ? gById[zn.group].color : '#667085') : '#D92D20', group: zn.group, gOpts: gOpts, note: zn.note, nPts: zn.pts.length + ' corners',
          placeholder: park ? (gById[zn.group] ? gById[zn.group].name + ' parking' : 'e.g. North lot') : 'e.g. Fire lane',
          pick: function () { self.setState({ trSel: on ? null : 'z:' + zn.id, trTool: null, trDraft: null }); },
          rename: function (e) { self.pkPatchZone(zn.id, { name: String(e.target.value || '').slice(0, 80) }); },
          setGroup: function (e) { self.pkPatchZone(zn.id, { group: e.target.value }); },
          setNote: function (e) { self.pkPatchZone(zn.id, { note: String(e.target.value || '').slice(0, 120) }); },
          del: function () { self.pkDelZone(zn.id); } };
      }),
      noZonesEd: pk.zones.length === 0,
      routesEd: pk.routes.map(function (rt) {
        var on = selKey === 'q:' + rt.id;
        return { id: rt.id, forName: gById[rt.group] ? gById[rt.group].name : '', name: rt.name, cls: 'tritem' + (on ? ' on' : ''), on: on, pickLabel: on ? 'Done' : 'Edit', sw: gById[rt.group] ? gById[rt.group].color : '#667085',
          group: rt.group, gOpts: gOpts, nPts: rt.pts.length + ' points', placeholder: rName(rt),
          pick: function () { self.setState({ trSel: on ? null : 'q:' + rt.id, trTool: null, trDraft: null }); },
          rename: function (e) { self.pkPatchRoute(rt.id, { name: String(e.target.value || '').slice(0, 80) }); },
          setGroup: function (e) { self.pkPatchRoute(rt.id, { group: e.target.value }); },
          del: function () { self.pkDelRoute(rt.id); } };
      }),
      noRoutesEd: pk.routes.length === 0
    };
  }
}
