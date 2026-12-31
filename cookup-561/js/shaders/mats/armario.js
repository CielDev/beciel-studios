export const head = `
bool armEs(float p) { return abs(vMat - floor(vMat + .5) - p) < .04; }

vec3 armBulto(vec3 n, float h) {
  vec3 a = dFdx(vPos), b = dFdy(vPos), p = cross(b, n), q = cross(n, a);
  float d = dot(a, p);
  return normalize(abs(d) * n - sign(d) * (dFdx(h) * p + dFdy(h) * q));
}

// waves on waves, the lower ones go in front
float armOlas(vec2 q) {
  float k = floor(q.y * 4.), d = 1.;
  for (int j = 1; j >= 0; j--) {
    float row = k - float(j);
    vec2 w = vec2(fract(q.x + mod(row, 2.) * .5) - .5, q.y - row * .25);
    d = length(w);
    if (d < .5) break;
  }
  float w = fwidth(q.y) * 5.;
  return mix(smoothstep(.22 + w, .22 - w, abs(fract(d * 7.) - .5)), .4, smoothstep(.25, .7, w));
}

float armArruga(vec2 q) {
  return abs(noise(q * vec2(9., 5.)) - .5) * .8 + abs(noise(q * vec2(23., 13.) + 4.) - .5) * .35;
}
`;

export const mats = `
  if (m > 74 && m < 80) {
    bool in_ = dot(vNor, v) < 0.;
    vec2 q = vOwn.xy + vec2(vOwn.z * .7 + vMore.z * 3., 0.);
    float rim = pow(1. - face, 2.6) * (.30 + .70 * smoothstep(-.3, .7, n.y)), back = .32;
    if (m == 75) {
      if (armEs(.4)) {
        // patches, sewn on by hand
        float d = texture(u_dibujos, vUV).r;
        vec2 e = abs(fract(vUV * 4.) - .5);
        float out_ = length(e);
        if (out_ > .5) discard;
        float sew = smoothstep(.02, .0, abs(out_ - .455)) * step(.35, fract(atan(e.y, e.x) * 14.));
        c = mix(vec3(.07, .075, .08), vec3(.40, .41, .40), max(smoothstep(.45, .6, d) * step(out_, .44), sew)) * (.75 + .35 * step(.5, fract((vOwn.x + vOwn.y) * 260.)));
        shine = .08;
        back = .1;
      } else {
        float h = armArruga(q);
        n = armBulto(n, h * (armEs(.0) ? .020 : .007));
        r = reflect(-v, n);
        c = mix(vec3(.026, .028, .032), vec3(.062, .057, .060), step(.82, vMore.x)) * (.6 + .8 * dirt);
        c += .035 * smoothstep(.55, .75, dirt) * smoothstep(.12, .0, h);
        if (armEs(.2)) c *= 1.8;
        shine = armEs(.3) ? .62 : .42;
        tight = armEs(.3) ? 30. : 20.;
        metal = armEs(.3) ? 1. : 0.;
        glow = around(r) * .20;
        back = .42;
      }
    } else if (m == 76) {
      vec3 lila = mix(vec3(.150, .135, .172), vec3(.125, .138, .150), step(.5, vMore.x)), pale = vec3(.27, .275, .285);
      if (armEs(-.4) || armEs(-.3)) {
        c = armEs(-.4) ? lila : pale;
        n = armBulto(n, (noise(q * vec2(16., 7.)) + .4 * noise(q * vec2(40., 15.))) * .010);
        r = reflect(-v, n);
        // satin only shines across the thread
        float sheen = pow(max(0., 1. - abs(dot(n, normalize(v + vec3(.25, .9, 0.))) - .75) * 2.2), 3.);
        c *= .34 + 1.1 * sheen;
        vec2 e = vOwn.xy + vec2(0., .085);
        if (armEs(-.4) && vOwn.z > 0. && abs(e.x) < .11 && abs(e.y) < .055) c = mix(c, vec3(.42, .42, .43), smoothstep(.3, .6, texture(u_dibujos, vec2(.875, .376) - e * .85).r));
        shine = .42;
        tight = 9.;
        metal = 1.;
      } else if (armEs(-.2)) {
        float rib = sin(vUV.x * 520.) * .5 + .5, band = step(.30, vUV.y) * step(vUV.y, .44) + step(.58, vUV.y) * step(vUV.y, .72);
        c = mix(vec3(.05, .052, .058), pale, band) * (.45 + .75 * rib);
        shine = .06;
      } else {
        // each colour is stitched its own way
        float th = armEs(.4) ? .5 : sin((vUV.x * (armEs(.0) ? 260. : 150.) + vUV.y * 9.)) * .5 + .5;
        c = armEs(.4) ? vec3(.022, .022, .028) : armEs(.2) ? vec3(.33, .185, .225) : armEs(.1) ? vec3(.24, .235, .265) : armEs(.3) ? vec3(.44, .44, .43) : vec3(.30, .315, .325);
        if (armEs(.0)) {
          vec2 g = vec2(vUV.x * 62., vUV.y * 4.6);
          g.x += mod(floor(g.y), 2.) * .5;
          vec2 f = fract(g) - .5;
          c *= mix(1.25, .30, smoothstep(.30, .52, length(f * vec2(1., .9) + vec2(.18, 0.))));
          if (vUV.y < .28) c = vec3(.42, .40, .39) * (.35 + .75 * smoothstep(.0, .35, fract(vUV.x * 62.)));
        }
        c *= .72 + .5 * th;
        n = armBulto(n, th * .0006 + (.5 - abs(vUV.y - .5)) * .002);
        r = reflect(-v, n);
        shine = armEs(.4) ? .03 : .22;
        tight = 8.;
      }
      back = .26;
    } else if (m == 77) {
      c = vec3(.030, .032, .042);
      shine = .16;
      tight = 10.;
      if (armEs(.0)) {
        float low = smoothstep(-.62, -1.25, vOwn.y) + smoothstep(-.12, -.52, vOwn.y) * step(.31, abs(vOwn.x));
        c = mix(c, vec3(.27, .28, .30), armOlas(vOwn.xy * 9.) * (.10 + .80 * min(low, 1.)) * .8);
      } else if (armEs(.1)) {
        vec2 g = abs(fract(vOwn.xy * 15. + .5) - .5);
        c = mix(vec3(.17, .165, .185), vec3(.33, .33, .34), smoothstep(.04, .0, abs(g.x + g.y - .32)) + smoothstep(.10, .06, g.x + g.y));
        shine = .30;
      } else if (armEs(.2)) c = vec3(.095, .098, .115);
      else if (armEs(.3)) c = vec3(.30, .30, .295);
      else c = vec3(.34, .185, .225) * (.6 + .5 * step(.5, fract((vOwn.x + vOwn.y) * 90.)));
      c *= .75 + .45 * noise(q * vec2(60., 260.));
      if (in_ && armEs(.0)) c = vec3(.40, .21, .26);
      back = .30;
    } else if (m == 78) {
      float lock = noise(q * vec2(22., 9.)), own = (vMat - 78.) / .7 + .5;
      c = mix(vec3(.21, .20, .19), vec3(.10, .10, .105), step(.6, vMore.x)) * (.24 + 1.0 * vUV.y) * (.55 + .8 * own) * (.55 + .8 * lock);
      shine = .02;
      back = .20 * vUV.y;
      in_ = false;
    } else {
      if (armEs(.0)) {
        float roll = abs(sin(vUV.y * 18.85));
        c = mix(vec3(.21, .22, .23), vec3(.060, .064, .070), step(.45, vMore.x)) * (.45 + .65 * smoothstep(.0, .5, roll));
        n = armBulto(n, noise(q * vec2(34., 9.)) * .012 * (1.2 - roll) + noise(q * vec2(12., 10.)) * .006);
        r = reflect(-v, n);
        shine = .40;
        tight = 16.;
        metal = 1.;
      } else if (armEs(.1)) {
        c = mix(vec3(.165, .160, .150), vec3(.085, .090, .098), step(.6, vMore.x)) * (.70 + .35 * step(.5, fract((vOwn.x - vOwn.y) * 95.))) * (.7 + .5 * dirt);
        n = armBulto(n, noise(q * vec2(11., 5.)) * .010);
        r = reflect(-v, n);
        shine = .10;
        tight = 8.;
      } else if (armEs(.2)) c = mix(vec3(.05), vec3(.38, .22, .26), smoothstep(.45, .6, texture(u_dibujos, vUV).r));
      else if (armEs(.3)) {
        c = vec3(.27, .235, .195) * (.5 + .7 * noise(vOwn.xz * vec2(160., 9.) + vMore.z)) * (vPos.y < .07 ? .5 : 1.);
        shine = .22;
      } else {
        c = vec3(.095, .088, .092) * (.7 + .5 * dirt);
        shine = .15;
      }
      back = .28;
    }
    if (m > 75) c *= .62;
    if (in_) {
      c *= .22;
      shine = metal = 0.;
      glow = vec3(0.);
    } else glow += COLD * rim * back * (1. + .6 * uKick);
  }
`;

export const see = `
  if (m == 79 && armEs(.4)) {
    // a bit of light in the fog round the bulbs
    float d = length(vOwn.xy);
    o = vec4(COLD * vMore.x * (.55 * pow(max(0., 1. - d), 2.5) + .9 * exp(-d * d * 70.)), 0.);
    return;
  }
`;
