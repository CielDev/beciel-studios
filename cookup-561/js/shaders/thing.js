import common from './common.js';

// the stuff he raps about. one at a time, floating between the scene and the words
export default common + `
uniform sampler2D uBack;
uniform vec2 uSpot, uSwing;
uniform float uKind, uShow, uRing, uFuse, uWhen;

const float PHONES = 1., WATCH = 2., DESK = 3., MUTE = 4., CAT = 5.;
// what the ray hit
const float BODY = 0., SCREEN = 1., KEYS = 2., DARK = 3., STEEL = 4., CHROME = 5.;

// where the last map() was on the phone, and how far from its chain
vec3 onPhone;
float tied;

vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

// lower half runs down in strings
vec3 sag(vec3 p, float seed, float much) {
  float str = pow(noise(vec2(p.x * 3.2 + seed, seed)), 2.) + .25 * noise(vec2(p.x * 2. + uT * .2, seed + 4.));
  float low = smoothstep(.1, -1.3, p.y);
  p.y += str * low * much;
  p.x += sin(p.y * 1.7 + uT * .8 + seed) * .07 * much;
  return p;
}

float link(vec3 p, float len, float r, float fat) {
  p.x = max(abs(p.x) - len, 0.);
  return length(vec2(length(p.xy) - r, p.z)) - fat;
}

// runs along x, every other link is turned
float chain(vec3 p, float r) {
  float step_ = r * 3.4, fat = r * .30;
  vec3 a = p, b = p;
  a.x = mod(p.x, step_ * 2.) - step_;
  b.x = mod(p.x + step_, step_ * 2.) - step_;
  return min(link(a, r * .95, r, fat), link(b.xzy, r * .95, r, fat));
}

float heart(vec3 p) {
  p.x = abs(p.x);
  p.y += .10;
  vec2 q = p.xy;
  float d = q.y + q.x > .30 ? length(q - vec2(.10, .20)) - .1414
    : sqrt(min(dot(q - vec2(0., .30), q - vec2(0., .30)), dot(q - .5 * max(q.x + q.y, 0.), q - .5 * max(q.x + q.y, 0.)))) * sign(q.x - q.y);
  return length(vec2(max(d + .05, 0.), p.z)) - .085;
}

// fat little bar phone with the aerial and a charm, he sent a picture of one
vec2 bar(vec3 p, float seed, float side) {
  vec3 b = p;
  b.x /= 1. + .09 * cos(b.y * 2.4 + .5);
  float shell = box(b, vec3(.50, 1.18, .20), .19) * .9;
  float dent = box(b - vec3(0., .47, -.20), vec3(.36, .40, .05), .10);
  vec2 res = vec2(max(shell, -dent), BODY);
  res = near(res, vec2(box(b - vec3(0., .47, -.17), vec3(.35, .39, .03), .09), DARK));
  res = near(res, vec2(box(b - vec3(0., .47, -.19), vec3(.27, .29, .025), .02), SCREEN));

  vec2 k = b.xy - vec2(0., -.60);
  vec2 id = clamp(floor(k / vec2(.28, .19) + .5), vec2(-1., -2.), vec2(1., 1.));
  vec2 g = k - id * vec2(.28, .19);
  g.y += id.x * id.x * .03;
  float key = (length(vec3(g / vec2(.115, .072), (b.z + .20) / .055)) - 1.) * .055;
  vec2 m = vec2(abs(b.x) - .30, b.y + .10);
  m *= rot(.35);
  key = min(key, (length(vec3(m / vec2(.13, .06), (b.z + .20) / .03)) - 1.) * .03);
  res = near(res, vec2(key, KEYS));
  res = near(res, vec2((length(vec3((b.xy - vec2(0., -.10)) / vec2(.14, .085), (b.z + .20) / .03)) - 1.) * .03, STEEL));
  res = near(res, vec2(box(b - vec3(0., 1.0, -.20), vec3(.13, .018, .03), .015), DARK));

  vec3 a = p - vec3(-.34, 1.16, .02);
  float rod = max(length(a.xz) - .075 + .02 * a.y, abs(a.y - .06) - .20);
  rod = min(rod, max(length(a.xz) - .026, abs(a.y - .5) - .45));
  res = near(res, vec2(min(rod, length(a - vec3(0., .97, 0.)) - .05), STEEL));

  // the charm hangs off an eyelet on the outside, from the corner it went through the case
  vec3 h = p - vec3(.60 * side, .98, 0.);
  h.x *= side;
  res = near(res, vec2(link(h, .02, .085, .022), STEEL));
  h.x -= .10;
  h.xy *= rot(.17 + .06 * sin(uT * 1.7 + seed) + .05 * uBass);
  h.xy = vec2(-h.y, h.x);
  float line = max(chain(h, .042), abs(h.x - .15) - .17);
  res = near(res, vec2(line * .8, STEEL));
  vec3 t = vec3(h.y, .44 - h.x, h.z) / .78;
  t.xz *= rot(.5 * sin(uT * .9 + seed));
  return near(res, vec2(heart(t) * .6, CHROME));
}

float horn(vec3 p, vec3 a, vec3 b, float r) {
  vec3 d = b - a;
  float h = clamp(dot(p - a, d) / dot(d, d), 0., 1.);
  p.x -= .16 * h * h * sign(b.x);
  return (length((p - a - d * h) * vec3(1., 1., 1.7)) - r * pow(1. - h, .8)) * .6;
}

vec2 cat(vec3 p) {
  p.xz *= rot(-.35 * sign(uSpot.x) + .22 * sin(uWhen * 1.1));
  p.xy *= rot(.10 * sin(uWhen * .9));
  p = sag(p, 4., .95);
  vec3 m = vec3(abs(p.x), p.yz);
  float d = (length(p / vec3(.98, .74, .72)) - 1.) * .72;
  d = smin(d, length(m - vec3(.46, -.22, -.30)) - .36, .30);
  d = smin(d, length((p - vec3(0., -.34, -.62)) * vec3(.8, 1.1, 1.)) - .20, .28);
  d = smin(d, horn(m, vec3(.56, .36, .0), vec3(.86, 1.75, .10), .42), .22);
  d = max(d, -horn(m + vec3(0., 0., .17), vec3(.58, .48, .0), vec3(.84, 1.50, .06), .26));
  // brow over the eyes, thats most of the bad mood
  vec3 br = m - vec3(.36, .27, -.56);
  br.xy *= rot(-.45);
  d = smin(d, box(br, vec3(.26, .035, .10), .03), .16);
  vec2 res = vec2(d * .85, CHROME);
  for (int i = 0; i < 3; i++) {
    float f = float(i) - 1.;
    vec3 a = vec3(.20, -.34 + f * .05, -.78), b = vec3(1.55, -.30 + f * .30 + .07 * sin(uT * 30. + f * 2.) * uBass, -.70);
    vec3 v = b - a;
    float h = clamp(dot(m - a, v) / dot(v, v), 0., 1.);
    vec3 w = m - a - v * h;
    w.y += .12 * sin(h * 3.14);
    res = near(res, vec2(length(w) - .016 * (1.1 - h), STEEL));
  }
  return res;
}

// 1 inside the almond, x is where the slit goes
float eye(vec2 q, float open, out float slit) {
  q.x = abs(q.x);
  q -= vec2(.37, .07);
  q *= rot(-.36);
  float r = .34, off = r - .115 * open;
  slit = smoothstep(.022, .045, abs(q.x) + abs(q.y) * .12);
  return smoothstep(.012, -.012, max(length(q - vec2(0., off)), length(q + vec2(0., off))) - r);
}

// twice round the case. it goes by the distance to the case, so it can never end up inside
float wrap(vec3 b) {
  const float R = .305, HALF = .31;
  vec2 v = vec2(b.x - clamp(b.x, -HALF, HALF), b.z);
  float r = length(v), P = 4. * HALF + 6.2832 * R, s = b.x;
  if (b.x > HALF) s = HALF + atan(v.x, -v.y) * R;
  else if (b.x < -HALF) s = -HALF - atan(-v.x, -v.y) * R;
  else if (b.z > 0.) s = 2. * HALF + 3.1416 * R - b.x;
  float turn = s * 6.2832 / P;
  vec2 a = vec2(r - R, b.y - .13 - .07 * sin(turn + .6)) * rot(.785);
  vec2 c = vec2(r - R, b.y + .21 - .06 * sin(turn + 2.6)) * rot(.785);
  return min(chain(vec3(s, a), P / 40.8), chain(vec3(s + .1, c), P / 40.8));
}

// each phone on its own chain, one well in front of the other so they cant touch
vec2 hung(vec3 p, float side, out vec4 at) {
  bool first = side < 0.;
  vec3 q = p - (first ? vec3(-2.50, 4.2, .5) : vec3(-.82, 4.2, -.6));
  q.xy *= rot(first ? uSwing.x : uSwing.y);
  q.y += first ? 3.14 : 3.80;
  vec2 res = vec2(max(chain(q.yxz, .062), -q.y - .02) * .8, STEEL);
  res = near(res, vec2(link(q.yxz, .05, .085, .026), STEEL));

  vec3 b = q / .74;
  b.xz *= rot(side * -.26 + .20 * sin(uT * .45 + side * 1.9));
  b.yz *= rot(-.06 + .04 * sin(uT * .5 + side));
  b.xy *= rot(side * -.15 + .05 * sin(uT * .8 + side - .9));
  b += vec3(0., 1.25, .305);
  at = vec4(b, 9.);
  float away = box(b - vec3(0., .1, 0.), vec3(1.15, 1.75, .6), 0.);
  if (away > .3) return near(res, vec2(away * .74, BODY));

  b = sag(b, 3. + side, .25 + uFuse * .5);
  at = vec4(b, wrap(vec3(b.x / (1. + .09 * cos(b.y * 2.4 + .5)), b.yz)));
  vec2 ph = bar(b, side + 1., side);
  ph = near(ph, vec2(at.w * .8, STEEL));
  ph = near(ph, vec2(max(chain(vec3(b.y, b.x, b.z - .305), .0774), abs(b.y - .72) - .53) * .8, STEEL));
  return near(res, ph * vec2(.74, 1.));
}

vec2 watch(vec3 p) {
  p.xy *= rot(-.22);
  p.xz *= rot(.28 * sin(uT * .5));
  // hanging over an edge that isnt there
  p.z -= .22 * p.y * p.y * step(p.y, 0.);
  p.y = p.y < 0. ? p.y * .80 : p.y;
  p = sag(p, 8., .38);
  vec2 q = abs(p.xy);
  float oct = max(max(q.x, q.y), (q.x + q.y) * .7071);
  float ring = max(max(oct - .80, .58 - length(p.xy)), abs(p.z) - .12) - .02;
  float rim = max(length(p.xy) - .86, abs(p.z - .05) - .10) - .02;
  vec2 res = vec2(min(ring, rim), CHROME);
  float a = atan(p.y, p.x), s = 6.2832 / 8.;
  float b = mod(a + s * .5, s) - s * .5;
  float r = length(p.xy);
  res = near(res, vec2(max(length(vec2(cos(b), sin(b)) * r - vec2(.70, 0.)) - .045, abs(p.z + .13) - .02), DARK));
  res = near(res, vec2(max(r - .6, abs(p.z) - .05), DARK));
  float s12 = 6.2832 / 12., h = mod(a + s12 * .5, s12) - s12 * .5;
  res = near(res, vec2(box(vec3(cos(h) * r - .49, sin(h) * r, p.z + .06), vec3(.06, .014, .015), .01), STEEL));
  // backwards on purpose
  vec2 m = p.xy * rot(uT * 1.6), hr = p.xy * rot(uT * .4 + 2.);
  res = near(res, vec2(box(vec3(m.x, m.y - .20, p.z + .085), vec3(.018, .24, .01), .008), STEEL));
  res = near(res, vec2(box(vec3(hr.x, hr.y - .13, p.z + .075), vec3(.026, .16, .01), .008), STEEL));

  float y = abs(p.y) - .92;
  float n = clamp(floor(y / .2), 0., 6.);
  float wide = .50 - .035 * n;
  vec3 l = vec3(p.x, y - (n + .5) * .2, p.z - .03);
  float link = box(l, vec3(wide, .085, .07), .03);
  link = max(link, .015 - abs(abs(p.x) - wide * .42));
  return near(res, vec2(link, CHROME));
}

vec2 desk(vec3 w) {
  vec3 p = w;
  p.xz *= rot(.35 + .12 * sin(uT * .4));
  p.yz *= rot(-.42);
  p = sag(p, 5., .8);
  vec3 b = p - vec3(0., -.35, 0.);
  float slope = .24 * (b.y + .1);
  float d = box(vec3(b.x / (1. - slope * .9), b.y, b.z - slope), vec3(.92, .62, .34), .16) * .85;
  vec2 res = vec2(d, BODY);
  vec3 c = b - vec3(0., -.06, -.36 + .0);
  c.z -= .24 * (b.y + .1);
  float r = length(c.xy), plate = max(r - .46, abs(c.z) - .05) - .02;
  float s = 6.2832 / 13., a = atan(c.y, c.x) + sin(uT * .8) * .9;
  float cell = clamp(floor(a / s + .5), -5., 4.), h = a - cell * s;
  float hole = length(vec2(cos(h), sin(h)) * r - vec2(.34, 0.)) - .068;
  res = near(res, vec2(max(plate, -max(hole, c.z - .02)), STEEL));
  res = near(res, vec2(max(r - .44, abs(c.z - .02) - .03), DARK));

  // nobody is holding it
  vec3 q = p - vec3(.05, .72 + .10 * sin(uT * 1.1), -.02);
  q.xy *= rot(.16 + .08 * sin(uT * .9));
  float bend = q.y + .16 * q.x * q.x - .05;
  float bar = box(vec3(q.x, bend, q.z), vec3(1.05, .10, .13), .09);
  vec3 cup = vec3(abs(q.x) - .92, q.y + .20, q.z);
  bar = smin(bar, max(length(cup.xz) - .25 - .05 * cup.y, abs(cup.y) - .11) - .03, .12);
  res = near(res, vec2(bar, BODY));

  // the cord goes round the whole screen
  vec3 k = w;
  k.y -= .95 * sin(k.x * .72 + uT * .35) - .25;
  k.z -= .75 * cos(k.x * .95 + uT * .25) + .25;
  float pitch = .16, an = atan(k.y, k.z) / 6.2832 * pitch;
  float coil = length(vec2(length(k.yz) - .13, mod(k.x - an, pitch) - pitch * .5)) - .036;
  return near(res, vec2(coil * .6, DARK));
}

vec2 map(vec3 p) {
  if (uKind == WATCH) return watch(p / .92) * vec2(.92, 1.);
  if (uKind == DESK) return desk(p);
  if (uKind == MUTE) {
    p.y += .25;
    p.xy *= rot(.3);
    p.xz *= rot(.35);
    return bar(sag(p, 2., .9), 2., 1.);
  }
  if (uKind == CAT) return cat(p / 1.35) * vec2(1.35, 1.);
  vec4 a, b;
  vec2 l = hung(p, -1., a), r = hung(p, 1., b);
  onPhone = l.x < r.x ? a.xyz : b.xyz;
  tied = l.x < r.x ? a.w : b.w;
  return near(l, r);
}

vec3 room(vec2 uv) {
  vec3 c = vec3(0.);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.047 + .4;
    c += texture(uBack, clamp(uv + vec2(cos(a), sin(a)) * .045, .02, .98)).rgb;
  }
  return c / 6.;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float span = uRes.y * min(1., uRes.x / uRes.y / 1.6);
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / span - uSpot, still = p;
  // comes in and leaves as a stretched drip
  float out_ = 1. - uShow;
  if (uKind == PHONES) p.y -= out_ * out_ * 1.3;
  else p.y += out_ * out_ * (.25 + .7 * noise(vec2(p.x * 11., 3.)));
  o = vec4(0.);
  float slit;
  if (uKind == MUTE) {
    // something in the dark for a second
    float wink = smoothstep(1.15, 1.3, uWhen) * smoothstep(1.75, 1.6, uWhen);
    vec2 q = (still - vec2(.05, .24)) * 4.2;
    o.rgb = vec3(1.5, 1.05, .55) * eye(q, wink, slit) * wink * slit;
  }

  vec3 ro = vec3(0., 0., -5.2), rd = normalize(vec3(p, 1.25));
  if (uKind == PHONES ? p.x > .3 : uKind != DESK && length(p) > .95) return;
  float t = 2.6;
  vec2 h = vec2(1.);
  for (int i = 0; i < 80; i++) {
    h = map(ro + rd * t);
    if (h.x < .003 || t > 8.) break;
    t += h.x * .62;
  }
  if (h.x > .02) return;

  vec3 pos = ro + rd * t;
  vec2 e = vec2(.004, 0.);
  vec3 n = normalize(vec3(map(pos + e.xyy).x, map(pos + e.yxy).x, map(pos + e.yyx).x) - h.x);
  float ao = clamp(map(pos + n * .16).x / .16, 0., 1.);
  vec3 body = vec3(0.);
  float shade = 1.;
  if (uKind == PHONES) {
    // without its shadow the chain looked like it was floating
    map(pos + normalize(vec3(-.5, .75, -.75)) * .06);
    shade = smoothstep(-.01, .07, tied);
    map(pos);
    body = onPhone;
    shade *= smoothstep(-.02, .05, tied) * .5 + .5;
  }
  float front = max(dot(n, -rd), 0.);
  float scuff = fbm(pos.xy * 3.1 + pos.z) * .6 + noise(pos.xy * 34.) * .4;

  vec3 amb = room(vec2(.5) + n.xy * .38), here = room(uv);
  vec3 c = vec3(.31, .185, .21) * (.75 + .4 * scuff);
  float mirror = .30;
  if (h.y == STEEL) { c = vec3(.30) * (.5 + scuff); mirror = 1.5; }
  if (h.y == CHROME) {
    // same trick as the letters, bands of light and dark that slide around
    float y = n.y + (fbm(pos.xy * 1.6 + uT * .15) - .5) * .9 + .15 * sin(n.x * 3. + uT * .6);
    float v = .05 + .8 * smoothstep(0., .22, y) * (1. - .6 * smoothstep(.3, .7, y)) + .4 * smoothstep(-.15, -.6, y);
    if (uKind == WATCH) v = v * .8 + .3;
    c = vec3(.30, .28, .28) * v * (uKind == CAT ? 1. : 1.5);
    mirror = 1.1 * v + .2;
  }
  if (h.y == DARK) { c = vec3(.018); mirror = .35; }
  if (h.y == KEYS) { c = vec3(.40, .33, .33) * (.7 + .4 * scuff); mirror = .3; }

  float key = max(dot(n, normalize(vec3(-.5, .75, -.55))), 0.);
  vec3 tint = (amb + here) * .5 + .02;
  vec3 col = c * (tint * 5. + .12) * (.3 + key * 1.5);
  col += amb * mirror * (.25 + .9 * pow(1. - front, 2.)) * (.5 + .6 * scuff);
  col += (tint * 2. + .10) * pow(max(dot(reflect(rd, n), normalize(vec3(-.4, .7, -.5))), 0.), 26.) * (h.y >= STEEL ? 1.1 : .5);

  if (uKind == CAT && h.y == CHROME) {
    vec3 f = pos / 1.35;
    f.xz *= rot(-.35 * sign(uSpot.x) + .22 * sin(uWhen * 1.1));
    f.xy *= rot(.10 * sin(uWhen * .9));
    // blinks on "kitty"
    float shut = smoothstep(1.02, 1.10, uWhen) * smoothstep(1.32, 1.20, uWhen);
    float in_ = eye(f.xy, 1. - shut, slit) * step(f.z, -.1) * smoothstep(.15, .5, uWhen);
    col = mix(col, vec3(1.0, .70, .36) * (.75 + .4 * uBass) * slit, in_);
    vec2 nose = vec2(abs(f.x), f.y + .24);
    col *= 1. - .85 * step(f.z, -.5) * smoothstep(.01, -.01, max(nose.y - .035, nose.x * .8 - nose.y - .075));
  }

  vec3 cold = vec3(.565, .718, .749);
  if (h.y == SCREEN) {
    float roll = .75 + .25 * noise(vec2(pos.y * 5. - uT * 2., 1.));
    float on = uKind == MUTE ? .015 : (.30 + .12 * uBass + 1.3 * uRing) * roll;
    col = mix(vec3(.01), cold, on) * (.75 + .35 * front) * (1. + .9 * uRing);
  } else if (uKind == PHONES) {
    // light from the screens falling on the keys
    vec3 l = vec3(0., .47, -.62) - body;
    col += cold * (c * 5. + .02) * max(dot(n, normalize(l)), 0.) / (1. + dot(l, l) * 2.2) * (.35 + 1.9 * uRing);
  }
  if (uKind == PHONES && h.y < STEEL) col *= mix(.22, 1., shade);
  if (uKind == WATCH) col *= 2.1;
  col *= .35 + .65 * ao;
  if (uKind == MUTE) col *= smoothstep(-1.3, 1.6, pos.y + 1.2 * uShow - .6) * .8;

  float a = smoothstep(.0, .25, uShow * 1.3 - noise(vec2(p.x * 14., p.y * 3.)) * .3);
  o = vec4(col, 1.) * a + o * (1. - a);
}
`;
