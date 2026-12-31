function makeRealMap(THREE, canvas) {
  var K = 3.6, PERSP = 2200;
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  // How fine the picture is, in canvas pixels per page pixel: as fine as the screen, and coarser only where drawing can't keep up (pace)
  var RATIOS = [Math.min(window.devicePixelRatio || 1, 2)].concat([1.5, 1, 0.75].filter(function (r) { return r < Math.min(window.devicePixelRatio || 1, 2) - 0.1; })), ratioAt = 0;
  renderer.setPixelRatio(RATIOS[0]);
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // shadows are worked out again only when something on the map changes (shade)
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 1, 10, 10000);
  camera.matrixAutoUpdate = false;
  var pmrem = new THREE.PMREMGenerator(renderer), envTex = null;
  if (THREE.RoomEnvironment) { envTex = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; scene.environment = envTex; }

  function rnd(seed) { var s = (seed % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function hs(str) { var h = 0; str = String(str); for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h) + 1; }
  var R = rnd(7);
  function cv(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  function noise(g, w, h, base, amt, n) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (var i = 0; i < n; i++) { var v = (R() - 0.5) * amt; g.fillStyle = v > 0 ? 'rgba(255,255,255,' + v + ')' : 'rgba(0,0,0,' + (-v) + ')'; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
  }
  function tex(c, size, srgb) {
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb !== false) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.size = size; return t;
  }
  var FL = 14; // one floor in map px, the same as the current look
  var T = {};
  T.glass = tex(cv(256, 256, function (g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f7285'); gr.addColorStop(1, '#2c3b4b');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a8591'; g.fillRect(0, h * 0.82, w, h * 0.18);
    g.fillStyle = '#c9ced3';
    for (var i = 0; i <= 3; i++) g.fillRect(i * w / 3 - 3, 0, 6, h);
    g.fillRect(0, 0, w, 5); g.fillRect(0, h * 0.82 - 2, w, 4);
  }), [16, FL]);
  T.glassLit = tex(cv(512, 512, function (g, w, h) {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) {
      if (R() < 0.55) { g.fillStyle = R() < 0.5 ? '#ffd9a0' : '#fff1d6'; g.globalAlpha = 0.55 + R() * 0.45; g.fillRect(c * w / 6 + 4, r * h / 4 + 6, w / 6 - 8, h / 4 * 0.78 - 8); }
    }
    g.globalAlpha = 1;
  }), [32, FL * 4]);
  T.ribbon = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#c9c4ba', 0.12, 2500);
    var gr = g.createLinearGradient(0, h * 0.3, 0, h * 0.78); gr.addColorStop(0, '#4d6072'); gr.addColorStop(1, '#2b3846');
    g.fillStyle = gr; g.fillRect(0, h * 0.3, w, h * 0.48);
    g.fillStyle = '#9aa1a8'; for (var i = 0; i <= 4; i++) g.fillRect(i * w / 4 - 2, h * 0.3, 4, h * 0.48);
  }), [21, FL]);
  T.ribbonLit = tex(cv(256, 256, function (g, w, h) {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 4; i++) if (R() < 0.6) { g.fillStyle = '#ffdcaa'; g.globalAlpha = 0.5 + R() * 0.5; g.fillRect(i * w / 4 + 3, h * 0.32, w / 4 - 6, h * 0.44); }
    g.globalAlpha = 1;
  }), [21, FL]);
  T.metal = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#b9bdc0', 0.08, 1500);
    for (var i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(i * w / 8, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(i * w / 8 + 2, 0, 2, h); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 3, w, 3);
  }), [8 * K, 8 * K]);
  T.corr = tex(cv(256, 64, function (g, w, h) {
    for (var x = 0; x < w; x++) { var v = 196 + Math.round(18 * Math.sin(x / w * Math.PI * 32)); g.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 16) + ')'; g.fillRect(x, 0, 1, h); }
  }), [6 * K, 6 * K]);
  T.dark = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#5a6168', 0.1, 1500);
    for (var i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(i * w / 6, 0, 2, h); }
    for (var j = 0; j < 3; j++) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, j * h / 3, w, 2); }
  }), [7 * K, 6 * K]);
  T.concrete = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#a8a39a', 0.16, 5000);
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, h / 2, w, 2); g.fillRect(w / 2, 0, 2, h);
  }), [6 * K, 6 * K]);
  T.frame = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#9d988f', 0.14, 3000);
    g.fillStyle = '#2f3338'; g.fillRect(0, h * 0.2, w, h * 0.8);
    g.fillStyle = '#a7a299'; for (var i = 0; i <= 4; i++) g.fillRect(i * w / 4 - 6, 0, 12, h);
    g.fillStyle = 'rgba(240,190,60,0.85)'; g.fillRect(0, h * 0.2, w, 5);
  }), [24, FL]);
  T.roof = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#8f918f', 0.12, 6000);
    g.fillStyle = 'rgba(0,0,0,0.06)'; for (var i = 0; i < 4; i++) g.fillRect(0, i * h / 4, w, 2);
  }), [12 * K, 12 * K]);
  T.asphalt = tex(cv(256, 256, function (g, w, h) { noise(g, w, h, '#4b4e52', 0.18, 9000); }), [10 * K, 10 * K]);
  T.grass = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#6a7650', 0.2, 9000);
    for (var i = 0; i < 60; i++) { g.fillStyle = 'rgba(40,60,20,0.08)'; g.beginPath(); g.arc(R() * w, R() * h, 8 + R() * 26, 0, 6.3); g.fill(); }
  }), [24 * K, 24 * K]);
  // desert landscaping rock for medians: small mixed pebbles on tan decomposed granite
  T.rock = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#a8916f', 0.16, 5000);
    var pc = ['#c9b79a', '#8f7a5f', '#b5a184', '#76695a', '#d8cbb3', '#9c8c7a', '#6d5f50', '#bfa98a'];
    for (var i = 0; i < 2600; i++) {
      var x = R() * w, y = R() * h, rx = 1 + R() * 2.6, ry = rx * (0.6 + R() * 0.4), a = R() * 3.14;
      g.fillStyle = 'rgba(40,30,20,0.35)'; g.beginPath(); g.ellipse(x + 0.6, y + 0.8, rx, ry, a, 0, 6.3); g.fill();
      g.fillStyle = pc[Math.floor(R() * pc.length)]; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill();
      if (R() < 0.4) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.4, ry * 0.35, a, 0, 6.3); g.fill(); }
    }
  }), [5 * K, 5 * K]);
  // ground areas: loose grey gravel, a worn (lighter) asphalt so roads stand out on it, and a green lawn
  T.gGravel = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#9a958b', 0.16, 5000);
    var pc = ['#b9b4a8', '#7f7a70', '#a59f93', '#6b675f', '#c9c4b8', '#8d877b'];
    for (var i = 0; i < 2800; i++) {
      var x = R() * w, y = R() * h, rx = 1 + R() * 2, ry = rx * (0.6 + R() * 0.4), a = R() * 3.14;
      g.fillStyle = 'rgba(30,28,24,0.32)'; g.beginPath(); g.ellipse(x + 0.6, y + 0.8, rx, ry, a, 0, 6.3); g.fill();
      g.fillStyle = pc[Math.floor(R() * pc.length)]; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill();
    }
  }), [7 * K, 7 * K]);
  T.gAsphalt = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#74777b', 0.16, 9000);
    for (var i = 0; i < 24; i++) { g.fillStyle = 'rgba(30,32,36,0.05)'; g.beginPath(); g.arc(R() * w, R() * h, 10 + R() * 26, 0, 6.3); g.fill(); }
  }), [14 * K, 14 * K]);
  T.gGrass = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#567c38', 0.2, 9000);
    for (var i = 0; i < 1800; i++) { var x = R() * w, y = R() * h; g.strokeStyle = R() < 0.5 ? 'rgba(36,66,18,0.3)' : 'rgba(150,190,96,0.25)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 3 - 1.5, y - 2 - R() * 4); g.stroke(); }
  }), [12 * K, 12 * K]);
  T.pave = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#b3ada2', 0.1, 3000);
    g.fillStyle = 'rgba(0,0,0,0.07)'; for (var i = 0; i < 8; i++) { g.fillRect(i * w / 8, 0, 1, h); g.fillRect(0, i * h / 8, w, 1); }
  }), [8 * K, 8 * K]);
  T.stalls = tex(cv(256, 256, function (g, w, h) {
    noise(g, w, h, '#4b4e52', 0.18, 6000);
    g.fillStyle = '#e8e6df'; for (var i = 0; i <= 8; i++) { g.fillRect(i * w / 8 - 1, 0, 3, h * 0.4); g.fillRect(i * w / 8 - 1, h * 0.6, 3, h * 0.4); }
    g.fillRect(0, h * 0.4 - 1, w, 2); g.fillRect(0, h * 0.6 - 1, w, 2);
  }), [8 * 2.6 * K, 1]);

  function mat(t, o) {
    o = o || {};
    var m = new THREE.MeshStandardMaterial({ map: t || null, color: o.color || 0xffffff, roughness: o.r != null ? o.r : 0.85, metalness: o.m || 0, envMapIntensity: o.env != null ? o.env : 0.3 });
    m.userData.tile = t ? t.size : null; m.userData.env = m.envMapIntensity; return m;
  }
  var M = {
    glass: mat(T.glass, { r: 0.12, m: 0.65, env: 1.2 }), ribbon: mat(T.ribbon, { r: 0.6, env: 0.7 }),
    metal: mat(T.metal, { r: 0.5, m: 0.35, env: 0.8 }), corr: mat(T.corr, { r: 0.55, m: 0.3, env: 0.7 }),
    dark: mat(T.dark, { r: 0.6, m: 0.4, env: 0.6 }), concrete: mat(T.concrete, { r: 0.92 }), roof: mat(T.roof, { r: 0.95 }),
    frame: mat(T.frame, { r: 0.9 }), sup: mat(T.concrete, { color: 0xf1e6d2, r: 0.9 }),
    asphalt: mat(T.asphalt, { r: 0.95 }), grass: mat(T.grass, { r: 1 }), pave: mat(T.pave, { r: 0.9 }), stalls: mat(T.stalls, { r: 0.95 }),
    white: mat(null, { color: 0xeceeee, r: 0.4, m: 0.2 }), steel: mat(null, { color: 0x8d949a, r: 0.45, m: 0.7 }),
    unit: mat(null, { color: 0xb8bcbf, r: 0.6, m: 0.3 }), black: mat(null, { color: 0x222629, r: 0.7 }),
    water: mat(null, { color: 0x2e4a52, r: 0.1, m: 0.2, env: 1.2 }), pond: mat(null, { color: 0x0b2633, r: 0.3, m: 0, env: 0.5 }),
    shore: mat(null, { color: 0x5a4832, r: 0.95 }), boulder: mat(null, { color: 0x4a443d, r: 0.9 }), edge: mat(null, { color: 0x5f594e, r: 0.9 }), fence: mat(null, { color: 0x2a2f35, r: 0.45, m: 0.7, env: 0.8 }), side: mat(null, { color: 0xb6bcc4, r: 0.9 }),
    trunk: mat(null, { color: 0x5b4632, r: 1 }), leaf: mat(null, { color: 0x4e6b38, r: 0.95 }), leaf2: mat(null, { color: 0x3f5a31, r: 0.95 }),
    bush: mat(null, { color: 0x5d7a45, r: 0.95 }), cactus: mat(null, { color: 0x6e9a4e, r: 0.7 }), agave: mat(null, { color: 0x7fa6a0, r: 0.75 }),
    pvBark: mat(null, { color: 0x7e9b4f, r: 0.8 }), pvLeaf: mat(null, { color: 0xa8b862, r: 0.95 }), mqBark: mat(null, { color: 0x4d3a2a, r: 1 }), mqLeaf: mat(null, { color: 0x56693a, r: 0.95 }),
    iwBark: mat(null, { color: 0x58534d, r: 1 }), iwLeaf: mat(null, { color: 0x75866f, r: 0.95 }), dwBark: mat(null, { color: 0x6b5644, r: 1 }), dwLeaf: mat(null, { color: 0x86a058, r: 0.95 }),
    palmBark: mat(null, { color: 0x6a5a48, r: 1 }), palmRing: mat(null, { color: 0x4f4335, r: 1 }), palmLeaf: mat(null, { color: 0x3f6a32, r: 0.9 }), palmLeaf2: mat(null, { color: 0x557c3a, r: 0.9 }),
    saguaro: mat(null, { color: 0x557f44, r: 0.65 }), pear: mat(null, { color: 0x789a50, r: 0.7 }), cholla: mat(null, { color: 0xcbc685, r: 0.9 }), chTrunk: mat(null, { color: 0x4a3b2e, r: 1 }),
    ocCane: mat(null, { color: 0x6b6048, r: 0.9 }), spoon: mat(null, { color: 0x9dac87, r: 0.8 }), ryLeaf: mat(null, { color: 0x6c8a60, r: 0.85 }), ryStalk: mat(null, { color: 0x7d3a32, r: 0.9 }),
    creo: mat(null, { color: 0x67773d, r: 0.95 }), crStem: mat(null, { color: 0x5c5540, r: 1 }), britt: mat(null, { color: 0xaab49d, r: 0.95 }), brStem: mat(null, { color: 0x8a967a, r: 1 }),
    bloomY: mat(null, { color: 0xe8c23c, r: 0.8 }), bloomP: mat(null, { color: 0xd88ab2, r: 0.8 }), bloomM: mat(null, { color: 0xa8325f, r: 0.7 }), bloomR: mat(null, { color: 0xc8402b, r: 0.8 }), bloomC: mat(null, { color: 0xe0573f, r: 0.8 }),
    crane: mat(null, { color: 0xe0ad1f, r: 0.55, m: 0.3 }),
    tankW: mat(null, { color: 0xe8ebed, r: 0.32, m: 0.3, env: 1 }), panel: mat(null, { color: 0x1d2f52, r: 0.22, m: 0.55, env: 1.1 }), dirt: mat(null, { color: 0xb8956a, r: 1 }), rock: mat(T.rock, { r: 1 }), gravel: mat(null, { color: 0x8e8a82, r: 1 }), bridge: mat(T.glass, { r: 0.12, m: 0.65, env: 1.2 }),
    ghost: new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.9, transparent: true, opacity: 0.32, depthWrite: false }),
    kerb: mat(null, { color: 0x8d9095, r: 0.95 }), paintW: new THREE.MeshBasicMaterial({ color: 0xe9e9e4, transparent: true, depthWrite: false }), paintY: new THREE.MeshBasicMaterial({ color: 0xe3b341, transparent: true, depthWrite: false })
  };
  ['concrete', 'rock', 'pave', 'grass'].forEach(function (k) { var m = M[k + 'D'] = M[k].clone(); m.side = THREE.DoubleSide; }); // both sides, for medians and roundabouts

  ['gravel', 'asphalt', 'grass'].forEach(function (k) {
    var t = T['g' + k.charAt(0).toUpperCase() + k.slice(1)];
    M['gt_' + k] = mat(t, { r: 1 });
    // areas are painted right after the map plate and leave no depth, so everything else always covers them without flicker
    var am = M['ga_' + k] = mat(t, { r: 1 }); am.depthTest = false; am.depthWrite = false;
  });
  M.bridge.userData.tile = [16, 10];
  M.glass.emissiveMap = T.glassLit; M.glass.emissive = new THREE.Color(0x000000);
  M.ribbon.emissiveMap = T.ribbonLit; M.ribbon.emissive = new THREE.Color(0x000000);
  M.ghost.userData.ghost = true;
  [M.asphalt, M.stalls, M.pave, M.shore, M.pond, M.edge].forEach(function (m) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; });
  // Seen at a slant, that pull lifts the asphalt by more than the paint lies above it, so what lies on a road is pulled further
  [[M.paintW, -2], [M.paintY, -2], [M.concreteD, -3], [M.rockD, -4], [M.grassD, -4], [M.paveD, -5]].forEach(function (x) { x[0].polygonOffset = true; x[0].polygonOffsetFactor = x[1]; x[0].polygonOffsetUnits = x[1]; });

  // a box with UVs in map px, so textures keep their real size
  function box(w, h, d, sideM, topM) {
    var g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    var spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    var mats = [sideM, sideM, topM || sideM, topM || sideM, sideM, sideM];
    for (var f = 0; f < 6; f++) {
      var t = mats[f].userData.tile || [1, 1];
      for (var k = 0; k < 4; k++) { var i = f * 4 + k; uv.setXY(i, uv.getX(i) * spans[f][0] / t[0], uv.getY(i) * spans[f][1] / t[1]); }
    }
    var mesh = new THREE.Mesh(g, (sideM === topM || !topM) ? sideM : mats);
    mesh.castShadow = !sideM.userData.ghost; mesh.receiveShadow = true; return mesh;
  }
  // A parking lot with its own stall lines: one stall-wide tile, both rows, cached per look of the lines.
  var lotMats = {};
  function lotMat(ls) {
    var key = [ls.sw, r1(ls.sd / ls.S * 100), ls.lw, ls.ang, ls.one ? ls.side : ''].join('|'), rowA = !ls.one || ls.side === 'a', rowB = !ls.one || ls.side === 'b';
    if (lotMats[key]) return lotMats[key];
    var t = tex(cv(128, 512, function (g, w, h) {
      noise(g, w, h, '#4b4e52', 0.18, 1500);
      var fd = ls.sd / ls.S, px = w / ls.sw, dx = Math.tan((90 - ls.ang) * Math.PI / 180) * ls.sd * px;
      g.strokeStyle = '#e8e6df'; g.lineWidth = Math.max(1.5, ls.lw * px * Math.sin(ls.ang * Math.PI / 180)); g.lineCap = 'butt';
      [-w, 0, w].forEach(function (o) {
        if (rowA) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + dx, h * fd); g.stroke(); }
        if (rowB) { g.beginPath(); g.moveTo(o + dx, h * (1 - fd)); g.lineTo(o, h); g.stroke(); }
      });
      var eh = Math.max(1.5, ls.lw * h / ls.S); g.fillStyle = '#e8e6df'; if (rowA) g.fillRect(0, h * fd - eh / 2, w, eh); if (rowB) g.fillRect(0, h * (1 - fd) - eh / 2, w, eh);
    }), [ls.sw, 1]);
    var m = mat(t, { r: 0.95 }); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
    lotMats[key] = m; if (allMats) allMats.push(m); return m;
  }
  function plane(w, d, m) {
    var g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv, t = m.userData.tile || [1, 1];
    for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / t[0], uv.getY(i) * d / t[1]);
    var p = new THREE.Mesh(g, m); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; return p;
  }
  var circG = new THREE.CircleGeometry(1, 56); circG.userData.shared = true;
  var cylG = {};
  function cyl(r, h, m, seg) {
    seg = seg || 24;
    var key = seg; if (!cylG[key]) { cylG[key] = new THREE.CylinderGeometry(1, 1, 1, seg); cylG[key].userData.shared = true; }
    var c = new THREE.Mesh(cylG[key], m); c.scale.set(r, h, r); c.castShadow = !m.userData.ghost; c.receiveShadow = true; return c;
  }
  function put(parent, o, x, y, z) { o.position.set(x, y, z); parent.add(o); return o; }

  var root = new THREE.Group(); scene.add(root);
  var ground = { sig: '', obj: null }, areas = { of: null, sig: '', obj: null }, roadsG = { of: null, obj: null };
  var cache = { b: {}, r: {}, m: {}, g: {}, k: {} };
  var texCache = {}, logoMats = [];
  var api = { canvas: canvas, frameReq: 0, dead: false };

  function freeObj(o) {
    o.traverse(function (n) {
      if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
      if (n.material && !Array.isArray(n.material) && n.material.userData.own) n.material.dispose();
    });
  }
  function logoTex(src) {
    var c = texCache[src];
    if (c) { c.used = true; return c; }
    var img = new Image(), t = new THREE.Texture(img);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    var m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.02, roughness: 0.35, metalness: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, emissive: new THREE.Color(0x000000), emissiveMap: t, side: THREE.FrontSide });
    c = texCache[src] = { tex: t, mat: m, used: true, ready: false };
    img.onload = function () { c.ready = true; t.needsUpdate = true; api.frame(); };
    img.src = src;
    logoMats.push(m); applyLogoLight(m);
    return c;
  }

  // ---- buildings ----
  function frameOf(m, face) {
    var V = THREE.Vector3, H = m.h - m.y0, cy = m.y0 + H / 2;
    if (face === 'south') return { c: new V(m.cx, cy, m.cz + m.d / 2), r: new V(1, 0, 0), u: new V(0, 1, 0), n: new V(0, 0, 1), W: m.w, H: H };
    if (face === 'north') return { c: new V(m.cx, cy, m.cz - m.d / 2), r: new V(-1, 0, 0), u: new V(0, 1, 0), n: new V(0, 0, -1), W: m.w, H: H };
    if (face === 'east') return { c: new V(m.cx + m.w / 2, cy, m.cz), r: new V(0, 0, -1), u: new V(0, 1, 0), n: new V(1, 0, 0), W: m.d, H: H };
    if (face === 'west') return { c: new V(m.cx - m.w / 2, cy, m.cz), r: new V(0, 0, 1), u: new V(0, 1, 0), n: new V(-1, 0, 0), W: m.d, H: H };
    return { c: new V(m.cx, m.top + 0.3, m.cz), r: new V(1, 0, 0), u: new V(0, 0, -1), n: new V(0, 1, 0), W: m.w, H: m.d };
  }
  function makeBuilding(b) {
    var g = new THREE.Group(), w = b.w, d = b.d, h = b.h, ghost = b.dim;
    var G = function (m) { return ghost ? M.ghost : m; };
    var add = function (o, x, y, z) { return put(g, o, x, y, z); };
    var rr = rnd(hs(b.id));
    if (!ghost) { var ap = plane(w + 18, d + 18, M.pave); add(ap, 0, 0.3, 0); }
    var mass = { cx: 0, cz: 0, w: w, d: d, h: h, y0: 0, top: h };
    var units = function (y, cx, cz, aw, ad, nx, nz, uw, ud, uh) {
      for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++)
        add(box(uw, uh, ud, G(M.unit)), cx - aw / 2 + (i + 0.5) * aw / nx, y + uh / 2, cz - ad / 2 + (j + 0.5) * ad / nz);
    };
    var tk = b.tk;
    if (b.bst === 'construction') {
      add(box(w, h, d, G(M.frame), G(M.concrete)), 0, h / 2, 0);
      if (!ghost) {
        var mh = h + 46, mx = w / 2 + 20, mz = -d / 2 - 8, jl = Math.min(320, Math.max(80, Math.hypot(w, d) * 0.75));
        add(box(9, mh, 9, M.crane), mx, mh / 2, mz);
        var jib = add(box(jl + 30, 5, 6, M.crane), mx - jl / 2 + 15, mh + 2.5, mz);
        add(box(12, 9, 9, M.concrete), mx + 22, mh - 2, mz);
        add(box(1, mh - h - 18, 1, M.black), mx - jl * 0.55, (mh + h + 18) / 2, mz);
        jib.castShadow = true;
      }
    } else if (tk === 'office' && b.fl >= 6) {
      var hp = Math.min(2 * FL, h * 0.3), tw = w * 0.9, td = d * 0.86;
      add(box(w, hp, d, G(M.concrete), G(M.roof)), 0, hp / 2, 0);
      add(box(tw, h - hp, td, G(M.glass), G(M.roof)), 0, hp + (h - hp) / 2, 0);
      add(box(tw + 2, 4, td + 2, G(M.concrete)), 0, h + 2, 0);
      add(box(tw * 0.3, 12, td * 0.3, G(M.metal), G(M.roof)), tw * 0.12, h + 6, 0);
      if (!ghost) add(box(w * 0.4, 1.5, 26, M.concrete), 0, hp * 0.7, d / 2 + 13);
      mass = { cx: 0, cz: 0, w: tw, d: td, h: h, y0: hp, top: h + 4 };
    } else if (tk === 'office' || tk === 'lab') {
      add(box(w, h, d, G(M.ribbon), G(M.roof)), 0, h / 2, 0);
      add(box(w + 2, 3.5, d + 2, G(M.concrete)), 0, h + 1.75, 0);
      if (tk === 'office') add(box(w * 0.35, 10, d * 0.3, G(M.metal), G(M.roof)), -w * 0.18, h + 5, 0);
      else units(h, 0, 0, w * 0.7, d * 0.5, Math.max(2, Math.round(w / 32)), d > 70 ? 2 : 1, 14, 11, 7);
      mass.top = h + 3.5;
    } else if (tk === 'fab') {
      var pl = Math.min(h * 0.3, FL);
      add(box(w, h, d, G(M.metal), G(M.roof)), 0, h / 2, 0);
      add(box(w + 1.2, pl, d + 1.2, G(M.concrete)), 0, pl / 2, 0);
      units(h, 0, -d * 0.08, w * 0.82, d * 0.5, Math.max(2, Math.round(w / 48)), 2, 18, 12, 8);
      if (!ghost) {
        var ns = Math.max(2, Math.round(w / 70));
        for (var k = 0; k < ns; k++) add(cyl(3.2, 32, M.steel, 16), -w / 2 + 28 + k * (w - 56) / Math.max(1, ns - 1), h + 16, d * 0.3);
      }
    } else if (tk === 'util') {
      add(box(w, h, d, G(M.concrete), G(M.roof)), 0, h / 2, 0);
      var nt = Math.max(1, Math.min(4, Math.floor(w / 34))), cr = Math.min(13, w / nt * 0.38, d * 0.3);
      for (var t = 0; t < nt; t++) {
        var tx = -w / 2 + (t + 0.5) * w / nt;
        add(cyl(cr, 18, G(M.unit), 28), tx, h + 9, -d * 0.18);
        add(cyl(cr * 0.78, 2, G(M.black), 28), tx, h + 18.5, -d * 0.18);
      }
      add(box(w * 0.8, 4, 5, G(M.steel)), 0, h + 3, d * 0.22);
    } else if (tk === 'dc') {
      add(box(w, h, d, G(M.dark), G(M.roof)), 0, h / 2, 0);
      units(h, 0, 0, w * 0.8, d * 0.7, Math.max(2, Math.round(w / 32)), d > 60 ? 2 : 1, 18, 9, 6.5);
      if (!ghost) { var ng = Math.max(2, Math.round(w / 40)); for (var q = 0; q < ng; q++) add(box(22, 9, 9, M.white), -w / 2 + (q + 0.5) * w / ng, 4.5, d / 2 + 16); }
    } else if (tk === 'wh') {
      add(box(w, h, d, G(M.corr), G(M.roof)), 0, h / 2, 0);
      if (!ghost) { var nd = Math.max(2, Math.round(w / 30)); for (var dk = 0; dk < nd; dk++) add(box(12, 14, 1.2, M.black), -w / 2 + (dk + 0.5) * w / nd, 7.5, d / 2 + 0.6); }
    } else {
      add(box(w, h, d, G(M.sup), G(M.roof)), 0, h / 2, 0);
      add(box(w + 1.5, 2.5, d + 1.5, G(M.concrete)), 0, h + 1.25, 0);
      units(h, 0, 0, w * 0.5, d * 0.4, w > 90 ? 2 : 1, 1, 14, 10, 6);
      mass.top = h + 2.5;
    }
    // status outline on the ground, in the same colour as the current look's roof
    if (!ghost && b.ring) {
      var rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(b.ring).convertSRGBToLinear(), toneMapped: false }); rm.userData.own = true;
      var fw = w + 24, fd = d + 24, lw = 6;
      [[0, -fd / 2, fw, lw], [0, fd / 2, fw, lw], [-fw / 2, 0, lw, fd], [fw / 2, 0, lw, fd]].forEach(function (e) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(e[2], e[3]), rm); m.rotation.x = -Math.PI / 2; add(m, e[0], 1.3, e[1]);
      });
    }
    // logos
    (b.logos || []).forEach(function (lg) {
      var f = frameOf(mass, lg.face), p = logoPlace(lg, f.W, f.H), c = logoTex(lg.src);
      var lm = new THREE.Mesh(new THREE.PlaneGeometry(p.lw, p.lh), ghost ? M.ghost : c.mat);
      lm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.r, f.u, f.n));
      lm.position.copy(f.c).addScaledVector(f.r, p.u - f.W / 2).addScaledVector(f.u, p.v - f.H / 2).addScaledVector(f.n, 0.5);
      lm.renderOrder = 2; g.add(lm);
    });
    return g;
  }
  function placeB(b, g) { g.position.set(b.left + b.w / 2, 0, b.top + b.d / 2); }
  function bSig(b) {
    return [b.w, b.d, b.h, b.tk, b.fl, b.bst, b.ring, b.dim ? 1 : 0].join('|') + '#' +
      (b.logos || []).map(function (l) { return [l.id, l.src.length, l.src.slice(-24), l.iw, l.ih, l.face, l.pos, l.size, l.ox, l.oy].join(','); }).join(';');
  }

  // ---- roads, roundabouts, parking ----
  function makeRoad(r) {
    var g = new THREE.Group(), w = r.w, d = r.d;
    if (r.isRound) {
      var ri = (r.inner || w * 0.36) / 2; // the island; the road around it is drawn with the other roads (makeRoads)
      var curb = cyl(ri, 2.4, M.concreteD, 48); put(g, curb, 0, 1.2, 0);
      var isl = new THREE.Mesh(new THREE.CircleGeometry(ri - 1.5, 48), M.grassD); isl.rotation.x = -Math.PI / 2; isl.receiveShadow = true; put(g, isl, 0, 2.45, 0);
    } else if (r.isPond) {
      // a pond: sandy shore, water, a few rocks on the edge
      var shore = new THREE.Mesh(circG, M.shore); shore.rotation.x = -Math.PI / 2; shore.scale.set(w / 2, d / 2, 1); shore.receiveShadow = true; put(g, shore, 0, 0.7, 0);
      var ins = Math.min(8, Math.min(w, d) * 0.08);
      var wat = new THREE.Mesh(circG, M.pond); wat.rotation.x = -Math.PI / 2; wat.scale.set(w / 2 - ins, d / 2 - ins, 1); wat.receiveShadow = true; wat.renderOrder = 1; put(g, wat, 0, 1.1, 0);
      var pr = rnd(hs(r.id)), nR = Math.max(4, Math.round((w + d) / 40));
      for (var q = 0; q < nR; q++) {
        var aa = pr() * Math.PI * 2, rs = 1.6 + pr() * 2.4;
        var rock = new THREE.Mesh(crownG, M.boulder); rock.scale.set(rs * 1.3, rs * 0.7, rs);
        rock.rotation.y = pr() * 3; rock.castShadow = true; rock.receiveShadow = true;
        put(g, rock, Math.cos(aa) * (w / 2 - ins * 0.6), 1, Math.sin(aa) * (d / 2 - ins * 0.6));
      }
    } else if (r.isSolar) {
      // solar parking: paved lot with rows of tilted panel canopies on posts
      var sTall = d > w, SL = sTall ? d : w, SS = sTall ? w : d;
      var sb = plane(w, d, M.asphalt); put(g, sb, 0, 0.5, 0);
      var so = r.sol, pD = so.pD, nRow = so.n, sg = new THREE.Group();
      var tilt = Math.min(0.14, 10 / pD), pOff = pD > 36 ? [-pD * 0.3, pD * 0.3] : [0]; // big panels: flatter, on two lines of posts
      var nPost = Math.max(2, Math.round(SL / 40) + 1), postG = pOff.map(function (o) { return new THREE.CylinderGeometry(0.5, 0.5, 9 - o * Math.sin(tilt), 6); });
      for (var sr = 0; sr < nRow; sr++) {
        var zc = -SS / 2 + so.start + pD / 2 + sr * (pD + so.gap);
        var pnl = new THREE.Mesh(new THREE.BoxGeometry(SL - 10, 0.6, pD), M.panel); pnl.castShadow = true; pnl.receiveShadow = true;
        pnl.position.set(0, 9.6, zc); pnl.rotation.x = tilt; sg.add(pnl);
        for (var pl = 0; pl < pOff.length; pl++) for (var pp2 = 0; pp2 < nPost; pp2++) { var pst = new THREE.Mesh(postG[pl], M.steel); pst.castShadow = true; pst.position.set(-(SL - 16) / 2 + pp2 * (SL - 16) / (nPost - 1), 4.6 - pOff[pl] * Math.sin(tilt) / 2, zc + pOff[pl]); sg.add(pst); }
      }
      if (sTall) sg.rotation.y = Math.PI / 2;
      g.add(sg);
    } else if (r.isYard) {
      // a laydown yard: bare dirt (or gravel) with containers and material stacks
      var yb = plane(w, d, r.gravel ? M.gravel : M.dirt); yb.receiveShadow = true; put(g, yb, 0, 0.45, 0);
      (r.items || []).forEach(function (it) {
        var ym = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.c).convertSRGBToLinear(), roughness: 0.7, metalness: 0.2 }); ym.userData.own = true;
        var yx = new THREE.Mesh(new THREE.BoxGeometry(it.w, it.h, it.d), ym); yx.castShadow = true; yx.receiveShadow = true;
        put(g, yx, it.x, 0.5 + it.h / 2, it.y);
      });
    } else if (r.isMedian) {
      // a raised road median: concrete curb with grass on top
      var mc = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), M.concreteD); mc.castShadow = true; mc.receiveShadow = true; put(g, mc, 0, 0.8, 0);
      if (w > 4 && d > 4) { var mg = plane(w - 2, d - 2, M.rockD); put(g, mg, 0, 1.65, 0); }
      var mdH = w >= d, mdO = r.mWalkO || 0; medianPlants(g, r.id, (mdH ? w : d) - 3, Math.min(w, d) - 2, r.mWalk ? (r.mWalkW || Math.min(w, d) * 0.52) : 0, 1.65, function (u, v) { return mdH ? [u, v] : [-v, u]; }, mdO);
      if (r.mWalk) { var mwH = w >= d, mwS = r.mWalkW || Math.min(w, d) * 0.52; var mwk = plane(mwH ? w - 1 : mwS, mwH ? mwS : d - 1, M.paveD); put(g, mwk, mwH ? 0 : -mdO, 1.7, mwH ? mdO : 0); }
    } else if (r.isFence) {
      // a metal fence: posts, top and bottom rails, and thin pickets
      var fl = w >= d, FL = fl ? w : d, FH = 9, fg = new THREE.Group();
      var rail = function (y, h) { var b = new THREE.Mesh(new THREE.BoxGeometry(FL, h, 0.5), M.fence); b.castShadow = true; b.position.set(0, y, 0); fg.add(b); };
      rail(1.4, 0.7); rail(FH - 0.4, 0.8); rail(FH * 0.62, 0.5);
      var np = Math.max(2, Math.round(FL / 16) + 1), pk = Math.max(0, Math.floor(FL / 3.2));
      for (var pi = 0; pi < np; pi++) { var po = new THREE.Mesh(new THREE.BoxGeometry(1.1, FH + 0.8, 1.1), M.fence); po.castShadow = true; po.position.set(-FL / 2 + pi * FL / (np - 1), (FH + 0.8) / 2, 0); fg.add(po); }
      if (pk) {
        var pkG = new THREE.BoxGeometry(0.35, FH - 1.2, 0.35), pkM = new THREE.InstancedMesh(pkG, M.fence, pk), pm = new THREE.Matrix4();
        for (var pj = 0; pj < pk; pj++) { pm.makeTranslation(-FL / 2 + (pj + 0.5) * FL / pk, FH / 2, 0); pkM.setMatrixAt(pj, pm); }
        pkM.castShadow = true; fg.add(pkM);
      }
      if (!fl) fg.rotation.y = Math.PI / 2;
      g.add(fg);
    } else if (r.isWalk) {
      // a walkway: paved strip with a thin edging along both long sides
      var wk = plane(w, d, M.pave); put(g, wk, 0, 0.75, 0);
      var wl = w >= d, WL = wl ? w : d, WS = wl ? d : w;
      [-1, 1].forEach(function (sd) {
        var e = plane(wl ? WL : 0.9, wl ? 0.9 : WL, M.edge); e.renderOrder = 1;
        put(g, e, wl ? 0 : sd * (WS / 2 - 0.45), 0.95, wl ? sd * (WS / 2 - 0.45) : 0);
      });
    } else if (r.isLot) {
      var tall = d > w, L = tall ? d : w, S = tall ? w : d;
      var lst = r.stall && r.stall.custom ? r.stall : null;
      var lot = plane(L, S, lst ? lotMat(lst) : M.stalls);
      var luv = lot.geometry.attributes.uv; for (var j = 0; j < luv.count; j++) luv.setY(j, luv.getY(j) > 0.5 ? 1 : 0);
      if (tall) lot.rotation.z = Math.PI / 2;
      put(g, lot, 0, 0.5, 0);
      // parked cars along both rows
      var stall = lst ? lst.sw : 2.6 * K, n = Math.max(0, Math.floor((L - 8) / stall)), rr = rnd(hs(r.id)), rowC = lst ? S / 2 - lst.sd / 2 : S * 0.3, sdx = lst ? Math.tan((90 - lst.ang) * Math.PI / 180) * lst.sd : 0, sph = lst ? Math.atan2(sdx, lst.sd) : 0;
      if (lst) n = Math.max(0, Math.floor((L - sdx - 2) / stall));
      var cars = [];
      for (var row = 0; row < 2; row++) for (var c = 0; c < n; c++) {
        if (lst && lst.one && row !== (lst.side === 'b' ? 1 : 0)) continue;
        if (rr() < 0.32) continue;
        cars.push(lst ? [-L / 2 + (c + 0.5) * stall + (tall ? Math.ceil(sdx / stall) * stall - sdx / 2 : sdx / 2), (row ? 1 : -1) * rowC, row ? -sph : sph] : [-L / 2 + 4 + (c + 0.5) * stall, (row ? 1 : -1) * rowC, 0]);
      }
      if (cars.length) {
        var bodyG = new THREE.BoxGeometry(1.8 * K, 0.8 * K, 4.4 * K), topG = new THREE.BoxGeometry(1.6 * K, 0.62 * K, 2.3 * K);
        var bodyM = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.6, envMapIntensity: 1 }); bodyM.userData.own = true;
        var topM = new THREE.MeshStandardMaterial({ color: 0x1b2229, roughness: 0.15, metalness: 0.5 }); topM.userData.own = true;
        var ib = new THREE.InstancedMesh(bodyG, bodyM, cars.length), it = new THREE.InstancedMesh(topG, topM, cars.length);
        var cols = [0xd9d9d6, 0x1e2124, 0x6e7378, 0x9aa0a6, 0x2f3f57, 0x7b2a26, 0xf1f1ee], mtx = new THREE.Matrix4(), col = new THREE.Color();
        cars.forEach(function (p, i) {
          var x = tall ? p[1] : p[0], z = tall ? p[0] : p[1], rot = tall ? Math.PI / 2 + p[2] : p[2];
          var q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
          mtx.compose(new THREE.Vector3(x, 0.55 * K + 0.5, z), q, new THREE.Vector3(1, 1, 1)); ib.setMatrixAt(i, mtx);
          var off = new THREE.Vector3(0, 0, -0.2 * K).applyQuaternion(q);
          mtx.compose(new THREE.Vector3(x + off.x, 1.25 * K + 0.5, z + off.z), q, new THREE.Vector3(1, 1, 1)); it.setMatrixAt(i, mtx);
          ib.setColorAt(i, col.setHex(cols[Math.floor(rr() * cols.length)]));
        });
        ib.castShadow = it.castShadow = true;
        g.add(ib); g.add(it);
      }
    }
    g.position.set(r.left + w / 2, 0, r.top + d / 2);
    g.rotation.y = -(Number(r.ang) || 0) * Math.PI / 180;
    return g;
  }
  // All roads together, from the shared road shapes (roadArt): asphalt, kerbs and painted lines, each as one mesh.
  // A road with a height goes up and down along its slope (a.z), on a wall down to the ground that opens where it passes over
  // another road. Bridges of older maps, without a height, lie a little higher with a pale edge.
  function lift(lvl) { return lvl ? 2.6 : 0; }
  function makeRoads(art) {
    var g = new THREE.Group(), B = {}, zf = null; // zf: the height of the shape at hand, in map units
    var tri = function (k, a, b, c, y) {
      var b2 = B[k] || (B[k] = []), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0; // face up
      [a, up ? b : c, up ? c : b].forEach(function (p) { b2.push(p[0], zf ? y + zf(p) : y, p[1]); });
    };
    var band = function (k, l, r, y) { for (var i = 1; i < l.length; i++) { tri(k, l[i - 1], r[i - 1], l[i], y); tri(k, r[i - 1], r[i], l[i], y); } };
    var fan = function (k, m, p, y) { for (var i = 0; i < p.length; i++) tri(k, m, p[i], p[(i + 1) % p.length], y); };
    var stroke = function (k, p, w, y) { if (zf) p = finePts(p, 24); if (p.length > 1) band(k, plOff(p, -w / 2), plOff(p, w / 2), y); };
    art.forEach(function (a) {
      var h = lift(a.deck), kb = a.deck ? 'edge' : 'kerb', kw = a.deck ? 5 : 2.6, y = h + 0.6;
      zf = a.z ? function (p) { return a.z(p[0], p[1]) * K; } : null;
      if (a.k === 'road') {
        if (a.strip) { var sp = zf ? fineStrip(a.strip, 24) : a.strip; band('road', sp[0], sp[1], y); } else fan('road', a.mid, zf ? finePts(a.pts.concat([a.pts[0]]), 24) : a.pts, y);
        if (!a.open) { if (a.strip) { stroke(kb, a.strip[0], kw, h + 0.4); stroke(kb, a.strip[1], kw, h + 0.4); } else stroke(kb, a.pts.concat([a.pts[0]]), kw, h + 0.4); }
      } else if (a.k === 'disc') {
        var o = [], q = []; for (var i = 0; i <= 64; i++) { var t = i / 32 * Math.PI, c = Math.cos(t), s = Math.sin(t); o.push([a.x + a.ro * c, a.y + a.ro * s]); q.push([a.x + (a.ri - 1) * c, a.y + (a.ri - 1) * s]); }
        band('road', o, q, y); stroke(kb, o, kw, h + 0.4);
      } else if (a.k === 'arrow') { tri('white', a.pts[0], a.pts[1], a.pts[6], h + 0.9); band('white', [a.pts[2], a.pts[3]], [a.pts[5], a.pts[4]], h + 0.9); }
      else if (a.k === 'line') (a.dash ? dashPieces(a.pts, a.dash[0], a.dash[1]) : [a.pts]).forEach(function (p) { stroke(a.c === 'white' ? 'white' : 'yellow', p, a.w * 0.9, h + 0.9); });
    });
    zf = null;
    raisedSides(g, art);
    var mats = { road: M.asphalt, kerb: M.kerb, edge: M.concrete, white: M.paintW, yellow: M.paintY };
    Object.keys(B).forEach(function (k) {
      var m = mats[k], n = B[k].length / 3, geo = new THREE.BufferGeometry(), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), t = m.userData.tile || [36, 36];
      for (var i = 0; i < n; i++) { nor[i * 3 + 1] = 1; uv[i * 2] = B[k][i * 3] / t[0]; uv[i * 2 + 1] = -B[k][i * 3 + 2] / t[1]; }
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B[k]), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      var o = new THREE.Mesh(geo, m); o.receiveShadow = true; if (k === 'white' || k === 'yellow') o.renderOrder = 1;
      g.add(o);
    });
    return g;
  }
  // Both sides of a strip, with points close enough together to follow a slope
  function fineStrip(s, step) {
    var l = [], r = [], n = Math.min(s[0].length, s[1].length);
    for (var i = 0; i < n; i++) {
      var m = i ? Math.max(1, Math.ceil(Math.hypot(s[0][i][0] - s[0][i - 1][0], s[0][i][1] - s[0][i - 1][1]) / step)) : 1;
      for (var k = i ? 1 : m; k <= m; k++) { [[l, s[0]], [r, s[1]]].forEach(function (o) { var b = o[1][i], a = o[1][i - 1] || b, t = k / m; o[0].push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }); }
    }
    return [l, r];
  }
  // What carries the raised roads: walls down to the ground, a slab where another road passes under, and a low barrier along
  // the edges. No wall or barrier where one road runs into another.
  function raisedSides(g, art) {
    var P = [], N = [], SLAB = 1.9 * K, BAR = 0.9 * K, A = art.filter(function (a) { return a.k === 'road' && a.z; });
    if (!A.length) return;
    A = A.map(function (a) { var b = [1e9, 1e9, -1e9, -1e9]; a.pts.forEach(function (p) { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }); return { a: a, b: b }; });
    var inside = function (p, x, y) { var w = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) w = !w; return w; };
    var joins = function (me, x, y, z) { return A.some(function (o) { return o !== me && x >= o.b[0] && x <= o.b[2] && y >= o.b[1] && y <= o.b[3] && inside(o.a.pts, x, y) && Math.abs(o.a.z(x, y) - z) < 1.2; }); };
    // a four-cornered face seen from both sides: a and b on top, c and d under them
    var face = function (a, b, c, d) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      [[a, b, c, a, c, d, 1], [a, c, b, a, d, c, -1]].forEach(function (f) { for (var i = 0; i < 6; i++) { P.push(f[i][0], f[i][1], f[i][2]); N.push(nx / l * f[6], ny / l * f[6], nz / l * f[6]); } });
    };
    var W = mapBox.w, D = mapBox.d;
    A.forEach(function (me) {
      var a = me.a, ring, op = null, st = a.strip && fineStrip(a.strip, 14), n = st ? st[0].length : 0;
      if (a.open) return;
      var at = function (p, y) { return [p[0], y, p[1]]; }, top = function (p) { return a.z(p[0], p[1]) * K + 0.4; };
      if (st) op = st[0].map(function (l, i) { var r = st[1][i]; return a.open3((l[0] + r[0]) / 2, (l[1] + r[1]) / 2); });
      var side = function (p, q, open, out) { // the piece of edge from p to q; out = which way is outside
        var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, z = a.z(mx, my), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (z < 0.15 || L < 0.01) return;
        var nx = -(q[1] - p[1]) / L * out, ny = (q[0] - p[0]) / L * out, off = mx < 1 || my < 1 || mx > W - 1 || my > D - 1;
        if (joins(me, mx + nx * 2.5, my + ny * 2.5, z)) return;
        var h1 = top(p), h2 = top(q), end = off && (mx + nx * 9 < 0 || my + ny * 9 < 0 || mx + nx * 9 > W || my + ny * 9 > D), bar = z > 0.8 && !end ? BAR : 0, t = 0.3 * K;
        face(at(p, h1 + bar), at(q, h2 + bar), at(q, open ? Math.max(0, h2 - SLAB) : 0), at(p, open ? Math.max(0, h1 - SLAB) : 0));
        if (bar) {
          var p2 = [p[0] - nx * t, p[1] - ny * t], q2 = [q[0] - nx * t, q[1] - ny * t];
          face(at(p2, h1 + bar), at(q2, h2 + bar), at(q2, h2), at(p2, h1)); face(at(p, h1 + bar), at(q, h2 + bar), at(q2, h2 + bar), at(p2, h1 + bar));
        }
      };
      if (st) {
        for (var i = 1; i < n; i++) {
          var o = op[i] && op[i - 1], l0 = st[0][i - 1], l1 = st[0][i], r0 = st[1][i - 1], r1b = st[1][i];
          side(l0, l1, o, -1); side(r0, r1b, o, 1);
          if (o) face(at(l0, Math.max(0, top(l0) - SLAB)), at(l1, Math.max(0, top(l1) - SLAB)), at(r1b, Math.max(0, top(r1b) - SLAB)), at(r0, Math.max(0, top(r0) - SLAB)));
          // the wall that ends an opening
          if (i + 1 < n && (op[i + 1] && op[i]) !== o) face(at(l1, top(l1) - 0.5), at(r1b, top(r1b) - 0.5), at(r1b, 0), at(l1, 0));
        }
        side(st[1][0], st[0][0], op[0] && op[1], 1); side(st[0][n - 1], st[1][n - 1], op[n - 1] && op[n - 2], 1);
      } else {
        ring = finePts(a.pts.concat([a.pts[0]]), 14);
        var area = 0; for (var j = 1; j < ring.length; j++) area += ring[j - 1][0] * ring[j][1] - ring[j][0] * ring[j - 1][1];
        for (j = 1; j < ring.length; j++) side(ring[j - 1], ring[j], a.open3(ring[j][0], ring[j][1]), area > 0 ? -1 : 1);
      }
    });
    if (!P.length) return;
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    var U = []; for (var u = 0; u < P.length; u += 3) U.push((P[u] + P[u + 2]) / 36, P[u + 1] / 36); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    var o3 = new THREE.Mesh(geo, M.concrete); o3.receiveShadow = o3.castShadow = true; g.add(o3);
  }
  // A raised median along a road: concrete kerb, gravel with small desert plants, and its walkway
  function makeMedian(a) {
    var g = new THREE.Group(), h = lift(a.deck), zf = function (q) { return a.z ? a.z(q[0], q[1]) * K : 0; }, up = function (l, r, y, m) {
      var P = [], k = l.length; for (var i = 0; i < k; i++) P.push(l[i][0], y + zf(l[i]), l[i][1], r[i][0], y + zf(r[i]), r[i][1]);
      return mesh(P, k, m);
    };
    var mesh = function (P, k, m) {
      var I = [], U = [], t = m.userData.tile || [36, 36]; for (var i = 0; i < k * 2; i++) U.push(P[i * 3] / t[0], -P[i * 3 + 2] / t[1]);
      for (i = 1; i < k; i++) { var q = 2 * i; I.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
      var o = new THREE.Mesh(geo, m); o.receiveShadow = true; g.add(o); return o;
    };
    var p = a.z ? finePts(a.pts, 24) : a.pts, l = plOff(p, -a.w / 2), r = plOff(p, a.w / 2), wall = [];
    up(l, r, h + 1.6, M.concreteD);
    [l.concat(r.slice().reverse(), [l[0]])].forEach(function (c) { c.forEach(function (q) { wall.push(q[0], h + zf(q), q[1], q[0], h + zf(q) + 1.6, q[1]); }); mesh(wall, c.length, M.concreteD).castShadow = true; });
    if (a.w > 3) up(plOff(p, -a.w / 2 + 0.8), plOff(p, a.w / 2 - 0.8), h + 1.62, M.rockD);
    var L = plLen(p);
    medianPlants(g, a.rid, L - 2, a.w - 1.6, a.walk ? a.walk.w : 0, h + 1.62, function (u, v) { var s = clamp(u + L / 2, 0.5, L - 0.5), q = plOff(plCut(p, s - 0.4, s + 0.4), v); return q[0]; }, a.walk ? a.walk.off : 0, a.z && zf);
    if (a.walk) { var hw = clamp(a.walk.w / 2, 0.5, Math.max(0.5, a.w / 2 - 0.4)), wk = up(plOff(p, a.walk.off - hw), plOff(p, a.walk.off + hw), h + 1.68, M.paveD); wk.renderOrder = 1; }
    return g;
  }
  function mSig(a) { return [a.w, a.deck, a.z ? a.pts.map(function (q) { return r1(a.z(q[0], q[1])); }).join('/') : 0, a.walk ? a.walk.w + '/' + a.walk.off : 0, a.rid].concat(a.pts.map(function (q) { return r1(q[0]) + ',' + r1(q[1]); })).join('|'); }
  function rSig(r) { return [r.left, r.top, r.w, r.d, r.ang, r.isRound ? 1 : 0, r.isLot ? 1 : 0, r.isPond ? 1 : 0, r.isWalk ? 1 : 0, r.isFence ? 1 : 0, r.inner || 0, r.isCurve ? 1 : 0, r.isMedian ? (r.mWalk ? 'w' + r.mWalkW + '/' + r.mWalkO : 1) : 0, r.stSig || '', r.isSolar ? 's' + r.sol.pD + '/' + r.sol.gap : 0, r.isYard ? (r.gravel ? 2 : 1) : 0, r.rad || 0, r.cw || 0, r.sweep || 0, r.lnSig || '', r.id].join('|'); }

  // ---- greens ----
  var crownG = new THREE.IcosahedronGeometry(1, 1), sphG = new THREE.SphereGeometry(1, 16, 12), coneG = new THREE.ConeGeometry(1, 1, 6);
  [crownG, sphG, coneG].forEach(function (x) { x.userData.shared = true; });
  function tree(parent, x, y, z, s, seed) {
    var r2 = rnd(seed || 3);
    var t = cyl(1.2 * s, 12 * s, M.trunk, 8); put(parent, t, x, y + 6 * s, z);
    var c = new THREE.Mesh(crownG, r2() < 0.5 ? M.leaf : M.leaf2); c.scale.set(10 * s, 10 * s * (1 + r2() * 0.3), 10 * s);
    c.castShadow = true; c.receiveShadow = true; put(parent, c, x, y + 19 * s, z);
  }
  ['trunk','leaf','leaf2','bush','cactus','agave','pvBark','pvLeaf','mqBark','mqLeaf','iwBark','iwLeaf','dwBark','dwLeaf','palmBark','palmRing','palmLeaf','palmLeaf2','saguaro','pear','cholla','chTrunk','ocCane','spoon','ryLeaf','ryStalk','creo','crStem','britt','brStem','bloomY','bloomP','bloomM','bloomR','bloomC','tankW','panel','dirt','gravel'].forEach(function (k) { M[k].color.convertSRGBToLinear(); });
  // Arizona native plants (map px; about 3.6 px per metre)
  var UPV = new THREE.Vector3(0, 1, 0);
  function limb(parent, a, b, r, m, seg) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
    var c = cyl(r, len, m, seg || 8);
    c.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    c.quaternion.setFromUnitVectors(UPV, new THREE.Vector3(dx / len, dy / len, dz / len));
    parent.add(c); return c;
  }
  function blob(parent, geo, m, x, y, z, sx, sy, sz) {
    var o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; return put(parent, o, x, y, z);
  }
  function spike(parent, m, base, dir, len, r) {
    var o = new THREE.Mesh(coneG, m); o.scale.set(r, len, r); o.castShadow = true;
    var v = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
    o.quaternion.setFromUnitVectors(UPV, v);
    o.position.set(base[0] + v.x * len / 2, base[1] + v.y * len / 2, base[2] + v.z * len / 2);
    parent.add(o); return o;
  }
  var NEWG = {
    tank: function (g, s) {
      // a white storage tank: base ring, body, shallow dome, side ladder
      put(g, cyl(8.6 * s, 1.2 * s, M.concrete, 24), 0, 0.6 * s, 0);
      var body = cyl(7.5 * s, 18 * s, M.tankW, 28); put(g, body, 0, 9.6 * s, 0);
      blob(g, sphG, M.tankW, 0, 18.6 * s, 0, 7.5 * s, 2.4 * s, 7.5 * s);
      [-1, 1].forEach(function (sd) { var rl = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 18 * s, 0.3 * s), M.steel); put(g, rl, 7.9 * s, 9.6 * s, sd * 0.9 * s); });
      for (var k = 0; k < 6; k++) { var rg = new THREE.Mesh(new THREE.BoxGeometry(0.25 * s, 0.25 * s, 1.8 * s), M.steel); put(g, rg, 7.9 * s, (2 + k * 3) * s, 0); }
    },
    paloverde: function (g, s, r) {
      [[-6, 13, -2], [6, 14, 2], [0, 15, 5], [1, 16, -5]].forEach(function (p) { limb(g, [0, 0, 0], [p[0] * s, p[1] * s, p[2] * s], 0.8 * s, M.pvBark); });
      [[-6, 16, -2, 8], [6, 17, 2, 8], [0, 18, 5, 7], [1, 19, -5, 7], [0, 20, 0, 6]].forEach(function (p) { blob(g, crownG, M.pvLeaf, p[0] * s, p[1] * s, p[2] * s, p[3] * s, 3.2 * s, p[3] * s); });
      for (var i = 0; i < 10; i++) { var a = r() * Math.PI * 2, d = 3 + r() * 7; blob(g, sphG, M.bloomY, Math.cos(a) * d * s, (19 + r() * 3) * s, Math.sin(a) * d * s, 1.1 * s, 0.8 * s, 1.1 * s); }
    },
    mesquite: function (g, s) {
      limb(g, [0, 0, 0], [-1.5 * s, 7 * s, 1 * s], 1.3 * s, M.mqBark);
      [[-9, 13, -2], [9, 13, 3], [1, 14, 8], [2, 14, -8]].forEach(function (p) { limb(g, [-1.5 * s, 7 * s, 1 * s], [p[0] * s, p[1] * s, p[2] * s], 0.8 * s, M.mqBark); });
      [[-9, 15, -2], [9, 15, 3], [1, 16, 8], [2, 16, -8], [0, 17, 0]].forEach(function (p) { blob(g, crownG, M.mqLeaf, p[0] * s, p[1] * s, p[2] * s, 9 * s, 3.4 * s, 9 * s); });
    },
    ironwood: function (g, s) {
      limb(g, [0, 0, 0], [0, 9 * s, 0], 1.2 * s, M.iwBark);
      blob(g, crownG, M.iwLeaf, 0, 15 * s, 0, 10 * s, 8 * s, 10 * s);
      blob(g, crownG, M.iwLeaf, 3 * s, 19 * s, -2 * s, 6 * s, 5 * s, 6 * s);
    },
    dwillow: function (g, s, r) {
      [[-3, 12, -1], [3, 13, 2], [0, 15, -3]].forEach(function (p) { limb(g, [0, 0, 0], [p[0] * s, p[1] * s, p[2] * s], 0.6 * s, M.dwBark); });
      [[-4, 16, -1], [4, 17, 2], [0, 20, -2], [1, 15, 4]].forEach(function (p) { blob(g, crownG, M.dwLeaf, p[0] * s, p[1] * s, p[2] * s, 4.5 * s, 7 * s, 4.5 * s); });
      for (var i = 0; i < 9; i++) { var a = r() * Math.PI * 2, d = 2 + r() * 4.5; blob(g, sphG, M.bloomP, Math.cos(a) * d * s, (15 + r() * 9) * s, Math.sin(a) * d * s, 1.2 * s, 1.2 * s, 1.2 * s); }
    },
    palm: function (g, s, r) {
      // a tall, slightly leaning trunk with bark rings, and a crown of arching fronds
      var lean = r() * Math.PI * 2, lx = Math.cos(lean) * 2.2 * s, lz = Math.sin(lean) * 2.2 * s, H = (36 + r() * 6) * s, N = 6, prev = [0, 0, 0];
      for (var i = 1; i <= N; i++) {
        var t = i / N, pt = [lx * t * t, H * t, lz * t * t];
        limb(g, prev, pt, (1.25 - 0.3 * t) * s, M.palmBark, 10);
        put(g, cyl((1.4 - 0.3 * t) * s, 0.5 * s, M.palmRing, 10), pt[0], pt[1] - 0.4 * s, pt[2]);
        prev = pt;
      }
      var top = prev, nf = 11;
      blob(g, sphG, M.palmRing, top[0], top[1], top[2], 1.6 * s, 1.8 * s, 1.6 * s);
      for (var f = 0; f < nf; f++) {
        var a = f / nf * Math.PI * 2 + r() * 0.35, up = f % 3 === 0 ? 1 : 0, len = (12 + r() * 3) * s, m = f % 2 ? M.palmLeaf : M.palmLeaf2;
        var pts = [[0, 0], [0.35, 2.2 + up * 2.5], [0.7, 1.2 + up * 2], [1, -3.5 + up * 1.5]].map(function (q) { return [top[0] + Math.cos(a) * q[0] * len, top[1] + q[1] * s, top[2] + Math.sin(a) * q[0] * len]; });
        for (var k = 0; k < 3; k++) {
          var A = pts[k], B = pts[k + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
          var lf = new THREE.Mesh(sphG, m); lf.scale.set((k === 2 ? 1.1 : 1.8) * s, L / 2 + 0.4 * s, 0.35 * s);
          var dir = new THREE.Vector3(dx / L, dy / L, dz / L), q1 = new THREE.Quaternion().setFromUnitVectors(UPV, dir);
          var side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), q2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0).applyQuaternion(q1), side);
          lf.quaternion.copy(q2.multiply(q1)); lf.castShadow = true; lf.receiveShadow = true;
          lf.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); g.add(lf);
        }
      }
    },
    saguaro: function (g, s) {
      var c = cyl(2.6 * s, 38 * s, M.saguaro, 14); put(g, c, 0, 19 * s, 0);
      blob(g, sphG, M.saguaro, 0, 38 * s, 0, 2.6 * s, 2.6 * s, 2.6 * s);
      limb(g, [0, 15 * s, 0], [5.5 * s, 15 * s, 0], 1.9 * s, M.saguaro, 12); blob(g, sphG, M.saguaro, 5.5 * s, 15 * s, 0, 1.9 * s, 1.9 * s, 1.9 * s);
      limb(g, [5.5 * s, 15 * s, 0], [5.5 * s, 26 * s, 0], 1.9 * s, M.saguaro, 12); blob(g, sphG, M.saguaro, 5.5 * s, 26 * s, 0, 1.9 * s, 1.9 * s, 1.9 * s);
      limb(g, [0, 20 * s, 0], [-5 * s, 20 * s, 0.5 * s], 1.8 * s, M.saguaro, 12); blob(g, sphG, M.saguaro, -5 * s, 20 * s, 0.5 * s, 1.8 * s, 1.8 * s, 1.8 * s);
      limb(g, [-5 * s, 20 * s, 0.5 * s], [-5 * s, 30 * s, 0.5 * s], 1.8 * s, M.saguaro, 12); blob(g, sphG, M.saguaro, -5 * s, 30 * s, 0.5 * s, 1.8 * s, 1.8 * s, 1.8 * s);
    },
    pear: function (g, s) {
      var pads = [[0, 5, 0, 0, 0, 4.5, 5.5], [-4, 11, 0.5, 0.5, 0.3, 3.5, 4.5], [4, 11.5, -0.5, -0.5, -0.4, 3.5, 4.5], [0.5, 12, 2.5, 0.1, 1.2, 3.2, 4], [-6, 5, 1.5, 0.3, 0.8, 3.5, 4.5]];
      pads.forEach(function (p) { var o = blob(g, sphG, M.pear, p[0] * s, p[1] * s, p[2] * s, p[5] * s, p[6] * s, 1.1 * s); o.rotation.set(0, p[4], p[3]); });
      [[-5, 15.5, 0.5], [-3, 15.8, 0.5], [5, 16, -0.5], [3, 16.2, -0.5], [1, 15.8, 2.5]].forEach(function (p) { blob(g, sphG, M.bloomM, p[0] * s, p[1] * s, p[2] * s, 1 * s, 1.3 * s, 1 * s); });
    },
    cholla: function (g, s) {
      limb(g, [0, 0, 0], [0, 6 * s, 0], 0.9 * s, M.chTrunk);
      [[-4, 10, 1], [4, 11, -1], [0, 12, 4], [1, 12, -4], [0, 13, 0]].forEach(function (p) {
        limb(g, [0, 6 * s, 0], [p[0] * s, p[1] * s, p[2] * s], 1.4 * s, M.cholla);
        blob(g, sphG, M.cholla, p[0] * s, p[1] * s, p[2] * s, 1.6 * s, 2.2 * s, 1.6 * s);
      });
    },
    ocotillo: function (g, s, r) {
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * Math.PI * 2 + r() * 0.4, d = 5 + r() * 3, h = 24 + r() * 7, tip = [Math.cos(a) * d * s, h * s, Math.sin(a) * d * s];
        limb(g, [0, 0, 0], tip, 0.45 * s, M.ocCane, 6);
        spike(g, M.bloomR, tip, [tip[0], tip[1], tip[2]], 2.6 * s, 0.7 * s);
      }
    },
    spoon: function (g, s, r) {
      for (var i = 0; i < 36; i++) {
        var a = r() * Math.PI * 2, el = r() * 1.3 + 0.05;
        spike(g, M.spoon, [0, 3 * s, 0], [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], 9 * s, 0.45 * s);
      }
    },
    ryucca: function (g, s, r) {
      for (var i = 0; i < 18; i++) {
        var a = r() * Math.PI * 2, el = 0.7 + r() * 0.7;
        spike(g, M.ryLeaf, [0, 0.5 * s, 0], [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], 8 * s, 0.35 * s);
      }
      for (var j = 0; j < 4; j++) {
        var b = j / 4 * Math.PI * 2 + r(), top = [Math.cos(b) * 4 * s, (17 + r() * 4) * s, Math.sin(b) * 4 * s];
        limb(g, [0, 1 * s, 0], top, 0.25 * s, M.ryStalk, 5);
        for (var k = 0; k < 4; k++) { var t = 0.55 + k * 0.15; blob(g, sphG, M.bloomC, top[0] * t, top[1] * t, top[2] * t, 0.9 * s, 1.2 * s, 0.9 * s); }
      }
    },
    creosote: function (g, s, r) {
      [[-4, 7, -1], [4, 8, 1], [0, 9, 3], [1, 8, -4]].forEach(function (p) { limb(g, [0, 0, 0], [p[0] * s, p[1] * s, p[2] * s], 0.4 * s, M.crStem, 5); });
      [[-4, 8, -1], [4, 9, 1], [0, 10, 3], [1, 9, -4], [0, 6, 0]].forEach(function (p) { blob(g, crownG, M.creo, p[0] * s, p[1] * s, p[2] * s, 4 * s, 3.5 * s, 4 * s); });
      for (var i = 0; i < 7; i++) { var a = r() * Math.PI * 2, d = 2 + r() * 5; blob(g, sphG, M.bloomY, Math.cos(a) * d * s, (9 + r() * 3) * s, Math.sin(a) * d * s, 0.7 * s, 0.7 * s, 0.7 * s); }
    },
    brittle: function (g, s, r) {
      blob(g, sphG, M.britt, 0, 2.5 * s, 0, 8 * s, 4.5 * s, 8 * s);
      for (var i = 0; i < 12; i++) {
        var a = r() * Math.PI * 2, d = r() * 6, p = [Math.cos(a) * d * s, (7.5 + r() * 1.5) * s, Math.sin(a) * d * s];
        limb(g, [p[0] * 0.8, 5 * s, p[2] * 0.8], p, 0.2 * s, M.brStem, 4);
        blob(g, sphG, M.bloomY, p[0], p[1], p[2], 1.4 * s, 0.6 * s, 1.4 * s);
      }
    }
  };
  function makeGreen(gr) {
    var g = new THREE.Group(), s = (Number(gr.s) || 1) * greenK(gr.kind), seed = hs(gr.id);
    if (gr.kind === 'plant') {
      var b1 = new THREE.Mesh(sphG, M.bush); b1.scale.set(11 * s, 6 * s, 8 * s); b1.castShadow = true; put(g, b1, 0, 4 * s, 0);
      var b2 = new THREE.Mesh(sphG, M.leaf); b2.scale.set(6 * s, 5 * s, 5 * s); b2.castShadow = true; put(g, b2, -4 * s, 6 * s, -1 * s);
    } else if (gr.kind === 'barrel') {
      var bc = new THREE.Mesh(sphG, M.cactus); bc.scale.set(7 * s, 7.5 * s, 7 * s); bc.castShadow = true; put(g, bc, 0, 6.5 * s, 0);
      var fl = new THREE.Mesh(sphG, M.crane); fl.scale.set(2.6 * s, 1.2 * s, 2.6 * s); put(g, fl, 0, 13.6 * s, 0);
    } else if (gr.kind === 'agave') {
      for (var i = 0; i < 9; i++) {
        var a = i / 9 * Math.PI * 2, lf = new THREE.Mesh(coneG, M.agave);
        lf.scale.set(2 * s, 14 * s, 2 * s); lf.castShadow = true;
        lf.position.set(Math.cos(a) * 4 * s, 6 * s, Math.sin(a) * 4 * s);
        lf.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); g.add(lf);
      }
    } else if (NEWG[gr.kind]) {
      NEWG[gr.kind](g, s, rnd(seed));
      g.rotation.y = (seed % 360) * Math.PI / 180;
    } else tree(g, 0, 0, 0, s, seed);
    var gm = new THREE.Group(); gm.add(g); gm.scale.set(gr.fx ? -1 : 1, 1, gr.fz ? -1 : 1);
    gm.position.set(gr.x, gr.base || 0, gr.y);
    return gm;
  }
  function placeG(gr, g) { g.position.x = gr.x; g.position.z = gr.y; }
  function gSig(gr) { return [gr.kind, gr.s, gr.fx ? 1 : 0, gr.fz ? 1 : 0, gr.base || 0, gr.id].join('|'); }
  // height of the raised surface (roundabout island, median) under a plant, so a small plant isn't buried in it
  // Small desert plants scattered on a median, the same every time for a given road id. L = length, Wm = planted width,
  // walk = width of a walkway down the middle to keep clear, at(u, v) = local x/z for along u (centred) and across v.
  var MED_KINDS = ['creosote', 'brittle', 'agave', 'barrel', 'spoon', 'ryucca', 'brittle', 'creosote', 'pear'];
  function medianPlants(parent, id, L, Wm, walk, y, at, wv, zf) {
    if (!(L > 6) || !(Wm > 2.4)) return;
    var rr = rnd(hs('medp|' + id)), half = Wm / 2 - 0.3, clear = walk > 0 ? walk / 2 + 0.3 : -1, u = -L / 2 + 2 + rr() * 8, n = 0;
    wv = wv || 0; var bands = clear > 0 ? [[wv + clear, half], [-half, wv - clear]].filter(function (b) { return b[1] - b[0] > 0.45; }) : [[-half, half]];
    if (!bands.length) return;
    while (u < L / 2 - 2 && n < 90) {
      if (rr() > 0.25) {
        var b = bands[Math.floor(rr() * bands.length)], v = b[0] + rr() * (b[1] - b[0]), kind = MED_KINDS[Math.floor(rr() * MED_KINDS.length)];
        var p = at(u, v), pg = makeGreen({ id: id + '~' + n, kind: kind, s: 0.7 + rr() * 0.45, x: p[0], y: p[1], base: y + (zf ? zf(p) : 0) });
        pg.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); parent.add(pg); n++;
      }
      u += 7 + rr() * 16;
    }
  }
  function raisedAt(x, y, roads) {
    var h = 0;
    roads.forEach(function (r) {
      var dx = x - (r.left + r.w / 2), dy = y - (r.top + r.d / 2), a = (Number(r.ang) || 0) * Math.PI / 180;
      var lx = dx * Math.cos(a) + dy * Math.sin(a), ly = dy * Math.cos(a) - dx * Math.sin(a), ln = r.ln, c;
      if (r.isRound) { if (Math.hypot(dx, dy) < (r.inner || r.w * 0.36) / 2) h = Math.max(h, 2.45); return; }
      if (r.isMedian) { if (Math.abs(lx) < r.w / 2 && Math.abs(ly) < r.d / 2) h = Math.max(h, 1.65); return; }
      if (!ln || !(ln.med > 0)) return;
      if (r.isCurve) {
        var t = Math.atan2(ly, lx); if (t < 0) t += Math.PI * 2;
        if (t > r.sweep * Math.PI / 180) return;
        c = r.rad + r.cw / 2 - Math.hypot(lx, ly);
      } else {
        if (Math.abs(lx) > r.w / 2 || Math.abs(ly) > r.d / 2) return;
        c = ln.W / 2 + (r.w >= r.d ? ly : -lx);
      }
      if (c > ln.nA * ln.lw && c < ln.nA * ln.lw + ln.med) h = Math.max(h, 1.62);
    });
    return h;
  }

  // ---- skybridges ----
  function makeBridge(k) {
    var g = new THREE.Group(), a = (Number(k.ang) || 0) * Math.PI / 180;
    var bx = box(k.len, k.t, k.w, M.bridge, M.roof); put(g, bx, 0, k.t / 2, 0);
    var sl = box(k.len, 2, k.w + 1, M.concrete); put(g, sl, 0, 1, 0);
    g.position.set(k.x + Math.cos(a) * k.len / 2, k.z, k.y + Math.sin(a) * k.len / 2);
    g.rotation.y = -a;
    return g;
  }
  function kSig(k) { return [k.x, k.y, k.z, k.ang, k.len, k.w, k.t, k.id].join('|'); }

  function shade() { renderer.shadowMap.needsUpdate = true; }
  // placeF: puts the object where it belongs. One that only moved is moved, not built again.
  function syncList(kind, list, sigF, makeF, placeF) {
    var old = cache[kind], next = {};
    var put = function (it, c) { if (!placeF) return; var p = c.obj.position, x = p.x, z = p.z; placeF(it, c.obj); if (x !== p.x || z !== p.z) shade(); };
    list.forEach(function (it) {
      var sig = sigF(it), c = old[it.id];
      if (c && c.sig === sig) { next[it.id] = c; delete old[it.id]; put(it, c); return; }
      shade();
      if (c) { root.remove(c.obj); freeObj(c.obj); delete old[it.id]; }
      var o = makeF(it); root.add(o); next[it.id] = { sig: sig, obj: o }; put(it, next[it.id]);
    });
    Object.keys(old).forEach(function (id) { shade(); root.remove(old[id].obj); freeObj(old[id].obj); });
    cache[kind] = next;
  }

  // ---- lights ----
  var hemi = new THREE.HemisphereLight(0xdfe9f5, 0x8a8270, 0.3); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff4e5, 1.35); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.2; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  var mapBox = { w: 1400, d: 900, top: 100 };
  var light = 'day';
  function applyLogoLight(m) {
    if (light === 'dusk') { m.emissive.set(0xffffff); m.emissiveIntensity = 0.55; } else { m.emissive.set(0x000000); }
  }
  var allMats = Object.keys(M).map(function (k) { return M[k]; });
  function placeSun() {
    shade();
    var cx = mapBox.w / 2, cz = mapBox.d / 2, ext = Math.hypot(mapBox.w, mapBox.d) * 0.62 + 80;
    var dir = light === 'dusk' ? new THREE.Vector3(-0.93, 0.26, 0.2) : new THREE.Vector3(0.68, 0.66, 0.31);
    dir.normalize();
    sun.target.position.set(cx, 0, cz);
    sun.position.set(cx + dir.x * ext * 1.5, dir.y * ext * 1.5, cz + dir.z * ext * 1.5);
    var sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = ext * 3.2;
    sc.updateProjectionMatrix();
    var sz = ext > 900 ? 4096 : 2048;
    if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  function setLight(md) {
    md = md === 'dusk' ? 'dusk' : 'day';
    if (md === light && api.lightSet) return;
    light = md; api.lightSet = true;
    if (light === 'day') {
      hemi.color.set(0xdfe9f5); hemi.groundColor.set(0x8a8270); hemi.intensity = 0.32;
      sun.color.set(0xfff4e5); sun.intensity = 1.35;
      M.glass.emissive.set(0x000000); M.ribbon.emissive.set(0x000000); M.bridge.emissive.set(0x000000);
      renderer.toneMappingExposure = 0.9;
      allMats.forEach(function (m) { if (m.userData.env != null) m.envMapIntensity = m.userData.env; });
    } else {
      hemi.color.set(0x7d88b0); hemi.groundColor.set(0x3d3238); hemi.intensity = 0.2;
      sun.color.set(0xffa56b); sun.intensity = 1.0;
      M.glass.emissive.set(0xffd9a6); M.glass.emissiveIntensity = 1.4;
      M.ribbon.emissive.set(0xffd9a6); M.ribbon.emissiveIntensity = 1.2;
      M.bridge.emissive.set(0xffe2b8); M.bridge.emissiveIntensity = 0.5;
      renderer.toneMappingExposure = 0.8;
      allMats.forEach(function (m) { if (m.userData.env != null) m.envMapIntensity = m.userData.env * 0.35; });
    }
    logoMats.forEach(applyLogoLight);
    placeSun();
  }

  // one gravel, asphalt or grass area, flat on the map plate
  function makeArea(a, W, D) {
    var pts = gaClip(a.pts, W, D), m = M['ga_' + a.surf];
    if (pts.length < 3 || !m) return null;
    var g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(function (q) { return new THREE.Vector2(q[0], -q[1]); }))), uv = g.attributes.uv, t = m.userData.tile;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / t[0], uv.getY(i) / t[1]);
    var o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.y = 0.05; o.receiveShadow = true; return o;
  }
  function sync(sd) {
    var gd = sd.ground || emptyGround(), gsig = sd.mapW + 'x' + sd.mapD + gd.base;
    if (ground.sig !== gsig) {
      if (ground.obj) { root.remove(ground.obj); freeObj(ground.obj); }
      var slab = box(sd.mapW, 16, sd.mapD, M.side, gd.base ? M['gt_' + gd.base] : M.grass); slab.castShadow = false; slab.renderOrder = -1000;
      slab.position.set(sd.mapW / 2, -8, sd.mapD / 2); root.add(slab);
      ground = { sig: gsig, obj: slab };
      mapBox.w = sd.mapW; mapBox.d = sd.mapD; placeSun();
    }
    if (areas.of !== gd.areas || areas.sig !== gsig) {
      if (areas.obj) { root.remove(areas.obj); freeObj(areas.obj); }
      areas = { of: gd.areas, sig: gsig, obj: new THREE.Group() };
      gd.areas.forEach(function (a, i) { var am = makeArea(a, sd.mapW, sd.mapD); if (am) { am.renderOrder = -999 + i / (gd.areas.length + 1); areas.obj.add(am); } });
      root.add(areas.obj);
    }
    Object.keys(texCache).forEach(function (k) { texCache[k].used = false; });
    syncList('b', sd.blds, bSig, makeBuilding, placeB);
    syncList('r', sd.roads.filter(function (r) { return !r.isCurve && (!r.ln || r.isRound); }), rSig, makeRoad);
    if (roadsG.of !== sd.art) {
      if (roadsG.obj) { root.remove(roadsG.obj); freeObj(roadsG.obj); }
      roadsG = { of: sd.art, obj: makeRoads(sd.art || []) }; root.add(roadsG.obj); shade();
      syncList('m', (sd.art || []).filter(function (a) { return a.k === 'med'; }).map(function (a, i) { return { id: 'm' + i, rid: a.id, pts: a.pts, w: a.w, deck: a.deck, z: a.z, walk: a.walk }; }), mSig, makeMedian);
    }
    var raised = sd.roads.filter(function (r) { return r.isRound || r.isMedian || (r.ln && r.ln.med > 0); });
    sd.greens.forEach(function (g) { g.base = raisedAt(g.x, g.y, raised); });
    syncList('g', sd.greens, gSig, makeGreen, placeG);
    syncList('k', sd.bridges, kSig, makeBridge);
    var top = 60; sd.blds.forEach(function (b) { top = Math.max(top, b.h + 60); }); mapBox.top = top;
  }

  // Same camera as the CSS scene: view = T(0,0,-2200) · F · CSS(camTf) · T(gLeft,gTop,0) · P
  var mCss = new THREE.Matrix4(), mTmp = new THREE.Matrix4(), mView = new THREE.Matrix4(), mG = new THREE.Matrix4(), mF = new THREE.Matrix4().makeScale(1, -1, 1);
  var mP = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  var vw = 0, vh = 0;
  var lastView = null;
  function setView(v) {
    lastView = v;
    var w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    if (w !== vw || h !== vh) { vw = w; vh = h; renderer.setSize(w, h, false); }
    mCss.makeTranslation(v.panX, v.panY, v.panZ || 0)
      .multiply(mTmp.makeScale(v.zoom, v.zoom, v.zoom))
      .multiply(mTmp.makeRotationX(v.tilt * Math.PI / 180))
      .multiply(mTmp.makeRotationZ(v.rot * Math.PI / 180));
    mG.makeTranslation(v.gLeft, v.gTop, 0).multiply(mP);
    mView.makeTranslation(0, 0, -PERSP).multiply(mF).multiply(mCss).multiply(mG);
    camera.matrix.copy(mView).invert();
    camera.updateMatrixWorld(true);
    // near and far planes around the map
    var c = new THREE.Vector3(mapBox.w / 2, mapBox.top / 2, mapBox.d / 2).applyMatrix4(mView);
    var rad = Math.hypot(mapBox.w, mapBox.d, mapBox.top) / 2 * v.zoom + 40;
    camera.near = Math.max(2, -c.z - rad); camera.far = Math.max(camera.near + 10, -c.z + rad);
    camera.aspect = w / h;
    camera.fov = 2 * Math.atan(h / 2 / PERSP) * 180 / Math.PI;
    camera.updateProjectionMatrix();
  }
  function render() { if (!api.dead) renderer.render(scene, camera); }
  // ---- moving cars on the road network ----
  // They cast no real shadow: all shadows of the map would have to be worked out again for every step of a car, which made laptops slow.
  // Each has a soft dark patch under it instead.
  var carG = { n: 0, body: null, top: null, dark: null };
  var carBodyG = new THREE.BoxGeometry(1.8 * K, 0.8 * K, 4.4 * K), carTopG = new THREE.BoxGeometry(1.6 * K, 0.62 * K, 2.3 * K);
  var carBodyM = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.6, envMapIntensity: 1 });
  var carTopM = new THREE.MeshStandardMaterial({ color: 0x1b2229, roughness: 0.15, metalness: 0.5 });
  var carDarkM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.55, map: tex(cv(64, 64, function (g, w, h) {
    var gr = g.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(10,14,20,1)'); gr.addColorStop(0.55, 'rgba(10,14,20,0.8)'); gr.addColorStop(1, 'rgba(10,14,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  })) }), carDarkG = new THREE.PlaneGeometry(3 * K, 5.8 * K).rotateX(-Math.PI / 2);
  carDarkM.polygonOffset = true; carDarkM.polygonOffsetFactor = carDarkM.polygonOffsetUnits = -3;
  [carBodyM, carTopM].forEach(function (m) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -4; });
  var cMtx = new THREE.Matrix4(), cQ = new THREE.Quaternion(), cTip = new THREE.Quaternion(), cSide = new THREE.Vector3(1, 0, 0), cUp = new THREE.Vector3(0, 1, 0), cPos = new THREE.Vector3(), cOne = new THREE.Vector3(1, 1, 1), cCol = new THREE.Color();
  function setCars(list) {
    if (list.length > carG.n || !carG.body) {
      if (carG.body) [carG.body, carG.top, carG.dark].forEach(function (m) { root.remove(m); m.dispose(); });
      carG.n = Math.max(8, list.length);
      carG.body = new THREE.InstancedMesh(carBodyG, carBodyM, carG.n); carG.top = new THREE.InstancedMesh(carTopG, carTopM, carG.n); carG.dark = new THREE.InstancedMesh(carDarkG, carDarkM, carG.n);
      carG.body.frustumCulled = carG.top.frustumCulled = carG.dark.frustumCulled = false;
      root.add(carG.dark); root.add(carG.body); root.add(carG.top);
    }
    list.forEach(function (c, i) {
      var y0 = 0.7 + lift(c.up) + (c.z || 0) * K;
      cQ.setFromAxisAngle(cUp, Math.PI / 2 - c.a); if (c.tip) cQ.multiply(cTip.setFromAxisAngle(cSide, -c.tip)); // nose up on the way up
      cMtx.compose(cPos.set(c.x, 0.55 * K + y0, c.y), cQ, cOne); carG.body.setMatrixAt(i, cMtx);
      cMtx.compose(cPos.set(c.x, y0 - 0.4, c.y), cQ, cOne); carG.dark.setMatrixAt(i, cMtx);
      var bx = -Math.cos(c.a) * 0.2 * K, bz = -Math.sin(c.a) * 0.2 * K;
      cMtx.compose(cPos.set(c.x + bx, 1.25 * K + y0, c.y + bz), cQ, cOne); carG.top.setMatrixAt(i, cMtx);
      carG.body.setColorAt(i, cCol.set(c.color || '#2F5D9C').convertSRGBToLinear());
    });
    carG.body.count = carG.top.count = carG.dark.count = list.length;
    carG.body.instanceMatrix.needsUpdate = carG.top.instanceMatrix.needsUpdate = carG.dark.instanceMatrix.needsUpdate = true;
    if (carG.body.instanceColor) carG.body.instanceColor.needsUpdate = true;
  }
  // While buildings or plants are dragged only they are moved (see app/slide.js): straight to their new place, bridges made anew
  // Their shadows go along at every step where that is quick, and a few times a second where it is not.
  var shadeAt = 0;
  function shadeSoon() { var n = performance.now(); if (!ratioAt || n - shadeAt > 200) { shadeAt = n; shade(); } }
  api.slide = function (kind, id, x, y) { var c = cache[kind][id]; if (c) { c.obj.position.x = x; c.obj.position.z = y; shadeSoon(); } };
  api.bridge = function (id, k) { var c = cache.k[id]; if (c) { root.remove(c.obj); freeObj(c.obj); delete cache.k[id]; } if (k) { var o = makeBridge(k); root.add(o); cache.k[id] = { sig: kSig(k), obj: o }; } shadeSoon(); };
  api.setCars = setCars;
  api.sync = sync; api.setLight = setLight; api.setView = setView; api.render = render;
  // ms = how long the last screen picture took to come. Where they come slower than about 22 a second for a while, the picture gets coarser,
  // a step at a time. A step that doesn't help is taken back: then something else is slow.
  var pc = { n: 0, sum: 0, from: performance.now() + 3000, was: 0, off: false };
  function setRatio(k) { ratioAt = k; renderer.setPixelRatio(RATIOS[k]); vw = 0; setView(lastView); render(); pc.from = performance.now() + 800; }
  api.pace = function (ms) {
    if (pc.off || !lastView || performance.now() < pc.from || !(ms > 0) || ms > 1500) return;
    pc.n++; pc.sum += ms; if (pc.n < 24 && pc.sum < 2500) return;
    var mean = api.mean = pc.sum / pc.n; pc.n = pc.sum = 0;
    if (pc.was) { var help = mean < pc.was * 0.85; pc.was = 0; if (!help) { pc.off = true; setRatio(ratioAt - 1); return; } }
    if (mean > 45 && ratioAt < RATIOS.length - 1) { pc.was = mean; setRatio(ratioAt + 1); }
  };
  api.ratio = function () { return RATIOS[ratioAt]; };
  api.fineness = function (k) { pc.off = true; if (k < RATIOS.length) setRatio(k); return RATIOS.length; }; // for the tests
  api.finest = function () { pc.off = true; if (ratioAt) setRatio(0); render(); }; // for the pictures in the guides
  api.frame = function () {
    if (api.dead || api.frameReq) return;
    api.frameReq = requestAnimationFrame(function () { api.frameReq = 0; render(); });
  };
  api.dispose = function () {
    api.dead = true; cancelAnimationFrame(api.frameReq);
    ['b', 'r', 'm', 'g', 'k'].forEach(function (k) { Object.keys(cache[k]).forEach(function (id) { freeObj(cache[k][id].obj); }); });
    if (ground.obj) freeObj(ground.obj);
    if (areas.obj) freeObj(areas.obj);
    if (roadsG.obj) freeObj(roadsG.obj);
    Object.keys(texCache).forEach(function (k) { texCache[k].tex.dispose(); texCache[k].mat.dispose(); });
    Object.keys(T).forEach(function (k) { T[k].dispose(); });
    allMats.forEach(function (m) { m.dispose(); });
    if (envTex) envTex.dispose();
    pmrem.dispose(); renderer.dispose();
    try { var ext = renderer.getContext().getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) {}
  };
  setLight('day');
  return api;
}

