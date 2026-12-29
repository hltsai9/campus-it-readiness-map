// Finds a device's room and rack from what a person types or pastes. The real lookup is described in maps/device-lookup.js
// (see maps/sample-device-lookup.js). Without that file the answers come from a made-up list.
var LOOKUP_MAX = 5; // names tried from one text
// The device names in a text, the likeliest first: those after a word like "host", then anything that looks like a name
function deviceNames(text, pattern) {
  text = String(text || '').slice(0, 20000).trim(); if (!text) return [];
  var out = [], add = function (n) { n = String(n || '').replace(/^[\s"'([<]+|[\s"')\]>.,;:]+$/g, ''); if (n && n.length < 120 && !out.some(function (o) { return o.toLowerCase() === n.toLowerCase(); })) out.push(n); };
  if (pattern) { // the person's own pattern, over and over through the text
    for (var rest = text, m; rest && (m = rest.match(pattern)) && out.length < LOOKUP_MAX;) { if (pattern.global) { m.forEach(add); break; } add(m[1] || m[0]); rest = rest.slice(m.index + Math.max(1, m[0].length)); }
    if (out.length) return out.slice(0, LOOKUP_MAX);
  }
  if (!/\s/.test(text)) { add(text); return out; } // one word is the name itself
  var clean = text.replace(/\S+@\S+|https?:\/\/\S+/g, ' ');
  Array.from(clean.matchAll(/\b(?:device|host|hostname|host name|node|server|switch|router|ci|asset|source|instance)\b(?:\s+name)?\s*(?:=|:|\bis\b)\s*["']?([A-Za-z0-9][A-Za-z0-9._-]*[A-Za-z0-9])/gi)).forEach(function (m) { add(m[1]); });
  (clean.match(/[A-Za-z0-9][A-Za-z0-9._-]*[A-Za-z0-9]/g) || []).forEach(function (w) {
    if (!/[A-Za-z]/.test(w) || !/\d/.test(w)) return; // letters and a number
    if (/^\d{4}-\d\d-\d\dT?/.test(w) || /^\d+(\.\d+)?(ms|s|m|h|d|am|pm|gb|mb|tb|kb|c|f|v|w|kw|kva|st|nd|rd|th|u|x|gbps|mbps)$/i.test(w) || /^(p|sev|severity|level|tier|floor|rack|row|room|ipv|v|inc|chg|req|prb|ritm|utc|gmt)-?\d[\d.]*$/i.test(w)) return;
    add(w);
  });
  if (!out.length && text.split(/\s+/).length <= 3) add(text); // a short name with spaces in it
  return out.slice(0, LOOKUP_MAX);
}
// ---- the made-up list: two devices in every rack of the map ----
function sampleSlug(it, no) { return inRackTag(it, no).toLowerCase().replace(/[^a-z0-9]+/g, ''); }
function sampleDevice(it, no, kind) { return 'sample-' + kind + '-' + sampleSlug(it, no); }
function sampleLookup(list, name) {
  var m = /^sample-(switch|server)-([a-z0-9]+)$/i.exec(name), hit = null; if (!m) return null;
  list.forEach(function (it) { if (it.k !== 'racks' || hit) return; for (var i = 0; i < it.n; i++) { var no = inRackNo(it, i); if (sampleSlug(it, no) === m[2].toLowerCase()) { var r = inRoomAt(list.filter(function (q) { return q.f === it.f; }), it.x, it.y); hit = { room: r ? inName(r) : '', rack: inRackTag(it, no) }; return; } } });
  return hit;
}
// ---- the real lookup ----
function lookupPart(how, json, text) { // how: "data.room" in a JSON answer, or a pattern to find in a page's text
  if (!how) return ''; if (typeof how === 'function') return how(json, text) || '';
  if (typeof how.exec === 'function') { var m = how.exec(text); return m ? String(m[1] || m[0]).replace(/\s+/g, ' ').trim() : ''; }
  var v = String(how).split('.').reduce(function (o, k) { return o === null || o === undefined ? undefined : o[k]; }, json); return v === null || v === undefined || typeof v === 'object' ? '' : String(v).trim();
}
// Gives { room, rack } or null when there is no such device. Throws a sentence for the person when the lookup itself didn't work.
async function askLookup(L, name) {
  if (typeof L.find === 'function') { var r = await L.find(name); return r && (r.room || r.rack) ? { room: String(r.room || ''), rack: String(r.rack || '') } : null; }
  if (!L.url) throw new Error('The file maps/device-lookup.js has no url in it.');
  var url = new URL(String(L.url).split('{name}').join(encodeURIComponent(name)), location.href), stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 8000), res, text;
  try { res = await fetch(url, { credentials: L.signedIn ? 'include' : 'same-origin', headers: { Accept: 'application/json, text/html' }, signal: stop.signal }); text = await res.text(); }
  catch (e) { throw new Error(stop.signal.aborted ? 'The device website took too long to answer.' : 'The device website could not be reached from this page. It may be down, or it doesn’t allow this page to ask it.'); }
  finally { clearTimeout(t); }
  if (res.status === 404) return null;
  if (res.status === 401 || res.status === 403) throw new Error('The device website wants you to sign in first, or you have no access to it.');
  if (!res.ok) throw new Error('The device website answered with an error (' + res.status + ').');
  var json = null; try { json = JSON.parse(text); } catch (e) {}
  var out = { room: lookupPart(L.room, json, text), rack: lookupPart(L.rack, json, text) };
  if (!out.room && !out.rack && json === null && typeof L.room === 'string' && typeof L.rack === 'string') throw new Error('The device website sent a page, not data. It may want you to sign in first.');
  return out.room || out.rack ? out : null;
}
// The first of the names that the lookup knows. A name like switch-07.example.com is also tried without what follows the first dot.
async function findDevice(names, list) {
  var L = window.DEVICE_LOOKUP, ask = L ? function (n) { return askLookup(L, n); } : async function (n) { return sampleLookup(list, n); };
  for (var i = 0; i < names.length; i++) {
    var n = names[i], r = await ask(n), dot = n.indexOf('.'); if (!r && dot > 0 && /[A-Za-z]/.test(n.slice(0, dot))) { r = await ask(n.slice(0, dot)); if (r) n = n.slice(0, dot); }
    if (r) return { name: n, room: r.room, rack: r.rack };
  }
  return null;
}
// ---- from the answer's words to the map ----
function plainKey(s) { return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
function rackKey(s) { return plainKey(s).replace(/\b(rack|row|cabinet|cab)\b/g, '').replace(/\s+/g, '').replace(/\d+/g, function (d) { return String(Number(d)); }); } // Rack C-07, c07 and C 7 are the same
function placeDevice(list, r) {
  var rooms = list.filter(function (i) { return i.k === 'room'; }), want = plainKey(r.room), key = rackKey(r.rack), roomOf = function (it) { return inRoomAt(list.filter(function (q) { return q.f === it.f; }), it.x, it.y); };
  var same = want ? rooms.filter(function (i) { return plainKey(inName(i)) === want; }) : [];
  if (want && !same.length) same = rooms.filter(function (i) { var n = plainKey(inName(i)); return i.name && ((' ' + want + ' ').indexOf(' ' + n + ' ') >= 0 || (' ' + n + ' ').indexOf(' ' + want + ' ') >= 0); });
  var hits = []; if (key) list.forEach(function (it) { if (it.k !== 'racks') return; for (var i = 0; i < it.n; i++) { var no = inRackNo(it, i); if (rackKey(inRackTag(it, no)) === key) hits.push({ it: it, no: no, room: roomOf(it) }); } });
  var inn = hits.filter(function (q) { return same.indexOf(q.room) >= 0; });
  if (inn.length) return { it: inn[0].it, no: inn[0].no, many: inn.length > 1 };
  if (!same.length && hits.length === 1) return { it: hits[0].it, no: hits[0].no, noRoom: !!want };
  if (same.length === 1) return { room: same[0], noRack: !!key };
  return { none: true, manyRooms: same.length > 1 || hits.length > 1 };
}
