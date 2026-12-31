import * as snd from './sound.js';
import { at, INTRO } from './story.js';
import * as lyr from './lyrics.js';
import { open, build, ready, target, drop, picture, upload, draw } from './gl.js';
import { shots, shotAt, moves } from './shots.js';
import * as reel from './pictures.js';
import { scenes } from './scenes.js';
import * as stage from './stage.js';
import { arrive } from './cast.js';
import home from './shaders/home.js';
import world from './shaders/world.js';
import { solid, sets, vert } from './shaders/solid.js';
import water from './shaders/water.js';
import thing from './shaders/thing.js';
import puff from './shaders/puff.js';
import flow from './shaders/flow.js';
import post from './shaders/post.js';

const $ = id => document.getElementById(id);
const cv = $('tv'), btn = $('play'), bar = $('bar'), fill = bar.firstElementChild, clock = $('clock');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const DIVE = 2.6;

let gl, pr, logo, pics;
let scale = matchMedia('(pointer: coarse)').matches ? .6 : 1;
let T = 40, go = 0, speed = 0, dive = 0;
let slow = 0, seen = 0, lastPart = '';
// the shot thats on and the one before, with where the road was when each one started
let left = null, here = null, now = { i: 0, from: 0 }, was = null;
let ok = false, warm = 0, cast = false, loaded = false, dead = false, wants = false, started = false;
let prev = 0, dressed = false;

// two sheets: the line being said and the one melting away
const sheet = document.createElement('canvas');
let raw, half, puffed, flat = [0, 0], puffs = [.01, .01], box = [.5, .5, 0, 0], said = '', line = -1, gone = 9, fresh = 0;

function boot() {
  gl = open(cv);
  if (!gl) return fail('this needs webgl 2');
  const src = { home, flow, post, world, thing, puff };
  pr = {};
  for (const k in src) pr[k] = build(gl, k, src[k]);
  pr.solids = [null, ...sets].map((set, k) => build(gl, 'solid ' + k, solid(set), vert));
  pr.water = build(gl, 'water', water, vert);
  stage.reset();
  pics = null;
  said = '';
  puffed = null;
  raw = picture(gl, sheet);
  const img = new Image();
  img.onload = () => logo = picture(gl, img);
  img.onerror = () => fail('logo missing, reload');
  img.src = 'img/logo-sdf.png';
  reel.forget();
  dressed = false;
  warm = 0;
}

function fail(msg) {
  dead = true;
  btn.textContent = msg;
}

function fit() {
  const big = Math.max(innerWidth, innerHeight);
  const k = Math.min(devicePixelRatio || 1, 2, 2200 / big);
  const w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const s = scale * Math.min(1, 1920 / Math.max(w, h));
  const pw = Math.max(2, Math.round(w * s)), ph = Math.max(2, Math.round(h * s));
  if (pics && pics[0].w === pw && pics[0].h === ph) return;
  if (pics) pics.forEach(t => drop(gl, t));
  pics = [0, 1, 2, 3, 4].map(() => target(gl, pw, ph));
}

// goes down fast, only tries to go back up every now and then. otherwise it pumps
function tune(dt, part) {
  if (part !== lastPart) {
    lastPart = part;
    scale = Math.min(1, scale * 1.12);
    slow = seen = 0;
  }
  if (dt > .5) return;
  seen++;
  if (dt > .0195) slow++;
  if (seen < 45) return;
  if (slow > 15) scale = Math.max(.3, scale * .84);
  slow = seen = 0;
}

function write(st, dt) {
  gone += dt;
  if (st.i !== line) {
    if (puffed) puffed.reverse();
    flat.reverse();
    puffs.reverse();
    gone = 0;
    line = st.i;
  }
  const w = Math.min(1920, cv.width), h = Math.round(w * cv.height / cv.width);
  const key = [st.i, st.said, st.shout, w, h].join();
  if (key === said) return;
  said = key;
  if (!puffed || puffed[0].w !== w || puffed[0].h !== h) {
    if (puffed) [half, ...puffed].forEach(t => drop(gl, t));
    [half, ...puffed] = [0, 1, 2].map(() => target(gl, w, h));
    sheet.width = w;
    sheet.height = h;
  }
  const res = lyr.paint(sheet, st);
  box = res.box;
  flat[0] = res.flat;
  puffs[0] = res.fat;
  upload(gl, raw, sheet);
  const fat = { uFat: res.fat, uThin: .0014 };
  draw(gl, pr.puff, half, { ...fat, uDir: [h / w, 0], uFlipY: 1 }, { uSrc: raw });
  draw(gl, pr.puff, puffed[0], { ...fat, uDir: [0, 1], uFlipY: 0 }, { uSrc: half.tex });
}

const hang = k => Math.sin(T * .8 + k) * .035 + Math.sin(T * .37 + k * 2) * .015;

// where the phones are on screen, has to match hung() in thing.js
function phones([a, b]) {
  const k = Math.min(1, cv.width / cv.height / 1.6);
  return [-.55 + a * .89, .02, -.22 + b * 1.29, -.15].map(v => v * k);
}

// draws a shot, gives back where its door and its phone ended up on screen
function film(shot, s, out, base) {
  const [, name, how] = shots[shot.i], make = scenes[name];
  if (make) {
    const far = go - shot.from, set = make({ s, far, t: T, kick: base.uKick, bass: base.uBass, ring: base.uRing, i: shot.i });
    // the same place twice in the song shouldnt be the same shot
    const { cam } = set;
    if (how === 'whip') cam.roll += .30 * Math.exp(-s * 5);
    if (how === 'turn') cam.roll += -.20 + far * .03;
    if (how === 'zoom') cam.zoom *= .84 + .30 * Math.min(1, far / 13);
    cam.zoom *= 1 + .022 * base.uKick;
    const { ring, door } = stage.show(gl, pr, out, set, { uT: T, uBass: base.uBass, uKick: base.uKick });
    return { bare: set.bare, trail: set.trail ?? 1, late: set.late || 0, door, ring };
  }
  const v = reel.pick(shot.i);
  if (!v) return null;
  const m = moves[shots[shot.i][2]](go - shot.from, s);
  const deep = v.deep ?? 1, far = m.loop ? m.z : Math.min(.52, Math.max(0, m.z));
  const z = m.loop ? far : far * deep, x = m.x * deep, y = m.y * deep;
  // what it loses in depth it gets back as plain zoom, or the flat ones just sit there
  const size = (m.size || 1) * (1 - .018 * base.uKick) * (m.loop ? 1 : 1 - far * (1 - deep) * .55), pan = m.panX || 0;
  draw(gl, pr.world, out, {
    ...base, uEye: v.eye, uWater: v.water || -.1, uBlink: v.blink || 0, uWax: v.wax ?? .3,
    uTint: [...(v.tint || [1, 1, 1]), 1],
    uCam: [x, y, z, m.roll], uLens: [size, pan, 0, m.loop || 0],
  }, { uImg: v.img, uDepth: v.depth });

  // same sums as world.js the other way round. guesses the depth, its close enough
  const win = out.w / out.h, tall = Math.min(1, v.size / win * 1.3) * .93, k = 1 - (m.loop ? z % .46 : z) * .6;
  const spot = ([u, w]) => {
    const px = ((u - v.eye[0] - x * .6) / k + v.eye[0] - .5) / (tall * win / v.size);
    const py = ((w - v.eye[1] - y * .6) / k + v.eye[1] - .5) / tall;
    const a = (px - pan) / size * win, b = py / size, c = Math.cos(m.roll), d = Math.sin(m.roll);
    return [a * c - b * d, -(a * d + b * c)];
  };
  const [dx, dy] = spot(v.door || v.eye);
  return {
    bare: v.bare, late: v.late || 0,
    door: [dx / win, dy].map(n => Math.min(.9, Math.max(.1, n + .5))),
    ring: spot(v.ring || [.5, .5]),
  };
}

// an old tv: squashes to a line, the line to a dot, and the dot dies
function tube({ off, back }) {
  const go = (x, len) => Math.min(1, Math.max(0, x / len));
  if (off >= 0) {
    if (calm.matches || off > .46) return { size: [0, 0], glare: 0 };
    const w = 1 - go(off - .15, .17) ** .6;
    return { size: [Math.max(.006, w), Math.max(.005, (1 - go(off, .15)) ** 2)], glare: go(off, .14) * (1 - go(off - .34, .12)) };
  }
  if (back > .35 || calm.matches) return { size: [1, 1], glare: 0 };
  return { size: [Math.max(.02, go(back, .07)), Math.max(.006, go(back - .05, .10) ** 2)], glare: .8 * (1 - go(back, .35)) ** 2 };
}

function compiled() {
  try {
    if (!ready(gl, pr.home) || !ready(gl, pr.flow) || !ready(gl, pr.post)) return false;
    if (!ok && ready(gl, pr.world) && pr.solids.every(q => ready(gl, q)) && ready(gl, pr.water) && ready(gl, pr.thing) && ready(gl, pr.puff)) {
      ok = true;
      label();
    }
    return true;
  } catch (err) {
    console.error(err);
    fail('your gpu said no');
  }
}

function frame(ms) {
  requestAnimationFrame(frame);
  const real = (ms - prev) / 1000, dt = Math.min(real, .05);
  prev = ms;
  // opened in a background tab it has no size yet
  if (!innerWidth || !innerHeight) return;
  if (dead || !logo || gl.isContextLost() || !compiled()) return;
  if (wants && ok && all()) {
    wants = false;
    toggle();
  }

  const t = snd.pos(), st = at(t), on = snd.playing, soft = calm.matches ? .35 : 1;
  snd.listen(dt);
  T += dt * (started && !on ? .12 : 1);
  speed += ((on ? st.speed * soft : 0) - speed) * (1 - Math.exp(-dt * (st.slam > .5 || st.ring ? 20 : 5)));
  go += dt * (speed + (on && !st.ring ? snd.live.kick * 2.2 * soft : 0));
  if (on && dive < DIVE) dive += dt;
  // skipped ahead while still falling, the logo cant be under the lyrics
  if (started && t > INTRO) dive = DIVE;

  const sh = shotAt(t);
  const hard = sh.i !== now.i && (sh.how === 'cut' || sh.how === 'flash');
  if (sh.i !== now.i) {
    was = now;
    now = { i: sh.i, from: go };
  }
  if (fresh > 0) was = null;
  reel.feed(gl, now.i, all());

  let mix = calm.matches || !was || fresh > 0 ? 1 : sh.mix;
  if (dive < DIVE) {
    const k = Math.min(1, Math.max(0, (dive - 1.05) / 1.45));
    mix = k * k * (3 - 2 * k);
  }

  tune(real, dive < DIVE ? 'home' : Math.floor(t / 30));
  fit();

  const places = Object.keys(scenes);
  if (ok && cast && warm < places.length) {
    // the driver finishes a shader the first time its used, better on the home screen than on a cut. one place per frame
    const quiet = { uT: T, uKick: 0, uBass: 0, uRing: 0 };
    film({ i: shots.findIndex(q => q[1] === places[warm]), from: go }, 0, pics[1], quiet);
    if (++warm === places.length) label();
  }
  if (warm === 1 && !dressed) {
    dressed = true;
    lyr.paint(sheet, { i: 0, said: 6, shout: 0 });
    said = '';
    draw(gl, pr.thing, pics[4], { uT: T, uKind: 1, uShow: 0, uSwing: [0, 0], uSpot: [0, 0] }, { uBack: pics[1].tex });
  }

  const cut = st.cut && on && fresh <= 0;
  const base = {
    uT: T, uGo: go,
    uBass: Math.min(1.2, snd.live.bass) * soft,
    uKick: snd.live.kick * soft,
    uDive: Math.min(1, dive / 1.7),
    uRing: Math.exp(-st.waves[3] * 1.8),
  };
  const waves = calm.matches ? [9, 9, 9, 9] : st.waves;
  const trip = dive < DIVE ? mix : 1;
  const words = lyr.state(t), pop = Math.exp(-words.since * 11) * soft;
  const ink = dive >= DIVE ? 1 : 0;
  if (!cut) {
    write(words, on ? dt : 0);
    if (fresh > 0) fresh -= dt;
    if (fresh > 0 || st.off >= 0) gone = 9;
    // a cut holds the last frame, so no scene and no trails
    if (dive < DIVE) {
      if (mix < 1) draw(gl, pr.home, pics[0], base, { uLogo: logo });
      if (mix > 0) film(now, sh.s, pics[1], base);
    } else if (mix < 1) {
      // the old one keeps moving under the cut
      left = film(was, sh.s + 3, pics[0], base);
      here = film(now, sh.s, pics[1], base);
    } else here = left = film(now, sh.s, pics[0], base);
    const swing = [hang(0), hang(1.3)];
    const has = st.phones > 0 && dive >= DIVE && !(mix < .5 ? left : here)?.bare;
    if (has) {
      draw(gl, pr.thing, pics[4], {
        ...base, uKind: 1, uShow: st.phones, uWhen: 0, uFuse: st.fuse, uSwing: swing,
        uSpot: [0, 0],
      }, { uBack: pics[mix < .5 || mix === 1 ? 0 : 1].tex });
    }
    draw(gl, pr.flow, pics[3], {
      uThing: has ? 1 : 0,
      ...base, uMix: dive >= DIVE && mix === 1 ? 0 : mix,
      uHow: dive < DIVE ? 0 : ['melt', 'whip', 'dive', 'tape', 'flash'].indexOf(sh.how),
      uDoor: left ? left.door : [.5, .5], uLate: left ? left.late : 0,
      uKeep: fresh > 0 || hard ? 0 : Math.pow(.78, dt * 60) * trip * (here ? here.trail ?? 1 : 1),
      // nothing moves while they ring except the water
      uPush: dt * 60 * (1 + snd.live.bass) * soft * (st.ring ? .1 : 1),
      uSmear: fresh > 0 ? 0 : Math.pow(.955, dt * 60),
      uAt: box.slice(0, 2), uSpan: box.slice(2), uFlat: flat, uPuff: puffs, uSeed: Math.max(0, line),
      uPop: st.ring ? 0 : pop, uGone: Math.min(1, gone / .25),
      uInk: ink,
      uWaves: waves, uFrom: has || !here ? phones(swing) : [...here.ring, 9, 9],
      uTitle: dive >= DIVE ? st.title : 0, uMelt: st.melt,
    }, { uA: pics[0].tex, uB: pics[1].tex, uOld: pics[2].tex, uNew: puffed[0].tex, uWas: puffed[1].tex, uObj: pics[4].tex, uLogo: logo });
    [pics[2], pics[3]] = [pics[3], pics[2]];
  }

  const tv = tube(st);
  draw(gl, pr.post, null, {
    ...base,
    uTube: tv.size, uGlare: tv.glare,
    uPicRes: [pics[2].w, pics[2].h],
    uPaint: trip,
    uAt: box.slice(0, 2), uSpan: box.slice(2), uSeed: Math.max(0, line), uPop: pop,
    uGlint: line < 0 || flat[0] ? 0 : ink,
    uTwice: st.twice * (calm.matches ? .4 : 1),
    uBreak: cut ? (calm.matches ? .1 : .1 + Math.floor(t * 12) % 7 / 8) : 0,
    uSlam: calm.matches || !on ? 0 : st.slam,
    uDark: started ? Math.min(.85, on ? 0 : .35) : 0,
  }, { uPic: pics[2].tex });

  // paused in the dark still needs something to click
  document.body.classList.toggle('off', st.off >= 0 && on);
  if (started) hud(t);
}

function hud(t) {
  fill.style.transform = `scaleX(${t / snd.loopEnd()})`;
  const s = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  if (clock.textContent === s) return;
  clock.textContent = s;
  bar.setAttribute('aria-valuenow', Math.floor(t));
  bar.setAttribute('aria-valuetext', s);
}

const all = () => loaded && cast && warm >= Object.keys(scenes).length && reel.enough();

function label() {
  if (!dead && ok && all()) btn.textContent = 'press play';
}

function song() {
  btn.textContent = 'loading';
  snd.load('audio/cookup-561.mp3').then(() => {
    loaded = true;
    bar.setAttribute('aria-valuemax', Math.floor(snd.loopEnd()));
    label();
  }, err => {
    console.error(err);
    wants = false;
    btn.textContent = 'no sound, tap to retry';
    btn.onclick = () => {
      btn.onclick = toggle;
      song();
    };
  });
}

function toggle() {
  if (dead) return;
  if (!ok || !all()) {
    wants = true;
    return;
  }
  if (snd.playing) snd.pause();
  else {
    snd.play().catch(paint);
    if (!started) {
      started = true;
      snd.onStolen(paint);
    }
  }
  paint();
}

function paint() {
  document.body.classList.toggle('playing', snd.playing);
  document.body.classList.toggle('home', !started);
}

// skipping has to wipe the trails, the old line stayed under the new one
function skip(t) {
  snd.seek(t);
  fresh = .15;
}

function jump(e) {
  const r = bar.getBoundingClientRect();
  skip((e.clientX - r.left) / r.width * snd.loopEnd());
}

btn.onclick = toggle;
let tap = 0;
cv.addEventListener('click', () => {
  clearTimeout(tap);
  // waits a bit in case its a double click, going fullscreen shouldnt stop the song
  if (started) tap = setTimeout(() => btn.onclick(), 230);
  else btn.onclick();
});
cv.addEventListener('dblclick', () => {
  clearTimeout(tap);
  full();
});
$('full').onclick = e => {
  // if it keeps the focus the space bar presses it again
  e.currentTarget.blur();
  full();
};

function full() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(console.error);
}

if (document.body.classList.contains('falling')) {
  $('menu').href = '../';
  $('menu').ariaLabel = 'back to the menu';
}

let still = 0;
function awake() {
  clearTimeout(still);
  document.body.classList.remove('idle');
  if (document.fullscreenElement) still = setTimeout(() => document.body.classList.add('idle'), 3000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown', 'fullscreenchange']) document.addEventListener(e, awake);
bar.addEventListener('pointerdown', e => bar.setPointerCapture(e.pointerId));
// only on release, restarting the song on every pixel of a drag sounds horrible
bar.addEventListener('pointerup', jump);

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === 'f') {
    if (!e.repeat) full();
  } else if (e.code === 'Space') {
    if (e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if (!e.repeat) btn.onclick();
  } else if (started && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    skip(snd.pos() + (e.key === 'ArrowLeft' ? -5 : 5));
  }
});

cv.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  logo = null;
});
cv.addEventListener('webglcontextrestored', boot);

boot();
song();
// without them the places still work, just empty
arrive().catch(console.error).then(() => cast = true);
lyr.fonts().then(() => said = '', console.error);
requestAnimationFrame(frame);
