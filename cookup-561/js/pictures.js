import { shots } from './shots.js';
import { picture } from './gl.js';
import { scenes } from './scenes.js';

// img/mundos/<name>.jpg and <name>-depth.png, white is close. x and y go from 0 to 1 from the top left
// eye: where the camera flies to. door: window or screen the next shot comes out of. ring: a phone in the picture
// water: how much of the top is water. blink: lit windows. wax: how much the walls run
// deep: how much of the depth to use, faces go rubbery with all of it. bare: the two phones dont hang here
// only the cat is left, the rest are meshes now
const list = {
  gato: { eye: [.50, .66], deep: .4, bare: 1 },
};

const FIRST = [...new Set(shots.slice(0, 3).map(s => s[1]).filter(n => n in list))];
const MAX = 2048;

let got = {}, busy = 0, ready = [], era = 0;

async function bitmap(src) {
  const res = await fetch(src);
  if (!res.ok) throw new Error(src + ' ' + res.status);
  const opt = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
  const b = await createImageBitmap(await res.blob(), opt);
  if (b.width <= MAX) return b;
  const small = await createImageBitmap(b, { ...opt, resizeWidth: MAX, resizeHeight: Math.round(b.height * MAX / b.width), resizeQuality: 'high' });
  b.close();
  return small;
}

export function forget() {
  got = {};
  ready = [];
  busy = 0;
  era++;
}

// what the song needs next, starting from the shot thats on now
function next(i, rest) {
  const missing = FIRST.find(n => !(n in got));
  if (missing || !rest) return missing;
  for (let k = 0; k < shots.length; k++) {
    const n = shots[(i + k) % shots.length][1];
    if (n in list && !scenes[n] && !(n in got)) return n;
  }
}

// once per frame. the rest wait for the song, on a slow line they were fighting for it.
// two downloads at a time and one upload, all together it skipped frames on the cuts
export function feed(gl, i, rest) {
  const up = ready.shift();
  if (up) {
    const v = got[up.name];
    v[up.key] = picture(gl, up.img, up.key === 'depth');
    if (up.key === 'img') v.size = up.img.width / up.img.height;
    up.img.close();
    v.ok = !!(v.img && v.depth);
  }
  while (busy < 2) {
    const name = next(i, rest), mine = era;
    if (!name) return;
    got[name] = { ...list[name] };
    busy++;
    const at = 'img/mundos/' + name;
    Promise.all([bitmap(at + '.jpg'), bitmap(at + '-depth.png')]).then(([img, depth]) => {
      if (mine === era) ready.push({ name, key: 'img', img }, { name, key: 'depth', img: depth });
    }, err => {
      console.error(err);
      if (mine === era) got[name].bad = true;
    }).finally(() => mine === era && busy--);
  }
}

export const enough = () => FIRST.every(n => got[n] && (got[n].ok || got[n].bad));

// if its not here yet, whatever was on before is better than black
export function pick(i) {
  for (let k = 0; k < shots.length; k++) {
    const v = got[shots[(i - k + shots.length) % shots.length][1]];
    if (v && v.ok) return v;
  }
}
