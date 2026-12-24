// ---- who is using the page: everyone (look only), the security team (traffic and parking layers) or an admin (all of it) ----
// This guides people and prevents accidents. It is not protection: a page without a server can't check who someone is,
// and anyone can pick another role. Never add a password here.
var ROLE_KEY = 'campus-it-readiness:role';
var ROLE_LIST = [['view', 'Viewer'], ['security', 'Security team'], ['admin', 'Admin']];
var ROLE_CAN = { view: {}, security: { layers: true }, admin: { layers: true, map: true, track: true } };
function roleFrom(v) {
  v = String(v == null ? '' : v).trim().toLowerCase();
  return { view: 'view', viewer: 'view', everyone: 'view', security: 'security', 'security team': 'security', admin: 'admin' }[v] || '';
}
// A link such as index.html?role=security wins, then what this browser used last, then looking only.
function startRole() {
  var r = '';
  try { r = roleFrom(new URLSearchParams(window.location.search).get('role')); } catch (e) {}
  if (r) { try { window.localStorage.setItem(ROLE_KEY, r); } catch (e) {} return r; }
  try { r = roleFrom(window.localStorage.getItem(ROLE_KEY)); } catch (e) {}
  return r || 'view';
}
