// STRIKE ZONE — playing with a friend. One device hosts: it runs the bots, the rounds, the bomb and the money.
// The other one follows: it moves and shoots for itself (so nothing feels late) and tells the host what it hit.
'use strict';
const NET_VER = 9, NET = { on: false, host: false, client: false, ghost: false, link: null, way: null, pal: '', code: '', state: 'off', note: '', palReady: false, flip: 0, nid: 0, opts: store.get('sz-net', { type: 'bomb', mode: 'versus', bots: 0, map: 'sahil', side: 'T', len: 'normal', diff: 'normal' }) };
const me_ = store.get('sz-name', { name: '' }), r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14) || 'Friend';
const SLOTS = ['primary', 'pistol', 'knife', 'zeus', 'nade', 'bomb'], NIDS = Object.keys(NADES), PHASES = ['menu', 'freeze', 'live', 'over', 'end'];
const inMatch = () => NET.on && G.phase !== 'menu';

// ================================================================ a link: numbered messages that are repeated until the other side has them, plus the newest state
class Link {
    constructor(send, on, state) { Object.assign(this, { send, on, state, out: [], seq: 0, got: 0, last: performance.now(), ping: 0, off: Infinity, jit: .02, theirs: 0, theirsAt: 0, bytes: 0 }); }
    ev(...a) { this.out.push([++this.seq, ...a]); }
    pack(s) { const e = []; let n = 0; for (const q of this.out) { const l = JSON.stringify(q).length; if (e.length && n + l > 2200) break; n += l; e.push(q); } const now = performance.now(); return { a: this.got, e, s, t: Math.round(now), b: this.theirs, h: Math.round(now - this.theirsAt) }; }
    take(m) {
        if (!m || typeof m !== 'object' || !Array.isArray(m.e)) return; const now = performance.now(); if (m.t <= this.theirs) return; this.last = now; this.theirs = m.t; this.theirsAt = now; if (m.b) { const p = now - m.b - m.h; this.ping = Math.max(0, Math.round(this.ping ? this.ping * .9 + p * .1 : p)); }
        const o = (now - m.t) / 1000; this.jit += (Math.abs(o - Math.min(o, this.off)) - this.jit) * .05; this.off = o < this.off ? o : this.off + (o - this.off) * .004;
        while (this.out.length && this.out[0][0] <= m.a) this.out.shift(); for (const q of m.e) if (q[0] === this.got + 1) { this.got++; try { this.on(...q.slice(1)); } catch (e) { console.error(e); } } if (m.s && NET.link === this) this.state(m.s, m.t / 1000);
    }
    // the moment of the other side's clock that we show now: a little in the past, so there is always a next position to move to
    get clock() { return performance.now() / 1000 - this.off - clamp(.05 + this.jit * 2.2, .07, .28); }
}
const netAll = (...a) => { if (NET.link) NET.link.ev(...a); };

// ================================================================ smooth movement of people whose positions come over the network
function trackPush(e, t, p) { const T = e.trk || (e.trk = []); if (T.length && t <= T[T.length - 1][0]) return; T.push([t, ...p]); if (T.length > 40) T.shift(); }
function trackMove(e, dt) {
    const T = e.trk; if (!T || !T.length) return; const t = NET.link.clock; while (T.length > 2 && T[1][0] <= t) T.shift(); const a = T[0], b = T[1] || a, k = b === a ? 0 : clamp((t - a[0]) / (b[0] - a[0]), 0, 1.25), L = i => a[i] + (b[i] - a[i]) * k, x = L(1), y = L(2), z = L(3), far = Math.hypot(x - e.x, z - e.z) > 3;
    const vx = far ? 0 : (x - e.x) / Math.max(dt, .004), vz = far ? 0 : (z - e.z) / Math.max(dt, .004), s = 1 - Math.exp(-dt * 14); e.vx += (vx - e.vx) * s; e.vz += (vz - e.vz) * s; e.x = x; e.y = y; e.z = z; e.yaw = a[4] + angDiff(b[4], a[4]) * k; e.pitch = L(5); e.cr = clamp(L(6), 0, 1);
    const v = Math.hypot(e.vx, e.vz); if (e.onGround && !far) { e.step += v * dt; if (e.step - (e.stepS || 0) > 2.3) { e.stepS = e.step; if (v > 3) Sound.at('step', e); } }
}
// runs every step, on both devices
function netPeople(dt) {
    for (const e of ents) {
        if (e === me || !(NET.client || e.net)) continue; if (e.dead) { e.work = null; continue; } trackMove(e, dt); e.cool = Math.max(-1, e.cool - dt); e.muzzle -= dt; e.draw = Math.max(0, (e.draw || 0) - dt); e.blind = Math.max(0, e.blind - dt); e.thr = Math.max(0, e.thr - dt); e.hitFlash -= dt; e.punchP *= Math.exp(-dt * 9); e.punchY *= Math.exp(-dt * 9);
        if (e.net) { const u = e.want || {}; if ((u.use) && canDefuse(e)) workOn(e, 'defuse', dt); else if ((u.use || u.arm) && canPlant(e)) workOn(e, 'plant', dt); else e.work = null; if (G.phase === 'over') continue; }
    }
    NET.spotT = (NET.spotT || 0) - dt; if (NET.spotT <= 0) { NET.spotT = .2; const F = basis(me.yaw, 0).f; if (!me.dead) for (const e of ents) if (!e.dead && e.squad !== me.squad && (e.x - me.x) * F[0] + (e.z - me.z) * F[2] > 0 && canSee(me, e)) e.spotted = time; }
    if (NET.client) for (const e of ents) if (e !== me && e.squad === me.squad && !e.dead && NET.spotT === .2) for (const o of ents) if (!o.dead && o.squad !== me.squad && flat(o, e) < 40) { const f = basis(e.yaw, 0).f; if ((o.x - e.x) * f[0] + (o.z - e.z) * f[2] > 0 && canSee(e, o)) o.spotted = time; }
}
// the game keeps its real speed online, also on a slow device or in a hidden tab
let simAt = 0; function netSteps(now) { let r = clamp((now - simAt) / 1000, 0, .6); simAt = now; while (r > .001 && G.phase !== 'end' && NET.on) { const d = Math.min(.05, r); update(d); r -= d; } }

// ================================================================ what is sent about each other all the time
const gunState = g => g ? [g.u || (g.u = ++NET.nid), g.ammo, g.reserve] : 0;
function myState() { return [G.round, r2(me.x), r2(me.y), r2(me.z), r3(angDiff(me.yaw, 0)), r3(me.pitch), r2(me.cr), (me.onGround ? 1 : 0) + (act.use && G.phase === 'live' ? 2 : 0) + (me.slot === 'bomb' && act.fire && !buyOpen ? 4 : 0) + (me.pin ? 8 : 0) + (me.zoom ? 16 : 0), SLOTS.indexOf(me.slot), NIDS.indexOf(me.nade), r2(Math.max(0, me.reload)), gunState(me.guns.primary), gunState(me.guns.pistol), gunState(me.guns.zeus), me.sp || 0]; }
function takeState(s, t) {   // host: what the friend's device says about the friend
    const e = ents.find(q => q.net); if (!e || !Array.isArray(s) || s[0] !== G.round || s[14] !== (e.sp || 0) || e.dead || !s.every((v, i) => i > 10 || Number.isFinite(v))) return; trackPush(e, t, [clamp(s[1], -48, 48), clamp(s[2], -1, 20), clamp(s[3], -44, 44), s[4], clamp(s[5], -1.55, 1.55), s[6]]); const f = s[7]; e.onGround = !!(f & 1); e.want = { use: !!(f & 2), arm: !!(f & 4) }; e.pin = f & 8 ? 1 : 0; e.zoom = f & 16 ? 1 : 0; e.reload = s[10] || 0;
    ['primary', 'pistol', 'zeus'].forEach((k, i) => { const g = e.guns[k], q = s[11 + i]; if (g && q && g.u === q[0]) { g.ammo = clamp(q[1] | 0, 0, 300); g.reserve = clamp(q[2] | 0, 0, 500); } }); setSlot(e, SLOTS[s[8]], NIDS[s[9]]);
}
function setSlot(e, slot, nade) { if (slot === 'nade' && nade) { e.slot = 'nade'; if (e.nade !== nade) e.draw = .3; e.nade = nade; return; } if (slot === 'bomb' ? !e.bomb : !e.guns[slot]) slot = 'knife'; if (slot !== e.slot) e.draw = .3; e.slot = slot; }
const personState = e => [r2(e.x), r2(e.y), r2(e.z), r3(angDiff(e.yaw, 0)), r3(e.pitch), r2(e.cr || 0), (e.onGround ? 1 : 0) + (e.bomb ? 2 : 0) + (e.helmet ? 4 : 0) + (e.kit ? 8 : 0) + (e.pin ? 16 : 0) + (e.dead ? 32 : 0), Math.max(0, Math.ceil(e.hp)), Math.ceil(e.armor), e.money, SLOTS.indexOf(e.slot), NIDS.indexOf(e.nade), r2(Math.max(0, e.reload)), e.work ? (e.work.kind === 'plant' ? 1 : -1) * Math.round(e.work.t / e.work.need * 100 + 1) : 0];
const hostState = () => [G.round, PHASES.indexOf(G.phase), r2(G.t), r2(G.clock), G.bomb ? r2(G.bomb.t) : 0, ents.map(personState), G.score];
function takeHost(s, t) {   // friend: what the host says about everybody
    if (!inMatch() || !Array.isArray(s) || s[0] !== G.round || !Array.isArray(s[5]) || s[5].length !== ents.length) return; const ph = PHASES[s[1]]; if (G.phase === 'freeze' && ph === 'live') { G.phase = 'live'; Sound.play('go'); } if (ph === G.phase && Math.abs(G.t - s[2]) > .3) G.t = s[2]; if (Math.abs(G.clock - s[3]) > .3) G.clock = s[3]; if (G.bomb && Math.abs(G.bomb.t - s[4]) > .3) G.bomb.t = s[4]; if (isDM() && Array.isArray(s[6])) G.score = NET.flip ? [s[6][1] | 0, s[6][0] | 0] : [s[6][0] | 0, s[6][1] | 0];
    s[5].forEach((p, i) => {
        const e = ents[i], f = p[6]; if (!p.every(Number.isFinite)) return; const had = e.bomb; e.bomb = !!(f & 2) && !e.dead; e.helmet = !!(f & 4); e.kit = !!(f & 8); e.armor = p[8]; e.money = p[9]; if (!e.dead) e.hp = Math.max(1, p[7]);
        if (e === me) { if (!had && e.bomb && G.phase === 'live') { Sound.play('pickup'); announce('You have the bomb', 'Plant it at A or B'); } if (had && !e.bomb && e.slot === 'bomb') { e.slot = 'knife'; switchTo(e, bestSlot(e)); } return; }
        trackPush(e, t, p); e.onGround = !!(f & 1); e.pin = f & 16 ? 1 : 0; setSlot(e, SLOTS[p[10]], NIDS[p[11]]); e.reload = p[12]; const w = p[13], kind = w > 0 ? 'plant' : 'defuse'; if (w && !e.dead) { if (!e.work) Sound.at(w > 0 ? 'planting' : 'defusing', e); const need = kind === 'plant' ? RULES.plantTime : e.kit ? RULES.defuseKitTime : RULES.defuseTime; e.work = { kind, need, t: (Math.abs(w) - 1) / 100 * need }; } else e.work = null;
    });
}
// what everybody carries: sent whenever it changes
const packGun = g => g ? [g.u || (g.u = ++NET.nid), g.id, g.ammo, g.reserve, g.skin ? g.skin.k : 0, g.skin ? r3(g.skin.w) : 0] : 0;
const packInv = e => [SLOTS.slice(0, 4).map(k => packGun(e.guns[k])), e.nades, e.threw || 0, e.net ? e.bought : 0];
function unpackGun(q, mine) { if (!Array.isArray(q) || !WEAPONS[q[1]]) return null; const g = { u: q[0], id: q[1], ammo: q[2] | 0, reserve: q[3] | 0 }; if (SKINS[q[4]]) g.skin = { k: q[4], w: +q[5] || 0 }; if (mine) { const it = equipped(g.id); if (it && g.skin && it.k === g.skin.k) { g.skin = it; g.own = true; } } return g; }
function sendInv() {   // host, before every message
    ents.forEach((e, i) => { const v = packInv(e), key = JSON.stringify([v[0].map(q => q && [q[0], q[4]]), v[1], v[2], v[3]]); if (key !== e.invKey) { e.invKey = key; NET.link.ev('inv', i, v); } });
    const D = drops.map(d => [d.u || (d.u = ++NET.nid), d.kind, packGun(d.gun), r2(d.x), r2(d.z), r2(d.floor), r2(d.yaw)]), k = D.map(d => d[0]).join(); if (k !== NET.dropKey) { NET.dropKey = k; NET.link.ev('drops', D); }
}
function takeInv(i, v) {
    const e = ents[i]; if (!e || !Array.isArray(v)) return; const mine = e === me; let got = null; SLOTS.slice(0, 4).forEach((k, n) => { const q = v[0][n], old = e.guns[k]; if (!q) { if (k !== 'knife') e.guns[k] = null; return; } if (old && old.u === q[0]) return; e.guns[k] = unpackGun(q, mine) || (k === 'knife' ? newGun('knife') : null); if (k === 'primary' || (k === 'pistol' && !v[0][0])) got = k; });
    if (!mine) { e.nades = v[1].filter(n => NADES[n]); if (SLOTS.indexOf(e.slot) < 4 && !e.guns[e.slot]) e.slot = 'knife'; return; }
    if (v[2] === (me.threw || 0)) me.nades = v[1].filter(n => NADES[n]); if (v[3]) me.bought = v[3]; if (me.slot === 'nade' && !me.nades.includes(me.nade)) { me.nade = me.nades[0] || null; if (!me.nade) { me.slot = 'knife'; switchTo(me, bestSlot(me)); } }
    if (SLOTS.indexOf(me.slot) < 4 && !me.guns[me.slot]) { me.slot = 'knife'; me.reload = 0; me.zoom = 0; switchTo(me, bestSlot(me)); } else if (got && !me.dead && (got === 'primary' || me.slot === 'knife')) { me.slot = 'knife'; switchTo(me, got); } if (got && G.phase === 'live') Sound.play('pickup'); if (buyOpen) drawBuy();
}
function takeDrops(L) { const old = new Map(drops.map(d => [d.u, d])); drops = L.filter(q => q[1] === 'bomb' || q[1] === 'kit' || q[1] === 'gun' && WEAPONS[q[2] && q[2][1]]).map(q => old.get(q[0]) || { u: q[0], kind: q[1], gun: q[1] === 'gun' ? unpackGun(q[2]) : null, x: +q[3], z: +q[4], floor: +q[5], y: +q[5] + 1, yaw: +q[6], wait: 0 }); }

// ================================================================ shots, hits and grenades
function netShot(e, yaw, pitch, spread) { if (!NET.on || !NET.link || G.phase === 'menu') return; if (NET.host) netAll('shot', ents.indexOf(e), r3(yaw), r3(pitch), SLOTS.indexOf(e.slot), r3(spread)); else if (e === me) NET.link.ev('shot', r3(yaw), r3(pitch), SLOTS.indexOf(e.slot), r3(spread)); }
function showShot(e, yaw, pitch, slot, spread) {   // the other side fired: same noise, flash, tracer and marks, but no damage
    if (!e || e.dead || !e.guns[SLOTS[slot]]) return; const o = [e.yaw, e.pitch, e.punchP, e.punchY, e.slot]; e.yaw = +yaw; e.pitch = +pitch; e.punchP = e.punchY = 0; e.slot = SLOTS[slot]; NET.ghost = true; try { shoot(e, +spread || 0); } finally { NET.ghost = false; [e.yaw, e.pitch, e.punchP, e.punchY] = o; } const W = WEAPONS[e.guns[SLOTS[slot]].id]; e.cool = 60 / W.rpm; e.punchP += W.kick * DEG * .5; if (e.bought && e.bought[W.slot]) e.bought[W.slot].used = true;
}
function netClaim(t, d, by, o) { if (by !== me || t.dead || G.phase !== 'live' || !['head', 'body', 'leg'].includes(o.zone)) return false; NET.link.ev('hit', G.round, ents.indexOf(t), r2(d), o.zone, o.wid, r2(o.ap || .6), (o.smoke ? 1 : 0) + (o.noscope ? 2 : 0) + (o.wall ? 4 : 0) + (o.blind ? 8 : 0), o.dir.map(r2)); t.hitFlash = .1; if (t.an) { t.an.flinch = .7; t.an.side = Math.random() < .5 ? -1 : 1; } return true; }
const flagsOf = f => ({ smoke: !!(f & 1), noscope: !!(f & 2), wall: !!(f & 4), blind: !!(f & 8) });
function netThrew(e, id, p, v) { if (!NET.on) return 0; const nid = (NET.host ? 'h' : 'c') + (++NET.nid); if (NET.host) netAll('nade', nid, ents.indexOf(e), id, p.map(r2), v.map(r2)); else if (e === me) { me.threw = (me.threw || 0) + 1; NET.link.ev('nade', nid, id, p.map(r2), v.map(r2)); } return nid; }

// ================================================================ messages the host understands
const HOST_ON = {
    hello(ver, name, eq, phone) { if (ver !== NET_VER) { NET.link.ev('no', 'You have different versions of the game. Both of you need the newest one.'); note('Your friend has another version of the game. Both of you need the newest file or page.'); return; } NET.pal = cleanName(name); NET.eq = {}; if (eq && typeof eq === 'object') for (const w in eq) if (WEAPONS[w] && Array.isArray(eq[w]) && SKINS[eq[w][0]] && SKINS[eq[w][0]].w === w) NET.eq[w] = [eq[w][0], clamp(+eq[w][1] || 0, 0, 1)]; NET.state = 'lobby'; NET.long = ''; NET.palPhone = !!phone; NET.note = ''; NET.link.ev('lobby', cleanName(me_.name), NET.opts); Sound.play('pickup'); refresh(); },
    ready() { NET.palReady = true; netBegin(); },
    shot(...a) { showShot(ents.find(e => e.net), ...a); },
    hit(round, i, d, zone, wid, ap, f, dir) { const e = ents.find(q => q.net), t = ents[i]; if (round !== G.round || G.phase !== 'live' || !t || t.dead || !e || (e.dead && e.deadT > .25) || !WEAPONS[wid] || !['head', 'body', 'leg'].includes(zone) || !(d > 0 && d <= 500) || side(t) === side(e)) return; hurt(t, d, e, { zone, wid, ap: clamp(+ap, 0, 1), dir: Array.isArray(dir) && dir.length === 3 && dir.every(Number.isFinite) ? dir : null, ...flagsOf(f) }); },
    buy(id) { const e = ents.find(q => q.net); if (e && ITEM(id)) buy(e, id); }, sell(id) { const e = ents.find(q => q.net); if (e && ITEM(id)) refund(e, id); },
    take(u) { const e = ents.find(q => q.net), d = drops.find(q => q.u === u && q.kind === 'gun'); if (e && !e.dead && d && flat(d, e) < 2.6) takeGun(e, d); },
    drop(s) { const e = ents.find(q => q.net); if (!e || e.dead) return; if (s === 'bomb') dropBomb(e, true); else if (['primary', 'pistol', 'zeus'].includes(s)) dropGun(e, s, true); },
    nade(nid, id, p, v) { const e = ents.find(q => q.net); if (!e) return; e.threw = (e.threw || 0) + 1; const i = e.nades.indexOf(id); if (i < 0 || !NADES[id] || ![...p, ...v].every(Number.isFinite)) return; e.nades.splice(i, 1); delete e.bought['n' + id]; flying.push({ nid, id, by: e, side: side(e), p: p.slice(0, 3), v: v.slice(0, 3), t: 0, spin: rnd(6), still: 0 }); e.thr = .35; Sound.at('throw', e); if (e.squad === me.squad && flat(e, me) < 30) log(`<i>${e.name}: ${NADES[id].name.toLowerCase()} out</i>`); },
    bye() { netLost(`${NET.pal} left the match`); },
};
// ================================================================ messages the friend's device understands
const sq = i => i ^ NET.flip;   // the host counts his own team as 0; here your own team is always 0
const CLIENT_ON = {
    lobby(name, opts) { NET.pal = cleanName(name); NET.state = 'lobby'; if (opts && MAPS[opts.map]) NET.hostOpts = opts; NET.note = ''; refresh(); if (view !== 'friend' && G.phase === 'menu' && !roll) { view = 'friend'; refresh(); } },
    no(why) { netLost(String(why).slice(0, 120)); },
    start(map) { if (!MAPS[map]) return; NET.state = 'loading'; toMain('friend'); setTimeout(() => { if (MAP.id !== map) { loadMap(map); applySettings(false); } pick_.map = map; if (NET.link) NET.link.ev('ready'); }, 60); },
    roster(you, list, win, half, mode, goal, secs) {
        G.mode = mode === 'dm' || mode === 'comp' ? mode : 'bomb'; G.dm = isDM() ? { goal: goal | 0, time: secs | 0 } : null;        NET.flip = list[you][1]; RULES.winRounds = win | 0; RULES.halfAfter = half | 0; ents = list.map((q, i) => { const e = i === you ? me : mkEnt(cleanName(q[0]), 0, q[2] | 0); e.squad = sq(q[1]); e.kills = e.deaths = e.heads = 0; e.money = MONEY.start; e.dead = true; e.trk = null; e.sp = 0; return e; }); bots = []; me.threw = 0; me.guns.primary = null; earned = { coins: 0, kills: 0, drops: [] }; feed.length = 0; G.round = 0; G.score = [0, 0]; NET.state = 'match'; G.sides = ['', '']; netEnter(); if (G.mode === 'comp') mapCard(MAP.id, MAPS[MAP.id].about);
    },
    round(n, sides, pos, bomb, s0, s1) {
        const S = [sides[sq(0)], sides[sq(1)]], half = n > 1 && S[0] !== G.sides[0]; G.round = n; G.sides = S; G.score = NET.flip ? [s1, s0] : [s0, s1]; G.phase = 'freeze'; G.t = RULES.freeze; G.clock = 0; G.bomb = null; G.last = null; drops = []; fx = []; shells = []; lightsFx = []; flying = []; smokes = []; fires.forEach(f => f.stop && f.stop()); fires = []; decoys = []; spec = null; hurtFrom = null; clearDecals(); $('banner').className = '';
        ents.forEach((e, i) => { const p = pos[i], fresh = e.dead; resetPerson(e, p[0], p[1], p[2]); e.y = +p[3] || 0; e.sp = p[4] | 0; e.bomb = i === bomb; for (const g of Object.values(e.guns)) if (g) { g.ammo = WEAPONS[g.id].mag || 0; g.reserve = WEAPONS[g.id].reserve || 0; } if (fresh) { e.guns.primary = null; e.nades = []; e.nade = null; } e.slot = bestSlot(e); });
        if (isDM()) { G.phase = 'live'; G.t = G.dm.time; announce('Deathmatch', `First team to ${G.dm.goal} kills`); Sound.play('go'); return; }
        if (half) announce('Halftime: teams switched sides', `You are now a ${side(me) === 'T' ? 'Terrorist' : 'Counter-Terrorist'}. Money is back to $${MONEY.start}.`); else announce(`Round ${n}`, me.bomb ? 'You have the bomb. Plant it at A or B.' : side(me) === 'T' ? 'Help your team plant the bomb at A or B' : 'Stop the bomb from being planted at A or B'); Sound.play('round');
    },
    spawn(i, px, y, z, yaw, sp) { const e = ents[i]; if (!e || ![px, y, z, yaw].every(Number.isFinite)) return; resetPerson(e, px, z, yaw); e.y = y; e.sp = sp | 0; e.slot = bestSlot(e); if (e === me) { spec = null; hurtFrom = null; } },
    dmover(a, b) { G.score = NET.flip ? [b | 0, a | 0] : [a | 0, b | 0]; dmOver(); },
    inv: takeInv, drops: takeDrops,
    shot(i, ...a) { if (ents[i] !== me) showShot(ents[i], ...a); },
    nade(nid, i, id, p, v) { const e = ents[i]; if (!e || e === me || !NADES[id]) return; flying.push({ nid, id, by: e, side: side(e), p, v, t: 0, spin: rnd(6), still: 0 }); e.thr = .35; Sound.at('throw', e); if (e.squad === 0 && flat(e, me) < 30) log(`<i>${e.name}: ${NADES[id].name.toLowerCase()} out</i>`); },
    boom(nid, id, p, i) { const k = flying.findIndex(n => n.nid === nid); if (k >= 0) flying.splice(k, 1); const by = ents[i] || me, f = { he: heBang, flash: flashBang, smoke: smokePop, molotov: fireStart, incend: fireStart, decoy: decoyStart }[id]; if (f) f({ id, p, by, side: side(by), v: [0, 0, 0] }); },
    ouch(d, from, zone) { if (me.dead) return; dmgT = .45; $('dmg').style.opacity = clamp(d / 45, .3, 1); if (zone !== 'fire' || Math.random() < .3) Sound.play('ouch'); if (from) hurtFrom = { x: from[0], z: from[1], t: 1.1 }; me.hitFlash = .1; },
    kill(t, by, wid, zone, dir, f) { if (ents[t] && !ents[t].dead && (ITEM(wid) || wid === 'bomb')) kill(ents[t], ents[by] || null, { wid, zone, dir: dir || null, ...flagsOf(f) }); },
    plant(i, x, y, z, site) { if (ents[i]) planted(ents[i], x, y, z, site === 'A' ? 'A' : 'B'); }, defuse(i) { if (ents[i] && G.bomb) defused(ents[i]); }, explode() { if (G.bomb) explode(); },
    over(winner, why, winPay, lossPay, s0, s1) { G.phase = 'over'; G.t = RULES.endPause; closeBuy(); ents.forEach(e => { e.work = null; }); G.score = NET.flip ? [s1, s0] : [s0, s1]; const w = G.sides.indexOf(winner); G.last = { winner, why, pay: w === 0 ? winPay : lossPay, won: w === 0 }; roundOver(winner, why, w); },
    end() { endMatch(); NET.state = 'lobby'; }, bye() { netLost(`${NET.pal} left the match`); },
};
function netRoundTick(dt) { G.clock += dt; G.t = Math.max(0, G.t - dt); const b = G.bomb; if (b && G.phase === 'live') { b.t -= dt; b.beep -= dt; if (b.beep <= 0) { b.beep = clamp(b.t / RULES.bombTime, .1, 1); b.lit = .12; Sound.at('beep', b); } b.lit -= dt; } }

// ================================================================ starting, stopping
function netRoster() { const i = ents.findIndex(e => e.net); ents.forEach(e => { e.invKey = ''; e.trk = null; }); NET.dropKey = null; NET.link.ev('roster', i, ents.map(e => [e === me ? cleanName(me_.name) : e.name, e.squad, e.look]), RULES.winRounds, RULES.halfAfter, G.mode, G.dm ? G.dm.goal : 0, G.dm ? G.dm.time : 0); }
function netRoundOut() { ents.forEach(e => { e.trk = null; e.want = null; }); NET.link.ev('round', G.round, G.sides, ents.map(e => [r2(e.x), r2(e.z), r3(e.yaw), r2(e.y), e.sp || 0]), ents.findIndex(e => e.bomb), G.score[0], G.score[1]); }
function netStart() { if (NET.state !== 'lobby' || !NET.link) return; NET.state = 'loading'; if (NET.opts.type === 'comp') { NET.opts.map = drawMap(); NET.opts.diff = 'hard'; } NET.palReady = NET.meReady = false; NET.link.ev('start', NET.opts.map); netSend(); refresh(); setTimeout(() => { if (NET.state !== 'loading') return; if (MAP.id !== NET.opts.map) { loadMap(NET.opts.map); applySettings(false); } pick_.map = NET.opts.map; NET.meReady = true; netBegin(); }, 60); }
function netBegin() { if (NET.state !== 'loading' || !NET.palReady || !NET.meReady) return; const o = NET.opts, vs = o.mode === 'versus'; NET.state = 'match'; netEnter(); startMatch(o.side, o.diff, o.len, { squad: vs ? 1 : 0, name: NET.pal, link: NET.link, eq: NET.eq, bots: vs ? !!o.bots : true }, MODES[o.type] ? o.type : 'bomb'); if (G.mode === 'comp') mapCard(MAP.id, MAPS[MAP.id].about); }
function netEnter() { roll = null; simAt = performance.now(); G.phase = 'freeze'; $('hud').classList.remove('off'); if (PHONE) { touchPlay(); return; } if (locked) { paused = false; $('menu').style.display = 'none'; } else { paused = true; view = 'ready'; showMenu('pause'); } }
const refresh = () => { if (G.phase === 'menu' && view === 'friend') { const a = document.activeElement, id = a && a.id, v = a && a.value; showMenu('main'); if (id && $(id)) { $(id).focus(); $(id).value = v; } } };
const note = s => { NET.note = s; refresh(); };
function netLost(why) { const was = inMatch() && G.phase !== 'end', end = G.phase === 'end'; netLeave(true); if (end) { NET.note = why; return; } if (was) { if (document.exitPointerLock && locked) document.exitPointerLock(); paused = true; closeBuy(); toMain('friend'); } note(why); if (!was) { view = 'friend'; refresh(); } }
function netLeave(quiet) { if (NET.link && !quiet) { NET.link.ev('bye'); for (let i = 0; i < 3; i++) netSend(); } const w = NET.way; setTimeout(() => w && w.close(), quiet ? 0 : 250); ents.forEach(e => { e.net = null; }); Object.assign(NET, { on: false, host: false, client: false, link: null, way: null, state: 'off', flip: 0, note: '', reply: '', long: '' }); me.squad = 0; clearInterval(NET.beat); }
function netSend() { const L = NET.link; if (!L) return; const m = G.phase !== 'menu' && NET.state === 'match'; if (NET.host && m) sendInv(); try { L.send(L.pack(m && G.phase !== 'end' ? (NET.host ? hostState() : myState()) : null)); } catch (e) { /* this one is lost, the next one repeats it */ } }
// a clock that browsers do not slow down when the tab is in the background
const ticker = (() => { try { return new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); } catch (e) { const t = {}; setInterval(() => t.onmessage && t.onmessage(), 33); return t; } })();
let tickN = 0; ticker.onmessage = () => {
    if (!NET.on || !NET.link) return; tickN++; if (document.hidden && NET.state === 'match' && G.phase !== 'end') netSteps(performance.now()); if (!NET.link) return; if (NET.state === 'match' || tickN % 3 === 0) netSend();
    if (performance.now() - NET.link.last > (NET.state === 'loading' ? 30000 : 9000)) netLost(`Lost the connection to ${NET.pal || 'your friend'}`);
};
function linkUp(send, host) { NET.link = new Link(send, (t, ...a) => { const f = (host ? HOST_ON : CLIENT_ON)[t]; if (f) f(...a); }, host ? takeState : takeHost); NET.on = true; NET.host = host; NET.client = !host; NET.pal = ''; if (!host) { const eq = {}; for (const w in bag.eq) { const it = equipped(w); if (it) eq[w] = [it.k, it.w]; } NET.link.ev('hello', NET_VER, cleanName(me_.name), eq, PHONE); } return NET.link; }

// ================================================================ way 1: straight from browser to browser. A free public server only introduces the two
const BROKER = () => window.SZ_BROKER || 'wss://0.peerjs.com/peerjs?key=peerjs', ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], ID_ = c => 'strike-zone-v1-' + c.toLowerCase();
const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
function makePeer(host, up, down) {
    const pc = new RTCPeerConnection({ iceServers: window.SZ_BROKER ? [] : ICE }), dc = pc.createDataChannel('game', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); let link = null;
    dc.onopen = () => { link = up(m => { if (dc.readyState === 'open' && dc.bufferedAmount < 200000) dc.send(JSON.stringify(m)); }); }; dc.onmessage = e => { if (!link || e.data.length > 60000) return; let m; try { m = JSON.parse(e.data); } catch (q) { return; } link.take(m); }; dc.onclose = () => link && down(); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') down(!link); }; return pc;
}
class Direct {
    constructor(host) { this.host = host; this.ws = null; this.pc = null; this.cand = []; this.dead = false; }
    open(id) { return new Promise((ok, no) => { const ws = this.ws = new WebSocket(`${BROKER()}&id=${encodeURIComponent(id)}&token=${Math.random().toString(36).slice(2)}&version=1.5.5`), t = setTimeout(() => no(new Error('slow')), 12000); ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (q) { return; } if (m.type === 'OPEN') { clearTimeout(t); this.beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); ok(); } else if (m.type === 'ID-TAKEN' || m.type === 'ERROR') { clearTimeout(t); no(new Error(m.type)); } else this.signal(m); }; ws.onerror = () => { clearTimeout(t); no(new Error('offline')); }; }); }
    say(type, dst, payload) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, dst, payload })); }
    peer(to) { const c = 'dc_' + to; this.cand = []; this.pc = makePeer(this.host, send => { this.quiet(); return linkUp(send, this.host); }, early => { if (this.dead) return; if (early && !this.host) netLost('Your two networks would not connect directly. Try another Wi-Fi or a phone hotspot, or play on the claude.ai page.'); else if (!early) netLost(`Lost the connection to ${NET.pal || 'your friend'}`); }); this.pc.onicecandidate = e => { if (e.candidate) this.say('CANDIDATE', to, { candidate: e.candidate.toJSON(), type: 'data', connectionId: c }); }; return this.pc; }
    async signal(m) {
        try {
            if (m.type === 'OFFER' && this.host) { if (NET.link) return; if (this.pc) this.pc.close(); const pc = this.peer(m.src); await pc.setRemoteDescription(m.payload.sdp); await pc.setLocalDescription(await pc.createAnswer()); this.say('ANSWER', m.src, { sdp: pc.localDescription.toJSON(), type: 'data', connectionId: m.payload.connectionId }); this.flush(); }
            else if (m.type === 'ANSWER' && this.pc) { this.answered = true; await this.pc.setRemoteDescription(m.payload.sdp); this.flush(); } else if (m.type === 'CANDIDATE' && m.payload) { this.cand.push(m.payload.candidate); this.flush(); } else if (m.type === 'EXPIRE' && !this.host && !this.answered) netLost('No match with that code. Check the code, and that your friend has the lobby open.');
        } catch (e) { console.warn(e); }
    }
    flush() { if (!this.pc || !this.pc.remoteDescription) return; for (const c of this.cand.splice(0)) this.pc.addIceCandidate(c).catch(() => {}); }
    quiet() { clearInterval(this.beat); const w = this.ws; this.ws = null; if (w) setTimeout(() => w.close(), 1500); }
    async create() { for (let i = 0; i < 4; i++) { NET.code = newCode(); try { await this.open(ID_(NET.code)); return; } catch (e) { if (e.message !== 'ID-TAKEN') throw e; } } throw new Error('busy'); }
    async join(code) { await this.open('strike-zone-j-' + newCode() + newCode()); const to = ID_(code), pc = this.peer(to); await pc.setLocalDescription(await pc.createOffer()); this.say('OFFER', to, { sdp: pc.localDescription.toJSON(), type: 'data', connectionId: 'dc_' + newCode(), label: 'game', reliable: false, serialization: 'json' }); setTimeout(() => { if (!this.dead && !NET.link) netLost(this.answered ? 'Your two networks would not connect directly. Try another Wi-Fi or a phone hotspot, or play on the claude.ai page.' : 'No match with that code. Check the code, and that your friend has the lobby open.'); }, 20000); }
    close() { this.dead = true; clearInterval(this.beat); if (this.ws) this.ws.close(); if (this.pc) this.pc.close(); }
}
// way 1 without the public server: you send each other a long code yourselves
const zip = async (s, un) => { const b = un ? Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) : new TextEncoder().encode(s), r = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(un ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw'))).arrayBuffer()); return un ? new TextDecoder().decode(r) : btoa(String.fromCharCode(...r)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); };
const gathered = pc => new Promise(r => { const d = () => r(pc.localDescription.toJSON()); if (pc.iceGatheringState === 'complete') return d(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && d()); setTimeout(d, 4000); });
class ByHand {
    constructor(host) { this.pc = makePeer(host, send => linkUp(send, host), early => { if (!this.dead) netLost(early ? 'Your two networks would not connect directly. Try another Wi-Fi or a phone hotspot.' : `Lost the connection to ${NET.pal || 'your friend'}`); }); }
    async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); return 'SZA' + await zip(JSON.stringify(await gathered(this.pc))); }
    async answer(code) { await this.pc.setRemoteDescription(JSON.parse(await zip(code.slice(3), true))); await this.pc.setLocalDescription(await this.pc.createAnswer()); return 'SZB' + await zip(JSON.stringify(await gathered(this.pc))); }
    async finish(code) { await this.pc.setRemoteDescription(JSON.parse(await zip(code.slice(3), true))); }
    close() { this.dead = true; this.pc.close(); }
}
// ================================================================ way 2: on the claude.ai page, through the page's own live channel
const onClaude = !!(window.claude && window.claude.use); let roomReady = onClaude ? Promise.resolve(window.claude.use('room')).catch(() => null) : null;
class Room {
    constructor(host) { this.host = host; this.to = null; this.n = 0; }
    async enter(code) {
        const room = await Promise.race([roomReady, new Promise(r => setTimeout(() => r(null), 15000))]); if (!room) throw new Error('noroom'); this.r = await room.join('sz-' + code.toLowerCase()); if (this.dead) { this.r.leave(); return; } if (this.host) this.put({ h: 1 });
        this.un = this.r.onPeers(c => { for (const p of [...c.joined, ...c.updated]) if (!p.sameTab) this.hear(p); if (this.link && c.left.some(p => p.peer === this.to)) setTimeout(() => { if (!this.dead && this.link === NET.link && performance.now() - NET.link.last > 3000) netLost(`Lost the connection to ${NET.pal || 'your friend'}`); }, 3500); }, () => { if (!this.dead) netLost('The live channel of this page closed. Reload the page and try again.'); });
    }
    put(x) { this.r.presence(x).catch(() => {}); }
    hear(p) {
        const q = p.presence || {}, m = q.m; if (!this.host && !this.to && q.h === 1) { this.to = p.peer; this.key = newCode(); this.link = linkUp(x => this.put({ m: { to: this.to, k: this.key, d: x } }), false); netSend(); } if (!m || typeof m !== 'object' || !m.d) return;
        if (this.host && !this.to && m.k) { this.to = p.peer; this.key = m.k; this.link = linkUp(x => this.put({ m: { to: this.to, k: this.key, d: x } }), true); } if (p.peer === this.to && m.k === this.key && this.link === NET.link) this.link.take(m.d);
    }
    async create() { NET.code = newCode(); await this.enter(NET.code); }
    async join(code) { await this.enter(code); setTimeout(() => { if (!this.dead && !this.to) netLost('No match with that code. Check the code, and that your friend has the lobby open.'); }, 9000); }
    close() { this.dead = true; if (this.un) this.un(); if (this.r) this.r.leave().catch(() => {}); }
}

// ================================================================ the "Play with a friend" page
const saveNet = () => { store.set('sz-net', NET.opts); if (NET.host && NET.link) NET.link.ev('lobby', cleanName(me_.name), NET.opts); };
function friendHTML() {
    const o = NET.opts, s = NET.state, why = NET.note ? `<p class="warn">${NET.note.replace(/</g, '&lt;')}</p>` : '', seg = (k, L) => `<div class="seg">${L.map(([v, n]) => `<button data-net="opt" data-v2="${k}:${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`, row = (l, c, h = '') => `<div class="row"><label>${l}${h ? `<small>${h}</small>` : ''}</label>${c}</div>`;
    if (s === 'off') return `<section class="play friend"><h2>Play with a friend</h2><p>One of you creates a match and gives the code to the other. ${onClaude ? 'You both need this page open, on a computer or a phone.' : location.protocol === 'https:' ? 'You both open this same link, on a computer or a phone.' : 'You both need this game open.'}</p>${why}${row('Your name', `<input id="nname" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Name" value="${cleanName(me_.name) === 'Friend' ? '' : cleanName(me_.name)}">`)}<button class="go" data-net="create">Create a match</button><div class="or">or join one</div><div class="joinrow"><input id="ncode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code" aria-label="Code from your friend"><button data-net="join">Join</button></div></section>`;
    if (s === 'busy') return `<section class="play friend"><h2>One moment</h2><p>${NET.busy}</p><button data-net="leave">Cancel</button></section>`;
    if (s === 'reply') return `<section class="play friend"><h2>Send this back to your friend</h2><p>Your friend pastes it on their screen. Then you are connected. Keep this page open.</p>${why}<textarea id="nlong" readonly rows="4">${NET.reply}</textarea><div class="acts"><button class="go" data-net="copy">Copy</button><button data-net="leave">Cancel</button></div></section>`;
    if (s === 'loading') return `<section class="play friend"><h2>Starting</h2><p>Waiting until both of you have the map.</p><button data-net="leave">Leave</button></section>`;
    const pal = NET.pal ? `<p class="joined"><b>${NET.pal}</b> is here${NET.palPhone ? ', on a phone' : ''}</p>` : '';
    if (NET.client) { const h = NET.hostOpts || o; return `<section class="play friend"><h2>${NET.pal ? `${NET.pal}'s match` : 'Connected'}</h2>${why}<p>${h.mode === 'together' ? 'You two together against bots' : h.bots ? 'Against each other, each with bots' : '1 against 1'} on ${h.type === 'comp' ? 'a random map' : (MAPS[h.map] || MAPS.sahil).name}. ${h.type === 'dm' ? `Deathmatch, first to ${(DEATHMATCH[h.len] || DEATHMATCH.normal)[h.mode === 'together' || h.bots ? 'goal' : 'duel']} kills` : `${h.type === 'comp' ? 'Competitive, hard bots' : 'Bomb defusal'}, first to ${(MATCHES[h.len] || MATCHES.normal).win} rounds`}.</p><p class="joined">Waiting for ${NET.pal || 'your friend'} to press start</p><button data-net="leave">Leave</button></section>`; }
    const LONG = `<div class="long"><p>1. Send this long code to your friend, for example by chat. They paste it where the code goes and get one back.</p><textarea id="nlong" readonly rows="3">${NET.long}</textarea><button data-net="copy">Copy</button><p>2. Paste the code you got back here.</p><div class="joinrow"><input id="nback" autocomplete="off" placeholder="Code you got back"><button data-net="back">Connect</button></div></div>`, T = o.mode === 'together'; return `<section class="play friend">${s === 'wait' && NET.long ? `<h2>Connect with a long code</h2>${why}${LONG}` : s === 'wait' ? `<h2>Your code</h2><div class="code">${NET.code || ''}</div><p>Tell it to your friend. They open the game, choose "Play with a friend" and type it in.</p>` : `<h2>Your match</h2>${pal}`}${NET.long && s === 'wait' ? '' : why}${row('Mode', seg('type', Object.entries(MODES)))}${row('Teams', seg('mode', [['versus', 'Against each other'], ['together', 'Together']]))}${T ? '' : row('Bots', seg('bots', [[0, 'None, 1v1'], [1, 'Full teams']]))}${o.type === 'comp' ? '' : T || o.bots ? row('Bot level', seg('diff', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.label]))) : ''}${o.type === 'comp' ? row('Map', '<em class="rnd">Random</em>', T || o.bots ? 'Drawn when you start. Bots are on hard' : 'Drawn when you start') : row('Map', seg('map', Object.entries(MAPS).map(([k, M]) => [k, M.name])))}${row('You start as', seg('side', [['T', 'Terrorist'], ['CT', 'Counter-Terrorist']]))}${row('Match', seg('len', Object.entries(MATCHES).map(([k, d]) => [k, d.label])), o.type === 'dm' ? `First to ${DEATHMATCH[o.len][T || o.bots ? 'goal' : 'duel']} kills` : `First to ${MATCHES[o.len].win} rounds`)}<button class="go" data-net="start" ${s === 'lobby' ? '' : 'disabled'}>${s === 'lobby' ? 'Start match' : 'Waiting for your friend'}</button><div class="acts"><button data-net="leave">Leave</button>${s === 'wait' && !onClaude && !NET.long ? '<button data-net="long">Code does not work?</button>' : ''}</div></section>`;
}
async function netClick(a, v) {
    if (a === 'leave') { netLeave(); refresh(); return; } if (a === 'start') return netStart(); if (a === 'opt') { const [k, x] = v.split(':'); NET.opts[k] = k === 'bots' ? +x : x; saveNet(); refresh(); return; }
    if (a === 'copy') { const t = $('nlong'); t.select(); try { await navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } const b = t.parentNode.querySelector('[data-net=copy]'); if (b) b.textContent = 'Copied'; return; }
    const busy_ = t => { NET.state = 'busy'; NET.busy = t; NET.note = ''; refresh(); }, name = $('nname'); if (name) { me_.name = name.value; store.set('sz-name', me_); }
    if (a === 'create') { busy_('Opening your lobby.'); const w = NET.way = onClaude ? new Room(true) : new Direct(true); NET.host = true; NET.pal = ''; try { await w.create(); if (NET.way !== w) return; if (NET.state === 'busy') NET.state = 'wait'; refresh(); } catch (e) { if (NET.way !== w) return; if (onClaude) { netLost('Playing together does not work in this view of the page. Sign in to claude.ai and open the page there.'); return; } NET.state = 'wait'; NET.code = 'offline'; NET.note = 'The free server that makes short codes did not answer. You can still connect with a long code.'; refresh(); netClick('long'); } return; }
    if (a === 'join') {
        const c = $('ncode').value.replace(/\s+/g, ''); if (/^SZA/.test(c)) { busy_('Reading the code.'); const w = NET.way = new ByHand(false); try { NET.reply = await w.answer(c); NET.state = 'reply'; refresh(); } catch (e) { netLost('That long code is not complete. Copy all of it and try again.'); } return; }
        if (!/^[a-z0-9]{5}$/i.test(c)) { note('A code has 5 letters or numbers.'); return; } busy_('Looking for your friend.'); const w = NET.way = onClaude ? new Room(false) : new Direct(false); try { await w.join(c); } catch (e) { if (NET.way === w) netLost(onClaude ? 'Playing together does not work in this view of the page. Sign in to claude.ai and open the page there.' : 'The free server for short codes did not answer. Ask your friend for a long code instead.'); } return;
    }
    if (a === 'long') { NET.long = 'Making the code'; const old = NET.way, w = new ByHand(true); if (old) old.close(); NET.way = w; NET.long = await w.offer(); if (NET.way !== w) return; NET.state = 'wait'; refresh(); return; }
    if (a === 'back') { try { await NET.way.finish($('nback').value.replace(/\s+/g, '')); note('Connecting.'); } catch (e) { note('That code is not complete. Copy all of it and try again.'); } }
}
$('menu').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ncode') netClick('join'); if (e.key === 'Enter' && e.target.id === 'nback') netClick('back'); if (e.target.matches('input,textarea')) e.stopPropagation(); });
addEventListener('pagehide', () => { if (NET.on) netLeave(); });
