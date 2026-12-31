import { place } from '../stage.js';
import { person, alive } from '../cast.js';
import { weld, bones, early } from '../bend.js';
import { shapes, LEVEL, cupR, ELLA } from '../mesh.js';
import { sin, cos, max, min, PI, rnd, pile, path, ease, chain, floor } from './kit.js';

const STIFF = ['hips', 'thigh_l', 'shin_l', 'foot_l', 'thigh_r', 'shin_r', 'foot_r', 'body', 'head', 'hair', 'earring_l', 'earring_r'];
early(() => weld('ella.soft', 'ella', ELLA));

const EYE = [[0, 2.5, 1.9, -3.3], [.8, 1.0, 3.5, -1.9], [1.35, .22, 2.75, -.50], [1.7, .0, 1.80, -.30], [2.3, -.12, 1.22, -.42], [5.2, .02, .98, -.54]];
const LOOK = [[0, 0, 1.5, 0], [.8, 0, 1.9, 0], [1.35, .05, 1.2, .1], [1.7, .08, 1.0, .35], [2.3, .06, 1.35, .4], [5.2, .05, 1.16, .5]];

export function vaso({ s, t, kick, bass }) {
  const p = pile(), eye = path(EYE, s), under = ease((LEVEL - eye[1]) / .12);
  const shake = kick * .012;

  p.add('cup', place(sin(t * 70) * shake, 0, 0), 0, 0, 0, 1);
  const inside = eye[1] < LEVEL + .3 && s > 1.1;

  if (!inside) {
    // empties all over the floor, and chains going round them
    for (let k = 0; k < 16; k++) {
      const a = k * 2.4, r = 2.9 + k * .55, down = k % 3 === 0, bob = sin(t * .7 + k) * .06;
      p.add('cup', place(cos(a) * r, down ? .75 : -.25 + bob, sin(a) * r, down ? PI / 2 - .1 : bob, k * 1.7, down ? 0 : bob, .8), 0, 0, k, .8);
    }
    for (let k = 0; k < 7; k++) {
      const a = k * .9 + .3, x = cos(a) * 3.4, z = sin(a) * 3.4, sway = sin(t * .8 + k) * .15;
      chain(p, [x, 6, z], [x + sway, .2, z], .01, .07, true, k);
      p.add('phone', place(cos(a + .4) * 3.9, 1.5 + sin(t * .6 + k) * .25, sin(a + .4) * 3.9, t * .3, t * .4 + k, .3 + sin(t * 80) * .04 * kick, .4), .6 + kick, k % 3 ? 0 : 1, k, 1.2);
    }
  }

  // ice first, its what the camera squeezes past
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4 + t * .12, r = .34 + .32 * rnd(k), y = LEVEL - .08 - (k > 3 ? .35 + .3 * rnd(k, 3) : 0) + sin(t * 1.2 + k * 2) * .035 - .05 * kick * sin(k);
    p.see('ice', place(cos(a) * r, y, sin(a) * r, t * .2 + k, t * .15 + k * 2, k, .15 + .05 * rnd(k, 2)), 0, 1, k);
  }
  for (let k = 0; k < 260; k++) {
    const life = (rnd(k) + t * (.10 + .16 * rnd(k, 2)) * (1 + .2 * bass)) % 1, y = .1 + life * (LEVEL - .12);
    const r = rnd(k, 3) ** .6 * (cupR(y) - .12), a = k * 2.4 + sin(t * .9 + k) * .25;
    const big = (.010 + .050 * rnd(k, 4) ** 4) * (.6 + life * .7) * (1 + kick * .35);
    p.see('bubble', place(cos(a) * r + sin(t * 3 + k) * .012, y, sin(a) * r, 0, 0, sin(t * 6 + k) * .2, big, big * (1 + .15 * sin(t * 9 + k)), big), 0, 1, k);
  }
  // splash, right when we go through
  const hit = s - 1.55;
  if (hit > 0 && hit < 1.1) for (let k = 0; k < 64; k++) {
    const a = k * 2.4, out = .18 + hit * (.35 + rnd(k) * .9), y = LEVEL + hit * (1.2 + rnd(k, 2) * 1.7) - hit * hit * 4.2, big = .010 + .030 * rnd(k, 3) ** 2;
    p.add('bead', place(cos(a) * out - .02, y, sin(a) * out - .28, 0, 0, 0, big, big * 1.7, big), 0, 0, k, 1.3);
  }
  // she falls in after us
  const drop = ease((s - 1.55) / 1.25), sheY = 1.75 - drop * 1.42 - max(0, s - 2.6) * .05;
  for (let k = 0; k < 46 && s > 1.7; k++) {
    const age = (rnd(k, 5) + t * .9) % 1, big = .008 + .022 * rnd(k, 6) ** 2;
    p.see('bubble', place(.08 + (rnd(k) - .5) * .5, min(LEVEL - .03, sheY + .3 + age * 1.1), .42 + (rnd(k, 2) - .5) * .3, 0, 0, 0, big), 0, 1, k);
  }
  const her = place(.08 + sin(t * .8) * .03, sheY, .42, -.10 + sin(t * .7) * .08, .25 + sin(t * .5) * .3, .10 + sin(t * .9) * .08, .62), pose = alive(t, kick, 0, {
    arm_l: [.25 + sin(t * .9) * .15, 0, -1.15 + sin(t * 1.1) * .22], arm_r: [-.1 + sin(t * .8) * .15, 0, 1.35 + sin(t * 1.3) * .22], forearm_l: [.5, 0, -1.25 + sin(t * 1.6) * .25], forearm_r: [.7, 0, 1.0 + sin(t * 1.4 + 1) * .3],
    thigh_l: [.5 + sin(t) * .2, 0, 0], shin_l: [-.7, 0, 0], thigh_r: [.1 - sin(t) * .2, 0, 0], shin_r: [-.5, 0, 0], head: [.10, -.12, 0],
    hand_l: [.15, 0, .75 + sin(t * 1.6 - .8) * .30], hand_r: [.2, 0, -.70 + sin(t * 1.4 + .2) * .30],
  });
  if (s > 1.5) {
    person(p, 'ella', her, pose, { dark: 1.9, only: STIFF });
    if (shapes['ella.soft']) p.add('ella.soft', her, 0, 0, 0, 3);
  }
  // somebody dropped the phone in, it keeps ringing down there
  p.add('phone', place(-.42 + sin(t * 85) * .008 * (1 + 3 * kick), .62 + sin(t * .7) * .08, .45, -.5 + sin(t * .5) * .2, -.5 + t * .12, .55, .24), .8 + kick, 1, .4, 1.7);
  if (inside) chain(p, [-.40, 2.0, .5], [-.50, .98, .45], .03, .022, false, 2);

  return {
    ...p, bones: bones('ella', pose), bare: 1, trail: s > 1.1 && s < 2.4 ? .2 : .6, skin: LEVEL, light: 2.3 - 1.0 * under, inside: under,
    cam: { eye, to: path(LOOK, s), roll: sin(s * .9) * .16 * ease(s - 1), zoom: 1.02 - .22 * under },
    air: under > .5 ? [.115, .058, .075, .34 - .08 * bass] : [.040, .048, .054, .062],
    lamps: [[-2.3, 3.6, -2.6, (17 + 5 * kick) * (1 - .88 * under)], [3.0, 2.4, -.8, 9 - 7.5 * under], [.42, 1.35, -.22, under * (1.0 + .5 * kick)], [0, LEVEL + 1.1, .2, .6 + under]],
    wet: inside ? [] : [[0, -1]],
    door: [0, LEVEL, 0], ring: [-.42, .7, .45],
  };
}
