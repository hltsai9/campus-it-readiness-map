// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.

export var DEFAULT_STAGES = [['bu', 'Budgeting'], ['bi', 'Bidding'], ['po', 'Purchase ordering'], ['co', 'Construction'], ['de', 'Deployment'], ['op', 'Operation']];
// steps in stage order, each with its stage and a "stage.step" number
export function orderSteps(stages, steps) {
  var out = [];
  (stages || []).forEach(function (sg, si) {
    var k = 0;
    (steps || []).forEach(function (st) { if (st.stageId === sg.id) { k++; out.push({ st: st, stage: sg, si: si, num: (si + 1) + '.' + k }); } });
  });
  return out;
}
export var SNAP_LIST = [[0, 'Off'], [5, 'Every 5 m'], [10, 'Every 10 m'], [25, 'Every 25 m'], [50, 'Every 50 m']];
export var SORT_RANK = { blocked: 0, progress: 1, none: 2, ready: 3 };
export var DEFAULT_STEPS = [
  'IT room design and layout approved',
  'MDF / IDF rooms handed over by facility',
  'Power and UPS circuits energized',
  'Racks and cabinets installed',
  'Grounding and bonding verified',
  'Backbone fiber pulled and terminated (out-of-rack)',
  'Horizontal copper cabling certified (out-of-rack)',
  'In-rack patching and cable management',
  'Network switches installed and configured',
  'Servers and compute installed',
  'Wi-Fi access points deployed and surveyed',
  'Security network ready (CCTV, access control)',
  'Acceptance testing and as-built documents',
  'IT handover / go-live'
];
