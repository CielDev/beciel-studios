export const head = `
const vec3 BCN = vec3(1., .935, .835);

// up the wall only the streets that climb keep their light, all of them made a net
vec2 bcnClimb() { return mix(vec2(1.), vec2(1.5, .10), smoothstep(.8, 7., vPos.y)); }

// a ring of light runs away from the plane on every kick
float bcnBeat() {
  float d = length(vPos - uEye) - 6. - (1. - uKick) * 26.;
  return .62 + .45 * uBass + 1.1 * uKick * exp(-d * d * .05);
}

float bcnSea() { return vPos.z - 30. - (vPos.x + 12.) * .9; }

// one street. d is across, s along
float bcnRoad(float d, float s, float id, float blur) {
  float busy = .55 + .75 * hash(vec2(id, 3.)), a = abs(d);
  float lamps = exp(-pow((a - .22) * 11., 2.)) * exp(-pow((fract(s / .47) - .5) * 4.2, 2.)) * (.35 + 1.1 * noise(vec2(s * .9, id)));
  float wet = pow(noise(vec2(d * 46., s * 1.4 + id)), 2.) * (.35 + .9 * noise(vec2(s * .8, id * 3.)));
  float way = sign(d), lane = floor(a / .10), x = (a - lane * .10 - .05) * 20.;
  float go = s * 2.6 - way * uT * (1.1 + .5 * lane) + hash(vec2(lane + way * 4., id)) * 9., f = fract(go);
  float here = step(.42, hash(vec2(floor(go), id + lane * 7. + way))) * step(lane, 1.5);
  if (way < 0.) f = 1. - f;
  float two = exp(-pow((abs(x) - .45) * 4., 2.));
  float cars = two * exp(-pow((f - .62) * 26., 2.)) * 5. + exp(-x * x * 1.4) * smoothstep(.62, .68, f) * smoothstep(1., .66, f) * 1.1 + two * exp(-pow((f - .34) * 30., 2.)) * .8;
  float body = step(abs(x), .7) * step(abs(f - .48), .13) * here;
  float v = .05 + lamps + wet * .75 + exp(-a * a * 50.) * .10;
  v *= 1. - .8 * body;
  v += here * cars;
  v += .35 * smoothstep(.010, .004, a) * step(.5, fract(s * 7.));
  // too far for cars, only lumps of light crawling along
  float crawl = noise(vec2(s * 2.4 - way * uT * 2., id * 5. + way));
  return mix(v, .30 + .75 * noise(vec2(s * .45, id * 5.)) + 1.5 * crawl * crawl * crawl, blur) * busy * smoothstep(.37, .28, a);
}
`;
export const mats = `
  if (m == 40) {
    float who = (vMat - 40.) * 2.2, beat = bcnBeat();
    if (vMore.y > 1.5) {
      vec2 q = vec2(atan(vOwn.z, vOwn.x) * 7., vOwn.y * 9.), id = floor(q), f = fract(q);
      glow = BCN * (.10 + .9 * step(.35, hash(id + floor(uT * 2. + hash(id) * 5.))) * step(.25, f.x) * step(.3, f.y)) * (.35 + .25 * vOwn.y) * beat;
      c = vec3(.05);
    } else if (vMore.y > .5) {
      float slot = step(.35, fract(vOwn.y * 2.6)) * step(.6, fract((vOwn.x + vOwn.z) * 11.));
      glow = BCN * (2.2 * exp(-vOwn.y * .7) + .30) * (1. - .7 * slot) * (.75 + .25 * noise(vOwn.xy * 9.)) * (.22 + .9 * max(dot(vOwnN, vec3(-.8, .1, -.55)), 0.)) * (.7 + .3 * beat);
      c = vec3(.10);
    } else if (vUV.y > 29.) {
      glow = vec3(.048, .046, .042) * (.6 + who);
      c = vec3(.12);
    } else {
      bool yard = vUV.y > 9.;
      float h = yard ? vUV.y - 10. : vUV.y;
      vec2 q = vec2(vUV.x / (.10 + .03 * who), h / .115), id = floor(q) + floor(who * 90.), f = fract(q), w = fwidth(q);
      float far = smoothstep(.30, .9, max(w.x, w.y)), pick = hash(id), jump = hash(id + floor(uT * 1.3 + pick * 7.));
      float glass = step(abs(f.x - .5), .22) * step(.14, f.y) * step(f.y, .84);
      float side = .55 + .75 * abs(dot(n, vec3(-.55, 0., -.83)));
      float up = yard ? .07 * side : (1.7 * exp(-h * 8.) + .40 * exp(-h * .8)) * side * (.35 + 1.1 * noise(vec2(vUV.x * 1.3, floor(who * 9.))));
      float stone = .26 + .20 * who + .10 * noise(vUV * 40.);
      // the balcony slab catches the light from under it, the rail is dark against the wall
      float slab = step(f.y, .13), rail = step(.13, f.y) * step(f.y, .40) * step(abs(f.x - .5), .40);
      float wall = stone * (1. + .7 * slab - .35 * rail - .4 * step(.90, f.y)) * (1. - .75 * glass);
      float lit = glass * (step(yard ? .88 : .93, pick) * step(.12, jump) + step(.90, jump) * uKick) * (1. - .45 * rail) * step(.035, abs(f.x - .5));
      float shop = yard ? 0. : step(h, .115) * step(.25, pick) * step(.10, f.x) * step(f.y, .75) * 1.1;
      glow = BCN * (mix(wall, stone * .8, far) * up * 1.5 * beat + mix(lit, .10, far) * 1.05 + mix(shop, .5 * step(h, .115), far) * (.5 + .5 * beat));
      c = vec3(.05) * (1. - glass);
      shine = .04 + .25 * glass;
    }
  } else if (m == 41) {
    shine = .05;
    if (vMore.y > .5) {
      float leaf = noise(vOwn.xz * 60. + vOwn.y * 40.);
      glow = BCN * (.05 + .34 * smoothstep(.9, -.9, vUV.y)) * leaf * leaf * bcnBeat();
      c = vec3(.03);
    } else {
      float who = (vMat - 41.) * 2.2, up = step(.6, abs(vOwnN.y));
      vec2 q = vUV * 6., id = floor(q), f = fract(q);
      c = vec3(.034, .037, .040) * (.7 + .5 * who) * (.5 + noise(vUV * 14.) + .5 * step(.5, fract(vUV.x * 24.)) * step(.5, who));
      c += .035 * (1. - up);
      float sky = step(mix(.991, .87, smoothstep(2., 10., vPos.y)), hash(id + 3.)) * step(abs(f.x - .5), .30) * step(abs(f.y - .5), .20) * step(.05, abs(f.x - .5));
      // the sky does just enough to tell the roof from the hole
      vec2 slope = fract(vUV * vec2(3.1, 2.7) + who * 5.);
      float seam = smoothstep(.05, .0, min(slope.x, slope.y));
      glow = vec3(.0075, .0084, .0088) * (.3 + 1.1 * noise(vUV * 7.) + .25 * who + 1.6 * seam) * (up > .5 ? 1. : 2.2 + 4. * max(vOwnN.x, 0.));
      // stairheads, tanks and chimneys, a bit paler or they melt into the roof
      if (who > 1.) glow = vec3(.017, .019, .020) * (up > .5 ? 1.8 : .35 + 3.2 * max(-vOwnN.x, 0.) + 1.2 * max(-vOwnN.z, 0.));
      else glow += vec3(.92, .95, .92) * sky * (.6 + .5 * step(.3, hash(id + floor(uT * 2.)))) * up;
      shine = .10;
    }
  } else if (m == 42) {
    vec2 q = vUV / 3., k = floor(q) + .5, d = (q - k) * 3., cr = abs(d);
    float blur = smoothstep(.035, .12, max(fwidth(vUV.x), fwidth(vUV.y)) * .5), beat = bcnBeat(), dg = dot(vUV, vec2(.829, .559)) - 7.4;
    float sea = vPos.y < .5 ? smoothstep(-.2, .2, bcnSea()) : 0.;
    float v = max(bcnRoad(d.x, vUV.y, k.x, blur) * bcnClimb().x, bcnRoad(d.y, vUV.x, k.y + 40., blur) * bcnClimb().y);
    v = max(v, bcnRoad(dg * .72, dot(vUV, vec2(-.559, .829)), 91., blur) * mix(1.5, .5, smoothstep(6., 18., vPos.y)) * step(abs(dg), .5));
    v *= .55 + .75 * exp(-pow(max(cr.x, cr.y) * 1.3, 2.));
    v += 1.15 * exp(-dot(d, d) * 7.) * (.35 + hash(k)) * bcnClimb().y;
    float zebra = step(abs(max(cr.x, cr.y) - .47), .05) * step(min(cr.x, cr.y), .27) * step(.5, fract(min(cr.x, cr.y) * 15.));
    v += .30 * zebra * (1. - blur);
    // yards only have a couple of lamps
    v = max(v, .22 * smoothstep(.72, .9, noise(vUV * 2.3)) * step(.4, min(cr.x, cr.y)));
    v += 1.4 * exp(-pow((bcnSea() + .7) * 2.2, 2.)) * step(vPos.y, .5) * (.3 + noise(vPos.xz * 3.));
    float wave = noise(vPos.xz * vec2(1.2, 5.) + uT * vec2(.2, .6));
    glow = mix(BCN * v * 1.05 * beat, vec3(.004, .005, .006) + BCN * (.9 * pow(wave, 4.) * exp(-bcnSea() * .3) + .06 * pow(wave, 6.)), sea);
    c = vec3(.03);
    shine = .1;
    tight = 8.;
  } else if (m == 43) {
    vec2 q = vec2(vPos.x, vPos.y - vMore.x);
    float cl = fbm(vec2(q.x * .045 + uT * .05, q.y * .13) + fbm(q * .06 + uT * .02)), hi = max(q.y, 0.);
    glow = vec3(.80, .92, 1.) * (.004 + .30 * pow(smoothstep(.34, .85, cl), 1.6) * exp(-hi * .03)) + vec3(.060, .062, .060) * exp(-hi * .22);
    if (q.y < 0.) {
      // under the horizon its still ground, so the dots are laid out in depth
      float deep = 54. * vMore.x / max(-q.y, .12), x = (vPos.x - uEye.x) * deep / 54.;
      vec2 g = vec2(vPos.x * 1.9, log(deep) * 13.), id = floor(g), e = fract(g) - .2 - .6 * vec2(hash(id + 1.), hash(id + 2.));
      float dots = step(.35, hash(id)) * exp(-dot(e, e) * 26.), land = smoothstep(4., 16., x - .2 * (deep - 54.) + 9. * noise(vec2(deep * .05, 1.)));
      float shore = exp(-pow((q.y + .75 + .3 * sin(vPos.x * .11)) * 2.6, 2.));
      glow = vec3(.030, .035, .038) * (.7 + .6 * noise(vec2(vPos.x * .2, deep * .3))) + BCN * (dots * (shore * 1.6 + land * .9) * (.7 + .3 * sin(uT * 3. + hash(id) * 40.)) + .05 * land);
    }
    c = vec3(0.);
    shine = 0.;
  }
`;
export const see = `
  if (m == 43) {
    o = vec4(glow, 1.);
    return;
  }
  if (m == 44 && vMore.y < .5) {
    // three sheets of light over the streets, so the glare climbs over the roofs
    float h = (vMat - 44.) / .285, dg = abs(dot(vUV, vec2(.829, .559)) - 7.4);
    vec2 d = abs(vUV / 3. - floor(vUV / 3.) - .5) * 3.;
    float k = mix(22., 7., h), v = exp(-d.x * d.x * k) * bcnClimb().x + exp(-d.y * d.y * k) * bcnClimb().y + mix(1.2, .3, smoothstep(6., 18., vPos.y)) * exp(-dg * dg * k) + .6 * exp(-dot(d, d) * k * .4) * bcnClimb().y;
    v *= (.35 + .9 * noise(vUV * .7)) * mix(.20, .045, h) * bcnBeat();
    v *= 1. + .9 * smoothstep(14., 34., length(vPos - uEye));
    if (vPos.y < 1.5) v *= smoothstep(.5, -1.5, bcnSea());
    o = vec4(BCN * v * exp(-length(vPos - uEye) * .012), 0.);
    return;
  }
  if (m == 44) {
    vec2 q = vUV * 2., b = abs(q - vec2(.38, .22)) - vec2(1.10, .76) + .56;
    float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .56;
    float a = atan(q.y - .22, q.x - .38), g = pow(fbm(vec2(a * 9., d * 26.)), 1.6) * 1.9 + .8 * smoothstep(.62, .9, noise(q * 26.));
    float band = smoothstep(.045, .085, d) * smoothstep(.16, .11, d);
    float bright = .10 + 1.0 * exp(-pow((a + 2.55) * 3.2, 2.)) + .45 * exp(-pow((abs(a) - 3.02) * 5., 2.));
    vec3 k = COLD * (band * bright * (.35 + .9 * g) + .10 * smoothstep(.03, .0, abs(d - .205)) + .012 + .02 * smoothstep(.2, .6, d));
    k *= 1. + .5 * uKick * band;
    float wall = smoothstep(-.022, .022, d);
    float frost = smoothstep(-.20, .02, d) * (.04 + .14 * pow(fbm(q * 9.), 2.));
    vec2 w = q * 11., id = floor(w), f = fract(w) - .5 - (vec2(hash(id), hash(id + 7.)) - .5) * .6;
    float size = .05 + .13 * hash(id + 2.), l = length(f * vec2(1.15, 1.)) / size, bead = step(.80, hash(id + 5.)) * smoothstep(1., .8, l);
    vec2 spot = f / size - vec2(-.3, .45);
    float lit = bead * (.10 + .75 * exp(-dot(spot, spot) * 7.) + .35 * smoothstep(.4, 1., l) * step(f.y, 0.));
    o = vec4(mix(COLD * (frost + lit * .5), k, wall), mix(max(frost * .8, bead * .45), 1., wall));
    return;
  }
`;
