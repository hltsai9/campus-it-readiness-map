class Component extends DCLogic { // one part of the app class, see src/README.md
  // The panel shows lengths in metres; the map data stays in map units (U_PER_M per metre).
  renderVals() {
    var v = this.renderValsU();
    var cv = function (o, keys) { if (!o) return o; var n = Object.assign({}, o); keys.forEach(function (k) { if (k in n) n[k] = toM(n[k]); }); return n; };
    var wr = function (o, keys) { if (!o) return o; var n = Object.assign({}, o); keys.forEach(function (k) { if (k in n) n[k] = mIn(n[k]); }); return n; };
    v.edB = cv(v.edB, ['w', 'd']); v.ed = wr(v.ed, ['w', 'd']);
    v.edR = cv(v.edR, ['w', 'd', 'inner', 'innerMax', 'rad', 'cw', 'medW', 'walkW', 'walkMax', 'stallW', 'stallD', 'stallDMax', 'lineW', 'panD', 'panDMax', 'panGap']); v.edRoad = wr(v.edRoad, ['diam', 'inner', 'w', 'rad', 'cwid', 'd', 'medW', 'walkW', 'stallW', 'stallD', 'lineW', 'panD', 'panGap']);
    v.edMv = wr(cv(v.edMv, ['len']), ['setLen']);
    v.edK = cv(v.edK, ['w', 'off', 'minOff', 'maxOff']); v.edBridge = wr(v.edBridge, ['w', 'off']);
    v.selPos = cv(v.selPos, ['x', 'y']); v.setPosX = mIn(v.setPosX); v.setPosY = mIn(v.setPosY);
    // Scale bar: on-screen pixels per metre at the middle of the view is about zoom × U_PER_M.
    var ppm = (Number(this.state.view && this.state.view.zoom) || 0.6) * U_PER_M, nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000], L = nice[0];
    for (var i = 0; i < nice.length; i++) if (nice[i] * ppm <= 140) L = nice[i];
    v.sbPx = Math.max(10, Math.round(L * ppm)); v.sbLabel = mLen(L);
    v.mapWm = toM(v.mapW); v.mapDm = toM(v.mapD); v.setMapWm = mIn(v.setMapW); v.setMapDm = mIn(v.setMapD);
    // The map size is used when the box is left or Enter is pressed, not on every digit: "500" starts with a 5.
    var self = this, sd = this.state.szDraft || {};
    v.sz = { w: sd.w !== undefined ? sd.w : v.mapWm, d: sd.d !== undefined ? sd.d : v.mapDm,
      typeW: function (e) { self.setState({ szDraft: Object.assign({}, self.state.szDraft, { w: e.target.value }) }); },
      typeD: function (e) { self.setState({ szDraft: Object.assign({}, self.state.szDraft, { d: e.target.value }) }); },
      key: function (e) { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
      apply: function () {
        var t = self.state.szDraft; if (!t) return;
        var lo = 111, hi = Math.round(MAP_MAX / U_PER_M), use = function (x, cur) { var n = parseFloat(x); return x === undefined || !isFinite(n) || n === cur ? null : clamp(n, lo, hi); };
        var w = use(t.w, v.mapWm), d = use(t.d, v.mapDm);
        if (w !== null) self.setMap('mapW', fromM(w));
        if (d !== null) self.setMap('mapD', fromM(d));
        self.setState({ szDraft: null });
      } };
    return v;
  }
  renderValsU() {
    var self = this, s = this.state, d = s.data, v = s.view;
    var mode = s.mode, isPresent = mode === 'present', isTrack = mode === 'track', isEdit = mode === 'edit';
    var PANEL_MIN = 320;
    var panelMax = function () { var vw = (typeof window !== 'undefined' && window.innerWidth) || 1400; return Math.max(PANEL_MIN, vw - 360); };
    var pKind = isEdit ? (s.editTab === 'sop' ? 'sop' : 'edit') : 'track';
    var pW = Number((s.panelW || {})[pKind]) || 0;
    if (pW) pW = Math.round(clamp(pW, PANEL_MIN, panelMax()));
    var templates = d.templates || [];
    var tplById = {}; templates.forEach(function (t) { tplById[t.id] = t; });
    var mapW = clamp(Number(d.mapW) || 1400, 400, MAP_MAX), mapD = clamp(Number(d.mapD) || 900, 400, MAP_MAX);
    var lsProp = Number(this.props.labelScale ?? 1);
    var showNames = this.props.showNames ?? true;
    var animOn = (this.props.animation ?? true) !== false;
    var leftOn = (this.props.leftCards ?? true) !== false;
    var FONT_CLS = { 'Claude-like': 'font-claude', 'Source Sans + Serif': 'font-source', 'IBM Plex Sans': 'font-plex', 'Inter': 'font-inter', 'System UI': 'font-system' };
    var fontCls = FONT_CLS[this.props.typeface ?? 'Claude-like'] || 'font-claude';
    var today = todayStr();
    var sel = s.sel;

    var rr = v.rot * Math.PI / 180;
    var shade = function (nx, ny, tone) {
      tone = tone || [216, 12, 0];
      var rx = nx * Math.cos(rr) - ny * Math.sin(rr), ry = nx * Math.sin(rr) + ny * Math.cos(rr);
      var L = clamp(80 + (rx * -0.55 + ry * 0.83) * 11 + tone[2], 18, 96);
      return 'hsl(' + tone[0] + ', ' + tone[1] + '%, ' + L.toFixed(1) + '%)';
    };

    var infos = d.buildings.map(function (b) { return self.info(b, today); });
    var phases = d.phases || [];
    var phInfos = phases.map(function (ph) { return self.phaseInfo(ph, infos, today); });
    var phById = {}; phInfos.forEach(function (p) { phById[p.ph.id] = p; });
    infos.forEach(function (it) { it.bi = self.budgetInfo(it.b, today, phById[it.b.phaseId] || null); it.bs = budgetStatus(it.bi); it.ov = ovStatus(it); });
    var lens = isPresent ? s.presView : (s.mapView === 'budget' ? 'budget' : 'sop');
    var isOv = lens === 'overview', isBud = lens === 'budget';
    var tracked = infos.filter(function (it) { return !it.b.nonIT; });
    var nextTranche = function (bi) { var x = null; bi.tranches.forEach(function (t) { if (!x && !t.t.received) x = t; }); return x; };
    var selL = this.selList();
    var selBs = isTrack ? selL.filter(function (o) { return o.t === 'b'; }) : [];
    var focusId = selBs.length === 1 ? selBs[0].id : null;
    var comparing = selBs.length >= 2;
    var mapName = '';
    var mapTabs = d.maps.map(function (m) {
      var on = m.id === d.activeMapId;
      if (on) mapName = m.name;
      var bs = on ? d.buildings : m.buildings, tot = 0;
      bs = bs.filter(function (b) { return !b.nonIT; });
      bs.forEach(function (b) { tot += self.info(b, today).pct; });
      return { name: m.name || 'Untitled map', on: on, cls: 'ddopt' + (on ? ' on' : ''), pct: bs.length ? Math.round(tot / bs.length) : 0, pick: function () { self.setState({ dd: null }); self.switchMap(m.id); } };
    });
    var inSel = function (t, id) { return self.isInSel(selL, t, id); };
    var billTf = 'rotateZ(' + r1(-v.rot) + 'deg) rotateX(' + r1(-v.tilt) + 'deg)';
    var lblScale = clamp(lsProp, 0.6, 1.6) / Math.max(v.zoom, 0.15);

    var blds = [], labels = [];
    infos.forEach(function (it) {
      var b = it.b, st = STAT[it.status];
      var w = clamp(Number(b.w) || 100, 20, 1200), dd = clamp(Number(b.d) || 80, 20, 1200);
      var fl = clamp(Math.round(Number(b.floors) || 1), 1, 40), h = fl * FLOOR_H;
      var isSel = !isPresent && inSel('b', b.id);
      var dim = focusId ? b.id !== focusId : comparing ? !inSel('b', b.id) : !!(s.filter && s.filter !== (isOv ? it.ov : isBud ? it.bs : it.status));
      var lc = isOv ? OVSTAT[it.ov] : isBud ? BSTAT[it.bs] : st;
      var bsc = BSTAT[it.bs];
      var tk = TYPE_KEY[b.type] || 'sup', tone = TYPE_TONE[tk];
      var bst = b.bstate || 'built', uc = bst === 'construction', fabOp = bst === 'operation' && b.type === 'Fab', offOp = bst === 'operation' && b.type === 'Office';
      var hb = hashN(b.id);
      var occ = function (faceW, salt) {
        if (!offOp) return [];
        var out = [], nf = Math.min(fl, 10), per = Math.max(1, Math.min(3, Math.round(faceW / 70)));
        for (var k = 0; k < nf; k++) for (var q = 0; q < per; q++) {
          var hh = hashN(b.id + ':' + salt + ':' + k + ':' + q);
          out.push({ left: r1(6 + (hh % 70) / 100 * (faceW - 30)), bottom: k * FLOOR_H + 2, cls: 'oppl w' + (hh % 3 + 1), delay: -((hh >> 3) % 70) / 10, color: ['#2B3445', '#3B4A63', '#4A3B2E', '#24405F'][hh % 4] });
        }
        return out;
      };
      var cH = h + 46;
      blds.push({ id: b.id, left: r1(b.x - w / 2), top: r1(b.y - dd / 2), w: w, d: dd, h: h, tk: tk, fl: fl, bst: bst,
        logos: (b.logos || []).map(function (lg) { return logoCss(lg, w, dd, h); }).filter(Boolean), rawLogos: b.logos || [],
        cN: shade(0, -1, tone), cS: shade(0, 1, tone), cW: shade(-1, 0, tone), cE: shade(1, 0, tone),
        rtop: 'rtop ty-' + tk, roof: b.nonIT ? '#D5D9DF' : lc.roof, edge: b.nonIT ? '#B7BEC8' : lc.edge, op: dim ? ((focusId || comparing) ? 0.4 : 0.18) : 1, roofCls: isSel ? 'roof sel' : 'roof',
        uc: uc, fabOp: fabOp, offOp: offOp,
        fcls: 'face ty-' + tk + (uc ? ' uc' : ''), fvcls: 'face v ty-' + tk + (uc ? ' uc' : ''),
        occN: occ(w, 'n'), occS: occ(w, 's'),
        fabCls: 'fabops ' + (w >= dd ? 'h' : 'v'),
        craneL: r1(w + 14), craneT: -14, crH: cH, crCj: 30, crJl: Math.round(clamp(Math.hypot(w, dd) * 0.75, 80, 320)), crSpan: 30 + Math.round(clamp(Math.hypot(w, dd) * 0.75, 80, 320)), crCable: Math.round(Math.max(20, cH - h - 18)), billTf: billTf,
        tie1L: r1(Math.hypot(30, 24)), tie1A: r1(Math.atan2(24, 30) * 180 / Math.PI),
        tie2L: r1(Math.hypot(Math.round(clamp(Math.hypot(w, dd) * 0.75, 80, 320)), 24)), tie2A: r1(180 - Math.atan2(24, Math.round(clamp(Math.hypot(w, dd) * 0.75, 80, 320))) * 180 / Math.PI),
        workers: uc ? [{ left: r1(w * 0.22), top: dd + 14, cls: 'wk bob' }, { left: r1(w * 0.62), top: dd + 18, cls: 'wk bob2' }, { left: -16, top: r1(dd * 0.5), cls: 'wk bob' }] : [],
        walkW: r1(w * 0.8), walkT: dd + 24, walkDur: r1(Math.max(w / 14, 4)),
        split: it.split && !isBud && !isOv && !b.nonIT, hv: w >= dd,
        showRoofName: s.labelMode === 'names', hz: h + 1.5, rname: b.name || b.code || '',
        nrot: (dd > w * 1.25) ? -90 : 0,
        nfs: (function () {
          var txt = String(b.name || b.code || ''), along = dd > w * 1.25 ? dd : w, across = dd > w * 1.25 ? w : dd;
          var words = txt.split(/\s+/), longest = Math.max.apply(null, words.map(function (x) { return x.length; }).concat([3]));
          var fs = Math.min(across * 0.3, along * 0.88 / (longest * 0.6), 40);
          for (var k = 0; k < 30 && fs > 7; k++) {
            var lines = Math.ceil(txt.length * 0.58 * fs / (along * 0.88));
            if (lines * fs * 1.1 <= across * 0.86) break;
            fs *= 0.92;
          }
          return r1(clamp(fs, 7, 40));
        })(), nmax: r1((dd > w * 1.25 ? dd : w) * 0.88),
        roofA: it.split ? STAT[it.parts[0].status].roof : st.roof, roofB: it.split ? STAT[it.parts[1].status].roof : st.roof,
        aw: b.splitDir === 'ns' ? 50 : 100, ah: b.splitDir === 'ns' ? 100 : 50, ax: 0, ay: b.splitDir === 'ns' ? 0 : 50, bx: b.splitDir === 'ns' ? 50 : 0, by: 0, aCls: 'rhalf' + (b.splitDir === 'ns' ? '' : ' bh'), bCls: 'rhalf' + (b.splitDir === 'ns' ? ' bv' : '') });
      if (!dim && !b.nonIT && s.labelMode !== 'names') {
        var nt = nextTranche(it.bi);
        var oc = OVSTAT[it.ov], opi = it.bi.phase;
        var lateTr = opi && opi.overdue.length ? opi.overdue[0] : null;
        var lateM = it.lateMs > 0 ? it.nextMs : null;
        var ovMs = lateM ? 'Late: ' + (lateM.m.name || 'Milestone') + (lateM.m.date ? ' · ' + shortDay(lateM.m.date) : '')
          : lateTr ? 'Late tranche: ' + lateTr.label + ' ' + money(lateTr.t.amount)
          : (it.nextMs && it.status !== 'ready') ? 'Next: ' + (it.nextMs.m.name || 'Milestone') + (it.nextMs.m.date ? ' · ' + shortDay(it.nextMs.m.date) : '') : '';
        labels.push(isOv ? {
          id: b.id, cx: b.x, cy: b.y,
          tf: 'translateZ(' + (h + 4) + 'px) ' + billTf + ' scale(' + lblScale.toFixed(3) + ')',
          cls: isSel ? 'lbl sel' : 'lbl', code: b.code || '—', name: b.name, showName: !!showNames && !!b.name,
          text: oc.text, soft: oc.soft, roof: oc.roof, pct: it.pct, pctText: '', statusLabel: oc.label,
          isBudCard: false, wRec: 0, wCom: 0, wPaid: 0, dots: [], barLabel: '', dotsLabel: '', paidText: '',
          isOvCard: true, ovDone: it.pct, ovUsed: opi ? Math.min(100, opi.usedPct) : 0, ovUsedText: opi ? opi.usedPct + '%' : '—',
          ovLabel: 'Done ' + it.pct + '% of construction steps' + (opi ? ', ' + opi.ph.name + ' has used ' + opi.usedPct + '% of its budget on POs' : ', not in a budget phase'),
          hasParts: false, partsText: '',
          hasMs: !!ovMs, msCls: 'lbl-ms' + (lateM || lateTr ? ' late' : ''), msText: ovMs
        } : isBud ? {
          isOvCard: false, ovDone: 0, ovUsed: 0, ovUsedText: '', ovLabel: '',
          id: b.id, cx: b.x, cy: b.y,
          tf: 'translateZ(' + (h + 4) + 'px) ' + billTf + ' scale(' + lblScale.toFixed(3) + ')',
          cls: isSel ? 'lbl sel' : 'lbl', code: b.code || '—', name: b.name, showName: !!showNames && !!b.name,
          text: bsc.text, soft: '#FFFFFF', roof: bsc.roof, pct: 0,
          statusLabel: bsc.label, pctText: it.bi.planned ? money(it.bi.planned) : '',
          isBudCard: it.bi.any,
          wRec: it.bi.planned ? Math.min(100, Math.round(it.bi.received / Math.max(it.bi.planned, it.bi.committed) * 100)) : 0,
          wCom: Math.min(100, Math.round(it.bi.committed / Math.max(it.bi.planned, it.bi.committed, 1) * 100)),
          wPaid: Math.min(100, Math.round(it.bi.paid / Math.max(it.bi.planned, it.bi.committed, 1) * 100)),
          barLabel: 'Received ' + money(it.bi.received) + ', on purchase orders ' + money(it.bi.committed) + ', paid ' + money(it.bi.paid) + ' of ' + money(it.bi.planned),
          dots: it.bi.tranches.map(function (x) { return { cls: x.t.received ? 'rec' : x.late ? 'late' : '' }; }),
          dotsLabel: it.bi.recN + ' of ' + it.bi.n + ' tranches received' + (it.bi.overdue.length ? ', ' + it.bi.overdue.length + ' late' : ''),
          paidText: money(it.bi.paid) + ' paid',
          hasParts: false, partsText: '',
          hasMs: !!nt, msCls: 'lbl-ms' + (nt && nt.late ? ' late' : ''),
          msText: nt ? (nt.late ? 'Late tranche: ' : 'Next tranche: ') + money(nt.t.amount) + (nt.gate ? (nt.reached ? ' · gate reached' : ' · at ' + shortStep(nt.gateName)) : nt.due ? ' · ' + shortDay(nt.due) : '') : ''
        } : {
          id: b.id, cx: b.x, cy: b.y,
          tf: 'translateZ(' + (h + 4) + 'px) ' + billTf + ' scale(' + lblScale.toFixed(3) + ')',
          cls: isSel ? 'lbl sel' : 'lbl', code: b.code || '—', name: b.name, showName: !!showNames && !!b.name,
          text: st.text, soft: st.soft, roof: st.roof, pct: it.pct, pctText: it.pct + '%', isBudCard: false, wRec: 0, wCom: 0, wPaid: 0, dots: [], barLabel: '', dotsLabel: '', paidText: '',
          isOvCard: false, ovDone: 0, ovUsed: 0, ovUsedText: '', ovLabel: '',
          statusLabel: (it.status === 'progress' && it.curStage) ? it.curStage : (it.status === 'blocked' && it.curStage) ? 'Blocked · ' + it.curStage : st.label,
          hasParts: isBud ? it.bi.any : (it.split && it.status !== 'ready'),
          partsText: it.split ? it.parts.map(function (x) { return x.p.name + ' ' + x.pct + '%'; }).join(' · ') : '',
          hasMs: isBud ? !!nextTranche(it.bi) : (!!it.nextMs && it.status !== 'ready'),
          msCls: 'lbl-ms' + (it.nextMs && it.nextMs.late ? ' late' : ''),
          msText: it.nextMs ? (it.nextMs.late ? 'Late: ' : 'Next: ') + (it.nextMs.m.name || 'Milestone') + (it.nextMs.m.date ? ' · ' + shortDay(it.nextMs.m.date) : '') : '',
          isReady: it.status === 'ready', isProgress: it.status === 'progress', isBlocked: it.status === 'blocked', isNone: it.status === 'none'
        });
      }
    });

    var bIndex = {}, bDim = {};
    d.buildings.forEach(function (b) { bIndex[b.id] = b; });
    blds.forEach(function (bb) { bDim[bb.id] = bb.op; });
    var bridges = [];
    var kInfo = {};
    (d.skybridges || []).forEach(function (k) {
      var A = bIndex[k.a], B = bIndex[k.b];
      if (!A || !B) return;
      var sb = skyBridge(k, A, B);
      if (!sb) return;
      kInfo[k.id] = sb.gm;
      var ang = sb.gm.deg * Math.PI / 180;
      var glass = [205, 22, -6];
      var sd = function (nx, ny) { return shade(nx * Math.cos(ang) - ny * Math.sin(ang), nx * Math.sin(ang) + ny * Math.cos(ang), glass); };
      var isSelK = isEdit && inSel('k', k.id);
      bridges.push({
        id: k.id, x: sb.x, y: sb.y, z: sb.z, ang: sb.ang, len: sb.len, w: sb.w, t: sb.t,
        y0: -sb.w / 2, y1: sb.w / 2, op: Math.min(bDim[k.a] ?? 1, bDim[k.b] ?? 1),
        c1: sd(0, -1), c2: sd(0, 1), cTop: shade(0, 0, [210, 10, 4]), cBot: shade(0, 0, [210, 10, -20]),
        topCls: 'kf top' + (isSelK ? ' sel' : '')
      });
    });

    var T = this.trRender(d, s, v, billTf, lblScale, isEdit);
    var PK = this.pkRender(d, s, v, billTf, lblScale, isEdit);
    var GA = this.gaRender(d, s, v, isEdit, this.flatOn() || this.lookNow() === 'real');
    var roads = d.roads.map(function (r) {
      var shape = r.shape || 'road', isRound = shape === 'round', isLot = shape === 'lot', isPond = shape === 'pond', isWalk = shape === 'walk', isFence = shape === 'fence', isCurve = shape === 'curve', isMedian = shape === 'median', isSolar = shape === 'solar', isYard = shape === 'yard';
      var w = clamp(Number(r.w) || 30, isFence || isMedian ? 2 : 10, 4000), dd = clamp(Number(r.d) || 30, isFence || isMedian ? 2 : 10, 4000);
      var cv = isCurve ? curveGeo(r) : null;
      if (isRound) dd = w;
      if (isCurve) { w = cv.box; dd = cv.box; }
      var sol = isSolar ? solarRows({ w: w, d: dd, panD: r.panD, panGap: r.panGap }) : null;
      var ln = shape === 'road' || isCurve ? roadLanes(r) : null;
      return {
        ln: ln, lnSig: ln ? [ln.nA, ln.nB, r1(ln.med), ln.walk ? ln.ww + '/' + ln.wo : 0].join(',') : '',
        id: r.id, left: r1(r.x - w / 2), top: r1(r.y - dd / 2), w: w, d: dd, ang: isRound ? 0 : r1(Number(r.ang) || 0),
        z: isRound ? 0.9 : isLot ? 0.5 : isPond ? 0.7 : isWalk ? 0.65 : isFence ? 0.66 : isMedian ? 1.4 : isSolar ? 0.52 : isYard ? 0.45 : 0.6,
        cls: 'road' + (shape === 'road' ? ' plain' : isRound ? ' round' : isLot ? ' lot' + (dd > w ? ' tall' : '') : isPond ? ' pond' : isWalk ? ' walk' + (dd > w ? ' tall' : '') : isFence ? ' fence' : isCurve ? ' curve' : isMedian ? ' median' : isSolar ? ' solar' + (dd > w ? ' tall' : '') : isYard ? ' yard' + (r.gravel ? ' gravel' : '') : ''),
        isSolar: isSolar, sol: sol, solSt: sol ? solarSt(sol) : '', solShSt: sol ? solarSt(sol, true) : '', isYard: isYard, gravel: !!r.gravel, mWalk: isMedian && !!r.walk && Math.min(w, dd) >= 4, mWalkCls: 'lnwk ' + (w >= dd ? 'h' : 'v'), mWalkW: isMedian ? walkWidth(Math.min(w, dd), r.walkW) : 0, mWalkO: isMedian ? walkOff(Math.min(w, dd), walkWidth(Math.min(w, dd), r.walkW), r.walkPos) : 0,
        mWalkSt: isMedian ? medWalkSt(w, dd, r) : '',
        lotSt: isLot ? lotRowSt(r, w, dd) : '', lotStB: isLot ? lotRowSt(r, w, dd, true) : '', stSig: isLot ? [r.stallW || 0, r.stallD || 0, r.lineW || 0, r.stallAng || 0, r.rows || 2, r.rowSide || ''].join(',') : '', stall: isLot ? lotStalls(r) : null,
        items: isYard ? yardItems({ id: r.id, w: w, d: dd }) : null,
        yItems: isYard ? yardItems({ id: r.id, w: w, d: dd }).map(function (it) { return { st: 'left:' + r1(w / 2 + it.x - it.w / 2) + 'px;top:' + r1(dd / 2 + it.y - it.d / 2) + 'px;width:' + it.w + 'px;height:' + it.d + 'px;background:' + it.c }; }) : [],
        isCurve: isCurve, isMedian: isMedian, rad: cv ? cv.rad : 0, cw: cv ? cv.cw : 0, sweep: cv ? cv.sweep : 0,
        arcD: cv ? cv.path : '', arcEdge: cv ? cv.sw + 100 / cv.box * 2 : 0,
        isRound: isRound, isLot: isLot, isPond: isPond, isWalk: isWalk, isFence: isFence, fenceCls: 'fence-p' + (dd > w ? ' v' : ''), inner: isRound ? rbInner({ w: w, inner: r.inner }) : 0, islSt: isRound ? 'inset:' + (50 - rbInner({ w: w, inner: r.inner }) / w * 50).toFixed(2) + '%' : '',
        sel: isEdit && inSel('r', r.id),
        showArr: !!ln && isEdit && inSel('r', r.id), arrVB: isCurve ? '0 0 100 100' : '0 0 ' + w + ' ' + dd, arrows: ln && isEdit && inSel('r', r.id) ? laneArrows(ln, isCurve ? cv : null, w, dd) : []
      };
    });
    var rNet = this.roadNetFor(d), netCars = [], netSpec = [];
    var movers = (d.movers || []).map(function (m) {
      var isCar = m.kind !== 'person', len = clamp(Number(m.len) || 100, 20, 4000), ang = r1(Number(m.ang) || 0);
      var ar = isCar && m.area && rNet.edges.length ? netArea(rNet, m.area) : null; if (ar && !ar.ok) ar = null; // a box without a road: it drives everywhere
      var onNet = isCar && rNet.edges.length ? netPlace(rNet, Number(m.x) || 0, Number(m.y) || 0, Number(m.ang) || 0, !!m.rev, ar) : null;
      if (onNet) {
        netCars.push({ id: m.id, color: m.color || '#2F5D9C' });
        netSpec.push({ id: m.id, color: m.color || '#2F5D9C', start: onNet, area: ar, sig: [m.x, m.y, m.ang, m.rev ? 1 : 0, m.speed].concat(ar ? [m.area.x, m.area.y, m.area.w, m.area.d] : []).join(','), px: SPEED.car[m.speed] || 70, pre: hashN(m.id) % 1000 / 1000 * 600 });
      }
      var px = SPEED[isCar ? 'car' : 'person'][m.speed] || (isCar ? 70 : 10);
      var dur = r1(Math.max(len / px, isCar ? 2 : 3)), h = hashN(m.id);
      var isSelM = isEdit && inSel('m', m.id);
      return {
        id: m.id, x: m.x, y: m.y, ang: ang, len: len, half: r1(-len / 2), isCar: isCar, isPerson: !isCar,
        dur: dur, delay: -r1((h % 1000) / 1000 * dur), color: m.color || '#2F5D9C',
        cls: 'mpath' + (isSelM ? ' sel' : ''), runCls: 'mrun ' + (isCar ? 'car' : 'walk') + (m.rev ? ' rev' : '') + (onNet ? ' net' : ''),
        carCls: 'carbody' + (m.rev ? ' rev' : ''),
        ptf: 'rotateZ(' + r1(-ang) + 'deg) ' + billTf,
        legDur: r1(0.5 + (h % 5) / 20)
      };
    });
    this._netIn = { net: rNet, cars: netSpec };
    var greens = d.greens.map(function (g) {
      return { id: g.id, x: g.x, y: g.y, isTree: g.kind === 'tree' || !GREEN_DEF[g.kind], shadow: !!GREEN_TREES[g.kind] || !GREEN_DEF[g.kind], isImg: !!(GREEN_DEF[g.kind] && GREEN_DEF[g.kind].src), src: GREEN_DEF[g.kind] && GREEN_DEF[g.kind].src || '', iw: GREEN_DEF[g.kind] && GREEN_DEF[g.kind].w || 0, ih: GREEN_DEF[g.kind] && GREEN_DEF[g.kind].h || 0, isPlant: g.kind === 'plant', isBarrel: g.kind === 'barrel', isAgave: g.kind === 'agave', sel: isEdit && inSel('g', g.id), tf: billTf + ' scale(' + r1(clamp(Number(g.s) || 1, 0.5, 2) * greenK(g.kind) * 100) / 100 + ')' + (g.fx ? ' scaleX(-1)' : '') };
    });

    // KPIs
    var counts = { ready: 0, progress: 0, blocked: 0, none: 0 }, sum = 0;
    tracked.forEach(function (it) { counts[it.status]++; sum += it.pct; });
    var total = tracked.length;
    var readiness = total ? Math.round(sum / total) : 0;
    var cB = { planned: 0, received: 0, committed: 0, paid: 0 };
    phInfos.forEach(function (p) { cB.planned += p.planned; cB.received += p.received; });
    tracked.forEach(function (it) { cB.committed += it.bi.ownCommitted; cB.paid += it.bi.ownPaid; });
    var bCounts = { done: 0, ok: 0, late: 0, over: 0, none: 0 };
    tracked.forEach(function (it) { bCounts[it.bs]++; });
    var oCounts = { blocked: 0, over: 0, ahead: 0, late: 0, ok: 0, done: 0, none: 0 };
    tracked.forEach(function (it) { oCounts[it.ov]++; });
    var KS = isOv ? OVSTAT : isBud ? BSTAT : STAT, KO = isOv ? OVSTAT_ORDER : isBud ? BSTAT_ORDER : STAT_ORDER, KC = isOv ? oCounts : isBud ? bCounts : counts;
    var segs = KO.filter(function (k) { return KC[k] > 0; }).map(function (k) { return { w: r1(KC[k] / total * 100), color: KS[k].roof }; });
    var tiles = KO.filter(function (k) { return !((isBud || isOv) && !KC[k] && s.filter !== k); }).map(function (k) {
      var on = s.filter === k;
      return {
        label: KS[k].label, count: KC[k], color: KS[k].roof, on: on,
        cls: 'tile' + (on ? ' on' : '') + (s.filter && !on ? ' off' : ''),
        toggle: function () { self.setState({ filter: self.state.filter === k ? null : k }); }
      };
    });
    var headline = [
      { k: 'Planned', v: money(cB.planned), s: phInfos.length === 1 ? '1 phase' : phInfos.length + ' phases' },
      { k: 'Received', v: money(cB.received), s: pctStr(cB.received, cB.planned) + ' of planned' },
      { k: 'Used on POs', v: money(cB.committed), s: pctStr(cB.committed, cB.planned) + ' of planned' },
      { k: 'Execution rate', v: pctStr(cB.committed, cB.received), s: 'Used ÷ received' },
      { k: 'Readiness', v: readiness + '%', s: 'Of construction steps done' }
    ];

    // Needs attention: one list, most urgent first
    var attention = [];
    var A = function (rank, bud, code, name, tag, c, line, note) { attention.push({ rank: rank, bud: bud, code: code, name: name, tag: tag, sw: c.roof, text: c.text, soft: c.soft, line: line, note: note || '', hasNote: !!note }); };
    tracked.forEach(function (it) {
      var b = it.b;
      if (it.status === 'blocked') {
        var stp = it.stuckAt;
        A(0, false, b.code, b.name, 'Blocked', OVSTAT.blocked, stp ? 'Stuck in ' + stp.stage.name + ', step ' + stp.num + ': ' + stp.st.name : 'Flagged as blocked', b.blockNote);
      } else if (it.lateMs > 0) {
        var lm = it.nextMs;
        A(2, false, b.code, b.name, 'Milestone late', OVSTAT.late, (lm.m.name || 'Milestone') + ' was due ' + fmtDay(lm.m.date) + (it.lateMs > 1 ? ' (+' + (it.lateMs - 1) + ' more late)' : ''));
      } else if (it.overdue) {
        A(2, false, b.code, b.name, 'Past target', OVSTAT.late, 'Target ' + fmtDay(b.target) + ' · ' + it.pct + '% complete');
      }
      var poSteps = it.ord.filter(function (o) { return PO_STAGE.test(o.stage.id) || PO_STAGE.test(o.stage.name); });
      var poTicked = poSteps.some(function (o) { return it.parts.some(function (x) { return !!x.set[o.st.id]; }); });
      if (poTicked && it.bi.ownCommitted === 0) A(5, true, b.code, b.name, 'Steps and money disagree', OVSTAT.none, 'Purchase ordering steps are ticked, but no POs are recorded for this building.');
    });
    phInfos.forEach(function (p) {
      if (!p.members.length) return;
      var nm = p.lead ? 'Lead ' + (p.lead.b.code || p.lead.b.name) : '';
      if (p.over) A(1, true, p.ph.name, nm, 'Over budget', OVSTAT.over, 'POs ' + money(p.committed) + ' vs ' + money(p.received) + ' received (' + money(p.committed - p.received) + ' over)');
      p.overdue.forEach(function (x) {
        A(2, true, p.ph.name, nm, x.gate ? 'Tranche not received' : 'Tranche late', OVSTAT.late,
          x.gate ? x.label + ', ' + money(x.t.amount) + ': gate reached (' + shortStep(x.gateName) + ' at ' + (p.lead.b.code || 'the lead') + '), tranche not received'
            : x.label + ', ' + money(x.t.amount) + ': due ' + fmtDay(x.due) + ' (' + x.t.months + ' months before target), not received');
      });
      if (p.ahead && !p.over) A(3, true, p.ph.name, nm, 'Spend ahead', OVSTAT.ahead, p.usedPct + '% of the budget is on POs, with ' + p.buildReady + '% of build steps done');
      if (p.idle && !p.over) A(4, true, p.ph.name, nm, 'Money not used', OVSTAT.ok, money(p.unspent) + ' received and not on POs yet (' + pctStr(p.unspent, p.received) + ' of received)');
      p.early.forEach(function (x) { A(5, true, p.ph.name, nm, 'Received before gate', OVSTAT.none, x.label + ', ' + money(x.t.amount) + ', is marked received before ' + shortStep(x.gateName) + ' at ' + (p.lead.b.code || 'the lead')); });
      if (p.budgetGap) A(5, true, p.ph.name, nm, 'Steps and money disagree', OVSTAT.none, 'A tranche is received, but the budgeting steps at ' + (p.lead.b.code || 'the lead') + ' are not all ticked.');
    });
    attention = attention.filter(function (a) { return isBud ? !!a.bud : isOv ? true : !a.bud; });
    attention.sort(function (a, b) { return a.rank - b.rank; });
    var attnTotal = attention.length, attnCut = isPresent && !s.attnAll && attnTotal > 5;
    if (attnCut) attention = attention.slice(0, 5);

    // Tracking list
    var listRows = tracked.slice().sort(function (a, b) {
      return (SORT_RANK[a.status] - SORT_RANK[b.status]) || String(a.b.code).localeCompare(String(b.b.code));
    }).map(function (it) {
      var st = STAT[it.status], b = it.b;
      return { code: b.code, name: b.name, pct: it.pct, text: st.text, soft: st.soft, roof: st.roof, statusLabel: it.status === 'progress' && it.curStage ? it.curStage : st.label, hasNote: it.status === 'blocked' && !!b.blockNote, note: b.blockNote,
        pick: function (e) {
          if (e && (e.shiftKey || e.metaKey || e.ctrlKey)) { self.toggleSel({ t: 'b', id: b.id }); return; }
          self.focusBuilding(b.id);
        },
        msLate: !!it.nextMs && !!it.nextMs.late, msTip: it.nextMs && !it.nextMs.late ? 'Next: ' + (it.nextMs.m.name || 'Milestone') + (it.nextMs.m.date ? ', ' + fmtDay(it.nextMs.m.date) : '') : undefined,
        hasMs: !!it.nextMs, msColor: it.nextMs && it.nextMs.late ? '#B42318' : '#475467',
        msText: it.nextMs ? (it.nextMs.late ? 'Late milestone: ' : 'Next milestone: ') + (it.nextMs.m.name || 'Milestone') + (it.nextMs.m.date ? ' · ' + fmtDay(it.nextMs.m.date) : '') : '' };
    });

    // Tracking list tabs
    var listTab = ['unpaid', 'phases'].indexOf(s.listTab) >= 0 ? s.listTab : 'buildings';
    var listTabs = [['buildings', 'Buildings'], ['unpaid', 'Waiting to be paid'], ['phases', 'Phases']].map(function (o) {
      return { label: o[1], on: listTab === o[0], cls: 'tab' + (listTab === o[0] ? ' on' : ''), pick: function () { self.setState({ listTab: o[0], confirmDelPh: false }); } };
    });
    // Waiting to be paid: every PO with money still to pay, grouped by phase
    var unpaid = { groups: [], total: 0, count: 0 };
    var ug = {};
    tracked.forEach(function (it) {
      var b = it.b, key = it.bi.phase ? it.bi.phase.ph.id : '';
      poOrders(b).forEach(function (o) {
        var due = o.amount - Math.min(o.paid, o.amount);
        if (due <= 0) return;
        if (!ug[key]) ug[key] = { name: it.bi.phase ? it.bi.phase.ph.name : 'Not in a phase', sum: 0, rows: [], ord: key ? phases.indexOf(it.bi.phase.ph) : 9999 };
        ug[key].sum += due;
        ug[key].rows.push({ ref: o.ref || '—', desc: o.desc || '', supplier: o.supplier || '', hasSupplier: !!o.supplier, code: b.code, raw: due, unpaid: money(due, true), paidText: money(Math.min(o.paid, o.amount), true) + ' of ' + money(o.amount, true) + ' paid',
          pick: function () { self.focusBuilding(b.id); } });
        unpaid.total += due; unpaid.count++;
      });
    });
    unpaid.groups = Object.keys(ug).map(function (k) { return ug[k]; }).sort(function (a, c) { return a.ord - c.ord; }).map(function (g) {
      g.rows.sort(function (a, c) { return c.raw - a.raw; });
      return { name: g.name, total: money(g.sum, true), count: g.rows.length + (g.rows.length === 1 ? ' PO' : ' POs'), rows: g.rows };
    });
    unpaid.totalText = money(unpaid.total, true); unpaid.countText = unpaid.count + (unpaid.count === 1 ? ' PO' : ' POs');
    unpaid.empty = !unpaid.count; unpaid.any = unpaid.count > 0;

    // Phases tab
    var phEditId = s.phEdit;
    var trackedIds = tracked.map(function (it) { return it.b; });
    var phCards = phInfos.map(function (p) {
      var ph = p.ph, editing = phEditId === ph.id && self.can('budget');
      var leadSteps = p.lead ? p.lead.ord.map(function (o) { var nm = o.st.name.length > 40 ? o.st.name.slice(0, 39) + '…' : o.st.name; return { id: o.st.id, label: 'Step ' + o.num + ': ' + nm }; }) : [];
      var setT = function (tid, patch) { self.editPhase(ph.id, function (q) { q.tranches = q.tranches.map(function (t) { return t.id === tid ? Object.assign({}, t, patch) : t; }); return q; }); };
      var numIn = function (fn) { return function (e) { var n = parseFloat(String(e.target.value).replace(/[$,\s]/g, '')); if (isFinite(n)) fn(Math.max(0, n)); }; };
      return {
        id: ph.id, name: ph.name || 'Untitled phase', editing: editing, viewing: !editing, editLabel: editing ? 'Done' : 'Edit',
        toggleEdit: function () { self.setState({ phEdit: editing ? null : ph.id, confirmDelPh: false, poUp: null }); },
        leadText: p.lead ? (p.lead.b.code || p.lead.b.name) + (p.leadPicked ? '' : ' (picked for you: ' + (p.lead.b.type === 'Fab' ? 'first fab' : 'first building') + ')') : 'No buildings yet',
        leadWarn: p.fabs > 1 && !p.leadPicked, leadWarnText: 'This phase has ' + p.fabs + ' fabs. Pick the one whose steps release the money.',
        noLeadWarn: p.members.length > 0 && p.fabs === 0 && !p.leadPicked,
        membersText: p.members.length ? p.members.map(function (it) { return it.b.code || it.b.name; }).join(', ') : 'None yet',
        countText: p.members.length + (p.members.length === 1 ? ' building' : ' buildings'),
        planned: money(p.planned), received: money(p.received), used: money(p.committed), paid: money(p.paid),
        recSub: p.recN + ' of ' + p.n + ' tranches', usedSub: p.execPct + '% of received', paidSub: pctStr(p.paid, p.committed) + ' of POs',
        hasReq: poRequests(p.members.map(function (it) { return it.b; })).n > 0, reqText: poRequests(p.members.map(function (it) { return it.b; })).text,
        readyText: p.buildReady + '% of build steps done · ' + p.usedPct + '% of budget on POs',
        over: p.over, overText: 'POs (' + money(p.committed) + ') are more than the money received (' + money(p.received) + ').',
        ahead: p.ahead && !p.over, aheadText: p.usedPct + '% of the budget is on POs, but only ' + p.buildReady + '% of build steps are done.',
        rows: p.tranches.map(function (x) {
          var state = x.t.received ? (x.early ? 'Received before its gate' : 'Received') : x.late ? (x.gate ? 'Gate reached, not received' : 'Late, not received') : 'Waiting';
          return {
            label: x.label, amount: money(x.t.amount, true), received: !!x.t.received,
            gateText: x.gate ? shortStep(x.gateName) + (x.reached ? ' · reached' : '') : x.due ? fmtDay(x.due) : (x.t.months + ' mo. before target'),
            state: state, color: x.t.received ? (x.early ? '#7A5400' : '#1E6B4E') : x.late ? '#B42318' : '#475467',
            toggle: function (e) { setT(x.t.id, { received: !!e.target.checked }); },
            amountRaw: x.t.amount, setAmount: numIn(function (n) { setT(x.t.id, { amount: n }); }),
            gateId: x.t.gateStepId || '', setGate: function (e) { setT(x.t.id, { gateStepId: e.target.value }); },
            noGate: !x.gate, months: x.t.months,
            setMonths: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) setT(x.t.id, { months: clamp(Math.round(n), 0, 120) }); },
            remove: function () { self.editPhase(ph.id, function (q) { q.tranches = q.tranches.filter(function (t) { return t.id !== x.t.id; }); return q; }); }
          };
        }),
        noTranches: !p.tranches.length,
        totalText: money(p.planned, true),
        leadSteps: leadSteps, hasLeadSteps: leadSteps.length > 0,
        rename: function (e) { var v = e.target.value; self.editPhase(ph.id, function (q) { q.name = v; return q; }); },
        leadOpts: p.members.map(function (it) { return { id: it.b.id, label: (it.b.code || '—') + ' · ' + (it.b.name || it.b.type) }; }),
        leadId: ph.leadId || '',
        setLead: function (e) { var v = e.target.value; self.editPhase(ph.id, function (q) { q.leadId = v; return q; }); },
        memberRows: trackedIds.map(function (b) {
          var other = b.phaseId && b.phaseId !== ph.id && phById[b.phaseId] ? phById[b.phaseId].ph.name : '';
          return { label: (b.code || '—') + ' · ' + (b.name || b.type), on: b.phaseId === ph.id, other: other, hasOther: !!other, otherText: 'now in ' + other,
            toggle: function (e) { self.setBuildingPhase(b.id, e.target.checked ? ph.id : ''); } };
        }),
        addTranche: function () { self.editPhase(ph.id, function (q) { q.tranches = q.tranches.concat([{ id: uid('tr'), months: 6, amount: 0, received: false, gateStepId: '' }]); return q; }); },
        askDel: function () { self.setState({ confirmDelPh: true }); },
        canAskDel: editing && !s.confirmDelPh, confirmDel: editing && !!s.confirmDelPh,
        cancelDel: function () { self.setState({ confirmDelPh: false }); },
        doDel: function () { self.deletePhase(ph.id); },
        early: p.early.length > 0, earlyText: p.early.map(function (x) { return x.label; }).join(', ') + (p.early.length === 1 ? ' is' : ' are') + ' marked received before ' + (p.early.length === 1 ? 'its gate' : 'their gates') + ' at ' + (p.lead ? p.lead.b.code : 'the lead') + '.',
        budgetGap: p.budgetGap, budgetGapText: 'A tranche is received, but the budgeting steps at ' + (p.lead ? p.lead.b.code : 'the lead') + ' are not all ticked.',
        poUpload: self.poUploadVals(ph, p)
      };
    });
    var noPhases = !phCards.length;

    // Selected building (tracking)
    var selInfo = null;
    if (focusId) infos.forEach(function (it) { if (it.b.id === focusId) selInfo = it; });
    var selB = { bstateLabel: '', nSteps: 0, noSteps: true, tplLabel: '', customized: false, code: '', name: '', type: '', floors: 0, statusLabel: '', text: '#4A5565', soft: '#EEF0F3', roof: '#C3C9D1', pct: 0, doneN: 0, targetText: '', targetColor: '#0E1726', ownerText: '', updatedText: '', blocked: false, blockNote: '', blockCls: 'blockbox' };
    var bud = { rows: [], pos: [] };
    var selStages = [], partTabs = [], selParts = [], curPart = null, tr = {}, ms = { rows: [], edRows: [], stepOpts: [], viewing: true, editing: false, empty: true, summary: false, summaryText: '', editLabel: 'Edit' };
    if (selInfo) {
      var sb = selInfo.b, sst = STAT[selInfo.status], bid = sb.id;
      selB = {
        code: sb.code, name: sb.name || 'Untitled building', type: sb.type, bstateLabel: BSTATE_LABEL[sb.bstate || 'built'], floors: clamp(Math.round(Number(sb.floors) || 1), 1, 40),
        statusLabel: sst.label, text: sst.text, soft: sst.soft, roof: sst.roof, pct: selInfo.pct, doneN: selInfo.doneN,
        targetText: fmtDay(sb.target) + (selInfo.overdue ? ' · past' : ''), targetColor: selInfo.overdue ? '#B42318' : '#0E1726',
        ownerText: sb.owner || '—', updatedText: sb.updatedAt ? fmtDay(localDay(sb.updatedAt)) : '—',
        blocked: !!sb.blocked, blockNote: sb.blockNote, blockCls: sb.blocked ? 'blockbox on' : 'blockbox',
        nSteps: selInfo.n, noSteps: !selInfo.n, split: selInfo.split
      };
      Object.assign(selB, self.tplSummary(sb, tplById));
      var pIdx = clamp(Number(s.partSel) || 0, 0, selInfo.parts.length - 1);
      curPart = selInfo.parts[pIdx];
      var pid = curPart.p.id;
      partTabs = selInfo.parts.map(function (x, i) {
        return { name: x.p.name, pct: x.pct, on: i === pIdx, cls: 'tab' + (i === pIdx ? ' on' : ''), pick: function () { self.setState({ partSel: i }); } };
      });
      selParts = selInfo.parts.map(function (x) { return { name: x.p.name, pct: x.pct, roof: STAT[x.status].roof, stage: x.complete ? 'Complete' : (x.stage || 'Not started') }; });
      var openMap = s.stageOpen || {};
      selStages = (sb.stages || []).map(function (sg, si) {
        var rows = selInfo.ord.filter(function (o) { return o.stage.id === sg.id; });
        var dn = rows.filter(function (o) { return !!curPart.set[o.st.id]; }).length;
        var hasNext = rows.some(function (o) { return selInfo.ord.indexOf(o) === curPart.first; });
        var key = bid + ':' + pid + ':' + sg.id;
        var open = openMap[key] !== undefined ? openMap[key] : (dn < rows.length || !rows.length);
        return {
          n: si + 1, name: sg.name, done: dn, total: rows.length, pct: rows.length ? Math.round(dn / rows.length * 100) : 0,
          complete: rows.length > 0 && dn === rows.length, open: open, chev: open ? 'rotate(0deg)' : 'rotate(-90deg)',
          headCls: 'stghead' + (hasNext ? ' cur' : ''), stateText: !rows.length ? 'No steps' : dn === rows.length ? 'Complete' : hasNext ? 'In progress' : dn ? dn + ' of ' + rows.length : 'Not started',
          barColor: dn === rows.length && rows.length ? STAT.ready.roof : STAT.progress.roof,
          toggle: function () { var o = Object.assign({}, self.state.stageOpen || {}); o[key] = !open; self.setState({ stageOpen: o }); },
          steps: rows.map(function (o) {
            var st = o.st, done = !!curPart.set[st.id], isNext = selInfo.ord.indexOf(o) === curPart.first, stuck = isNext && curPart.status === 'blocked';
            return {
              n: o.num, name: st.name, done: done,
              cls: 'step' + (done ? ' done' : '') + (stuck ? ' stuck' : isNext ? ' next' : ''),
              links: (st.links || []).filter(function (l) { return !!safeUrl(l.url); }).map(function (l) { return { href: safeUrl(l.url), text: linkText(l) }; }),
              hasLinks: (st.links || []).some(function (l) { return !!safeUrl(l.url); }),
              tag: stuck ? 'Blocked here' : isNext ? 'Next' : '', tagColor: stuck ? '#A4461C' : '#285A99',
              toggle: function () { self.toggleStep(bid, pid, st.id); }
            };
          })
        };
      });
      var stepOpts = selInfo.ord.map(function (o) { var nm = o.st.name.length > 36 ? o.st.name.slice(0, 35) + '…' : o.st.name; return { id: o.st.id, label: 'When step ' + o.num + ' is ticked: ' + nm }; });
      var setMs = function (mid, patch) { self.editMs(bid, function (ls) { return ls.map(function (m) { return m.id === mid ? Object.assign({}, m, patch) : m; }); }); };
      var reachedN = selInfo.ms.filter(function (x) { return x.reached; }).length;
      ms = {
        editing: !!s.msEdit, viewing: !s.msEdit, editLabel: s.msEdit ? 'Done' : 'Edit',
        toggleEdit: function () { self.setState({ msEdit: !self.state.msEdit }); },
        empty: !selInfo.ms.length,
        summary: selInfo.ms.length > 0,
        summaryText: reachedN + ' of ' + selInfo.ms.length + ' reached' + (selInfo.nextMs ? ' · heading for ' + (selInfo.nextMs.m.name || 'next milestone') + (selInfo.nextMs.m.date ? ' by ' + fmtDay(selInfo.nextMs.m.date) : '') : ' · all milestones reached'),
        rows: selInfo.ms.map(function (x) {
          var isNext = x === selInfo.nextMs, dd = x.m.date ? daysBetween(today, x.m.date) : null;
          var state = x.reached ? 'Reached' : x.late ? (-dd) + (dd === -1 ? ' day' : ' days') + ' late' : dd === null ? 'No date set' : dd === 0 ? 'Due today' : 'Due in ' + dd + (dd === 1 ? ' day' : ' days');
          return {
            name: x.m.name || 'Untitled milestone', dateText: x.m.date ? fmtDay(x.m.date) : '—', state: state,
            color: x.reached ? '#1E6B4E' : x.late ? '#B42318' : isNext ? '#285A99' : '#344054',
            dotCls: 'msdot' + (x.reached ? ' done' : x.late ? ' late' : isNext ? ' next' : ''),
            basis: x.linked ? 'when step ' + x.num + ' is ticked' + (selInfo.split ? ' in every part' : '') : 'marked by hand'
          };
        }),
        edRows: (sb.milestones || []).map(function (m) {
          return {
            name: m.name, date: m.date, stepId: m.stepId, done: !!m.done, manual: !m.stepId || !(sb.steps || []).some(function (st) { return st.id === m.stepId; }),
            setName: function (e) { setMs(m.id, { name: e.target.value }); },
            setDate: function (e) { setMs(m.id, { date: e.target.value }); },
            setStep: function (e) { setMs(m.id, { stepId: e.target.value }); },
            toggleDone: function (e) { setMs(m.id, { done: !!e.target.checked }); },
            remove: function () { self.editMs(bid, function (ls) { return ls.filter(function (x) { return x.id !== m.id; }); }); }
          };
        }),
        stepOpts: stepOpts,
        add: function () { self.editMs(bid, function (ls) { return ls.concat([{ id: uid('m'), name: '', date: '', stepId: '', done: false }]); }); }
      };
      var bi = selInfo.bi, spi = bi.phase;
      var pctOf = function (a, b2) { return b2 > 0 ? Math.min(100, Math.round(a / b2 * 100)) : 0; };
      var setTr = function (tid, patch) { if (spi) self.editPhase(spi.ph.id, function (q) { q.tranches = q.tranches.map(function (t) { return t.id === tid ? Object.assign({}, t, patch) : t; }); return q; }); };
      var setPo = function (pid2, patch) { self.editBudget(bid, function (bg) { bg.pos = bg.pos.map(function (o) { return o.id === pid2 ? Object.assign({}, o, patch) : o; }); return bg; }); };
      var numIn = function (fn) { return function (e) { var n = parseFloat(String(e.target.value).replace(/[$,\s]/g, '')); if (isFinite(n)) fn(Math.max(0, n)); }; };
      var txtIn = function (pid2, f) { return function (e) { var pt = {}; pt[f] = e.target.value; setPo(pid2, pt); }; };
      var poSteps = selInfo.ord.filter(function (o) { return PO_STAGE.test(o.stage.id) || PO_STAGE.test(o.stage.name); });
      var poTicked = poSteps.some(function (o) { return selInfo.parts.some(function (x) { return !!x.set[o.st.id]; }); });
      bud = {
        editing: !!s.budEdit, viewing: !s.budEdit, editLabel: s.budEdit ? 'Done' : 'Edit',
        toggleEdit: function () { self.setState({ budEdit: !self.state.budEdit }); },
        inPhase: !!spi, noPhase: !spi,
        phaseId: sb.phaseId || '',
        phaseOpts: phases.map(function (ph) { return { id: ph.id, label: ph.name || 'Untitled phase' }; }),
        setPhase: function (e) { self.setBuildingPhase(bid, e.target.value); },
        phaseName: spi ? spi.ph.name : '',
        phaseLine: spi ? 'Shared by ' + spi.members.length + (spi.members.length === 1 ? ' building' : ' buildings') + ' · lead ' + (spi.lead ? (spi.lead.b.code || spi.lead.b.name) : '—') + (spi.lead && spi.lead.b.id === bid ? ' (this building)' : '') : '',
        openPhase: function () { if (spi) { self.setState({ sel: null, extra: [], listTab: 'phases', phEdit: spi.ph.id }); requestAnimationFrame(function () { self.fitView(null, false, 'track'); }); } },
        hasTarget: !!(spi && spi.lead && spi.lead.b.target), noTarget: !!spi && spi.tranches.some(function (x) { return !x.gate; }) && !(spi.lead && spi.lead.b.target),
        planned: money(bi.planned), received: money(bi.received), committed: money(bi.committed), paid: money(bi.paid),
        recSub: bi.recN + ' of ' + bi.n + ' tranches', comSub: (bi.received > 0 ? Math.round(bi.committed / bi.received * 100) + '% of received' : (bi.committed > 0 ? 'No budget received yet' : '0% of received')), paidSub: pctOf(bi.paid, bi.committed) + '% of POs',
        wRec: pctOf(bi.received, bi.planned), wCom: pctOf(bi.committed, Math.max(bi.planned, bi.committed)), wPaid: pctOf(bi.paid, Math.max(bi.planned, bi.committed)),
        hasReq: poRequests([sb]).n > 0, reqText: poRequests([sb]).text,
        ownText: 'This building: ' + money(bi.ownCommitted) + ' on POs, ' + money(bi.ownPaid) + ' paid',
        over: !!spi && bi.over, overText: spi ? spi.ph.name + "'s POs (" + money(bi.committed) + ') are more than the money received so far (' + money(bi.received) + ') by ' + money(bi.committed - bi.received) + '.' : '',
        ahead: !!spi && spi.ahead && !spi.over, aheadText: spi ? spi.usedPct + '% of ' + spi.ph.name + "'s budget is on POs, but only " + spi.buildReady + '% of its build steps are done.' : '',
        late: bi.overdue.length > 0, lateText: bi.overdue.map(function (x) { return x.label + ' (' + money(x.t.amount) + ')'; }).join(', ') + (bi.overdue.length === 1 ? ' is' : ' are') + ' due and not received.',
        early: bi.early.length > 0, earlyText: bi.early.map(function (x) { return x.label; }).join(', ') + (bi.early.length === 1 ? ' is' : ' are') + ' marked received before the lead building reached ' + (bi.early.length === 1 ? 'its gate.' : 'their gates.'),
        poGap: poTicked && bi.ownCommitted === 0, poGapText: 'Purchase ordering steps are ticked here, but this building has no POs recorded.',
        budgetGap: !!spi && spi.budgetGap, budgetGapText: 'A tranche is marked received, but the budgeting steps at ' + (spi && spi.lead ? spi.lead.b.code : 'the lead building') + ' are not all ticked.',
        noPhaseText: bi.ownCommitted > 0 ? 'Not in a budget phase, so its ' + money(bi.ownCommitted) + ' of POs count against no budget. Pick a phase above.' : 'Not in a budget phase yet. Pick one above, or set up phases in the Phases list.',
        rows: bi.tranches.map(function (x) {
          var dd = x.due ? daysBetween(today, x.due) : null;
          return {
            label: x.label, gateText: x.gate ? shortStep(x.gateName) : x.due ? fmtDay(x.due) : x.t.months + ' mo. before target',
            amount: money(x.t.amount, true), received: !!x.t.received,
            state: x.t.received ? (x.early ? 'Received early' : 'Received') : x.late ? (x.gate ? 'Gate reached, not received' : 'Not received · ' + (-dd) + ' days late') : x.gate ? 'Waiting for gate' : dd === null ? 'Not received' : 'Expected in ' + dd + (dd === 1 ? ' day' : ' days'),
            color: x.t.received ? (x.early ? '#7A5400' : '#1E6B4E') : x.late ? '#B42318' : '#475467',
            toggle: function (e) { setTr(x.t.id, { received: !!e.target.checked }); }
          };
        }),
        hasRows: bi.tranches.length > 0,
        pos: (sb.budget && sb.budget.pos || []).map(function (o) {
          var pp = pctOf(Math.min(o.paid, o.amount), o.amount);
          var meta = [o.supplier, o.source, o.owner].filter(function (x) { return !!x; }).join(' · ');
          return {
            ref: o.ref || '—', desc: o.desc || '', amount: money(o.amount, true), paid: money(Math.min(o.paid, o.amount), true), pct: pp,
            pr: !!o.pr, type: o.pr ? 'pr' : 'po', setType: function (e) { setPo(o.id, { pr: e.target.value === 'pr' ? true : undefined }); },
            meta: meta, hasMeta: !!meta, notes: o.notes || '', hasNotes: !!o.notes,
            barColor: pp >= 100 ? '#3A7F64' : '#5379AD',
            refRaw: o.ref, descRaw: o.desc, amountRaw: o.amount, paidRaw: o.paid, sourceRaw: o.source || '', ownerRaw: o.owner || '', supplierRaw: o.supplier || '', notesRaw: o.notes || '',
            setRef: txtIn(o.id, 'ref'), setDesc: txtIn(o.id, 'desc'), setSource: txtIn(o.id, 'source'), setOwner: txtIn(o.id, 'owner'), setSupplier: txtIn(o.id, 'supplier'), setNotes: txtIn(o.id, 'notes'),
            setAmount: numIn(function (n) { setPo(o.id, { amount: n }); }),
            setPaid: numIn(function (n) { setPo(o.id, { paid: n }); }),
            remove: function () { self.editBudget(bid, function (bg) { bg.pos = bg.pos.filter(function (x) { return x.id !== o.id; }); return bg; }); }
          };
        }),
        noPos: !(sb.budget && sb.budget.pos && sb.budget.pos.length),
        poTotal: money(bi.ownCommitted, true), paidTotal: money(bi.ownPaid, true),
        addPo: function () { newPo(); }, addPr: function () { newPo(true); }
      };
      function newPo(pr) { self.editBudget(bid, function (bg) { bg.pos = bg.pos.concat([{ id: uid('po'), pr: pr, ref: '', desc: '', amount: 0, paid: 0, source: '', owner: '', supplier: '', notes: '' }]); return bg; }); }
      tr = {
        toggleBlocked: function (e) { self.patchObj('b', bid, { blocked: !!e.target.checked }, true); },
        note: function (e) { self.patchObj('b', bid, { blockNote: e.target.value }, true); },
        all: function () { self.setAllSteps(bid, pid, true); },
        none: function () { self.setAllSteps(bid, pid, false); }
      };
    }

    // Edit selections
    var selObj = isEdit && selL.length === 1 ? this.findObj(sel) : null;
    var selMulti = isEdit && selL.length > 1;
    var al = {};
    ['left', 'hcenter', 'right', 'top', 'vmiddle', 'bottom', 'hdist', 'vdist', 'samew', 'samed'].forEach(function (k) { al[k] = function () { self.alignSel(k); }; });
    var gd = s.guides, guidesX = [], guidesY = [];
    if (isEdit && gd && gd.x !== null && gd.x !== undefined) guidesX.push({ x: gd.x - 1, h: mapD });
    if (isEdit && gd && gd.y !== null && gd.y !== undefined) guidesY.push({ y: gd.y - 1, w: mapW });
    var snapN = Number(s.snap) || 0;
    var gridBg = isEdit ? (snapN >= 9 ? snapN : 18) : 36;
    var selIsB = !!selObj && sel.t === 'b', selIsR = !!selObj && sel.t === 'r', selIsG = !!selObj && sel.t === 'g', selIsK = !!selObj && sel.t === 'k', selIsM = !!selObj && sel.t === 'm';
    var edM = selIsM ? selObj : { kind: 'car', len: 0, ang: 0, speed: 'normal', rev: false, color: '#2F5D9C' };
    var mvPatch = function (p) { if (selIsM) self.patchObj('m', sel.id, p); };
    var segs3 = function (cur, opts, set) { return opts.map(function (o) { return { label: o[1], on: cur === o[0], cls: 'tab' + (cur === o[0] ? ' on' : ''), pick: function () { set(o[0]); } }; }); };
    var edK = { aName: '', bName: '', level: 1, w: 14, maxLevel: 1, off: 0, minOff: 0, maxOff: 0, canShift: false, offHint: '' };
    if (selIsK) {
      var KA = bIndex[selObj.a], KB = bIndex[selObj.b];
      edK = {
        aName: KA ? (KA.code || KA.name) : '?', bName: KB ? (KB.code || KB.name) : '?',
        level: selObj.level, w: selObj.w,
        off: kInfo[selObj.id] ? kInfo[selObj.id].off : 0, maxOff: kInfo[selObj.id] ? kInfo[selObj.id].maxOff : 0,
        minOff: kInfo[selObj.id] ? -kInfo[selObj.id].maxOff : 0, canShift: !!kInfo[selObj.id] && kInfo[selObj.id].maxOff > 0,
        offHint: kInfo[selObj.id] && kInfo[selObj.id].maxOff > 0 ? 'Moves the bridge along the walls it joins, up to ' + toM(kInfo[selObj.id].maxOff) + ' m either way. 0 is the middle.' : 'These walls leave no room to move this bridge. Make it narrower, or move the buildings so more of their walls face each other.',
        maxLevel: Math.max(1, Math.min(KA ? Math.round(Number(KA.floors) || 1) : 1, KB ? Math.round(Number(KB.floors) || 1) : 1))
      };
    }
    var ddOpen = isEdit ? s.dd : null;
    var curType = selIsB ? selObj.type : '';
    var typeOpts = TYPE_LIST.map(function (t) {
      var on = t.label === curType;
      return { label: t.label, hint: t.hint, on: on, cls: 'ddopt' + (on ? ' on' : ''), sw: 'tysw ty-' + TYPE_KEY[t.label], pick: function () { if (selIsB) self.patchObj('b', sel.id, { type: t.label }); self.setState({ dd: null }); } };
    });
    var snapCur = Number(s.snap) || 0, snapLabel = 'Off';
    var snapOpts = SNAP_LIST.map(function (o) {
      var on = o[0] === snapCur; if (on) snapLabel = o[1];
      return { label: o[1], on: on, cls: 'ddopt' + (on ? ' on' : ''), pick: function () { keepSnap({ grid: o[0] }); self.setState({ snap: o[0], dd: null }); } };
    });
    var edB = selIsB ? selObj : { code: '', name: '', type: 'Office', w: 0, d: 0, floors: 0, owner: '', target: '' };
    var rShape = selIsR ? (selObj.shape || 'road') : 'road';
    var rSol = selIsR && rShape === 'solar' ? solarRows(selObj) : null;
    var rLn = selIsR && (rShape === 'road' || rShape === 'curve') ? roadLanes(selObj) : null, rSd = rLn ? roadSides(selObj) : null;
    var wpSd = selIsR && (rShape === 'median' || rLn) ? (rSd || roadSides(selObj)) : null, wpSw = !!wpSd && /^(East|South)$/.test(wpSd.a), wpPos = selIsR ? selObj.walkPos : null;
    var rHt = rLn ? this.roadHeights(sel.id) : { a: 0, b: 0, hi: 0, slope: 0 }, rEn = rLn ? roadEnds(selObj) : { a: '', b: '' };
    var edR = selIsR ? {
      hA: rHt.a, hB: rHt.b, noHA: !!rHt.ringA, noHB: !!rHt.ringB, endA: rEn.a + ' end', endB: rEn.b + ' end',
      hHint: (rHt.ringA || rHt.ringB ? 'The end at the roundabout stays on the ground. ' : '') + (!rHt.hi ? '0 is the ground. The road slopes evenly from one end to the other, and cars drive up and down it.' : (rHt.slope ? 'Slope ' + rHt.slope + '%' + (rHt.slope > 8 ? ', steep for a road. ' : '. ') : '') + (selObj.hA == null ? 'It comes up to meet the road it joins.' : 'It passes over roads that lie ' + ROAD_GAP + ' m or more below it, and joins the others.')),
      w: selObj.w, d: selObj.d, inner: rShape === 'round' ? rbInner(selObj) : 0, innerMax: Math.max(10, (Number(selObj.w) || 30) - 20), ang: Number(selObj.ang) || 0, isRound: rShape === 'round', notRound: rShape !== 'round', hasWidth: rShape !== 'fence' && rShape !== 'curve',
      isCurve: rShape === 'curve', notCurve: rShape !== 'curve', rad: rShape === 'curve' ? Math.round(curveGeo(selObj).rad) : 0, cw: rShape === 'curve' ? Math.round(curveGeo(selObj).cw) : 0, sweep: rShape === 'curve' ? curveGeo(selObj).sweep : 90,
      kindLabel: rShape === 'round' ? 'Roundabout' : rShape === 'lot' ? 'Parking lot' : rShape === 'pond' ? 'Pond' : rShape === 'walk' ? 'Walkway' : rShape === 'fence' ? 'Metal fence' : rShape === 'curve' ? 'Curved road' : rShape === 'median' ? 'Road median' : rShape === 'solar' ? 'Solar parking' : rShape === 'yard' ? 'Laydown yard' : 'Road',
      kindLower: rShape === 'round' ? 'roundabout' : rShape === 'lot' ? 'parking lot' : rShape === 'pond' ? 'pond' : rShape === 'walk' ? 'walkway' : rShape === 'fence' ? 'metal fence' : rShape === 'curve' ? 'curved road' : rShape === 'median' ? 'road median' : rShape === 'solar' ? 'solar parking' : rShape === 'yard' ? 'laydown yard' : 'road',
      isYard: rShape === 'yard', gravel: rShape === 'yard' && !!selObj.gravel, gravelCls: 'pillsw' + (rShape === 'yard' && selObj.gravel ? ' on' : ''),
      toggleGravel: function () { self.patchObj('r', sel.id, { gravel: !selObj.gravel }); },
      isMedianObj: rShape === 'median', mWalk: rShape === 'median' && !!selObj.walk, mWalkCls: 'pillsw' + (rShape === 'median' && selObj.walk ? ' on' : ''),
      toggleMWalk: function () { self.patchObj('r', sel.id, { walk: selObj.walk ? undefined : true }); },
      wpA: (rShape === 'median' || !!rLn) && selObj.walkPos === 'a', wpB: (rShape === 'median' || !!rLn) && selObj.walkPos === 'b', wpMid: selObj.walkPos !== 'a' && selObj.walkPos !== 'b',
      wpLabelA: (rShape === 'median' || rLn) ? (rLn ? rSd.a : roadSides(selObj).a) + ' side' : '', wpLabelB: (rShape === 'median' || rLn) ? (rLn ? rSd.b : roadSides(selObj).b) + ' side' : '',
      wpL: wpPos === (wpSw ? 'b' : 'a'), wpR: wpPos === (wpSw ? 'a' : 'b'), wpLabelL: wpSd ? (wpSw ? wpSd.b : wpSd.a) + ' side' : '', wpLabelR: wpSd ? (wpSw ? wpSd.a : wpSd.b) + ' side' : '',
      walkW: rShape === 'median' ? walkWidth(Math.min(Number(selObj.w) || 8, Number(selObj.d) || 8), selObj.walkW) : rLn ? rLn.ww : 2,
      walkMax: rShape === 'median' ? Math.max(1, Math.min(Number(selObj.w) || 8, Number(selObj.d) || 8) - 1) : rLn ? Math.max(1, rLn.med - 1) : 4,
      isSolarObj: rShape === 'solar', panD: rSol ? rSol.pD : 20, panDMax: rSol ? rSol.max : 20, panGap: rSol ? rSol.gap : 7,
      panHint: rSol ? rSol.n + (rSol.n === 1 ? ' panel fits' : ' panels fit') + ' in this lot. Making the lot bigger adds more panels of this size.' : '',
      isLotObj: rShape === 'lot', stallW: rShape === 'lot' ? lotStalls(selObj).sw : 9.4, stallD: rShape === 'lot' ? lotStalls(selObj).sd : 18,
      stallDMax: rShape === 'lot' ? Math.max(2, lotStalls(selObj).S / 2 - 1) : 40, lineW: rShape === 'lot' ? lotStalls(selObj).lw : 1.5, stallAng: rShape === 'lot' ? lotStalls(selObj).ang : 90,
      oneRow: rShape === 'lot' && Number(selObj.rows) === 1, oneRowCls: 'pillsw' + (rShape === 'lot' && Number(selObj.rows) === 1 ? ' on' : ''),
      rowSideB: rShape === 'lot' && selObj.rowSide === 'b', rowSideCls: 'pillsw' + (rShape === 'lot' && selObj.rowSide === 'b' ? ' on' : ''),
      rowSideLabel: 'Row on the other side',
      isRoad: !!rLn, lnA: rLn ? rLn.nA : 1, lnB: rLn ? rLn.nB : 1, sideA: rSd ? rSd.a : '', sideB: rSd ? rSd.b : '',
      dirA: rSd ? (rLn.nA ? rSd.dirA + 'bound' : 'No lanes') : '', dirB: rSd ? (rLn.nB ? rSd.dirB + 'bound' : 'No lanes') : '',
      noDecA: !rLn || rLn.nA === 0 || rLn.nA + rLn.nB <= 1, noDecB: !rLn || rLn.nB === 0 || rLn.nA + rLn.nB <= 1, noIncA: !rLn || rLn.nA >= 6, noIncB: !rLn || rLn.nB >= 6,
      laneHint: rLn ? 'Each lane is ' + toM(rLn.lw) + ' m wide' + (rLn.nA && rLn.nB ? '' : ', and the road is one-way') + '. The blue and orange arrows on the map show which way each side drives. Adding a lane makes the road wider. Set a side to 0 for a one-way road.' : '',
      med: !!(rLn && selObj.median), medCls: 'pillsw' + (rLn && selObj.median ? ' on' : ''), medW: rLn ? Math.round(rLn.med || Number(selObj.medianW) || 12) : 12,
      walk: !!(rLn && selObj.median && selObj.medianWalk), walkCls: 'pillsw' + (rLn && selObj.median && selObj.medianWalk ? ' on' : '')
    } : { w: 0, d: 0, ang: 0, isRound: false, notRound: true, isCurve: false, notCurve: true, kindLabel: '', kindLower: 'road', isYard: false, gravel: false, gravelCls: 'pillsw', toggleGravel: function () {}, isMedianObj: false, mWalk: false, mWalkCls: 'pillsw', toggleMWalk: function () {}, isLotObj: false, isSolarObj: false, walk: false };
    var normAng = function (a) { a = ((a % 360) + 540) % 360 - 180; return Math.round(a); };
    var gS = selIsG ? clamp(Number(selObj.s) || 1, 0.5, 2) : 1;
    var GK = {}; Object.keys(GREEN_DEF).forEach(function (k) { GK[k] = GREEN_DEF[k].label; });
    var gk = selIsG ? (GK[selObj.kind] ? selObj.kind : 'tree') : 'tree';
    var edG = { s: gS, sText: Math.round(gS * 100) + '%', kindLabel: GK[gk], kindLower: GK[gk].toLowerCase() };
    var fieldB = function (field, isNum) {
      return function (e) {
        if (!selIsB) return;
        var val = e.target.value;
        if (isNum) { var n = parseFloat(val); if (!isFinite(n)) return; val = n; }
        var p = {}; p[field] = val;
        self.patchObj('b', sel.id, p);
      };
    };
    var fieldNum = function (t, field) {
      return function (e) { var n = parseFloat(e.target.value); if (!isFinite(n)) return; var p = {}; p[field] = n; self.patchObj(t, sel.id, p); };
    };

    var makeStageEd = function (owner, stages, steps) {
      stages = stages || []; steps = steps || [];
      return stages.map(function (sg, si) {
        var list = steps.filter(function (st) { return st.stageId === sg.id; });
        return {
          n: si + 1, name: sg.name, count: list.length, first: si === 0, last: si === stages.length - 1,
          rename: function (e) { self.renameStage(owner, sg.id, e.target.value); },
          up: function () { self.moveStage(owner, sg.id, -1); },
          down: function () { self.moveStage(owner, sg.id, 1); },
          remove: function () { self.removeStage(owner, sg.id); },
          addStep: function () { self.addStep(owner, sg.id); },
          rows: list.map(function (st, i) {
            return {
              n: (si + 1) + '.' + (i + 1), name: st.name, first: i === 0, last: i === list.length - 1,
              links: (st.links || []).map(function (l) {
                var bad = !!String(l.url || '').trim() && !safeUrl(l.url);
                return {
                  label: l.label, url: l.url, urlCls: 'inp sm' + (bad ? ' bad' : ''),
                  setLabel: function (e) { self.setLink(owner, st.id, l.id, { label: e.target.value }); },
                  setUrl: function (e) { self.setLink(owner, st.id, l.id, { url: e.target.value }); },
                  remove: function () { self.removeLink(owner, st.id, l.id); }
                };
              }),
              addLink: function () { self.addLink(owner, st.id); },
              rename: function (e) { self.renameStep(owner, st.id, e.target.value); },
              up: function () { self.moveStep(owner, st.id, -1); },
              down: function () { self.moveStep(owner, st.id, 1); },
              remove: function () { self.removeStep(owner, st.id); }
            };
          })
        };
      });
    };

    // usage counts across all maps
    var used = {};
    pack(d).maps.forEach(function (m) { m.buildings.forEach(function (b) { if (b.templateId) used[b.templateId] = (used[b.templateId] || 0) + 1; }); });
    var tplSelId = s.tplSel && tplById[s.tplSel] ? s.tplSel : (templates[0] ? templates[0].id : null);
    var tplCur = tplSelId ? tplById[tplSelId] : null;
    var tplRows = templates.map(function (t) {
      return { name: t.name || 'Untitled template', n: (t.steps || []).length, ns: (t.stages || []).length, used: used[t.id] || 0, cls: 'tplrow' + (t.id === tplSelId ? ' on' : ''), pick: function () { self.setState({ tplSel: t.id, confirmDelTpl: false }); } };
    });
    var sopStages = tplCur ? makeStageEd({ k: 't', id: tplCur.id }, tplCur.stages, tplCur.steps) : [];

    // which building the template picker / step editor targets
    var tgtB = null;
    if (isTrack && selInfo) tgtB = selInfo.b;
    if (isEdit && selObj && sel.t === 'b') tgtB = selObj;
    var bsStages = tgtB ? makeStageEd({ k: 'b', id: tgtB.id }, tgtB.stages, tgtB.steps) : [];
    var tplChoices = templates.map(function (t) {
      return { name: t.name || 'Untitled template', n: (t.steps || []).length, cls: 'tplbtn' + (tgtB && tgtB.templateId === t.id ? ' on' : ''), pick: function () { if (tgtB) self.applyTemplate(tgtB.id, t.id); } };
    });
    var tgtSum = tgtB ? this.tplSummary(tgtB, tplById) : { tplLabel: '', customized: false };

    var cmp = { rows: [], cols: [], matrix: [], ticks: [], tl: [], hasTl: false, noTl: true, todayLeft: 0, count: 0 };
    if (comparing) {
      var cInfos = selBs.map(function (o) { var f = null; infos.forEach(function (it) { if (it.b.id === o.id) f = it; }); return f; }).filter(function (x) { return !!x; });
      cmp.count = cInfos.length;
      cmp.rows = cInfos.map(function (it) {
        var st = STAT[it.status], b = it.b;
        return {
          code: b.code, name: b.name, pct: it.pct, roof: st.roof, statusLabel: st.label,
          stage: it.status === 'ready' ? 'All stages complete' : (it.curStage || 'Not started'),
          parts: it.split ? it.parts.map(function (x) { return x.p.name + ' ' + x.pct + '%'; }).join(' · ') : '',
          hasParts: it.split,
          ms: it.nextMs ? (it.nextMs.late ? 'Late: ' : '') + (it.nextMs.m.name || 'Milestone') + (it.nextMs.m.date ? ' · ' + fmtDay(it.nextMs.m.date) : '') : (it.ms.length ? 'All reached' : 'None set'),
          msColor: it.nextMs && it.nextMs.late ? '#B42318' : '#344054',
          focus: function () { self.focusBuilding(b.id); },
          remove: function () { self.toggleSel({ t: 'b', id: b.id }); },
          bRec: it.bi.phase ? money(it.bi.received) + ' / ' + money(it.bi.planned) : 'No phase',
          bCom: money(it.bi.ownCommitted), bPaid: money(it.bi.ownPaid),
          bLate: it.bi.overdue.length > 0, bOver: !!it.bi.phase && it.bi.over
        };
      });
      var colNames = [];
      cInfos.forEach(function (it) { it.stageProg.forEach(function (g) { if (colNames.indexOf(g.name) < 0) colNames.push(g.name); }); });
      cmp.cols = colNames.map(function (nm) { return { name: nm }; });
      cmp.matrix = cInfos.map(function (it) {
        return {
          code: it.b.code,
          cells: colNames.map(function (nm) {
            var g = null; it.stageProg.forEach(function (x) { if (x.name === nm) g = x; });
            if (!g || !g.total) return { text: '—', bg: 'transparent', color: '#98A2B3' };
            return { text: g.pct + '%', bg: g.pct === 100 ? '#DCEBE3' : g.pct > 0 ? '#E3EBF6' : '#F4F5F7', color: g.pct === 100 ? '#1E6B4E' : g.pct > 0 ? '#285A99' : '#667085' };
          })
        };
      });
      var dates = [today];
      cInfos.forEach(function (it) { it.ms.forEach(function (x) { if (x.m.date) dates.push(x.m.date); }); });
      cmp.hasTl = dates.length > 1; cmp.noTl = !cmp.hasTl;
      if (cmp.hasTl) {
        dates.sort();
        var d0 = dates[0], d1 = dates[dates.length - 1], span = Math.max(daysBetween(d0, d1), 30);
        var pad = Math.round(span * 0.06), start = d0, total = span + 2 * pad;
        var pos = function (dt) { return r1((daysBetween(start, dt) + pad) / total * 100); };
        cmp.todayLeft = pos(today);
        var q = d0.split('-'), y = +q[0], mo = +q[1], months = Math.ceil(total / 30.4), stepM = Math.max(1, Math.ceil(months / 6));
        for (var k = 0; k < 14; k++) {
          var mm = mo + k * stepM, yy = y + Math.floor((mm - 1) / 12), m2 = ((mm - 1) % 12) + 1;
          var ds = yy + '-' + (m2 < 10 ? '0' : '') + m2 + '-01';
          var lp = pos(ds);
          if (lp > 100) break;
          if (lp >= 0) cmp.ticks.push({ left: lp, label: new Date(yy, m2 - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }) });
        }
        cmp.tl = cInfos.map(function (it) {
          return {
            code: it.b.code,
            dots: it.ms.filter(function (x) { return !!x.m.date; }).map(function (x) {
              var stt = x.reached ? 'reached' : x.late ? 'late' : 'upcoming';
              return { left: pos(x.m.date), cls: 'msdot tl' + (x.reached ? ' done' : x.late ? ' late' : ' next'), tip: (x.m.name || 'Milestone') + ' · ' + fmtDay(x.m.date) + ' · ' + stt };
            })
          };
        });
      }
    }

    var zcN = this.selList().length, zcPick = isEdit && !this.trTab();
    var zcMsg = !s.zc ? ['', ''] : s.zc.st === 'z' ? ['Z', 'Press Enter to start Zoom.']
      : s.zc.st === 'opt' ? (s.zc.ch ? ['Zoom ' + { w: 'window (W).', o: 'object (O).', e: 'to the whole map (E).' }[s.zc.ch], 'Press Enter.'] : ['Zoom:', 'type W (window), O (object) or E (whole map), then Enter. Or just draw a window.'])
      : s.zc.st === 'win' ? ['Zoom window:', 'drag a box around the area, or click two opposite corners.']
      : ['Zoom object:', !zcPick ? 'click an object on the map.' : zcN ? zcN + (zcN === 1 ? ' object' : ' objects') + ' picked. Press Enter to zoom, or pick more.' : 'click objects or draw a box around them, then press Enter.'];
    var toolHint = '\nZ, Enter, W, Enter: zoom to a window you draw\nZ, Enter, O, Enter: zoom to the selected objects\nHand tool (H) or hold Space: drag to pan\nSelect tool (V): back to normal';
    var TL = this.toolVals(isEdit), FL = this.fileVals(), canMap = this.can('map'), canLayers = this.can('layers'), canTrack = this.can('track'), canBudget = this.can('budget'), canBuild = this.can('build'), inLayers = isEdit && this.area() === 'layers', SQ = this.sugVals(isEdit), inSug = SQ.area;
    var selKind = !selObj ? '' : sel.t === 'b' ? 'Building · ' + selObj.type : sel.t === 'r' ? edR.kindLabel : sel.t === 'g' ? 'Plant' : sel.t === 'k' ? 'Sky bridge' : 'Moving ' + (selObj.kind === 'person' ? 'person' : 'car');
    var selTitle = selMulti ? selL.length + ' objects' : !selObj ? '' : sel.t === 'b' ? (selObj.name || selObj.code || 'Building') : sel.t === 'g' ? edG.kindLabel : sel.t === 'r' ? edR.kindLabel : sel.t === 'k' ? 'Sky bridge' : 'Moving ' + (selObj.kind === 'person' ? 'person' : 'car');
    var hint = inSug ? 'Pick something on the left, then click where it is\nDrag to rotate · Right-drag to pan · Scroll to zoom to the cursor' : inLayers ? 'Pick a tool on the left, then click on the map\nClick a line on the map to change it, and drag its round points\nEnter finishes a line · Backspace takes back a point · Esc cancels\nDrag to rotate · Right-drag to pan · Scroll to zoom to the cursor' : isEdit ? 'Drag an object to move it\nDrag right: select what is fully inside the box\nDrag left: select anything the box touches\nShift-click or Shift-drag adds to the selection\nArrow keys nudge the selection\nCtrl/Cmd + C, V, D: copy, paste (click where), duplicate\nCtrl/Cmd + Z: undo · Shift + Ctrl/Cmd + Z or Ctrl + Y: redo\nAlt-drag to rotate · Right-drag to pan\nScroll to zoom to the cursor · + and − zoom to the selection'
      : isTrack ? (focusId ? 'Click another building to jump to it\nShift-click buildings to compare them\nDrag to rotate · Scroll to zoom to the cursor · + and − zoom to the selection' : 'Click a building to zoom in and update it\nShift-click buildings to compare them\nDrag to rotate · Shift-drag to pan\nScroll to zoom to the cursor · + and − zoom to the selection')
      : 'Drag to rotate and tilt\nShift-drag to pan\nScroll to zoom to the cursor · + and − zoom to the selection';
    hint += toolHint;
    var isReal = this.lookNow() === 'real';
    if (isReal) {
      this._realIn = {
        cam: { panX: r1(v.panX), panY: r1(v.panY), panZ: r1(v.panZ || 0), zoom: Number(v.zoom.toFixed(4)), tilt: r1(v.tilt), rot: r1(v.rot), gLeft: -mapW / 2, gTop: -mapD / 2 },
        scene: {
          mapW: mapW, mapD: mapD, ground: d.ground,
          blds: blds.map(function (b) { return { id: b.id, left: b.left, top: b.top, w: b.w, d: b.d, h: b.h, tk: b.tk, fl: b.fl, bst: b.bst, ring: b.roof, dim: b.op < 1, logos: b.rawLogos }; }),
          roads: roads, art: this.roadArtFor(d), greens: d.greens.map(function (g) { return { id: g.id, x: g.x, y: g.y, kind: g.kind || 'tree', s: clamp(Number(g.s) || 1, 0.5, 2), fx: !!g.fx, fz: !!g.fz }; }), bridges: bridges
        }
      };
    } else this._realIn = null;
    var lgB = selIsB ? selObj : null, lgList = lgB ? (lgB.logos || []) : [];
    var logoRows = lgList.map(function (lg, i) {
      var open = s.logoOpen === lg.id, fName = (LOGO_FACES.filter(function (f) { return f[0] === lg.face; })[0] || ['', ''])[1];
      var pName = (LOGO_POS_LIST.filter(function (p) { return p[0] === lg.pos; })[0] || ['', ''])[1];
      var isRoof = lg.face === 'roof', set = function (patch) { self.patchLogo(lgB.id, lg.id, patch); };
      var numIn = function (key, lo, hi) { return function (e) { var n = parseFloat(e.target.value); if (!isFinite(n)) return; var o = {}; o[key] = clamp(Math.round(n), lo, hi); set(o); }; };
      return {
        id: lg.id, src: lg.src, open: open, cls: 'lgrow' + (open ? ' open' : ''),
        title: 'Logo ' + (i + 1), summary: (isRoof ? 'Roof' : fName + ' wall') + ' · ' + pName.toLowerCase() + ' · ' + lg.size + '%',
        toggleLabel: open ? 'Done' : 'Edit', removeLabel: 'Remove logo ' + (i + 1),
        toggle: function () { self.setState({ logoOpen: open ? '' : lg.id }); },
        remove: function () { self.removeLogo(lgB.id, lg.id); if (open) self.setState({ logoOpen: '' }); },
        faces: LOGO_FACES.map(function (f) { return { label: f[1], on: lg.face === f[0], cls: 'tab' + (lg.face === f[0] ? ' on' : ''), pick: function () { set({ face: f[0] }); } }; }),
        spots: LOGO_POS_LIST.map(function (p) { return { label: p[1], on: lg.pos === p[0], cls: lg.pos === p[0] ? 'on' : '', pick: function () { set({ pos: p[0] }); } }; }),
        posHint: isRoof ? 'Seen from above, with north at the top.' : 'Seen from outside, facing the ' + fName.toLowerCase() + ' wall.',
        size: lg.size, sizeLabel: 'Size: ' + lg.size + '% of the ' + (isRoof ? "roof's" : "wall's") + ' width',
        setSize: numIn('size', 5, 90), ox: lg.ox, oy: lg.oy, setOx: numIn('ox', -50, 50), setOy: numIn('oy', -50, 50)
      };
    });
    return {
      isReal: isReal, isCurLook: !isReal, isDay: s.light !== 'dusk', isDusk: s.light === 'dusk',
      lookCurCls: isReal ? '' : 'on', lookRealCls: isReal ? 'on' : '',
      lightDayCls: s.light !== 'dusk' ? 'on' : '', lightDuskCls: s.light === 'dusk' ? 'on' : '',
      setLookCur: function () { self.setLook({ look: 'current' }); },
      setLookReal: function () { self._realTries = 0; self.markOpening(d.activeMapId); self.setLook({ look: 'real', realErr: false }); },
      setLightDay: function () { self.setLook({ light: 'day' }); },
      setLightDusk: function () { self.setLook({ light: 'dusk' }); },
      realErr: !!s.realErr,
      bigAsk: s.bigAsk ? { text: '"' + s.bigAsk.name + '" is a large map (' + s.bigAsk.w + ' × ' + s.bigAsk.d + ' m, about ' + s.bigAsk.n + ' objects). It may be slow on this device.', open: function () { self.switchMap(s.bigAsk.id, true); }, cancel: function () { self.setState({ bigAsk: null }); } } : null,
      lookNote: false, flatRoads: this.flatOn(), rdShow: !isReal && !this.flatOn(), rdPaint: isReal || this.flatOn() ? [] : this.roadPaintFor(d), openNote: s.openNote || '', closeOpenNote: function () { self.setState({ openNote: '' }); },
      logoRows: logoRows, canAddLogo: !!lgB && lgList.length < 8,
      demoLogoOn: !!lgB && (s.demoLogos || []).length > 0, lgPickShow: !!lgB && !!s.lgPickOpen && (s.demoLogos || []).length > 0, lgPickOpen: !!s.lgPickOpen,
      toggleLgPick: function () { self.setState({ lgPickOpen: !s.lgPickOpen }); },
      demoLogoItems: (s.demoLogos || []).map(function (it) { return { name: it.name, url: it.url, label: 'Add ' + it.name, pick: function () { if (lgB) self.addDemoLogo(lgB.id, it); } }; }), logoMsgOn: !!s.logoMsg && !!lgB, logoMsg: s.logoMsg || '',
      addLogo: function (e) { var f = e.target.files && e.target.files[0]; if (lgB) self.addLogoFile(lgB.id, f); try { e.target.value = ''; } catch (err) {} },
      onKey: this.onKey,
      mapName: mapName, mapTabs: mapTabs, mapPct: (mapTabs.filter(function (m) { return m.on; })[0] || { pct: 0 }).pct,
      ddMapOpen: s.dd === 'map', toggleDDMap: function () { self.setState({ dd: self.state.dd === 'map' ? null : 'map' }); },
      addMapBlank: function () { self.addMap(false); },
      addMapDup: function () { self.addMap(true); },
      renameMap: function (e) { self.renameMap(e.target.value); },
      onlyOneMap: d.maps.length < 2, canAskDelMap: d.maps.length > 1 && !s.confirmDelMap, confirmDelMap: d.maps.length > 1 && !!s.confirmDelMap,
      askDelMap: function () { self.setState({ confirmDelMap: true }); },
      cancelDelMap: function () { self.setState({ confirmDelMap: false }); },
      doDelMap: function () { self.deleteMap(); },
      guidesX: guidesX, guidesY: guidesY, gridBg: gridBg,
      snapVal: String(snapN), setSnap: function (e) { self.setState({ snap: Number(e.target.value) || 0 }); },
      smartOn: !!s.smart, toggleSmart: function (e) { keepSnap({ smart: !!e.target.checked }); self.setState({ smart: !!e.target.checked }); },
      sizePct: s.sizePct, sizeNote: (s.sizeNote && s.sizeFor === (selMulti ? this.selKey() : '')) ? s.sizeNote : '', sizeText: 'Each object grows or shrinks around its own centre. 100% keeps today\'s size, 50% halves it, 200% doubles it.',
      setSizePct: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) self.setState({ sizePct: clamp(Math.round(n), 10, 1000) }); },
      sizeApply: function () { self.scaleSel(s.sizePct); }, sizeDown: function () { self.scaleSel(90, '10% smaller'); }, sizeUp: function () { self.scaleSel(110, '10% larger'); },
      mirrorX: function () { self.mirrorSel('x'); }, mirrorY: function () { self.mirrorSel('y'); },
      canMirror1: !!selObj && sel.t !== 'k',
      mirrorHint: selMulti ? 'Flips the selected objects across the middle of the selection. Logo pictures keep reading the right way round.' : 'Flips this object where it stands. Logo pictures keep reading the right way round.',
      selMulti: selMulti, selCount: selL.length, cantDist: selL.length < 3, al: al,
      bridges: bridges, selIsK: selIsK, edK: edK,
      edBridge: {
        level: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsK) return; self.patchObj('k', sel.id, { level: clamp(Math.round(n), 1, edK.maxLevel) }); },
        w: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsK) return; self.patchObj('k', sel.id, { w: clamp(n, 6, 60) }); },
        off: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsK) return; self.patchObj('k', sel.id, { off: clamp(Math.round(n), -edK.maxOff, edK.maxOff) }); },
        nudgeM10: (function (dlt) { return function () { if (selIsK) self.patchObj('k', sel.id, { off: clamp(Math.round(edK.off + dlt), -edK.maxOff, edK.maxOff) }); }; })(-10), nudgeM1: (function (dlt) { return function () { if (selIsK) self.patchObj('k', sel.id, { off: clamp(Math.round(edK.off + dlt), -edK.maxOff, edK.maxOff) }); }; })(-1), nudgeP1: (function (dlt) { return function () { if (selIsK) self.patchObj('k', sel.id, { off: clamp(Math.round(edK.off + dlt), -edK.maxOff, edK.maxOff) }); }; })(1), nudgeP10: (function (dlt) { return function () { if (selIsK) self.patchObj('k', sel.id, { off: clamp(Math.round(edK.off + dlt), -edK.maxOff, edK.maxOff) }); }; })(10),
        centre: function () { if (selIsK) self.patchObj('k', sel.id, { off: 0 }); },
        another: function () { if (selIsK) self.addBridgeBetween(selObj.a, selObj.b, selObj); }
      },
      addBridge: function () { self.addBridge(); },
      canBridge: selL.length === 2 && selL[0].t === 'b' && selL[1].t === 'b',
      typeOpts: typeOpts, ddTypeOpen: ddOpen === 'type', typeBtnCls: 'ddbtn' + (ddOpen === 'type' ? ' open' : ''),
      edTypeSw: 'tysw ty-' + (TYPE_KEY[curType] || 'sup'),
      toggleDDType: function () { self.setState({ dd: self.state.dd === 'type' ? null : 'type' }); },
      snapOpts: snapOpts, snapLabel: snapLabel, ddSnapOpen: ddOpen === 'snap', snapBtnCls: 'ddbtn' + (ddOpen === 'snap' ? ' open' : ''),
      toggleDDSnap: function () { self.setState({ dd: self.state.dd === 'snap' ? null : 'snap' }); },
      closeDD: function () { self.setState({ dd: null }); },
      selPos: selObj ? { x: selObj.x, y: selObj.y } : { x: 0, y: 0 },
      setPosX: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selObj) return; self.patchObj(sel.t, sel.id, { x: clamp(n, 0, mapW) }); },
      setPosY: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selObj) return; self.patchObj(sel.t, sel.id, { y: clamp(n, 0, mapD) }); },
      mode: mode, fontCls: fontCls, motionCls: animOn ? '' : 'still', isPresent: isPresent, isTrack: isTrack, isEdit: isEdit,
      nt: this.inVals(), tl: TL, fl: FL, role: s.role, roleOpts: ROLE_LIST.map(function (r) { return { id: r[0], label: r[1] }; }), roleTip: 'Working as ' + (ROLE_LIST.filter(function (r) { return r[0] === s.role; })[0] || ['', ''])[1], pickRole: function (e) { self.setRole(e.target.value); },
      canMap: canMap, canLayers: canLayers, canBudget: canBudget, canBuild: canBuild, canSteps: this.can('steps'), noBudget: !canBudget, noBuild: !canBuild, hasLookText: !(canBudget && canBuild), lookText: canBudget ? 'You can change this building’s budget, requests and orders. Progress and milestones are the construction team’s work.' : canBuild ? 'You can change this building’s progress, milestones and blocked flag. The budget is the budget team’s work, and admins change the steps.' : 'You can look at this building’s progress and budget. The construction team, the budget team and admins change them.', sq: SQ, notSug: !inSug, inMapArea: isEdit && !inLayers && !inSug, inLayerArea: inLayers,
      segMap: 'seg' + (isEdit && !inLayers && !inSug ? ' on' : ''), segLayers: 'seg' + (inLayers ? ' on' : ''),
      goMap: function () { self.goArea('map'); }, goLayers: function () { self.goArea('layers'); },
      saveBad: !!s.saveBad, saveCls: 'savest' + (s.saveBad ? ' bad' : ''), saveText: s.saveBad ? 'Not saved' : s.savedAt ? 'Saved ' + new Date(s.savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Updated ' + fmtStamp(d.updatedAt),
      viewOpen: !!s.viewOpen, toggleView: function () { self.setState({ viewOpen: !self.state.viewOpen, hintOpen: false }); },
      histEdit: isEdit && !inSug, histTrack: isTrack && canTrack, histAny: !!(s.histU || s.histR),
      hasSel: !!selObj || selMulti, selTitle: selTitle, selSub: selMulti ? 'Picked together' : selKind === selTitle ? '' : selKind, hasPos: !!selObj && sel.t !== 'k',
      canUnlock: TL.hasBar && TL.bar.canLock, canCopy: selL.some(function (o) { return o.t !== 'k'; }), clipReady: !!this.clip,
      trackHint: canBuild ? 'Select a building on the map or in this list to update its construction progress.' : canBudget ? 'Select a building on the map or in this list to change its purchase requests and orders. Phases and tranches are under Phases.' : 'Select a building on the map or in this list to see its progress and budget.',
      segPresent: 'seg' + (isPresent ? ' on' : ''), segTrack: 'seg' + (isTrack ? ' on' : ''),
      setPresent: function () { self.setMode('present'); },
      setTrack: function () { self.setMode('track'); },
      nBuildings: total, isSample: !!d.sample,

      onDown: this.onDown, onMove: this.onMove, onUp: this.onUp,
      noMenu: function (e) { e.preventDefault(); },
      stop: function (e) { e.stopPropagation(); },
      noop: function () {},
      camTf: this.camCss(v),
      gLeft: -mapW / 2, gTop: -mapD / 2, mapW: mapW, mapD: mapD,
      // paved ground lies under the roads' drawing, everything else on top of it
      paved: this.flatOn() && !isEdit ? [] : roads.filter(function (r) { return r.isYard || r.isLot || r.isSolar; }), roads: this.flatOn() && !isEdit ? [] : roads.filter(function (r) { return !(r.isYard || r.isLot || r.isSolar); }), blds: blds, greens: greens, labels: labels,
      compassTf: 'rotate(' + r1(v.rot + ((d.geo && d.geo.north) || 0)) + 'deg)',
      hint: hint,
      zoomIn: function () { self.zoomBy(1.2); },
      backToCampus: function () { self.backToCampus(); },
      zoomOut: function () { self.zoomBy(1 / 1.2); },
      topView: function () { if (focusId) self.setState({ sel: null }); self.fitView({ rot: 0, tilt: 0 }); },
      resetView: function () { if (focusId) self.setState({ sel: null }); self.fitView(); },
      faceNorth: function () { var cv = self.state.view, nn = (self.state.data.geo && self.state.data.geo.north) || 0; var pv = self.camPivot(cv); self.animateTo(self.camTurn(cv, pv, -nn, cv.tilt), 500, pv); },

      showKpi: leftOn && (isPresent || (isTrack && !focusId)), showBack: !!focusId || comparing, focusCode: selB.code, readiness: readiness, segs: segs, tiles: tiles,
      filterHint: s.filter && KS[s.filter] ? 'Showing ' + KS[s.filter].label.toLowerCase() + ' only. Click again to show all.' : 'Click a status to highlight it on the map.',
      kpiTitle: isOv ? 'Campus overview' : isBud ? 'Campus IT budget' : 'Campus IT readiness',
      isOv: isOv, notOv: !isOv, headline: headline, kpiCls: 'card kpi' + (isOv ? ' wide' : ''), tileCols: isOv ? 3 : 2,
      viewOvCls: isOv ? 'on' : '', showOvBtn: isPresent,
      setViewOv: function () { self.setState({ presView: 'overview', filter: null }); try { window.localStorage.setItem('campus-it-readiness:viewP', 'overview'); } catch (e) {} },
      attnTotal: attnTotal, attnCut: attnCut, attnMore: attnCut ? 'Show all ' + attnTotal : '', attnLess: isPresent && !!s.attnAll && attnTotal > 5,
      showAllAttn: function () { self.setState({ attnAll: true }); }, showTopAttn: function () { self.setState({ attnAll: false }); },
      attnCountText: attnCut ? 'Top 5 of ' + attnTotal : String(attnTotal),
      listTabs: listTabs, tabBuildings: listTab === 'buildings', tabUnpaid: listTab === 'unpaid', tabPhases: listTab === 'phases',
      unpaid: unpaid, phCards: phCards, noPhases: noPhases, addPhase: function () { self.addPhase(); },
      kpiNum: isBud ? (cB.planned ? Math.round(cB.received / cB.planned * 100) : 0) : readiness,
      kpiSub: isBud ? 'of planned budget received' : 'of construction steps complete',
      isBud: isBud, isSop: !isBud && !isOv,
      viewSopCls: !isBud && !isOv ? 'on' : '', viewBudCls: isBud ? 'on' : '',
      setViewSop: function () { if (isPresent) { self.setState({ presView: 'sop', filter: null }); try { window.localStorage.setItem('campus-it-readiness:viewP', 'sop'); } catch (e) {} return; } self.setState({ mapView: 'sop', filter: null }); try { window.localStorage.setItem('campus-it-readiness:view', 'sop'); } catch (e) {} },
      setViewBud: function () { if (isPresent) { self.setState({ presView: 'budget', filter: null }); try { window.localStorage.setItem('campus-it-readiness:viewP', 'budget'); } catch (e) {} return; } self.setState({ mapView: 'budget', filter: null }); try { window.localStorage.setItem('campus-it-readiness:view', 'budget'); } catch (e) {} },
      showAttention: leftOn && isPresent && attention.length > 0, attention: attention, attnCount: attention.length,

      showPanel: !isPresent, panelLabel: mode === 'inside' ? 'Inside buildings' : inSug ? 'Suggestions' : inLayers ? 'Traffic and routes' : isEdit ? 'Edit map' : 'Building progress',
      trackList: isTrack && !selInfo && !comparing, trackDetail: isTrack && !!selInfo,
      showSplit: selIsB && (selObj.type === 'Fab' || (selObj.parts || []).length > 1),
      isSplit: selIsB && (selObj.parts || []).length > 1,
      splitParts: selIsB ? (selObj.parts || []).map(function (p) { return { name: p.name, rename: function (e) { self.renamePart(selObj.id, p.id, e.target.value); } }; }) : [],
      splitIsEw: selIsB && selObj.splitDir !== 'ns', splitIsNs: selIsB && selObj.splitDir === 'ns',
      splitEwCls: 'tab' + (selIsB && selObj.splitDir !== 'ns' ? ' on' : ''), splitNsCls: 'tab' + (selIsB && selObj.splitDir === 'ns' ? ' on' : ''),
      setSplitEw: function () { if (selIsB) self.patchObj('b', selObj.id, { splitDir: 'ew' }); },
      setSplitNs: function () { if (selIsB) self.patchObj('b', selObj.id, { splitDir: 'ns' }); },
      splitHint: selIsB ? (selObj.splitDir === 'ns'
        ? 'Dividing line runs north–south: ' + ((selObj.parts || [])[0] || {}).name + ' is the west half, ' + ((selObj.parts || [])[1] || {}).name + ' the east half.'
        : 'Dividing line runs east–west: ' + ((selObj.parts || [])[0] || {}).name + ' is the south half, ' + ((selObj.parts || [])[1] || {}).name + ' the north half.') : '',
      edNonIT: selIsB && !!selObj.nonIT,
      toggleNonIT: function (e) { if (selIsB) self.patchObj('b', selObj.id, { nonIT: !!e.target.checked }); },
      toggleSplit: function (e) { if (selIsB) self.setSplit(selObj.id, !!e.target.checked); },
      listRows: listRows, selB: selB, selStages: selStages, partTabs: partTabs, selParts: selParts, tr: tr, ms: ms,
      curPartName: curPart ? curPart.p.name : '', curPartDone: curPart ? curPart.doneN : 0,
      comparing: comparing, cmp: cmp, bud: bud,
      campusBudget: cB.planned > 0 && !isOv, campusBudgetText: money(cB.received) + ' of ' + money(cB.planned) + ' received · ' + money(cB.committed) + ' on POs · ' + money(cB.paid) + ' paid',
      panelCls: 'panel' + (isEdit && s.editTab === 'sop' ? ' xwide' : (isTrack ? ' wide' : '')) + (pW ? ' custom' : ''),
      panelStyle: pW ? '--pw: ' + pW + 'px' : '',
      gripCls: 'pgrip' + (s.gripOn ? ' on' : ''),
      gripDown: function (e) {
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {}
        self._grip = { kind: pKind };
        self.setState({ gripOn: true });
      },
      gripMove: function (e) {
        var g = self._grip; if (!g) return;
        var host = e.currentTarget.parentElement, r = host ? host.getBoundingClientRect() : { right: window.innerWidth || 1400 };
        var w = Math.round(clamp(r.right - e.clientX, PANEL_MIN, panelMax()));
        g.w = w;
        var pw = Object.assign({}, self.state.panelW); pw[g.kind] = w;
        self.setState({ panelW: pw });
      },
      gripUp: function () {
        var g = self._grip; if (!g) return;
        self._grip = null;
        var pw = Object.assign({}, self.state.panelW); if (g.w) pw[g.kind] = g.w;
        self.setState({ gripOn: false, panelW: pw });
        try { window.localStorage.setItem('campus-it-readiness:panelW', JSON.stringify(pw)); } catch (x) {}
      },
      gripReset: function () {
        var pw = Object.assign({}, self.state.panelW); delete pw[pKind];
        self.setState({ panelW: pw });
        try { window.localStorage.setItem('campus-it-readiness:panelW', JSON.stringify(pw)); } catch (x) {}
      },
      clearSel: function () { self.backToCampus(); },

      tabIsLayout: !inSug && s.editTab !== 'sop' && s.editTab !== 'traffic' && s.editTab !== 'parking' && s.editTab !== 'ground', tabIsSop: s.editTab === 'sop',
      tabLayoutCls: 'tab' + (s.editTab !== 'sop' && s.editTab !== 'traffic' && s.editTab !== 'parking' && s.editTab !== 'ground' ? ' on' : ''), tabSopCls: 'tab' + (s.editTab === 'sop' ? ' on' : ''),
      tabLayout: function () { self.setState({ editTab: 'layout', trTool: null, trDraft: null }); },
      tabSop: function () { self.setState({ editTab: 'sop', sel: null, extra: [], placing: null, fly: '', trTool: null, trDraft: null }); },
      selNone: !selObj && !selMulti, selIsB: selIsB, selIsR: selIsR, selIsG: selIsG,
      edB: edB, edR: edR, edG: edG,
      ed: { code: fieldB('code'), name: fieldB('name'), type: fieldB('type'), owner: fieldB('owner'), target: fieldB('target'), w: fieldB('w', true), d: fieldB('d', true), floors: fieldB('floors', true) },
      edRoad: {
        w: fieldNum('r', 'w'), d: fieldNum('r', 'd'),
        diam: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsR) return; n = clamp(n, 40, 600); var pr = { w: n, d: n }; if (Number(selObj.inner) > 0) pr.inner = Math.min(Number(selObj.inner), n - 20); self.patchObj('r', sel.id, pr); },
        inner: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsR) return; self.patchObj('r', sel.id, { inner: clamp(Math.round(n), 10, Math.max(10, (Number(selObj.w) || 30) - 20)) }); },
        ang: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsR) return; self.patchObj('r', sel.id, { ang: normAng(n) }); },
        cw: function () { if (selIsR) self.patchObj('r', sel.id, { ang: normAng(edR.ang + 15) }); },
        ccw: function () { if (selIsR) self.patchObj('r', sel.id, { ang: normAng(edR.ang - 15) }); },
        cw1: function () { if (selIsR) self.patchObj('r', sel.id, { ang: normAng(edR.ang + 1) }); },
        rad: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsR) return; n = clamp(Math.round(n), 20, 1500); self.patchObj('r', sel.id, { w: 2 * n + edR.cw }); },
        cwid: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsR) return; n = clamp(Math.round(n), 6, 120); self.patchObj('r', sel.id, { d: n, w: 2 * Math.max(edR.rad, n / 2 + 6) + n }); },
        sweep: function (e) { var n = parseFloat(e.target.value); if (!isFinite(n) || !selIsR) return; self.patchObj('r', sel.id, { sweep: clamp(Math.round(n), 15, 270) }); },
        ccw1: function () { if (selIsR) self.patchObj('r', sel.id, { ang: normAng(edR.ang - 1) }); },
        lnA: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && rLn) self.setRoadLanes(sel.id, { nA: n }); },
        lnB: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && rLn) self.setRoadLanes(sel.id, { nB: n }); },
        incA: function () { if (rLn) self.setRoadLanes(sel.id, { nA: rLn.nA + 1 }); }, decA: function () { if (rLn) self.setRoadLanes(sel.id, { nA: rLn.nA - 1 }); },
        incB: function () { if (rLn) self.setRoadLanes(sel.id, { nB: rLn.nB + 1 }); }, decB: function () { if (rLn) self.setRoadLanes(sel.id, { nB: rLn.nB - 1 }); },
        toggleMed: function () { if (rLn) self.setRoadLanes(sel.id, { median: !selObj.median }); },
        toggleWalk: function () { if (rLn) self.patchObj('r', sel.id, { medianWalk: !selObj.medianWalk }); },
        wpA: function () { self.patchObj('r', sel.id, { walkPos: 'a' }); },
        wpB: function () { self.patchObj('r', sel.id, { walkPos: 'b' }); },
        wpL: function () { self.patchObj('r', sel.id, { walkPos: /^(East|South)$/.test(rLn ? rSd.a : roadSides(selObj).a) ? 'b' : 'a' }); },
        wpR: function () { self.patchObj('r', sel.id, { walkPos: /^(East|South)$/.test(rLn ? rSd.a : roadSides(selObj).a) ? 'a' : 'b' }); },
        wpMid: function () { self.patchObj('r', sel.id, { walkPos: undefined }); },
        walkW: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && n > 0) self.patchObj('r', sel.id, { walkW: r1(n) }); },
        stallW: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && n > 0) self.patchObj('r', sel.id, { stallW: r1(n) }); },
        stallD: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && n > 0) self.patchObj('r', sel.id, { stallD: r1(n) }); },
        lineW: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && n > 0) self.patchObj('r', sel.id, { lineW: r1(n) }); },
        stallAng: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) self.patchObj('r', sel.id, { stallAng: Math.round(clamp(n, 30, 90)) }); },
        panD: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && n > 0) self.patchObj('r', sel.id, { panD: r1(n) }); },
        panGap: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && n >= 0) self.patchObj('r', sel.id, { panGap: r1(n) }); },
        panReset: function () { self.patchObj('r', sel.id, { panD: undefined, panGap: undefined }); },
        toggleOneRow: function () { var one = Number(selObj.rows) === 1; self.patchObj('r', sel.id, { rows: one ? undefined : 1, rowSide: undefined, stallD: undefined }); },
        toggleRowSide: function () { self.patchObj('r', sel.id, { rowSide: selObj.rowSide === 'b' ? undefined : 'b' }); },
        stallReset: function () { self.patchObj('r', sel.id, { stallW: undefined, stallD: undefined, lineW: undefined, stallAng: undefined }); },
        hA: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && rLn) self.setRoadHeight(sel.id, 'a', n); }, hB: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && rLn) self.setRoadHeight(sel.id, 'b', n); },
        medW: function (e) { var n = parseFloat(e.target.value); if (isFinite(n) && rLn) self.setRoadLanes(sel.id, { medW: n }); }
      },
      edGreen: { s: fieldNum('g', 's') },
      // the picked road's heights, written at its two ends
      htTags: rLn && rHt.hi ? (function () {
        var es = rNet.edges.filter(function (e) { return e.id === sel.id; }); if (!es.length) return [];
        var f = es[0], l = es[es.length - 1];
        return [[f, Math.min(24, f.L * 0.2), rHt.a], [l, l.L - Math.min(24, l.L * 0.2), rHt.b]].map(function (q) { var p = netPt(rNet, q[0], q[1]); return { x: r1(p.x), y: r1(p.y), t: q[2] + ' m', tf: 'translateZ(' + (isReal ? r1(q[2] * U_PER_M + 6) : 6) + 'px) ' + billTf + ' scale(' + r1(clamp(1 / Math.max(v.zoom, 0.1), 0.5, 8) * 100) / 100 + ')' }; });
      })() : [],
      movers: movers, netCars: netCars, selIsM: selIsM,
      // the car that is picked or followed: a ring around it, its area, and the area being drawn
      carRing: netCars.filter(function (c) { return c.id === (s.follow || (selIsM ? sel.id : '')); }),
      carAreas: (isEdit && s.carBox ? (s.carBox.box ? [s.carBox.box] : []) : isEdit && selIsM && edM.area ? [edM.area] : []).map(function (a) { return { left: r1(a.x - a.w / 2), top: r1(a.y - a.d / 2), w: a.w, d: a.d, bw: r1(clamp(2 / v.zoom, 0.7, 12)) }; }),
      carBoxOn: isEdit && !!s.carBox, carBoxHead: s.carBox && s.carBox.bad ? 'No road runs through that box.' : 'Car area:', carBoxText: s.carBox && s.carBox.bad ? 'Drag it around at least 20 m of road.' : 'drag a box around the roads the car should stay on.', carBoxCancel: function () { self.setState({ carBox: null }); },
      folOn: !!s.follow && !(isEdit && s.carBox), folColor: ((d.movers || []).filter(function (m) { return m.id === s.follow; })[0] || {}).color || '#2F5D9C', folStop: function () { self.followStop(); },
      edMv: {
        title: edM.kind === 'person' ? 'Person' : 'Car', isCar: edM.kind !== 'person', isPerson: edM.kind === 'person', len: edM.len, ang: Number(edM.ang) || 0,
        speeds: segs3(edM.speed || 'normal', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], function (v) { mvPatch({ speed: v }); }),
        dirs: segs3(edM.rev ? 'rev' : 'fwd', [['fwd', 'Forward'], ['rev', 'Reverse']], function (v) { mvPatch({ rev: v === 'rev' }); }),
        colors: CAR_COLORS.map(function (c) { return { c: c, on: edM.color === c, cls: 'cswatch' + (edM.color === c ? ' on' : ''), pick: function () { mvPatch({ color: c }); }, label: 'Car colour ' + c }; }),
        setLen: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) mvPatch({ len: clamp(n, 20, 4000) }); },
        setAng: function (e) { var n = parseFloat(e.target.value); if (isFinite(n)) mvPatch({ ang: normAng(n) }); },
        cw: function () { mvPatch({ ang: normAng((Number(edM.ang) || 0) + 15) }); },
        ccw: function () { mvPatch({ ang: normAng((Number(edM.ang) || 0) - 15) }); },
        hint: edM.kind === 'person' ? 'Drag the dashed path to move it. People walk back and forth on it.' : netCars.some(function (c) { return c.id === edM.id; }) ? 'The dashed path is where it starts: drag it to another road. Click a moving car to pick it.' : 'Drag the dashed path to move it. On a road, the car drives on from there along all the roads.',
        onRoad: netCars.some(function (c) { return c.id === edM.id; }), offRoad: !netCars.some(function (c) { return c.id === edM.id; }),
        fol: s.follow === edM.id, folLabel: s.follow === edM.id ? 'Stop following' : 'Follow', toggleFol: function () { if (self.state.follow === edM.id) self.followStop(); else self.follow(edM.id); },
        hasArea: !!edM.area, areaLabel: edM.area ? 'Draw the area again' : 'Keep it in an area', drawArea: function () { self.areaDraw(edM.id); }, noArea: function () { mvPatch({ area: undefined }); },
        areaText: !edM.area ? '' : !rNet.edges.length || !netArea(rNet, edM.area).ok ? 'No road runs through its area any more, so it drives everywhere.' : 'It stays in its area of ' + Math.round(toM(edM.area.w)) + ' × ' + Math.round(toM(edM.area.d)) + ' m, and turns round at the edge.',
        snap: function () { if (!selIsM) return; var sn = self.roadLane(selObj.x, selObj.y, !!selObj.rev); if (sn) mvPatch(sn); }
      },
      bstates: selIsB ? segs3(selObj.bstate || 'built', [['construction', 'Under construction'], ['built', 'Built'], ['operation', 'In operation']], function (v) { self.patchObj('b', sel.id, { bstate: v }); }) : [],
      bstateHint: selIsB ? ((selObj.bstate === 'construction') ? 'Shows a crane and workers on site.' : (selObj.bstate === 'operation') ? (selObj.type === 'Fab' ? 'Shows wafers moving through the fab.' : selObj.type === 'Office' ? 'Shows people working inside.' : 'Shown as a normal working building.') : 'Building is finished but not in use yet.') : '',
      rotateSel: function () { self.rotateSel(); },
      deleteSel: function () { self.deleteSel(); },
      setMapW: function (e) { self.setMap('mapW', e.target.value); },
      setMapD: function (e) { self.setMap('mapD', e.target.value); },
      sopStages: sopStages, addTplStage: function () { if (tplCur) self.addStage({ k: 't', id: tplCur.id }); }, tplRows: tplRows, hasTpl: !!tplCur, noTpl: !tplCur,
      tplEd: tplCur ? { name: tplCur.name, used: used[tplCur.id] || 0 } : { name: '', used: 0 },
      renameTpl: function (e) { if (tplCur) self.renameTemplate(tplCur.id, e.target.value); },
      newTpl: function () { self.addTemplate(null); },
      dupTpl: function () { if (tplCur) self.addTemplate(tplCur.id); },
      canAskDelTpl: !!tplCur && !s.confirmDelTpl, confirmDelTpl: !!tplCur && !!s.confirmDelTpl,
      askDelTpl: function () { self.setState({ confirmDelTpl: true }); },
      cancelDelTpl: function () { self.setState({ confirmDelTpl: false }); },
      doDelTpl: function () { if (tplCur) self.deleteTemplate(tplCur.id); },
      bsStages: bsStages, addBStage: function () { if (tgtB) self.addStage({ k: 'b', id: tgtB.id }); }, tplChoices: tplChoices, tgtSum: tgtSum,
      tgtHasSteps: !!tgtB && (tgtB.steps || []).length > 0,
      blankCls: 'tplbtn' + (tgtB && !tgtB.templateId ? ' on' : ''),
      pickBlank: function () { if (tgtB) self.applyTemplate(tgtB.id, null); },
      stepEdit: !!s.stepEdit, notStepEdit: !s.stepEdit, stepEditLabel: s.stepEdit ? 'Done' : 'Customize steps',
      notShowTplPick: !s.showTplPick, tgtStepCount: tgtB ? (tgtB.steps || []).length : 0,
      vpCls: 'viewport' + (isBigMap(mapW, mapD) ? ' bigmap' : '') + (this.flatOn() ? ' flatroads' : '') + ((s.tool === 'hand' || s.spaceHand) ? ' tool-hand' : ' tool-select') + (isReal ? ' look-real' + (s.light === 'dusk' ? ' light-dusk' : '') : '') + (T.tabIsTraffic || PK.tab || GA.tab ? ' tr-edit' : '') + (GA.tab ? ' ga-edit' : '') + (PK.tab ? ' pk-edit' : '') + ((T.trEditable || PK.tab || GA.tab) && s.trTool ? ' tr-tool' : '') + ((isEdit && s.pastePick) || (s.zc && s.zc.st !== 'z' && s.zc.st !== 'obj') ? ' paste-pick' : '') + (isEdit && s.placing ? ' paste-pick' : '') + (isEdit && !inLayers && !inSug && d.locks ? Object.keys(d.locks).map(function (k) { return ' lk-' + k; }).join('') : ''),
      trShow: T.trShow, trLines: T.trLines, trTags: T.trTags, trSigns: T.trSigns, trDots: T.trDots, trHnd: T.trHnd, trClAreas: T.trClAreas, trProps: T.trProps,
      trNoClosuresEd: T.trNoClosuresEd, trClosuresEd: T.trClosuresEd, trClosureText: T.trClosureText, trHasClosureText: !!T.trClosureText,
      trOn: T.trOn, trSwCls: T.trSwCls, toggleTr: T.toggleTr, trCardOn: T.trCardOn,
      trViewId: T.trViewId, trCmpId: T.trCmpId, trVerOpts: T.trVerOpts, trCmpOpts: T.trCmpOpts, trHasVers: T.trHasVers, setTrView: T.setTrView, setTrCmp: T.setTrCmp,
      trComparing: T.trComparing, trNotComparing: T.trNotComparing, trDiffLines: T.trDiffLines, trNoDiff: T.trNoDiff, trCmpTitle: T.trCmpTitle,
      trRouteRows: T.trRouteRows, trNoRoutes: T.trNoRoutes, trSignCount: T.trSignCount, trSignText: T.trSignText,
      trNoRoutesNow: T.trNoRoutesNow, trHasPeriods: T.trHasPeriods, trTimeOpts: T.trTimeOpts, trTimeId: T.trTimeId, trTimeNote: T.trTimeNote, trOtherTimes: T.trOtherTimes, setTrTime: T.setTrTime,
      trPeriodsEd: T.trPeriodsEd, trAddPeriod: T.trAddPeriod,
      pk: PK, ga: GA, ovCardsOn: !isEdit && (T.trCardOn || PK.cardOn), // while editing, the panel has these switches
      tabIsTraffic: T.tabIsTraffic, tabTrCls: T.tabTrCls, tabTraffic: T.tabTraffic, trEditable: T.trEditable, trPaused: T.trPaused, trPausedText: T.trPausedText, trBackCur: T.trBackCur,
      trRoutesEd: T.trRoutesEd, trNoRoutesEd: T.trNoRoutesEd, trMarksEd: T.trMarksEd, trNoMarksEd: T.trNoMarksEd,
      trPendText: T.trPendText, trNote: T.trNote, setTrNote: T.setTrNote, trSave: T.trSave, trVersEd: T.trVersEd, trNoVers: T.trNoVers,
      onKeyUp: this.onKeyUp, onVpBlur: function () { if (self.state.spaceHand) self.setState({ spaceHand: false }); },
      isSelTool: s.tool !== 'hand', isHandTool: s.tool === 'hand',
      toolSelCls: s.tool !== 'hand' ? 'on' : '', toolHandCls: s.tool === 'hand' ? 'on' : '',
      pickSelect: function () { self.setState({ tool: 'select' }); },
      pickHand: function () { self.setState({ tool: 'hand' }); }, flipHand: function () { self.setState({ tool: self.state.tool === 'hand' ? 'select' : 'hand' }); },
      cantUndo: !s.histU, cantRedo: !s.histR,
      undoTitle: 'Undo (' + (/Mac|iPhone|iPad/.test(typeof navigator !== 'undefined' ? navigator.platform || '' : '') ? 'Cmd' : 'Ctrl') + '+Z)',
      redoTitle: 'Redo (' + (/Mac|iPhone|iPad/.test(typeof navigator !== 'undefined' ? navigator.platform || '' : '') ? 'Shift+Cmd+Z' : 'Ctrl+Y') + ')',
      doUndo: function () { self.undo(); }, doRedo: function () { self.redo(); },
      canSaveSet: isEdit && selL.some(function (o) { return o.t !== 'k'; }) && !s.setNaming,
      setNaming: isEdit && !!s.setNaming && selL.length > 0, setName: s.setName,
      askSetName: function () { self.setState({ setNaming: true, setName: '', setInfo: '' }); requestAnimationFrame(function () { try { var el = document.querySelector('.setname-inp'); if (el) el.focus(); } catch (e) {} }); },
      typeSetName: function (e) { self.setState({ setName: e.target.value }); },
      setNameKey: function (e) { if (e.key === 'Enter') { e.preventDefault(); self.saveObjSet(self.state.setName); } else if (e.key === 'Escape') self.setState({ setNaming: false }); },
      doSaveSet: function () { self.saveObjSet(self.state.setName); },
      cancelSetName: function () { self.setState({ setNaming: false }); },
      setInfoOn: isEdit && !!s.setInfo, setInfo: s.setInfo,
      objSets: (d.objSets || []).map(function (st) {
        var n = st.buildings.length + st.roads.length + st.greens.length + st.movers.length;
        return { id: st.id, name: st.name, count: n + (n === 1 ? ' object' : ' objects'), place: function () { self.placeObjSet(st.id); },
          rename: function (e) { self.renameObjSet(st.id, e.target.value); },
          askDel: function () { self.setState({ setDelAsk: st.id }); }, notAsking: s.setDelAsk !== st.id, asking: s.setDelAsk === st.id,
          doDel: function () { self.deleteObjSet(st.id); }, cancelDel: function () { self.setState({ setDelAsk: '' }); } };
      }),
      noObjSets: !(d.objSets || []).length, hasObjSets: (d.objSets || []).length > 0,
      clipNote: isEdit && !!s.clipInfo, clipText: s.clipInfo,
      copySel: function () { self.copySel(); },
      pasteClip: function () { self.startPastePick(); },
      pastePickOn: isEdit && !!s.pastePick, pasteAskOn: isEdit && !!s.pasteAt, pasteN: s.pasteN,
      cancelPaste: function () { self.cancelPaste(); },
      typePasteN: function (e) { self.setState({ pasteN: e.target.value }); },
      pasteNKey: function (e) { if (e.key === 'Enter') { e.preventDefault(); self.pasteMany(self.state.pasteN); } else if (e.key === 'Escape') self.cancelPaste(); },
      doPasteMany: function () { self.pasteMany(self.state.pasteN); },
      pasteBadN: !(Math.round(Number(s.pasteN)) >= 1),
      hasMarquee: !!s.marquee && (isEdit || !!s.zc),
      zcOn: !!s.zc, zcHead: zcMsg[0], zcText: zcMsg[1], zcCancel: function () { self.zcEnd(); }, mq: s.marquee || { cls: 'marquee', x: 0, y: 0, w: 0, h: 0 },
      lblIsCards: s.labelMode !== 'names', lblIsNames: s.labelMode === 'names',
      lblCardsCls: s.labelMode !== 'names' ? 'on' : '', lblNamesCls: s.labelMode === 'names' ? 'on' : '',
      setLblCards: function () { self.setState({ labelMode: 'cards' }); try { window.localStorage.setItem('campus-it-readiness:labels', 'cards'); } catch (e) {} },
      setLblNames: function () { self.setState({ labelMode: 'names' }); try { window.localStorage.setItem('campus-it-readiness:labels', 'names'); } catch (e) {} },
      hintOpen: !!s.hintOpen, toggleHint: function () { self.setState({ hintOpen: !self.state.hintOpen, trailMsg: '' }); }, copyTrail: function () { self.copyTrail(); }, trailMsg: s.trailMsg || '',
      toggleStepEdit: function () { self.setState({ stepEdit: !self.state.stepEdit, showTplPick: false }); },
      showTplPick: !!s.showTplPick, toggleTplPick: function () { self.setState({ showTplPick: !self.state.showTplPick }); },

      notConfirming: !s.confirmReset, confirmReset: !!s.confirmReset,
      askReset: function () { self.setState({ confirmReset: true }); },
      cancelReset: function () { self.setState({ confirmReset: false }); },
      doReset: function () { if (!canMap) return; self.histPush(); self.setState({ data: sampleData(), sel: null, extra: [], confirmReset: false, modal: null }); self.queueSave(); requestAnimationFrame(function () { self.fitView(); }); },
      openExport: function () { self.setState({ modal: 'export', copied: false }); },
      openImport: function () { self.setState({ modal: 'import', importText: '', importErr: '' }); },
      openOsm: function () { self.openOsm(); }, modalOsm: s.modal === 'osm' && !!s.osm, osm: s.modal === 'osm' && s.osm ? self.osmVals() : {},
      osmAttr: !!(d.geo && d.geo.src === 'osm'),
      closeModal: function () { self.setState({ modal: null, layIn: null, openP: null, confirmReset: false }); self.nextFile(); },
      hasModal: !!s.modal, modalExport: s.modal === 'export', modalImport: s.modal === 'import',
      exportText: s.modal === 'export' ? JSON.stringify(Object.assign(pack(d), { sample: false }), null, 2) : '',
      copyLabel: s.copied ? 'Copied' : 'Copy to clipboard',
      copyExport: function () {
        try {
          navigator.clipboard.writeText(JSON.stringify(Object.assign(pack(self.state.data), { sample: false }), null, 2)).then(function () { self.setState({ copied: true }); }, function () {});
        } catch (e) {}
      },
      importText: s.importText, importErr: s.importErr, hasImportErr: !!s.importErr,
      setImportText: function (e) { self.setState({ importText: e.target.value, importErr: '' }); },
      applyImport: function () {
        if (!canMap) return;
        var parsed = null;
        try { parsed = normalize(JSON.parse(self.state.importText)); } catch (e) { parsed = null; }
        if (!parsed) { self.setState({ importErr: 'That does not look like map data exported from here. Check that the whole JSON was pasted.' }); return; }
        parsed.sample = false;
        self.histPush();
        self.setState({ data: parsed, sel: null, extra: [], modal: null });
        self.queueSave();
        requestAnimationFrame(function () { self.fitView(); });
      }
    };
  }
}
