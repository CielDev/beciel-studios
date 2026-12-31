import { place, mul } from '../stage.js';
import { person, alive } from '../cast.js';
import { pastilla, strap } from '../cositas.js';
import { hang } from './armario.js';
import { sin, cos, abs, max, min, floor, exp, PI, rnd, pile, chain, between, wire, rain, curl } from './kit.js';

export function probador({ far, t, kick, bass, i }) {
  const p = pile(), z = far * .42 + i * 9, STEP = 2.4, first = floor(z / STEP) - 1, H = 2.75, lamps = [];
  for (let k = first; k < first + 9; k++) {
    const zz = k * STEP, id = k * 3;
    const lit = (rnd(id) < .3 ? .3 + .7 * rnd(floor(t * 14), id) : 1) * (.8 + kick * .8);
    p.add('tube', place(0, 2.58, zz + 1.2, 0, 0, 0, 1.1), lit * 1.5, 0, k, .7);
    if (zz + 1.2 > z - .5 && lamps.length < 4) lamps.push([0, 2.4, zz + 1.2, 2.6 * lit]);
    for (const s of [-1, 1]) {
      const wind = sin(t * 1.2 + id + s) * .05 + kick * .07 * sin(id), open = .35 + .5 * abs(sin(t * .5 + id * 1.3 + s));
      // curtain runs along its rail, half shut
      for (let q = 0; q < 2; q++) p.add('curtain', place(s * (1.22 - q * .04), 1.22, zz + (q ? 2.05 - open * .2 : .42 * open), 0, s * PI / 2, wind * (q ? 1 : -1), .40 * open + .08, 1.2, 1.3), 0, 0, k + q, 1.05);
      p.add('stick', place(s * 1.2, 2.43, zz + 1.2, PI / 2, 0, 0, .016, 1.2, .016));
      p.add('slab', place(s * 1.9, 1.35, zz, 0, 0, 0, .70, 1.4, .05), 0, 0, k, .9);
      // and behind it a mirror that turns on its own
      p.add('mirror', place(s * 1.75, 1.15, zz + 1.25, 0, s * -PI / 2 + .35 * s + sin(t * .4 + k) * .2, 0, .42, 1.0, .02), k % 3 === 0 ? .35 + kick * .65 : 0, 0, rnd(id, 3), 1.4);
      hang(p, ['biker', 'sukajan', 'fur', 'trench', 'puffer'][(k * 2 + s + 50) % 5], place(s * 1.12, 2.02, zz + .30, 0, s * -.7 + sin(t + k) * .15, 0, .95), { sw: wind, seed: rnd(id, s), far: zz - z > 5, dark: 1.3 });
      if (k % 2) chain(p, [s * .72, H, zz + .3], [s * .72 + wind * 2, .9 + rnd(id, s) * .8, zz + .3], .01, .028, zz - z > 4, k);
    }
    const sw = sin(t * 1.3 + k) * .1;
    if (k % 2 === 0) {
      const at = place(sw - .52, 1.35, zz + 1.9, 0, t * .7 + sin(t * 85) * .06 * kick, sw, .15);
      p.add('phone', at, .8 + kick, 1, k, 1.4);
      strap(p, at, t, k, .055);
      chain(p, [-.52, H, zz + 1.9], [sw * .9 - .52, 1.65, zz + 1.9], .005, .016, false, k);
    }
  }
  // she waits on one side and you walk past
  const her = i * 9 + 4.2;
  // a couple of oxys, falling like the air was honey. they bounce once on the water
  for (let k = 0; k < 64; k++) {
    const zz = z + .55 + ((rnd(k, 3) ** 1.5 * 7 - far * .42) % 7 + 7) % 7, side = (rnd(k, 4) - .62) * 1.5, x = side > .12 && zz < her + .3 ? side - .7 : side, age = (rnd(k, 5) + t * (.13 + .05 * rnd(k, 6))) % 1, fall = age / .72;
    const y = fall < 1 ? 2.6 - 2.54 * fall ** 1.6 : .06 + .42 * sin((age - .72) / .28 * PI) * (1 + kick * .3);
    if (k % 7 === 0) p.add('blister', place(x, y + .05, zz, t * .5 + k, t * .4 + k * 2, k, .15), 0, k % 2, k, 1.4);
    else pastilla(p, x, y, zz, t, k, .050 + .022 * rnd(k, 7), zz - z > 3.5);
    if (fall > 1 && age < .86) p.add('hoop', place(x, .012, zz, PI / 2, 0, 0, .04 + (age - .72) * 1.6, .04 + (age - .72) * 1.6, .05));
  }
  for (let k = first; k < first + 9; k++) if (k % 2) p.add('noren', place(0, 2.52, k * STEP + .1, sin(t * 1.1 + k) * .10 + kick * .05, 0, 0, 1.0, .52, 1), 1, k % 4 === 1 ? 5 : 0, k, 1.5);
  person(p, 'ella', place(.60, 0, her, 0, .36 + sin(t * .4) * .15, 0), alive(t, kick, 1), { dark: 2.3 });
  lamps.unshift([.10, 1.80, her - .75, 1.9 + .5 * kick]);
  return {
    ...p, cam: { eye: [sin(t * .5) * .16, 1.45, z], to: [sin(t * .35) * .3, 1.38, z + 3], roll: sin(t * .4) * .06, zoom: .84 },
    air: [.043, .052, .057, .11 - .015 * bass], lamps, wet: [[0, -1], [H, 1]],
  };
}

// speakers up to the sky and the storm at the end of them
export function callejon({ s, far, t, kick, bass, i }) {
  const p = pile(), z = far * .55 + i * 21, STEP = 2.3, first = floor(z / STEP) - 1, hit = max(kick, exp(-((t * .9) % 1) * 7));
  for (let k = first; k < first + 12; k++) for (const q of [-1, 1]) {
    let y = 0;
    for (let n = 0; n < 4; n++) {
      const id = k * 11 + n * 3 + q, size = .85 + rnd(id) * .5, x = q * (2.25 + rnd(id, 2) * .35 + n * .10), jit = kick * .02 * sin(id + t * 70);
      const at = place(x + jit, y + size * .9, k * STEP + jit, 0, q * PI / 2 + (rnd(id, 3) - .5) * .14, (rnd(id, 5) - .5) * .05, size * 1.05, size, size);
      p.add('cab', at, 0, 0, rnd(id), 2.2);
      p.add('cone', mul(at, place(0, -.36, -.27 - kick * .10, 0, 0, 0, .37)), 0, 0, id, 1.5);
      p.add('cone', mul(at, place(0, .46, -.27 - bass * .05, 0, 0, 0, .20)), 0, 0, id, 1.8);
      y += size * 1.82;
    }
    p.add('block', place(q * 5.2, 5, k * STEP, 0, 0, 0, 1.6, 8, 1.2), .8 + kick, .8, rnd(k, q));
    if (rnd(k, q + 40) < .62) {
      const id = k * 5 + q, y = 2.6 + rnd(id, 41) * 2.6;
      p.add('sign', place(q * 1.62, y, k * STEP + .9, 0, q < 0 ? PI : 0, sin(t * .6 + id) * .015, .50, .46, .5), .9 + kick * .7, (k * 2 + q + 60) % 6, rnd(id), 1);
    }
    if (rnd(k, q + 50) < .4) {
      const w = sin(t * 1.1 + k) * .08;
      wire(p, [q * 1.35, 4.4, k * STEP + 1.5], [q * 1.35 + w, 2.62, k * STEP + 1.5], 0, .008, 1);
      p.add('lantern', place(q * 1.35 + w, 2.35, k * STEP + 1.5, 0, t * .2 + k, w, .24, .30, .24), 0, 0, k, .55);
    }
    if ((k * 2 + q + 60) % 7 === 0) p.add('vending', place(q * 1.55, .02, k * STEP + 1.1, 0, q * 1.05, 0, .85), 1.1 + kick * .4, 7, k, 1.2);
    wire(p, [q * 1.75, 3.6 + rnd(k, 4), k * STEP], [q * 1.7, 2.6 + rnd(k, 6) * 2, (k + 1) * STEP], .5 + kick * .1, .018);
  }
  for (let k = floor(z / 7); k < floor(z / 7) + 4; k++) {
    const zz = k * 7 + 5, y = 3.6 + rnd(k) * 1.3;
    for (const dz of [-.5, .5]) {
      p.add('bar', place(0, y, zz + dz, 0, 0, 0, 2.3, .05, .03));
      p.add('bar', place(0, y + .8, zz + dz, 0, 0, 0, 2.3, .02, .02));
      for (let q = -5; q < 6; q++) p.add('bar', place(q * .4, y + .4, zz + dz, 0, 0, q % 2 ? .4 : -.4, .012, .44, .012));
    }
    chain(p, [-.9, y, zz], [-.9 + sin(t + k) * .2, 1.0, zz], .02, .045, false, k);
    chain(p, [1.6, y + 1, zz + 1], [-1.6, y + .3, zz + 2], .8 + kick * .1, .05, true, k);
    const at = place(-.9 + sin(t + k) * .22, .55, zz, 0, t * .5, sin(t * 85) * .05 * kick, .24);
    p.add('phone', at, .8 + kick, 1, k, 1.4);
    strap(p, at, t, k, .09);
  }
  // a new bolt on every hit
  const seed = floor(t * .9) + floor(t * 9) * .01;
  for (const [n, thick] of [[0, .05], [1, .025], [2, .02]]) {
    let a = [(rnd(seed, n) - .5) * 1.5, 13, z + 19];
    for (let k = 0; k < 14; k++) {
      const b = [a[0] + (rnd(seed * 3.1 + k, n) - .5) * 1.7, a[1] - .95, a[2]];
      if (!n || (k > n * 2 && k < n * 2 + 6)) p.add('glow', between(a, b, thick), .25 + hit * 2.6);
      a = b;
    }
  }
  for (let k = 0; k < 12; k++) p.see('puff', place((rnd(k) - .5) * 4, .4 + rnd(k, 2) * 5, z + 3 + k * 1.5, 0, 0, k + t * .1, 1.4 + rnd(k, 3)), .30 + hit * .15, 0, k);
  rain(p, [0, 2.4, z + 3], t, 130, 3, .15 + hit * .2);
  return {
    ...p, cam: { eye: [sin(t * .5) * .35, 1.35, z], to: [sin(t * .3) * .3, 2.3, z + 5], roll: sin(t * .4) * .07, zoom: .80 },
    air: [.040 + .02 * hit, .049 + .025 * hit, .054 + .028 * hit, .055],
    lamps: [[0, 2.6, z + .8, 2.6 + 3 * kick], [0, 4.5, z + 5, 7 + 8 * hit], [0, 6, z + 14, 26 + 70 * hit], [0, 2, z + 9, 9]],
    wet: [[.12, -1]],
  };
}

export function teles({ s, far, t, kick, bass, i }) {
  const p = pile(), R = 4.4;
  for (let y = -5; y <= 5; y++) for (let k = -9; k <= 9; k++) {
    const id = y * 31 + k, a = (k + (y % 2 ? .5 : 0)) * .275, big = 1 + rnd(id) * .15;
    if (!y && abs(k) < 2 || abs(y) === 1 && abs(k + (y % 2 ? .5 : 0)) < 1) continue;
    const pop = kick * .22 * rnd(id, 4), r = R - pop - rnd(id, 2) * .3;
    const at = mul(place(sin(a) * r, y * .98 + 1.5, cos(a) * r - R, 0, a, 0), place(0, 0, 0, y * .05, (rnd(id, 5) - .5) * .2, (rnd(id, 3) - .5) * .14, big));
    p.add('tv', at, (rnd(floor(t * 6), id) < .05 ? 0 : .85) + kick * .5, 0, rnd(id, 6), 2.4);
  }
  // the big one has her head in it
  const buzz = sin(t * 60) * .004 * (1 + 4 * kick), box = place(buzz, 1.5, -.35, 0, sin(t * .5) * .05, 0, 1.75);
  for (const [x, y, w, h] of [[0, .5, .62, .05], [0, -.62, .62, .19], [-.6, 0, .05, .5], [.6, 0, .05, .5]]) p.add('soft', mul(box, place(x, y, -.1, 0, 0, 0, w, h, .28)), 0, 0, 1, 2);
  p.add('tv', place(0, 1.5, .35, 0, 0, 0, 2.3), .55 + kick * .5, 0, floor(t * 1.5) * .37, 1);
  person(p, 'ella', place(.03, -3.36, -.30, 0, sin(t * .7) * .3, 0, 3.2), alive(t, kick, 2), { only: ['head', 'hair', 'earring_l', 'earring_r', 'body'], dark: 1.25, melt: max(0, sin(t * 1.3)) ** 6 * .08 });
  for (let k = 0; k < 9; k++) {
    const x = (k - 4) * .62 + .2, sw = sin(t * 1.2 + k) * .09, zz = -1.45 - rnd(k) * .8;
    if (abs(x) < .7) continue;
    chain(p, [x, 5, zz], [x + sw, .8 + rnd(k, 2) * 1.3, zz], .01, .036, false, k);
    if (k % 3 === 0) p.add('phone', place(x + sw, .55 + rnd(k, 2) * 1.3, zz, 0, sin(t * .6 + k) * .8, sin(t * 85) * .08 * kick, .17), 1 + kick, k % 2 ? 1 : 0, k, 1.4);
    wire(p, [x, 4, -.7], [x + 1.4, -.8, -.6], .6, .02);
  }
  const back = min(2, far * .10);
  return {
    ...p, bare: 1, late: 1, cam: { eye: [sin(t * .5) * .35 + .1, 1.5 + sin(t * .4) * .12, -3.2 + back * .55], to: [0, 1.5, 0], roll: sin(t * .6) * .07, zoom: .82 },
    air: [.030, .037, .041, .05],
    lamps: [[-1.6, 2.6, -2.2, 2.2 + 2 * kick], [1.8, 1, -1.9, 1.8], [0, 1.5, -1.7, .5 + kick], [0, 5, -2.6, 4]],
    wet: [[-1.1, -1]], door: [0, 1.5, 0],
  };
}

export function cama({ far, t, kick, bass, i }) {
  const p = pile(), buzz = sin(t * 88) * (.35 + .65 * kick);
  p.add('sheet', place(0, .62, 0, 0, 0, 0, 1.5, 1.15, 1.7), .6 + kick * .9, 0, 0, 1.15);
  p.add('soft', place(0, .30, 0, 0, 0, 0, 1.5, .28, 1.7), 0, 0, 1, 2);
  for (const x of [-.72, .72]) p.add('pillow', place(x, .84 + kick * .02, 1.28, -.35, x * .2, 0, 1.05), 0, 0, x, 1.3);
  p.add('soft', place(0, 1.0, 1.86, 0, 0, 0, 1.7, .72, .08), 0, 0, 2, 2.4);
  for (let k = -5; k < 6; k++) p.add('bead', place(k * .3, 1.0 + (k % 2) * .25, 1.77, 0, 0, 0, .035, .035, .02));
  const jump = abs(buzz) * .03;
  p.add('phone', place(buzz * .012, .80 + jump, -.12, PI / 2 - .32, .25 + buzz * .05, .2 + buzz * .06, .23), 1.1 + kick, 1, .3, 1.6);
  for (let k = 0; k < 9; k++) {
    const jump2 = kick * .05 * rnd(k, 3);
    p.add('pill', place(-.15 + (rnd(k) - .5) * 1.5, .83 + jump2, -.45 + rnd(k, 2) * .9, PI / 2 - .15 + buzz * .06, 0, k * 2, .038), k % 4, (k % 3) / 2, k, 1.4);
  }
  p.add('blister', place(.50, .81, .22, PI / 2 - .1, 0, .7 + buzz * .02, .13), 0, 0, 1, 1.5);
  p.add('phone', place(-.55, .78, .52, PI / 2 - .1, 0, -.9, .20), .1, 0, .6, 1.4);
  for (const q of [-1, 1]) {
    p.add('dark', place(q * 2.0, .32, 1.35, 0, 0, 0, .32, .34, .34), 0, 0, 1, 4);
    p.add('stick', place(q * 2.0, .92, 1.4, 0, 0, 0, .025, .26, .025));
    const lit = q > 0 && rnd(floor(t * 11)) < .3 ? .2 : .8 + kick * .4;
    p.add('cup', place(q * 2.0, 1.62, 1.4, PI, 0, 0, .24), 0, 0, 1, 2);
    p.add('bulb', place(q * 2.0, 1.16, 1.4, 0, 0, 0, .09), lit * 1.6);
    p.add('curtain', place(q * 2.7, 1.6, 2.1, 0, 0, sin(t + q) * .02, .75, 1.7, 1.6), 0, 0, q, .9);
  }
  // money, chains and the other half of the night up in the air
  for (let k = 0; k < 26; k++) {
    const y = 3.2 - (rnd(k) * 3 + t * (.16 + .1 * rnd(k, 2))) % 2.5;
    p.add('bill', place(sin(k * 2.4) * (.6 + rnd(k, 3) * 1.4), y, cos(k * 2.4) * 1.3 + .3, t * .8 + k, t * .5 + k * 2, k, .10), 0, 0, k);
  }
  for (let k = 0; k < 6; k++) {
    const x = -1.9 + k * .76, sw = sin(t + k) * .08 + kick * .04;
    chain(p, [x, 3.6, .9 - (k % 2) * 1.7], [x + sw, 1.6 + rnd(k) * .8, .9 - (k % 2) * 1.7], .01, .03, false, k);
  }
  for (let k = 0; k < 10; k++) p.add('block', place(-6 + k * 1.35, 1 + rnd(k) * 2, 7 + rnd(k, 2) * 4, 0, 0, 0, .6, 2 + rnd(k) * 3, .5), 1 + kick, .35, rnd(k, 3));
  const a = -.35 + far * .035, away = 2.15 + min(.7, far * .05);
  return {
    ...p, bare: 1, cam: { eye: [sin(a) * away, 1.95 + sin(t * .5) * .05, -cos(a) * away], to: [0, .82, .15], roll: sin(t * .7) * .05, zoom: .92 },
    air: [.036, .044, .048, .06],
    lamps: [[2.0, 1.25, 1.3, 1.5 + kick], [-2.0, 1.25, 1.3, 1.4], [buzz * .02, 1.15, -.35, .16 + .2 * kick], [0, 3.2, -1.2, 3.4]],
    wet: [[.05, -1]], door: [0, .82, -.12], ring: [0, .82, -.12],
  };
}

// a corridor that never got finished turning
export function hotel({ far, t, kick, bass, ring, i }) {
  const p = pile(), z = far * .5 + i * 17, STEP = 1.5, first = floor(z / STEP) - 1, lamps = [];
  const twist = q => sin(q * .10) * .5 + (q - z) * .045, off = q => [sin(q * .21) * .5, cos(q * .17) * .2];
  for (let k = first; k < first + 18; k++) {
    const zz = k * STEP, [ox, oy] = off(zz), ringAt = mul(place(ox, 1.35 + oy, zz, 0, 0, twist(zz)), place(0, -1.35, 0));
    const on = (name, m, ...more) => p.add(name, mul(ringAt, m), ...more), id = k * 3;
    on('slab', place(0, -.06, STEP / 2, 0, 0, 0, 1.3, .06, STEP * .52), 0, 0, k, .5);
    on('slab', place(0, 2.76, STEP / 2, 0, 0, 0, 1.3, .06, STEP * .52), 0, 0, k + 1, .7);
    on('soft', place(0, .012, STEP / 2, 0, 0, 0, .62, .014, STEP * .5), 0, 0, k, 1.6);
    // arches
    on('slab', place(0, 2.55, 0, 0, 0, 0, 1.3, .16, .09), 0, 0, k + 2, 1.2);
    for (const s of [-1, 1]) {
      on('slab', place(s * 1.32, 1.35, STEP / 2, 0, 0, 0, .06, 1.4, STEP * .52), 0, 0, id + s, .95);
      on('slab', place(s * 1.2, 1.3, 0, 0, 0, 0, .11, 1.3, .09), 0, 0, k + 2, 1.2);
      on('slab', place(s * .98, 2.36, 0, 0, 0, s * .8, .22, .07, .08), 0, 0, k, 1.2);
      on('bar', place(s * 1.25, .78, STEP / 2, 0, 0, 0, .012, .02, STEP * .5), 0, 0, 0, .8);
      if ((k + (s > 0 ? 1 : 0)) % 2) {
        // door, and somebody knocking from the inside
        const knock = kick * .05 * (rnd(id, 2) < .5 ? 1 : 0);
        on('soft', mul(place(s * 1.24, 1.02, STEP * .5 - .38, 0, s * -knock * 3, 0), place(0, 0, .38, 0, 0, 0, .035, 1.0, .38)), 0, 0, k, 2.2);
        on('bead', place(s * 1.18, 1.0, STEP * .5 - .26, 0, 0, 0, .035));
        on('glow', place(s * 1.25, .02, STEP * .5, 0, 0, 0, .03, .008, .36), .5 + kick);
        on('bar', place(s * 1.2, 1.55, STEP * .5, 0, 0, 0, .008, .05, .07));
      } else {
        const lit = rnd(id, 5) < .3 ? .2 + rnd(floor(t * 13), id) : 1, lx = s * 1.08;
        on('cup', place(lx, 2.0, STEP * .5, PI, 0, s * .1, .10), 0, 0, k, 2);
        on('bulb', place(lx, 1.80, STEP * .5, 0, 0, 0, .06), (1.1 + kick) * lit);
        on('stick', place(s * 1.2, 1.9, STEP * .5, 0, 0, PI / 2, .014, .12, .014));
        if (lamps.length < 3 && zz > z - 1) {
          const c = cos(twist(zz)), d = sin(twist(zz)), hx = lx * .8, hy = .5;
          lamps.push([ox + hx * c - hy * d, 1.35 + oy + hx * d + hy * c, zz + STEP * .5, (.85 + .7 * kick) * lit]);
        }
        // the landline, off the hook
        if (k % 3 === 0) {
          on('soft', place(s * 1.2, 1.25, STEP * .5, 0, 0, 0, .08, .20, .14), 0, 0, k, 2.6);
          for (let q = 0; q < 12; q++) on('bead', place(s * 1.115, 1.30 - floor(q / 3) * .045, STEP * .5 + (q % 3 - 1) * .05, 0, 0, 0, .012, .014, .016));
          const sw = sin(t * 1.7 + k) * .15 + sin(t * 80) * .02 * kick, a = [s * 1.1, 1.1, STEP * .5 + .1], b = [s * .82 + sw, .62, STEP * .5 - .2 + sw * .5];
          const cord = pile();
          curl(cord, a, b, .10, .030, 16, .008);
          for (let q = 0; q < cord.solid.cable.length; q += 16) on('cable', cord.solid.cable.slice(q, q + 12), 0, 0, 0, 5);
          on('phone', place(b[0], b[1] - .12, b[2], .3, sw * 3, 2.9 + sw, .15), .5 + kick, 0, k, 1.8);
        }
      }
    }
    wire(p, [ox - .5, 2.5 + oy, zz], [ox + .45, 2.45 + oy, zz + STEP * 2], .25 + .08 * sin(t + k) + kick * .05, .014);
    if (k % 4 === 1) {
      const sw = sin(t * 1.5 + k) * .12;
      chain(p, [ox + .4, 2.6 + oy, zz], [ox + .4 + sw, 1.65, zz], .01, .02, false, k);
      p.add('phone', place(ox + .4 + sw, 1.36, zz, 0, sin(t * .8 + k) * .7, sin(t * 85) * .07 * max(kick, ring), .14), 1 + kick, 1, k, 1.5);
    }
  }
  const [ex, ey] = off(z), [tx, ty] = off(z + 3);
  lamps.push([...off(z + 13).map((v, k) => v + k * 1.3), z + 13, 7]);
  return {
    ...p, cam: { eye: [ex, 1.38 + ey + abs(sin(t * 2.4)) * .02, z], to: [tx, 1.35 + ty, z + 3], roll: twist(z) * .6 + sin(t * .5) * .05, zoom: .82 },
    air: [.040, .048, .051, .10 - .015 * bass], lamps,
  };
}
