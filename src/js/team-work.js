// ---- trading each team's work between two browsers ----
// The admin's map file holds the whole map. A team's file holds only that team's part of it, plus "base": the same part as it was
// when the team opened the admin's map. Comparing base, theirs and ours item by item shows what each side changed, so one
// side's work never wipes out the other's.
// A new team needs an entry in TEAMS here, its rights in js/roles.js, and its fields in teamOnly and teamApply: saving, opening and reviewing are shared.
var TEAM_BASE_KEY = 'campus-it-readiness:team-base', BASE_KEY = 'campus-it-readiness:layer-base'; // the second is from before there were other teams
var TEAM_FILE = 'campus-team-work', LAYER_FILE = 'campus-layers', MAP_FILE = 'campus-map'; // campus-layers: security's older files
function layerNum(v, def) { var n = Number(v); return isFinite(n) ? n : def; }
// Both layers, cleaned up the same way every time, without the saved versions
function layersOf(x) {
  var t = normTraffic(x && x.traffic, layerNum), p = normParking(x && x.parking, layerNum);
  return { traffic: { routes: t.routes, marks: t.marks, periods: t.periods, closures: t.closures }, parking: { groups: p.groups, zones: p.zones, routes: p.routes } };
}
function twList(v) { return (Array.isArray(v) ? v : []).filter(function (i) { return i && i.id; }); }
function twEach(m, fn) { var out = []; twList(m && m.buildings).forEach(function (b) { fn(b, out); }); return out; }
function bName(b) { return b ? b.code || b.name || b.type : 'A building'; }
// "a, b, c and 3 more"
function twSome(list, n) { return list.slice(0, n).join(', ') + (list.length > n ? ' and ' + (list.length - n) + ' more' : ''); }
function twDiff(a, b, rows) { return rows.filter(function (r) { return a[r[0]] !== b[r[0]]; }).map(function (r) { var f = r[2] || function (v) { return v || 'none'; }; return (r[1] ? r[1] + ' ' : '') + f(a[r[0]]) + ' → ' + f(b[r[0]]); }); }
function layerPart(a, b, kind, name) {
  return { k: a + '.' + b, kind: kind, list: function (m) { return layersOf(m)[a][b]; }, name: name || function (it) { return it.name || kind; } };
}
// One part of a team's work. list: its items on a map, each with an id. name and detail: how the admin's list shows a change.
// b on an item: the building it belongs to. clean: tidies an item from a file.
var TEAMS = {
  security: {
    name: 'security team', file: 'traffic', what: 'traffic and parking', stays: 'Only traffic and parking change. Buildings, roads, budget and progress stay as they are.',
    parts: [
      layerPart('traffic', 'periods', 'Time of day'), layerPart('traffic', 'routes', 'Route'), layerPart('traffic', 'closures', 'Closure'),
      layerPart('traffic', 'marks', 'Sign', function (it) { return trSignName(it.kind) + (it.note ? ' (' + it.note + ')' : ''); }),
      layerPart('parking', 'groups', 'Parking group'), layerPart('parking', 'zones', 'Parking zone', function (it) { return it.name || (it.kind === 'none' ? 'No-parking zone' : 'Parking zone'); }),
      layerPart('parking', 'routes', 'Parking route')
    ]
  },
  budget: {
    name: 'budget team', file: 'budget', what: 'phases, tranches, purchase requests and purchase orders', stays: 'Only budget phases, purchase requests and purchase orders change. The map, progress and traffic stay as they are.',
    parts: [
      { k: 'phases', kind: 'Budget phase', list: function (m) { return twList(m && m.phases); }, name: function (it) { return it.name; },
        clean: function (p) { return { id: String(p.id), name: String(p.name || 'Untitled phase'), leadId: String(p.leadId || ''), tranches: twList(p.tranches).map(function (t) { return normTranche(t, layerNum); }) }; },
        detail: function (a, b, x) {
          var full = function (n) { return money(n, true); }, sum = function (p) { return p.tranches.reduce(function (s, t) { return s + t.amount; }, 0); };
          if (!a) return b.tranches.length + (b.tranches.length === 1 ? ' tranche, ' : ' tranches, ') + full(sum(b));
          var out = twDiff(a, b, [['name', 'name'], ['leadId', 'lead building', function (v) { return v ? bName(x.b[v]) : 'picked for you'; }]]), was = {}, now = {};
          a.tranches.forEach(function (t, i) { was[t.id] = [t, i]; });
          b.tranches.forEach(function (t, i) {
            now[t.id] = true; var n = 'T' + (i + 1), o = was[t.id] && was[t.id][0];
            if (!o) { out.push(n + ' is new, ' + full(t.amount)); return; }
            if (o.amount !== t.amount) out.push(n + ' ' + full(o.amount) + ' → ' + full(t.amount));
            if (o.received !== t.received) out.push(n + (t.received ? ' received' : ' not received'));
            if (o.gateStepId !== t.gateStepId || (!t.gateStepId && o.months !== t.months)) out.push(n + ' is due at another time');
          });
          a.tranches.forEach(function (t, i) { if (!now[t.id]) out.push('T' + (i + 1) + ' removed'); });
          return twSome(out, 5);
        } },
      { k: 'inPhase', kind: 'Building’s phase', list: function (m) { return twEach(m, function (b, out) { out.push({ id: b.id, b: b.id, ph: b.phaseId || '' }); }); },
        clean: function (i) { return { id: String(i.id), b: String(i.id), ph: String(i.ph || '') }; }, name: function (it, x) { return bName(x.b[it.b]); },
        detail: function (a, b, x) { var n = function (i) { return i && i.ph ? x.ph[i.ph] || 'a removed phase' : 'no phase'; }; return n(a) + ' → ' + n(b); } },
      { k: 'pos', kind: 'Purchase order', kindOf: function (it) { return it.po.pr ? 'Purchase request' : 'Purchase order'; },
        list: function (m) { return twEach(m, function (b, out) { twList((b.budget || {}).pos).forEach(function (o) { out.push({ id: b.id + '/' + o.id, b: b.id, po: o }); }); }); },
        clean: function (i) { return i.po && i.po.id ? { id: String(i.b) + '/' + String(i.po.id), b: String(i.b), po: normPo(i.po, layerNum) } : null; },
        name: function (it, x) { return (it.po.ref || 'No number') + ' at ' + bName(x.b[it.b]); },
        detail: function (a, b) {
          var full = function (n) { return money(n, true); };
          if (!a) return full(b.po.amount) + (b.po.desc ? ', ' + b.po.desc : '');
          return twDiff(a.po, b.po, [['pr', 'type', function (v) { return v ? 'request' : 'order'; }], ['ref', 'number'], ['amount', 'amount', full], ['paid', 'paid', full], ['desc', 'description'], ['supplier', 'supplier'], ['source', 'source'], ['owner', 'owner'], ['notes', 'notes']]).join(', ');
        } }
    ]
  },
  construction: {
    name: 'construction team', file: 'progress', what: 'progress, milestones and what is blocked', stays: 'Only progress, milestones and blocked flags change. The map, the steps themselves, budget and traffic stay as they are.',
    parts: [
      // Ticks are added up step by step, so two people ticking different steps never clash
      { k: 'progress', kind: 'Progress', ticks: true,
        list: function (m) { return twEach(m, function (b, out) { twList(b.parts).forEach(function (p) { out.push({ id: b.id + '/' + p.id, b: b.id, p: p.id, done: p.done }); }); }); },
        clean: function (i) { return { id: String(i.b) + '/' + String(i.p), b: String(i.b), p: String(i.p), done: (Array.isArray(i.done) ? i.done : []).map(String).sort() }; },
        name: function (it, x) { var b = x.b[it.b], p = b && (b.parts || []).length > 1 ? b.parts.filter(function (q) { return q.id === it.p; })[0] : null; return bName(b) + (p ? ', ' + p.name : ''); } },
      { k: 'milestones', kind: 'Milestone', list: function (m) { return twEach(m, function (b, out) { twList(b.milestones).forEach(function (s) { out.push({ id: b.id + '/' + s.id, b: b.id, ms: s }); }); }); },
        clean: function (i) { var s = i.ms; return s && s.id ? { id: String(i.b) + '/' + String(s.id), b: String(i.b), ms: { id: String(s.id), name: String(s.name || ''), date: String(s.date || ''), stepId: String(s.stepId || ''), done: !!s.done } } : null; },
        name: function (it, x) { return (it.ms.name || 'Milestone') + ' at ' + bName(x.b[it.b]); },
        detail: function (a, b, x) {
          if (!a) return fmtDay(b.ms.date);
          var st = function (id) { var s = ((x.b[b.b] || {}).steps || []).filter(function (q) { return q.id === id; })[0]; return id ? 'when “' + shortStep(s ? s.name : 'a step') + '” is ticked' : 'marked by hand'; };
          return twDiff(a.ms, b.ms, [['name', 'name'], ['date', 'date', fmtDay], ['stepId', 'reached', st], ['done', '', function (v) { return v ? 'reached' : 'not reached'; }]]).join(', ');
        } },
      { k: 'blocked', kind: 'Blocked flag', list: function (m) { return twEach(m, function (b, out) { out.push({ id: b.id, b: b.id, on: !!b.blocked, note: b.blockNote || '' }); }); },
        clean: function (i) { return { id: String(i.id), b: String(i.id), on: !!i.on, note: String(i.note || '') }; }, name: function (it, x) { return bName(x.b[it.b]); },
        detail: function (a, b) { return b.on ? 'Blocked' + (b.note ? ': ' + (b.note.length > 90 ? b.note.slice(0, 89) + '…' : b.note) : '') : a && a.on ? 'No longer blocked' : 'Note changed'; } }
    ]
  },
  operation: {
    name: 'operation team', file: 'inside', what: 'drawings of the inside of buildings', stays: 'Only the inside of buildings changes. The map, their outside walls, progress, budget and traffic stay as they are.',
    parts: [
      // group: the admin's list puts a heading over each floor, where all of it can be taken or left at once
      { k: 'inside', kind: 'Object', kindOf: function (i) { return inKindName(i.it); }, list: function (m) { return twEach(m, function (b, out) { twList(b.inside).forEach(function (o) { out.push({ id: b.id + '/' + o.id, b: b.id, it: o }); }); }); },
        clean: function (i) { var o = normInsideItem(i.it); return o ? { id: String(i.b) + '/' + o.id, b: String(i.b), it: o } : null; },
        name: function (i) { return i.it.k === 'racks' ? (i.it.name ? 'Row ' + i.it.name : 'No name') : i.it.name || 'No name'; },
        group: function (i, x) { return bName(x.b[i.b]) + ', floor ' + i.it.f; },
        detail: function (a, b) { return inChange(a && a.it, b.it); } }
    ]
  }
};
// A team's part of a map: { part: [items] }, cleaned up the same way every time so two copies can be compared as text
function teamSnap(team, m) {
  var out = {};
  TEAMS[team].parts.forEach(function (p) { out[p.k] = p.clean ? p.list(m).map(p.clean) : p.list(m); });
  return out;
}
// The same from a file
function teamClean(team, w) {
  w = w && typeof w === 'object' ? w : {};
  if (team === 'security') return teamSnap(team, { traffic: { periods: w['traffic.periods'], routes: w['traffic.routes'], closures: w['traffic.closures'], marks: w['traffic.marks'] }, parking: { groups: w['parking.groups'], zones: w['parking.zones'], routes: w['parking.routes'] } });
  var out = {};
  TEAMS[team].parts.forEach(function (p) { out[p.k] = twList(w[p.k]).map(p.clean).filter(function (i) { return !!i; }); });
  return out;
}
// Any team's file in one shape, or null
function teamFileOf(j) {
  if (j.kind === LAYER_FILE) return Object.assign({}, j, { team: 'security', base: j.base ? teamSnap('security', j.base) : null, work: teamSnap('security', j), versions: (j.traffic || {}).versions });
  if (j.kind !== TEAM_FILE || !TEAMS.hasOwnProperty(j.team)) return null;
  return Object.assign({}, j, { base: j.base ? teamClean(j.team, j.base) : null, work: teamClean(j.team, j.work) });
}
// What applying "theirs" to "ours" would change. st: add / chg / del. clash: our side changed the same item since base.
// Without a base nothing is known about who changed what, so items missing from theirs are left alone.
// data: our map, for the names. gone: the item belongs to a building that isn't on our map any more.
function teamChanges(team, B, T, O, data) {
  var out = [], js = JSON.stringify, x = { b: {}, ph: {} };
  (data.buildings || []).forEach(function (b) { x.b[b.id] = b; });
  [O, T].forEach(function (s) { (s.phases || []).forEach(function (p) { x.ph[p.id] = p.name; }); });
  TEAMS[team].parts.forEach(function (part) {
    var by = function (L) { var m = {}; ((L && L[part.k]) || []).forEach(function (i) { m[i.id] = i; }); return m; };
    var b = by(B), t = by(T), o = by(O);
    var put = function (st, id, clash, more) {
      var it = t[id] || o[id], c = Object.assign({ key: part.k + ':' + id, part: part, id: id, st: st, clash: !!clash, kind: part.kindOf ? part.kindOf(it) : part.kind, name: part.name(it, x), detail: '', theirs: t[id] || null, ours: o[id] || null, gone: !!it.b && !x.b[it.b], group: part.group ? part.group(it, x) : '' }, more);
      if (part.detail && st !== 'del') c.detail = part.detail(o[id] || null, t[id], x).replace(/^./, function (ch) { return ch.toUpperCase(); });
      out.push(c);
    };
    (T[part.k] || []).forEach(function (it) {
      var id = it.id, ti = js(it), oi = o[id] ? js(o[id]) : '', bi = b[id] ? js(b[id]) : '';
      if (ti === oi) return;
      if (part.ticks) {
        if (!o[id]) { if (ti !== bi) put('chg', id, false, { gone: true }); return; }
        var steps = {}, num = {}, had = (B ? b[id] || { done: [] } : o[id]).done, bl = x.b[it.b];
        orderSteps(bl.stages, bl.steps).forEach(function (s) { steps[s.st.id] = s.num + ' ' + (s.st.name.length > 48 ? s.st.name.slice(0, 47) + '…' : s.st.name); });
        var on = it.done.filter(function (s) { return steps[s] && had.indexOf(s) < 0 && o[id].done.indexOf(s) < 0; }), off = had.filter(function (s) { return steps[s] && it.done.indexOf(s) < 0 && o[id].done.indexOf(s) >= 0; });
        num = function (l) { return twSome(l.map(function (s) { return steps[s]; }).sort(function (p, q) { return parseFloat(p) - parseFloat(q); }), 4); };
        if (on.length || off.length) put('chg', id, false, { on: on, off: off, detail: [on.length ? 'Ticked ' + num(on) : '', off.length ? 'Unticked ' + num(off) : ''].filter(function (s) { return s; }).join('. ') });
        return;
      }
      if (!oi) { if (!bi) put('add', id); else if (bi !== ti) put('add', id, true); return; } // our side deleted it: only a question if they changed it
      if (B && ti === bi) return; // only our side changed it
      put('chg', id, B ? oi !== bi : false);
    });
    if (B && !part.ticks) (O[part.k] || []).forEach(function (it) {
      if (t[it.id] || !b[it.id]) return;
      put('del', it.id, js(it) !== js(b[it.id]));
    });
  });
  if (out.some(function (c) { return c.group; })) { // keep each floor together, in the order they first come
    var seen = [], rank = function (c) { var i = seen.indexOf(c.group); return i < 0 ? seen.push(c.group) - 1 : i; };
    out.forEach(rank);
    out = out.map(function (c, i) { return [rank(c), i, c]; }).sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }).map(function (r) { return r[2]; });
  }
  return out;
}
// The starting point B with everything that changed from S to N put into it
function teamRebase(team, B, S, N) {
  var out = {}, js = JSON.stringify;
  TEAMS[team].parts.forEach(function (part) {
    var by = function (L) { var m = {}; ((L && L[part.k]) || []).forEach(function (i) { m[i.id] = i; }); return m; }, b = by(B), s = by(S), n = by(N), list = [];
    ((B && B[part.k]) || []).forEach(function (i) { if (!s[i.id] || n[i.id]) list.push(i); });
    list = list.map(function (i) {
      var o = s[i.id], w = n[i.id];
      if (!o || !w || js(o) === js(w)) return i;
      return part.ticks ? Object.assign({}, i, { done: i.done.filter(function (x) { return o.done.indexOf(x) < 0 || w.done.indexOf(x) >= 0; }).concat(w.done.filter(function (x) { return o.done.indexOf(x) < 0 && i.done.indexOf(x) < 0; })).sort() }) : w;
    });
    ((N && N[part.k]) || []).forEach(function (i) { if (!s[i.id] && !b[i.id]) list.push(i); });
    out[part.k] = list;
  });
  return out;
}
// Our map with the picked changes put in. take(change) says whether to use their side.
function teamApply(team, data, changes, take) {
  var pick = {};
  changes.forEach(function (c) { if (!c.gone && take(c)) (pick[c.part.k] = pick[c.part.k] || []).push(c); });
  var join = function (list, cs, of) { // of: the thing on the map that an item stands for
    list = (list || []).slice();
    (cs || []).forEach(function (c) {
      var id = of(c.theirs || c.ours).id, at = -1;
      list.forEach(function (i, k) { if (i.id === id) at = k; });
      if (c.st === 'del') { if (at >= 0) list.splice(at, 1); } else if (at >= 0) list[at] = of(c.theirs); else list.push(of(c.theirs));
    });
    return list;
  };
  var self = function (i) { return i; };
  if (team === 'security') {
    var L = { traffic: Object.assign({}, data.traffic || emptyTraffic()), parking: Object.assign({}, data.parking || emptyParking()) };
    Object.keys(pick).forEach(function (k) { var a = k.split('.'); L[a[0]][a[1]] = join(L[a[0]][a[1]], pick[k], self); });
    return Object.assign({}, data, L);
  }
  var now = new Date().toISOString(), at = {};
  Object.keys(pick).forEach(function (k) { if (k !== 'phases') pick[k].forEach(function (c) { var id = (c.theirs || c.ours).b; at[id] = at[id] || {}; (at[id][k] = at[id][k] || []).push(c); }); });
  var out = Object.assign({}, data, { buildings: data.buildings.map(function (b) {
    var c = at[b.id];
    if (!c) return b;
    var n = Object.assign({}, b, c.inside ? {} : { updatedAt: now }); // a drawing says nothing about progress
    if (c.inside) n.inside = normInside(join(b.inside, c.inside, function (i) { return i.it; }));
    if (c.pos) n.budget = { tranches: [], pos: join((b.budget || {}).pos, c.pos, function (i) { return i.po; }) };
    if (c.inPhase) n.phaseId = c.inPhase[0].theirs.ph;
    if (c.milestones) n.milestones = join(b.milestones, c.milestones, function (i) { return i.ms; });
    if (c.blocked) { n.blocked = c.blocked[0].theirs.on; n.blockNote = c.blocked[0].theirs.note; }
    if (c.progress) n.parts = b.parts.map(function (p) {
      c.progress.forEach(function (g) { if (g.theirs.p === p.id) p = Object.assign({}, p, { done: p.done.filter(function (s) { return g.off.indexOf(s) < 0; }).concat(g.on) }); });
      return p;
    });
    return n;
  }) });
  if (team === 'budget') {
    var have = {}, home = {};
    out.phases = join(data.phases, pick.phases, self);
    out.phases.forEach(function (p) { have[p.id] = true; });
    out.buildings = out.buildings.map(function (b) { return b.phaseId && !have[b.phaseId] ? Object.assign({}, b, { phaseId: '' }) : b; });
    out.buildings.forEach(function (b) { home[b.id] = b.phaseId; });
    out.phases = out.phases.map(function (p) { return p.leadId && home[p.leadId] !== p.id ? Object.assign({}, p, { leadId: '' }) : p; });
  }
  return out;
}
// What of a change to the map a team may make: "next" with everything outside its part put back. Null when nothing of it is left.
function teamOnly(team, prev, next) {
  if (team === 'security') return next.traffic === prev.traffic && next.parking === prev.parking ? null : Object.assign({}, prev, { traffic: next.traffic, parking: next.parking });
  var by = {}, hit = false, keys = team === 'budget' ? ['budget', 'phaseId'] : team === 'operation' ? ['inside'] : ['milestones', 'blocked', 'blockNote'];
  next.buildings.forEach(function (b) { by[b.id] = b; });
  var list = prev.buildings.map(function (b) {
    var n = by[b.id], p = {}, any = false;
    if (!n || n === b) return b;
    keys.forEach(function (k) { if (n[k] !== b[k]) { p[k] = n[k]; any = true; } });
    if (team === 'construction' && n.parts !== b.parts) {
      any = true;
      p.parts = (b.parts || []).map(function (q) { var m = (n.parts || []).filter(function (r) { return r.id === q.id; })[0]; return m ? Object.assign({}, q, { done: m.done }) : q; });
    }
    if (!any) return b;
    hit = true;
    return Object.assign({}, b, p, { updatedAt: n.updatedAt });
  });
  var out = Object.assign({}, prev, hit ? { buildings: list } : {});
  if (team === 'budget' && next.phases !== prev.phases) { out.phases = next.phases; hit = true; }
  return hit ? out : null;
}
// Saved versions of both sides, oldest first
function layerVersions(a, b) {
  var seen = {}, out = [];
  (a || []).concat(b || []).forEach(function (v) { if (!seen[v.id]) { seen[v.id] = true; out.push(v); } });
  return out.sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; }).slice(-80);
}
function fileDate() { var t = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); }
function fileSlug(name) { return String(name || 'map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'map'; }
function saveTextFile(name, text) {
  var a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
}
