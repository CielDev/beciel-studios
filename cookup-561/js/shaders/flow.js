import common from './common.js';

// joins the two scenes, writes the lyrics and drags the last frame around like wet paint
export default common + `
uniform sampler2D uA, uB, uOld, uNew, uWas, uObj, uLogo;
uniform vec2 uAt, uSpan, uFlat, uPuff;
uniform vec4 uWaves, uFrom;
uniform vec2 uDoor;
uniform float uHow, uLate;
uniform float uMix, uKeep, uPush, uSmear, uPop, uGone, uInk, uThing, uSeed, uTitle, uMelt;

const vec3 PAPER = vec3(.90, .885, .835);

// average colour of the scene, so the chrome belongs to whatever is behind
vec3 room() {
  vec3 c = vec3(0.);
  for (int i = 0; i < 5; i++) c += texture(uA, vec2(.5) + .3 * vec2(cos(float(i) * 1.257), sin(float(i) * 1.257))).rgb;
  c /= 5.;
  return c / (max(c.r, max(c.g, c.b)) + .02);
}

vec3 chrome(vec3 n, vec2 p, vec3 tint) {
  float wob = (fbm(p * 2.2 + n.xy * 1.3 + uT * .12) - .5) * (.35 + .3 * uBass);
  float y = n.y + wob + .08 * sin(n.x * 3.4 + uT * .7);
  float v = .12;
  v += .88 * smoothstep(-.02, .22, y) * (1. - .55 * smoothstep(.35, .75, y));
  v += .62 * smoothstep(-.12, -.52, y) * (1. - .5 * smoothstep(-.6, -.95, y));
  v += .30 * smoothstep(.72, .95, y);
  // flat middle of the letter looks dead without some light on it
  v = mix(v, .62 + .5 * wob, smoothstep(.72, .97, n.z) * .85);
  vec3 c = mix(vec3(.93, .95, .95), tint, .42) * v;
  float oil = sin(n.x * 4.2 + n.y * 2.6 + wob * 5. + uT * .3);
  c = mix(c, c * vec3(1.16, .80, .95), smoothstep(.2, 1., oil) * .55);
  c = mix(c, c * vec3(.90, .86, 1.16), smoothstep(-.2, -1., oil) * .55);
  return c + pow(max(dot(n, normalize(vec3(-.42, .62, .66))), 0.), 42.) * .75;
}

// a ring per tone from each phone. xy is how much it pushes, z the light on the crest
vec3 waves(vec2 p) {
  vec3 w = vec3(0.);
  for (int k = 0; k < 2; k++) {
    vec2 v = p - (k == 0 ? uFrom.xy : uFrom.zw);
    v += (vec2(noise(v * 3. + uT * .4), noise(v * 3. + 9.)) - .5) * .05;
    float r = length(v) + .001, a = atan(v.y, v.x);
    for (int i = 0; i < 4; i++) {
      float x = r - .12 - uWaves[i] * .78;
      if (x > .06 || x < -.6) continue;
      float amp = smoothstep(.05, -.01, x) * exp(x * 7.5) * exp(-uWaves[i] * .85) * smoothstep(0., .12, uWaves[i]);
      float s = sin(x * 62.);
      w.xy += v / r * s * amp;
      w.z += pow(max(s, 0.), 5.) * amp * smoothstep(.28, .75, noise(vec2(a * 2.4 + 20., r * 5. + float(k) * 7.)));
    }
  }
  return w;
}

const float WHIP = 1., DIVE = 2., TAPE = 3., FLASH = 4.;

vec3 cutTo(vec2 uv) {
  float k = uMix;
  if (uHow == WHIP) {
    float slide = k * k * (3. - 2. * k), blur = k * (1. - k) * .9;
    vec3 c = vec3(0.);
    for (int i = 0; i < 14; i++) {
      float x = uv.x + slide + (float(i) / 13. - .5) * blur;
      c += x < 1. ? texture(uA, vec2(x, uv.y)).rgb : texture(uB, vec2(x - 1., uv.y)).rgb;
    }
    return c / 14.;
  }
  if (uHow == DIVE) {
    // the next shot is already playing inside the window
    vec2 h = vec2(.05, .075);
    float z = 1. + pow(k, 2.6) * 21.;
    vec2 v = (uv - uDoor) / z;
    vec2 in_ = abs(v) / h;
    float m = smoothstep(1.02, .96, max(in_.x, in_.y)) * smoothstep(0., .2, k);
    vec3 far = texture(uA, uDoor + v).rgb;
    if (uLate > 0.) return mix(far, texture(uB, uv).rgb, smoothstep(.62, .95, k));
    vec3 near_ = texture(uB, mix(.5 + v / h * .5, uv, smoothstep(.45, 1., k))).rgb;
    return mix(far, near_, m);
  }
  if (uHow == TAPE) {
    float at = floor(uT * 30.), bell = 4. * k * (1. - k);
    float row = floor(uv.y * 26. + 5. * hash(vec2(at, 1.)));
    float r = hash(vec2(row, at));
    vec2 q = vec2(fract(uv.x + (r - .5) * bell * .5 * step(.4, r)), fract(uv.y + bell * .06 * sin(at)));
    vec3 c = hash(vec2(row, 3.)) < k * 1.02 ? texture(uB, q).rgb : texture(uA, q).rgb;
    float snow = hash(floor(uv * vec2(uRes.x / 3., uRes.y / 2.)) + at);
    return c + vec3(.5, .56, .58) * snow * bell * step(.72, hash(vec2(row, at + 9.)));
  }
  return texture(uB, uv).rgb + vec3(.95, .97, .92) * pow(1. - k, 2.) * 1.3;
}

float puffy(sampler2D s, vec2 q) { return texture(s, q).b; }

// draws one sheet on top of c, gives back how much of the pixel is letter
float letters(sampler2D s, inout vec3 c, vec2 q, vec2 q0, vec2 p, float gone, float plain, float puff, vec3 tint) {
  float str = noise(vec2(q0.x * 30., uSeed));
  q.y += gone * gone * (.03 + .32 * str * str);
  q0 = mix(q0, q, .25);
  q0.y += gone * gone * .3 * str;
  // no drips while its being said, they closed the holes and an s looked like a y
  float run = gone * .11 * str;
  float cut = mix(.53, .5, plain) - .03 * uBass * (1. - plain) + gone * .3;

  // walk up looking for paint, a drip is just the letter above stretched down
  float a = 0., sum = .0001;
  vec2 hit = q * sum;
  for (int i = 0; i < 12; i++) {
    float f = float(i) / 11., lim = cut + .40 * f;
    vec2 z = q + vec2(0., run * f);
    float k = smoothstep(lim - .09, lim + .09, texture(s, z).r);
    a = max(a, k);
    // average and not the first hit, that one leaves steps like a staircase
    hit += z * k * k;
    sum += k * k;
  }
  hit /= sum;
  a *= smoothstep(1., .6, gone);

  if (plain > .5) {
    float off = texture(s, q + vec2(-.0035, .0065)).r;
    float edge = smoothstep(.10, .22, off) * smoothstep(.62, .50, off) * (1. - a) * smoothstep(1., .6, gone);
    c = mix(c, mix(vec3(.55, .40, .40), tint * .75, .35), edge * uInk);
    c = mix(c, PAPER * (.86 + .14 * noise(p * 5.)), a * uInk);
    a = max(a, edge);
  } else {
    // the step grows with the letter, a fixed one makes small words look crumpled
    vec2 e = vec2(uRes.y / uRes.x, 1.) * puff * .2;
    vec2 g = vec2(puffy(s, hit + vec2(e.x, 0.)) - puffy(s, hit - vec2(e.x, 0.)), puffy(s, hit + vec2(0., e.y)) - puffy(s, hit - vec2(0., e.y)));
    float h = puffy(s, hit);
    vec3 n = normalize(vec3(-g * 15., .34 + 1.2 * smoothstep(.40, .95, h)));
    vec3 m = chrome(n, p, tint) * mix(.55, 1.18, smoothstep(.32, .50, h));
    c = mix(c, m, a * uInk);
  }

  float low = .36 + (noise(p * 13. + 5.) - .5) * .12 + gone * .5;
  float small = smoothstep(low - .10, low + .10, texture(s, q0).g) * smoothstep(1., .5, gone);
  c = mix(c, PAPER, small * uInk);
  return max(a, small);
}

float logo(vec2 q) {
  vec2 k = clamp(q, 0., 1.);
  return (texture(uLogo, k).r - .5) * 48. - length(q - k) * 900.;
}

// the big BECIEL of the intro, melts before the first line
void title(inout vec3 c, vec2 p, vec3 tint) {
  float wide = min(uRes.x / uRes.y * .80, 1.6);
  vec2 q = vec2(p.x / wide + .5, .50 - p.y / wide * 1.6445);
  q += (vec2(noise(p * 4. + uT * .6), noise(p * 4. + 20. - uT * .5)) - .5) * (.006 + .012 * uBass);
  float str = noise(vec2(p.x * 17., 5.));
  q.y -= uMelt * uMelt * (.08 + .9 * str * str);
  float run = uMelt * .22 * str, a = 0., sum = .0001;
  vec2 hit = q * sum;
  float lim = uMelt * 9. + (1. - uTitle) * 14.;
  for (int i = 0; i < 12; i++) {
    float f = float(i) / 11.;
    vec2 z = q - vec2(0., run * f);
    float k = smoothstep(-1.4, 1.4, logo(z) - lim - f * 6.);
    a = max(a, k);
    hit += z * k * k;
    sum += k * k;
  }
  hit /= sum;
  a *= uTitle * smoothstep(1., .7, uMelt);
  vec2 e = vec2(.0028, 0.);
  vec2 g = vec2(logo(hit + e.xy) - logo(hit - e.xy), logo(hit - e.yx * 1.6) - logo(hit + e.yx * 1.6));
  float h = clamp(logo(hit) / 17., 0., 1.);
  vec3 n = normalize(vec3(-g * .11 * (1. - h * .8), .30 + h));
  c *= 1. - .5 * uTitle * (1. - uMelt) * exp(-dot(p, p) * 2.);
  c = mix(c, mix(chrome(n, p, tint), PAPER * .8, .25), a);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes, asp = vec2(uRes.x / uRes.y, 1.);
  vec2 p = (uv - .5) * asp;
  float n = fbm(p * 2.3 + vec2(0., uT * .25));

  vec3 push = uWaves.w < 9. ? waves(p) : vec3(0.);
  uv += push.xy * .045 / asp;
  vec3 c = texture(uA, uv).rgb;
  vec3 tint = uInk > 0. ? room() : vec3(1.);
  float run = noise(vec2(p.x * 13., 2.)) * .3 + n * .7 + (.5 - uv.y) * .25;
  vec2 slope = vec2(dFdx(run), dFdy(run)) * uRes.y;
  if (uMix > 0. && uHow > 0.) c = cutTo(uv);
  else if (uMix > 0.) {
    float far = run - mix(-.1, 1.3, uMix);
    float k = smoothstep(.035, -.035, far);
    float edge = k * (1. - k) * 4.;
    vec2 slip = vec2(n - .5, edge * .5) * edge * .12;
    c = mix(texture(uA, uv + slip).rgb, texture(uB, uv - slip).rgb, k);
    // the border between two scenes is a bead of liquid metal. not on the way in from the logo
    float bead = far / .05;
    if (uInk > 0. && abs(bead) < 1.) {
      vec3 metal = chrome(normalize(vec3(slope * bead * .22, .45)), p, tint);
      c = mix(c, metal * .8, smoothstep(1., .75, abs(bead)));
    } else c *= 1. + edge * .5 * (1. - step(.001, uInk));
  }
  c += vec3(.42, .60, .66) * push.z * (1.1 + dot(c, vec3(2.5)));
  uv = gl_FragCoord.xy / uRes;
  float solid = 0.;
  if (uThing > 0.) {
    vec4 it = texture(uObj, uv);
    c = c * (1. - it.a) + it.rgb;
    solid = it.a;
  }

  float e = .02;
  vec2 q = p * 2.6 + vec2(uT * .1, -uT * .07);
  vec2 curl = vec2(noise(q + vec2(0., e)) - noise(q - vec2(0., e)), noise(q - vec2(e, 0.)) - noise(q + vec2(e, 0.))) / e;
  vec2 from = p * (1. - .006 * uPush) - curl * .0013 * uPush + vec2(0., .0011 * uPush);
  vec3 old = texture(uOld, from / asp + .5).rgb;
  float wet = dot(old, vec3(.3, .5, .2));
  c = mix(c, max(old, c * .5), uKeep * (1. - .8 * solid) * (.55 + .45 * smoothstep(.05, .5, wet)));

  if (uTitle > 0.) title(c, p, tint);

  float trail = 0.;
  if (uInk > 0.) {
    vec2 w = vec2(noise(p * 4. + uT * .7), noise(p * 4. + 31. - uT * .6)) - .5;
    vec2 m = uv + w * (.0035 + .006 * uBass) / asp;
    // only the word that just came in blows up, the rest stays where it is
    vec2 away = max(abs(uv - uAt) - uSpan, 0.) * asp;
    float hit = uPop * exp(-length(away) * 55.);
    m += (m - uAt) * hit * .55;
    m.x += (noise(vec2(uv.y * 14., floor(uT * 24.))) - .5) * hit * .05;
    m += push.xy * .020 / asp;

    float dim = 0.;
    for (int i = 0; i < 8; i++) {
      float an = float(i) * .785;
      vec2 z = uv + vec2(cos(an), sin(an)) * (i % 2 == 0 ? .028 : .014) / asp;
      vec3 s = texture(uNew, z).rgb;
      dim += s.b + s.g * 1.3;
    }
    c *= 1. - min(dim / 8., 1.) * .74 * uInk;

    // alpha keeps a slower smear of just the letters
    vec2 down = p * (1. - .0025 * uPush) - curl * .0011 * uPush + vec2(0., .0021 * uPush * (.3 + noise(vec2(p.x * 40., 4.))));
    float ghost = max(texture(uOld, down / asp + .5).a * uSmear - .002, 0.);
    c = mix(c, mix(PAPER, tint, .5) * .42, ghost * ghost * .36);

    float a = 0.;
    if (uGone < 1.) a = letters(uWas, c, m, uv, p, uGone, uFlat.y, uPuff.y, tint);
    a = max(a, letters(uNew, c, m, uv, p, 0., uFlat.x, uPuff.x, tint));
    trail = max(a * uInk, ghost);
  }
  o = vec4(c, trail);
}
`;
