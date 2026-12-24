function trWhen(iso) {
  var t = new Date(iso);
  if (!isFinite(t.getTime())) return 'Unknown date';
  try { return t.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return t.toISOString().slice(0, 16).replace('T', ' '); }
}
// what changed going from version A to version B
function trDiff(A, B) {
  var ra = {}, rb = {}, ma = {}, mb = {}, routes = [], marks = [], lines = [];
  A.routes.forEach(function (r) { ra[r.id] = r; }); B.routes.forEach(function (r) { rb[r.id] = r; });
  A.marks.forEach(function (m) { ma[m.id] = m; }); B.marks.forEach(function (m) { mb[m.id] = m; });
  B.routes.forEach(function (r) {
    var o = ra[r.id];
    if (!o) { routes.push({ st: 'add', b: r }); lines.push({ st: 'add', text: 'New route: ' + r.name }); return; }
    var what = [];
    if (JSON.stringify(o.pts) !== JSON.stringify(r.pts)) what.push('path changed');
    if (o.name !== r.name) what.push('renamed from ' + o.name);
    if (o.color !== r.color) what.push('new colour');
    if (JSON.stringify(o.periods || []) !== JSON.stringify(r.periods || [])) what.push('times changed');
    if (what.length) { routes.push({ st: 'chg', a: o, b: r }); lines.push({ st: 'chg', text: 'Changed route: ' + r.name + ' (' + what.join(', ') + ')' }); }
    else routes.push({ st: 'same', b: r });
  });
  A.routes.forEach(function (r) { if (!rb[r.id]) { routes.push({ st: 'del', a: r }); lines.push({ st: 'del', text: 'Removed route: ' + r.name }); } });
  var nm = function (m) { return trSignName(m.kind) + (m.note ? ' (' + m.note + ')' : ''); };
  B.marks.forEach(function (m) {
    var o = ma[m.id];
    if (!o) { marks.push({ st: 'add', b: m }); lines.push({ st: 'add', text: 'New sign: ' + nm(m) }); return; }
    var what = [];
    if (Math.abs(o.x - m.x) > 0.5 || Math.abs(o.y - m.y) > 0.5) what.push('moved');
    if (o.note !== m.note) what.push('note changed');
    if (o.kind !== m.kind) what.push('type changed');
    if (what.length) { marks.push({ st: 'chg', a: o, b: m }); lines.push({ st: 'chg', text: 'Changed sign: ' + nm(m) + ' (' + what.join(', ') + ')' }); }
    else marks.push({ st: 'same', b: m });
  });
  A.marks.forEach(function (m) { if (!mb[m.id]) { marks.push({ st: 'del', a: m }); lines.push({ st: 'del', text: 'Removed sign: ' + nm(m) }); } });
  // cones, barricades and lane closures. Older versions didn't keep them, so there is nothing to compare then.
  if (A.closures && B.closures) {
    var ca = {}, cb = {};
    A.closures.forEach(function (c) { ca[c.id] = c; }); B.closures.forEach(function (c) { cb[c.id] = c; });
    B.closures.forEach(function (c) {
      if (!ca[c.id]) lines.push({ st: 'add', text: 'New closure: ' + c.name });
      else if (JSON.stringify(ca[c.id]) !== JSON.stringify(c)) lines.push({ st: 'chg', text: 'Changed closure: ' + c.name });
    });
    A.closures.forEach(function (c) { if (!cb[c.id]) lines.push({ st: 'del', text: 'Removed closure: ' + c.name }); });
  }
  return { routes: routes, marks: marks, lines: lines };
}
