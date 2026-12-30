// STRIKE ZONE — playing with friends, up to ten people. One device hosts: it runs the bots, the rounds, the bomb and the money.
// The others follow: each moves and shoots for itself (so nothing feels late) and tells the host what it hit.
'use strict';
const NET_VER = 10, MAXP = 10, NET = { links: [], on: false, host: false, client: false, ghost: false, link: null, way: null, pal: '', code: '', state: 'off', note: '', palReady: false, flip: 0, nid: 0, opts: store.get('sz-net', { type: 'bomb', mode: 'versus', bots: 0, map: 'sahil', side: 'T', len: 'normal', diff: 'normal' }) };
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
        while (this.out.length && this.out[0][0] <= m.a) this.out.shift(); for (const q of m.e) if (q[0] === this.got + 1) { this.got++; try { this.on(...q.slice(1)); } catch (e) { console.error(e); } } if (m.s && !this.gone) this.state(m.s, m.t / 1000);
    }
    // the moment of the other side's clock that we show now: a little in the past, so there is always a next position to move to
    get clock() { return performance.now() / 1000 - this.off - clamp(.05 + this.jit * 2.2, .07, .28); }
}
// the host talks to everybody, or to everybody but one
const netAll = (...a) => { for (const L of NET.links) if (L.in) L.ev(...a); }, netOthers = (but, ...a) => { for (const L of NET.links) if (L.in && L !== but) L.ev(...a); };
const humans = () => 1 + NET.links.filter(L => L.pal).length;
// who has not been heard from for a while, or nothing
const quietOnes = () => { const n = performance.now(); return NET.client ? (NET.link && n - NET.link.last > 1300 ? NET.pal : '') : NET.links.filter(L => L.ent && n - L.last > 1300).map(L => L.pal).join(', '); };

// ================================================================ smooth movement of people whose positions come over the network
function trackPush(e, t, p) { const T = e.trk || (e.trk = []); if (T.length && t <= T[T.length - 1][0]) return; T.push([t, ...p]); if (T.length > 40) T.shift(); }
function trackMove(e, dt) {
    const T = e.trk; if (!T || !T.length) return; const L_ = NET.client ? NET.link : e.net; if (!L_) return; const t = L_.clock; while (T.length > 2 && T[1][0] <= t) T.shift(); const a = T[0], b = T[1] || a, k = b === a ? 0 : clamp((t - a[0]) / (b[0] - a[0]), 0, 1.25), L = i => a[i] + (b[i] - a[i]) * k, x = L(1), y = L(2), z = L(3), far = Math.hypot(x - e.x, z - e.z) > 3;
    const vx = far ? 0 : (x - e.x) / Math.max(dt, .004), vz = far ? 0 : (z - e.z) / Math.max(dt, .004), s = 1 - Math.exp(-dt * 14); e.vx += (vx - e.vx) * s; e.vz += (vz - e.vz) * s; e.x = x; e.y = y; e.z = z; e.yaw = a[4] + angDiff(b[4], a[4]) * k; e.pitch = L(5); e.cr = clamp(L(6), 0, 1);
    const v = Math.hypot(e.vx, e.vz); if (e.onGround && !far) { e.step += v * dt; strideOf(e, v > 3); }
}
// runs every step, on both devices
function netPeople(dt) {
    for (const e of ents) {
        if (e === me || !(NET.client || e.net)) continue; if (e.dead) { e.work = null; continue; } trackMove(e, dt); e.cool = Math.max(-1, e.cool - dt); e.muzzle -= dt; e.draw = Math.max(0, (e.draw || 0) - dt); e.blind = Math.max(0, e.blind - dt); e.thr = Math.max(0, e.thr - dt); e.hitFlash -= dt; e.punchP *= Math.exp(-dt * 9); e.punchY *= Math.exp(-dt * 9);
        if (e.net) { const u = e.want || {}; if ((u.use) && canDefuse(e)) workOn(e, 'defuse', dt); else if ((u.use || u.arm) && canPlant(e)) workOn(e, 'plant', dt); else e.work = null; if (G.phase === 'over') continue; }
    }
    NET.spotT = (NET.spotT || 0) - dt; if (NET.spotT <= 0) { NET.spotT = .2; const F = basis(me.yaw, 0).f; if (NET.client && !me.dead) for (const e of ents) if (!e.dead && e.squad !== me.squad && (e.x - me.x) * F[0] + (e.z - me.z) * F[2] > 0 && canSee(me, e)) e.spotted = time; }
    if (NET.client) for (const e of ents) if (e !== me && e.squad === me.squad && !e.dead && NET.spotT === .2) for (const o of ents) if (!o.dead && o.squad !== me.squad && flat(o, e) < 40) { const f = basis(e.yaw, 0).f; if ((o.x - e.x) * f[0] + (o.z - e.z) * f[2] > 0 && canSee(e, o)) o.spotted = time; }
}
// the game keeps its real speed online, also on a slow device or in a hidden tab
let simAt = 0; function netSteps(now) { let r = clamp((now - simAt) / 1000, 0, .6); simAt = now; while (r > .001 && G.phase !== 'end' && NET.on) { const d = Math.min(.05, r); update(d); r -= d; } }

// ================================================================ what is sent about each other all the time
const gunState = g => g ? [g.u || (g.u = ++NET.nid), g.ammo, g.reserve] : 0;
function myState() { return [G.round, r2(me.x), r2(me.y), r2(me.z), r3(angDiff(me.yaw, 0)), r3(me.pitch), r2(me.cr), (me.onGround ? 1 : 0) + (act.use && G.phase === 'live' ? 2 : 0) + (me.slot === 'bomb' && act.fire && !buyOpen ? 4 : 0) + (me.pin ? 8 : 0) + (me.zoom ? 16 : 0), SLOTS.indexOf(me.slot), NIDS.indexOf(me.nade), r2(Math.max(0, me.reload)), gunState(me.guns.primary), gunState(me.guns.pistol), gunState(me.guns.zeus), me.sp || 0]; }
function takeState(s, t) {   // host: what the friend's device says about the friend
    const e = this.ent; if (!e || !Array.isArray(s) || s[0] !== G.round || s[14] !== (e.sp || 0) || e.dead || !s.every((v, i) => i > 10 || Number.isFinite(v))) return; trackPush(e, t, [clamp(s[1], -48, 48), clamp(s[2], -1, 20), clamp(s[3], -44, 44), s[4], clamp(s[5], -1.55, 1.55), s[6]]); const f = s[7]; e.onGround = !!(f & 1); e.want = { use: !!(f & 2), arm: !!(f & 4) }; e.pin = f & 8 ? 1 : 0; e.zoom = f & 16 ? 1 : 0; e.reload = s[10] || 0;
    ['primary', 'pistol', 'zeus'].forEach((k, i) => { const g = e.guns[k], q = s[11 + i]; if (g && q && g.u === q[0]) { g.ammo = clamp(q[1] | 0, 0, 300); g.reserve = clamp(q[2] | 0, 0, 500); } }); setSlot(e, SLOTS[s[8]], NIDS[s[9]]);
}
function setSlot(e, slot, nade) { if (slot === 'nade' && nade) { e.slot = 'nade'; if (e.nade !== nade) e.draw = .3; e.nade = nade; return; } if (slot === 'bomb' ? !e.bomb : !e.guns[slot]) slot = 'knife'; if (slot !== e.slot) e.draw = .3; e.slot = slot; }
const personState = e => [r2(e.x), r2(e.y), r2(e.z), r3(angDiff(e.yaw, 0)), r3(e.pitch), r2(e.cr || 0), (e.onGround ? 1 : 0) + (e.bomb ? 2 : 0) + (e.helmet ? 4 : 0) + (e.kit ? 8 : 0) + (e.pin ? 16 : 0) + (e.dead ? 32 : 0), Math.max(0, Math.ceil(e.hp)), Math.ceil(e.armor), e.money, SLOTS.indexOf(e.slot), NIDS.indexOf(e.nade), r2(Math.max(0, e.reload)), e.work ? (e.work.kind === 'plant' ? 1 : -1) * Math.round(e.work.t / e.work.need * 100 + 1) : 0];
const hostState = () => [G.round, PHASES.indexOf(G.phase), r2(G.t), r2(G.clock), G.bomb ? r2(G.bomb.t) : 0, ents.map(personState), G.score];
function takeHost(s, t) {   // friend: what the host says about everybody
    if (!inMatch() || !Array.isArray(s) || s[0] !== G.round || !Array.isArray(s[5]) || s[5].length !== ents.length) return; const ph = PHASES[s[1]]; if (G.phase === 'freeze' && ph === 'live') { G.phase = 'live'; Sound.play('go'); } if (ph === G.phase && Math.abs(G.t - s[2]) > .3) G.t = s[2]; if (Math.abs(G.clock - s[3]) > (MAP.train ? .12 : .3)) G.clock = s[3]; if (G.bomb && Math.abs(G.bomb.t - s[4]) > .3) G.bomb.t = s[4]; if (isDM() && !isFFA() && Array.isArray(s[6])) G.score = NET.flip ? [s[6][1] | 0, s[6][0] | 0] : [s[6][0] | 0, s[6][1] | 0];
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
    ents.forEach((e, i) => { const v = packInv(e), key = JSON.stringify([v[0].map(q => q && [q[0], q[4]]), v[1], v[2], v[3]]); if (key !== e.invKey) { e.invKey = key; netAll('inv', i, v); } });
    const D = drops.map(d => [d.u || (d.u = ++NET.nid), d.kind, packGun(d.gun), r2(d.x), r2(d.z), r2(d.floor), r2(d.yaw)]), k = D.map(d => d[0]).join(); if (k !== NET.dropKey) { NET.dropKey = k; netAll('drops', D); }
}
function takeInv(i, v) {
    const e = ents[i]; if (!e || !Array.isArray(v)) return; const mine = e === me; let got = null; SLOTS.slice(0, 4).forEach((k, n) => { const q = v[0][n], old = e.guns[k]; if (!q) { if (k !== 'knife') e.guns[k] = null; return; } if (old && old.u === q[0]) return; e.guns[k] = unpackGun(q, mine) || (k === 'knife' ? newGun('knife') : null); if (k === 'primary' || (k === 'pistol' && !v[0][0])) got = k; });
    if (!mine) { e.nades = v[1].filter(n => NADES[n]); if (SLOTS.indexOf(e.slot) < 4 && !e.guns[e.slot]) e.slot = 'knife'; return; }
    if (v[2] === (me.threw || 0)) me.nades = v[1].filter(n => NADES[n]); if (v[3]) me.bought = v[3]; if (me.slot === 'nade' && !me.nades.includes(me.nade)) { me.nade = me.nades[0] || null; if (!me.nade) { me.slot = 'knife'; switchTo(me, bestSlot(me)); } }
    if (SLOTS.indexOf(me.slot) < 4 && !me.guns[me.slot]) { me.slot = 'knife'; me.reload = 0; me.zoom = 0; switchTo(me, bestSlot(me)); } else if (got && !me.dead && (got === 'primary' || me.slot === 'knife')) { me.slot = 'knife'; switchTo(me, got); } if (got && G.phase === 'live') Sound.play('pickup'); if (buyOpen) drawBuy();
}
function takeDrops(L) { const old = new Map(drops.map(d => [d.u, d])); drops = L.filter(q => q[1] === 'bomb' || q[1] === 'kit' || q[1] === 'gun' && WEAPONS[q[2] && q[2][1]]).map(q => old.get(q[0]) || { u: q[0], kind: q[1], gun: q[1] === 'gun' ? unpackGun(q[2]) : null, x: +q[3], z: +q[4], floor: +q[5], y: +q[5] + 1, yaw: +q[6], wait: 0 }); }

// ================================================================ shots, hits and grenades
function netShot(e, yaw, pitch, spread) { if (!NET.on || G.phase === 'menu') return; if (NET.host) netAll('shot', ents.indexOf(e), r3(yaw), r3(pitch), SLOTS.indexOf(e.slot), r3(spread)); else if (e === me && NET.link) NET.link.ev('shot', r3(yaw), r3(pitch), SLOTS.indexOf(e.slot), r3(spread)); }
function showShot(e, yaw, pitch, slot, spread) {   // the other side fired: same noise, flash, tracer and marks, but no damage
    if (!e || e.dead || !e.guns[SLOTS[slot]]) return; const o = [e.yaw, e.pitch, e.punchP, e.punchY, e.slot]; e.yaw = +yaw; e.pitch = +pitch; e.punchP = e.punchY = 0; e.slot = SLOTS[slot]; NET.ghost = true; try { shoot(e, +spread || 0); } finally { NET.ghost = false; [e.yaw, e.pitch, e.punchP, e.punchY] = o; } const W = WEAPONS[e.guns[SLOTS[slot]].id]; e.cool = 60 / W.rpm; e.punchP += W.kick * DEG * .5; if (e.bought && e.bought[W.slot]) e.bought[W.slot].used = true;
}
function netClaim(t, d, by, o) { if (by !== me || t.dead || G.phase !== 'live' || !['head', 'body', 'leg'].includes(o.zone)) return false; NET.link.ev('hit', G.round, ents.indexOf(t), r2(d), o.zone, o.wid, r2(o.ap || .6), (o.smoke ? 1 : 0) + (o.noscope ? 2 : 0) + (o.wall ? 4 : 0) + (o.blind ? 8 : 0), o.dir.map(r2)); t.hitFlash = .1; if (t.an) { t.an.flinch = .7; t.an.side = Math.random() < .5 ? -1 : 1; } return true; }
const flagsOf = f => ({ smoke: !!(f & 1), noscope: !!(f & 2), wall: !!(f & 4), blind: !!(f & 8) });
function netThrew(e, id, p, v) { if (!NET.on) return 0; const nid = (NET.host ? 'h' : 'c' + ents.indexOf(me) + '_') + (++NET.nid); if (NET.host) netAll('nade', nid, ents.indexOf(e), id, p.map(r2), v.map(r2)); else if (e === me) { me.threw = (me.threw || 0) + 1; NET.link.ev('nade', nid, id, p.map(r2), v.map(r2)); } return nid; }

// ================================================================ messages the host understands
const HOST_ON = {
    chat(t, all) { const e = this.ent; if (!e || typeof t !== 'string' || NET.state !== 'match' || performance.now() - (this.chatT || -9e9) < 500) return; this.chatT = performance.now(); personSays(e, t, !!all); },
    // somebody changed skins during the match
    dress(eq, wear) { this.eq = cleanEq(eq); this.wear = cleanWear(wear); const e = this.ent; if (!e || e.net !== this) return; e.eq = this.eq; e.wear = this.wear; for (const g of Object.values(e.guns)) if (g) { const q = e.eq[g.id]; g.skin = q ? { k: q[0], w: q[1] } : null; } netOthers(this, 'dressed', ents.indexOf(e), e.wear); },
    hello(ver, name, eq, phone, wear) {
        if (ver !== NET_VER) { this.ev('no', 'You have different versions of the game. Everybody needs the newest one.'); this.bad = true; note('Somebody with another version of the game tried to join. Everybody needs the newest file or page.'); return; } if (humans() >= MAXP) { this.ev('no', 'This match is full.'); this.bad = true; return; }
        const used = [cleanName(me_.name), ...NET.links.map(L => L.pal)]; let n = cleanName(name), k = 2; while (used.includes(n)) n = cleanName(name).slice(0, 12) + ' ' + k++; this.pal = n; this.phone = !!phone; this.eq = cleanEq(eq); this.wear = cleanWear(wear);
        const T = [0, 1].map(q => (q ? 0 : 1) + NET.links.filter(L => L !== this && L.pal && L.team === q).length); this.team = NET.opts.mode === 'together' ? (T[0] < 5 ? 0 : 1) : T[1] < T[0] ? 1 : 0; NET.pal = NET.links.filter(L => L.pal).map(L => L.pal).join(', '); if (NET.state === 'wait' || NET.state === 'busy') { NET.state = 'lobby'; NET.note = ''; } this.in = true; NET.long = ''; Sound.play('pickup'); netLobby();
        if (NET.state === 'match' || NET.state === 'loading') this.ev('start', MAP.id === NET.opts.map || NET.state === 'match' ? MAP.id : NET.opts.map); refresh();
    },
    ready() { this.ready = true; if (NET.state === 'match') { this.waiting = true; this.ev('soon', isDM()); if (isDM() && G.phase === 'live') netAdmit(this); } else netBegin(); },
    shot(...a) { if (!this.ent) return; showShot(this.ent, ...a); netOthers(this, 'shot', ents.indexOf(this.ent), ...a); },
    hit(round, i, d, zone, wid, ap, f, dir) { const e = this.ent, t = ents[i]; if (round !== G.round || G.phase !== 'live' || !t || t.dead || !e || (e.dead && e.deadT > .25) || !WEAPONS[wid] || !['head', 'body', 'leg'].includes(zone) || !(d > 0 && d <= 500) || t.squad === e.squad) return; hurt(t, d, e, { zone, wid, ap: clamp(+ap, 0, 1), dir: Array.isArray(dir) && dir.length === 3 && dir.every(Number.isFinite) ? dir : null, ...flagsOf(f) }); },
    buy(id) { const e = this.ent; if (e && ITEM(id)) buy(e, id); }, sell(id) { const e = this.ent; if (e && ITEM(id)) refund(e, id); },
    take(u) { const e = this.ent, d = drops.find(q => q.u === u && q.kind === 'gun'); if (e && !e.dead && d && flat(d, e) < 2.6) takeGun(e, d); },
    drop(s) { const e = this.ent; if (!e || e.dead) return; if (s === 'bomb') dropBomb(e, true); else if (['primary', 'pistol', 'zeus'].includes(s)) dropGun(e, s, true); },
    nade(nid, id, p, v) { const e = this.ent; if (!e) return; nid = String(nid).slice(0, 16); e.threw = (e.threw || 0) + 1; const i = e.nades.indexOf(id); if (i < 0 || !NADES[id] || ![...p, ...v].every(Number.isFinite)) return; e.nades.splice(i, 1); delete e.bought['n' + id]; netOthers(this, 'nade', nid, ents.indexOf(e), id, p.slice(0, 3), v.slice(0, 3)); flying.push({ nid, id, by: e, side: side(e), p: p.slice(0, 3), v: v.slice(0, 3), t: 0, spin: rnd(6), still: 0 }); e.thr = .35; Sound.at('throw', e); if (e.squad === me.squad && flat(e, me) < 30) log(`<i>${e.name}: ${NADES[id].name.toLowerCase()} out</i>`); },
    bye() { netDrop(this, true); },
};
// ================================================================ messages the friend's device understands
const sq = i => i ^ NET.flip;   // the host counts his own team as 0; here your own team is always 0
const CLIENT_ON = {
    chat(i, t, all) { const e = ents[i]; if (e && e !== me && typeof t === 'string') showLine(e, t.slice(0, 160), !!all); },
    lobby(name, opts, who) { NET.pal = cleanName(name); if (NET.state !== 'match' && NET.state !== 'loading') NET.state = 'lobby'; if (opts && MAPS[opts.map]) NET.hostOpts = opts; NET.who = Array.isArray(who) ? who.slice(0, MAXP).map(q => [cleanName(q[0]), q[1] | 0, q[2] | 0]) : []; NET.note = ''; refresh(); if (view !== 'friend' && G.phase === 'menu' && !roll) { view = 'friend'; refresh(); } },
    soon(dm) { NET.soon = dm ? 'Getting you into the match.' : 'The match is already running. You join at the start of the next round.'; refresh(); },
    dressed(i, wear) { const e = ents[i]; if (e && e !== me) e.wear = cleanWear(wear); },
    swap(i, name, look, wear, q) { let e = ents[i]; if (!e && i === ents.length) { e = mkEnt(cleanName(name), sq(q | 0), look | 0); ents.push(e); if (isFFA() && !G.sides[e.squad]) G.sides[e.squad] = e.squad % 2 ? other(G.sides[0]) : G.sides[0]; } if (!e || e === me) return; e.name = cleanName(name); e.look = look | 0; e.wear = cleanWear(wear); e.trk = null; e.kills = e.deaths = e.heads = e.assists = e.lvl = 0; log(`${tag(e)} joined`); },
    gone(i, name) { const e = ents[i]; if (!e || e === me) return; log(`<i>${e.name} left. A bot plays on</i>`); e.name = cleanName(name); e.wear = null; },
    zone(x, y, z) { if ([x, y, z].every(Number.isFinite)) zoneSet(x, y, z); },
    no(why) { netLost(String(why).slice(0, 120)); },
    start(map) { if (!MAPS[map]) return; NET.state = 'loading'; toMain('friend'); setTimeout(() => { if (MAP.id !== map) { loadMap(map); applySettings(false); } pick_.map = map; if (NET.link) NET.link.ev('ready'); }, 60); },
    roster(you, list, win, half, mode, goal, secs, len) {
        G.mode = MODES[mode] ? mode : 'bomb'; G.zone = null; G.dm = isDM() ? { goal: goal | 0, time: secs | 0, len: LADDER[len] ? len : 'normal' } : null; NET.flip = isFFA() ? 0 : list[you][1]; RULES.winRounds = win | 0; RULES.halfAfter = half | 0; const joining = NET.state !== 'match'; ents = list.map((q, i) => { const e = i === you ? me : mkEnt(cleanName(q[0]), 0, q[2] | 0); e.squad = sq(q[1]); if (e !== me) e.wear = cleanWear(q[3]); [e.kills, e.deaths, e.heads, e.assists, e.lvl] = (q[4] || []).concat(0, 0, 0, 0, 0).slice(0, 5).map(v => v | 0); e.money = MONEY.start; e.dead = true; e.trk = null; e.sp = 0; return e; }); bots = []; me.threw = 0; me.guns.primary = null; G.sides = ['', '']; if (!joining) return;
        earned = { coins: 0, kills: 0, drops: [] }; feed.length = 0; chat.length = chatQ.length = 0; G.round = 0; G.score = [0, 0]; NET.state = 'match'; NET.soon = ''; netEnter(); if (G.mode === 'comp') mapCard(MAP.id, MAPS[MAP.id].about);
    },
    round(n, sides, pos, bomb, s0, s1) {
        const S = isFFA() ? sides.map(q => q === 'T' ? 'T' : 'CT') : [sides[sq(0)], sides[sq(1)]], half = n > 1 && G.sides[0] && S[0] !== G.sides[0]; G.round = n; G.sides = S; G.score = NET.flip ? [s1, s0] : [s0, s1]; if (isFFA()) ffaScore(); G.phase = 'freeze'; G.t = RULES.freeze; G.clock = 0; G.bomb = null; G.last = null; drops = []; fx = []; shells = []; lightsFx = []; flying = []; smokes = []; fires.forEach(f => f.stop && f.stop()); fires = []; decoys = []; spec = null; hurtFrom = null; clearDecals(); $('banner').className = '';
        ents.forEach((e, i) => { const p = pos[i], fresh = e.dead; resetPerson(e, p[0], p[1], p[2]); e.y = +p[3] || 0; e.sp = p[4] | 0; e.bomb = i === bomb; for (const g of Object.values(e.guns)) if (g) { g.ammo = WEAPONS[g.id].mag || 0; g.reserve = WEAPONS[g.id].reserve || 0; } if (fresh) { e.guns.primary = null; e.nades = []; e.nade = null; } e.slot = bestSlot(e); });
        if (isDM()) { G.phase = 'live'; G.t = G.dm.time; announce(MODES[G.mode], startLine()); Sound.play('go'); return; }
        if (half) announce('Halftime: teams switched sides', `You are now a ${side(me) === 'T' ? 'Terrorist' : 'Counter-Terrorist'}. Money is back to $${MONEY.start}.`); else announce(`Round ${n}`, me.bomb ? 'You have the bomb. Plant it at A or B.' : side(me) === 'T' ? 'Help your team plant the bomb at A or B' : 'Stop the bomb from being planted at A or B'); Sound.play('round');
    },
    spawn(i, px, y, z, yaw, sp) { const e = ents[i]; if (!e || ![px, y, z, yaw].every(Number.isFinite)) return; resetPerson(e, px, z, yaw); e.y = y; e.sp = sp | 0; e.slot = bestSlot(e); if (e === me) { spec = null; hurtFrom = null; } },
    dmover(a, b, w) { if (!isFFA()) G.score = NET.flip ? [b | 0, a | 0] : [a | 0, b | 0]; if (ents[w]) G.dm.winner = ents[w]; dmOver(); },
    inv: takeInv, drops: takeDrops,
    shot(i, ...a) { if (ents[i] !== me) showShot(ents[i], ...a); },
    nade(nid, i, id, p, v) { const e = ents[i]; if (!e || e === me || !NADES[id]) return; flying.push({ nid, id, by: e, side: side(e), p, v, t: 0, spin: rnd(6), still: 0 }); e.thr = .35; Sound.at('throw', e); if (e.squad === 0 && flat(e, me) < 30) log(`<i>${e.name}: ${NADES[id].name.toLowerCase()} out</i>`); },
    boom(nid, id, p, i) { const k = flying.findIndex(n => n.nid === nid); if (k >= 0) flying.splice(k, 1); const by = ents[i] || me, f = { he: heBang, flash: flashBang, smoke: smokePop, molotov: fireStart, incend: fireStart, decoy: decoyStart }[id]; if (f) f({ id, p, by, side: side(by), v: [0, 0, 0] }); },
    ouch(d, from, zone) { if (me.dead) return; dmgT = .45; $('dmg').style.opacity = clamp(d / 45, .3, 1); if (zone !== 'fire' || Math.random() < .3) Sound.play('ouch'); if (from) hurtFrom = { x: from[0], z: from[1], t: 1.1 }; me.hitFlash = .1; },
    kill(t, by, wid, zone, dir, f, as, af) { if (ents[t] && !ents[t].dead && (ITEM(wid) || wid === 'bomb')) kill(ents[t], ents[by] || null, { wid, zone, dir: dir || null, ...flagsOf(f), as: ents[as] ? { e: ents[as], flash: !!af } : null }); },
    plant(i, x, y, z, site) { if (ents[i]) planted(ents[i], x, y, z, site === 'A' ? 'A' : 'B'); }, defuse(i) { if (ents[i] && G.bomb) defused(ents[i]); }, explode() { if (G.bomb) explode(); },
    over(winner, why, winPay, lossPay, s0, s1) { G.phase = 'over'; G.t = RULES.endPause; closeBuy(); ents.forEach(e => { e.work = null; }); G.score = NET.flip ? [s1, s0] : [s0, s1]; const w = G.sides.indexOf(winner); G.last = { winner, why, pay: w === 0 ? winPay : lossPay, won: w === 0 }; roundOver(winner, why, w); },
    end() { endMatch(); NET.state = 'lobby'; }, bye() { netLost(`${NET.pal} closed the match`); },
};
function netRoundTick(dt) { G.clock += dt; if (G.mode === 'zone' && G.phase === 'live') zoneTick(dt); G.t = Math.max(0, G.t - dt); const b = G.bomb; if (b && G.phase === 'live') { b.t -= dt; b.beep -= dt; if (b.beep <= 0) { b.beep = clamp(b.t / RULES.bombTime, .1, 1); b.lit = .12; Sound.at('beep', b); } b.lit -= dt; } }

// ================================================================ starting, stopping
const cleanEq = eq => { const o = {}; if (eq && typeof eq === 'object') for (const w in eq) if (WEAPONS[w] && Array.isArray(eq[w]) && SKINS[eq[w][0]] && SKINS[eq[w][0]].w === w) o[w] = [eq[w][0], clamp(+eq[w][1] || 0, 0, 1)]; return o; };
const myEq = () => { const eq = {}; for (const w in bag.eq) { const it = equipped(w); if (it) eq[w] = [it.k, it.w]; } return eq; };
const cleanWear = w => { const o = {}; if (w && Array.isArray(w.g) && SKINS[w.g[0]] && SKINS[w.g[0]].w === 'glove') o.g = [w.g[0], clamp(+w.g[1] || 0, 0, 1)]; for (const k of ['T', 'CT']) if (w && AGENT[w[k]] && AGENT[w[k]].side === k) o[k] = w[k]; return o; };
const rosterList = () => ents.map(e => [e === me ? cleanName(me_.name) : e.name, e.squad, e.look, e === me ? myWear() : e.wear || 0, [e.kills, e.deaths, e.heads, e.assists | 0, e.lvl | 0]]);
function netRoster(only) { ents.forEach(e => { e.invKey = ''; if (!only) e.trk = null; }); NET.dropKey = null; const list = rosterList(); for (const L of only ? [only] : NET.links) if (L.ent && L.in) L.ev('roster', ents.indexOf(L.ent), list, RULES.winRounds, RULES.halfAfter, G.mode, G.dm ? G.dm.goal : 0, G.dm ? G.dm.time : 0, G.dm ? G.dm.len : 0); }
const roundMsg = () => ['round', G.round, G.sides, ents.map(e => [r2(e.x), r2(e.z), r3(e.yaw), r2(e.y), e.sp || 0]), ents.findIndex(e => e.bomb), G.score[0], G.score[1]];
function netRoundOut() { ents.forEach(e => { e.trk = null; e.want = null; }); netAll(...roundMsg()); }
const palsIn = () => NET.links.filter(L => L.pal && L.in);
function netStart() { if (NET.state !== 'lobby' || !palsIn().length) return; NET.state = 'loading'; if (NET.opts.type === 'comp') { NET.opts.map = drawMap(); NET.opts.diff = 'hard'; } NET.meReady = false; for (const L of NET.links) L.ready = false; netAll('start', NET.opts.map); netSend(); refresh(); clearTimeout(NET.slow); NET.slow = setTimeout(() => netBegin(true), 25000); setTimeout(() => { if (NET.state !== 'loading') return; if (MAP.id !== NET.opts.map) { loadMap(NET.opts.map); applySettings(false); } pick_.map = NET.opts.map; NET.meReady = true; netBegin(); }, 60); }
// starts once everybody has the map; anybody slower than 25 seconds comes in later
function netBegin(now) { const P = palsIn(); if (NET.state !== 'loading' || !NET.meReady || !P.some(L => L.ready) || (!now && !P.every(L => L.ready))) return; const o = NET.opts, go = P.filter(L => L.ready), one = o.type !== 'dm' && !go.some(L => L.team === 1); NET.state = 'match'; netEnter(); startMatch(o.side, o.diff, o.len, { links: go, bots: one || !!o.bots }, MODES[o.type] ? o.type : 'bomb'); if (G.mode === 'comp') mapCard(MAP.id, MAPS[MAP.id].about); }
// somebody new gets the place of a bot, or a place of their own
function netAdmit(L) {
    const n = q => ents.filter(e => e.squad === q && (e === me || e.net)).length, q = L.team !== undefined && n(L.team) < 5 ? L.team : n(0) <= n(1) ? 0 : 1; let e = isFFA() ? bots[0] : bots.find(b => b.squad === q); L.waiting = false; if (!e) { e = mkEnt('', isFFA() ? ents.length : q, 3); if (isFFA()) G.sides.push(ents.length % 2 ? other(G.sides[0]) : G.sides[0]); ents.push(e); } else bots.splice(bots.indexOf(e), 1);
    Object.assign(e, { name: L.pal, net: L, eq: L.eq, wear: L.wear, trk: null, want: null, load: null, tgt: null, kills: 0, deaths: 0, heads: 0, assists: 0, lvl: 0, threw: 0, money: Math.max(e.money, MONEY.start) }); L.ent = e; netOthers(L, 'swap', ents.indexOf(e), e.name, e.look, e.wear, e.squad); netRoster(L); log(`${tag(e)} joined`); if (isDM()) { L.ev(...roundMsg()); if (G.zone) L.ev('zone', G.zone.x, G.zone.y, G.zone.z); dmSpawn(e); }
}
const netAdmitAll = () => { for (const L of NET.links) if (L.waiting && L.in) netAdmit(L); };
// somebody is gone: a bot takes over, and the same code lets them back in
function netDrop(L, left) {
    if (L.gone) return; L.gone = true; L.goneAt = performance.now(); NET.links.splice(NET.links.indexOf(L), 1); if (L.close) setTimeout(L.close, 300); NET.pal = NET.links.filter(q => q.pal).map(q => q.pal).join(', '); if (!L.pal) return; const e = L.ent; if (e && ents.includes(e) && G.phase !== 'menu') { log(`<i>${L.pal} ${left ? 'left' : 'lost the connection'}. A bot plays on</i>`); e.net = null; e.name = pick(NAMES.filter(n => !ents.some(o => o.name === n))) || 'Bot'; e.wear = null; e.work = null; e.trk = null; e.want = null; bots.push(e); freshBot(e); netAll('gone', ents.indexOf(e), e.name); }
    if (NET.state === 'loading') { if (!palsIn().length) NET.state = 'lobby'; else netBegin(); } netLobby(); NET.note = `${L.pal} ${left ? 'left' : 'lost the connection'}`; refresh();
}
function netEnter() { roll = null; simAt = performance.now(); G.phase = 'freeze'; $('hud').classList.remove('off'); if (PHONE) { touchPlay(); return; } if (locked) { paused = false; $('menu').style.display = 'none'; } else { paused = true; view = 'ready'; showMenu('pause'); } }
const refresh = () => { if (G.phase === 'menu' && view === 'friend') { const a = document.activeElement, id = a && a.id, v = a && a.value; showMenu('main'); if (id && $(id)) { $(id).focus(); $(id).value = v; } } };
const note = s => { NET.note = s; refresh(); };
function netLost(why) { const was = inMatch() && G.phase !== 'end', end = G.phase === 'end'; netLeave(true); if (end) { NET.note = why; return; } if (was) { if (document.exitPointerLock && locked) document.exitPointerLock(); paused = true; closeBuy(); toMain('friend'); } note(why); if (!was) { view = 'friend'; refresh(); } }
function netLeave(quiet) { if (!quiet) { if (NET.client && NET.link) NET.link.ev('bye'); else netAll('bye'); for (let i = 0; i < 3; i++) netSend(); } clearTimeout(NET.slow); for (const L of NET.links) L.gone = true; const w = [NET.way, ...(NET.more || [])]; NET.more = []; setTimeout(() => w.forEach(q => q && q.close()), quiet ? 0 : 250); ents.forEach(e => { e.net = null; }); Object.assign(NET, { on: false, host: false, client: false, link: null, links: [], way: null, soon: '', who: [], state: 'off', flip: 0, note: '', reply: '', long: '' }); me.squad = 0; clearInterval(NET.beat); }
function netSend() { const m = G.phase !== 'menu' && NET.state === 'match'; if (NET.host && m) sendInv(); const st = m && G.phase !== 'end' ? (NET.host ? hostState() : myState()) : null; for (const L of NET.host ? NET.links : NET.link ? [NET.link] : []) try { L.send(L.pack(NET.host && !L.ent ? null : st)); } catch (e) { /* this one is lost, the next one repeats it */ } }
function netLobby() { if (!NET.host) return; const who = [[cleanName(me_.name), 0, PHONE ? 1 : 0], ...palsIn().map(L => [L.pal, L.team, L.phone ? 1 : 0])]; for (const L of palsIn()) L.ev('lobby', cleanName(me_.name), NET.opts, who); }
// a clock that browsers do not slow down when the tab is in the background
const ticker = (() => { try { return new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); } catch (e) { const t = {}; setInterval(() => t.onmessage && t.onmessage(), 33); return t; } })();
let tickN = 0; ticker.onmessage = () => {
    if (!NET.on) return; tickN++; if (document.hidden && NET.state === 'match' && G.phase !== 'end') netSteps(performance.now()); if (!NET.on) return; if (NET.state === 'match' || tickN % 3 === 0) netSend(); const now = performance.now();
    if (NET.client) { if (NET.link && now - NET.link.last > (NET.state === 'loading' ? 30000 : 9000)) netLost(`Lost the connection to ${NET.pal || 'your friend'}`); } else for (const L of [...NET.links]) if (now - L.last > (L.ready || !L.pal ? 9000 : 30000)) netDrop(L);
};
function linkUp(send, host) { const L = new Link(send, (t, ...a) => { const f = (host ? HOST_ON : CLIENT_ON)[t]; if (f && !L.gone && !L.bad) f.apply(L, a); }, host ? takeState : takeHost); NET.on = true; NET.host = host; NET.client = !host; if (host) { NET.links.push(L); return L; } NET.link = L; NET.pal = ''; L.ev('hello', NET_VER, cleanName(me_.name), myEq(), PHONE, myWear()); return L; }

// ================================================================ way 1: straight from browser to browser. A free public server only introduces the two
const BROKER = () => window.SZ_BROKER || 'wss://0.peerjs.com/peerjs?key=peerjs', ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], ID_ = c => 'strike-zone-v1-' + c.toLowerCase();
const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
function makePeer(host, up, down) {
    const pc = new RTCPeerConnection({ iceServers: window.SZ_BROKER ? [] : ICE }), dc = pc.createDataChannel('game', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); let link = null; pc.szLink = () => link;
    dc.onopen = () => { link = up(m => { if (dc.readyState === 'open' && dc.bufferedAmount < 200000) dc.send(JSON.stringify(m)); }); }; dc.onmessage = e => { if (!link || e.data.length > 60000) return; let m; try { m = JSON.parse(e.data); } catch (q) { return; } link.take(m); }; dc.onclose = () => link && down(); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') down(!link); }; return pc;
}
class Direct {      // the host keeps one connection per friend and stays reachable under its code, so people can join later or come back
    constructor(host) { this.host = host; this.ws = null; this.conns = new Map(); this.dead = false; }
    open(id) { this.id = id; return new Promise((ok, no) => { const ws = this.ws = new WebSocket(`${BROKER()}&id=${encodeURIComponent(id)}&token=${Math.random().toString(36).slice(2)}&version=1.5.5`), t = setTimeout(() => no(new Error('slow')), 12000); ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (q) { return; } if (m.type === 'OPEN') { clearTimeout(t); clearInterval(this.beat); this.beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); this.up = true; ok(); } else if (m.type === 'ID-TAKEN' || m.type === 'ERROR') { clearTimeout(t); no(new Error(m.type)); } else this.signal(m); }; ws.onerror = () => { clearTimeout(t); no(new Error('offline')); }; ws.onclose = () => { if (this.host && this.up && !this.dead && this.ws === ws) setTimeout(() => { if (!this.dead) this.open(id).catch(() => {}); }, 4000); }; }); }
    say(type, dst, payload) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, dst, payload })); }
    peer(to) {
        const old = this.conns.get(to); if (old) old.pc.close(); const K = { cand: [], pc: null }, c = 'dc_' + to; this.conns.set(to, K); const pc = K.pc = makePeer(this.host, send => { if (!this.host) this.quiet(); const L = linkUp(send, this.host); L.close = () => pc.close(); return L; }, early => { if (this.dead || (this.conns.get(to) || {}).pc !== pc) return; if (this.host) { this.conns.delete(to); const L = pc.szLink(); if (L) netDrop(L); } else if (early) netLost('Your two networks would not connect directly. Try another Wi-Fi or a phone hotspot, or play on the claude.ai page.'); else netLost(`Lost the connection to ${NET.pal || 'your friend'}`); });
        pc.onicecandidate = e => { if (e.candidate) this.say('CANDIDATE', to, { candidate: e.candidate.toJSON(), type: 'data', connectionId: c }); }; return K;
    }
    async signal(m) {
        try {
            const K = this.conns.get(m.src); if (m.type === 'OFFER' && this.host) { if (this.conns.size > 24) return; const N = this.peer(m.src); await N.pc.setRemoteDescription(m.payload.sdp); await N.pc.setLocalDescription(await N.pc.createAnswer()); this.say('ANSWER', m.src, { sdp: N.pc.localDescription.toJSON(), type: 'data', connectionId: m.payload.connectionId }); this.flush(N); }
            else if (m.type === 'ANSWER' && K) { this.answered = true; await K.pc.setRemoteDescription(m.payload.sdp); this.flush(K); } else if (m.type === 'CANDIDATE' && m.payload && K) { K.cand.push(m.payload.candidate); this.flush(K); } else if (m.type === 'EXPIRE' && !this.host && !this.answered) netLost('No match with that code. Check the code, and that your friend has the lobby open.');
        } catch (e) { console.warn(e); }
    }
    flush(K) { if (!K.pc.remoteDescription) return; for (const c of K.cand.splice(0)) K.pc.addIceCandidate(c).catch(() => {}); }
    quiet() { clearInterval(this.beat); const w = this.ws; this.ws = null; if (w) setTimeout(() => w.close(), 1500); }
    async create() { for (let i = 0; i < 4; i++) { NET.code = newCode(); try { await this.open(ID_(NET.code)); return; } catch (e) { if (e.message !== 'ID-TAKEN') throw e; } } throw new Error('busy'); }
    async join(code) { await this.open('strike-zone-j-' + newCode() + newCode()); const to = ID_(code), { pc } = this.peer(to); await pc.setLocalDescription(await pc.createOffer()); this.say('OFFER', to, { sdp: pc.localDescription.toJSON(), type: 'data', connectionId: 'dc_' + newCode(), label: 'game', reliable: false, serialization: 'json' }); setTimeout(() => { if (!this.dead && !NET.link) netLost(this.answered ? 'Your two networks would not connect directly. Try another Wi-Fi or a phone hotspot, or play on the claude.ai page.' : 'No match with that code. Check the code, and that your friend has the lobby open.'); }, 20000); }
    close() { this.dead = true; clearInterval(this.beat); if (this.ws) this.ws.close(); for (const K of this.conns.values()) K.pc.close(); }
}
// way 1 without the public server: you send each other a long code yourselves
const zip = async (s, un) => { const b = un ? Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) : new TextEncoder().encode(s), r = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(un ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw'))).arrayBuffer()); return un ? new TextDecoder().decode(r) : btoa(String.fromCharCode(...r)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); };
const gathered = pc => new Promise(r => { const d = () => r(pc.localDescription.toJSON()); if (pc.iceGatheringState === 'complete') return d(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && d()); setTimeout(d, 4000); });
class ByHand {
    constructor(host) { this.pc = makePeer(host, send => { const L = linkUp(send, host); L.close = () => this.pc.close(); return L; }, early => { const L = this.pc.szLink(); if (this.dead) return; if (host && L) netDrop(L); else if (!host || !NET.links.length) netLost(early ? 'Your two networks would not connect directly. Try another Wi-Fi or a phone hotspot.' : `Lost the connection to ${NET.pal || 'your friend'}`); }); }
    async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); return 'SZA' + await zip(JSON.stringify(await gathered(this.pc))); }
    async answer(code) { await this.pc.setRemoteDescription(JSON.parse(await zip(code.slice(3), true))); await this.pc.setLocalDescription(await this.pc.createAnswer()); return 'SZB' + await zip(JSON.stringify(await gathered(this.pc))); }
    async finish(code) { await this.pc.setRemoteDescription(JSON.parse(await zip(code.slice(3), true))); }
    close() { this.dead = true; this.pc.close(); }
}
// ================================================================ way 2: on the claude.ai page, through the page's own live channel
const onClaude = !!(window.claude && window.claude.use); let roomReady = onClaude ? Promise.resolve(window.claude.use('room')).catch(() => null) : null;
class Room {
    constructor(host) { this.host = host; this.to = null; this.P = new Map(); this.box = {}; }
    async enter(code) {
        const room = await Promise.race([roomReady, new Promise(r => setTimeout(() => r(null), 15000))]); if (!room) throw new Error('noroom'); this.r = await room.join('sz-' + code.toLowerCase()); if (this.dead) { this.r.leave(); return; } if (this.host) this.put({ h: 1 });
        this.un = this.r.onPeers(c => { for (const p of [...c.joined, ...c.updated]) if (!p.sameTab) this.hear(p); for (const p of c.left) setTimeout(() => { if (this.dead) return; if (this.host) { const Q = this.P.get(p.peer); if (Q && performance.now() - Q.link.last > 3000) netDrop(Q.link); } else if (p.peer === this.to && this.link === NET.link && performance.now() - NET.link.last > 3000) netLost(`Lost the connection to ${NET.pal || 'your friend'}`); }, 3500); }, () => { if (!this.dead) netLost('The live channel of this page closed. Reload the page and try again.'); });
    }
    put(x) { this.r.presence(x).catch(() => {}); }
    // the host answers everybody in one message: what all of them get is only in it once
    post(key, x) { const { s, ...own } = x; if (s) this.s = s; this.box[key] = [own, s ? 1 : 0]; if (this.due) return; this.due = true; queueMicrotask(() => { this.due = false; if (!this.dead) this.put({ h: 1, s: this.s || null, m: this.box }); this.box = {}; this.s = null; }); }
    hear(p) {
        const q = p.presence || {}, m = q.m; if (this.host) { if (!m || typeof m !== 'object' || !m.d || typeof m.k !== 'string') return; let Q = this.P.get(p.peer); if (!Q || Q.key !== m.k) { const key = m.k.slice(0, 8); if (Q) netDrop(Q.link); if (this.P.size > 24) return; Q = { key, link: linkUp(x => this.post(key, x), true) }; this.P.set(p.peer, Q); } if (!Q.link.gone) Q.link.take(m.d); return; }
        if (!this.to && q.h === 1) { this.to = p.peer; this.key = newCode(); this.link = linkUp(x => this.put({ m: { k: this.key, d: x } }), false); netSend(); } const d = p.peer === this.to && m && m[this.key]; if (d && this.link === NET.link) this.link.take({ ...d[0], s: d[1] ? q.s : null });
    }
    async create() { NET.code = newCode(); await this.enter(NET.code); }
    async join(code) { await this.enter(code); setTimeout(() => { if (!this.dead && !this.to) netLost('No match with that code. Check the code, and that your friend has the lobby open.'); }, 9000); }
    close() { this.dead = true; if (this.un) this.un(); if (this.r) this.r.leave().catch(() => {}); }
}
// ================================================================ way 3: a small server on your own network (server.js). It hands out the game and passes the messages on
const onLan = !!window.SZ_LAN, LANROOMS = [];
class Lan {
    constructor(host) { this.host = host; this.P = new Map(); }
    open() { return new Promise((ok, no) => { const ws = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); ws.onopen = () => ok(); ws.onerror = () => no(new Error('offline')); ws.onclose = () => { if (!this.dead) netLost('The game server closed the connection.'); }; ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (q) { return; } this.hear(m); }; }); }
    say(o) { if (this.ws.readyState === 1 && this.ws.bufferedAmount < 400000) this.ws.send(JSON.stringify(o)); }
    hear(m) {
        if (m.t === 'code') { NET.code = m.code; this.done(); } else if (m.t === 'joined') { this.link = linkUp(d => this.say({ t: 'd', d }), false); netSend(); } else if (m.t === 'no') netLost(m.why); else if (m.t === 'gone') { const L = this.P.get(m.from); if (L) { this.P.delete(m.from); netDrop(L); } }
        else if (m.t === 'd') { if (!this.host) { if (this.link && this.link === NET.link) this.link.take(m.d); return; } let L = this.P.get(m.from); if (!L || L.gone) { if (L && performance.now() - L.goneAt < 1000) return; L = linkUp(d => this.say({ t: 'd', to: m.from, d }), true); this.P.set(m.from, L); } L.take(m.d); }
    }
    async create() { await this.open(); await new Promise(r => { this.done = r; this.say({ t: 'host', name: cleanName(me_.name) }); }); this.beat = setInterval(() => this.say({ t: 'info', n: humans(), max: MAXP, map: MAPS[NET.opts.map].name, mode: MODES[NET.opts.type], live: NET.state === 'match' }), 1500); }
    async join(code) { await this.open(); this.say({ t: 'join', code: code.toUpperCase() }); }
    close() { this.dead = true; clearInterval(this.beat); if (this.ws) this.ws.close(); }
}
const newWay = host => onLan ? new Lan(host) : onClaude ? new Room(host) : new Direct(host);
if (onLan) setInterval(async () => { if (G.phase !== 'menu' || view !== 'friend' || NET.state !== 'off') return; try { const L = await (await fetch('/rooms')).json(), k = JSON.stringify(L); if (k !== LANROOMS.k) { LANROOMS.k = k; LANROOMS.splice(0, 99, ...L); refresh(); } } catch (e) { /* asks again in a moment */ } }, 1500);

// ================================================================ the "Play with a friend" page
const saveNet = () => { store.set('sz-net', NET.opts); netLobby(); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sideName = q => { const s = q ? other(NET.opts.side) : NET.opts.side; return s === 'T' ? 'Terrorists' : 'Counter-Terrorists'; };
function crewHTML(who, mine) { return `<div class="crew">${[0, 1].map(q => { const s = mine ? NET.opts.side : (NET.hostOpts || NET.opts).side, t = q ? other(s) : s; return `<div class="${css(t)}"><b>${t === 'T' ? 'Terrorists' : 'Counter-Terrorists'}</b>${who.filter(p => p[1] === q).map(p => `<span>${esc(p[0])}${p[2] ? '<small>phone</small>' : ''}${mine && p[3] ? `<button data-net="move" data-v2="${esc(p[0])}" aria-label="Move ${esc(p[0])} to the other team">${q ? '&larr;' : '&rarr;'}</button>` : ''}</span>`).join('') || '<em>Nobody yet</em>'}</div>`; }).join('')}</div>`; }
function friendHTML() {
    const o = NET.opts, s = NET.state, why = NET.note ? `<p class="warn">${esc(NET.note)}</p>` : '', seg = (k, L) => `<div class="seg">${L.map(([v, n]) => `<button data-net="opt" data-v2="${k}:${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`, row = (l, c, h = '') => `<div class="row"><label>${l}${h ? `<small>${h}</small>` : ''}</label>${c}</div>`, sect = (t, b) => `<section class="play friend"><h2>${t}</h2>${b}</section>`;
    if (s === 'off') return sect('Play with friends', `<p>Up to ${MAXP} people. One of you creates a match, the others join with the code. ${onClaude ? 'Everybody needs this page open, on a computer or a phone.' : onLan ? 'Everybody opens this same address.' : location.protocol === 'https:' ? 'Everybody opens this same link, on a computer or a phone.' : 'Everybody needs this game open.'}</p>${why}${row('Your name', `<input id="nname" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Name" value="${cleanName(me_.name) === 'Friend' ? '' : cleanName(me_.name)}">`)}<button class="go" data-net="create">Create a match</button>${onLan ? `<div class="or">matches on this server</div><div class="rooms">${LANROOMS.map(r => `<button data-net="room" data-v2="${esc(r.code)}"><b>${esc(r.name)}</b><span>${esc(r.mode || '')}${r.map ? `, ${esc(r.map)}` : ''}${r.live ? ', running' : ''}</span><u>${r.n | 0}/${r.max | 0}</u></button>`).join('') || '<p>No matches yet. Create the first one.</p>'}</div>` : ''}<div class="or">or join with a code</div><div class="joinrow"><input id="ncode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code" aria-label="Code from your friend"><button data-net="join">Join</button></div>`);
    if (s === 'busy') return sect('One moment', `<p>${NET.busy}</p><button data-net="leave">Cancel</button>`);
    if (s === 'reply') return sect('Send this back to your friend', `<p>Your friend pastes it on their screen. Then you are connected. Keep this page open.</p>${why}<textarea id="nlong" readonly rows="4">${NET.reply}</textarea><div class="acts"><button class="go" data-net="copy">Copy</button><button data-net="leave">Cancel</button></div>`);
    if (s === 'loading') return sect(NET.soon ? 'Almost there' : 'Starting', `<p>${NET.soon || 'Waiting until everybody has the map.'}</p><button data-net="leave">Leave</button>`);
    if (NET.client) { const h = NET.hostOpts || o; return sect(NET.pal ? `${NET.pal}'s match` : 'Connected', `${why}<p>${MODES[h.type] || MODES.bomb} on ${h.type === 'comp' ? 'a random map' : (MAPS[h.map] || MAPS.sahil).name}${h.bots || h.mode === 'together' ? ', with bots' : ''}. ${goalText(h.type, MATCHES[h.len] ? h.len : 'normal', !h.bots && h.mode !== 'together')}.</p>${crewHTML(NET.who || [])}<p class="joined">Waiting for ${NET.pal || 'your friend'} to press start</p><button data-net="leave">Leave</button>`); }
    const who = [[cleanName(me_.name), 0, PHONE ? 1 : 0, 0], ...palsIn().map(L => [L.pal, L.team, L.phone ? 1 : 0, 1])], ok = who.length > 1, LONG = `<div class="long"><p>1. Send this long code to your friend, for example by chat. They paste it where the code goes and get one back.</p><textarea id="nlong" readonly rows="3">${NET.long}</textarea><button data-net="copy">Copy</button><p>2. Paste the code you got back here.</p><div class="joinrow"><input id="nback" autocomplete="off" placeholder="Code you got back"><button data-net="back">Connect</button></div></div>`, duel = !o.bots && who.some(p => p[1]), code = NET.code && NET.code !== 'offline' ? `<div class="code">${NET.code}</div><p>${onLan ? 'Your match is on the list. Others can also type this code.' : 'Tell everybody this code. They choose "Play with friends" and type it in.'}</p>` : '';
    return `<section class="play friend"><h2>${NET.long ? 'Connect with a long code' : 'Your match'}</h2>${why}${NET.long ? LONG : code}${crewHTML(who, true)}${row('Mode', seg('type', Object.entries(MODES).filter(q => q[0] !== "prem")), MODE_ABOUT[o.type])}${row('Empty places', seg('bots', [[0, 'Leave empty'], [1, 'Fill with bots']]), o.type === 'dm' ? 'Deathmatch has no teams, everybody is an enemy' : who.length > 1 && !who.some(p => p[1]) ? 'All of you are on one team, so bots play against you' : '')}${o.type === 'comp' ? '' : o.bots || !duel ? row('Bot level', seg('diff', Object.entries(DIFFICULTY).map(([k, d]) => [k, d.label]))) : ''}${o.type === 'comp' ? row('Map', '<em class="rnd">Random</em>', 'Drawn when you start. Bots are on hard') : row('Map', seg('map', Object.entries(MAPS).map(([k, M]) => [k, M.name])))}${row('Your side', seg('side', [['T', 'Terrorists'], ['CT', 'Counter-Terrorists']]))}${row('Match', seg('len', Object.entries(MATCHES).map(([k, d]) => [k, d.label])), goalText(o.type, o.len, duel))}<button class="go" data-net="start" ${ok && s === 'lobby' ? '' : 'disabled'}>${ok ? 'Start match' : 'Waiting for the first friend'}</button><div class="acts"><button data-net="leave">Close the match</button>${!onClaude && !onLan && !NET.long ? '<button data-net="long">Code does not work?</button>' : NET.long ? '<button data-net="nolong">Back</button>' : ''}</div></section>`;
}
async function netClick(a, v) {
    if (a === 'leave') { netLeave(); refresh(); return; } if (a === 'start') return netStart(); if (a === 'move') { const L = NET.links.find(q => q.pal === v); if (L) { L.team ^= 1; if (palsIn().filter(q => q.team === L.team).length + (L.team ? 0 : 1) > 5) L.team ^= 1; netLobby(); refresh(); } return; } if (a === 'room') { const c = $('ncode'); if (c) c.value = v; a = 'join'; } if (a === 'nolong') { NET.long = ''; refresh(); return; } if (a === 'opt') { const [k, x] = v.split(':'); NET.opts[k] = k === 'bots' ? +x : x; saveNet(); refresh(); return; }
    if (a === 'copy') { const t = $('nlong'); t.select(); try { await navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } const b = t.parentNode.querySelector('[data-net=copy]'); if (b) b.textContent = 'Copied'; return; }
    const busy_ = t => { NET.state = 'busy'; NET.busy = t; NET.note = ''; refresh(); }, name = $('nname'); if (name) { me_.name = name.value; store.set('sz-name', me_); }
    if (a === 'create') { busy_('Opening your lobby.'); const w = NET.way = newWay(true); NET.on = true; NET.host = true; NET.pal = ''; try { await w.create(); if (NET.way !== w) return; if (NET.state === 'busy') NET.state = 'wait'; refresh(); } catch (e) { if (NET.way !== w) return; if (onLan) { netLost('The game server did not answer.'); return; } if (onClaude) { netLost('Playing together does not work in this view of the page. Sign in to claude.ai and open the page there.'); return; } NET.state = 'wait'; NET.code = 'offline'; NET.note = 'The free server that makes short codes did not answer. You can still connect with a long code.'; refresh(); netClick('long'); } return; }
    if (a === 'join') {
        const c = $('ncode').value.replace(/\s+/g, ''); if (/^SZA/.test(c)) { busy_('Reading the code.'); const w = NET.way = new ByHand(false); try { NET.reply = await w.answer(c); NET.state = 'reply'; refresh(); } catch (e) { netLost('That long code is not complete. Copy all of it and try again.'); } return; }
        if (!/^[a-z0-9]{5}$/i.test(c)) { note('A code has 5 letters or numbers.'); return; } busy_('Looking for your friend.'); const w = NET.way = newWay(false); try { await w.join(c); } catch (e) { if (NET.way === w) netLost(onClaude ? 'Playing together does not work in this view of the page. Sign in to claude.ai and open the page there.' : 'The free server for short codes did not answer. Ask your friend for a long code instead.'); } return;
    }
    if (a === 'long') { NET.long = 'Making the code'; const w = new ByHand(true); (NET.more = NET.more || []).push(w); refresh(); const c = await w.offer(); if (!NET.more.includes(w)) return; NET.long = c; refresh(); return; }
    if (a === 'back') { try { await NET.more[NET.more.length - 1].finish($('nback').value.replace(/\s+/g, '')); note('Connecting.'); } catch (e) { note('That code is not complete. Copy all of it and try again.'); } }
}
$('menu').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ncode') netClick('join'); if (e.key === 'Enter' && e.target.id === 'nback') netClick('back'); if (e.target.matches('input,textarea')) e.stopPropagation(); });
addEventListener('pagehide', () => { if (NET.on) netLeave(); });
