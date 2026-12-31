// the video, shot by shot: second, picture (pictures.js), how the camera moves, how it cuts in
// moves: fall in back turn whip side zoom. cuts: cut whip dive melt tape flash
export const shots = [
  [0, 'edificios', 'fall', 'melt'],
  [12.9, 'edificios', 'in', 'cut'],
  [16.5, 'coche', 'back', 'whip'],
  [19.7, 'tunel', 'in', 'dive'],
  [23.1, 'teclado', 'turn', 'tape'],
  [26.9, 'edificios', 'side', 'cut'],
  [30.3, 'espejos', 'zoom', 'melt'],
  [33.6, 'coche', 'in', 'cut'],
  [36.8, 'amiga', 'back', 'flash'],
  [40, 'armario', 'in', 'whip'],
  // one take, from over the cup to the bottom of it
  [42.1, 'vaso', 'in', 'cut'],
  [46.9, 'gigante', 'side', 'tape'],
  [50.4, 'bolsillo', 'fall', 'dive'],
  [53.4, 'gato', 'in', 'melt'],
  [57.2, 'barcelona', 'side', 'whip'],
  [60.9, 'doble', 'zoom', 'cut'],
  [63.7, 'pastel', 'back', 'melt'],
  [67.2, 'reloj', 'whip', 'cut'],
  [70.5, 'bolsos', 'turn', 'whip'],
  [73.6, 'probador', 'in', 'tape'],
  [77.1, 'estudio', 'whip', 'cut'],
  [80.5, 'parking', 'back', 'melt'],
  [84, 'callejon', 'in', 'cut'],
  // 86.8 to 88.5 the tv is off
  [88.5, 'teles', 'in', 'cut'],
  [89, 'cama', 'back', 'dive'],
  [90.1, 'hotel', 'turn', 'dive'],

  // last hook, these are on the drums
  [93.5, 'cromo', 'in', 'cut'],
  [94.8, 'teles', 'zoom', 'tape'],
  [95.32, 'amiga', 'in', 'cut'],
  [96, 'autopista', 'side', 'whip'],
  [97.31, 'edificios', 'fall', 'cut'],
  [97.73, 'gigante', 'whip', 'cut'],
  [98.14, 'coche', 'back', 'cut'],
  [98.78, 'tunel', 'turn', 'dive'],
  [99.4, 'reloj', 'in', 'cut'],
  [99.81, 'probador', 'back', 'cut'],
  [100.2, 'cromo', 'turn', 'cut'],
  [101.47, 'barcelona', 'whip', 'cut'],
  [102.11, 'armario', 'in', 'cut'],
  [102.74, 'autopista', 'zoom', 'whip'],
  [103.36, 'gigante', 'back', 'cut'],
  [103.78, 'bolsos', 'side', 'cut'],
  [104.39, 'teclado', 'turn', 'whip'],
  [105.44, 'teles', 'whip', 'cut'],
  [106.07, 'estudio', 'in', 'cut'],
  [106.7, 'callejon', 'zoom', 'cut'],
  [107.31, 'cromo', 'side', 'cut'],
  [110.03, 'tunel', 'in', 'cut'],
  [110.45, 'parking', 'zoom', 'whip'],
  [111.1, 'reloj', 'turn', 'tape'],
  [111.92, 'gigante', 'side', 'cut'],
  [112.52, 'amiga', 'back', 'flash'],
  [113.55, 'cromo', 'in', 'cut'],

  [113.97, 'hundido', 'fall', 'melt'],
  [117.3, 'hundido', 'back', 'tape'],
];

const long = { cut: 0, whip: .3, dive: .45, melt: .5, tape: .3, flash: .4 };

const ease = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};

// starts a bit before the second written up there, so the middle of the cut is what lands on it
const start = i => shots[i][0] - (i ? long[shots[i][3]] * .4 : 0);

export function shotAt(t) {
  let i = shots.length - 1;
  while (start(i) > t) i--;
  const how = shots[i][3], s = t - start(i);
  return { i, s, how, mix: how === 'cut' ? 1 : Math.min(1, s / long[how]) };
}

// far is how much road since the cut (it stops when the song tells it to), s is just seconds.
// z goes into the picture, x and y slide it, size under 1 is a longer lens
export const moves = {
  // the only one that never ends, the others run out of picture
  fall: far => ({ z: .02 + far * .032, x: Math.sin(far * .17) * .035, y: Math.sin(far * .12) * .02, roll: Math.sin(far * .11) * .06, loop: 1 }),
  in: far => ({ z: .03 + far * .034, x: far * .003, y: 0, roll: -.02 + far * .003 }),
  back: far => ({ z: .46 - far * .032, x: -.02 + far * .003, y: 0, roll: .03 - far * .003 }),
  turn: far => ({ z: .10 + far * .012, x: 0, y: 0, roll: -.24 + far * .036, size: .84 }),
  side: far => ({ z: .14, x: -.11 + far * .018, y: .02 - far * .002, roll: .02 }),
  whip: (far, s) => ({ z: .08 + far * .018, x: 0, y: 0, roll: .10 * Math.exp(-s * 6), panX: .55 * Math.exp(-s * 7), size: .92 }),
  // walks in while the lens opens, the hitchcock one
  zoom: far => ({ z: Math.min(.5, .02 + far * .040), x: 0, y: 0, roll: 0, size: .74 + .26 * ease(far / 13) }),
};
