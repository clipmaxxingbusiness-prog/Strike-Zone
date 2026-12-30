// STRIKE ZONE — bot brains: finding a way around the map, shopping, playing the bomb, grenades, and shooting.
'use strict';

// ================================================================ walking grid: half-metre squares with a height, A* search
const NAV = { n: 200, c: .5, o: -50 }, NN = NAV.n;
NAV.block = new Uint8Array(NN * NN); NAV.cost = new Float32Array(NN * NN); NAV.h = new Float32Array(NN * NN);
const cellOf = v => clamp(Math.floor((v - NAV.o) / NAV.c), 0, NN - 1), posOf = i => NAV.o + (i + .5) * NAV.c, cellAt = (x, z) => cellOf(z) * NN + cellOf(x);
const canStep = (a, b) => !NAV.block[b] && NAV.h[b] - NAV.h[a] < .455 && NAV.h[a] - NAV.h[b] < 1.35;   // up a step, or down a ledge
function buildNav() {
    NAV.block.fill(0);
    const r = RAD + .05; for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) { const x = posOf(i), z = posOf(j), L = cellBoxes(x, z).filter(b => !b.veil && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1); let y = 0, again = true; while (again && y < 3) { again = false; for (const b of L) if (b.y0 < y + TALL && b.y1 > y + .02) { y = b.y1; again = true; } } NAV.h[j * NN + i] = y; if (y >= 3) NAV.block[j * NN + i] = 1; }
    // keep only what you can actually walk to
    const seen = new Uint8Array(NN * NN), q = [cellAt(SPAWN.T.x, SPAWN.T.z)]; seen[q[0]] = 1; for (let k = 0; k < q.length; k++) { const c = q[k]; for (const d of [1, -1, NN, -NN]) { const t = c + d; if (t < 0 || t >= seen.length || seen[t] || !canStep(c, t)) continue; seen[t] = 1; q.push(t); } } for (let i = 0; i < seen.length; i++) if (!seen[i]) NAV.block[i] = 1;
    for (let j = 1; j < NN - 1; j++) for (let i = 1; i < NN - 1; i++) { const c = j * NN + i; let near = 0; for (const d of [1, -1, NN, -NN, NN + 1, NN - 1, -NN + 1, -NN - 1]) if (NAV.block[c + d] || Math.abs(NAV.h[c + d] - NAV.h[c]) > .5) near = 1; NAV.cost[c] = near ? 1.8 : 1; if (MAP.flow || MAP.train) { const p = { x: posOf(i), z: posOf(j), y: NAV.h[c] }, q = flowAt(p); if (q) NAV.cost[c] *= q.kind === 'water' ? 1.45 : 1.15; if (onTrack(p.x, p.z)) NAV.cost[c] *= 1.6; } }   // prefer not to scrape along walls
}
const walkable = (x, z) => !NAV.block[cellAt(x, z)], heightAt = (x, z) => NAV.h[cellAt(x, z)];
function nearestOpen(x, z, y) { const ci = cellOf(x), cj = cellOf(z); for (let r = 0; r < 16; r++) { let best = -1, bd = 1e9; for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= NN || j >= NN || Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || NAV.block[j * NN + i] || (y !== undefined && Math.abs(NAV.h[j * NN + i] - y) > .5)) continue; const d = Math.hypot(posOf(i) - x, posOf(j) - z); if (d < bd) { bd = d; best = j * NN + i; } } if (best >= 0) return best; } return cj * NN + ci; }
const danger = k => { for (const f of fires) if (f.set.has(k)) return 30; return 0; };
const findPath = (() => {
    const N = NN * NN, g = new Float32Array(N), from = new Int32Array(N), seen = new Int32Array(N), done = new Int32Array(N); let run = 0; const hk = [], hf = [];
    const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hk[i] = hk[p]; hf[i] = hf[p]; i = p; } hk[i] = k; hf[i] = f; };
    const pop = () => { const top = hk[0], k = hk.pop(), f = hf.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hk[i] = hk[c]; hf[i] = hf[c]; i = c; } hk[i] = k; hf[i] = f; } return top; };
    return (x0, z0, x1, z1, y0, lane) => {
        const s = nearestOpen(x0, z0, y0), t = nearestOpen(x1, z1), ti = t % NN, tj = (t / NN) | 0, hot = fires.length > 0; run++; hk.length = hf.length = 0; g[s] = 0; seen[s] = run; from[s] = -1; push(s, 0);
        while (hk.length) {
            const k = pop(); if (done[k] === run) continue; done[k] = run; if (k === t) break; const i = k % NN, j = (k / NN) | 0;
            for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
                if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NN || b >= NN) continue; const q = b * NN + a; if (done[q] === run || !canStep(k, q)) continue; if (di && dj && (!canStep(k, j * NN + a) || !canStep(k, b * NN + i))) continue;
                const c = g[k] + (di && dj ? 1.414 : 1) * NAV.cost[q] * (lane ? 1 + lane[q] : 1) + (hot ? danger(q) : 0); if (seen[q] === run && g[q] <= c) continue; g[q] = c; seen[q] = run; from[q] = k; push(q, c + Math.hypot(a - ti, b - tj));
            }
        }
        if (done[t] !== run) return []; const p = []; for (let k = t; k !== -1; k = from[k]) p.push({ x: posOf(k % NN), z: posOf((k / NN) | 0) }); return p.reverse();
    };
})();
// walking distance from one place to everywhere
function distField(S) { const D = new Float32Array(NN * NN).fill(1e9), s = nearestOpen(S.x, S.z); D[s] = 0; let q = [s]; while (q.length) { const n = []; for (const c of q) for (const d of [1, -1, NN, -NN]) { const t = c + d; if (t < 0 || t >= D.length || D[t] < 1e8 || !canStep(c, t)) continue; D[t] = D[c] + NAV.c; n.push(t); } q = n; } return D; }
function straight(ax_, az, bx, bz, y) { if (Math.abs(heightAt(ax_, az) - y) > .5) return false; const d = Math.hypot(bx - ax_, bz - az), n = Math.ceil(d / .22); let k = cellAt(ax_, az); for (let i = 1; i <= n; i++) { const q = cellAt(ax_ + (bx - ax_) * i / n, az + (bz - az) * i / n); if (q !== k && (!canStep(k, q) || (fires.length && danger(q)))) return false; k = q; } return true; }
// the floor squares a fire spreads over: nearest first, never through walls
function fireCells(x, z, y, r) { const s = nearestOpen(x, z), out = [], seen = new Set([s]); let q = [s]; if (Math.hypot(posOf(s % NN) - x, posOf((s / NN) | 0) - z) > 1.5) return out; while (q.length) { const n = []; for (const c of q) { const cx = posOf(c % NN), cz = posOf((c / NN) | 0); if (Math.hypot(cx - x, cz - z) > r) continue; out.push({ x: cx, z: cz, y: NAV.h[c] }); for (const d of [1, -1, NN, -NN]) if (!seen.has(c + d) && canStep(c, c + d)) { seen.add(c + d); n.push(c + d); } } q = n; } out.set = seen; return out; }

// ================================================================ spots: places to stand on each site, and where to look from there
const spotSees = (p, q, h = 1.4) => clearLine(p.x, heightAt(p.x, p.z) + EYE, p.z, q.x, heightAt(q.x, q.z) + h, q.z);
// the furthest place along the enemy's way in that you can already see: that is the angle to watch
const angle = (p, S, via) => { const path = [...findPath(S.x, S.z, ...via), ...findPath(...via, p.x, p.z)]; return path.find((q, i) => i % 2 === 0 && flat(q, p) < 27 && spotSees(p, q)) || S; };
const SPOTS = {}, STAGE = {}, siteById = id => SITES.find(s => s.id === id); let FROM_T = null, FROM_CT = null;
function findSpots() {
    FROM_T = distField(SPAWN.T); FROM_CT = distField(SPAWN.CT);
    const sees = spotSees;
    SITES.forEach(s => {
        const list = []; for (let x = s.x - 11; x <= s.x + 11; x += 1) for (let z = s.z - 9; z <= s.z + 12; z += 1) if (Math.hypot(x - s.x, z - s.z) > 2 && walkable(x, z) && !flowAt({ x, z, y: heightAt(x, z) }) && !onTrack(x, z) && clearLine(x, heightAt(x, z) + EYE, z, ...MAP.look[s.id])) list.push({ x, z });
        // good spots are tight: they watch the entrance but can only be seen from a few places, so attackers walk in one at a time
        const best = (S, D, ways) => {
            const lim = D[nearestOpen(s.x, s.z + (s.mark || 0), s.y)] + 2, from = []; for (let j = 0; j < NN; j += 4) for (let i = 0; i < NN; i += 4) { const c = j * NN + i, x = posOf(i), z = posOf(j); if (!NAV.block[c] && D[c] < lim && Math.hypot(x - s.x, z - s.z) < 34 && Math.hypot(x - s.x, z - s.z) > 9) from.push({ x, z }); } const out = [];
            list.map(p => ({ ...p, seen: from.filter(q => sees(p, q)).length })).filter(p => p.seen > 4).sort((a, b) => a.seen - b.seen).forEach(p => { if (out.length < 12 && out.every(q => flat(p, q) > 2.4)) out.push({ x: p.x, z: p.z, look: angle(p, S, ways[out.length % ways.length]) }); }); return out;
        };
        SPOTS[s.id] = { CT: best(SPAWN.T, FROM_T, ENTRY[s.id]), T: best(SPAWN.CT, FROM_CT, MAP.back[s.id]) };
        // where attackers gather before going in: near the way in, but hidden from the site
        const inside = list.filter((_, i) => i % 5 === 0); STAGE[s.id] = ENTRY[s.id].map(([ex, ez]) => { const L = []; for (let x = ex - 7; x <= ex + 7; x += 1) for (let z = ez - 6; z <= ez + 9; z += 1) if (walkable(x, z) && FROM_T[cellAt(x, z)] < FROM_T[cellAt(ex, ez)] + 6) L.push({ x, z, seen: inside.filter(q => sees({ x, z }, q)).length + Math.hypot(x - ex, z - ez) * .5 }); L.sort((a, b) => a.seen - b.seen); const out = []; for (const p of L) if (out.length < 5 && out.every(q => Math.hypot(p.x - q[0], p.z - q[1]) > 1.8)) out.push([p.x, p.z]); return out; });
    });
    findWays(); const mid = MAP.mid.map(([x, z, l]) => ({ x, z, look: { x: l[0], z: l[1] } })); SPOTS.mid = { CT: mid, T: mid };
}

// ================================================================ team plans
// every walkable place with some room around it: where people can appear in deathmatch
const OPEN = []; function findOpen() { OPEN.length = 0; for (let j = 2; j < NN - 2; j += 3) for (let i = 2; i < NN - 2; i += 3) { const c = j * NN + i; let ok = !NAV.block[c] && NAV.cost[c] === 1; for (const d of [2, -2, 2 * NN, -2 * NN]) if (NAV.block[c + d]) ok = false; if (ok && onTrack(posOf(i), posOf(j))) ok = false; if (ok) OPEN.push({ x: posOf(i), z: posOf(j), y: NAV.h[c] }); } }
const freshBot = b => Object.assign(b, { tgt: null, react: 0, err: 0, lookAt: null, path: null, goal: null, goalT: 0, think: rnd(.3), spot: null, spotT: 0, stuck: 0, burst: 0, strafe: 1, strafeT: 0, aware: false, rotate: 0, lost: null, shopAt: rnd(.4, 5), inside: false, plantAt: null, jx: rnd(-1.5, 1.5), jz: rnd(-1.5, 1.5), aimPt: null, pathFor: null, repath: 0, lookT: 0, pi: 0, lostT: 0, via: null, waited: 0, hide: null, hideT: 0, nadeT: rnd(1, 5), throwing: null, way: Math.random() < .7 ? 0 : 1, lane: null, legs: [], duty: null, push: null, re: null, outside: null, tapT: 0, tapped: false, help: null, haltT: rnd(3, 9), haltL: 1, sit: false, held: false, jig: 1, tempo: rnd(.93, 1.03), checking: null, goAt: 0, slowStart: 0 }, { roam: null, see: new Map(), scanT: 0, know: null, heardT: 0, tip: null, chase: false, peek: null, peekT: rnd(1, 3), alts: null, altT: rnd(2, 5), alt: null, pause: 0, dry: 0, stepT: 0, blindTo: null });
// a place a few steps away where `t` can't see you, for reloading or when you are hurt
function coverFrom(b, t) { let best = null, bs = 1e9; const y = heightAt(b.x, b.z); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 1.6 + (i % 5) * 1.1, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (!walkable(x, z) || Math.abs(heightAt(x, z) - y) > .5 || !straight(b.x, b.z, x, z, b.y)) continue; if (sight(t, x, y + 1.35, z)) continue; const s = r + (flat({ x, z }, t) < 5 ? 6 : 0); if (s < bs) { bs = s; best = { x, z }; } } return best; }
const smart = k => Math.random() < G.diff.brain * k;

// shopping: full buy when rich, small buy on pistol rounds, save when poor
// every bot has favourites for the whole match, and now and then feels like something else
const PICKS = {
    T: { rifle: { ak47: 46, sg553: 16, galil: 12, awp: 9, ssg08: 6, m249: 2, negev: 3, g3sg1: 3, xm1014: 3 }, cheap: { galil: 30, ak47: 20, ssg08: 14, mac10: 12, ump45: 9, p90: 8, xm1014: 6, sawedoff: 4, nova: 3 }, smg: { mac10: 34, ump45: 18, mp7: 13, bizon: 13, mp5: 12, sawedoff: 5, nova: 5 }, pistol: { p250: 26, tec9: 26, deagle: 26, cz75: 10, dualies: 8, r8: 4 } },
    CT: { rifle: { m4a4: 29, m4a1s: 29, aug: 13, famas: 8, awp: 10, ssg08: 5, negev: 3, scar20: 2, xm1014: 1 }, cheap: { famas: 32, m4a1s: 14, ssg08: 12, mp9: 14, ump45: 9, p90: 9, mag7: 7, xm1014: 6 }, smg: { mp9: 34, mp7: 15, mp5: 15, ump45: 14, bizon: 8, mag7: 8, nova: 6 }, pistol: { p250: 25, fiveseven: 27, deagle: 27, cz75: 10, dualies: 7, r8: 4 } } };
const weighted = o => { let q = Math.random() * Object.values(o).reduce((a, v) => a + v, 0); for (const k in o) if ((q -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
function taste(b, s, k) { const L = b.likes || (b.likes = {}), key = s + k; if (!L[key]) L[key] = weighted(PICKS[s][k]); return Math.random() < .55 ? L[key] : weighted(PICKS[s][k]); }
function botShop(b) {
    const s = side(b), price = id => WEAPONS[id].price, call = premMode() && G.round > 1 && G.round !== RULES.halfAfter + 1 ? premCall(s) : '', last = call === 'force' || G.round === RULES.halfAfter || Math.max(...G.score) === RULES.winRounds - 1, pistolRound = G.round === 1 || G.round === RULES.halfAfter + 1, fire = s === 'T' ? 'molotov' : 'incend', kits = living('CT').filter(o => o.kit).length;
    const snipers = living(s).filter(o => o !== b && o.guns.primary && WEAPONS[o.guns.primary.id].kind === 'sniper').length, want = k => { let id = taste(b, s, k); for (let i = 0; i < 4 && (b.money < price(id) + (last ? 0 : 350) || (WEAPONS[id].kind === 'sniper' && snipers > 0)); i++) id = weighted(PICKS[s][k]); return id; };
    if (pistolRound) { const r = Math.random(); if (s === 'CT' && kits < 2 && r < .35) { buy(b, 'kit'); buy(b, 'flash'); } else if (r < .55) buy(b, 'vest'); else if (r < .85) { buy(b, pick(['p250', 'p250', 'dualies', s === 'T' ? 'tec9' : 'fiveseven', 'cz75', 'deagle'])); buy(b, 'flash'); } else { buy(b, 'smoke'); buy(b, 'flash'); buy(b, 'he'); } return; }
    const got = b.guns.primary && WEAPONS[b.guns.primary.id].kind; if (call === 'eco' && !got) { if (b.money >= 2300 && Math.random() < .5) buy(b, taste(b, s, 'pistol')); return; }
    if (got) { buy(b, 'helm'); if (['smg', 'shotgun'].includes(got) && b.money >= 3900 && Math.random() < .7) buy(b, want('rifle')); }
    else if (b.money >= 3700) { buy(b, want('rifle')); buy(b, 'helm'); buy(b, 'vest'); }
    else if (b.money >= 2700) { buy(b, want('cheap')); buy(b, 'helm'); buy(b, 'vest'); }
    else if (b.money >= 2000 || last) { buy(b, want('smg')); if (!b.guns.primary) buy(b, s === 'T' ? 'mac10' : 'mp9'); buy(b, 'helm'); buy(b, 'vest'); if (!b.guns.primary) buy(b, taste(b, s, 'pistol')); }
    else if (b.money >= 1500 && Math.random() < .5) buy(b, taste(b, s, 'pistol'));
    if (!b.guns.primary && b.guns.primary !== undefined && b.money >= 2700) buy(b, s === 'T' ? 'galil' : 'famas');
    if (s === 'CT' && b.money >= 400 && (b.guns.primary || last) && (kits < 3 || Math.random() < .5)) buy(b, 'kit'); if (b.guns.primary && b.guns.pistol && WEAPONS[b.guns.pistol.id].price <= 200 && b.money > 2300) buy(b, taste(b, s, 'pistol'));
    if (b.guns.primary || last) for (const n of ['smoke', 'flash', fire, 'he', 'flash'].sort(() => Math.random() - .5)) if (Math.random() < .75) buy(b, n); if (Math.random() < .1) buy(b, 'decoy');
}

// ================================================================ bot grenades
// tries a few throwing angles in a quick simulation and keeps the one that lands closest
function aimNade(b, id, x, z, y, max = 3) {
    const d = Math.hypot(x - b.x, z - b.z), yaw = Math.atan2(x - b.x, -(z - b.z)); let best = null, bd = max; if (d > 36 || d < 4) return null;
    for (const v of [22.5, 15, 9.5]) for (const p of [.15, .35, .6, .85, 1.1]) { const dir = basis(yaw, p).f, n = { p: add([b.x, b.y + eyeOf(b), b.z], dir, .35), v: dir.map(q => q * v) }; let t = 0, ok = true; const N = NADES[id]; for (; t < (id === 'smoke' ? 3.6 : N.fuse); t += 1 / 30) { const h = flyStep(n, 1 / 30); if (h && N.fire && h.n[1] > .6) break; if (t < .25 && h) { ok = false; break; } if (id === 'smoke' && t > 1.9 && len(n.v) < .9) break; } if (!ok) continue; const e = Math.hypot(n.p[0] - x, (n.p[1] - y) * .8, n.p[2] - z); if (e < bd) { bd = e; best = { yaw, pitch: p, v, id }; } } return best;
}
function planNade(b) {
    if (!b.nades.length || G.phase !== 'live' || b.throwing || b.work || b.blind > .3) return; const s = side(b), has = id => b.nades.includes(id), S = siteById(s === 'T' && b.duty && !b.inside ? b.duty.site : plan.site), fire = s === 'T' ? 'molotov' : 'incend', go = (id, x, z, y = heightAt(x, z), m) => { const a = aimNade(b, id, x, z, y, m); if (a) { b.throwing = { ...a, t: 0 }; return true; } return false; };
    const matesNear = (x, z, r) => ents.some(o => o !== b && !o.dead && o.squad === b.squad && Math.hypot(o.x - x, o.z - z) < r), B = G.bomb;
    // somebody just ducked out of sight: flush them out
    if (b.lost && !b.tgt && b.lostT > 0 && b.lostT < 1.6 && flat(b, b.lost) > 7) { const { x, z } = b.lost; if (!matesNear(x, z, 5)) { if (has('he') && Math.random() < .5 && go('he', x, z)) return; if (has(fire) && Math.random() < .4 && go(fire, x, z)) return; if (has('flash') && Math.random() < .4 && go('flash', x, z, heightAt(x, z) + 1, 5)) return; } }
    if (s === 'T' && !B && plan.hot.length) { const h = plan.hot[plan.hot.length - 1], d = Math.hypot(h.kx - b.x, h.kz - b.z); if (time - h.t < 11 && d > 8 && d < 34 && !matesNear(h.kx, h.kz, 6) && smart(.8)) { if (has(fire) && go(fire, h.kx, h.kz)) return; if (has('smoke') && go('smoke', lerp(h.kx, b.x, .15), lerp(h.kz, b.z, .15), heightAt(h.kx, h.kz), 5)) return; if (has('he') && go('he', h.kx, h.kz)) return; if (has('flash') && go('flash', h.kx, h.kz, heightAt(h.kx, h.kz) + 1.3, 5)) return; } }
    // about to go in: smoke, flash, fire on the site
    if (s === 'T' && !B) { const left = (b.duty && b.duty.kind === 'decoy' && !b.inside ? plan.show + 2 : plan.go) - (RULES.roundTime - G.t), d = flat(b, S); if (left < 3.2 && left > -7 && d < 36) { if (has('smoke') && go('smoke', S.x + rnd(-6, 6), S.z - rnd(2, 8), S.y, 7)) return; if (has(fire) && left < 2 && go(fire, S.x + rnd(-5, 5), S.z + rnd(-6, 3), S.y, 5)) return; if (has('flash') && left < 1.2 && go('flash', S.x + rnd(-3, 3), S.z + rnd(0, 6), S.y + 1.5, 7)) return; if (has('he') && left < 1.5 && go('he', S.x + rnd(-5, 5), S.z + rnd(-5, 5), S.y, 5)) return; } }
    if (s === 'CT' && plan.alert && !B && time - plan.alert.t < 6) { const A = siteById(plan.alert.site), P = plan.alert; if (flat(b, P) > 7 && !matesNear(P.x, P.z, 5)) { if (has(fire) && go(fire, P.x, P.z)) return; if (has('he') && go('he', P.x, P.z)) return; if (has('smoke') && Math.random() < .5 && go('smoke', P.x, P.z)) return; if (has('flash') && flat(b, A) < 14 && go('flash', P.x, P.z, heightAt(P.x, P.z) + 1.5, 6)) return; } }
    if (B && !B.done) { const d = flat(b, B), cut = ents.find(e => !e.dead && e.work && e.work.kind === 'defuse'); if (s === 'T' && cut && d > 5) { if (has(fire) && go(fire, B.x, B.z, B.y)) return; if (has('he') && go('he', B.x, B.z, B.y)) return; } if (s === 'CT' && !plan.nadedCamp && memo.camp.length && b.re && b.re.ph > 0) { const c = pick(memo.camp), q = flat(b, c); if (flat(c, B) < 26 && q > 7 && q < 30 && !matesNear(c.x, c.z, 7)) for (const id of ['he', fire, 'flash']) if (has(id) && go(id, c.x, c.z, heightAt(c.x, c.z) + (id === 'flash' ? 1.2 : 0), 4)) { plan.nadedCamp = true; return; } } if (s === 'CT' && d < 32 && d > 6 && plan.retake) { if (has('flash') && Math.random() < .5 && !matesNear(B.x, B.z, 13) && go('flash', B.x + rnd(-4, 4), B.z + rnd(-4, 4), B.y + 1.5, 7)) return; if (has('smoke') && Math.random() < .4 && go('smoke', B.x, B.z, B.y, 4)) return; } }
}

// How steady the attackers aim next to the defenders (tuned by simulating matches).
const EDGE_T = .91;

// ================================================================ senses
// what a bot turns to when something happens at p: p itself if it can be seen, otherwise the last corner on the way there that is in view
function corner(b, x, z) {
    if (sight(b, x, heightAt(x, z) + 1.3, z)) return { x, z }; const p = findPath(b.x, b.z, x, z, b.y); let last = null;
    for (let i = 2; i < p.length; i += 3) { if (!sight(b, p[i].x, heightAt(p[i].x, p[i].z) + 1.3, p[i].z)) { if (last) break; continue; } last = p[i]; } return last && flat(last, b) > 1.5 ? last : { x, z };
}
// a noise, a shout from a friend: turn to where it will come from, and remember it
function alertBot(b, x, z, t = 1.4, fast = true) { b.know = { x, z, t: time }; if (b.tgt || (b.work && b.work.kind === 'defuse')) return; const c = corner(b, x, z); b.lookAt = { x: c.x, z: c.z, t, fast }; b.peek = null; b.alt = null; }
function hear(b, x, z, blur, t) { if (b.dead || b.tgt || time - b.heardT < .7) return; b.heardT = time; alertBot(b, x + rnd(-blur, blur), z + rnd(-blur, blur), t); }
function noticeHit(b, by) { shotAt(b, by); if (b === me || b.net || b.tgt) return; b.lookAt = { x: by.x, z: by.z, t: 1.6, fast: true }; b.know = { x: by.x, z: by.z, t: time }; }
function heardShot(e) {
    // a real player on the same team is shooting at something: friends close by look where he aims
    if ((e === me || e.net) && !e.dead) { const L = Math.min(34, rayWorld(e.x, e.y + eyeOf(e), e.z, Math.sin(e.yaw), 0, -Math.cos(e.yaw), 34)) - .6, x = e.x + Math.sin(e.yaw) * L, z = e.z - Math.cos(e.yaw) * L; for (const m of bots) if (m !== e && !m.dead && m.squad === e.squad && !m.tgt && flat(m, e) < 20 && !m.tip && !(m.know && time - m.know.t < 1.5) && smart(.8)) m.tip = { x, z, at: time + rnd(.2, .5), chase: false }; }
    bots.forEach(b => { if (!b.dead && b.squad !== e.squad && b.blind <= 0) { const d = flat(b, e); if (d < 26 + 12 * G.diff.sense) hear(b, e.x, e.z, .5 + d * .07, 1.5); } }); }
function heardDefuse(e) { bots.forEach(b => { if (!b.dead && side(b) === 'T') { b.goalT = 0; b.lookAt = { x: e.x, z: e.z, t: 1.5, fast: true }; } }); }
// somebody went down: friends close by turn to where it came from, and some go and settle it
function noticeDeath(t, by) { if (!by || by === t || NET.client) return; learn(t, by); for (const b of bots) if (!b.dead && b !== by && b.squad === t.squad && flat(b, t) < 24 && !b.tgt && smart(1.1)) b.tip = { x: by.x, z: by.z, at: time + rnd(.1, .4) / G.diff.sense, chase: smart(side(b) === 'T' && !G.bomb ? .35 : .6) }; }
// "one at the crates!": friends without a fight of their own look that way after a moment
function callOut(b, o) { for (const m of bots) if (m !== b && !m.dead && m.squad === b.squad && !m.tgt && flat(m, o) < 32 && !(m.tip && m.tip.at > time) && !(m.know && time - m.know.t < 1.2) && smart(1)) m.tip = { x: o.x, z: o.z, at: time + rnd(.35, .9) / G.diff.sense, chase: flat(m, b) < 13 && smart(.35) }; }
function lookAround(b) {
    const gap = clamp(time - (b.scanT || time), 0, .3), k = G.diff.sense; b.scanT = time; if (b.blind > .25) { b.tgt = null; b.see.clear(); return; }
    if (b.tip && time >= b.tip.at) { const p = b.tip; b.tip = null; if (!b.tgt) { alertBot(b, p.x, p.z, 1.8); if (p.chase && (!b.lost || b.lostT < -1) && mayChase(b)) { b.lost = { x: p.x, z: p.z }; b.lostT = 0; b.chase = true; } } }
    let best = null, bs = 1e9, hint = null, hn = .45;
    for (const o of ents) {
        if (o.dead || o.squad === b.squad) continue; const d = flat(o, b), v = Math.hypot(o.vx, o.vz), cur = o === b.tgt; if (d > 60) continue;
        // running can be heard, walking and crouching can't
        if (!b.tgt && o.onGround && v > 3.6 && d < 10 + 5 * k && Math.random() < .3 * k) hear(b, o.x, o.z, d * .1, 1.3);
        // straight ahead you notice people at once, out of the corner of your eye it takes a moment: longer when they are far away or stand still
        const off = Math.abs(angDiff(Math.atan2(o.x - b.x, -(o.z - b.z)), b.yaw)), reach = cur ? 1.9 : d < 5 ? (v > 3 ? 3.2 : 2.2) : d < 45 ? 1.8 : 1.05; let n = b.see.get(o) || 0;
        if (off < reach && canSee(b, o)) { n = cur || off < .9 ? 2 : Math.min(2, n + gap * k * (off < 1.15 ? 7 : off < 1.45 ? 3.6 : 2) * (d < 9 ? 1.6 : d < 20 ? 1.1 : .7) * (v > 3 ? 1.2 : v > .5 ? .9 : .55) * (o.muzzle > 0 ? 3 : 1)); }
        else { n -= gap * 1.5; if (n <= 0) { b.see.delete(o); continue; } b.see.set(o, Math.min(n, .9)); continue; }
        b.see.set(o, n); if (n < 1) { if (n > hn) { hn = n; hint = o; } continue; }
        const s = d - (cur ? 5 : 0) - (o.work && o.work.kind === 'defuse' ? 14 : 0) - (o.hp < 40 ? 2 : 0); if (s < bs) { bs = s; best = o; }
    }
    if (best) {
        // a bot already holding an angle is quicker than one running in, and one who was warned is quicker too
        const d = flat(best, b); if (best !== b.tgt) { const set = side(b) === (G.bomb ? 'T' : 'CT') && b.goal && !b.goal.act && flat(b, b.goal) <= b.goal.r + .3, warned = b.know && time - b.know.t < 2.5; b.react = G.diff.react * skl(b).r * (b.aware ? .55 : set ? rnd(.4, .75) : warned ? rnd(.75, 1.05) : rnd(.95, 1.4)); const HW = heldW(b); if (HW && HW.kind === 'sniper') b.react += .15; b.err = G.diff.err * skl(b).e * (set ? 1.7 : 3.2) * (Math.hypot(b.vx, b.vz) > 3 ? 1.25 : 1); b.sway = [gauss() * b.err, gauss() * b.err * .5]; b.aimHead = false; b.dry = 0; b.duck = d > 9 && Math.random() < .38 && !!HWD(b); if (!b.tgt) { callOut(b, best); premSpot(b, best); } }
        b.tgt = best; b.lost = { x: best.x, z: best.z }; b.lostT = 0; b.chase = false; b.know = { x: best.x, z: best.z, t: time }; best.spotted = time;
        // call out the attack so other defenders can come and help
        if (!G.bomb && !isDM()) { const s = SITES.find(s => flat(best, s) < 24); if (s && side(b) === 'T') plan.heat[s.id] += .4; if (s && side(b) === 'CT') { const seen = ents.filter(o => !o.dead && side(o) === 'T' && flat(o, s) < 30 && time - (o.spotted || -99) < 3).length; if (seen > 1 || best.bomb) raiseAlert(s.id, seen, !!best.bomb, best.x, best.z); } }
    } else {
        if (b.tgt) { const t = b.tgt; b.tgt = null; b.lostT = rnd(1.2, 2); b.goalT = 0; b.chase = !t.dead && mayChase(b) && b.hp > 40 && b.reload <= 0 && smart(t.hp < 50 ? .8 : bots.some(o => o !== b && !o.dead && o.squad === b.squad && flat(o, b) < 14) ? .55 : .25); }
        if (hint && !(b.work && b.work.kind === 'defuse')) b.lookAt = { x: hint.x, z: hint.z, t: .7, fast: true };
    }
}
// while walking: glance into the openings you pass, so nobody can stand beside the route unseen
function peekAround(b, dt) {
    b.peekT -= dt; if (b.peek && b.peekT <= 0) { b.peek = null; b.peekT = rnd(.7, 1.7) / (.4 + .6 * G.diff.sense); } if (b.peek || b.peekT > 0 || !b.aimPt) return; b.peekT = .4; if (!smart(1)) return;
    const y = b.y + eyeOf(b), way = Math.atan2(b.aimPt.x - b.x, -(b.aimPt.z - b.z)); let bl = 7, by = null; for (let i = 0; i < 5; i++) { const a = way + (Math.random() < .5 ? -1 : 1) * rnd(.7, 1.9); if (b.peekA !== undefined && Math.abs(angDiff(a, b.peekA)) < .5) continue; const L = Math.min(26, rayWorld(b.x, y, b.z, Math.sin(a), 0, -Math.cos(a), 26)); if (L > bl) { bl = L; by = a; } }
    if (by !== null) { b.peek = { x: b.x + Math.sin(by) * bl, z: b.z - Math.cos(by) * bl }; b.peekA = by; b.peekT = rnd(.35, .6); }
}
// while holding a place: mostly the main angle, now and then the other ways in
function holdLook(b, g, dt) {
    if (!b.spot || g.look !== b.spot.look) return g.look; if (b.alts === null || b.altsFor !== b.spot) { b.altsFor = b.spot; b.alts = []; if (b.spotId.length === 1) { const post = !!G.bomb, me_ = side(b), from = me_ === 'CT' ? SPAWN.T : SPAWN.CT, ways = me_ === 'CT' ? ENTRY[b.spotId] : MAP.back[b.spotId], main = Math.atan2(g.look.x - b.x, -(g.look.z - b.z)); for (const w of ways) { const a = angle(b.spot, from, w); if (Math.abs(angDiff(Math.atan2(a.x - b.x, -(a.z - b.z)), main)) > .4) b.alts.push(a); } if (post && G.bomb && me_ === 'T' && sight(b, G.bomb.x, G.bomb.y + .8, G.bomb.z)) b.alts.push({ x: G.bomb.x, z: G.bomb.z }); } }
    b.altT -= dt; if (b.altT <= 0) { if (b.alt) { b.alt = null; b.altT = rnd(2, 4.5); } else { b.alt = b.alts.length ? pick(b.alts) : null; b.altT = b.alt ? rnd(.7, 1.5) : 3; } } return b.alt || g.look;
}

const HWD = b => { const W = heldW(b); return W && (W.kind === 'rifle' || W.kind === 'sniper' || W.kind === 'mg'); };
// ================================================================ what should I be doing? sets b.goal {x, z, r: how close is close enough, look, act}
function takeSpot(b, id) { const used = bots.filter(o => o !== b && !o.dead && o.squad === b.squad && o.spot).map(o => o.spot), all = SPOTS[id][side(b)], free = all.filter(s => !used.includes(s)); b.spot = pick(free.length ? free : all); b.spotId = id; b.spotT = rnd(9, 18); }
// deathmatch: chase what you saw or heard, otherwise keep moving to somewhere new
function dmDecide(b) {
    if (G.mode === 'zone' && G.zone && (inZone(b) || Math.random() < .85)) { const a = rnd(6.28), r = rnd(.4, ZONE_R - 1.4); b.goalT = inZone(b) ? rnd(2.5, 5) : rnd(1, 2); const x = G.zone.x + Math.cos(a) * r, z = G.zone.z + Math.sin(a) * r; return walkable(x, z) ? { x, z, r: 1 } : { x: G.zone.x, z: G.zone.z, r: 1.6 }; }
    b.goalT = rnd(.3, .6); if (b.lost && b.lostT > -4 && flat(b, b.lost) > 3) return { x: b.lost.x, z: b.lost.z, r: 2.5 }; if (b.know && time - b.know.t < 5 && flat(b, b.know) > 4 && (b.know.go === undefined ? b.know.go = smart(.7) : b.know.go)) return { x: b.know.x, z: b.know.z, r: 3 }; if (b.roam && flat(b, b.roam) > 2.2 && b.roamT > time) return b.roam;
    let best = null, bs = 1e9; for (let i = 0; i < 6; i++) { const p = pick(OPEN), d = flat(p, b); let foe = 60; for (const o of ents) if (!o.dead && o.squad !== b.squad) foe = Math.min(foe, flat(o, p)); const s = Math.abs(d - 22) + foe * .8 + rnd(16); if (s < bs) { bs = s; best = p; } } b.roamT = time + 16; b.roam = { x: best.x, z: best.z, r: 1.5 }; return b.roam;
}
const edgeOf = b => (isDM() ? .85 : side(b) === 'CT' ? G.diff.edge * (MAP.edge || 1) : EDGE_T);
// go to where somebody was last seen, as long as that stays within r metres of p
function hunt(b, p, r) { if (b.bomb && !G.bomb) b.chase = false; if (!b.chase || !b.lost || b.tgt) return null; if (b.lostT > 0) return null; if (b.lostT < -5 || flat(b, b.lost) < 2.2 || (p && flat(b.lost, p) > r)) { b.chase = false; return null; } return { x: b.lost.x, z: b.lost.z, r: 2, rush: true, look: b.lost }; }
function decide(b) {
    if (isDM()) return dmDecide(b);
    { const w = followGoal(b); if (w) return w; }
    if (premSaves(b)) { b.goalT = 1; return { x: SPAWN.CT.x, z: SPAWN.CT.z, r: 5, look: G.bomb }; }
    const s = side(b), B = G.bomb; b.goalT = rnd(.25, .5); { const h = helpMove(b); if (h) return h; }
    const holdAt = id => { if (!b.spot || b.spotId !== id || b.spotT <= 0) takeSpot(b, id); return { x: b.spot.x, z: b.spot.z, r: .5, look: b.spot.look }; };
    if (B && !B.done) {
        if (s === 'T') {
            const cutter = ents.find(e => !e.dead && e.work && e.work.kind === 'defuse'); if (cutter) return { x: B.x, z: B.z, r: 4, look: B, rush: true };
            if (B.t < 7.5 && !living('CT').some(c => flat(c, B) < 9)) return { ...SPAWN.T, r: 3, run: true };
            return hunt(b, B, 13) || (b.outside ? { x: b.outside.x, z: b.outside.z, r: .7, look: b.outside.look } : holdAt(B.site));
        }
        // ---- defenders: go at once, one cuts, the others cover. Whoever is at the bomb with nobody cutting starts right away
        if (plan.fieldFor !== B) { plan.field = distField(B); plan.fieldFor = B; }
        const cutT = e => e.kit ? RULES.defuseKitTime : RULES.defuseTime, run = e => Math.min(plan.field[cellAt(e.x, e.z)], 200) / 4.4, mates = bots.filter(o => !o.dead && side(o) === 'CT'), foes = living('T').length;
        const eta = e => run(e) + cutT(e) - (e.work ? e.work.t + 1 : 0), busy = e => (e.tgt ? 6 : 0) + (e.blind > .5 ? 2 : 0) + (e.throwing ? 1 : 0), human = [me, ...ents.filter(e => e.net)].find(e => !e.dead && side(e) === 'CT' && e.work && e.work.kind === 'defuse'), able = mates.filter(o => eta(o) < B.t + .3);
        if (!human && !able.length) { b.chase = false; return flat(b, B) > 34 ? holdAt(b.post && b.post !== B.site ? b.post : 'mid') : { ...SPAWN.CT, r: 2, run: true }; }   // nobody can make it any more: save yourself
        // the one who gets it done first. Somebody stuck in a gunfight hands over to a friend who is free
        const score = o => eta(o) + busy(o) - (o === plan.cutter ? 1.2 : 0) - (run(o) < .9 && !o.tgt ? 6 : 0), cut = plan.cutter = able.find(o => o.work && o.work.kind === 'defuse') || able.sort((x, y) => score(x) - score(y))[0] || null;
        const dist = flat(b, B), slack = B.t - eta(b), near = o => o !== b && !o.dead && side(o) === 'CT' && flat(o, B) < 16;
        // get into position on different sides first, then in together (tactics.js)
        lookedAt(b); if (!human && foes && !(cut && cut.work)) { const m = retakeMove(b, B, cutT(b), slack); if (m) return hunt(b, b, 9) || m; } else { b.re = { ph: 2, i: -1 }; b.lane = null; }
        if (dist < 22) plan.retake = true;
        if (cut === b && !human) {
            // the bomb is burning: stay out of the fire while there is time for it
            const f = fires.find(f => f.set.has(cellAt(B.x, B.z))); if (f && !b.work && dist > 3 && dist < 9 && slack > f.life - f.t + 1.5) return holdAt(B.site);
            // alone with somebody who just ducked away: wait for him a moment, but only once in a while
            if (foes && b.lost && b.lostT > 0 && flat(b, b.lost) < 24 && slack > 5 && !b.work && b.pause < 1.3 && !ents.some(near)) { b.pause += .35; return { x: B.x, z: B.z, r: .9, look: b.lost, rush: true }; }
            // time to spare and enemies left: look into the corners first, or start the defuse only to lure somebody out
            if (foes && !b.work && slack > 7 && dist > 2 && plan.checked.size < Math.min(4, plan.checks.length) && smart(.9)) { const c = cornerToCheck(b, B); if (c && flat(c, B) < 17) return c; }
            if (foes && b.work && !b.tapped && slack > 7.5 && b.work.t > .35 && smart(.09)) { b.tapped = true; b.tapT = time + rnd(1.1, 2.6); const c = plan.checks.filter(p => spotSees(b, p, 1.1)); b.tapLook = c.length ? pick(c) : null; }
            if (b.tapT > time && !b.tgt) return { x: B.x + b.jx, z: B.z + b.jz, r: 1.8, look: b.tapLook };
            b.chase = false; return { x: B.x, z: B.z, r: .5, act: 'defuse', rush: true };
        }
        // cover: go after whoever threatens the one at the bomb, otherwise stand close and watch the ways in
        const h = hunt(b, B, 17); if (h) return h; if (!foes) return { x: B.x, z: B.z, r: 2.5, look: B, rush: true }; if (dist > 15) return { x: B.x, z: B.z, r: 8, look: B, rush: true }; const c = cut && cut.work && smart(.5) ? null : cornerToCheck(b, B); return c || holdAt(B.site);
    }
    if (G.phase === 'over') return null;
    if (s === 'T') {
        const loose = drops.find(d => d.kind === 'bomb'), mates = bots.filter(o => !o.dead && side(o) === 'T');
        if (loose) { const near = mates.sort((a, c) => flat(a, loose) - flat(c, loose)); if (near[0] === b || (near[1] === b && near.length > 2)) return { x: loose.x, z: loose.z, r: .3, rush: true }; }
        // if you carry the bomb, the bots follow you to whichever site you pick
        if (me.bomb && !me.dead) { const s2 = SITES.find(q => flat(me, q) < 24); if (s2 && plan.site !== s2.id) { plan.site = s2.id; if (plan.order) plan.order = s2.id; callSite(s2.id, 0, true); } }
        const up = living('T').length, down = ents.filter(e => side(e) === 'T' && e.dead).length; if (!plan.order && !plan.switched && plan.moves < 2 && b.bomb && b !== me && down >= 2 && up >= 2 && G.t > 32 && G.t < 75 && flat(b, siteById(plan.site)) > 20 && smart(.05)) { plan.switched = true; callSite(plan.heat.A === plan.heat.B ? otherSite(plan.site) : cooler(), rnd(5, 9)); }
        const wait = beforeGo(b, RULES.roundTime - G.t); if (wait) return wait; const S = siteById(plan.site), leg = nextLeg(b, true); if (leg) return hunt(b, b, 12) || leg;
        if (b.bomb) { if (!b.plantAt || b.plantAt.id !== S.id) { for (let i = 0; i < 40; i++) { const x = S.x + rnd(-S.w / 2 + .8, S.w / 2 - .8), z = S.z + rnd(-S.d / 2 + .8, S.d / 2 - .8); if (walkable(x, z) && Math.abs(heightAt(x, z) - S.y) < .3) { b.plantAt = { x, z, id: S.id }; break; } } } return { x: b.plantAt.x, z: b.plantAt.z, r: .5, act: 'plant' }; }
        return hunt(b, S, 18) || holdAt(plan.site);
    }
    const loose = drops.find(d => d.kind === 'bomb' && living('CT').some(c => flat(c, d) < 14 && sight(c, d.x, d.floor + .4, d.z))); if (loose && plan.alert === null && b.post !== 'mid' && !b.ordered) { const s2 = SITES.find(q => flat(q, loose) < 13); if (s2 && b.post !== s2.id && Math.random() < .3) { b.post = s2.id; b.spot = null; } }
    { const m = defendMoves(b); if (m) return m; } { const S = SITES.find(q => q.id === b.post), h = hunt(b, S || { x: b.x, z: b.z }, 13); if (h) return h; }
    return holdAt(b.post || 'mid');
}

// ================================================================ moving
const moveEnt = (e, mx, mz) => slide(e, mx, mz);
function turnTo(b, yaw, pitch, rate, dt) { const d = angDiff(yaw, b.yaw), k = 1 - Math.exp(-dt * rate); b.yaw += clamp(d * k, -dt * 9, dt * 9); b.pitch += (pitch - b.pitch) * k; return Math.abs(d); }
// can the whole body walk straight to q? Without this check bots cut corners too early and rub along the wall
const fits = (b, q) => { for (let i = 1; i < 5; i++) if (hits(lerp(b.x, q.x, i / 4), b.y, lerp(b.z, q.z, i / 4), TALL)) return false; return true; };
const clearSteps = (b, q) => { const L = Math.hypot(q.x - b.x, q.z - b.z) || 1; for (let s = .2; s < Math.min(L, 1.9); s += .28) { const x = b.x + (q.x - b.x) / L * s, z = b.z + (q.z - b.z) / L * s; if (hits(x, Math.max(b.y, heightAt(x, z)), z, TALL)) return false; } return true; };
function followPath(b, dt, speed) {
    const g = b.goal; if (!b.path || b.pathFor !== g || flat(b.pathEnd, g) > .6 || b.repath <= 0) { b.path = findPath(b.x, b.z, g.x, g.z, b.y, b.work || (g.act && flat(b, g) < 12) ? null : b.lane); b.pathEnd = { x: g.x, z: g.z }; b.pathFor = g; b.repath = rnd(2, 3); b.pi = 0; b.aimPt = null; b.lookT = 0; }
    b.repath -= dt; b.lookT -= dt; const p = b.path; if (!p.length) return 0;
    if (!b.aimPt || b.lookT <= 0 || flat(b, b.aimPt) < .4) { b.lookT = .15; while (b.pi < p.length - 1 && (flat(b, p[b.pi]) < .14 || flat(b, p[b.pi]) < .45 && fits(b, p[b.pi + 1]))) b.pi++; let i = Math.min(p.length - 1, b.pi + 18); while (i > b.pi && !(straight(b.x, b.z, p[i].x, p[i].z, b.y) && clearSteps(b, p[i]))) i--; b.aimPt = p[i]; }
    const dx = b.aimPt.x - b.x, dz = b.aimPt.z - b.z, L = Math.hypot(dx, dz) || 1, x = b.x, z = b.z, st = Math.min(speed * dt, L); moveEnt(b, dx / L * st, dz / L * st);
    const went = Math.hypot(b.x - x, b.z - z); b.stuck = went < st * .3 ? b.stuck + dt : 0; if (b.stuck > .4) { b.repath = 0; b.stuck = 0; const a = rnd(6.28); moveEnt(b, Math.cos(a) * .25, Math.sin(a) * .25); } b.vx = (b.x - x) / dt; b.vz = (b.z - z) / dt; return went;
}

function botThink(b, dt) {
    tickGun(b, dt); b.hitFlash -= dt; b.vx = b.vz = 0; b.lostT -= dt; b.spotT -= dt;
    b.lift = b.lift || 0; crouchTo(b, !!b.work || (b.tgt && b.duck && !b.strafing) || (!b.tgt && b.sit && b.held), dt); if (G.phase === 'freeze') { if (b.shopAt > 0) { b.shopAt -= dt; if (b.shopAt <= 0) botShop(b); } return; }
    b.think -= dt; if (b.think <= 0) { b.think = rnd(.09, .15); if (G.phase === 'live') lookAround(b); else b.tgt = null; } b.nadeT -= dt; if (b.nadeT <= 0 && !b.tgt) { b.nadeT = rnd(.35, .8); planNade(b); } if (b.tgt && b.tgt.dead) b.tgt = null;
    b.goalT -= dt; if (b.rotate > 0) b.rotate -= dt; else if (b.goalT <= 0) { const g = decide(b), o = b.goal; if (!(g && o && flat(g, o) < .3 && g.act === o.act && g.look === o.look)) b.goal = g; }
    const g = b.goal, W = heldW(b) || WEAPONS.knife, sneaky = g && !b.lost && ((g.calm && flat(b, g) < 15) || (g.sneak && flat(b, g) < 9)), speed = 4.7 * (W ? W.speed : 250) / 250 * (sneaky ? .52 : b.tempo || 1), at = g && flat(b, g) <= g.r;
    // keep a loaded gun in hand; fall back to the pistol when the big gun is dry
    const pg = b.guns.primary, want = pg && (pg.ammo || pg.reserve) ? 'primary' : b.guns.pistol && (b.guns.pistol.ammo || b.guns.pistol.reserve) ? 'pistol' : 'knife'; if (b.throwing && (b.tgt || b.work)) b.throwing = null; 
    // the magazine ran dry with somebody right there: draw the pistol, reload later
    if (b.stepT > 0) b.stepT -= dt; const quick = b.tgt && pg && b.slot === 'primary' && !pg.ammo && b.guns.pistol && b.guns.pistol.ammo > 2 && flat(b, b.tgt) < 13; if (quick && b.stepT <= 0 && smart(.8)) { b.reload = 0; b.stepT = 2.5; } const hand = b.stepT > 0 && b.guns.pistol && b.guns.pistol.ammo ? 'pistol' : want;
    if (!b.throwing && b.slot !== hand && !b.work) switchTo(b, hand);
    if (b.throwing) { const T = b.throwing; T.t += dt; if (!b.nades.includes(T.id)) b.throwing = null; else { switchTo(b, 'nade', T.id); b.pin = 1; const off = turnTo(b, T.yaw, T.pitch * .6, 12, dt); if (T.t > .55 && off < .06) { throwNade(b, T.id, basis(T.yaw, T.pitch).f, T.v); b.pin = 0; b.throwing = null; b.nadeT = rnd(1.2, 3); } fall(b, dt); return; } } b.pin = 0;
    // burning? get out first
    if (fires.length && fires.some(f => f.cells.some(c => Math.hypot(c.x - b.x, c.z - b.z) < .8))) { const f = fires.find(f => f.cells.some(c => Math.hypot(c.x - b.x, c.z - b.z) < .8)), out = [...Array(16)].map((_, i) => { const a = i / 16 * 6.283, r = 2 + (i % 2) * 2.2; return { x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r }; }).filter(p => walkable(p.x, p.z) && !danger(cellAt(p.x, p.z))).sort((p, q) => flat(p, b) - flat(q, b))[0]; if (out && !(b.work && b.work.kind === 'defuse' && b.hp > 60)) { b.work = null; const d = flat(out, b) || 1; moveEnt(b, (out.x - b.x) / d * 4.8 * dt, (out.z - b.z) / d * 4.8 * dt); b.vx = (out.x - b.x) / d * 4.8; b.vz = (out.z - b.z) / d * 4.8; fall(b, dt); b.step += 4.8 * dt; b.repath = 0; return; } }
    // flashed: back off to the side instead of standing there
    if (b.blind > .6 && !b.work) { b.pitch += (-.35 - b.pitch) * dt * 5; if (!b.blindTo) { const a = b.yaw + Math.PI + rnd(-1.3, 1.3); b.blindTo = [Math.sin(a), -Math.cos(a)]; } const x = b.x, z = b.z, nx = b.x + b.blindTo[0] * .5, nz = b.z + b.blindTo[1] * .5; if (walkable(nx, nz) && Math.abs(heightAt(nx, nz) - b.y) < .5) moveEnt(b, b.blindTo[0] * 2.6 * dt, b.blindTo[1] * 2.6 * dt); else b.blindTo = [-b.blindTo[1], b.blindTo[0]]; b.vx = (b.x - x) / dt; b.vz = (b.z - z) / dt; b.repath = 0; b.step += Math.hypot(b.vx, b.vz) * dt; fall(b, dt); return; } b.blindTo = null;
    const cut = b.work && b.work.kind === 'defuse', commit = cut && (b.work.need - b.work.t < 1.6 || G.bomb.t < b.work.need + 1.5);
    if (b.tgt && !commit && !(g && g.run && flat(b, b.tgt) > 14)) { // ---- fight
        b.work = null; b.aware = true; const s0 = side(b), t = b.tgt, d = flat(b, t); b.react -= dt; b.err += (G.diff.err * skl(b).e * edgeOf(b) - b.err) * (1 - Math.exp(-dt * 1.4));
        // the hand is never perfectly still on the target: it drifts around it, more when he crosses the view quickly
        const lat = Math.abs((t.vx - b.vx) * (t.z - b.z) - (t.vz - b.vz) * (t.x - b.x)) / Math.max(1, d * d), sk = Math.exp(-dt / .28), sa = b.err * 1.5 * (1 + Math.min(1.5, lat * 1.3)), sn_ = Math.sqrt(1 - sk * sk); b.sway = b.sway || [0, 0]; b.sway[0] = b.sway[0] * sk + gauss() * sa * sn_; b.sway[1] = b.sway[1] * sk + gauss() * sa * .55 * sn_;
        const aimY = b.aimHead ? 1.6 - .48 * t.cr : 1.15 - .36 * t.cr, yaw = Math.atan2(t.x - b.x, -(t.z - b.z)), pit = Math.atan2(t.y + aimY - (b.y + eyeOf(b)), d), off = turnTo(b, yaw + b.sway[0] - b.punchY * .8, pit + b.sway[1] - b.punchP * .8, 10, dt);
        const tv = Math.hypot(t.vx, t.vz), sn = W.kind === 'sniper', range = W.melee ? 1.6 : W.pellets ? 9 : sn ? 70 : W.kind === 'smg' ? 15 : W.slot === 'pistol' ? 20 : 48; b.zoom = W.scope ? 1 : 0;
        // a shotgun half full is better than none: stop loading as soon as somebody is close enough
        if (b.sh && b.reload > 0 && b.react <= .1 && d < range * 1.3 && (held(b).ammo > 1 || d < 5)) breakReload(b);
        if (b.react <= 0 && off < .13 + .3 / Math.max(1, d) && d < range * 1.8 && b.reload <= 0) {
            const e = b.err * (1 - .15 * b.cr) * (sn ? .55 : 1) * (1 + tv * .06), z = b.yaw, q = b.pitch; if (b.cool <= 0 && !(sn && b.strafing)) { b.yaw += gauss() * e * 1.4; b.pitch += gauss() * e * 1.1; if (!mateInWay(b, d) && trigger(b, w => w.spread + b.heat * w.kick * DEG * .14)) { b.burst++; b.aimHead = Math.random() < G.diff.head * skl(b).h; if (!W.auto || sn) b.cool += rnd(.05, .22) + (W.slot === 'pistol' ? .06 : 0); else if (b.burst >= (d > 18 ? 4 : d > 9 ? 8 : 14)) { b.burst = 0; b.cool += rnd(.22, .5); } } b.yaw = z; b.pitch = q; }
        }
        // empty gun or badly hurt: get out of sight for a moment instead of standing there
        b.hideT -= dt; if (!b.hide && b.hideT <= 0 && d > 4 && !W.melee && (b.reload > .5 || (b.hp < 38 && t.hp > 30))) { b.hideT = rnd(2.2, 4); if (smart(.8)) b.hide = coverFrom(b, t); }
        if (b.hide) { const h = b.hide, L = flat(b, h); if (L < .3 || b.hideT < .6) b.hide = null; else { const x = b.x, z = b.z, v = 5 * dt; moveEnt(b, (h.x - b.x) / L * Math.min(v, L), (h.z - b.z) / L * Math.min(v, L)); b.vx = (b.x - x) / dt; b.vz = (b.z - z) / dt; b.duck = false; b.repath = 0; if (Math.hypot(b.vx, b.vz) < 1) b.hide = null; fall(b, dt); b.step += Math.hypot(b.vx, b.vz) * dt; strideOf(b, Math.hypot(b.vx, b.vz) > 2.9); return; } }
        // no shot for a while (a friend in the way, too far for this gun): change position
        b.dry = b.cool > 0 || b.reload > 0 || b.react > 0 ? 0 : b.dry + dt; const stale = b.dry > .5; if (stale && b.strafeT > .5) { b.strafeT = rnd(.5, .9); b.strafing = true; b.strafe = -b.strafe || 1; b.dry = .2; }
        // step side to side between bursts, close in with short-range guns
        b.strafeT -= dt; if (b.strafeT <= 0) { b.strafing = Math.random() < (sn ? .25 : .6); b.strafe = Math.random() < .5 ? -1 : 1; b.strafeT = rnd(.3, .8); }
        const B2 = basis(b.yaw, 0), fwd = d > range ? 1 : W.pellets || W.melee ? (d > 4 ? .8 : 0) : g && g.rush && d > 5 ? .7 : 0, s = b.strafing || b.reload > 0 ? b.strafe * .75 : 0, x = b.x, z = b.z; moveEnt(b, (B2.r[0] * s + B2.f[0] * fwd) * speed * .8 * dt, (B2.r[2] * s + B2.f[2] * fwd) * speed * .8 * dt); b.vx = (b.x - x) / dt; b.vz = (b.z - z) / dt; b.repath = 0;
    } else if (g) {
        b.aware = b.lostT > 0; if (b.hide) { b.hide = null; b.goalT = Math.max(b.goalT, b.reload); } if (b.lookAt) { b.lookAt.t -= dt; if (b.lookAt.t <= 0) b.lookAt = null; }
        const g2 = held(b); if (g2 && WEAPONS[g2.id].mag && g2.ammo < WEAPONS[g2.id].mag * (b.know && time - b.know.t < 3 ? .2 : .55) && b.lostT < 0) startReload(b);
        if (at) b.peek = null; else peekAround(b, dt); const watch = b.lookAt || (b.lostT > 0 && b.lost) || (at && g.look ? holdLook(b, g, dt) : b.peek) || null, face = (p, rate) => turnTo(b, Math.atan2(p.x - b.x, -(p.z - b.z)) + (at ? Math.sin(time * .7 + b.x) * .22 : 0), 0, rate, dt);
        if (g.act === 'defuse' && (at || flat(b, G.bomb) < 1.62 && (b.work || flat(b, g) < 1 || b.stuck > .05 || !b.path || b.pi >= b.path.length - 1)) && canDefuse(b)) { turnTo(b, b.yaw, -.6, 5, dt); workOn(b, 'defuse', dt); }
        else if (at && g.act === 'plant' && canPlant(b)) { turnTo(b, b.yaw, -.6, 5, dt); workOn(b, 'plant', dt); }
        else { b.work = null; b.held = at && !!g.look;
            // stop and listen now and then on the way, shift a little while holding a place: nobody stands like a statue
            b.haltT -= dt; if (!at && g.calm && b.haltT < 0) { if (b.haltT < -b.haltL) { b.haltT = rnd(4, 11); b.haltL = smart(.6) ? rnd(.5, 1.7) : 0; } } else if (at && g.look && b.haltT < 0) { const u = -b.haltT / .62; if (u > 1) { b.haltT = rnd(2.5, 8); b.jig = Math.random() < .5 ? -1 : 1; b.sit = Math.random() < .3; } else if (!b.sit) { const R_ = basis(b.yaw, 0).r, v = b.jig * (u < .5 ? 1 : -1) * 1.5 * dt; moveEnt(b, R_[0] * v, R_[2] * v); b.vx = R_[0] * v / dt; b.vz = R_[2] * v / dt; } }
            if (!at) { if (!(g.calm && b.haltT < 0)) followPath(b, dt, speed); if (b.lookAt && b.lookAt.fast) face(b.lookAt, 12); else if (watch && !g.run) face(watch, 7); else if (b.aimPt) face(b.aimPt, 7); } else if (watch) face(watch, watch.fast ? 12 : 6); else b.pitch *= .9; }
    } else { b.work = null; b.pitch *= .95; }
    // do not stand inside each other
    for (const o of ents) { if (o === b || o.dead) continue; const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz); if (d < .8 && d > 1e-3 && !b.work) moveEnt(b, dx / d * (.8 - d) * 5 * dt, dz / d * (.8 - d) * 5 * dt); }
    fall(b, dt); b.step += Math.hypot(b.vx, b.vz) * dt; strideOf(b, Math.hypot(b.vx, b.vz) > 2.9);
}
function mateInWay(b, d) { const f = basis(b.yaw, 0).f; return ents.some(o => { if (o === b || o.dead || o.squad !== b.squad) return false; const x = o.x - b.x, z = o.z - b.z, al = x * f[0] + z * f[2]; return al > 0 && al < d && Math.abs(x * f[2] - z * f[0]) < .45; }); }
function updateBots(dt) { if (!NET.client) teamSpots(dt); for (const b of bots) if (!b.dead) botThink(b, dt); }
