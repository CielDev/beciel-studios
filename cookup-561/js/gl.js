const VERT = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

export function open(cv) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  gl.par = gl.getExtension('KHR_parallel_shader_compile');
  // 8 bit trails leave grey stains that never fade out
  gl.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.empty = gl.createVertexArray();
  gl.bindVertexArray(gl.empty);
  return gl;
}

export function build(gl, name, frag, vert = VERT) {
  const id = gl.createProgram();
  const sh = [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].map(([type, code]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(id, s);
    return s;
  });
  gl.linkProgram(id);
  return { id, sh, name, ok: false, loc: {} };
}

// asking for LINK_STATUS too early blocks the page until the driver is done
export function ready(gl, pr) {
  if (pr.ok) return true;
  if (gl.par && !gl.getProgramParameter(pr.id, gl.par.COMPLETION_STATUS_KHR)) return false;
  if (!gl.getProgramParameter(pr.id, gl.LINK_STATUS)) {
    throw new Error(pr.name + ': ' + pr.sh.map(s => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(pr.id));
  }
  return pr.ok = true;
}

export function target(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.half ? gl.RGBA16F : gl.RGBA8, w, h);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h };
}

export function drop(gl, t) {
  gl.deleteTexture(t.tex);
  gl.deleteFramebuffer(t.fb);
}

export function picture(gl, img, grey) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.R8 : gl.RGBA8, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

// the lyrics go up again on every word, so this one keeps its texture
export function upload(gl, tex, cv) {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
}

export function draw(gl, pr, out, vals, texs = {}) {
  const w = out ? out.w : gl.drawingBufferWidth, h = out ? out.h : gl.drawingBufferHeight;
  gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null);
  gl.viewport(0, 0, w, h);
  gl.useProgram(pr.id);
  const at = n => n in pr.loc ? pr.loc[n] : pr.loc[n] = gl.getUniformLocation(pr.id, n);

  gl.uniform2f(at('uRes'), w, h);
  for (const k in vals) {
    const v = vals[k];
    if (Array.isArray(v)) v.length > 2 ? gl.uniform4fv(at(k), v) : gl.uniform2f(at(k), v[0], v[1]);
    else gl.uniform1f(at(k), v);
  }
  let unit = 0;
  for (const k in texs) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texs[k]);
    gl.uniform1i(at(k), unit++);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
