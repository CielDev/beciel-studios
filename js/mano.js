import { sub, add, dot, unit, cross, ease, swing, sheet, blank } from './formas.js';

const { min, max, abs, hypot, ceil, sin, cos, PI } = Math;

// your left hand, with the phone lying in it. everything measured from the middle of the phone
const WRIST = [-1.76, -1.36, -.44], ELBOW = [-3.7, -3.02, -.75];
export const MCP = [-.93, -.80, .10], IP = [-.70, -.30, .47], TIP = [-.27, -.27, .36];
const FINGERS = [
  { y: .20, r: .160, knee: [-.62, -.30, -.60] }, { y: -.13, r: .168, knee: [-.52, -.58, -.64] },
  { y: -.46, r: .160, knee: [-.50, -.88, -.62] }, { y: -.76, r: .138, knee: [-.55, -1.14, -.56] },
];
for (const f of FINGERS) {
  f.pip = [.36, f.y - .09, -.62];
  f.dip = [.90, f.y - .02, .05];
  f.tip = [.660, f.y + .035, .270];
}

const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * .25;
};

// thick line, a different size at each end
function bone(p, a, b, ra, rb) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2];
  const t = max(0, min(1, (px * x + py * y + pz * z) / (x * x + y * y + z * z)));
  return hypot(px - x * t, py - y * t, pz - z * t) - (ra + (rb - ra) * t);
}

function phone([x, y, z]) {
  const a = abs(x) - .50, b = abs(y) - 1.18, c = abs(z) - .05;
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - .12;
}

const side = unit([ELBOW[1] - WRIST[1], WRIST[0] - ELBOW[0], 0]), low = add(WRIST, side, .15), high = add(WRIST, side, -.15);
const heel = [-1.42, -1.16, -.30], pad = add(IP, sub(TIP, IP), .72);

function skin(p) {
  // two bones in the arm, thats why wrists are flat
  let d = smin(bone(p, high, add(ELBOW, side, -.22), .285, .42), bone(p, low, add(ELBOW, side, .22), .285, .42), .22);
  for (const f of FINGERS) d = smin(d, bone(p, add(WRIST, side, (f.y + .15) * -.22), f.knee, .27, .225), .16);
  d = smin(d, bone(p, heel, MCP, .355, .272), .20);
  d = smin(d, bone(p, WRIST, [-.78, -1.27, -.46], .30, .30), .18);
  let t = bone(p, MCP, IP, .235, .178);
  t = smin(t, bone(p, IP, TIP, .182, .135), .05);
  t = smin(t, hypot(p[0] - pad[0], p[1] - pad[1], (p[2] - pad[2] + .02) * 1.15) - .160, .08);
  d = smin(d, t, .10);
  let all = 9;
  for (const f of FINGERS) {
    let q = smin(bone(p, f.knee, f.pip, f.r * 1.2, f.r * 1.08), bone(p, f.pip, f.dip, f.r * 1.08, f.r * .96), .06);
    q = smin(q, bone(p, f.dip, f.tip, f.r * .97, f.r * .82), .04);
    all = min(all, q);
  }
  d = smin(d, all, .07);
  // the flesh gives where the plastic is
  return -smin(-d, phone(p) - .004, .05);
}

const slope = (f, p, e = .006) => unit([0, 1, 2].map(k => {
  const a = [...p], b = [...p];
  a[k] += e;
  b[k] -= e;
  return f(a) - f(b);
}));

// a skin over whatever the function says is inside
function wrap(f, lo, hi, cell) {
  const n = lo.map((v, k) => ceil((hi[k] - v) / cell) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), spot = new Int32Array(nx * ny * nz).fill(-1), pts = [], quads = [];
  const id = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) val[id(x, y, z)] = f([lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell]);
  const step = [1, nx, nx * ny];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const sum = [0, 0, 0], o = id(x, y, z);
    let many = 0;
    for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) if (!(c >> ax & 1)) {
      const a = o + (c & 1) * step[0] + (c >> 1 & 1) * step[1] + (c >> 2) * step[2], va = val[a], vb = val[a + step[ax]];
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      for (let k = 0; k < 3; k++) sum[k] += (c >> k & 1) + (k === ax ? t : 0);
      many++;
    }
    if (many) {
      spot[o] = pts.length;
      pts.push([x, y, z].map((v, k) => lo[k] + (v + sum[k] / many) * cell));
    }
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const o = id(x, y, z);
    for (let ax = 0; ax < 3; ax++) if (val[o] < 0 !== val[o + step[ax]] < 0) {
      const u = step[(ax + 1) % 3], w = step[(ax + 2) % 3], q = [o, o - u, o - u - w, o - w].map(k => spot[k]);
      if (q.every(k => k >= 0)) quads.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  return { pts, quads };
}

const long = sub(IP, MCP), last = sub(TIP, IP);
const pull = p => {
  const near = ease((.13 - min(bone(p, MCP, IP, .235, .178), bone(p, IP, TIP, .182, .135))) / .10);
  const a = dot(sub(p, MCP), long) / dot(long, long), b = dot(sub(p, IP), last) / dot(last, last);
  return [ease((a + .30) / .60) * near, ease((b + .24) / .48) * near];
};

export function hand() {
  const { pts, quads } = wrap(skin, [-3.6, -2.7, -1.15], [1.15, .72, .80], .05), m = { v: [], i: quads }, all = p => min(skin(p), phone(p));
  for (const p of pts) {
    const n = slope(skin, p);
    let dark = 0;
    // whats close by takes light away
    for (const h of [.05, .12, .24, .42]) dark += max(0, h - all(add(p, n, h))) / h * .30;
    m.v.push(...p, ...n, 0, 0, max(.12, 1 - dark), ...pull(p));
  }
  return m;
}

// a nail with a bit of a curve. x across, y to the tip, z out
export const nail = () => sheet(blank(), 10, 12, (a, b) => {
  const x = a * 2 - 1, y = b * 2 - 1, w = 1 - .22 * max(0, y) ** 2 - .10 * max(0, -y) ** 3, end = y > 0 ? 1 - .30 * x * x * y : 1 - .20 * x * x;
  return [x * w * .105, y * end * .135, -.034 * x * x - .016 * y * y + .010];
});

const frame = (from, to, up) => {
  const y = unit(sub(to, from)), x = unit(cross(y, up)), z = cross(x, y);
  return { x, y, z };
};

// where the nails go: [turn, spot, whose bone]
export function nails() {
  const out = [], put = (a, b, up, r, along, who, size) => {
    const f = frame(a, b, up), c = add(add(a, sub(b, a), along), f.z, r);
    out.push({ ...f, o: c, who, size });
  };
  put(IP, TIP, [-.28, .55, .80], .156, .80, 2, 1.0);
  for (const f of FINGERS) put(f.dip, f.tip, [.62, .05, .78], f.r * .87, .88, 0, f.r / .165 * .98);
  return out;
}

// rings: around which bone and how far along
export function rings() {
  const thumb = frame(MCP, IP, [0, 0, 1]), f = FINGERS[1], mid = frame(f.pip, f.dip, [1, 0, 0]);
  return [
    { ...thumb, o: add(MCP, long, .46), who: 1, size: .222 },
    { ...thumb, o: add(MCP, long, .62), who: 1, size: .212 },
    { ...mid, o: add(f.pip, sub(f.dip, f.pip), .78), who: 0, size: f.r * 1.02 },
  ];
}

export const ring = () => sheet(blank(), 40, 10, (a, b) => {
  const t = a * PI * 2, s = b * PI * 2;
  // y is along the finger
  return [cos(t) * (1 + .13 * cos(s)), sin(s) * .20, sin(t) * (1 + .13 * cos(s))];
});

// links lying round the wrist, a bit loose
export function bracelet() {
  const y = unit(sub(ELBOW, WRIST)), z = [0, 0, 1], x = unit(cross(y, z)), up = cross(x, y), out = [], N = 22, c = add(WRIST, y, .10);
  for (let k = 0; k < N; k++) {
    const t = k / N * PI * 2, dir = add(x.map(v => v * cos(t)), up, sin(t));
    // push out until its off the skin
    let r = .2, p = c;
    for (let q = 0; q < 24; q++) {
      p = add(c, dir, r);
      const d = skin(p) - .055;
      if (abs(d) < .004) break;
      r -= d;
    }
    p = add(p, y, -.05 * sin(t));
    out.push(p);
  }
  return out;
}

const L1 = hypot(...long), L2 = hypot(...last), d1 = unit(long), d2 = unit(last), POLE = unit([-.55, .45, .70]);
// bends the thumb until the tip is there
export function reach(to) {
  const v = sub(to, MCP), l = hypot(...v), D = min(l, L1 + L2 - .012), dir = unit(v), a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(max(0, L1 * L1 - a * a));
  // too far for the thumb alone, the whole base goes with it
  const from = add(MCP, dir, min(l - D, .30)), out = unit(add(POLE, dir, -dot(POLE, dir))), knee = add(add(from, dir, a), out, h), tip = add(from, dir, D);
  return [swing(d1, unit(sub(knee, MCP)), MCP, from), swing(d2, unit(sub(tip, knee)), IP, knee)];
}

// wrinkles where it bends: [where, along what, how far they reach, lines]
export function creases() {
  const v = a => `vec3(${a.map(q => q.toFixed(4)).join()})`, up = unit(add(d1, d2)), arm = unit(sub(ELBOW, WRIST));
  const all = [[IP, up, .30, [-.030, .008, .034]], [add(WRIST, arm, -.10), arm, .60, [0, .07]], ...FINGERS.map(f => [f.dip, unit(sub(f.tip, f.pip)), .26, [-.02, .02]])];
  return `float lines(vec3 p) {
  float k = 0., s, w;
  vec3 d;
` + all.map(([o, d, far, at]) => `  d = p - ${v(o)};
  s = dot(d, ${v(d)}) + (noise(p.xy * 9. + p.z * 6.) - .5) * .022;
  w = smoothstep(${far.toFixed(2)}, ${(far * .55).toFixed(2)}, length(d));
` + at.map(q => `  k = max(k, w * smoothstep(.016, .0, abs(s - ${q.toFixed(3)})));`).join('\n')).join('\n') + `
  return k;
}`;
}
