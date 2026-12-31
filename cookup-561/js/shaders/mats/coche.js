export const head = `
// tilts the normal with the slope of something painted on the surface
vec3 cocheBump(vec3 n, vec2 dh, vec2 q, float k) {
  vec3 px = dFdx(vPos), py = dFdy(vPos), a = cross(py, n), b = cross(n, px);
  float det = dot(px, a), hx = dot(dh, dFdx(q)), hy = dot(dh, dFdy(q));
  return normalize(abs(det) * n - k * sign(det) * (hx * a + hy * b));
}

vec2 cochePlane() {
  vec3 a = abs(vOwnN);
  return a.x > a.y && a.x > a.z ? vOwn.zy : a.y > a.z ? vOwn.xz : vOwn.xy;
}

// starts bottom left and goes round like a clock
vec2 cocheDial(vec2 q, float v) {
  float a = fract(atan(-q.x, -q.y) / 6.2832), l = length(q), k = (a - .12) / .76 * 8.;
  float near = abs(fract(k + .5) - .5), small = abs(fract(k * 5. + .5) - .5) / 5.;
  float ink = smoothstep(.07, .04, near) * step(.66, l) * step(l, .90) + smoothstep(.03, .015, small) * step(.80, l) * step(l, .90);
  ink += .8 * step(.55, hash(floor(q * 24.))) * step(.40, l) * step(l, .58) * smoothstep(.18, .14, near);
  float t = (.12 + v * .76) * 6.2832, along = dot(q, -vec2(sin(t), cos(t)));
  float hand = smoothstep(.055, .03, abs(q.x * cos(t) - q.y * sin(t)) + .02 * along) * step(-.12, along) * step(along, .80);
  return vec2(ink * step(.10, a) * step(a, .90), hand);
}

// 3 by 5 letters, one number each
const int COCHE_ID[6] = int[6](27566, 31143, 31015, 29847, 31143, 18727);
float cochePlate(vec2 q) {
  vec2 g = vec2((q.x + .80) / 1.6 * 24., (.62 - q.y) / 1.24 * 5.);
  if (g.x < 0. || g.x >= 24. || g.y < 0. || g.y >= 5.) return 0.;
  int k = int(g.x) / 4, x = int(g.x) % 4;
  return x > 2 ? 0. : float((COCHE_ID[k] >> (14 - int(g.y) * 3 - x)) & 1);
}

// the street from inside a drop
vec3 cocheStreet(vec2 q) {
  vec2 g = q * vec2(5., 4.) + vec2(0., uT * .12), f = fract(g) - .5;
  return COLD * (.05 + 1.1 * step(.55, hash(floor(g))) * smoothstep(.40, .15, length(f)) + .25 * smoothstep(-.2, .6, q.y));
}

// drops that run and stop and run. where you are inside one, and how much drop there is
vec3 cocheRun(vec2 q, vec2 size, float seed) {
  float col = floor(q.x / size.x), h = hash(vec2(col, seed));
  q.y += uT * (.045 + .06 * h) + h * 3.;
  vec2 id = vec2(col, floor(q.y / size.y)), c = fract(q / size) - .5;
  float k = hash(id + seed);
  if (k < .20) return vec3(0.);
  float ph = fract(uT * .22 + k * 9.), y = .32 - .62 * smoothstep(0., .75, ph) * smoothstep(1., .92, ph);
  float x = (k - .60) * .7 + sin(c.y * 7. + k * 40.) * .10;
  vec2 r = (c - vec2(x, y)) * size / (size.x * vec2(.24, .32) * (.7 + .6 * h));
  float in_ = smoothstep(1., .7, length(r));
  // the way it came down stays wet, with beads
  float up = step(y, c.y) * smoothstep(.5, y, c.y), row = c.y * 11.;
  vec2 b = vec2((c.x - x) * 10., fract(row) * 2. - 1.);
  float bead = up * smoothstep(.9, .5, length(b)) * step(.4, hash(vec2(floor(row), k)));
  return vec3(mix(b * bead, r, in_), max(max(in_, bead * .9), up * smoothstep(1., .4, abs(b.x)) * .28));
}
`;

export const mats = `if (m == 35) {
    vec2 q = vMat > 35.25 ? vOwn.xz * .62 : vMat > 35.1 ? vOwn.xy : cochePlane(), g = vec2(q.x + q.y * .8, q.x - q.y * .8) / .062, f = fract(g) - .5;
    // every diamond is a cushion, steep next to the thread and flat on top
    vec2 e = f * 2., sl = -pow(abs(e), vec2(3.)) * sign(e);
    float gap = min(.5 - abs(f.x), .5 - abs(f.y)), wide = max(fwidth(q.x), fwidth(q.y)) / .062 + 1e-4, fine = smoothstep(.45, .12, wide);
    n = cocheBump(n, vec2(sl.x + sl.y, (sl.x - sl.y) * .8), q, 1.15 * fine);
    r = reflect(-v, n);
    face = max(dot(n, v), 0.);
    float grain = noise(q * 900.), along = abs(f.x) > abs(f.y) ? g.y : g.x;
    float thread = smoothstep(.030 + wide * .5, .018, gap) * smoothstep(.10, .20, abs(fract(along * 5.) - .5)) * fine;
    c = vec3(.030, .032, .035) * (.75 + .5 * grain) * (.35 + .65 * smoothstep(0., .16, gap));
    c = mix(c, vec3(.20, .205, .21), thread * .75);
    shine = (.62 + .25 * grain) * smoothstep(.0, .12, gap) * (1. - thread);
    tight = 13.;
  } else if (m == 36) {
    if (vMat > 36.2) {
      c = vec3(.26, .265, .27) * smoothstep(.10, .22, abs(fract((vOwn.x + vOwn.y + vOwn.z) * 62.) - .5));
      shine = .05;
    } else {
      vec2 q = cochePlane();
      float a = noise(q * 420.), b = noise(q * 38.);
      n = normalize(n + (vec3(noise(q * 300. + 3.), noise(q * 300. + 11.), a) - .5) * .10);
      r = reflect(-v, n);
      c = vec3(.026, .028, .031) * (.7 + .4 * a + .3 * b);
      shine = .42 * (.7 + .5 * b);
      tight = 11.;
    }
  } else if (m == 37) {
    int id = int(vMore.x + .5);
    vec2 q = vOwn.xy;
    c = vec3(.012);
    if (id == 0) {
      float l = length(q);
      if (l > 1.) discard;
      vec2 d = cocheDial(q, vMore.y);
      glow = vec3(.62, .72, .76) * (d.x * 1.1 + .10 * smoothstep(1., .55, l) + .18 * smoothstep(.07, .0, abs(l - .95)));
      glow = mix(glow, vec3(1.04, .68, .75), d.y);
      glow = mix(glow, vec3(.03), smoothstep(.14, .11, l));
      shine = .5;
    } else if (id == 1) {
      vec2 g = vec2((q.x + .62) / 1.24 * 18., (q.y + .72) / 1.44 * 8.), k = fract(g);
      float bar = floor(g.x), in_ = step(0., g.x) * step(g.x, 18.) * step(0., g.y) * step(g.y, 8.);
      float h = 8. * (.10 + (.30 + .85 * uBass) * abs(sin(uT * 6. + bar * 1.9)) * (.45 + .55 * abs(sin(uT * 2.7 + bar * .8))) + .45 * uKick * exp(-bar * .25));
      float cell = step(.16, k.x) * step(.22, k.y) * in_;
      glow = mix(vec3(.50, .62, .67), vec3(.85, .50, .58), smoothstep(5., 7., g.y)) * cell * (.05 + step(floor(g.y), h)) * 1.15;
      // the numbers at the sides, too small to read
      vec2 s = vec2(abs(q.x) - .80, q.y), at = floor(s * vec2(30., 7.));
      glow += vec3(.55, .66, .70) * step(abs(s.x), .13) * step(abs(s.y), .72) * step(.5, hash(at + sign(q.x) * 9. + floor(uT * 1.5) * step(at.y, -2.))) * .7;
      glow += vec3(.02, .028, .031) + vec3(.30, .36, .38) * step(.93, max(abs(q.x) + .045, abs(q.y)));
      shine = .7;
      tight = 60.;
    } else if (id == 2) {
      vec2 g = vec2((q.x + 1.) * 4., (q.y + 1.) * .5), f = abs(fract(g) - .5);
      float key = step(f.x, .42) * step(f.y, .36);
      c = vec3(.055) * key;
      n = normalize(n + vec3(0., (fract(g.y) - .5) * .7, 0.) * key);
      r = reflect(-v, n);
      glow = vec3(.50, .60, .64) * key * step(f.x, .20) * step(f.y, .10) * step(.3, hash(floor(vec2(g.x * 14., g.y * 9.)))) * (.8 + uKick);
      shine = .5;
    } else if (id == 3) {
      c = mix(vec3(.30, .31, .31), vec3(.02), max(cochePlate(q), step(.93, max(abs(q.x) + .05, abs(q.y)))));
      glow = c * (.75 + .2 * uKick) * smoothstep(1.8, .2, length(q - vec2(0., 1.)));
    } else if (id == 4) {
      float l = length(q);
      if (l > 1.) discard;
      vec2 f = fract(q * 6.) - .5;
      glow = vec3(.95, .075, .06) * (.45 + .9 * smoothstep(.75, .1, l)) * (.75 + .5 * smoothstep(.5, .1, length(f))) + vec3(.6, .3, .28) * smoothstep(.45, .0, l);
      glow *= vMore.y;
      shine = .6;
    } else if (id == 7) {
      // the reflection is under this, the holes are the puddles
      vec2 at = vec2(vPos.x, vPos.z + vMore.y);
      float pool = smoothstep(.40, .62, noise(at * vec2(.8, .35)) * .7 + .3 * noise(at * vec2(3., 1.4)));
      float line = step(abs(abs(at.x - .55) - 2.1), .07) * step(.45, fract(at.y / 5.)) * step(.25, noise(at * 14.));
      if (uCut.y != 0. || hash(gl_FragCoord.xy) < pool * .75 + .22 - line * .6) discard;
      c = mix(vec3(.030, .033, .035) * (.5 + noise(at * 30.)), vec3(.30), line);
      glow = vec3(.10, .11, .115) * line;
      shine = .25;
    } else if (id == 5) {
      vec3 on = abs(vOwnN);
      bool back = vSize.y < 1.;
      vec2 w = (on.x > .5 ? vOwn.zy * vSize.zy : vOwn.xy * vSize.xy) / vec2(.62, .80) + vMore.z * vec2(31., 17.);
      // the rear window, small in the mirror
      if (back) w = q * vec2(4., 1.) + vec2(.3 + uT * .05, 3.5);
      vec2 k = floor(w), f = abs(fract(w) - .5);
      // the lens is on the drops so windows are only soft squares
      float s = smoothstep(.60, .10, f.x) * smoothstep(.62, .12, f.y) * step(.66, hash(k)) * (.35 + .65 * hash(k + 7.));
      c = vec3(.030, .034, .037) * (.6 + .8 * noise(w * .3));
      glow = mix(vec3(.55, .64, .68), vec3(.66, .54, .50), step(.8, hash(k + 3.)) * .6) * s * (back ? .75 : vMore.y * .85) * step(on.y, .5);
      if (back) {
        s *= smoothstep(.5, .1, f.x) * smoothstep(.45, .1, f.y);
        glow = glow * s + vec3(.22, .25, .26) * step(.96, max(abs(q.x), abs(q.y) * .9 + .06));
        c *= .3;
      }
      shine = back ? .12 : .03;
    } else {
      float l = length(vOwn.xz), w = sin(l * 26. - uT * 14.) * exp(-l * 1.2) * (.12 + vMore.y * .6) + (noise(vOwn.xz * 5. + uT * .6) - .5) * .5;
      n = normalize(vec3(vOwn.x * w * .5, 1., vOwn.z * w * .5));
      r = reflect(-v, n);
      c = vec3(.235, .095, .135) * (.75 + .35 * noise(vOwn.xz * 4. - uT * .2)) * (1. - .35 * smoothstep(.8, 1., l));
      glow = c * .25;
      shine = .7;
      tight = 45.;
    }
  } else if (m == 38) {
    float a = atan(vOwn.y, vOwn.x), out_ = length(vOwn.xy) - .182, k = (length(vec2(out_, vOwn.z)) - .022) / .022;
    vec2 q = vec2(a * .182, atan(vOwn.z, out_) * .03) * 330.;
    // locks lean to one side, more at the tips
    q += vec2(3.4, 2.2) * k * k * (noise(q * .09) * 2. - .4) + uKick * k * .8;
    float h = hash(floor(q)) * (.55 + .45 * noise(q * .13 + 5.));
    if (h < k * .92 || length(fract(q) - .5) > .62 - .42 * k) discard;
    c = mix(vec3(.25, .225, .232), vec3(.36, .335, .34), noise(q * .10)) * (.12 + .95 * k * k + .15 * k);
    shine = .02;
  }`;

export const see = `if (m == 39) {
    float l = length(vOwn.xy);
    if (vMore.y > 2.5) {
      o = vec4(vec3(.50, .56, .60) * vMore.x * pow(max(0., 1. - l), 2.), 0.);
      return;
    }
    if (vMore.y > 1.5) {
      o = vec4(vec3(.55, .035, .03) * vMore.x * pow(max(0., 1. - l), 2.6), 0.);
      return;
    }
    if (vMore.y > .5) {
      vec3 b = mix(vec3(.50, .60, .64), vec3(.66, .50, .48), step(.78, vMore.z));
      o = vec4(b * vMore.x * smoothstep(1., .86, l) * (.30 + .30 * l * l * l) * smoothstep(2., 6., length(uEye - vPos)), 0.);
      return;
    }
    bool side = abs(vOwnN.x) > .7;
    vec2 q = side ? vOwn.zy : vec2(vOwn.x, (vOwn.y - .84) * .92);
    vec3 a = cocheRun(q, vec2(.075, .36), 1.), b = cocheRun(q + 7.3, vec2(.040, .21), 5.), d = a.z > b.z ? a : b;
    vec2 g = q / .021, id = floor(g), at = fract(g) - .5 - (vec2(hash(id), hash(id + 9.)) - .5) * .7;
    float size = hash(id + 3.), still = smoothstep(1., .6, length(at) / (.06 + .19 * size * size)) * step(.30, size) * smoothstep(1., .8, fract(size * 7. + uT * .06));
    if (still > d.z) d = vec3(at / (.06 + .19 * size * size), still);
    float in_ = smoothstep(.5, .9, d.z);
    // a drop is a tiny lens, the street is upside down in it
    vec3 k = cocheStreet(q * .8 - d.xy * vec2(.22, .30)) * vMore.x * (1. - .6 * min(length(d.xy), 1.));
    k += COLD * in_ * (.55 * smoothstep(.2, 1., -d.y) * vMore.x + .9 * smoothstep(.35, .1, length(d.xy - vec2(-.3, .35))));
    vec3 haze = COLD * .035 * (1. + uKick * .4);
    o = vec4(mix(haze, k, in_) + COLD * .05 * d.z * (1. - in_) * (1. + 2. * vMore.x), mix(.05 + .05 * noise(q * 6.), .72, in_));
    if (side) o *= .55;
    return;
  }`;
