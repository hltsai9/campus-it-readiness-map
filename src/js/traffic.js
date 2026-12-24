// ---- traffic layer: routes, road closed / detour signs, and saved versions ----
var TR_COLORS = ['#2563EB', '#E4572E', '#15803D', '#7C3AED', '#C2410C', '#0E7490', '#BE185D'];
function emptyTraffic() { return { routes: [], marks: [], versions: [], periods: [], closures: [] }; }
// Times of day: a route can be used only at some times (e.g. Morning arrival 6:00–9:00 AM). A route with none is used all day.
function normTrPeriods(a) {
  var hm = function (t, def) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2] : def; };
  return (Array.isArray(a) ? a : []).filter(function (p) { return p && p.id; }).slice(0, 12).map(function (p) {
    return { id: String(p.id), name: String(p.name || 'Time of day').slice(0, 60), from: hm(p.from, '07:00'), to: hm(p.to, '09:00') };
  });
}
function trMin(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? (Number(m[1]) % 24) * 60 + Number(m[2]) % 60 : 0; }
// is the minute of the day inside the period? A period can run past midnight (e.g. 7:00 PM–6:00 AM).
function trPerAt(p, mins) { var a = trMin(p.from), b = trMin(p.to); if (a === b) return true; return a < b ? mins >= a && mins < b : mins >= a || mins < b; }
function trClock(t) { var m = trMin(t), h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h < 12 ? 'AM' : 'PM'); }
function trSpan(p) { return trClock(p.from) + '–' + trClock(p.to); }
function trNowMin() { var t = new Date(); return t.getHours() * 60 + t.getMinutes(); }
function normTrRoutes(a, num) {
  return (Array.isArray(a) ? a : []).filter(function (r) { return r && r.id && Array.isArray(r.pts); }).map(function (r) {
    return { id: String(r.id), name: String(r.name || 'Route'), color: /^#[0-9a-f]{6}$/i.test(String(r.color || '')) ? r.color : TR_COLORS[0],
      periods: Array.isArray(r.periods) ? r.periods.map(String).filter(Boolean) : [],
      pts: r.pts.filter(function (q) { return Array.isArray(q) && q.length >= 2; }).map(function (q) { return [num(q[0], 0), num(q[1], 0)]; }) };
  }).filter(function (r) { return r.pts.length >= 2; });
}
function normTrMarks(a, num) {
  return (Array.isArray(a) ? a : []).filter(function (m) { return m && m.id; }).map(function (m) {
    return { id: String(m.id), kind: m.kind === 'detour' ? 'detour' : 'closed', x: num(m.x, 100), y: num(m.y, 100), note: String(m.note || '') };
  });
}
function normTraffic(t, num) {
  if (!t || typeof t !== 'object') return emptyTraffic();
  return {
    routes: normTrRoutes(t.routes, num), marks: normTrMarks(t.marks, num), periods: normTrPeriods(t.periods), closures: normTrClosures(t.closures, num),
    versions: (Array.isArray(t.versions) ? t.versions : []).filter(function (v) { return v && v.id; }).slice(-80).map(function (v) {
      return { id: String(v.id), at: String(v.at || ''), note: String(v.note || ''), routes: normTrRoutes(v.routes, num), marks: normTrMarks(v.marks, num),
        closures: Array.isArray(v.closures) ? normTrClosures(v.closures, num) : undefined, periods: Array.isArray(v.periods) ? normTrPeriods(v.periods) : undefined };
    })
  };
}
