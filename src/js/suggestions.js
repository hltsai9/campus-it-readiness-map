// ---- suggested objects: anyone can propose something for the map, others say whether it is really there, an admin decides ----
// One list for all maps, kept in this browser beside the maps (not inside them, so Undo never touches it) and carried in files.
// An item: { id, map, mapName, kind, t, obj, note, by, who, at, votes: { voter: { v, at } }, st, stAt, why }
//   t + obj = the object as it would go on the map; who = the browser that suggested it
//   v: 1 it's there, -1 it isn't, 0 took the vote back; st: open, yes (accepted), no (declined), gone (taken back)
// Items and votes have ids, so opening several files adds them up and opening one file twice changes nothing.
var SUG_KEY = 'campus-it-readiness:suggestions', ME_KEY = 'campus-it-readiness:me', SUG_FILE = 'campus-suggestions';
var SUG_LISTS = { b: 'buildings', r: 'roads', g: 'greens' };
function sugText(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }
// Cleans one item from a file. The object goes through the same clean-up as a map's own objects.
function sugClean(i) {
  if (!i || typeof i !== 'object' || !i.id || !i.map || !SUG_LISTS[i.t] || !i.obj || !i.obj.id) return null;
  var key = SUG_LISTS[i.t], m = { id: 'x' }, o = Object.assign({}, i.obj, { lock: undefined });
  if (i.t === 'b') o = Object.assign(o, { budget: null, steps: [], stages: [], milestones: [], parts: [], logos: [], templateId: '', phaseId: '', blocked: false, blockNote: '' });
  m[key] = [o];
  var n = normMapBase(m, null), obj = n && n[key][0], votes = {};
  if (!obj) return null;
  var src = i.votes && typeof i.votes === 'object' ? i.votes : {};
  Object.keys(src).slice(0, 2000).forEach(function (k) { var v = src[k]; if (v && (v.v === 1 || v.v === -1 || v.v === 0)) votes[sugText(k, 40)] = { v: v.v, at: sugText(v.at, 30) }; });
  return { id: sugText(i.id, 60), map: sugText(i.map, 80), mapName: sugText(i.mapName, 80), kind: sugText(i.kind, 30), t: i.t, obj: obj, note: sugText(i.note, 300), by: sugText(i.by, 60), who: sugText(i.who, 40), at: sugText(i.at, 30),
    votes: votes, st: ['yes', 'no', 'gone'].indexOf(i.st) >= 0 ? i.st : 'open', stAt: sugText(i.stAt, 30), why: sugText(i.why, 200) };
}
function sugList(arr) { return (Array.isArray(arr) ? arr : []).slice(0, 5000).map(sugClean).filter(function (i) { return !!i; }); }
// Adds one list into another. Each browser has one vote per item, and its newest vote counts.
// decide: the list comes from an admin's map file, so its accepted and declined marks count too.
function sugMerge(ours, theirs, decide) {
  var out = ours.map(function (i) { return Object.assign({}, i, { votes: Object.assign({}, i.votes) }); }), by = {}, news = 0, votes = 0;
  out.forEach(function (i) { by[i.id] = i; });
  theirs.forEach(function (i) {
    var o = by[i.id];
    if (!o) {
      o = by[i.id] = Object.assign({}, i, { votes: {} });
      if (!decide && (o.st === 'yes' || o.st === 'no')) { o.st = 'open'; o.stAt = ''; o.why = ''; }
      out.push(o); if (o.st === 'open') news++;
    } else if ((decide || (i.st === 'gone' && o.st === 'open')) && i.stAt > o.stAt) { o.st = i.st; o.stAt = i.stAt; o.why = i.why; }
    Object.keys(i.votes).forEach(function (k) {
      if (k === o.who) return; // nobody votes on their own suggestion
      if (o.votes[k] && o.votes[k].at >= i.votes[k].at) return;
      if (!o.votes[k] || o.votes[k].v !== i.votes[k].v) votes++;
      o.votes[k] = i.votes[k];
    });
  });
  return { list: out, news: news, votes: votes };
}
function sugTally(i) { var y = 0, n = 0; Object.keys(i.votes).forEach(function (k) { if (i.votes[k].v === 1) y++; if (i.votes[k].v === -1) n++; }); return { yes: y, no: n }; }
function sugVoteText(c) {
  if (!c.yes && !c.no) return 'No votes yet';
  return [c.yes ? c.yes + (c.yes === 1 ? ' person says' : ' people say') + ' it’s there' : '', c.no ? c.no + (c.no === 1 ? ' says' : ' say') + ' it isn’t' : ''].filter(function (x) { return x; }).join(', ');
}
// "3 suggestions and 8 votes"
function sugCountText(n, v) {
  var a = n ? n + (n === 1 ? ' suggestion' : ' suggestions') : '', b = v ? v + (v === 1 ? ' vote' : ' votes') : '';
  return a && b ? a + ' and ' + b : a || b;
}
function sugName(i) { return (i.t === 'b' && i.obj.name) || addLabel(i.kind); }
// The outline on the ground, as map points; h = the height of the top (buildings)
function sugShape(i) {
  var o = i.obj, pts = [], ring = function (r, a0, a1, n) { for (var k = 0; k <= n; k++) { var a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; pts.push([Number(o.x) + r * Math.cos(a), Number(o.y) + r * Math.sin(a)]); } };
  if (i.t === 'g') { ring(greenHalf(o.kind, o.s), 0, 345, 23); return { pts: pts, h: 0 }; }
  var b = objBox(i.t, o);
  if (b.kind === 'round') { ring(b.w / 2, 0, 345, 23); return { pts: pts, h: 0 }; }
  if (b.kind === 'curve') { var g = curveGeo(o); ring(g.rad + g.cw / 2, b.ang, b.ang + g.sweep, 20); ring(g.rad - g.cw / 2, b.ang + g.sweep, b.ang, 20); return { pts: pts, h: 0 }; }
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { pts.push(boxPt(b, c[0] * b.w / 2, c[1] * b.d / 2)); });
  return { pts: pts, h: b.h };
}
