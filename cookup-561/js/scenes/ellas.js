import { place, mul } from '../stage.js';
import { person, alive } from '../cast.js';
import { sin, cos, abs, max, min, floor, exp, PI, rnd, pile, chain, ease, wire, between } from './kit.js';

// both of them posing, you only see them when somebody takes the photo
export function amiga({ s, far, t, kick, bass, i }) {
  const p = pile(), shot = t * 1.55, age = shot % 1, n = floor(shot), flash = max(exp(-age * 5), kick * .8), lean = (rnd(n) - .5) * .16;
  // new pose with every flash
  const up = rnd(n, 2) < .5, r = k => rnd(n, k) - .5;
  person(p, 'ella', place(-.20, 0, .02, 0, -.22 + r(3) * .5, .05), alive(t, kick, 0, {
    head: [-.05 + r(4) * .25, .25 + r(5) * .4, -.12 + r(6) * .3], body: [.10, 0, lean],
    arm_l: up ? [.4, 0, -2.0] : [.2, 0, -.5], forearm_l: up ? [.3, 0, -1.2] : [1.5, 0, .5], arm_r: [.2, 0, .2], forearm_r: [.4, 0, 0],
  }), { dark: 1.1 });
  person(p, 'amiga', place(.21, .0, .10, 0, .25 + r(7) * .5, -.05), alive(t, kick, 3, {
    head: [-.05 + r(8) * .25, -.25 + r(9) * .4, .14 + r(10) * .3], body: [.08, 0, lean],
    arm_r: up ? [.4, 0, .5] : [.5, 0, 1.9], forearm_r: up ? [1.6, 0, 0] : [.3, 0, 1.3], arm_l: [.2, 0, -.1], forearm_l: [.4, 0, 0],
  }), { dark: .95 });

  for (let k = 0; k < 34; k++) {
    const a = k * 2.4, x = cos(a) * (1.2 + k * .09), z = 1.0 + rnd(k) * 3.6, sw = sin(t * .9 + k) * .08 + kick * .05, y = .9 + rnd(k, 2) * 1.5;
    chain(p, [x, 3.6, z], [x + sw, y + .32, z], .01, .028, k % 4 > 0, k);
    p.add(k % 4 ? 'phoneFar' : 'phone', place(x + sw, y, z, 0, sin(t * .7 + k) * 1.4, sin(t * 85 + k) * .06 * kick, .17), .4 + flash * .7, k % 5 === 0 ? 1 : 0, k, 1.3);
  }
  // bulbs round them like a dressing table, and stars turning
  for (let k = 0; k < 26; k++) {
    const a = k / 26 * PI * 2, lit = (k + n) % 3 ? .9 : .15;
    p.add('bulb', place(cos(a) * 1.55, 1.45 + sin(a) * 1.15, 1.0, 0, 0, 0, .042), lit + flash);
  }
  p.add('hoop', place(0, 1.45, 1.02, 0, 0, 0, 1.66, 1.26, .6));
  for (let k = 0; k < 9; k++) {
    const a = k * .7 + t * .3;
    p.add('star', place(cos(a) * .95, 1.5 + sin(a * 1.3) * .55, -.25 + sin(a) * .5, t + k, t * 1.3 + k, 0, .045 + .02 * kick));
  }
  chain(p, [-1.1, 1.5, -.36], [1.1, 1.42, -.33], .30 + sin(t) * .03, .022, false);
  const turn = -.24 + far * .035 + r(11) * .06, away = .84 + min(.5, far * .04);
  return {
    ...p, bare: 1, cam: { eye: [sin(turn) * away, 1.52 + sin(t * .6) * .04, -cos(turn) * away], to: [0, 1.49, 0], roll: lean * .7, zoom: .92 },
    air: [.034 + .02 * flash, .041 + .024 * flash, .046 + .027 * flash, .11],
    lamps: [[sin(turn) * away, 1.75, -cos(turn) * away, .34 + 1.3 * flash], [-1.3, 2.3, .9, 1.1], [1.4, 1.2, .8, .9], [0, 1.6, 3, 2 + 5 * flash]],
    wet: [[.0, -1]],
  };
}

// her and the other her, made of the same metal as the letters
export function doble({ s, far, t, kick, bass, i }) {
  const p = pile(), near = .182 - ease(s / 2) * .030, melt = ease((s - .5) / 2.6);
  const pose = (q, seed) => alive(t, kick * .5, seed, {
    head: [.03 + sin(t * .8) * .03, 0, q * .05], body: [-.10, 0, 0],
  });
  person(p, 'ella', place(-near, 0, 0, 0, -PI / 2, 0), pose(1, 0), { dark: 1.15 });
  person(p, 'ella', place(near, 0, 0, 0, PI / 2, 0), pose(-1, 0), { chrome: 1, melt: melt * .42 + kick * .02, dark: 1.05 });
  // what falls off the copy, and what is still going up
  for (let k = 0; k < 46; k++) {
    const age = (rnd(k) + t * (.25 + .3 * rnd(k, 2))) % 1, x = near + .05 + (rnd(k, 3) - .2) * .55, z = (rnd(k, 4) - .5) * .5, up = k % 4 === 0;
    const y = up ? 1.1 + age * 1.1 : 1.45 - age * age * 1.4, big = (.006 + .022 * rnd(k, 5) ** 2) * (.3 + melt);
    p.add('bead', place(x, y, z, 0, 0, 0, big, up ? big : big * (1 + age * 2.2), big));
  }
  for (let k = 0; k < 9; k++) {
    const a = k * 1.4 + 1, hang = .9 + rnd(k) * .8;
    p.add('drop', place(near + .5 + rnd(k, 2) * 1.6, 1.4, .5 + rnd(k, 3) * 1.8, 0, a, 0, .04 + .05 * rnd(k, 4), 1.7, .05), 0, 0, k);
    p.add('blob', place(near + .4 + rnd(k, 5) * 1.6, hang + sin(t * .8 + k) * .15, .3 + rnd(k, 6), 0, t * .3, 0, .06 + .06 * rnd(k, 7) + kick * .015), 0, 0, k);
  }
  for (let k = 0; k < 22; k++) {
    const q = k % 2 ? 1 : -1, x = q * (.8 + rnd(k) * 2.2), z = 1 + rnd(k, 2) * 3, sw = sin(t + k) * .07;
    chain(p, [x, 3.6, z], [x + sw, .6 + rnd(k, 3) * 1.6, z], .01, .032, true, k);
    // everything on the left is on the right too
    p.add('phoneFar', place(q * (.9 + floor(k / 2) * .16), 1.0 + floor(k / 2) % 4 * .35, 1.4 + floor(k / 2) * .12, 0, q * t * .5, 0, .16), .6 + kick, floor(k / 2) % 3 ? 0 : 1, floor(k / 2), 1.3);
  }
  chain(p, [-.9, 2.2, -.42], [.9, 2.1, -.38], .28 + sin(t * .9) * .04, .02, false);
  // sheets of it behind them, coming apart in little squares
  for (let k = 0; k < 7; k++) {
    const q = k % 2 ? 1 : -1, x = q * (.55 + rnd(k, 11) * .75), y = 1.0 + (rnd(k, 12) * 1.3 + t * .05) % 1.3, z = .55 + rnd(k, 13) * 1.1;
    p.add('blotter', place(x, y, z, sin(t * .5 + k) * .5, sin(t * .4 + k * 2) * .6, sin(t * .3 + k) * .5, .17), 0, k % 3 === 1 ? 1 : 0, k, 1.5);
    for (let n = 0; n < 5; n++) {
      const age = (rnd(k, n) + t * .16) % 1;
      p.add('tab', place(x + (rnd(n, k) - .5) * .4 + sin(t + n) * .05, y + .1 - age * .7, z - .06 - age * .3, t * 1.7 + n, t * 1.3 + k + n, n, .017), 0, 0, k * 7 + n, 2);
    }
  }
  for (let k = 0; k < 6; k++) p.see('puff', place((rnd(k) - .5) * 3, .8 + rnd(k, 2), 1.4 + k * .3, 0, 0, k + t * .15, .8), .4, 0, k);
  const a = -.20 + s * .10;
  return {
    ...p, bare: 1, trail: 0, cam: { eye: [sin(a) * .74, 1.52 + sin(t * .5) * .015, -cos(a) * .74 + s * .03], to: [.02, 1.50, 0], roll: sin(t * .5) * .04 + .02, zoom: 1.14 },
    air: [.036, .044, .049, .12],
    lamps: [[-.5, 1.95, -.85, .9 + .6 * kick], [.9, 1.9, -.6, 1.3], [0, 1.3, .8, .6 + .5 * kick], [0, 2.8, 2.4, 5]],
    wet: [[0, -1]],
  };
}

export function pastel({ s, far, t, kick, bass, i }) {
  // at trio they all go out except three
  const p = pile(), out = ease((s - 2.65) / .25), TOP = 1.13, cy = .98 + sin(t * .7) * .012, small = .25;
  const blow = exp(-((s - 2.5) ** 2) * 9);
  person(p, 'ella', place(-.165, -.02, .27, 0, -.26, 0), alive(t, kick, 0, { head: [-.02 - blow * .10, .16, -.08], body: [-.05 - blow * .07, 0, -.03], arm_l: [.15, 0, -.1], arm_r: [.2, 0, 0], forearm_l: [.8, 0, .3], forearm_r: [.8, 0, 0] }), { dark: 1.15 });
  person(p, 'amiga', place(.165, -.02, .28, 0, .26, 0), alive(t, kick, 2, { head: [-.02 - blow * .10, -.16, .08], body: [-.05 - blow * .07, 0, .03], arm_l: [.2, 0, 0], arm_r: [.15, 0, .1], forearm_l: [.8, 0, 0], forearm_r: [.8, 0, -.3] }), { dark: 1.0 });
  p.add('cake', place(0, cy, 0, 0, t * .22, sin(t * .7) * .01, small));
  const lights = [];
  for (let k = 0; k < 13; k++) {
    const a = k / 13 * PI * 2 + t * .22, r = k % 2 ? .16 : .09, x = -sin(a) * r, z = cos(a) * r, y = cy + .18, on = k % 5 === 0 ? 1 : 1 - out;
    p.add('candle', place(x, y, z, 0, 0, sin(k) * .05, .25));
    const flick = .8 + .25 * sin(t * 17 + k * 3) + kick * .5;
    if (on > .02) {
      p.add('flame', place(x, y + .115, z, blow * -.7, 0, sin(t * 11 + k) * .16, .010 * on, .013 * flick * on, .010 * on), 2.4);
      p.see('puff', place(x, y + .13, z - .015, 0, 0, k, .06 * flick), .16 * on, 0, 0);
    }
    if (out > 0 && k % 5) for (let q = 0; q < 3; q++) p.see('puff', place(x + sin(t * 2 + k + q) * .03, y + .2 + q * .10 + (s - 2.6) * .16, z, 0, 0, t + k + q, .05 + q * .035), out * .22, 0, k + q);
    if (k % 5 === 0) lights.push([x * 1.4, y + .27, z - .02, (.20 + .05 * sin(t * 13 + k)) * (1 + out * .4)]);
  }
  p.add('hoop', place(0, cy + .01, 0, PI / 2, 0, 0, .38 + kick * .02));
  // more candles far out on the water, and hearts are for somebody else so stars
  for (let k = 0; k < 60; k++) {
    const a = k * 2.4, r = 1.6 + k * .08, x = cos(a) * r, z = .8 + abs(sin(a)) * r, y = .06 + sin(t + k) * .02, on = k % 4 === 0 ? 1 : 1 - out;
    p.add('candle', place(x, y, z, 0, 0, sin(t + k) * .05, .7 + rnd(k)));
    if (on > .02) p.add('flame', place(x, y + .33 + rnd(k) * .47, z, 0, 0, sin(t * 9 + k) * .15, .022 * on, .03 * on, .022 * on), 1.7 * on);
  }
  for (let k = 0; k < 16; k++) {
    const q = k % 2 ? 1 : -1, x = q * (.6 + rnd(k) * 1.6), z = -.1 + rnd(k, 2) * 2.4, sw = sin(t + k) * .07 + kick * .03;
    chain(p, [x, 3.4, z], [x + sw, 1.2 + rnd(k, 3) * 1.1, z], .01, .024, k % 3 > 0, k);
    if (k % 3) p.add('star', place(x + sw, 1.1 + rnd(k, 3) * 1.1, z, 0, t * .9 + k, 0, .07));
    else p.add('phone', place(x + sw, .98 + rnd(k, 3) * 1.1, z, 0, t * .5 + k, sin(t * 85) * .06 * kick, .13), .7 + kick, 1, k, 1.3);
  }
  const a = -.10 + sin(t * .4) * .14, away = .70 + min(.16, far * .014);
  return {
    ...p, bare: 1, trail: .3, cam: { eye: [sin(a) * away, 1.47 + sin(t * .5) * .02, -cos(a) * away], to: [0, 1.36, .2], roll: sin(t * .5) * .04, zoom: 1.02 },
    air: [.042, .050, .055, .13],
    lamps: [...lights, [-.5, 2.1, -.8, 1.7 * (1 - out * .35)]],
    wet: [[.05, -1]],
  };
}

export function estudio({ s, far, t, kick, bass, i }) {
  const p = pile(), beat = floor(t * 2.4), mad = sin(t * 7) * .16 + kick * .25, r = k => rnd(beat, k) - .5, soft = 1 - exp(-(t * 2.4 % 1) * 6);
  const yell = q => .5 + .5 * sin(t * 4.2 + q * PI);
  person(p, 'ella', place(-.42 + yell(0) * .07, 0, .05, 0, -PI / 2 + .45, 0), alive(t, kick, 0, {
    head: [.08 + yell(0) * .20, r(1) * .2, mad * .4], body: [.10 + yell(0) * .16, .1, 0],
    arm_l: [.45 + r(2) * .5 * soft, 0, -.35 - yell(0) * .3], forearm_l: [.75 + mad, 0, 0], arm_r: [2.3 + r(3) * .7 * soft, 0, .3], forearm_r: [.6 + mad * 1.6, 0, .2],
  }), { dark: 1.15 });
  person(p, 'amiga', place(.42 - yell(1) * .07, 0, .05, 0, PI / 2 - .45, 0), alive(t, kick, 2, {
    head: [.08 + yell(1) * .20, r(4) * .2, -mad * .4], body: [.10 + yell(1) * .16, -.1, 0],
    arm_r: [.45 + r(5) * .5 * soft, 0, .35 + yell(1) * .3], forearm_r: [.75 - mad, 0, 0], arm_l: [2.2 + r(6) * .7 * soft, 0, -.3], forearm_l: [.6 - mad * 1.6, 0, -.2],
  }), { dark: 1.0 });
  // the mic got pushed and keeps swinging between them
  const sw = sin(t * 2.6) * .42 + kick * .08, mx = sin(sw) * 1.0, my = 2.75 - cos(sw) * 1.0;
  p.add('mic', mul(place(mx, my, -.05, 0, 0, sw), place(0, -.08, 0, PI, .4, 0, .48)));
  wire(p, [0, 2.75, -.05], [mx, my, -.05], .0, .014, 3);
  p.add('stick', between([0, 2.75, -.05], [1.5, 2.95, .8], .02));
  p.add('stick', between([1.5, 2.95, .8], [1.7, 0, 1.0], .022));
  for (let k = 0; k < 10; k++) {
    const q = k % 2 ? 1 : -1, n = floor(k / 2), big = .78, x = q * (.62 + (n % 3) * 1.0), y = (n > 2 ? 1.45 : 0) + big * .9;
    const at = place(x, y, 2.5 + abs(x) * -.18 + kick * .012 * sin(t * 90 + k), 0, q * abs(x) * .16, 0, big);
    p.add('cab', at, 0, 0, k, 2.6);
    p.add('cone', mul(at, place(0, -.36, -.27 - kick * .12, 0, 0, 0, .37)), 0, 0, k, 1.7);
    p.add('cone', mul(at, place(0, .46, -.27 - bass * .05, 0, 0, 0, .20)), 0, 0, k, 2);
  }
  // desk with the meters going
  p.add('soft', place(0, .82, 1.75, -.25, 0, 0, 1.5, .10, .32), 0, 0, 1, 2.4);
  for (let k = 0; k < 26; k++) {
    const x = -1.25 + k * .1, up = abs(sin(t * 6 + k * 1.3)) * (.3 + bass);
    p.add('glow', place(x, .97 + up * .06, 1.72, -.25, 0, 0, .022, .008 + up * .06, .006), .9);
    p.add('bead', place(x, .93, 1.52 + .10 * rnd(k) + .05 * sin(t + k), 0, 0, 0, .018));
  }
  for (let k = 0; k < 7; k++) wire(p, [-1.9 + k * .6, 3, 1.5 - (k % 3) * .9], [-1.2 + k * .45, .02, 1.3 - k * .25], -.2 - kick * .05 - .08 * sin(t * 1.4 + k), .015);
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * .95, lit = k === 1 ? .2 + rnd(beat * 3) : 1;
    p.add('tube', place(x, 2.92 + sin(t + k) * .02, .6, 0, .3, 0, 1), (1.2 + kick) * lit, 0, k, .7);
  }
  // notes flying, they had them in the hand
  for (let k = 0; k < 22; k++) {
    const y = 2.6 - (rnd(k) * 2.4 + t * (.35 + .3 * rnd(k, 2))) % 2.5;
    p.add('bill', place(sin(k * 2.4 + t * .2) * (.4 + rnd(k, 3) * 1.2), y, -.35 + rnd(k, 4) * 1.2, t * 2 + k, t + k * 2, k, .07), 0, 0, k, 1.3);
  }
  p.add('phone', place(-.02, .05, -.35, PI / 2 - .05, 0, .5 + sin(t * 85) * .1 * kick, .16), .9 + kick, 1, 1, 1.5);
  chain(p, [-1.5, 2.6, -.55], [1.5, 2.5, -.5], .35 + kick * .04, .028, false);
  const a = -.38 + far * .05 + sin(t * .4) * .1, away = 1.45 - min(.35, far * .03);
  return {
    ...p, bare: 1, cam: { eye: [sin(a) * away, 1.42 + sin(t * .7) * .05, -cos(a) * away], to: [0, 1.38, .1], roll: sin(t * 1.1) * .06 + kick * .02, zoom: .84 },
    air: [.038, .046, .051, .10],
    lamps: [[0, 2.5, -.55, 1.5 + 1.2 * kick], [-1.5, 2.0, -.7, 1.0], [1.6, 2.1, .7, 1.3], [0, 1.5, 1.9, .9 + kick]],
    wet: [[0, -1]],
  };
}

// the room is 2W by 2W with a mirror on every wall. each copy is the one before flipped
const W = 1.75, H = 2.75;

export function espejos({ s, far, t, kick, bass, ring }) {
  const p = pile(), buzz = sin(t * 85) * (.04 + .12 * ring + .06 * kick), sway = sin(t * 1.1) * .07;
  const lit = .8 + ring * .9 + kick * .5, once = pile();
  person(once, 'ella', place(0, 0, .12, 0, sin(t * .5) * .2, 0), alive(t, kick, 0, { head: [.04, -.12, .08], arm_l: [.9, 0, -.12], forearm_l: [1.35, 0, .35], arm_r: [.1, 0, .06] }), { dark: 1.15, melt: max(0, kick - .55) * .10 });
  once.add('phone', mul(place(.36, 2.4, -.16, sway * .5, 0, sway), place(0, -.92, 0, 0, sin(t * .8) * .7 + buzz * 2, buzz, .17)), lit, 1, .3, 1.5);
  chain(once, [.36, H, -.16], [.36 + sway * .62, 1.82, -.16], .004, .018, false);
  for (let k = 0; k < 9; k++) {
    // these didnt pick up
    const a = k * .7 + 1.1, r = 1.05 + .32 * (k % 3) * .7, x = cos(a) * r, z = sin(a) * r, y = .65 + (k * .37) % 1.6 + sin(t * .8 + k) * .04;
    once.add('phoneFar', place(x, y, z, .15, t * (k % 2 ? .5 : -.4) + k, sin(t * 85 + k) * .05 * kick, .15), .45 + kick * .8 * (k % 2), k % 4 === 1 ? 1 : 0, k, 1.4);
    once.add('bar', place(x, (y + H + .3) / 2, z, 0, 0, 0, .004, (H - y - .3) / 2, .004));
  }

  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 6; b++) {
    const hop = abs(a) + abs(b), dim = .92 ** hop;
    const flip = place(a * W * 2, 0, b * W * 2, 0, 0, 0, a % 2 ? -1 : 1, 1, b % 2 ? -1 : 1);
    for (const name in once.solid) {
      if (hop > 6 && /ella|link/.test(name)) continue;
      const l = once.solid[name];
      for (let k = 0; k < l.length; k += 16) {
        const m = mul(flip, l.slice(k, k + 12));
        p.add(name === 'phone' && hop > 2 ? 'phoneFar' : name === 'link' && hop ? 'linkFar' : name, m, l[k + 12] * (/ella/.test(name) ? 1 : dim), l[k + 13], l[k + 14], l[k + 15] * dim);
      }
    }
    const cx = (a + .5) * W * 2, cz = (b + .5) * W * 2;
    p.add('bar', place(cx, H / 2, cz, 0, PI / 4, 0, .024, H / 2, .024), 0, 0, hop, dim);
    const on = rnd(floor(t * 9), a * 13 + b) < .06 + kick * .15 ? .1 : 1;
    for (let k = 0; k < 6; k++) p.add('bulb', place(cx, .3 + k * .43, cz, 0, 0, 0, .036), (.8 + kick * .8) * on * dim);
    // two panes per wall. some already broke, the rest go on the kick
    for (const q of [-.5, .5]) for (const side of [0, 1]) {
      const id = a * 7 + b * 3 + q + side * 9, old = rnd(id) < .18 ? .9 : 0, now = rnd(id, 2) < .35 ? ease((s - .7 - rnd(id, 3) * 1.5) / .08) : 0;
      const pane = side ? place(a * W * 2 + q * W, H / 2, cz, 0, 0, 0, W * .5 - .02, H / 2 - .04, .004) : place(cx, H / 2, b * W * 2 + q * W, 0, 0, 0, .004, H / 2 - .04, W * .5 - .02);
      p.see('mirror', pane, max(old, now) * dim, 1, rnd(id, 5));
    }
  }

  // round her, then backwards through the mirror
  const a = -.62 + s * .24, away = .92 + ease((s - 1.6) / 2) * 2.1;
  const eye = [sin(a) * away, 1.56 + sin(t * .6) * .03, -cos(a) * away];
  return {
    ...p, bare: 1, cam: { eye, to: [.09, 1.50, .1], roll: sin(t * .5) * .06 + kick * .015, zoom: .88 },
    air: [.040, .049, .054, .070 - .01 * bass],
    lamps: [[eye[0] * .8 - .5, 2.1, eye[2] * .8, 1.1 + .5 * kick], [1.5, 1.9, .9, 1.7], [-1.4, 1.7, 1.2, 1.5 + kick], [0, 2, 5.5, 9]],
    wet: [[0, -1], [H, 1]],
    ring: [.36, 1.5, -.16],
  };
}
