import { start, program, set, full, target, drop, mips, picture, again, mesh } from './gl.js';
import { place, mul, at, basis, lens, ease, mix, unit, sub, cross, add } from './formas.js';
import { hand, nail, nails, ring, rings, bracelet, reach, creases } from './mano.js';
import * as cosas from './movil.js';
import { draw, digits, cv as lcd, cell, W, H, CELL } from './pantalla.js';
import * as shaders from './shaders.js';
import * as son from './sonido.js';
import { songs } from './songs.js';

const { sin, min, max, abs, exp, PI } = Math, { LCD, KEYS } = cosas;
const tv = document.getElementById('tv'), links = document.getElementById('links');

let gl, pr, it, tex, big = {}, dead = false;
let mode = 'off', since = 0, sel = 0, on = -1, bad = false, chosen = null;
let mouse = [0, 0], lean = [0, 0], seen = false, keys = false;
let thumb = [-.03, -.27, .39], want = null, buzz = 0, pulse = 0, last = 0, clock = 0, left = 0;
let cursor = null, G = place(), eye = [0, 0, 6.2], zoom = 3.8, win = 1.7;
const out = Array(9).fill(0), shake = Array(9).fill(0), down = KEYS.map(() => 0);

songs.forEach(s => {
  const a = document.createElement('a');
  a.href = s.dir;
  a.textContent = s.name;
  links.append(a);
});

const flesh = hand(), PULSERA = bracelet(), UNAS = nails(), ANILLOS = rings();

function build() {
  pr = {
    fondo: program(gl, shaders.fondo), lluvia: program(gl, shaders.lluvia), tele: program(gl, shaders.tele),
    cosas: program(gl, shaders.cosas(creases()), shaders.vert), copia: program(gl, shaders.copia),
  };
  it = { mano: mesh(gl, flesh), una: mesh(gl, nail()), anillo: mesh(gl, ring()) };
  for (const k of ['body', 'seam', 'glass', 'lcd', 'antenna', 'speaker', 'bell', 'mini', 'moviles', 'candado', 'gota', 'bolita', 'eslabon', 'puerta', 'marco']) it[k] = mesh(gl, cosas[k]());
  it.half = [-1, 1].map(s => mesh(gl, cosas.half(s)));
  it.keys = KEYS.map(([, , w, h]) => mesh(gl, cosas.key(w, h)));
  it.rims = KEYS.map(([, , w, h]) => mesh(gl, cosas.rim(w, h)));
  tex = { lcd: picture(gl, lcd, true), digits: picture(gl, digits()), logo: picture(gl, logo) };
  big = { panel: target(gl, 480, 582, { depth: true }) };
  gl.enable(gl.DEPTH_TEST);
}

function size() {
  const k = min(1, 1920 / innerWidth), w = max(2, Math.round(innerWidth * k)), h = max(2, Math.round(innerHeight * k));
  if (big.pic && big.pic.w === w && big.pic.h === h) return;
  tv.width = w;
  tv.height = h;
  if (big.pic) [big.pic, big.back].forEach(t => drop(gl, t));
  big.pic = target(gl, w, h, { many: 4, depth: true });
  big.back = target(gl, w + 1 >> 1, h + 1 >> 1);
}

// the chain is points with weight that remember where they were
const N = 10, STEP = .112, TICK = 1 / 180, chain = [];
function hang(dt) {
  const top = at(G, [.555, 1.02, .12]);
  if (!chain.length) for (let k = 0; k < N; k++) chain.push({ p: add(top, [0, -k * STEP, 0]), o: add(top, [0, -k * STEP, 0]) });
  const inv = p => {
    const q = sub(p, [G[12], G[13], G[14]]);
    return [0, 4, 8].map(k => q[0] * G[k] + q[1] * G[k + 1] + q[2] * G[k + 2]);
  };
  chain.forEach((n, k) => {
    const v = sub(n.p, n.o).map(q => q * .988);
    n.o = n.p;
    n.p = add(n.p, [v[0] + (sin(clock * .8) * .10 + sin(clock * 23) * buzz * 2) * dt * dt, v[1] - 7.5 * dt * dt, v[2]]);
  });
  for (let q = 0; q < 14; q++) {
    chain[0].p = top;
    for (let k = 1; k < N; k++) {
      const a = chain[k - 1], b = chain[k], d = sub(b.p, a.p), l = Math.hypot(...d) || 1, off = (l - STEP) / l * (k > 1 ? .5 : 1);
      b.p = add(b.p, d, -off);
      if (k > 1) a.p = add(a.p, d, off);
    }
  }
  // over the fingertips, not through them
  for (let k = 2; k < N; k++) {
    const l = inv(chain[k].p);
    const z = l[1] < .50 && l[0] < 1.12 ? .50 : l[0] < .64 ? .27 : -9;
    if (l[2] < z) chain[k].o = chain[k].p = at(G, [l[0], l[1], mix(l[2], z, .2)]);
  }
}

let see, extra = {};
const matrix = place();
function put(m, where, what, p = [0, 0, 0, 0], more) {
  set(gl, pr.cosas, { uM: where, uWhat: what, uP: p, ...more });
  gl.bindVertexArray(m.vao);
  gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
}

const middle = k => {
  const [x, y] = cell(k);
  return [(x + CELL / 2) / W * 2 - 1, 1 - (y + CELL / 2) / H * 2];
};
// a cell, in the phones own numbers
const spot = (k, z = LCD.z) => {
  const [x, y] = middle(k);
  return [LCD.x + x * LCD.w, LCD.y + y * LCD.h, z];
};

// the real one is a mess of chrome at 40 pixels, so the box gets its own: [mesh, material, x, z, lean, how rough]
const SMALL = { moviles: [['mini', 4, 0, -.09, -.80, .12], ['mini', 7, 0, .09, .80, .12]] };

function panel(base) {
  again(gl, tex.lcd, lcd);
  gl.disable(gl.DEPTH_TEST);
  full(gl, pr.copia, big.panel, { uPic: tex.lcd });
  gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  if (mode === 'off' || mode === 'on') return;
  const a = W / CELL / 2, b = H / CELL / 2;
  set(gl, pr.cosas, { ...base, uPhone: matrix, uEye: [0, 0, 9], uFlat: 1, uGlow: 0, uKeys: 0, uSee: new Float32Array([1 / a, 0, 0, 0, 0, 1 / b, 0, 0, 0, 0, -.1, 0, 0, 0, 0, 1]) });
  for (let k = 0; k < 9; k++) {
    const [x, y] = middle(k), s = songs[k], grow = (k === sel ? .84 : .76) * (s ? max(0, 1 - out[k] * 3) : 1);
    if (grow < .02) continue;
    const j = shake[k] * sin(clock * 70) * .09;
    const m = place(x * a + j, y * b, 0, sin(clock * .9 + k) * .10, sin(clock * .6 + k * 1.7) * (s ? .22 : .35), j * 1.5, grow);
    for (const [mesh, what, dx, dz, tilt, rough] of s ? SMALL[s.icon] || [[s.icon, 4, 0, 0, 0, 0]] : [['candado', 4, 0, 0, 0, .22]]) put(it[mesh], mul(m, place(dx, 0, dz, 0, 0, tilt)), what, [k, rough, 0, 0]);
  }
}

// the low corners of the two phones
const DRIPS = [[.38, -.40, .085], [.25, -.43, .085], [.15, -.36, .085], [-.38, -.40, -.085], [-.25, -.43, -.085], [-.13, -.35, -.085]];

// what each song does when youre on it. u goes 0 to 1 and back
const efectos = {
  chorro(k, u, song) {
    const from = spot(k), e = ease(u), p = [mix(from[0], -.36, e), mix(from[1], .60, e), mix(from[2], .80, e) + sin(u * PI) * .15], s = mix(.17, .66, e) * (1 + pulse * .05);
    const m = mul(G, place(...p, sin(clock * 1.1) * .16, clock * 1.5 + e * 6, sin(clock * .8) * .10, s));
    put(it[song.icon], m, 4, [1, 0, 0, 0]);
    if (u < .5) return;
    const wet = ease((u - .5) * 2);
    DRIPS.forEach(([x, y, z], q) => {
      const life = (clock * (.34 + .05 * (q % 3)) + q * .377) % 1, top = at(m, [x, y, z]), fall = max(0, life - .55);
      const long = min(1, life * 1.9) * (.20 + .13 * (q % 3)) * wet;
      // when it lets go the thread shrinks back up and the rest falls
      put(it.gota, place(...top, 0, 0, 0, .5, max(.01, long * exp(-fall * 16)), .5), 4, [2, 0, 0, 0]);
      if (fall) put(it.bolita, place(top[0], top[1] - long - fall * fall * 9, top[2], 0, 0, 0, .030, .030 + fall * .07, .030), 4, [2, 0, 0, 0]);
    });
  },
};

function doors(c) {
  const grow = ease(c / .5), openly = ease((c - .42) / .85), from = spot(chosen);
  const p = [mix(from[0], 0, grow), mix(from[1], .33, grow), mix(LCD.z + .02, .62, grow)], s = mix(.09, .56, grow);
  const m = mul(G, place(...p, 0, (1 - grow) * 1.2, 0, s, s * 1.12, s)), light = .15 + openly * .95;
  put(it.lcd, mul(m, place(0, 0, -.02, 0, 0, 0, 1 / LCD.w, 1 / LCD.h, 1)), 8, [light, 0, 0, 0]);
  put(it.marco, m, 7, [3, .05, 0, 0]);
  for (const q of [-1, 1]) put(it.puerta, mul(mul(m, place(q, 0, .03, 0, q * openly * 1.95, 0)), place(-q * .5, 0, 0)), 9, [0, 0, q < 0 ? .25 : .75, 0]);
}

function stage(base) {
  const phone = G;
  set(gl, pr.cosas, { ...base, uPhone: phone, uEye: eye, uFlat: 0, uSee: see, ...extra });
  put(it.body, phone, 0);
  put(it.seam, phone, 1, [1, 0, 0, 0]);
  put(it.antenna, phone, 0);
  put(it.speaker, phone, 1);
  put(it.glass, phone, 1);
  put(it.lcd, mul(phone, place(LCD.x, LCD.y, LCD.z + .0085)), 2);
  KEYS.forEach(([x, y, w, h, q], k) => {
    const z = .163 - down[k] * .024 + .012 * (1 - (x / .62) ** 2), digit = k > 2 ? k - 2 : 0;
    put(it.rims[k], mul(phone, place(x, y, .163)), 1, [1, 0, 0, 0]);
    if (q === 'ok') put(it.keys[k], mul(phone, place(x, y, z + .004)), 4, [5, .16, 0, 0]);
    else put(it.keys[k], mul(phone, place(x, y, z)), 3, [digit, down[k], w, h]);
  });

  // hand and phone breathe together, the hand a bit more
  const me = mul(phone, place(0, sin(clock * 1.15) * .006, 0)), [b1, b2] = reach(thumb), bend = { uB1: b1, uB2: b2 };
  put(it.mano, me, 5, [0, 0, 0, 0], bend);
  const who = [matrix, b1, b2];
  for (const u of UNAS) put(it.una, mul(mul(me, who[u.who]), basis(u.x, u.y, u.z, u.o, u.size)), 6);
  for (const a of ANILLOS) put(it.anillo, mul(mul(me, who[a.who]), basis(a.x, a.y, a.z, a.o, a.size)), 4, [7, .04, 0, 0]);
  PULSERA.forEach((p, k) => {
    const next = PULSERA[(k + 1) % PULSERA.length], y = unit(sub(next, p)), z0 = unit(sub(p, [-1.84, -1.43, -.45])), x0 = unit(cross(y, z0)), z = cross(x0, y);
    const [x, w] = k % 2 ? [x0, z] : [z, x0.map(v => -v)];
    put(it.eslabon, mul(me, basis(x, y, w, add(p, sub(next, p), .5), 1.62)), 4, [k, .05, 0, 0]);
  });

  for (let k = 0; k + 1 < N; k++) {
    const a = chain[k].p, b = chain[k + 1].p, y = unit(sub(a, b)), x = unit(cross(y, k % 2 ? [1, 0, .3] : [.3, 0, 1]));
    put(it.eslabon, basis(x, y, cross(x, y), add(a, sub(b, a), .5), 1.12), 4, [k, .04, 0, 0]);
  }
  const tilt = k => Math.atan2(chain[k].p[0] - chain[k - 1].p[0], chain[k - 1].p[1] - chain[k].p[1]);
  const c = chain[5].p, turn = sin(clock * .9) * .35;
  it.half.forEach((h, k) => put(h, mul(place(c[0], c[1] - .08, c[2] + .10, 0, turn, tilt(5)), place((k - .5) * .024, 0, 0, 0, 0, (k - .5) * -.16, .175, .215, .175)), 7, [k, .02, 0, 0]));
  const e = chain[N - 1].p;
  put(it.bell, mul(place(...e, 0, turn * 2, tilt(N - 1)), place(0, -.15, 0, 0, 0, 0, .36)), 4, [9, .03, 0, 0]);

  songs.forEach((s, k) => {
    if (out[k] > .33 && chosen === null) efectos[s.fx](k, (out[k] - .33) / .67, s);
  });
  if (chosen !== null) doors(since);
}

const now = () => performance.now() / 1000;

function press(q, k = KEYS.findIndex(x => x[4] === q)) {
  if (k < 0) return;
  const [x, y] = KEYS[k];
  want = { x, y, until: now() + .22, k };
  down[k] = 1;
  buzz = max(buzz, .12);
}

function pick(k, loud = true) {
  if (k === on) return;
  const had = on;
  on = k;
  if (k < 0) {
    if (songs[had]) son.stop();
    bad = false;
    return;
  }
  sel = k;
  son.stop();
  bad = !songs[k];
  if (bad) {
    shake[k] = 1;
    if (loud) son.nope();
  } else {
    son.vibrate();
    son.play(songs[k].clip);
    buzz = 1;
  }
}

function enter() {
  if (!songs[sel]) {
    shake[sel] = 1;
    bad = true;
    return son.nope();
  }
  if (chosen !== null) return;
  chosen = sel;
  mode = 'fall';
  since = 0;
  son.stop(1.4);
  son.open();
}

function wake() {
  mode = 'on';
  since = 0;
  buzz = .5;
  son.wake();
  son.hello();
  songs.forEach(s => son.bring(s.clip));
}

function ray(e) {
  const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2;
  mouse = [x, y];
  // the tube bulges, so does the cursor
  const rr = (x * x + y * y) / 4, k = .968 + .10 * rr, d = [x * k * win / zoom, y * k / zoom, -1], turn = v => [0, 4, 8].map(c => v[0] * G[c] + v[1] * G[c + 1] + v[2] * G[c + 2]);
  const o = turn(sub(eye, [G[12], G[13], G[14]])), l = turn(d), t = (LCD.z - o[2]) / l[2];
  return [o[0] + l[0] * t, o[1] + l[1] * t];
}

function under([x, y]) {
  for (let k = 0; k < 9; k++) {
    const [cx, cy] = spot(k), r = CELL / W * LCD.w * 1.06;
    if (abs(x - cx) < r && abs(y - cy) < r) return { cell: k };
  }
  const k = KEYS.findIndex(([a, b, w, h]) => ((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1.1);
  return k < 0 ? {} : { key: k };
}

function hover(e) {
  if (e.pointerType === 'touch' || !gl) return;
  cursor = e;
  const u = under(ray(e));
  seen = true;
  tv.style.cursor = mode === 'off' || u.cell >= 0 || u.key >= 0 ? 'pointer' : '';
  if (mode !== 'menu') return;
  if (u.cell >= 0) {
    keys = false;
    pick(u.cell);
  } else if (!keys) pick(-1);
}
addEventListener('pointermove', hover);
// a page that opens under a still cursor only gets this one
addEventListener('pointerover', hover);

addEventListener('pointerdown', e => {
  if (e.button || !gl) return;
  if (mode === 'off') return wake();
  if (mode !== 'menu') return;
  son.wake();
  const u = under(ray(e));
  if (u.cell >= 0) {
    pick(u.cell);
    press('ok');
    enter();
  } else if (u.key >= 0) type(KEYS[u.key][4]);
});

function type(q) {
  press(q);
  son.key(q);
  keys = true;
  if (q === 'ok' || q === 'izq') enter();
  else if (q === 'der') pick(-1);
  else if (+q) pick(q - 1);
}

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.key === 'Tab' || e.key === 'Shift' || !gl) return;
  // a link in the hidden list has the focus, let it be a link
  if (document.activeElement.tagName === 'A') return;
  if (mode === 'off') return wake();
  if (mode !== 'menu') return;
  son.wake();
  const a = ARROWS[e.key];
  if (a) {
    e.preventDefault();
    const x = (sel % 3 + a[0] + 3) % 3, y = ((sel / 3 | 0) + a[1] + 3) % 3;
    press('ok');
    want.x += a[0] * .10;
    want.y -= a[1] * .06;
    son.key('ok');
    keys = true;
    pick(on < 0 ? sel : y * 3 + x);
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (!e.repeat) type('ok');
  } else if (e.key === 'Escape') type('der');
  else if (/^[0-9*#]$/.test(e.key) && !e.repeat) type(e.key);
});

document.addEventListener('visibilitychange', () => son.hush(document.hidden));
document.addEventListener('pointerleave', () => !keys && mode === 'menu' && pick(-1));

function frame(ms) {
  requestAnimationFrame(frame);
  if (dead || !innerWidth || !innerHeight) return;
  const dt = min(.05, ms / 1000 - last || .016), soft = k => 1 - exp(-dt * k);
  last = ms / 1000;
  clock += dt;
  since += dt;
  size();
  if (mode === 'on' && since > 1.75) {
    mode = 'menu';
    since = 0;
    if (cursor) hover(cursor);
  }

  pulse += (son.beat() - pulse) * soft(18);
  buzz *= exp(-dt * 5);
  for (let k = 0; k < 9; k++) {
    out[k] = min(1, max(0, out[k] + (on === k && songs[k] && mode === 'menu' ? dt / .75 : -dt / .5)));
    shake[k] *= exp(-dt * 6);
  }
  KEYS.forEach((_, k) => down[k] = want && want.k === k && now() < want.until ? 1 : down[k] * exp(-dt * 16));
  if (want && now() > want.until + .45) want = null;
  const pushed = want && now() < want.until ? 1 : 0, to = want ? [want.x - .03, want.y - .01, .40 - .045 * pushed] : [-.565 + sin(clock * .6) * .012, .15, .335 + sin(clock * 1.15) * .008];
  thumb = thumb.map((v, k) => v + (to[k] - v) * soft(want ? 26 : 9));

  lean = lean.map((v, k) => v + ((seen ? mouse[k] : 0) - v) * soft(4));
  win = tv.width / tv.height;
  zoom = 3.84 * min(1, win / 1.35);
  const j = buzz * .009, fall = mode === 'fall' ? ease((since - .75) / 1.15) : 0;
  G = place(.20 + sin(clock * 83) * j, -.10 + sin(clock * .95) * .016 + sin(clock * 97) * j, sin(clock * .7) * .03,
    -.06 - lean[1] * .10 + sin(clock * .8) * .012, -.05 + lean[0] * .15 + sin(clock * .55) * .016, -.085 + sin(clock * .62) * .010 - lean[0] * .015);
  for (left += dt; left > TICK; left -= TICK) hang(TICK);

  if (mode === 'fall') {
    const c = at(G, [0, .33, .62]);
    eye = [mix(0, c[0], fall), mix(0, c[1], fall), mix(6.2, c[2] + .30, fall ** 1.6)];
    see = lens(eye, [eye[0], eye[1], eye[2] - 1], zoom, win);
    if (since > 2.05) {
      dead = true;
      try { sessionStorage.setItem('beciel', chosen) } catch { }
      location.href = songs[chosen].dir;
    }
  } else {
    eye = [0, 0, 6.2];
    see = lens(eye, [0, 0, 0], zoom, win);
  }

  draw({ mode, t: clock, since, sel, bad, logo });
  const base = { uT: clock, uBeat: pulse, uBack: big.back, uLcd: big.panel, uDigits: tex.digits, uLogo: tex.logo, uB1: matrix, uB2: matrix };
  extra = { uGlow: mode === 'off' ? .9 : mode === 'on' ? min(1, since * 3) * 1.25 : 1.15 + .25 * pulse, uKeys: mode === 'off' ? .06 : (mode === 'on' ? min(1, max(0, since - .3) * 2) : 1) * (.85 + .5 * pulse) };
  gl.disable(gl.DEPTH_TEST);
  full(gl, pr.fondo, big.back, { uT: clock, uBeat: pulse, uLean: lean });
  mips(gl, big.back);
  // the panel cant read itself while its being drawn
  panel({ ...base, uLcd: tex.lcd });
  mips(gl, big.panel);
  gl.disable(gl.DEPTH_TEST);
  full(gl, pr.lluvia, big.pic, { uT: clock, uBack: big.back });
  gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  stage(base);
  mips(gl, big.pic);
  gl.disable(gl.DEPTH_TEST);
  full(gl, pr.tele, null, { uT: clock, uPic: big.pic, uBlack: mode === 'fall' ? ease((since - 1.65) / .38) : max(0, 1 - clock * 1.5), uRush: fall * (1 - fall) * 2 });
}

const logo = new Image();
logo.onload = () => {
  gl = start(tv);
  if (!gl) return document.body.classList.add('flat');
  tv.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    dead = true;
  });
  tv.addEventListener('webglcontextrestored', () => {
    // extensions have to be asked for again too
    gl = start(tv);
    big = {};
    build();
    dead = false;
  });
  build();
  // coming back from a song the phone is already on
  try { if (sessionStorage.getItem('beciel')) mode = 'menu' } catch { }
  document.body.classList.add('ready');
  requestAnimationFrame(frame);
};
logo.onerror = () => document.body.classList.add('flat');
logo.src = 'img/logo.png';

// the back button brings the page exactly how it was, halfway through the door
addEventListener('pageshow', e => {
  if (!e.persisted) return;
  mode = 'menu';
  chosen = null;
  dead = false;
  on = -1;
  cursor = null;
});
