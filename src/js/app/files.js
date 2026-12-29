class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- files: save, open, and trade each team's work with the admin (see js/team-work.js) ----
  curMapName() { var d = this.state.data, n = 'Map'; d.maps.forEach(function (m) { if (m.id === d.activeMapId) n = m.name; }); return n; }
  // The whole map in one file, with the construction templates its buildings use. demomap/ takes the same file.
  saveMapFile() {
    var p = pack(this.state.data), m = p.maps.filter(function (x) { return x.id === p.activeMapId; })[0], used = {};
    (m.buildings || []).forEach(function (b) { if (b.templateId) used[b.templateId] = true; });
    var out = Object.assign({ kind: MAP_FILE, savedAt: new Date().toISOString() }, m, { templates: p.templates.filter(function (t) { return used[t.id]; }), suggestions: this.sugHere().filter(function (i) { return i.st !== 'gone'; }) });
    var name = fileSlug(m.name) + '-map-' + fileDate() + '.json';
    saveTextFile(name, JSON.stringify(out, null, 2) + '\n');
    this.setState({ fileMsg: 'Saved ' + name + ' to your downloads.', fileErr: '' });
  }
  saveAllFile() {
    var name = 'campus-maps-backup-' + fileDate() + '.json';
    saveTextFile(name, JSON.stringify(Object.assign(pack(this.state.data), { sample: false, suggestions: this.state.sug }), null, 2) + '\n');
    this.setState({ fileMsg: 'Saved ' + name + ' to your downloads.', fileErr: '' });
  }
  // Only this team's part of the map, for the admin
  saveTeamFile() {
    var d = this.state.data, t = this.team();
    if (!t) return;
    var out = { kind: TEAM_FILE, v: 1, team: t, mapId: d.activeMapId, mapName: this.curMapName(), savedAt: new Date().toISOString(), base: this.baseAll(t)[d.activeMapId] || null, work: teamSnap(t, d) };
    if (t === 'security') out.versions = (d.traffic || {}).versions || [];
    out.suggestions = this.sugOut();
    var name = fileSlug(this.curMapName()) + '-' + TEAMS[t].file + '-' + fileDate() + '.json';
    saveTextFile(name, JSON.stringify(out, null, 2) + '\n');
    this.setState({ fileMsg: 'Saved ' + name + ' to your downloads. Send it to the admin.', fileErr: '' });
  }
  // base: a team's part of each map as it was when the team started on it, as { map: snapshot }
  baseAll(team) {
    var get = function (k) { try { return JSON.parse(window.localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, all = get(TEAM_BASE_KEY), old;
    if (team === 'security' && !all.security) { old = get(BASE_KEY); all.security = {}; Object.keys(old).forEach(function (id) { all.security[id] = teamSnap('security', old[id]); }); }
    return all[team] || {};
  }
  basePut(team, maps) {
    var all = {};
    try { all = JSON.parse(window.localStorage.getItem(TEAM_BASE_KEY)) || {}; } catch (e) {}
    all[team] = maps;
    try { window.localStorage.setItem(TEAM_BASE_KEY, JSON.stringify(all)); copySave(); } catch (e) { this.setState({ saveBad: true }); }
  }
  // remember the starting point of every map that has none yet, or of every map (fresh)
  baseKeep(fresh) {
    var t = this.team(), hit = false;
    if (!t) return;
    var all = this.baseAll(t);
    pack(this.state.data).maps.forEach(function (m) { if (fresh || !all[m.id]) { all[m.id] = teamSnap(t, m); hit = true; } });
    if (hit) this.basePut(t, all);
  }
  // Back from Admin: what was changed as Admin goes into the starting point, and the team's own unsent work stays unsent.
  // was: the maps as they were when the team left
  baseSkip(team, was) {
    var all = this.baseAll(team), old = {};
    was.forEach(function (m) { old[m.id] = m; });
    pack(this.state.data).maps.forEach(function (m) {
      if (!all[m.id] || !old[m.id]) { all[m.id] = teamSnap(team, m); return; }
      all[m.id] = teamRebase(team, all[m.id], teamSnap(team, old[m.id]), teamSnap(team, m));
    });
    this.basePut(team, all);
  }
  // Several files can be opened at once: suggestions and votes are added up, the others are asked about one by one.
  openFiles(files) {
    var self = this, list = Array.prototype.slice.call(files || []), texts = [], left = list.length;
    if (!left) return;
    list.forEach(function (f, k) {
      var rd = new FileReader(), done = function (t) { texts[k] = t; if (!--left) self.openTexts(texts); };
      rd.onerror = function () { done(''); };
      rd.onload = function () { done(String(rd.result || '')); };
      rd.readAsText(f);
    });
  }
  openTexts(texts) {
    var self = this, news = 0, votes = 0, nf = 0, lost = {}, have = {};
    this.state.data.maps.forEach(function (m) { have[m.id] = true; });
    this._files = []; this._fileBad = '';
    texts.forEach(function (t) {
      var j = null;
      try { j = JSON.parse(t); } catch (e) {}
      if (!j || (j.kind !== SUG_FILE && j.kind !== LAYER_FILE && j.kind !== TEAM_FILE)) { self._files.push(t); return; }
      // setState waits for the next drawing, so add everything up first
      var add = sugList(j.suggestions);
      add.forEach(function (i) { if (!have[i.map]) lost[i.id] = true; });
      if (add.length || j.kind === SUG_FILE) { nf++; self._sugAll = sugMerge(self._sugAll || self.sugLoadNew(), add, false); news += self._sugAll.news; votes += self._sugAll.votes; self._sugAll = self._sugAll.list; }
      if (j.kind !== SUG_FILE && (self.can('map') || !add.length)) self._files.push(t);
    });
    if (nf) {
      this.sugPut(this._sugAll); this._sugAll = null;
      var n = Object.keys(lost).length, some = sugCountText(news, votes);
      this.setState({ modal: null, fileErr: '', fileMsg: '', toast: (some ? 'Added ' + some + ' from ' + (nf === 1 ? 'the file.' : nf + ' files.') : 'Nothing new in ' + (nf === 1 ? 'that file.' : 'those files.')) + (n ? ' ' + n + (n === 1 ? ' is' : ' are') + ' for a map that isn’t in this browser.' : '') });
    }
    this.nextFile();
  }
  // The next file waits until what the last one put in has landed, or it would work on the map from before.
  nextFile() { var self = this; this.setState({}, function () { var t = (self._files || []).shift(); if (t !== undefined) self.openText(t); else if (self._fileBad) { self.setState({ fileErr: self._fileBad, modal: self.state.modal || 'files' }); self._fileBad = ''; } }); }
  // A file that can't be opened: go on with the others, then say so
  badFile(m) {
    if ((this._fileBad || '').indexOf(m) < 0) this._fileBad = (this._fileBad ? this._fileBad + ' ' : '') + m;
    this.setState({ fileMsg: '' }); this.nextFile();
  }
  openText(text) {
    var j = null, bad = function (m, s) { s.badFile(m); };
    try { j = JSON.parse(text); } catch (e) { j = null; }
    if (!j || typeof j !== 'object') return bad('That isn’t a file saved from this page.', this);
    if (j.kind === LAYER_FILE || j.kind === TEAM_FILE) return this.openTeamFile(j);
    var one = Array.isArray(j.buildings) && !Array.isArray(j.maps), n = null;
    if (one && !j.id) j.id = 'map-' + fileSlug(j.name);
    try { n = one ? normalize({ templates: Array.isArray(j.templates) ? j.templates : [], maps: [j] }) : normalize(j); } catch (e) { n = null; }
    if (!n) return bad('That isn’t a map saved from this page.', this);
    var p = pack(n), have = {};
    p.sug = j.suggestions; p.whole = !one; // a backup of everything
    this.state.data.maps.forEach(function (m) { have[m.id] = true; });
    // An admin's own copy is only replaced after a question. Everyone else opens the admin's latest, and keeps their own work.
    if (this.can('map') && p.maps.some(function (m) { return have[m.id]; })) { this.setState({ modal: 'openmap', openP: p, fileErr: '', fileMsg: '' }); return; }
    this.putMaps(p, false);
  }
  putMaps(p, asNew) {
    var self = this, admin = this.can('map'), cur = pack(this.state.data), kept = 0, clash = 0, first = '';
    var maps = cur.maps.slice();
    p.maps.forEach(function (m) {
      var at = -1; maps.forEach(function (x, i) { if (x.id === m.id) at = i; });
      if (at >= 0 && asNew) { m = Object.assign({}, m, { id: uid('m'), name: m.name + ' (from file)' }); at = -1; }
      if (!admin) {
        // whatever a team did in this browser and the admin doesn't have yet goes on top of the new map
        Object.keys(TEAMS).forEach(function (t) {
          var base = self.baseAll(t), fresh = teamSnap(t, m);
          if (!base[m.id] && t !== self.team()) return;
          if (at >= 0 && base[m.id]) {
            var ch = teamChanges(t, base[m.id], teamSnap(t, maps[at]), fresh, m).filter(function (c) { return !c.gone; });
            kept += ch.length; clash += ch.filter(function (c) { return c.clash; }).length;
            m = teamApply(t, m, ch, function () { return true; });
            if (t === 'security') m.traffic = Object.assign({}, m.traffic, { versions: layerVersions((m.traffic || {}).versions, (maps[at].traffic || {}).versions) });
          }
          base[m.id] = fresh;
          self.basePut(t, base);
        });
      }
      if (at >= 0) maps[at] = m; else maps.push(m);
      if (!first) first = m.id;
    });
    // From a backup, an admin who replaces their maps gets the templates and sets back as they were too
    var tp = {}, tpl = cur.templates, sets = cur.objSets || [], over = admin && !asNew && p.whole, byId = function (l) { var o = {}; (l || []).forEach(function (x) { o[x.id] = x; }); return o; };
    if (over) { var nt = byId(p.templates); tpl = tpl.map(function (t) { return nt[t.id] || t; }); }
    if (admin && p.whole) { var ns = byId(p.objSets), hs = byId(sets); sets = sets.map(function (x) { return over && ns[x.id] || x; }).concat((p.objSets || []).filter(function (x) { return !hs[x.id]; })); }
    tpl.forEach(function (t) { tp[t.id] = true; });
    var out = Object.assign({}, cur, { sample: false, maps: maps, activeMapId: first, updatedAt: new Date().toISOString(), objSets: sets, templates: tpl.concat(p.templates.filter(function (t) { return !tp[t.id]; })) });
    if (admin) this.histPush();
    else { this._undo = []; this._redo = []; }
    if (!asNew && p.sug) this.sugTake(p.sug, true); // the queue comes along, with what the admin decided
    var note = 'Opened ' + (p.maps.length === 1 ? '“' + p.maps[0].name + '”.' : p.maps.length + ' maps.');
    if (kept) note += ' Your own work is still there: ' + kept + (kept === 1 ? ' change' : ' changes') + ' on top of the new map.';
    if (clash) note += ' The admin also changed ' + clash + ' of them. Yours show here, and the admin picks when they open your file.';
    this.setState({ data: unpack(out), modal: null, openP: null, fileErr: '', fileMsg: '', toast: note, histU: admin ? this._undo.length : 0, histR: 0 });
    this._dirty = true; this.queueSave();
    this.resetMapUi();
    this.nextFile();
  }
  openTeamFile(raw) {
    var d = this.state.data, to = null, j = teamFileOf(raw);
    if (!j) { this.badFile('This file is from a team that this page doesn’t know. A newer version of the page may open it.'); return; }
    if (!this.can('map')) { this.badFile('This file is work from the ' + TEAMS[j.team].name + ' for the admin to open. To get the latest map, ask the admin for a map file.'); return; }
    d.maps.forEach(function (m) { if (m.id === String(j.mapId)) to = m; });
    if (!to) d.maps.forEach(function (m) { if (!to && m.name === String(j.mapName)) to = m; });
    if (!to) { this.badFile('This work is for the map “' + String(j.mapName || 'without a name').slice(0, 80) + '”, which isn’t in this browser. Open that map first.'); return; }
    // Only suggestions and votes in it: those are in already, so there is nothing to ask.
    var here = pack(d).maps.filter(function (m) { return m.id === to.id; })[0];
    if (sugList(j.suggestions).length && !teamChanges(j.team, j.base, j.work, teamSnap(j.team, here), here).length) { this.nextFile(); return; }
    if (to.id !== d.activeMapId) this.switchMap(to.id, true);
    this.setState({ modal: 'layers', layIn: j, layTake: {}, fileErr: '', fileMsg: '' });
  }
  // Worked out again on every drawing, so it always compares with the map as it is now
  layerIn() { var s = this.state, j = s.layIn; return s.modal === 'layers' && j ? teamChanges(j.team, j.base, j.work, teamSnap(j.team, s.data), s.data) : []; }
  layerTakes(c) { var v = this.state.layTake[c.key]; return !c.gone && (v === undefined ? !c.clash : v); }
  acceptLayers() {
    var self = this, j = this.state.layIn, sec = j.team === 'security', ch = this.layerIn(), n = ch.filter(function (c) { return self.layerTakes(c); }).length;
    var at = new Date().toISOString(), theirs = sec ? normTraffic({ versions: j.versions }, layerNum).versions : [];
    this.setData(function (d) {
      var t = d.traffic || emptyTraffic(), out = teamApply(j.team, d, ch, function (c) { return self.layerTakes(c); });
      if (!sec) return out;
      var vers = layerVersions(t.versions, theirs);
      if (n) vers = vers.concat([{ id: uid('tv'), at: at, note: 'Before the security team’s changes', routes: trClone(t.routes), marks: trClone(t.marks), closures: trClone(t.closures || []), periods: trClone(t.periods || []) }]).slice(-80);
      out.traffic = Object.assign({}, out.traffic, { versions: vers });
      return out;
    });
    if (sec) this.setTrOn(true);
    this.setState({ modal: null, layIn: null, toast: n ? 'Put in ' + n + (n === 1 ? ' change' : ' changes') + ' from the ' + TEAMS[j.team].name + '. ' + (sec ? 'The traffic layer from before is under History in Traffic and routes.' : 'Undo takes ' + (n === 1 ? 'it' : 'them') + ' back.') : 'Nothing was put in.' });
    this.nextFile();
  }
  fileVals() {
    var self = this, s = this.state, d = s.data, admin = this.can('map'), t = this.team(), out = {};
    var pick = function (e) { self.openFiles(e.target.files); try { e.target.value = ''; } catch (x) {} };
    if (s.modal === 'layers' && s.layIn) {
      var ch = this.layerIn(), word = { add: 'New', chg: 'Changed', del: 'Removed' }, roads = {}, last = '';
      d.roads.forEach(function (r) { roads[r.id] = true; });
      out.inRows = ch.map(function (c) {
        var on = self.layerTakes(c), set = function (v) { return function () { var k = Object.assign({}, self.state.layTake); k[c.key] = v; self.setState({ layTake: k }); }; };
        var lost = c.gone ? 'This building isn’t on your map any more, so this can’t go in.' : c.theirs && c.part.k === 'traffic.closures' && c.theirs.kind === 'lane' && !roads[c.theirs.road] ? 'Its road isn’t on your map, so it won’t show.' : '';
        var head = c.group && c.group !== last, all = head ? ch.filter(function (x) { return x.group === c.group && !x.gone; }) : [], allOn = all.length > 0 && all.every(function (x) { return self.layerTakes(x); });
        last = c.group;
        return { head: !!head && all.length > 0, group: c.group, allText: allOn ? 'Use none' : 'Use all', allPick: function () { var k = Object.assign({}, self.state.layTake); all.forEach(function (x) { k[x.key] = !allOn; }); self.setState({ layTake: k }); }, name: c.kind + ': ' + c.name, detail: c.detail, hasDetail: !!c.detail, word: word[c.st], cls: 'lytag ' + c.st, on: on, clash: c.clash && !c.gone, plain: !c.clash && !c.gone, toggle: function () { set(!on)(); },
          mineCls: 'btn sm' + (on ? '' : ' primary'), theirsCls: 'btn sm' + (on ? ' primary' : ''), mine: set(false), theirs: set(true), notOn: !on, lost: !!lost, lostText: lost };
      });
      var n = ch.filter(function (c) { return self.layerTakes(c); }).length;
      out.inTeam = TEAMS[s.layIn.team].name; out.inStays = TEAMS[s.layIn.team].stays;
      out.inNone = !ch.length; out.inSome = ch.length > 0; out.inMap = this.curMapName(); out.inWhen = trWhen(s.layIn.savedAt);
      out.inClash = ch.some(function (c) { return c.clash && !c.gone; }); out.inNoBase = !s.layIn.base;
      out.inBtn = n ? 'Put in ' + n + (n === 1 ? ' change' : ' changes') : 'Close';
      out.accept = function () { if (n) self.acceptLayers(); else { self.setState({ modal: null, layIn: null }); self.nextFile(); } };
    }
    var unsent = 0;
    // While something is dragged the last count stays, so a drawing with hundreds of objects moves smoothly
    if (t && this.drag && this.drag.moved && this._unsent) unsent = this._unsent;
    else if (t && (s.mode !== 'present' || s.modal === 'files')) { var b = this.baseAll(t)[d.activeMapId]; unsent = b ? teamChanges(t, b, teamSnap(t, d), b, d).length : 0; this._unsent = unsent; }
    return Object.assign(out, {
      open: s.modal === 'files', isIn: s.modal === 'layers' && !!s.layIn, isOpenMap: s.modal === 'openmap' && !!s.openP,
      show: function () { self.setState({ modal: 'files', fileErr: '', fileMsg: '' }); }, admin: admin, sec: !!t, viewer: !admin && !t, what: t ? TEAMS[t].what : '', inTrack: !!t && this.can('track') && s.mode !== 'inside', inInside: t === 'operation' && s.mode === 'inside',
      msg: s.fileMsg || '', hasMsg: !!s.fileMsg, err: s.fileErr || '', hasErr: !!s.fileErr,
      saveMap: function () { self.saveMapFile(); }, saveAll: function () { self.saveAllFile(); }, saveTeam: function () { self.saveTeamFile(); }, saveSug: function () { self.saveSugFile(); }, noSug: !this.sugOut().length, pick: pick,
      unsentN: unsent === 0 ? '' : unsent === 1 ? '1 change' : unsent + ' changes',
      foot: !!t && (unsent > 0 || !!s.fileMsg || !!s.fileErr), footTr: !!t && this.can('track') && s.mode !== 'inside' && (unsent > 0 || !!s.fileMsg || !!s.fileErr), footIn: t === 'operation' && s.mode === 'inside' && (unsent > 0 || !!s.fileMsg || !!s.fileErr),
      unsent: unsent === 0 ? 'No changes yet since you got this map.' : unsent === 1 ? '1 change since you got this map.' : unsent + ' changes since you got this map.',
      openName: s.openP ? s.openP.maps.map(function (m) { return '“' + m.name + '”'; }).join(', ') : '',
      openReplace: function () { self.putMaps(self.state.openP, false); }, openNew: function () { self.putMaps(self.state.openP, true); },
      toast: s.toast || '', hasToast: !!s.toast, closeToast: function () { self.setState({ toast: '' }); }
    });
  }
}
