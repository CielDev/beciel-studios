import { place, mul } from '../stage.js';
import { deportivo } from './coche.js';
import { sin, floor, PI, rnd, pile, rain } from './kit.js';

export function autopista({ far, t, kick, bass, i }) {
  const p = pile(), z = far * 2.3 + i * 31, STEP = 2;
  // up, round and back down, like it was drawn by somebody bored
  const at = q => [sin(q * .055) * 5.5, 5 + sin(q * .083) * 2.4, q];
  const first = floor(z / STEP) - 1;
  for (let k = first; k < first + 34; k++) {
    const a = at(k * STEP), b = at((k + 1) * STEP), yaw = Math.atan2(b[0] - a[0], STEP), pitch = -Math.atan2(b[1] - a[1], STEP), bank = -(at(k * STEP + 4)[0] - 2 * a[0] + at(k * STEP - 4)[0]) * .55;
    const road = mul(place(...a, 0, yaw, 0), place(0, 0, 0, pitch, 0, bank));
    const on = (name, m, ...more) => p.add(name, mul(road, m), ...more);
    on('slab', place(0, -.12, 1, 0, 0, 0, 3.3, .11, 1.06), 0, 0, k * .37, .55);
    if (k % 2) for (const x of [-1.1, 1.1]) on('glow', place(x, .003, 1, 0, 0, 0, .04, .004, .55), .16);
    for (const s of [-1, 1]) {
      on('bar', place(s * 3.2, .42, 1, 0, 0, 0, .025, .05, 1.03));
      on('slab', place(s * 3.2, .16, 0, 0, 0, 0, .05, .3, .05), 0, 0, k);
      if (k % 4 === (s > 0 ? 0 : 2)) {
        const lit = rnd(k) < .15 ? rnd(floor(t * 14), k) : .9;
        on('stick', place(s * 3.35, 2.1, 0, 0, 0, 0, .04, 2.1, .04));
        on('stick', place(s * 2.6, 4.2, 0, 0, 0, PI / 2, .03, .8, .03));
        on('glow', place(s * 1.95, 4.16, 0, 0, 0, 0, .28, .035, .1), lit * 1.3 + kick * .8);
      }
    }
    if (k % 5 === 0) p.add('slab', place(a[0], a[1] - 6.2, a[2], 0, yaw, 0, .5, 6, .5), 0, 0, k);
  }
  // traffic: ours going the same way slower, theirs coming at us
  for (let k = 0; k < 9; k++) {
    const same = k % 3 !== 0, mine = same && k % 2;
    // the ones in our lane keep ahead, there was no good moment to take them away
    const run = mine ? z + 4.5 + k * 5 + sin(t * .7 + k) * 1.5 : same ? z - 4 + ((k * 13.7 - t * 3.2) % 54 + 54) % 54 : z - 3 + ((k * 11.3 - t * 26) % 62 + 62) % 62;
    const a = at(run), b = at(run + 1), hop = kick * .05 * (k % 2);
    deportivo(p, mul(place(a[0], a[1] + hop, run, 0, Math.atan2(b[0] - a[0], 1) + (same ? 0 : PI), 0), place((same ? 1.9 : 2.0) * (mine ? 0 : 1), 0, 0)), { stop: .7 + kick * .5, front: same ? .8 : 1.2 + kick * .4, seed: k, dark: [.6, 1.1, 1.9][floor(k / 3 + k) % 3] });
  }
  for (let k = 0; k < 90; k++) {
    const zz = floor(z / 60) * 60 + (k * 7.3) % 130, s = k % 2 ? 1 : -1, tall = 3 + rnd(k) * 9;
    p.add('block', place(s * (11 + rnd(k, 3) * 24), tall - 4, zz, 0, rnd(k, 4), 0, 1.5 + rnd(k, 5) * 2, tall, 1.6), .9 + kick * .8, 1, rnd(k, 6));
  }
  const eye = at(z), to = at(z + 6);
  rain(p, at(z + 4), t, 80, 4, .16);
  return {
    ...p,
    cam: { eye: [eye[0] - .4, eye[1] + 1.05, z], to: [to[0], to[1] + .75, z + 6], roll: (at(z + 6)[0] - 2 * eye[0] + at(z - 6)[0]) * .09, zoom: .86 },
    air: [.036, .043, .048, .026 - .004 * bass],
    lamps: [[eye[0], eye[1] + 3, z + 2, 5], [...at(z + 9).map((v, k) => k === 1 ? v + 3.5 : v), 16 + 8 * kick], [...at(z + 20).map((v, k) => k === 1 ? v + 4 : v), 26], [0, 14, z + 34, 90]],
    wet: [[-3.2, -1]],
  };
}

