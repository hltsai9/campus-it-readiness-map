// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { uid } from '../../domain/format';
import { pack, unpack } from '../../domain/normalize';

export class MapActions {
  resetMapUi() {
    var self = this;
    this.setState({ sel: null, extra: [], guides: null, filter: null, confirmDelMap: false, trTool: null, trDraft: null, trSel: null, trView: 'cur', trCmp: '', trHide: {} });
    requestAnimationFrame(function () { self.fitView(); });
  }
  switchMap(id) {
    var d = this.state.data;
    if (id === d.activeMapId) return;
    var p = pack(d); p.activeMapId = id;
    this.setState({ data: unpack(p) });
    this.queueSave();
    this.resetMapUi();
  }
  addMap(dup) {
    var p = pack(this.state.data), cur = null;
    p.maps.forEach(function (m) { if (m.id === p.activeMapId) cur = m; });
    var nm = dup && cur
      ? Object.assign(JSON.parse(JSON.stringify(cur)), { id: uid('m'), name: cur.name + ' (copy)' })
      : { id: uid('m'), name: 'New map ' + (p.maps.length + 1), mapW: 1400, mapD: 900, buildings: [], roads: [], greens: [], skybridges: [], movers: [], phases: [] };
    p.maps = p.maps.concat([nm]); p.activeMapId = nm.id; p.updatedAt = new Date().toISOString();
    this.setState({ data: unpack(p) });
    this.queueSave();
    this.resetMapUi();
  }
  renameMap(name) {
    this.setData(function (d) { return Object.assign({}, d, { maps: d.maps.map(function (m) { return m.id === d.activeMapId ? Object.assign({}, m, { name: name }) : m; }) }); });
  }
  deleteMap() {
    var p = pack(this.state.data);
    if (p.maps.length < 2) return;
    p.maps = p.maps.filter(function (m) { return m.id !== p.activeMapId; });
    p.activeMapId = p.maps[0].id; p.updatedAt = new Date().toISOString();
    this.setState({ data: unpack(p) });
    this.queueSave();
    this.resetMapUi();
  }

  setMode(m) {
    var prev = this.state.mode, sel = this.state.sel;
    var wasFocused = prev === 'track' && sel && sel.t === 'b';
    if (m === 'present') sel = null;
    if (m === 'track') sel = null;
    this.setState({ mode: m, sel: sel, extra: [], guides: null, modal: null, confirmReset: false, filter: null, poUp: null });
    if (wasFocused && m !== 'track') {
      var self = this;
      requestAnimationFrame(function () { self.fitView(null, false, m); });
    }
  }

  // ---- traffic layer ----
}
