// where the lcd stands. the scene puts it there and the shader needs it for the reflections
export const LCD = { y: 4.05, z: 8.75, tilt: .26, w: 3.12, h: 2.44 };
export const NUMBER = '50284619';

const font = {
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111', 3: '11111 00010 00100 00010 00001 10001 01110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  l: '01100 00100 00100 00100 00100 00100 01110', a: '00000 00000 01110 00001 01111 10001 01111',
  m: '00000 00000 11010 10101 10101 10101 10101', n: '00000 00000 10110 11001 10001 10001 10001',
  d: '00001 00001 01101 10011 10001 10001 01111', o: '00000 00000 01110 10001 10001 10001 01110',
  c: '00000 00000 01110 10000 10000 10001 01110', g: '00000 01111 10001 10001 01111 00001 01110',
  r: '00000 00000 10110 11001 10000 10000 10000', e: '00000 00000 01110 10001 11111 10000 01110',
  u: '00000 00000 10001 10001 10001 10011 01101', ' ': '00000 00000 00000 00000 00000 00000 00000',
};
const all = Object.keys(font), rows = k => font[k].split(' ').map(q => parseInt(q, 2));
const pack = (from, to) => all.map(k => rows(k).slice(from, to).reduce((a, q, i) => a + q * 32 ** i, 0) + 'u').join(', ');
const text = s => `int[${s.length}](${[...s].map(k => all.indexOf(k)).join(', ')})`;
const f = v => v.toFixed(4), { sin, cos } = Math;

export const head = `
const uint TEC_A[${all.length}] = uint[](${pack(0, 4)});
const uint TEC_B[${all.length}] = uint[](${pack(4, 7)});
const int TEC_NUM[8] = ${text(NUMBER)};
const int TEC_CALL[8] = ${text('llamando')};
const int TEC_LOW[11] = ${text('colgar menu')};
const vec3 TEC_MID = vec3(0., ${f(LCD.y)}, ${f(LCD.z)}), TEC_UP = vec3(0., ${f(cos(LCD.tilt))}, ${f(sin(LCD.tilt))}), TEC_N = vec3(0., ${f(sin(LCD.tilt))}, ${f(-cos(LCD.tilt))});
const vec2 TEC_HALF = vec2(${f(LCD.w)}, ${f(LCD.h)});
const vec3 TEC_BLUE = vec3(.56, .69, .77);

// x from the left and y from the top of the letter
float tecBit(int k, ivec2 q) {
  if (q.x < 0 || q.x > 4 || q.y < 0 || q.y > 6) return 0.;
  uint line = q.y < 4 ? TEC_A[k] >> uint(q.y * 5) : TEC_B[k] >> uint((q.y - 4) * 5);
  return float((line >> uint(4 - q.x)) & 1u);
}

// 128 x 100 dots, y goes down
float tecInk(ivec2 q, float typed, float calling) {
  if (q.x < 0 || q.y < 0 || q.x > 127 || q.y > 99) return 0.;
  if (q.y < 18) {
    if (q.x < 34) {
      if (q.x < 13) return (q.x == 7 && q.y > 3 && q.y < 15) || (q.y > 3 && q.y < 9 && abs(q.x - 7) == 8 - q.y) || (q.y == 4 && q.x > 2 && q.x < 12) ? 1. : 0.;
      int k = (q.x - 14) / 4;
      return q.x > 13 && k < 5 && (q.x - 14) % 4 < 3 && q.y < 15 && q.y > 11 - k * 2 && float(k) < 4.2 + .9 * sin(uT * 3.) ? 1. : 0.;
    }
    if (q.x > 98 && q.x < 125 && q.y > 3 && q.y < 15) {
      if (q.x > 121) return q.y > 6 && q.y < 12 ? 1. : 0.;
      if (q.x == 99 || q.x == 121 || q.y == 4 || q.y == 14) return 1.;
      return q.x > 100 && q.x < 116 && (q.x - 101) % 5 < 4 && q.y > 5 && q.y < 13 ? 1. : 0.;
    }
    return 0.;
  }
  if (q.y == 19) return 1.;
  if (q.y > 27 && q.y < 49) {
    int x = q.x - 12;
    if (x > 47) x -= 8;
    if (x < 0 || (q.x > 59 && q.x < 68)) return 0.;
    int k = x / 12;
    if (k > 7) return 0.;
    if (float(k) >= typed) return float(k) < typed + 1. && x % 12 < 10 && q.y > 45 ? step(.4, fract(uT * 3.)) : 0.;
    return tecBit(TEC_NUM[k], ivec2((x % 12) / 2, (q.y - 28) / 3));
  }
  if (q.y > 57 && q.y < 72 && calling > 0.) {
    int x = q.x - 8;
    if (x < 0) return 0.;
    if (x < 96) return tecBit(TEC_CALL[x / 12], ivec2((x % 12) / 2, (q.y - 58) / 2));
    x -= 97;
    return x >= 0 && x < 18 && x % 6 < 3 && q.y > 68 && float(x / 6) < calling - 1. ? 1. : 0.;
  }
  if (q.y > 87 && q.y < 95) {
    if (q.x > 5 && q.x < 42) return tecBit(TEC_LOW[(q.x - 6) / 6], ivec2((q.x - 6) % 6, q.y - 88));
    if (q.x > 98 && q.x < 123) return tecBit(TEC_LOW[7 + (q.x - 99) / 6], ivec2((q.x - 99) % 6, q.y - 88));
  }
  return 0.;
}

// the lcd seen in something shiny, softer the further it has to go
float tecSeen(vec3 p, vec3 d) {
  float k = dot(d, TEC_N);
  if (k > -.02) return 0.;
  float far = dot(TEC_MID - p, TEC_N) / k;
  vec3 h = p + d * far - TEC_MID;
  vec2 q = abs(vec2(h.x, dot(h, TEC_UP))) - TEC_HALF, soft = vec2(.08 + max(far, 0.) * .07);
  q = smoothstep(soft, -soft, q);
  return q.x * q.y * step(0., far);
}

float tecSpill(vec3 p, vec3 n) {
  vec3 l = TEC_MID - p;
  float d2 = dot(l, l);
  l *= inversesqrt(d2);
  return max(dot(n, l) * .8 + .2, 0.) * max(-dot(l, TEC_N), 0.) * 9. / (3. + d2);
}

// keys go 0 to 11 from the 1 to the #
vec2 tecSpot(float k) { return vec2(mod(k, 3.) * 2.25 - 2.25, 4.2 - floor(k / 3.) * 1.4); }

float tecEdge(vec2 p) {
  vec2 q = pow(abs(p) / vec2(1., .57), vec2(3.2));
  return (pow(q.x + q.y, .3125) - 1.) * mix(.57, 1., smoothstep(0., 1., abs(p.x) - abs(p.y) * .6));
}
`;

export const mats = `
if (m == 60) {
  bool lid = vMore.z > .5;
  vec2 q = lid ? vOwn.xy : vOwn.xz;
  dirt = .5 * noise(q * 1.7) + .3 * noise(q * 6.) + .2 * noise(q * 23.);
  c = vec3(.46, .215, .29) * (.62 + .5 * dirt);
  // grey plastic under the paint where fingers go
  float worn = smoothstep(.60, .74, dirt + .12 * smoothstep(.3, .9, 1. - abs(vOwnN.y)));
  c = mix(c, vec3(.20, .20, .21), worn * .6);
  c += .10 * step(.80, noise(q * mat2(.8, .6, -.6, .8) * vec2(26., 1.6))) * step(.55, noise(q * 1.3 + 4.));
  shine = .55 - .3 * worn;
  tight = 34.;
  if (!lid && vOwnN.y > .5 && vPos.y > -.2) {
    vec2 cell = vec2(clamp(floor((vPos.x + 3.375) / 2.25), 0., 2.), clamp(floor((4.9 - vPos.z) / 1.4), 0., 3.));
    float k = cell.y * 3. + cell.x, d = tecEdge(vPos.xz - tecSpot(k)), hot = 0.;
    for (int i = 0; i < 2; i++) {
      float w = i == 0 ? vMore.x : vMore.y, id = floor(w), h = fract(w);
      if (w < 0.) continue;
      float far = length((vPos.xz - tecSpot(id)) * vec2(.8, 1.1)), wave = -log(h + .001) * 1.7;
      hot += (id == k ? 2.4 * h : 0.) + .9 * h * exp(-pow((far - wave - .8) * 2.6, 2.));
    }
    // rounded lip going down to where the light is
    vec2 e = normalize(vPos.xz - tecSpot(k) + 1e-4);
    n = normalize(n - vec3(e.x, 0., e.y) * .9 * smoothstep(.13, .04, d));
    r = reflect(-v, n);
    float leak = exp(-max(d - .03, 0.) * 9.);
    glow = vec3(.80, .92, 1.) * leak * (.62 + .5 * uKick + 1.1 * hot) + c * exp(-max(d, 0.) * 5.) * (.45 + .5 * uBass + 2. * hot);
    c *= .30 + .45 * smoothstep(0., .25, d);
  }
  glow += c * TEC_BLUE * tecSpill(vPos, n) * 1.6;
  glow += TEC_BLUE * tecSeen(vPos, r) * (lid ? 0. : .10 + .75 * pow(1. - face, 3.));
} else if (m == 61) {
  float up = clamp(vOwn.y / .36, 0., 1.), hot = vMore.x;
  c = vec3(.085, .092, .10) * (.70 + .5 * dirt);
  shine = .5;
  tight = 26.;
  // thin rubber lets more through, so the skirt is the brightest and the top only a bit
  float skirt = smoothstep(.95, .1, up), rim = pow(1. - face, 2.), mid = exp(-dot(vOwn.xz * vec2(1., 1.7), vOwn.xz * vec2(1., 1.7)) * 1.6);
  glow = vec3(.74, .88, .97) * (skirt * skirt * (.85 + .5 * uKick + hot) + rim * (.07 + .4 * hot) + .012 + .04 * uBass + hot * (.42 + .9 * mid));
  glow += c * TEC_BLUE * tecSpill(vPos, n) * 1.7 + TEC_BLUE * tecSeen(vPos, r) * (.07 + .6 * pow(1. - face, 3.));
} else if (m == 62) {
  vec2 q = vec2(vOwn.x * .5 + .5, .5 - vOwn.y * .5) * vec2(128., 100.), g = abs(fract(q) - .5);
  float cell = smoothstep(.50, .42, max(g.x, g.y)), ink = tecInk(ivec2(floor(q)), vMore.x, vMore.y);
  // the dots float a bit over the back of the lcd, thats the shadow
  float under = tecInk(ivec2(floor(q - vec2(1.1, 1.3))), vMore.x, vMore.y);
  vec3 back = TEC_BLUE * (.92 + .22 * uBass) * (.74 + .26 * smoothstep(1.2, .2, length(vOwn.xy * vec2(.8, .9)))) * (.93 + .14 * noise(vOwn.xy * 2.));
  back *= 1. - .035 * cell - .24 * under;
  glow = mix(back, vec3(.030, .045, .060), ink * (.80 + .20 * cell) * .96) * (.55 + .45 * smoothstep(0., .5, face));
  c = vec3(.01);
  shine = .22;
  tight = 60.;
} else if (m == 63) {
  c = vec3(.022, .024, .027) * (.7 + .5 * dirt);
  shine = .55;
  tight = 50.;
} else if (m == 64) {
  c = vec3(.012);
  shine = .10;
}
`;
export const see = ``;
