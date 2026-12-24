// ---- made-up insides for the demo map. Nothing here is a real layout. ----
function demoInsides() {
  var n = 0, f = 1, list = [];
  var put = function (k, x, y, more) { list.push(Object.assign({ id: 'in' + (++n), f: f, k: k, x: r2(x), y: r2(y) }, more)); };
  // a room from its corner, and things from their middle
  var room = function (use, name, x, y, w, d) { put('room', x + w / 2, y + d / 2, { use: use, name: name, w: w, d: d }); };
  var area = function (k, x, y, w, d) { put(k, x + w / 2, y + d / 2, { w: w, d: d }); };
  var row = function (name, x, y, c, south, note) { put('racks', x + c * 0.3, y + 0.6, Object.assign({ name: name, n: c, ang: south ? 180 : 0 }, note ? { note: note } : {})); };
  var grid = function (k, xs, ys, more) { ys.forEach(function (y) { xs.forEach(function (x) { put(k, x, y, more); }); }); };
  var door = function (x, y, up, w) { put('door', x, y, { w: w || 1.4, ang: up ? 90 : 0 }); };
  var done = function () { var l = normInside(list); list = []; f = 1; return l; }, out = {};
  // Data Center, 41.67 × 33.33 m
  room('power', 'UPS room', 0, 0, 10, 9); room('power', 'Battery room', 10, 0, 8, 9); room('net', 'Network room', 18, 0, 9.5, 9); room('store', 'Staging', 27.5, 0, 7, 9); room('store', 'Loading', 34.5, 0, 7.17, 9);
  room('hall', 'Corridor', 0, 9, 41.67, 2.6); room('it', 'Data hall 1', 0, 11.6, 32, 21.73); room('work', 'Operations room', 32, 11.6, 9.67, 8); room('store', 'Storage', 32, 19.6, 9.67, 5.7); room('hall', '', 32, 25.3, 9.67, 8.03);
  [0, 1, 2].forEach(function (i) {
    var y = 14.6 + i * 5.6, c = i < 2 ? 20 : 12, L = 'ABCDEFGHIJKL';
    area('hot', 3.4, y + 1.2, 12, 1.2); area('hot', 17.2, y + 1.2, c * 0.6, 1.2);
    if (i < 2) { area('cold', 3.4, y + 3.6, 12, 2); area('cold', 17.2, y + 3.6, 12, 2); }
    row(L[i * 2], 3.4, y, 20, false, i === 1 ? 'Compute racks, delivered in two lots' : ''); row(L[i * 2 + 1], 3.4, y + 2.4, 20, true);
    row(L[i * 2 + 6], 17.2, y, c, false); row(L[i * 2 + 7], 17.2, y + 2.4, c, true);
    put('tray', 0, 0, { pts: [[3.4, y - 0.45], [30.6, y - 0.45]] });
  });
  put('tray', 0, 0, { pts: [[30.6, 25.35], [30.6, 10.3], [24, 10.3], [24, 7.2]], name: 'Main tray to the network room' });
  row('N', 19.6, 2.2, 10, true); row('M', 19.6, 5.4, 10, true);
  grid('ups', [1.8, 4, 6.2, 8.4], [1.9]); grid('ups', [1.8, 4, 6.2], [5.9]); grid('battery', [14], [1.6, 4, 6.4], { w: 6 });
  grid('cooling', [0.9], [14.5, 18.7, 22.9, 27.1], { ang: 90 }); grid('cooling', [6.3, 11.3, 20.3, 25.3], [32.4]);
  grid('desk', [34.6, 38.8], [13.5, 16.9], { w: 2.4 }); put('stairs', 34.2, 29.8, { w: 2.6, d: 5 }); put('lift', 39.1, 29.6, { w: 3, d: 3 });
  [4.8, 13.8, 22.8, 30.8, 37.8].forEach(function (x) { door(x, 9); }); [16.2, 36.8].forEach(function (x) { door(x, 11.6); }); door(32, 22.4, true); door(34, 25.3); door(41.67, 10.3, true); door(38, 0, false, 3);
  f = 2;
  room('it', 'Data hall 2', 0, 0, 26, 33.33); room('work', 'Offices', 26, 0, 15.67, 14); room('work', 'Meeting room', 26, 14, 15.67, 7); room('hall', '', 26, 21, 15.67, 12.33);
  row('P', 5, 6, 24, false); row('Q', 5, 8.4, 24, true); area('hot', 5, 7.2, 14.4, 1.2); grid('cooling', [0.9], [6, 12, 20], { ang: 90 }); put('label', 12, 20, { name: 'Space for later rows' });
  grid('desk', [29, 32, 35, 38], [3, 6, 9]); put('table', 33.8, 17.5, { w: 5 }); grid('wifi', [34, 13], [11.5]); put('stairs', 34.2, 29.8, { w: 2.6, d: 5 }); put('lift', 39.1, 29.6, { w: 3, d: 3 });
  door(26, 26, true); door(30, 14); door(30, 21);
  out.b4 = done();
  // Fab 1, 105.56 × 61.11 m
  room('clean', 'Cleanroom', 14, 8, 77, 45); room('hall', 'Service corridor', 0, 0, 105.56, 8); room('store', 'Gowning', 0, 8, 14, 20); room('work', 'Fab office', 0, 28, 14, 25); room('net', 'IT room (MDF)', 91, 8, 14.56, 14); room('power', 'Electrical room', 91, 22, 14.56, 16); room('store', 'Parts store', 91, 38, 14.56, 15); room('hall', 'South corridor', 0, 53, 105.56, 8.11);
  grid('tool', [22, 32, 42, 52, 62, 72, 82], [14, 24, 34, 45], { w: 5, d: 3 }); grid('wifi', [27, 47, 67, 87], [19, 39]);
  row('A', 93.5, 11, 14, false); row('B', 93.5, 15, 14, true); grid('switchgear', [98.3], [25, 29, 33], { w: 8 }); grid('shelf', [98.3], [42, 46, 50], { w: 10 }); grid('desk', [3, 7, 11], [32, 37, 42, 47]);
  put('tray', 0, 0, { pts: [[93, 9.4], [16, 9.4], [16, 51]] }); door(14, 18, true, 2); door(91, 15, true); door(91, 30, true); door(91, 45, true, 2.4); door(7, 28); door(52, 8, false, 3); door(52, 53, false, 3); door(0, 4, true, 3); door(105.56, 57, true, 3);
  out.b1 = done();
  // Central Utility Plant, 33.33 × 41.67 m
  room('power', 'Switchgear room', 0, 0, 14, 16); room('power', 'Generator hall', 14, 0, 19.33, 16); room('other', 'Chiller hall', 0, 16, 33.33, 18); room('work', 'Control room', 0, 34, 14, 7.67); room('store', 'Workshop', 14, 34, 19.33, 7.67);
  grid('switchgear', [7], [4, 8, 12], { w: 10 }); grid('generator', [19, 28], [4.5, 10.5], { w: 7 }); grid('chiller', [6, 14, 22], [20, 25], { w: 6 }); grid('pump', [5, 9, 13, 17, 21], [30.5]); grid('tank', [29], [21, 27], { w: 4, d: 4 }); grid('desk', [4, 7, 10], [37.5]); put('cabinet', 12.8, 35.2);
  door(7, 16); door(24, 16, false, 3); door(7, 34); door(24, 34, false, 2.4); door(33.33, 30, true, 3);
  out.b3 = done();
  // Main Admin Building, 61.11 × 38.89 m
  room('work', 'Open office', 0, 0, 40, 26); room('work', 'Meeting room A', 40, 0, 21.11, 9); room('work', 'Meeting room B', 40, 9, 21.11, 9); room('net', 'Network closet (IDF)', 40, 18, 9, 8); room('store', 'Kitchen', 49, 18, 12.11, 8); room('hall', 'Lobby', 0, 26, 61.11, 12.89);
  grid('desk', [4, 6, 11, 13, 18, 20, 25, 27, 32, 34], [4, 9, 14, 19]); put('table', 50.5, 4.5, { w: 8, d: 2 }); put('table', 50.5, 13.5, { w: 8, d: 2 }); grid('cabinet', [43, 45, 47], [20]); grid('wifi', [9, 30], [12]); put('wifi', 30, 33); put('lift', 55, 33, { w: 3, d: 3 }); put('stairs', 48, 32.5, { w: 2.6, d: 6 }); put('label', 30, 30, { name: 'Reception' });
  door(20, 26, false, 2.4); door(40, 4, true); door(40, 13, true); door(44.5, 26); door(55, 26); door(30, 38.89, false, 4);
  out.b5 = done();
  // Warehouse and Logistics, 50 × 52.78 m
  room('store', 'Storage hall', 0, 0, 50, 40); room('store', 'Receiving', 0, 40, 34, 12.78); room('work', 'Shipping office', 34, 40, 16, 12.78);
  grid('shelf', [13, 35], [6, 11, 16, 21, 26, 31], { w: 16, d: 1.6 }); grid('dock', [6, 14, 22], [51.5]); grid('desk', [38, 42, 46], [44]); put('cabinet', 48.6, 50.6); grid('wifi', [24], [8.5, 28.5]);
  door(17, 40, false, 5); door(34, 46, true); door(42, 52.78);
  out.b9 = done();
  return out;
}
