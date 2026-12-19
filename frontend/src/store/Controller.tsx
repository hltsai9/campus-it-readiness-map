// @ts-nocheck
// The app controller: holds the open data and the UI state, and builds the view model the screens render.
// Ported from the design's single Component class. Its methods are split by job into store/actions/*.
// Typing this file is follow-up work; the storage boundary and new code are strictly typed.
import React from 'react';
import { Root } from '../Root';
import type { AppStorage } from '../storage/types';
import type { Tweaks } from '../domain/tweaks';

export interface ControllerProps extends Tweaks {
  storage: AppStorage;
  initialData: unknown | null;
}
import { ADDVIEW_KEY, LOOK_KEY, TR_KEY } from '../domain/constants';
import { sampleData } from '../domain/sampleData';
import { MapViewActions } from './actions/mapView';
import { LogoActions } from './actions/logos';
import { CameraActions } from './actions/camera';
import { DataActions } from './actions/data';
import { SelectionActions } from './actions/selection';
import { LayoutEditActions } from './actions/layoutEdit';
import { SopActions } from './actions/sop';
import { MapActions } from './actions/maps';
import { TrafficActions } from './actions/traffic';
import { PointerActions } from './actions/pointer';
import { BudgetActions } from './actions/budget';
import { ViewModel } from './viewModel';

export class Controller extends React.Component<ControllerProps, any> {
  constructor(props) {
    super(props);
    this.state = Object.assign({}, this.state || {}, {
      mode: 'present',
      addShut: {}, addIco: true, look: 'current', light: 'day', realErr: false, logoOpen: '', logoMsg: '', demoLogos: [], lgPickOpen: false,
      data: props.initialData || sampleData(),
      view: { rot: -28, tilt: 56, zoom: 0.6, panX: 160, panY: 24 },
      sel: null,
      extra: [],
      snap: 10,
      smart: true,
      guides: null,
      filter: null,
      editTab: 'layout',
      panelW: (function () { try { var v = JSON.parse(window.localStorage.getItem('campus-it-readiness:panelW')); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })(),
      gripOn: false,
      modal: null,
      importText: '',
      importErr: '',
      confirmReset: false,
      confirmDelMap: false,
      tplSel: null,
      bridgeHint: false,
      dd: null,
      confirmDelTpl: false,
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
      marquee: null,
      clipInfo: '',
      sizePct: 100, sizeNote: '',
      trOn: (function () { try { return window.localStorage.getItem(TR_KEY) === '1'; } catch (e) { return false; } })(),
      trTool: null, trDraft: null, trSel: null, trView: 'cur', trCmp: '', trHide: {}, trNote: '',
      spaceHand: false,
      showTplPick: false,
      copied: false
    });
    this.drag = null;
    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onKey = this.onKey.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
  }

  componentDidMount() {
    this.loadDemoLogos();
    // Saved data is read by the storage layer before the app starts (see storage/).
    try {
      var lk = JSON.parse(window.localStorage.getItem(LOOK_KEY) || 'null');
      if (lk) this.setState({ look: lk.look === 'real' ? 'real' : 'current', light: lk.light === 'dusk' ? 'dusk' : 'day' });
    } catch (e) {}
    try { if (window.localStorage.getItem(ADDVIEW_KEY) === 'names') this.setState({ addIco: false }); } catch (e) {}
    this.attachWheel();
    var self = this;
    this._onResize = function () { if (self._real) { self.syncReal(); } };
    window.addEventListener('resize', this._onResize);
    this._leftOn = (this.props.leftCards ?? true) !== false;
    this.fitView(null, true);
    requestAnimationFrame(function () { self.fitView(null, true); });
    this.netSync();
  }
  componentDidUpdate() {
    this.attachWheel(); this.syncReal(); this.netSync();
    var leftOn = (this.props.leftCards ?? true) !== false;
    if (this._leftOn === undefined) this._leftOn = leftOn;
    else if (this._leftOn !== leftOn) {
      this._leftOn = leftOn;
      var self = this;
      if (this.state.mode !== 'edit' && !(this.state.sel && this.state.sel.t === 'b')) requestAnimationFrame(function () { self.fitView(self._fitAngles, false); });
    }
  }
  setLook(patch) {
    var self = this;
    // The two looks draw perspective differently, so refit when switching if the camera is still at the fit.
    var refit = patch.look && patch.look !== this.state.look && this.atFit();
    this.setState(patch, function () {
      if (refit) self.fitView(self._fitAngles, false);
      try { window.localStorage.setItem(LOOK_KEY, JSON.stringify({ look: self.state.look, light: self.state.light })); } catch (e) {}
    });
  }
  componentWillUnmount() {
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    clearTimeout(this._realT);
    if (this._real) { this._real.dispose(); this._real = null; }
    if (this._wheelEl) this._wheelEl.removeEventListener('wheel', this.onWheel);
    if (this._ro) this._ro.disconnect();
    clearTimeout(this._saveT);
    cancelAnimationFrame(this._anim);
    cancelAnimationFrame(this._netRaf); this._netRaf = 0; this._cars = null;
  }
  render() {
    return <Root v={this.renderVals()} />;
  }
}

// Each action group is a plain class; its methods are copied onto the controller so `this` is the controller.
for (const M of [MapViewActions, LogoActions, CameraActions, DataActions, SelectionActions, LayoutEditActions, SopActions, MapActions, TrafficActions, PointerActions, BudgetActions, ViewModel]) {
  for (const k of Object.getOwnPropertyNames(M.prototype)) {
    if (k !== 'constructor') Controller.prototype[k] = M.prototype[k];
  }
}
