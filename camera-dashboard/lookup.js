// Finds a device's room and rack from what a person types or pastes. The real devices come from the list maps/devices.csv, or
// from a website described in maps/device-lookup.js. Without either file the answers come from a made-up list. See maps/README.md.
var LOOKUP_MAX = 5; // names tried from one text
// The device names in a text, the likeliest first: those after a word like "host", then anything that looks like a name
function deviceNames(text, pattern, known) {
  text = String(text || '').slice(0, 20000).trim(); if (!text) return [];
  var out = [], add = function (n) { n = String(n || '').replace(/^[\s"'([<]+|[\s"')\]>.,;:]+$/g, ''); if (n && n.length < 120 && !out.some(function (o) { return o.toLowerCase() === n.toLowerCase(); })) out.push(n); };
  if (known && /\s/.test(text)) { // names from the device list come first, whatever they look like
    if (known.has(text.toLowerCase())) return [text];
    text.split(/[\s,;=()[\]<>"'|]+/).forEach(function (w) { w = w.replace(/^[.:]+|[.:]+$/g, ''); if (out.length < LOOKUP_MAX && w && (known.has(w.toLowerCase()) || known.has(w.split('.')[0].toLowerCase()) || known.has(w.replace(/^[^:]*:/, '').toLowerCase()))) add(known.has(w.toLowerCase()) || w.indexOf(':') < 0 ? w : w.replace(/^[^:]*:/, '')); });
    if (out.length) return out;
  }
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
// ---- the list in maps/devices.csv ----
var DEVICE_FILE = 'maps/devices.csv', deviceList = { map: null, error: '' }; // map: device name in small letters -> { name, room, rack }
function csvRows(text) { // the cells of every row. Reads commas, semicolons or tabs, and cells in quotes.
  text = String(text).replace(/^\uFEFF/, ''); var top = text.split(/\r?\n/, 1)[0], sep = ['\t', ';', ','].reduce(function (a, b) { return top.split(b).length > top.split(a).length ? b : a; }), rows = [], row = [], cell = '', q = false, i, c;
  for (i = 0; i <= text.length; i++) { c = text[i];
    if (q && c !== undefined) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else q = false; }
    else if (c === '"' && !cell.trim()) { q = true; cell = ''; }
    else if (c === sep || c === '\n' || c === undefined) { row.push(cell.trim()); cell = ''; if (c !== sep) { if (row.some(Boolean)) rows.push(row); row = []; } }
    else cell += c;
  } return rows;
}
function splitPlace(v) { // "xxx-DC1-R1-A01" is rack A01 in room xxx-DC1-R1, and "A-01" is only a rack
  var m = /^(?:(.+)[-_\/\s])?([A-Za-z]{1,3}[-_ ]?\d{1,3})$/.exec(v); if (m) return { room: m[1] || '', rack: m[2] };
  var cut = v.lastIndexOf('-'); return cut > 0 ? { room: v.slice(0, cut), rack: v.slice(cut + 1) } : { room: '', rack: v };
}
function readDevices(text) { // gives the map, or throws a sentence that says what is wrong with the file
  var rows = csvRows(text), head = (rows[0] || []).map(function (s) { return /\d/.test(s) ? '' : s.toLowerCase().replace(/[^a-z]+/g, ' ').trim(); }), col = function (l) { for (var i = 0; i < l.length; i++) { var k = head.indexOf(l[i]); if (k >= 0) return k; } return -1; }, out = new Map();
  var name = col(['device name', 'device', 'devicename', 'hostname', 'host name', 'host', 'server name', 'server', 'ci name', 'ci', 'asset name', 'asset', 'name']), room = col(['room', 'room name', 'room id', 'data hall', 'hall']), rack = col(['rack', 'rack number', 'rack no', 'rack name', 'rack id', 'cabinet']), place = col(['room rack', 'roomrack', 'rack location', 'location', 'place', 'position']);
  if (name >= 0 || room >= 0 || rack >= 0 || place >= 0) { rows.shift(); if (name < 0) throw new Error('has no column called Device'); if (rack < 0) rack = place; if (rack < 0 && room < 0) throw new Error('has no column called Rack'); }
  else { name = 0; if ((rows[0] || []).length > 2) { room = 1; rack = 2; } else rack = 1; }
  rows.forEach(function (r) {
    var n = r[name], a = room >= 0 ? r[room] || '' : '', b = rack >= 0 ? r[rack] || '' : '', p; if (!n || !(a || b) || out.has(n.toLowerCase())) return;
    if (!a) { p = splitPlace(b); a = p.room; b = p.rack; } else if (b.toLowerCase().indexOf(a.toLowerCase()) === 0) b = b.slice(a.length).replace(/^[-_\/\s]+/, '');
    out.set(n.toLowerCase(), { name: n, room: a, rack: b });
  });
  if (!out.size) throw new Error('has no devices in it'); return out;
}
function useDevices(text) { try { deviceList = { map: readDevices(text), error: '' }; } catch (e) { deviceList = { map: null, error: 'The file devices.csv ' + e.message + '.' }; } return deviceList; }
// Asks for the file once, when the page opens. No such file is fine.
var devicesReady = (async function () {
  if (typeof fetch !== 'function' || !/^https?:$/.test(location.protocol)) return;
  try { var res = await fetch(DEVICE_FILE, { cache: 'no-cache', credentials: 'same-origin' }), text = res.ok ? await res.text() : ''; if (/^\s*</.test(text)) text = ''; // a page in place of the file means that there is none
    if (text.trim()) useDevices(text); else if (res.ok || res.status === 404) return; else deviceList.error = 'The file devices.csv could not be opened (' + res.status + ').'; } catch (e) {}
})();
function listedDevice(n) { return deviceList.map ? deviceList.map.get(n.toLowerCase()) || null : null; }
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
  var L = window.DEVICE_LOOKUP, ask = async function (n) { var r = listedDevice(n); return r ? { room: r.room, rack: r.rack, src: 'devices.csv' } : L ? askLookup(L, n) : deviceList.map ? null : sampleLookup(list, n); };
  for (var i = 0; i < names.length; i++) {
    var n = names[i], r = await ask(n), dot = n.indexOf('.'); if (!r && dot > 0 && /[A-Za-z]/.test(n.slice(0, dot))) { r = await ask(n.slice(0, dot)); if (r) n = n.slice(0, dot); }
    if (r) return { name: n, room: r.room, rack: r.rack, src: r.src || '' };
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
