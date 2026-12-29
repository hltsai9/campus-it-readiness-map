// Works out the camera pictures with the processor, for a computer whose graphics card can't or shouldn't do it.
// It is the same small light simulation as in footage.js, run by a few workers in the background, so both ways give the same rooms.
function ftTracer() {
  var floor = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, sin = Math.sin, cos = Math.cos, mul = Math.imul, exp = Math.exp, pow = Math.pow, any0 = Math.random;
  // the view being drawn
  var N = 0, bx = [], R0, R1, R2, R3, camX, camY, camZ, D0, D1, D2, D3, F, doors = [], tapes = [], M = null, fragX = 0, fragY = 0, pass = 0, seed = 1;
  function rnd() { seed = (seed + 0x6D2B79F5) | 0; var t = mul(seed ^ (seed >>> 15), 1 | seed); t = (t + mul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function fr(x) { return x - floor(x); }
  function h1(n) { return fr(sin(n * 12.9898) * 43758.5453); }
  function h2(x, y) { var a = fr(x * 0.1031), b = fr(y * 0.1031), c = a, d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); }
  function vn(x, y) { var i = floor(x), j = floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); a += (b - a) * f; c += (d - c) * f; return a + (c - a) * g; }
  function ss(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // a person: rounded parts blended together, measured from outside
  function seg(x, y, z, ax, ay, az, cx, cy, cz, r0, r1) { var bX = cx - ax, bY = cy - ay, bZ = cz - az, px = x - ax, py = y - ay, pz = z - az, h = (px * bX + py * bY + pz * bZ) / (bX * bX + bY * bY + bZ * bZ); h = h < 0 ? 0 : h > 1 ? 1 : h; px -= bX * h; py -= bY * h; pz -= bZ * h; return sqrt(px * px + py * py + pz * pz) - (r0 + (r1 - r0) * h); }
  function sm(a, b, k) { var h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }
  function len(x, y, z) { return sqrt(x * x + y * y + z * z); }
  var part = 1;
  function man(x, y, z) {
    var legs = min(seg(x, y, z, -0.09, 0, 0.9, -0.11, 0.05, 0.48, 0.088, 0.062), seg(x, y, z, -0.11, 0.05, 0.48, -0.12, -0.06, 0.08, 0.062, 0.045), seg(x, y, z, 0.09, 0, 0.9, 0.1, 0.1, 0.5, 0.088, 0.062), seg(x, y, z, 0.1, 0.1, 0.5, 0.11, 0.1, 0.08, 0.062, 0.045));
    var shoe = min(seg(x, y, z, -0.12, -0.08, 0.05, -0.14, 0.1, 0.035, 0.05, 0.04), seg(x, y, z, 0.11, 0.08, 0.05, 0.13, 0.26, 0.035, 0.05, 0.04));
    var body = seg(x, y * 1.45, z, 0, 0, 0.97, 0, 0.02, 1.32, 0.145, 0.165) / 1.2;
    body = sm(body, seg(x, y, z, -0.15, 0, 1.4, 0.15, 0, 1.4, 0.062, 0.062), 0.12); body = sm(body, seg(x, y, z, 0, 0, 1.4, 0, 0.015, 1.5, 0.058, 0.05), 0.06);
    var arm = min(seg(x, y, z, -0.19, 0, 1.4, -0.255, -0.05, 1.13, 0.058, 0.046), seg(x, y, z, -0.255, -0.05, 1.13, -0.25, 0.05, 0.89, 0.045, 0.032), seg(x, y, z, 0.19, 0, 1.4, 0.28, 0.05, 1.14, 0.056, 0.046), seg(x, y, z, 0.28, 0.05, 1.14, 0.17, 0.3, 1.27, 0.046, 0.032));
    body = sm(body, arm, 0.05);
    var hand = min(len(x + 0.248, (y - 0.07) * 0.8, (z - 0.83) * 1.2), len(x - 0.16, (y - 0.345) * 0.8, (z - 1.3) * 1.2)) - 0.042;
    var head = len(x * 1.18, y - 0.035, (z - 1.62) * 0.86) - 0.094; head = sm(head, seg(x, y, z, 0, 0, 1.44, 0, 0.02, 1.56, 0.05, 0.047), 0.03);
    var hair = len(x * 1.16, (y - 0.022) * 0.97, (z - 1.64) * 0.9) - 0.099; hair = max(hair, y - 0.05 - (z - 1.66) * 1.1); hair = max(hair, 1.55 - z - y * 0.5) + 0.0012 * sin(x * 160) * sin(z * 120);
    var d = legs; part = 1; if (shoe < d) { d = shoe; part = 2; } if (body < d) { d = body; part = 3; } if (hand < d) { d = hand; part = 4; } if (head < d) { d = head; part = 4; } if (hair < d) { d = hair; part = 5; } return d;
  }
  // what a ray meets first
  var hT, hX, hY, hZ, hnx, hny, hnz, hB = null, hK, hS, hc, hs, hHx, hHy, hHz;
  function hitAll(ox, oy, oz, dx, dy, dz, tm, any) {
    var got = false, bt = tm, i, b, c, s, px, py, pz, rx, ry, ix, iy, iz = 1 / (dz + 1e-7), a, q, t0, t1, t2, u0, u1, u2, n, f, ax = 0;
    for (i = 0; i < N; i++) {
      b = bx[i]; pz = oz - b.z; a = -pz * iz; q = abs(iz) * b.hz; t2 = a - q; u2 = a + q; if (u2 < 0.001 || t2 > bt) continue;
      c = b.c; s = b.s; px = ox - b.x; py = oy - b.y; a = px * c + py * s; py = -px * s + py * c; px = a; rx = dx * c + dy * s; ry = -dx * s + dy * c;
      ix = 1 / (rx + 1e-7); a = -px * ix; q = abs(ix) * b.hx; t0 = a - q; u0 = a + q; iy = 1 / (ry + 1e-7); a = -py * iy; q = abs(iy) * b.hy; t1 = a - q; u1 = a + q;
      n = t0 > t1 ? t0 : t1; if (t2 > n) n = t2; f = u0 < u1 ? u0 : u1; if (u2 < f) f = u2; if (n > f || n < 0.001 || n > bt) continue;
      if (any) return true; got = true; bt = n; hB = b; hX = px + rx * n; hY = py + ry * n; hZ = pz + dz * n; hnx = hny = hnz = 0; if (n === t0) hnx = rx > 0 ? -1 : 1; else if (n === t1) hny = ry > 0 ? -1 : 1; else hnz = dz > 0 ? -1 : 1;
    }
    if (got) { hT = bt; hK = hB.k; hS = hB.id; hc = hB.c; hs = hB.s; hHx = hB.hx; hHy = hB.hy; hHz = hB.hz; } else hT = tm;
    if (M) {
      c = M.c; s = M.s; px = ox - M.x; py = oy - M.y; a = px * c + py * s; py = -px * s + py * c; px = a; rx = dx * c + dy * s; ry = -dx * s + dy * c; ix = 1 / (rx + 1e-7); iy = 1 / (ry + 1e-7);
      t0 = -px * ix; q = abs(ix) * 0.36; u0 = t0 + q; t0 -= q; t1 = (0.06 - py) * iy; q = abs(iy) * 0.42; u1 = t1 + q; t1 -= q; t2 = (0.9 - oz) * iz; q = abs(iz) * 0.92; u2 = t2 + q; t2 -= q;
      var t = max(t0, t1, t2, 0.002); f = min(u0, u1, u2, hT);
      if (t < f) {
        for (i = 0; i < 48; i++) { a = man(px + rx * t, py + ry * t, oz + dz * t); if (a < 0.0015) break; t += a * 0.9; if (t > f) break; }
        if (t < f) { if (any) return true; got = true; var qx = px + rx * t, qy = py + ry * t, qz = oz + dz * t, m = man(qx, qy, qz); hnx = man(qx + 0.002, qy, qz) - m; hny = man(qx, qy + 0.002, qz) - m; hnz = man(qx, qy, qz + 0.002) - m; a = 1 / (len(hnx, hny, hnz) || 1); hnx *= a; hny *= a; hnz *= a; man(qx, qy, qz); hT = t; hX = qx; hY = qy; hZ = qz; hK = 90 + part; hS = M.look; hc = c; hs = s; hHx = hHy = hHz = 1; }
      }
    }
    return got;
  }
  // what a surface looks like: how light it is, its own light, how much it mirrors, how rough. Only people have colors.
  var A = 0, aR = 0, aG = 0, aB = 0, E = 0, spec = 0, rough = 0, deep = false;
  function gear(ux, uy, w, id, vx, vy, vz, s) { // the devices behind a glass door
    var ty = h1(id * 3.1 + s), side = 0.05, k = 1 / max(vy, 0.02), sx = vx * k, sz = vz * k, px = ux + sx * 0.13, py = uy + sz * 0.13; A = 0.035; E = 0;
    if (px < side || px > w - side) { var dd = px < side ? (side - ux) / min(sx, -1e-3) : (w - side - ux) / max(sx, 1e-3), z = uy + sz * max(dd, 0); A = 0.085 * (0.55 + (fr(z * 22) >= 0.4 ? 0.45 : 0)); return; }
    var U = 0.0445 * (h1(id * 1.7 + s) < 0.5 ? 2 : 1), r = floor(py / U), f = fr(py / U), a = h2(r, id * 7 + s), blk = h2(floor(r / 5), id * 5 + s), den = ty < 0.16 ? 0.12 : ty < 0.4 ? 0.55 : 0.93;
    if (blk < den && a < 0.96) {
      var g = h2(floor(r / 4), id + s * 2); g = 0.028 + 0.102 * g * g; if (h2(floor(r / 6), id * 2 + s) > 0.82) g = 0.3; A = g * (0.25 + 0.75 * ss(0, 0.08, f) * ss(1, 0.9, f)); var cx = (px - side) / (w - 2 * side);
      if (cx > 0.06 && cx < 0.94) { if (fr(cx * 14) < 0.16) A *= 0.7; if (f > 0.3 && f < 0.72 && a > 0.5 && fr(cx * 90) < 0.5) A *= 0.55; }
      if (ty > 0.72 && cx > 0.08 && cx < 0.92) { var wv = vn(cx * 60, py * 5 + id), q = h1(id + s), cb = q < 0.4 ? 0.155 : q < 0.7 ? 0.396 : 0.248; A += (cb * (0.4 + 0.8 * wv) - A) * ss(0.62, 0.75, vn(cx * 26 + id, py * 2.2)); }
      if (abs(f - 0.5) < 0.13 && (cx > 0.82 || cx < 0.14) && h2(r * 3 + floor(cx * 40), id) > 0.88) E = 3.2;
    } else { px = ux + sx * 0.7; py = uy + sz * 0.7; A = 0.05; if (px > 0.1 && px < w - 0.1) A = 0.13 * (0.4 + (fr(py * 5.6) >= 0.12 ? 0.6 : 0)); if (abs(fr((uy + sz * 0.13) / 0.36) - 0.5) < 0.02) A = 0.3; }
  }
  function skin(vx, vy, vz) { // v: the way the eye looks, seen from the thing
    A = 0.86; E = 0; spec = 0.04; rough = 0.45; deep = false; var z = hZ + hHz, k = hK, x, w, cx, g, f;
    if (k < 1.5) {
      var n = floor(hS / 64), s = hS - n * 64, id; w = 2 * hHx / n; x = hX + hHx; id = floor(x / w); cx = x - id * w; g = min(cx, w - cx);
      if (hny < -0.5) {
        if (cx > 0.055 && cx < w - 0.055 && z > 0.13 && z < 2.03) { gear(cx - 0.055, z, w - 0.11, id + s * 31, vx, vy, vz, s); spec = 0.05; rough = 0.015; deep = true; A = min(A * 3.6, 0.7); if (min(cx - 0.055, w - 0.055 - cx, z - 0.13, 2.03 - z) < 0.012) { A = 0.02; E = 0; } }
        else { if (g < 0.0035) A = 0.1; if (z < 0.1 && z > 0.03 && abs(cx - w * 0.5) < 0.16 && len(fr(cx * 26) - 0.5, fr(z * 26) - 0.5, 0) < 0.32) A *= 0.35; }
        if (cx > 0.022 && cx < 0.04 && z > 0.92 && z < 1.12) { A = 0.03; deep = false; }
      } else if (hny > 0.5) {
        if (g < 0.0035) A = 0.1; else if (g > 0.05 && z > 0.1 && z < 2.02) {
          if (h1(id * 5.3 + s * 3.7) < 0.45) A *= 0.42 + 0.58 * ss(0, 0.55, fr(z * 24));
          else { if (z > 1.45) A *= 0.4 + 0.6 * ss(0, 0.55, fr(z * 24)); else if (z > 0.62) { f = fr((z - 0.62) / 0.415); A = 0.088 * (0.35 + 0.65 * ss(0.02, 0.09, f) * ss(0.99, 0.95, f)) * (0.75 + 0.25 * ss(0.05, 0.12, g)); } else gear(cx - 0.05, z, w - 0.1, id + 77, vx, -vy, vz, s + 3); if (min(g - 0.05, abs(z - 0.62), abs(z - 1.45)) < 0.012) A = 0.12; }
        }
      } else if (hnz > 0.5) { if (g < 0.003) A *= 0.45; A *= 0.95 + 0.05 * h1(id); if (abs(cx - w * 0.5) < 0.13 && abs(hY - hHy * 0.5) < 0.05) A = 0.05; if (abs(hY + hHy * 0.55) < 0.002) A *= 0.6; }
      else { if (abs(abs(hY) - hHy) < 0.025) A *= 0.82; if (abs(hY) < 0.003) A *= 0.5; }
      if (z < 0.035) A = 0.06;
    } else if (k < 2.5) {
      w = 2 * hHx / max(1, floor(2 * hHx / 0.8 + 0.5)); x = hX + hHx; cx = x - floor(x / w) * w; A = 0.667;
      if (abs(hny) > 0.5) { if (min(cx, w - cx) < 0.004) A = 0.08; if (z > 0.25 && z < 0.95 && cx > 0.1 && cx < w - 0.1) A *= 0.35 + 0.65 * ss(0, 0.5, fr(z * 17)); if (z > 2 * hHz - 0.5 && z < 2 * hHz - 0.27 && cx > 0.16 && cx < w * 0.62) { A = 0.015; rough = 0.02; deep = true; if (cx > 0.2 && cx < 0.32 && fr(z * 26) < 0.5) E = 0.36; } if (len(cx - w * 0.8, z - 2 * hHz + 0.38, 0) < 0.014) E = 1.3; }
      if (z < 0.06) A = 0.05;
    } else if (k < 3.5) {
      A = 0.62; w = 0.5; x = hX + hHx; cx = x - floor(x / w) * w; f = fr((z - 0.06) / 0.41);
      if (abs(hny) > 0.5 && z > 0.06) { if (cx > 0.035 && cx < w - 0.035 && f > 0.1 && f < 0.86) { A = 0.045; if (abs(cx - w * 0.3) < 0.03 && f > 0.55 && f < 0.7) A = 0.11; if (abs(cx - w * 0.7) < 0.03 && f > 0.55 && f < 0.7) A = 0.02; if (f > 0.3 && f < 0.42 && cx > 0.12 && cx < 0.36) A = 0.4; } else A *= 0.8; }
    } else if (k < 4.5) { A = 0.508; if (fr(hX * 3.3) < 0.12) A *= 0.5; } else if (k < 5.5) A = 0.591; else if (k < 6.5) A = z < 0.1 ? 0.25 : 0.7; else if (k < 7.5) A = 0.428;
    else if (k < 8.5) { A = 0.451; if (hX > hHx * 0.1 && hX < hHx * 0.62 && z > 1.15 && z < 1.85) { A = 0.02; rough = 0.02; deep = true; } }
    else {
      var p = k - 90, fold = 0.7 + 0.6 * vn(hX * 14 + hY * 9, hZ * 7 + hY * 9); rough = 0.8; spec = 0;
      if (p < 1.5) { aR = 0.022 * fold; aG = 0.026 * fold; aB = 0.036 * fold; } else if (p < 2.5) aR = aG = aB = 0.02; else if (p < 3.5) { if (hS < 1.5) { aR = 0.05; aG = 0.075; aB = 0.12; } else if (hS < 2.5) { aR = 0.15; aG = 0.16; aB = 0.17; } else if (hS < 3.5) { aR = 0.36; aG = 0.37; aB = 0.37; } else { aR = 0.05; aG = 0.07; aB = 0.06; } aR *= fold; aG *= fold; aB *= fold; }
      else if (p < 4.5) { aR = 0.38; aG = 0.235; aB = 0.165; } else { aR = 0.018; aG = 0.014; aB = 0.011; } return;
    }
    aR = aG = aB = A;
  }
  function shell(x, y, z, nx, ny, nz, first) { // floor, ceiling and the four walls
    E = 0; spec = 0.04; rough = 0.6; deep = false; var e, i, f, g, s;
    if (nz > 0.5) {
      f = fr(x / 0.6); g = fr(y / 0.6); e = min(f, 1 - f, g, 1 - g) * 0.6; A = 0.47 * (0.94 + 0.06 * h2(floor(x / 0.6), floor(y / 0.6))) * (0.95 + 0.05 * vn(x * 2.3, y * 2.3)) * (0.35 + 0.65 * ss(0.002, 0.005, e)); rough = 0.17 + 0.06 * vn(x * 3, y * 3); spec = 0.05;
      for (i = 0; i < tapes.length; i++) { s = tapes[i]; var ax = x - s.x, ay = y - s.y, u = ax * s.dx + ay * s.dy, v = ay * s.dx - ax * s.dy; if (u > -0.03 && u < s.len + 0.03 && abs(v) < 0.03) { A = fr((u + v) * 4.2) < 0.5 ? 0.426 : 0.03; A += (0.35 - A) * 0.25 * vn(x * 30, y * 30); rough = 0.4; break; } }
    } else if (nz < -0.5) {
      f = fr((x - R0) / 1.2); g = fr((y - R1) / 0.6); e = min(min(f, 1 - f) * 1.2, min(g, 1 - g) * 0.6); A = 0.786 * (0.86 + 0.14 * ss(0.004, 0.012, e)); spec = 0;
      if (!first) { f = x - R0; f = f - floor(f / 2.4) * 2.4 - 1.2; g = y - R1; g = g - floor(g / 1.8) * 1.8 - 0.9; if (abs(f) < 0.6 && abs(g) < 0.11) E = 6; }
    } else {
      var w = abs(nx) > 0.5 ? (nx > 0 ? 0 : 1) : (ny > 0 ? 2 : 3); s = w < 1.5 ? y : x; A = 0.76 * (0.985 + 0.015 * vn(s * 1.7, z * 1.7)); if (abs(fr(s / 1.2) - 0.5) > 0.4975) A *= 0.72; if (z < 0.1) A = 0.1;
      for (i = 0; i < doors.length; i++) {
        var D = doors[i]; if (D[2] <= 0 || abs(D[0] - w) > 0.1) continue; var q = s - D[1], hw = D[2] * 0.5;
        if (abs(q) < hw + 0.07 && z < 2.17) { A = 0.24; if (abs(q) < hw && z < 2.1) { A = 0.35; if (hw - abs(q) < 0.012 || z > 2.088) A = 0.05; var o = q / hw; if (D[3] > 0.5) A = 0.025; else { if (o > 0.1 && o < 0.62 && z > 1.15 && z < 1.85) { A = 0.02; rough = 0.02; deep = true; } if (o > 0.74 && o < 0.84 && z > 0.95 && z < 1.15) A = 0.09; if (z < 0.28) A = 0.316; } } }
        if (abs(q - hw - 0.24) < 0.045 && abs(z - 1.15) < 0.07) { A = 0.03; if (abs(q - hw - 0.24) < 0.025 && abs(z - 1.19) < 0.008) E = 1.4; }
      }
    }
    aR = aG = aB = A;
  }
  var oR, oG, oB;
  function trace(ox, oy, oz, dx, dy, dz) {
    var tR = 1, tG = 1, tB = 1, mir = false, b, nx, ny, nz, px, py, pz, q; oR = oG = oB = 0;
    for (b = 0; b < 4; b++) {
      var tx = dx > 0 ? (R2 - ox) / dx : dx < 0 ? (R0 - ox) / dx : 1e9, ty = dy > 0 ? (R3 - oy) / dy : dy < 0 ? (R1 - oy) / dy : 1e9, tz = dz > 0 ? (3.2 - oz) / dz : dz < 0 ? -oz / dz : 1e9, te = min(tx, ty, tz);
      if (hitAll(ox, oy, oz, dx, dy, dz, te, false)) { skin(dx * hc + dy * hs, -dx * hs + dy * hc, dz); nx = hnx * hc - hny * hs; ny = hnx * hs + hny * hc; nz = hnz; px = ox + dx * hT; py = oy + dy * hT; pz = oz + dz * hT; }
      else { nx = ny = nz = 0; if (tx === te) nx = dx > 0 ? -1 : 1; else if (ty === te) ny = dy > 0 ? -1 : 1; else nz = dz > 0 ? -1 : 1; px = ox + dx * te; py = oy + dy * te; pz = oz + dz * te; shell(px, py, pz, nx, ny, nz, b === 0); if (nz < -0.5) { if (b > 0 && !mir) E = 0.36; else if (b === 0) E = 0.2; else E = max(E, 0.36); } }
      if (E) { q = min(E, 9); oR += tR * q; oG += tG * q; oB += tB * q; }
      var co = -(dx * nx + dy * ny + dz * nz), fs = 0; if (spec > 0) { q = 1 - max(co, 0); fs = spec + (1 - spec) * q * q * q * q * q * (1 - rough); } px += nx * 0.0015; py += ny * 0.0015; pz += nz * 0.0015;
      if (rnd() < fs) { var r = rough * rough * 1.2, mx = dx + 2 * co * nx + r * (rnd() * 2 - 1), my = dy + 2 * co * ny + r * (rnd() * 2 - 1), mz = dz + 2 * co * nz + r * (rnd() * 2 - 1); q = 1 / len(mx, my, mz); mx *= q; my *= q; mz *= q; if (mx * nx + my * ny + mz * nz <= 0) break; ox = px; oy = py; oz = pz; dx = mx; dy = my; dz = mz; mir = true; continue; }
      mir = false; tR *= aR; tG *= aG; tB *= aB;
      // light from one of the lamps nearby, a different one for each pass
      var ci = pass * 7 + floor(h2(fragX + b * 17, fragY + b * 17) * 63) + b * 11; ci -= floor(ci / 9) * 9; var cx = ci % 3 - 1, cy = floor(ci / 3) - 1, pc = 0.8 / 9 + 0.2 / 35; if (rnd() < 0.2) { cx = floor(rnd() * 5) - 2; cy = floor(rnd() * 7) - 3; if (abs(cx) > 1.5 || abs(cy) > 1.5) pc = 0.2 / 35; }
      var lx = R0 + (floor((px - R0) / 2.4) + cx + 0.5) * 2.4 + (rnd() - 0.5) * 1.2, ly = R1 + (floor((py - R1) / 1.8) + cy + 0.5) * 1.8 + (rnd() - 0.5) * 0.22;
      if (lx > R0 && ly > R1 && lx < R2 && ly < R3) { lx -= px; ly -= py; var lz = 3.19 - pz, d2 = lx * lx + ly * ly + lz * lz, dl = sqrt(d2); lx /= dl; ly /= dl; lz /= dl; var cs = nx * lx + ny * ly + nz * lz; if (cs > 0 && lz > 0 && !hitAll(px, py, pz, lx, ly, lz, dl - 0.01, true)) { q = 8 * cs * lz / (3.14159 * max(d2, 0.06)) / pc * 0.264; oR += tR * q; oG += tG * q; oB += tB * q; } }
      if (deep || b === 3) break; if (b > 1) { q = max(tR, tG, tB); q = q < 0.1 ? 0.1 : q > 0.95 ? 0.95 : q; if (rnd() > q) break; tR /= q; tG /= q; tB /= q; }
      ox = px; oy = py; oz = pz; var an = rnd() * 6.28318, u = rnd() * 2 - 1; r = sqrt(1 - u * u) * 0.999; dx = nx + r * cos(an); dy = ny + r * sin(an); dz = nz + u * 0.999; q = 1 / len(dx, dy, dz); dx *= q; dy *= q; dz *= q;
    }
  }
  function view(S) {
    N = S.A.length; bx = S.A.map(function (o) { var id = floor(o.h[3]), an = (o.h[3] - id) * 8 - 4; return { x: o.a[0], y: o.a[1], z: o.a[2], k: o.a[3], hx: o.h[0], hy: o.h[1], hz: o.h[2], id: id, c: cos(an), s: sin(an) }; });
    R0 = S.room[0]; R1 = S.room[1]; R2 = S.room[2]; R3 = S.room[3]; camX = S.cam[0]; camY = S.cam[1]; camZ = S.cam[2]; D0 = S.dir[0]; D1 = S.dir[1]; D2 = S.dir[2]; D3 = S.dir[3]; F = S.F; doors = S.D;
    tapes = S.T.filter(function (t) { return t[0] !== t[2] || t[1] !== t[3]; }).map(function (t) { var a = t[2] - t[0], b = t[3] - t[1], L = Math.hypot(a, b); return { x: t[0], y: t[1], dx: a / L, dy: b / L, len: L }; });
    M = S.man[3] > 0 ? { x: S.man[0], y: S.man[1], c: cos(S.man[2]), s: sin(S.man[2]), look: S.man[3] } : null;
  }
  return {
    // adds passes n0 to n1 for the rows y0 to y1 of a picture w by h, and gives the sums of the light in each point
    band: function (views, w, h, y0, y1, n0, n1) {
      var out = new Float32Array(w * (y1 - y0) * 3);
      views.forEach(function (S) {
        var ax = Math.round(S.at[0] * w), aw = Math.round(S.at[2] * w), ah = Math.round(S.at[3] * h), ay = h - Math.round(S.at[1] * h) - ah, x, y, n, i; view(S);
        for (y = max(y0, ay); y < min(y1, ay + ah); y++) for (x = ax; x < min(w, ax + aw); x++) {
          i = ((y - y0) * w + x) * 3; fragX = x + 0.5; fragY = h - y - 0.5; seed = mul(x + 1, 374761393) ^ mul(y + 1, 668265263) ^ mul(n0 + 1, 2246822519);
          for (n = n0; n < n1; n++) {
            pass = n; var u = (x - ax + rnd() - aw * 0.5) / aw, v = (ay + ah - y - rnd() - ah * 0.5) / aw, r = 1 + 0.32 * (u * u + v * v); u *= r; v *= r;
            var dx = D0 * D3 * F - D1 * u - D0 * D2 * v, dy = D1 * D3 * F + D0 * u - D1 * D2 * v, dz = D2 * F + D3 * v, q = 1 / len(dx, dy, dz); trace(camX, camY, camZ, dx * q, dy * q, dz * q); out[i] += min(oR, 2.6); out[i + 1] += min(oG, 2.6); out[i + 2] += min(oB, 2.6);
          }
        }
      }); return out;
    },
    // the camera's own part: evens out the grain, then exposure and contrast, as in footage.js
    look: function (acc, w, h, n, open) {
      var px = new Uint8ClampedArray(w * h * 4), few = min(1, max(0, 1 - n / 72)), k = 1 + 2.6 * few * few, L = new Float32Array(w * h), i, x, y, dx, dy, m = 1 / n, g = [], ex = new Float32Array(577), sp = 0.13 + (0.09 - 0.13) * few;
      for (i = 0; i < 577; i++) ex[i] = exp(-i / 64); for (i = 0; i < w * h; i++) L[i] = (acc[i * 3] * 0.25 + acc[i * 3 + 1] * 0.65 + acc[i * 3 + 2] * 0.1) * m;
      for (dy = -3; dy <= 3; dy++) for (dx = -3; dx <= 3; dx++) g.push([dx, dy, exp(-(dx * dx + dy * dy) * sp)]);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        var l3 = 0, X, Y, j, o, d, q, s0 = 0, s1 = 0, s2 = 0, ws = 0; for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) { X = x + dx; Y = y + dy; X = X < 0 ? 0 : X >= w ? w - 1 : X; Y = Y < 0 ? 0 : Y >= h ? h - 1 : Y; l3 += L[Y * w + X]; }
        i = y * w + x; var l = L[i] + (l3 / 9 - L[i]) * few, t = 1 / ((0.04 + 0.12 * l) * k);
        for (j = 0; j < 49; j++) { o = g[j]; X = x + o[0]; Y = y + o[1]; X = X < 0 ? 0 : X >= w ? w - 1 : X; Y = Y < 0 ? 0 : Y >= h ? h - 1 : Y; X = Y * w + X; d = (L[X] - l) * t; d *= d; if (d > 9) continue; q = o[2] * ex[(d * 64) | 0]; X *= 3; s0 += acc[X] * q; s1 += acc[X + 1] * q; s2 += acc[X + 2] * q; ws += q; }
        if (!ws) { s0 = acc[i * 3]; s1 = acc[i * 3 + 1]; s2 = acc[i * 3 + 2]; ws = 1; }
        var ux = x / w - 0.5, uy = y / h - 0.5, f = m / ws * (1 - 0.22 * (ux * ux + uy * uy)) * open; s0 *= f; s1 *= f; s2 *= f;
        s0 = min(1, s0 * (2.51 * s0 + 0.03) / (s0 * (2.43 * s0 + 0.59) + 0.14)); s1 = min(1, s1 * (2.51 * s1 + 0.03) / (s1 * (2.43 * s1 + 0.59) + 0.14)); s2 = min(1, s2 * (2.51 * s2 + 0.03) / (s2 * (2.43 * s2 + 0.59) + 0.14));
        l = s0 * 0.25 + s1 * 0.65 + s2 * 0.1; for (j = 0; j < 3; j++) { q = pow(max(0, l + ((j ? j > 1 ? s2 : s1 : s0) - l) * 1.08), 1 / 2.2); q += (q * q * (3 - 2 * q) - q) * 0.55; px[i * 4 + j] = (0.008 + q * 0.985 + (any0() - 0.5) * 0.012) * 255; } px[i * 4 + 3] = 255;
      } return px;
    }
  };
}
// what a worker does with a request
function ftServe(T, q) { return q.look ? { id: q.id, px: T.look(q.acc, q.w, q.h, q.n, q.open) } : { id: q.id, band: T.band(q.views, q.w, q.h, q.y0, q.y1, q.n0, q.n1) }; }
function ftWorker() { var T = ftTracer(); self.onmessage = function (e) { if (e.data === 'hello') return self.postMessage('hello'); var r = ftServe(T, e.data); self.postMessage(r, [(r.px || r.band).buffer]); }; }
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) ftWorker();
