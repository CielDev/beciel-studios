// text, [x, y, size of the big words], when each word is said, shout time and shout
// * is a big word, / is a new row, > pushes the row to the right edge
const lines = [
  ['Both *phones / > ringin both / > phones *ringin', [.7, .5, .22], [12.9, 13.8, 14.2, 14.7, 15.1, 15.5], 15.9, 'What!'],
  ['Tengo dos / *móviles / y es la misma / > *bitch', [.86, .18, .25], [16.5, 17.2, 17.6, 18.3, 18.6, 18.8, 18.9, 19.3], 19.6, 'Fuck!'],
  ['*Both / phones ringin / > *both / > phones ringin', [.7, .60, .3], [19.7, 20.6, 21, 21.4, 21.8, 22.3]],
  ['Cómo coño sabe / el número del / *SIM', [.74, .68, .42], [23.1, 23.9, 24.4, 24.85, 25.3, 25.9, 26.2], 26.6, 'Bitch!'],
  ['*Ring *ring / > hol up', [.72, .36, .27], [26.9, 27.3, 27.6, 27.9]],
  ['Ring ring / *hol *up', [.72, .62, .3], [28.7, 29, 29.3, 29.6]],
  ['Mami toy con / *otra', [.78, .60, .34], [30.3, 30.7, 30.9, 31.2]],
  ['Y se te oye / > de *fondo', [.80, .56, .28], [31.5, 31.8, 32, 32.3, 32.6, 32.9], 33.3, 'What!'],
  ['*Ring / > *ring / hol up', [.87, .46, .32], [33.6, 34, 34.3, 34.6]],
  ['Ring ring / *hol *up', [.86, .60, .3], [35.2, 35.8, 36.08, 36.37]],
  ['Esa *puta / > es tu amiga', [.42, .82, .34], [36.8, 37.3, 37.6, 37.7, 37.8]],
  ['Y me lo dices / *ahora', [.62, .82, .33], [38.3, 38.5, 38.7, 39, 39.4], 39.8, 'Fuck!'],
  ['*Rick on *Rick / > pink on pink', [.5, .42, .28], [40, 40.7, 40.9, 41.4, 41.5, 41.7], 42, 'Uh!'],
  ['Tengo el vaso *rosa / como el *Bentley / > de la bitch', [.22, .21, .23], [42.1, 44.1, 44.3, 44.7, 45, 45.3, 45.6, 45.8, 46.1, 46.4]],
  ['*Big *ass / jeans / > lil ass tee', [.42, .45, .38], [46.9, 47.4, 47.6, 48, 48.2, 48.5]],
  ['Tengo un par de / *miles / > en un bolsillo del jean', [.6, .5, .4], [50.4, 50.8, 51, 51.2, 51.5, 51.7, 52.1, 52.3, 52.8, 53.1], 53.3, 'Fuck!'],
  ['Tengo el *eme / > en una bolsa', [.16, .82, .28], [53.4, 54.2, 54.4, 54.6, 54.8, 55.1]],
  ['Con la cara de / *Hello / > *Kitty', [.82, .50, .3], [55.5, 55.8, 56, 56.2, 56.5, 56.8]],
  ['Tengo una de / *Barcelona', [.5, .5, .34], [57.2, 57.6, 57.8, 58.1]],
  ['Que me llama / desde *Philly', [.46, .58, .34], [58.8, 59.1, 59.4, 59.7, 60.1], 60.5, 'What!'],
  ['Shawty seein / *double', [.34, .80, .40], [60.9, 61.4, 62]],
  ['She see / *two / > of me', [.85, .30, .30], [62.3, 62.5, 62.7, 63, 63.2], 63.6, 'Ye!'],
  ['Le he dicho pide / > un *deseo', [.15, .40, .27], [63.7, 63.98, 64.25, 64.53, 64.8, 65]],
  ['Y ha pedido / un *trío', [.85, .42, .32], [65.6, 65.7, 65.9, 66.2, 66.5], 66.9, 'Bitch!'],
  ['*Two *tone / AP / > two tone *AP', [.3, .48, .22], [67.2, 67.7, 68.1, 68.9, 69.4, 69.8], 70.2, 'Ye!'],
  ['Me ha pedido / un *bolso', [.6, .42, .34], [70.5, 70.8, 70.9, 71.3, 71.6]],
  ['Le he comprao la / *company', [.46, .58, .34], [71.9, 72.1, 72.3, 72.5, 72.8]],
  ['Tengo un par de / *oxys', [.27, .46, .34], [73.6, 74.2, 74.4, 74.7, 74.9]],
  ['En el *Acne / > Studios', [.24, .44, .34], [75.7, 75.9, 76.2, 76.5]],
  ['Tengo un par de / *modelos', [.42, .82, .34], [77.1, 77.4, 77.6, 77.8, 78.1]],
  ['*Peleándose / > en el estudio', [.56, .82, .3], [78.6, 79.3, 79.6, 79.9], 80.3, 'Fuck!'],
  ['*Wait *wait / > hol up', [.45, .5, .34], [80.5, 81.1, 81.6, 81.7]],
  ['Who gave you / my *number', [.54, .56, .32], [82, 82.5, 82.7, 83, 83.2]],
  ['She said I got / *both / > of em', [.57, .5, .46], [84, 84.2, 84.4, 84.6, 84.8, 85.1, 85.3]],
  ['From yo / *baby *mama', [.5, .5, .3], [85.5, 85.8, 86.1, 86.4], 86.7, 'What!'],
  ['Tengo el móvil en / *silencio', [.62, .5, .26], [86.8, 87.2, 87.4, 87.8, 88]],
  ['Tengo el otro / en el *hotel', [.42, .55, .38], [88.5, 88.9, 89.1, 89.3, 89.5, 89.7]],
  ['Me ha llamao / al *fijo', [.28, .5, .4], [90.1, 90.4, 90.6, 90.9, 91.1]],
  ['De la *puta / habitación / > también', [.28, .5, .34], [91.4, 91.7, 92, 92.3, 92.9], 93.3, 'Fuck!'],
  ['*Both / phones / > *ringin / > both phones ringin', [.72, .78, .3], [93.5, 94.3, 94.8, 95.2, 95.6, 96], 96.4, 'Ye!'],
  ['Tengo *dos / *móviles / > y es la misma *bitch', [.74, .80, .27], [96.5, 97.7, 98.1, 98.8, 99.1, 99.2, 99.4, 99.8]],
  ['*Both *phones / ringin / > both phones *ringin', [.72, .48, .27], [100.2, 101, 101.4, 101.9, 102.3, 102.7], 103.1, 'What!'],
  ['Cómo *coño / sabe el número / > del *SIM', [.72, .52, .32], [104, 104.3, 104.8, 105.3, 105.8, 106.3, 106.6], 107, 'Bitch!'],
  ['*Ring *ring / > hol up', [.72, .34, .38], [107.3, 107.7, 107.95, 108.2]],
  ['Ring ring / *hol *up', [.72, .64, .42], [108.6, 109.2, 109.5, 109.8], 110.2, 'Uh!'],
  ['Both phones / *ringin', [.72, .80, .4], [110.3, 111, 111.4]],
  ["And it's still / the same / > *bih", [.74, .80, .42], [111.9, 112.2, 112.4, 112.6, 112.8, 113.1], 113.4, 'Fuck!'],
];
const END = 113.5;

const PUFF = 'Bagel Fat One', FLAT = 'Shrikhand', SMALL = 'Zen Dots';
const flats = [12, 18, 34]; // pink on pink, barcelona and baby mama go flat with the loose outline
const spots = [[.06, .3], [.5, .9], [.86, .72], [.07, .8], [.78, .86], [.6, .1]];

// canvas text falls back to arial without saying anything if the font isnt in yet
export const fonts = () => Promise.all([PUFF, FLAT, SMALL].map(f => document.fonts.load(`40px "${f}"`, 'Có')));

export function state(t) {
  let i = t < END ? lines.length - 1 : -1;
  while (i >= 0 && lines[i][2][0] > t) i--;
  // shouts land on the end of a line, so they can still be there on the next one
  const shout = lines.findIndex(l => l[3] <= t && t < l[3] + .75);
  if (i < 0) return { i, shout, said: 0, since: 9, x: .5 };
  const times = lines[i][2], said = times.filter(w => w <= t).length;
  return { i, shout, said, since: t - times[said - 1], x: lines[i][1][0] };
}

// a squarish window has a lot of height and no width, sizes follow the smaller one
const unit = (W, H) => Math.min(H, W * .5625);

const clean = w => w[0] === '*' ? w.slice(1) : w.toLowerCase();

// big words go letter by letter, each one with its own size, height and lean
function dance(c, word, big, i, draw) {
  const flat = flats.includes(i);
  let x = 0;
  [...word].forEach((ch, k) => {
    const r = Math.sin(i * 7.3 + k * 2.9 + word.length), size = big * (flat ? 1 : 1 + r * .09);
    c.font = `${size}px "${flat ? FLAT : PUFF}"`;
    if (draw) draw(ch, x, flat ? 0 : Math.sin(k * 1.9 + i) * big * .055, flat ? 0 : r * .055);
    x += c.measureText(ch).width * (flat ? 1 : 1.055);
  });
  return x;
}

function layout(c, i, W, H) {
  const [text, [x, y, size]] = lines[i];
  const rows = text.split(' / ').map(r => {
    const right = r.startsWith('> ');
    return { right, words: (right ? r.slice(2) : r).split(' ') };
  });
  const u = unit(W, H), tiny = Math.max(u * .035, 17);
  let big = u * size * .5, w = 0;

  const measure = () => {
    for (const r of rows) {
      r.w = 0;
      r.big = r.words.some(s => s[0] === '*');
      r.at = r.words.map((s, k) => {
        const star = s[0] === '*';
        if (k) r.w += star ? big * .2 : tiny * .45;
        const from = r.w;
        c.font = `${tiny}px "${SMALL}"`;
        r.w += star ? dance(c, clean(s), big, i) : c.measureText(clean(s)).width;
        return from;
      });
      r.h = r.big ? big * .86 : tiny * 1.4;
    }
    w = Math.max(...rows.map(r => r.w));
  };
  measure();
  if (w > W * .55) {
    big *= W * .55 / w;
    measure();
  }

  const h = rows.reduce((sum, r) => sum + r.h, 0);
  const left = Math.min(Math.max(W * x - w / 2, W * .07), W * .94 - w);
  let base = Math.max(H * y - h / 2, H * .07);
  const out = [];
  for (const r of rows) {
    base += r.h;
    const x0 = left + (r.right ? w - r.w : 0);
    r.words.forEach((s, k) => out.push({
      s: clean(s),
      big: s[0] === '*' ? big : 0,
      x: x0 + r.at[k],
      y: base - (r.big ? big * .1 : tiny * .1),
    }));
  }
  return { out, tiny, big };
}

// red is what gets inflated, green stays flat
export function paint(cv, st) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  let box = [.5, .5, 0, 0], big = H * .3;

  if (st.i >= 0) {
    const all = layout(c, st.i, W, H);
    big = all.big;
    all.out.slice(0, st.said).forEach((w, k) => {
      let half;
      if (w.big) {
        c.fillStyle = '#f00';
        half = dance(c, w.s, w.big, st.i, (ch, dx, dy, lean) => {
          c.save();
          c.translate(w.x + dx, w.y + dy);
          c.rotate(lean);
          c.fillText(ch, 0, 0);
          c.restore();
        }) / 2;
      } else {
        c.font = `${all.tiny}px "${SMALL}"`;
        c.fillStyle = '#0f0';
        c.fillText(w.s, w.x, w.y);
        half = c.measureText(w.s).width / 2;
      }
      if (k < st.said - 1) return;
      const tall = w.big ? w.big * .8 : all.tiny;
      box = [(w.x + half) / W, 1 - (w.y - tall / 2) / H, half / W, tall / 2 / H];
    });
  }
  if (st.shout >= 0) {
    const [x, y] = spots[st.shout % spots.length];
    c.font = `${Math.max(unit(W, H) * .028, 14)}px "${SMALL}"`;
    c.fillStyle = '#0f0';
    c.fillText(lines[st.shout][4].toLowerCase(), W * x, H * y);
  }
  return { box, fat: big / H * .042, flat: flats.includes(st.i) ? 1 : 0 };
}
