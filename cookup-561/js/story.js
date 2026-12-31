// the tempo drifts (a 2 bar loop goes from 3.38s to 3.33s) so nothing here uses a bpm grid,
// these are all measured on the mp3. if the master is trimmed different, redo them
export const LOOP_END = 120.74;

const HOOK2 = 93.5, OUT = 113.99;

export const INTRO = 12; // BECIEL alone until here, first line is at 12.9
const cuts = [[95.05, 95.32], [111.62, 111.92], [113.32, 113.55]];
const holes = [[94, 97.34], [111, OUT]]; // no bass in here
// when the two phones hang there. in the car its the one he is holding that rings
const phones = [[12.9, 16.5], [26.9, 30.3], [HOOK2, 113.5]];
const rings = [[26.9, 30], [33.6, 36.7], [107.3, 110.2]];
const OFF = 86.8, ON = 88.5;
// every "ring" he says
const tones = [26.9, 27.3, 28.7, 29, 33.6, 34, 35.2, 35.8, 107.3, 107.7, 108.6, 109.2];

const within = (list, t) => list.some(([a, b]) => t >= a && t < b);
const ease = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
const bump = (t, a, b, soft) => ease((t - a) / soft) * ease((b - t) / soft);

function pace(t) {
  if (t < 12.9) return 2.4;
  if (t < 40) return 3.3;
  if (t < HOOK2) return 3;
  return t < OUT ? 4.6 : 3.2;
}

export function at(t) {
  const hole = within(holes, t);
  let slam = 0;
  for (const h of holes) if (t >= h[1]) slam = Math.max(slam, Math.exp((h[1] - t) * 4));
  for (const c of cuts) if (t >= c[1]) slam = Math.max(slam, .45 * Math.exp((c[1] - t) * 9));

  const waves = tones.map(x => t - x).filter(x => x >= 0 && x < 2.6).slice(-4);
  while (waves.length < 4) waves.unshift(9);

  const ring = within(rings, t);
  const it = phones.find(([a, b]) => t >= a && t < b);

  return {
    title: t < INTRO ? ease((t - 2.5) / 1.1) : 0,
    melt: ease((t - 10.5) / (INTRO - 10.5)),
    phones: it ? ease((t - it[0] + .1) / .4) : 0,
    fuse: t > HOOK2 ? ease((t - 100) / 11) : 0,
    slam,
    cut: within(cuts, t),
    ring, waves,
    twice: bump(t, 60.9, 63.7, .3),
    // seconds since the tv went off, and since it came back
    off: t >= OFF && t < ON ? t - OFF : -1,
    back: t >= ON ? t - ON : 9,
    speed: (ring ? 0 : pace(t)) * (hole ? .35 : 1),
  };
}
