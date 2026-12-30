// The camera pictures: a small light simulation of the room each camera hangs in, taken from the map and worked out by the graphics card.
// Nothing is loaded for it. Each picture is worked out once, kept, and shown again when its camera comes back.
var FT_VERSION = '2026-12-30.1425';
var FT_EYE = 2.5, FT_CEIL = 3.2, FT_MAX = 56;
var FT_HEAD = 'precision highp float;\n#define NB ' + FT_MAX + '\n';
var FT_TRACE = FT_HEAD + [
'uniform vec2 uRes, uOff, uFull; uniform float uSeed, uIdx, uF, uNB; uniform vec3 uCam; uniform vec4 uDir; uniform vec4 uRoom; uniform vec4 uA[NB], uH[NB]; uniform vec4 uD[8]; uniform vec4 uT[12]; uniform vec4 uM; uniform sampler2D uOld;',
'float sd;',
'float rnd(){ sd += 1.; vec3 p = fract(vec3(gl_FragCoord.xy, sd + uSeed) * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }',
'float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }',
'float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }',
'struct Hit { float t; vec3 n; vec3 q; vec3 h; float k; float s; float fx; float fy; };',
// a person: rounded parts blended together, measured from outside
'float seg(vec3 p, vec3 a, vec3 b, float r0, float r1){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(r0, r1, h); }',
'float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }',
'float part;',
'float man(vec3 p){',
'  float legs = min(seg(p, vec3(-.09, .0, .9), vec3(-.11, .05, .48), .088, .062), seg(p, vec3(-.11, .05, .48), vec3(-.12, -.06, .08), .062, .045));',
'  legs = min(legs, min(seg(p, vec3(.09, .0, .9), vec3(.1, .1, .5), .088, .062), seg(p, vec3(.1, .1, .5), vec3(.11, .1, .08), .062, .045)));',
'  float shoe = min(seg(p, vec3(-.12, -.08, .05), vec3(-.14, .1, .035), .05, .04), seg(p, vec3(.11, .08, .05), vec3(.13, .26, .035), .05, .04));',
'  vec3 q = p; q.y *= 1.45; float body = seg(q, vec3(0, 0, .97), vec3(0, .02, 1.32), .145, .165) / 1.2;',
'  body = sm(body, seg(p, vec3(-.15, 0, 1.4), vec3(.15, 0, 1.4), .062, .062), .12); body = sm(body, seg(p, vec3(0, 0, 1.4), vec3(0, .015, 1.5), .058, .05), .06);',
'  float arm = min(seg(p, vec3(-.19, 0, 1.4), vec3(-.255, -.05, 1.13), .058, .046), seg(p, vec3(-.255, -.05, 1.13), vec3(-.25, .05, .89), .045, .032));',
'  arm = min(arm, min(seg(p, vec3(.19, 0, 1.4), vec3(.28, .05, 1.14), .056, .046), seg(p, vec3(.28, .05, 1.14), vec3(.17, .3, 1.27), .046, .032)));',
'  body = sm(body, arm, .05);',
'  float hand = min(length((p - vec3(-.248, .07, .83)) * vec3(1., .8, 1.2)) - .042, length((p - vec3(.16, .345, 1.3)) * vec3(1., .8, 1.2)) - .042);',
'  vec3 e = p - vec3(0, .035, 1.62); float head = length(e * vec3(1.18, 1., .86)) - .094; float neck = seg(p, vec3(0, .0, 1.44), vec3(0, .02, 1.56), .05, .047); head = sm(head, neck, .03);',
'  float hair = length((p - vec3(0, .022, 1.64)) * vec3(1.16, .97, .9)) - .099; hair = max(hair, p.y - .05 - (p.z - 1.66) * 1.1); hair = max(hair, 1.55 - p.z - p.y * .5) + .004 * sin(p.x * 160.) * sin(p.z * 120.) * .3;',
'  float d = legs; part = 1.; if (shoe < d) { d = shoe; part = 2.; } if (body < d) { d = body; part = 3.; } if (hand < d) { d = hand; part = 4.; } if (head < d) { d = head; part = 4.; } if (hair < d) { d = hair; part = 5.; } return d; }',
'bool hitAll(vec3 o, vec3 d, float tm, bool any, out Hit H){',
'  bool got = false; H.t = tm; vec4 ba, bh; vec3 lo, ld, bn; float bt = tm; ',
'  for (int i = 0; i < NB; i++) { if (float(i) >= uNB) break; vec4 A = uA[i], B = uH[i]; float an = fract(B.w) * 8. - 4., c = cos(an), s = sin(an); vec3 p = o - vec3(A.xy, A.z), h = vec3(B.xyz);',
'    p = vec3(p.x * c + p.y * s, -p.x * s + p.y * c, p.z); vec3 r = vec3(d.x * c + d.y * s, -d.x * s + d.y * c, d.z); vec3 iv = 1. / (r + vec3(1e-7)), a = -p * iv, b = abs(iv) * h, t0 = a - b, t1 = a + b;',
'    float n = max(max(t0.x, t0.y), t0.z), f = min(min(t1.x, t1.y), t1.z); if (n > f || n < .001 || n > bt) continue; if (any) return true; got = true; bt = n; ba = A; bh = B; lo = p; ld = r; bn = -sign(r) * step(t0.yzx, t0.xyz) * step(t0.zxy, t0.xyz); H.fx = c; H.fy = s; }',
'  if (got) { H.t = bt; H.q = lo + ld * bt; H.n = bn; H.h = bh.xyz; H.k = ba.w; H.s = floor(bh.w); }',
'  if (uM.w > 0.) { vec3 p = o - vec3(uM.xy, 0.); float c = cos(uM.z), s = sin(uM.z); p = vec3(p.x * c + p.y * s, -p.x * s + p.y * c, p.z); vec3 r = vec3(d.x * c + d.y * s, -d.x * s + d.y * c, d.z), iv = 1. / (r + vec3(1e-7)), a = (vec3(0, .06, .9) - p) * iv, b = abs(iv) * vec3(.36, .42, .92); a -= b; b = a + 2. * b;',
'    float t = max(max(max(a.x, a.y), a.z), .002), f = min(min(min(b.x, b.y), b.z), H.t); if (t < f) { for (int i = 0; i < 48; i++) { float m = man(p + r * t); if (m < .0015) break; t += m * .9; if (t > f) break; }',
'      if (t < f) { if (any) return true; got = true; vec3 q = p + r * t; vec2 e = vec2(.002, 0); float m = man(q); H.n = normalize(vec3(man(q + e.xyy), man(q + e.yxy), man(q + e.yyx)) - m); man(q); H.t = t; H.q = q; H.k = 90. + part; H.s = uM.w; H.h = vec3(1); H.fx = c; H.fy = s; } } }',
'  return got; }',
// what a surface looks like: color, own light, how much it mirrors, how rough
'vec3 alb, emi; float spec, rough; bool deep;',
'void gear(vec2 u, float w, float id, vec3 v, float s){',
'  float ty = h1(id * 3.1 + s), side = .05; vec3 st = v / max(v.y, .02); float dep = .13; vec2 p = u + st.xz * dep; alb = vec3(.035); emi = vec3(0);',
'  if (p.x < side || p.x > w - side) { float dd = (p.x < side ? (side - u.x) / min(st.x, -1e-3) : (w - side - u.x) / max(st.x, 1e-3)); float z = u.y + st.z * max(dd, 0.); alb = vec3(.085) * (.55 + .45 * step(.4, fract(z * 22.))); return; }',
'  float U = .0445 * (h1(id * 1.7 + s) < .5 ? 2. : 1.), r = floor(p.y / U), f = fract(p.y / U), a = h2(vec2(r, id * 7. + s)), blk = h2(vec2(floor(r / 5.), id * 5. + s)), den = ty < .16 ? .12 : ty < .4 ? .55 : .93;',
'  if (blk < den && a < .96) { float g = mix(.028, .13, pow(h2(vec2(floor(r / 4.), id + s * 2.)), 2.)); if (h2(vec2(floor(r / 6.), id * 2. + s)) > .82) g = .3; alb = vec3(g) * vec3(.97, 1., 1.03); float e = smoothstep(.0, .08, f) * smoothstep(1., .9, f); alb *= .25 + .75 * e;',
'    float cx = (p.x - side) / (w - 2. * side); if (cx > .06 && cx < .94) { float q = fract(cx * 14.); alb *= .7 + .3 * step(.16, q); if (f > .3 && f < .72 && a > .5) alb *= .55 + .45 * step(.5, fract(cx * 90.)); }',
'    if (ty > .72 && cx > .08 && cx < .92) { float wv = vn(vec2(cx * 60., p.y * 5. + id)); vec3 cb = h1(id + s) < .4 ? vec3(.02, .16, .5) : h1(id + s) < .7 ? vec3(.6, .36, .03) : vec3(.04, .34, .32); alb = mix(alb, cb * (.4 + .8 * wv), smoothstep(.62, .75, vn(vec2(cx * 26. + id, p.y * 2.2)))); }',
'    float l = h2(vec2(r * 3. + floor(cx * 40.), id)); if (abs(f - .5) < .13 && l > .88 && (cx > .82 || cx < .14)) { vec3 c = l > .985 ? vec3(1., .5, .1) : l > .96 ? vec3(.25, .5, 1.) : vec3(.15, 1., .35); emi = c * 3.2; } }',
'  else { p = u + st.xz * .7; alb = vec3(.05); if (p.x > .1 && p.x < w - .1) alb = vec3(.13) * (.4 + .6 * step(.12, fract(p.y * 5.6))); float z = u.y + st.z * .13; if (abs(fract(z / .36) - .5) < .02) alb = vec3(.3); } }',
'void skin(inout Hit H, vec3 v){ // v: the way the eye looks, seen from the thing',
'  alb = vec3(.86); emi = vec3(0); spec = .04; rough = .45; deep = false; vec3 q = H.q, h = H.h; float z = q.z + h.z, k = H.k;',
'  if (k < 1.5) { float n = floor(H.s / 64.), s = mod(H.s, 64.), w = 2. * h.x / n, x = q.x + h.x, id = floor(x / w), cx = x - id * w;',
'    if (H.n.y < -.5) { float g = min(cx, w - cx); if (cx > .055 && cx < w - .055 && z > .13 && z < 2.03) { gear(vec2(cx - .055, z), w - .11, id + s * 31., vec3(v.x, v.y, v.z), s); spec = .05; rough = .015; deep = true; alb = min(alb * 3.6, vec3(.7)); float ed = min(min(cx - .055, w - .055 - cx), min(z - .13, 2.03 - z)); if (ed < .012) { alb = vec3(.02); emi = vec3(0); } } else { if (g < .0035) alb = vec3(.1); if (z < .1 && z > .03 && abs(cx - w * .5) < .16) alb *= .35 + .65 * step(.32, length(fract(vec2(cx, z) * 26.) - .5)); } if (cx > .022 && cx < .04 && z > .92 && z < 1.12) { alb = vec3(.03); deep = false; } }',
'    else if (H.n.y > .5) { float g = min(cx, w - cx), ty = h1(id * 5.3 + s * 3.7); if (g < .0035) alb = vec3(.1); else if (g > .05 && z > .1 && z < 2.02) { if (ty < .45) { float f = fract(z * 24.); alb *= .42 + .58 * smoothstep(.0, .55, f); } else { if (z > 1.45) { float f = fract(z * 24.); alb *= .4 + .6 * smoothstep(.0, .55, f); } else if (z > .62) { float f = fract((z - .62) / .415); alb = vec3(.075, .09, .115) * (.35 + .65 * smoothstep(.02, .09, f) * smoothstep(.99, .95, f)) * (.75 + .25 * smoothstep(.05, .12, g)); } else { vec3 vv = vec3(v.x, -v.y, v.z); gear(vec2(cx - .05, z), w - .1, id + 77., vv, s + 3.); } float ed = min(g - .05, min(abs(z - .62), abs(z - 1.45))); if (ed < .012) alb = vec3(.12); } } }',
'    else if (H.n.z > .5) { if (min(cx, w - cx) < .003) alb *= .45; alb *= .95 + .05 * h1(id); if (abs(cx - w * .5) < .13 && abs(q.y - h.y * .5) < .05) alb = vec3(.05); if (abs(q.y + h.y * .55) < .002) alb *= .6; }',
'    else { if (abs(abs(q.y) - h.y) < .025) alb *= .82; if (abs(q.y) < .003) alb *= .5; } if (z < .035) alb = vec3(.06); }',
'  else if (k < 2.5) { float w = 2. * h.x / max(1., floor(2. * h.x / .8 + .5)), x = q.x + h.x, cx = mod(x, w); alb = vec3(.66, .67, .67); if (abs(H.n.y) > .5) { if (min(cx, w - cx) < .004) alb = vec3(.08); if (z > .25 && z < .95 && cx > .1 && cx < w - .1) alb *= .35 + .65 * smoothstep(.0, .5, fract(z * 17.)); if (z > 2. * h.z - .5 && z < 2. * h.z - .27 && cx > .16 && cx < w * .62) { alb = vec3(.015); rough = .02; deep = true; if (cx > .2 && cx < .32 && fract(z * 26.) < .5) emi = vec3(.12, .3, .36); } if (length(vec2(cx - w * .8, z - 2. * h.z + .38)) < .014) emi = vec3(.1, 1.3, .3); } if (z < .06) alb = vec3(.05); }',
'  else if (k < 3.5) { alb = vec3(.62); float w = .5, cx = mod(q.x + h.x, w), f = fract((z - .06) / .41); if (abs(H.n.y) > .5 && z > .06) { if (cx > .035 && cx < w - .035 && f > .1 && f < .86) { alb = vec3(.045); if (abs(cx - w * .3) < .03 && f > .55 && f < .7) alb = vec3(.3, .03, .02); if (abs(cx - w * .7) < .03 && f > .55 && f < .7) alb = vec3(.02); if (f > .3 && f < .42 && cx > .12 && cx < .36) alb = vec3(.4); } else alb *= .8; } }',
'  else if (k < 4.5) { alb = vec3(.5, .51, .52); if (fract(q.x * 3.3) < .12) alb *= .5; }',
'  else if (k < 5.5) { alb = vec3(.6, .59, .57); }',
'  else if (k < 6.5) { alb = vec3(.7); if (z < .1) alb = vec3(.25); }',
'  else if (k < 7.5) { alb = vec3(.42, .43, .44); }',
'  else if (k < 8.5) { alb = vec3(.44, .455, .46); if (q.x > h.x * .1 && q.x < h.x * .62 && z > 1.15 && z < 1.85) { alb = vec3(.02); rough = .02; deep = true; } }',
'  else if (k > 90.) { float p = k - 90.; rough = .8; spec = .0; float fold = vn(H.q.xz * vec2(14., 7.) + H.q.y * 9.); if (p < 1.5) alb = vec3(.022, .026, .036) * (.7 + .6 * fold); else if (p < 2.5) alb = vec3(.02); else if (p < 3.5) { alb = (H.s < 1.5 ? vec3(.05, .075, .12) : H.s < 2.5 ? vec3(.15, .16, .17) : H.s < 3.5 ? vec3(.36, .37, .37) : vec3(.05, .07, .06)) * (.7 + .6 * fold); } else if (p < 4.5) alb = vec3(.38, .235, .165); else alb = vec3(.018, .014, .011); } }',
'float tapeAt(vec2 p, out vec3 c){ for (int i = 0; i < 12; i++) { vec4 s = uT[i]; if (s.x == s.z && s.y == s.w) continue; vec2 b = s.zw - s.xy, a = p - s.xy; float L = length(b); b /= L; float u = dot(a, b), v = a.y * b.x - a.x * b.y; if (u > -.03 && u < L + .03 && abs(v) < .03) { c = fract((u + v) * 4.2) < .5 ? vec3(.62, .4, .035) : vec3(.03); c = mix(c, vec3(.35), .25 * vn(p * 30.)); return 1.; } } return 0.; }',
'bool lampAt(vec2 p){ vec2 f = mod(p - uRoom.xy, vec2(2.4, 1.8)) - vec2(1.2, .9); return abs(f.x) < .6 && abs(f.y) < .11; }',
'void shell(vec3 p, vec3 n, float dist, bool first){ // floor, ceiling and the four walls',
'  emi = vec3(0); spec = .04; rough = .6; deep = false;',
'  if (n.z > .5) { vec2 g = p.xy / .6, c = floor(g), f = fract(g); float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * .6; alb = vec3(.47) * (.94 + .06 * h2(c)) * (.95 + .05 * vn(p.xy * 2.3)); alb *= mix(.35, 1., smoothstep(.002, .005, e)); rough = .17 + .06 * vn(p.xy * 3.); spec = .05; vec3 t; if (tapeAt(p.xy, t) > 0.) { alb = t; rough = .4; } }',
'  else if (n.z < -.5) { vec2 f = fract((p.xy - uRoom.xy) / vec2(1.2, .6)); float e = min(min(f.x, 1. - f.x) * 1.2, min(f.y, 1. - f.y) * .6); alb = vec3(.8, .785, .75) * (.86 + .14 * smoothstep(.004, .012, e)); spec = 0.; if (!first && lampAt(p.xy)) emi = vec3(6.); }',
'  else { float w = abs(n.x) > .5 ? (n.x > 0. ? 0. : 1.) : (n.y > 0. ? 2. : 3.), s = w < 1.5 ? p.y : p.x; alb = vec3(.76) * (.985 + .015 * vn(vec2(s, p.z) * 1.7)); if (abs(fract(s / 1.2) - .5) > .4975) alb *= .72; if (p.z < .1) alb = vec3(.1);',
'    for (int i = 0; i < 8; i++) { vec4 D = uD[i]; if (D.z <= 0. || abs(D.x - w) > .1) continue; float x = s - D.y, hw = D.z * .5; if (abs(x) < hw + .07 && p.z < 2.17) { alb = vec3(.24); if (abs(x) < hw && p.z < 2.1) { alb = vec3(.35); if (hw - abs(x) < .012 || p.z > 2.088) alb = vec3(.05); float side = x / hw; if (D.w > .5) alb = vec3(.025); else { if (side > .1 && side < .62 && p.z > 1.15 && p.z < 1.85) { alb = vec3(.02); rough = .02; deep = true; } if (side > .74 && side < .84 && p.z > .95 && p.z < 1.15) alb = vec3(.09); if (p.z < .28) alb = vec3(.3, .32, .34); } } }',
'      if (abs(x - hw - .24) < .045 && abs(p.z - 1.15) < .07) { alb = vec3(.03); if (abs(x - hw - .24) < .025 && abs(p.z - 1.19) < .008) emi = vec3(.05, 1.4, .3); } } } }',
'vec3 cosDir(vec3 n){ float a = rnd() * 6.28318, u = rnd() * 2. - 1.; float r = sqrt(1. - u * u); return normalize(n + vec3(r * cos(a), r * sin(a), u) * .999); }',
'void grey(){ alb = vec3(dot(alb, vec3(.3, .59, .11))); emi = vec3(max(emi.x, max(emi.y, emi.z))); } // only people keep their colors',
'vec3 trace(vec3 o, vec3 d){',
'  vec3 th = vec3(1), L = vec3(0); bool mir = false; Hit H, S;',
'  for (int b = 0; b < 4; b++) {',
'    vec3 lo = vec3(uRoom.xy, 0.), hi = vec3(uRoom.zw, 3.2), iv = 1. / (d + vec3(1e-7)), tt = max((lo - o) * iv, (hi - o) * iv); float te = min(min(tt.x, tt.y), tt.z); vec3 n, p, g; ',
'    bool th1 = hitAll(o, d, te, false, H); if (th1) { vec3 v = vec3(d.x * H.fx + d.y * H.fy, -d.x * H.fy + d.y * H.fx, d.z); skin(H, v); if (H.k < 90.) grey(); n = vec3(H.n.x * H.fx - H.n.y * H.fy, H.n.x * H.fy + H.n.y * H.fx, H.n.z); p = o + d * H.t; }',
'    else { n = tt.x == te ? vec3(-sign(d.x), 0, 0) : tt.y == te ? vec3(0, -sign(d.y), 0) : vec3(0, 0, -sign(d.z)); p = o + d * te; shell(p, n, te, b == 0); grey(); if (n.z < -.5) { if (b > 0 && !mir) emi = vec3(.36); else if (b == 0) emi = vec3(.2); else emi = max(emi, vec3(.36)); } }',
'    L += th * min(emi, vec3(9.));',
'    float co = max(dot(-d, n), 0.), F = spec + (1. - spec) * pow(1. - co, 5.) * (1. - rough) * (spec > 0. ? 1. : 0.); p += n * .0015;',
'    if (rnd() < F) { vec3 m = reflect(d, n); float r = rough * rough; m = normalize(m + r * (vec3(rnd(), rnd(), rnd()) * 2. - 1.) * 1.2); if (dot(m, n) <= 0.) break; o = p; d = m; mir = true; continue; }',
'    mir = false; th *= alb;',
     // light from one of the lamps nearby, a different one for each sample
'    float ci = mod(uIdx * 7. + floor(h2(gl_FragCoord.xy + float(b) * 17.) * 63.) + float(b) * 11., 9.); vec2 off = vec2(mod(ci, 3.) - 1., floor(ci / 3.) - 1.); float pc = .8 / 9. + .2 / 35.; if (rnd() < .2) { off = floor(vec2(rnd() * 5., rnd() * 7.)) - vec2(2., 3.); if (abs(off.x) > 1.5 || abs(off.y) > 1.5) pc = .2 / 35.; } vec2 cell = floor((p.xy - uRoom.xy) / vec2(2.4, 1.8)) + off; vec2 lp = uRoom.xy + (cell + .5) * vec2(2.4, 1.8) + (vec2(rnd(), rnd()) - .5) * vec2(1.2, .22);',
'    if (lp.x > uRoom.x && lp.y > uRoom.y && lp.x < uRoom.z && lp.y < uRoom.w) { vec3 l = vec3(lp, 3.19) - p; float r2 = dot(l, l); l /= sqrt(r2); float cs = dot(n, l); if (cs > 0. && !hitAll(p, l, sqrt(r2) - .01, true, S)) L += th * 8. * cs * max(l.z, 0.) / (3.14159 * max(r2, .06)) / pc * 1.2 * .22; }',
'    if (deep) break; if (b == 3) break; if (b > 1) { float q = clamp(max(th.x, max(th.y, th.z)), .1, .95); if (rnd() > q) break; th /= q; } o = p; d = cosDir(n);',
'  } return L; }',
'void main(){ sd = 0.; vec3 c = vec3(0);',
'  { vec2 px = gl_FragCoord.xy + vec2(rnd(), rnd()) - .5, u = (px - uOff - uRes * .5) / uRes.x; float r = dot(u, u); u *= 1. + .32 * r; vec3 f = vec3(uDir.xy * uDir.w, uDir.z), rt = vec3(-uDir.y, uDir.x, 0), up = vec3(-uDir.xy * uDir.z, uDir.w); vec3 d = normalize(f * uF + rt * u.x + up * u.y); c += min(trace(uCam, d), vec3(2.6)); }',
'  gl_FragColor = vec4(c, 1.) + texture2D(uOld, gl_FragCoord.xy / uFull); }'].join('\n');
// The camera's own part: exposure, a soft lens, sharpening, grain
var FT_LOOK = FT_HEAD + [
'uniform vec2 uRes; uniform sampler2D uOld; uniform float uExp, uSeed, uN;',
'vec3 at(vec2 p){ vec4 c = texture2D(uOld, (p + .5) / uRes); return c.rgb / max(c.w, 1.); }',
'float lum(vec3 c){ return dot(c, vec3(.25, .65, .1)); }',
// evens out the grain. The fewer passes a picture has had, the more it smooths, so an early picture is soft, not noisy.
'vec3 clean(vec2 p){ float few = clamp(1. - uN / 96., 0., 1.), k = 1. + 2.6 * few * few; vec3 m = at(p), s = vec3(0); float w = 0.; vec3 g3 = vec3(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g3 += at(clamp(p + vec2(x, y), vec2(0), uRes - 1.)); float l = mix(lum(m), lum(g3) / 9., few); for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) { float r2 = float(x * x + y * y); vec3 c = at(clamp(p + vec2(x, y), vec2(0), uRes - 1.)); float d = (lum(c) - l) / ((.04 + .12 * l) * k), g = exp(-r2 * mix(.13, .09, few) - d * d); s += c * g; w += g; } return w > 0. ? s / w : m; }',
'float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031 + uSeed * .17); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
'vec3 film(vec3 x){ x *= uExp; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }',
'void main(){ vec2 p = floor(gl_FragCoord.xy); vec3 c = clean(p), b = (at(p + vec2(1.5, 0)) + at(p - vec2(1.5, 0)) + at(p + vec2(0, 1.5)) + at(p - vec2(0, 1.5))) * .25; ',
'  vec2 u = p / uRes - .5; c *= 1. - .22 * dot(u, u); c = film(c); float s = lum(c); c = max(mix(vec3(s), c, 1.08), 0.); c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .55); c = .008 + c * .985;',
'  float g = hh(p) + hh(p + 71.) - 1.; c += g * (.005 + .008 * (1. - s)); gl_FragColor = vec4(c, 1.); }'].join('\n');

var FT_KIND = { racks: 1, cabinet: 1, ups: 2, cooling: 2, panel: 2, switchgear: 2, chiller: 2, generator: 2, battery: 3, desk: 5, table: 5, shelf: 5, dock: 5, pump: 5, tank: 5, tool: 5, column: 6, lift: 6, stairs: 7 };
// A free place in sight of the camera for the sample person, turned to the nearest rack or unit
function ftSpot(A, c, f, R, look) {
  var gap = function (o, X, Y) { var g = o.g * Math.PI / 180, dx = X - o.a[0], dy = Y - o.a[1], u = dx * Math.cos(g) + dy * Math.sin(g), v = -dx * Math.sin(g) + dy * Math.cos(g), a = Math.abs(u) - o.h[0], b = Math.abs(v) - o.h[1]; return { d: Math.max(a, b), n: a > b ? [Math.cos(g) * Math.sign(u), Math.sin(g) * Math.sign(u)] : [-Math.sin(g) * Math.sign(v), Math.cos(g) * Math.sign(v)] }; };
  var solid = A.filter(function (o) { return o.a[2] - o.h[2] < 1.7; }), ds = [5.6, 4.8, 6.4, 4, 3.3, 7.4, 2.6], as = [0, -5, 5, -10, 10, -16, 16, -23, 23], i, j, k, m;
  for (i = 0; i < ds.length; i++) for (j = 0; j < as.length; j++) {
    var t = as[j] * Math.PI / 180, gx = f[0] * Math.cos(t) - f[1] * Math.sin(t), gy = f[0] * Math.sin(t) + f[1] * Math.cos(t), X = c[0] + gx * ds[i], Y = c[1] + gy * ds[i], ok = X > R[0] + 0.5 && X < R[2] - 0.5 && Y > R[1] + 0.5 && Y < R[3] - 0.5;
    var free = function (x, y, by) { return solid.every(function (o) { return gap(o, x, y).d > by; }); }; if (!ok || !free(X, Y, 0.34)) continue;
    for (m = 1; ok && m < 12; m++) ok = free(c[0] + gx * ds[i] * m / 12, c[1] + gy * ds[i] * m / 12, 0.12); if (!ok) continue;
    var best = null; solid.forEach(function (o) { var g = gap(o, X, Y); if (!best || g.d < best.d) best = g; }); var to = best && best.d < 2.2 ? [-best.n[0], -best.n[1]] : [-gy, gx];
    if (best && best.d < 1.4 && best.d > 0.5) { k = best.d - 0.42; if (free(X + to[0] * k, Y + to[1] * k, 0.3)) { X += to[0] * k; Y += to[1] * k; } }
    return [X, Y, Math.atan2(-to[0], to[1]) + (look % 2 ? 0.22 : -0.22), look];
  } return [0, 0, 0, 0];
}
// What stands in the camera's room, as boxes; the room itself is the box around them
function ftView(P, c, room, ang, fov, open, person) {
  var R = room ? inBox(room) : { l: 0, t: 0, r: P.W, b: P.D }, A = [], D = [], T = [], f = camDir(ang), i;
  var x = clamp(c.x, R.l + 0.12, R.r - 0.12), y = clamp(c.y, R.t + 0.12, R.b - 0.12);
  var add = function (X, Y, Z, hx, hy, hz, k, s, a) { a = ((a || 0) % 360 + 540) % 360 - 180; var dx = Math.max(0, Math.abs(X - x) - hx), dy = Math.max(0, Math.abs(Y - y) - hy), q = Math.hypot(dx, dy), front = (X - x) * f[0] + (Y - y) * f[1] + Math.max(hx, hy) > -1; A.push({ q: q + (front ? 0 : 6), a: [X, Y, Z, k], h: [hx, hy, hz, Math.floor(s) + (a * Math.PI / 180 + 4) / 8], g: a }); };
  var inR = function (X, Y) { return X > R.l && X < R.r && Y > R.t && Y < R.b; };
  P.walls.forEach(function (o) { var a = o.pts[0], b = o.pts[1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = 0.08; if (mx > R.l + e && mx < R.r - e && my > R.t + e && my < R.b - e) add(mx, my, FT_CEIL / 2, L / 2, 0.07, FT_CEIL / 2, 6, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI); });
  P.boxes.forEach(function (o, i) { var it = o.it; if (!inR(it.x, it.y)) return; var z = inSize(it), H = Math.min(FT_CEIL, o.h), k = FT_KIND[it.k] || 5; add(it.x, it.y, H / 2, z[0] / 2, z[1] / 2, H / 2, k, k === 1 ? (it.n || Math.max(1, Math.round(z[0] / 0.6))) * 64 + i % 61 : i % 61, it.ang); });
  P.trays.forEach(function (o) { for (i = 1; i < o.pts.length; i++) { var a = o.pts[i - 1], b = o.pts[i]; var cx = clamp((a[0] + b[0]) / 2, R.l, R.r), cy = clamp((a[1] + b[1]) / 2, R.t, R.b), flat = Math.abs(a[1] - b[1]) < 0.1, up = Math.abs(a[0] - b[0]) < 0.1; if (!flat && !up) continue; var l = Math.max(Math.min(a[0], b[0]), R.l), r = Math.min(Math.max(a[0], b[0]), R.r), t = Math.max(Math.min(a[1], b[1]), R.t), q = Math.min(Math.max(a[1], b[1]), R.b); if (flat && (r - l < 0.3 || a[1] < R.t || a[1] > R.b)) continue; if (up && (q - t < 0.3 || a[0] < R.l || a[0] > R.r)) continue; add((l + r) / 2, (t + q) / 2, 2.78, (flat ? r - l : q - t) / 2, 0.15, 0.03, 4, i, flat ? 0 : 90); } });
  P.doors.forEach(function (d) { var e = 0.4, side = Math.abs(d.x - R.l) < e && d.y > R.t && d.y < R.b ? 0 : Math.abs(d.x - R.r) < e && d.y > R.t && d.y < R.b ? 1 : Math.abs(d.y - R.t) < e && d.x > R.l && d.x < R.r ? 2 : Math.abs(d.y - R.b) < e && d.x > R.l && d.x < R.r ? 3 : -1; if (side < 0) return; var turned = Math.abs(Math.sin((d.ang || 0) * Math.PI / 180)) > 0.5; if (turned !== side < 2) return; if (D.length < 8) D.push([side, side < 2 ? d.y : d.x, d.w, open === d.id ? 1 : 0]); if (open === d.id) add(side === 0 ? R.l + d.w / 2 : side === 1 ? R.r - d.w / 2 : d.x - d.w / 2, side === 2 ? R.t + d.w / 2 : side === 3 ? R.b - d.w / 2 : d.y - d.w / 2, 1.05, d.w / 2, 0.025, 1.04, 8, 0, side < 2 ? 0 : 90); });
  A.sort(function (a, b) { return a.q - b.q; }); A = A.slice(0, FT_MAX);
  P.floor.forEach(function (e) { if (T.length < 12 && inR((e[0] + e[2]) / 2, (e[1] + e[3]) / 2)) T.push(e.slice(0, 4)); });
  // how far the middle of the view is clear decides the tilt
  var F = 0.5 / Math.tan(fov * Math.PI / 360), far = Math.min(f[0] > 0.01 ? (R.r - x) / f[0] : f[0] < -0.01 ? (R.l - x) / f[0] : 99, f[1] > 0.01 ? (R.b - y) / f[1] : f[1] < -0.01 ? (R.t - y) / f[1] : 99), tilt = clamp(Math.atan2(FT_EYE - 0.9, far * 0.55), 0.2, 0.62);
  return { cam: [x, y, FT_EYE], dir: [f[0], f[1], -Math.sin(tilt), Math.cos(tilt)], F: F, room: [R.l, R.t, R.r, R.b], A: A, D: D, T: T, man: person ? ftSpot(A, [x, y], f, [R.l, R.t, R.r, R.b], person) : [0, 0, 0, 0], near: far < 0.6 };
}
// The whole picture. A camera wider than 100 degrees shows two or four views side by side, as such cameras do.
function ftScene(P, o, open, person) {
  var c = o.it, n = c.fov > 200 ? 4 : c.fov > 100 ? 2 : 1, V = [], i, had = false;
  for (i = 0; i < n; i++) { var S = ftView(P, c, o.room, (c.ang || 0) + (i - (n - 1) / 2) * c.fov / n, Math.max(20, c.fov / n), open, had ? 0 : person); had = had || S.man[3] > 0; S.at = n === 1 ? [0, 0, 1, 1] : n === 2 ? [i / 2, 0, 0.5, 1] : [i % 2 / 2, i > 1 ? 0 : 0.5, 0.5, 0.5]; V.push(S); }
  return { views: V, person: had, near: n === 1 && V[0].near };
}
var FT_TILE = [512, 340], FT_BIG = [1024, 680];
// Pictures worked out by the processor are a little smaller, and each starts as a small soft one, so the wall fills quickly.
var FT_SMALL = [[200, 133, 4], [400, 266, 12], [400, 266, 32], [400, 266, 64]], FT_LARGE = [[400, 266, 4], [800, 531, 12], [800, 531, 32], [800, 531, 64]];
// Works out the pictures without the graphics card, with a few background workers, or bit by bit on the page itself where workers aren't allowed.
function FootageCpu(o) {
  var self = this, queue = [], jobs = {}, crew = [], wait = {}, ids = 0, on = false, slot = null; this.level = {};
  var src = function () { return ftTracer + '\n' + ftServe + '\n(' + ftWorker + ')();'; }, cores = navigator.hardwareConcurrency || 4, many = o.crew || Math.max(1, Math.min(6, cores - 2));
  var hire = function (make, then) { // the first worker has to answer before more are started
    var w, done = false, no = function () { if (done) return; done = true; try { w && w.terminate(); } catch (e) {} then(null); };
    try { w = make(); } catch (e) { return no(); } w.onerror = no; w.onmessage = function () { if (!done) { done = true; then(w); } }; w.postMessage('hello'); setTimeout(no, 5000);
  };
  var join = function (w) { var c = { w: w, id: 0 }; w.onmessage = function (e) { if (e.data === 'hello') return; c.id = 0; got(e.data); }; w.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); crew = crew.filter(function (x) { return x !== c; }); var t = wait[c.id]; delete wait[c.id]; if (t) t.j.todo.unshift(t.q); if (!crew.length) alone(); else give(); }; crew.push(c); };
  var alone = function () { var T = ftTracer(); slot = T; tick(); };
  var tick = function () { if (!on || !slot || slot.busy) return; slot.busy = true; setTimeout(function () { slot.busy = false; if (!on || (o.paused && o.paused())) return; var t0 = Date.now(), t; try { while (Date.now() - t0 < 24 && (t = take(true))) got(ftServe(slot, t)); } catch (e) { return self.failed(String(e && e.message || e)); } if (t) tick(); }, 12); };
  this.start = function () {
    if (on) return; on = true; if (typeof ftTracer !== 'function') return self.failed('no tracer');
    var ways = [function () { return o.spawn ? o.spawn(src()) : new Worker(URL.createObjectURL(new Blob([src()], { type: 'text/javascript' }))); }, function () { return new Worker(document.querySelector('script[src*="tracer.js"]').src); }], go = function (i) { if (i >= ways.length || (o.spawn && i)) return alone(); hire(ways[i], function (w) { if (!w) return go(i + 1); if (!on) return w.terminate(); join(w); for (var k = 1; k < many; k++) join(ways[i]()); give(); }); }; if (o.alone) alone(); else go(0);
  };
  this.stop = function () { on = false; crew.forEach(function (c) { c.w.terminate(); }); crew = []; slot = null; jobs = {}; wait = {}; };
  var steps = function (r) { return r.size[0] > FT_TILE[0] ? FT_LARGE : FT_SMALL; };
  var next = function (skip) { // the next picture to work on: every camera on screen gets its first one before any gets a clearer one
    var i, r, l, s; for (s = 0; s < 4; s++) for (i = 0; i < queue.length; i++) { r = queue[i]; l = self.level[r.key] || 0; if (!r.later && l === s && !skip[r.key]) return r; }
    for (i = 0; i < queue.length; i++) { r = queue[i]; if (r.later && (self.level[r.key] || 0) < 3 && !skip[r.key]) return r; } return null;
  };
  var open = function (r) {
    var l = self.level[r.key] || 0, p = steps(r)[l], q = l ? steps(r)[l - 1] : null, j = jobs[r.key], w = p[0], h = p[1];
    if (!j || j.w !== w) { q = null; j = jobs[r.key] = { r: r, w: w, h: h, n: 0, acc: new Float32Array(w * h * 3) }; } j.to = p[2]; j.level = l; j.todo = []; j.left = 0; var rows = slot ? Math.max(1, Math.round(1600 / w)) : Math.ceil(h / Math.max(1, Math.round(w * h * (j.to - j.n) / 320000))), each = slot ? 1 : j.to - j.n;
    for (var n = j.n; n < j.to; n += each) for (var y = 0; y < h; y += rows) { j.todo.push({ y0: y, y1: Math.min(h, y + rows), n0: n, n1: n + each }); j.left++; } return j;
  };
  var take = function () { // the next piece of work
    var skip = {}, r, j, q; while ((r = next(skip))) { j = jobs[r.key]; if (!j || (!j.todo.length && !j.left)) j = open(r); if (j.todo.length) { q = j.todo.shift(); var t = q.look ? { look: 1, acc: j.acc, w: j.w, h: j.h, n: j.n, open: ftLight(j.r.scene.views[0].room) } : { views: j.r.scene.views, w: j.w, h: j.h, y0: q.y0, y1: q.y1, n0: q.n0, n1: q.n1 }; t.id = ++ids; wait[t.id] = { j: j, q: q }; return t; } skip[r.key] = 1; } return null;
  };
  var got = function (m) {
    var t = wait[m.id], j, a, i, k; delete wait[m.id]; if (!t) return give(); j = t.j; if (jobs[j.r.key] !== j) return give();
    if (m.band) { a = t.q.y0 * j.w * 3; for (i = 0, k = m.band.length; i < k; i++) j.acc[a + i] += m.band[i]; if (!--j.left) { j.n = j.to; j.left = 1; j.todo.unshift({ look: 1 }); } }
    else { j.left = 0; self.level[j.r.key] = j.level + 1; if (j.level >= 3) delete jobs[j.r.key]; self.ready(j.r, j.w, j.h, j.n, m.px); } give();
  };
  var give = function () { if (!on || (o.paused && o.paused())) return; if (slot) return tick(); crew.forEach(function (c) { if (c.id) return; var t = take(); if (t) { c.id = t.id; c.w.postMessage(t); } }); };
  this.kick = give; this.want = function (l) { queue = l; var k = {}; l.forEach(function (r) { k[r.key] = 1; }); Object.keys(jobs).forEach(function (q) { if (!k[q]) delete jobs[q]; }); give(); };
  this.forget = function (k) { delete self.level[k]; delete jobs[k]; }; this.busy = function () { return !!next({}); }; this.crew = function () { return slot ? 0 : crew.length; };
}
// a narrow room has fewer lamps, so its camera takes in more light, as a real one does
function ftLight(R) { var w = Math.min(R[2] - R[0], R[3] - R[1]); return 1.1 * (w < 3.6 ? 1.4 : w < 5 ? 1.15 : 1); }
// Keeps the pictures, and has them worked out by the graphics card, a strip at a time, or by the processor where that is safer. gl and frame can be handed in for a test.
function Footage(o) {
  o = o || {}; var self = this, gl = null, cv = null, tr, lk, par, ready = false, store = {}, jobs = {}, queue = [], spare = {}, rows = 4, running = false, lost = 0, born = Date.now(), slow = false, passMs = 0, px = new Float32Array(4), cpu = null, card = false;
  this.on = false; this.shown = 0; this.painted = function () {}; this.failed = function () {};
  var clock = o.clock || function () { return performance.now(); }, frame = o.frame || function (f) { requestAnimationFrame(f); };
  var note = function (v) { try { if (v) localStorage.setItem('cam-draw', v); else return localStorage.getItem('cam-draw'); } catch (e) {} return null; };
  var end = function (why) { if (!self.on) return; self.on = false; self.why = why; queue = []; jobs = {}; if (cpu) cpu.stop(); self.failed(why); };
  // the graphics card can't do it: the processor takes over, and this computer starts that way from now on
  var fail = function (why) { if (!self.on) return; self.why = why; note('cpu'); card = false; jobs = {}; hand(); };
  var hand = function () { if (cpu) return; cpu = new FootageCpu(o); cpu.failed = end; cpu.ready = function (r, w, h, n, px) { var s = store[r.key]; if (s && s.n > n && card) return; var x = place(r.key, w, h), d = x.createImageData(w, h); d.data.set(px); x.putImageData(d, 0, 0); done(r.key, w, h, n, r.scene.views.length, x, r.size[0] > FT_TILE[0]); }; cpu.start(); cpu.want(queue); };
  var place = function (k, w, h) { var s = store[k] = store[k] || { c: document.createElement('canvas'), n: 0 }; if (s.c.width !== w) s.c.width = w; if (s.c.height !== h) s.c.height = h; return s.c.getContext('2d'); };
  var done = function (k, w, h, n, views, x, big) { var s = store[k]; if (views > 1) { x.fillStyle = '#0c0e10'; x.fillRect(w / 2 - 1, 0, 2, h); if (views > 2) x.fillRect(0, h / 2 - 1, w, 2); } s.n = n; s.t = Date.now(); s.big = big; self.shown++; var bigs = Object.keys(store).filter(function (q) { return store[q].big && !queue.some(function (r) { return r.key === q; }); }).sort(function (p, q) { return store[p].t - store[q].t; }); while (bigs.length > 8) forget(bigs.shift()); self.painted(k); };
  var forget = function (k) { delete store[k]; if (cpu) cpu.forget(k); };
  var shader = function (type, text) { var s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  var prog = function (fs) { var p = gl.createProgram(), u = {}; p.fs = shader(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(p, p.fs); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { p: p, u: function (n) { return n in u ? u[n] : u[n] = gl.getUniformLocation(p, n); } }; };
  var setup = function () {
    ready = false; jobs = {}; spare = {}; if (!gl.getExtension('OES_texture_float')) return false; gl.getExtension('WEBGL_color_buffer_float'); par = gl.getExtension('KHR_parallel_shader_compile');
    tr = prog(FT_TRACE); lk = prog(FT_LOOK); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); return true;
  };
  this.start = function () {
    self.on = true; var was = note(), win = /Windows/.test(navigator.userAgent); // on Windows the browser first translates this drawing for the graphics driver, which can take minutes and leave the screen black
    if (!o.gl && (o.cpu || was === 'cpu' || was === 'try' || (win && was !== 'card'))) { hand(); return true; } if (!o.gl) { note('try'); addEventListener('pagehide', function () { if (!proved && card && Date.now() - born < 3000) note('new'); }); } card = begin(); if (!card) { note('cpu'); hand(); } return true;
  };
  this.how = function () { return !self.on ? 'none' : card && proved ? 'card' : cpu ? 'cpu' : 'wait'; };
  var begin = function () {
    try {
      if (o.gl) gl = o.gl; else { cv = document.createElement('canvas'); cv.width = FT_BIG[0]; cv.height = FT_BIG[1]; gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; jobs = {}; if (++lost > 2) fail('lost'); }); cv.addEventListener('webglcontextrestored', function () { if (self.on && !setup()) fail('no float'); else kick(); }); }
      if (!gl || !setup()) return false; var t = target(8, 8); drop(t); return true;
    } catch (e) { return false; }
  };
  var target = function (w, h) {
    var k = w + 'x' + h, l = spare[k], q; if (l && l.length) q = l.pop(); else { q = { t: gl.createTexture(), f: gl.createFramebuffer(), k: k }; gl.bindTexture(gl.TEXTURE_2D, q.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.FLOAT, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); }); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float target'); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return q;
  };
  var drop = function (q) { var l = spare[q.k] = spare[q.k] || []; if (l.length < 2) l.push(q); else { gl.deleteFramebuffer(q.f); gl.deleteTexture(q.t); } };
  var pad = function (l, m) { var a = new Float32Array(m * 4); l.forEach(function (v, i) { for (var k = 0; k < 4; k++) a[i * 4 + k] = v[k]; }); return a; };
  var open = function (r) { var w = r.size[0], h = r.size[1]; return jobs[r.key] = { r: r, w: w, h: h, a: target(w, h), n: 0, y: 0, v: 0, seen: 0, data: r.scene.views.map(function (S) { return { A: pad(S.A.map(function (q) { return q.a; }), FT_MAX), H: pad(S.A.map(function (q) { return q.h; }), FT_MAX), D: pad(S.D, 8), T: pad(S.T, 12), at: S.at.map(function (z, i) { return Math.round(z * (i % 2 ? h : w)); }) }; }) }; };
  var close = function (j) { drop(j.a); if (j.b) drop(j.b); delete jobs[j.r.key]; };
  var strip = function (j) { // the next rows of the picture
    var S = j.r.scene.views[j.v], d = j.data[j.v], x = d.at[0], y = d.at[1], w = d.at[2], h = d.at[3], n = Math.min(rows, h - j.y), f = function (k, a) { gl.uniform4fv(tr.u(k), a); };
    if (!j.b) j.b = target(j.w, j.h); gl.useProgram(tr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, j.b.f); gl.viewport(0, 0, j.w, j.h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y + j.y, w, n); gl.bindTexture(gl.TEXTURE_2D, j.a.t);
    gl.uniform1i(tr.u('uOld'), 0); gl.uniform2f(tr.u('uFull'), j.w, j.h); gl.uniform2f(tr.u('uRes'), w, h); gl.uniform2f(tr.u('uOff'), x, y); gl.uniform1f(tr.u('uSeed'), (j.n * 0.618034 % 1) * 97); gl.uniform1f(tr.u('uIdx'), j.n); gl.uniform1f(tr.u('uF'), S.F); gl.uniform1f(tr.u('uNB'), S.A.length); gl.uniform3f(tr.u('uCam'), S.cam[0], S.cam[1], S.cam[2]);
    f('uDir', new Float32Array(S.dir)); f('uRoom', new Float32Array(S.room)); f('uM', new Float32Array(S.man)); f('uA[0]', d.A); f('uH[0]', d.H); f('uD[0]', d.D); f('uT[0]', d.T); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    j.y += n; if (j.y >= h) { j.y = 0; if (++j.v >= j.data.length) { j.v = 0; var q = j.a; j.a = j.b; drop(q); j.b = null; j.n++; return true; } } return false;
  };
  var proved = false, blank = function (x, w, h) { var d, m = 0, i; try { d = x.getImageData(0, 0, w, h).data; } catch (e) { return false; } for (i = 0; i < d.length; i += 404) m = Math.max(m, d[i], d[i + 1], d[i + 2]); return m < 24; }; // a card that gives only black can't be used
  var show = function (j) {
    gl.useProgram(lk.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, j.w, j.h); gl.bindTexture(gl.TEXTURE_2D, j.a.t); gl.uniform1i(lk.u('uOld'), 0); gl.uniform2f(lk.u('uRes'), j.w, j.h); gl.uniform1f(lk.u('uExp'), ftLight(j.r.scene.views[0].room)); gl.uniform1f(lk.u('uN'), j.n); gl.uniform1f(lk.u('uSeed'), j.data.length + j.w % 7); gl.drawArrays(gl.TRIANGLES, 0, 3);
    var x = place(j.r.key, j.w, j.h); if (o.grab) o.grab(j, x); else x.drawImage(cv, 0, FT_BIG[1] - j.h, j.w, j.h, 0, 0, j.w, j.h);
    if (!proved) { if (blank(x, j.w, j.h)) { delete store[j.r.key]; return fail('black'); } proved = true; note('card'); if (cpu) { cpu.stop(); cpu = null; } } done(j.r.key, j.w, j.h, j.n, j.data.length, x, j.w > FT_TILE[0]);
  };
  var goal = function () { return slow ? 96 : 128; }, FIRST = 8;
  var next = function () { // first a grainy picture for every camera on screen, then clearer ones, then the cameras that come next
    var g = goal(), i, r, n, steps = [FIRST, 32, g]; for (var s = 0; s < 3; s++) for (i = 0; i < queue.length; i++) { r = queue[i]; if (r.later) continue; n = store[r.key] ? store[r.key].n : 0; if (n < steps[s] && n < g) return r; }
    for (i = 0; i < queue.length; i++) { r = queue[i]; if (r.later && !(store[r.key] && store[r.key].n >= g)) return r; } return null;
  };
  var work = function () {
    running = false; if (!self.on || !card || (o.paused && o.paused())) return;
    try {
      if (!gl.isContextLost()) {
        if (!ready) { if (par && !(gl.getProgramParameter(tr.p, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(lk.p, par.COMPLETION_STATUS_KHR))) { if (Date.now() - born > 90000) return fail('slow'); if (Date.now() - born > 3000) hand(); return kick(); } if (!gl.getProgramParameter(tr.p, gl.LINK_STATUS) || !gl.getProgramParameter(lk.p, gl.LINK_STATUS)) return fail('shader: ' + gl.getShaderInfoLog(tr.p.fs)); ready = true; }
        var r = next(), t0 = clock(), t = t0, j, full; if (!r) { Object.keys(jobs).forEach(function (k) { close(jobs[k]); }); return; } j = jobs[r.key] || open(r);
        do { var h0 = j.data[j.v].at[3], w0 = j.data[j.v].at[2], did = Math.min(rows, h0 - j.y); full = strip(j); gl.bindFramebuffer(gl.FRAMEBUFFER, (j.b || j.a).f); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); var now = clock(), ms = Math.max(0.05, now - t); t = now; var per = ms / (did * w0); passMs = passMs ? passMs * 0.9 + per * 0.1 : per; rows = Math.max(2, Math.min(340, Math.round(rows * Math.max(0.4, Math.min(2, 9 / ms)))));
          if (full && (j.n === FIRST || j.n === 32 || j.n >= goal())) { show(j); if (!card) return; if (j.n >= goal()) close(j); break; } } while (t - t0 < 13);
        slow = passMs * FT_TILE[0] * FT_TILE[1] > 35;
      }
    } catch (e) { return fail(String(e && e.message || e)); }
    kick();
  };
  var kick = function () { if (cpu) cpu.kick(); if (!running && self.on && card) { running = true; frame(work); } };
  this.kick = kick;
  this.want = function (list) { var k = {}; queue = list.filter(function (r) { if (k[r.key]) return false; k[r.key] = 1; return true; }); Object.keys(jobs).forEach(function (q) { if (!k[q]) close(jobs[q]); }); if (cpu) cpu.want(queue); kick(); };
  this.keep = function (test) { Object.keys(store).forEach(function (k) { if (!test(k)) forget(k); }); };
  this.has = function (k) { return store[k] ? store[k].n : 0; };
  this.busy = function () { return cpu ? cpu.busy() : !!next(); };
  // Puts a kept picture on the page: the first of these keys that is ready
  this.paint = function (el, keys) { var b = null; keys.forEach(function (k) { var s = store[k]; if (s && (!b || (b.n < 32 && s.n > b.n))) b = s; }); if (!b) return false; if (el.width !== b.c.width) el.width = b.c.width; if (el.height !== b.c.height) el.height = b.c.height; el.getContext('2d').drawImage(b.c, 0, 0); el.setAttribute('data-on', b.n); return true; };
}
