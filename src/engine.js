// STRIKE ZONE — the renderer. Raw WebGL2, no libraries, every texture is generated on the graphics card at start-up.
'use strict';
const cv = document.getElementById('gl'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const $ = id => document.getElementById(id);
if (!gl) document.body.innerHTML = '<p style="padding:40px;font:18px Arial;color:#fff">This game needs WebGL 2. Turn on hardware acceleration in the browser settings and reload.</p>';
// phones and tablets get touch controls and lighter scenery. The game always works in landscape: held upright, everything is drawn a quarter turn round
const PHONE = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0, VIEW = { w: 0, h: 0, turned: false, low: false, dpr: 1 };
let LITE = false;   // true while the map is being built on a phone: fewer corners on leaves, rocks and boxes. Walls and cover stay the same
function measureView() {
    const w = innerWidth, h = innerHeight, H = document.documentElement, S = H.style; VIEW.turned = PHONE && h > w; VIEW.w = VIEW.turned ? h : w; VIEW.h = VIEW.turned ? w : h; VIEW.low = PHONE && VIEW.h < 560; VIEW.dpr = Math.min(devicePixelRatio || 1, 2);
    S.setProperty('--vw', VIEW.w / 100 + 'px'); S.setProperty('--vh', VIEW.h / 100 + 'px'); H.classList.toggle('phone', PHONE); H.classList.toggle('low', VIEW.low); H.classList.toggle('turned', VIEW.turned); H.classList.toggle('slim', VIEW.low && VIEW.w < 740); for (const n of [860, 760, 700, 640]) H.classList.toggle('h' + n, VIEW.h <= n);
}
measureView();
const HDR = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')), ANISO = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('OES_texture_float_linear');

// ================================================================ maths
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lin = c => c.map(v => Math.pow(v, 2.2));                    // colours are written like on a colour picker, the shader wants linear light
function persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), r = 1 / (n - fa); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + fa) * r, -1, 0, 0, 2 * n * fa * r, 0]; }
function mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + i] * b[j * 4 + k]; o[j * 4 + i] = s; } return o; }
function basis(yaw, pitch) { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return { r: [cy, 0, sy], u: [-sy * sp, cp, cy * sp], f: [sy * cp, sp, -cy * cp] }; }
function viewOf(o, { r, u, f }) { return [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, o), -dot(u, o), dot(f, o), 1]; }
function ortho(o, f, hw, hh, n, fa) { const r = norm(cross(f, Math.abs(f[1]) > .95 ? [0, 0, 1] : [0, 1, 0])), u = cross(r, f); const v = viewOf(o, { r, u, f }); return mul([1 / hw, 0, 0, 0, 0, 1 / hh, 0, 0, 0, 0, -2 / (fa - n), 0, 0, 0, -(fa + n) / (fa - n), 1], v); }
// a place and direction for a model: right, up, forward, origin
const mat = (r, u, f, o, s = 1) => new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, u[0] * s, u[1] * s, u[2] * s, 0, f[0] * s, f[1] * s, f[2] * s, 0, o[0], o[1], o[2], 1]);
const matB = (B, o, s = 1) => mat(B.r, B.u, B.f, o, s);
const xf = (M, p) => [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]];
const xd = (M, p) => [M[0] * p[0] + M[4] * p[1] + M[8] * p[2], M[1] * p[0] + M[5] * p[1] + M[9] * p[2], M[2] * p[0] + M[6] * p[1] + M[10] * p[2]];
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz); return mat([c * e + d * b * f, a * f, -d * e + c * b * f], [-c * f + d * b * e, a * e, d * f + c * b * e], [d * a, -b, c * a], [x, y, z], s); };
function seeded(s) { return (a = 1, b) => { s = (s * 1664525 + 1013904223) >>> 0; const v = s / 4294967296; return b === undefined ? v * a : a + v * (b - a); }; }

// ================================================================ shape builder: rounded boxes, tubes, cut-out profiles and smooth body shapes
class Geo {
    constructor() { this.d = []; this.c = [1, 1, 1]; this.m = 0; this.T = null; this.st = []; }
    mat(c, m = 0) { this.c = lin(c); this.m = m; return this; }
    push(M) { this.st.push(this.T); this.T = this.T ? mul(this.T, M) : M; return this; } pop() { this.T = this.st.pop(); return this; }
    v(p, n) { if (this.T) { p = xf(this.T, p); n = norm(xd(this.T, n)); } this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], this.c[0], this.c[1], this.c[2], this.m); }
    // triangle; the winding is fixed up to match the normal
    tri(a, b, c, na, nb = na, nc = na) { if (dot(cross(sub(b, a), sub(c, a)), na) < 0) { this.v(a, na); this.v(c, nc); this.v(b, nb); } else { this.v(a, na); this.v(b, nb); this.v(c, nc); } return this; }
    quad(a, b, c, d, n) { this.tri(a, b, c, n); this.tri(a, c, d, n); return this; }
    box(x, y, z, w, h, l, b = 0) {
        if (LITE && b < .035) b = 0; const H = [w / 2, h / 2, l / 2], C = [x, y, z]; b = Math.min(b, H[0] * .9, H[1] * .9, H[2] * .9); const P = (s, k) => [0, 1, 2].map(i => C[i] + s[i] * (H[i] - (b && i !== k ? b : 0)));
        for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const i = (k + 1) % 3, j = (k + 2) % 3, q = (a, c) => { const v = [0, 0, 0]; v[k] = s; v[i] = a; v[j] = c; return P(v, k); }, n = [0, 0, 0]; n[k] = s; this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), n); }
        if (!b) return this;
        for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const a of [-1, 1]) for (const c of [-1, 1]) { const v = (e, on) => { const s = [0, 0, 0]; s[k] = e; s[i] = a; s[j] = c; return P(s, on); }, n = [0, 0, 0]; n[i] = a * .707; n[j] = c * .707; const f = (e, on) => { const p = v(e, on); p[k] = C[k] + e * (H[k] - b); return p; }; this.quad(f(-1, i), f(1, i), f(1, j), f(-1, j), n); } }
        for (const a of [-1, 1]) for (const c of [-1, 1]) for (const e of [-1, 1]) { const s = [a, c, e]; this.tri(P(s, 0), P(s, 1), P(s, 2), [a * .577, c * .577, e * .577]); } return this;
    }
    // tube or cone from a to b
    cyl(a, b, r0, r1 = r0, n = 14, caps = true) {
        if (LITE) n = Math.max(5, Math.round(n * .65));
        const d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s), k = (r0 - r1) / (len(sub(b, a)) || 1), R = i => { const q = i / n * Math.PI * 2; return add([s[0] * Math.cos(q), s[1] * Math.cos(q), s[2] * Math.cos(q)], t, Math.sin(q)); };
        for (let i = 0; i < n; i++) { const u = R(i), w = R(i + 1), nu = norm(add(u, d, k)), nw = norm(add(w, d, k)), p0 = add(a, u, r0), p1 = add(a, w, r0), q0 = add(b, u, r1), q1 = add(b, w, r1); if (r0 > 0) this.tri(p0, p1, q1, nu, nw, nw); if (r1 > 0) this.tri(p0, q1, q0, nu, nw, nu); if (caps && r0 > 0) this.tri(a, p0, p1, [-d[0], -d[1], -d[2]]); if (caps && r1 > 0) this.tri(b, q0, q1, d); } return this;
    }
    // flat outline [[z, y], …] pushed out to width w with a soft edge
    prof(pts, w, b = .004, x = 0) {
        let A = 0; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) pts = [...pts].reverse(); b = Math.min(b, w * .45);
        const en = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
        const ins = pts.map((p, i) => { const a = en[(i + n - 1) % n], c = en[i], mx = a[0] + c[0], my = a[1] + c[1], k = Math.min(2.2, 2 / Math.max(.25, mx * mx + my * my)); return [p[0] - mx * k * b, p[1] - my * k * b]; });
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = en[i], h = w / 2; this.quad([x - h + b, pts[i][1], pts[i][0]], [x + h - b, pts[i][1], pts[i][0]], [x + h - b, pts[j][1], pts[j][0]], [x - h + b, pts[j][1], pts[j][0]], [0, e[1], e[0]]); for (const s of [-1, 1]) this.quad([x + s * (h - b), pts[i][1], pts[i][0]], [x + s * (h - b), pts[j][1], pts[j][0]], [x + s * h, ins[j][1], ins[j][0]], [x + s * h, ins[i][1], ins[i][0]], norm([s, e[1], e[0]])); }
        const ear = ins.map((_, i) => i), P2 = i => ins[i], cr = (a, c, e) => (c[0] - a[0]) * (e[1] - a[1]) - (c[1] - a[1]) * (e[0] - a[0]); let guard = 0;
        while (ear.length > 2 && guard++ < 400) { let cut = false; for (let i = 0; i < ear.length; i++) { const ia = ear[(i + ear.length - 1) % ear.length], ib = ear[i], ic = ear[(i + 1) % ear.length], a = P2(ia), c = P2(ib), e = P2(ic); if (cr(a, c, e) <= 1e-12 && ear.length > 3) continue; if (ear.some(q => q !== ia && q !== ib && q !== ic && cr(a, c, P2(q)) > 0 && cr(c, e, P2(q)) > 0 && cr(e, a, P2(q)) > 0)) continue; for (const s of [-1, 1]) this.tri([x + s * w / 2, a[1], a[0]], [x + s * w / 2, c[1], c[0]], [x + s * w / 2, e[1], e[0]], [s, 0, 0]); ear.splice(i, 1); cut = true; break; } if (!cut) ear.splice(0, 1); } return this;
    }
    // smooth tube of rings [y, half-width, half-depth, x, z, squareness]
    loft(rings, n = 12, caps = true) {
        const P = rings.map(([y, a, c, x = 0, z = 0, p = 2]) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, C = Math.cos(t), S = Math.sin(t), e = 2 / p; return [x + a * Math.sign(C) * Math.abs(C) ** e, y, z + c * Math.sign(S) * Math.abs(S) ** e]; }));
        const cen = rings.map(([y, , , x = 0, z = 0]) => [x, y, z]), N = P.map((r, j) => r.map((p, i) => { const du = sub(r[(i + 1) % n], r[(i + n - 1) % n]), dv = sub(P[Math.min(j + 1, P.length - 1)][i], P[Math.max(j - 1, 0)][i]); let m = norm(cross(du, dv)); if (dot(m, sub(p, cen[j])) < 0) m = [-m[0], -m[1], -m[2]]; return m; }));
        for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.tri(P[j][i], P[j][k], P[j + 1][k], N[j][i], N[j][k], N[j + 1][k]); this.tri(P[j][i], P[j + 1][k], P[j + 1][i], N[j][i], N[j + 1][k], N[j + 1][i]); }
        if (caps) for (const [j, s] of [[0, Math.sign(rings[0][0] - rings[1][0]) || -1], [P.length - 1, Math.sign(rings[P.length - 1][0] - rings[0][0]) || 1]]) for (let i = 0; i < n; i++) this.tri(cen[j], P[j][i], P[j][(i + 1) % n], [0, s, 0]); return this;
    }
    ball(x, y, z, a, b = a, c = a, n = 12, from = -1, to = 1) { if (LITE) n = Math.max(6, Math.round(n * .7 / 2) * 2); const R = []; for (let i = 0; i <= n / 2; i++) { const t = lerp(Math.asin(from), Math.asin(to), i / (n / 2)); R.push([y + Math.sin(t) * b, Math.cos(t) * a + 1e-4, Math.cos(t) * c + 1e-4, x, z]); } return this.loft(R, n, from > -1 || to < 1); }
}
class Mesh {
    constructor(geo) { this.n = geo.d.length / 10; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.d), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 40, o); }); this.b = b; gl.bindVertexArray(null); let hi = 0; for (let i = 2; i < geo.d.length; i += 10) hi = Math.max(hi, geo.d[i]); this.zMax = hi; this.geo = null; }
    draw() { gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, this.n); }
    free() { gl.deleteBuffer(this.b); gl.deleteVertexArray(this.vao); }
}

// the shape of a whole map: millions of corners, so they go into one flat block of memory instead of a list
class BigGeo extends Geo {
    constructor() { super(); this.f = new Float32Array(3e6); this.len = 0; }
    v(p, n) { if (this.T) { p = xf(this.T, p); n = norm(xd(this.T, n)); } let f = this.f, i = this.len; if (i + 10 > f.length) { f = new Float32Array(Math.ceil(f.length * 1.5)); f.set(this.f); this.f = f; } const c = this.c; f[i] = p[0]; f[i + 1] = p[1]; f[i + 2] = p[2]; f[i + 3] = n[0]; f[i + 4] = n[1]; f[i + 5] = n[2]; f[i + 6] = c[0]; f[i + 7] = c[1]; f[i + 8] = c[2]; f[i + 9] = this.m; this.len = i + 10; }
}
const half = (() => { const F = new Float32Array(1), I = new Uint32Array(F.buffer), C = new Map(); return v => { let h = C.get(v); if (h !== undefined) return h; F[0] = v; const x = I[0], s = x >>> 16 & 32768, e = (x >>> 23 & 255) - 112, m = x & 8388607; h = e <= 0 ? s : e > 30 ? s | 31743 : s | e << 10 | m >> 13; if (C.size < 20000) C.set(v, h); return h; }; })();
// a big mesh sorted into 18 m tiles, so tiles outside the view can be skipped
class TileMesh {
    // 24 bytes a corner: place (3 floats), direction (packed in 4 bytes), colour and material (4 half floats)
    constructor(geo) {
        const d = geo.f, n = geo.len / 30, B = new Map(), at = new Uint16Array(n), tiles = []; this.n = n * 3;
        for (let i = 0; i < n; i++) { const o = i * 30, x = (d[o] + d[o + 10] + d[o + 20]) / 3, z = (d[o + 2] + d[o + 12] + d[o + 22]) / 3, k = Math.abs(d[o] - d[o + 10]) > 100 || Math.abs(d[o] - d[o + 20]) > 100 ? 'all' : Math.floor(x / 18) * 1000 + Math.floor(z / 18); let b = B.get(k); if (b === undefined) { B.set(k, b = tiles.length); tiles.push({ from: 0, n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], w: 0 }); } at[i] = b; tiles[b].n += 3; }
        let sum = 0; for (const t of tiles) { t.from = t.w = sum; sum += t.n; } const buf = new ArrayBuffer(this.n * 24), F = new Float32Array(buf), I = new Int32Array(buf), H = new Uint16Array(buf), q = v => Math.round(clamp(v, -1, 1) * 511) & 1023;
        for (let i = 0; i < n; i++) { const t = tiles[at[i]]; for (let v = 0; v < 3; v++) { const o = i * 30 + v * 10, w = t.w++; for (let a = 0; a < 3; a++) { const p = d[o + a]; F[w * 6 + a] = p; if (p < t.lo[a]) t.lo[a] = p; if (p > t.hi[a]) t.hi[a] = p; } I[w * 6 + 3] = q(d[o + 3]) | q(d[o + 4]) << 10 | q(d[o + 5]) << 20; for (let a = 0; a < 4; a++) H[w * 12 + 8 + a] = half(d[o + 6 + a]); } }
        this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); for (let k = 0; k < 4; k++) gl.enableVertexAttribArray(k);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 4, gl.INT_2_10_10_10_REV, true, 24, 12); gl.vertexAttribPointer(2, 3, gl.HALF_FLOAT, false, 24, 16); gl.vertexAttribPointer(3, 1, gl.HALF_FLOAT, false, 24, 22); gl.bindVertexArray(null); this.tiles = tiles; this.seen = tiles;
    }
    draw() { gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, this.n); }
    free() { gl.deleteBuffer(this.b); gl.deleteVertexArray(this.vao); }
    cull(vp, eye) { this.seen = this.tiles.filter(t => { for (let p = 0; p < 5; p++) { const s = p % 2 ? -1 : 1, r = p < 4 ? p >> 1 : 2, A = [0, 1, 2, 3].map(c => vp[c * 4 + 3] + s * vp[c * 4 + r]); if (A[0] * (A[0] > 0 ? t.hi[0] : t.lo[0]) + A[1] * (A[1] > 0 ? t.hi[1] : t.lo[1]) + A[2] * (A[2] > 0 ? t.hi[2] : t.lo[2]) + A[3] < 0) return false; } return true; }).sort((a, b) => near2(a, eye) - near2(b, eye)); }
    drawSeen() { gl.bindVertexArray(this.vao); for (const t of this.seen) gl.drawArrays(gl.TRIANGLES, t.from, t.n); }
}
const near2 = (t, e) => { let s = 0; for (const a of [0, 2]) { const d = Math.max(t.lo[a] - e[a], 0, e[a] - t.hi[a]); s += d * d; } return s; };

// ================================================================ shaders
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;\n';
class Prog {
    // `later`: only start building and ask for the result in ready(), so the graphics driver can build many programs side by side
    constructor(vs, fs, later) { const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, HEAD + s); gl.compileShader(h); return h; }; this.p = gl.createProgram(); this.sh = [mk(gl.VERTEX_SHADER, vs), mk(gl.FRAGMENT_SHADER, fs)]; this.sh.forEach(h => gl.attachShader(this.p, h)); gl.linkProgram(this.p); this.u = {}; if (!later) this.ready(fs); }
    ready(name = '') { if (!this.sh) return this; if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(this.sh[0]) || gl.getShaderInfoLog(this.sh[1]) || gl.getProgramInfoLog(this.p) || (gl.isContextLost() ? 'the graphics card was reset' : 'the graphics driver gave up')) + ' (' + String(name).slice(0, 90) + ')'); this.sh.forEach(h => gl.deleteShader(h)); this.sh = null; gl.useProgram(this.p); for (const [n, i] of Object.entries(UNIT)) { const l = gl.getUniformLocation(this.p, n); if (l) gl.uniform1i(l, i); } return this; }
    use() { gl.useProgram(this.p); return this; }
    set(n, v) { let l = this.u[n]; if (l === undefined) l = this.u[n] = gl.getUniformLocation(this.p, n); if (l === null) return this; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); return this; }
    bones(v) { let l = this.u.bn; if (l === undefined) l = this.u.bn = gl.getUniformLocation(this.p, 'bn'); gl.uniformMatrix4fv(l, false, v); return this; }
    arr(n, v, k) { let l = this.u[n]; if (l === undefined) l = this.u[n] = gl.getUniformLocation(this.p, n); if (l) (k === 3 ? gl.uniform3fv : gl.uniform4fv).call(gl, l, v); return this; }
}
const UNIT = { texA: 0, texN: 1, shS: 2, shD: 3, gi0: 4, gi1: 5, lampT: 6, noiseT: 7, depthT: 8, noise3: 9, atlas: 10, srcT: 11, srcB: 12, bakeT: 13, skinT: 14, envT: 16, histT: 17, histZ: 18, aoT: 19, volT: 20, expT: 21, smokeT: 22, scT: 17, scZ: 18 };
const bindTex = (unit, target, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t); };
const emptyVao = gl.createVertexArray(), fullScreen = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); };

let SUN = norm([.46, .74, .50]), SUNC = [3.35, 2.68, 1.92];
// the mood of a map: sky, haze and what colour light bounces off the ground
let ENV = { skyLo: [.80, .80, .76], skyHi: [.20, .42, .82], haze: [.72, .71, .68], hazeSun: [1.05, .86, .62], fog: .0052, bounce: [.62, .50, .36], moss: 0, bakeLo: [1.02, .98, .90], bakeHi: [.42, .66, 1.15], ground: [.72, .66, .56] };
// the programs from shade.js, built when they are first needed. fx = effects level
const PROGS = {}, SRC = { world: [WORLDVS, WORLDFS], model: [MODELVS, MODELFS], body: [BODYVS, MODELFS], sky: [FULLVS, SKYFS], decal: [DECALVS, DECALFS], grass: [GRASSVS, GRASSFS], water: [WATERVS, WATERFS], part: [PARTVS, PARTFS], smoke: [FULLVS, SMOKEFS], ao: [FULLVS, AOFS], vol: [FULLVS, VOLFS], blur2: [FULLVS, BLUR2FS], comp: [FULLVS, COMPFS], down: [FULLVS, DOWNFS], up: [FULLVS, UPFS], exp: [FULLVS, EXPFS], post: [FULLVS, POSTFS] };
function prog(n, fx = 0) { const k = n + fx; let P = PROGS[k]; if (!P) { P = PROGS[k] = new Prog(SRC[n][0], `#define FX ${fx}\n` + SRC[n][1]); if (n === 'world') { gl.uniform1fv(gl.getUniformLocation(P.p, 'sc'), new Float32Array(LSCALE)); gl.uniform1fv(gl.getUniformLocation(P.p, 'dp'), new Float32Array(LDEEP)); } } return P; }
const DEPTHW = new Prog(DEPTHVS, 'void main(){}');
const DEPTHB = new Prog(BODYDS, 'void main(){}');
const DEPTHP = new Prog('layout(location=0)in vec3 p;uniform mat4 vp,M;void main(){gl_Position=vp*(M*vec4(p,1.));}', 'void main(){}');

// ================================================================ textures and targets
function tex2D(w, h, fmt, filter, data = null, wrap = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(), [i, f, y] = { rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], hdr: HDR ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], depth: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT] }[fmt]; bindTex(15, gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, y, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; }
function shadowMap(n) { const t = tex2D(n, n, 'depth', gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return { t, f, n }; }
function paintTextures(size) {
    const mk = () => { const t = gl.createTexture(); bindTex(13, gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.RGBA8, size, size, NLAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (ANISO) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ANISO.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    if (R.texA) { gl.deleteTexture(R.texA); gl.deleteTexture(R.texN); } const A = mk(), N = mk(), f = gl.createFramebuffer(), P = R.texP || (R.texP = [...Array(NLAY)].map((_, i) => new Prog(FULLVS, texSource(i), true))), Q = R.nrmP || (R.nrmP = new Prog(FULLVS, NRMFS)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, size, size); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const Z = tex2D(size, size, 'rgba8', gl.LINEAR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, Z, 0); const f2 = gl.createFramebuffer();
    for (let i = 0; i < NLAY; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, A, 0, i); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); P[i].ready('material ' + i).use(); fullScreen();
        bindTex(13, gl.TEXTURE_2D_ARRAY, A); bindTex(11, gl.TEXTURE_2D, Z); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, N, 0, i); Q.use().set('px', 1 / size).set('L', i).set('k', LBUMP[i] * size / 1024).set('ro', LROUGH[i]); fullScreen();
    }
    gl.deleteTexture(Z); gl.deleteFramebuffer(f2); bindTex(13, gl.TEXTURE_2D_ARRAY, A);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); bindTex(13, gl.TEXTURE_2D_ARRAY, N); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.deleteFramebuffer(f); R.texA = A; R.texN = N; bindTex(0, gl.TEXTURE_2D_ARRAY, A); bindTex(1, gl.TEXTURE_2D_ARRAY, N);
}
const R = { queue: [], hands: [], parts: [], smokes: [], lights: [], opt: { scale: 1, msaa: 4, shadow: 2, bloom: true, tex: 1024, sharpen: 0, fx: 2 }, grade: { bright: 1, contrast: 1, sat: 1 }, white: 0, studio: false, W: 0, H: 0 };
(function noiseTextures() {
    const rnd_ = seeded(4711); // the same every time, so that a scratched gun keeps its scratches
    const n = 256, d = new Uint8Array(n * n * 4), g = (per, ch, amp) => { const s = per, l = Float32Array.from({ length: s * s }, () => rnd_()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * s, v = y / n * s, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (p, r) => l[((j + r) % s) * s + (i + p) % s]; acc[ch][y * n + x] += amp * lerp(lerp(q(0, 0), q(1, 0), a), lerp(q(0, 1), q(1, 1), a), b); } }, acc = [new Float32Array(n * n), new Float32Array(n * n)];
    [[8, .5], [16, .25], [32, .14], [64, .08], [128, .04]].forEach(([p, a]) => g(p, 0, a)); [[32, .4], [64, .3], [128, .3]].forEach(([p, a]) => g(p, 1, a)); for (let i = 0; i < n * n; i++) { d[i * 4] = clamp((acc[0][i] - .5) * 1.7 + .5, 0, 1) * 255; d[i * 4 + 1] = clamp((acc[1][i] - .5) * 1.4 + .5, 0, 1) * 255; d[i * 4 + 3] = 255; }
    const t = tex2D(n, n, 'rgba8', gl.LINEAR, d, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); bindTex(7, gl.TEXTURE_2D, t);
    const m = 32, v = new Uint8Array(m ** 3), f3 = new Float32Array(m ** 3); for (const [s, a] of [[4, .5], [8, .3], [16, .2]]) { const l = Float32Array.from({ length: s ** 3 }, () => rnd_()); for (let z = 0; z < m; z++) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const p = [x, y, z].map(q => q / m * s), i = p.map(Math.floor), k = p.map((q, w) => { const e = q - i[w]; return e * e * (3 - 2 * e); }); let r = 0; for (let c = 0; c < 8; c++) { const o = [c & 1, (c >> 1) & 1, c >> 2]; r += l[((i[2] + o[2]) % s * s + (i[1] + o[1]) % s) * s + (i[0] + o[0]) % s] * o.reduce((w, e, j) => w * (e ? k[j] : 1 - k[j]), 1); } f3[(z * m + y) * m + x] += r * a; } } for (let i = 0; i < v.length; i++) v[i] = clamp((f3[i] - .5) * 1.8 + .5, 0, 1) * 255;
    bindTex(9, gl.TEXTURE_3D, gl.createTexture()); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, m, m, m, 0, gl.RED, gl.UNSIGNED_BYTE, v); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(q => gl.texParameteri(gl.TEXTURE_3D, q, gl.LINEAR));
})();
const vol3 = (unit, w, h, d, ifmt, fmt, type, data) => { const t = gl.createTexture(); bindTex(unit, gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, ifmt, w, h, d, 0, fmt, type, data); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_3D, a, b)); return t; };

// the sign / bullet-hole sheet is drawn with a normal 2D canvas
const ATLAS = { A: 0, B: 1, arrowA: 2, arrowB: 3, hole: 4, scorch: 5, blood: 6, poster1: 7, poster2: 8, graffiti: 9, arrowMid: 10, metalHole: 11, number: 12, stain: 13, poster3: 14, arrowAr: 15 };
(function drawAtlas() {
    const s = 256, c = document.createElement('canvas'); c.width = c.height = s * 4; const x = c.getContext('2d'), cell = (id, f) => { x.save(); x.beginPath(); x.rect(id % 4 * s, (id >> 2) * s, s, s); x.clip(); x.translate(id % 4 * s + s / 2, (id >> 2) * s + s / 2); f(); x.restore(); };
    const T = (t, sz, col, y = 0, font = '900') => { x.fillStyle = col; x.font = `${font} ${sz}px Impact, "Arial Narrow", Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, y); }, red = '#a8281c';
    const ring = l => { x.strokeStyle = red; x.lineWidth = 20; x.beginPath(); x.arc(0, 0, 108, 0, 7); x.stroke(); T(l, 170, red, 8); }; cell(0, () => ring('A')); cell(1, () => ring('B'));
    const arrow = (l, d) => { T(l, 140, red, -34); x.fillStyle = red; x.save(); x.translate(0, 74); x.scale(d, 1); x.fillRect(-80, -13, 110, 26); x.beginPath(); x.moveTo(24, -38); x.lineTo(92, 0); x.lineTo(24, 38); x.fill(); x.restore(); }; cell(2, () => arrow('A', 1)); cell(3, () => arrow('B', -1)); cell(15, () => arrow('A', -1)); cell(10, () => arrow('B', 1));
    const hole = (core, rim, r) => { const g = x.createRadialGradient(0, 0, 4, 0, 0, r); g.addColorStop(0, core); g.addColorStop(.28, core); g.addColorStop(.36, rim); g.addColorStop(1, 'rgba(120,105,85,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); x.strokeStyle = 'rgba(40,32,24,.5)'; x.lineWidth = 4; for (let i = 0; i < 9; i++) { const a = i * .7 + Math.random(), l = 45 + Math.random() * 50; x.beginPath(); x.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); x.lineTo(Math.cos(a + .1) * l, Math.sin(a + .1) * l); x.stroke(); } }; cell(4, () => hole('rgba(12,9,7,1)', 'rgba(200,185,160,.85)', 105)); cell(11, () => hole('rgba(8,8,9,1)', 'rgba(185,185,190,.95)', 80));
    const blob = (id, col, n, sp) => cell(id, () => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, d = Math.random() ** 1.6 * sp, r = 8 + Math.random() * 34 * (1 - d / 150), g = x.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, r); g.addColorStop(0, col); g.addColorStop(.6, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-128, -128, 256, 256); } }); blob(5, 'rgba(14,11,9,.35)', 90, 95); blob(6, 'rgba(66,4,4,.8)', 26, 88); blob(13, 'rgba(70,52,36,.16)', 60, 92);
    const poster = (id, bg, f) => cell(id, () => { x.fillStyle = bg; x.fillRect(-88, -120, 176, 240); f(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 5; x.strokeRect(-80, -112, 160, 224); }); poster(7, '#1f5a63', () => { T('CAFÉ', 58, '#f0dcae', -62); T('SAHIL', 50, '#f0dcae', -8); x.fillStyle = '#e0a13c'; x.beginPath(); x.arc(0, 58, 34, 0, 7); x.fill(); }); poster(8, '#8c2f22', () => { T('GRAND', 44, '#f3e6c8', -74); T('BAZAAR', 44, '#f3e6c8', -28); T('OPEN DAILY', 26, '#f3e6c8', 24); T('7 – 22', 40, '#ffd27a', 68); }); poster(14, '#d8c79a', () => { T('ORANGES', 40, '#b2541a', -74); [[-32, 14], [30, 8], [0, 54]].forEach(([a, b]) => { x.fillStyle = '#e07a1f'; x.beginPath(); x.arc(a, b, 28, 0, 7); x.fill(); }); }); cell(9, () => { x.rotate(-.12); T('ZONE', 92, 'rgba(32,92,120,.85)', -20, 'italic 900'); T('23', 70, 'rgba(180,60,40,.8)', 58, 'italic 900'); }); cell(12, () => T('07', 170, 'rgba(240,240,235,.9)', 8));
    const t = tex2D(s * 4, s * 4, 'rgba8', gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (ANISO) gl.texParameterf(gl.TEXTURE_2D, ANISO.TEXTURE_MAX_ANISOTROPY_EXT, 8); bindTex(10, gl.TEXTURE_2D, t);
})();

// ---------------------------------------------------------------- decals and particles share one style of instanced buffer
class Inst { constructor(stride, max, attrs) { this.a = new Float32Array(stride * max); this.s = stride; this.max = max; this.vao = gl.createVertexArray(); this.b = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.a.byteLength, gl.DYNAMIC_DRAW); let o = 0; attrs.forEach((n, l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride * 4, o * 4); gl.vertexAttribDivisor(l, 1); o += n; }); gl.bindVertexArray(null); } up(n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.a, 0, n * this.s); } draw(n) { gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }
const decals = { I: new Inst(13, 420, [3, 3, 3, 4]), fixed: 0, n: 0, next: 0, dirty: false };
function addDecal(id, p, n, w, h = w, rot = 0, alpha = 1, fixed = false) {
    const N = norm(n), up = Math.abs(N[1]) > .9 ? [Math.sin(rot), 0, -Math.cos(rot)] : [0, 1, 0]; let r = norm(cross(up, N)), u = cross(N, r); if (Math.abs(N[1]) <= .9 && rot) { const c = Math.cos(rot), s = Math.sin(rot), r2 = add([r[0] * c, r[1] * c, r[2] * c], u, s); u = add([u[0] * c, u[1] * c, u[2] * c], r, -s); r = r2; }
    let i; if (fixed) i = decals.fixed++; else { i = decals.fixed + decals.next % (decals.I.max - decals.fixed); decals.next++; } decals.n = Math.max(decals.n, i + 1); decals.I.a.set([p[0], p[1], p[2], r[0] * w, r[1] * w, r[2] * w, u[0] * h, u[1] * h, u[2] * h, id % 4 / 4 + .002, (id >> 2) / 4 + .002, .246, alpha], i * 13); decals.dirty = true;
}
function clearDecals() { decals.n = decals.fixed; decals.next = 0; }
const partI = new Inst(12, 4000, [4, 4, 4]);

// ================================================================ static world: shadow and sky light are worked out once
R.setWorld = (mesh, solidAt, lampData) => {
    if (R.world) { R.world.free(); [R.okT, R.lampTex, R.gi.t0, R.gi.t1, R.gi.map.t].forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(R.gi.f); gl.deleteFramebuffer(R.gi.map.f); } R.shN = -1;
    R.world = mesh; const f = SUN, hw = 72; R.mS = ortho([f[0] * 90, f[1] * 90, f[2] * 90], [-f[0], -f[1], -f[2]], hw, 58, 5, 190); R.lampData = lampData;
    const w = WORLD.x * 4, h = WORLD.y * 2, d = WORLD.z * 4, ok = new Uint8Array(w * h * d); for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ok[(z * h + y) * w + x] = solidAt((x + .5) / 2 - WORLD.x, (y + .5) / 2, (z + .5) / 2 - WORLD.z) ? 0 : 255; R.okT = vol3(13, w, h, d, gl.R8, gl.RED, gl.UNSIGNED_BYTE, ok);
    R.lampTex = vol3(6, lampData.w, lampData.h, lampData.d, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, lampData.a);
    const mk = u => vol3(u, w, h, d, HDR ? gl.RGBA16F : gl.RGBA8, gl.RGBA, HDR ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); R.gi = { t0: mk(4), t1: mk(5), w, h, d, done: 0, map: shadowMap(1024), f: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.gi.f); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.clearColor(0, 0, 0, 0); for (let i = 0; i < d; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, R.gi.t0, 0, i); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, R.gi.t1, 0, i); gl.clear(gl.COLOR_BUFFER_BIT); }
};
const BAKE_DIRS = 48;
function bakeSky(count) {
    const g = R.gi; for (; count-- && g.done < BAKE_DIRS; g.done++) {
        const i = (g.done * 29) % BAKE_DIRS, y = (i + .5) / BAKE_DIRS, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r], m = ortho([d[0] * 90, d[1] * 90, d[2] * 90], [-d[0], -d[1], -d[2]], 74, 74, 5, 190);
        gl.bindFramebuffer(gl.FRAMEBUFFER, g.map.f); gl.viewport(0, 0, g.map.n, g.map.n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); DEPTHP.use().set('vp', m).set('M', ID); R.world.draw();
        gl.bindFramebuffer(gl.FRAMEBUFFER, g.f); gl.viewport(0, 0, g.w, g.h); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); bindTex(3, gl.TEXTURE_2D, g.map.t); bindTex(13, gl.TEXTURE_3D, R.okT); BAKE2.use().set('mD', m).set('dir', d).set('bLo', ENV.bakeLo).set('bHi', ENV.bakeHi); for (let z = 0; z < g.d; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, g.t0, 0, z); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, g.t1, 0, z); BAKE2.set('sl', (z + .5) / g.d); fullScreen(); }
    } gl.disable(gl.BLEND);
}
const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
// sky light baker: for many directions, which bits of the 3D grid can see the sky?
const BAKE2 = new Prog(FULLVS, `in vec2 uv;uniform sampler2DShadow shD;uniform sampler3D bakeT;uniform mat4 mD;uniform vec3 dir;uniform float sl;uniform vec3 bLo,bHi;layout(location=0)out vec4 a;layout(location=1)out vec4 b;const vec3 WS=vec3(${WORLD.x}.,${WORLD.y}.,${WORLD.z}.);
void main(){vec3 q=vec3(uv,sl);vec3 p=vec3((q.x*2.-1.)*WS.x,q.y*WS.y,(q.z*2.-1.)*WS.z);float ok=step(.5,texture(bakeT,q).r)/${BAKE_DIRS}.;vec3 s=(mD*vec4(p+dir*.25,1.)).xyz*.5+.5;float v=texture(shD,vec3(s.xy,s.z-.002));vec3 L=mix(bLo,bHi,pow(dir.y,.5))*1.25*v*ok;a=vec4(L*${HDR ? '1.' : '4.'},ok*${HDR ? '1.' : '4.'});b=vec4(dir*dot(L,vec3(.33))*.5,ok);}`);

// ================================================================ options → buffers
function rebuildTargets() {
    const o = R.opt, d = VIEW.dpr * o.scale, W = Math.max(320, Math.round(VIEW.w * d)), H = Math.max(180, Math.round(VIEW.h * d)), key = [W, H, o.msaa, o.fx].join(); cv.width = Math.round(VIEW.w * (PHONE ? Math.max(Math.min(1.5, VIEW.dpr), d) : VIEW.dpr)); cv.height = Math.round(VIEW.h * (PHONE ? Math.max(Math.min(1.5, VIEW.dpr), d) : VIEW.dpr)); if (R.key === key) return; R.key = key; R.W = W; R.H = H;
    if (R.T) { R.T.tex.forEach(t => gl.deleteTexture(t)); [R.T.rc, R.T.rz].forEach(t => t && gl.deleteRenderbuffer(t)); R.T.fbs.forEach(t => gl.deleteFramebuffer(t)); } R.histOk = false; const fx = o.fx;
    const T = R.T = { tex: [], fbs: [] }, mkT = (w, h, k = 'hdr', q = gl.LINEAR) => { const t = tex2D(w, h, k, q); T.tex.push(t); return t; }, fb = (c, z) => { const f = gl.createFramebuffer(); T.fbs.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (z) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); return f; }; T.c = mkT(W, H); T.z = mkT(W, H, 'depth', gl.NEAREST); T.f = fb(T.c, T.z); if (fx > 1) { T.c2 = mkT(W, H); T.f2 = fb(T.c2); }   // c keeps the last picture without your hands, for reflections
    // drawn into its own buffer so that smoke and fire can read the depth while we draw them
    const n = Math.min(o.msaa, gl.getParameter(gl.MAX_SAMPLES)), rb = (fmt, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; }; T.ms = gl.createFramebuffer(); T.fbs.push(T.ms); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); T.rc = rb(HDR ? gl.RGBA16F : gl.RGBA8, gl.COLOR_ATTACHMENT0); T.rz = rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT); if (n && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { R.opt.msaa = 0; R.noMsaa = true; R.key = ''; R.T = T; return rebuildTargets(); }   // this chip can't smooth edges
    T.hw = W >> 1; T.hh = H >> 1; if (fx) for (const k of ['a', 'b']) { T['ao' + k] = mkT(T.hw, T.hh); T['fa' + k] = fb(T['ao' + k]); if (fx > 1) { T['vo' + k] = mkT(T.hw, T.hh); T['fv' + k] = fb(T['vo' + k]); } }
    T.B = []; for (let i = 0, w = W >> (fx ? 1 : 2), h = H >> (fx ? 1 : 2); i < (fx ? 6 : 4) && w > 7 && h > 7; i++, w >>= 1, h >>= 1) { const t = mkT(w, h); T.B.push({ t, f: fb(t), w, h }); }
    if (!R.exp) { R.exp = tex2D(1, 1, 'hdr', gl.NEAREST); R.expF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.expF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.exp, 0); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); R.expNew = true; }
}
R.apply = () => {
    const o = R.opt; if (R.noMsaa) o.msaa = 0; if (!HDR) o.fx = 0; if (R.texSize !== o.tex) { R.texSize = o.tex; paintTextures(o.tex); } const n = [0, 2048, 4096][o.shadow], m = [0, 1024, 2048][o.shadow];
    if (R.shN !== n) { R.shN = n; for (const s of [R.sS, R.sD]) if (s) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); } R.sS = shadowMap(n || 16); R.sD = shadowMap(m || 16); if (n) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.sS.f); gl.viewport(0, 0, n, n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); DEPTHP.use().set('vp', R.mS).set('M', ID); R.world.draw(); } } rebuildTargets();
};

// ---------------------------------------------------------------- live reflections: a small picture of the surroundings in all six directions, one side renewed per frame
const CUBE = { n: 128, side: [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]], i: 0, t: null, fresh: 0 };
function cubeTex() { const n = CUBE.n, t = gl.createTexture(); bindTex(16, gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(n) + 1, HDR ? gl.RGBA16F : gl.RGBA8, n, n); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (CUBE.f) return t; CUBE.f = gl.createFramebuffer(); CUBE.z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, CUBE.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, CUBE.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, CUBE.z); return t; }
function cubeInit() { CUBE.t = cubeTex(); }
// C: which cube. The big one follows you; every stretch of water also keeps one of its own, made once
function cubeSide(o, lit, C = CUBE) {
    const k = C.i = (C.i + 1) % 6, [f, u] = CUBE.side[k], B = { f, u, r: cross(f, u) }, vp = mul(persp(Math.PI / 2, 1, .1, 200), viewOf(o, B)); gl.bindFramebuffer(gl.FRAMEBUFFER, CUBE.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + k, C.t, 0); gl.viewport(0, 0, CUBE.n, CUBE.n); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    lit(prog('world'), vp, o); R.world.cull(vp, o); R.world.drawSeen(); lit(prog('sky'), vp, o).set('cr', B.r).set('cu', u).set('cf', f); gl.depthMask(false); fullScreen(); gl.depthMask(true); if (k === 5 || C.fresh < 6) { bindTex(16, gl.TEXTURE_CUBE_MAP, C.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); } C.fresh++;
}
// ---------------------------------------------------------------- water: its triangles are taken out of the map and drawn on their own, last of all
R.water = []; R.rings = []; R.fall = null;
// takes the water out of a map that has just been built. Pieces that belong together stay together
function liftWater(g, falls) {
    for (const w of R.water) { w.mesh.free(); if (w.C.t) gl.deleteTexture(w.C.t); } R.water = []; R.rings.length = 0; const f = g.f; let to = 0; const L = [];
    for (let i = 0; i < g.len; i += 30) { if (f[i + 9] === 21 && f[i + 4] > .5) { const c = [0, 1, 2].map(a => (f[i + a] + f[i + 10 + a] + f[i + 20 + a]) / 3); let q = L.find(q => Math.abs(q.y - c[1]) < .02 && Math.hypot(q.c[0] - c[0], q.c[2] - c[2]) < 9); if (!q) L.push(q = { y: c[1], c, d: [], n: 0 }); for (let k = 0; k < 30; k++) q.d.push(k % 10 === 9 ? 0 : f[i + k]); q.n++; q.c = q.c.map((v, a) => v + (c[a] - v) / q.n); } else { if (to !== i) f.copyWithin(to, i, i + 30); to += 30; } } g.len = to;
    if (falls && falls.d.length) L.push({ c: [falls.d[0], 1.2, falls.d[2]], d: falls.d, fall: true });
    for (const q of L) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.d.length; i += 10) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], q.d[i + a]); hi[a] = Math.max(hi[a], q.d[i + a]); } R.water.push({ mesh: new Mesh({ d: q.d }), lo, hi, at: [clamp((lo[0] + hi[0]) / 2, -44, 44), Math.max(.9, hi[1] + .8), clamp((lo[2] + hi[2]) / 2, -40, 40)], C: { t: null, i: -1, fresh: 0 }, fall: !!q.fall }); }
}
const inView = (b, vp) => { for (let p = 0; p < 5; p++) { const s = p % 2 ? -1 : 1, r = p < 4 ? p >> 1 : 2, A = [0, 1, 2, 3].map(c => vp[c * 4 + 3] + s * vp[c * 4 + r]); if (A[0] * (A[0] > 0 ? b.hi[0] : b.lo[0]) + A[1] * (A[1] > 0 ? b.hi[1] : b.lo[1]) + A[2] * (A[2] > 0 ? b.hi[2] : b.lo[2]) + A[3] < 0) return false; } return true; };
const rg_ = new Float32Array(32);
// ---------------------------------------------------------------- grass: sorted into squares, so only what is near gets drawn
R.setGrass = L => {
    if (R.grass) { R.grass.tiles.forEach(t => gl.deleteVertexArray(t.vao)); gl.deleteBuffer(R.grass.b); } R.grass = null; if (!L || !L.length) return; const M = new Map(); for (const g of L) { const k = Math.floor(g[0] / 7) + ',' + Math.floor(g[2] / 7); let b = M.get(k); if (!b) M.set(k, b = []); b.push(g); }
    const a = new Float32Array(L.length * 10), b = gl.createBuffer(), tiles = []; let w = 0; for (const T of M.values()) { let x = 0, z = 0; const from = w; for (const g of T) { a.set(g, w * 10); w++; x += g[0]; z += g[2]; } tiles.push({ from, n: T.length, x: x / T.length, z: z / T.length }); } gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    for (const t of tiles) { t.vao = gl.createVertexArray(); gl.bindVertexArray(t.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 3, 0], [1, 4, 12], [2, 3, 28]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, t.from * 40 + o); gl.vertexAttribDivisor(l, 1); }); } gl.bindVertexArray(null); R.grass = { b, tiles };
};
// ================================================================ one frame. cam = {o, B: basis, fov}
const lp = new Float32Array(24), lc = new Float32Array(18), sp1 = new Float32Array(32), MOOD = { night: 0, cloud: .5, rust: 0, wet: 0, dens: .010, lift: [1, 1, 1], gain: [1, 1, 1], mix: [1, 1.04, .10, 0], eye: [.72, 1.7] }, mood = k => ENV[k] === undefined ? MOOD[k] : ENV[k];
R.frame = (cam, now) => {
    const T = R.T, W = R.W, H = R.H, o = R.opt, fx = R.studio ? Math.min(o.fx, 0) : o.fx, a = W / H, near = .06, far = 260, { r, u, f } = cam.B, view = viewOf(cam.o, cam.B), pr = persp(cam.fov, a, near, far), vp = mul(pr, view), dt = clamp(now - (R.last || 0), 0, .2); R.last = now; if (R.gi.done < BAKE_DIRS) bakeSky(R.fastBake ? BAKE_DIRS : PHONE ? 2 : 4);
    if (!R.studio) probeFrame();
    // moving things cast shadows into a second map that follows the camera
    const c = add(cam.o, f, 14), mD = ortho(add(c, SUN, 60), [-SUN[0], -SUN[1], -SUN[2]], 24, 24, 5, 110); if (o.shadow) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.sD.f); gl.viewport(0, 0, R.sD.n, R.sD.n); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); DEPTHP.use().set('vp', mD); for (const q of R.queue) if (!q.bones) { DEPTHP.set('M', q.M); q.mesh.draw(); } DEPTHB.use().set('vp', mD); for (const q of R.queue) if (q.bones) { DEPTHB.bones(q.bones); q.mesh.draw(); } }
    bindTex(2, gl.TEXTURE_2D, R.sS.t); bindTex(3, gl.TEXTURE_2D, R.sD.t); bindTex(4, gl.TEXTURE_3D, R.gi.t0); bindTex(5, gl.TEXTURE_3D, R.gi.t1); bindTex(6, gl.TEXTURE_3D, R.lampTex); bindTex(8, gl.TEXTURE_2D, T.z);
    lp.fill(0); lc.fill(0); R.lights.sort((p, q) => len(sub(p.p, cam.o)) - len(sub(q.p, cam.o))).slice(0, 6).forEach((l, i) => { lp.set([...l.p, l.r], i * 4); lc.set(l.c, i * 3); });
    if (o.fx > 1 && !CUBE.t) cubeInit(); if (CUBE.t) bindTex(16, gl.TEXTURE_CUBE_MAP, CUBE.t); if (o.fx > 1) { bindTex(17, gl.TEXTURE_2D, T.c); bindTex(18, gl.TEXTURE_2D, T.z); }
    const zp = [near * far, far, far - near], jump = !R.lastEye || len(sub(R.lastEye, cam.o)) > 2; if (jump) R.histOk = false;
    const lit = (P, V = vp, E = cam.o) => P.use().set('vp', V).set('eye', E).set('sunD', SUN).set('sunC', SUNC).set('mS', R.mS).set('mD', mD).set('shQ', o.shadow ? [1 / R.sS.n, 1 / R.sD.n] : [0, 0]).arr('LP', lp, 4).arr('LC', lc, 3).set('skyLo', ENV.skyLo).set('skyHi', ENV.skyHi).set('hazeC', ENV.haze).set('hazeS', ENV.hazeSun).set('bounceC', ENV.bounce).set('groundC', ENV.ground).set('fogD', ENV.fog).set('moss', ENV.moss).set('now', now % 1000).set('wet', mood('wet')).set('rust', mood('rust')).set('night', mood('night')).set('cloud', mood('cloud')).set('pvp', R.pvp || ID).set('pzp', zp).set('histOn', R.histOk ? 1 : 0);
    if (fx > 1) { if (CUBE.w !== R.world) { CUBE.w = R.world; CUBE.fresh = 0; } const eye = [cam.o[0], Math.max(1.5, Math.min(cam.o[1], 4)), cam.o[2]]; for (let k = R.fastBake || CUBE.fresh < 6 ? 6 : 1; k--;) cubeSide(eye, lit); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.depthRange(0, 1);
    if (R.studio) gl.clearColor(...(R.backdrop || [.022, .026, .033]), 1); else gl.clearColor(.6, .7, .8, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const t = Math.tan(cam.fov / 2), cr = r.map(v => v * t * a), cu = u.map(v => v * t);
    // how much light a soldier always gets, however dark his corner is: a share of what falls on an open spot of this map
    const SEEN = () => .42 * clamp(.30 * (SUNC[0] + SUNC[1] + SUNC[2]) / 3 + .55 * (ENV.skyLo[0] + ENV.skyLo[1] + ENV.skyLo[2]) / 3, .22, 1.6);
    const models = (list, P, flip) => { gl.frontFace(flip ? gl.CCW : gl.CW); P.set('studio', R.studio ? 1 : 0); for (const q of list) if (!q.bones) { if (q.M === ID || q.both) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); P.set('M', q.M).set('tint', q.tint || WHITE); wearSkin(P, q.skin); q.mesh.draw(); } gl.enable(gl.CULL_FACE); if (list.some(q => q.bones)) { const Q = lit(prog('body', fx)); Q.set('studio', R.studio ? 1 : 0).set('skP', NOSKIN); const e = SEEN(); for (const q of list) if (q.bones) { Q.set('seen', [0, 0, 0, R.studio || !q.team ? 0 : e]).set('tint', q.tint || WHITE).bones(q.bones); q.mesh.draw(); } } gl.frontFace(gl.CCW); };
    if (!R.studio) {
        gl.disable(gl.CULL_FACE); R.world.cull(vp, cam.o);
        // on computers: depth first, so hidden walls cost nothing. It is pushed back a hair, because some chips round the two passes differently and then whole floors fail the depth test.
        // phones skip it: iPhones showed holes in the floor, and their chips sort out hidden walls by themselves
        if (!PHONE) { gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 4); DEPTHW.use().set('vp', vp).set('now', now % 1000); R.world.drawSeen(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); }
        lit(prog('world', fx)); R.world.drawSeen();
        if (decals.n) { if (decals.dirty) { decals.I.up(decals.n); decals.dirty = false; } lit(prog('decal', Math.min(fx, 1))); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); decals.I.draw(decals.n); gl.depthMask(true); gl.disable(gl.BLEND); }
        if (R.grass) { lit(prog('grass', Math.min(fx, 1))); const far2 = [15, 22, 32, 42][fx]; for (const g of R.grass.tiles) { const dx = g.x - cam.o[0], dz = g.z - cam.o[2], d = Math.hypot(dx, dz); if (d > far2 || (d > 8 && dx * f[0] + dz * f[2] < 0)) continue; gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 8, Math.ceil(g.n * clamp(1.4 - d / far2, .25, 1) * (fx ? 1 : .5))); } }
    }
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); const MP = lit(prog('model', fx)); models(R.queue, MP); gl.disable(gl.CULL_FACE);
    if (!R.studio) { lit(prog('sky')).set('cr', cr).set('cu', cu).set('cf', f); gl.depthMask(false); fullScreen(); gl.depthMask(true); }
    const resolve = (to, bits) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, bits, gl.NEAREST); }, smoky = R.parts.length || R.smokes.length;
    if (fx && !R.studio) {   // contact shadows and sunbeams
        resolve(T.f, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, T.hw, T.hh); const px = [1 / T.hw, 1 / T.hh], blur = (P, tA, fA, tB, fB, k) => { for (const [src, dst, x, y] of [[tA, fB, 1, 0], [tB, fA, 0, 1]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst); bindTex(11, gl.TEXTURE_2D, src); prog('blur2').use().set('b', [px[0] * x, px[1] * y, k, 0]); fullScreen(); } };
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.faa); prog('ao', fx).use().set('zp', zp).set('tn', [t * a, t]); fullScreen(); blur(0, T.aoa, T.faa, T.aob, T.fab, 0); const dens = mood('dens'), beams = fx > 1 && dens > 0;
        if (beams) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.fva); prog('vol', fx).use().set('zp', zp).set('cr', cr).set('cu', cu).set('cf', f).set('eye', cam.o).set('sunD', SUN).set('sunC', SUNC).set('mS', R.mS).set('now', now % 1000).set('dens', dens); fullScreen(); blur(0, T.voa, T.fva, T.vob, T.fvb, 1); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); bindTex(19, gl.TEXTURE_2D, T.aoa); bindTex(20, gl.TEXTURE_2D, beams ? T.voa : T.aoa); bindTex(11, gl.TEXTURE_2D, T.c); prog('comp').use().set('k', [.95, beams ? 1 : 0]); fullScreen(); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    }
    // water
    if (!R.studio && R.water.length) {
        const wet_ = R.water.filter(w => inView(w, vp) && near2(w, cam.o) < 9000);
        if (R.gi.done >= BAKE_DIRS) for (const w of wet_) if (w.C.fresh < 6) { if (!w.C.t) w.C.t = cubeTex(); do cubeSide(w.at, lit, w.C); while (R.fastBake && w.C.fresh < 6); if (!R.fastBake) break; }
        const ready = wet_.filter(w => w.C.t); if (ready.length) {
            const under = fx > 0 || !PHONE; if (!fx && under) resolve(T.f, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); bindTex(17, gl.TEXTURE_2D, T.c); bindTex(18, gl.TEXTURE_2D, T.z);
            R.rings = R.rings.filter(q => now - q.t < 2.6 && now >= q.t); rg_.fill(0); R.rings.slice(-8).forEach((q, i) => rg_.set([q.x, q.z, now - q.t, q.a], i * 4)); const F = R.fall || [0, 0, 0, 0, 0];
            lit(prog('water', fx)).set('pvp', vp).set('histOn', 1).set('zp', zp).set('wr', r).set('wu', u).set('ref', under ? 1 : 0).arr('RP', rg_, 4).set('FA', F.slice(0, 4)).set('FB', [F[4], 0, 0, 0]);
            for (const w of ready.sort((p, q) => q.fall - p.fall || near2(q, cam.o) - near2(p, cam.o))) { gl.depthMask(w.fall); bindTex(16, gl.TEXTURE_CUBE_MAP, w.C.t); w.mesh.draw(); } gl.depthMask(true); gl.disable(gl.BLEND); if (CUBE.t) bindTex(16, gl.TEXTURE_CUBE_MAP, CUBE.t);
        }
    }
    // smoke, fire, sparks
    if (smoky) {
        if (!fx) resolve(T.f, gl.DEPTH_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        const sm = () => { if (!R.smokes.length) return; gl.disable(gl.DEPTH_TEST); sp1.fill(0); R.smokes.slice(0, 8).forEach((s, i) => { sp1.set([...s.o, s.a], i * 4); }); smokeUpload(); bindTex(UNIT.smokeT, gl.TEXTURE_3D, SMOKETEX); const lum = ENV.skyLo.map((v, i) => clamp(v * .22 + SUNC[i] * .035, .055, .6)), top = ENV.skyLo.map((v, i) => clamp(v * .34 + SUNC[i] * .135, .16, 1.0)); prog('smoke', PHONE ? 0 : 1).use().set('cLo', lum).set('cHi', top).set('cr', cr).set('cu', cu).set('cf', f).set('eye', cam.o).set('sunD', SUN).set('zp', zp).set('now', now % 1000).arr('SP', sp1, 4); fullScreen(); gl.enable(gl.DEPTH_TEST); };
        const pt = () => { const n = Math.min(R.parts.length, partI.max); if (!n) return; const A = partI.a; for (let i = 0; i < n; i++) A.set(R.parts[i], i * 12); partI.up(n); prog('part').use().set('vp', vp).set('cr', r).set('cu', u).set('eye', cam.o).set('zp', zp).set('now', now % 1000); partI.draw(n); }; pt(); sm(); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (R.hands.length) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.depthRange(0, .06); gl.enable(gl.CULL_FACE); const HP = lit(prog('model', fx)).set('vp', mul(persp(R.handFov || 1.0, a, .02, 12), view)); models(R.hands, HP, R.lefty); gl.disable(gl.CULL_FACE); gl.depthRange(0, 1); }
    const last = T.f2 && !R.studio ? T.f2 : T.f, pic = T.f2 && !R.studio ? T.c2 : T.c; resolve(last, gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); R.pvp = vp; R.lastEye = [...cam.o]; R.histOk = fx > 1;
    const B = T.B, pass = (n, dst, w, h, src, b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.viewport(0, 0, w, h); bindTex(11, gl.TEXTURE_2D, src); prog(n).use().set('b', b); fullScreen(); }, bloom = o.bloom && B.length > 2, seeing = fx > 0 && !R.studio;
    if (bloom || seeing) { for (let i = 0; i < B.length; i++) { const q = i ? B[i - 1] : { t: pic, w: W, h: H }; pass('down', B[i].f, B[i].w, B[i].h, q.t, [1 / q.w, 1 / q.h, i ? 0 : 1, 0]); } }
    if (seeing) { gl.bindFramebuffer(gl.FRAMEBUFFER, R.expF); gl.viewport(0, 0, 1, 1); bindTex(11, gl.TEXTURE_2D, B[B.length - 1].t); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, R.expNew || jump || R.fastBake ? 1 : 1 - Math.exp(-dt * 1.7)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); prog('exp').use().set('k', mood('eye')); fullScreen(); gl.disable(gl.BLEND); R.expNew = false; }
    if (bloom) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, .42); gl.blendFunc(gl.ONE, gl.CONSTANT_ALPHA); for (let i = B.length - 1; i > 0; i--) pass('up', B[i - 1].f, B[i - 1].w, B[i - 1].h, B[i].t, [1 / B[i].w, 1 / B[i].h, .58, 0]); gl.disable(gl.BLEND); }
    const m4 = mood('mix'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); bindTex(11, gl.TEXTURE_2D, pic); bindTex(12, gl.TEXTURE_2D, B[0].t); bindTex(21, gl.TEXTURE_2D, R.exp); prog('post', Math.min(fx, 1)).use().set('gr', [R.grade.bright, R.grade.contrast, R.grade.sat, R.grade.vig === false ? 0 : 1]).set('fx', [R.white, bloom ? .085 : 0, o.sharpen || 0, seeing ? 1 : 0]).set('gLift', R.studio ? MOOD.lift : mood('lift')).set('gGain', R.studio ? MOOD.gain : mood('gain')).set('gMix', R.studio ? [1, 1, 0, 0] : m4).set('now', now % 7); fullScreen(); gl.bindVertexArray(null);
};
const WHITE = [1, 1, 1, 0], NOSKIN = [0, 0, 0, 0]; 
// k: a painted skin {tex, box, metal, rough, acc, pearl, wear, flip}, or nothing for the plain gun
function wearSkin(P, k) { if (!k) { P.set('skP', NOSKIN); return; } bindTex(14, gl.TEXTURE_2D, k.tex); const b = k.box; P.set('skB', [b.z0, b.y0, 1 / (b.z1 - b.z0), 1 / (b.y1 - b.y0)]).set('skP', [1, k.wear, k.metal, k.rough]).set('skA', [...k.acc, k.pearl]).set('skF', k.map || (k.flip ? 1 : 0)).set('coat', k.coat || 0); }
const push = (mesh, M, tint) => R.queue.push({ mesh, M, tint });

// small pictures of the guns for the buy menu, the kill feed and the armory list
function snapshot(meshes, w, h, box, skin) {
    const T = { c: tex2D(w, h, 'rgba8', gl.NEAREST) }, f = gl.createFramebuffer(), z = gl.createRenderbuffer(), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.c, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const cy = (box.y0 + box.y1) / 2, cz = (box.z0 + box.z1) / 2, k = Math.max((box.z1 - box.z0) / 2 / (w / h), (box.y1 - box.y0) / 2) * 1.04, eye = [-3, cy, cz], v = ortho(eye, [1, 0, 0], k * w / h, k, 2.4, 3.6);
    const MP = prog('model').use().set('vp', v).set('eye', eye).set('studio', 1).set('tint', WHITE); gl.frontFace(gl.CCW); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); const Z = mat([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); wearSkin(MP, skin); for (const m of meshes) { MP.set('M', Z); m.draw(); } gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((h - 1 - j) * w + i) * 4, d = (j * w + i) * 4, al = px[s + 3] / 255 || 1; for (let q = 0; q < 3; q++) im.data[d + q] = Math.pow(Math.min(1, px[s + q] / 255 / al), .4545) * 255; im.data[d + 3] = px[s + 3]; } x.putImageData(im, 0, 0); gl.deleteTexture(T.c); gl.deleteRenderbuffer(rc); gl.deleteRenderbuffer(z); gl.deleteFramebuffer(f); gl.deleteFramebuffer(ms); return c.toDataURL();
}
