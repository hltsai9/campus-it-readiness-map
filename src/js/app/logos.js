class Component extends DCLogic { // one part of the app class, see src/README.md
  // Logos: read the picture, keep it small enough to save, and add it to the building
  addLogoFile(bid, file) {
    var self = this;
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type || '')) { this.setState({ logoMsg: "That file isn't a picture this map can use. Pick a PNG, JPG, WebP, GIF or SVG file." }); return; }
    if (file.size > 10 * 1024 * 1024) { this.setState({ logoMsg: 'That picture is over 10 MB. Pick a smaller file.' }); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var iw = img.naturalWidth || 0, ih = img.naturalHeight || 0, isSvg = file.type === 'image/svg+xml';
        if (!iw || !ih) { iw = 512; ih = 512; }
        var k = isSvg ? 512 / Math.max(iw, ih) : Math.min(1, 512 / Math.max(iw, ih));
        var cw = Math.max(1, Math.round(iw * k)), ch = Math.max(1, Math.round(ih * k));
        var url = '';
        try {
          var c = document.createElement('canvas'); c.width = cw; c.height = ch;
          c.getContext('2d').drawImage(img, 0, 0, cw, ch);
          url = c.toDataURL('image/webp', 0.9);
          if (url.indexOf('data:image/webp') !== 0) url = c.toDataURL('image/png');
        } catch (e) { url = ''; }
        if (!url) { self.setState({ logoMsg: "That picture couldn't be read. Try saving it as a PNG first." }); return; }
        var lg = { id: uid('lg'), src: url, iw: cw, ih: ch, face: 'south', pos: 'mc', size: 30, ox: 0, oy: 0 };
        var b = (self.state.data.buildings || []).filter(function (x) { return x.id === bid; })[0];
        if (!b) return;
        self.patchObj('b', bid, { logos: (b.logos || []).concat([lg]).slice(0, 8) }, true);
        self.setState({ logoOpen: lg.id, logoMsg: '' });
      };
      img.onerror = function () { self.setState({ logoMsg: "That picture couldn't be opened. Try another file." }); };
      img.src = rd.result;
    };
    rd.onerror = function () { self.setState({ logoMsg: "That file couldn't be read. Try again." }); };
    rd.readAsDataURL(file);
  }
  // Logo folder: when the page is served from a web server, demologo/index.json lists picture files in demologo/
  // that can be put on a building without uploading them. A web page can't list a folder, so the list file is needed.
  // Where the folder can't be reached (the design canvas, or the page opened from disk) the built-in copies are offered:
  // DC_DEMO_LOGOS, which tools/build.js fills from demologo/, or else BUILTIN_LOGOS.
  loadDemoLogos() {
    var self = this;
    this.setState({ demoLogos: typeof DC_DEMO_LOGOS !== 'undefined' && Array.isArray(DC_DEMO_LOGOS) ? DC_DEMO_LOGOS : BUILTIN_LOGOS });
    if (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return;
    fetch('demologo/index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (list) {
      if (!Array.isArray(list)) return;
      var seen = {}, out = [];
      list.forEach(function (it) {
        var file = typeof it === 'string' ? it : (it && typeof it.file === 'string' ? it.file : '');
        file = file.trim().replace(/^\.?\/+/, '');
        if (!file || seen[file] || /(^|\/)\.\.(\/|$)/.test(file) || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(file) || !/\.(png|jpe?g|webp|gif|svg)$/i.test(file)) return;
        seen[file] = true;
        var nm = it && typeof it === 'object' && typeof it.name === 'string' ? it.name.trim() : '';
        if (!nm) nm = file.replace(/^.*\//, '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        if (nm) nm = nm.charAt(0).toUpperCase() + nm.slice(1);
        out.push({ file: file, name: nm.slice(0, 60), url: 'demologo/' + file.split('/').map(encodeURIComponent).join('/') });
      });
      self.setState({ demoLogos: out.slice(0, 100) });
    }).catch(function () {});
  }
  addDemoLogo(bid, item) {
    var self = this;
    this.setState({ logoMsg: '', lgPickOpen: false });
    if (/^data:/.test(item.url)) { this.addLogoFile(bid, dataUrlBlob(item.url)); return; }
    fetch(item.url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('missing'); return r.blob(); }).then(function (blob) {
      var type = String(blob.type || '').split(';')[0].trim().toLowerCase();
      if (!/^image\//.test(type)) {
        var ext = (item.file.match(/\.([a-z]+)$/i) || ['', ''])[1].toLowerCase();
        type = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' }[ext] || '';
      }
      self.addLogoFile(bid, blob.type === type ? blob : new Blob([blob], { type: type }));
    }).catch(function () {
      self.setState({ logoMsg: item.name + " couldn't be loaded. Check that " + item.file + " is in the demologo folder and spelled the same in demologo/index.json." });
    });
  }
  patchLogo(bid, lid, patch) {
    var b = (this.state.data.buildings || []).filter(function (x) { return x.id === bid; })[0];
    if (!b) return;
    this.patchObj('b', bid, { logos: (b.logos || []).map(function (l) { return l.id === lid ? Object.assign({}, l, patch) : l; }) }, true);
  }
  removeLogo(bid, lid) {
    var b = (this.state.data.buildings || []).filter(function (x) { return x.id === bid; })[0];
    if (!b) return;
    this.patchObj('b', bid, { logos: (b.logos || []).filter(function (l) { return l.id !== lid; }) }, true);
  }
}
