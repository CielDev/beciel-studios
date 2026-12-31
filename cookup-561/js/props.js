import * as M from './mesh.js';

const { blank, sheet, box, ball, lathe, rod, join, face, shapes, CHROME, RUBBER, LEATHER, CREAM, BLOCK } = M;
const { sin, cos, abs, PI } = Math;

export const one = (fn, ...a) => {
  const m = blank();
  fn(m, ...a);
  return m;
};
export const cube = (mat, r = 0, seg = 1) => one(box, [0, 0, 0], [1, 1, 1], r, mat, seg);

// a ring lying in xy, or a piece of one
export function hoop(m, big, fat, mat, nu = 32, nv = 8, from = 0, to = PI * 2, at = [0, 0, 0]) {
  sheet(m, nu, nv, mat, (a, b) => {
    const t = from + a * (to - from), f = b * PI * 2, c = cos(t), s = sin(t);
    const n = [c * cos(f), s * cos(f), sin(f)];
    return [[c * big + n[0] * fat + at[0], s * big + n[1] * fat + at[1], n[2] * fat + at[2]], n];
  });
}

// turns a piece round z before gluing it on
export function spun(m, piece, t) {
  join(m, piece, ([x, y, z]) => [x * cos(t) + y * sin(t), y * cos(t) - x * sin(t), z]);
}

function tv() {
  const m = blank();
  box(m, [0, 0, .1], [.62, .5, .30], .06, RUBBER, 4, ([x, y, z]) => [x * (z > .25 ? .8 : 1), y * (z > .25 ? .8 : 1), z]);
  sheet(m, 10, 8, M.TV, (a, b) => {
    const x = a * 2 - 1, y = b * 2 - 1;
    return [[x * .44 - .08, y * .39, -.225 + (x * x + y * y) * .018], [x * .15, y * .15, -1]];
  });
  for (const [x, y, w, h] of [[-.08, .42, .49, .035], [-.08, -.42, .49, .035], [-.56, 0, .035, .45], [.40, 0, .035, .45]]) box(m, [x, y, -.225], [w, h, .03], .015, M.PLASTIC, 2);
  for (const y of [.26, .06]) ball(m, [.51, y, -.21], [.055, .055, .035], CHROME, 10, 5);
  for (let k = 0; k < 5; k++) box(m, [.51, -.12 - k * .055, -.205], [.05, .008, .01], 0, CHROME, 1);
  for (const s of [-1, 1]) join(m, one(rod, [0, 0, 0], .008, .55, CHROME, 5), ([x, y, z]) => [x + s * y * .55, y + .48, z + .1]);
  return m;
}

// the cones are apart so they can jump
function cab() {
  const m = blank();
  box(m, [0, 0, .1], [.5, .9, .36], .03, RUBBER, 3);
  hoop(m, .39, .022, CHROME, 28, 5, 0, PI * 2, [0, -.36, -.27]);
  hoop(m, .22, .018, CHROME, 22, 5, 0, PI * 2, [0, .46, -.27]);
  for (const x of [-.46, .46]) for (const y of [-.86, .86]) ball(m, [x, y, -.26], [.03, .03, .02], CHROME, 6, 4);
  return m;
}

function cone() {
  const m = blank();
  join(m, one(lathe, [[1, 0], [.93, .07], [.82, .02], [.36, -.30], [.32, -.30]], M.PLASTIC, 24), ([x, y, z]) => [x, z, -y]);
  ball(m, [0, 0, .24], [.36, .36, .20], CHROME, 14, 7);
  return m;
}

function cake() {
  const m = blank();
  lathe(m, [[0, 0], [1.25, 0], [1.32, .03], [1.25, .05], [0, .05]], CHROME, 48);
  lathe(m, [[.98, .05], [1, .1], [1, .62], [.95, .70], [.86, .72], [0, .72]], CREAM, 48);
  // icing running down the side
  sheet(m, 72, 6, CREAM, (a, b) => {
    const t = a * PI * 2, low = .16 + .13 * sin(t * 9) + .10 * sin(t * 14 + 1), r = b < .15 ? .97 : 1.03 + .03 * sin(b * PI);
    return [[cos(t) * r, .74 - b * low, sin(t) * r], [cos(t), .6 - b, sin(t)]];
  });
  for (let k = 0; k < 14; k++) {
    const t = k / 14 * PI * 2, x = cos(t) * .84, z = sin(t) * .84;
    ball(m, [x, .77, z], [.12, .07, .12], CREAM, 9, 5);
    ball(m, [x, .85, z], [.06, .06, .06], CREAM, 7, 4);
  }
  for (let k = 0; k < 26; k++) ball(m, [cos(k / 13 * PI) * 1.03, .09, sin(k / 13 * PI) * 1.03], [.075, .065, .075], CREAM, 7, 4);
  return m;
}

function candle() {
  const m = blank();
  rod(m, [0, 0, 0], .028, .42, M.FOAM, 10);
  rod(m, [0, .42, 0], .005, .04, RUBBER, 4);
  return m;
}

// eight sides and eight screws. the middle is empty so the camera can go in
function watch() {
  const m = blank();
  const on = (t, r, z) => [sin(t) * r, cos(t) * r, z];
  for (let k = 0; k < 8; k++) {
    const a = (k - .5) * PI / 4, b = (k + .5) * PI / 4;
    const ring = [[1.24, .22], [1.18, 0], [1.08, -.13], [.86, -.15], [.82, .05]];
    for (let q = 0; q < 4; q++) face(m, [on(a, ...ring[q]), on(b, ...ring[q]), on(b, ...ring[q + 1]), on(a, ...ring[q + 1])], q ? CHROME : M.PAINT);
    ball(m, on(k * PI / 4, .97, -.15), [.045, .045, .025], RUBBER, 6, 3);
  }
  for (let k = 0; k < 12; k++) spun(m, one(box, [0, .70, .02], [k % 3 ? .018 : .034, .075, .012], 0, CHROME, 1), k * PI / 6);
  box(m, [1.27, 0, .08], [.09, .10, .09], .03, CHROME, 3);
  return m;
}

function star() {
  const m = blank(), p = q => [sin(q * PI / 5) * (q % 2 ? .42 : 1), cos(q * PI / 5) * (q % 2 ? .42 : 1), 0];
  for (let k = 0; k < 10; k++) for (const z of [-.22, .22]) face(m, [p(k), p(k + 1), [0, 0, z]], CHROME);
  return m;
}

function mic() {
  const m = blank();
  lathe(m, [[0, -.30], [.075, -.30], [.085, -.27], [.085, .02], [.10, .04], [.10, .07], [.085, .08]], CHROME, 24);
  lathe(m, [[.085, .08], [.105, .13], [.105, .25], [.08, .32], [.03, .35], [0, .355]], M.KEYS, 24);
  for (const y of [.13, .19, .25]) lathe(m, [[.107, y], [.112, y + .008], [.107, y + .016]], CHROME, 24);
  for (const x of [-.16, .16]) box(m, [x, .02, 0], [.012, .26, .02], .008, CHROME, 2);
  hoop(m, .16, .012, CHROME, 18, 5, PI, PI * 2, [0, -.24, 0]);
  return m;
}

Object.assign(shapes, {
  block: cube(BLOCK), slab: cube(M.CONCRETE), dark: cube(RUBBER), glow: cube(M.LAMP), soft: cube(LEATHER, .35, 6),
  stick: one(rod, [0, -1, 0], 1, 2, CHROME, 8),
  cable: one(rod, [0, -1, 0], 1, 2, RUBBER, 6),
  hoop: one(hoop, 1, .06, CHROME, 40, 8),
  bill: one(sheet, 28, 12, M.BILL, (a, b) => {
    const w = a * 9 + b * 6, e = b * 11 - a * 4;
    return [[a * 2 - 1, (b - .5) * 1.1, .22 * sin(a * 5) + .08 * b + .022 * sin(w) + .014 * sin(e)], [-.55 * cos(a * 5) - .10 * cos(w) + .03 * cos(e), -.07 - .12 * cos(w) - .14 * cos(e), 1]];
  }),
  tv: tv(), cab: cab(), cone: cone(), cake: cake(), candle: candle(),
  flame: one(lathe, [[0, 0], [.6, .3], [.8, .7], [.55, 1.3], [.2, 2], [0, 2.6]], M.LAMP, 10),
  watch: watch(), star: star(), mic: mic(),
  curtain: one(sheet, 60, 10, M.CLOTH, (a, b) => [[a * 2 - 1, b * 2 - 1, sin(a * 44) * .07 * (1.3 - b * .5)], [-cos(a * 44) * 1.5, 0, 1]]),
  pillow: one(box, [0, 0, 0], [.62, .19, .38], .18, M.CLOTH, 9, ([x, y, z]) => [x, y * (1.25 - x * x * 1.3 - z * z * 1.6), z]),
  sheet: one(sheet, 110, 110, M.SHEET, (a, b) => [[a * 2 - 1, 0, b * 2 - 1], [0, 1, 0]]),
  pocket: one(sheet, 64, 60, M.DENIM, (a, b) => {
    const t = a * PI * 2, z = b * 2 - 1, r = 1 + .10 * sin(t * 3 + z * 9) + .06 * sin(t * 7 - z * 23) + .05 * sin(z * 41 + t);
    return [[cos(t) * r, sin(t) * r * .82, z], [-cos(t), -sin(t), 0]];
  }),
  drop: one(sheet, 28, 40, M.LIQUID, (a, b) => {
    const t = a * PI * 2, y = b * 2 - 1, r = .55 + .45 * abs(y) ** 3 + .10 * sin(y * 9);
    return [[cos(t) * r, y, sin(t) * r], [cos(t), 0, sin(t)]];
  }),
  blob: one(ball, [0, 0, 0], [1, 1, 1], M.LIQUID, 36, 22),
  bead: one(ball, [0, 0, 0], [1, 1, 1], CHROME, 12, 8),
  // a mirror with the edges cut, and the same one after a kick
  mirror: one(box, [0, 0, 0], [1, 1, 1], 0, M.MIRROR, 1),
  puff: one(sheet, 1, 1, M.SMOKE, (a, b) => [[a * 2 - 1, b * 2 - 1, 0], [0, 0, -1]]),
});
