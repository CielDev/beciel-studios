import { place, mul } from '../stage.js';
import { shapes, blank, box, ball, rod, cross, sub, CHROME, RUBBER } from '../mesh.js';
import { hoop } from '../props.js';
import { sin, cos, abs, min, max, floor, exp, PI, hypot, rnd, ease, mix, path, pile, between, chain } from './kit.js';

const HIDE = 75, SATIN = 76, SILK = 77, FUR = 78, NYLON = 79;
const pow = (v, k) => Math.sign(v) * abs(v) ** k;

// uv goes in a list on the side, the helpers of mesh.js dont know about it
function pad(m) {
  m.u = m.u || [];
  while (m.u.length < m.v.length / 7 * 2) m.u.push(0);
}

function sew(m) {
  pad(m);
  const v = [];
  for (let k = 0; k < m.v.length / 7; k++) v.push(...m.v.slice(k * 7, k * 7 + 7), m.u[k * 2], m.u[k * 2 + 1]);
  return { v, i: m.i, uv: true };
}

// a piece of cloth. at(a, b) is a point and the normals come from the neighbours, side turns them to -z or +z
function cloth(m, nu, nv, mat, at, uv = (a, b) => [a, b], side = 0) {
  pad(m);
  nu = Math.ceil(nu);
  nv = Math.ceil(nv);
  const base = m.v.length / 7, w = nu + 1, pts = [];
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) pts.push(at(a / nu, b / nv));
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
    const k = b * w + a, du = sub(pts[a < nu ? k + 1 : k], pts[a ? k - 1 : k]), dv = sub(pts[b < nv ? k + w : k], pts[b ? k - w : k]);
    const n = cross(du, dv), l = (hypot(...n) || 1) * (n[2] * side < 0 ? -1 : 1);
    m.v.push(...pts[k], n[0] / l, n[1] / l, n[2] / l, mat);
    m.u.push(...uv(a / nu, b / nv));
    if (a < nu && b < nv) m.i.push(base + k, base + k + 1, base + k + w, base + k + 1, base + k + w + 1, base + k + w);
  }
}

// value of a list of [where, a, b...] at v, soft between them
function keys(list, v) {
  let k = 0;
  while (k < list.length - 2 && list[k + 1][0] < v) k++;
  const a = list[k], b = list[k + 1], x = ease((v - a[0]) / (b[0] - a[0]));
  return a.slice(1).map((q, i) => mix(q, b[i + 1], x));
}

const along = (list, x) => {
  const k = min(list.length - 2, floor(x * (list.length - 1))), f = x * (list.length - 1) - k;
  return list[k].map((v, i) => mix(v, list[k + 1][i], f));
};

function cord(m, pts, r, mat, n = pts.length * 2, sides = 5) {
  cloth(m, sides, n, mat, (a, b) => {
    const p = along(pts, b), q = sub(along(pts, min(1, b + .01)), along(pts, max(0, b - .01))), l = hypot(...q) || 1, t = q.map(v => v / l);
    const u = abs(t[2]) > .9 ? cross(t, [1, 0, 0]) : cross(t, [0, 0, 1]), w = cross(t, u), c = cos(a * PI * 2) * r, s = sin(a * PI * 2) * r;
    return p.map((v, k) => v + u[k] * c + w[k] * s);
  }, (a, b) => [b, a]);
}

// the body of anything. f goes round it, 0 is the front and PI the back, v from the shoulder to the hem
function torso({ len, line, slope = .36, fold = .012, seed = 0, rolls = 0 }) {
  const at = (f, v) => {
    const [w, d] = keys(line, v), c = cos(f), x0 = w * pow(sin(f), .8), ax = abs(x0), neck = exp(-((ax / .085) ** 4));
    const up = min(1, v / .11), round = Math.sqrt(1 - (1 - up) ** 2), q = x0 / (.5 + .5 * v), side = min(1, max(-1, c * 3));
    // folds start at the shoulders and open on the way down
    let h = fold * v ** .7 * (sin(q * 27 + seed + v * 1.7) + .6 * sin(q * 49 + seed * 2 - v * 2.3) + .4 * sin(v * 17 + q * 8 + seed));
    if (rolls) h += .034 * (abs(sin(v * PI * rolls)) ** .55 - .5) * round;
    return [
      x0 + h * sin(f) * (1 - abs(side)),
      -slope * max(0, ax - .06) * (1 - .9 * v) - len * v,
      -d * pow(c, .8) * mix(.14 + .5 * neck, 1, round) - h * side,
    ];
  };
  // a point of the front or the back by where it is
  const on = (x, y, up = 0, back = false) => {
    const k = slope * max(0, abs(x) - .06), v = min(1, max(0, (-y - k) / (len - .9 * k))), w = keys(line, v)[0], f = Math.asin(min(1, (abs(x) / w) ** 1.25)) * (x < 0 ? -1 : 1);
    return [x, y, at(back ? PI - f : f, v)[2] + (back ? up : -up)];
  };
  return { at, on, line, len };
}

// front open by gap(v) to each side
function shell(m, t, nu, nv, mat, gap, v0 = 0, v1 = 1) {
  cloth(m, nu, nv, mat, (a, b) => {
    const v = mix(v0, v1, b), f = Math.asin(min(1, (gap(v) / keys(t.line, v)[0]) ** 1.25));
    return t.at(mix(f, PI * 2 - f, a), v);
  });
}

const wider = (t, by) => ({ ...t, at: (f, v) => t.at(f, v).map((q, i) => i === 1 ? q : q * by) });

function sleeve({ len, r0, r1, out = .07, bend = .10, crease = .07, rolls = 0, seed = 0 }) {
  return (a, v) => {
    const f = (a - .25) * PI * 2, cap = Math.sqrt(1 - (1 - min(1, v / .13)) ** 2);
    let r = mix(r0, r1, v ** .85) * (.42 + .58 * cap);
    const deep = mix(.72, 1.12, ease(v / .30));
    r *= 1 + crease * (exp(-(((v - .47) / .15) ** 2)) * sin(v * 66 + 2.2 * sin(v * 23 + seed) + sin(f + .6) * 3.2) * (.55 + .45 * sin(f * 2 + v * 9)) + .7 * exp(-(((v - .90) / .09) ** 2)) * sin(v * 95 + f * 2) * (.5 + .5 * cos(f + 2))) + .06 * sin(f * 3 + v * 5 + seed) * v;
    if (rolls) r *= 1 + .30 * (abs(sin(v * PI * rolls)) ** .55 - .5) * cap;
    return [out * v + .022 * sin(v * PI) + sin(f) * r * .82, -len * v - .055 * (1 - cap) * sin(f), -bend * v * v - cos(f) * r * deep];
  };
}

// two lists of points on the chest with cloth between them, lifted off it a bit
function flap(m, t, A, B, mat, up, nv, nu = 5, puffy = .012) {
  cloth(m, nu, nv, mat, (a, b) => {
    const p = along(A, b), q = along(B, b);
    return t.on(mix(p[0], q[0], a), mix(p[1], q[1], a), up + puffy * sin(min(1, a * 1.15) * PI * .8));
  }, undefined, -1);
}

function teeth(m, t, pts, size, n, up) {
  for (let k = 0; k < n; k++) {
    const p = along(pts, (k + .5) / n), s = k % 2 ? 1 : -1;
    box(m, t.on(p[0] + s * size * .55, p[1], up), [size, size * .45, size * .5], 0, CHROME, 1);
  }
}

function hanger(m, w = .20) {
  for (const s of [-1, 1]) cord(m, [[0, .02, 0], [s * .05, 0, 0], [s * w, -.36 * (w - .04), 0]], .011, CHROME, 6);
  rod(m, [0, .01, 0], .005, .075, CHROME, 6);
  hoop(m, .036, .005, CHROME, 16, 5, -PI * .5, PI * .95, [0, .118, 0]);
}

// collar that stands up and falls over itself. line is [how far from the neck, height]
function collar(m, mat, line, open, tip = 0, n = 26, nv = 9) {
  cloth(m, n, nv, mat, (a, b) => {
    const f = mix(open, PI * 2 - open, a), [r, y] = along(line, b), front = max(0, cos(f)) ** 3;
    return [sin(f) * r * 1.12, y - tip * front * b * b - .02 * front, -cos(f) * r * .85 - .012 * front];
  });
}

const flip = (list, s) => list.map(([x, y]) => [x * s, y]);
const ring = (m, arm, v, r, mat) => cord(m, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(q => arm(q / 8, v)), r, mat, 18);

function biker(far) {
  const m = blank(), k = far ? .5 : 1, t = torso({ len: .60, line: [[0, .235, .075], [.25, .262, .105], [.8, .262, .10], [1, .275, .105]], fold: .008, seed: 2 });
  const gap = v => .052 + .05 * v;
  shell(m, t, 72 * k, 40 * k, HIDE, gap);
  collar(m, HIDE, [[.072, -.03], [.080, .035], [.092, .05], [.125, .012], [.140, -.03]], .55, .05);
  for (const s of [-1, 1]) {
    const inn = flip([[.062, -.03], [.060, -.12], [.064, -.22], [.074, -.33], [.080, -.39]], s), out = flip([[.10, -.035], [.205, -.10], [.150, -.17], [.165, -.24], [.082, -.40]], s);
    flap(m, t, inn, out, HIDE + .1, .016, far ? 8 : 20);
    cord(m, out.map(([x, y]) => t.on(x, y, .020)), .0042, HIDE + .2, 14);
    // teeth all the way down both edges
    const edge = [[s * .062, -.10], [s * .078, -.30], [s * .102, -.585]];
    cord(m, edge.map(([x, y]) => t.on(x, y, .012)), far ? .007 : .009, far ? CHROME : RUBBER, 12);
    if (!far) teeth(m, t, edge, .0075, 44, .021);
    for (const [x, y, w, h] of [[.205, -.44, .055, .035], ...(s > 0 ? [[.185, -.27, .045, .02]] : [])]) {
      const line = [[s * (x - w), y - h], [s * (x + w * .75), y + h]];
      flap(m, t, line.map(([a, b]) => [a, b + .013]), line.map(([a, b]) => [a, b - .013]), HIDE + .2, .003, 4, 2, .003);
      cord(m, line.map(([a, b]) => t.on(a, b, .007)), .0052, CHROME, 5);
      if (!far) box(m, t.on(s * (x - w), y - h - .018, .014), [.006, .018, .003], .002, CHROME, 1);
    }
    for (const [x, y] of [[.182, -.105], [.098, -.055]]) ball(m, t.on(s * x, y, .032), [.0095, .0095, .006], CHROME, 8, 4);
    flap(m, t, [[s * .10, -.012], [s * .225, -.055]], [[s * .11, -.052], [s * .235, -.092]], HIDE + .1, .012, 6, 3, .008);
    ball(m, t.on(s * .125, -.040, .028), [.008, .008, .005], CHROME, 8, 4);
  }
  // belt, left undone
  shell(m, wider(t, 1.045), 60 * k, 4, HIDE + .1, gap, .885, .965);
  for (const x of [-.120, -.050]) box(m, t.on(x, -.565, .032), [.004, .028, .004], 0, CHROME, 1);
  for (const y of [-.592, -.538]) box(m, t.on(-.085, y, .032), [.038, .004, .004], 0, CHROME, 1);
  box(m, t.on(-.075, -.565, .036), [.032, .003, .003], 0, CHROME, 1);
  cloth(m, 2, 10, HIDE + .1, (a, b) => [.105 + a * .04 - b * .02, -.55 - b * .16, -.13 - .02 * sin(b * 3)]);
  // a star on the chest and half a heart behind
  cloth(m, 6, 6, HIDE + .4, (a, b) => t.on(-.235 + a * .105, -.205 - b * .105, .006), (a, b) => [.25 + a * .25, .75 + b * .25]);
  cloth(m, 10, 10, HIDE + .4, (a, b) => t.on(.16 - a * .32, -.13 - b * .32, .006, true), (a, b) => [a * .25, .75 + b * .25]);
  hanger(m);

  const g = blank(), arm = sleeve({ len: .60, r0: .098, r1: .066, crease: .085, bend: .13 });
  cloth(g, 28 * k, 54 * k, HIDE, arm);
  ring(g, arm, .995, .006, HIDE + .2);
  ring(g, arm, .13, .004, HIDE + .2);
  cord(g, [.70, .8, .9, .985].map(v => arm(.62, v)).map(q => [q[0] + .005, q[1], q[2]]), .0055, CHROME, 10);
  cloth(g, 5, 5, HIDE + .4, (a, b) => arm(.37 + a * .24, .20 + b * .19).map((q, i) => i === 1 ? q : q * 1.05), (a, b) => [.75 + a * .25, b * .25]);
  return [sew(m), sew(g)];
}

// drawing on a jacket with thread. X to the right and Y up as you look at it
function pen(m, t, back) {
  const out = back ? 1 : -1, put = (x, y, up) => t.on(-x * out, y, up, back);
  const line = (pts, wide, mat, up, n = 14, nu = 2) => {
    const list = pts.map((p, k) => [k, ...p, 0]), last = pts.length - 1;
    cloth(m, nu, n, mat, (a, b) => {
      const s = b * last, p = path(list, s), q = path(list, min(last, s + .02)), o = path(list, max(0, s - .02)), dx = q[0] - o[0], dy = q[1] - o[1], l = hypot(dx, dy) || 1, w = wide(b) * (a * 2 - 1);
      return put(p[0] - dy / l * w, p[1] + dx / l * w, up);
    }, (a, b) => [b, a], out);
  };
  const fill = (pts, mat, up) => {
    pad(m);
    const base = m.v.length / 7, n = pts.length, mid = [0, 1].map(k => pts.reduce((s, p) => s + p[k], 0) / n);
    [mid, ...pts].forEach((p, k) => {
      m.v.push(...put(p[0], p[1], up), 0, 0, out, mat);
      m.u.push(p[0] * 4, k ? 1 : .5);
    });
    for (let k = 0; k < n; k++) m.i.push(base, base + 1 + k, base + 1 + (k + 1) % n);
  };
  return { line, fill };
}

function dragon(m, t, far) {
  const { line, fill } = pen(m, t, true), INK = SATIN + .4, SKIN = SATIN, BELLY = SATIN + .1, ROSE = SATIN + .2, WHITE = SATIN + .3;
  const way = [[-.205, -.415], [-.215, -.50], [-.12, -.562], [.02, -.535], [.14, -.555], [.205, -.485], [.165, -.40], [.04, -.385], [-.08, -.405], [-.185, -.35], [-.180, -.245], [-.09, -.195], [.01, -.235], [.065, -.225]];
  const wide = b => .004 + .036 * min(1, b * 2.6) * (1 - .22 * ease((b - .7) / .3)), n = far ? 50 : 130, list = way.map((p, k) => [k, ...p, 0]);
  line(way, b => wide(b) + .0065, INK, .004, n);
  line(way, wide, SKIN, .0075, n, 3);
  const at = b => {
    const s = b * (way.length - 1), p = path(list, s), q = path(list, s + .03), l = hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [p, [(q[0] - p[0]) / l, (q[1] - p[1]) / l]];
  };
  // flames down its back
  for (let k = 1; k < 34; k++) {
    const b = k / 34.5, [p, d] = at(b), w = wide(b), h = .012 + w * .62, o = (a, u) => [p[0] + d[0] * a - d[1] * u, p[1] + d[1] * a + d[0] * u];
    fill([o(-.011, w * .85), o(.011, w * .85), o(-.012, w + h)], WHITE, .009);
  }
  for (const [b, side, ax, ay] of [[.30, -1, .07, .03], [.52, 1, .055, .05], [.60, -1, -.02, -.065], [.86, -1, .075, -.055]]) {
    const [p, d] = at(b), x = p[0] - d[1] * side * .02, y = p[1] + d[0] * side * .02, foot = [x + ax, y + ay], a0 = Math.atan2(ay, ax);
    const leg = [[x, y], [x + ax * .3 - ay * .35, y + ay * .3 + ax * .35], foot];
    line(leg, () => .0185, INK, .009, 8);
    line(leg, c => .015 - .005 * c, SKIN, .0105, 8);
    for (let c = 0; c < 4; c++) {
      const a = a0 + (c - 1.5) * .62, r = .036;
      line([foot, [foot[0] + cos(a) * r * .6, foot[1] + sin(a) * r * .6], [foot[0] + cos(a - .4) * r, foot[1] + sin(a - .4) * r]], q => .0068 * (1 - q * .9), WHITE, .012, 6);
    }
  }
  const S = .098, h = pts => pts.map(([x, y]) => [.075 + x * S, -.238 + y * S]);
  for (let k = 0; k < 9; k++) {
    const a = 1.75 + k * .27, r = .85 + .35 * rnd(k, 7);
    line(h([[-.15 + cos(a) * .2, .1 + sin(a) * .2], [-.15 + cos(a) * r * .65, .16 + sin(a) * r * .65], [-.2 + cos(a + .28) * r, .1 + sin(a + .28) * r]]), q => .0125 * (1 - q * .95), k % 3 === 1 ? ROSE : WHITE, .012 + k % 2 * .001, 8);
  }
  const top = [[-.42, .20], [-.2, .46], [.12, .52], [.35, .40], [.62, .40], [.82, .52], [1.02, .42], [1.05, .22], [.8, .14], [.45, .10], [.1, -.02], [-.35, -.18]];
  const low = [[-.38, -.02], [.05, -.10], [.45, -.12], [.80, -.06], [.86, -.20], [.6, -.36], [.15, -.40], [-.3, -.30]];
  const fat = pts => pts.map(([x, y]) => [.3 + (x - .3) * 1.12, .1 + (y - .1) * 1.17]);
  fill(h(fat(low)), INK, .0135);
  fill(h(fat(top)), INK, .0135);
  fill(h([[0, -.06], [.5, .06], [.95, .02], [.62, -.10], [.2, -.16]]), ROSE, .0145);
  fill(h(low), BELLY, .015);
  fill(h(top), SKIN, .0155);
  for (let k = 0; k < 5; k++) {
    fill(h([[.38 + k * .13, .11], [.48 + k * .13, .13], [.44 + k * .13, -.01]]), WHITE, .0165);
    if (k < 4) fill(h([[.32 + k * .13, -.13], [.42 + k * .13, -.12], [.38 + k * .13, 0]]), WHITE, .0165);
  }
  fill(h([[.02, .22], [.12, .36], [.30, .34], [.36, .22], [.2, .17]]), WHITE, .0168);
  fill(h([[.18, .22], [.20, .33], [.29, .30], [.29, .21]]), INK, .0175);
  line(h([[-.05, .34], [.12, .46], [.38, .36]]), () => .0045, INK, .0175, 6);
  fill(h([[.88, .36], [.94, .42], [.98, .35], [.93, .31]]), INK, .0168);
  for (const [a, b] of [[0, 0], [.2, -.05]]) line(h([[-.05 + a, .46 + b], [-.25 + a, .85 + b], [-.62 + a, 1.05 + b]]), q => .008 * (1 - q * .8), BELLY, .0165, 8);
  line(h([[.92, .28], [1.25, .55], [1.2, .95], [1.5, 1.1]]), q => .0036 * (1 - q * .7), WHITE, .0165, 14);
  line(h([[.86, .2], [1.35, .15], [1.45, -.35], [1.8, -.5]]), q => .0036 * (1 - q * .7), WHITE, .0165, 14);
  // the pearl it is after
  const disc = (x, y, r) => [...Array(12)].map((_, k) => [x + cos(k * PI / 6) * r, y + sin(k * PI / 6) * r]);
  fill(disc(.222, -.335, .034), INK, .008);
  fill(disc(.222, -.335, .029), ROSE, .010);
  fill(disc(.214, -.327, .009), WHITE, .012);
  for (const [x, y, s] of [[.02, -.312, 1], [-.02, -.468, -1], [.10, -.475, 1], [.215, -.205, -1], [-.235, -.18, 1], [-.115, -.30, -1]]) {
    const pts = [];
    for (let k = 0; k < 9; k++) pts.push([x + s * (cos(k * .8) * (.004 + k * .0033) + (k > 6 ? (k - 6) * .018 : 0)), y + sin(k * .8) * (.004 + k * .0028)]);
    line(pts, q => .0046 * (1 - .5 * q), BELLY, .006, 22);
  }
}

function carp(m, t) {
  const { line, fill } = pen(m, t, false);
  for (const s of [-1, 1]) {
    const way = flip([[.215, -.17], [.165, -.205], [.150, -.27], [.185, -.33]], s), wide = b => .034 * sin(PI * min(1, .12 + b * .80)) ** .8, end = way[3];
    line(way, b => wide(b) + .005, SATIN + .4, .004, 24);
    line(way, wide, SATIN, .0075, 24, 3);
    for (const a of [-1.9, -1.3, -.8, -.25]) line([end, [end[0] + cos(a) * .03 * s, end[1] + sin(a) * .03], [end[0] + cos(a + .3) * .066 * s, end[1] + sin(a + .3) * .066]], q => .010 * (1.1 - q), a < -1 ? SATIN + .3 : SATIN + .2, .009, 8);
    fill(flip([[.150, -.25], [.105, -.235], [.095, -.29], [.148, -.285]], s), SATIN + .3, .009);
    ball(m, t.on(.197 * s, -.182, .009), [.006, .006, .003], RUBBER, 6, 3);
  }
}

function sukajan(far) {
  const m = blank(), k = far ? .5 : 1, t = torso({ len: .66, line: [[0, .245, .075], [.22, .285, .105], [.82, .300, .12], [.90, .262, .10], [1, .252, .095]], fold: .0065, seed: 5 }), gap = v => .040 + .028 * v;
  shell(m, t, 80 * k, 44 * k, SATIN - .4, gap, 0, .90);
  shell(m, t, 80 * k, 6, SATIN - .2, gap, .90, 1);
  collar(m, SATIN - .2, [[.070, -.035], [.078, 0], [.080, .035], [.084, .042], [.090, .035], [.098, -.03]], .5, .01, 40);
  for (const s of [-1, 1]) {
    const edge = [[s * .046, -.06], [s * .055, -.3], [s * .068, -.65]];
    cord(m, edge.map(([x, y]) => t.on(x, y, .004)), .0055, CHROME, 14);
    if (!far) teeth(m, t, edge, .006, 46, .010);
    cord(m, [[s * .245, -.36], [s * .205, -.52]].map(([x, y]) => t.on(x, y, .004)), .005, SATIN - .3, 6);
    for (const back of [false, true]) cord(m, [[.085, -.02], [.17, -.06], [.232, -.115]].map(([x, y]) => t.on(x * s, y, .004, back)), .004, SATIN - .3, 8);
  }
  dragon(m, t, far);
  carp(m, t);
  hanger(m);
  const g = blank(), arm = sleeve({ len: .60, r0: .104, r1: .078, crease: .055, bend: .09, seed: 2 });
  cloth(g, 30 * k, 50 * k, SATIN - .3, arm);
  cloth(g, 30 * k, 5, SATIN - .2, (a, b) => {
    const q = arm(a, 1), c = arm(a + .5, 1), x = b < .1 ? 1 : .74;
    return [mix((q[0] + c[0]) / 2, q[0], x), -.615 - b * .062, mix((q[2] + c[2]) / 2, q[2], x)];
  });
  return [sew(m), sew(g)];
}

function puffer(far) {
  const m = blank(), k = far ? .55 : 1, t = torso({ len: .56, line: [[0, .235, .085], [.2, .290, .135], [.85, .295, .14], [1, .265, .115]], fold: .004, seed: 1, rolls: 6 }), gap = v => .030 + .035 * v;
  shell(m, t, 72 * k, 66 * k, NYLON, gap);
  // fat collar, two rolls of it
  cloth(m, 40 * k, 14, NYLON, (a, b) => {
    const f = mix(.42, PI * 2 - .42, a), r = .092 + .030 * abs(sin(b * PI * 2)) ** .6;
    return [sin(f) * r * 1.15, .075 - b * .125, -cos(f) * r - .01];
  }, (a, b) => [a, b / 3]);
  cloth(m, 40 * k, 3, RUBBER, (a, b) => {
    const f = mix(.42, PI * 2 - .42, a);
    return [sin(f) * mix(.106, .08, b), .075 - b * .10, -cos(f) * mix(.092, .07, b) - .01];
  });
  for (const s of [-1, 1]) {
    const edge = [[s * .036, -.02], [s * .046, -.3], [s * .063, -.55]];
    cord(m, edge.map(([x, y]) => t.on(x, y, .008)), .008, CHROME, 16);
    cord(m, [[s * .22, -.32], [s * .17, -.44]].map(([x, y]) => t.on(x, y, .012)), .006, CHROME, 6);
  }
  cloth(m, 5, 5, NYLON + .2, (a, b) => t.on(.10 + a * .085, -.17 - b * .085, .022), (a, b) => [a * .25, .75 + b * .25]);
  hanger(m, .16);
  const g = blank();
  cloth(g, 26 * k, 66 * k, NYLON, sleeve({ len: .58, r0: .120, r1: .082, crease: .02, out: .10, rolls: 7 }), (a, b) => [a, b * 7 / 6]);
  return [sew(m), sew(g)];
}

function trench(far) {
  const m = blank(), k = far ? .5 : 1, W = NYLON + .1, t = torso({ len: 1.18, line: [[0, .225, .070], [.15, .245, .10], [.42, .215, .085], [1, .345, .16]], fold: .017, seed: 3 }), gap = v => v < .42 ? .035 : .035 + (v - .42) * .09;
  shell(m, t, 90 * k, 60 * k, W, gap);
  collar(m, W, [[.072, -.03], [.080, .045], [.094, .058], [.135, .01], [.152, -.045]], .6, .06);
  for (const s of [-1, 1]) {
    const inn = flip([[.042, -.03], [.036, -.12], [.036, -.22], [.036, -.34]], s), out = flip([[.11, -.04], [.215, -.135], [.150, -.20], [.040, -.37]], s);
    flap(m, t, inn, out, W, .016, far ? 6 : 18);
    cord(m, out.map(([x, y]) => t.on(x, y, .020)), .004, W, 12);
    for (const y of [-.40, -.60, -.71]) ball(m, t.on(s * .105, y, .010), [.015, .015, .008], RUBBER, 9, 4);
    flap(m, t, [[s * .10, -.012], [s * .215, -.055]], [[s * .11, -.050], [s * .225, -.090]], W, .012, 6, 3, .008);
    flap(m, t, [[s * .17, -.60], [s * .245, -.64]], [[s * .145, -.74], [s * .22, -.78]], W, .008, 5, 3, .008);
  }
  shell(m, wider(t, 1.05), 60 * k, 4, NYLON - .1, () => .001, .395, .445);
  for (const x of [-.045, .02]) box(m, t.on(x, -.50, .026), [.005, .036, .005], .002, CHROME, 1);
  for (const y of [-.533, -.467]) box(m, t.on(-.012, y, .026), [.034, .005, .005], .002, CHROME, 1);
  for (const [x, l] of [[.05, .40], [.075, .30]]) cloth(m, 3, 12, NYLON - .1, (a, b) => [x + a * .042 + .03 * b * b, -.50 - b * l, -.115 - .035 * b - .014 * sin(b * 7 + x * 60)]);
  hanger(m, .18);
  const g = blank(), arm = sleeve({ len: .66, r0: .098, r1: .080, crease: .05, bend: .08, seed: 4 });
  cloth(g, 26 * k, 48 * k, W, arm);
  ring(g, arm, .87, .010, NYLON - .1);
  return [sew(m), sew(g)];
}

function hairs(m, at, n, len, seed) {
  pad(m);
  for (let k = 0; k < n; k++) {
    // golden ratio, plain random left bald patches
    const a = (k * .61803) % 1, b = (k + .5) / n * .99, p = at(a, b), c = at(min(1, a + .01), b), d = at(a, min(1, b + .01));
    const nn = cross(sub(c, p), sub(d, p)), l = hypot(...nn) || 1, o = nn.map(v => v / l), r = rnd(k, seed), q = rnd(k, seed + 3) - .5, w = .0075 + .006 * r, h = len * (.6 + .7 * r);
    const tip = [p[0] + o[0] * h * .62 + q * h * .8, p[1] - h * .85 + o[1] * h * .3, p[2] + o[2] * h * .62], base = m.v.length / 7, mat = FUR + (rnd(k, seed + 5) - .5) * .7;
    const s = abs(o[0]) > .7 ? [0, 0, w] : [w, 0, 0];
    m.v.push(...p.map((v, i) => v - s[i]), ...o, mat, ...p.map((v, i) => v + s[i]), ...o, mat, ...tip, o[0], o[1] + .5, o[2], mat);
    m.u.push(0, 0, 1, 0, .5, 1);
    m.i.push(base, base + 1, base + 2);
  }
}

function fur(far) {
  const m = blank(), t = torso({ len: .92, line: [[0, .235, .085], [.2, .275, .125], [1, .335, .16]], fold: .018, seed: 4 }), gap = v => .05 + .05 * v, under = () => [0, .2];
  const skin = (a, v) => {
    const f = Math.asin(min(1, (gap(v) / keys(t.line, v)[0]) ** 1.25));
    return t.at(mix(f, PI * 2 - f, a), v);
  };
  cloth(m, 40, 24, FUR, skin, under);
  hairs(m, skin, far ? 2600 : 11000, far ? .09 : .062, 1);
  // shawl collar down to the belly
  for (const s of [-1, 1]) {
    const shawl = (a, b) => {
      const y = .03 - b * .52, w = .085 * sin(PI * (.25 + .72 * b)) + .015, f = s > 0 ? a : 1 - a, x = s * mix(.055, .06 + w * 1.5, f);
      return [x, y - .05 * f, t.on(x, min(-.01, y))[2] - .012 - .040 * sin(f * PI)];
    };
    cloth(m, 8, 20, FUR, shawl, under);
    hairs(m, shawl, far ? 500 : 2200, .055, 9);
  }
  const back = (a, b) => {
    const f = mix(1, PI * 2 - 1, a);
    return [sin(f) * (.10 + b * .06), .055 - b * .11, -cos(f) * (.08 + b * .05)];
  };
  cloth(m, 20, 6, FUR, back, under);
  hairs(m, back, far ? 300 : 1300, .05, 5);
  hanger(m);
  const g = blank(), arm = sleeve({ len: .62, r0: .112, r1: .100, crease: .02, bend: .07 });
  cloth(g, 18, 24, FUR, arm, under);
  hairs(g, arm, far ? 1100 : 4600, far ? .085 : .058, 6);
  return [sew(m), sew(g)];
}

// spread on its bar like in a shop window
function kimono(far) {
  const m = blank(), k = far ? .5 : 1, t = torso({ len: 1.30, slope: .05, line: [[0, .30, .055], [.2, .30, .065], [.42, .27, .07], [1, .30, .085]], fold: .010, seed: 6 });
  shell(m, t, 80 * k, 56 * k, SILK, () => .001);
  for (const s of [-1, 1]) cloth(m, 48 * k, 24 * k, SILK, (a, b) => {
    const f = (s > 0 ? 1 - a : a) * PI * 2, x = mix(.275, .70, b), low = .55 - .09 * max(0, (b - .82) / .18) ** 2.5, y = -low / 2 + low / 2 * pow(cos(f), .45);
    return [s * x, y + .012, pow(sin(f), .6) * -.030 + sin(x * 38 + y * 5) * .010 * min(1, -y * 3)];
  });
  const band = (pts, wide, mat, up) => flap(m, t, pts.map(([x, y]) => [x - wide, y - wide * .4]), pts.map(([x, y]) => [x + wide, y + wide * .4]), mat, up, far ? 8 : 20, 3, .006);
  band([[-.066, 0], [-.050, -.12], [.03, -.31]], .013, SILK + .3, .008);
  band([[.066, 0], [.050, -.12], [-.02, -.29]], .013, SILK + .3, .013);
  band([[-.10, 0], [-.085, -.12], [0, -.33], [.07, -.52]], .026, SILK + .2, .014);
  band([[.10, 0], [.085, -.12], [0, -.33], [-.07, -.52]], .026, SILK + .2, .024);
  cord(m, [[-.10, -.70], [-.13, -1.0], [-.16, -1.29]].map(([x, y]) => t.on(x, y, .006)), .007, SILK + .2, 12);
  const wrap = (mat, y0, y1, by) => cloth(m, 60 * k, 6, mat, (a, b) => {
    const p = t.at(a * PI * 2, mix(y0, y1, b) / 1.3);
    return [p[0] * by, p[1], p[2] * by * 1.12];
  });
  wrap(SILK + .1, .46, .70, 1.10);
  wrap(SILK + .4, .565, .590, 1.15);
  box(m, t.on(0, -.578, .035), [.022, .026, .012], .008, SILK + .4, 3);
  for (const x of [-.012, .014]) cord(m, [[x, -.59], [x * 2, -.66], [x * 3, -.74]].map(([a, b]) => t.on(a, b, .040)), .006, SILK + .4, 8);
  cloth(m, 24, 5, SILK + .2, (a, b) => {
    const f = mix(.9, PI * 2 - .9, a);
    return [sin(f) * (.095 + .012 * b), .03 - b * .05, -cos(f) * .06 * (1 + b * .2)];
  });
  for (const s of [-1, 1]) {
    cord(m, [[0, 0, 0], [s * .78, 0, 0]], .012, CHROME, 2, 8);
    ball(m, [s * .79, 0, 0], [.022, .022, .022], CHROME, 10, 6);
    cord(m, [[s * .15, .01, 0], [s * .05, .10, 0], [0, .125, 0]], .004, CHROME, 5);
  }
  hoop(m, .024, .005, CHROME, 14, 5, 0, PI * 2, [0, .14, 0]);
  return [sew(m)];
}

function boot() {
  const m = blank(), B = HIDE + .3;
  const line = [[0, .050, .135, -.045], [.10, .054, .137, -.045], [.24, .050, .120, -.030], [.36, .044, .080, .008], [.50, .042, .060, .030], [.75, .050, .062, .030], [1, .058, .070, .030]];
  cloth(m, 28, 34, B, (a, b) => {
    b = 1 - b;
    const f = (a + .5) * PI * 2, [x, z, c] = keys(line, b), r = 1 + .035 * sin(b * 70 + sin(f)) * exp(-(((b - .42) / .14) ** 2)) + .02 * sin(b * 42) * b;
    return [sin(f) * x * r, .10 + b * .36, c - cos(f) * z * r];
  });
  // sole like a brick
  for (const [y0, y1, out, mat] of [[0, .085, 1.10, RUBBER], [.085, .108, 1.13, B]]) cloth(m, 28, 5, mat, (a, b) => {
    const f = a * PI * 2, r = b < .1 || b > .9 ? 0 : out;
    return [sin(f) * .056 * r, mix(y1, y0, min(1, max(0, (b - .2) / .6))), -.045 - pow(cos(f), .8) * .142 * r];
  });
  for (const [y, z, w] of [[.20, -.078, .050], [.285, -.022, .050], [.36, -.024, .055], [.42, -.032, .06]]) {
    cord(m, [-1.7, -1.1, -.5, 0, .5, 1.1, 1.7].map(f => [sin(f) * w * 1.04, y, z + .07 - cos(f) * .078]), .0085, HIDE + .1, 14);
    box(m, [w * .72, y, z - .002], [.014, .015, .006], .003, CHROME, 1);
  }
  return sew(m);
}

function geta() {
  const m = blank(), wood = NYLON + .3;
  box(m, [0, .112, 0], [.056, .012, .125], .010, wood, 5, ([x, y, z]) => [x * (1 - 3 * max(0, abs(z) - .09)), y, z]);
  for (const z of [-.055, .055]) box(m, [0, .052, z], [.052, .052, .012], .003, wood, 2);
  for (const s of [-1, 1]) cord(m, [[0, .119, -.070], [0, .150, -.060], [s * .030, .168, -.005], [s * .046, .123, .050]], .012, NYLON - .1, 12, 7);
  return sew(m);
}

const kinds = { biker, sukajan, puffer, trench, fur, kimono };
for (const name in kinds) for (const far of [false, true]) {
  const [body, arm] = kinds[name](far), k = 'arm.' + name + (far ? 'Far' : '');
  shapes[k] = body;
  if (arm) shapes[k + 'Arm'] = arm;
}
const quad = blank();
cloth(quad, 1, 1, NYLON + .4, (a, b) => [a * 2 - 1, b * 2 - 1, 0]);
Object.assign(shapes, { 'arm.boot': boot(), 'arm.geta': geta(), 'arm.halo': sew(quad) });

// where the sleeves go
const joint = { biker: [.232, -.092], sukajan: [.240, -.100], puffer: [.236, -.105], trench: [.222, -.090], fur: [.236, -.098] };

export function hang(p, name, at, { sw = 0, fro = 0, lift = 0, far, tone = 0, seed = 0, dark = 1 }) {
  // the hook stays put, only the cloth goes
  const me = mul(at, [1, sw, 0, 0, 0, 1, 0, 0, 0, fro, 1, 0]), k = 'arm.' + name + (far ? 'Far' : '');
  p.add(k, me, tone, 0, seed, dark);
  if (joint[name]) for (const s of [-1, 1]) {
    const [x, y] = joint[name];
    p.add(k + 'Arm', mul(me, place(s * x, y, 0, lift * (1 + s * .3) + fro * .5, 0, sw * 1.2 + s * abs(lift) * .35, s, 1, 1)), tone, 0, seed + s, dark);
  }
}

// what hangs where, one letter each. capitals show their back
const LEFT = 'bfSbtpkbtS', RIGHT = 'Skpbtfbpst', who = { b: 'biker', s: 'sukajan', p: 'puffer', t: 'trench', f: 'fur', k: 'kimono' };
const GAP = .92, HOOK = 1.86, LAMP = 2.3;

export function armario({ s, far, t, kick, bass, i }) {
  const p = pile(), again = i > 20, z = (again ? 40 : -.42) + far * (again ? .10 : .40), first = floor(z / GAP);
  for (let k = first; k < first + 15; k++) for (const d of [-1, 1]) {
    const row = d < 0 ? LEFT : RIGHT, c = row[(k % row.length + row.length) % row.length], name = who[c.toLowerCase()], id = k * 7 + d, r = rnd(id), zz = k * GAP + (d > 0 ? 1.5 : 1.1), off = zz - z;
    // the one in the middle needs the room
    if (again && off < 2.4 && d < 0 || !again && k === (d < 0 ? 1 : 2)) continue;
    const near = exp(-((off - .5) ** 2) * 1.6), sw = sin(t * 2.1 + k * .9 + d) * (.035 + .06 * bass + .10 * near) + kick * .05 * (r > .5 ? 1 : -1);
    const turn = d * ((name === 'kimono' ? .55 : .74) + (rnd(id, 3) - .5) * .22) + sin(t * 1.3 + id) * .05 + (c < 'a' ? PI : 0);
    hang(p, name, place(d * (name === 'kimono' ? 1.22 : 1.04), HOOK + kick * .025 * r, zz, 0, turn, 0), { sw, fro: .05 * sin(t * 1.7 + id) + .06 * near, lift: .10 * near + kick * .16 * r, far: off > 3.6, tone: rnd(id, 5), seed: k });
  }
  // the row behind, packed and side on
  for (let k = floor(z / .30); k < floor(z / .30) + 36; k++) for (const d of [-1, 1]) {
    const id = k * 3 + d, name = ['trench', 'biker', 'trench', 'fur', 'puffer'][floor(rnd(id, 2) * 4.9)], sw = sin(t * 1.6 + k) * .03 + kick * .02;
    hang(p, name, place(d * 1.85, HOOK + .02, k * .30 + .8, 0, d * (1.15 + rnd(id) * .3), 0), { sw, far: true, tone: rnd(id, 6), seed: k, dark: .42 });
    if (k % 3 === 0) hang(p, name === 'puffer' ? name : 'biker', place(d * (1.25 + rnd(id, 4) * .3), 3.12, k * .30 + 1.2, 0, d * .8, 0), { sw: -sw, far: true, tone: .5, seed: k, dark: .30 });
  }

  for (let k = floor(z / LAMP) - 1; k < floor(z / LAMP) + 8; k++) {
    const zz = k * LAMP + 1.4, sw = sin(t * 1.5 + k * 1.3) * (.10 + .10 * bass) + kick * .06;
    const lit = (rnd(k) < .2 ? .4 + .6 * rnd(floor(t * 14), k) : 1) * (.8 + .6 * kick), at = [sw * .8, 2.18, zz];
    for (const d of [-1, 1]) {
      p.add('stick', place(d * 1.04, 2.02, zz, PI / 2, 0, 0, .019, LAMP / 2, .019));
      p.add('stick', place(d * 1.85, 2.04, zz, PI / 2, 0, 0, .015, LAMP / 2, .015));
      p.add('stick', place(d * 1.30, 3.27, zz, PI / 2, 0, 0, .015, LAMP / 2, .015));
      p.add('stick', place(d * 1.04, 2.52, zz + .7, 0, 0, 0, .012, .50, .012));
      p.add('slab', place(d * 2.35, 1.6, zz, 0, 0, 0, .05, 1.7, LAMP / 2), 0, 0, k, .7);
      if (k % 2 === 0) chain(p, [d * .52, 3.0, zz + .3], [d * .52 + sw * .5, 1.55 - .5 * rnd(k, d), zz + .3 + sw * .3], .004, .020, zz - z > 4, k);
    }
    p.add('stick', place(0, 3.0, zz + .7, 0, 0, PI / 2, .018, 2.3, .018));
    p.add('stick', place(0, 2.92, zz - .3, 0, 0, PI / 2, .010, 2.3, .010));
    p.add('cable', between([0, 3.0, zz], [at[0], at[1] + .09, zz], .006));
    p.add('stick', place(at[0], at[1] + .075, zz, 0, 0, sw * .5, .020, .030, .020));
    p.add('bulb', place(...at, 0, 0, 0, .038, .052, .038), lit * 2.2);
    p.see('arm.halo', place(at[0], at[1], zz - .05, 0, 0, 0, .55), lit * .5, 0);
  }
  // the way out, everything is cut out against it
  p.add('glow', place(0, 1.3, z + 14.5, 0, 0, 0, 1.5, 1.5, .02), 2.4 + .6 * kick);
  hang(p, 'trench', place(.10, 2.05, z + 9.5 - far * .1, 0, sin(t) * .3, 0), { sw: sin(t * 1.4) * .06, far: true, dark: .3 });
  p.add('stick', place(0, 2.21, z + 9.5 - far * .1, 0, 0, PI / 2, .012, 1.1, .012));
  p.see('arm.halo', place(0, 1.25, z + 13, 0, 0, 0, 3.2, 2.4, 1), .20 + .12 * kick, 0);

  // shoes nobody came back for
  for (let k = floor(z / .42); k < floor(z / .42) + 22; k++) for (const d of [-1, 1]) {
    const r = rnd(k, d + 4), zz = k * .42 + .5, big = r > .52 ? 1 : 1.3;
    if (r < .12) continue;
    for (const q of [-1, 1]) p.add(r > .52 ? 'arm.boot' : 'arm.geta', place(d * (.70 + rnd(k, d) * .08) + q * .068, .004 + kick * .02 * max(0, sin(k * 5 + q)), zz + q * .02, 0, d * (.5 + r * .5) + q * .09, 0, q * big, big, big), r, 0, k);
  }

  const buzz = sin(t * 85) * .05 * (.3 + kick);
  const eye = [sin(t * .7) * .05, 1.40 + abs(sin(t * 2.6)) * .018, z];
  let cam = { eye, to: [sin(t * .5) * .12, 1.36, z + 2.5], roll: sin(t * .6) * .035, zoom: .86 };
  if (again) {
    hang(p, 'sukajan', place(-.40, 1.80 + kick * .02, z + 1.12, 0, PI + .16 + sin(t * 2) * .05, 0), { sw: sin(t * 2.4) * .05 + kick * .05, lift: .06 + kick * .22, tone: .1, seed: 3 });
    p.add('stick', place(0, 1.955, z + 1.12, 0, 0, PI / 2, .014, 1.3, .014));
    for (const [x, y, n] of [[.12, 1.12, 1], [.36, 1.0, 2]]) {
      p.add('phone', place(x, y, z + 1, 0, -.25 + buzz, .06 * n + buzz, .105), .5 + .4 * kick, 1, n, .8);
      chain(p, [x + .02, 1.95, z + 1.06], [x - .02, y + .16, z + 1], .004, .011, false, n);
    }
    cam = { eye: [eye[0] * .4, 1.42, z], to: [-.02, 1.42, z + 1.5], roll: -.04 + s * .05, zoom: .92 };
  } else {
    // one phone was left on its chain
    const zz = 3, sw = sin(t * 1.9) * .06;
    p.add('phone', place(-.42 + sw, 1.12, zz, 0, .5 + buzz, .12 + buzz, .12), .6 + .4 * kick, 1, 1, 1);
    chain(p, [-.52, 3, zz], [-.46 + sw, 1.30, zz], .005, .014, false, 3);
    // some are in the way and drag a sleeve over the lens
    for (const [d, at, name] of [[1, .36, 'biker'], [-1, 2.0, 'fur'], [1, 3.2, 'puffer']]) {
      const off = at - z, hit = exp(-((off - .45) ** 2) * 7);
      if (off > -.4) hang(p, name, place(d * (.84 + .06 * hit), HOOK, at, 0, d * (1.0 + .3 * hit) + sin(t * 2 + at) * .05, 0), { sw: -d * .22 * hit + sin(t * 2.2 + at) * .04, fro: .25 * hit, lift: .5 * hit + kick * .15, tone: .3, seed: at });
    }
  }

  const lamps = [[.25, 2.05, z - .05, .72 + .3 * kick]];
  for (let k = floor((z - 2.2) / LAMP) + 1; lamps.length < 4; k++) {
    const zz = k * LAMP + 1.4;
    lamps.push([0, 2.12, zz, 2.0 * (1 + .5 * kick) * ease((zz - z + .8) / .8)]);
  }
  return { ...p, cam, air: [.034, .040, .044, .085 - .012 * bass], lamps, wet: [[.045, -1]], bare: 1, trail: .55 };
}
