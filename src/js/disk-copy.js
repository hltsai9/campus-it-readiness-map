// ---- a second copy of the saved work, only when the page is opened from a file on disk ----
// Chrome sometimes loses the last change in localStorage when a page opened from disk is reloaded soon after saving
// (seen in Chrome 159: in about one of six reloads the page got an older copy, or none). IndexedDB keeps it.
// Both carry the time of the save, and a newer second copy wins when the page starts. Served from a website, nothing here runs.
var COPY_AT_KEY = 'campus-it-readiness:saved-at', COPY_DB = 'campus-it-readiness-map';
function copyOn() { try { return window.location.protocol === 'file:' && !!window.indexedDB; } catch (e) { return false; } }
function copyStore(mode, fn) {
  try {
    var q = window.indexedDB.open(COPY_DB, 1);
    q.onupgradeneeded = function () { q.result.createObjectStore('copy'); };
    q.onsuccess = function () { var db = q.result; try { var t = db.transaction('copy', mode); t.oncomplete = function () { db.close(); }; fn(t.objectStore('copy')); } catch (e) { db.close(); } };
  } catch (e) {}
}
// Call after the maps, the suggestions or a team’s starting point were saved
function copySave() {
  if (!copyOn()) return;
  var at = Date.now(), items = {};
  try {
    [LS_KEY, SUG_KEY, TEAM_BASE_KEY].forEach(function (k) { items[k] = window.localStorage.getItem(k); });
    window.localStorage.setItem(COPY_AT_KEY, String(at));
  } catch (e) { return; }
  copyStore('readwrite', function (s) { s.put({ at: at, items: items }, 'last'); });
}
// Calls fn(items) when the second copy is newer than what localStorage holds, after putting it back there
function copyLoad(fn) {
  if (!copyOn()) return;
  copyStore('readonly', function (s) {
    var g = s.get('last');
    g.onsuccess = function () {
      var r = g.result, at = 0;
      try { at = Number(window.localStorage.getItem(COPY_AT_KEY)) || 0; } catch (e) {}
      if (!r || !r.items || !(r.at > at)) return;
      try { Object.keys(r.items).forEach(function (k) { if (typeof r.items[k] === 'string') window.localStorage.setItem(k, r.items[k]); }); window.localStorage.setItem(COPY_AT_KEY, String(r.at)); } catch (e) {}
      fn(r.items);
    };
  });
}
