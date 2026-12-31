import * as M from './mesh.js';
import { one, hoop } from './props.js';
import { place, mul } from './stage.js';
import { between, rnd } from './scenes/kit.js';

const { blank, sheet, box, ball, lathe, rod, shapes, CHROME, RUBBER } = M;
const { sin, cos, max, PI, floor } = Math;
const PILL = 30, SIGN = 31, PAPER = 32, CHARM = 33, FOIL = 34;

// join() leaves the normals alone, these get turned so they need both
function tip(m, piece, turn, [x, y, z] = [0, 0, 0]) {
  const base = m.v.length / 7;
  for (let k = 0; k < piece.v.length; k += 7) {
    const [a, b, c] = turn(piece.v.slice(k, k + 3));
    m.v.push(a + x, b + y, c + z, ...turn(piece.v.slice(k + 3, k + 6)), piece.v[k + 6]);
  }
  for (const i of piece.i) m.i.push(i + base);
}

// small stuff that ends up everywhere: pills, paper, charms and signs.
// pill: light is the drawing (heart star cat phone), pink is the colour (0 pink, .5 grey, 1 lilac)
function pill(n) {
  const m = blank(), q = one(lathe, [[0, -.46], [.55, -.44], [.84, -.34], [.94, -.24], [1, -.20], [1, .20], [.94, .24], [.84, .34], [.55, .44], [0, .46]], PILL, n);
  tip(m, q, ([x, y, z]) => [x, -z, y]);
  return m;
}

function blister() {
  const m = blank();
  box(m, [0, 0, 0], [.62, 1, .012], .012, FOIL, 3);
  for (let k = 0; k < 8; k++) ball(m, [k % 2 ? .28 : -.28, .72 - floor(k / 2) * .48, -.02], [.19, .19, .15], FOIL, 14, 8);
  return m;
}

// waves are baked in, a flat square looked like a tile
const paper = (n, wave) => one(sheet, n, n, PAPER, (a, b) => {
  const x = a * 2 - 1, y = b * 2 - 1, z = q => wave * (sin(q * 2.6 + y * 1.1) + .5 * y * y), e = .01;
  return [[x, y, z(x)], [(z(x + e) - z(x - e)) / e * .5, wave * y, -1]];
});

function omamori() {
  const m = blank();
  box(m, [0, -.1, 0], [.52, .80, .11], .07, CHARM, 5, ([x, y, z]) => [x * (y > .45 ? 1 - (y - .45) * 1.1 : 1), y, z * (1.15 - y * y * .5)]);
  hoop(m, .10, .035, CHARM, 14, 6, 0, PI * 2, [-.12, .78, -.06]);
  hoop(m, .10, .035, CHARM, 14, 6, 0, PI * 2, [.12, .78, -.06]);
  ball(m, [0, .74, -.07], [.075, .075, .06], CHARM, 8, 5);
  return m;
}

function luckyCat() {
  const m = blank();
  ball(m, [0, -.45, 0], [.48, .52, .42], CHROME, 18, 12);
  ball(m, [0, .28, -.03], [.46, .39, .38], CHROME, 18, 12);
  for (const s of [-1, 1]) {
    tip(m, one(lathe, [[.16, 0], [.10, .15], [0, .30]], CHROME, 7), q => q, [s * .27, .54, 0]);
    ball(m, [s * .17, .30, -.385], [.055, .022, .02], RUBBER, 8, 4);
    ball(m, [s * .24, -.88, -.16], [.18, .11, .22], CHROME, 10, 6);
  }
  // the paw thats up, the other one holds the bell
  rod(m, [.46, -.25, -.12], .12, .72, CHROME, 9);
  ball(m, [.46, .50, -.15], [.15, .16, .15], CHROME, 10, 6);
  ball(m, [-.30, -.38, -.36], [.13, .12, .12], CHROME, 10, 6);
  ball(m, [0, .20, -.42], [.04, .03, .03], RUBBER, 6, 4);
  tip(m, one(hoop, .33, .045, RUBBER, 18, 5), ([x, y, z]) => [x, z, -y], [0, -.06, -.02]);
  ball(m, [0, -.16, -.40], [.10, .10, .10], CHROME, 10, 7);
  hoop(m, .07, .025, CHROME, 12, 5, 0, PI * 2, [0, .72, 0]);
  return m;
}

function bell() {
  const m = blank();
  ball(m, [0, 0, 0], [1, .95, 1], CHROME, 18, 12);
  hoop(m, .22, .08, CHROME, 12, 5, 0, PI * 2, [0, 1.08, 0]);
  box(m, [0, -.55, 0], [.07, .3, 1.0], .02, RUBBER, 2);
  for (const s of [-1, 1]) ball(m, [s * .34, -.42, -.78], [.13, .13, .13], RUBBER, 7, 5);
  return m;
}

// lit on both sides, thats the way they stick out of a wall
function sign(w, h, deep = .158) {
  const m = blank();
  box(m, [0, 0, 0], [w + .10, h + .10, deep - .008], .03, M.PAINT, 2);
  for (const s of [-1, 1]) sheet(m, 1, 1, SIGN, (a, b) => [[(a * 2 - 1) * w, (b * 2 - 1) * h, s * deep], [0, 0, s]]);
  for (const y of [h * .6, -h * .6]) box(m, [w + .3, y, 0], [.22, .03, .03], 0, CHROME, 1);
  return m;
}

function vending() {
  const m = blank();
  box(m, [0, 1, 0], [.52, 1, .38], .04, M.PAINT, 3);
  sheet(m, 1, 1, SIGN, (a, b) => [[(a * 2 - 1) * .43, 1.36 + (b * 2 - 1) * .50, -.388], [0, 0, -1]]);
  box(m, [-.10, .36, -.385], [.30, .10, .02], .015, RUBBER, 2);
  box(m, [.34, .62, -.385], [.07, .13, .015], .01, CHROME, 2);
  for (const x of [-.455, .455]) box(m, [x, 1.36, -.39], [.02, .53, .02], .01, CHROME, 1);
  return m;
}

function lantern() {
  const m = blank(), line = [];
  for (let k = 0; k <= 26; k++) {
    const y = k / 13 - 1;
    line.push([.34 + .40 * Math.sqrt(max(0, 1 - y * y)) + (k % 2 ? .025 : 0), y * .85]);
  }
  lathe(m, line, M.CLOTH, 20);
  for (const s of [-1, 1]) lathe(m, [[0, s * .86 - .05], [.36, s * .86 - .05], [.36, s * .86 + .05], [0, s * .86 + .05]], RUBBER, 20);
  return m;
}

// little curtain over a door, cut in strips
function noren() {
  const m = blank();
  for (let k = 0; k < 3; k++) sheet(m, 10, 10, CHARM, (a, b) => {
    const x = -1 + (k + .02 + a * .96) * 2 / 3, low = 1 - b;
    return [[x, b - 1, .05 * low * sin(x * 11 + k * 2)], [-.55 * low * cos(x * 11 + k * 2), 0, -1]];
  });
  box(m, [0, .02, 0], [1.08, .022, .022], .02, CHROME, 3);
  return m;
}

Object.assign(shapes, {
  pill: pill(30), pillFar: pill(12), blister: blister(), blotter: paper(24, .10), tab: paper(3, .06),
  omamori: omamori(), luckyCat: luckyCat(), bell: bell(), sign: sign(.5, 2), signWide: sign(1.6, .4, .12), vending: vending(), lantern: lantern(), noren: noren(),
});

// a phone strap. m is the phone, it always hangs straight down whatever the phone does
export function strap(p, m, t, id, size = .1, what = ['omamori', 'luckyCat', 'bell'][floor(rnd(id, 3) * 3)]) {
  const at = mul(m, place(.42, 1.12, .05)), a = [at[3], at[7], at[11]], w = sin(t * 1.7 + id) * .25, long = size * 1.9;
  const b = [a[0] + sin(w) * long, a[1] - cos(w) * long, a[2]];
  p.add('cable', between(a, b, size * .045), 0, 0, 0, 5);
  p.add(what, place(b[0] + sin(w) * size * .8, b[1] - cos(w) * size * .8, b[2], 0, sin(t * .8 + id) * .7, w, what === 'bell' ? size * .5 : size), 0, id % 6, id, 1.4);
}

// one pill turning in the air
export function pastilla(p, x, y, z, t, id, size, far) {
  p.add(far ? 'pillFar' : 'pill', place(x, y, z, t * (.4 + rnd(id)) + id, t * (.3 + rnd(id, 2)) + id * 2, id, size), floor(rnd(id, 4) * 4), floor(rnd(id, 5) * 3) / 2, id, 1.25);
}
