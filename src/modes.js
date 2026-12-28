// STRIKE ZONE — the modes where you come back after dying: Deathmatch, Gun Ladder, Hot Zone and Moon Shots.
'use strict';
const RESPAWN = { dm: 1, ladder: 1, zone: 1, moon: 1 }, MODE_ABOUT = { bomb: 'Plant or defuse the bomb. Buy better guns with the money you earn', comp: 'Hard bots and a random map. 50% more coins', prem: 'The hardest mode. Ban maps, then play for your rating. Double coins', dm: 'No teams: everybody is an enemy. Any gun for free, and you are back two seconds after dying', ladder: 'Every kill gives you the next gun. A knife kill also pulls the other player down. First to finish the knife wins', zone: 'Stand in the glowing ring to score. It moves, and nobody scores while both teams are inside', moon: 'Snipers only, high jumps, and you aim well in the air' };
const LADDER = {
    short: ['mac10', 'ump45', 'galil', 'ak47', 'ssg08', 'nova', 'deagle', 'glock', 'knife'],
    normal: ['mp9', 'mac10', 'mp5', 'p90', 'famas', 'galil', 'ak47', 'm4a4', 'aug', 'ssg08', 'awp', 'nova', 'xm1014', 'sawedoff', 'tec9', 'deagle', 'glock', 'knife'],
    long: ['mp9', 'mac10', 'mp7', 'ump45', 'mp5', 'bizon', 'p90', 'famas', 'galil', 'ak47', 'm4a4', 'm4a1s', 'sg553', 'aug', 'ssg08', 'awp', 'scar20', 'm249', 'negev', 'nova', 'xm1014', 'mag7', 'sawedoff', 'dualies', 'tec9', 'fiveseven', 'p250', 'r8', 'deagle', 'glock', 'knife'] };
const ZONE = { short: { goal: 60, time: 480 }, normal: { goal: 120, time: 780 }, long: { goal: 200, time: 1200 } }, ZONE_R = 4.6, ZONE_STAY = 45;
// goal and clock of a mode
function modeRules(mode, len, duel) { const D = DEATHMATCH[len]; return mode === 'ladder' ? { goal: LADDER[len].length, time: { short: 600, normal: 900, long: 1500 }[len], len } : mode === 'zone' ? { ...ZONE[len], len } : { goal: duel ? D.duel : mode === 'dm' ? D.solo : D.goal, time: D.time, len }; }
function goalText(mode, len, duel) { if (!RESPAWN[mode]) return `First to ${MATCHES[len].win} rounds, sides switch after ${MATCHES[len].half}`; const r = modeRules(mode, len, duel), m = `${r.time / 60} minutes`; return mode === 'ladder' ? `${r.goal} guns to climb, ${m}` : mode === 'zone' ? `First team to ${r.goal} points, ${m}` : mode === 'dm' ? `First to ${r.goal} kills, ${m}` : `First team to ${r.goal} kills, ${m}`; }
// deathmatch has no teams: everybody is a squad of one. G.score holds your kills and those of the best of the others
const isFFA = () => G.mode === 'dm', ffaScore = () => { G.score = [me.kills, Math.max(0, ...ents.filter(e => e !== me).map(e => e.kills))]; }, ffaRank = () => [...ents].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const isDM = () => !!RESPAWN[G.mode], isLadder = () => G.mode === 'ladder', isMoon = () => G.mode === 'moon', freeGuns = () => G.mode === 'dm' || G.mode === 'zone';
const gravity = () => isMoon() ? 10 : 22;

// ================================================================ gun ladder
const ladderGun = e => LADDER[G.dm.len][clamp(e.lvl | 0, 0, G.dm.goal - 1)];
function ladderKit(e) { const id = ladderGun(e), W = WEAPONS[id]; e.guns = { primary: null, pistol: null, knife: e.guns.knife || dressGun(e, newGun('knife')), zeus: null }; if (W.slot !== 'knife') e.guns[W.slot] = dressGun(e, newGun(id)); }
const ladderScore = () => { for (const q of [0, 1]) G.score[q] = Math.max(0, ...ents.filter(e => e.squad === q).map(e => e.lvl | 0)); };
// runs on every device, so all of them count the same way; only the host hands out guns
function ladderKill(t, by, wid) {
    if (by.squad === t.squad) return; if (wid === 'knife' && (t.lvl | 0) > 0) { t.lvl--; if (t === me) announce('Pulled down one step', 'Somebody got you with a knife'); } by.lvl = (by.lvl | 0) + 1; ladderScore();
    if (by.lvl >= G.dm.goal) { if (!NET.client) { G.dm.winner = by; if (NET.host) netAll('dmover', G.score[0], G.score[1], ents.indexOf(by)); dmOver(); } return; }
    if (by === me) { Sound.play('nice'); announce(ITEM(ladderGun(me)).name, `Gun ${me.lvl + 1} of ${G.dm.goal}`); } if (NET.client || by.dead) return; ladderKit(by); by.slot = 'knife'; by.reload = 0; const s = bestSlot(by); if (s !== 'knife') switchTo(by, s); by.cool = .3;
}

// ================================================================ hot zone
function zoneMove() {
    let best = null, bs = -1e9; for (let i = 0; i < 60; i++) { const p = pick(OPEN); let s = rnd(3); for (let a = 0; a < 6.28; a += .785) if (walkable(p.x + Math.cos(a) * 3.4, p.z + Math.sin(a) * 3.4)) s += 2; if (G.zone) s += Math.min(24, flat(p, G.zone)) * .5; s -= Math.hypot(p.x, p.z) * .12; if (p.y > 1) s -= 6; if (s > bs) { bs = s; best = p; } }
    zoneSet(best.x, best.y, best.z); if (NET.host) netAll('zone', r2(best.x), r2(best.y), r2(best.z));
}
function zoneSet(x, y, z) { const first = !G.zone; G.zone = { x, y, z, t: ZONE_STAY, own: -1, pt: 1 }; if (!first) { announce('The zone moved', placeAt(G.zone)); Sound.play('round'); } bots.forEach(b => { b.goalT = 0; b.roam = null; }); }
const inZone = e => G.zone && !e.dead && flat(e, G.zone) < ZONE_R && Math.abs(e.y - G.zone.y) < 2.2;
function zoneTick(dt) {
    const Z = G.zone; if (!Z) { if (!NET.client) zoneMove(); return; } const n = [0, 1].map(q => ents.filter(e => e.squad === q && inZone(e)).length); Z.own = n[0] && n[1] ? 2 : n[0] ? 0 : n[1] ? 1 : -1; Z.t -= dt; if (NET.client) return;
    if (Z.own === 0 || Z.own === 1) { Z.pt -= dt; if (Z.pt <= 0) { Z.pt = 1; G.score[Z.own]++; if (Z.own === 0 && inZone(me)) { earn(1); } } } if (Z.t <= 0) zoneMove();
}
const RINGS = {}; function zoneDraw() {
    const Z = G.zone; if (G.mode !== 'zone' || !Z || G.phase === 'menu') return; const c = Z.own === 2 ? [1, .85, .3] : Z.own < 0 ? [.85, .9, 1] : G.sides[Z.own] === 'T' ? [1, .55, .12] : [.2, .55, 1], k = c.join(); if (!RINGS[k]) { const g = new Geo().mat(c.map(v => v * .8), 7), n = 48; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; g.cyl([Math.cos(a) * ZONE_R, 0, Math.sin(a) * ZONE_R], [Math.cos(b) * ZONE_R, 0, Math.sin(b) * ZONE_R], .035, .035, 6, false); if (i % 6 === 0) g.cyl([Math.cos(a) * ZONE_R, 0, Math.sin(a) * ZONE_R], [Math.cos(a) * ZONE_R, .5, Math.sin(a) * ZONE_R], .02, .005, 6, false); } RINGS[k] = new Mesh(g); }
    R.queue.push({ mesh: RINGS[k], M: matB(basis(time * .25, 0), [Z.x, Z.y + .07 + Math.sin(time * 2) * .02, Z.z]) }); R.lights.push({ p: [Z.x, Z.y + 1.2, Z.z], c: c.map(v => v * 2.4), r: 9 }); for (let i = 0; i < 10; i++) { const a = i * 2.4 + time * .3, h = (time * .5 + i * .37) % 2.4; R.parts.push([Z.x + Math.cos(a) * ZONE_R, Z.y + h, Z.z + Math.sin(a) * ZONE_R, .05, ...c.map(v => v * 1.6), -(.6 * (1 - h / 2.4)), 0, 0, 0, 2]); }
}
// the line under the clock
function modeLine() {
    if (!isDM() || G.phase !== 'live') return ''; if (isLadder()) { const L = LADDER[G.dm.len], i = me.lvl | 0, top = [...ents].sort((a, b) => (b.lvl | 0) - (a.lvl | 0))[0], nx = L[i + 1]; return `<b>${ITEM(ladderGun(me)).name}</b> ${i + 1} of ${G.dm.goal}${nx ? `, next ${ITEM(nx).name}` : ', last one'}<small>${top === me ? 'You are in front' : `${top.name} is in front, gun ${(top.lvl | 0) + 1}`}</small>`; }
    if (isFFA()) { const L = ffaRank(), i = L.indexOf(me), o = L[0] === me ? L[1] : L[0]; return `<b>You are ${nth(i + 1)}</b>${o ? `<small>${o.name} ${i ? 'leads with' : 'is behind you with'} ${o.kills}</small>` : ''}`; }
    if (G.mode === 'zone' && G.zone) { const Z = G.zone, w = Z.own === 2 ? 'Both teams inside' : Z.own === 0 ? 'Your team holds it' : Z.own === 1 ? 'The enemy holds it' : 'Nobody inside', d = Math.round(flat(me.dead && spec ? spec : me, Z)); return `<b class="${Z.own === 0 ? 'good' : Z.own === 1 ? 'bad' : ''}">${w}</b>${inZone(me) ? '' : ` ${placeAt(Z)}, ${d} m`}<small>Moves in ${Math.max(0, Math.ceil(Z.t))} s</small>`; } return '';
}
