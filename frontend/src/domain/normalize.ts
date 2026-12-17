// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.
import { fixPhases, normPo, normTranche } from './budget';
import { clamp } from './format';
import { normLogos } from './logos';
import { MAP_SCHEMA } from './funding';
import { GREEN_DEF } from './greens';
import { emptyTraffic, normTraffic } from './traffic';

export function unpack(p) {
  var a = null;
  p.maps.forEach(function (m) { if (m.id === p.activeMapId) a = m; });
  if (!a) a = p.maps[0];
  return Object.assign({}, p, { activeMapId: a.id, mapW: a.mapW, mapD: a.mapD, buildings: a.buildings, roads: a.roads, greens: a.greens, skybridges: a.skybridges || [], movers: a.movers || [], phases: a.phases || [], pos: a.pos || [], traffic: a.traffic || emptyTraffic() });
}
export function pack(d) {
  return {
    sample: !!d.sample, updatedAt: d.updatedAt, templates: d.templates, activeMapId: d.activeMapId,
    maps: d.maps.map(function (m) { return m.id === d.activeMapId ? { id: m.id, name: m.name, mapW: d.mapW, mapD: d.mapD, buildings: d.buildings, roads: d.roads, greens: d.greens, skybridges: d.skybridges || [], movers: d.movers || [], phases: d.phases || [], pos: d.pos || [], traffic: d.traffic || emptyTraffic(), schemaVersion: MAP_SCHEMA } : m; })
  };
}
export function safeUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  return /^(https?:|mailto:)/i.test(u) ? u : '';
}
export function linkText(l) {
  if (l.label && String(l.label).trim()) return String(l.label).trim();
  var h = safeUrl(l.url);
  try { return new URL(h).hostname || h; } catch (e) { return h; }
}

export function normSteps(arr) {
  return (Array.isArray(arr) ? arr : []).filter(function (s) { return s && s.id; }).map(function (s) {
    return {
      id: String(s.id), name: String(s.name || 'Untitled step'), stageId: String(s.stageId || ''),
      links: (Array.isArray(s.links) ? s.links : []).filter(function (l) { return l && l.id; }).map(function (l) { return { id: String(l.id), label: String(l.label || ''), url: String(l.url || '') }; })
    };
  });
}
export function normStages(arr) {
  return (Array.isArray(arr) ? arr : []).filter(function (g) { return g && g.id; }).map(function (g) { return { id: String(g.id), name: String(g.name || 'Untitled stage') }; });
}
// every step must sit in a known stage
export function fixSop(stages, steps) {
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
export function normalize(d) {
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
  else if (Array.isArray(d.buildings)) maps = [normMap(Object.assign({}, d, { id: 'm1', name: 'Main campus' }), legacy)];
  if (!maps || !maps.length) return null;
  return unpack({
    sample: !!d.sample,
    updatedAt: d.updatedAt || new Date().toISOString(),
    activeMapId: String(d.activeMapId || maps[0].id),
    maps: maps,
    templates: templates
  });
}
export function normMap(d, legacy) {
  var m = normMapBase(d, legacy);
  if (!m) return null;
  m = fixPhases(m, d.phases, d.pos);
  m.schemaVersion = MAP_SCHEMA;
  return m;
}
export function normMapBase(d, legacy) {
  if (!d || typeof d !== 'object' || !d.id) return null;
  var num = function (v, def) { var n = Number(v); return isFinite(n) ? n : def; };
  return {
    id: String(d.id),
    name: String(d.name || 'Untitled map'),
    mapW: clamp(num(d.mapW, 1400), 400, 4000),
    mapD: clamp(num(d.mapD, 900), 400, 4000),
    buildings: (Array.isArray(d.buildings) ? d.buildings : []).filter(function (b) { return b && b.id; }).map(function (b) {
      var bSop = Array.isArray(b.steps) ? fixSop(normStages(b.stages), normSteps(b.steps)) : (legacy ? JSON.parse(JSON.stringify(legacy)) : { stages: [], steps: [] });
      return {
        id: String(b.id), code: String(b.code || ''), name: String(b.name || ''), type: String(b.type || 'Office'),
        x: num(b.x, 200), y: num(b.y, 200), w: num(b.w, 120), d: num(b.d, 90), floors: num(b.floors, 2),
        target: String(b.target || ''), owner: String(b.owner || ''),
        blocked: !!b.blocked, blockNote: String(b.blockNote || ''), updatedAt: b.updatedAt || '',
        budget: (function (bg) {
          if (!bg || typeof bg !== 'object') return { tranches: [], pos: [] };
          return {
            tranches: (Array.isArray(bg.tranches) ? bg.tranches : []).filter(function (t) { return t && t.id; }).map(function (t) { return normTranche(t, num); }),
            pos: (Array.isArray(bg.pos) ? bg.pos : []).filter(function (o) { return o && o.id; }).map(function (o) { return normPo(o, num); })
          };
        })(b.budget),
        milestones: (Array.isArray(b.milestones) ? b.milestones : []).filter(function (m) { return m && m.id; }).map(function (m) { return { id: String(m.id), name: String(m.name || ''), date: String(m.date || ''), stepId: String(m.stepId || ''), done: !!m.done }; }),
        bstate: ['construction', 'operation'].indexOf(b.bstate) >= 0 ? b.bstate : 'built', nonIT: !!b.nonIT, phaseId: String(b.phaseId || ''), phaseIds: Array.isArray(b.phaseIds) ? b.phaseIds.map(String) : null,
        stages: bSop.stages, steps: bSop.steps, splitDir: b.splitDir === 'ns' ? 'ns' : 'ew',
        parts: Array.isArray(b.parts) && b.parts.length
          ? b.parts.slice(0, 2).map(function (p, i) { return { id: String(p.id || 'p' + (i + 1)), name: String(p.name || (i ? 'Second half' : 'First half')), done: Array.isArray(p.done) ? p.done.map(String) : [] }; })
          : [{ id: 'p1', name: 'Whole building', done: Array.isArray(b.done) ? b.done.map(String) : [] }],
        templateId: b.templateId ? String(b.templateId) : (legacy && !Array.isArray(b.steps) ? 't1' : ''),
        logos: normLogos(b.logos, num)
      };
    }),
    roads: (Array.isArray(d.roads) ? d.roads : []).filter(function (r) { return r && r.id; }).map(function (r) { return { id: String(r.id), x: num(r.x, 200), y: num(r.y, 200), w: num(r.w, 200), ang: num(r.ang, 0), inner: num(r.inner, 0), shape: (r.shape === 'round' || r.shape === 'lot' || r.shape === 'pond' || r.shape === 'walk' || r.shape === 'fence' || r.shape === 'curve' || r.shape === 'median' || r.shape === 'solar' || r.shape === 'yard') ? r.shape : 'road', d: num(r.d, 30), gravel: r.shape === 'yard' && r.gravel ? true : undefined, sweep: r.shape === 'curve' ? clamp(num(r.sweep, 90), 15, 270) : undefined }; }),
    skybridges: (Array.isArray(d.skybridges) ? d.skybridges : []).filter(function (k) { return k && k.id && k.a && k.b; }).map(function (k) { return { id: String(k.id), a: String(k.a), b: String(k.b), level: num(k.level, 2), w: num(k.w, 14), off: num(k.off, 0) }; }),
    movers: (Array.isArray(d.movers) ? d.movers : []).filter(function (m) { return m && m.id; }).map(function (m) {
      return { id: String(m.id), kind: m.kind === 'person' ? 'person' : 'car', x: num(m.x, 200), y: num(m.y, 200), ang: num(m.ang, 0), len: clamp(num(m.len, 200), 20, 4000),
        speed: ['slow', 'fast'].indexOf(m.speed) >= 0 ? m.speed : 'normal', rev: !!m.rev, color: /^#[0-9a-f]{6}$/i.test(String(m.color || '')) ? m.color : '#2F5D9C' };
    }),
    greens: (Array.isArray(d.greens) ? d.greens : []).filter(function (g) { return g && g.id; }).map(function (g) { return { id: String(g.id), kind: GREEN_DEF[g.kind] ? g.kind : 'tree', x: num(g.x, 100), y: num(g.y, 100), s: clamp(num(g.s, 1), 0.5, 2), fx: !!g.fx, fz: !!g.fz }; }),
    traffic: normTraffic(d.traffic, num)
  };
}

// PO list upload: CSV with these columns (header names are matched loosely)
