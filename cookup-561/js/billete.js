// a fifty drawn from memory. front on top, back under it
const W = 1024, H = 563, INK = '#7a2f10', DARK = '#4a1c0c', PALE = '#f3dcc0';

// more or less europe, up is up
const LAND = [
  [[4, 78], [6, 68], [16, 67], [22, 70], [28, 60], [24, 53], [31, 51], [38, 43], [46, 38], [47, 30], [51, 31], [52, 38], [62, 37], [70, 30], [72, 20], [86, 14], [98, 18], [98, 62], [88, 66], [80, 70], [76, 78], [72, 90], [67, 82], [62, 72], [55, 66], [58, 74], [65, 82], [60, 90], [55, 80], [47, 69], [38, 70], [31, 76], [26, 88], [14, 93], [6, 90]],
  [[44, 24], [46, 12], [58, 2], [70, 0], [76, 8], [70, 20], [66, 12], [60, 14], [58, 28], [51, 29]],
  [[22, 46], [27, 40], [23, 32], [29, 26], [31, 36], [36, 45], [28, 49]],
  [[13, 43], [15, 36], [21, 37], [20, 44]],
];

export async function billete() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = W;
  cv.height = H * 2;
  await document.fonts.load('900 40px Archivo', '50');

  const text = (s, x, y, size, col, side = 'left') => {
    g.font = `900 ${size}px Archivo, sans-serif`;
    g.textAlign = side;
    g.fillStyle = col;
    g.fillText(s, x, y);
  };
  const paper = flip => {
    const c = g.createLinearGradient(flip ? W : 0, 0, flip ? 0 : W, 0);
    [[0, '#d9773a'], [.30, '#e89a5c'], [.55, PALE], [.78, '#eba66a'], [1, '#d06a30']].forEach(q => c.addColorStop(...q));
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
    // the thin wavy lines nobody can copy
    g.lineWidth = 1.6;
    for (let k = 0; k < 46; k++) {
      g.strokeStyle = k % 3 ? 'rgba(150,62,22,.30)' : 'rgba(190,70,80,.32)';
      g.beginPath();
      for (let x = 0; x <= W; x += 8) g.lineTo(x, k * 13 - 10 + Math.sin(x * .011 + k * .33) * 26 * Math.sin(k * .21 + x * .002));
      g.stroke();
    }
    g.strokeStyle = 'rgba(122,47,16,.55)';
    g.lineWidth = 5;
    g.strokeRect(14, 14, W - 28, H - 28);
  };
  const stars = (x, y, r, size, col) => {
    g.fillStyle = col;
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, cx = x + Math.sin(a) * r, cy = y - Math.cos(a) * r;
      g.beginPath();
      for (let q = 0; q < 10; q++) g.lineTo(cx + Math.sin(q * Math.PI / 5) * size * (q % 2 ? .42 : 1), cy - Math.cos(q * Math.PI / 5) * size * (q % 2 ? .42 : 1));
      g.fill();
    }
  };
  const arch = (x, y, w, h) => {
    g.beginPath();
    g.moveTo(x - w, y);
    g.lineTo(x - w, y - h + w);
    g.arc(x, y - h + w, w, Math.PI, 0);
    g.lineTo(x + w, y);
    g.closePath();
  };

  paper();
  stars(560, 262, 208, 25, '#c9862c');
  // the window: two columns, a round top and nobody inside
  g.fillStyle = INK;
  arch(560, 478, 128, 400);
  g.fill();
  g.fillStyle = '#d58a50';
  arch(560, 478, 104, 372);
  g.fill();
  g.fillStyle = DARK;
  arch(560, 478, 74, 330);
  g.fill();
  g.strokeStyle = PALE;
  g.lineWidth = 6;
  arch(560, 478, 74, 330);
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  for (const x of [523, 560, 597]) g.moveTo(x, 478), g.lineTo(x, x === 560 ? 148 : 165);
  for (const y of [225, 300, 380]) g.moveTo(486, y), g.lineTo(634, y);
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  for (let k = 1; k < 9; k++) {
    const a = Math.PI * (1 + k / 9);
    g.beginPath();
    g.moveTo(560 + Math.cos(a) * 78, 206 + Math.sin(a) * 78);
    g.lineTo(560 + Math.cos(a) * 126, 206 + Math.sin(a) * 126);
    g.stroke();
  }
  g.fillStyle = PALE;
  for (const x of [444, 676]) {
    g.fillRect(x - 13, 214, 26, 250);
    g.fillRect(x - 22, 200, 44, 14);
    g.fillRect(x - 22, 464, 44, 14);
  }
  g.fillStyle = INK;
  g.fillRect(410, 478, 300, 16);
  g.fillRect(396, 494, 328, 14);
  text('50', 34, 516, 290, DARK);
  text('50 EURO', 44, 92, 74, INK);
  text('BC 50 2009 1207', 46, 132, 26, INK);
  text('50', 990, 124, 116, DARK, 'right');
  // where the silver goes, the shader does the shine
  g.fillStyle = '#c9c4bd';
  g.fillRect(790, 150, 118, 392);
  text('50', 849, 331, 54, '#6f6a66', 'center');
  stars(849, 312, 48, 8, '#7d7873');

  g.translate(0, H);
  paper(true);
  g.save();
  g.translate(560, 26);
  g.scale(4.1, 3.0);
  g.fillStyle = 'rgba(158,62,24,.62)';
  for (const l of LAND) {
    g.beginPath();
    l.forEach(q => g.lineTo(...q));
    g.fill();
  }
  g.restore();
  // three arches and what the water does with them
  for (const [y, up, col] of [[420, 1, INK], [428, -1, 'rgba(122,47,16,.30)']]) {
    g.save();
    g.translate(0, y);
    g.scale(1, up);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(40, 0);
    g.lineTo(40, -138);
    g.quadraticCurveTo(350, -196, 690, -138);
    g.lineTo(690, 0);
    for (const x of [580, 365, 150]) {
      g.lineTo(x + 86, 0);
      g.lineTo(x + 86, -22);
      g.arc(x, -22, 86, 0, Math.PI, true);
      g.lineTo(x - 86, 0);
    }
    g.fill();
    g.restore();
  }
  g.strokeStyle = PALE;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(40, 292);
  g.quadraticCurveTo(350, 234, 690, 292);
  g.stroke();
  text('50', 990, 520, 250, DARK, 'right');
  text('50 EURO', 44, 104, 88, INK);
  text('BC 50 2009 1207', 46, 146, 26, INK);
  text('50', 40, 530, 96, DARK);
  return cv;
}
