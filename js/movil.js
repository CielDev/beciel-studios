import { blank, slab, lathe, ball, tube, link, quad, join, place, sheet, mix } from './formas.js';

const { sin, cos, abs, sign, PI, max } = Math;

export const LCD = { x: 0, y: .475, w: .415, h: .503, z: .188 };

// a phone from 2002, fat in the middle
const waist = ([x, y, z]) => [x * (1 + .035 * cos(y * 2.2)), y, z + .012 * (1 - (x / .62) ** 2) * sign(z)];

export const body = () => slab(blank(), .605, 1.30, 3.4, [[.125, -.17], [.07, -.158], [.03, -.128], [.007, -.085], [0, -.04], [0, .04], [.007, .085], [.03, .128], [.07, .158], [.125, .17]], 72, waist);
export const seam = () => slab(blank(), .612, 1.307, 3.4, [[.02, -.010], [0, -.006], [0, .006], [.02, .010]], 72, waist);
export const glass = () => slab(blank(), .478, .590, 5.5, [[0, .150], [0, .180], [.008, .190], [.022, .194]], 56);
export const lcd = () => quad(LCD.w, LCD.h);

export function antenna() {
  const m = blank();
  join(m, lathe(blank(), [[0, 0], [.088, 0], [.088, .16], [.074, .20], [.06, .22]]), place(.40, 1.16, -.03));
  join(m, lathe(blank(), [[.052, .2], [.047, .58], [.058, .60], [.060, .69], [.045, .73], [0, .74]]), place(.40, 1.16, -.03));
  return m;
}

export function speaker() {
  const m = blank();
  for (let k = -3; k < 4; k++) join(m, slab(blank(), .014, .030 - abs(k) * .003, 3, [[0, 0], [.003, .004]], 12), place(k * .043, 1.155, .176));
  return m;
}

// [x, y, half wide, half tall, what it does]
export const KEYS = [
  [0, -.265, .165, .098, 'ok'], [-.385, -.235, .115, .058, 'izq'], [.385, -.235, .115, .058, 'der'],
  ...'123456789*0#'.split('').map((q, k) => [(k % 3 - 1) * .345, -.475 - (k / 3 | 0) * .188 + (k % 3 === 1 ? -.018 : 0), .142, .070, q]),
];

export const key = (w, h) => slab(blank(), w, h, 2.35, [[0, 0], [0, .018], [.006, .032], [.018, .043], [.034, .049]], 32, ([x, y, z]) => [x, y, z + .012 * (1 - (x / w) ** 2)]);
export const rim = (w, h) => slab(blank(), w + .020, h + .020, 2.35, [[0, 0], [.004, .012], [.014, .015]], 32);

const heart = t => [.8 * sin(t) ** 3, .68 * cos(t) - .26 * cos(2 * t) - .10 * cos(3 * t) - .04 * cos(4 * t) + .06];
// half a heart, the crack is the same zigzag on both sides
export function half(s) {
  const m = blank(), crack = y => .13 * (abs((y * 2.6 + 9) % 2 - 1) * 2 - 1);
  for (const f of [-1, 1]) sheet(m, 14, 20, (a, b) => {
    const t = mix(.02, PI - .02, b), [x, y] = heart(t), low = Math.min(y, .33), c = crack(low) * max(0, x) ** .3, r = 1 - a;
    const px = s > 0 ? mix(c, x, r) : -mix(-c, x, r);
    return [px, mix(low, y, r), f * .26 * Math.sqrt(max(0, 1 - r ** 3)) * (.35 + .65 * Math.min(1, x * 1.6))];
  });
  return m;
}

export function bell() {
  const m = lathe(blank(), [[0, .30], [.10, .29], [.17, .22], [.20, .08], [.25, -.10], [.33, -.18], [.33, -.21], [.27, -.20], [.17, -.02]], 28);
  join(m, ball(blank(), .075), place(0, -.22, 0));
  join(m, tube(blank(), a => [cos(a * PI * 2) * .07, .35 + sin(a * PI * 2) * .07, 0], .020, 18, 6));
  return m;
}

// what goes in the little boxes, more or less 1 tall

export function mini() {
  const m = slab(blank(), .235, .50, 3.2, [[.05, -.075], [.012, -.05], [0, 0], [.012, .05], [.05, .075]], 28);
  // black glass, so you can tell its a phone when its this small
  const face = slab(blank(), .165, .170, 5, [[0, .06], [.0, .092], [.012, .098]], 20);
  for (let k = 0; k < 9; k++) join(face, ball(blank(), .046, .030, .028, 8), place((k % 3 - 1) * .125, -.30 - (k / 3 | 0) * .115, .078));
  for (let k = 8; k < face.v.length; k += 11) face.v[k] = .1;
  join(m, face, place(0, .20, 0));
  return join(m, lathe(blank(), [[.034, 0], [.028, .26], [.040, .27], [.036, .33], [0, .34]], 10), place(.15, .46, 0));
}

export function moviles() {
  const m = blank(), one = mini(), l = link(.050, .042, .019);
  join(m, one, place(.02, 0, .085, 0, .18, .62));
  join(m, one, place(-.02, 0, -.085, 0, -.18, -.62));
  // tied together, once round the middle
  for (let k = 0; k < 22; k++) {
    const t = k / 22 * PI * 2, d = t + .01, p = q => [cos(q) * .36, sin(q) * .10 - .02, sin(q) * .245], a = p(t), b = p(d);
    join(m, l, place(...a, 0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), PI / 2 + .25 * cos(t), 1));
  }
  return m;
}

export function candado() {
  const m = slab(blank(), .31, .25, 4, [[.05, -.12], [.012, -.10], [0, -.06], [0, .06], [.012, .10], [.05, .12]], 32, ([x, y, z]) => [x, y - .17, z]);
  join(m, tube(blank(), a => {
    const t = mix(-.35, PI + .35, a), low = Math.min(0, sin(t));
    return [cos(Math.min(PI, max(0, t))) * .20, .16 + max(0, sin(t)) * .22 + low * .5, 0];
  }, .050, 28, 10));
  join(m, ball(blank(), .055, .055, .03, 12), place(0, -.13, .125));
  return join(m, slab(blank(), .022, .06, 4, [[0, 0], [0, .03]], 10), place(0, -.21, .115));
}

// a drop of chrome, hangs from 0
export const gota = () => lathe(blank(), [[0, 0], [.018, -.02], [.014, -.30], [.022, -.55], [.060, -.80], [.075, -.90], [.055, -.97], [0, -1]], 14);
export const bolita = () => ball(blank(), 1, 1, 1, 14);
export const eslabon = () => link(.030, .031, .0125);
export const puerta = () => slab(blank(), .5, 1, 14, [[.02, -.03], [0, -.02], [0, .02], [.02, .03]], 32);
export const marco = () => {
  const m = blank();
  for (const s of [-1, 1]) join(m, slab(blank(), .05, 1.09, 8, [[.01, -.05], [0, -.03], [0, .05], [.015, .065]], 20), place(s * 1.05, 0, 0));
  for (const s of [-1, 1]) join(m, slab(blank(), 1.09, .05, 8, [[.01, -.05], [0, -.03], [0, .05], [.015, .065]], 20), place(0, s * 1.04, 0));
  return m;
};
