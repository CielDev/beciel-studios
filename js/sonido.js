let ac, out, ears, heard, now;
const clips = {};

// browsers only give sound after a click
export function wake() {
  if (ac) return ac.resume();
  ac = new AudioContext();
  out = ac.createDynamicsCompressor();
  ears = ac.createAnalyser();
  ears.fftSize = 512;
  heard = new Uint8Array(ears.frequencyBinCount);
  out.connect(ac.destination);
  return ac.resume();
}

function tone(f, at, long, loud = .05, kind = 'square', to = f) {
  if (!ac) return;
  const o = ac.createOscillator(), v = ac.createGain(), soft = ac.createBiquadFilter(), s = ac.currentTime + at;
  o.type = kind;
  o.frequency.setValueAtTime(f, s);
  o.frequency.linearRampToValueAtTime(to, s + long);
  soft.type = 'lowpass';
  soft.frequency.value = 2600;
  v.gain.setValueAtTime(0, s);
  v.gain.linearRampToValueAtTime(loud, s + .006);
  v.gain.setValueAtTime(loud, s + long * .6);
  v.gain.linearRampToValueAtTime(0, s + long);
  o.connect(soft).connect(v).connect(out);
  o.start(s);
  o.stop(s + long + .02);
}

const LOW = [697, 770, 852, 941], HIGH = [1209, 1336, 1477];
export function key(q) {
  const k = '123456789*0#'.indexOf(q);
  if (k < 0) return tone(1180, 0, .045, .035);
  tone(LOW[k / 3 | 0], 0, .08, .03, 'sine');
  tone(HIGH[k % 3], 0, .08, .03, 'sine');
}

export function hello() {
  [[659, 0], [880, .13], [831, .26], [1109, .39], [988, .65], [1319, .78], [1760, 1.04]].forEach(([f, s], k) => {
    tone(f, s, k === 6 ? .42 : .12, .045);
    tone(f / 2, s, .1, .02, 'triangle');
  });
}

export const vibrate = () => [0, .11].forEach(s => tone(148, s, .085, .16, 'sawtooth', 132));
export const nope = () => [0, .13].forEach(s => tone(196, s, .10, .06, 'square', 174));
export const open = () => {
  tone(70, 0, 1.6, .22, 'sine', 240);
  [523, 784, 1047, 1568].forEach((f, k) => tone(f, .25 + k * .09, .7, .025, 'triangle'));
};

export function bring(url) {
  if (!ac || !url) return;
  // if it fails the next hover asks again
  return clips[url] = clips[url] || fetch(url).then(r => {
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return r.arrayBuffer();
  }).then(b => ac.decodeAudioData(b)).catch(() => {
    delete clips[url];
  });
}

// first through the little speaker, then like you put headphones on
export async function play(url) {
  if (!ac) return;
  stop();
  const me = now = {}, buf = await bring(url);
  if (!buf || now !== me) return;
  const src = ac.createBufferSource(), low = ac.createBiquadFilter(), high = ac.createBiquadFilter(), v = ac.createGain(), s = ac.currentTime + .22;
  src.buffer = buf;
  src.loop = true;
  src.loopStart = .06;
  src.loopEnd = Math.min(buf.duration, .06 + 6.857);
  high.type = 'highpass';
  high.frequency.setValueAtTime(950, s);
  high.frequency.setValueAtTime(950, s + 1.2);
  high.frequency.exponentialRampToValueAtTime(20, s + 2.6);
  low.type = 'lowpass';
  low.frequency.setValueAtTime(2700, s);
  low.frequency.setValueAtTime(2700, s + 1.2);
  low.frequency.exponentialRampToValueAtTime(19000, s + 2.6);
  v.gain.setValueAtTime(0, s);
  v.gain.linearRampToValueAtTime(.62, s + .25);
  src.connect(high).connect(low).connect(v).connect(out);
  low.connect(ears);
  src.start(s, .06);
  Object.assign(me, { src, v });
}

export function stop(slow = .45) {
  const old = now;
  now = null;
  if (!old || !old.src) return;
  const s = ac.currentTime;
  old.v.gain.cancelScheduledValues(s);
  old.v.gain.setTargetAtTime(0, s, slow / 3);
  old.src.stop(s + slow * 1.6);
}

export function beat() {
  if (!ac || !now || !now.src) return 0;
  ears.getByteFrequencyData(heard);
  let sum = 0;
  for (let k = 1; k < 6; k++) sum += heard[k];
  return Math.max(0, sum / 5 / 255 - .35) / .65;
}

export const hush = away => ac && (away ? ac.suspend() : ac.resume());
