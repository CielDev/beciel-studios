const FULL = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
}`;

export function start(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  gl.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.none = gl.createVertexArray();
  return gl;
}

export function program(gl, frag, vert = FULL) {
  const id = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(id, s);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getAttachedShaders(id).map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(id));
  }
  return { id, loc: {} };
}

// numbers, lists and textures ({ tex }), each one goes the way it should
export function set(gl, pr, all) {
  gl.useProgram(pr.id);
  let unit = 0;
  for (const k in all) {
    const v = all[k], at = k in pr.loc ? pr.loc[k] : pr.loc[k] = gl.getUniformLocation(pr.id, k);
    if (v.tex) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, v.tex);
      gl.uniform1i(at, unit++);
    } else if (v.length === 16) gl.uniformMatrix4fv(at, false, v);
    else if (v.length) gl['uniform' + v.length + 'fv'](at, v);
    else gl.uniform1f(at, v);
  }
}

export function full(gl, pr, out, all) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.thick || out.fb : null);
  const w = out ? out.w : gl.canvas.width, h = out ? out.h : gl.canvas.height;
  gl.viewport(0, 0, w, h);
  set(gl, pr, { ...all, uRes: [w, h] });
  gl.bindVertexArray(gl.none);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function look(gl, min, mag = gl.LINEAR) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
}

export function target(gl, w, h, { many = 0, depth } = {}) {
  const t = { w, h, tex: gl.createTexture(), fb: gl.createFramebuffer(), bufs: [] }, fmt = gl.half ? gl.RGBA16F : gl.RGBA8;
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, fmt, w, h);
  look(gl, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  const buf = (kind, slot) => {
    const b = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, b);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, kind, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, b);
    t.bufs.push(b);
  };
  if (many) {
    t.thick = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.thick);
    buf(fmt, gl.COLOR_ATTACHMENT0);
  }
  if (depth) buf(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
  return t;
}

export function drop(gl, t) {
  gl.deleteTexture(t.tex);
  t.bufs.forEach(b => gl.deleteRenderbuffer(b));
  [t.fb, t.thick].forEach(f => f && gl.deleteFramebuffer(f));
}

export function mips(gl, t) {
  if (t.thick) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.thick);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.fb);
    gl.blitFramebuffer(0, 0, t.w, t.h, 0, 0, t.w, t.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.generateMipmap(gl.TEXTURE_2D);
}

export function picture(gl, img, crisp) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
  if (!crisp) gl.generateMipmap(gl.TEXTURE_2D);
  look(gl, crisp ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR, crisp ? gl.NEAREST : gl.LINEAR);
  return { tex };
}

export function again(gl, t, img) {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
}

// point, normal, uv, shade, and how much the thumb pulls (2)
export function mesh(gl, { v, i }) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  let from = 0;
  [3, 3, 2, 3].forEach((n, k) => {
    gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k, n, gl.FLOAT, false, 44, from);
    from += n * 4;
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(i), gl.STATIC_DRAW);
  return { vao, n: i.length };
}
