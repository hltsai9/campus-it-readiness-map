class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- suggested objects, votes and the admin's review queue (see js/suggestions.js) ----
  sugLoad() { var a = null; try { a = JSON.parse(window.localStorage.getItem(SUG_KEY)); } catch (e) {} return sugList(a); }
  sugPut(list) {
    this.setState({ sug: list });
    try { window.localStorage.setItem(SUG_KEY, JSON.stringify(list)); copySave(); } catch (e) { this.setState({ saveBad: true }); }
  }
  // This browser's own id, so one browser has one vote. The name is only what someone typed, and may be empty.
  sugMe() {
    if (this._me) return this._me;
    var m = null;
    try { m = JSON.parse(window.localStorage.getItem(ME_KEY)); } catch (e) {}
    if (!m || !m.id) { m = { id: uid('p'), name: '' }; try { window.localStorage.setItem(ME_KEY, JSON.stringify(m)); } catch (e) {} }
    return (this._me = m);
  }
  sugNamed(name) { this._me = { id: this.sugMe().id, name: sugText(name, 60) }; try { window.localStorage.setItem(ME_KEY, JSON.stringify(this._me)); } catch (e) {} }
  sugHere() { var id = this.state.data.activeMapId; return this.state.sug.filter(function (i) { return i.map === id; }); }
  sugPatch(id, fn) { this.sugPut(this.sugLoadNew().map(function (i) { return i.id === id ? fn(i) : i; })); }
  // Another tab may have added something since; start from what is stored.
  sugLoadNew() { return sugMerge(this.state.sug, this.sugLoad(), true).list; }
  sugStart(kind, pt) {
    var m = this.makeObj(kind, pt);
    if (!SUG_LISTS[m.t]) return;
    if (m.t === 'b') m.obj.name = '';
    this.setState({ sugDraft: { kind: kind, t: m.t, obj: m.obj, note: '', by: this.sugMe().name }, sugSel: null });
  }
  sugDraftSet(p) { this.setState(function (s) { return s.sugDraft ? { sugDraft: Object.assign({}, s.sugDraft, { obj: Object.assign({}, s.sugDraft.obj, p) }) } : null; }); }
  sugSend() {
    var f = this.state.sugDraft, me, it;
    if (!f) return;
    this.sugNamed(f.by); me = this.sugMe();
    it = sugClean({ id: uid('s'), map: this.state.data.activeMapId, mapName: this.curMapName(), kind: f.kind, t: f.t, obj: Object.assign({}, f.obj, f.t === 'b' ? { name: sugText(f.obj.name, 80) || 'New building' } : {}), note: f.note, by: me.name, who: me.id, at: new Date().toISOString(), votes: {}, st: 'open', stAt: '' });
    if (it) this.sugPut(this.sugLoadNew().concat([it]));
    this.setState({ sugDraft: null, sugSel: it ? it.id : null });
  }
  sugVote(id, v) {
    var me = this.sugMe().id;
    this.sugPatch(id, function (i) {
      if (i.who === me || i.st !== 'open') return i;
      var votes = Object.assign({}, i.votes), had = votes[me] && votes[me].v;
      votes[me] = { v: had === v ? 0 : v, at: new Date().toISOString() };
      return Object.assign({}, i, { votes: votes });
    });
  }
  sugMark(id, st, why) { this.sugPatch(id, function (i) { return Object.assign({}, i, { st: st, stAt: new Date().toISOString(), why: sugText(why, 200) }); }); }
  sugAccept(id) {
    if (!this.can('map')) return;
    var it = this.state.sug.filter(function (i) { return i.id === id; })[0], key = it && SUG_LISTS[it.t];
    if (!it || it.map !== this.state.data.activeMapId) return;
    this.setData(function (d) {
      if (d[key].some(function (x) { return x.id === it.obj.id; })) return d;
      var obj = Object.assign({}, it.obj), o = Object.assign({}, d);
      if (it.t === 'b') Object.assign(obj, { budget: defaultBudget(), updatedAt: new Date().toISOString() });
      o[key] = d[key].concat([obj]);
      return o;
    });
    this.sugMark(id, 'yes', '');
    this.setState({ toast: 'Added ' + sugName(it) + ' to the map. To change it, click it in Edit map.' });
  }
  sugShow(i) { this.setState({ sugSel: i.id }); this.flyTo({ x: Number(i.obj.x), y: Number(i.obj.y), w: Number(i.obj.w) || 40, d: Number(i.obj.d) || 40, floors: i.t === 'b' ? i.obj.floors : 1 }); }
  // What goes in someone's file for the admin: everything still open that this browser knows, with all its votes
  sugOut() { return this.state.sug.filter(function (i) { return i.st === 'open' || i.st === 'gone'; }); }
  saveSugFile() {
    var name = 'campus-suggestions-' + fileDate() + '.json';
    saveTextFile(name, JSON.stringify({ kind: SUG_FILE, v: 1, savedAt: new Date().toISOString(), suggestions: this.sugOut() }, null, 2) + '\n');
    this.setState({ fileMsg: 'Saved ' + name + ' to your downloads. Send it to the admin.', fileErr: '' });
  }
  // Takes in the suggestions of an opened file. Returns what was new.
  sugTake(arr, decide) {
    var r = sugMerge(this.sugLoadNew(), sugList(arr), decide);
    this.sugPut(r.list);
    return r;
  }
  sugVals(isEdit) {
    var self = this, s = this.state, me = this.sugMe().id, admin = this.can('map'), here = this.sugHere(), area = isEdit && this.area() === 'suggest', f = s.sugDraft, out = { area: area, admin: admin, notAdmin: !admin, sec: !!this.team(), viewer: !admin && !this.team() };
    var open = here.filter(function (i) { return i.st === 'open'; }), all = s.sug.filter(function (i) { return i.st === 'open'; }), have = {};
    s.data.maps.forEach(function (m) { have[m.id] = m.name; });
    var n = all.filter(function (i) { return have[i.map]; }).length;
    out.n = n; out.hasN = n > 0; out.seg = 'seg' + (area ? ' on' : ''); out.go = function () { self.goArea('suggest'); };
    if (!area) return Object.assign(out, { marks: [], tags: [], rows: [], old: [], others: [], hasDraft: false, f: {} });
    // most confirmed first, then the newest
    open = open.map(function (i) { return { i: i, c: sugTally(i) }; }).sort(function (a, b) { return (b.c.yes - b.c.no) - (a.c.yes - a.c.no) || (a.i.at < b.i.at ? 1 : -1); });
    out.rows = open.map(function (x) {
      var i = x.i, mine = i.who === me, v = (i.votes[me] || {}).v || 0, ask = s.sugAsk === i.id;
      return { id: i.id, name: sugName(i), kind: i.t === 'b' ? 'Building, ' + i.obj.floors + (i.obj.floors === 1 ? ' floor' : ' floors') : '', isB: i.t === 'b', who: (mine ? 'You' : i.by || 'No name given') + ' · ' + trWhen(i.at), note: i.note, hasNote: !!i.note, votes: sugVoteText(x.c), nUp: String(x.c.yes), nDown: String(x.c.no),
        cls: 'tritem' + (s.sugSel === i.id ? ' on' : ''), mine: mine, canVote: !mine, up: v === 1, down: v === -1, upCls: 'btn sm' + (v === 1 ? ' primary' : ''), downCls: 'btn sm' + (v === -1 ? ' primary' : ''),
        voteUp: function () { self.sugVote(i.id, 1); }, voteDown: function () { self.sugVote(i.id, -1); }, show: function () { self.sugShow(i); }, back: function () { self.sugMark(i.id, 'gone', ''); },
        admin: admin && !ask, asking: admin && ask, accept: function () { self.sugAccept(i.id); }, ask: function () { self.setState({ sugAsk: i.id, sugWhy: '' }); }, no: function () { self.sugMark(i.id, 'no', self.state.sugWhy); self.setState({ sugAsk: '', sugWhy: '' }); }, keep: function () { self.setState({ sugAsk: '' }); } };
    });
    out.why = s.sugWhy || ''; out.setWhy = function (e) { self.setState({ sugWhy: e.target.value }); };
    out.none = !open.length && !f; out.some = open.length > 0; out.head = open.length === 1 ? '1 waiting for an admin' : open.length + ' waiting for an admin';
    out.old = here.filter(function (i) { return i.st === 'yes' || i.st === 'no'; }).sort(function (a, b) { return a.stAt < b.stAt ? 1 : -1; }).slice(0, 50).map(function (i) {
      return { name: sugName(i), word: i.st === 'yes' ? 'Accepted' : 'Declined', cls: 'lytag ' + (i.st === 'yes' ? 'add' : 'del'), why: i.why, hasWhy: !!i.why, admin: admin, again: function () { self.sugMark(i.id, 'open', ''); } };
    });
    out.hasOld = out.old.length > 0;
    var oth = {}; all.forEach(function (i) { if (i.map !== s.data.activeMapId && have[i.map]) oth[i.map] = (oth[i.map] || 0) + 1; });
    out.others = Object.keys(oth).map(function (id) { return { text: oth[id] + ' more on ' + have[id], pick: function () { self.switchMap(id); } }; }); out.hasOthers = out.others.length > 0;
    // the form for a new one
    out.hasDraft = !!f;
    var b = f && f.t !== 'g' ? objBox(f.t, f.obj) : null, set = function (k, lo, hi) { return function (e) { var x = parseFloat(e.target.value), p = {}; if (!isFinite(x)) return; p[k] = r1(fromM(clamp(x, lo, hi))); self.sugDraftSet(p); }; };
    var up = function (k) { return function (e) { var p = {}; p[k] = e.target.value; self.setState(function (st) { return st.sugDraft ? { sugDraft: Object.assign({}, st.sugDraft, p) } : null; }); }; };
    out.f = f ? { label: addLabel(f.kind), isB: f.t === 'b', name: f.obj.name, setName: function (e) { self.sugDraftSet({ name: e.target.value }); }, note: f.note, setNote: up('note'), by: f.by, setBy: up('by'),
      hasW: !!b, hasD: !!b && b.kind === 'box', wLabel: b && b.kind === 'round' ? 'Across (m)' : b && b.kind === 'line' ? 'Length (m)' : 'Width (m)', w: b ? toM(Number(f.obj.w)) : 0, d: b ? toM(Number(f.obj.d)) : 0,
      setW: function (e) { var x = parseFloat(e.target.value); if (!isFinite(x)) return; var w = r1(fromM(clamp(x, 3, 1000))); self.sugDraftSet(b.kind === 'round' ? { w: w, d: w } : { w: w }); }, setD: set('d', 3, 1000),
      floors: f.obj.floors, setFloors: function (e) { var x = Math.round(Number(e.target.value)); if (x > 0) self.sugDraftSet({ floors: clamp(x, 1, 40) }); },
      send: function () { self.sugSend(); }, cancel: function () { self.setState({ sugDraft: null }); } } : {};
    // on the map: a dashed outline and a tag, in pixels from the middle of the map area
    var v = s.view, deep = this.camDeep(), W = Number(s.data.mapW) || 1400, D = Number(s.data.mapD) || 900, el = this._wheelEl, vw = el ? el.clientWidth : 1040, vh = el ? el.clientHeight : 790;
    var scr = function (p, h) { var c = camSee(v, deep, { x: p[0] - W / 2, y: p[1] - D / 2, h: h }); return [r1(c.x + vw / 2), r1(c.y + vh / 2)]; };
    out.marks = []; out.tags = [];
    var draw = function (i, key, cls, label) {
      var g = sugShape(i), low = g.pts.map(function (p) { return scr(p, 0); }), top = g.h ? g.pts.map(function (p) { return scr(p, g.h); }) : low;
      var path = function (q) { return 'M' + q.map(function (p) { return p[0] + ' ' + p[1]; }).join('L') + 'Z'; }, dd = path(low);
      if (g.h) dd += path(top) + low.map(function (p, k) { return 'M' + p[0] + ' ' + p[1] + 'L' + top[k][0] + ' ' + top[k][1]; }).join('');
      out.marks.push({ id: key, d: dd, cls: 'sugm ' + cls });
      var x = 0, y = Infinity; top.forEach(function (p) { x += p[0] / top.length; y = Math.min(y, p[1]); });
      if (x > -40 && x < vw + 40 && y > -20 && y < vh + 40) out.tags.push({ id: key, st: 'left: ' + Math.round(x) + 'px; top: ' + Math.round(y - 8) + 'px', cls: 'sugt ' + cls, label: label });
    };
    open.forEach(function (x) { var on = s.sugSel === x.i.id, c = x.c; draw(x.i, x.i.id, on ? 'on' : '', open.length > 25 && !on ? '?' : sugName(x.i) + (c.yes || c.no ? ' · ' + c.yes + ' yes, ' + c.no + ' no' : '')); });
    if (f) draw(f, 'draft', 'draft', 'Your ' + addLabel(f.kind).toLowerCase());
    out.vb = '0 0 ' + vw + ' ' + vh;
    var mineN = s.sug.filter(function (i) { return i.st === 'open' && i.who === me; }).length, votedN = s.sug.filter(function (i) { return i.st === 'open' && i.votes[me] && i.votes[me].v; }).length;
    out.toSend = mineN || votedN ? 'You have ' + sugCountText(mineN, votedN) + ' in this browser. The admin sees them once you send this file.' : 'Nothing to send yet.';
    out.canSend = !!(mineN || votedN); out.cantSend = !out.canSend;
    out.save = function () { if (self.team()) self.saveTeamFile(); else self.saveSugFile(); };
    return out;
  }
}
