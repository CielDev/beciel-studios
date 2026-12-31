import { shapes, blank, sheet, box, ball, rod, face, sub, CHROME, RUBBER, LAMP, PLASTIC } from '../mesh.js';
import { one } from '../props.js';
import { place, mul } from '../stage.js';
import { cast, person } from '../cast.js';
import { sew, tris, weld, bones, early } from '../bend.js';
import { sin, cos, abs, min, max, floor, exp, hypot, atan2, PI, rnd, ease, mix, path, pile, rain } from './kit.js';

const DENIM = 65, REST = 66, SPLASH = 67, HAZE = 68, ROAD = 69;
const { acos } = Math;

early(() => {
  weld('grande.soft', 'grande', REST, DENIM);
  for (const { name } of cast.grande.nodes) if (!/hips|thigh|shin|arm|hand/.test(name)) shapes['grande.x.' + name] = sew(tris(shapes['grande.' + name]), REST, 2);
});

// a block of flats with things on the roof. 1 half wide, 2 tall, stands on 0
function piso(k) {
  const m = blank();
  box(m, [0, 1, 0], [1, 1, 1], 0, ROAD, 1);
  for (const s of [-1, 1]) {
    box(m, [s * .98, 2.03, 0], [.05, .06, 1.03], 0, ROAD, 1);
    box(m, [0, 2.03, s * .98], [1.03, .06, .05], 0, ROAD, 1);
  }
  box(m, [-.35, 2.12, .3], [.32, .14, .34], 0, ROAD, 1);
  if (k) {
    rod(m, [.45, 2.1, -.3], .24, .22, RUBBER, 10);
    for (const [x, z] of [[.3, -.45], [.6, -.45], [.3, -.15], [.6, -.15]]) rod(m, [x, 2, z], .03, .12, CHROME, 4);
  } else {
    for (const x of [.2, .6]) box(m, [x, 2.05, -.4], [.14, .06, .2], 0, CHROME, 1);
    rod(m, [-.35, 2.2, .3], .015, .5, CHROME, 4);
    for (const y of [2.5, 2.6]) box(m, [-.35, y, .3], [.16, .008, .008], 0, CHROME, 1);
  }
  return m;
}

function farola() {
  const m = blank();
  rod(m, [0, 0, 0], .025, 1, RUBBER, 6);
  box(m, [.17, 1, 0], [.19, .02, .02], 0, RUBBER, 1);
  box(m, [.34, .975, 0], [.10, .02, .04], 0, LAMP, 1);
  return m;
}

function heli() {
  const m = blank();
  ball(m, [0, 0, 0], [.34, .30, .52], PLASTIC, 14, 9);
  ball(m, [0, .03, -.22], [.27, .22, .34], CHROME, 12, 8);
  box(m, [0, .08, .95], [.05, .06, .60], .02, PLASTIC, 2);
  box(m, [0, .26, 1.5], [.02, .22, .10], 0, PLASTIC, 1);
  rod(m, [0, .28, 0], .03, .16, CHROME, 6);
  for (const s of [-1, 1]) {
    box(m, [s * .26, -.42, 0], [.02, .02, .5], 0, CHROME, 1);
    for (const z of [-.25, .25]) box(m, [s * .24, -.32, z], [.015, .12, .015], 0, CHROME, 1);
  }
  ball(m, [0, -.30, -.34], [.09, .09, .09], LAMP, 8, 5);
  return m;
}

const suelo = m => {
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * PI * 2, b = a + PI * 2 / 9 * (.80 + rnd(k) * .12), far = .8 + rnd(k, 2) * .35, up = .10 + rnd(k, 3) * .30;
    const at = (t, r, y) => [cos(t) * r, y, sin(t) * r], q = [at(a, .34, -.06), at(b, .34, -.06), at(b, far, up), at(a, far * .93, up * .8)];
    face(m, q, ROAD);
    face(m, [q[3], q[2], [q[2][0] * 1.02, -.2, q[2][2] * 1.02], [q[3][0] * 1.02, -.2, q[3][2] * 1.02]], ROAD);
    face(m, [q[1], q[2], [q[2][0], -.2, q[2][2]], [q[1][0], -.2, q[1][2]]], ROAD);
  }
};

Object.assign(shapes, {
  piso: piso(0), piso2: piso(1), farola: farola(), heli: heli(), suelo: one(suelo),
  corona: one(sheet, 48, 8, SPLASH, (a, b) => {
    const t = a * PI * 2, r = .55 + b * .55 + b * b * .25;
    return [[cos(t) * r, b, sin(t) * r], [cos(t), .5, sin(t)]];
  }),
  halo: one(sheet, 1, 1, HAZE, (a, b) => [[a * 2 - 1, b * 2 - 1, 0], [0, 0, -1]]),
  foco: one(sheet, 28, 6, HAZE, (a, b) => {
    const t = a * PI * 2, r = .03 + b * .30;
    return [[cos(t) * r, -b, sin(t) * r], [cos(t), .3, sin(t)]];
  }),
  ala: one(face, [[0, 0, -.12], [1, 0, .10], [.55, 0, .16], [0, 0, .14]], RUBBER),
});

const BIG = 7.5, STRIDE = .60, A = .3566, B = .3993, SOLE = .097, UP = .853;

// one step each PACE, the foot thats down doesnt slide
const PACE = .86;
function walk(q) {
  const pose = {};
  const dip = .055 + .022 * cos(q * PI * 2);
  for (const [n, k] of [['l', 0], ['r', 1]]) {
    const u = ((q + k) % 2 + 2) % 2, down = u < 1, w = u - 1;
    const f = down ? (.5 - u) * STRIDE : (-.5 + ease(w * .5 + w * w * .5)) * STRIDE;
    const lift = down ? 0 : sin(min(1, w * 1.05) * PI) * .13, h = UP - dip - SOLE - lift - (down ? max(0, u - .72) * .16 : 0);
    const D = min(A + B - .002, hypot(f, h)), turn = atan2(f, h);
    const th = turn + acos((A * A + D * D - B * B) / (2 * A * D)), sh = acos((A * A + B * B - D * D) / (2 * A * B)) - PI;
    const toe = down ? .30 * exp(-u * 14) - max(0, u - .68) * 1.5 : -.48 * (1 - ease(w * 1.6)) + .30 * ease(w * 2 - 1);
    pose['thigh_' + n] = [th, 0, n === 'l' ? .03 : -.03];
    pose['shin_' + n] = [sh, 0, 0];
    pose['foot_' + n] = [toe - th - sh, 0, 0];
  }
  const c = cos(q * PI), side = sin(q * PI);
  return { dip, pose: { ...pose, hips: [0, c * .13, side * .055], body: [-.05, c * -.24, side * -.075], head: [.02, c * .09, side * .03],
    arm_l: [c * -.34, 0, .10], arm_r: [c * .34, 0, -.10], forearm_l: [.18 + max(0, -c) * .26, 0, -.04], forearm_r: [.18 + max(0, c) * .26, 0, .04],
    hair: [.02 * side, 0, side * -.03], earring_l: [c * .4, 0, side * -.5], earring_r: [c * .4, 0, side * -.5] } };
}

export function gigante({ s, t, kick, bass, i }) {
  // 0 is the long one, the rest are the quick cuts near the end
  const p = pile(), take = max(0, floor(i / 10) - 2), q = s / PACE + [.62, .80, .35, .85][take % 4];
  const { pose, dip } = walk(q), gz = -q * STRIDE * BIG, u = q - floor(q), hit = exp(-u * 5), shake = hit * sin(u * 60) * .05;
  const girl = place(sin(q * PI) * -.16, (UP + .128 - .9812 - dip) * BIG, gz, 0, 0, 0, BIG), all = pile();
  person(all, 'grande', girl, pose);
  for (const n in all.solid) {
    const x = n.replace('.', '.x.');
    if (shapes[x]) p.solid[x] = all.solid[n];
  }
  if (shapes['grande.soft']) p.add('grande.soft', girl);

  for (let k = 0; k < 3; k++) {
    const n = floor(q) - k, age = q - n, left = ((n % 2) + 2) % 2 === 0, x = (left ? -1 : 1) * .105 * BIG, z = -n * STRIDE * BIG - .5 * STRIDE * BIG - .30, wide = ease(age * 5);
    p.add('suelo', place(x, .02 - (1 - wide) * .3, z, 0, n * 1.7, 0, 1.15, .9 * wide + .1, 1.35), 0, 0, n);
    if (age < 1.3) p.see('corona', place(x, -.02, z, 0, n, 0, .75 + age * 1.9, 2.7 * sin(min(1, age * 1.15 + .12) * PI) + .02, .95 + age * 1.9), 1.5 * (1 - age / 1.3), 0, n + age * .15);
    for (let d = 0; d < 26 && age < 1.2; d++) {
      const a = rnd(d, n) * PI * 2, v = 1.2 + rnd(d, 5) * 2.4, y = (2.4 + rnd(d, 6) * 4.2) * age - 6.5 * age * age, r = .7 + v * age;
      if (y > 0) p.add('bead', place(x + cos(a) * r, y, z + sin(a) * r, 0, 0, 0, .022 + .035 * rnd(d, 7), .05 + .05 * rnd(d, 8), .022 + .03 * rnd(d, 7)));
    }
    for (let d = 0; d < 7; d++) {
      const a = d * .9 + n, r = .9 + age * 1.5;
      p.see('puff', place(x + cos(a) * r, .35 + age * .35, z + sin(a) * r, 0, 0, d + age * .4, .7 + age * .9), max(0, .50 - age * .20), 0, d + n);
    }
  }

  // town. she is wider than the street
  const ROW = 2.05, first = floor((gz - 24) / ROW), open = -.85 * STRIDE * BIG;
  for (let k = first; k < first + 34; k++) {
    const z = k * ROW, near = abs(z - gz);
    for (const w of [-1, 1]) {
      // an avenue on that side, or the roofs cover her shoes
      if (take === 3 && w < 0 && z > open - 10 && z < open + 1) continue;
      for (let c = 0; c < 6; c++) {
        const id = k * 13 + c * w * 3 + w, r = rnd(id), x = w * (3.35 + c * 2.35 + r * .25), tall = (.55 + rnd(id, 2) * .85 + (c > 2 ? c * .22 : 0)) * (z > gz + 12 ? 1.7 : 1);
        const jump = hit * .20 * rnd(id, 7) * exp(-near * .10);
        p.add(r < .5 ? 'piso' : 'piso2', place(x, jump - .05, z, sin(id) * jump * .16, floor(rnd(id, 3) * 4) * PI / 2, sin(id * 2) * jump * .22, .78 + rnd(id, 4) * .16, tall, .82 + rnd(id, 5) * .10), 1 + hit * .5 + kick * .5, 1, rnd(id, 6));
      }
      p.add('slab', place(w * 2.55, .02, z, 0, 0, 0, .42, .05, ROW / 2), 0, 0, k * .3, .9);
      if (k % 2 === 0) {
        const lean = hit * .12 * sin(k) * exp(-near * .15);
        p.add('farola', place(w * 2.25, .05, z, 0, w > 0 ? PI : 0, lean, 1), rnd(floor(t * 9), k) < hit * .6 ? .2 : 1.5);
      }
    }
    if (k % 2) p.add('glow', place(0, .012, z, 0, 0, 0, .035, .004, .42), .22);
  }
  for (let k = 0; k < 12; k++) {
    const w = k % 2 ? 1 : -1, z = gz - 14 + ((k * 4.1 + t * w * 2.2) % 30 + 30) % 30, hop = hit * .22 * rnd(k, 3) * exp(-abs(z - gz) * .12);
    p.add('car', place(w * 1.55, .03 + hop, z, hop * .5, (w > 0 ? 0 : PI) + sin(t * 2 + k) * .1, sin(k) * hop, .21), 2.2, 0, k);
  }

  for (let k = 0; k < 13; k++) {
    const w = k % 2 ? 1 : -1, x = w * (2.6 + rnd(k) * 5) + sin(t * .2 + k) * .6;
    p.see('puff', place(x, 9.0 + rnd(k, 2) * 2.6, gz + (k % 3 ? 1.5 + rnd(k, 3) * 3 : -.9), 0, 0, k + t * .05, 1.7 + rnd(k, 4) * 1.7, 1.0 + rnd(k, 5)), .42, 0, k);
  }
  const hx = -4.6 + sin(t * .7) * .8, hy = 12.2 + sin(t * 1.1) * .3, hz = gz - 1.2 + cos(t * .7), look = atan2(hx, hz - gz);
  p.add('heli', place(hx, hy, hz, 0, look, sin(t) * .1, .85), 2.4);
  for (let k = 0; k < 2; k++) p.add('bar', place(hx, hy + .42, hz, 0, t * 31 + k * PI / 2, 0, 1.45, .012, .05));
  const aim = [0, 9.4, gz - .3], from = [hx, hy - .25, hz], d = sub(aim, from), l = hypot(...d);
  p.see('foco', mul(place(...from, 0, atan2(d[0], d[2]), 0), place(0, 0, 0, atan2(hypot(d[0], d[2]), d[1]) + PI, 0, 0, l * 1.25)), .75 + .4 * kick, 1, 3);
  for (let k = 0; k < 15; k++) {
    const a = t * (.5 + rnd(k) * .25) + k * 1.7, r = 2.6 + rnd(k, 2) * 2.6, flap = sin(t * 11 + k * 2) * .7;
    const bird = place(sin(a) * r, 9.2 + rnd(k, 3) * 3.6 + sin(t + k) * .3, gz + cos(a) * r, 0, a + PI / 2, -.3, .30);
    p.add('ala', mul(bird, place(0, 0, 0, 0, 0, flap)), 0, 0, k);
    p.add('ala', mul(bird, place(0, 0, 0, 0, 0, -flap, -1, 1, 1)), 0, 0, k);
  }

  const cam = [
    () => {
      const e = path([[0, -1.9, .85, 8.4], [.95, -1.9, 1.5, 8.2], [1.75, -2.6, 8.2, 7.2], [2.2, -2.7, 8.6, 7.8], [3.1, -5.2, 5.0, 18]], s), o = path([[0, -2.4, 3.9, 0], [.95, -2.5, 4.9, 0], [1.75, -2.7, 9.9, 0], [2.2, -2.8, 9.9, 0], [3.1, -6.6, 6.5, 0]], s);
      return { eye: [e[0], e[1], gz - e[2]], to: [o[0], o[1], gz], roll: -.05 + s * .02, zoom: .92 };
    },
    () => ({ eye: [6.5, 13.5 - s, gz - 13.5], to: [1.8, 6.0, gz], roll: .05, zoom: .90 }),
    () => ({ eye: [-1.75, .75, gz - 12.5 + s], to: [2.5, 6.6, gz], roll: -.06, zoom: .74 }),
    () => ({ eye: [-14.5, 1.6, gz - 5.5 - s], to: [0, 6.7, gz - 3.4], roll: .03, zoom: .90 }),
  ][take % 4]();
  cam.eye[1] += shake;
  // light behind her wherever you look from, or black hair on a black sky
  const bx = -cam.eye[0], bz = gz - cam.eye[2], bl = hypot(bx, bz), turn = atan2(bx, bz);
  p.see('halo', place(bx / bl * 9, 6.8, gz + bz / bl * 9, 0, turn, 0, 17, 11, 1), .80 + .2 * kick, 0, 1);
  p.see('halo', place(bx / bl * 6, 10.4, gz + bz / bl * 6, 0, turn, 0, 6.5, 5.5, 1), .50 + .15 * bass, 0, 2);
  rain(p, [cam.eye[0], cam.eye[1], cam.eye[2] + 3], t, 90, 3.4, .13);
  return {
    ...p, bones: bones('grande', pose), bare: 1, trail: .3, cam,
    air: [.066, .076, .082, .035 - .004 * bass],
    lamps: [[mix(cam.eye[0], -3, .7), 10.5, gz - 8.5, 105 + 45 * kick], [6.5, 13.5, gz + 5.5, 210], [1.2, 1.6, gz - 6, 7 + 9 * hit], [-7, 8, gz + 6, 150]],
    wet: [[0, -1]],
  };
}
