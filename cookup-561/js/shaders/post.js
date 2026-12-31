import common from './common.js';

export default common + `
uniform sampler2D uPic;
uniform vec2 uTube, uPicRes, uAt, uSpan;
uniform float uPaint, uTwice, uBreak, uSlam, uDark, uPop, uSeed, uGlint, uGlare;

vec3 pic(vec2 uv) {
  vec3 c = texture(uPic, uv).rgb;
  if (uTwice > 0.) {
    // the second one drifts by itself, like when your eyes stop agreeing. it stays dark and
    // behind the letters, with both the same nobody could read it
    vec2 off = vec2(.034 + .008 * sin(uT * 2.3), .046 + .005 * sin(uT * 1.7));
    float front = smoothstep(.55, .85, texture(uPic, uv).a);
    // only the letters, with the two of them on screen it was a crowd
    vec4 two = texture(uPic, uv - off * uTwice);
    vec3 far = two.rgb * .42 * smoothstep(.5, .8, two.a);
    c = mix(c, max(c, far), uTwice * (1. - front));
  }
  return c;
}

float lum(vec2 uv) { return dot(texture(uPic, uv).rgb, vec3(.4, .45, .3)); }

float star(vec2 p, float size) {
  p = abs(p) / size;
  return exp(-p.x * 26.) * exp(-p.y * 3.4) + exp(-p.y * 26.) * exp(-p.x * 3.4) + .5 * exp(-dot(p, p) * 22.);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  // off is off, no grain and no logo
  if (uTube.x <= 0. || uTube.y <= 0.) {
    o = vec4(0., 0., 0., 1.);
    return;
  }
  vec2 c = (uv - .5) / uTube;
  float rr = dot(c, c);
  uv = .5 + c * (.965 + .11 * rr) * (1. - uSlam * .09);
  vec2 frame = smoothstep(vec2(0.), vec2(.006), uv) * smoothstep(vec2(0.), vec2(.006), 1. - uv);

  float lost = 0.;
  if (uBreak > 0.) {
    float row = floor(uv.y * 17. + 3. * hash(vec2(floor(uv.y * 5.), uBreak * 50.)));
    float h = hash(vec2(row, uBreak * 90.));
    uv.x = fract(uv.x + (h - .5) * step(.35, h) * .55);
    lost = step(.62, hash(vec2(row, uBreak * 70.)));
  }

  vec2 fr = c * (.0015 + .003 * uPaint + .010 * rr + .012 * uSlam + .003 * uBass * uPaint);
  vec3 col = vec3(pic(uv + fr).r, pic(uv).g, pic(uv - fr).b);

  // letters bring their own light, the relief on top makes them noisy
  float body = uPaint * (1. - .85 * texture(uPic, uv).a);
  if (uPaint > 0.) {
    vec2 e = 1.6 / uPicRes;
    float a = lum(uv);
    vec2 g = vec2(lum(uv + vec2(e.x, 0.)) - a, lum(uv + vec2(0., e.y)) - a);
    vec3 n = normalize(vec3(-g * 4.5, 1.));
    float wet = pow(max(dot(n, normalize(vec3(-.45, .6, .75))), 0.), 26.);
    col *= 1. + (n.x * -.3 + n.y * .4) * body;
    col += (col * 1.3 + .02) * wet * body * .35;
  }

  // glints on the big words. added here because in the trails they left a tail like a rocket
  if (uGlint > 0. && uSpan.y > .021) {
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      vec2 at = uAt + uSpan * vec2(hash(vec2(uSeed, f)) * 1.7 - .85, .45 + .4 * hash(vec2(f, uSeed)));
      float tw = pow(.5 + .5 * sin(uT * (2.1 + f) + f * 2.4 + uSeed), 6.) + uPop * .8 + uKick * .35;
      col += vec3(.95, .97, .95) * star((uv - at) * vec2(uRes.x / uRes.y, 1.), .032 + .018 * f) * min(tw, 1.) * .9 * uGlint;
    }
  }

  col *= (1. - uDark) * (1. + uSlam * 1.1);
  if (uBreak > 0.) col *= .65 - .6 * lost;
  col = col / (1. + max(max(col.r, col.g), col.b) * .28) * 1.18;

  float line = .5 + .5 * sin(gl_FragCoord.y * 6.2832 / max(3., floor(uRes.y / 300.)));
  col *= 1. - mix(.05, .13, uPaint) * line;
  col *= 1. - .035 * smoothstep(.12, 0., abs(fract(uv.y + uT * .06) - .5));
  float grain = hash(gl_FragCoord.xy + fract(uT * 7.13) * 511.) - .5;
  col += grain * (.035 + .02 * uPaint + .06 * sqrt(max(col.g, 0.)));
  col *= smoothstep(.62 - .08 * uPaint, .16 - .08 * uPaint, rr) * .9 + .1;
  col = mix(col, vec3(.88, .95, 1.), uGlare);
  o = vec4(max(col, 0.) * frame.x * frame.y, 1.);
}
`;
