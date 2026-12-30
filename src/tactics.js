// STRIKE ZONE — team plans: who goes where, fakes and lurkers, defensive setups, and how the defenders take a site back.
'use strict';
const plan = { site: 'A', go: 14, alert: null, retake: false, play: 'split', hot: [], moves: 0, heat: { A: 0, B: 0 }, checked: new Set(), checks: [] };
// what the bots remember from earlier rounds of this match: ways in where friends died, places somebody camped at, sites played
const memo = { way: {}, camp: [], sites: [], hot: [] };
const otherSite = id => id === 'A' ? 'B' : 'A', distTo = (a, x, z) => Math.hypot(a.x - x, a.z - z), shuffled = L => L.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

// Everybody would walk the very same shortest line. A soft hilly "I like this street better" map per person makes them take different routes.
const LANES = [...Array(6)].map((_, n) => { const F = new Float32Array(NN * NN), r = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); }, C = 22; for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) { const a = Math.floor(i / C), b = Math.floor(j / C), u = sstep(0, 1, i / C - a), v = sstep(0, 1, j / C - b), q = lerp(lerp(r(a, b), r(a + 1, b), u), lerp(r(a, b + 1), r(a + 1, b + 1), u), v); F[j * NN + i] = Math.max(0, q - .3) * 2.0; } return F; });

// every way onto a site, with places just outside it where the campers inside can't see you
const WAYS = {};
function findWays() {
    for (const s of SITES) {
        const L = []; for (const q of [...MAP.back[s.id], ...ENTRY[s.id]]) if (!L.some(o => distTo(o, q[0], q[1]) < 5)) L.push({ x: q[0], z: q[1] });
        const F = distField(s), inside = SPOTS[s.id].T; WAYS[s.id] = L.map(q => { const out = [], c0 = F[nearestOpen(q.x, q.z)], C = []; for (let x = q.x - 8; x <= q.x + 8; x++) for (let z = q.z - 8; z <= q.z + 8; z++) { if (!walkable(x, z) || NAV.cost[cellAt(x, z)] > 1) continue; const f = F[cellAt(x, z)]; if (f < c0 - 1 || f > c0 + 13) continue; C.push({ x, z, s: inside.filter(p => spotSees(p, { x, z })).length * 2 + distTo(q, x, z) * .35 }); } C.sort((a, b) => a.s - b.s); for (const p of C) if (out.length < 5 && out.every(o => flat(o, p) > 1.7)) out.push(p); return { ...q, hold: out.length ? out : [{ x: q.x, z: q.z }] }; });
    }
    // places on the attackers' side from where they can watch the middle
    const M = []; for (const q of MAP.mid) { const p = findPath(SPAWN.T.x, SPAWN.T.z, q[0], q[1]); let i = p.findIndex(c => spotSees(c, { x: q[0], z: q[1] })); if (i < 0) continue; i = Math.min(p.length - 1, i + 2); if (M.every(o => flat(o, p[i]) > 3)) M.push({ x: p[i].x, z: p[i].z, look: { x: q[0], z: q[1] } }); } SPOTS.midT = M;
}

// ================================================================ attackers
// rush: everybody at once. split: two sides at the same time. spread: all over the map first, decide later.
// fake: two make noise at one site, the bomb goes to the other. mid: take the middle, then in from there
const PLAYS = { rush: 7, split: 25, spread: 32, fake: 20, mid: 16 };
// who goes where in each plan: kind, site (s = the target, o = the other one), way in. Never more than two on the same street, except in a rush
const TASKS = {
    rush: [['main', 's', 0], ['main', 's', 1], ['main', 's', 0], ['main', 's', 1], ['main', 's', 0]],
    split: [['main', 's', 0], ['main', 's', 1], ['main', 's', 0], ['main', 's', 1], ['lurk', 'o', 0]],
    spread: [['main', 's', 0], ['main', 'o', 0], ['mid', 's', 1], ['main', 's', 1], ['main', 'o', 0]],
    fake: [['main', 's', 0], ['decoy', 'o', 0], ['main', 's', 1], ['decoy', 'o', 1], ['main', 's', 0]],
    mid: [['mid', 's', 1], ['main', 's', 0], ['mid', 's', 1], ['main', 's', 0], ['lurk', 'o', 0]] };
function duty(b, kind, site, way, goAt) { const Q = kind === 'main' && MAP.detour && MAP.detour[site]; const few = bots.filter(o => o !== b && !o.dead && o.via).length < 2; if (Q && few && plan.det && plan.det[site] && Math.random() < .5) way = Q.way; b.duty = { kind, site, way }; b.way = way; b.stage = pick(STAGE[site][way]); b.goAt = goAt; b.inside = false; b.spot = null; b.legs = []; b.via = null; b.goalT = Math.min(b.goalT, .3);
    // some rounds the group takes the special route of the map: over the ship, across the roofs. MAP.detour = { site: { way, p, stage, legs } }
    const D = kind === 'main' && MAP.detour && MAP.detour[site]; if (D && few && D.way === way && plan.det && plan.det[site]) { b.stage = [D.stage[0] + rnd(-1, 1), D.stage[1] + rnd(-1, 1)]; b.via = D; } }
// Everybody gets his own map of "expensive" streets: the ones a friend already takes, and the ones where people of this team died lately
function dearAt(F, x, z, r, v) { const n = Math.ceil(r / NAV.c), ci = cellOf(x), cj = cellOf(z); for (let j = Math.max(0, cj - n); j <= Math.min(NN - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(NN - 1, ci + n); i++) { const d = Math.hypot(i - ci, j - cj) * NAV.c; if (d < r) F[j * NN + i] = Math.min(9, F[j * NN + i] + v * (1 - d / r * .6)); } }
const dearLine = (F, h, v) => { for (let k = 0; k <= 6; k++) dearAt(F, lerp(h.x, h.kx, k / 7), lerp(h.z, h.kz, k / 7), 4, v); };
function spreadRoutes(T) {
    const used = new Float32Array(NN * NN); for (const h of memo.hot) if (G.round - h.r < 3) dearLine(used, h, .5); for (const h of plan.hot) dearLine(used, h, .9);
    const doors = [], early = G.phase !== 'live' || RULES.roundTime - G.t < 1;
    for (const b of T) { const F = new Float32Array(pick(LANES)); for (let i = 0; i < F.length; i++) F[i] += used[i]; b.lane = F; b.repath = 0; if (!b.stage) continue; const p = findPath(b.x, b.z, b.stage[0], b.stage[1], b.y, F);
        // friends who leave through the same street don't walk in a row: the next one waits a moment
        const d = early && plan.play !== 'rush' && p.find(q => flat(q, SPAWN.T) > 17); if (d) { const k = doors.filter(q => flat(q, d) < 8).length; doors.push(d); b.slowStart = k * rnd(1.9, 2.9) + rnd(0, .8); }
        for (let i = 0; i < p.length; i += 8) if (flat(p[i], SPAWN.T) > 12 && distTo(p[i], b.stage[0], b.stage[1]) > 5) dearAt(used, p[i].x, p[i].z, 5.5, .42); }
}
// one of the attackers was shot on the way: the street is watched. Friends go around it, and when it happens twice the team stops walking into it
function streetHeld(t, by) {
    const h = { x: t.x, z: t.z, kx: by.x, kz: by.z, t: time, r: G.round }; plan.hot.push(h); memo.hot = [...memo.hot, h].slice(-8); const T = bots.filter(b => !b.dead && b !== t && side(b) === 'T'); if (!T.length) return;
    for (const b of T) { b.lane = new Float32Array(b.lane || NN * NN); dearLine(b.lane, h, 1.1); if (!b.tgt) b.repath = 0; }
    const S = siteById(plan.site), there = T.filter(b => flat(b, S) < 17).length, same = plan.hot.filter(q => time - q.t < 30 && (Math.hypot(q.kx - h.kx, q.kz - h.kz) < 12 || flat(q, h) < 10)).length, played = RULES.roundTime - G.t;
    if (plan.order || me.bomb || plan.play === 'rush' && same < 3 || there > 1 || plan.moves > 1 || G.t < 30 || T.length < 2) return; if (!smart(same > 1 ? 1.1 : .3)) return;
    plan.moves++; const d = id => Math.min(...ENTRY[id].map(q => Math.hypot(q[0] - h.kx, q[1] - h.kz))), away = Math.abs(d('A') - d('B')) < 6 ? cooler() : d('A') > d('B') ? 'A' : 'B'; callSite(away, rnd(4, 9)); saySwitch(away);
}
// not everybody runs after somebody he saw: one goes, the bomb never does
const mayChase = b => { if (isDM()) return true; const T = side(b) === 'T'; if (T && !G.bomb && b.bomb) return false; return bots.filter(o => o !== b && !o.dead && o.squad === b.squad && o.chase && flat(o, b) < 30).length < (T && !G.bomb ? 1 : 2); };
function attackPlan() {
    plan.det = {}; for (const s of ['A', 'B']) plan.det[s] = !!(MAP.detour && MAP.detour[s]) && Math.random() < MAP.detour[s].p;
    const last = memo.sites.slice(-2); let site = Math.random() < .5 ? 'A' : 'B'; if (last.length === 2 && last[0] === last[1] && last[0] === site && Math.random() < .6) site = otherSite(site); memo.sites.push(site);
    const T = shuffled(bots.filter(b => side(b) === 'T')).sort((a, b) => (b.bomb ? 1 : 0) - (a.bomb ? 1 : 0)), n = T.length, o = otherSite(site); const St = styleOf('T'); let play = weighted(St ? St.t : PLAYS); if (n < 3) play = pick(['rush', 'split', 'mid']); else if (n < 4 && play === 'spread') play = 'fake';
    Object.assign(plan, { site, play, called: play !== 'spread', switched: false, moves: 0, hot: [], heat: { A: 0, B: 0 }, show: 0, go: { rush: 0, split: rnd(15, 32), spread: rnd(27, 43), fake: rnd(23, 36), mid: rnd(20, 34) }[play] * (St ? St.wait : 1) });
    const L = TASKS[play].slice(0, Math.max(n, 1)); while (L.length < n) L.push(['main', 's', L.length % 2]); const flip = Math.random() < .5 ? 1 : 0;
    // the bomb goes with any of the groups, so nobody can tell from the outside who has it. Only never with the decoys or the one sneaking alone
    const cand = L.filter(q => q[0] === 'main' && (q[1] === 's' || play === 'spread') || q[0] === 'mid'), mine = pick(cand), rest = shuffled(L.filter(q => q !== mine)), order = T[0] && T[0].bomb ? [mine, ...rest] : shuffled(L);
    T.forEach((b, i) => { const [kind, w, way] = order[i], s_ = w === 's' ? site : o, late = kind === 'decoy' ? rnd(3, 9) : kind === 'lurk' ? rnd(4, 13) : b.bomb && play !== 'rush' ? rnd(1, 3) : rnd(-.8, 1.8); b.slowStart = play === 'rush' ? rnd(0, 2.5) : rnd(0, 3.5); duty(b, kind, s_, play === 'rush' || play === 'split' ? way ^ flip : way, plan.go + late); });
    spreadRoutes(T);
    plan.show = plan.go - rnd(5, 10);
}
// the team settles on a site: because the time has come, because it is badly defended, or because somebody opened a hole there
function callSite(site, wait, told) {
    if (plan.order && !told) return;   // somebody gave an order: the team doesn't talk itself out of it
    const played = RULES.roundTime - G.t, T = bots.filter(b => !b.dead && side(b) === 'T'); plan.site = site; plan.called = true; plan.go = played + wait; memo.sites[memo.sites.length - 1] = site; let lurk = !told && T.length > 3 && Math.random() < .55 ? 1 : 0; const n = [0, 0];
    for (const b of shuffled(T)) { const d = b.duty; if (lurk && !b.bomb && d && d.site !== site) { lurk--; duty(b, 'lurk', d.site, d.way, plan.go + rnd(3, 11)); continue; } const q = ENTRY[site], cost = [0, 1].map(k => distTo(b, ...q[k]) + n[k] * 9 + plan.hot.filter(h => time - h.t < 40 && Math.hypot(h.kx - q[k][0], h.kz - q[k][1]) < 11).length * 14), near = cost[0] < cost[1] ? 0 : 1; n[near]++; duty(b, 'main', site, near, plan.go + rnd(-.6, 1.8) + (b.bomb ? rnd(.5, 2) : 0)); }
    spreadRoutes(T);
}
const cooler = () => { const d = plan.heat.A - plan.heat.B; return Math.abs(d) > .5 && Math.random() < .5 + .35 * G.diff.brain ? (d > 0 ? 'B' : 'A') : Math.random() < .5 ? 'A' : 'B'; };
// points to pass on the way. Returns the next one, or nothing when they are done
function nextLeg(b, rush) { while (b.legs && b.legs.length && flat(b, b.legs[0]) < 2.6) b.legs.shift(); return b.legs && b.legs.length ? { x: b.legs[0].x, z: b.legs[0].z, r: 2.4, rush } : null; }
// before the attack: where an attacker waits, sneaks or makes noise. Nothing = time to go in
function beforeGo(b, played) {
    const d = b.duty; if (!d) return null; if (played < b.slowStart && flat(b, SPAWN.T) < 9) return { x: b.x, z: b.z, r: 1, look: { x: b.stage[0], z: b.stage[1] } };
    if (!plan.called && played > plan.go) callSite(cooler(), rnd(6, 11));
    if (played >= b.goAt || G.t < 42) { if (!b.inside) { b.inside = true; b.spot = null; const S = plan.site; if (b.via) { const V = b.via; b.legs = [...(Math.hypot(b.x - V.stage[0], b.z - V.stage[1]) < 9 ? [] : [V.start]), ...V.legs].map(([x, z]) => ({ x, z })); b.via = null; }
            if (d.kind === 'decoy') { b.legs = []; if (Math.random() < .6) { const m = pick(SPOTS.midT.length ? SPOTS.midT : [siteById(S)]); b.legs.push({ x: m.x, z: m.z }); } }
            else if (d.kind === 'lurk') { const W = WAYS[S], w = pick(W); b.legs = Math.random() < .55 ? [{ x: w.x, z: w.z }] : []; } else if (d.kind === 'mid') { const q = ENTRY[S][1]; b.legs = [{ x: q[0], z: q[1] }]; } } return null; }
    const S = siteById(d.site), look = { x: S.x, z: S.z };
    if (d.kind === 'decoy' && played > plan.show) { const q = ENTRY[d.site][d.way], h = hunt(b, S, 16); return h || { x: q[0] + b.jx * .5, z: q[1] + b.jz * .5, r: 1.6, look, rush: true, noisy: true }; }
    if (d.kind === 'mid' && SPOTS.midT.length) { if (!b.spot || b.spotId !== 'midT' || b.spotT <= 0) { b.spot = pick(SPOTS.midT); b.spotId = 'midT'; b.spotT = rnd(8, 16); } return { x: b.spot.x + b.jx * .5, z: b.spot.z + b.jz * .5, r: 1, look: b.spot.look, calm: true }; }
    return { x: b.stage[0], z: b.stage[1], r: 1, look, calm: true };
}

// ================================================================ defenders: a different setup every round
const SETUPS = { usual: 30, middle: 16, stack: 16, nomid: 14, push: 24 };
function defendPlan() {
    const C = shuffled(bots.filter(b => side(b) === 'CT')), Sc = styleOf('CT'), kind = plan.setup = weighted(Sc ? Object.fromEntries(Object.entries(SETUPS).map(([k, v]) => [k, v * (Sc.ct[k] || 1)])) : SETUPS), a = Math.random() < .5 ? 'A' : 'B', o = otherSite(a), posts = kind === 'middle' ? [a, o, 'mid', a, 'mid'] : kind === 'stack' ? [a, o, a, 'mid', a] : kind === 'nomid' ? [a, o, a, o, a] : [a, o, a, o, 'mid'];
    C.forEach((b, i) => { b.post = b.home = posts[i % posts.length]; b.shiftT = rnd(16, 40); b.push = null; b.ordered = null; });
    if (kind === 'push') for (const b of C.slice(0, Math.random() < .4 && C.length > 3 ? 2 : 1)) { const id = SITES.some(s => s.id === b.post) ? b.post : a, w = Math.random() < .5 ? 0 : 1, q = ENTRY[id][w], p = pick(STAGE[id][w]), far = FROM_CT[nearestOpen(p[0], p[1])] > FROM_T[nearestOpen(p[0], p[1])] + 4, g = far ? q : p, P = findPath(g[0], g[1], SPAWN.T.x, SPAWN.T.z), G_ = { x: g[0], z: g[1] }, L = P.filter((c, i) => i % 3 === 0 && flat(c, G_) < 26 && spotSees(G_, c)); b.push = { x: g[0], z: g[1], until: rnd(16, 30), look: L[L.length - 1] || { x: SPAWN.T.x, z: SPAWN.T.z } }; }
}
function botsNewRound() {
    if (G.round <= 1) { memo.way = {}; memo.camp = []; memo.sites = []; memo.hot = []; } if (memo.half !== G.sides[0]) { memo.half = G.sides[0]; memo.way = {}; memo.camp = []; memo.hot = []; }
    Object.assign(plan, { order: null, alert: null, retake: false, cutter: null, fieldFor: null, re: null }); bots.forEach(b => { freshBot(b); b.lane = pick(LANES); }); if (isDM()) return; attackPlan(); defendPlan(); sayPlan();
}
// somebody saw attackers near a site: how many come to help depends on what was seen, and one always stays behind
function raiseAlert(site, seen, bomb, x, z) {
    const A = plan.alert; if (A && A.site === site) { A.t = time; if (seen <= A.n && !(bomb && !A.bomb)) return; } plan.alert = { site, t: time, x, z, n: seen, bomb: bomb || (A && A.site === site && A.bomb) };
    // the bomb or three people: this is it, everybody comes. Three without the bomb could be a trick, so often one stays with the other site
    const away = shuffled(bots.filter(o => !o.dead && side(o) === 'CT' && o.post !== site && (bomb || !o.ordered))).sort((a, b) => (b.post === 'mid') - (a.post === 'mid')), all = bomb || seen > 2; let n = all ? 5 : seen > 1 ? 2 : 1; const anchor = !bomb && (!all || Math.random() < .55); if (away.length) sayRotate(site, all, bomb); let flank = away.length > 1 && seen > 1 && Math.random() < .5 ? 1 : 0;
    for (const o of away) { if (n <= 0) break; if (anchor && o.post !== 'mid' && !away.some(q => q !== o && q.post === o.post)) continue; n--; o.rotate = rnd(.25, 1.1) / Math.max(.6, G.diff.brain); o.post = site; o.spot = null; o.push = null;
        // one of the helpers comes round the side instead of running into the site through the back door
        if (flank && (n > 0 || o.post === 'mid')) { flank--; const w = pick(WAYS[site].slice(1)), h = pick(w.hold), S = siteById(site); o.push = { x: h.x, z: h.z, until: RULES.roundTime - G.t + rnd(11, 17), look: { x: w.x, z: w.z }, back: S }; } }
}
function defendMoves(b) {
    const played = RULES.roundTime - G.t, A = plan.alert; if (A && time - A.t > 13) { plan.alert = null; }
    // it was a fake, or it went quiet: some go back to where they were needed
    if (b.post !== b.home && !A && Math.random() < .05) { b.post = b.home; b.spot = null; }
    // nobody plays the same place the whole round
    if (played > b.shiftT && !A && !b.ordered) { b.shiftT = played + rnd(16, 40); if (Math.random() < .5) { const mates = bots.filter(o => o !== b && !o.dead && side(o) === 'CT'), left = mates.filter(o => o.post === b.post).length, to = b.post === 'mid' ? pick(['A', 'B']) : 'mid'; if (left) { b.post = b.home = to; b.spot = null; } } }
    if (b.push) { if (played > b.push.until || b.hp < 55 || G.t < 40) { b.push = null; b.spot = null; } else return hunt(b, b.push, 12) || { x: b.push.x, z: b.push.z, r: 1, look: b.push.look }; } return null;
}

// ================================================================ the bomb is down
function botsBombPlanted() {
    const B = G.bomb, W = WAYS[B.site]; plan.cutter = null; plan.checked = new Set(); plan.nadedCamp = false; const spots = shuffled(SPOTS[B.site].T).slice(0, 7), camp = memo.camp.filter(c => flat(c, B) < 26); plan.checks = [...camp.map(c => ({ x: c.x, z: c.z })), ...spots];
    // stay clear of the site while getting into position
    plan.avoid = LANES.slice(0, 3).map(L => { const F = new Float32Array(L), n = 34, ci = cellOf(B.x), cj = cellOf(B.z); for (let j = Math.max(0, cj - n); j <= Math.min(NN - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(NN - 1, ci + n); i++) { const d = Math.hypot(i - ci, j - cj) * NAV.c; if (d < 16) F[j * NN + i] += 3.2 * sstep(16, 11, d); } return F; });
    const kit = bots.some(o => !o.dead && side(o) === 'CT' && o.kit); plan.re = { style: weighted({ sync: 45, loose: 20, quick: 35 }), hit: false, latest: time + clamp(B.t - (kit ? RULES.defuseKitTime : RULES.defuseTime) - 15, 0, 15) };
    bots.forEach(b => { b.spot = null; b.goalT = 0; b.chase = false; b.pause = 0; b.re = null; b.legs = []; b.tapped = false; b.tapT = 0; b.push = null; b.outside = null; b.rotate = side(b) === 'CT' ? rnd(.1, .6) : 0;
        // some attackers don't sit on the bomb: they watch a way in from outside
        if (side(b) === 'T' && !b.dead && !b.bomb && Math.random() < .32) { const w = pick(W), p = pick(w.hold); b.outside = { x: p.x, z: p.z, look: angle(p, SPAWN.CT, [w.x, w.z]) }; } });
}
const pathLen = p => { let L = 0; for (let i = 1; i < p.length; i++) L += flat(p[i], p[i - 1]); return L; };
// a defender picks his way back onto the site: not always the short one, not the one a friend already takes, and not where people died before
function pickWay(b, B, cutT) {
    const W = WAYS[B.site], lane = pick(plan.avoid), L = W.map((w, i) => { const p = findPath(b.x, b.z, w.x, w.z, b.y, lane); if (!p.length) return null; const t = (pathLen(p) + plan.field[cellAt(w.x, w.z)] * .86) / 4.5; return { i, t, spare: B.t - t - cutT }; }).filter(q => q && q.spare > 2.5); if (!L.length) return null; const min = Math.min(...L.map(q => q.t)); L.splice(0, L.length, ...L.filter(q => q.t < min + 5)); const used = i => bots.filter(o => o !== b && !o.dead && o.re && o.re.i === i).length;
    const O = {}; for (const q of L) O[q.i] = (q.spare > 5 ? (q.t > min ? 1.15 : .8) : .35) * .28 ** used(q.i) * Math.max(.2, .66 ** (memo.way[B.site + q.i] || 0)) * rnd(.6, 1.4) * (b.know && time - b.know.t < 6 && distTo(b.know, W[q.i].x, W[q.i].z) < 9 ? .4 : 1); const i = +weighted(O); return { i, w: W[i], hold: pick(W[i].hold), lane };
}
// getting ready for the retake. Nothing = go for the bomb now
function retakeMove(b, B, cutT, spare) {
    if (!b.re) { const w = flat(b, B) < 14 || (flat(b, B) < 22 && spotSees(b, B, .6)) ? null : pickWay(b, B, cutT); b.re = w ? { ...w, ph: plan.re.style === 'quick' ? 1 : 0, wait: plan.re.style === 'loose' ? rnd(0, 6) : rnd(0, 1.2) } : { ph: 2, i: -1 }; }
    const R = b.re; if (R.ph === 2) return null; if (spare < 4) { R.ph = 2; b.lane = null; return null; } b.lane = R.lane;
    if (R.ph === 0) { const at_ = flat(b, R.hold) < 1.5; if (at_ && !R.at) R.at = time; const team = bots.filter(o => !o.dead && side(o) === 'CT' && o.re && o.re.ph === 0 && o.re.i >= 0);
        if (plan.re.style === 'sync' && !plan.re.hit && (time > plan.re.latest || (at_ && team.every(o => o.re.at || flat(o, o.re.hold) > 22 && time - R.at > 2) && bots.every(o => o.dead || side(o) !== 'CT' || o.re)))) plan.re.hit = true;
        if (plan.re.style === 'sync' ? plan.re.hit || (R.at && time - R.at > 4) : R.at && time - R.at > R.wait) { if (!R.off) R.off = time + rnd(0, .7); if (time > R.off) R.ph = 1; }
        if (R.ph === 0) return { x: R.hold.x, z: R.hold.z, r: 1.2, look: { x: R.w.x, z: R.w.z }, rush: flat(b, R.hold) > 14, sneak: true }; }
    if (flat(b, R.w) < 2.6) { R.ph = 2; b.lane = null; return null; } return { x: R.w.x, z: R.w.z, r: 2.4, rush: true };
}
// tick off the corners somebody has looked into
function lookedAt(b) { plan.checks.forEach((p, i) => { if (!plan.checked.has(i) && flat(b, p) < 20 && Math.abs(angDiff(Math.atan2(p.x - b.x, -(p.z - b.z)), b.yaw)) < .8 && spotSees(b, p, 1.1)) plan.checked.add(i); }); }
// the next corner worth checking for this person
function cornerToCheck(b, B) { let best = null, bd = 1e9; plan.checks.forEach((p, i) => { if (plan.checked.has(i)) return; const d = flat(b, p) + (bots.some(o => o !== b && !o.dead && o.checking === i) ? 12 : 0); if (d < bd) { bd = d; best = i; } }); b.checking = best; if (best === null) return null; const p = plan.checks[best]; return { x: p.x, z: p.z, r: 2, look: p }; }
// what the team learns from a death
function learn(t, by) {
    if (isDM() || !by || side(by) === side(t)) return; const s = SITES.find(q => flat(t, q) < 24);
    if (side(t) === 'CT') { if (G.bomb) { if (t.re && t.re.i >= 0) memo.way[G.bomb.site + t.re.i] = (memo.way[G.bomb.site + t.re.i] || 0) + 1; memo.camp = memo.camp.filter(c => flat(c, by) > 3).slice(-3); memo.camp.push({ x: by.x, z: by.z }); }
        else if (s) { if (G.phase === 'live') { const left = bots.some(o => o !== t && !o.dead && side(o) === 'CT' && flat(o, s) < 22), n = ents.filter(o => !o.dead && side(o) === 'T' && flat(o, s) < 32 && time - (o.spotted || -99) < 4).length; raiseAlert(s.id, left ? Math.max(2, n) : 3, false, by.x, by.z); } plan.heat[s.id] = Math.max(0, plan.heat[s.id] - 1.5); const played = RULES.roundTime - G.t; if (G.phase === 'live' && plan.play !== 'rush' && played < plan.go - 4 && !me.bomb && smart(.6)) callSite(s.id, rnd(2, 6)); } }
    else if (!G.bomb) { if (s) plan.heat[s.id] += 1.5; if (G.phase === 'live') streetHeld(t, by); }
}

// ================================================================ helping the people on the team
// What a real player sees goes onto the minimap of his team, and friends nearby come and fight there with him.
const pings = new Map(); let pingT = 0, saidT = -99;
const livePeople = () => [me, ...ents.filter(e => e.net)].filter(e => !e.dead && !bots.includes(e));
function teamSpots(dt) {
    pingT -= dt; if (pingT > 0) return; pingT = .15; if (G.phase !== 'live') { pings.clear(); return; } const H = livePeople(); if (!H.length) return;
    for (const h of H) { if (h.blind > .4 || (isFFA() && h !== me)) continue; for (const o of ents) { if (o.dead || o.squad === h.squad || flat(o, h) > 65 || Math.abs(angDiff(Math.atan2(o.x - h.x, -(o.z - h.z)), h.yaw)) > .95 || !canSee(h, o)) continue; const fresh = time - (o.spotted || -99) > 2.5; o.spotted = time; if (fresh) callOut(h, o); } }
    if (isDM()) return;
    // every enemy on the minimap of a team with a real player in it
    for (const h of H) for (const o of ents) if (!o.dead && o.squad !== h.squad && time - (o.spotted || -99) < .5) { const k = pings.get(o); if (!k || k.squad !== h.squad || time - k.t > 6) pings.set(o, { squad: h.squad, t: time, since: time, x: o.x, z: o.z, by: h }); else { k.t = time; k.x = o.x; k.z = o.z; } }
    if (!G.bomb) for (const s of SITES) { const L = [...pings].filter(([o, k]) => !o.dead && side(o) === 'T' && time - k.t < 2 && Math.hypot(k.x - s.x, k.z - s.z) < 26); if (L.length > 1 || L.some(q => q[0].bomb)) raiseAlert(s.id, L.length, L.some(q => q[0].bomb), L[0][1].x, L[0][1].z); }
    for (const [o, k] of pings) { if (o.dead || time - k.t > 6) { pings.delete(o); continue; } if (time - k.t < 2) sendHelp(o, k); }
}
// somebody is shooting at a real player: his friends know from where, even when he hasn't seen it himself
function shotAt(h, by) { if (isDM() || G.phase !== 'live' || h.dead || bots.includes(h) || by.dead || by.squad === h.squad) return; const k = pings.get(by); if (!k || time - k.t > 2) pings.set(by, { squad: h.squad, t: time, since: time, x: by.x + rnd(-2, 2), z: by.z + rnd(-2, 2), by: h }); }
// the two or three closest friends go. Somebody stays with the other site, the bomb keeps its carrier, and whoever defuses goes on defusing
function sendHelp(o, k) {
    const B = G.bomb && !G.bomb.done ? G.bomb : null, team = bots.filter(b => !b.dead && b.squad === k.squad), on = team.filter(b => b.help && b.help.o === o).length, near = [...pings].filter(([e, q]) => q.squad === k.squad && Math.hypot(q.x - k.x, q.z - k.z) < 16).length, want = Math.min(near > 1 || o.bomb ? 3 : 2, Math.max(1, team.length - (o.bomb || B ? 0 : 1))); if (on >= want) return;
    const free = b => !b.help && !b.tgt && !b.bomb && !(b.work) && !(b.blind > .4) && !(B && side(b) === 'CT' && (plan.cutter === b && flat(b, B) < 14 || B.t < 17)) && !(B && side(b) === 'T' && Math.hypot(k.x - B.x, k.z - B.z) > 26);
    // on a fresh sighting everybody needs a moment to react
    const L = team.filter(free).map(b => [Math.min(Math.hypot(b.x - k.x, b.z - k.z), flat(b, k.by) + 6), b]).filter(q => q[0] < 62).sort((a, b) => a[0] - b[0]).slice(0, want - on);
    for (const [d, b] of L) { b.help = { o, at: time + rnd(.15, .55) / G.diff.sense, end: time + 9 + d / 4.4, lane: pick(LANES) }; b.goalT = 0; b.rotate = 0; b.halt = 0;
        if (time - saidT > 7 && k.by === me) { saidT = time; log(`<i>${b.name}: ${pick(['on my way', 'coming to help', 'I am with you', 'moving to you'])}</i>`); } }
}
// where a helper goes. Nothing = done helping, back to his own job
function helpMove(b) {
    const H = b.help; if (!H) return null; const k = pings.get(H.o); if (!k || H.o.dead || time > H.end || b.hp < 22 || (G.bomb && !G.bomb.done && side(b) === 'CT' && G.bomb.t < 15)) { b.help = null; b.spot = null; b.lane = pick(LANES); b.legs = b.legs || []; return null; }
    if (time < H.at) return b.goal && !b.goal.act ? b.goal : null; b.lane = H.lane; const d = Math.hypot(b.x - k.x, b.z - k.z);
    // he was here a moment ago and is gone: look around the corner for him, then give up
    if (d < 3 && time - k.t > 1) { b.help = null; b.spot = null; return null; } return { x: k.x, z: k.z, r: 2, rush: true, look: { x: k.x, z: k.z } };
}
