class Component extends DCLogic { // one part of the app class, see src/README.md
  // ---- OpenStreetMap import ----
  openOsm() {
    var d = this.state.data, g = d.geo;
    this._osmRaw = null;
    this.setState({ modal: 'osm', osm: { loc: g ? g.lat.toFixed(5) + ', ' + g.lon.toFixed(5) : '', wM: g && g.wM ? Math.round(g.wM) : 600, dM: g && g.dM ? Math.round(g.dM) : 400,
      name: '', b: true, r: true, w: true, p: true, align: true, where: 'new', busy: '', err: '', counts: null, src: '' } });
  }
  osmSet(patch, replan) {
    var self = this;
    this.setState(function (s) { return { osm: Object.assign({}, s.osm, patch) }; }, function () { if (replan) self.osmReplan(); });
  }
  osmOpts() {
    var o = this.state.osm, d = this.state.data, U = U_PER_M, here = o.where === 'here';
    var wM = clamp(Number(o.wM) || 600, 100, MAP_MAX / U), dM = clamp(Number(o.dM) || 400, 100, MAP_MAX / U);
    var src = this._osmSrc || {};
    // adding to a map that was imported before: keep that map's turn, so both imports line up
    var fixed = here && d.geo && o.align ? -(Number(d.geo.north) || 0) * Math.PI / 180 : null;
    return { lat: src.lat, lon: src.lon, wM: here ? d.mapW / U : wM, dM: here ? d.mapD / U : dM, want: { b: o.b, r: o.r, w: o.w, p: o.p }, align: o.align, grid: fixed,
      mapW: here ? d.mapW : r1(wM * U), mapD: here ? d.mapD : r1(dM * U), cx: (here ? d.mapW : wM * U) / 2, cy: (here ? d.mapD : dM * U) / 2 };
  }
  osmReplan() {
    if (!this._osmRaw || !this._osmSrc) { this._osmPlan = null; return; }
    var plan = null, err = '';
    try { plan = osmBuild(this._osmRaw, this.osmOpts()); } catch (e) { err = 'The data could not be turned into a map: ' + (e && e.message || e); }
    this._osmPlan = plan;
    this.osmSet({ counts: plan ? plan.counts : null, north: plan ? plan.north : 0, err: err });
  }
  osmFetch() {
    var self = this, o = this.state.osm, at = osmParseLoc(o.loc);
    if (!at) { this.osmSet({ err: 'Paste a link from openstreetmap.org or Google Maps, or type the latitude and longitude, such as 33.4242, -111.9281.' }); return; }
    var wM = clamp(Number(o.wM) || 600, 100, MAP_MAX / U_PER_M), dM = clamp(Number(o.dM) || 400, 100, MAP_MAX / U_PER_M);
    var bb = osmBBox(at.lat, at.lon, wM + 100, dM + 100), q = osmQuery(bb);
    this.osmSet({ busy: 'Getting OpenStreetMap data…', err: '', counts: null, wM: wM, dM: dM });
    var get = function (url, opt, ms) {
      var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
      return fetch(url, Object.assign({}, opt, ctl ? { signal: ctl.signal } : {})).then(function (r) {
        if (tm) clearTimeout(tm);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }, function (e) { if (tm) clearTimeout(tm); throw e; });
    };
    var overpass = function (i) {
      if (i >= OSM_OVERPASS.length) return Promise.reject(new Error('overpass'));
      return get(OSM_OVERPASS[i], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 60000)
        .then(osmParse).catch(function () { return overpass(i + 1); });
    };
    // if the Overpass servers are busy or blocked, read the area from the main OpenStreetMap API in tiles
    var api = function () {
      var tiles = osmApiTiles(bb), got = [], k = 0;
      var next = function () {
        if (k >= tiles.length) return osmMerge(got);
        self.osmSet({ busy: 'Getting OpenStreetMap data… (part ' + (k + 1) + ' of ' + tiles.length + ')' });
        var tl = tiles[k++];
        return get(osmApiUrl(tl), {}, 90000).then(function (t) { got.push(osmParse(t)); return next(); }, function (e) {
          // too much data in one tile: fetch it in four smaller ones
          if (/HTTP 400|HTTP 509/.test(String(e && e.message)) && tl.e - tl.w > 0.0015) { Array.prototype.splice.apply(tiles, [k, 0].concat(osmSplit(tl))); return next(); }
          throw e;
        });
      };
      return next();
    };
    overpass(0).catch(api).then(function (raw) {
      if (self.state.modal !== 'osm') return;
      self._osmRaw = raw; self._osmSrc = { lat: at.lat, lon: at.lon };
      self.osmSet({ busy: '', src: 'OpenStreetMap, ' + wM + ' × ' + dM + ' m around ' + at.lat.toFixed(5) + ', ' + at.lon.toFixed(5) }, true);
    }, function (e) {
      self.osmSet({ busy: '', err: 'OpenStreetMap could not be reached (' + (e && e.message || e) + '). Check the internet connection, or download the area as an .osm file from openstreetmap.org (Export) and use “Use a file”.' });
    });
  }
  osmReadFile(file) {
    var self = this;
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      var raw;
      try { raw = osmParse(String(rd.result || '')); } catch (e) { self.osmSet({ err: String(e && e.message || e) }); return; }
      var o = self.state.osm, at = osmParseLoc(o.loc), ext = osmExtent(raw), patch = { err: '', src: file.name };
      if (!ext && !at) { self.osmSet({ err: 'This file has no map data in it.' }); return; }
      // a place typed earlier that is nowhere near this file's data: use the file's own area instead
      if (at && ext && (Math.abs(at.lat - ext.lat) * OSM_M_PER_DEG > ext.dM + 500 || Math.abs(at.lon - ext.lon) * OSM_M_PER_DEG * Math.cos(ext.lat * Math.PI / 180) > ext.wM + 500)) at = null;
      if (!at) {
        at = { lat: ext.lat, lon: ext.lon };
        patch.loc = ext.lat.toFixed(5) + ', ' + ext.lon.toFixed(5);
        patch.wM = Math.round(clamp(ext.wM, 100, MAP_MAX / U_PER_M)); patch.dM = Math.round(clamp(ext.dM, 100, MAP_MAX / U_PER_M));
      }
      self._osmRaw = raw; self._osmSrc = at;
      self.osmSet(patch, true);
    };
    rd.onerror = function () { self.osmSet({ err: 'This file could not be read.' }); };
    rd.readAsText(file);
  }
  osmApply() {
    var plan = this._osmPlan, o = this.state.osm;
    if (!plan || !this._osmSrc || !this.can('map')) return;
    var opt = this.osmOpts();
    var geo = { src: 'osm', lat: this._osmSrc.lat, lon: this._osmSrc.lon, wM: r1(opt.wM), dM: r1(opt.dM), north: plan.north, at: new Date().toISOString() };
    if (o.where === 'here') {
      this.setData(function (d) {
        var lots = plan.roads.filter(function (r) { return r.shape === 'lot'; }), rest = plan.roads.filter(function (r) { return r.shape !== 'lot'; });
        return Object.assign({}, d, { buildings: d.buildings.concat(plan.buildings), roads: lots.concat(d.roads, rest), geo: geo });
      });
    } else {
      var p = pack(this.state.data);
      var nm = { id: uid('m'), name: String(o.name || '').trim() || 'Campus from OpenStreetMap', mapW: opt.mapW, mapD: opt.mapD, buildings: plan.buildings, roads: plan.roads, greens: [], skybridges: [], movers: [], phases: [], geo: geo };
      p.maps = p.maps.concat([nm]); p.activeMapId = nm.id; p.updatedAt = new Date().toISOString();
      this.histPush();
      this.setState({ data: unpack(p) });
      this.queueSave();
      this.resetMapUi();
    }
    this._osmRaw = null; this._osmPlan = null;
    this.setState({ modal: null, osm: null, sel: null, extra: [] });
    var self = this;
    requestAnimationFrame(function () { self.fitView(null, true); });
  }
  osmVals() {
    var self = this, o = this.state.osm || {}, c = o.counts, sw = function (on) { return 'pillsw' + (on ? ' on' : ''); };
    var tg = function (k) { return function () { var p = {}; p[k] = !self.state.osm[k]; self.osmSet(p, true); }; };
    var num = function (k) { return function (e) { var p = {}; p[k] = e.target.value; self.osmSet(p, self.state.osm.where === 'new' && !!self._osmRaw); }; };
    var parts = [];
    if (c) {
      if (o.b) parts.push(c.b + ' building' + (c.b === 1 ? '' : 's') + (c.wings ? ' (' + c.wings + ' extra wing' + (c.wings === 1 ? '' : 's') + ' for L- and U-shapes)' : ''));
      if (o.r) parts.push(c.r + ' road piece' + (c.r === 1 ? '' : 's') + (c.c ? ' (' + c.c + ' curved)' : ''));
      if (o.p && c.y) parts.push(c.y + ' substation yard' + (c.y === 1 ? '' : 's'));
      if (o.w) parts.push(c.w + ' walkway piece' + (c.w === 1 ? '' : 's'));
      if (o.p) parts.push(c.p + ' parking lot' + (c.p === 1 ? '' : 's'));
    }
    var n = Math.abs(Number(o.north) || 0);
    return {
      loc: o.loc || '', setLoc: function (e) { self.osmSet({ loc: e.target.value, err: '' }); },
      wM: o.wM, dM: o.dM, setW: num('wM'), setD: num('dM'), name: o.name || '', setName: function (e) { self.osmSet({ name: e.target.value }); },
      b: !!o.b, r: !!o.r, w: !!o.w, p: !!o.p, align: !!o.align,
      bCls: sw(o.b), rCls: sw(o.r), wCls: sw(o.w), pCls: sw(o.p), alignCls: sw(o.align),
      toggleB: tg('b'), toggleR: tg('r'), toggleW: tg('w'), togglePk: tg('p'), toggleAlign: tg('align'),
      isNew: o.where !== 'here', isHere: o.where === 'here',
      newCls: 'tab' + (o.where !== 'here' ? ' on' : ''), hereCls: 'tab' + (o.where === 'here' ? ' on' : ''),
      setNew: function () { self.osmSet({ where: 'new' }, true); }, setHere: function () { self.osmSet({ where: 'here' }, true); },
      fetch: function () { self.osmFetch(); }, notBusy: !o.busy, isBusy: !!o.busy, busy: o.busy || '',
      onFile: function (e) { var f = e.target.files && e.target.files[0]; self.osmReadFile(f); try { e.target.value = ''; } catch (er) {} },
      hasErr: !!o.err, err: o.err || '', hasPlan: !!c && !o.busy, src: o.src || '',
      summary: parts.length ? 'Ready to add ' + parts.join(', ') + '.' : 'Nothing to add: turn on at least one kind of object.',
      hasTilted: !!(c && c.tilted && o.b), tilted: c && c.tilted ? c.tilted + ' building' + (c.tilted === 1 ? ' is' : 's are') + ' turned against the map. The map draws buildings square to it, so ' + (c.tilted === 1 ? 'it keeps' : 'they keep') + ' their real size but not their angle.' : '',
      hasTurn: !!(c && o.align && n >= 0.5), turn: 'To keep buildings square, the map is turned ' + r1(n) + '°. The compass shows true north.',
      canApply: !!c && parts.length > 0 && !o.busy, cantApply: !(c && parts.length > 0 && !o.busy),
      apply: function () { self.osmApply(); }
    };
  }
}
