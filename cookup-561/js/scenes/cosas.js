import { place, mul } from '../stage.js';
import { pastilla } from '../cositas.js';
import { sin, cos, abs, max, min, floor, hypot, PI, rnd, pile, chain, between, mix } from './kit.js';

// down the pocket. what falls is what he says
export function bolsillo({ far, t, kick, bass, i }) {
  const p = pile(), z = far * .5, LONG = 4;
  const squeeze = 1 + kick * .05;
  for (let k = floor(z / LONG) - 1; k < floor(z / LONG) + 5; k++) p.add('pocket', place(sin(k * 1.7) * .1, cos(k * 2.1) * .08, k * LONG + LONG / 2, 0, 0, sin(t * .3) * .05, 1.7 * squeeze, 1.7 * squeeze, LONG / 2 + .25), 0, 0, k, 1.5);
  for (let k = 0; k < 120; k++) {
    const zz = z + ((rnd(k) * 15 - t * (.5 + rnd(k, 2) * .9) - far * .3) % 15 + 15) % 15, a = k * 2.4 + t * .25 * (k % 2 ? 1 : -1), r = (k % 9 ? .55 : .28) + rnd(k, 3) * .75;
    p.add('bill', place(cos(a) * r, sin(a) * r * .8, zz, t * (.6 + rnd(k, 4)) + k, t * (.5 + rnd(k, 5)) + k * 2, k + kick * .3, .24 + .08 * rnd(k, 6)), 0, 0, k, 1.35);
  }
  for (let k = 0; k < 40; k++) {
    // change, and rivets that came off
    const zz = z + ((rnd(k, 7) * 12 - t * 1.6) % 12 + 12) % 12, a = k * 1.9;
    p.add('bead', place(cos(a) * (.4 + rnd(k, 8) * .8), sin(a) * (.4 + rnd(k, 8) * .6), zz, t * 3 + k, t * 2 + k, 0, .055, .055, .009), 0, 0, k, 1);
  }
  for (let k = floor(z / 2.2); k < floor(z / 2.2) + 7; k++) {
    const a = k * 2.2, zz = k * 2.2, sw = sin(t * .9 + k) * .12;
    chain(p, [cos(a) * 1.5, sin(a) * 1.25, zz], [cos(a + 2.4) * 1.5, sin(a + 2.4) * 1.25, zz + .8], .25 + sw, .05, zz - z > 6, k);
    p.add('phone', place(cos(a + 1) * .82, sin(a + 1) * .62, zz + 1.2, t * .4 + k, t * .5 + k * 2, sin(t * 85) * .06 * kick, .24), .7 + kick, k % 2, k, 1.4);
  }
  for (let k = 0; k < 16; k++) {
    const zz = z + ((rnd(k, 21) * 9 - t * .7) % 9 + 9) % 9, a = k * 2.1 + t * .1;
    pastilla(p, cos(a) * (.35 + rnd(k, 22) * .6), sin(a) * (.3 + rnd(k, 23) * .5), zz, t, k, .065);
  }
  const end = z + 15;
  p.add('bulb', place(0, 0, end, 0, 0, 0, 1.0), .9 + kick * .7);
  for (let k = 0; k < 9; k++) p.see('puff', place(sin(k * 2) * .5, cos(k * 3) * .4, z + 3 + k * 1.3, 0, 0, k + t * .1, 1.2), .22, 0, k);
  return {
    ...p, light: 1.15, cam: { eye: [sin(t * .5) * .20, cos(t * .4) * .16, z], to: [sin(t * .3) * .2, .05, z + 3], roll: t * .22, zoom: .80 },
    air: [.045, .054, .059, .10 - .015 * bass],
    lamps: [[.3, .5, z + .4, .55], [-.5, .4, z + 3.2, 1.9 + kick], [.4, -.3, z + 7.5, 6 + 5 * kick], [0, 0, end - 1.5, 13]],
  };
}

// everything is the metal of the letters, houses included
export function cromo({ far, t, kick, bass, i }) {
  const p = pile(), z = far * .55 + i * 19, STEP = 2.1, first = floor(z / STEP) - 1;
  for (let k = first; k < first + 13; k++) for (const s of [-1, 1]) {
    const id = k * 7 + s, a = rnd(id), zz = k * STEP, x = s * (1.75 + a * .8);
    p.add('drop', place(x, 3.2, zz, 0, a * 6, s * .06 * sin(t * .4 + k), .36 + a * .22, 3.7, .36 + a * .2), 0, 0, a);
    p.add('drop', place(s * (3.1 + a), 3.2, zz + 1, 0, a * 3, 0, .5, 3.7, .5), 0, 0, a + 2, .8);
    p.add('block', place(s * 5.4, 4.5, zz, 0, 0, 0, 1.3, 6, 1.02), 1 + kick, .8, a);
    // webs of it from one side to the other
    const y = 1.6 + rnd(id, 3) * 3, b = [-s * (1.6 + rnd(id, 4)), y + (rnd(id, 5) - .5) * 1.8, zz + STEP * (.4 + rnd(id, 6))];
    if (rnd(id, 7) < .62) for (let q = 0; q < 6; q++) {
      const at = u => [mix(x, b[0], u), mix(y, b[1], u) - (1.5 + .3 * sin(t + k)) * u * (1 - u), mix(zz, b[2], u)], u = q / 6, thin = .05 + .10 * abs(u + .083 - .5) * 2;
      p.add('drop', between(at(u - .03), at(u + 1 / 6 + .03), thin, thin), 0, 0, q + a);
    }
    for (let q = 0; q < 3; q++) {
      const fall = (rnd(id, q + 9) + t * (.35 + .2 * rnd(id, q))) % 1, bx = x - s * (.3 + rnd(id, q + 12) * .7);
      p.add('blob', place(bx, 5.6 - fall * fall * 5.6, zz + q * .6, 0, 0, 0, .05 + .05 * a, (.05 + .05 * a) * (1 + fall * 1.8), .05 + .05 * a), 0, 0, q);
    }
    if (k % 3 === 0 && s > 0) {
      const sw = sin(t + k) * .12;
      chain(p, [.75, 7, zz], [.75 + sw, 2.45, zz], .01, .045, zz - z > 6, k);
      p.add('phone', place(.75 + sw, 1.95, zz, 0, sin(t * .7 + k), sin(t * 85) * .06 * kick, .27), .9 + kick, 1, k, 1.4);
    }
  }
  // the river of light down the middle at the end
  for (let k = 0; k < 7; k++) p.add('drop', place(sin(k * 2 + t * .7) * .35, 4, z + 17 + sin(k) * .6, 0, t * .5 + k, 0, .10 + .05 * kick, 5, .1), 0, 0, k, 2.5);
  p.add('glow', place(sin(t * .5) * .1, 4, z + 18, 0, 0, 0, .06 + .06 * kick, 7, .06), 1.7 + kick * 2);
  for (let k = 0; k < 8; k++) p.see('puff', place(sin(k * 2) * 1.2, .6 + rnd(k) * 2, z + 5 + k * 1.6, 0, 0, k + t * .1, 1.5), .3, 0, k);
  return {
    ...p, cam: { eye: [sin(t * .5) * .3, 1.95 + sin(t * .33) * .25, z], to: [sin(t * .3 + i) * .5, 2.3 + sin(t * .27 + i) * .6, z + 4], roll: sin(t * .35 + i) * .22, zoom: .84 },
    air: [.040, .049, .055, .060 - .01 * bass],
    lamps: [[.5, 3.2, z + .8, 3 + 2 * kick], [-.8, 2.4, z + 4.5, 5 + 7 * kick], [.6, 4, z + 10, 16], [0, 4, z + 16, 55 + 40 * kick]],
    wet: [[.1, -1]],
  };
}

export function hundido({ s, far, t, kick, bass, i }) {
  const p = pile(), sink = i === 0 ? 0 : far * .06, TOP = 3.4;
  const spin = place(sin(t * .4) * .12, .35 + sin(t * .5) * .12, 0, .45 + sin(t * .33) * .25, t * .22, .55 + sin(t * .41) * .2), cup = mul(spin, place(0, -1.2, 0));
  p.add('cup', cup, 0, 0, 0, 1.2);
  // flat, the liquid one went through the cup when the bass hit
  p.add('skin', mul(cup, place(0, 1.95, 0, 0, 0, 0, .97, 1, .97)), 0, 0, 1, .5);
  // nothing else gets into the cup, whichever way its turned. slides round it
  const clear = (x, y, z, room) => {
    const dx = x - spin[3], dy = y - spin[7], dz = z - spin[11], r = hypot(dx, dz) || .01, need = Math.sqrt(max(0, (1.72 + room) ** 2 - dy * dy)), push = max(1, need / r);
    return [spin[3] + dx * push, y, spin[11] + dz * push];
  };
  // the drink leaving. it goes up in a line, then forgets
  const mouth = [cup[1] * 2.3 + cup[3], cup[5] * 2.3 + cup[7], cup[9] * 2.3 + cup[11]];
  for (let k = 0; k < 54; k++) {
    const age = (k / 54 + t * .045) % 1, wide = .12 + age * .95, a = k * 2.4;
    p.see('puff', place(mouth[0] + sin(age * 7 + t * .3) * age * .8 + cos(a) * wide * .5 + age * 1.5, mouth[1] - .1 + age * 1.9 * (.6 + .4 * rnd(k)), mouth[2] + sin(a) * wide * .5 + .15, 0, 0, a + t * .15, .28 + age * 1.0), .85 * (1 - age) * min(1, age * 9) * (1 + kick * .3), 1, k);
  }
  for (let k = 0; k < 150; k++) {
    const age = (rnd(k) + t * (.10 + .12 * rnd(k, 2))) % 1, a = k * 2.4, r = .2 + rnd(k, 3) * 2.6, big = .010 + .045 * rnd(k, 4) ** 4;
    p.see('bubble', place(cos(a) * r + sin(t * 2 + k) * .04, -2.6 + age * (TOP + 2.6), sin(a) * r * .9 - .2, 0, 0, 0, big, big * (1 + .15 * sin(t * 8 + k)), big), 0, 1, k);
  }
  for (let k = 0; k < 11; k++) {
    // chains go all the way down, nobody saw the bottom
    const a = k * .57 + .2, r = 2.0 + rnd(k) * 2.2, x = cos(a) * r, z = sin(a) * r, sw = sin(t * .6 + k) * .2;
    chain(p, [x, TOP + .1, z], [x + sw, -5, z + sw], .02, .075, z > 1, k);
    p.add('phone', place(...clear(cos(a * 2) * 1.9, 2.4 - (rnd(k, 2) * 5 + t * .18) % 5, sin(a * 2) * 1.6 + .3, .62), t * .4 + k, t * .3 + k * 2, .5 + sin(t * 85) * .05 * kick, .30), .5 + kick, k % 3 ? 0 : 1, k, 1.4);
  }
  for (let k = 0; k < 22; k++) {
    // these sink with it. never between you and the cup, they looked like holes in it
    const a = -.5 + s * .06 + i * .4 + (.38 + rnd(k, 34) * 1.24) * PI, r = 1.9 + rnd(k, 31) * 1.1;
    pastilla(p, ...clear(sin(a) * r, TOP - .3 - (rnd(k, 32) * 5.5 + t * .22) % 5.5, -cos(a) * r, .12), t, k, .07 + .03 * rnd(k, 33));
  }
  for (let k = 0; k < 6; k++) p.see('ice', place(...clear(sin(k * 2.4) * 1.5, 1.4 + rnd(k) * 1.6 + sin(t + k) * .05, cos(k * 2.4) * 1.1, .40), t * .2 + k, t * .3 + k, 0, .16 + rnd(k, 2) * .08), 0, 1, k);
  // the city went down before the cup
  for (let k = 0; k < 40; k++) {
    const a = k * 2.4, r = 5 + rnd(k) * 8, tall = 1.5 + rnd(k, 2) * 3;
    p.add('block', place(sin(a) * r, tall - 6.5, cos(a) * r, sin(k) * .1, a, sin(k * 3) * .12, .9, tall, .9), .8 + kick, .5, rnd(k, 3));
  }
  const a = -.5 + s * .06 + i * .4, away = 5.0 - min(.9, s * .12);
  return {
    ...p, trail: 0, cam: { eye: [sin(a) * away, .2 + sin(t * .3) * .25 - sink, -cos(a) * away], to: [.45, 1.0, 0], roll: sin(t * .3) * .14, zoom: .92 },
    air: [.034, .044, .050, .085 - .01 * bass],
    lamps: [[-1.6, 2.6, -2.2, 7 + 4 * kick], [2, 2.4, -1.6, 6], [0, TOP - .4, .8, 4], [0, -.6, -1.6, .7]],
    wet: [[TOP, 1]],
  };
}

