// ---- who is using the page: everyone (look only), a team (its own part of the map) or an admin (all of it) ----
// This guides people and prevents accidents. It is not protection: a page without a server can't check who someone is,
// and anyone can pick another role. Never add a password here.
var ROLE_KEY = 'campus-it-readiness:role';
var ROLE_LIST = [['view', 'Viewer'], ['security', 'Security team'], ['budget', 'Budget team'], ['construction', 'Construction team'], ['operation', 'Operation team'], ['admin', 'Admin']];
// layers: traffic and parking. track: changes something under Tracking, which is budget (phases, tranches, requests, orders) or
// build (progress, milestones, blocked). steps: construction steps and templates. map: everything else.
// The operation team only looks for now. It gets its own right when buildings have an interior map.
var ROLE_CAN = {
  view: {}, operation: {},
  security: { layers: true }, budget: { track: true, budget: true }, construction: { track: true, build: true },
  admin: { layers: true, map: true, track: true, budget: true, build: true, steps: true }
};
function roleFrom(v) {
  v = String(v == null ? '' : v).trim().toLowerCase().replace(/ team$/, '');
  return { viewer: 'view', everyone: 'view', operations: 'operation' }[v] || (ROLE_CAN.hasOwnProperty(v) ? v : '');
}
// A link such as index.html?role=security wins, then what this browser used last, then looking only.
function startRole() {
  var r = '';
  try { r = roleFrom(new URLSearchParams(window.location.search).get('role')); } catch (e) {}
  if (r) { try { window.localStorage.setItem(ROLE_KEY, r); } catch (e) {} return r; }
  try { r = roleFrom(window.localStorage.getItem(ROLE_KEY)); } catch (e) {}
  return r || 'view';
}
