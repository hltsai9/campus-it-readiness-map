// Where a map came from, when it was imported from OpenStreetMap: the middle of the area (lat, lon), its size in metres,
// north = degrees clockwise from the top of the map to true north, at = import time. Shown as an attribution on the map.
function normGeo(g) {
  if (!g || typeof g !== 'object' || g.src !== 'osm') return undefined;
  var n = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
  return { src: 'osm', lat: n(g.lat), lon: n(g.lon), wM: n(g.wM), dM: n(g.dM), north: n(g.north), at: String(g.at || '') };
}
// Kinds of objects that can't be moved on this map: b buildings, r roads and lots, g plants, m cars and people
function normLocks(l) {
  var o = {};
  ['b', 'r', 'g', 'm'].forEach(function (k) { if (l && l[k]) o[k] = true; });
  return Object.keys(o).length ? o : undefined;
}
function unpack(p) {
  var a = null;
  p.maps.forEach(function (m) { if (m.id === p.activeMapId) a = m; });
  if (!a) a = p.maps[0];
  return Object.assign({}, p, { activeMapId: a.id, mapW: a.mapW, mapD: a.mapD, buildings: a.buildings, roads: a.roads, greens: a.greens, skybridges: a.skybridges || [], movers: a.movers || [], phases: a.phases || [], traffic: a.traffic || emptyTraffic(), parking: a.parking || emptyParking(), ground: a.ground || emptyGround(), geo: a.geo || null, locks: a.locks || {} });
}
function pack(d) {
  return {
    sample: !!d.sample, updatedAt: d.updatedAt, templates: d.templates, objSets: d.objSets || [], activeMapId: d.activeMapId,
    maps: d.maps.map(function (m) { return m.id === d.activeMapId ? { id: m.id, name: m.name, mapW: d.mapW, mapD: d.mapD, buildings: d.buildings, roads: d.roads, greens: d.greens, skybridges: d.skybridges || [], movers: d.movers || [], phases: d.phases || [], traffic: d.traffic || emptyTraffic(), parking: d.parking || emptyParking(), ground: d.ground || emptyGround(), geo: d.geo || undefined, locks: d.locks && Object.keys(d.locks).length ? d.locks : undefined, intro: m.intro } : m; })
  };
}
function safeUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  return /^(https?:|mailto:)/i.test(u) ? u : '';
}
function linkText(l) {
  if (l.label && String(l.label).trim()) return String(l.label).trim();
  var h = safeUrl(l.url);
  try { return new URL(h).hostname || h; } catch (e) { return h; }
}

function normSteps(arr) {
  return (Array.isArray(arr) ? arr : []).filter(function (s) { return s && s.id; }).map(function (s) {
    return {
      id: String(s.id), name: String(s.name || 'Untitled step'), stageId: String(s.stageId || ''),
      links: (Array.isArray(s.links) ? s.links : []).filter(function (l) { return l && l.id; }).map(function (l) { return { id: String(l.id), label: String(l.label || ''), url: String(l.url || '') }; })
    };
  });
}
function normStages(arr) {
  return (Array.isArray(arr) ? arr : []).filter(function (g) { return g && g.id; }).map(function (g) { return { id: String(g.id), name: String(g.name || 'Untitled stage') }; });
}
// every step must sit in a known stage
function fixSop(stages, steps) {
  if (stages.some(function (g) { return g.id === 'pl' && g.name === 'Planning'; })) {
    stages = stages.filter(function (g) { return g.id !== 'pl'; });
    steps = steps.filter(function (st) { return st.stageId !== 'pl'; });
  }
  stages = stages.slice();
  var known = {}; stages.forEach(function (g) { known[g.id] = true; });
  var orphan = steps.some(function (st) { return !known[st.stageId]; });
  if (orphan && !stages.length) { stages.push({ id: 'st-gen', name: 'General' }); known['st-gen'] = true; }
  steps = steps.map(function (st) { return known[st.stageId] ? st : Object.assign({}, st, { stageId: stages[0].id }); });
  return { stages: stages, steps: steps };
}
function normalize(d) {
  if (!d || typeof d !== 'object') return null;
  var legacy = null, templates;
  if (Array.isArray(d.templates)) {
    templates = d.templates.filter(function (t) { return t && t.id; }).map(function (t) { var f = fixSop(normStages(t.stages), normSteps(t.steps)); return { id: String(t.id), name: String(t.name || 'Untitled template'), stages: f.stages, steps: f.steps }; });
  } else if (Array.isArray(d.steps)) {
    legacy = fixSop([], normSteps(d.steps));
    templates = [{ id: 't1', name: 'Standard construction steps', stages: legacy.stages, steps: legacy.steps }];
  } else return null;
  var maps = null;
  if (Array.isArray(d.maps) && d.maps.length) maps = d.maps.map(function (m) { return normMap(m, legacy); }).filter(function (m) { return !!m; });
  else if (Array.isArray(d.buildings)) maps = [normMap(Object.assign({}, d, { id: String(d.id || 'm1'), name: String(d.name || 'Main campus') }), legacy)];
  if (!maps || !maps.length) return null;
  return unpack({
    sample: !!d.sample,
    updatedAt: d.updatedAt || new Date().toISOString(),
    activeMapId: String(d.activeMapId || maps[0].id),
    maps: maps,
    templates: templates,
    objSets: normObjSets(d.objSets)
  });
}
// Object sets: groups of map objects the owner saved to place again as one (e.g. a parking block).
// Positions are relative to the set's top-left corner; w × d is the set's size. Shared by all maps.
function normObjSets(arr) {
  if (!Array.isArray(arr)) return [];
  var num = function (v, def) { var n = Number(v); return isFinite(n) ? n : def; };
  return arr.filter(function (st) { return st && st.id; }).map(function (st) {
    var m = normMapBase({ id: 'set', buildings: st.buildings, roads: st.roads, greens: st.greens, skybridges: st.skybridges, movers: st.movers }, null);
    return { id: String(st.id), name: String(st.name || 'My set'), w: Math.max(1, num(st.w, 100)), d: Math.max(1, num(st.d, 100)),
      buildings: m.buildings, roads: m.roads, greens: m.greens, skybridges: m.skybridges, movers: m.movers };
  }).filter(function (st) { return st.buildings.length + st.roads.length + st.greens.length + st.movers.length > 0; });
}
function normMap(d, legacy) {
  var m = normMapBase(d, legacy);
  return m ? fixPhases(m, d.phases) : null;
}
// The height of a road's end: 0 to 30 m, in steps of 0.1 m
function roadHeight(n) { return Math.round(clamp(n, 0, 30) * 10) / 10; }
// The box on the map that a moving car stays in: its middle and size
function carArea(a, num) {
  return a && typeof a === 'object' && num(a.w, 0) >= 10 && num(a.d, 0) >= 10 ? { x: num(a.x, 0), y: num(a.y, 0), w: Math.min(num(a.w, 0), 20000), d: Math.min(num(a.d, 0), 20000) } : undefined;
}
function normMapBase(d, legacy) {
  if (!d || typeof d !== 'object' || !d.id) return null;
  var num = function (v, def) { var n = Number(v); return isFinite(n) ? n : def; };
  return {
    id: String(d.id),
    name: String(d.name || 'Untitled map'),
    mapW: clamp(num(d.mapW, 1400), 400, MAP_MAX),
    mapD: clamp(num(d.mapD, 900), 400, MAP_MAX),
    geo: normGeo(d.geo),
    locks: normLocks(d.locks),
    intro: normIntro(d.intro),
    buildings: (Array.isArray(d.buildings) ? d.buildings : []).filter(function (b) { return b && b.id; }).map(function (b) {
      var bSop = Array.isArray(b.steps) ? fixSop(normStages(b.stages), normSteps(b.steps)) : (legacy ? JSON.parse(JSON.stringify(legacy)) : { stages: [], steps: [] });
      return {
        id: String(b.id), code: String(b.code || ''), name: String(b.name || ''), type: String(b.type || 'Office'),
        x: num(b.x, 200), y: num(b.y, 200), w: num(b.w, 120), d: num(b.d, 90), floors: num(b.floors, 2),
        target: String(b.target || ''), owner: String(b.owner || ''),
        blocked: !!b.blocked, blockNote: String(b.blockNote || ''), updatedAt: b.updatedAt || '',
        budget: (function (bg) {
          if (!bg || typeof bg !== 'object') return defaultBudget();
          return {
            tranches: (Array.isArray(bg.tranches) ? bg.tranches : []).filter(function (t) { return t && t.id; }).map(function (t) { return normTranche(t, num); }),
            pos: (Array.isArray(bg.pos) ? bg.pos : []).filter(function (o) { return o && o.id; }).map(function (o) { return normPo(o, num); })
          };
        })(b.budget),
        milestones: (Array.isArray(b.milestones) ? b.milestones : []).filter(function (m) { return m && m.id; }).map(function (m) { return { id: String(m.id), name: String(m.name || ''), date: String(m.date || ''), stepId: String(m.stepId || ''), done: !!m.done }; }),
        bstate: ['construction', 'operation'].indexOf(b.bstate) >= 0 ? b.bstate : 'built', nonIT: !!b.nonIT, phaseId: String(b.phaseId || ''),
        stages: bSop.stages, steps: bSop.steps, splitDir: b.splitDir === 'ns' ? 'ns' : 'ew',
        parts: Array.isArray(b.parts) && b.parts.length
          ? b.parts.slice(0, 2).map(function (p, i) { return { id: String(p.id || 'p' + (i + 1)), name: String(p.name || (i ? 'Second half' : 'First half')), done: Array.isArray(p.done) ? p.done.map(String) : [] }; })
          : [{ id: 'p1', name: 'Whole building', done: Array.isArray(b.done) ? b.done.map(String) : [] }],
        lock: b.lock ? true : undefined,
        templateId: b.templateId ? String(b.templateId) : (legacy && !Array.isArray(b.steps) ? 't1' : ''),
        logos: normLogos(b.logos, num),
        inside: normInside(b.inside)
      };
    }),
    roads: (Array.isArray(d.roads) ? d.roads : []).filter(function (r) { return r && r.id; }).map(function (r) { var isRd = ['round', 'lot', 'pond', 'walk', 'fence', 'median', 'solar', 'yard'].indexOf(r.shape) < 0; /* straight and curved roads */ return { id: String(r.id), lock: r.lock ? true : undefined, x: num(r.x, 200), y: num(r.y, 200), w: num(r.w, 200), ang: num(r.ang, 0), inner: num(r.inner, 0), shape: (r.shape === 'round' || r.shape === 'lot' || r.shape === 'pond' || r.shape === 'walk' || r.shape === 'fence' || r.shape === 'curve' || r.shape === 'median' || r.shape === 'solar' || r.shape === 'yard') ? r.shape : 'road', d: num(r.d, 30), gravel: r.shape === 'yard' && r.gravel ? true : undefined, walk: r.shape === 'median' && r.walk ? true : undefined, walkW: (isRd || r.shape === 'median') && r.walkW != null ? clamp(num(r.walkW, 4), 1, 200) : undefined, walkPos: (isRd || r.shape === 'median') && (r.walkPos === 'a' || r.walkPos === 'b') ? r.walkPos : undefined, stallW: r.shape === 'lot' && r.stallW != null ? clamp(num(r.stallW, 9.4), 3, 80) : undefined, stallD: r.shape === 'lot' && r.stallD != null ? clamp(num(r.stallD, 18), 2, 400) : undefined, panD: r.shape === 'solar' && r.panD != null ? clamp(num(r.panD, 20), 3, 4000) : undefined, panGap: r.shape === 'solar' && r.panGap != null ? clamp(num(r.panGap, 7), 0, 400) : undefined, lineW: r.shape === 'lot' && r.lineW != null ? clamp(num(r.lineW, 1.5), 0.3, 6) : undefined, stallAng: r.shape === 'lot' && r.stallAng != null ? clamp(Math.round(num(r.stallAng, 90)), 30, 90) : undefined, rows: r.shape === 'lot' && Number(r.rows) === 1 ? 1 : undefined, rowSide: r.shape === 'lot' && Number(r.rows) === 1 && r.rowSide === 'b' ? 'b' : undefined, sweep: r.shape === 'curve' ? clamp(num(r.sweep, 90), 15, 270) : undefined,
      lvl: isRd && num(r.lvl, 0) > 0 ? 1 : undefined,
      hA: isRd && (r.hA != null || r.hB != null) ? roadHeight(num(r.hA, 0)) : undefined, hB: isRd && (r.hA != null || r.hB != null) ? roadHeight(num(r.hB, 0)) : undefined,
      lanesA: isRd && r.lanesA != null ? clamp(Math.round(num(r.lanesA, 1)), 0, 6) : undefined, lanesB: isRd && r.lanesB != null ? clamp(Math.round(num(r.lanesB, 1)), 0, 6) : undefined,
      median: isRd && r.median ? true : undefined, medianW: isRd && r.medianW != null ? clamp(num(r.medianW, 12), 2, 200) : undefined, medianWalk: isRd && r.median && r.medianWalk ? true : undefined }; }),
    skybridges: (Array.isArray(d.skybridges) ? d.skybridges : []).filter(function (k) { return k && k.id && k.a && k.b; }).map(function (k) { return { id: String(k.id), lock: k.lock ? true : undefined, a: String(k.a), b: String(k.b), level: num(k.level, 2), w: num(k.w, 14), off: num(k.off, 0) }; }),
    movers: (Array.isArray(d.movers) ? d.movers : []).filter(function (m) { return m && m.id; }).map(function (m) {
      return { id: String(m.id), lock: m.lock ? true : undefined, kind: m.kind === 'person' ? 'person' : 'car', x: num(m.x, 200), y: num(m.y, 200), ang: num(m.ang, 0), len: clamp(num(m.len, 200), 20, 4000),
        speed: ['slow', 'fast'].indexOf(m.speed) >= 0 ? m.speed : 'normal', rev: !!m.rev, color: /^#[0-9a-f]{6}$/i.test(String(m.color || '')) ? m.color : '#2F5D9C',
        area: m.kind !== 'person' ? carArea(m.area, num) : undefined };
    }),
    greens: (Array.isArray(d.greens) ? d.greens : []).filter(function (g) { return g && g.id; }).map(function (g) { return { id: String(g.id), lock: g.lock ? true : undefined, kind: GREEN_DEF[g.kind] ? g.kind : 'tree', x: num(g.x, 100), y: num(g.y, 100), s: clamp(num(g.s, 1), 0.5, 2), fx: !!g.fx, fz: !!g.fz }; }),
    traffic: normTraffic(d.traffic, num),
    parking: normParking(d.parking, num),
    ground: normGround(d.ground, num)
  };
}

