import { shapes, blank, sheet, sub, cross, ball } from '../mesh.js';
import { one, hoop } from '../props.js';
import { place, mul } from '../stage.js';
import { sin, cos, abs, min, max, floor, hypot, PI, rnd, ease, mix, pile, chain, rain } from './kit.js';

const METAL = 70, EYE = 71, STAR = 72, BAG = 73, SPARK = 74;

function skin(m, nu, nv, mat, at) {
  const base = m.v.length / 9, e = 1e-3;
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
    const u = a / nu, v = min(1 - e * 2, max(e * 2, b / nv)), [p, more] = at(u, b / nv);
    const n = cross(sub(at(u + e, v)[0], at(u - e, v)[0]), sub(at(u, v + e)[0], at(u, v - e)[0])), l = hypot(...n) || 1;
    m.v.push(...p, n[0] / l, n[1] / l, n[2] / l, mat, ...more);
  }
  for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) {
    const k = base + b * (nu + 1) + a;
    m.i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
  }
}

function glue(m, piece, move = p => p) {
  const base = m.v.length / 9;
  for (let k = 0; k < piece.v.length; k += 7) m.v.push(...move(piece.v.slice(k, k + 3)), ...piece.v.slice(k + 3, k + 6), METAL, 1, 0);
  for (const q of piece.i) m.i.push(q + base);
}

const oval = ([x, y, z], a, b, c, rx, ry, rz) => (hypot((x - a) / rx, (y - b) / ry, (z - c) / rz) - 1) * min(rx, ry, rz);
const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * .25;
};

function head([x, y, z]) {
  const p = [abs(x), y, z];
  let d = oval(p, 0, .14, .06, .96, .86, .90);
  d = melt(d, oval(p, .33, -.30, -.18, .57, .40, .58), .24);
  d = melt(d, oval(p, 0, -.52, -.36, .44, .42, .50), .28);
  d = melt(d, oval(p, .08, -.78, -.72, .17, .13, .26), .17);
  return melt(d, oval(p, 0, -.93, -.55, .17, .09, .22), .12);
}

const MID = [0, -.12, -.12];
// yaw 0 is the nose
function onHead(yaw, up, out = 0) {
  const d = [sin(yaw) * cos(up), sin(up), -cos(yaw) * cos(up)];
  let a = 0, b = 2;
  for (let k = 0; k < 15; k++) {
    const r = (a + b) / 2;
    if (head(d.map((v, q) => MID[q] + v * r)) < 0) a = r;
    else b = r;
  }
  return d.map((v, q) => MID[q] + v * (a + out));
}

const LEAN = .40, LONG = .47;
const lidAt = (u, v, s, out) => {
  const x = u * LONG, y = v * (v > 0 ? .185 : .15) * (1 - u * u) + .03 * sin(u * 3);
  return onHead(s * (.62 + x * cos(LEAN) - y * sin(LEAN)), -.33 + x * sin(LEAN) + y * cos(LEAN), out);
};

function gatito() {
  const m = { ...blank(), uv: true };
  skin(m, 116, 88, METAL, (a, b) => {
    const yaw = a * PI * 2 - PI, up = (b - .5) * PI * .998, s = yaw < 0 ? -1 : 1;
    const x = s * yaw - .62, y = up + .33, u = (x * cos(LEAN) + y * sin(LEAN)) / LONG, v = (y * cos(LEAN) - x * sin(LEAN)) / .17;
    // darker right round the eyes, they were stickers without it
    const near = hypot(max(0, abs(u) - .5) * 2, v * .8);
    return [onHead(yaw, up), [mix(.30, 1, ease((near - .75) / .75)), 0]];
  });
  for (const s of [-1, 1]) {
    skin(m, 40, 16, EYE, (a, b) => {
      const u = a * 2 - 1, v = b * 2 - 1, fat = max(0, (1 - v * v) * (1 - u * u));
      return [lidAt(u, v, s, .012 + .085 * fat ** .8), [u, v]];
    });
    for (const [side, fat] of [[1, .058], [-1, .040]]) skin(m, 48, 8, METAL, (a, b) => {
      const u = a * 2 - 1, f = b * PI * 2, r = fat * (.35 + .65 * sin(min(1, max(0, a)) * PI));
      return [lidAt(u, side * 1.02, s, .02 + sin(f) * r * 1.4).map((q, w) => q + (w === 1 ? cos(f) * r : 0)), [1, 0]];
    });

    const low = [.50, .22, .04], tip = [1.36, 1.86, .10], wide = [.30, -.40, -.02];
    const ear = (u, b, z) => {
      const thin = max(0, 1 - b) ** .92 + .012, bow = sin(b * PI) * .07;
      return [s * (mix(low[0], tip[0], b) + .17 * (1 - b) + wide[0] * u * thin + bow), mix(low[1], tip[1], b) + wide[1] * u * thin - bow * .5, mix(low[2], tip[2], b) + wide[2] * u * thin + z * thin];
    };
    skin(m, 26, 26, METAL, (a, b) => [ear(cos(a * PI), b, sin(a * PI) * .36), [mix(.5, 1, ease(b * 4)), 0]]);
    skin(m, 12, 26, METAL, (a, b) => [ear(mix(-1, .16, a), b, -.30 * sin(a * PI * .82)), [mix(.6, 1, ease(b * 5)), 1]]);
    for (const [from, to] of [[.16, .55], [.55, 1]]) skin(m, 6, 26, METAL, (a, b) => {
      const deep = from < .5 ? a : 1 - a, lip = from < .5 ? -.16 * (1 - a) : 0;
      return [ear(mix(from, to, a), b, lip + deep * .24), [mix(.62, .20, deep * (1 - b * .5)), 1]];
    });
    for (const u of [-1, 1]) skin(m, 8, 26, METAL, (a, b) => {
      const c = ear(u, b, 0), r = .046 * (1 - b * .75), f = a * PI * 2;
      return [[c[0] + cos(f) * r, c[1] + sin(f) * r * .6, c[2] + sin(f) * r], [1, 0]];
    });
  }
  glue(m, one(ball, [0, 0, 0], [.075, .045, .05], METAL, 14, 8), ([x, y, z]) => [x * (1 + y * 9), y - .69, z - .985]);
  glue(m, one(hoop, .085, .032, METAL, 18, 8), ([x, y, z]) => [z, y + 1.03, x]);
  glue(m, one(hoop, .25, .040, METAL, 40, 10), ([x, y, z]) => [x, y + 1.32, z]);
  return m;
}

function estrella() {
  const m = { ...blank(), uv: true }, bar = [[1, 0], [.86, -.12], [.70, 0], [.86, .12], [1, 0]];
  const at = (k, [r, z]) => [sin(k * PI / 5) * r * (k % 2 ? .43 : 1), cos(k * PI / 5) * r * (k % 2 ? .43 : 1), z];
  for (let k = 0; k < 10; k++) for (let q = 0; q < 4; q++) {
    const [a, b, c, d] = [at(k, bar[q]), at(k + 1, bar[q]), at(k, bar[q + 1]), at(k + 1, bar[q + 1])];
    skin(m, 1, 1, STAR, (x, y) => [a.map((_, w) => mix(mix(a[w], b[w], x), mix(c[w], d[w], x), y)), [1, 0]]);
  }
  return m;
}

// crumpled plastic is flat bits with hard folds between them. the two extra numbers say how far the sides are
function bolsa(seed) {
  const m = { ...blank(), uv: true }, nx = 8, ny = 8;
  const at = (a, b) => {
    const edge = a === 0 || a === nx, end = b === 0 || b === ny;
    const x = (a + (edge ? 0 : rnd(a, b + seed) - .5) * .95) / nx * 2 - 1, y = (b + (end ? 0 : rnd(b + seed, a) - .5) * .95) / ny * 2 - 1;
    const w = .40 + .60 * ((1 - y) / 2) ** .62;
    return [x * w + (edge ? (rnd(b, seed) - .5) * .05 : 0), y + (b ? 0 : x * .05), (rnd(a + 9, b + seed) - .5) * .30 + .12 * x * x];
  };
  for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) {
    const q = [at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)];
    for (const c of rnd(a, b * 3 + seed) < .5 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) {
      const n = cross(sub(q[c[1]], q[c[0]]), sub(q[c[2]], q[c[0]])), l = hypot(...n), N = 6;
      const dot = (u, v) => {
        const [x, y, z] = [0, 1, 2].map(w => q[c[0]][w] * (1 - u - v) + q[c[1]][w] * u + q[c[2]][w] * v);
        // folds are never that straight
        return [x + .011 * sin(y * 13 + seed) + .007 * sin(y * 41 + x * 17), y + .011 * sin(x * 12 - seed) + .007 * sin(x * 37 - y * 19), z, n[0] / l, n[1] / l, n[2] / l, BAG, u, v];
      };
      for (let e = 0; e < N; e++) for (let f = 0; f < N - e; f++) for (const k of e + f < N - 1 ? [0, 1] : [0]) {
        const base = m.v.length / 9, u = e / N, v = f / N, w = 1 / N;
        m.v.push(...(k ? dot(u + w, v + w) : dot(u, v)), ...dot(u + w, v), ...dot(u, v + w));
        m.i.push(base, base + 1, base + 2);
      }
    }
  }
  return m;
}

const eslabon = { ...blank(), uv: true };
glue(eslabon, shapes.link);
Object.assign(shapes, {
  gatito: gatito(), estrella: estrella(), bolsa: bolsa(3), bolsa2: bolsa(41), eslabon,
  chispa: one(sheet, 1, 1, SPARK, (a, b) => [[a * 2 - 1, b * 2 - 1, 0], [0, 0, -1]]),
});

// the bag with the little devil cat in it
export function gato({ far, t, kick, bass }) {
  const p = pile(), swing = sin(t * 1.3) * .045 + kick * .02;
  const bag = place(0, 1.75, 0, 0, sin(t * .5) * .10, swing), on = m => mul(bag, m);
  const cat = on(place(-.02, -1.52, -.04, .09 + sin(t * 1.1) * .03, .33 + sin(t * .8) * .09, -.24 + swing * 1.2, .50));
  p.add('gatito', cat, .75 + kick * .7 + bass * .2);

  const top = mul(cat, place(0, 1.60, 0)), links = pile();
  chain(links, [top[3], top[7], top[11]], [-.22 + swing * .5, 1.95, .05], .03, .046, false);
  p.solid.eslabon = links.solid.link;

  for (const [x, y, r, k] of [[-.98, -1.36, .20, 0], [-.80, -1.80, .10, 1], [-.74, -2.22, .085, 2], [.98, -2.05, .11, 3], [.86, -.62, .07, 4]]) {
    p.add('estrella', on(place(x, y, -.02, .1, .25 + sin(t * .9 + k) * .35, .14 + k * 1.3 + sin(t * .7 + k) * .06, r)), 0, 0, k);
  }
  // the rest of what is in the bag. nothing in front of him
  for (let k = 0; k < 21; k++) {
    const low = k < 14, x = low ? -.2 + rnd(k, 41) * 1.35 : (k % 2 ? 1 : -1) * (.86 + rnd(k, 42) * .28), y = low ? -2.36 + rnd(k, 43) * .22 : -1.95 + rnd(k, 44) * .30, hop = kick * .05 * rnd(k, 45);
    p.add('pill', on(place(x, y + hop, -.16 + rnd(k, 46) * .22, -.5 + rnd(k, 47) * 1.5, (rnd(k, 48) - .5) * 2.2, k * 2, .060 + .035 * rnd(k, 40))), k % 4, floor(rnd(k, 49) * 3) / 2, k, 1.15);
  }
  for (let k = 0; k < 26; k++) {
    const a = k < 16 ? -.5 + k * .115 : (k % 2 ? 1 : -1) * (.80 + rnd(k, 51) * .4), y = k < 16 ? -2.36 + rnd(k, 52) * .3 : -2.2 + rnd(k, 53) * .9;
    p.see('ice', on(place(a, y + kick * .03 * rnd(k, 54), -.2 + rnd(k, 55) * .3, k, k * 2 + sin(t + k) * .1, k * 3, .030 + .03 * rnd(k, 56), .05 + .05 * rnd(k, 57), .032)), 0, 1, k);
  }
  p.see('bolsa', on(place(0, -1.12, .30, 0, 0, 0, 1.58, 1.30, 1)), 1, 0, 0);
  p.see('bolsa2', on(place(0, -1.12, -.34, 0, 0, 0, 1.52, 1.28, 1)), .8, 1, .5);

  for (let k = 0; k < 30; k++) {
    const x = -10 + (k * .83) % 20, tall = 1.2 + rnd(k, 2) * 2.6 + (x > 2 ? 1.8 : -1);
    p.add('block', place(x, tall - 1.5, 10 + rnd(k) * 6, 0, 0, 0, .7, tall, .7), .36 + kick * .4, .42, rnd(k, 3), .5);
  }
  for (let k = 0; k < 26; k++) {
    const x = (rnd(k, 5) - .5) * 11, y = k < 9 ? -.35 - rnd(k) * .1 : -.1 + rnd(k, 6) * 3.4;
    p.see('chispa', place(x, y, 7 + rnd(k, 7) * 2, 0, 0, 0, .07 + rnd(k, 8) * .09), .35 + .35 * rnd(k, 9) + kick * .3, 0, k);
  }
  rain(p, [0, 0, 3], t, 40, 3, .10);
  const a = -.06 + sin(t * .45) * .12, away = 2.42 - min(.45, far * .040);
  return {
    ...p, bare: 1, trail: .25, cam: { eye: [sin(a) * away, .42 + sin(t * .6) * .04, -cos(a) * away], to: [.02, .32, 0], roll: sin(t * .5) * .03 - .02, zoom: 1.0 },
    air: [.026, .029, .031, .050],
    lamps: [[.45 + sin(t * .9) * .5, 1.3, -1.9, 2.2 + 1.6 * kick], [1.8, 1.0, -.6, 1.6], [-1.7, .5, -.8, 1.3], [.2, 1.6, 1.3, 2]],
    wet: [[-1.5, -1]],
  };
}
