import { songs } from './songs.js';

// the lcd, dot by dot
export const W = 160, H = 194, CELL = 44, GAP = 6, LEFT = 8, TOP = 21;

// 7 rows per letter, 5 dots each, in base 32
const ABC = {
  a: '00e1fhf', b: 'gguhhhu', c: '00eggge', d: '11fhhhf', e: '00ehvge', f: '68s8888', g: '00fhf1e', h: 'gguhhhh', i: '40c444e', j: '20622ic', k: 'ggikoki', l: 'c44444e', m: '00qllll', n: '00uhhhh',
  o: '00ehhhe', p: '00uhugg', q: '00fhf11', r: '00mpggg', s: '00fge1u', t: '88s8896', u: '00hhhhf', v: '00hhha4', w: '00hllla', x: '00ha4ah', y: '00hhf1e', z: '00v248v',
  á: '24e1fhf', é: '24ehvge', í: '24c444e', ó: '24ehhhe', ú: '24hhhhf', ñ: 'e0uhhhh', ':': '0040040', '.': '0000004', '-': '000e000',
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
};

const cv = document.createElement('canvas'), g = cv.getContext('2d');
cv.width = W;
cv.height = H;
export { cv };

const wide = (s, big) => s.length * 6 * big - big;
function write(s, x, y, big = 1, col = '#d8d2d4') {
  g.fillStyle = col;
  if (x === 'mid') x = Math.round((W - wide(s, big)) / 2);
  for (const q of s) {
    [...ABC[q] || ''].forEach((row, r) => {
      const bits = parseInt(row, 32);
      for (let c = 0; c < 5; c++) if (bits >> (4 - c) & 1) g.fillRect(x + c * big, y + r * big, big, big);
    });
    x += 6 * big;
  }
}

export const cell = k => [LEFT + k % 3 * (CELL + GAP), TOP + (k / 3 | 0) * (CELL + GAP)];

function bar(on) {
  g.fillStyle = '#191418';
  g.fillRect(0, 0, W, 15);
  g.fillStyle = '#54424c';
  g.fillRect(0, 15, W, 1);
  g.fillStyle = '#cfc8cb';
  for (let k = 0; k < 5; k++) if (k < on.bars) g.fillRect(9 + k * 4, 11 - k * 2, 3, 1 + k * 2);
  g.fillRect(5, 3, 1, 9);
  g.fillRect(3, 3, 5, 1);
  g.fillRect(4, 5, 3, 1);
  const d = new Date();
  write(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), 'mid', 4);
  g.strokeStyle = '#cfc8cb';
  g.strokeRect(136.5, 3.5, 16, 8);
  g.fillRect(153, 6, 2, 4);
  for (let k = 0; k < 3; k++) g.fillRect(138 + k * 5, 5, 4, 5);
}

function box(k, sel, t, bad) {
  const [x, y] = cell(k);
  g.fillStyle = sel ? '#33222b' : '#171418';
  g.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
  if (!songs[k]) {
    // nothing on that channel yet
    const seed = Math.floor(t * 11) + k * 7;
    for (let n = 0; n < 150; n++) {
      const r = Math.sin(n * 91.7 + seed * 37.3) * 43758.5, a = r - Math.floor(r), b = a * 97 % 1;
      g.fillStyle = n % 3 ? '#2b272b' : '#423b41';
      g.fillRect(x + 2 + Math.floor(a * (CELL - 6)), y + 2 + Math.floor(b * (CELL - 4)), 2, 1);
    }
  }
  g.fillStyle = sel ? bad ? '#8f7d84' : '#c98a9d' : '#4b4148';
  g.fillRect(x + 2, y, CELL - 4, 1);
  g.fillRect(x + 2, y + CELL - 1, CELL - 4, 1);
  g.fillRect(x, y + 2, 1, CELL - 4);
  g.fillRect(x + CELL - 1, y + 2, 1, CELL - 4);
  for (const [a, b] of [[1, 1], [CELL - 2, 1], [1, CELL - 2], [CELL - 2, CELL - 2]]) g.fillRect(x + a, y + b, 1, 1);
}

// mode: off, on (the boot), menu. returns nothing, the picture is in cv
export function draw({ mode, t, since, sel, bad, logo }) {
  g.fillStyle = mode === 'off' ? '#070608' : '#0f0c10';
  g.fillRect(0, 0, W, H);
  if (mode === 'off') {
    if (t % 1.5 < 1.05) write('pulsa una tecla', 'mid', 93, 1, '#d3bcc5');
    return;
  }
  if (mode === 'on') {
    const show = Math.min(1, since / .5);
    g.globalAlpha = show;
    g.drawImage(logo, 160, 150, 1220, 640, 10, 50, 140, 73);
    g.globalAlpha = 1;
    // comes in by lines, it was a slow phone
    g.fillStyle = '#0f0c10';
    for (let y = 48; y < 126; y++) if ((y * 7 % 19) / 19 > since / .8) g.fillRect(0, y, W, 1);
    if (since > .6) write('studios', 'mid', 128, 2);
    g.fillStyle = '#54424c';
    g.fillRect(50, 160, 60, 3);
    g.fillStyle = '#c98a9d';
    g.fillRect(50, 160, Math.min(60, Math.floor(since / 1.7 * 12) * 5), 3);
    return;
  }
  bar({ bars: 3 + (Math.sin(t * .7) > -.3) + (Math.sin(t * .43) > .2) });
  for (let k = 0; k < 9; k++) box(k, k === sel, t, bad);
  g.fillStyle = '#191418';
  g.fillRect(0, 173, W, 21);
  g.fillStyle = '#54424c';
  g.fillRect(0, 172, W, 1);
  const s = songs[sel];
  if (s) {
    write(s.name, 8, 180, 1, '#f0dfe4');
    write(s.long, W - 8 - wide(s.long, 1), 180, 1, '#a08a93');
  } else write(bad ? 'próximamente' : 'bloqueado', 8, 180, 1, bad ? '#f0dfe4' : '#8d7a83');
}

// numbers for the rubber keys, 4 by 3 on one sheet
export function digits() {
  const c = document.createElement('canvas'), q = c.getContext('2d');
  c.width = 1024;
  c.height = 384;
  q.fillStyle = '#fff';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  const small = ['', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz', '', '+', ''];
  [...'123456789*0#'].forEach((d, k) => {
    const x = k % 4 * 256 + 128, y = (k / 4 | 0) * 128 + 64;
    q.font = '700 84px Arial, sans-serif';
    q.fillText(d, small[k] ? x - 44 : x, d === '*' ? y + 18 : y + 4);
    q.font = '700 34px Arial, sans-serif';
    q.fillText(small[k], x + 38, y + 14);
  });
  return c;
}
