class Component extends DCLogic { // one part of the app class, see src/README.md
  constructor() {
    super(...arguments);
    this.state = Object.assign({}, this.state || {}, {
      mode: 'present', role: startRole(), placing: null, fly: '', flyFind: '', viewOpen: false, sizing: false,
      saveBad: false, savedAt: 0, toast: '', fileMsg: '', fileErr: '', layTake: {}, szDraft: null,
      look: 'current', light: 'day', realErr: false, logoOpen: '', logoMsg: '', demoLogos: [], lgPickOpen: false,
      data: sampleData(),
      view: { rot: -28, tilt: 56, zoom: 0.6, panX: 160, panY: 24 },
      sel: null,
      extra: [],
      follow: null, carBox: null,
      filter: null,
      editTab: 'layout', gaSurf: 'gravel', gaRect: null,
      panelW: (function () { try { var v = JSON.parse(window.localStorage.getItem('campus-it-readiness:panelW')); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })(),
      gripOn: false,
      inB: null, inF: 1, inSel: [], inV: null, inCam: null, inSz: null, inPlace: null, inDraft: null, inFly: '', inHand: false, inMarq: null, inGuide: null, inCopy: '', inAsk: false, inFind: '',
      in3: (function () { try { return window.localStorage.getItem('campus-it-readiness:inside3d') === '1'; } catch (e) { return false; } })(),
      modal: null,
      importText: '',
      importErr: '',
      confirmReset: false,
      confirmDelMap: false,
      tplSel: null,
      bridgeHint: false,
      dd: null,
      confirmDelTpl: false,
      sug: [], sugDraft: null, sugSel: null, sugAsk: '', sugWhy: '',
      stepEdit: false,
      msEdit: false,
      budEdit: false,
      presView: (function () { try { var v = window.localStorage.getItem('campus-it-readiness:viewP'); return v === 'sop' || v === 'budget' ? v : 'overview'; } catch (e) { return 'overview'; } })(),
      listTab: 'buildings',
      phEdit: null,
      confirmDelPh: false,
      attnAll: false,
      poUp: null,
      partSel: 0,
      stageOpen: {},
      tool: 'select',
      mapView: (function () { try { return window.localStorage.getItem('campus-it-readiness:view') === 'budget' ? 'budget' : 'sop'; } catch (e) { return 'sop'; } })(),
      labelMode: (function () { try { return window.localStorage.getItem('campus-it-readiness:labels') === 'names' ? 'names' : 'cards'; } catch (e) { return 'cards'; } })(),
      marquee: null, zc: null,
      clipInfo: '',
      pastePick: false, pasteAt: null, pasteN: '1',
      histU: 0, histR: 0, setNaming: false, setName: '', setInfo: '', setDelAsk: '',
      sizePct: 100, sizeNote: '',
      trOn: (function () { try { return window.localStorage.getItem(TR_KEY) === '1'; } catch (e) { return false; } })(),
      pkOn: (function () { try { return window.localStorage.getItem(PK_KEY) === '1'; } catch (e) { return false; } })(),
      trTool: null, trDraft: null, trSel: null, trView: 'cur', trCmp: '', trHide: {}, trNote: '',
      spaceHand: false,
      showTplPick: false,
      copied: false
    });
    this.drag = null;
    this._undo = []; this._redo = [];
    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onKey = this.onKey.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
  }

  componentDidMount() {
    this.loadDemoLogos();
    this.setState({ sug: this.sugLoad() });
    var saved = null;
    try {
      var raw = window.localStorage.getItem(LS_KEY);
      if (raw) saved = normalize(JSON.parse(raw));
    } catch (e) { saved = null; }
    if (saved) saved = addBuiltinMaps(saved);
    else try { window.localStorage.setItem(BUILTIN_SEEN_KEY, JSON.stringify(BUILTIN_MAPS.map(function (m) { return m.id; }))); } catch (e) {}
    // Safe start. On a phone or tablet, or when the last start never finished (the page crashed), open a small map
    // in the Current look; big maps and Realistic 3D open only when tapped.
    var op = null, touch = isTouchDev();
    try { op = JSON.parse(window.localStorage.getItem(OPENING_KEY) || 'null'); } catch (e) { op = null; }
    this._safeStart = !!op || touch;
    try {
      if (saved && this._safeStart) {
        var cur0 = saved.maps.filter(function (m) { return m.id === saved.activeMapId; })[0];
        var curBig = cur0 && (cur0.id === saved.activeMapId ? isBigMap(saved.mapW, saved.mapD) : false);
        if ((op && op.map === saved.activeMapId) || curBig) {
          var alt = saved.maps.filter(function (m) { return m.id !== saved.activeMapId && !isBigMap(m.mapW, m.mapD); })[0];
          if (alt) {
            var pk0 = pack(saved); pk0.activeMapId = alt.id; saved = unpack(pk0);
            if (op && cur0 && op.map === cur0.id) this.setState({ openNote: '"' + (cur0 ? cur0.name : 'The last map') + '" did not finish opening last time, so ' + alt.name + ' opened instead.' });
          }
        }
      }
    } catch (e) {}
    this.markOpening(saved ? saved.activeMapId : null);
    if (saved) {
      // Add the demo cones and barricades to a saved Main campus once, so they show without a Reset.
      try {
        if (!window.localStorage.getItem(DEMO_CL_KEY)) {
          var p0 = pack(saved), hit = false;
          p0.maps = p0.maps.map(function (m) {
            if (m.id !== 'm1' || !m.traffic || (m.traffic.closures || []).length) return m;
            var have = {}; (m.traffic.periods || []).forEach(function (pp) { have[pp.id] = true; });
            hit = true;
            return Object.assign({}, m, { traffic: Object.assign({}, m.traffic, { closures: DEMO_CLOSURES_M1.map(function (c) { return Object.assign({}, c, { periods: c.periods.filter(function (id) { return have[id]; }) }); }) }) });
          });
          if (hit) saved = unpack(p0);
          window.localStorage.setItem(DEMO_CL_KEY, '1');
        }
      } catch (e) {}
      this.setState({ data: saved });
    } else { try { window.localStorage.setItem(DEMO_CL_KEY, '1'); } catch (e) {} }
    try {
      var lk = JSON.parse(window.localStorage.getItem(LOOK_KEY) || 'null');
      if (lk) this.setState({ look: lk.look === 'real' && !this._safeStart ? 'real' : 'current', light: lk.light === 'dusk' ? 'dusk' : 'day' });
    } catch (e) {}
    this.attachWheel();
    var self = this;
    copyLoad(function (items) { self.takeCopy(items); });
    // Save what is still waiting when the page is closed or put away, and mark the map as opened: this start did not crash.
    this._onHide = function (e) { self.saveNow(); if (e.type === 'pagehide') { try { window.localStorage.removeItem(OPENING_KEY); } catch (x) {} } };
    window.addEventListener('pagehide', this._onHide);
    document.addEventListener('visibilitychange', this._onHide);
    this._onSeen = function () { if (!document.hidden && self._tabText) self.takeOtherTab(self._tabText); };
    document.addEventListener('visibilitychange', this._onSeen);
    // The same page in another tab saved something: take it over, so the two tabs don't overwrite each other.
    this._onStore = function (e) { if (e.key === LS_KEY && e.newValue) self.takeOtherTab(e.newValue); if (e.key === SUG_KEY) self.setState({ sug: self.sugLoad() }); };
    window.addEventListener('storage', this._onStore);
    if (this.team()) setTimeout(function () { self.baseKeep(); }, 0);
    this._onResize = function () { if (self._real) { self.syncReal(); } };
    window.addEventListener('resize', this._onResize);
    // Undo / redo work wherever the focus is, except while typing in a text box (which has its own undo).
    this._onUndoKey = function (e) { if (self.introKey(e)) return; self.undoKey(e); self.zcKey(e); self.inKey(e); };
    window.addEventListener('keydown', this._onUndoKey);
    this._onSpaceUp = function (e) { if (self.state.mode === 'inside') self.onKeyUp(e); };
    window.addEventListener('keyup', this._onSpaceUp);
    // A new click starts a new undo step (so typing then clicking a chip are two steps).
    this._onHistDown = function () { self._hTok = null; };
    window.addEventListener('pointerdown', this._onHistDown, true);
    this._leftOn = (this.props.leftCards ?? true) !== false;
    this.fitView(null, true); this.sizeArt();
    requestAnimationFrame(function () { if (self.state.mode !== 'present' || !self.introPlay()) self.fitView(null, true); });
    this.netSync();
    // "Now" routes follow the clock: redraw when the time of day changes
    this._perKey = '';
    this._clock = setInterval(function () {
      var t = self.state.data && self.state.data.traffic, m = trNowMin();
      var k = ((t && t.periods) || []).filter(function (p) { return trPerAt(p, m); }).map(function (p) { return p.id; }).join(',');
      if (k !== self._perKey) { self._perKey = k; self.setState({ clockKey: k }); }
    }, 20000);
  }
  componentDidUpdate() {
    this.attachWheel();
    if (this._fitNow) { var f = this._fitNow; this._fitNow = null; this.fitView(f.angles, true, this.state.mode); } // the map area has its new size now
    if (this._flyNow) { this._flyNow = false; if (this.state.mode === 'present') this.introPlay(); }
    this.syncReal(); this.syncFlat(); this.sizeArt(); this.netSync(); this.syncInside();
    var leftOn = (this.props.leftCards ?? true) !== false;
    if (this._leftOn === undefined) this._leftOn = leftOn;
    else if (this._leftOn !== leftOn) {
      this._leftOn = leftOn;
      var self = this;
      if (this.state.mode !== 'edit' && !(this.state.sel && this.state.sel.t === 'b')) requestAnimationFrame(function () { self.fitView(self._fitAngles, false); });
    }
  }
}
