function sampleData() {
  var S = DEFAULT_STEPS.map(function (n, i) { return { id: 's' + (i + 1), name: n, links: [] }; });
  S.push({ id: 's15', name: 'Tool hookup network (equipment LAN) ready', links: [] });
  S.push({ id: 's16', name: 'Cooling and environmental monitoring online', links: [] });
  S.push({ id: 's17', name: 'Redundant A/B power paths tested', links: [] });
  S.push({ id: 's18', name: 'IT budget approved', links: [] });
  S.push({ id: 's19', name: 'Vendor bids evaluated and awarded', links: [] });
  S.push({ id: 's20', name: 'Purchase orders issued (racks, cabling, network gear)', links: [] });
  S.push({ id: 's21', name: 'Handover to operations support (monitoring, on-call)', links: [] });
  var STG = { 1: 'pl', 18: 'bu', 19: 'bi', 20: 'po', 2: 'co', 3: 'co', 17: 'co', 4: 'co', 5: 'co', 16: 'co', 6: 'co', 7: 'co', 8: 'co', 9: 'de', 10: 'de', 11: 'de', 15: 'de', 12: 'de', 13: 'de', 14: 'op', 21: 'op' };
  var stages = function () { return DEFAULT_STAGES.map(function (x) { return { id: x[0], name: x[1] }; }); };
  var pick = function (nums) { return nums.map(function (k) { return Object.assign(JSON.parse(JSON.stringify(S[k - 1])), { stageId: STG[k] }); }); };
  var templates = [
    { id: 't-fab', name: 'Fab / cleanroom', stages: stages(), steps: pick([18, 19, 20, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 15, 12, 13, 14, 21]) },
    { id: 't-office', name: 'Office building', stages: stages(), steps: pick([18, 19, 20, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 21]) },
    { id: 't-util', name: 'Utility / support', stages: stages(), steps: pick([18, 19, 20, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14, 21]) },
    { id: 't-dc', name: 'Data center', stages: stages(), steps: pick([18, 19, 20, 2, 3, 17, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 21]) }
  ];
  var tpl = {}; templates.forEach(function (t) { tpl[t.id] = t; });
  var now = new Date().toISOString();
  var B = function (id, code, name, type, x, y, w, d, floors, tid, doneK, target, blocked, note, doneK2) {
    var steps = JSON.parse(JSON.stringify(tpl[tid].steps));
    var upto = function (k) { return steps.slice(0, k === 'all' ? steps.length : k).map(function (st) { return st.id; }); };
    var parts = doneK2 === undefined ? [{ id: 'p1', name: 'Whole building', done: upto(doneK) }]
      : [{ id: 'p1', name: 'First half', done: upto(doneK) }, { id: 'p2', name: 'Second half', done: upto(doneK2) }];
    return { id: id, code: code, name: name, type: type, x: x, y: y, w: w, d: d, floors: floors, templateId: tid, stages: JSON.parse(JSON.stringify(tpl[tid].stages)), steps: steps, parts: parts, target: target || '', owner: 'IT Infrastructure', blocked: !!blocked, blockNote: note || '', updatedAt: now };
  };
  var gate = B('b11', 'SEC', 'Main Security Gate', 'Support', 70, 545, 70, 50, 1, 't-util', 0, '');
  gate.templateId = '';
  gate.stages = [{ id: 'co', name: 'Construction' }, { id: 'op', name: 'Operation' }];
  gate.steps = [
    { id: 'c1', name: 'Guard house network drop installed', links: [], stageId: 'co' },
    { id: 'c2', name: 'Access-control panel online', links: [], stageId: 'co' },
    { id: 'c3', name: 'CCTV uplink to security network', links: [], stageId: 'co' },
    { id: 'c4', name: 'IT handover / go-live', links: [], stageId: 'op' }
  ];
  gate.parts = [{ id: 'p1', name: 'Whole building', done: ['c1', 'c2', 'c3', 'c4'] }];
  var M = function (id, name, date, stepId) { return { id: id, name: name, date: date, stepId: stepId || '', done: false }; };
  var buildings = [
    B('b1', 'FAB-1', 'Fab 1', 'Fab', 330, 260, 380, 220, 4, 't-fab', 'all', '2026-06-30', false, '', 'all'),
    B('b2', 'FAB-2', 'Fab 2', 'Fab', 330, 690, 380, 220, 4, 't-fab', 10, '2027-03-31', false, '', 5),
    B('b3', 'CUP', 'Central Utility Plant', 'Utility', 610, 265, 120, 150, 3, 't-util', 'all', '2026-05-29'),
    B('b4', 'DC', 'Data Center', 'Data center', 840, 260, 150, 120, 2, 't-dc', 'all', '2026-04-30'),
    B('b5', 'ADM', 'Main Admin Building', 'Office', 1050, 255, 220, 140, 6, 't-office', 7, '2027-01-29'),
    B('b6', 'OB-2', 'Office Building 2', 'Office', 1290, 255, 150, 120, 5, 't-office', 4, '2027-02-26', true, 'UPS circuits not energized; waiting on the facility power schedule.'),
    B('b7', 'PRB', 'Probe and Test', 'Lab / test', 900, 680, 180, 160, 3, 't-fab', 8, '2027-02-12', true, 'Cable tray route not yet released by construction.'),
    B('b8', 'GAS', 'Bulk Gas and Chemical', 'Support', 610, 690, 110, 140, 1, 't-util', 5, '2027-04-30'),
    B('b9', 'WH', 'Warehouse and Logistics', 'Warehouse', 1290, 690, 180, 190, 2, 't-util', 0, '2027-06-30'),
    B('b10', 'WWT', 'Wastewater Treatment', 'Utility', 1060, 805, 120, 80, 1, 't-util', 0, '2027-06-30'),
    gate
  ];
  var msBy = {
    b2: [M('m21', 'IT rooms handed over', '2026-10-15', 's2'), M('m22', 'Cabling complete', '2026-12-20', 's7'), M('m23', 'Network live', '2027-01-31', 's9'), M('m24', 'IT go-live', '2027-03-31', 's14')],
    b5: [M('m51', 'Racks installed', '2026-11-20', 's4'), M('m52', 'Network live', '2027-01-08', 's9'), M('m53', 'IT go-live', '2027-01-29', 's14')],
    b6: [M('m61', 'Power and UPS ready', '2026-11-30', 's3'), M('m62', 'Network live', '2027-02-05', 's9'), M('m63', 'IT go-live', '2027-02-26', 's14')],
    b7: [M('m71', 'Cabling complete', '2026-12-05', 's7'), M('m72', 'Network live', '2027-01-15', 's9'), M('m73', 'IT go-live', '2027-02-12', 's14')],
    b8: [M('m81', 'Racks installed', '2027-01-20', 's4'), M('m82', 'IT go-live', '2027-04-30', 's14')],
    b9: [M('m91', 'IT budget approved', '2027-01-10', 's18'), M('m92', 'IT go-live', '2027-06-30', 's14')]
  };
  buildings.forEach(function (b) { b.milestones = msBy[b.id] || []; });
  var K = 1000, MM = 1000000;
  // Sample phases: Phase 1 is led by FAB-1, Phase 2 by FAB-2. Each tranche is released when the lead building ticks its gate step.
  var GATES = ['s18', 's20', 's2', 's4', 's9'];
  var T = function (amts, recN) { return TRANCHE_MONTHS.map(function (m, i) { return { id: 'tr' + i, months: m, amount: amts[i] * K, received: i < recN, gateStepId: GATES[i] }; }); };
  var phases = [
    { id: 'ph1', name: 'Phase 1', leadId: 'b1', tranches: T([5340, 3980, 2720, 5990, 1360], 5) },
    { id: 'ph2', name: 'Phase 2', leadId: 'b2', tranches: T([3520, 2660, 1760, 4350, 910], 4) }
  ];
  var PH = { b1: 'ph1', b3: 'ph1', b4: 'ph1', b5: 'ph1', b6: 'ph1', b11: 'ph1', b2: 'ph2', b7: 'ph2', b8: 'ph2', b9: 'ph2', b10: 'ph2' };
  var P = function (ref, desc, amount, paid) { return { id: 'po-' + ref, ref: ref, desc: desc, amount: amount, paid: paid }; };
  var Q = function (ref, desc, amount) { return Object.assign(P(ref, desc, amount, 0), { pr: true }); };
  var budgets = {
    b1: { pos: [P('PO-24117', 'Racks, cabinets and PDUs', 2.1 * MM, 2.1 * MM), P('PO-24152', 'Backbone fiber and copper cabling', 3.3 * MM, 3.3 * MM), P('PO-24190', 'Network switches and optics', 3.6 * MM, 3.6 * MM), P('PO-24233', 'Wi-Fi and tool hookup LAN', 1.9 * MM, 1.9 * MM)] },
    b2: { pos: [P('PO-25031', 'Racks, cabinets and PDUs', 1.9 * MM, 1.9 * MM), P('PO-25064', 'Backbone fiber and copper cabling', 2.6 * MM, 1.7 * MM), P('PO-25102', 'Network switches and optics', 2.1 * MM, 0.4 * MM), P('PO-25118', 'Wi-Fi access points', 0.5 * MM, 0), Q('PR-25140', 'Security cameras and door access', 240 * K)] },
    b3: { pos: [P('PO-23880', 'Cabling and network gear', 780 * K, 780 * K), P('PO-23911', 'Racks and UPS', 160 * K, 160 * K)] },
    b4: { pos: [P('PO-23702', 'Racks, containment and cooling', 1.6 * MM, 1.6 * MM), P('PO-23744', 'Core network and fiber', 1.9 * MM, 1.9 * MM), P('PO-23790', 'Servers and storage', 0.6 * MM, 0.6 * MM)] },
    b5: { pos: [P('PO-25210', 'Horizontal copper cabling', 350 * K, 300 * K), P('PO-25228', 'Racks and cabinets', 220 * K, 220 * K), P('PO-25260', 'Network switches', 400 * K, 0)] },
    b6: { pos: [P('PO-25301', 'Racks and cabinets', 200 * K, 120 * K)] },
    b7: { pos: [P('PO-25140', 'Racks and PDUs', 380 * K, 380 * K), P('PO-25177', 'Cable tray and cabling', 620 * K, 250 * K)] },
    b8: { pos: [P('PO-25402', 'Racks and cabinets', 90 * K, 0), Q('PR-25415', 'Network switches', 60 * K)] },
    b9: { pos: [] },
    b10: { pos: [] },
    b11: { pos: [P('PO-24010', 'Guard house network and CCTV uplink', 130 * K, 130 * K)] }
  };
  buildings.forEach(function (b) { b.budget = { tranches: [], pos: (budgets[b.id] || {}).pos || [] }; b.phaseId = PH[b.id] || ''; });
  var skybridges = [
    { id: 'k1', a: 'b1', b: 'b3', level: 2, w: 14 },
    { id: 'k2', a: 'b1', b: 'b2', level: 3, w: 16 },
    { id: 'k3', a: 'b5', b: 'b6', level: 3, w: 12 }
  ];
  // main road: 2 + 2 lanes with a median and walkway west of the roundabout, 1 + 2 lanes with a narrow median east of it; the north road is one-way
  var roads = [{"id": "r10", "x": 700, "y": 700, "w": 10, "d": 160, "shape": "median", "walk": true, "name": "Median with walkway"}, {"id": "r1", "x": 320, "y": 470, "w": 640, "d": 62, "lanesA": 2, "lanesB": 2, "median": true, "medianW": 14, "medianWalk": true, "walkW": 9}, {"id": "r1b", "x": 1080, "y": 470, "w": 640, "d": 44, "lanesA": 1, "lanesB": 2, "median": true, "medianW": 8}, {"id": "r2", "x": 700, "y": 450, "w": 36, "d": 900}, {"id": "r3", "x": 1150, "y": 685, "w": 28, "d": 430}, {"id": "r4", "x": 1050, "y": 140, "w": 700, "d": 24, "lanesA": 0, "lanesB": 2}, {"id": "r5", "x": 792, "y": 540, "w": 175, "d": 22, "ang": 36}, {"id": "r6", "x": 700, "y": 470, "w": 120, "d": 120, "shape": "round"}, {"id": "r7", "x": 1050, "y": 388, "w": 220, "d": 56, "shape": "lot", "stallW": 11, "stallD": 22, "lineW": 1, "stallAng": 60}, {"id": "r8", "x": 1000, "y": 60, "w": 260, "d": 52, "shape": "lot"}, {"id": "r9", "x": 1290, "y": 850, "w": 180, "d": 56, "shape": "lot", "rows": 1, "rowSide": "b"}];
  // traffic routes for different times of day, and the parking layer (who parks where, how to get there, no-parking zones)
  var traffic = {"periods": [{"id": "tp1", "name": "Morning arrival", "from": "06:00", "to": "09:00"}, {"id": "tp2", "name": "Daytime", "from": "09:00", "to": "15:00"}, {"id": "tp3", "name": "Evening departure", "from": "15:00", "to": "19:00"}, {"id": "tp4", "name": "Night", "from": "19:00", "to": "06:00"}], "routes": [{"id": "tr1", "name": "Shift arrival to staff lot", "color": "#2563EB", "periods": ["tp1"], "pts": [[10, 490], [632, 490], [709, 404], [709, 152], [1000, 152], [1000, 90]]}, {"id": "tr2", "name": "Shift departure by east exit", "color": "#E4572E", "periods": ["tp3"], "pts": [[960, 90], [960, 146], [1392, 146]]}, {"id": "tr3", "name": "Deliveries to Warehouse", "color": "#15803D", "periods": ["tp2"], "pts": [[10, 494], [632, 494], [766, 486], [1143, 486], [1143, 690], [1196, 690]]}, {"id": "tr4", "name": "Security patrol", "color": "#7C3AED", "periods": ["tp4"], "pts": [[90, 452], [632, 452], [691, 402], [691, 20]]}, {"id": "tr5", "name": "Visitors to Admin", "color": "#0E7490", "periods": [], "pts": [[10, 486], [632, 486], [766, 480], [1000, 480], [1020, 418]]}], "marks": [], "versions": []};
  traffic.closures = DEMO_CLOSURES_M1;
  var parking = {"groups": [{"id": "pg1", "name": "Staff", "color": "#2563EB"}, {"id": "pg2", "name": "Visitors", "color": "#15803D"}, {"id": "pg3", "name": "Contractors", "color": "#C2410C"}, {"id": "pg4", "name": "Accessible", "color": "#7C3AED"}], "zones": [{"id": "pz1", "kind": "park", "group": "pg1", "name": "North staff lot", "note": "Badge permit needed", "pts": [[870, 34], [1130, 34], [1130, 86], [870, 86]]}, {"id": "pz2", "kind": "park", "group": "pg2", "name": "Visitor lot", "note": "Sign in at Admin", "pts": [[940, 360], [1100, 360], [1100, 416], [940, 416]]}, {"id": "pz3", "kind": "park", "group": "pg4", "name": "Accessible spaces", "note": "Next to the Admin entrance", "pts": [[1100, 360], [1160, 360], [1160, 416], [1100, 416]]}, {"id": "pz4", "kind": "park", "group": "pg3", "name": "Contractor lot", "note": "Check in at the Security Gate first", "pts": [[1200, 822], [1380, 822], [1380, 878], [1200, 878]]}, {"id": "pz5", "kind": "none", "group": "", "name": "Fire lane", "note": "Keep clear at all times", "pts": [[150, 374], [510, 374], [510, 402], [150, 402]]}, {"id": "pz6", "kind": "none", "group": "", "name": "Loading dock", "note": "Trucks only", "pts": [[1168, 610], [1198, 610], [1198, 770], [1168, 770]]}, {"id": "pz7", "kind": "none", "group": "", "name": "Gate queue", "note": "No stopping", "pts": [[0, 502], [220, 502], [220, 516], [0, 516]]}], "routes": [{"id": "pr1", "group": "pg1", "name": "Staff: gate to North lot", "pts": [[20, 488], [632, 488], [711, 402], [711, 150], [1000, 146], [1000, 88]]}, {"id": "pr2", "group": "pg2", "name": "Visitors: gate to Visitor lot", "pts": [[20, 492], [632, 492], [766, 482], [1010, 482], [1020, 418]]}, {"id": "pr3", "group": "pg3", "name": "Contractors: gate to Contractor lot", "pts": [[20, 496], [632, 496], [766, 488], [1141, 488], [1141, 850], [1200, 850]]}, {"id": "pr4", "group": "pg4", "name": "Accessible: gate to Admin", "pts": [[20, 484], [632, 484], [766, 478], [1130, 478], [1130, 418]]}]};
  var bstate = { b1: 'operation', b2: 'built', b3: 'operation', b4: 'operation', b5: 'operation', b6: 'construction', b7: 'built', b8: 'built', b9: 'construction', b10: 'construction', b11: 'operation' };
  buildings.forEach(function (b) { b.bstate = bstate[b.id] || 'built'; });
  var insides = demoInsides();
  buildings.forEach(function (b) { if (insides[b.id]) b.inside = insides[b.id]; });
  var movers = [
    { id: 'v1', kind: 'car', x: 700, y: 461, ang: 0, len: 1300, speed: 'normal', rev: false, color: '#2F5D9C' },
    { id: 'v2', kind: 'car', x: 700, y: 479, ang: 0, len: 1300, speed: 'fast', rev: true, color: '#C4473A' },
    { id: 'v3', kind: 'car', x: 700, y: 461, ang: 0, len: 1300, speed: 'slow', rev: false, color: '#E8E4DA' },
    { id: 'v4', kind: 'car', x: 709, y: 450, ang: 90, len: 820, speed: 'normal', rev: false, color: '#3C4452' },
    { id: 'v5', kind: 'car', x: 691, y: 450, ang: 90, len: 820, speed: 'slow', rev: true, color: '#D9A62E' },
    { id: 'v6', kind: 'car', x: 1050, y: 134, ang: 0, len: 640, speed: 'normal', rev: false, color: '#7A8794' },
    { id: 'p1', kind: 'person', x: 1050, y: 345, ang: 0, len: 120, speed: 'normal', rev: false, color: '#285A99' },
    { id: 'p2', kind: 'person', x: 990, y: 349, ang: 0, len: 70, speed: 'slow', rev: true, color: '#A4461C' },
    { id: 'p3', kind: 'person', x: 1150, y: 430, ang: 90, len: 60, speed: 'normal', rev: false, color: '#1E6B4E' },
    { id: 'p4', kind: 'person', x: 420, y: 470, ang: 0, len: 160, speed: 'normal', rev: false, color: '#5B4A8B' },
    { id: 'p5', kind: 'person', x: 880, y: 438, ang: 0, len: 110, speed: 'slow', rev: true, color: '#C99A2E' },
    { id: 'p6', kind: 'person', x: 120, y: 520, ang: 0, len: 50, speed: 'slow', rev: false, color: '#344054' }
  ];
  var greens = [];
  var n = 0;
  var add = function (kind, x, y, s) { n++; greens.push({ id: 'g' + n, kind: kind, x: x, y: y, s: s || 1 }); };
  var x;
  for (x = 60; x <= 1360; x += 80) { if (Math.abs(x - 700) < 50) continue; add('tree', x, 428, 0.9 + (n % 3) * 0.12); }
  for (x = 140; x <= 1360; x += 80) { if (Math.abs(x - 700) < 50 || Math.abs(x - 1150) < 50) continue; add('tree', x, 514, 0.9 + (n % 3) * 0.12); }
  for (var y = 160; y <= 380; y += 70) add('tree', 40, y, 1);
  for (y = 610; y <= 860; y += 70) add('tree', 40, y, 1.05);
  for (x = 170; x <= 520; x += 85) add('tree', x, 70, 0.95);
  [[560, 395, 'barrel'], [585, 402, 'agave'], [612, 394, 'barrel'], [150, 590, 'agave'], [128, 610, 'barrel'], [780, 395, 'agave'], [1236, 395, 'barrel'], [1262, 400, 'agave'], [1290, 392, 'barrel'], [1180, 880, 'agave'], [960, 880, 'barrel']].forEach(function (c) { add(c[2], c[0], c[1], 1); });
  for (x = 770; x <= 1360; x += 90) add('tree', x, x >= 850 && x <= 1140 ? 14 : 60, 1);
  [960, 990, 1020, 1080, 1110, 1140].forEach(function (px) { add('plant', px, 340, 1); });
  [[790, 342], [890, 342], [1230, 338], [1350, 338], [128, 528], [128, 562], [560, 388], [655, 388]].forEach(function (p) { add('plant', p[0], p[1], 1); });
  greens = greens.filter(function (g) {
    return !roads.some(function (r) {
      var a = -(r.ang || 0) * Math.PI / 180, dx = g.x - r.x, dy = g.y - r.y;
      var lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) < r.w / 2 + 12 && Math.abs(ly) < r.d / 2 + 12;
    });
  });
  return unpack({ sample: true, updatedAt: now, templates: templates, activeMapId: 'm1', maps: [{ id: 'm1', name: 'Main campus', mapW: 1400, mapD: 900, buildings: buildings, roads: roads, greens: greens, skybridges: skybridges, movers: movers, phases: phases, traffic: traffic, parking: parking }].concat(builtinMaps()) });
}

