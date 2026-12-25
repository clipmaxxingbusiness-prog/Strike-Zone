// STRIKE ZONE — hands with real fingers. Every finger has three joints; a pose says how far each one bends, and poses can be mixed.
// Right hand, holding an upright grip: x = right (back of the hand), y = up (index finger side), z = forward. The left hand is the mirror image.
'use strict';
const PH = [.037, .028, .024], TH = [.036, .030, .025], FSIZE = [1, 1.07, 1.0, .84], FBASE = [[.0265, .0030, -.0120], [.0290, -.0185, -.0095], [.0280, -.0395, -.0110], [.0240, -.0595, -.0150]], TBASE = [.0070, -.0060, -.0430], WRIST = [.0165, -.0860, -.0660];
const fp = (a, b, c, sp = 0) => [a, b, c, sp], same4 = (a, b, c) => [fp(a, b, c, .03), fp(a + .06, b + .04, c), fp(a + .10, b + .06, c, -.03), fp(a + .12, b + .10, c, -.07)];
const POSES = {
    fist: { f: same4(.34, 1.30, 1.15), t: [1.02, .30, -.95, -.50] },
    grip: { f: same4(.26, 1.18, 1.02), t: [1.10, .26, -.80, -.45] },
    trig: { f: [fp(.10, .52, .62, .16), ...same4(.26, 1.18, 1.02).slice(1)], t: [1.02, .30, -.62, -.30] },
    pull: { f: [fp(.14, .86, .95, .15), ...same4(.28, 1.20, 1.04).slice(1)], t: [1.02, .30, -.62, -.30] },
    side: { f: [fp(.02, .06, .05, .13), ...same4(.26, 1.18, 1.02).slice(1)], t: [1.02, .30, -.62, -.30] },
    cup: { f: [fp(.16, .98, .60, .03), fp(.16, 1.00, .62, .01), fp(.18, 1.02, .62, -.02), fp(.22, 1.04, .62, -.05)], t: [.72, .85, -.18, -.15] },
    open: { f: [fp(-.10, .16, .12, .16), fp(-.06, .20, .16, .04), fp(-.04, .24, .20, -.08), fp(.02, .30, .24, -.22)], t: [.50, .62, -.10, -.06] },
    loose: { f: [fp(.10, .46, .34, .08), fp(.16, .56, .42, .02), fp(.22, .64, .46, -.05), fp(.28, .72, .50, -.12)], t: [.72, .46, -.30, -.16] },
    pinch: { f: [fp(.42, .92, .40, .02), fp(.36, .80, .50), fp(.50, 1.0, .70, -.04), fp(.60, 1.1, .8, -.08)], t: [.92, .18, -.34, -.10] },
    point: { f: [fp(-.04, .06, .04, .05), ...same4(.40, 1.40, 1.2).slice(1)], t: [1.02, .34, -.90, -.45] },
    ring: { f: [fp(.38, 1.35, .95, .05), fp(.06, .40, .30, .02), fp(.10, .50, .34, -.06), fp(.18, .60, .40, -.16)], t: [.80, .42, -.35, -.20] },
};
const mixPose = (a, b, k) => k <= 0 ? a : k >= 1 ? b : { f: a.f.map((q, i) => q.map((v, j) => lerp(v, b.f[i][j], k))), t: a.t.map((v, j) => lerp(v, b.t[j], k)) };
const limbM = (a, b, hint) => { const u = norm(sub(a, b)); let f = sub(hint, u.map(v => v * dot(hint, u))); f = len(f) < 1e-3 ? norm(cross(u, [1, 0, 0])) : norm(f); return [cross(u, f), u, f, a]; };
// every piece of a hand as [which mesh, right, up, front, place, size]
function handParts(s, P) {
    const X = v => [v[0] * s, v[1], v[2]], out = [];
    for (let i = 0; i < 4; i++) { let a = FBASE[i], t = 0; const [a1, a2, a3, sp] = P.f[i], k = FSIZE[i]; for (let j = 0; j < 3; j++) { t += j === 0 ? a1 : j === 1 ? a2 : a3; const c = Math.cos(sp * (j ? .8 : 1)), d = [-Math.sin(t) * c, Math.sin(sp * (j ? .8 : 1)), Math.cos(t) * c], b = add(a, d, PH[j] * k), n = [Math.cos(t), 0, Math.sin(t)]; out.push(['f' + j, ...limbM(X(a), X(b), X(n)), k]); a = b; } }
    let a = TBASE, y = P.t[0]; const p = P.t[1]; for (let j = 0; j < 3; j++) { if (j) y += P.t[1 + j]; const pp = p * (j === 2 ? .8 : 1), d = [-Math.sin(y) * Math.cos(pp), Math.sin(pp), Math.cos(y) * Math.cos(pp)], b = add(a, d, TH[j]), n = [-Math.cos(y), .25, -Math.sin(y)]; out.push(['t' + j, ...limbM(X(a), X(b), X(n)), 1]); a = b; }
    return out;
}
// one finger bone hanging down from its joint; +z is the back of the finger
const FINGER = { f0: [0, .0112, .0102, 0, 1], f1: [1, .0102, .0094, 0, 0], f2: [2, .0094, .0082, 1, 0], t0: [0, .0140, .0118, 0, 0], t1: [1, .0118, .0106, 0, 1], t2: [2, .0106, .0092, 1, 0] };
function fingerGeo(g, L, r0, r1, col, tip, pad, kind, name) { const bare = kind && ((kind === 'cutoff' && !name.endsWith('0')) || (kind === 'bandage' && tip)); if (bare) col = GSKIN; const n = FINE ? 14 : 8, R_ = [[r0 * .62, r0 * .55, r0 * .55, 0, 0], [r0 * .30, r0 * .92, r0 * .92, 0, 0], [0, r0 * 1.03, r0 * 1.03, 0, 0], [-L * .30, lerp(r0, r1, .3) * .97, lerp(r0, r1, .3) * .97, 0, 0], [-L * .55, lerp(r0, r1, .55) * .96, lerp(r0, r1, .55) * .98, 0, 0], [-L * .85, r1, r1, 0, 0]]; if (tip) R_.push([-L * .98, r1 * .90, r1 * .88, 0, -.0004], [-L * 1.12, r1 * .62, r1 * .60, 0, -.0012], [-L * 1.18, r1 * .22, r1 * .22, 0, -.0016]); else R_.push([-L, r1 * .98, r1 * .98, 0, 0]); g.mat(col, bare ? 5 : 10).loft(R_, n); if (kind) { if (!bare) gloveFinger(g, L, r0, r1, kind, tip); if (kind === 'cutoff' && name.endsWith('0')) g.mat(GACC, 10).loft([[-L * .72, r1 * 1.02, r1 * 1.02, 0, 0], [-L * .78, r1 * 1.12, r1 * 1.12, 0, 0], [-L * .92, r1 * 1.12, r1 * 1.12, 0, 0], [-L * .98, r1 * .98, r1 * .98, 0, 0]], n); if (bare && tip) g.mat([.86, .68, .60], 5).loft([[-L * .52, r1 * .40, r1 * .10, 0, r1 * .80, 2.6], [-L * .62, r1 * .56, r1 * .18, 0, r1 * .82, 2.6], [-L * .98, r1 * .50, r1 * .16, 0, r1 * .64, 2.6], [-L * 1.06, r1 * .34, r1 * .08, 0, r1 * .52, 2.6]], FINE ? 10 : 6); return g; } if (pad) { g.mat(sh_(col, .80), 10).loft([[-L * .18, r0 * .50, r0 * .22, 0, r0 * .82, 2.6], [-L * .30, r0 * .66, r0 * .34, 0, r0 * .86, 2.6], [-L * .66, r0 * .60, r0 * .32, 0, r0 * .82, 2.6], [-L * .80, r0 * .42, r0 * .20, 0, r0 * .74, 2.6]], FINE ? 10 : 6); } if (tip) g.mat(sh_(col, .82), 10).loft([[-L * .35, r1 * .55, r1 * .20, 0, -r1 * .80, 2.6], [-L * .60, r1 * .70, r1 * .34, 0, -r1 * .74, 2.6], [-L * .98, r1 * .55, r1 * .30, 0, -r1 * .66, 2.6]], FINE ? 10 : 6); return g; }
function palmGeo(g, s, col, kind) {
    const n = FINE ? 22 : 12, X = (y, a, c, x, z, p = 2.5) => [y, a, c, x * s, z, p]; g.mat(col, 10).loft([X(.0170, .0060, .0100, .0230, -.0200), X(.0130, .0118, .0165, .0225, -.0215), X(.0030, .0142, .0225, .0215, -.0240), X(-.0180, .0150, .0245, .0215, -.0255), X(-.0400, .0152, .0240, .0205, -.0275), X(-.0600, .0150, .0225, .0190, -.0330), X(-.0740, .0170, .0215, .0175, -.0440), X(-.0880, .0205, .0225, .0165, -.0600), X(-.0980, .0225, .0235, .0165, -.0720)], n);
    // ball of the thumb, web, knuckles and a guard over the back of the hand
    g.loft([X(.0120, .0040, .0045, .0110, -.0395, 2.1), X(.0085, .0092, .0098, .0108, -.0395, 2.1), X(.0010, .0126, .0132, .0112, -.0395, 2.1), X(-.0120, .0138, .0146, .0122, -.0405, 2.1), X(-.0280, .0140, .0150, .0138, -.0420, 2.1), X(-.0450, .0134, .0146, .0152, -.0440, 2.1), X(-.0600, .0122, .0136, .0164, -.0465, 2.1), X(-.0740, .0098, .0110, .0170, -.0495, 2.1), X(-.0840, .0050, .0060, .0170, -.0520, 2.1)], n); FBASE.forEach((b, i) => g.ball(b[0] * s, b[1], b[2] - .001, .0118 * FSIZE[i], .0112 * FSIZE[i], .0118 * FSIZE[i], 12));
    if (kind) { gloveBack(g, s, kind, X, n); return g; }
    const d = sh_(col, .5); g.mat(d, 11).loft([X(.0080, .0020, .0070, .0365, -.0170, 3), X(.0030, .0036, .0100, .0366, -.0180, 3), X(-.0300, .0040, .0115, .0368, -.0195, 3), X(-.0600, .0034, .0095, .0342, -.0230, 3), X(-.0650, .0016, .0060, .0330, -.0240, 3)], FINE ? 14 : 8); for (let i = 0; i < 4; i++) g.ball((FBASE[i][0] + .0080) * s, FBASE[i][1], FBASE[i][2] - .0035, .0050, .0078, .0085, 10);
    g.mat(sh_(col, .65), 8).loft([X(-.0790, .0205, .0232, .0170, -.0500), X(-.0860, .0222, .0240, .0166, -.0580), X(-.0900, .0226, .0242, .0165, -.0630)], n).mat(sh_(col, .4), 8).box(.0370 * s, -.0850, -.0560, .0040, .0130, .0180, .0014); return g;
}
const HANDSET = {}; function handSet(col = GLV, kind = null) { const k = kind || col.join(); if (HANDSET[k]) return HANDSET[k]; const c = kind ? [.8, .8, .8] : sh_(col, 1.15), o = {}; [[0, .0112, .0102, 0, 1], [1, .0102, .0094, 0, 0], [2, .0094, .0082, 1, 0]].forEach(([i, a, b, tip, pad]) => { o['f' + i] = new Mesh(fingerGeo(new Geo(), PH[i], a, b, c, tip, pad, kind, 'f' + i)); }); [[0, .0140, .0118, 0, 0], [1, .0118, .0106, 0, 1], [2, .0106, .0092, 1, 0]].forEach(([i, a, b, tip, pad]) => { o['t' + i] = new Mesh(fingerGeo(new Geo(), TH[i], a, b, c, tip, pad, kind, 't' + i)); }); o.R = new Mesh(palmGeo(new Geo(), 1, c, kind)); o.L = new Mesh(palmGeo(new Geo(), -1, c, kind)); return HANDSET[k] = o; }
// put a hand into a draw list. M = where the grip is
// g: a painted glove, see gloveLook. The picture runs on from the palm into every finger
function pushHand(list, M, s, pose, set, g) { list.push({ mesh: s > 0 ? set.R : set.L, M, skin: g && g.palm }); let i = 0; for (const [k, r, u, f, o, z] of handParts(s, pose)) list.push({ mesh: set[k], M: mat(xd(M, r), xd(M, u), xd(M, f), xf(M, o), z), skin: g && (s > 0 ? g.bones : g.bonesL)[i++] }); }
// whole hands in one piece, for soldiers seen from outside
function solidHand(s, pose, turnM) { const g = new Geo(), c = sh_(GLV, 1.15); if (turnM) g.push(turnM); palmGeo(g, s, c); const T_ = { f0: [0, .0112, .0102, 0, 0], f1: [1, .0102, .0094, 0, 0], f2: [2, .0094, .0082, 1, 0], t0: [0, .0140, .0118, 0, 0], t1: [1, .0118, .0106, 0, 0], t2: [2, .0106, .0092, 1, 0] }; for (const [k, r, u, f, o, z] of handParts(s, pose)) { const [i, a, b, tip, pad] = T_[k]; g.push(mat(r, u, f, o, z)); fingerGeo(g, (k[0] === 'f' ? PH : TH)[i], a, b, c, tip, pad); g.pop(); } return g; }
// the left hand under a barrel: palm up, fingers round the right side
const CUPM = mat([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, -.012, 0]);
const HANDS = { R: new Mesh(solidHand(1, POSES.trig)), Ro: new Mesh(solidHand(1, POSES.grip)), Lp: new Mesh(solidHand(-1, POSES.grip)), L: new Mesh(solidHand(-1, POSES.cup, CUPM)) };
// the same whole hands in painted gloves, for other people's hands
const HANDS_G = {}; function gloveHands(kind) { if (HANDS_G[kind]) return HANDS_G[kind]; const mk = (s, pose, T) => { const g = new Geo(); if (T) g.push(T); solidGlove(g, s, kind, pose); return new Mesh(g); }; return HANDS_G[kind] = { R: mk(1, POSES.trig), Ro: mk(1, POSES.grip), Lp: mk(-1, POSES.grip), L: mk(-1, POSES.cup, CUPM) }; }
