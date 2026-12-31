import { LOOP_END } from './story.js';

let ctx, src, vol, ears, bins;
let buf = null;
let t0 = 0, held = 0;
let hi = .02, lo = 0, avg = 0, lastKick = 0;

export const live = { bass: 0, kick: 0 };
export let playing = false;

export async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('audio ' + res.status);
  // decoding offline so its ready before the first click, a real context isnt allowed yet
  const off = new OfflineAudioContext(2, 1, 48000);
  buf = await off.decodeAudioData(await res.arrayBuffer());
}

export const loopEnd = () => buf ? Math.min(LOOP_END, buf.duration) : LOOP_END;

function setup() {
  // without this the iphone mute switch kills web audio
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  ears = ctx.createAnalyser();
  ears.fftSize = 2048;
  ears.smoothingTimeConstant = 0;
  bins = new Float32Array(ears.frequencyBinCount);
  ears.connect(ctx.destination);
}

function startAt(t) {
  const now = ctx.currentTime;
  if (src) {
    vol.gain.setTargetAtTime(0, now, .008);
    src.stop(now + .06);
  }
  src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.loopStart = 0;
  src.loopEnd = loopEnd();
  vol = ctx.createGain();
  src.connect(vol).connect(ears);
  src.start(now, t);
  t0 = now - t;
}

export function pos() {
  if (!src) return held;
  // bluetooth can be 200ms late, the picture has to wait for it
  const late = ctx.outputLatency || 0;
  return Math.max(0, ctx.currentTime - late - t0) % loopEnd();
}

export function play() {
  if (!ctx) setup();
  if (!src) startAt(held);
  playing = true;
  return ctx.resume();
}

export function pause() {
  playing = false;
  return ctx.suspend();
}

export function seek(t) {
  t = Math.min(Math.max(0, t), loopEnd() - .05);
  if (ctx) startAt(t);
  else held = t;
}

// phone calls and siri suspend the context on their own
export function onStolen(fn) {
  ctx.addEventListener('statechange', () => {
    if (playing && ctx.state !== 'running') {
      playing = false;
      fn();
    }
  });
}

function band(a, b) {
  const hz = ctx.sampleRate / ears.fftSize;
  let sum = 0, n = 0;
  for (let i = Math.round(a / hz); i <= b / hz; i++, n++) sum += 10 ** (bins[i] / 20);
  return sum / n;
}

export function listen(dt) {
  live.kick *= Math.exp(-dt * 7);
  if (!playing) {
    live.bass *= Math.exp(-dt * 4);
    return;
  }
  ears.getFloatFrequencyData(bins);
  const low = band(35, 120);

  // range follows the song, a louder master just moves hi up
  hi = Math.max(low, hi + (low - hi) * dt * .15, 1e-4);
  lo = Math.min(low, lo + (low - lo) * dt * .3);
  const b = (low - lo) / Math.max(hi - lo, 1e-5);
  live.bass += (b - live.bass) * (1 - Math.exp(-dt * (b > live.bass ? 40 : 9)));

  const now = ctx.currentTime;
  if (b > .45 && low > avg * 1.5 && now - lastKick > .2) {
    live.kick = 1;
    lastKick = now;
  }
  avg += (low - avg) * (1 - Math.exp(-dt * 9));
}
