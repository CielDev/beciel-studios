export const head = `
float giganteCloth(vec3 q) {
  float a = atan(q.z, q.x);
  // long folds that fall, and short ones where it bends
  return noise(vec2(a * 2.6 + q.y * 3., q.y * 7.)) + .55 * noise(vec2(a * 4. - q.y * 9., q.y * 17. + 4.)) + .25 * noise(vec2(a * 11., q.y * 34.));
}
`;

export const mats = `
if (m == 65 || m == 66) {
  vec3 pic_ = texture(u_ella, vUV).rgb;
  float lum = dot(pic_, vec3(.33));
  if (m == 65) {
    float e = .012, h = giganteCloth(vOwn);
    vec3 g = vec3(giganteCloth(vOwn + vec3(e, 0., 0.)), giganteCloth(vOwn + vec3(0., e, 0.)), giganteCloth(vOwn + vec3(0., 0., e))) - h;
    n = normalize(n - g / e * .030);
    float twill = .5 + .5 * sin((vOwn.x + vOwn.z) * 900. + vOwn.y * 1500.), near = smoothstep(26., 8., length(uEye - vPos));
    // stars and stitches come from the picture, the wear goes on top
    c = pow(pic_, vec3(1.15)) * vec3(.92, .94, .96) * (.70 + .75 * smoothstep(.6, 1.35, h)) * (1. + (twill - .5) * .16 * near);
    c += vec3(.10, .105, .11) * smoothstep(.24, .42, lum);
    shine = .07;
    tight = 9.;
  } else {
    // lights that suit black cloth burn her face
    c = pow(pic_, vec3(1.35)) * mix(1.12, .29, smoothstep(.18, .48, lum));
    shine = .05 + .20 * smoothstep(.55, .8, lum);
    glow = c * COLD * .10;
  }
  // town behind and town under, she was a hole without it
  float back = pow(1. - max(dot(n, v), 0.), 2.6);
  glow += COLD * back * (.16 + .10 * uKick) * (.45 + .55 * smoothstep(-.3, .6, n.y + abs(n.x)));
  glow += c * COLD * .55 * max(-n.y * .5 + .5, 0.) * smoothstep(8., 0., vPos.y);
} else if (m == 69 && vMore.y > .5) {
  // the usual flats turned into big cubes from this far, these just go quiet
  vec3 on = abs(vOwnN), q3 = vOwn * vSize;
  float far = length(uEye - vPos), wall = step(on.y, .5);
  vec2 g = vec2(on.x > .5 ? q3.z : q3.x, q3.y) / vec2(.23, .29) + vec2(.5, 0.), id = floor(g), f = fract(g);
  float who = hash(id + vMore.z * 57. + on.x * 19.), quiet = smoothstep(14., 34., far);
  vec2 aa = fwidth(g) + .02, w = smoothstep(vec2(.22, .26) - aa, vec2(.22, .26) + aa, f) * smoothstep(vec2(.78, .82) + aa, vec2(.78, .82) - aa, f);
  float glass = w.x * w.y * wall * step(vOwn.y, 1.97), bar_ = 1. - .7 * smoothstep(.04 + aa.x, .02, abs(f.x - .5));
  float lit = step(.66, who) * (.4 + .6 * hash(id + 7.)) * (.8 + .2 * step(.1, hash(id + floor(uT * 1.5 + who * 9.))));
  c = vec3(.078, .084, .09) * (.65 + .7 * vMore.z) * (.6 + .7 * noise(vec2(q3.x + q3.z, q3.y * .3) * 6.));
  c = wall > .5 ? c * (1. - .75 * glass) * (.75 + .25 * smoothstep(.03, .09, f.y)) : c * .75;
  glow = vec3(.62, .66, .66) * glass * lit * mix(bar_, .75, quiet) * vMore.x * (1. + .7 * uBass);
  // the streets light the first floors
  glow += c * COLD * 1.3 * exp(-vPos.y * 1.5) * wall;
  shine = .06 + .5 * glass * (1. - quiet);
} else if (m == 69) {
  vec2 q = vPos.xz;
  c = vec3(.105, .11, .115) * (.55 + .8 * noise(q * 9.)) * (.8 + .4 * hash(floor(q * 60.)));
  c *= abs(vOwnN.y) > .5 ? 1. : .45;
  shine = .35;
  tight = 24.;
}
`;

export const see = `
if (m == 67) {
  float a = atan(vOwn.z, vOwn.x), h = vOwn.y, id = vMore.z;
  float jet = noise(vec2(a * 9. + id * 7., h * 1.2)) * .6 + .4 * noise(vec2(a * 26., h * 3. - id * 20.));
  float k = smoothstep(h * .75 + .12, h * .75 + .30, jet) * (1. - h * .55) * vMore.x;
  o = vec4(mist(COLD * (.35 + .8 * jet), vPos) * k, k * .55);
  return;
}
if (m == 68) {
  float k = vMore.x;
  if (vMore.y > .5) {
    k *= pow(max(1. + vOwn.y, 0.), 1.4) * .5 * (.6 + .6 * noise(vPos.xy * 1.2 + uT * .3)) * pow(face, 1.5);
    o = vec4(COLD * k, 0.);
    return;
  }
  float d = length(vOwn.xy);
  k *= pow(max(1. - d, 0.), 1.5) * (.55 + .8 * fbm(vOwn.xy * 2.6 + vMore.z * 4. + uT * .03));
  o = vec4(vec3(.52, .60, .64) * k, k * .25);
  return;
}
`;
