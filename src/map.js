// STRIKE ZONE — the maps. North (z = -44) is the Counter-Terrorist side, south the Terrorist side.
// Open space is carved out of a solid block; what is left becomes buildings (Sahil) or temple walls (Serpent). Everything you can bump into is in SOLIDS.
'use strict';
const SOLIDS = [];
const box = (x, z, w, d, h, y = 0, o = {}) => { const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h, pen: 0, kind: 'stone', ...o }; SOLIDS.push(s); return s; };   // pen = how thick a bullet can go through; 0 = never
let SITES = [], SPAWN = {}, PLACES = [], ENTRY = {}, MAP = null;   // filled in by loadMap()
const siteAt = e => SITES.find(s => Math.abs(e.x - s.x) < s.w / 2 && Math.abs(e.z - s.z) < s.d / 2 && Math.abs(e.y - s.y) < 1.4);
const placeAt = e => { const p = PLACES.find(p => e.x >= p[1] && e.z >= p[2] && e.x <= p[3] && e.z <= p[4]); return p ? p[0] : ''; };

let W = new Geo(), rng = seeded(7); const LAMPS = [], SIGNS = [], FLAMES = [];
const wm = (layer, tint = [1, 1, 1]) => W.mat(tint, layer);
const CELL = 2, GX = 56, GZ = 50, NX = GX, NZ = GZ, gridAt = (i, j) => i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : GRID[j * NX + i], GRID = new Uint8Array(NX * NZ);   // 0 town, 1 street, 2 roofed passage
const carve = (x0, z0, x1, z1, t = 1) => { for (let j = Math.round((z0 + GZ) / CELL); j < Math.round((z1 + GZ) / CELL); j++) for (let i = Math.round((x0 + GX) / CELL); i < Math.round((x1 + GX) / CELL); i++) GRID[j * NX + i] = t; };
const GLOWS = [];   // lit windows and lamps far away: [x, y, z, w, h, d, colour]
// something you can't walk through but can see and shoot through (the edge of the quay)
const clip = (x0, z0, x1, z1, h = 8) => SOLIDS.push({ x0, x1, z0, z1, y0: 0, y1: h, pen: 0, kind: 'stone', clip: true });
const ROOF = 3.6;

// ================================================================ facades
const WALLS_ = [{ l: LAYER.ochre, t: [1, .97, .92] }, { l: LAYER.white, t: [1, .98, .94] }, { l: LAYER.stone, t: [1, 1, 1] }, { l: LAYER.ochre, t: [1, .86, .76] }, { l: LAYER.brick, t: [1.05, 1, .95] }, { l: LAYER.white, t: [.98, .90, .76] }];
const SHUT = [[.36, .62, .66], [.42, .60, .42], [.62, .42, .30], [.40, .50, .68], [.80, .72, .56]];
// frame of a wall: u runs along it, y up, n points out into the street
// a solid part that stands out of the wall being built right now: u along the wall, v up, d metres out
const solidOut = (u0, u1, v0, v1, d, d0 = -.05, o = {}) => { const a = xf(W.T, [u0, v0, d0]), b = xf(W.T, [u1, v1, d]); SOLIDS.push({ x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]), z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]), pen: 0, kind: 'stone', ...o }); };
const wallFrame = (x, z, nx, nz) => mat([Math.abs(nz), 0, Math.abs(nx)], [0, 1, 0], [nx, 0, nz], [x, 0, z]);
// ---- cut the town into buildings
function town(o = {}) {
    const WALLS = o.walls || WALLS_, facade = o.front || facade_; FW = o.tint ? WALLS : WALLS_; FS = o.shut || SHUT;
    const used = new Uint8Array(NX * NZ), solid = (i, j) => !gridAt(i, j); const open = (i, j) => gridAt(i, j) > 0;
    const near = (i, j) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (open(i + a, j + b)) return true; return false; };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        if (!solid(i, j) || used[j * NX + i] || !near(i, j)) continue; const maxW = 5 + Math.floor(rng(3)), maxH = 5 + Math.floor(rng(3)); let w = 1, h = 1; const ok = (a, b) => a < NX && b < NZ && solid(a, b) && !used[b * NX + a] && near(a, b); while (w < maxW && ok(i + w, j)) w++; grow: while (h < maxH) { for (let a = 0; a < w; a++) if (!ok(i + a, j + h)) break grow; h++; } for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) used[(j + b) * NX + i + a] = 1;
        const x0 = i * 2 - GX, z0 = j * 2 - GZ, x1 = x0 + w * 2, z1 = z0 + h * 2, H = [5.6, 6.6, 7.4, 8.4, 9.6][Math.floor(rng(5))] + (Math.min(w, h) < 2 ? -1 : 0), st = Math.floor(rng(WALLS.length)); SOLIDS.push({ x0, x1, z0, z1, y0: 0, y1: H, pen: 0, kind: 'stone' });
        // every stretch of wall that faces a street gets a front
        const run = (n, cell, put) => { let s = -1, t = 0; for (let k = 0; k <= n; k++) { const v = k < n ? cell(k) : 0; if (v !== t) { if (t) put(s, k, t); s = k; t = v; } } };
        const f = (x, z, nx, nz, L, t) => facade(x, z, nx, nz, L, t === 2 ? ROOF : H, st, t === 2);
        run(w, a => gridAt(i + a, j - 1), (a, b, t) => f(x0 + a * 2, z0, 0, -1, (b - a) * 2, t)); run(w, a => gridAt(i + a, j + h), (a, b, t) => f(x0 + a * 2, z1, 0, 1, (b - a) * 2, t));
        run(h, b => gridAt(i - 1, j + b), (a, b, t) => f(x0, z0 + a * 2, -1, 0, (b - a) * 2, t)); run(h, b => gridAt(i + w, j + b), (a, b, t) => f(x1, z0 + a * 2, 1, 0, (b - a) * 2, t));
        const wl = WALLS[st % WALLS.length]; wm(LAYER.concrete, [1.0, .92, .80]).quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, 1, 0]); wm(wl.l, wl.t); for (const [a, b, c, d] of [[x0, x1, z0, z0 + .3], [x0, x1, z1 - .3, z1], [x0, x0 + .3, z0, z1], [x1 - .3, x1, z0, z1]]) W.box((a + b) / 2, H + .22, (c + d) / 2, b - a, .5, d - c); wm(wl.l, wl.t); for (const [a, c, n, L] of [[x0, z0, [0, 0, -1], w], [x0, z1, [0, 0, 1], w], [x0, z0, [-1, 0, 0], h], [x1, z0, [1, 0, 0], h]]) { const e = n[0] ? [0, 0, L * 2] : [L * 2, 0, 0], X = a - n[0] * .03, Z = c - n[2] * .03; W.quad([X, 3.6, Z], [X + e[0], 3.6, Z + e[2]], [X + e[0], H, Z + e[2]], [X, H, Z], n); }
        if (o.roof) o.roof(x0, z0, x1, z1, H, st); else roofStuff(x0, z0, x1, z1, H, wl);
    }
    // roofs over the passages; the town carries on above them
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (gridAt(i, j) === 2 && !used[j * NX + i]) { let w = 1, h = 1; while (gridAt(i + w, j) === 2 && !used[j * NX + i + w] && w < 7) w++; for (; gridAt(i, j + h) === 2 && h < 7; h++) { let ok = 1; for (let a = 0; a < w; a++) if (gridAt(i + a, j + h) !== 2 || used[(j + h) * NX + i + a]) ok = 0; if (!ok) break; } for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) used[(j + b) * NX + i + a] = 1;
        const x0 = i * 2 - GX, z0 = j * 2 - GZ, x1 = x0 + w * 2, z1 = z0 + h * 2, H = 6.2 + Math.floor(rng(3)) * .8; SOLIDS.push({ x0, x1, z0, z1, y0: ROOF, y1: H, pen: 0, kind: 'stone' }); wm(o.over || LAYER.ochre, o.overT || [1, .95, .86]); W.box((x0 + x1) / 2, (ROOF + H) / 2, (z0 + z1) / 2, x1 - x0, H - ROOF, z1 - z0); wm(LAYER.darkwood, [1.25, 1.15, 1.05]); if (x1 - x0 > z1 - z0) for (let x = x0 + 1; x < x1; x += 2) W.box(x, ROOF - .11, (z0 + z1) / 2, .20, .24, z1 - z0); else for (let z = z0 + 1; z < z1; z += 2) W.box((x0 + x1) / 2, ROOF - .11, z, x1 - x0, .24, .20); }
    if (o.sky) { const L_ = LITE; LITE = true; o.sky(); LITE = L_; return; }   // far away, so built simply
    // skyline beyond the walls
    for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283 + rng(.06), d = rng(72, 104), x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * .95, w = rng(7, 15), h = rng(6, 15), l = rng(7, 15), wl = WALLS[k % 6]; wm(wl.l, wl.t).box(x, h / 2, z, w, h, l); wm(LAYER.concrete, [1.05, .97, .85]).box(x, h + .15, z, w + .4, .3, l + .4); wm(LAYER.glass, [.7, .8, .9]); for (let y = 3; y < h - 1.6; y += 3.1) for (const s of [-1, 1]) { for (let u = -w / 2 + 1.6; u < w / 2 - 1; u += 3) W.box(x + u, y, z + s * l / 2, 1, 1.5, .08); for (let u = -l / 2 + 1.6; u < l / 2 - 1; u += 3) W.box(x + s * w / 2, y, z + u, .08, 1.5, 1); } }
    const tower = (x, z, h, r) => { wm(LAYER.white, [1, .95, .84]).cyl([x, 0, z], [x, h, z], r, r * .82, 16); wm(LAYER.concrete, [1.1, 1.02, .9]).cyl([x, h * .72, z], [x, h * .72 + .5, z], r * 1.35, r * 1.35, 16).cyl([x, h, z], [x, h + .5, z], r * 1.2, r * 1.2, 16); wm(LAYER.white, [1, .95, .84]).cyl([x, h + .5, z], [x, h + 3, z], r * .62, r * .62, 12); wm(LAYER.tiles, [.7, 1, 1.05]).ball(x, h + 3, z, r * .85, r * 1.25, r * .85, 16, 0, 1); }; tower(-62, -50, 25, 2.1); tower(60, 34, 21, 1.8); wm(LAYER.white, [1, .96, .86]).box(20, 7, -66, 22, 14, 18); wm(LAYER.tiles, [.65, .95, 1.05]).ball(20, 14, -66, 8.4, 7.6, 8.4, 28, 0, 1);
    wm(LAYER.sand, [1.02, 1, .96]).quad([-240, -.02, -240], [240, -.02, -240], [240, -.02, 240], [-240, -.02, 240], [0, 1, 0]);
}
// ---- floors: paved squares, sandy streets
function floors() { const p = (l, x0, z0, x1, z1, t = [1, 1, 1], y = .004) => wm(l, t).quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]); p(LAYER.paving, -14, 30, 14, 42); p(LAYER.paving, -12, -42, 12, -32); p(LAYER.paving, -6, -32, 6, 24); p(LAYER.paving, 4, 24, 12, 30); p(LAYER.paving, 24, -34, 44, -12); p(LAYER.tiles, -44, -34, -24, -14, [.98, .95, .9]); p(LAYER.paving, 6, 14, 34, 20, [.95, .92, .88]); p(LAYER.concrete, -42, -14, -36, 14, [.92, .86, .78]); p(LAYER.concrete, -36, 16, -6, 22, [.92, .86, .78]); p(LAYER.paving, -26, -14, -6, 4, [1.02, .98, .92]); }

// ================================================================ building blocks for the streets
const JOBS = [];
function wallSeg(x, z, w, d, h, l = LAYER.stone, t = [1, 1, 1], y = 0, cap = true) { box(x, z, w, d, h, y, { kind: 'stone' }); wm(l, t).box(x, y + h / 2, z, w, h, d); if (cap) wm(LAYER.concrete, [1.12, 1.04, .92]).box(x, y + h + .06, z, w + .14, .14, d + .14, .025); if (!y) wm(LAYER.concrete, [.95, .87, .75]).box(x, .2, z, w + .08, .4, d + .08, .02); }
// a gateway across a street. along = 'x' means the wall runs left-right. gaps = [[from, to], …]
function gate(along, c, a, b, h, gaps, th = 1, gh = 3, l = LAYER.stone, t = [1, 1, 1]) {
    const seg = (p, q, y, k) => along === 'x' ? wallSeg((p + q) / 2, c, q - p, th, k, l, t, y, false) : wallSeg(c, (p + q) / 2, th, q - p, k, l, t, y, false); let p = a; for (const [g0, g1] of gaps) { if (g0 > p) seg(p, g0, 0, h); seg(g0, g1, gh, h - gh); p = g1;
        // round the top of the opening
        const m = (g0 + g1) / 2, r = (g1 - g0) / 2, n = 12, ry = Math.min(r, .9); wm(l, t); W.push(along === 'x' ? mat([1, 0, 0], [0, 1, 0], [0, 0, 1], [m, gh - ry, c]) : mat([0, 0, 1], [0, 1, 0], [1, 0, 0], [c, gh - ry, m])); for (let i = 0; i < n; i++) { const A = Math.PI * i / n, B = Math.PI * (i + 1) / n, P = q => [Math.cos(q) * r, Math.sin(q) * ry], u = P(A), v = P(B); for (const s of [-1, 1]) { W.tri([u[0], u[1], s * th / 2], [v[0], v[1], s * th / 2], [Math.abs(A - Math.PI / 2) < .8 ? (u[0] + v[0]) / 2 : Math.sign(Math.cos(A)) * r, ry, s * th / 2], [0, 0, s]); W.quad([u[0], u[1], s * th / 2], [v[0], v[1], s * th / 2], [v[0], ry, s * th / 2], [u[0], ry, s * th / 2], [0, 0, s]); } W.quad([u[0], u[1], -th / 2], [v[0], v[1], -th / 2], [v[0], v[1], th / 2], [u[0], u[1], th / 2], norm([-u[0] / r, -u[1] / ry, 0])); } wm(LAYER.concrete, [1.15, 1.06, .94]); for (let i = 0; i < n; i++) { const A = Math.PI * (i + .5) / n; W.push(at(Math.cos(A) * (r + .10), Math.sin(A) * (ry + .10), 0, 0, 0, A)); W.box(0, 0, 0, .24, Math.PI * r / n * 1.04, th + .10, .015); W.pop(); } W.pop(); }
    if (b > p) seg(p, b, 0, h); wm(LAYER.concrete, [1.12, 1.04, .92]); if (along === 'x') W.box((a + b) / 2, h + .08, c, b - a, .18, th + .2, .03); else W.box(c, h + .08, (a + b) / 2, th + .2, .18, b - a, .03);
}
function sandbags(x, z, w, d, h = 1.05) { box(x, z, w, d, h, 0, { kind: 'sand', pen: 0 }); const al = w > d, L = al ? w : d, n = Math.round(L / .52), rows = Math.round(h / .21); for (let r = 0; r < rows; r++) for (let i = 0; i < n + r % 2; i++) for (const k of (al ? d : w) > .7 ? [-1, 1] : [0]) { const u = -L / 2 + (i + (r % 2 ? 0 : .5)) * L / n, v = k * (al ? d : w) * .24 + rng(-.02, .02); { const g = rng(.82, 1.05); wm(LAYER.burlap, [.92 * g, .88 * g, .80 * g]); } W.push(at(x + (al ? u : v), r * .205 + .11, z + (al ? v : u), 0, (al ? Math.PI / 2 : 0) + rng(-.08, .08))); W.loft([[-.115, .11, .20, 0, 0, 3], [-.05, .165, .27, 0, 0, 3], [.05, .165, .27, 0, 0, 3], [.115, .11, .20, 0, 0, 3]], 10); W.pop(); } }
function stairs(x, z, w, dir, top, sides = [], run = .32) { const n = Math.ceil(top / .18); for (const s of sides) wallSeg(x + dir[0] * n * run / 2 + (dir[1] ? s * (w / 2 + .16) : 0), z + dir[1] * n * run / 2 + (dir[0] ? s * (w / 2 + .16) : 0), dir[0] ? n * run + .3 : .32, dir[1] ? n * run + .3 : .32, top + .72); for (let i = 0; i < n; i++) { const h = top * (i + 1) / n, o = (n - i - .5) * run; const cx = x + dir[0] * o, cz = z + dir[1] * o, a = dir[0] ? run : w, b = dir[0] ? w : run; box(cx, cz, a, b, h, 0, { kind: 'stone', step: true }); wm(LAYER.concrete, [1.08, 1.0, .88]).box(cx, h / 2 - .006, cz, a, h - .012, b); wm(LAYER.stone, [1.05, 1, .95]).box(cx + dir[0] * .02, h - .03, cz + dir[1] * .02, a + (dir[0] ? .04 : 0), .06, b + (dir[1] ? .04 : 0), .01); } }
function platform(x0, z0, x1, z1, h, l = LAYER.paving, t = [1, 1, 1]) { box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h, 0, { kind: 'stone', step: true }); wm(LAYER.stone, [1, .97, .92]).box((x0 + x1) / 2, h / 2 - .03, (z0 + z1) / 2, x1 - x0, h - .06, z1 - z0); wm(LAYER.concrete, [1.1, 1.02, .9]).box((x0 + x1) / 2, h - .06, (z0 + z1) / 2, x1 - x0 + .10, .10, z1 - z0 + .10, .02); wm(l, t).quad([x0, h + .002, z0], [x1, h + .002, z0], [x1, h + .002, z1], [x0, h + .002, z1], [0, 1, 0]); }
function lamp(x, y, z, c = [1.0, .72, .40], r = 9, p = 1) { LAMPS.push({ p: [x, y, z], c, r, k: p }); }
function wallLamp(x, y, z, nx, nz) { W.push(wallFrame(x, z, nx, nz)); wm(LAYER.paint, [.14, .13, .12]).cyl([0, y, 0], [0, y + .06, .26], .014, .014, 6).cyl([0, y + .05, .26], [0, y - .02, .26], .10, .13, 8).box(0, y, .01, .10, .22, .03, .01); W.pop(); JOBS.push([x + nx * .26, y - .10, z + nz * .26]); lamp(x + nx * .35, y - .2, z + nz * .35); }
function stall(x, z, w, d, c, goods) { box(x, z, w, d, .92, 0, { pen: 1.2, kind: 'wood' }); wm(LAYER.planks, [.95, .9, .8]).box(x, .88, z, w, .07, d, .01).box(x, .45, z, w - .12, .78, d - .12); wm(LAYER.darkwood, [1.3, 1.2, 1.1]); for (const a of [-1, 1]) for (const b of [-1, 1]) W.box(x + a * (w / 2 - .05), 1.2, z + b * (d / 2 - .05), .07, 2.4, .07); W.push(at(x, 2.55, z)); const n = Math.round(w / .45); for (let i = 0; i < n; i++) { const p = -w / 2 - .2 + (w + .4) * i / n, q = p + (w + .4) / n; wm(LAYER.cloth, i % 2 ? [.94, .90, .82] : c); for (const s of [-1, 1]) W.quad([p, .16, 0], [q, .16, 0], [q, -.16, s * (d / 2 + .3)], [p, -.16, s * (d / 2 + .3)], norm([0, 1, s * .4])); } W.pop(); for (let i = 0; i < Math.floor(w / .55); i++) { const gx = x - w / 2 + .33 + i * .55; wm(LAYER.planks, [.85, .75, .6]).box(gx, .98, z, .48, .13, d * .7); wm(LAYER.render, goods[i % goods.length]); for (let k = 0; k < 9; k++) W.ball(gx - .14 + (k % 3) * .14, 1.07 + (k % 2) * .03, z - d * .22 + (k / 3 | 0) * d * .22, .068, .062, .068, 8); } }
function cable(a, b, sag, flags) { let p = a; const n = 14; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]; wm(LAYER.paint, [.08, .08, .08]).cyl(p, q, .012, .012, 4, false); if (flags && i < n) { const d = norm(sub(q, p)), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; wm(LAYER.cloth, [[.80, .28, .20], [.92, .74, .30], [.30, .52, .62], [.92, .88, .80]][i % 4]).tri(add(m, d, -.17), add(m, d, .17), [m[0], m[1] - .42, m[2]], [d[2], 0, -d[0]]); } p = q; } }
const sign = (id, x, y, z, nx, nz, s) => SIGNS.push([id, [x + nx * .012, y, z + nz * .012], [nx, 0, nz], s]);

// ================================================================ dressing the streets, one area at a time
function dress() {
    const RED = [.72, .26, .18], BLU = [.24, .42, .56], GRN = [.32, .46, .34], YEL = [.86, .64, .24], fruit = [[.90, .50, .12], [.78, .16, .10], [.36, .58, .18], [.88, .76, .24], [.42, .18, .34]];
    // --- T spawn
    truck(-10.2, 36.5, 'z', [.62, .52, .36]); crate(11.6, 40.4, 1.4); crate(12.6, 38.9, 1.1); crate(11.5, 40.3, .9, 1.4); palm(-12.4, 31.6); palm(12.6, 31.4); pot(3, 41.4); pot(-3, 41.4); sandbags(-5.6, 31, 3, .7);
    gate('x', 26.5, 4, 12, 5.2, [[6, 10]], 1, 3.2, LAYER.stone); sign(ATLAS.graffiti, 3.9 + .1, 2, 28.3, 1, 0, 1.6);
    // --- mid
    wallSeg(-3.4, 19.2, 5.2, .8, 3.1, LAYER.ochre, [1, .95, .88]); truck(3.0, 8.6, 'z', [.30, .46, .52]); crate(-4.9, 12.6, 1.5); crate(-3.55, 12.9, 1.15); crate(-4.8, 12.5, 1.0, 1.5); barrel(5.5, 14.6, RED); barrel(5.4, 13.9, BLU);
    gate('x', -8.5, -6, 6, 5.6, [[-4.6, -1.2]], 1.1, 3, LAYER.stone); container(4.2, -14.6, 2.5, 5.4, [.62, .36, .26]); crate(1.9, -12.4, 1.25); barrel(-5.4, -13.4, GRN); barrel(-5.4, -14.1, YEL); sandbags(-3.6, -20.6, 3.2, .75); crate(4.9, -22.6, 1.5); crate(4.9, -24.0, 1.1); wallSeg(1.6, -28.6, 5.6, .8, 3.0, LAYER.white, [1, .97, .9]); pot(-5.4, -29.5); pot(5.4, 22.9); pot(5.4, 21.9, .8); palm(-5.2, 4.8); cable([-6, 6.2, 15], [6, 5.6, 17], .8, true); cable([-6, 5.4, -3], [6, 6.2, -1], .7, true); cable([-6, 6.0, -26], [6, 5.6, -24], .7, true); wallLamp(-6, 3.0, 7.5, 1, 0); wallLamp(6, 3.0, -4, -1, 0);
    sign(ATLAS.arrowA, 6, 2.6, 7.6, -1, 0, 1.5); sign(ATLAS.arrowB, -6, 2.6, 9.6, 1, 0, 1.5); sign(ATLAS.poster2, -6, 2.0, 13.4, 1, 0, 1.4); sign(ATLAS.poster1, 6, 2.0, -26, -1, 0, 1.4);
    // --- long
    truck(24, 38.3, 'x', [.70, .68, .62]); crate(31.5, 33.0, 1.5); crate(33.0, 32.9, 1.2); crate(31.7, 33.1, 1.0, 1.5); palm(44.6, 38.4); gate('x', 27.5, 34, 46, 5.8, [[35.2, 38.2], [41.6, 44.8]], 1.1, 3.1, LAYER.stone);
    wadi(); cable([34, 6.0, -10], [46, 5.4, -9], 1.0, true); sign(ATLAS.arrowAr, 34, 2.7, 29.5, 1, 0, 1.6); sign(ATLAS.graffiti, 46, 1.9, 30, -1, 0, 2.2); crate(45.0, -10.9, 1.3);
    // --- short: raised walkway from mid to A
    platform(10, -2, 26, 6, .9); platform(18, -14, 26, -2, .9); stairs(10, 2, 8, [-1, 0], .9); crate(14.2, 4.9, 1.3, .9); crate(24.9, 4.8, 1.5, .9); crate(23.7, 5.2, 1.0, .9); barrel(18.6, -7.2, YEL, .9); barrel(18.6, -7.9, RED, .9); wallSeg(22.4, -5.2, 3.2, .7, 1.25, LAYER.stone, [1, 1, 1], .9); pot(25.4, -11.2, .8, .9); pot(18.6, -13.2, 1, .9); cable([18, 5.8, -9], [26, 5.4, -8], .6, true); wallLamp(18, 3.7, -3.6, 1, 0); sign(ATLAS.arrowA, 26, 3.0, 1.8, -1, 0, 1.6);
    // --- site A: raised square with steps on two sides
    platform(27, -34, 44, -18.5, .9, LAYER.tiles, [1, .97, .9]); platform(24, -14, 26, -12, .9); stairs(33.5, -18.5, 5, [0, 1], .9, [-1, 1]); stairs(27, -26.5, 5, [-1, 0], .9, [-1, 1]); stairs(21.9, -14, 7.7, [0, -1], .9, [1]);
    crate(38.6, -28.4, 1.6, .9); crate(40.2, -28.2, 1.3, .9); crate(38.7, -28.3, 1.2, 2.5); crate(30.2, -21.2, 1.5, .9); crate(30.1, -22.7, 1.1, .9); barrel(42.4, -20.2, BLU, .9); barrel(42.4, -19.5, YEL, .9); wallSeg(40.6, -22.8, .8, 3.2, 1.3, LAYER.stone, [1, 1, 1], .9); palm(43.4, -14.2); palm(25.2, -32.6); truck(39.6, -15.4, 'x', [.66, .30, .22]); crate(25.2, -19.2, 1.4); crate(25.1, -17.9, 1.0); for (const [x, z] of [[27.4, -31.6], [42.6, -31.6]]) { box(x, z, .7, .7, 4.4, .9, {}); wm(LAYER.stone, [1.05, 1, .92]).box(x, 3.0, z, .6, 4.2, .6, .03); wm(LAYER.concrete, [1.1, 1.02, .9]).box(x, 1.05, z, .8, .3, .8, .03).box(x, 5.1, z, .8, .3, .8, .03); } wm(LAYER.darkwood, [1.2, 1.1, 1]).box(35, 5.32, -31.6, 16.4, .24, .3); cable([27.4, 5.1, -31.6], [27, 5.9, -12], .9, true); cable([42.6, 5.1, -31.6], [44, 5.9, -13], .9, true);
    sign(ATLAS.A, 44, 3.8, -25, -1, 0, 3.4); sign(ATLAS.A, 34, 3.6, -34, 0, 1, 3.0); wallLamp(44, 3.2, -29.5, -1, 0); sign(ATLAS.poster3, 24, 2.2, -29.8, 1, 0, 1.3);
    // --- CT side
    truck(-8.6, -37, 'z', [.24, .32, .44]); crate(10.9, -41, 1.4); crate(10.8, -39.6, 1.0); palm(-10.6, -33.6); palm(10.6, -33.6); sandbags(5.6, -33.2, 3, .7); gate('z', 14, -40, -34, 5.4, [[-38.8, -35.2]], 1, 3.1, LAYER.stone); gate('z', -14, -40, -34, 5.4, [[-38.8, -35.2]], 1, 3.1, LAYER.stone); crate(20.4, -39.2, 1.4); barrel(27.4, -39.4, GRN); barrel(-20, -39.4, RED); crate(-22.6, -34.9, 1.4); sign(ATLAS.arrowA, 5.6, 2.7, -42, 0, 1, 1.6); sign(ATLAS.arrowB, -5.6, 2.7, -42, 0, 1, 1.6); pot(1, -41.4); pot(-1, -41.4); wallLamp(0, 3.4, -42, 0, 1); wallLamp(-21, 3.2, -40, 0, 1); wallLamp(21, 3.2, -40, 0, 1);
    // --- site B: tiled courtyard with a fountain, columns and stalls
    box(-35, -25, 3.4, 3.4, .62, 0, { kind: 'stone' }); box(-35, -25, .7, .7, 1.7, .62, { kind: 'stone' }); wm(LAYER.stone, [1.06, 1, .92]).cyl([-35, 0, -25], [-35, .56, -25], 1.86, 1.80, 8); wm(LAYER.concrete, [1.15, 1.07, .95]).cyl([-35, .54, -25], [-35, .64, -25], 1.95, 1.95, 8); wm(LAYER.glass, [.7, 1.5, 1.7]).cyl([-35, .55, -25], [-35, .66, -25], 1.55, 1.55, 8); wm(LAYER.stone, [1.1, 1.04, .95]).loft([[.6, .30, .30, -35, -25], [.9, .20, .20, -35, -25], [1.5, .18, .18, -35, -25], [1.7, .34, .34, -35, -25]], 12).cyl([-35, 1.68, -25], [-35, 1.86, -25], .35, .80, 14).loft([[1.86, .16, .16, -35, -25], [2.2, .10, .10, -35, -25], [2.35, .16, .16, -35, -25], [2.5, .02, .02, -35, -25]], 10);
    for (const [x, z] of [[-41.6, -31.6], [-35, -31.6], [-28.4, -31.6], [-41.6, -18], [-28.4, -20.5]]) { box(x, z, .8, .8, 4.6, 0, {}); wm(LAYER.white, [1, .97, .9]).cyl([x, .4, z], [x, 4.0, z], .34, .30, 16); wm(LAYER.concrete, [1.1, 1.02, .9]).box(x, .2, z, .86, .4, .86, .04).box(x, 4.2, z, .80, .36, .80, .06); } wm(LAYER.darkwood, [1.15, 1.05, .95]); W.box(-35, 4.5, -31.6, 14.4, .26, .34); for (let x = -41.6; x <= -28.3; x += 1.2) W.box(x, 4.72, -32.4, .14, .16, 3.2); wm(LAYER.cloth, [.86, .66, .36]).box(-35, 4.83, -32.4, 13.6, .03, 2.8);
    crate(-30.6, -28.6, 1.6); crate(-30.5, -27.0, 1.2); crate(-30.7, -28.5, 1.2, 1.6); container(-42.4, -24.6, 2.5, 5.2, [.70, .56, .28]); crate(-37.6, -19.4, 1.5); crate(-36.2, -19.2, 1.1); stall(-40.2, -33.0, 2.6, 1.1, RED, fruit); barrel(-24.8, -32.8, BLU); barrel(-25.5, -33.1, BLU); sandbags(-27.6, -16.0, .75, 2.8); pot(-43.3, -15); pot(-24.7, -21); palm(-25.1, -28.8); sign(ATLAS.B, -44, 3.9, -21, 1, 0, 3.2); sign(ATLAS.B, -31, 3.0, -34, 0, 1, 2.4); wallLamp(-24, 3.2, -30.6, -1, 0); cable([-41.6, 4.2, -18], [-28.4, 4.2, -20.5], .5, true);
    // --- tunnel, yard, underpass
    crate(-41.1, 2.6, 1.3); crate(-37.0, -5.4, 1.3); barrel(-41.5, -9.4, YEL); wallSeg(-37.0, 5.4, 2.0, .7, 2.9, LAYER.stone, [1, 1, 1], 0, false); for (const z of [9, -1, -10]) wallLamp(-42, 2.7, z, 1, 0); sign(ATLAS.arrowB, -36, 1.9, 9.6, -1, 0, 1.3); sign(ATLAS.stain, -42, 1.4, 4.8, 1, 0, 2.2);
    container(-38.6, 24.8, 5.4, 2.5, [.34, .44, .62]); crate(-44.9, 20.4, 1.5); crate(-44.9, 21.9, 1.1); crate(-44.8, 20.5, 1.1, 1.5); truck(-25.6, 38.4, 'x', [.42, .50, .40]); crate(-32.0, 33.0, 1.4); crate(-33.4, 32.9, 1.0); palm(-44.6, 38.4); palm(-37.2, 30.8); barrel(-16, 32.7, RED); barrel(-16.7, 32.6, GRN); cable([-46, 5.8, 28], [-36, 5.6, 29], .8, true); sign(ATLAS.arrowB, -46, 2.7, 17, 1, 0, 1.7); sign(ATLAS.graffiti, -30, 2.0, 40, 0, -1, 2.4); W.push(wallFrame(-36, 27, -1, 0)); awning(0, 2.95, 4, 1.3, GRN); W.pop();
    crate(-30.4, 17.0, 1.4); crate(-29.0, 16.8, 1.1); crate(-17.0, 21.2, 1.4); barrel(-23.4, 16.6, BLU); barrel(-22.7, 16.5, YEL); for (const x of [-32, -21, -11]) wallLamp(x, 2.7, 22, 0, -1); gate('z', -12, 16, 22, 3.6, [[17.2, 20.6]], .8, 2.9, LAYER.brick);
    // --- arcade: mid to B
    for (const x of [-10, -14.5, -19]) { box(x, -3.4, .7, .7, 4.2, 0, {}); wm(LAYER.white, [1, .96, .88]).cyl([x, .3, -3.4], [x, 3.7, -3.4], .30, .27, 14); wm(LAYER.concrete, [1.1, 1.02, .9]).box(x, .15, -3.4, .74, .3, .74, .03).box(x, 3.9, -3.4, .72, .34, .72, .05); } wm(LAYER.darkwood, [1.2, 1.1, 1]).box(-14.5, 4.15, -3.4, 10.4, .22, .28); stall(-14.5, 3.1, 3.2, 1.1, YEL, fruit); stall(-22.6, 3.0, 2.4, 1.1, BLU, fruit); crate(-24.9, -5.0, 1.5); crate(-23.5, -4.9, 1.1); wallSeg(-19.6, -8.4, 2.8, .8, 2.9, LAYER.ochre, [1, .92, .82]); barrel(-19, -13.2, GRN); pot(-18.7, -12.9); cable([-24, 5.6, 2], [-8, 5.4, 3.8], .9, true); W.push(wallFrame(-9, -4, 0, 1)); awning(0, 3.0, 3.4, 1.2, RED); W.pop(); sign(ATLAS.arrowB, -18, 2.7, 4, 0, -1, 1.5); sign(ATLAS.poster1, -26, 2.0, -8.4, 1, 0, 1.4);
    // --- market hall
    stall(12.4, 15.0, 3.2, 1.2, RED, fruit); stall(20.6, 19.0, 3.2, 1.2, GRN, fruit); stall(27.6, 15.0, 2.6, 1.2, BLU, fruit); crate(16.6, 19.2, 1.3); crate(31.4, 19.1, 1.4); crate(31.4, 17.9, 1.0); for (const x of [10, 20, 29]) { wallLamp(x, 2.8, 14, 0, 1); } sign(ATLAS.poster2, 15, 1.9, 20, 0, -1, 1.4); sign(ATLAS.poster3, 24, 1.9, 14, 0, 1, 1.3); gate('z', 7, 14, 20, 3.6, [[15.2, 18.6]], .8, 2.9, LAYER.brick);
}
// ================================================================ fast lookups: boxes sorted into 4 m squares
const HASH = { c: 4, n: 32, o: -64, b: [] };
function sortBoxes() { HASH.b = []; for (let i = 0; i < HASH.n * HASH.n; i++) HASH.b.push([]); SOLIDS.forEach((s, id) => { s.id = id; s.q = 0; const f = v => clamp(Math.floor((v - HASH.o) / HASH.c), 0, HASH.n - 1); for (let j = f(s.z0 - .4); j <= f(s.z1 + .4); j++) for (let i = f(s.x0 - .4); i <= f(s.x1 + .4); i++) HASH.b[j * HASH.n + i].push(s); }); }
const cellBoxes = (x, z) => HASH.b[clamp(Math.floor((z - HASH.o) / 4), 0, 31) * 32 + clamp(Math.floor((x - HASH.o) / 4), 0, 31)];
function rayBox(ox, oy, oz, dx, dy, dz, b) {
    let t0 = 0, t1 = 1e9, a, c, q; ax = -1;
    if (Math.abs(dx) < 1e-9) { if (ox < b.x0 || ox > b.x1) return Infinity; } else { a = (b.x0 - ox) / dx; c = (b.x1 - ox) / dx; if (a > c) { q = a; a = c; c = q; } if (a > t0) { t0 = a; ax = 0; } if (c < t1) t1 = c; if (t0 > t1) return Infinity; }
    if (Math.abs(dy) < 1e-9) { if (oy < b.y0 || oy > b.y1) return Infinity; } else { a = (b.y0 - oy) / dy; c = (b.y1 - oy) / dy; if (a > c) { q = a; a = c; c = q; } if (a > t0) { t0 = a; ax = 1; } if (c < t1) t1 = c; if (t0 > t1) return Infinity; }
    if (Math.abs(dz) < 1e-9) { if (oz < b.z0 || oz > b.z1) return Infinity; } else { a = (b.z0 - oz) / dz; c = (b.z1 - oz) / dz; if (a > c) { q = a; a = c; c = q; } if (a > t0) { t0 = a; ax = 2; } if (c < t1) t1 = c; if (t0 > t1) return Infinity; }
    tOut = t1; return t0;
}
// barrels, posts and columns: an upright cylinder inside the box, `round` = how much of the box's width it fills
function rayRound(ox, oy, oz, dx, dy, dz, b) {
    const x = ox - (b.x0 + b.x1) / 2, z = oz - (b.z0 + b.z1) / 2, R = (b.x1 - b.x0) / 2 * b.round, A = dx * dx + dz * dz, B = x * dx + z * dz, C = x * x + z * z - R * R; let t0 = 0, t1 = 1e9; ax = -1; if (A < 1e-9) { if (C > 0) return Infinity; } else { const h = B * B - A * C; if (h <= 0) return Infinity; const q = Math.sqrt(h); t0 = (-B - q) / A; t1 = (-B + q) / A; if (t1 < 0) return Infinity; if (t0 > 0) ax = 3; else t0 = 0; }
    if (Math.abs(dy) < 1e-9) { if (oy < b.y0 || oy > b.y1) return Infinity; } else { let a = (b.y0 - oy) / dy, c = (b.y1 - oy) / dy; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; ax = 1; } if (c < t1) t1 = c; } if (t0 > t1) return Infinity; tOut = t1; return t0;
}
let ax = -1, tOut = 0, stamp = 0; const HIT = { t: 0, n: [0, 1, 0], s: null, out: 0 };
// walks square by square along the ray; fills HIT with the first thing it meets
function rayWorld(ox, oy, oz, dx, dy, dz, max = 200, skip = null) {
    let best = max, s = null, axis = 1, out = 0; if (dy < 0) { const t = -oy / dy; if (t < best) { best = t; axis = 1; } } stamp++; const C = 4, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1; let i = Math.floor((ox + 64) / C), j = Math.floor((oz + 64) / C), tx = Math.abs(dx) < 1e-9 ? 1e9 : ((i + (dx > 0 ? 1 : 0)) * C - 64 - ox) / dx, tz = Math.abs(dz) < 1e-9 ? 1e9 : ((j + (dz > 0 ? 1 : 0)) * C - 64 - oz) / dz; const ix = Math.abs(dx) < 1e-9 ? 1e9 : C / Math.abs(dx), iz = Math.abs(dz) < 1e-9 ? 1e9 : C / Math.abs(dz);
    for (let g = 0; g < 70; g++) { if (i < 0 || j < 0 || i > 31 || j > 31) break; const L = HASH.b[j * 32 + i]; for (let k = 0; k < L.length; k++) { const b = L[k]; if (b.q === stamp || b === skip || b.clip) continue; b.q = stamp; const t = b.round ? rayRound(ox, oy, oz, dx, dy, dz, b) : rayBox(ox, oy, oz, dx, dy, dz, b); if (t < best) { best = t; s = b; axis = ax; out = tOut; } } const te = Math.min(tx, tz); if (te > best) break; if (tx < tz) { tx += ix; i += sx; } else { tz += iz; j += sz; } }
    if (MOVER) { const t = rayBox(ox, oy, oz, dx, dy, dz, MOVER); if (t < best) { best = t; s = MOVER; axis = ax; out = tOut; } }
    HIT.t = best; HIT.s = s; HIT.out = out; HIT.n[0] = HIT.n[1] = HIT.n[2] = 0; if (axis === 3) { const x = ox + dx * best - (s.x0 + s.x1) / 2, z = oz + dz * best - (s.z0 + s.z1) / 2, l = Math.hypot(x, z) || 1; HIT.n[0] = x / l; HIT.n[2] = z / l; } else if (axis === 0) HIT.n[0] = -Math.sign(dx); else if (axis === 2) HIT.n[2] = -Math.sign(dz); else HIT.n[1] = dy < 0 ? 1 : -1; return best;
}
function clearLine(ax_, ay, az, bx, by, bz) { const dx = bx - ax_, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1; return rayWorld(ax_, ay, az, dx / L, dy / L, dz / L, L) >= L - .05; }
const solidAt = (x, y, z) => { for (const b of cellBoxes(x, z)) if (!b.clip && !b.veil && b.kind !== 'glass' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1 && (!b.round || Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2) < (b.x1 - b.x0) / 2 * b.round)) return true; return false; };

// lamps and sunlight bouncing off the ground, stored on a 1 m grid
const lightLine = (a, b) => { const d = sub(b, a), L = len(d) || 1; if (rayWorld(...a, d[0] / L, d[1] / L, d[2] / L, L) >= L - .05) return true; return !!HIT.s && HIT.s.kind === 'glass' && rayWorld(...a, d[0] / L, d[1] / L, d[2] / L, L, HIT.s) >= L - .05; };
function lampGrid() {
    const w = WORLD.x * 2, h = WORLD.y, d = WORLD.z * 2, a = new Uint8Array(w * h * d * 4), acc = new Float32Array(w * h * d * 3), idx = (x, y, z) => (z * h + y) * w + x;
    for (const l of LAMPS) for (let z = Math.max(0, Math.floor(l.p[2] + WORLD.z - l.r)); z < Math.min(d, l.p[2] + WORLD.z + l.r); z++) for (let y = 0; y < Math.min(h, l.p[1] + l.r); y++) for (let x = Math.max(0, Math.floor(l.p[0] + WORLD.x - l.r)); x < Math.min(w, l.p[0] + WORLD.x + l.r); x++) { const p = [x + .5 - WORLD.x, y + .5, z + .5 - WORLD.z], D = len(sub(p, l.p)); if (D > l.r || solidAt(...p)) continue; if (D > .7 && !lightLine(l.p, p)) continue; const k = (1 - (D / l.r) ** 2) ** 2 / (1 + D * D * .35) * l.k; for (let c = 0; c < 3; c++) acc[idx(x, y, z) * 3 + c] += l.c[c] * k; }
    let s = new Float32Array(w * d), ok = new Uint8Array(w * d); for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const X = x + .5 - WORLD.x, Z = z + .5 - WORLD.z; ok[z * w + x] = solidAt(X, 1.0, Z) ? 0 : 1; if (ok[z * w + x]) s[z * w + x] = rayWorld(X, .05, Z, SUN[0], SUN[1], SUN[2], 60) >= 59 ? 1 : 0; }
    for (let k = 0; k < 9; k++) { const n = new Float32Array(w * d); for (let z = 1; z < d - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; if (!ok[i]) continue; let t = s[i] * 2, c = 2; for (const q of [i - 1, i + 1, i - w, i + w]) if (ok[q]) { t += s[q]; c++; } n[i] = t / c; } s = n; }
    for (let k = 0; k < 2; k++) { const n = Float32Array.from(s); for (let z = 1; z < d - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; if (ok[i]) continue; let t = 0, c = 0; for (const q of [i - 1, i + 1, i - w, i + w]) if (ok[q] || s[q]) { t += s[q]; c++; } n[i] = c ? t / c : 0; } s = n; }
    for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = idx(x, y, z); let c = [acc[i * 3], acc[i * 3 + 1], acc[i * 3 + 2]]; for (let q = 0; q < 3; q++) a[i * 4 + q] = Math.sqrt(clamp(c[q], 0, 1)) * 255; a[i * 4 + 3] = clamp(s[z * w + x] * Math.exp(-y / 7), 0, 1) * 255; }
    // walls sit on grid squares, so let lamp light spill one square into them or they would look unlit
    const b = new Uint8Array(a); for (let z = 1; z < d - 1; z++) for (let y = 0; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = idx(x, y, z); if (a[i * 4] + a[i * 4 + 1] > 0) continue; for (const q of [i - 1, i + 1, i - w * h, i + w * h]) for (let c = 0; c < 3; c++) b[i * 4 + c] = Math.max(b[i * 4 + c], a[q * 4 + c]); } R.lampGrid = { w, h, d, a: b };
}

// ================================================================ the list of maps
const MAPS = {
    sahil: {
        ground: { edge: 5, stones: .55, weeds: .10, leaves: .12, loose: 1.6, paper: 1, dry: .8, stoneT: [1.25, 1.12, .92], stoneL: LAYER.stone },
        name: 'Sahil', about: 'Desert town: a winding dry riverbed leads to A, tunnels lead to B', wall: 'town', seed: 7, edge: .89,
        sites: [{ id: 'A', x: 35, z: -25, w: 13, d: 11, y: .9 }, { id: 'B', x: -35, z: -25, w: 13, d: 12, y: 0, mark: 4.4 }],
        spawn: { T: { x: 0, z: 37, yaw: 0 }, CT: { x: 0, z: -37.5, yaw: Math.PI } }, buy: { T: [-16, 29.5, 16, 43], CT: [-14, -43, 14, -31.5] },
        places: [['T spawn', -14, 30, 14, 42], ['CT spawn', -12, -42, 12, -32], ['A site', 24, -34, 44, -12], ['B site', -44, -34, -24, -14], ['Wadi', 34, -12, 46, 26], ['Palm road', 14, 26, 46, 40], ['Short', 6, -14, 27, 7], ['Mid', -6, -32, 6, 26], ['Market', 6, 12, 34, 20], ['Tunnels', -42, -14, -32, 14], ['Arcade', -26, -14, -6, 5], ['Yard', -46, 14, -36, 40], ['Underpass', -36, 15, -6, 22]],
        entry: { A: [[41.5, 10], [14, 1]], B: [[-39, 9], [-12, 1]] }, back: { A: [[20, -37], [14, 1]], B: [[-20, -37], [-12, 1]] }, look: { A: [35, 2.9, -27.6], B: [-35, 2, -27.6] },   // ways in for attackers and defenders; a point on each site that spots must see
        mid: [[-3.6, -11.5, [-3, 2]], [4.8, -20.4, [-2.8, -8]], [-4.4, -22.4, [-2.8, -8]], [4.6, -26.6, [-2.6, -8]]],
        menu: { at: [40, 0, 28.8], turn: 0 }, sun: [.46, .74, .50], sunc: [3.35, 2.68, 1.92],
        env: { skyLo: [.80, .80, .76], skyHi: [.20, .42, .82], haze: [.72, .71, .68], hazeSun: [1.05, .86, .62], fog: .0040, bounce: [.62, .50, .36], moss: 0, bakeLo: [1.02, .98, .90], bakeHi: [.42, .66, 1.15], ground: [.72, .66, .56], cloud: .45, rust: .45, dens: .0042, lift: [.96, 1.0, 1.08], gain: [1.04, 1.0, .94], mix: [1.02, 1.06, .16, 0] },
        build() {
        carve(-14, 30, 14, 42); carve(-12, -42, 12, -32);                                     // the two spawns
        carve(12, -40, 28, -34); carve(24, -34, 44, -12);                                     // CT → A, site A
        carve(-28, -40, -12, -34); carve(-44, -34, -24, -14);                                 // CT → B, site B
        carve(-6, -32, 6, 24); carve(4, 24, 12, 30);                                          // mid, and the way in from T spawn
        carve(14, 32, 46, 40); carve(34, -12, 46, 32);                                        // long
        carve(6, -2, 26, 6); carve(18, -14, 26, 6);                                           // short
        carve(-46, 32, -14, 40); carve(-46, 14, -36, 32);                                     // yard
        carve(-42, -14, -36, 14, 2);                                                          // tunnel into B
        carve(-24, -4, -6, 4); carve(-26, -14, -18, 4);                                       // arcade: mid → B
        carve(-36, 16, -6, 22, 2); carve(6, 14, 34, 20, 2);                                   // underpass and market hall
            town(); floors(); dress();
        },
    },
};

let WORLDMESH = null, BULBMESH = null;
// clears the old map, builds the new one, then works out light, walking grid, bot spots and radar
function loadMap(id) {
    if (MAP && MAP.id === id) return; const M = MAPS[id]; SITES = M.sites; SPAWN = M.spawn; PLACES = M.places; ENTRY = M.entry; MAP = { ...M, id }; SUN = norm(M.sun); SUNC = M.sunc; ENV = M.env;
    GLOWS.length = SOLIDS.length = LAMPS.length = SIGNS.length = JOBS.length = FLAMES.length = 0; MOVES.forEach(m => m.mesh.free()); MOVES.length = 0; MOVER = null; FALLS.length = 0; FALLG = null; R.fall = null; GRID.fill(0); rng = seeded(M.seed); dr = seeded(M.seed * 7 + 1); GRASSL.length = 0; W = new BigGeo(); LITE = PHONE || (cfg.quality === 'auto' ? autoLevel : cfg.quality) === 'low'; PLAIN = !!M.plain; M.build(); if (M.ground) groundLife(M.ground); LITE = false; SOLIDS.splice(0, SOLIDS.length, ...SOLIDS.filter(b => b.x1 - b.x0 > .05 && b.z1 - b.z0 > .05 && b.y1 - b.y0 > .02)); sortBoxes(); lampGrid();
    const B = new Geo().mat([1, .80, .48], 7); B.ball(0, -5, 0, .01, .01, .01, 6); JOBS.forEach(p => B.ball(p[0], p[1], p[2], .065, .065, .065, 8)); GLOWS.forEach(([x, y, z, w, h, d, c, round]) => round ? B.mat(c, 7).ball(x, y, z, w, h, d, PHONE ? 8 : 12) : B.mat(c, 7).box(x, y, z, w, h, d)); if (BULBMESH) BULBMESH.free(); BULBMESH = new Mesh(B); liftWater(W, FALLG); WORLDMESH = new TileMesh(W); W = null; R.setWorld(WORLDMESH, solidAt, R.lampGrid); R.setGrass(GRASSL.filter(g => !(MAP.flow && flowAt({ x: g[0], y: 0, z: g[2] })) && !onTrack(g[0], g[2])));
    decals.fixed = decals.n = decals.next = 0; SIGNS.forEach(([id, p, n, s]) => addDecal(id, p, n, s, s, 0, .92, true)); for (const s of SITES) addDecal(s.id === 'A' ? 0 : 1, [s.x, s.y + .012, s.z + (s.mark || 0)], [0, 1, 0], 3.2, 3.2, 0, .8, true);
    buildNav(); findOpen(); findSpots(); drawRadarMap();
}
