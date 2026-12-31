export const head = `
// where a drawing is in the sheet, from the top
float drawing(vec2 q, vec4 at) {
  q = vec2(q.x, 1. - q.y);
  return texture(u_dibujos, at.xy + clamp(q, .01, .99) * at.zw).r;
}
vec4 wideWord(float id) {
  return id < 1. ? vec4(0., .5, .5, .125) : id < 2. ? vec4(0., .625, .25, .125) : id < 3. ? vec4(.5, .5, .5, .125) : vec4(.25 * (id - 2.), .625, .25, .125);
}`;

export const mats = `
  if (m == 30) {
    c = vMore.y < .25 ? vec3(.36, .235, .265) : vMore.y < .75 ? vec3(.30, .31, .315) : vec3(.29, .265, .345);
    // pressed powder, with darker dots in it
    c *= .78 + .30 * noise(vOwn.xy * 40.) - .35 * step(.86, noise(vOwn.xy * 26. + vOwn.z * 9. + vMore.z * 7.));
    if (abs(vOwnN.z) > .45) {
      vec2 q = vOwn.xy / 1.5 * vec2(-sign(vOwn.z), 1.) + .5;
      vec4 at = vec4(floor(vMore.x + .5) * .25, .75, .25, .25);
      float h = drawing(q, at), e = .025;
      vec2 g = vec2(drawing(q + vec2(e, 0.), at) - h, drawing(q + vec2(0., e), at) - h);
      vec3 ax = normalize(dFdx(vPos)), ay = normalize(dFdy(vPos));
      float hx = dFdx(h), hy = dFdy(h);
      n = normalize(n - (ax * hx + ay * hy) * 2.2);
      c *= 1. - .62 * smoothstep(.10, .5, length(g)) + .12 * h;
    }
    shine = .22;
    tight = 14.;
  } else if (m == 31) {
    vec2 q = vOwn.xy;
    float id = floor(vMore.y + .5), flick = step(.12, noise(vec2(uT * 9., vMore.z * 31.))) * (.75 + .25 * step(.3, hash(vec2(floor(uT * 13.), vMore.z))));
    c = vec3(.03);
    shine = .4;
    if (id > 6.5) {
      // cans, five by four, a couple sold out
      q = (q - vec2(0., 1.36)) / vec2(.43, .50);
      vec2 g = (q * .5 + .5) * vec2(6., 4.), id2 = floor(g), f = fract(g);
      float can = smoothstep(.16, .22, f.x) * smoothstep(.84, .78, f.x) * smoothstep(.16, .20, f.y) * smoothstep(.90, .86, f.y), round_ = .45 + .55 * sin(clamp((f.x - .16) / .68, 0., 1.) * 3.14);
      vec3 paint = mix(vec3(.62, .70, .73), vec3(.62, .34, .42), step(.72, hash(id2 + vMore.z))) * (.45 + .55 * hash(id2 + 3.));
      paint *= 1. - .5 * step(abs(f.y - .5), .12);
      glow = mix(vec3(.20, .24, .26), paint * round_, can * step(.08, hash(id2 + 9.)));
      glow += vec3(.75, .84, .88) * smoothstep(.10, .04, f.y) * step(.25, f.x) * step(f.x, .75) + vec3(.3, .35, .37) * smoothstep(.94, 1., f.y);
      glow *= vMore.x * flick;
    } else {
      bool wide = abs(vOwn.z) < .14;
      vec2 w = wide ? q / vec2(1.6, .4) : q / vec2(.5, 2.);
      if (vOwnN.z > 0.) w.x = -w.x;
      w = w * .5 + .5;
      float word = wide ? drawing(w, wideWord(id)) : drawing(w, vec4(id * .125, 0., .125, .5));
      float letter = floor(w.y * 4.), dead = step(.24, hash(vec2(letter, vMore.z * 13.)));
      vec2 rim = min(w, 1. - w) * (wide ? vec2(4., 1.) : vec2(1., 4.));
      float line = smoothstep(.035, .05, min(rim.x, rim.y)) * smoothstep(.09, .075, min(rim.x, rim.y));
      vec3 tone = mix(vec3(.72, .82, .86), vec3(.80, .46, .56), step(.6, hash(vec2(vMore.z, 5.))));
      glow = tone * vMore.x * (word * mix(.12, 1., dead) * flick + line * .5 * flick + .05);
      c = vec3(.05) * (.4 + dirt) + word * .10;
    }
  } else if (m == 32) {
    vec2 q = vOwn.xy * .5 + .5;
    bool back = dot(vNor, v) < 0.;
    bool bit = vMore.w > 1.95;
    // a loose square carries whatever bit of the drawing it was
    if (bit) q = (floor(vec2(hash(vec2(vMore.z, 1.)), hash(vec2(vMore.z, 2.))) * 10.) + q) / 10.;
    vec2 f = abs(fract(q * 10.) - .5);
    float cut_ = max(f.x, f.y), hole = smoothstep(.40, .46, cut_) * step(.5, fract((f.x > f.y ? q.y : q.x) * 70.));
    if (!bit && hole > .6) discard;
    vec4 at = vMore.y > .5 ? vec4(.75, .25, .25, .25) : vec4(.75, 0., .25, .25);
    float big = drawing(q, at), small = drawing(fract(q * 10.), at);
    c = vec3(.35, .345, .34);
    c = mix(c, vec3(.27, .165, .20), .75 * smoothstep(.15, .85, fbm(q * 3. + vMore.z)));
    c = mix(c, vec3(.055, .055, .065), big * .92);
    c = mix(c, mix(vec3(.30, .20, .24), vec3(.12, .11, .14), 1. - big), small * .55);
    if (back) c = vec3(.24, .235, .235);
    c *= .9 + .15 * noise(q * 90.);
    glow = c * COLD * .10;
    shine = .04;
  } else if (m == 33) {
    float id = floor(vMore.y + .5);
    bool cloth = vMore.x > .5;
    vec2 q = cloth ? vec2(vOwn.x * .5 + .5, (vOwn.y + 1.) / .98) : vec2(vOwn.x / 1.04, (vOwn.y + .9) / 1.6) + vec2(.5, 0.);
    if (vOwnN.z > 0.) q.x = 1. - q.x;
    if (cloth) {
      c = vec3(.055, .058, .066) * (.6 + .7 * noise(vOwn.xy * vec2(60., 8.)));
      vec2 w = vec2((q.x - .5) * (id < 1. || id == 2. ? 1.15 : 2.3) + .5, (q.y - .14) / .66);
      c = mix(c, vec3(.21, .21, .205), drawing(w, wideWord(id)) * step(.02, min(min(w.x, w.y), min(1. - w.x, 1. - w.y))));
    } else {
      // brocade
      vec2 g = fract(vOwn.xy * 7. + vec2(.5 * floor(vOwn.y * 7.), 0.)) - .5;
      c = mix(vec3(.21, .125, .15), vec3(.10, .10, .115), step(.5, hash(vec2(vMore.z, 3.))));
      c *= .75 + .6 * smoothstep(.05, .0, abs(length(g) - .32));
      vec2 w = (vOwn.xy - vec2(0., -.18)) / vec2(.24, .55) * .5 + .5;
      if (vOwnN.z > 0.) w.x = 1. - w.x;
      if (abs(vOwnN.z) > .5 && w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) c = mix(vec3(.33, .32, .31), vec3(.04), drawing(vec2(w.x, w.y), vec4(id * .125, 0., .125, .5)));
      if (vOwn.y > .64) c = vec3(.36, .35, .34);
    }
    shine = .16;
  } else if (m == 34) {
    if (vOwn.z < -.03) {
      c = mix(vec3(.33, .325, .32), vec3(.33, .21, .24), vMore.y);
      shine = .95;
      tight = 70.;
    } else {
      n = normalize(n + .10 * vec3(sin(vOwn.x * 90.), sin(vOwn.y * 90.), 0.));
      r = reflect(-v, n);
      c = vec3(.15, .155, .16);
      shine = .7;
      metal = .6;
    }
  }`;

export const see = ``;
