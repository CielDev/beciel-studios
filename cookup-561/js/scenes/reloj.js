import { shapes, blank, sheet, face, join } from '../mesh.js';
import { place, mul } from '../stage.js';
import { sin, cos, abs, min, max, floor, PI, hypot, atan2, rnd, ease, mix, path, pile, chain } from './kit.js';

const PLATE = 45, WHEEL = 46, BLUE = 47, RUBY = 48, STEEL = 49, TAU = PI * 2;

const polar = (a, r) => [cos(a) * r, sin(a) * r];
const next = ([x, y], a, d) => [x + cos(a) * d, y + sin(a) * d];
const disc = (x, y, cx, cy, r) => hypot(x - cx, y - cy) - r;
const arm = (x, y, [ax, ay], [bx, by], ra, rb = ra) => {
  const dx = bx - ax, dy = by - ay, k = min(1, max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return hypot(x - ax - dx * k, y - ay - dy * k) - mix(ra, rb, k);
};
const melt = (a, b, k) => min(a, b) - max(k - abs(a - b), 0) ** 2 / k / 4;

// cuts a flat piece out of metal. d says how far a point is from the edge, minus is inside
function saw(d, [cx, cy, half], n, z0, z1, bev, mat, m = blank()) {
  const st = half * 2 / n, at = k => k * st - half, g = [];
  for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) g.push(d(cx + at(a), cy + at(b)) + bev);
  const both = pts => {
    for (const z of [z0, z1]) {
      const base = m.v.length / 7;
      for (const [x, y] of pts) m.v.push(x, y, z, 0, 0, z === z0 ? -1 : 1, mat);
      for (let k = 2; k < pts.length; k++) m.i.push(base, base + k - 1, base + k);
    }
  };
  const skirt = (...ends) => {
    const base = m.v.length / 7, e = 1e-4, s = .7071;
    for (const [x, y] of ends) {
      let u = d(x + e, y) - d(x - e, y), v = d(x, y + e) - d(x, y - e);
      const l = hypot(u, v) || 1, ox = x + (u /= l) * bev, oy = y + (v /= l) * bev;
      m.v.push(x, y, z0, u * s, v * s, -s, mat, ox, oy, z0 + bev, u * s, v * s, -s, mat);
      m.v.push(ox, oy, z0 + bev, u, v, 0, mat, ox, oy, z1, u, v, 0, mat);
    }
    m.i.push(...[0, 1, 4, 1, 5, 4, 2, 3, 6, 3, 7, 6].map(k => k + base));
  };
  for (let b = 0; b < n; b++) {
    const y0 = cy + at(b), y1 = y0 + st;
    let run = -1;
    for (let a = 0; a <= n; a++) {
      const k = b * (n + 1) + a, v = a < n ? [g[k], g[k + 1], g[k + n + 2], g[k + n + 1]] : [], many = v.filter(q => q < 0).length;
      if (many === 4) {
        if (run < 0) run = a;
        continue;
      }
      const x0 = cx + at(a);
      if (run >= 0) both([[cx + at(run), y0], [x0, y0], [x0, y1], [cx + at(run), y1]]);
      run = -1;
      if (!many) continue;
      const c = [[x0, y0], [x0 + st, y0], [x0 + st, y1], [x0, y1]], pts = [], edge = [];
      c.forEach((p, q) => {
        const w = (q + 1) % 4, f = v[q] / (v[q] - v[w]);
        if (v[q] < 0) pts.push(p);
        if (v[q] < 0 === v[w] < 0) return;
        edge.push([mix(p[0], c[w][0], f), mix(p[1], c[w][1], f)]);
        pts.push(edge[edge.length - 1]);
      });
      both(pts);
      for (let q = 0; q + 1 < edge.length; q += 2) skirt(edge[q], edge[q + 1]);
    }
  }
  return m;
}

function turned(line, mat, n = 28, m = blank()) {
  for (let k = 0; k + 1 < line.length; k++) {
    const [r0, z0] = line[k], [r1, z1] = line[k + 1];
    sheet(m, n, 1, mat, (a, b) => {
      const t = a * TAU, r = b ? r1 : r0;
      return [[cos(t) * r, sin(t) * r, b ? z1 : z0], [cos(t) * (z1 - z0), sin(t) * (z1 - z0), r0 - r1]];
    });
  }
  return m;
}

// straight sides and a pointed arch on top. pinions have thinner round leaves so there is air between them
function teeth(n, mod, leaf) {
  const r = n * mod / 2, h = leaf ? .19 : .235, low = r - mod * (leaf ? 1.65 : 1.2), pts = [];
  const go = (u, q) => pts.push(polar(u * TAU / n, q));
  for (let k = 0; k < n; k++) {
    go(k - .5, low);
    go(k - h - .03, low + mod * .1);
    for (let q = -4; q <= 4; q++) {
      const x = 1 - abs(q) / 4, a = x * PI / 2;
      const wide = leaf ? cos(a) : 1 - .88 * x ** 1.7, high = leaf ? sin(a) * .8 : x * 1.3;
      if (q || !leaf) go(k + (q < 0 ? -1 : 1) * h * wide, r + mod * high);
      if (!q && !leaf) go(k - h * wide, r + mod * high);
    }
    go(k + h + .03, low + mod * .1);
  }
  return pts;
}

function rim(pts, hole, z0, z1, ch, mat, m = blank()) {
  const n = pts.length, inner = pts.map(([x, y]) => polar(atan2(y, x), hole));
  const small = pts.map(([x, y], k) => {
    const a = pts[(k + n - 1) % n], b = pts[(k + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1;
    return [x - dy / l * ch, y + dx / l * ch];
  });
  for (let k = 0; k < n; k++) {
    const q = (k + 1) % n, wall = (a, z, b, w) => face(m, [[...a[k], z], [...a[q], z], [...b[q], w], [...b[k], w]], mat);
    wall(small, z0, inner, z0);
    wall(small, z0, pts, z0 + ch);
    wall(pts, z0 + ch, pts, z1 - ch);
    wall(small, z1, pts, z1 - ch);
    wall(small, z1, inner, z1);
    if (hole) wall(inner, z0, inner, z1);
  }
  return m;
}

function wheel([n, mod], spokes, fat = .02, mat = WHEEL) {
  const r = n * mod / 2, hole = r * .9 - mod * 1.2, m = rim(teeth(n, mod), hole, -fat, fat, mod * .16, mat);
  saw((x, y) => {
    const l = hypot(x, y);
    let q = l - r * .20;
    for (let k = 0; k < spokes; k++) q = melt(q, arm(x, y, [0, 0], polar(k / spokes * TAU, r), r * .075, r * .05), r * .13);
    return max(melt(q, hole - l, r * .13), l - hole - mod * .4);
  }, [0, 0, hole + .02], 84, -fat * .8, fat * .8, fat * .35, mat, m);
  return turned([[0, -fat * 1.7], [r * .11, -fat * 1.7], [r * .13, -fat * 1.2], [r * .13, fat * 1.2]], STEEL, 24, m);
}
const pinion = ([n, mod]) => rim(teeth(n, mod, 1), 0, -.07, .07, mod * .16, STEEL);

function ribbon(at, n, thick, z0, z1, mat, m = blank()) {
  const w = thick / 2;
  for (const s of [-1, 1]) {
    sheet(m, n, 1, mat, (a, b) => {
      const [x, y] = at(a), k = 1 + w * s / hypot(x, y);
      return [[x * k, y * k, b ? z1 : z0], [x * s, y * s, 0]];
    });
    sheet(m, n, 1, mat, (a, b) => {
      const [x, y] = at(a), k = 1 + (b * 2 - 1) * w / hypot(x, y);
      return [[x * k, y * k, s < 0 ? z0 : z1], [0, 0, s]];
    });
  }
  return m;
}

// teeth and size of a tooth. two that touch have the same size of tooth, and sit as far apart as both radiuses
const T = { barrel: [66, .0155], centre: [56, .014], third: [54, .0125], fourth: [52, .012], ratchet: [24, .0166], crown: [30, .0166], small: [14, .0166] };
const L = { centre: [12, .0155], third: [12, .014], fourth: [12, .0125], escape: [10, .012] };
const cannon = [12, .00833], minute = [36, .00833], leaf = [12, .00667], hour = [48, .00667];
const apart = (a, b) => (a[0] * a[1] + b[0] * b[1]) / 2;

const ESC = .24, GAP = ESC / cos(PI / 6), PIN = .07, LEVER = .37, STONE = .15, TOOTH = TAU / 15;
const SWING = atan2(PIN * sin(.6), LEVER - PIN * cos(.6));

const O = [0, 0], B = [.53, -.64], E = [B[0] - GAP - LEVER, B[1]], A = [E[0] + GAP, E[1]];
const F = next(E, 2.62, apart(T.fourth, L.escape));
const H = (() => {
  const ra = apart(T.centre, L.third), rb = apart(T.third, L.fourth), d = hypot(...F), k = (ra * ra - rb * rb + d * d) / 2 / d, h = Math.sqrt(ra * ra - k * k);
  return [(F[0] * k + F[1] * h) / d, (F[1] * k - F[0] * h) / d];
})();
const G = next(O, 1.32, apart(T.barrel, L.centre)), C = next(G, -.21, apart(T.ratchet, T.crown)), D = next(C, -1.22, apart(T.crown, T.small)), M = next(O, .5, apart(cannon, minute));
const PIVOTS = [O, H, F, E, G, C, B];
const Z = { cock: .20, hair: .345, wind: .405, balance: .43, esc: .56, fourth: .70, centre: .82, plate: .98 };

// angle the second one needs so its teeth fall in the gaps of the first
const mesh = (a, [na], pa, [nb], pb) => {
  const w = atan2(pb[1] - pa[1], pb[0] - pa[0]);
  return w + PI - TAU / nb * (.5 - (w - a) * na / TAU);
};

function escape() {
  const z = .017, on = ([a, r], k, h) => [...polar(a + k * TOOTH, r * ESC), h];
  // the tip leans forward and has a little heel, the front corner is at angle 0
  const front = [[0, .975], [-.012, .93], [-.035, .87], [-.06, .80], [-.07, .74]], back = [[-.058, 1.0], [-.075, .945], [-.115, .87], [-.18, .80], [-.27, .74]];
  const m = saw((x, y) => {
    const l = hypot(x, y);
    let q = l - .05;
    for (let k = 0; k < 4; k++) q = melt(q, arm(x, y, O, polar(k * PI / 2, .2), .013, .011), .03);
    return max(melt(q, .155 - l, .03), l - .182);
  }, [0, 0, .2], 90, -z * 1.05, z * 1.05, .005, STEEL);
  for (let k = 0; k < 15; k++) {
    for (let q = 0; q < 4; q++) {
      for (const h of [-z, z]) face(m, [on(front[q], k, h), on(front[q + 1], k, h), on(back[q + 1], k, h), on(back[q], k, h)], STEEL);
      for (const e of [front, back]) face(m, [on(e[q], k, -z), on(e[q + 1], k, -z), on(e[q + 1], k, z), on(e[q], k, z)], STEEL);
    }
    face(m, [on(front[0], k, -z), on(back[0], k, -z), on(back[0], k, z), on(front[0], k, z)], STEEL);
  }
  return m;
}

function anchor() {
  const end = LEVER - PIN, sides = [-PI / 6, PI / 6], at = (a, r) => next([-GAP, 0], a, r);
  const m = saw((x, y) => {
    let q = min(disc(x, y, 0, 0, .042), arm(x, y, O, [end - .03, 0], .021, .013));
    for (const a of sides) q = melt(q, arm(x, y, O, at(a, ESC + .035), .022, .027), .03);
    q = melt(q, arm(x, y, [end - .022, -.022], [end - .022, .022], .016), .02);
    for (const w of [-1, 1]) q = min(q, arm(x, y, [end - .02, w * .027], [end + .018, w * .031], .013, .008));
    return max(q, -arm(x, y, [end - .012, 0], [LEVER, 0], .0145));
  }, [.09, 0, .27], 150, -.018, .018, .005, STEEL);
  for (const a of sides) {
    const p = [at(a - STONE / 2, ESC + .010), at(a + STONE / 2, ESC - .010), at(a + STONE / 2, ESC + .062), at(a - STONE / 2, ESC + .062)];
    for (const z of [-.027, .027]) face(m, p.map(q => [...q, z]), RUBY);
    p.forEach((q, k) => face(m, [[...q, -.027], [...p[(k + 1) % 4], -.027], [...p[(k + 1) % 4], .027], [...q, .027]], RUBY));
  }
  return m;
}

function balance() {
  const R = .355, m = saw((x, y) => {
    const l = hypot(x, y);
    let q = l - .05;
    for (let k = 0; k < 3; k++) q = melt(q, arm(x, y, O, polar(k * TAU / 3, R), .02, .015), .05);
    return max(melt(q, R - .045 - l, .05), l - R);
  }, [0, 0, R + .02], 170, -.026, .026, .008, WHEEL);
  for (let k = 0; k < 18; k++) {
    const t = (k + .5) / 18 * TAU, c = cos(t), s = sin(t), base = m.v.length / 7;
    const { v, i } = turned([[0, .035], [.011, .035], [.015, .031], [.015, .010], [.006, .010], [.006, -.01]], k % 3 ? WHEEL : BLUE, 12);
    for (let q = 0; q < v.length; q += 7) {
      const [x, y, z, a, b, w, mat] = v.slice(q, q + 7);
      m.v.push(c * (R + z) - s * x, s * (R + z) + c * x, y, c * w - s * a, s * w + c * a, b, mat);
    }
    m.i.push(...i.map(q => q + base));
  }
  turned([[0, .055], [.085, .055], [.088, .06], [.088, .078], [.085, .083], [0, .083]], STEEL, 36, m);
  join(m, turned([[.0115, .08], [.0115, .155], [0, .155]], RUBY, 12), ([x, y, z]) => [x - PIN, y, z]);
  return turned([[.028, -.10], [.028, -.02], [.034, -.02]], STEEL, 20, m);
}

function barrel() {
  const m = rim(teeth(...T.barrel), .44, .07, .12, .0025, WHEEL);
  turned([[.44, .07], [.44, -.10], [.452, -.108], [.468, -.108], [.474, -.10], [.474, .07]], WHEEL, 80, m);
  turned([[0, .085], [.45, .085]], BLUE, 60, m);
  saw((x, y) => {
    const l = hypot(x, y);
    let q = l - .085;
    for (let k = 0; k < 5; k++) q = melt(q, arm(x, y, polar(k * TAU / 5, .05), polar(k * TAU / 5 + .5, .45), .017, .013), .05);
    return max(melt(q, .405 - l, .04), l - .455);
  }, [0, 0, .47], 130, -.115, -.095, .006, WHEEL, m);
  // half wound: tight by the wall, tight by the middle, loose in between
  return ribbon(u => polar(u * TAU * 11, .085 + .345 * (u - .62 * sin(u * TAU) / TAU)), 640, .0085, -.085, .07, STEEL, m);
}

const HAIRS = 33, WIND = 2.1;

const band = (x, y, mid, wide) => {
  const a = atan2(y, x) - mid;
  return max(abs(hypot(x, y) - 1.2) - .12, abs(atan2(sin(a), cos(a))) - wide);
};
const bridges = [
  (x, y) => {
    let q = melt(band(x, y, 1.62, 1.13), arm(x, y, polar(1.95, 1.1), G, .085, .062), .10);
    q = melt(q, arm(x, y, G, O, .05, .075), .07);
    q = melt(q, arm(x, y, polar(.52, 1.12), C, .07, .06), .08);
    q = melt(q, arm(x, y, [-.52, .66], polar(2.3, 1.15), .17, .14), .14);
    return max(q, -disc(x, y, -.52, .66, .085));
  },
  (x, y) => {
    let q = band(x, y, 3.88, .84);
    for (const [a, p] of [[3.18, H], [3.86, F], [4.44, E]]) q = melt(q, arm(x, y, polar(a, 1.12), p, .075, .055), .1);
    return q;
  },
  (x, y) => melt(band(x, y, -.80, .34), arm(x, y, polar(-.84, 1.14), B, .095, .062), .12),
];
const feet = [1.02, 1.62, 2.62, 3.2, 3.88, 4.55, -1.02, -.58, .6].map(a => polar(a, 1.19));

const bottom = (x, y) => {
  const l = hypot(x, y);
  let q = max(1.09 - l, l - 1.36);
  for (const [a, p] of [[3.18, H], [3.86, F], [4.5, E], [-.8, B], [1.95, G], [.52, C], [2.6, O]]) q = melt(q, arm(x, y, polar(a, 1.15), p, .07, .05), .09);
  for (const [a, b] of [[H, O], [G, C], [E, A], [A, B], [O, A]]) q = melt(q, arm(x, y, a, b, .045), .07);
  for (const [a, b] of [...PIVOTS, A]) q = melt(q, disc(x, y, a, b, .082), .05);
  return q;
};

const all = [0, 0, 1.38];
Object.assign(shapes, {
  rBottom: saw(bottom, all, 200, 0, .07, .014, PLATE),
  rBarrel: barrel(), rCentre: wheel(T.centre, 5), rThird: wheel(T.third, 5), rFourth: wheel(T.fourth, 4, .018), rEscape: escape(), rAnchor: anchor(), rBalance: balance(),
  rRatchet: wheel(T.ratchet, 6, .016, STEEL), rCrown: wheel(T.crown, 6, .016, STEEL), rSmall: wheel(T.small, 3, .016, STEEL),
  rCannon: pinion(cannon), rLeaf: pinion(leaf), rMinute: wheel(minute, 4, .008), rHour: wheel(hour, 4, .008),
  rPin1: pinion(L.centre), rPin2: pinion(L.third), rPin3: pinion(L.fourth), rPin4: pinion(L.escape),
  rScrew: turned([[0, .5], [.9, .5]], BLUE, 24, saw((x, y) => max(hypot(x, y) - 1, .17 - abs(y)), [0, 0, 1.05], 36, 0, 1, .16, BLUE)),
  rJewel: turned([[1.45, .5], [1.45, -.12], [1.36, -.2], [1.12, -.2], [1.02, -.05]], WHEEL, 30, turned([[1.03, 0], [.9, -.13], [.62, -.13], [.30, .10], [.2, .28], [0, .28]], RUBY, 30)),
  rAxle: turned([[0, -1], [.5, -1], [.55, -.9], [1, -.86], [1, .86], [.55, .9], [.5, 1]], STEEL, 16),
  rPost: turned([[1.25, -1], [1.25, -.85], [1, -.8], [1, .8], [1.25, .85], [1.25, 1]], STEEL, 20),
  rWall: turned([[1.31, 0], [1.29, .02], [1.29, .10], [1.31, .12], [1.31, .60], [1.29, .62], [1.29, .70], [1.36, .74]], PLATE, 90),
  rSmallBridge: saw((x, y) => melt(arm(x, y, [.02, -.25], [.02, .25], .034), disc(x, y, 0, 0, .05), .05), [0, 0, .32], 80, 0, .028, .006, PLATE),
  rClick: saw((x, y) => melt(disc(x, y, 0, 0, .045), arm(x, y, O, [.03, -.12], .035, .008), .03), [0, 0, .2], 70, -.016, .016, .005, BLUE),
});
bridges.forEach((d, k) => { shapes['rBridge' + k] = saw(d, all, 190, 0, .06, .013, PLATE); });
// nothing can bend once its built, so the hairspring is made in 33 positions
for (let k = 0; k < HAIRS; k++) {
  const a = (k / (HAIRS - 1) * 2 - 1) * WIND;
  shapes['rHair' + k] = ribbon(u => polar(-.74 - (1 - u) * (TAU * 6 - a), .036 + .185 * u - a * .011 * sin(u * PI)), 230, .0055, -.016, .016, BLUE);
}

// everything comes from the balance: it moves the fork, the fork lets half a tooth go and the rest follows
function going(s, kick) {
  const b = s * 4.5 + .1, n = floor(b), swing = (2 + .1 * kick) * cos(PI * b);
  const fork = abs(swing) > .6 ? -Math.sign(swing) * SWING : atan2(-PIN * sin(swing), LEVER - PIN * cos(swing));
  const done = (n % 2 ? -1 : 1) * fork / SWING * .5 + .5, esc = -PI / 6 - STONE / 2 - .008 + TOOTH / 2 * (n + ease((done - .2) / .65));
  const a4 = mesh(esc, L.escape, E, T.fourth, F), a3 = mesh(a4, L.fourth, F, T.third, H), a2 = mesh(a3, L.third, H, T.centre, O);
  return { swing, fork, esc, a4, a3, a2, a1: mesh(a2, L.centre, O, T.barrel, G) };
}
const still = going(0, 0);

export function reloj({ s, t, kick, bass, i }) {
  const p = pile(), w = going(s, kick), shot = i < 25 ? 0 : i < 40 ? 1 : 2;
  const on = (name, [x, y], z, a = 0, size = 1, pale = 0) => p.add(name, place(x, y, z, 0, 0, a, size), pale, 0, a);

  p.add('watch', place(0, 0, 0, 0, 0, 0, 1.6), 0, 0, 0, 1.6);
  // two tone: every other ring is dark
  for (let k = 0; k < 3; k++) p.add('hoop', place(0, 0, -.16 + k * .12, 0, 0, t * .1 * (k % 2 ? 1 : -1), 1.32 - k * .03, 1.32 - k * .03, .8), 0, 0, k, k % 2 ? .25 : 1.4);
  const min_ = w.a2 - still.a2;
  for (const [long, wide, a, z] of [[.62, .035, min_ / 12 + 1.02, .08], [.95, .025, min_ - 1.08, .04], [1.12, .008, w.a4 - still.a4 + 2.4, 0]]) p.add('bar', mul(place(0, 0, z, 0, 0, a), place(0, long * .42, 0, 0, 0, 0, wide, long * .55, .008)), 0, 0, 0, 1.5);
  p.add('bead', place(0, 0, -.02, 0, 0, 0, .07, .07, .04));
  for (const q of [-1, 1]) for (let k = 0; k < 9; k++) {
    const a = k * .21, y = q * (2.05 + sin(a) * 2.3), z = .15 + (1 - cos(a)) * 2.3;
    for (const x of [-.62, 0, .62]) p.add('soft', place(x * (1 - k * .02), y, z, -q * a, 0, 0, x ? .27 : .32, .21, .10), 0, 0, k + x, x ? 5 : 3);
    p.add('stick', place(0, y - q * .23, z, 0, 0, PI / 2, .035, .95, .035));
  }

  p.add('rBottom', place(0, 0, Z.plate), 0, 1);
  p.add('rWall', place(0, 0, .30), 0, 1);
  for (let k = 0; k < 3; k++) p.add('rBridge' + k, place(0, 0, Z.cock));
  for (const q of feet) {
    p.add('rPost', place(...q, .62, 0, 0, 0, .05, .05, .36));
    on('rScrew', q, Z.cock - .018, q[0] * 9 + q[1] * 5, .048);
  }
  for (const q of PIVOTS) {
    on('rJewel', q, Z.cock, 0, q === B ? .042 : .034);
    on('rJewel', q, Z.plate, 0, .034);
  }
  for (const [q, r] of [[O, .035], [H, .026], [F, .024], [E, .02], [G, .05], [C, .04], [B, .02]]) p.add('rAxle', place(...q, .60, 0, 0, 0, r, r, .385));
  p.add('rAxle', place(...A, .72, 0, 0, 0, .016, .016, .27));

  on('rBarrel', G, .56, w.a1);
  on('rPin1', O, .655, w.a2);
  on('rCentre', O, Z.centre, w.a2);
  on('rPin2', H, Z.centre, w.a3);
  on('rThird', H, Z.esc, w.a3);
  on('rPin3', F, Z.esc, w.a4);
  on('rFourth', F, Z.fourth, w.a4);
  on('rPin4', E, Z.fourth, w.esc);
  on('rEscape', E, Z.esc, w.esc, 1, 1);
  on('rAnchor', A, Z.esc, w.fork, 1, .6);
  on('rBalance', B, Z.balance, w.swing);
  on('rHair' + Math.round((max(-1, min(1, w.swing / WIND)) * .5 + .5) * (HAIRS - 1)), B, Z.hair);
  // all of them once with no size, sending each one the first time it was needed made it stutter
  if (s < .1) for (let k = 0; k < HAIRS; k++) on('rHair' + k, B, Z.hair, 0, 0);

  p.add('rPost', place(...next(B, -.74, .222), .30, 0, 0, 0, .011, .011, .066));

  // the winding side only moves when somebody turns the crown
  const cr = mesh(.1, T.ratchet, G, T.crown, C), click = [-.10, .86];
  on('rRatchet', G, Z.wind, .1);
  on('rCrown', C, Z.wind, cr);
  on('rSmall', D, Z.wind, mesh(cr, T.crown, C, T.small, D));
  p.add('stick', place(1.36, 0, .42, 0, 0, PI / 2, .03, .66, .03));
  p.add('rPin1', place(.80, 0, .42, 0, PI / 2, 0, .9, .9, 1.2));
  on('rClick', click, Z.wind, .55);
  on('rScrew', click, .375, .7, .026);
  p.add('rSmallBridge', place(...A, .49));
  on('rJewel', A, .49, 0, .022);
  for (const q of [-.25, .25]) {
    on('rScrew', [A[0] + .02, A[1] + q], .48, q * 4, .023);
    p.add('rPost', place(A[0] + .02, A[1] + q, .75, 0, 0, 0, .022, .022, .24));
  }
  const mi = mesh(w.a2, cannon, O, minute, M);
  p.add('rCannon', place(...O, .15, 0, 0, w.a2, 1, 1, .4));
  on('rMinute', M, .17, mi);
  p.add('rLeaf', place(...M, .145, 0, 0, mi, 1, 1, .3));
  on('rHour', O, .135, mesh(mi, leaf, M, hour, O));

  for (let k = 0; k < 90; k++) {
    const a = floor(rnd(k) * 16) / 16 * TAU, z = 9 + rnd(k, 2) * 15, long = .5 + rnd(k, 3) * 1.1 + kick * .2 * rnd(k, 6);
    p.add('block', mul(place(cos(a) * 5, sin(a) * 5, z, 0, 0, a + PI / 2), place(0, long, 0, 0, 0, 0, .5, long, .46)), 1.1 + kick, .3, rnd(k, 4));
  }
  if (!shot) for (let k = 0; k < 7; k++) {
    const a = k * .9 + .3, x = cos(a) * 2.5, sw = sin(t * .8 + k) * .1;
    chain(p, [x, 3.6, -1 - rnd(k)], [x + sw, -1.4 + rnd(k, 2) * 2.4, -1 - rnd(k)], .01, .055, false, k);
  }

  let eye, to, roll = 0;
  if (!shot) {
    eye = path([[0, .10, .12, -3.6], [.5, .12, .05, -2.6], [1.15, .11, -.22, -.42], [1.6, .15, -.24, .30], [2.3, .02, -.29, .13], [3.6, -.13, -.30, -.09]], s);
    to = path([[0, 0, 0, 0], [.5, .02, 0, 0], [1.15, .13, -.25, .6], [1.6, .40, -.46, .62], [2.3, .32, -.60, .52], [3.6, .27, -.59, .50]], s);
    roll = -.10 * ease((s - 1) / 1.5);
  } else if (shot === 1) {
    eye = [-.12 + s * .12, .30 + s * .05, -.16];
    to = [.20, .56, .52];
    roll = .2;
  } else {
    eye = [.02 + s * .06, -.34 - s * .04, .30];
    to = [.13, -.62, .56];
    roll = -.3;
  }
  const inside = shot ? 1 : ease((s - .9) / .8);
  for (let k = 0; k < 9; k++) {
    const x = (rnd(k, 61) - .5) * 5, y = (rnd(k, 62) * 4 + t * .12) % 4 - 2, zz = 2.4 + rnd(k, 63) * 3.5;
    p.add('blotter', place(x, y, zz, sin(t * .5 + k) * .6, sin(t * .4 + k * 2) * .7, sin(t * .3 + k) * .5, .42), 0, k % 3 === 1 ? 1 : 0, k, 1.5);
    for (let n = 0; n < 3; n++) p.add('tab', place(x + (rnd(n, k) - .5) * 1.4, y - .2 - ((rnd(k, n) + t * .15) % 1) * 1.4, zz - .3, t * 1.7 + n, t * 1.3 + k, n, .045), 0, 0, k * 7 + n, 2);
  }
  return {
    ...p, bare: 1, cam: { eye, to, roll, zoom: .92 },
    air: [.036, .043, .048, .060 - .008 * bass],
    trail: 1 - .7 * inside,
    lamps: [[-1.8, 2.3, -2.4, 5 + 3 * kick], [2 + inside * (1 - inside) * 12, -1, mix(-1.8, 8, inside), mix(3, 7 + 7 * kick, inside)], [mix(.4, eye[0] - .45, inside), mix(.6, eye[1] + .4, inside), mix(-.9, -.15, inside), mix(1.1, .72, inside) + .4 * kick], [.95, -.05, .60, .34 + .3 * kick]],
    door: [0, 0, 2],
  };
}
