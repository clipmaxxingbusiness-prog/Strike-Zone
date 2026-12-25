// STRIKE ZONE — ten more cases: forty new ways to paint, and what comes out of them. (loaded right before the list is read)
'use strict';
Object.assign(CASES, {
    K: { name: 'Diner Case', about: 'Sushi, donuts and late night noodles', c: ['#e8505b', '#f9f1e0', '#2fb6a8'] }, V: { name: 'Launch Case', about: 'Rockets, craters and mission control', c: ['#e9edf2', '#1b2440', '#ff6a2b'] }, Z: { name: 'Safari Case', about: 'Spots, stripes and long sunsets', c: ['#d98a32', '#3b2616', '#f6d99a'] },
    T: { name: 'Toybox Case', about: 'Blocks, crayons and rubber ducks', c: ['#2f7de1', '#ffd23f', '#e4402e'] }, G: { name: 'Grand Prix Case', about: 'Burnt rubber, flags and stickers', c: ['#15161a', '#f4f4f4', '#e3202c'] }, L: { name: 'Potion Case', about: 'Moons, runes and things in bottles', c: ['#3c1f5c', '#120c1c', '#7dff9a'] },
    E: { name: 'Encore Case', about: 'Vinyl, speakers and loud lights', c: ['#ff3f7f', '#17131f', '#ffc83d'] }, H: { name: 'Greenhouse Case', about: 'Cacti, sunflowers and busy bees', c: ['#3f8f4a', '#f3ecd2', '#f2b01e'] }, X: { name: 'Chrome Case', about: 'Liquid metal, holograms and robots', c: ['#b9c3d3', '#0d1118', '#7a5cff'] },
    Y: { name: 'Holiday Case', about: 'Ugly sweaters, lights and fresh snow', c: ['#b3202c', '#f6f1e6', '#1f6a42'] } });
// places spread evenly but not in rows, in random order
const spots = (W, H, s, r, j = .22) => { const L = []; for (let k = -1; k * s * .86 < H + s; k++) for (let i = -1; i * s < W + s; i++) L.push([(i + (k & 1) * .5) * s + r(-j, j) * s, k * s * .86 + r(-j, j) * s]); for (let i = L.length - 1; i > 0; i--) { const q = Math.floor(r(i + 1)); [L[i], L[q]] = [L[q], L[i]]; } return L; };
const at_ = (x, X, Y, s, t, f) => { x.save(); x.translate(X, Y); x.rotate(t); x.scale(s, s); f(); x.restore(); };
const rr_ = (x, a, b, w, h, q, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
const oval = (x, a, b, w, h, c, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, w, h, t, 0, TAU_); x.fill(); };
const line_ = (x, p, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; pathOf(x, p); x.stroke(); };
const starsIn = (x, W, H, r, u, n = 160) => { for (let i = 0; i < n; i++) circ(x, r(W), r(H), r(.5, 1.7) * u, rgba('#ffffff', r(.3, 1))); };
// nearest and second nearest of a loose grid of points: for hides and cracked cells
const cells = (r, n = 48) => { const t = Array.from({ length: n * n }, () => [r(.12, .88), r(.12, .88), r()]); return (a, b) => { const i = Math.floor(a), j = Math.floor(b); let d1 = 9, d2 = 9, id = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = t[((j + q) % n + n) % n * n + ((i + p) % n + n) % n], d = Math.hypot(i + p + c[0] - a, j + q + c[1] - b); if (d < d1) { d2 = d1; d1 = d; id = c[2]; } else if (d < d2) d2 = d; } return [d1, d2, id]; }; };

// ---------------------------------------------------------------- diner
P_.sushi = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); x.fillStyle = rgba(c[1], .35); for (let i = 0; i < W; i += 22 * u) x.fillRect(i, 0, 9 * u, H); spots(W, H, 92 * u, r, .10).forEach(([X, Y], i) => at_(x, X, Y, u * .92, r(-.7, .7), () => { const f = c[2 + i % (c.length - 2)]; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 8; if (i % 3 === 0) { circ(x, 0, 0, 36, '#16221c'); x.shadowBlur = 0; circ(x, 0, 0, 30, '#fbf7ec'); for (let k = 0; k < 22; k++) oval(x, Math.cos(k * 2.4) * (16 + k % 3 * 5), Math.sin(k * 2.4) * (16 + k % 3 * 5), 4, 2, '#e6dfcd', k); circ(x, 0, 0, 13, f); circ(x, -5, 3, 6, '#7ab84e'); circ(x, 5, -3, 4.5, rgba('#ffffff', .5)); } else if (i % 3 === 1) { rr_(x, -42, -10, 84, 32, 14, '#fbf7ec'); x.shadowBlur = 0; x.fillStyle = f; x.beginPath(); x.moveTo(-47, 2); x.bezierCurveTo(-46, -32, 40, -36, 48, -4); x.bezierCurveTo(30, 8, -30, 10, -47, 2); x.fill(); for (let k = -3; k < 4; k++) line_(x, [[k * 12 - 4, -20 + Math.abs(k) * 2], [k * 12 + 4, 2]], 2.6, 'rgba(255,255,255,.65)'); rr_(x, -8, -27, 15, 50, 2, '#16221c'); } else { x.fillStyle = '#fbf7ec'; x.beginPath(); x.moveTo(-34, 26); x.quadraticCurveTo(-44, 24, -36, 10); x.lineTo(-8, -32); x.quadraticCurveTo(0, -42, 8, -32); x.lineTo(36, 10); x.quadraticCurveTo(44, 24, 34, 26); x.fill(); x.shadowBlur = 0; rr_(x, -13, -2, 26, 29, 3, '#16221c'); circ(x, -9, -14, 2.4, '#2a1a16'); circ(x, 9, -14, 2.4, '#2a1a16'); x.strokeStyle = '#2a1a16'; x.lineWidth = 2; x.beginPath(); x.arc(0, -13, 4, .3, 2.8); x.stroke(); } })); };
P_.donut = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const S_ = ['#ffffff', '#ffe14d', '#5ce1e6', '#ff5c8a', '#7ddb6a']; spots(W, H, 88 * u, r, .10).forEach(([X, Y], i) => { const f = c[1 + i % (c.length - 1)], R0 = r(36, 43) * u; x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 9 * u; circ(x, X, Y, R0, '#d9975a'); x.shadowBlur = 0; circ(x, X, Y, R0 * .96, '#e9b57a'); x.fillStyle = f; x.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40 * TAU_, q = R0 * (.84 + .055 * Math.sin(t * 7 + i)); x.lineTo(X + Math.cos(t) * q, Y + Math.sin(t) * q); } x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 4 * u; x.beginPath(); x.arc(X, Y, R0 * .64, 3.5, 4.9); x.stroke(); for (let k = 0; k < 24; k++) { const t = r(TAU_), d = R0 * r(.42, .76); x.save(); x.translate(X + Math.cos(t) * d, Y + Math.sin(t) * d); x.rotate(r(6)); rr_(x, -4.5 * u, -1.5 * u, 9 * u, 3 * u, 1.5 * u, S_[k % 5]); x.restore(); } circ(x, X, Y, R0 * .31, '#c98a4c'); circ(x, X, Y, R0 * .26, c[0]); x.restore(); }); };
P_.noodle = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); for (let i = 0; i < 11; i++) { const y = (i + r(-.4, .4)) / 10 * H, a = r(6), h = r(16, 34) * u, l = r(110, 190) * u; for (let k = 0; k < 3; k++) { const p = []; for (let q = -20; q < W + 30; q += 14 * u) p.push([q, y + k * 12 * u + Math.sin(q / l * 6 + a) * h]); line_(x, p, 13 * u, 'rgba(60,25,5,.7)'); line_(x, p, 9 * u, k % 2 ? c[1] : c[2]); } } spots(W, H, 118 * u, r).forEach(([X, Y], i) => at_(x, X, Y, u * 1.05, r(6), () => { if (i % 3 === 0) { oval(x, 0, 0, 34, 27, '#fffaf0'); circ(x, 2, 0, 15, '#f59a23'); circ(x, -2, -4, 5, '#ffd27a'); } else if (i % 3 === 1) { x.fillStyle = '#ffffff'; x.beginPath(); for (let k = 0; k <= 48; k++) { const t = k / 48 * TAU_, q = 27 + 3 * Math.sin(t * 12); x.lineTo(Math.cos(t) * q, Math.sin(t) * q); } x.fill(); x.strokeStyle = c[3] || '#ff6f9a'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); for (let t = 0; t < 11; t += .2) x.lineTo(Math.cos(t) * t * 1.6, Math.sin(t) * t * 1.6); x.stroke(); } else for (let k = 0; k < 7; k++) { const a = r(-34, 34), b = r(-30, 30); x.strokeStyle = k % 2 ? '#4fae4a' : '#9ad86a'; x.lineWidth = 3.4; x.beginPath(); x.arc(a, b, 7, 0, TAU_); x.stroke(); } })); };
P_.pizza = (x, W, H, c, r, u) => { const n = noiseOf(r); field(x, W, H, (a, b) => ramp([c[0], c[1], c[1], c[2]], clamp((n(a / 46 / u, b / 46 / u, 4) - .2) * 1.7, 0, 1)), 2); spots(W, H, 84 * u, r, .16).forEach(([X, Y], i) => { if (i % 5 === 4) { x.fillStyle = '#3f8f3a'; leafAt(x, X, Y, 46 * u, r(6), 15 * u, 'rgba(0,0,0,.35)'); return; } if (i % 5 === 3) { x.strokeStyle = '#22202a'; x.lineWidth = 8 * u; x.beginPath(); x.arc(X, Y, 12 * u, 0, TAU_); x.stroke(); return; } const R0 = r(26, 34) * u; circ(x, X + 2 * u, Y + 3 * u, R0 * 1.05, 'rgba(70,20,0,.4)'); circ(x, X, Y, R0, '#7a1712'); circ(x, X, Y, R0 * .90, c[3] || '#c4362a'); for (let k = 0; k < 9; k++) circ(x, X + r(-.6, .6) * R0, Y + r(-.6, .6) * R0, r(1.5, 4.5) * u, k % 2 ? 'rgba(255,190,140,.7)' : 'rgba(90,10,10,.5)'); x.strokeStyle = 'rgba(255,220,180,.45)'; x.lineWidth = 2.4 * u; x.beginPath(); x.arc(X, Y, R0 * .72, 3.6, 4.8); x.stroke(); }); for (let i = 0; i < 160; i++) { x.fillStyle = i % 3 ? '#4f8f3a' : '#f7e2a0'; x.fillRect(r(W), r(H), 3 * u, 2 * u); } };
// ---------------------------------------------------------------- launch
const rocket = (x, a, b, f, w) => { lit(x, () => { x.fillStyle = f; x.beginPath(); x.moveTo(-34, -9); x.quadraticCurveTo(-58, -10, -86, 0); x.quadraticCurveTo(-58, 10, -34, 9); x.fill(); x.fillStyle = '#fff3b0'; x.beginPath(); x.moveTo(-34, -5); x.quadraticCurveTo(-48, -5, -62, 0); x.quadraticCurveTo(-48, 5, -34, 5); x.fill(); }, .6); x.fillStyle = b; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(-6, s * 13); x.quadraticCurveTo(-28, s * 20, -44, s * 34); x.quadraticCurveTo(-42, s * 16, -32, s * 9); x.fill(); } x.fillStyle = a; x.beginPath(); x.moveTo(56, 0); x.bezierCurveTo(34, -22, -10, -20, -36, -10); x.lineTo(-36, 10); x.bezierCurveTo(-10, 20, 34, 22, 56, 0); x.fill(); x.save(); x.clip(); x.fillStyle = b; x.fillRect(30, -30, 40, 60); x.fillRect(-28, -30, 7, 60); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(-40, 4, 100, 30); x.restore(); circ(x, 8, 0, 9.5, b); circ(x, 8, 0, 7, w); circ(x, 5.5, -2.5, 2, '#ffffff'); x.fillStyle = b; x.fillRect(-42, -2, 20, 4); };
const planet = (x, X, Y, R0, a, b, ring) => { x.save(); x.beginPath(); x.arc(X, Y, R0, 0, TAU_); x.clip(); fillAll(x, 9e3, 9e3, a); x.fillStyle = a; x.fillRect(X - R0, Y - R0, R0 * 2, R0 * 2); x.fillStyle = b; for (let i = 0; i < 4; i++) x.fillRect(X - R0, Y - R0 + (i * .52 + .16) * R0, R0 * 2, R0 * (.12 + (i % 2) * .12)); circ(x, X + R0 * .5, Y + R0 * .35, R0 * 1.15, 'rgba(0,0,0,.0)'); x.fillStyle = 'rgba(0,0,0,.32)'; x.beginPath(); x.arc(X, Y, R0 * 1.05, -.6, 2.2); x.quadraticCurveTo(X + R0 * .35, Y + R0 * .3, X + R0 * .86, Y - R0 * .55); x.fill(); x.restore(); if (ring) { x.strokeStyle = ring; x.lineWidth = R0 * .15; x.beginPath(); x.ellipse(X, Y, R0 * 1.75, R0 * .42, -.35, -.35, Math.PI + .35); x.stroke(); } };
P_.rocket = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, W * .3, H, [c[0], c[1]])); starsIn(x, W, H, r, u, 220); spots(W, H, 118 * u, r, .10).forEach(([X, Y], i) => { if (i % 3 === 2) planet(x, X, Y, r(22, 40) * u, c[2 + i % 3], c[2 + (i + 1) % 3], i % 2 ? rgba('#ffffff', .8) : null); else at_(x, X, Y, u * r(.85, 1.15), -.5 + r(-.25, .25), () => rocket(x, '#f3f1ea', c[2 + i % 3], '#ffb02e', c[1])); }); };
P_.crater = (x, W, H, c, r, u) => { const n = noiseOf(r); field(x, W, H, (a, b) => ramp(c, clamp((n(a / 120 / u, b / 120 / u, 6) - .22) * 1.7, 0, 1)), 2); for (let i = 0; i < 95; i++) { const X = r(W), Y = r(H), R0 = (i < 12 ? r(28, 62) : r(4, 20)) * u; oval(x, X, Y, R0, R0 * .92, 'rgba(0,0,0,.24)'); oval(x, X + R0 * .14, Y + R0 * .16, R0 * .82, R0 * .74, rgba(c[c.length - 1], .28)); x.strokeStyle = 'rgba(255,255,255,.42)'; x.lineWidth = Math.max(1, R0 * .10); x.beginPath(); x.ellipse(X, Y, R0, R0 * .92, 0, .1, 2.1); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.ellipse(X, Y, R0, R0 * .92, 0, 3.3, 5.2); x.stroke(); if (i < 8) for (let k = 0; k < 12; k++) { const t = r(TAU_); line_(x, [[X + Math.cos(t) * R0 * 1.1, Y + Math.sin(t) * R0], [X + Math.cos(t) * R0 * r(1.5, 2.2), Y + Math.sin(t) * R0 * r(1.4, 2)]], 1.6 * u, 'rgba(255,255,255,.22)'); } } };
P_.astro = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, W, H, [c[0], c[1]])); starsIn(x, W, H, r, u, 240); spots(W, H, 150 * u, r, .10).forEach(([X, Y], i) => { if (i % 4 === 3) { planet(x, X, Y, r(18, 34) * u, c[3], c[2], rgba('#ffffff', .7)); return; } at_(x, X, Y, u * 1.05, r(-1, 1), () => { const A = '#f2f3f5', B_ = '#c3c9d4'; for (const [p, q] of [[[-16, 14], [-44, r(-10, 30)]], [[16, 14], [44, r(-10, 30)]], [[-9, 40], [-18, 66]], [[9, 40], [20, 62]]]) { line_(x, [p, q], 15, B_); line_(x, [p, q], 12, A); circ(x, q[0], q[1], 8, c[2]); } rr_(x, -21, 6, 42, 40, 13, A); rr_(x, -11, 16, 22, 14, 3, B_); circ(x, -5, 23, 2.6, '#ff4f4f'); circ(x, 3, 23, 2.6, '#7dff9a'); circ(x, 0, -14, 25, A); x.fillStyle = grad(x, -18, -28, 18, 4, [c[2], c[3], '#1a1230']); x.beginPath(); x.ellipse(0, -13, 19, 16, 0, 0, TAU_); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(-8, -20, 5, 2.6, -.6, 0, TAU_); x.fill(); rr_(x, -29, -20, 6, 13, 3, c[2]); rr_(x, 23, -20, 6, 13, 3, c[2]); }); }); };
P_.panel = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const s = 58 * u; for (let j = 0; j * s < H; j++) for (let i = 0; i * s < W; i++) { const X = i * s, Y = j * s, k = Math.floor(r(6)), q = c[2 + Math.floor(r(c.length - 2))]; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(X, Y, s, s); rr_(x, X + 2 * u, Y + 2 * u, s - 4 * u, s - 4 * u, 5 * u, c[1]); for (const [a, b] of [[.1, .1], [.9, .1], [.1, .9], [.9, .9]]) circ(x, X + a * s, Y + b * s, 1.8 * u, 'rgba(0,0,0,.5)'); const cx = X + s / 2, cy = Y + s / 2; if (k === 0) { circ(x, cx, cy, s * .27, 'rgba(0,0,0,.5)'); lit(x, () => circ(x, cx, cy, s * .22, q), .6); circ(x, cx - s * .07, cy - s * .08, s * .05, 'rgba(255,255,255,.8)'); } else if (k === 1) for (let a = 0; a < 9; a++) { const on = r() < .6, p = c[2 + a % (c.length - 2)], D = () => rr_(x, X + s * (.18 + a % 3 * .24), Y + s * (.18 + Math.floor(a / 3) * .24), s * .17, s * .17, 2 * u, on ? p : 'rgba(0,0,0,.45)'); on ? lit(x, D, .5) : D(); } else if (k === 2) { circ(x, cx, cy, s * .30, '#f2ecd8'); for (let a = 0; a < 9; a++) { const t = 2.5 + a * .55; line_(x, [[cx + Math.cos(t) * s * .27, cy + Math.sin(t) * s * .27], [cx + Math.cos(t) * s * .21, cy + Math.sin(t) * s * .21]], 1.6 * u, '#1a1a1e'); } const t = r(2.5, 6.9); line_(x, [[cx, cy], [cx + Math.cos(t) * s * .22, cy + Math.sin(t) * s * .22]], 3 * u, '#d8352b'); } else if (k === 3) for (let a = 0; a < 3; a++) { const up = r() < .5; rr_(x, X + s * (.16 + a * .25), Y + s * .22, s * .17, s * .56, 5 * u, '#14151a'); rr_(x, X + s * (.18 + a * .25), Y + s * (up ? .24 : .50), s * .13, s * .26, 4 * u, up ? q : '#8a90a0'); } else if (k === 4) { rr_(x, X + s * .12, Y + s * .20, s * .76, s * .60, 4 * u, '#07140f'); lit(x, () => { const z = seeded(i * 31 + j * 7 + 3), p = []; for (let a = 0; a <= 14; a++) p.push([X + s * (.16 + a * .049), cy + z(-.2, .2) * s]); line_(x, p, 2.2 * u, q); }, .8); } else { circ(x, cx, cy, s * .30, '#14151a'); circ(x, cx, cy, s * .24, '#c8ccd6'); const t = r(TAU_); line_(x, [[cx, cy], [cx + Math.cos(t) * s * .22, cy + Math.sin(t) * s * .22]], 4 * u, q); } } };
// ---------------------------------------------------------------- safari
P_.giraf = (x, W, H, c, r, u) => { const C_ = cells(r), n = noiseOf(r), s = 58 * u; field(x, W, H, (a, b) => { const q = (n(a / 40 / u, b / 40 / u, 2) - .4) * .35, [d1, d2, id] = C_(a / s + q, b / s + q), e = d2 - d1; return ramp(e < .13 ? [c[0], c[0]] : [c[1], c[2]], clamp((e - .13) * 1.3 + id * .45, 0, 1)); }, 2); };
P_.leop = (x, W, H, c, r, u) => { const n = noiseOf(r); field(x, W, H, (a, b) => ramp([c[0], c[1]], clamp((n(a / 130 / u, b / 90 / u) - .2) * 1.7, 0, 1))); spots(W, H, 40 * u, r, .20).forEach(([X, Y]) => { const R0 = r(11, 17) * u; x.fillStyle = c[2]; smoothBlob(x, X, Y, R0 * .95, r, 7, .4); const k = 3 + Math.floor(r(2)), t0 = r(6); x.strokeStyle = c[3]; x.lineCap = 'round'; for (let i = 0; i < k; i++) { x.lineWidth = r(4, 8) * u; x.beginPath(); x.ellipse(X, Y, R0 * r(.95, 1.1), R0 * .9, 0, t0 + i / k * TAU_, t0 + (i + r(.45, .72)) / k * TAU_); x.stroke(); } }); };
P_.savan = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, 0, H * .72, [c[0], c[1], c[2]])); const g = H * .60; lit(x, () => circ(x, W * .47, g - H * .14, H * .24, c[3]), .3); x.fillStyle = rgba(c[1], .55); for (let i = 0; i < 4; i++) x.fillRect(W * .3, g - H * .05 - i * H * .055, W * .34, H * (.012 + i * .002)); const K = c[4]; x.fillStyle = rgba(K, .55); x.beginPath(); x.moveTo(0, g); for (let i = 0; i <= W; i += 12) x.lineTo(i, g - (Math.sin(i / W * 9) * .5 + .5) * H * .07); x.lineTo(W, H); x.lineTo(0, H); x.fill(); x.fillStyle = K; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 7 * u) x.lineTo(i, g + H * .03 - r(H * .045)); x.lineTo(W, H); x.fill(); const tree = (X, s) => { line_(x, [[X, g + H * .05], [X + 6 * s, g - 50 * s]], 9 * s, K); line_(x, [[X + 4 * s, g - 34 * s], [X - 38 * s, g - 78 * s]], 6 * s, K); line_(x, [[X + 6 * s, g - 48 * s], [X + 46 * s, g - 84 * s]], 6 * s, K); x.fillStyle = K; for (const [a, b, w] of [[0, 92, 74], [-36, 82, 40], [44, 88, 44], [6, 104, 44]]) { x.beginPath(); x.ellipse(X + a * s, g - b * s, w * s, 12 * s, 0, 0, TAU_); x.fill(); } }, gir = (X, s, f) => { x.save(); x.translate(X, g + H * .04); x.scale(s * f, s); x.fillStyle = K; for (const l of [-22, -14, 10, 18]) line_(x, [[l * .9, -44], [l, 2]], 4.4, K); oval(x, -2, -48, 27, 13, K, -.12); line_(x, [[18, -54], [38, -112]], 9, K); oval(x, 44, -114, 12, 5.5, K, .35); line_(x, [[36, -116], [35, -125]], 2.4, K); line_(x, [[-26, -50], [-33, -24]], 2.4, K); x.restore(); }, el = (X, s, f) => { x.save(); x.translate(X, g + H * .05); x.scale(s * f, s); for (const l of [-26, -13, 12, 25]) { x.fillStyle = K; x.fillRect(l - 6, -28, 12, 30); } oval(x, 0, -42, 40, 25, K); oval(x, 40, -50, 18, 19, K); oval(x, 30, -48, 13, 18, K); x.strokeStyle = K; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(54, -46); x.quadraticCurveTo(64, -20, 56, -4); x.stroke(); line_(x, [[51, -38], [62, -30]], 3, '#f4e6c8'); x.restore(); }; const s = H / 420; tree(W * .13, s * 1.15); tree(W * .84, s * 1.35); gir(W * .29, s * 1.05, 1); gir(W * .22, s * .75, 1); el(W * .64, s * 1.05, -1); el(W * .72, s * .62, -1); tree(W * .52, s * .55); x.strokeStyle = K; x.lineWidth = 3 * s; for (let i = 0; i < 9; i++) { const a = r(W * .3, W * .75), b = r(H * .04, H * .22), q = r(7, 12) * s; x.beginPath(); x.moveTo(a - q, b - q * .4); x.quadraticCurveTo(a - q * .4, b - q * .6, a, b); x.quadraticCurveTo(a + q * .4, b - q * .6, a + q, b - q * .4); x.stroke(); } };
P_.paws = (x, W, H, c, r, u) => { const n = noiseOf(r); field(x, W, H, (a, b) => ramp([c[0], c[1]], clamp((n(a / 70 / u, b / 40 / u, 5) - .2) * 1.7, 0, 1)), 2); for (let l = 0; l < 7; l++) { let X = -30, Y = r(H), t = r(-.5, .5), s = r(.75, 1.25) * u, k = 0; const q = c[2 + l % (c.length - 2)]; while (X < W + 30) { t += r(-.25, .25) - (Y - H / 2) / H * .3; X += Math.cos(t) * 46 * s; Y += Math.sin(t) * 46 * s; at_(x, X - Math.sin(t) * 11 * s * (k & 1 ? 1 : -1), Y + Math.cos(t) * 11 * s * (k & 1 ? 1 : -1), s, t, () => { oval(x, -3, 0, 10, 11, q); for (let i = 0; i < 4; i++) oval(x, 12 - Math.abs(i - 1.5) * 3, (i - 1.5) * 8, 5, 3.8, q); }); k++; } } };
// ---------------------------------------------------------------- toybox
P_.brick = (x, W, H, c, r, u) => { fillAll(x, W, H, '#14151a'); const s = 34 * u, h = s; for (let j = 0; j * h < H; j++) { let i = -Math.floor(r(3)); while (i * s < W) { const n = 1 + Math.floor(r(4)), q = c[Math.floor(r(c.length))], X = i * s, Y = j * h, w = n * s; rr_(x, X + .8 * u, Y + .8 * u, w - 1.6 * u, h - 1.6 * u, 3 * u, q); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(X + 3 * u, Y + 2 * u, w - 6 * u, 2.4 * u); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(X + 3 * u, Y + h - 5 * u, w - 6 * u, 3 * u); for (let k = 0; k < n; k++) { const a = X + (k + .5) * s, b = Y + h * .5; circ(x, a + 2 * u, b + 3 * u, s * .30, 'rgba(0,0,0,.30)'); circ(x, a, b, s * .29, q); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 2.2 * u; x.beginPath(); x.arc(a, b, s * .25, 3.2, 5.2); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.arc(a, b, s * .27, .1, 2); x.stroke(); } i += n; } } };
P_.jigsaw = (x, W, H, c, r, u) => { const s = 66 * u, nx = Math.ceil(W / s) + 1, ny = Math.ceil(H / s) + 1, S1 = Array.from({ length: ny + 1 }, () => Array.from({ length: nx + 1 }, () => r() < .5 ? 1 : -1)), S2 = S1.map(q => q.map(() => r() < .5 ? 1 : -1)); fillAll(x, W, H, c[0]); const side_ = (a, b, dx, dy, k) => { const nX = dy * k, nY = -dx * k, P = (t, h) => [a + dx * t + nX * h, b + dy * t + nY * h]; x.lineTo(...P(.36, 0)); x.bezierCurveTo(...P(.44, -.02), ...P(.42, .08), ...P(.38, .13)); x.bezierCurveTo(...P(.30, .28), ...P(.70, .28), ...P(.62, .13)); x.bezierCurveTo(...P(.58, .08), ...P(.56, -.02), ...P(.64, 0)); x.lineTo(...P(1, 0)); }; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = i * s, Y = j * s; x.beginPath(); x.moveTo(X, Y); side_(X, Y, s, 0, S1[j][i]); side_(X + s, Y, 0, s, S2[j][i + 1]); side_(X + s, Y + s, -s, 0, -S1[j + 1][i]); side_(X, Y + s, 0, -s, -S2[j][i]); x.closePath(); const q = c[Math.floor(clamp((i / nx + r(-.22, .22)) * c.length, 0, c.length - .01))]; x.fillStyle = q; x.fill(); x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r(0, .12)})`; x.fill(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 3 * u; x.stroke(); x.save(); x.clip(); x.translate(1.8 * u, 1.8 * u); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 2 * u; x.stroke(); x.restore(); } };
P_.duck = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); for (let j = 0; j * 44 * u < H + 40; j++) { x.strokeStyle = rgba(c[1], .7); x.lineWidth = 5 * u; x.beginPath(); for (let i = 0; i <= W; i += 10) x.lineTo(i, j * 44 * u + Math.sin(i / 20 / u + j * 2) * 6 * u); x.stroke(); } spots(W, H, 108 * u, r, .10).forEach(([X, Y], i) => at_(x, X, Y, u * r(.95, 1.15), r(-.25, .25), () => { if (i % 2) x.scale(-1, 1); const q = c[2 + i % (c.length - 2)]; oval(x, 2, 26, 46, 7, 'rgba(255,255,255,.35)'); x.fillStyle = q; x.beginPath(); x.moveTo(-46, -8); x.quadraticCurveTo(-34, -2, -22, -6); x.quadraticCurveTo(10, -14, 38, 0); x.quadraticCurveTo(38, 28, 4, 28); x.quadraticCurveTo(-36, 28, -46, -8); x.fill(); circ(x, 20, -20, 19, q); x.fillStyle = 'rgba(0,0,0,.13)'; x.beginPath(); x.moveTo(-26, 6); x.quadraticCurveTo(-8, -4, 14, 6); x.quadraticCurveTo(0, 22, -26, 6); x.fill(); x.fillStyle = '#ff7a1f'; x.beginPath(); x.moveTo(35, -24); x.quadraticCurveTo(54, -24, 54, -16); x.quadraticCurveTo(46, -10, 35, -13); x.fill(); circ(x, 25, -25, 4.4, '#16181c'); circ(x, 26.4, -26.6, 1.5, '#ffffff'); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.arc(20, -20, 13.5, 3.5, 4.6); x.stroke(); })); };
P_.crayon = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const S_ = (p, q, w = 4.5) => { x.strokeStyle = q; x.lineCap = x.lineJoin = 'round'; for (let k = 0; k < 3; k++) { x.globalAlpha = .6; x.lineWidth = w * (1 - k * .22); x.beginPath(); p.forEach(([a, b]) => x.lineTo(a + r(-1.6, 1.6), b + r(-1.6, 1.6))); x.stroke(); } x.globalAlpha = 1; }, scrib = (a, b, w, h, q) => { const p = []; for (let i = 0; i <= 11; i++) p.push([a + w * i / 11, i % 2 ? b : b + h]); S_(p, q, 5); }, ring = (a, b, R0, n = 14) => Array.from({ length: n + 1 }, (_, i) => [a + Math.cos(i / n * TAU_) * R0, b + Math.sin(i / n * TAU_) * R0]), C_ = i => c[1 + i % (c.length - 1)]; spots(W, H, 118 * u, r, .10).forEach(([X, Y], i) => at_(x, X, Y, u, r(-.25, .25), () => { const k = i % 6, q = C_(i), p = C_(i + 1), z = C_(i + 2); if (k === 0) { scrib(-24, -4, 48, 34, q); S_([[-24, -4], [24, -4], [24, 30], [-24, 30], [-24, -4]], q); S_([[-32, -4], [0, -36], [32, -4]], p, 6); S_([[-6, 30], [-6, 12], [7, 12], [7, 30]], z); } else if (k === 1) { S_(ring(0, 0, 18), q, 6); scrib(-12, -9, 24, 18, q); for (let a = 0; a < 9; a++) S_([[Math.cos(a * .7) * 25, Math.sin(a * .7) * 25], [Math.cos(a * .7) * 38, Math.sin(a * .7) * 38]], q); } else if (k === 2) { S_([[0, 38], [0, 0]], p); S_([[0, 24], [15, 12]], p); for (let a = 0; a < 6; a++) S_(ring(Math.cos(a * 1.047) * 14, -10 + Math.sin(a * 1.047) * 14, 7.5, 9), q); S_(ring(0, -10, 5, 8), z, 6); } else if (k === 3) { S_(ring(0, -24, 11), q); S_([[0, -13], [0, 14], [-13, 36]], q); S_([[0, 14], [13, 36]], q); S_([[-20, -8], [0, 0], [20, -10]], q); circ(x, -4, -26, 1.8, q); circ(x, 4, -26, 1.8, q); S_([[-5, -20], [0, -18], [5, -20]], q, 2.5); } else if (k === 4) S_(Array.from({ length: 34 }, (_, a) => [Math.cos(a * .55) * a * 1.0, Math.sin(a * .55) * a * 1.0]), q, 5); else { S_(starPts(0, 0, 32, 14).concat([[0, -32]]), q, 6); scrib(-10, -10, 20, 18, q); } })); };
// ---------------------------------------------------------------- grand prix
P_.speed = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, W, 0, [c[0], c[1]])); x.save(); x.transform(1, 0, -.75, 1, H * .4, 0); for (let i = 0; i < 70; i++) { const h = (i < 14 ? r(12, 34) : r(1.5, 7)) * u, a = r(-W * .3, W), l = r(.15, .8) * W, y = r(H), q = c[1 + Math.floor(r(c.length - 1))]; x.fillStyle = grad(x, a, 0, a + l, 0, [rgba(q, 0), q]); x.fillRect(a, y, l, h); } x.restore(); for (let i = 0; i < 4; i++) { const X = W * (.60 + i * .065), w = 26 * u; x.fillStyle = i % 2 ? c[2] : '#ffffff'; pathOf(x, [[X, 0], [X + w, 0], [X + w + H * .3, H * .4], [X + w, H * .8], [X, H * .8], [X + H * .3, H * .4]], true); x.globalAlpha = .9; x.fill(); x.globalAlpha = 1; } };
P_.tread = (x, W, H, c, r, u) => { const n = noiseOf(r); field(x, W, H, (a, b) => ramp([c[0], c[1]], clamp((n(a / 60 / u, b / 60 / u, 5) - .2) * 1.7, 0, 1)), 2); for (let i = 0; i < 7; i++) { const w = r(34, 54) * u, k = i % 3; at_(x, r(W), r(H), 1, r(-.8, .8) + (i % 2 ? .4 : 0), () => { x.fillStyle = i % 4 === 3 ? c[3] || c[2] : c[2]; for (let a = -W; a < W; a += 15 * u) { x.globalAlpha = clamp(.55 + n(a / 90 / u + i * 9, i, 3) * .8, 0, 1); if (k === 0) { pathOf(x, [[a, 0], [a + 9 * u, 0], [a + 20 * u, w / 2], [a + 11 * u, w / 2]], true); x.fill(); pathOf(x, [[a, -2 * u], [a + 9 * u, -2 * u], [a + 20 * u, -w / 2], [a + 11 * u, -w / 2]], true); x.fill(); } else if (k === 1) { for (const y of [-.5, -.16, .18]) x.fillRect(a + (y > -.2 && y < 0 ? 7 * u : 0), y * w, 10 * u, w * .28); } else { x.fillRect(a, -w * .5, 11 * u, w * .22); x.fillRect(a, w * .28, 11 * u, w * .22); pathOf(x, [[a, -w * .2], [a + 8 * u, 0], [a, w * .2], [a + 6 * u, w * .2], [a + 14 * u, 0], [a + 6 * u, -w * .2]], true); x.fill(); } } x.globalAlpha = 1; }); } };
P_.decal = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); x.fillStyle = c[1]; pathOf(x, [[0, H * .56], [W, H * .30], [W, H * .46], [0, H * .78]], true); x.fill(); x.fillStyle = c[2]; pathOf(x, [[0, H * .80], [W, H * .48], [W, H * .53], [0, H * .88]], true); x.fill(); const T = ['TURBO', 'NITRO', 'ZONE', 'APEX', 'PIT STOP', 'OCTANE', 'FAST OIL', 'V12', 'GRIP', 'FULL SEND', 'HAIRPIN', 'BOX BOX']; x.textAlign = 'center'; x.textBaseline = 'middle'; spots(W, H, 104 * u, r, .14).forEach(([X, Y], i) => at_(x, X, Y, u, r(-.35, .35), () => { const q = c[1 + i % (c.length - 1)]; if (i % 4 === 0) { circ(x, 0, 0, 34, '#16171b'); circ(x, 0, 0, 31, '#f6f4ee'); x.fillStyle = '#16171b'; x.font = '900 italic 38px Impact, Arial'; x.fillText(String(Math.floor(r(2, 99))), -2, 3); } else { const t = T[Math.floor(r(T.length))]; x.font = `900 ${i % 3 ? 'italic ' : ''}25px Impact, Arial`; const w = x.measureText(t).width + 22; rr_(x, -w / 2 - 3, -21, w + 6, 42, 8, '#f6f4ee'); rr_(x, -w / 2, -18, w, 36, 6, i % 2 ? q : '#16171b'); x.fillStyle = i % 2 ? '#16171b' : q; if (i % 2 && q === '#16171b') x.fillStyle = '#ffffff'; x.fillText(t, 0, 2); } })); };
P_.flagw = (x, W, H, c, r, u) => { const s = 34 * u, a0 = r(6); field(x, W, H, (a, b) => { const w = Math.sin(a / 95 / u + b / 260 / u + a0), v = b + w * 20 * u, h = a + Math.cos(a / 95 / u + a0) * 9 * u + b * .22, k = (Math.floor(h / s) + Math.floor(v / s)) & 1, l = .72 + .32 * Math.cos(a / 95 / u + b / 260 / u + a0 + .6), q = rgbOf(k ? c[1] : c[0]); return q.map(z => Math.min(255, z * l + (k ? 0 : 10))); }, 2); if (c[2]) { x.fillStyle = c[2]; x.save(); x.transform(1, 0, -.6, 1, 0, 0); x.fillRect(W * .52, 0, 34 * u, H); x.fillStyle = c[3] || '#ffffff'; x.fillRect(W * .52 + 40 * u, 0, 9 * u, H); x.restore(); } };
// ---------------------------------------------------------------- potion
P_.bottle = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const h = 104 * u; for (let j = 0; j * h < H + h; j++) { const y = j * h + 84 * u; x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, y - 84 * u, W, 26 * u); let X = r(10, 30) * u; while (X < W) { const k = Math.floor(r(4)), q = c[2 + Math.floor(r(c.length - 2))], s = r(.85, 1.1) * u; at_(x, X + 26 * s, y, s, 0, () => { const B_ = () => { x.beginPath(); if (k === 0) { x.moveTo(-6, -58); x.lineTo(-6, -44); x.arc(0, -22, 22, -1.85, 1.3 + Math.PI * 0, true); x.arc(0, -22, 22, 1.3, -1.3, true); x.lineTo(6, -58); } else if (k === 1) { x.moveTo(-6, -66); x.lineTo(-6, -48); x.lineTo(-25, -4); x.quadraticCurveTo(-26, 0, -21, 0); x.lineTo(21, 0); x.quadraticCurveTo(26, 0, 25, -4); x.lineTo(6, -48); x.lineTo(6, -66); } else if (k === 2) { x.moveTo(-6, -72); x.lineTo(-6, -58); x.quadraticCurveTo(-14, -54, -14, -46); x.lineTo(-14, 0); x.lineTo(14, 0); x.lineTo(14, -46); x.quadraticCurveTo(14, -54, 6, -58); x.lineTo(6, -72); } else { x.moveTo(-7, -56); x.lineTo(-7, -44); x.lineTo(-24, -28); x.lineTo(-16, 0); x.lineTo(16, 0); x.lineTo(24, -28); x.lineTo(7, -44); x.lineTo(7, -56); } x.closePath(); }; B_(); x.fillStyle = 'rgba(220,235,255,.22)'; x.fill(); x.save(); B_(); x.clip(); lit(x, () => { x.fillStyle = q; x.fillRect(-40, -34, 80, 40); x.beginPath(); x.ellipse(0, -34, 30, 4, 0, 0, TAU_); x.fill(); }, .10); const z = seeded(X | 0); for (let i = 0; i < 6; i++) circ(x, z(-16, 16), z(-32, -3), z(1.4, 3.6), 'rgba(255,255,255,.5)'); x.restore(); B_(); x.strokeStyle = 'rgba(235,245,255,.75)'; x.lineWidth = 2.2; x.stroke(); line_(x, [[-12, -28], [-13, -14]], 2.6, 'rgba(255,255,255,.7)'); const t = k === 2 ? -72 : k === 1 ? -66 : k === 0 ? -58 : -56; rr_(x, -7, t - 8, 14, 12, 3, '#a8713f'); rr_(x, -9, t + 3, 18, 4, 2, 'rgba(235,245,255,.8)'); if (k === 2) { rr_(x, -10, -26, 20, 16, 2, '#efe2c0'); circ(x, 0, -18, 4, '#3a2a2a'); } }); X += r(54, 66) * s; } x.fillStyle = c[1]; x.fillRect(0, y, W, 12 * u); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(0, y, W, 2 * u); } };
P_.cryst = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, 0, H, [c[0], c[1], c[0]])); const K_ = (X, Y, l, w, t, q) => at_(x, X, Y, 1, t, () => { const a = rgbOf(q), S_ = k => `rgb(${a.map(v => Math.min(255, v * k + (k > 1 ? 40 * (k - 1) : 0)) | 0)})`; x.fillStyle = S_(.55); pathOf(x, [[0, -w], [l * .78, -w], [l, 0], [l * .80, w * .1], [0, w * .1]], true); x.fill(); x.fillStyle = S_(1.05); pathOf(x, [[0, -w * .35], [l * .80, -w * .35], [l, 0], [l * .78, w * .45], [0, w * .45]], true); x.fill(); x.fillStyle = S_(1.5); pathOf(x, [[0, w * .45], [l * .78, w * .45], [l, 0], [l * .74, w], [0, w]], true); x.fill(); line_(x, [[0, -w * .35], [l * .80, -w * .35], [l, 0]], 1.4 * u, 'rgba(255,255,255,.55)'); }); for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) { const top = i % 2, X = (i + r(-.3, .3)) / 16 * W, l = r(60, 150) * u * (1.2 - k * .28), t = (top ? 1 : -1) * Math.PI / 2 + r(-.5, .5); K_(X, top ? -12 * u : H * .86 + k * 18 * u, l, r(10, 20) * u, t, c[2 + (i + k) % (c.length - 2)]); } lit(x, () => { const z = seeded(12); for (let i = 0; i < 22; i++) { x.fillStyle = '#ffffff'; const a = z(W), b = z(H), s = z(4, 10) * u; pathOf(x, starPts(a, b, s, s * .16, 4), true); x.fill(); } }, .8); };
P_.moons = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, W, H, [c[0], c[1], c[0]])); starsIn(x, W, H, r, u, 260); const s = 82 * u; for (let j = 0; j * s < H + s; j++) for (let i = -1; i * s < W + s; i++) { const X = i * s + (j & 1) * s / 2, Y = j * s + 22 * u, R0 = 26 * u, p = ((i + j * 3) % 8 + 8) % 8, k = Math.cos(p / 8 * TAU_); x.strokeStyle = rgba(c[2], .55); x.lineWidth = 1.4 * u; x.beginPath(); x.arc(X, Y, R0 * 1.24, 0, TAU_); x.stroke(); circ(x, X, Y, R0, 'rgba(0,0,0,.5)'); if (p) lit(x, () => { x.fillStyle = c[3]; x.beginPath(); const f = p < 4 ? 1 : -1; x.arc(X, Y, R0, -Math.PI / 2, Math.PI / 2, f < 0); x.ellipse(X, Y, Math.abs(k) * R0, R0, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (f > 0)); x.fill(); }, .10); for (const t of [0, Math.PI]) { const a = X + Math.cos(t) * s / 2, b = Y; x.fillStyle = c[2]; pathOf(x, starPts(a, b, 7 * u, 1.5 * u, 4), true); x.fill(); } } };
P_.runes = (x, W, H, c, r, u) => { const n = noiseOf(r); field(x, W, H, (a, b) => ramp([c[0], c[1]], clamp((n(a / 80 / u, b / 80 / u, 5) - .2) * 1.7, 0, 1)), 2); const G_ = (X, Y, s, t, z) => at_(x, X, Y, 1, t, () => { const P = [[-.4, -1], [.4, -1], [-.4, 0], [.4, 0], [-.4, 1], [.4, 1], [0, -.5], [0, .5]]; const a = Math.floor(z(3)); line_(x, [[[-.4, 0, .4][a] * s, -s], [[-.4, 0, .4][a] * s, s]], s * .22, x.strokeStyle); for (let k = 0; k < 2; k++) { const p = P[Math.floor(z(8))], q = P[Math.floor(z(8))]; line_(x, [[p[0] * s, p[1] * s], [q[0] * s, q[1] * s]], s * .22, x.strokeStyle); } }); const ringR = (X, Y, R0, q, sd) => lit(x, () => { const z = seeded(sd); x.strokeStyle = q; x.lineWidth = 3 * u; for (const k of [1, .74]) { x.beginPath(); x.arc(X, Y, R0 * k, 0, TAU_); x.stroke(); } const m = Math.round(R0 / (8.5 * u)); for (let i = 0; i < m; i++) { const t = i / m * TAU_; x.strokeStyle = q; G_(X + Math.cos(t) * R0 * .87, Y + Math.sin(t) * R0 * .87, 6 * u, t + Math.PI / 2, z); } x.lineWidth = 2.4 * u; for (const o of [0, Math.PI / 3]) { pathOf(x, [0, 1, 2].map(k => [X + Math.cos(o + k * 2.0944) * R0 * .72, Y + Math.sin(o + k * 2.0944) * R0 * .72]), true); x.strokeStyle = q; x.lineWidth = 2.4 * u; x.stroke(); } x.beginPath(); x.arc(X, Y, R0 * .24, 0, TAU_); x.stroke(); }, .75); spots(W, H, 185 * u, r, .10).forEach(([X, Y], i) => ringR(X, Y, r(62, 86) * u, c[2 + i % (c.length - 2)], i * 17 + 5)); lit(x, () => { const z = seeded(8); for (let i = 0; i < 46; i++) { x.strokeStyle = c[2]; G_(z(W), z(H), z(5, 9) * u, z(-.3, .3), z); } }, .5); };
// ---------------------------------------------------------------- encore
P_.vinyl = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); spots(W, H, 124 * u, r, .10).forEach(([X, Y], i) => { const R0 = r(44, 55) * u, q = c[1 + i % (c.length - 1)]; circ(x, X + 3 * u, Y + 4 * u, R0, 'rgba(0,0,0,.4)'); circ(x, X, Y, R0, '#121216'); x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 1.1 * u; for (let k = .44; k < .98; k += .055) { x.beginPath(); x.arc(X, Y, R0 * k, 0, TAU_); x.stroke(); } for (const t of [-.9, 2.24]) { x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, R0 * .97, t, t + .42); x.fill(); } circ(x, X, Y, R0 * .36, q); circ(x, X, Y, R0 * .24, 'rgba(255,255,255,.35)'); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2 * u; x.beginPath(); x.arc(X, Y, R0 * .30, .4, 2.4); x.stroke(); circ(x, X, Y, R0 * .06, '#121216'); }); };
P_.eq = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const w = 21 * u, h = 9 * u, base = H * .58, n = noiseOf(r); lit(x, () => { for (let i = 0; i * w < W; i++) { const k = Math.floor((n(i / 5, .3, 3) * 1.15 + (i % 3) * .05) * base / h * .92); for (let j = 0; j < k; j++) { const t = j / (base / h); x.fillStyle = t < .28 ? c[1] : t < .46 ? c[2] : c[3]; x.fillRect(i * w + 2 * u, base - j * h - h + 2 * u, w - 4 * u, h - 3 * u); } } }, .75); for (let i = 0; i * w < W; i++) { const k = Math.floor((n(i / 5, .3, 3) * 1.15 + (i % 3) * .05) * base / h * .92); for (let j = 0; j < k * .8; j++) { const t = j / (base / h); x.fillStyle = rgba(t < .28 ? c[1] : t < .46 ? c[2] : c[3], Math.max(0, .34 - t * .7)); x.fillRect(i * w + 2 * u, base + j * h + 6 * u, w - 4 * u, h - 3 * u); } } x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, base + 1 * u, W, 2 * u); };
P_.wavef = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, W, 0, [c[0], c[1], c[0]])); for (let k = 0; k < 5; k++) { const q = c[2 + k % (c.length - 2)], a = r(6), f = r(150, 300) * u, A = H * r(.14, .30), y = H * (.18 + k * .15); for (let l = 0; l < 13; l++) { const D = () => { x.strokeStyle = rgba(q, l % 6 === 0 ? 1 : .38); x.lineWidth = (l % 6 === 0 ? 3 : 1.3) * u; x.beginPath(); for (let i = 0; i <= W; i += 8) { const e = .35 + .65 * Math.sin(i / W * Math.PI * 2 + a) ** 2; x.lineTo(i, y + Math.sin(i / f * 6.28 + a + l * .10) * A * e * (1 - l * .055)); } x.stroke(); }; l % 6 === 0 ? lit(x, D, .7) : D(); } } };
P_.speaker = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const s = 112 * u; for (let j = 0; j * s < H; j++) for (let i = 0; i * s < W; i++) { const X = i * s, Y = j * s, k = (i + j) % 2, q = c[2 + (i * 2 + j) % (c.length - 2)]; rr_(x, X + 3 * u, Y + 3 * u, s - 6 * u, s - 6 * u, 7 * u, c[1]); for (const [a, b] of [[.09, .09], [.91, .09], [.09, .91], [.91, .91]]) circ(x, X + a * s, Y + b * s, 2.6 * u, 'rgba(255,255,255,.35)'); const C_ = (a, b, R0) => { circ(x, a, b, R0, '#8f95a3'); circ(x, a, b, R0 * .93, '#111217'); const g = x.createRadialGradient(a, b, R0 * .1, a, b, R0 * .86); g.addColorStop(0, '#3a3c46'); g.addColorStop(.7, '#1c1d24'); g.addColorStop(1, '#4a4d58'); x.fillStyle = g; x.beginPath(); x.arc(a, b, R0 * .82, 0, TAU_); x.fill(); lit(x, () => { x.strokeStyle = q; x.lineWidth = R0 * .11; x.beginPath(); x.arc(a, b, R0 * .86, 0, TAU_); x.stroke(); }, .8); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5 * u; for (const z of [.45, .55, .65]) { x.beginPath(); x.arc(a, b, R0 * z, 0, TAU_); x.stroke(); } circ(x, a, b, R0 * .30, q); circ(x, a - R0 * .08, b - R0 * .10, R0 * .10, 'rgba(255,255,255,.55)'); }; if (k) C_(X + s / 2, Y + s / 2, s * .41); else { C_(X + s * .31, Y + s * .31, s * .20); C_(X + s * .69, Y + s * .69, s * .20); C_(X + s * .71, Y + s * .29, s * .13); for (let b = 0; b < 4; b++) rr_(x, X + s * .13, Y + s * (.58 + b * .08), s * .28, s * .035, 2 * u, 'rgba(0,0,0,.55)'); } } };
// ---------------------------------------------------------------- greenhouse
P_.cactus = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); for (let i = 0; i < 130; i++) { x.fillStyle = rgba(c[1], .5); x.fillRect(r(W), r(H), r(3, 8) * u, 2 * u); } spots(W, H, 112 * u, r, .09).forEach(([X, Y], i) => at_(x, X, Y, u * 1.02, r(-.12, .12), () => { const q = c[2 + i % 2], f = c[4 + i % (c.length - 4)], pot = () => { x.fillStyle = '#c9683c'; pathOf(x, [[-20, 28], [20, 28], [15, 52], [-15, 52]], true); x.fill(); rr_(x, -23, 22, 46, 10, 2, '#dc7f50'); }, R_ = (a, b, w, h) => { rr_(x, a - w / 2, b - h, w, h, w / 2, q); for (let k = -1; k < 2; k++) line_(x, [[a + k * w * .26, b - h + w * .4], [a + k * w * .26, b - 4]], 1.8, 'rgba(0,0,0,.22)'); for (let k = 0; k < h / 9; k++) for (const s of [-1, 1]) line_(x, [[a + s * w * .28, b - 7 - k * 8], [a + s * w * .40, b - 9.5 - k * 8]], 1.2, 'rgba(255,255,255,.75)'); }; if (i % 3 === 0) { x.strokeStyle = q; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, 6); x.lineTo(-22, 6); x.lineTo(-22, -12); x.stroke(); x.beginPath(); x.moveTo(0, -6); x.lineTo(22, -6); x.lineTo(22, -26); x.stroke(); R_(0, 28, 24, 76); for (let k = 0; k < 5; k++) circ(x, Math.cos(k * 1.257) * 6, -50 + Math.sin(k * 1.257) * 6, 5, f); circ(x, 0, -50, 3.4, '#ffe14d'); } else if (i % 3 === 1) { oval(x, 0, 4, 29, 28, q); for (let k = -2; k < 3; k++) { x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 4, Math.abs(k) * 11 + .1, 28, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2); x.stroke(); for (let m = -2; m < 3; m++) line_(x, [[k * 10, m * 9 + 4], [k * 10 + (k || 1) * 1.8, m * 9]], 1.4, 'rgba(255,255,255,.8)'); } for (let k = 0; k < 6; k++) leafC(x, 0, -22, 15, -Math.PI + k * .628, f); } else { for (const [a, b, w, h, t] of [[0, 6, 17, 25, 0], [-17, -20, 12, 17, -.5], [17, -22, 12, 18, .5], [2, -40, 10, 14, .1]]) { oval(x, a, b, w, h, q, t); for (let k = 0; k < 7; k++) circ(x, a + Math.cos(k * 2.4) * w * .55, b + Math.sin(k * 2.4) * h * .6, 1.5, 'rgba(255,255,255,.75)'); } circ(x, 3, -54, 5.5, f); circ(x, -25, -35, 4.5, f); } pot(); })); };
const leafC = (x, a, b, l, t, q) => { x.fillStyle = q; leafAt(x, a, b, l, t, l * .32); };
P_.sunfl = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); for (let i = 0; i < 60; i++) { x.fillStyle = i % 2 ? c[1] : rgba(c[1], .6); leafAt(x, r(W), r(H), r(60, 110) * u, r(6), 22 * u, 'rgba(0,0,0,.3)'); } spots(W, H, 122 * u, r, .16).forEach(([X, Y], i) => { const R0 = r(46, 64) * u, t0 = r(6); for (const [k, q, o] of [[1.05, c[3], .15], [.95, c[2], 0]]) for (let j = 0; j < 17; j++) { x.fillStyle = q; leafAt(x, X, Y, R0 * k, t0 + o + j / 17 * TAU_, R0 * .20, 'rgba(120,50,0,.35)'); } circ(x, X, Y, R0 * .42, '#3a1f10'); circ(x, X, Y, R0 * .36, c[4] || '#5a3218'); for (let j = 1; j < 80; j++) { const d = Math.sqrt(j / 80) * R0 * .38, t = j * 2.39996; circ(x, X + Math.cos(t) * d, Y + Math.sin(t) * d, 1.7 * u, j > 48 ? '#d98a2a' : '#1c0e08'); } }); };
P_.bees = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); const s = 21 * u, n = noiseOf(r); for (let j = -1; j < H / s; j++) for (let i = -1; i < W / s; i++) { const a = i * s * 1.5, b = (j * 2 + (i & 1)) * s * .866, k = n(a / 130 / u, b / 130 / u, 3); if (k < .47) continue; x.fillStyle = k > .56 && (i * 7 + j * 3) % 4 ? c[2] : c[1]; pathOf(x, [0, 1, 2, 3, 4, 5].map(e => [a + Math.cos(e * 1.0472) * s * .9, b + Math.sin(e * 1.0472) * s * .9]), true); x.fill(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 2 * u; pathOf(x, [[a - s * .6, b - s * .15], [a - s * .32, b - s * .6]]); x.stroke(); } spots(W, H, 125 * u, r, .18).forEach(([X, Y], i) => { x.setLineDash([5 * u, 7 * u]); x.strokeStyle = rgba(c[3], .8); x.lineWidth = 2.2 * u; x.beginPath(); x.arc(X - 48 * u, Y + 6 * u, 24 * u, .2, 5.6); x.stroke(); x.setLineDash([]); at_(x, X, Y, u * 1.05, r(-.5, .5), () => { if (i % 2) x.scale(-1, 1); oval(x, -6, -21, 10, 19, 'rgba(225,242,255,.85)', -.35); oval(x, 9, -20, 9, 17, 'rgba(225,242,255,.85)', .35); x.save(); x.beginPath(); x.ellipse(0, 0, 25, 17, 0, 0, TAU_); x.clip(); x.fillStyle = '#ffc62e'; x.fillRect(-30, -20, 60, 40); x.fillStyle = '#1c1612'; for (const k of [-16, -3, 10]) x.fillRect(k, -20, 7, 40); x.restore(); circ(x, 23, -2, 10, '#1c1612'); circ(x, 27, -4, 2.8, '#ffffff'); line_(x, [[26, -11], [34, -21]], 2, '#1c1612'); line_(x, [[21, -11], [24, -23]], 2, '#1c1612'); pathOf(x, [[-24, -3], [-33, 0], [-24, 3]], true); x.fillStyle = '#1c1612'; x.fill(); }); }); };
P_.bugs = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); for (let i = 0; i < 70; i++) { x.fillStyle = c[1 + i % 2]; leafAt(x, r(-40, W), r(-20, H + 20), r(90, 170) * u, r(6), 36 * u, 'rgba(0,0,0,.28)'); } spots(W, H, 96 * u, r, .2).forEach(([X, Y], i) => at_(x, X, Y, u * r(.85, 1.2), r(6), () => { const q = c[3 + i % (c.length - 3)]; for (const s of [-1, 1]) for (const k of [-10, 2, 13]) line_(x, [[k, s * 14], [k + (k < 0 ? -6 : 4), s * 27]], 2.6, '#14120f'); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 7; circ(x, 21, 0, 11, '#14120f'); x.shadowBlur = 0; line_(x, [[28, -4], [36, -12]], 2, '#14120f'); line_(x, [[28, 4], [36, 12]], 2, '#14120f'); oval(x, 0, 0, 25, 20, q); line_(x, [[20, 0], [-25, 0]], 2.4, '#14120f'); for (const s of [-1, 1]) for (const [a, b, w] of [[9, 9, 4.6], [-6, 11, 5], [-15, 5, 3.4], [1, 4, 0]]) if (w) circ(x, a, s * b, w, '#14120f'); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 19, 14.5, 0, 3.7, 4.7); x.stroke(); circ(x, 24, -5, 2, '#ffffff'); circ(x, 24, 5, 2, '#ffffff'); })); };
// ---------------------------------------------------------------- chrome
P_.chrome = (x, W, H, c, r, u) => { const n = noiseOf(r), S_ = [c[1], c[3] || c[1], c[2], c[1], c[2], c[0], c[2], c[1]]; field(x, W, H, (a, b) => { const p = n(a / 170 / u, b / 120 / u, 3), q = n(a / 150 / u + p * 3.4, b / 90 / u - p * 2.6, 2), v = q * 3.1; return ramp(S_, v - Math.floor(v)); }, 2); x.globalCompositeOperation = 'overlay'; x.fillStyle = grad(x, 0, 0, 0, H * .6, ['rgba(255,255,255,.35)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.35)']); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; };
P_.holo = (x, W, H, c, r, u) => { const n = noiseOf(r), C_ = cells(r), S_ = [...c, c[0]]; field(x, W, H, (a, b) => { const d = C_(a / 48 / u, b / 48 / u), v = (a * .8 + b * 1.3) / 330 / u + n(a / 170 / u, b / 170 / u, 3) * 1.3 + d[2] * .42, l = .86 + d[2] * .24 + (d[1] - d[0] < .035 ? .35 : 0); return ramp(S_, v - Math.floor(v)).map(q => Math.min(255, q * l)); }, 2); lit(x, () => { const z = seeded(3); for (let i = 0; i < 30; i++) { x.fillStyle = '#ffffff'; const s = z(4, 13) * u; pathOf(x, starPts(z(W), z(H), s, s * .13, 4), true); x.fill(); } }, .7); };
P_.drain = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, 0, H, [c[0], c[1]])); const s = 15 * u, G_ = Array.from({ length: 18 }, () => Array.from({ length: 15 }, (_, i) => r() < (i % 3 === 1 ? .62 : .5))), p = s / 5.6, g = (i, j, a, q) => { x.fillStyle = q; G_[a].forEach((on, k) => { if (on) x.fillRect(i * s * .82 + k % 3 * p, j * s + Math.floor(k / 3) * p, p + .4, p + .4); }); }; const D = () => { const z = seeded(4); for (let i = 0; i * s * .82 < W; i++) for (let m = 0; m < 2; m++) { const h = Math.floor(z(H / s + 14)), l = Math.floor(z(7, 20)); for (let k = 0; k < l; k++) { const j = h - k; if (j < 0 || j * s > H) continue; g(i, j, Math.floor(z(18)), k === 0 ? '#ffffff' : rgba(z() < .08 ? c[3] : c[2], 1 - k / l)); } } }; lit(x, D, .6); };
P_.robot = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2 * u; for (let i = 0; i < W; i += 26 * u) { pathOf(x, [[i, 0], [i, H]]); x.stroke(); } for (let i = 0; i < H; i += 26 * u) { pathOf(x, [[0, i], [W, i]]); x.stroke(); } spots(W, H, 112 * u, r, .08).forEach(([X, Y], i) => at_(x, X, Y, u * r(.95, 1.12), r(-.18, .18), () => { const q = c[1 + i % (c.length - 2)], e = c[c.length - 1], k = i % 4; line_(x, [[0, -34], [0, -48]], 4, '#aab2bf'); lit(x, () => circ(x, 0, -51, 5.5, e), .7); rr_(x, -46, -12, 12, 24, 4, '#8f98a8'); rr_(x, 34, -12, 12, 24, 4, '#8f98a8'); rr_(x, -38, -35, 76, 66, k % 2 ? 24 : 9, q); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(-36, 14, 72, 14); rr_(x, -30, -24, 60, 32, 9, '#0d1118'); lit(x, () => { for (const s of [-1, 1]) { x.fillStyle = e; if (k === 0) circ(x, s * 14, -8, 8, e); else if (k === 1) x.fillRect(s * 14 - 8, -11, 16, 6); else if (k === 2) { x.strokeStyle = e; x.lineWidth = 4; x.beginPath(); x.arc(s * 14, -5, 8, Math.PI, 0); x.stroke(); } else { line_(x, [[s * 14 - 6, -14], [s * 14 + 6, -2]], 4, e); line_(x, [[s * 14 + 6, -14], [s * 14 - 6, -2]], 4, e); } } }, .8); for (let m = -2; m < 3; m++) rr_(x, m * 9 - 3, 15, 6, 9, 1, '#0d1118'); circ(x, -31, -28, 2.4, 'rgba(0,0,0,.4)'); circ(x, 31, -28, 2.4, 'rgba(0,0,0,.4)'); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; line_(x, [[-26, -30], [8, -30]], 3, 'rgba(255,255,255,.4)'); })); };
// ---------------------------------------------------------------- holiday
const KNIT = ['................', '1111111111111111', '.2.2.2.2.2.2.2.2', '1111111111111111', '................', '.......2........', '..2...222...2...', '...2.2.2.2.2....', '....2..2..2.....', '..2..2.2.2..2...', '.2222222222222..', '..2..2.2.2..2...', '....2..2..2.....', '...2.2.2.2.2....', '..2...222...2...', '.......2........', '................', '3..3..3..3..3..3', '.33.33.33.33.33.', '................', '...1.......1....', '..111.....111...', '.11111...11111..', '1111111.1111111.', '..111.....111...', '1111111.1111111.', '...3.......3....', '................'];
P_.knit = (x, W, H, c, r, u) => { fillAll(x, W, H, rgba(c[0], 1)); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W, H); const s = 15 * u, h = 11.6 * u, o = Math.floor(r(8)); for (let j = 0; j * h < H + h; j++) for (let i = 0; i * s < W + s; i++) { const k = KNIT[(j + o) % KNIT.length][i % 16], q = k === '.' ? c[0] : c[+k] || c[1], X = i * s, Y = j * h, l = r(.86, 1.06); x.fillStyle = `rgb(${rgbOf(q).map(v => Math.min(255, v * l) | 0)})`; for (const m of [-1, 1]) { x.beginPath(); x.ellipse(X + s / 2 + m * s * .23, Y, s * .20, h * .78, m * -.48, 0, TAU_); x.fill(); } x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.ellipse(X + s * .26, Y - h * .1, s * .07, h * .5, .48, 0, TAU_); x.fill(); } };
P_.snow = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, W * .4, H, [c[0], c[1]])); for (let i = 0; i < 160; i++) circ(x, r(W), r(H), r(1, 4) * u, rgba('#ffffff', r(.2, .8))); const F = (X, Y, R0, q, t, k) => at_(x, X, Y, 1, t, () => { x.strokeStyle = q; x.lineCap = 'round'; for (let a = 0; a < 6; a++) { x.rotate(Math.PI / 3); x.lineWidth = R0 * .075; pathOf(x, [[0, 0], [R0, 0]]); x.stroke(); x.lineWidth = R0 * .055; for (const [d, l] of [[[.42, .30], [.66, .24], [.86, .12]], [[.35, .20], [.58, .36], [.80, .18]], [[.50, .34], [.74, .16]]][k]) for (const m of [-1, 1]) { pathOf(x, [[R0 * d, 0], [R0 * (d + l * .7), m * R0 * l * .75]]); x.stroke(); } if (k === 1) circ(x, R0, 0, R0 * .06, q); } x.lineWidth = R0 * .05; pathOf(x, [0, 1, 2, 3, 4, 5].map(a => [Math.cos(a * 1.0472) * R0 * .24, Math.sin(a * 1.0472) * R0 * .24]), true); x.stroke(); }); spots(W, H, 104 * u, r, .18).forEach(([X, Y], i) => F(X, Y, r(30, 58) * u, i % 3 ? c[2] : c[3] || c[2], r(6), i % 3)); };
P_.gift = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); x.save(); x.transform(1, 0, -1, 1, 0, 0); for (let i = 0; i < W + H; i += 46 * u) { x.fillStyle = c[1]; x.fillRect(i, 0, 14 * u, H); x.fillRect(i + 20 * u, 0, 4 * u, H); } x.restore(); const q = c[2], K = 'rgba(0,0,0,.22)', rb = (a, b, w, h) => { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(a + 3 * u, b + 4 * u, w, h); x.fillStyle = q; x.fillRect(a, b, w, h); x.fillStyle = 'rgba(255,255,255,.25)'; w > h ? (x.fillRect(a, b + h * .16, w, h * .10), x.fillRect(a, b + h * .74, w, h * .10)) : (x.fillRect(a + w * .16, b, w * .10, h), x.fillRect(a + w * .74, b, w * .10, h)); }; rb(0, H * .28, W, H * .13); const bow = (X, Y, s) => at_(x, X, Y, s, 0, () => { for (const k of [-1, 1]) { x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.lineTo(k * 34, 52); x.lineTo(k * 44, 40); x.lineTo(k * 56, 48); x.quadraticCurveTo(k * 24, 20, 0, 0); x.fill(); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(k * 20, -46, k * 74, -44, k * 70, -8); x.bezierCurveTo(k * 68, 22, k * 24, 16, 0, 0); x.fill(); x.fillStyle = K; x.beginPath(); x.moveTo(k * 8, -2); x.bezierCurveTo(k * 26, -28, k * 56, -28, k * 56, -8); x.bezierCurveTo(k * 54, 8, k * 26, 6, k * 8, -2); x.fill(); } rr_(x, -13, -13, 26, 26, 8, q); line_(x, [[-5, -9], [-5, 9]], 2.5, K); line_(x, [[5, -9], [5, 9]], 2.5, K); }); const s = H / 330; for (const p of [.14, .47, .80]) { rb(W * p - H * .065, 0, H * .13, H); bow(W * p, H * .345, s); } };
P_.bulbs = (x, W, H, c, r, u) => { fillAll(x, W, H, grad(x, 0, 0, 0, H, [c[0], c[1]])); starsIn(x, W, H, r, u, 90); const n = Math.ceil(H / (62 * u)) + 1; for (let j = 0; j < n; j++) { const y = j * 62 * u - 10 * u, a = r(6), A = r(14, 26) * u, l = r(150, 230) * u, Y = q => y + Math.sin(q / l * 3 + a) * A; x.strokeStyle = '#0c1a12'; x.lineWidth = 4 * u; x.beginPath(); for (let i = 0; i <= W; i += 10) x.lineTo(i, Y(i)); x.stroke(); let k = Math.floor(r(9)); for (let i = r(30) * u; i < W; i += 40 * u, k++) { const q = c[2 + k % (c.length - 2)], b = Y(i), g = x.createRadialGradient(i, b + 17 * u, 0, i, b + 17 * u, 36 * u); g.addColorStop(0, rgba(q, .55)); g.addColorStop(1, rgba(q, 0)); x.fillStyle = g; x.fillRect(i - 36 * u, b - 20 * u, 72 * u, 74 * u); at_(x, i, b, u, r(-.25, .25), () => { rr_(x, -5, 0, 10, 9, 2, '#1f4a2c'); lit(x, () => { x.fillStyle = q; x.beginPath(); x.moveTo(-6, 9); x.bezierCurveTo(-15, 20, -7, 30, 0, 36); x.bezierCurveTo(7, 30, 15, 20, 6, 9); x.fill(); }, .35); oval(x, -4, 18, 2.2, 5, 'rgba(255,255,255,.85)', .3); }); } } };
P_.ginger = (x, W, H, c, r, u) => { fillAll(x, W, H, c[0]); for (let i = 0; i < 200; i++) circ(x, r(W), r(H), r(1, 2.6) * u, rgba('#ffffff', .55)); spots(W, H, 106 * u, r, .08).forEach(([X, Y], i) => at_(x, X, Y, u * 1.08, r(-.4, .4), () => { const D = c[1], w = '#fff8ea'; if (i % 3 === 2) { x.lineCap = 'round'; for (const [q, l] of [['#d8202c', 0], [w, 1]]) { x.strokeStyle = q; x.lineWidth = 11; if (l) x.setLineDash([7, 13]); x.beginPath(); x.moveTo(-8, 36); x.lineTo(-8, -14); x.arc(6, -14, 14, Math.PI, 0); if (l) x.lineCap = 'butt'; x.stroke(); } x.setLineDash([]); return; } for (const [a, b, e, f] of [[0, 2, -30, -8], [0, 2, 30, -8], [0, 14, -17, 40], [0, 14, 17, 40]]) line_(x, [[a, b], [e, f]], 18, D); rr_(x, -15, -8, 30, 34, 10, D); circ(x, 0, -24, 19, D); x.strokeStyle = w; x.lineWidth = 2.6; x.lineCap = x.lineJoin = 'round'; for (const s of [-1, 1]) { x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(s * (27 + (k % 2) * 4), -16 + k * 4); x.stroke(); x.beginPath(); for (let k = 0; k < 5; k++) x.lineTo(s * 17 - 9 + k * 4.5, 38 + (k % 2) * 4); x.stroke(); circ(x, s * 6.5, -28, 2.6, w); } x.beginPath(); x.arc(0, -23, 8.5, .4, 2.74); x.stroke(); circ(x, 0, 2, 3.2, c[2]); circ(x, 0, 12, 3.2, c[3]); rr_(x, -9, -8, 18, 5, 2, c[2 + i % 2]); })); };
const SKIN_LIST3 = `
ak47|Omakase|5|K|sushi|#1f3a4a,#2a5068,#ff7a59,#f2475a,#ffb12e|.1|.3|#14232c
awp|Dozen to Go|5|K|donut|#ffd9e4,#ff6fa8,#7a4326,#8fe0e8,#fff3d6|.05|.25
m4a1s|Last Slice|5|K|pizza|#c98a2a,#f2c14a,#ffe08a,#c4362a|.05|.35|#2a120a
m4a4|Midnight Ramen|4|K|noodle|#5a2412,#f7d487,#ffe7ac,#ff6f9a|.05|.35|#241008
deagle|Fresh Glaze|4|K|donut|#2a1a3a,#ff5c9a,#ffb12e,#5ce1e6|.1|.2
p90|Conveyor Belt|4|K|sushi|#b8202c,#d8404a,#ff8a5c,#ffd23f|.05|.3
glock|Open Late|4|K|city|#1a0d18,#5a1a3a,#ff4f6a,#ffd23f,#2ff3d0|.2|.25
usp|Matcha|3|K|donut|#e9f0d4,#8fb85a,#c9dba0,#5a7a34|0|.3
famas|Extra Cheese|3|K|pizza|#b86a1c,#f0b83a,#ffd874,#a82a22|.05|.4
mp9|Instant Cup|3|K|noodle|#d8352b,#f9dc94,#fff0c2,#ff8fb8|0|.35
galil|Booth Seat|3|K|tent|#c4283a,#f7efe0,#2fb6a8,#ffffff|.1|.3
nova|Bento|3|K|sushi|#17120f,#3a1a18,#ff7a59,#7ab84e|.1|.3
ssg08|Counter Stool|2|K|check|#f4efe4,#c4283a,#2fb6a8|.15|.25
mac10|Hot Sauce|2|K|drip|#f4e2b8,#d8281c,#8a120e|.05|.25
ump45|Milkshake|2|K|marble|#ffd0dc,#fff6ee,#f59ab4|0|.25
tec9|Soy Sauce|2|K|drip|#f0e4cc,#3a1c10,#1c0e08|.05|.2
sg553|Jukebox Hero|2|K|glass|#1a1014,#ff4f6a,#ffb12e,#2fb6a8,#7a5cff|.2|.15
p250|Salt and Pepper|2|K|polka|#ececea,#26272b,#8a8c92|0|.4
fiveseven|Napkin|1|K|plaid|#f6f0e4,#d8404a,#e8a0a4|0|.55
aug|Mustard|1|K|fade|#e8b21c,#f6d860|0|.4
mp7|Tray Rack|1|K|brush|#8f979f,#c8ced4|.75|.3
xm1014|Coffee Stain|1|K|topo|#d8c4a0,#7a4a24,#9a6a3c|0|.55
p2000|Mint Tile|1|K|tone|#8fd8c4,#e9f6ef,#2f7a6a|0|.35
bizon|Rice Paper|0|K|solid|#ddd4c0|0|.65
cz75|Cola|0|K|solid|#4a2018|.05|.4
mag7|Pickle|0|K|spray|#6a8a34,#4a6a24,#8aa84e|0|.6
negev|Paper Bag|0|K|solid|#b08a5c|0|.75
awp|Moonshot|5|V|rocket|#0c1236,#3a2a7a,#ff5a2b,#2fb6e8,#ffd23f|.2|.25|#0a0c1c
ak47|Spacewalk|5|V|astro|#0a0e2a,#1f2f6a,#ff8a2b,#8f5cff|.2|.28|#0a0c18
m4a4|Mission Control|5|V|panel|#22262e,#4a515e,#ff5a3a,#7dff9a,#ffd23f,#5cd8ff|.35|.35
usp|Red Planet Rover|4|V|crater|#5a1c0e,#b8502a,#e8986a,#ffc49a|.05|.5|#2a0e08
m4a1s|Splashdown|4|V|rocket|#0f4a7a,#4fc0d8,#ff5a2b,#ffffff,#ffd23f|.1|.35
fiveseven|Little Comet|4|V|rocket|#ff8a5a,#d83a5a,#2a2f6a,#ffd23f,#f3f1ea|.05|.3
sg553|Dark Side|4|V|crater|#14161c,#3a3e4a,#8a90a0,#c8ccd8|.25|.45
deagle|Launch Code|3|V|panel|#1a1c22,#7a8292,#ff5a3a,#2f7de1,#ffd23f|.3|.35
galil|Splash of Stars|3|V|galaxy|#06081c,#1a3a7a,#5c8fff,#ffb35c|.3|.25
mp7|Zero Gravity|3|V|astro|#2a1a5a,#6a3a9a,#5ce1e6,#ff6fa8|.15|.3
ssg08|Lander|3|V|rivet|#b88a34,#e8c464,#fff0b0|.85|.25
glock|Hello Moon|3|V|crater|#6a6e78,#b4b8c2,#eceef2|.05|.5
famas|Heat Shield|2|V|hex|#1c1a1a,#3a3432,#5a4a42,#ff7a2b|.2|.4
mp5|Orbit Map|2|V|bprint|#101c3c,#8fd8ff|.1|.4
p250|Rocket Pop|2|V|tone|#e4303a,#f7f4ee,#2f5fd0|0|.3
mac10|Afterburner|2|V|flame|#20242e,#ff5a2b,#ffa52b,#fff0a0|.3|.3
nova|Antenna Farm|2|V|topo|#1c2440,#ff8a2b,#ffc08a|.1|.45
tec9|Red Button|2|V|polka|#d4d8de,#e4303a,#1b2440|0|.35
ump45|Suit Fabric|1|V|carbon|#c8ccd2,#eef0f3,#ff6a2b|.05|.5
p90|Launch Pad|1|V|tape|#f2c21c,#26282e|0|.45
aug|Capsule|1|V|tone|#e6e8ec,#1b2440,#ff6a2b|.1|.35
dualies|Twin Boosters|1|V|stripe|#eceef0,#e4303a,#1b2440|.1|.3
bizon|Fuel Tank|1|V|brush|#c87a34,#f0b070|.55|.35
mp9|Lunar Dust|0|V|spray|#8a8c92,#6e7078,#a8aab0|0|.7
p2000|Hangar Grey|0|V|solid|#8c929c|.1|.55
sawedoff|Rocket Red|0|V|solid|#a8302a|0|.5
m249|Test Range|0|V|digi|#b8a07c,#9a8260,#d0bc98,#7c6a4c|0|.7
m4a4|Watering Hole|5|Z|savan|#7a2348,#e8602c,#ffb03a,#ffe9a8,#1c0f0c|.1|.35|#180c0a
ak47|King of Spots|5|Z|leop|#f0b04a,#d98a2a,#a85a1a,#1c110a|.1|.35|#241408
deagle|Blue Hour|5|Z|savan|#141a4a,#4a3a8a,#f07a8a,#ffe0b0,#0a0a1c|.25|.25|#0c0c1c
awp|Long Neck|4|Z|giraf|#f4dca4,#8a4a1c,#b8702c|0|.4
m4a1s|Snow Prowler|4|Z|leop|#f2f1ee,#cfd2d6,#9aa0a8,#26282e|.05|.4
xm1014|Stampede|4|Z|savan|#ffd87a,#f29a3a,#c8502a,#fff3c4,#2a140c|0|.4
famas|Crocodile Smile|4|Z|scales|#1c2a12,#6f8a34,#34481c|.2|.3
usp|Stripes Optional|3|Z|zebra|#f4f1ea,#17171a|0|.4
galil|Tall Order|3|Z|giraf|#e8b868,#5a2c12,#8a4a20|0|.45
p90|Follow the Tracks|3|Z|paws|#d8b078,#e8c894,#7a4a24,#5a3218|0|.55
mp9|Bubblegum Leopard|3|Z|leop|#ff7ab0,#e84a8c,#a82464,#1c0c16|.1|.3
ssg08|Ostrich|3|Z|plume|#2a221e,#d8c8b0,#8a6a5a,#4a3a34,#f4ecdc|0|.45
glock|Sand Cat|2|Z|leop|#d8b484,#c49a64,#a8784a,#4a3020|0|.5
sg553|Tall Grass|2|Z|leaf|#6a5a1c,#a88c2c,#c8a83c,#8a7424|0|.55
dualies|Rhino|2|Z|crack|#7a7a7c,#4a4a4e,#a0a0a2|.05|.6
mac10|Watch the Birdie|2|Z|petal|#f2a03a,#e8502c,#2a8a8a|0|.4
mag7|Elephant Walk|2|Z|paws|#8a8680,#a09c94,#5a5650|0|.6
bizon|Baobab|2|Z|wood|#5a3a24,#8a5e3c,#c89868|0|.5
p250|Mud Bath|1|Z|marble|#6a4a30,#8a6644,#4a3220|0|.6
tec9|Safari Hat|1|Z|stitch|#b89a68,#c8ac7c,#f0e0b8,#8a6a3c|0|.6
ump45|Dry River|1|Z|topo|#c89a64,#8a5a30,#a87444|0|.6
mp5|Jeep|1|Z|tone|#8a7e4a,#5a522c,#e8d8a0|0|.5
cz75|Lizard Belly|1|Z|scales|#a88a4a,#e0c884|.1|.45
aug|Khaki|0|Z|solid|#a8966a|0|.7
mp7|Bush Hide|0|Z|spray|#8a7a44,#6a5c30,#a89a60|0|.7
nova|Termite Hill|0|Z|solid|#8a5434|0|.7
negev|Dust Trail|0|Z|spray|#b89468,#9a7850,#d0b088|0|.7
awp|Master Builder|5|T|brick|#e4302a,#ffcf1f,#2f6fe0,#2fa84a,#f4f4f0|0|.22
ak47|Bath Time|5|T|duck|#5cc8ec,#8fe0f6,#ffd21f,#ffb81f|0|.2
usp|Fridge Art|4|T|crayon|#fbf8ef,#e4402e,#2f7de1,#2fa84a,#ffb81f,#8a4bd0|0|.45
m4a4|Missing Piece|4|T|jigsaw|#e4402e,#ff8a2b,#ffd23f,#3fae5a,#2f7de1,#8a4bd0|0|.35
m4a1s|Toy Robot|4|T|robot|#e8d8b0,#e4402e,#2f9ac8,#ffb81f,#7dfff0|.1|.35
mp9|Quack|4|T|duck|#ff8fb8,#ffb4d0,#ffd21f,#fff3b0|0|.2
glock|Building Site|3|T|brick|#ffb81f,#ff8a1f,#26282e,#f4f4f0|0|.25
deagle|Blackboard|3|T|crayon|#22382e,#ffffff,#ffe14d,#ff9ac0,#8fe0f6|0|.55
p90|Ball Pit|3|T|bubble|#2f7de1,#8a4bd0,#ffd23f,#ff5c5c,#7dff9a|0|.15
fiveseven|Puzzle Night|3|T|jigsaw|#1c2a5a,#3a3f8a,#6a4aa8,#b85aa8,#ff9a8a|.05|.3
mac10|Finger Paint|3|T|splat|#fbf4e4,#e4402e,#2f7de1,#ffd23f,#2fa84a|0|.35
famas|Tin Soldier|2|T|stripe|#c8202c,#f4e4b0,#1c2a5a|.3|.3
galil|Marbles|2|T|marble|#2fa88a,#8fe8d0,#f4f8f4|.05|.12
ssg08|Hopscotch|2|T|memph|#6a7078,#ffffff,#ff9ac0,#8fe0f6,#ffe14d|0|.5
p250|Bubble Gum Machine|2|T|polka|#f4f4f4,#e4402e,#2f7de1,#ffd23f|0|.2
mp7|Paper Planes|2|T|crane|#8fd0f0,#b8e4f8,#ffffff,#e4402e,#ffd23f|0|.4
nova|Lemonade Stand|2|T|tent|#ffd21f,#ffffff,#2fa84a,#ffffff|0|.35
bizon|Yo-Yo|1|T|candy|#2f7de1,#ffd23f,#e4402e|0|.25
ump45|Sandbox|1|T|dune|#f8e0a8,#f0c878,#e8b868,#c89048|0|.55
tec9|Jelly Bean|1|T|fade|#ff5c8a,#ffb81f,#7dd86a|0|.2
sawedoff|Rocking Horse|1|T|wood|#a8602c,#d89a5c,#f4d0a0|0|.4
r8|Cowboy Dress-Up|1|T|stitch|#8a4a24,#a8643a,#ffe0a0,#d8a040|0|.5
cz75|Alphabet Blue|0|T|solid|#3f78b8|0|.45
mp5|Modelling Clay|0|T|solid|#c86a4a|0|.6
sg553|Crayon Green|0|T|solid|#4a8a4e|0|.6
scar20|Cardboard Box|0|T|solid|#b48c5a|0|.75
m4a1s|Photo Finish|5|G|flagw|#16171b,#f6f5f1,#e3202c,#ffd23f|.15|.25
awp|Works Team|5|G|decal|#f3f3f0,#e3202c,#16171b,#ffc81f,#2f7de1|.1|.25
deagle|Slip Angle|5|G|speed|#0c0f1c,#1c2a5a,#ff2f4a,#ffb81f,#ffffff|.4|.18
ak47|Privateer|4|G|decal|#1c3f8a,#ffc81f,#ffffff,#ff5a2b|.1|.3
glock|Checkered Past|4|G|flagw|#f6f5f1,#1a1b20,#2f7de1,#ffffff|.1|.3
p90|Night Stage|4|G|speed|#120a24,#3a1450,#ff7a1f,#ffe14d,#ff4f9a|.25|.25
galil|Burnout|4|G|tread|#8a8c92,#a8aab0,#1a1a1e,#3a3a40|0|.5
m4a4|Pace Car|3|G|check|#ffc81f,#16171b,#e3202c|.15|.28
usp|Second Gear|3|G|gears|#20232a,#8a93a4,#e3202c,#c8ced8|.7|.3
ssg08|Pole Position|3|G|decal|#1a1b20,#7dff3a,#f4f4f4,#2ff3e0|.15|.3
mp7|Drift Smoke|3|G|marble|#2a2c34,#d8dce4,#8a90a0|.1|.3
dualies|Neck and Neck|3|G|speed|#f4f4f4,#c8ccd4,#e3202c,#2f5fd0,#16171b|.2|.25
famas|Team Orange|2|G|stripe|#ff7a1f,#16171b,#ffffff|.1|.3
mp9|Pit Board|2|G|tape|#f4f4f4,#e3202c|0|.4
aug|Wet Tyres|2|G|tread|#2a3a4a,#3a4f64,#101418,#5a7088|.2|.25
tec9|Nitrous|2|G|bolt|#0f1430,#1f3a8a,#5cd8ff|.35|.25
xm1014|Muscle Car|2|G|stripe|#1f5a34,#f4f0e0,#f4f0e0|.35|.2
cz75|Carbon Copy|2|G|carbon|#121316,#33363e,#e3202c|.35|.3
mac10|Red Kerb|1|G|candy|#e3202c,#f4f4f4|0|.35
ump45|Exhaust Tip|1|G|fade|#3a4a8a,#a05ca8,#d8a05a|.85|.25
p250|Track Day|1|G|tone|#2a2d34,#ff7a1f,#f4f4f4|.05|.4
nova|Hay Bale|1|G|weave|#b08a34,#e0bc5c,#c8a044,#d4ae50|0|.65
mp5|Overalls|1|G|plaid|#24427a,#1a2f58,#e3202c|0|.6
sg553|Tarmac|0|G|spray|#4a4c50,#3a3c40,#5c5e62|0|.75
fiveseven|Garage Grey|0|G|solid|#767a80|.05|.55
mag7|Gravel Trap|0|G|digi|#a8a294,#8c8678,#c0baac,#746e62|0|.7
m249|Primer Red|0|G|solid|#8a3a30|0|.7
ak47|Forbidden Shelf|5|L|bottle|#2a1a2c,#5a3420,#7dff9a,#ff5cc8,#5cd8ff,#ffc83d|.1|.28|#160e1a
m4a4|Phases|5|L|moons|#0c0a24,#2a1f5a,#e8c268,#fff3d0|.35|.25|#0c0a18
usp|Circle of Salt|5|L|runes|#120e1c,#2a2038,#ff4f6a,#ffb35c|.3|.3|#0e0a14
awp|Crystal Cave|4|L|cryst|#160c2c,#3a1f6a,#a05cff,#ff6fd8,#5ce1e6|.3|.15
deagle|Spellbook|4|L|runes|#3a1a12,#5a2c1c,#ffd86a,#ff9a3a|.15|.4|#241008
m4a1s|Love Potion|4|L|bottle|#4a1230,#7a2a3a,#ff5c9a,#ff9ac8,#ffd0e0|.05|.28
mp7|Eye of Newt|4|L|eyes|#0f1c14,#e8f4d0,#7dff6a,#ffd23f,#ff5c3a|.1|.35
glock|Geode|3|L|cryst|#2a2a30,#4a4a54,#5ce1e6,#8fa8ff,#ffffff|.25|.15
famas|Curse Breaker|3|L|web|#1a1028,#c8a8ff,#7dff9a|.2|.35
mac10|Bubbling Over|3|L|bubble|#1f5a3a,#0f2a24,#7dff9a,#d8ff5c,#ffffff|.1|.12
ssg08|Moon Garden|3|L|sakura|#1a1a4a,#4a3a8a,#1a1024,#c8b4ff,#ffffff|.1|.3
p250|Toadstool|3|L|mush|#1a1024,#34204a,#e4402e,#ffb35c,#7dff9a|.05|.35
galil|Dragon Tooth|2|L|bones|#3a1f4a,#f0e4d0|.05|.45
sg553|Green Smoke|2|L|aurora|#0c1410,#1f3a24,#7dff6a,#2fd89a,#c8ff8a|.15|.3
tec9|Wax Seal|2|L|drip|#e8dcc0,#a81c2c,#6a0f1c|0|.35
fiveseven|Star Chart|2|L|bprint|#1c1440,#f0c868|.15|.4
p2000|Crystal Ball|2|L|galaxy|#1a0c2c,#5a2a8a,#a86aff,#5ce1e6|.2|.12
bizon|Snake Oil|2|L|snake|#2a4a3a,#4f8a64,#1a2a20,#c8e07a|.1|.3
mp9|Candle Wax|1|L|marble|#e8dcb8,#f6eed4,#c8b890|0|.4
ump45|Raven|1|L|scales|#14141c,#3a3a54,#1c1c2c|.35|.35
aug|Old Parchment|1|L|topo|#d8c498,#7a5a34,#9a7a4c|0|.6
cz75|Witch Hazel|1|L|leaf|#4a5a24,#6a7a34,#8a9a4a|0|.55
xm1014|Cauldron|1|L|brush|#2a2c30,#5a5e66|.6|.45
nova|Grave Dirt|0|L|spray|#4a4038,#38302a,#5c5248|0|.75
mp5|Dried Sage|0|L|solid|#8a9478|0|.65
sawedoff|Ash|0|L|solid|#5a5a5e|0|.7
g3sg1|Bog|0|L|digi|#3a4030,#2c3024,#4c5440,#5c6450|0|.7
m4a4|Golden Record|5|E|vinyl|#f0b030,#ff3f7f,#ffe48a,#5ce1e6,#ff8a3a|.15|.22
awp|Wall of Sound|5|E|speaker|#0c0b12,#4a2a78,#ff3f7f,#ffc83d,#5ce1e6|.2|.28
ak47|Into the Red|5|E|eq|#0b0a14,#3aff8a,#ffd23f,#ff2f4a|.2|.25|#0c0a14
glock|Soundcheck|4|E|eq|#1a0f2e,#5c5cff,#c85cff,#ff5cb0|.2|.25
m4a1s|Feedback|4|E|wavef|#120a2a,#3a1050,#ff3f7f,#ffc83d,#5ce1e6|.25|.22
p90|Crate Digger|4|E|vinyl|#e8a03a,#e4402e,#2f8a8a,#f4ecd8|0|.3
deagle|Encore|4|E|fwork|#1a0820,#4a0f3a,#ff3f7f,#ffc83d,#ffffff|.3|.2
usp|Bass Boost|3|E|speaker|#f4f0e6,#d8d2c4,#ff3f7f,#2f8ae1|0|.35
galil|Backstage Pass|3|E|decal|#6a2ad8,#ff3f7f,#ffc83d,#7dffd8|.05|.3
famas|Karaoke|3|E|wavef|#ffd8e8,#ffb0d0,#e4206a,#7a2ad8,#ff8a3a|0|.3
mac10|Mosh Pit|3|E|skulls|#e4206a,#fff4e0,#ffc83d,#2ff3e0|.05|.35
sg553|Laser Show|3|E|glass|#0a0812,#ff2f9a,#2ff3e0,#7dff5c,#ffd23f|.3|.12
ssg08|Air Guitar|2|E|zebra|#1a1420,#d02ac0|.3|.18
mp9|Tour Bus|2|E|city|#1c1030,#5a2a7a,#ff6a8a,#ffd86b,#5ce1e6|.1|.35
ump45|Drum Skin|2|E|polka|#f0e8d8,#c8202c,#1a1a20|0|.35
mp5|Static Noise|2|E|digi|#17131f,#ff3f7f,#ffc83d,#f4f0e6|.05|.4
dualies|Two Turntables|2|E|vinyl|#e8eaee,#ff3f7f,#5ce1e6|.3|.25
r8|Brass Section|2|E|brush|#b88a2c,#ffe08a|.9|.18
p250|Setlist|1|E|check|#fbf8f0,#26242e,#ff3f7f|0|.45
fiveseven|Pink Noise|1|E|zebra|#ff8fb8,#e4206a|0|.4
tec9|Amp Cloth|1|E|weave|#1c1a18,#4a4238,#6a5e4c,#3a342c|0|.6
mp7|Velvet Rope|1|E|fade|#5a0f24,#a81c3a|.05|.35
nova|Roadie|1|E|tape|#26242a,#f4f0e6|0|.5
aug|Stage Black|0|E|solid|#2c2a30|.05|.5
p2000|Ticket Stub|0|E|solid|#c8a880|0|.65
xm1014|Curtain Red|0|E|solid|#7a1c24|0|.6
scar20|Speaker Grille|0|E|hex|#2a2a2e,#3a3a40,#4a4a52|.1|.6
ak47|Prickly|5|H|cactus|#f8d8c0,#f0b898,#3f8f4a,#2f7a5a,#ff5c9a,#ffd23f|0|.35
m4a1s|Busy Bee|5|H|bees|#fff0c4,#f2b01e,#ffc84a,#7a4a14|.05|.3
awp|Field Trip|4|H|sunfl|#2a6a8a,#3f8f4a,#ffc81f,#f2901e|.05|.35
m4a4|Ladybird|4|H|bugs|#1c4a24,#3f8f3a,#6ab84a,#e4302a,#ffb81f|.05|.3
deagle|Sunflower Seed|4|H|sunfl|#1a1410,#4a6a24,#ffd23f,#e8842a|.2|.3
mac10|Desert Bloom|4|H|cactus|#2a3a5a,#3f5278,#5ab86a,#3f9a6a,#ff8a5c,#ffe14d|.05|.35
usp|Pollinator|3|H|bees|#8fd0f0,#ffd23f,#ffe48a,#ffffff|0|.35
glock|Beetle Drive|3|H|bugs|#f4ecd2,#a8c878,#c8dc9a,#2f8aa8,#7a4bd0,#e4602a|.15|.25
galil|Orchid House|3|H|petal|#2a1f3a,#e86ac0,#ffd0f0|.05|.35
famas|Cherry Orchard|3|H|fruit|#d8f0c8,#e4304a,#5aa84a|0|.35
sg553|Venus Trap|3|H|eyes|#1c3a1c,#f4e0e0,#ff4f6a,#7dff5c,#ffd23f|.05|.35
mp9|Fern Path|2|H|leaf|#16301c,#2f6a34,#4f9a4a,#8ac85a|0|.45
p90|Morning Dew|2|H|bubble|#7ac86a,#3f9a5a,#ffffff,#d8ffc8,#8fe0ff|.05|.1
ssg08|Trellis|2|H|weave|#2f5a34,#f4ecd8,#e0d4b8,#ece2ca|0|.45
mp7|Lemon Tree|2|H|fruit|#2a6a4a,#ffd23f,#f4f0a0|0|.35
xm1014|Autumn Mix|2|H|leaf|#4a2414,#c8502a,#e8902a,#a8341c|0|.45
tec9|Wild Mint|2|H|poly|#1c5a3a,#4fae7a,#a8f0c8|.1|.3
p250|Seed Packet|1|H|plaid|#f4ecd2,#5aa84a,#e4602a|0|.5
fiveseven|Watering Can|1|H|brush|#5a8a7a,#a8d0c0|.6|.35
nova|Terracotta|1|H|tone|#c8683c,#e09468,#f8d8c0|0|.55
ump45|Lavender|1|H|fade|#8a6ac8,#d0b8f0|0|.45
bizon|Bark|1|H|wood|#4a3a2a,#6a563e,#8a7458|0|.65
mp5|Garden Hose|0|H|solid|#4a7a4e|0|.5
cz75|Clay Pebble|0|H|spray|#a87050,#8a563a,#c08a68|0|.7
sawedoff|Compost|0|H|spray|#3a2c1c,#4a3c28,#2c2014|0|.75
g3sg1|Moss Wall|0|H|digi|#3f5a30,#2f4524,#557442,#6a8a50|0|.7
awp|Mercury|5|X|chrome|#1a2232,#dfe8f4,#7f90ac,#ffffff|.85|.08|#10131a
m4a4|Prism|5|X|holo|#ff8fd0,#8fb8ff,#8fffe0,#fff3a0|.75|.12|#1a1a24
deagle|Rainbow Oil|5|X|chrome|#2a1040,#ff6fc0,#6a78ff,#5cffd8|.7|.1|#120a18
ak47|Assembly Error|4|X|robot|#1a2030,#b8c4d8,#ff8a3a,#5c8aff,#5cffe0|.35|.28
usp|Root Access|4|X|drain|#030a08,#0a1f18,#3aff8a,#ffffff|.25|.25
m4a1s|Rose Gold|4|X|chrome|#6a2a34,#ffd0c0,#d8908a,#fff0e8|.8|.1
mp5|Second Skin|4|X|holo|#5cffe0,#5c8aff,#c85cff,#ff8fb8|.7|.15
glock|Beep Boop|3|X|robot|#ffd23f,#f4f4f4,#8fa0b8,#ff5c5c,#2ff3e0|.1|.3
famas|Packet Loss|3|X|drain|#0a0618,#1c1040,#a86aff,#5ce1e6|.25|.28
galil|Heat Sink|3|X|mecha|#c8ced8,#8a92a4,#7a5cff,#5cffe0|.5|.28
ssg08|Hall Mirror|3|X|chrome|#2a3040,#a8b8d0,#5a6480,#e8f0fa|.85|.12
p90|Neural Net|3|X|circuit|#0c1020,#2a3a6a,#ff5cc8,#1a2440|.35|.25
mac10|Voltage|2|X|bolt|#0c0c14,#2a2a4a,#d8ff5c|.4|.25
sg553|Soft Reset|2|X|fade|#7a5cff,#5cc8ff,#c8f8ff|.7|.18
aug|Wireframe|2|X|topo|#0d1118,#5cffe0,#c8fff4|.2|.35
mp7|Titanium|2|X|damas|#5a6270,#c8d0dc|.95|.2
p2000|Low Battery|2|X|hex|#12151c,#2a303c,#3a4252,#ff5c5c|.3|.3
fiveseven|Dead Pixel|2|X|digi|#0c0e14,#1c2030,#7a5cff,#5cffe0|.2|.35
ump45|Machined|1|X|brush|#9aa2b0,#e8ecf2|.95|.22
bizon|Heat Blue|1|X|fade|#2a3a7a,#7a5cb8,#c8905a|.9|.2
mp9|Dark Matter|1|X|carbon|#0c0d12,#2a2c3a,#7a5cff|.45|.25
xm1014|Bolt Pattern|1|X|rivet|#6a7280,#8a93a2,#b8c0cc|.8|.35
r8|Mirror Finish|1|X|brush|#b8bec8,#ffffff|1|.08
tec9|Graphene|0|X|solid|#34383f|.5|.35
p250|Anodised Violet|0|X|solid|#5a4a8a|.6|.35
mag7|Raw Aluminium|0|X|solid|#a8aeb6|.8|.4
negev|Server Rack|0|X|solid|#26292f|.3|.45
m4a1s|Grandma Knows Best|5|Y|knit|#b3202c,#f6f1e6,#1f6a42,#e8b83a|0|.75|#2a0f10
awp|Silent Night|5|Y|bulbs|#0a1230,#1f2a5a,#ff4f4f,#ffd23f,#4fd86a,#4fa8ff,#ff7ad8|.1|.3
ak47|Wrapped Up|5|Y|gift|#c4202c,#d8404a,#f0c860|.15|.25|#2a0c10
deagle|Do Not Open|4|Y|gift|#1f6a42,#2f8054,#e8303a|.15|.25
glock|Snapped Cookie|4|Y|ginger|#c8dce8,#b87038,#e4303a,#2fa84a|0|.45
usp|Blizzard Warning|4|Y|snow|#1c4a8a,#5ca8d8,#ffffff,#d0f0ff|.2|.2
m4a4|Fairisle|4|Y|knit|#24427a,#f4f0e6,#8fc8e8,#e8b83a|0|.75
p90|Tangled Lights|3|Y|bulbs|#0f2a1c,#1f4a30,#ff4f4f,#ffffff,#ffd23f|.05|.3
famas|First Flakes|3|Y|snow|#b8202c,#e0505a,#ffffff,#ffe0e0|.05|.35
galil|Cookie Tin|3|Y|ginger|#8a1c24,#c8824a,#4fd86a,#ffd23f|.2|.3
nova|Fireplace|3|Y|lava|#1c0f0a,#4a1f10,#ff6a1f,#ffd24a|.05|.4
mp9|Mistletoe|3|Y|rose|#e8f0e4,#3f8a4a,#ff5a5f,#a81c2c|0|.4
ssg08|Candy Cane|2|Y|candy|#ffffff,#e4202c,#f4b8bc|0|.2
mac10|Reindeer Sweater|2|Y|knit|#6a4a34,#f4e8d4,#c8302a,#e8c88a|0|.75
sg553|Tinsel|2|Y|confet|#2a3a4a,#e8ecf2,#c8d0dc,#f0c860,#a8b4c4|.6|.2
mp7|Hot Cocoa|2|Y|marble|#4a2818,#6a3c24,#f4e4d0|0|.35
xm1014|Log Cabin|2|Y|wood|#5a3018,#8a5030,#d8a878|0|.5
dualies|Naughty or Nice|2|Y|tone|#c4202c,#1f6a42,#f0c860|.1|.3
p250|Pine|1|Y|leaf|#0f2a1c,#1f4a30,#2f6a42|0|.55
fiveseven|Icing Sugar|1|Y|topo|#e8f0f4,#a8c8d8,#c8e0ea|0|.45
tec9|Red Mitten|1|Y|plaid|#b3202c,#8a141e,#f4e8d8|0|.65
ump45|Frozen Pond|1|Y|crack|#a8d0e0,#e8f8ff,#7ab0c8|.15|.2
bizon|Sleigh Runner|1|Y|brush|#a88a3a,#e8d08a|.7|.3
p2000|Slush|0|Y|spray|#b8c0c4,#a0a8ae,#d0d6da|0|.6
cz75|Evergreen|0|Y|solid|#2f5240|0|.6
mag7|Chimney|0|Y|solid|#7a4034|0|.75
m249|Snow Drift|0|Y|digi|#e4eaee,#c8d2d8,#a8b6c0,#f4f8fa|0|.65
knife|Hatchet, Sprinkles|6|K|donut|#ffc8dc,#ff5c9a,#8a4a2a,#5ce1e6|.35|.2|#7a4326|hatchet
knife|Slide, Soy Sauce|6|K|sushi|#1c1412,#3a201a,#ff7a59,#f2475a,#ffb12e|.4|.2|#b8202c|slide
knife|Sickle, Pepperoni|6|K|pizza|#d08c28,#f2c14a,#ffe08a,#c4362a|.35|.3|#6a2a18|sickle
knife|Kunai, Red Planet|6|V|crater|#5a1c0e,#b8502a,#e8986a,#ffd0a8|.6|.3|#2a120c|kunai
knife|Slide, Mission Control|6|V|panel|#22262e,#5a6272,#ff5a3a,#7dff9a,#ffd23f,#5cd8ff|.5|.25|#e6e8ec|slide
knife|Cutlass, Moonwalk|6|V|astro|#0a0e2a,#2a3a7a,#ff8a2b,#8f5cff|.6|.2|#e6e8ec|cutlass
knife|Machete, Rosette|6|Z|leop|#f0b04a,#d98a2a,#a85a1a,#1c110a|.5|.25|#3a2212|machete
knife|Sickle, Long Neck|6|Z|giraf|#f4dca4,#8a4a1c,#b8702c|.4|.28|#5a3218|sickle
knife|Kris, Last Light|6|Z|fade|#3a1048,#e8502c,#ffc04a|.92|.14|#2a140c|kris
knife|Hatchet, Block by Block|6|T|brick|#e4302a,#ffcf1f,#2f6fe0,#2fa84a|.2|.2|#2f6fe0|hatchet
knife|Slide, Odd One Out|6|T|jigsaw|#e4402e,#ff8a2b,#ffd23f,#3fae5a,#2f7de1|.4|.22|#f4f4f0|slide
knife|Trench, Rubber Duck|6|T|duck|#5cc8ec,#8fe0f6,#ffd21f,#ffb81f|.3|.18|#ff7a1f|trench
knife|Trench, Victory Lap|6|G|flagw|#16171b,#f6f5f1|.6|.18|#e3202c|trench
knife|Slide, Rev Limiter|6|G|speed|#0c0f1c,#1c2a5a,#ff2f4a,#ffb81f,#ffffff|.8|.14|#16171b|slide
knife|Machete, Burnt Rubber|6|G|tread|#b8bcc4,#d8dce2,#1a1a1e,#4a4a52|.85|.25|#1a1a1e|machete
knife|Kris, Love Spell|6|L|bottle|#3a1230,#6a2a3a,#ff5c9a,#c85cff,#7dff9a|.5|.2|#3a0f24|kris
knife|Sickle, Harvest Moon|6|L|moons|#0c0a24,#3a1f5a,#e8c268,#ffd9a0|.75|.16|#1a1028|sickle
knife|Kunai, Rune Carver|6|L|runes|#120e1c,#2e2440,#7dff9a,#5ce1e6|.65|.2|#1c142a|kunai
knife|Trench, Bassline|6|E|eq|#0b0a14,#3aff8a,#ffd23f,#ff2f4a|.5|.2|#1a1420|trench
knife|Kunai, B-Side|6|E|vinyl|#ffc83d,#ff3f7f,#5ce1e6,#f4f0e6|.4|.2|#17131f|kunai
knife|Cutlass, Standing Ovation|6|E|wavef|#1a0a3a,#5a1060,#ff3f7f,#ffc83d,#5ce1e6|.8|.15|#2a0f24|cutlass
knife|Sickle, Harvest Gold|6|H|sunfl|#2a4a24,#4f8a34,#ffc81f,#f2901e|.4|.25|#4a3018|sickle
knife|Machete, Prickly Pear|6|H|cactus|#f8d8c0,#f0b898,#3f8f4a,#2f7a5a,#ff5c9a|.3|.28|#3f6a34|machete
knife|Kris, Honeycomb|6|H|bees|#fff0c4,#f2b01e,#ffc84a,#7a4a14|.55|.2|#4a2a10|kris
knife|Cutlass, Quicksilver|6|X|chrome|#1a2232,#e4ecf6,#7f90ac,#ffffff|.85|.08|#10131a|cutlass
knife|Kris, Hologram|6|X|holo|#ff8fd0,#8fb8ff,#8fffe0,#fff3a0|.85|.1|#1a1a24|kris
knife|Hatchet, Code Rain|6|X|drain|#030a08,#0f2a20,#3aff8a,#ffffff|.55|.2|#0c1210|hatchet
knife|Hatchet, Peppermint|6|Y|candy|#ffffff,#e4202c,#f4b8bc|.4|.15|#1f6a42|hatchet
knife|Cutlass, First Snow|6|Y|snow|#1c4a8a,#7ac0e8,#ffffff,#d0f0ff|.8|.14|#f0f4f8|cutlass
knife|Trench, Ugly Sweater|6|Y|knit|#b3202c,#f6f1e6,#1f6a42,#e8b83a|.1|.5|#1f6a42|trench
knife|Machete, Overgrown|6|J|leaf|#10261a,#1f5a34,#3a8a48,#7ab84e|.6|.25|#4a3218|machete
knife|Kunai, Icicle|6|F|ice|#3f9fd0,#c4ecfb,#ffffff,#1f5f94|.85|.08|#16283a|kunai
`;
