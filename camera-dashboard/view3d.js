// 3D, copied from the campus map (inside-3d.js). New here: cameras.
// ---- one floor of a building in 3D, drawn with three.js from the same items as the flat plan ----
// Metres; x to the east, z to the south, the building's middle at 0. The walls are low so you can look in.
// The camera turns around (tx, tz): rot and tilt in degrees (tilt 90 = from above), dist in metres.
function makeInside3d(T3, canvas) {
  var R = new T3.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setClearColor(0x000000, 0);
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 0.8;
  R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  var S = new T3.Scene(), cam = new T3.PerspectiveCamera(28, 1, 0.5, 3000), G = null, W = 0, D = 0, bag = [], hit = [], FOV = 28, WALL = 1.25;
  if (T3.RoomEnvironment) { var pm = new T3.PMREMGenerator(R); S.environment = pm.fromScene(new T3.RoomEnvironment(), 0.04).texture; }
  S.add(new T3.HemisphereLight(0xffffff, 0xb8c0cc, 0.12));
  var sun = new T3.DirectionalLight(0xfff4e2, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; S.add(sun); S.add(sun.target);
  var mats = {};
  var mat = function (c, o) { var k = c + JSON.stringify(o || {}); return mats[k] = mats[k] || new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0, envMapIntensity: 0.32 }, o)); };
  // rack fronts
  var fc = document.createElement('canvas'); fc.width = 64; fc.height = 224;
  var g = fc.getContext('2d'); g.fillStyle = '#1c232d'; g.fillRect(0, 0, 64, 224); g.fillStyle = '#2b3542'; g.fillRect(4, 4, 56, 216);
  for (var i = 0; i < 24; i++) { g.fillStyle = i % 3 ? '#19202a' : '#222b37'; g.fillRect(8, 9 + i * 8.8, 48, 6.6); g.fillStyle = i % 4 === 1 ? '#5ad08f' : '#4aa3e0'; g.fillRect(47, 11 + i * 8.8, 5, 2.4); }
  var ft = new T3.CanvasTexture(fc); ft.encoding = T3.sRGBEncoding; ft.anisotropy = 8;
  var side = mat(0x2b3440, { roughness: 0.5, metalness: 0.25 }), topM = mat(0x3a4553, { roughness: 0.55, metalness: 0.2 }), pickS = mat(0x2f6fed), pickT = mat(0x5b8df2);
  var front = new T3.MeshStandardMaterial({ map: ft, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.35, roughness: 0.5, envMapIntensity: 0.3 });
  var unit = new T3.BoxGeometry(1, 1, 1);
  function clear() { if (G) S.remove(G); bag.forEach(function (x) { x.dispose(); }); bag = []; hit = []; G = new T3.Group(); S.add(G); }
  function mesh(geo, m, id, shadow) { var e = new T3.Mesh(geo, m); e.userData.id = id || ''; e.castShadow = shadow !== false; e.receiveShadow = true; if (id) hit.push(e); return e; }
  // a box in an item's own place: along, across (its middle), size, height, from the floor up
  function box(p, id, a, c, w, d, h, y, m, shadow) { var e = mesh(unit, m, id, shadow); e.scale.set(w, h, d); e.position.set(a, y + h / 2, c); p.add(e); return e; }
  function place(it) { var p = new T3.Group(); p.position.set(it.x - W / 2, 0, it.y - D / 2); p.rotation.y = -(it.ang || 0) * Math.PI / 180; G.add(p); return p; }
  // The parts of a wall left between the doors in it, for a straight wall from (x0, y0) to (x1, y1)
  function wall(x0, y0, x1, y1, t, doors, id, on) {
    var L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.05) return;
    var ux = (x1 - x0) / L, uy = (y1 - y0) / L, cuts = [], a = 0, p = new T3.Group();
    doors.forEach(function (d) { var rx = d.x - x0, ry = d.y - y0, s = rx * ux + ry * uy, off = Math.abs(rx * uy - ry * ux), turn = Math.abs(Math.sin((d.ang || 0) * Math.PI / 180 - Math.atan2(uy, ux))); if (off < 0.35 && turn < 0.3 && s > -d.w / 2 && s < L + d.w / 2) cuts.push([s - d.w / 2, s + d.w / 2]); });
    cuts.sort(function (p, q) { return p[0] - q[0]; }); cuts.push([L, L]);
    p.position.set(x0 - W / 2, 0, y0 - D / 2); p.rotation.y = -Math.atan2(uy, ux); G.add(p);
    cuts.forEach(function (c) { var n = clamp(c[0], 0, L) - a; if (n > 0.02) { box(p, id, a + n / 2, 0, n, t, WALL, 0, on ? pickS : mat(0xf4f5f6, { roughness: 0.85 })); box(p, id, a + n / 2, 0, n + 0.02, t + 0.02, 0.05, WALL, on ? pickT : mat(0x5d6b7e, { roughness: 0.7 }), false); } a = Math.max(a, clamp(c[1], 0, L)); });
  }
  var MAKE = {
    stairs: function (p, it, m, w, d) { var long = d >= w, n = Math.max(3, Math.round((long ? d : w) / 0.6)), i; for (i = 0; i < n; i++) box(p, it.id, long ? 0 : -w / 2 + (i + 0.5) * w / n, long ? -d / 2 + (i + 0.5) * d / n : 0, long ? w : w / n, long ? d / n : d, 0.16 * (i + 1), 0, m); },
    desk: function (p, it, m, w, d) { box(p, it.id, 0, 0, w, d, 0.05, 0.7, m); [-1, 1].forEach(function (q) { box(p, it.id, q * (w / 2 - 0.08), 0, 0.05, d - 0.15, 0.7, 0, mat(0xcfd5dc)); }); box(p, it.id, 0, -d * 0.2, Math.min(0.7, w * 0.6), 0.05, 0.42, 0.82, mat(0x222b37)); },
    table: function (p, it, m, w, d) { box(p, it.id, 0, 0, w, d, 0.06, 0.7, m); box(p, it.id, 0, 0, w * 0.6, d * 0.3, 0.7, 0, mat(0xcfd5dc)); },
    shelf: function (p, it, m, w, d) { for (var y = 0.1; y < 2.4; y += 0.75) box(p, it.id, 0, 0, w, d, 0.08, y, m); for (var x = -w / 2 + 0.05; x <= w / 2; x += Math.max(1, (w - 0.1) / Math.max(1, Math.round(w / 2.5)))) box(p, it.id, x, 0, 0.08, d, 2.4, 0, mat(0x5d6b7e)); for (var i = 0; i < Math.floor(w / 1.6); i++) box(p, it.id, -w / 2 + 0.9 + i * 1.6, 0, 1, d * 0.8, 0.5, 0.18 + (i % 3) * 0.75, mat(0xd2b48c)); },
    tank: function (p, it, m, w, d) { var e = mesh(new T3.CylinderGeometry(0.5, 0.5, 1, 40), m, it.id); bag.push(e.geometry); e.scale.set(w, 2.6, d); e.position.y = 1.3; p.add(e); },
    pump: function (p, it, m, w, d) { box(p, it.id, 0, 0, w, d, 0.15, 0, mat(0x5d6b7e)); var e = mesh(new T3.CylinderGeometry(0.5, 0.5, 1, 28), m, it.id); bag.push(e.geometry); e.scale.set(d * 0.7, w * 0.8, d * 0.7); e.rotation.z = Math.PI / 2; e.position.y = 0.15 + d * 0.35; p.add(e); },
    wifi: function (p, it) { box(p, it.id, 0, 0, 0.05, 0.05, 2.3, 0, mat(0xb7bec8), false); var e = mesh(new T3.CylinderGeometry(0.28, 0.32, 0.1, 28), mat(0x35a26d, { emissive: 0x1e6b4e, emissiveIntensity: 0.5 }), it.id); bag.push(e.geometry); e.position.y = 2.35; p.add(e); },
    camera: function (p, it, m) {
      box(p, it.id, 0, 0, 0.05, 0.05, 2.6, 0, mat(0x8b95a5), false); box(p, it.id, 0, -0.1, 0.3, 0.55, 0.26, 2.5, m === pickS ? pickS : mat(0x0f1e33)); box(p, it.id, 0, -0.42, 0.2, 0.12, 0.18, 2.54, mat(0x8fb4da));
      var g = new T3.CircleGeometry(it.reach, 40, Math.PI / 2 - it.fov * Math.PI / 360, it.fov * Math.PI / 180), e = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: 0x2f6fed, transparent: true, opacity: m === pickS ? 0.3 : 0.08, depthWrite: false })); bag.push(g, e.material); e.rotation.x = -Math.PI / 2; e.position.y = 0.08; p.add(e);
    },
    lift: function (p, it, m, w, d) { box(p, it.id, 0, 0, w, d, 1.9, 0, m); box(p, it.id, 0, d / 2 + 0.01, w * 0.6, 0.03, 1.6, 0, mat(0xd5dbe2, { metalness: 0.5, roughness: 0.35 })); }
  };
  var lit = function (it, h, c) { return function (p, m, w, d) { box(p, it.id, 0, 0, w, d, h, 0, m); if (c) box(p, it.id, 0, 0, Math.max(0.1, w - 0.3), Math.max(0.1, d - 0.3), 0.07, h, c); }; };
  // list: the floor's items. on: which are picked, as { id: true }
  function sync(list, w, d, on) {
    clear(); W = w; D = d;
    var doors = list.filter(function (i) { return i.k === 'door'; }), racks = [], grey = mat(0xe3e8ed, { roughness: 0.55 });
    var p0 = new T3.Group(); G.add(p0);
    box(p0, '', 0, 0, W + 0.6, D + 0.6, 0.5, -0.53, mat(0xaab2bd)); box(p0, '', 0, 0, W, D, 0.02, -0.025, mat(0xeceef0), false);
    var order = 0;
    list.forEach(function (it) {
      var K = IN_KIND[it.k], sel = !!on[it.id], s = inSize(it);
      if (it.k === 'room' || it.k === 'hot' || it.k === 'cold') {
        var c = it.k === 'room' ? IN_USE[it.use][3] : K.c3, y = (it.k === 'room' ? 0.004 : 0.03) + (order++ % 40) * 0.0004; // later rooms lie on top
        box(place(it), it.id, 0, 0, s[0], s[1], 0.01, y, sel ? mat(0xa9c4f7) : mat(c), false);
        if (it.k === 'room') { var b = inBox(it); [[b.l, b.t, b.r, b.t], [b.l, b.b, b.r, b.b], [b.l, b.t, b.l, b.b], [b.r, b.t, b.r, b.b]].forEach(function (q) { wall(q[0], q[1], q[2], q[3], 0.16, doors, it.id, sel); }); }
        return;
      }
      if (it.k === 'wall') { var a = inAt(it, -it.w / 2, 0), z = inAt(it, it.w / 2, 0); wall(a[0], a[1], z[0], z[1], Math.max(0.1, it.d), doors, it.id, sel); return; }
      if (it.k === 'racks') { racks.push(it); return; }
      if (it.k === 'tray') {
        for (var i = 1; i < it.pts.length; i++) { var u = it.pts[i - 1], v = it.pts[i], L = Math.hypot(v[0] - u[0], v[1] - u[1]), q = new T3.Group(); q.position.set((u[0] + v[0]) / 2 - W / 2, 0, (u[1] + v[1]) / 2 - D / 2); q.rotation.y = -Math.atan2(v[1] - u[1], v[0] - u[0]); G.add(q); box(q, it.id, 0, 0, L + it.w, it.w, 0.08, 2.5, sel ? pickS : mat(K.c3, { roughness: 0.5, metalness: 0.3 })); }
        return;
      }
      if (it.k === 'door' || it.k === 'label') return;
      var p = place(it), m = sel ? pickS : mat(K.c3);
      if (MAKE[it.k]) MAKE[it.k](p, it, m, s[0], s[1]);
      else if (it.k === 'cooling' || it.k === 'chiller' || it.k === 'ups' || it.k === 'battery' || it.k === 'panel' || it.k === 'switchgear') lit(it, K.h, sel ? pickT : mat(K.c3))(p, sel ? pickS : grey, s[0], s[1]);
      else lit(it, K.h || 1)(p, m, s[0], s[1]);
    });
    // every rack is a copy of one box, so a hall with hundreds stays quick
    var n = 0, k = 0; racks.forEach(function (r) { n += r.n; });
    if (n) {
      [false, true].forEach(function (sel) {
        var rows = racks.filter(function (r) { return !!on[r.id] === sel; }), c = rows.reduce(function (t, r) { return t + r.n; }, 0), s = sel ? pickS : side;
        if (!c) return;
        var im = new T3.InstancedMesh(unit, [s, s, sel ? pickT : topM, s, s, front], c), o = new T3.Object3D(), ids = []; // the box's last side looks north
        k = 0;
        rows.forEach(function (r) { for (var i = 0; i < r.n; i++) { var at = inAt(r, -r.n * r.rw / 2 + (i + 0.5) * r.rw, 0); o.position.set(at[0] - W / 2, 1.06, at[1] - D / 2); o.rotation.y = -(r.ang || 0) * Math.PI / 180; o.scale.set(r.rw - 0.02, 2.1, r.rd - 0.02); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); ids.push(r.id); } });
        im.castShadow = im.receiveShadow = true; im.userData.ids = ids; im.frustumCulled = false; G.add(im); hit.push(im); bag.push(im);
      });
    }
    [[0, 0, W, 0], [0, D, W, D], [0, 0, 0, D], [W, 0, W, D]].forEach(function (q) { wall(q[0], q[1], q[2], q[3], 0.35, doors, '', false); });
    var far = Math.max(W, D) * 0.75 + 4; sun.position.set(-far * 0.6, far * 1.1, far * 0.5); Object.assign(sun.shadow.camera, { left: -far, right: far, top: far, bottom: -far, near: 0.1, far: far * 4 }); sun.shadow.camera.updateProjectionMatrix();
    R.shadowMap.needsUpdate = true;
  }
  function aim(c, vw, vh) {
    var r = c.rot * Math.PI / 180, t = c.tilt * Math.PI / 180, h = Math.cos(t) * c.dist;
    cam.aspect = vw / vh; cam.near = Math.max(0.2, c.dist / 200); cam.far = c.dist * 6 + 400;
    cam.position.set(c.tx + Math.sin(r) * h, Math.sin(t) * c.dist, c.tz + Math.cos(r) * h); cam.up.set(0, 1, 0);
    if (c.tilt > 89) cam.up.set(-Math.sin(r), 0, -Math.cos(r));
    cam.lookAt(c.tx, 0, c.tz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  function see(x, y, h) { var v = new T3.Vector3(x - W / 2, h, y - D / 2).project(cam); return [v.x, v.y, v.z]; }
  return {
    canvas: canvas, sync: sync,
    draw: function (c, vw, vh) { var z = R.getSize(new T3.Vector2()); if (z.x !== vw || z.y !== vh) R.setSize(vw, vh, false); aim(c, vw, vh); R.render(S, cam); },
    // The whole floor in view, seen from this side
    fit: function (rot, tilt, w, d, vw, vh) {
      W = w; D = d; var lo = 2, hi = 3000, c = { rot: rot, tilt: tilt, tx: 0, tz: 0, dist: 0 }, i, pass;
      var over = function () { aim(c, vw, vh); var o = { l: 9, r: -9, t: -9, b: 9 }; [[0, 0], [w, 0], [0, d], [w, d]].forEach(function (q) { [0, 2.2].forEach(function (h) { var p = see(q[0], q[1], h); o.l = Math.min(o.l, p[0]); o.r = Math.max(o.r, p[0]); o.t = Math.max(o.t, p[1]); o.b = Math.min(o.b, p[1]); }); }); return o; };
      for (pass = 0; pass < 3; pass++) {
        lo = 2; hi = 3000;
        for (i = 0; i < 24; i++) { c.dist = Math.sqrt(lo * hi); var o = over(); if (o.r - o.l > 1.8 || o.t - o.b > 1.62 || o.r > 1.6 || o.l < -1.6) lo = c.dist; else hi = c.dist; }
        c.dist = hi; o = over(); // then put it in the middle
        var r = rot * Math.PI / 180, half = Math.tan(FOV * Math.PI / 360) * c.dist, mx = (o.l + o.r) / 2 * half * vw / vh, my = (o.t + o.b) / 2 * half / Math.max(0.3, Math.sin(tilt * Math.PI / 180));
        c.tx += mx * Math.cos(r) - my * Math.sin(r); c.tz += -mx * Math.sin(r) - my * Math.cos(r);
      }
      return c;
    },
    // Pixels in the view for a point on the floor (metres from the north-west corner) at height h; null behind the viewer
    at: function (x, y, h, vw, vh) { var p = see(x, y, h); return p[2] > 1 ? null : [(p[0] + 1) / 2 * vw, (1 - p[1]) / 2 * vh]; },
    pick: function (px, py, vw, vh) {
      var rc = new T3.Raycaster(); rc.setFromCamera(new T3.Vector2(px / vw * 2 - 1, 1 - py / vh * 2), cam);
      var h = rc.intersectObjects(hit, false)[0]; return h ? (h.object.userData.ids ? h.object.userData.ids[h.instanceId] : h.object.userData.id) : '';
    },
    dispose: function () { clear(); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); front.dispose(); ft.dispose(); unit.dispose(); if (S.environment) S.environment.dispose(); R.dispose(); try { R.forceContextLoss(); } catch (e) {} }
  };
}
