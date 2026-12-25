// STRIKE ZONE — smoke that fills the space it is in, and can be blown open. A smoke is a block of small cubes (40 cm), each with its own density.
// It spreads from the canister like water: round corners, through doors, never through walls. Eyes, bots and the picture all use the same cubes.
'use strict';
const SMK = { c: .4, nx: 26, ny: 12, nz: 26, max: 8 }; SMK.n = SMK.nx * SMK.ny * SMK.nz;
const SMOKETEX = vol3(UNIT.smokeT, SMK.nx, SMK.ny, SMK.nz * SMK.max, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null);
// a touch wider than the wall itself, so that thin walls can't slip between two cubes
const smokeWall = (x, y, z) => { for (const b of cellBoxes(x, z)) if (!b.clip && !b.veil && x > b.x0 - .08 && x < b.x1 + .08 && z > b.z0 - .08 && z < b.z1 + .08 && y > b.y0 - .04 && y < b.y1 + .04) return true; return false; };
function smokeMake(x, y, z) {
    // it spreads faster here and slower there, which gives a lumpy cloud instead of a dome
    const p0 = x * 1.7 + z * 2.3, lump = (i, j, k) => 1 + .16 * Math.sin(i * .55 + p0) * Math.sin(k * .50 + p0 * 1.3) + .15 * Math.sin(i * 1.05 + j * .8 + p0 * .7) * Math.cos(k * .95 - j * .6);
    const { c, nx, ny, nz, n } = SMK, s = { x, y: y + 1.35, z, r: .1, a: 0, t: 0, o: [Math.round((x - nx * c / 2) / c) * c, Math.round((y - .3) / c) * c, Math.round((z - nz * c / 2) / c) * c], d: new Float32Array(n).fill(1e9), den: new Uint8Array(n), k: new Float32Array(n), on: new Float32Array(n), off: new Float32Array(n), far: 0, busy: 0 };
    const at_ = (i, j, k) => [s.o[0] + (i + .5) * c, s.o[1] + (j + .5) * c, s.o[2] + (k + .5) * c], id = (i, j, k) => (k * ny + j) * nx + i, free = new Int8Array(n), open = (i, j, k) => { const q = id(i, j, k); if (!free[q]) { const p = at_(i, j, k); free[q] = p[1] < -.05 || smokeWall(...p) ? 2 : 1; } return free[q] === 1; };
    let i0 = clamp(Math.floor((x - s.o[0]) / c), 1, nx - 2), j0 = clamp(Math.floor((y + .25 - s.o[1]) / c), 0, ny - 2), k0 = clamp(Math.floor((z - s.o[2]) / c), 1, nz - 2); for (let u = 0; u < 4 && !open(i0, j0, k0); u++) j0 = Math.min(ny - 2, j0 + 1);
    // nearest cubes first, until the cloud is big enough. Buckets of 5 cm keep that quick
    const B = [[[i0, j0, k0]]], dist = s.d; dist[id(i0, j0, k0)] = 0; let count = 0; const N8 = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) if (a || b || e) N8.push([a, b, e, Math.hypot(a, b * (b > 0 ? 1.12 : 1), e) * c]);
    const done = new Uint8Array(n); for (let q = 0; q < B.length && count < 2300; q++) { const L = B[q]; if (!L) continue; for (let h = 0; h < L.length && count < 2300; h++) { const [i, j, k] = L[h], me_ = id(i, j, k); if (done[me_]) continue; done[me_] = 1; count++; s.far = Math.max(s.far, dist[me_]);
        for (const [a, b, e, w] of N8) { const I = i + a, J = j + b, K = k + e; if (I < 1 || K < 1 || J < 0 || I > nx - 2 || K > nz - 2 || J > ny - 2) continue; const m = id(I, J, K), v = dist[me_] + w * lump(I, J, K); if (done[m] || v >= dist[m] || v > 5.6 || !open(I, J, K)) continue; if (Math.abs(a) + Math.abs(b) + Math.abs(e) > 1) { if ((a && !open(I, j, k)) || (b && !open(i, J, k)) || (e && !open(i, j, K))) continue; } dist[m] = v; const u = Math.round(v / .05); (B[u] || (B[u] = [])).push([I, J, K]); } } }
    for (let q = 0; q < n; q++) if (!done[q]) dist[q] = 1e9; return s;
}
const smokeSpot = (s, x, y, z) => { const i = Math.floor((x - s.o[0]) / SMK.c), j = Math.floor((y - s.o[1]) / SMK.c), k = Math.floor((z - s.o[2]) / SMK.c); return i < 0 || j < 0 || k < 0 || i >= SMK.nx || j >= SMK.ny || k >= SMK.nz ? -1 : (k * SMK.ny + j) * SMK.nx + i; };
// opens the smoke around a point: strong in the middle, soft at the edge. It stays open for `hold` seconds, then closes from the outside in
function smokeOpen(s, x, y, z, R, k, hold, back, speed = 34) {
    const c = SMK.c, I = v => Math.floor(v / c), i0 = Math.max(0, I(x - R - s.o[0])), i1 = Math.min(SMK.nx - 1, I(x + R - s.o[0])), j0 = Math.max(0, I(y - R - s.o[1])), j1 = Math.min(SMK.ny - 1, I(y + R - s.o[1])), k0 = Math.max(0, I(z - R - s.o[2])), k1 = Math.min(SMK.nz - 1, I(z + R - s.o[2]));
    for (let q = k0; q <= k1; q++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const m = (q * SMK.ny + j) * SMK.nx + i; if (s.d[m] > 1e8) continue; const d = Math.hypot(s.o[0] + (i + .5) * c - x, s.o[1] + (j + .5) * c - y, s.o[2] + (q + .5) * c - z); if (d > R) continue; const v = k * (1 - sstep(.72, 1, d / R)); if (s.t < s.off[m] && s.k[m] > v) continue; s.k[m] = v; s.on[m] = s.t + d / speed; s.off[m] = s.t + hold + (1 - d / R) * back; } s.busy = Math.max(s.busy, s.t + hold + back + 1.2);
}
// how dense a cube is right now, 0 to 1
function smokeDen(s, m) { const d = s.d[m]; if (d > 1e8) return 0; let v = clamp((s.front - d) / 1.25, 0, 1); if (s.k[m] > 0 && s.t > s.on[m]) { const back = clamp((s.t - s.off[m]) / 1.0, 0, 1); if (back >= 1) s.k[m] = 0; else v *= 1 - s.k[m] * clamp((s.t - s.on[m]) / .06, 0, 1) * (1 - back * back * (3 - 2 * back)); } return v; }
function smokeTick(dt) {
    for (const s of [...smokes]) {
        s.t += dt; if (s.t > NADES.smoke.time) { smokes.splice(smokes.indexOf(s), 1); continue; } s.a = clamp(s.t / .35, 0, 1) * clamp((NADES.smoke.time - s.t) / 2.5, 0, 1); s.r = NADES.smoke.radius * (1 - Math.exp(-s.t * 4)); s.front = (s.far + .95) * (1 - Math.exp(-s.t * 2.9));
        if (s.t < 2.6 || s.t < s.busy || !s.still) { for (let m = 0; m < SMK.n; m++) s.den[m] = smokeDen(s, m) * 255; s.new = true; s.still = s.t >= 2.6 && s.t >= s.busy; }
    }
}
// is there enough smoke between two points to hide somebody?
function smoked(ax_, ay, az, bx, by, bz) {
    const dx = bx - ax_, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1, w = SMK.nx * SMK.c, h = SMK.ny * SMK.c; let sum = 0;
    for (const s of smokes) {
        if (s.a < .35) continue; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[ax_, dx, s.o[0], s.o[0] + w], [ay, dy, s.o[1], s.o[1] + h], [az, dz, s.o[2], s.o[2] + w]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t0 = 2; continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (t0 >= t1) continue; const st = .25 / L; for (let t = t0 + st / 2; t < t1; t += st) { const m = smokeSpot(s, ax_ + dx * t, ay + dy * t, az + dz * t); if (m >= 0) sum += s.den[m] / 255 * .25; if (sum * s.a > .8) return true; }
    } return false;
}
// a grenade goes off: it blows a big hole that closes again after about a second
function smokeBlast(x, y, z, R = 5.4) { for (const s of smokes) if (Math.hypot(s.x - x, s.z - z) < 5.2 + R) smokeOpen(s, x, y + .4, z, R, 1, .95, .75); }
// bullets pull thin tunnels through it for a moment
function smokeShot(a, b) { if (!smokes.length) return; const d = sub(b, a), L = len(d) || 1; for (const s of smokes) { if (s.a < .3) continue; const c = dot(sub([s.x, s.y, s.z], a), d) / L, t0 = Math.max(0, c - 6.5), t1 = Math.min(L, c + 6.5); for (let t = t0; t < t1; t += .32) { const p = add(a, d, t / L); if (smokeSpot(s, ...p) >= 0) smokeOpen(s, ...p, .46, .85, .12, .12, 200); } } }
function smokeUpload() { smokes.slice(0, SMK.max).forEach((s, i) => { if (!s.new && s.slot === i) return; s.new = false; s.slot = i; bindTex(UNIT.smokeT, gl.TEXTURE_3D, SMOKETEX); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, i * SMK.nz, SMK.nx, SMK.ny, SMK.nz, gl.RED, gl.UNSIGNED_BYTE, s.den); }); }

// ================================================================ marks that sit on the surface you see
// What you bump into is made of simple boxes, what you see is not. So for every bullet a tiny picture of the spot is taken, looking along the shot,
// and the mark goes exactly there, turned the way the surface is turned. The answer comes a frame or two later, so nothing has to wait for it.
const PROBE = { q: [], wait: [], n: 8, side: 8, h: .055, back: .3, L: 1.5, on: true };
function probeInit() {
    const S = PROBE.n * PROBE.side; PROBE.P = new Prog('layout(location=0)in vec3 p;uniform mat4 vp;void main(){gl_Position=vp*vec4(p,1.);}', 'out vec4 o;void main(){float z=clamp(gl_FragCoord.z,0.,.99999)*255.;float a=floor(z);z=(z-a)*255.;float b=floor(z);o=vec4(a/255.,b/255.,z-b,1.);}'); const t = tex2D(S, S, 'rgba8', gl.NEAREST), d = gl.createRenderbuffer(); PROBE.f = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, PROBE.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); PROBE.S = S;
}
// d = the way the bullet flies. cb(place, direction) when something is really there, cb(null) when the shot only met the empty corner of a box
function surfaceAt(p, n, d, cb) {
    if (dot(d, n) > 0) d = d.map(v => -v); const far = Math.hypot(p[0] - cam.x, p[1] - cam.y, p[2] - cam.z) > 70; if (far || !PROBE.on || NET.ghost || PROBE.q.length > 90) return cb(p, n); PROBE.q.push({ p, n, d, cb, t: time });
}
function probeFrame() {
    for (const w of [...PROBE.wait]) { const s = gl.clientWaitSync(w.sync, 0, 0); if (s !== gl.ALREADY_SIGNALED && s !== gl.CONDITION_SATISFIED) { if (++w.age < 40) continue; w.jobs.forEach(j => j.cb(j.p, j.n)); PROBE.on = ++PROBE.bad < 4; } else { const a = new Uint8Array(PROBE.S * PROBE.S * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, w.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); w.jobs.forEach((j, i) => probeRead(j, a, i)); } gl.deleteSync(w.sync); gl.deleteBuffer(w.b); PROBE.wait.splice(PROBE.wait.indexOf(w), 1); }
    if (!PROBE.q.length || !WORLDMESH) return; if (!PROBE.P) { probeInit(); PROBE.bad = 0; } const jobs = PROBE.q.splice(0, PROBE.side * PROBE.side > 24 && !PHONE ? 24 : 10), { n, side: K, h, back, L } = PROBE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, PROBE.f); gl.viewport(0, 0, PROBE.S, PROBE.S); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.depthRange(0, 1); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); PROBE.P.use(); gl.bindVertexArray(WORLDMESH.vao);
    jobs.forEach((j, i) => {
        const D = j.d, r = norm(cross(D, Math.abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = cross(r, D), o = add(j.p, D, -back); j.r = r; j.u = u; j.o = o; const e = add(o, D, L), row = (v, k, c) => [v[0] * k, v[1] * k, v[2] * k, -dot(v, o) * k + c], X = row(r, 1 / h, 0), Y = row(u, 1 / h, 0), Z = row(D, 2 / L, -1);
        PROBE.P.set('vp', [X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, X[3], Y[3], Z[3], 1]); gl.viewport(i % K * n, (i / K | 0) * n, n, n);
        for (const T of WORLDMESH.tiles) { let hit = true; for (let a = 0; a < 3; a++) if (Math.min(o[a], e[a]) - h > T.hi[a] || Math.max(o[a], e[a]) + h < T.lo[a]) { hit = false; break; } if (hit) gl.drawArrays(gl.TRIANGLES, T.from, T.n); }
    });
    gl.bindVertexArray(null); const b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, PROBE.S * PROBE.S * 4, gl.STREAM_READ); gl.readPixels(0, 0, PROBE.S, PROBE.S, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); PROBE.wait.push({ sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), b, jobs, age: 0 }); gl.flush();
}
function probeRead(j, a, i) {
    const { n, side: K, S, h, L } = PROBE, z = (x, y) => { const q = (((i / K | 0) * n + y) * S + i % K * n + x) * 4; return a[q + 3] ? (a[q] + (a[q + 1] + a[q + 2] / 255) / 255) / 255 * L : -1; }, m = n / 2, C = [z(m, m), z(m - 1, m), z(m, m - 1), z(m - 1, m - 1)].filter(v => v >= 0).sort((p, q) => p - q); if (C.length < 3) return j.cb(null); const c = C[C.length >> 1];
    // the plane through the pixels around the middle gives the direction of the surface
    let sx = 0, sy = 0, sz = 0, xx = 0, yy = 0, xy = 0, xz = 0, yz = 0, k = 0; const P = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = z(x, y); if (v < 0 || Math.abs(v - c) > .09) continue; P.push([(x + .5 - m) / m * h, (y + .5 - m) / m * h, v]); } k = P.length; if (k < 14) return j.cb(null); for (const [x, y, v] of P) { sx += x; sy += y; sz += v; } sx /= k; sy /= k; sz /= k; for (const [x, y, v] of P) { const X = x - sx, Y = y - sy, Z = v - sz; xx += X * X; yy += Y * Y; xy += X * Y; xz += X * Z; yz += Y * Z; }
    const D = xx * yy - xy * xy; let gx = 0, gy = 0; if (Math.abs(D) > 1e-12) { gx = (xz * yy - yz * xy) / D; gy = (yz * xx - xz * xy) / D; } gx = clamp(gx, -6, 6); gy = clamp(gy, -6, 6); const N = norm(add(add(j.d.map(v => -v), j.r, gx), j.u, gy)); let on = 0; for (const [x, y, v] of P) if (Math.abs(v - sz - gx * (x - sx) - gy * (y - sy)) < .014) on++; // on a thin or strongly bent thing the mark is smaller, so that it doesn't stick out
    j.cb(add(add(j.o, j.d, c), N, .002), N, clamp(on / (n * n) * 1.12, .42, 1));
}
