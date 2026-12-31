import { place, mul } from '../stage.js';
import { shapes, blank, sheet, box, ball, rod, join, face, cross, CHROME, RUBBER } from '../mesh.js';
import { one } from '../props.js';
import { LCD, NUMBER } from '../shaders/mats/teclado.js';
import { sin, cos, abs, min, max, floor, exp, PI, hypot, rnd, ease, mix, path, pile, chain, rain } from './kit.js';

const PINK = 60, KEY = 61, DOTS = 62, BLACK = 63, INK = 64;

const pow = (v, e) => Math.sign(v) * abs(v) ** e;

// squarish pebble seen from above, line is how it goes from the middle of the top to the bottom: [size, extra, height]
function pebble(m, w, d, e, line, mat, n = 56) {
  const last = line.length - 1;
  sheet(m, n, last, mat, (a, b) => {
    const t = a * PI * 2, k = Math.round(b * last), [size, more, y] = line[k], u = line[max(0, k - 1)], v = line[min(last, k + 1)];
    const out = (v[0] - u[0]) * min(w, d) + v[1] - u[1], down = u[2] - v[2];
    const nx = pow(cos(t), 2 - 2 / e) / w, nz = pow(sin(t), 2 - 2 / e) / d, l = hypot(nx, nz);
    return [[pow(cos(t), 2 / e) * (w * size + more), y, pow(sin(t), 2 / e) * (d * size + more)], [nx / l * down, out + 1e-5, nz / l * down]];
  });
}

const TOP = .36, top = (x, z) => TOP - .07 * ((abs(x) / .86) ** 3.2 + (abs(z) / .41) ** 3.2) ** .94;

function rubber() {
  const m = blank(), line = [];
  for (let k = 0; k < 8; k++) line.push([k / 7, 0, TOP - .07 * (k / 7) ** 3]);
  for (let k = 1; k < 7; k++) line.push([1, .13 * sin(k * PI / 12), TOP - .07 - .13 * (1 - cos(k * PI / 12))]);
  line.push([1, .135, .1], [1, .14, 0], [1, .14, -.3]);
  pebble(m, .86, .41, 3.2, line, KEY);
  return m;
}

function slab(w, d, high, r, e, mat, n) {
  const line = [[0, 0, 0], [.5, 0, 0], [.85, 0, 0], [1, 0, 0]];
  for (let k = 1; k < 9; k++) line.push([1, r * sin(k * PI / 16), -r * (1 - cos(k * PI / 16))]);
  for (let k = 0; k < 9; k++) line.push([1, r * cos(k * PI / 16), -high + r * (1 - sin(k * PI / 16))]);
  return one(pebble, w - r, d - r, e, line.concat([[0, 0, -high]]), mat, n);
}

const arc = (x, y, rx, ry, from, to, n = 14) => Array.from({ length: n + 1 }, (_, k) => {
  const t = (from + (to - from) * k / n) * PI / 180;
  return [x + cos(t) * rx, y + sin(t) * ry];
});
const bowl = arc(.27, .3, .25, .28, 0, 360, 18);

// letters made of strokes, 1 is how tall a number is
const pen = {
  0: [arc(.3, .5, .28, .48, 0, 360, 26)],
  1: [[[.10, .76], [.36, .98], [.36, .02]]],
  2: [[...arc(.3, .70, .27, .28, 170, -35, 16), [.03, .02], [.60, .02]]],
  3: [arc(.28, .74, .25, .24, 155, -90), arc(.28, .26, .29, .24, 90, -155)],
  4: [[[.46, .02], [.46, .98], [.02, .30], [.63, .30]]],
  5: [[[.54, .98], [.12, .98], [.07, .55], ...arc(.28, .32, .29, .30, 118, -150, 16)]],
  6: [arc(.30, .30, .27, .28, 0, 360, 20), [[.48, .98], [.24, .72], [.08, .48], [.03, .30]]],
  7: [[[.03, .98], [.58, .98], [.22, .02]]],
  8: [arc(.3, .75, .23, .22, 0, 360, 18), arc(.3, .27, .28, .26, 0, 360, 20)],
  9: [arc(.30, .70, .27, .28, 0, 360, 20), [[.12, .02], [.36, .28], [.52, .52], [.57, .70]]],
  '*': [30, 90, 150].map(t => [t, t + 180].map(q => arc(.3, .5, .27, .27, q, q, 1)[0])),
  '#': [[[.18, .12], [.26, .88]], [[.40, .12], [.48, .88]], [[.02, .36], [.60, .36]], [[.06, .64], [.64, .64]]],
  a: [bowl, [[.52, .58], [.52, .02]]], b: [bowl, [[.02, .98], [.02, .02]]], c: [arc(.27, .3, .25, .28, 50, 310)], d: [bowl, [[.52, .98], [.52, .02]]],
  e: [[[.04, .30], [.52, .30], ...arc(.27, .3, .25, .28, 5, 315, 16)]], f: [[...arc(.34, .78, .16, .20, 70, 180, 6), [.18, .02]], [[.02, .56], [.40, .56]]],
  g: [bowl, [[.52, .58], [.52, -.10], ...arc(.27, -.10, .25, .20, 0, -150, 8)]], h: [[[.04, .98], [.04, .02]], [...arc(.27, .33, .23, .25, 180, 0, 10), [.50, .02]]],
  i: [[[.2, .58], [.2, .02]], [[.2, .80], [.2, .92]]], j: [[[.3, .58], [.3, -.12], ...arc(.14, -.12, .16, .18, 0, -110, 6)], [[.3, .80], [.3, .92]]],
  k: [[[.04, .98], [.04, .02]], [[.46, .58], [.06, .26]], [[.18, .36], [.50, .02]]], l: [[[.2, .98], [.2, .02]]],
  m: [[[0, .58], [0, .02]], [...arc(.15, .40, .15, .18, 180, 0, 8), [.30, .02]], [...arc(.45, .40, .15, .18, 180, 0, 8), [.60, .02]]],
  n: [[[.04, .58], [.04, .02]], [...arc(.27, .33, .23, .25, 180, 0, 10), [.50, .02]]], o: [bowl],
  p: [bowl, [[.02, .58], [.02, -.32]]], q: [bowl, [[.52, .58], [.52, -.32]]], r: [[[.10, .58], [.10, .02]], arc(.32, .33, .22, .25, 180, 65, 7)],
  s: [[...arc(.26, .44, .20, .14, 40, 270, 9), ...arc(.26, .16, .22, .14, 90, -140, 9)]], t: [[[.2, .84], [.2, .14], ...arc(.34, .14, .14, .12, 180, 290, 5)], [[.02, .56], [.42, .56]]],
  u: [[[.04, .58], ...arc(.27, .27, .23, .25, 180, 360, 10), [.50, .58]], [[.50, .3], [.50, .02]]], v: [[[.02, .58], [.26, .02], [.50, .58]]],
  w: [[[-.02, .58], [.14, .02], [.29, .50], [.44, .02], [.60, .58]]], x: [[[.04, .58], [.48, .02]], [[.48, .58], [.04, .02]]],
  y: [[[.02, .58], [.27, .04]], [[.50, .58], [.16, -.32]]], z: [[[.04, .58], [.48, .58], [.04, .02], [.50, .02]]],
};

const unit = v => v.map(q => q / (hypot(...v) || 1));

// which way is sideways at a point of the stroke, longer in the corners so it keeps its width
function side(l, k) {
  const last = l.length - 1, on = (a, b) => unit([l[b][0] - l[a][0], l[b][1] - l[a][1]]);
  const loop = hypot(l[0][0] - l[last][0], l[0][1] - l[last][1]) < 1e-4;
  const a = k ? on(k - 1, k) : loop ? on(last - 1, last) : on(0, 1), b = k < last ? on(k, k + 1) : loop ? on(0, 1) : a;
  const t = unit([a[0] + b[0], a[1] + b[1]]), long = min(1.7, 1 / max(.3, t[0] * a[0] + t[1] * a[1]));
  return [-t[1] * long, t[0] * long];
}

// printed on the rubber
function print(m, lines, fat, on) {
  for (const s of lines) {
    // straight bits need points in the middle too or they go through the bump of the key
    const l = s.flatMap((q, k) => k ? [1, 2, 3, 4].map(j => q.map((v, d) => mix(s[k - 1][d], v, j / 4))) : [q]);
    sheet(m, l.length - 1, 1, INK, (a, b) => {
      const k = Math.round(a * (l.length - 1)), n = side(l, k), [x, z] = on(l[k][0] + n[0] * (b - .5) * fat, l[k][1] + n[1] * (b - .5) * fat);
      return [[x, top(x, z) + .007, z], [0, 1, 0]];
    });
  }
}

function legend(s) {
  const m = blank(), abc = s.slice(1), put = (q, x, z, size, fat) => print(m, pen[q], fat, (u, v) => [x + u * size, z + v * size]);
  put(s[0], abc ? -.68 : -.17, -.28, .56, .17);
  [...abc].forEach((q, k) => put(q, -.10 + k * (abc.length > 3 ? .215 : .25), -.15, .33, .14));
  return m;
}

// the little handset, lying down is hanging up
function handset(down) {
  const m = blank(), on = (x, z) => down ? [x, z] : [x * .7 - z * .7, z * .7 + x * .7];
  print(m, [arc(0, -.14, .36, .26, 25, 155, 12)], .10, on);
  print(m, [[[-.42, -.10], [-.22, -.04]], [[.22, -.04], [.42, -.10]]], .17, on);
  return m;
}

function figure(what, r) {
  const m = blank();
  for (const l of pen[what]) {
    sheet(m, l.length - 1, 14, CHROME, (a, b) => {
      const k = Math.round(a * (l.length - 1)), n = side(l, k), t = b * PI * 2;
      return [[l[k][0] - .3 + n[0] * r * cos(t), l[k][1] - .5 + n[1] * r * cos(t), sin(t) * r * 1.35], [n[0] * cos(t), n[1] * cos(t), sin(t) / 1.35]];
    });
    for (const q of [l[0], l[l.length - 1]]) ball(m, [q[0] - .3, q[1] - .5, 0], [r, r, r * 1.35], CHROME, 14, 8);
  }
  return m;
}

const ROWS = ['1', '2abc', '3def', '4ghi', '5jkl', '6mno', '7pqrs', '8tuv', '9wxyz', '*', '0', '#'];

function lid() {
  const m = blank();
  // made lying down like the rest of the phone, then stood up looking at -z
  const stand = (b, z) => {
    for (let k = 0; k < b.v.length; k += 7) {
      const [x, y, q, a, c, d] = b.v.slice(k, k + 6);
      [x, q + 4.05, z - y, a, d, -c].forEach((v, j) => b.v[k + j] = v);
    }
    join(m, b, p => p);
  };
  stand(slab(3.62, 4.15, .75, .3, 6, PINK, 96), 0);
  stand(slab(3.36, 2.78, .12, .05, 9, BLACK, 96), -.05);
  box(m, [0, 7.35, 0], [1.02, .44, .035], .03, CHROME, 5);
  for (let k = -3; k < 4; k++) box(m, [k * .24, 7.35, -.03], [.06, .30 - abs(k) * .055, .05], .03, BLACK, 2);
  for (const x of [-2.9, 2.9]) for (const y of [.75, 7.45]) ball(m, [x, y, 0], [.13, .13, .07], BLACK, 12, 6);
  return m;
}

function hinge() {
  const m = blank();
  const roll = (from, to, r, mat) => {
    const b = one(rod, [0, from, 0], r, to - from, mat, 32);
    for (let k = 3; k < b.v.length; k += 7) [b.v[k], b.v[k + 1]] = [b.v[k + 1], b.v[k]];
    join(m, b, ([x, y, z]) => [y, x, z]);
  };
  roll(-3.3, -2.1, .58, PINK);
  roll(2.1, 3.3, .58, PINK);
  roll(-2, 2, .54, BLACK);
  for (const x of [-3.42, -2.1, 2, 3.32]) roll(x, x + .1, .62, CHROME);
  return m;
}

// the curly cable, one piece from the side of the phone to the sky
function cord(a, b, sag, r, turns, fat) {
  const m = blank(), at = x => {
    const w = x * turns * PI * 2;
    return [mix(a[0], b[0], x) + cos(w) * r, mix(a[1], b[1], x) - sag * 4 * x * (1 - x) + sin(w) * r * .7, mix(a[2], b[2], x) + sin(w) * r];
  };
  sheet(m, turns * 22, 9, RUBBER, (x, q) => {
    const w = x * turns * PI * 2, c = at(x), n = at(x + .0004), d = unit(n.map((v, k) => v - c[k]));
    // away from the middle of the coil, and whats left goes sideways
    const out = unit([cos(w), sin(w) * .7, sin(w)]), up = unit(cross(d, out)), side = cross(up, d), t = q * PI * 2;
    const nor = side.map((v, k) => v * cos(t) + up[k] * sin(t));
    return [c.map((v, k) => v + nor[k] * fat), nor];
  });
  return m;
}

const extra = {
  tecCord: cord([3.5, -.7, 5.6], [13, 25, 14], 4.4, .36, 84, .085),
  tecla: rubber(), tecLid: lid(), tecHinge: hinge(), tecCall: handset(false), tecHang: handset(true),
  tecBase: slab(3.62, 4.7, 1.25, .36, 6, PINK, 110),
  tecBelt: slab(3.66, 4.74, .13, .05, 6, CHROME, 90),
  tecLcd: one(face, [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]], DOTS),
};
ROWS.forEach((q, k) => extra['tecInk' + k] = legend(q));
for (let k = 0; k < 10; k++) extra['tecNum' + k] = figure(k, .10);
Object.assign(shapes, extra);

const WHEN = [.22, .62, 1.04, 1.25, 1.67, 2.09, 2.30, 2.72], CALL = 3.02;
const spot = k => [k % 3 * 2.25 - 2.25, 4.2 - floor(k / 3) * 1.4];
const keyOf = q => ROWS.findIndex(r => r[0] === q);

// an old mobile the size of a square, dialling by itself
export function teclado({ s, t, kick, bass, i }) {
  const p = pile(), late = i > 20, clock = late ? s + 1.75 : s;
  const hits = WHEN.map((w, k) => ({ key: keyOf(NUMBER[k]), age: clock - w })).filter(q => q.age > 0);
  const typed = hits.length, heat = age => min(1, age * 14) * exp(-age * 3.6);

  for (let k = 0; k < 12; k++) {
    const [x, z] = spot(k);
    let low = 0, hot = 0, tip = 0;
    for (const { key, age } of hits) {
      const [u, v] = spot(key), d = hypot(x - u, z - v), w = age - d * .07;
      if (key === k) {
        low += ease(age * 11) * (1 - ease((age - .16) * 5));
        hot += heat(age);
      } else if (w > 0) {
        const wave = sin(w * 19) * exp(-w * 6) / d;
        low += wave * .42;
        tip += wave * .10 * (z > v ? 1 : -1);
        hot += heat(w) * .22 / d;
      }
    }
    const at = place(x, .03 - low * .25 + bass * .012 * sin(t * 9 + k), z, tip);
    p.add('tecla', at, hot, 0, k * .37);
    p.add('tecInk' + k, at);
  }

  const [now, old] = [1, 2].map(k => hits[typed - k]).map(q => q ? q.key + min(.98, heat(q.age)) : -1);
  p.add('tecBase', place(0, 0, 2.95), now, old, 0);
  p.add('tecBelt', place(0, -.56, 2.95), 0, 0, 3);
  for (const x of [-1, 1]) {
    const at = place(x * 2.25, .03, 5.75, 0, 0, 0, 1, 1, .95), on = x < 0 && clock > CALL ? heat(clock - CALL) : 0;
    p.add('tecla', at, on + kick * .15, 0, x);
    p.add(x < 0 ? 'tecCall' : 'tecHang', at);
  }
  p.add('hoop', place(0, .10, 5.75, PI / 2, 0, 0, .92, .60, 1.6), 0, 0, 4);
  p.add('tecla', place(0, .06, 5.75, 0, 0, 0, .74, 1, .80), .10 + kick * .3, 0, 5);

  p.add('tecHinge', place(0, .20, 7.45), 0, 0, 1);
  const lidAt = place(0, LCD.y - cos(LCD.tilt) * 4.05, LCD.z - sin(LCD.tilt) * 4.05, LCD.tilt);
  p.add('tecLid', lidAt, 0, 0, 1);
  p.add('tecLcd', mul(lidAt, place(0, 4.05, -.075, 0, 0, 0, LCD.w, LCD.h, 1)), typed, clock > CALL ? 1 + floor((clock - CALL) * 5) % 4 : 0);

  // the antenna, as tall as a building
  p.add('stick', place(-4.05, 1.3, 7.7, 0, 0, 0, .30, 1.9, .30), 0, 0, 2, .55);
  p.add('stick', place(-4.05, 5.2, 7.7, 0, 0, 0, .13, 2.4, .13));
  p.add('stick', place(-4.05, 9.2, 7.7, 0, 0, 0, .075, 2.4, .075));
  p.add('bead', place(-4.05, 7.6, 7.7, 0, 0, 0, .19));

  const cam = late
    ? { eye: path([[0, 3.0, 2.7, -1.9], [.6, 2.4, 2.35, -1.3], [1.2, 1.6, 2.1, -.8]], s), to: [-.35, 2.15, 6.2], roll: .10, zoom: .92 }
    : { eye: path([[0, -2.7, 2.0, -4.1], [1.3, -1.3, 2.3, -3.0], [2.6, .2, 2.45, -2.1], [4, 1.1, 2.6, -1.5]], s), to: [mix(.1, .7, ease(s / 3)), 2.0, 6.2], roll: .10 - .02 * s, zoom: .91 };
  const { eye } = cam;
  eye[1] += sin(t * 1.3) * .03 - kick * .03;

  // numbers coming down. they never turn round all the way, from behind they read backwards
  for (let k = 0; k < 22; k++) {
    const x = (k % 2 ? -1 : 1) * (4.6 + rnd(k) * 6), z = 1 + rnd(k, 1) * 15, y = 11 - (rnd(k, 2) * 13 + t * (.5 + rnd(k, 3) * .5)) % 13;
    p.add('tecNum' + floor(rnd(k, 7) * 10), place(x, y, z, sin(t * .7 + k) * .5, sin(t * .5 + k * 2) * .7, sin(t * .4 + k * 3) * .6, .8 + rnd(k, 5) * .9), 0, 0, k, 1.7);
  }
  for (const [x, y, z, size, n, from] of [[late ? -2.9 : -1.75, 1.9, 3.4, .55, late ? 3 : 5, .3], [1.75, 2.3, 4.2, .42, 2, .7], [-1.25, 1.6, 2.6, .30, 8, 2.1]])
    p.add('tecNum' + n, place(eye[0] + x, eye[1] + y - (s - from + .9) * 1.1, eye[2] + z, .3 + sin(t + n) * .3, sin(t * .9 + n * 2) * .6, sin(t * .6 + n) * .7, size), 0, 0, n, 1.8);

  // bits of light jumping out from under the key
  for (const { key, age } of hits) if (age < .6) for (let k = 0; k < 14; k++) {
    const a = k / 14 * 6.28 + rnd(k, key), [x, z] = spot(key), v = .6 + rnd(k, 3), left = 1 - age * 1.6;
    p.add('glow', place(x + cos(a) * (1 + age * v), .12 + age * 3 * v - age * age * 5, z + sin(a) * (.6 + age * v), 0, a, 0, .024 * left, .010, .010), 2.2 * left);
  }

  // more of them standing in the water, far
  for (const [x, z, size, turn] of [[-9.5, 15, 3.6, .3], [-15, 22, 6, .35], [-8, 29, 7, .1], [9.5, 16, 3.4, -.3], [15, 21, 5.5, -.4], [10, 31, 8, -.15], [20, 23, 6, -.45], [28, 36, 9, -.5], [-24, 30, 8, .5], [-17, 13, 4, .5], [17, 14, 3.8, -.6]])
    p.add(size < 5 ? 'phone' : 'phoneFar', place(x, size * .75 - 1.2, z, .04, turn, x * .004, size), 1.5 + .8 * kick, 0, x * .1, 1.6);

  chain(p, [-2.6, 22, 5.6], [-4.3, -1.3, 1.2], .25, .15, false, 1);
  chain(p, [6.2, 22, 10.6], [4.9, -1.3, 7.2], .2, .17, false, 2);
  p.add('tecCord', place(0, 0, 0, 0, sin(t * .8) * .008, sin(t * 1.1) * .006 + kick * .004), 0, 0, 6, 3.5);
  rain(p, [eye[0], 3, eye[2] + 5], t, 90, 5, .10 + kick * .10);

  return {
    ...p, cam, bare: 1, trail: .45,
    air: [.026, .034, .040, .030 - .005 * bass],
    lamps: [[0, 2.2, 6.7, 1.6 + bass], [-6, 5.5, 1, 16], [6, 7, 11, 30 + 14 * kick], [eye[0] + 1.5, eye[1] + 2.2, eye[2] - .5, 3.2]],
    wet: [[-1.15, -1]],
  };
}
