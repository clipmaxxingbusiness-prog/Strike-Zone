// STRIKE ZONE — the rules: people, shooting, grenades, rounds, money and the bomb.
'use strict';
const DEG = Math.PI / 180;
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * .87;   // roughly a bell curve, sigma .5
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ================================================================ people
const RAD = .35, TALL = 1.78, EYE = 1.6, RUN = 5.4, STEP = .46;
const eyeOf = e => EYE - .52 * (e.cr || 0), tallOf = e => TALL - .48 * (e.cr || 0);   // cr = how far down you are crouched, 0 to 1
const hits = (x, y, z, tall = TALL) => { for (const b of cellBoxes(x, z)) if (!b.veil && x + RAD > b.x0 && x - RAD < b.x1 && z + RAD > b.z0 && z - RAD < b.z1 && y + tall > b.y0 && y < b.y1 - 1e-4) return true; return false; };
const topUnder = (x, z, y, r = RAD) => { let g = 0; for (const b of cellBoxes(x, z)) if (!b.veil && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 <= y + 1e-3 && b.y1 > g) g = b.y1; return g; };
// one footstep every two metres or so, never quite the same length; quiet = sneaking
function strideOf(e, loud) { if (e.step - (e.stepS || 0) > (e.strideL || 2)) { e.stepS = e.step; e.strideL = rnd(1.88, 2.22); if (MAP.flow && wading(e)) splash(e); else if (loud) Sound.at('step', e); } }
function slide(e, dx, dz) {   // walk, going up small steps and staying on the ground going down
    if (MAP.flow && wading(e)) { dx *= WADE; dz *= WADE; } if (MAP.train && !NET.client && bots.includes(e)) { const m = minded(e, dx, dz); if (m) { dx = m[0]; dz = m[1]; if (!dx && !dz) return; } }
    for (const [ax_, d] of [['x', dx], ['z', dz]]) { if (!d) continue; const nx = ax_ === 'x' ? e.x + d : e.x, nz = ax_ === 'z' ? e.z + d : e.z; if (!hits(nx, e.y, nz, tallOf(e))) { e.x = nx; e.z = nz; } else if (e.onGround) { const g = topUnder(nx, nz, e.y + STEP); if (g > e.y && !hits(nx, g, nz, tallOf(e))) { e.x = nx; e.z = nz; e.lift = (e.lift || 0) - (g - e.y); e.y = g; } else rub(e, ax_, d); } else rub(e, ax_, d); }
    if (e.onGround && e.vy <= 0) { const g = topUnder(e.x, e.z, e.y + .01); if (g < e.y && e.y - g <= STEP) { e.lift = (e.lift || 0) + (e.y - g); e.y = g; } }
}
// along a winding wall you slide on instead of getting caught on every little corner
function rub(e, axis, d) { const k = Math.abs(d) * .9; for (const s of [.14, -.14, .27, -.27]) { const nx = axis === 'x' ? e.x + d : e.x + s, nz = axis === 'z' ? e.z + d : e.z + s; if (hits(nx, e.y, nz, tallOf(e))) continue; const q = Math.sign(s) * Math.min(k, Math.abs(s)), mx = axis === 'x' ? e.x : e.x + q, mz = axis === 'z' ? e.z : e.z + q; if (!hits(mx, e.y, mz, tallOf(e))) { e.x = mx; e.z = mz; } return; } }
function fall(e, dt) { if (MAP.flow && e.onGround) carry(e, dt); e.vy -= gravity() * dt; const ny = e.y + e.vy * dt; if (e.vy <= 0) { const g = topUnder(e.x, e.z, e.y + .02); if (ny <= g) { e.y = g; if (!e.onGround && e.vy < -5) Sound.at('land', e); e.vy = 0; e.onGround = true; return; } } else if (hits(e.x, ny, e.z, tallOf(e))) { e.vy = 0; return; } e.y = ny; e.onGround = false; }
// crouching is gradual; in the air it pulls your feet up, so you can jump onto higher crates
function crouchTo(e, want, dt) {
    const old = e.cr || 0; if (!want && old > 0 && hits(e.x, e.y, e.z)) want = 1; const cr = clamp(old + clamp((want ? 1 : 0) - old, -dt * 7, dt * 7), 0, 1); if (cr === old) return; const d = (cr - old) * .42;
    if (!e.onGround && (d > 0 || !hits(e.x, e.y + d, e.z, tallOf(e)))) e.y += d; e.cr = cr;
}
const NAMES = ['Viper', 'Ghost', 'Rook', 'Echo', 'Blaze', 'Jax', 'Wolf', 'Kilo', 'Dash'];
const newGun = id => ({ id, ammo: WEAPONS[id].mag || 0, reserve: WEAPONS[id].reserve || 0 });
function mkEnt(name, squad, look = 0) {
    return { name, squad, look, x: 0, y: 0, z: 0, vy: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, helmet: false, kit: false, bomb: false, money: MONEY.start, guns: { primary: null, pistol: null, knife: newGun('knife'), zeus: null }, nades: [], nade: null, slot: 'pistol', last: 'knife',
        cool: 0, reload: 0, shots: 0, heat: 0, punchP: 0, punchY: 0, work: null, bought: {}, kills: 0, deaths: 0, heads: 0, dead: true, deadT: 0, fall: 1, hitFlash: 0, muzzle: 0, step: 0, onGround: true, blind: 0, zoom: 0, thr: 0, lift: 0, cr: 0 };
}
const me = mkEnt('You', 0, 0); let ents = [me], bots = [];
const side = e => G.sides[e.squad];
const held = e => e.slot === 'bomb' || e.slot === 'nade' ? null : e.guns[e.slot];       // the gun in hand, or null for bomb and grenades
const heldW = e => { const g = held(e); return g ? WEAPONS[g.id] : null; };
const heldId = e => e.slot === 'bomb' ? 'bomb' : e.slot === 'nade' ? e.nade || 'knife' : (e.guns[e.slot] || e.guns.knife).id;
// who somebody looks like: the agent they wear on this side, or an ordinary soldier
const lookFor = e => { const w = e === me ? bag.wear : e.wear, id = w && w[side(e)]; return id && AGENT[id] && AGENT[id].side === side(e) ? id : e.look; };
const living = s => ents.filter(e => !e.dead && side(e) === s);
const give = (e, n) => { e.money = clamp(e.money + n, 0, MONEY.max); };
const bestSlot = e => e.guns.primary ? 'primary' : e.guns.pistol ? 'pistol' : 'knife';
const hasSlot = (e, s) => s === 'bomb' ? e.bomb : s === 'nade' ? e.nades.length > 0 : !!e.guns[s];
function switchTo(e, slot, nade) {
    if (e.dead || !hasSlot(e, slot)) return; if (slot === 'nade') { const n = nade && e.nades.includes(nade) ? nade : e.nades.includes(e.nade) && e.slot !== 'nade' ? e.nade : e.nades[0]; if (e.slot === 'nade' && e.nade === n) return; e.nade = n; } else if (slot === e.slot) return;
    if (e.slot !== 'nade' && e.slot !== slot && hasSlot(e, e.slot)) e.last = e.slot; e.slot = slot; e.reload = 0; e.zoom = 0; e.shots = 0; e.wind = 0; e.pin = 0; e.cool = Math.max(e.cool > .6 ? .6 : e.cool, .4); e.draw = .3; if (e === me) { Sound.hush(); Sound.play('switch'); }
}

// ================================================================ things lying on the floor: guns, defuse kits, the bomb
let drops = [];
function dropItem(e, kind, gun, toss) {
    const f = basis(e.yaw, 0).f; let x = e.x, z = e.z;
    if (toss) for (let d = .2; d <= 2; d += .2) { const nx = e.x + f[0] * d, nz = e.z + f[2] * d; if (hits(nx, e.y + .02, nz)) break; x = nx; z = nz; } else if (kind === 'gun') { x += rnd(-.25, .25); z += rnd(-.25, .25); }
    drops.push({ kind, gun, x, z, y: e.y + 1, floor: topUnder(x, z, e.y + .3, .05) + (wading({ x, z, y: 0 }) ? .24 : 0), yaw: rnd(6.28), from: e, wait: toss ? 1.2 : .3 });
}
function dropGun(e, slot, toss) { const g = e.guns[slot]; if (!g || slot === 'knife') return; e.guns[slot] = null; delete e.bought[slot]; dropItem(e, 'gun', g, toss); if (e.slot === slot) { e.slot = 'knife'; e.reload = 0; e.zoom = 0; switchTo(e, bestSlot(e)); } }
function dropBomb(e, toss) { if (!e.bomb) return; e.bomb = false; e.work = null; dropItem(e, 'bomb', null, toss); if (e.slot === 'bomb') { e.slot = 'knife'; switchTo(e, bestSlot(e)); } }
function takeGun(e, d) { const s = WEAPONS[d.gun.id].slot; if (e.guns[s]) dropGun(e, s, false); e.guns[s] = d.gun; drops.splice(drops.indexOf(d), 1); if ((s === 'primary' && (e !== me || cfg.autoSw)) || e.slot === 'knife' || e.slot === s) { e.slot = 'knife'; switchTo(e, s); } if (e === me) Sound.play('pickup'); }
const gunNear = e => drops.filter(d => d.kind === 'gun' && flat(d, e) < 1.5 && Math.abs(d.floor - e.y) < 1.3).sort((a, b) => flat(a, e) - flat(b, e))[0];
function updateDrops(dt) {
    for (const d of [...drops]) {
        d.y = Math.max(d.floor + .06, d.y - 5 * dt); d.wait -= dt; if (NET.client) continue;   // online, the host decides who picks things up
        for (const e of ents) {
            if (e.dead || flat(d, e) > 1 || Math.abs(d.floor - e.y) > 1.3 || (d.wait > 0 && (d.from === e || d.kind === 'gun'))) continue;
            if (d.kind === 'bomb' && side(e) === 'T') { e.bomb = true; drops.splice(drops.indexOf(d), 1); if (e === me) { Sound.play('pickup'); announce('You have the bomb', 'Plant it at A or B'); } else if (side(me) === 'T') log(`<i>${e.name} picked up the bomb</i>`); break; }
            if (d.kind === 'kit' && side(e) === 'CT' && !e.kit) { e.kit = true; drops.splice(drops.indexOf(d), 1); if (e === me) Sound.play('pickup'); break; }
            if (d.kind === 'gun' && !e.guns[WEAPONS[d.gun.id].slot]) { takeGun(e, d); break; }
        }
    }
}

// ================================================================ smoke and sight
let smokes = [], fires = [], flying = [], decoys = [];
// smoked(): see smoke.js
const sight = (a, bx, by, bz) => clearLine(a.x, a.y + eyeOf(a), a.z, bx, by, bz) && !(smokes.length && smoked(a.x, a.y + eyeOf(a), a.z, bx, by, bz));
const canSee = (a, b) => sight(a, b.x, b.y + 1.2 - .4 * (b.cr || 0), b.z) || sight(a, b.x, b.y + 1.65 - .5 * (b.cr || 0), b.z);

// ================================================================ shooting
let flash = 0, hitT = 0, dmgT = 0, shake = 0, time = 0;
const muzzleOf = (e, B) => { const l = MODEL[heldId(e)].muzzle, long = LEFT_HAND[heldId(e)]; return e === me && !me.dead ? add(add(add([e.x, e.y + eyeOf(e), e.z], B.r, .13), B.f, .35 + l), B.u, -.11) : add(add(add([e.x, e.y + 1.46 - .42 * (e.cr || 0), e.z], B.r, long ? .10 : .02), B.f, (long ? .32 : .47) + l), B.u, -.04); };
// fires one trigger pull from whatever `e` is holding; `spread` is the aim error
function shoot(e, spread) {
    const g = held(e), W = WEAPONS[g.id], pitch = e.pitch + e.punchP, yaw = e.yaw + e.punchY, B = basis(yaw, pitch), reach = W.melee || 200, dealt = new Map(), from = muzzleOf(e, B); let marks = 0;
    for (let n = W.pellets || 1; n--;) {
        const a = rnd(6.283), q = Math.sqrt(Math.random()) * spread, D = norm(add(add(B.f, B.r, Math.cos(a) * q), B.u, Math.sin(a) * q)); let O = [e.x, e.y + eyeOf(e), e.z], base = 0, k = 1, wall = false, end = null;
        for (let pass = 0; pass < 3; pass++) {
            let best = rayWorld(O[0], O[1], O[2], D[0], D[1], D[2], reach - base), tgt = null, zone = ''; const S = HIT.s, N = [...HIT.n], out = HIT.out;
            for (const t of ents) {
                if (t === e || t.dead) continue; const w = W.melee ? .55 : RAD, dx = t.x - O[0], dz = t.z - O[2]; if (dx * D[0] + dz * D[2] < -1) continue;
                const b = rayBox(...O, ...D, { x0: t.x - w, x1: t.x + w, z0: t.z - w, z1: t.z + w, y0: t.y, y1: t.y + 1.48 - .48 * t.cr }), h = rayBox(...O, ...D, { x0: t.x - .2, x1: t.x + .2, z0: t.z - .2, z1: t.z + .2, y0: t.y + 1.48 - .48 * t.cr, y1: t.y + 1.84 - .48 * t.cr });
                if (b < best) { best = b; tgt = t; zone = O[1] + D[1] * b - t.y < .78 - .36 * t.cr ? 'leg' : 'body'; } if (h < best) { best = h; tgt = t; zone = W.melee ? 'body' : 'head'; }
            }
            const P = add(O, D, best); end = P;
            if (tgt) { if (tgt.squad !== e.squad) { let d = (g.id === 'knife' && e.stab ? 65 : W.dmg) * k * Math.pow(W.fall, (base + best) / 10); if (g.id === 'knife' && Math.abs(angDiff(e.yaw, tgt.yaw)) < 1) d = 180; const o = { zone, dir: D, ap: W.ap, wid: g.id, wall, smoke: smokes.length && smoked(e.x, e.y + eyeOf(e), e.z, ...P), noscope: !!W.scope && W.hold && !e.zoom && e === me, blind: e.blind > .4 }; if (hurt(tgt, d, e, o)) dealt.set(tgt, zone === 'head' ? 'head' : dealt.get(tgt) || 'body'); blood(P, D, tgt); } break; }
            if (best >= reach - base - .01) break; if (marks++ < 12) impact(P, N, S, W.melee, D); if (!S || !S.pen || !W.pen || W.melee || out - best > S.pen * W.pen) break; O = add(O, D, out + .01); base += out; k *= .55; wall = true; impact(add(O, D, .01), D.map((v, i) => N[i] ? Math.sign(v) : 0), S, false, D);
        }
        if (!W.melee && smokes.length) smokeShot(from, end);
        if (!W.melee && (n % 2 === 0 || !W.pellets)) tracer(from, end);
    }
    if (e === me && dealt.size) { hitT = .18; const h = [...dealt.values()].includes('head'); if (cfg.chHit) $('hit').style.opacity = 1; $('hit').className = h ? 'head' : ''; if (cfg.hitSnd) Sound.play(h ? 'headhit' : 'hit'); }
    e.safe = 0; if (!NET.ghost) netShot(e, yaw, pitch, spread);
    Sound.shot(g.id, e); if (!W.melee) { e.muzzle = .05; shells.push(shell(e, B)); if (!W.quiet) heardShot(e); } else if (W.zap) { e.muzzle = .08; spark(from, add(from, B.f, Math.min(3, W.melee))); heardShot(e); }
}
// o: {zone: head|body|leg|blast|fire, ap, wid, …icons for the kill feed}. returns true if it counted
function hurt(t, d, by, o) {
    if (NET.ghost) return false; if (NET.client) return netClaim(t, d, by, o);   // online: a shot that is only for show, or a hit the host still has to count
    const z = o.zone; if (t.safe > 0) return false; if (t.dead || G.phase === 'end' || G.phase === 'freeze' || (G.phase === 'over' && z !== 'bomb')) return false;
    if (z === 'head') d *= 4; if (z === 'leg') d *= .75; if ((t === me || t.net) && by && bots.includes(by)) d *= G.diff.dmg;
    if (t.armor > 0 && z !== 'leg' && z !== 'fire' && (z !== 'head' || t.helmet)) { const through = d * (o.ap || .6); t.armor = Math.max(0, t.armor - (d - through) * .6); d = through; }
    if (t.net) t.net.ev('ouch', Math.round(d), by && by !== t ? [r2(by.x), r2(by.z)] : 0, z); if (by && by !== t && by.squad !== t.squad) { const H = t.hurtBy || (t.hurtBy = new Map()); H.set(by, (H.get(by) || 0) + Math.min(d, t.hp)); } t.hp -= d; t.hitFlash = .10; if (t.an) { t.an.flinch = Math.min(1, .45 + d / 60); t.an.side = Math.random() < .5 ? -1 : 1; } if (t === me) { dmgT = .45; $('dmg').style.opacity = clamp(d / 45, .3, 1); if (z !== 'fire' || Math.random() < .3) Sound.play('ouch'); if (by && by !== me) { hurtFrom = { x: by.x, z: by.z, t: 1.1 }; if (!NET.client) shotAt(me, by); } } else if (by) noticeHit(t, by);
    if (t.hp <= 0) kill(t, by, o); return true;
}
let hurtFrom = null;
const dmCoins = I => Math.max(1, Math.round((I.reward || 300) / 60));   // deathmatch has no money, so harder guns pay more coins there
// who helped: at least 40 damage, or a flash that was still blinding them
function helperOf(t, by) { if (!by || by === t) return null; let best = null, m = 39.5; if (t.hurtBy) for (const [e, d] of t.hurtBy) if (e !== by && e !== t && e.squad === by.squad && d > m) { m = d; best = e; } if (best) return { e: best }; const f = t.blindBy; return t.blind > .3 && f && f !== by && f.squad === by.squad && ents.includes(f) ? { e: f, flash: true } : null; }
function kill(t, by, o = {}) {
    const as = o.as !== undefined ? o.as : helperOf(t, by); o.as = as; if (as && as.e) { as.e.assists = (as.e.assists || 0) + 1; if (as.e === me) { earn(PAY.assist); assistPay(t); } } t.hurtBy = null;
    t.hp = 0; t.dead = true; t.deadT = 0; t.deaths++; t.zoom = 0; t.work = null; t.hitDir = o.dir || null; t.hitZone = o.zone; t.rag = null; const wid = o.wid || 'bomb', I = ITEM(wid);
    premKill(t, by, o);
    if (by && by !== t) { by.kills++; if (o.zone === 'head') by.heads++; if (isDM()) { if (isFFA()) ffaScore(); else if (by.squad !== t.squad && isMoon()) G.score[by.squad]++; const g = by.guns[by.slot]; if (g && WEAPONS[g.id].mag) g.reserve = WEAPONS[g.id].reserve; } else if (!NET.client) give(by, I.reward || 0); if (by === me) { killPay(wid, I, by.squad !== t.squad, o.zone === 'head'); earn(isDM() ? dmCoins(I) + (o.zone === 'head' ? 2 : 0) : PAY.kill + (o.zone === 'head' ? PAY.head : 0)); earned.kills++; const g = Object.values(me.guns).find(g => g && g.own && g.skin && g.id === wid); if (g && g.skin.st !== undefined) g.skin.st++; career.kills++; if (o.zone === 'head') career.heads++; } } if (t === me) career.deaths++;
    log(killLine(t, by, wid, o), by === me || t === me); Sound.at('die', t); noticeDeath(t, by); if (NET.host) netAll('kill', ents.indexOf(t), ents.indexOf(by), wid, o.zone || '', o.dir ? o.dir.map(r2) : 0, (o.smoke ? 1 : 0) + (o.noscope ? 2 : 0) + (o.wall ? 4 : 0) + (o.blind ? 8 : 0), as && as.e ? ents.indexOf(as.e) : -1, as && as.flash ? 1 : 0);
    if (isLadder() && by && by !== t) ladderKill(t, by, wid);
    if (!NET.client && !isDM()) { dropBomb(t, false); const s = t.guns.primary ? 'primary' : t.guns.pistol && WEAPONS[t.guns.pistol.id].price > 200 ? 'pistol' : null; if (s) dropGun(t, s, false); if (t.kit) { t.kit = false; dropItem(t, 'kit'); } } t.nades = []; t.bomb = false;
    if (cfg.blood) addDecal(ATLAS.blood, [t.x, topUnder(t.x, t.z, t.y + .1, .05) + .006, t.z], [0, 1, 0], 1.5, 1.5, rnd(6), .85); if (t === me) { closeBuy(); spec = null; }
}
// reloading, cooldown and recoil recovery, shared by you and the bots
function tickGun(e, dt) {
    e.cool -= dt; e.draw = Math.max(0, (e.draw || 0) - dt); e.muzzle -= dt; e.blind = Math.max(0, e.blind - dt); e.thr = Math.max(0, e.thr - dt); e.lift = (e.lift || 0) * Math.exp(-dt * 14); e.heat = Math.max(0, e.heat - dt * 3.4); const k = Math.exp(-dt * (e.cool > -.05 && e.shots ? 3.2 : 12)); e.punchP *= k; e.punchY *= k; if (e.cool < -.18) e.shots = 0;
    if (e.reload > 0 && held(e) && e.sh) { shellTick(e, dt); } else if (e.reload > 0 && held(e)) { e.reload -= dt; if (e.reload <= 0) { const g = held(e), n = Math.min(WEAPONS[g.id].mag - g.ammo, g.reserve); g.ammo += n; g.reserve -= n; } }
}
function startReload(e) { const g = held(e); if (!g || e.reload > 0 || e.work) return; const W = WEAPONS[g.id]; if (!W.mag || g.ammo >= W.mag || g.reserve <= 0) return; e.zoom = 0; e.sh = null;
    if (W.shell) { const n = Math.min(W.mag - g.ammo, g.reserve), wait = Math.max(0, e.cool - .1); e.sh = { t: -wait, n, done: 0, each: W.shell }; e.reload = wait + SHELL_IN + n * W.shell + SHELL_OUT; return; }
    e.reload = W.reload; Sound.reload(W.id, W.reload, e); }
// Shotguns with a tube are loaded shell by shell. Every shell counts as soon as it is in, and pulling the trigger ends the loading
const SHELL_IN = .40, SHELL_OUT = .35;
function shellTick(e, dt) {
    const S = e.sh, g = held(e); S.t += dt; e.reload -= dt; while (S.done < S.n && S.t >= SHELL_IN + (S.done + .86) * S.each) { S.done++; g.ammo++; g.reserve--; Sound.part('shell', g.id, e); }
    if (!S.end && S.t >= SHELL_IN + S.n * S.each + .10) { S.end = true; if (g.id !== 'xm1014') { Sound.part('back', g.id, e); Sound.part('fwd', g.id, e, .15); } } if (e.reload <= 0) { e.reload = 0; e.sh = null; }
}
// stop loading and get the gun up; true = there is something in it to shoot
function breakReload(e) { const g = held(e); if (!(e.reload > 0) || !e.sh || !g || !WEAPONS[g.id].shell || g.ammo < 1) return false; e.reload = 0; e.sh = null; e.cool = Math.max(e.cool, .10); if (e === me) Sound.hush(); return true; }
// pull the trigger if the gun is ready; spreadFn gives the aim error
function trigger(e, spreadFn, heavy) {
    if (e.reload > 0) breakReload(e); const g = held(e); if (!g || e.cool > 0 || e.reload > 0) return false; const W = WEAPONS[g.id]; e.stab = !!heavy;
    if (W.mag && g.ammo <= 0) { if (g.reserve > 0) startReload(e); else if (e === me && trig) { Sound.play('empty'); trig = false; } return false; } if (W.mag) g.ammo--; e.cool = heavy ? .95 : 60 / W.rpm; shoot(e, spreadFn(W)); if (e.bought[W.slot]) e.bought[W.slot].used = true;
    e.shots++; e.heat = Math.min(4, e.heat + 1); const climb = e.shots < 9 ? 1 : .45, kick = W.kick * DEG * climb * (e.zoom ? .8 : 1) * (1 - .22 * e.cr); e.punchP += kick * rnd(.9, 1.1); e.punchY += W.side * DEG * Math.sin(e.shots * .75) * Math.min(1, e.shots / 5); if (W.mag && g.ammo === 0 && g.reserve > 0 && (e !== me || cfg.autoRe)) startReload(e); return true;
}

// ================================================================ grenades
function throwNade(e, id, dir, speed) {
    const i = e.nades.indexOf(id); if (i < 0) return; e.nades.splice(i, 1); delete e.bought['n' + id]; const o = [e.x, e.y + eyeOf(e), e.z], p = add(o, dir, .35), v = dir.map(q => q * speed); v[0] += e.vx * .8; v[2] += e.vz * .8; if (solidAt(...p)) p.splice(0, 3, ...o);
    const nid = netThrew(e, id, p, v); flying.push({ nid, id, by: e, side: side(e), p, v, t: 0, spin: rnd(6), still: 0 }); e.thr = .35; e.cool = .5; Sound.at('throw', e); if (e !== me && e.squad === me.squad && flat(e, me) < 30) log(`<i>${e.name}: ${NADES[id].name.toLowerCase()} out</i>`);
    if (e.nades.includes(id)) e.nade = id; else { e.nade = null; if (e.slot === 'nade') { e.slot = 'knife'; e.draw = .3; switchTo(e, bestSlot(e)); if (e === me) e.cool = .5; } }
}
// one step of flight; used for real throws and for the bots' "where would this land?" check. returns the surface it touched
function flyStep(n, dt) {
    n.v[1] -= 13 * dt; const L = len(n.v) * dt; if (L < 1e-5) return null; const d = norm(n.v), t = rayWorld(...n.p, ...d, L + .06); if (t < L + .06) { const N = [...HIT.n]; n.p = add(add(n.p, d, Math.max(0, t - .06)), N, .01); const vn = dot(n.v, N); n.v = add(n.v, N, -vn * 1.42).map(q => q * .72); if (N[1] > .5 && Math.abs(vn) < 1.4) n.v[1] = 0; return { n: N, hard: Math.abs(vn) }; } n.p = add(n.p, d, L); return null;
}
function updateNades(dt) {
    for (const n of [...flying]) {
        const N = NADES[n.id]; n.t += dt; n.spin += dt * Math.min(14, len(n.v) * 1.6); let boomNow = false;
        for (let k = 0; k < 2; k++) { const h = flyStep(n, dt / 2); if (h && h.hard > 1.2) Sound.at(n.id === 'molotov' ? 'clink' : 'bounce', { x: n.p[0], z: n.p[2] }); if (h && N.fire && h.n[1] > .6) boomNow = true; }
        n.still = len(n.v) < .9 ? n.still + dt : 0; if (N.fire ? n.t > N.fuse : n.id === 'smoke' || n.id === 'decoy' ? n.t > N.fuse && n.still > .15 || n.t > 4 : n.t > N.fuse) boomNow = true;
        if (boomNow && NET.client) { n.v = [0, 0, 0]; if ((n.wait = (n.wait || 0) + dt) > 2) flying.splice(flying.indexOf(n), 1); continue; }   // the host says where and when it goes off
        if (boomNow) { if (NET.host) netAll('boom', n.nid, n.id, n.p.map(r2), ents.indexOf(n.by)); flying.splice(flying.indexOf(n), 1); ({ he: heBang, flash: flashBang, smoke: smokePop, molotov: fireStart, incend: fireStart, decoy: decoyStart })[n.id](n); }
    }
    smokeTick(dt);
    for (const f of [...fires]) {
        f.t += dt; f.tick -= dt; const out = smokes.some(s => s.a > .4 && Math.hypot(s.x - f.x, s.z - f.z) < s.r + 1.2); if (f.t > f.life || out) { fires.splice(fires.indexOf(f), 1); Sound.at('fizz', f); continue; }
        if (f.tick <= 0) { f.tick = .2; const grown = Math.ceil(f.cells.length * Math.min(1, .25 + f.t)); for (const e of ents) { if (e.dead || (e !== f.by && e.squad === f.by.squad)) continue; for (let i = 0; i < grown; i++) if (Math.hypot(f.cells[i].x - e.x, f.cells[i].z - e.z) < .62 && Math.abs(f.cells[i].y - e.y) < 1) { hurt(e, NADES[f.id].dmg * .2 * Math.min(1, .5 + f.t), f.by, { zone: 'fire', wid: f.id }); break; } } }
        const want = f.cells.length * dt * 9; for (let i = 0; i < want || Math.random() < want - Math.floor(want) && i < want + 1; i++) { const c = f.cells[Math.floor(rnd(f.cells.length * Math.min(1, .25 + f.t)))]; fx.push({ x: c.x + rnd(-.3, .3), y: c.y + .12, z: c.z + rnd(-.3, .3), vx: 0, vy: rnd(.7, 1.6), vz: 0, s0: rnd(.35, .6), s1: .12, c: [1.25, .80, .42], a: -.55, life: .75, t: .75, g: 0, ty: 1, sd: Math.random() }); if (Math.random() < .10) fx.push({ x: c.x, y: c.y + 1.1, z: c.z, vx: rnd(-.2, .2), vy: 1.1, vz: rnd(-.2, .2), s0: .3, s1: 1.0, c: [.09, .08, .075], a: .30, life: 1.6, t: 1.6, g: 0, ty: 0, sd: Math.random() }); }
    }
    for (const d of [...decoys]) { d.t += dt; d.next -= dt; if (d.next <= 0) { d.next = d.burst > 0 ? 60 / WEAPONS[d.gun].rpm + .02 : rnd(.8, 2.2); d.burst = d.burst > 0 ? d.burst - 1 : Math.floor(rnd(1, 5)); Sound.shot(d.gun, { x: d.x, y: d.y, z: d.z }); heardShot({ x: d.x, z: d.z, squad: d.by.squad, decoy: true }); fx.push(glow([d.x, d.y + .1, d.z], .25, [3, 2.4, 1.4], .05)); } if (d.t > NADES.decoy.time) { decoys.splice(decoys.indexOf(d), 1); Sound.at('pop', d); dust([d.x, d.y + .1, d.z], [0, 1, 0], [.6, .58, .55], 6, 1.2, .5); } }
}
const nearNade = (n, e) => { const p = [e.x, e.y + 1, e.z], d = len(sub(p, n.p)), o = add(n.p, [0, 1, 0], .15); return [d, clearLine(...o, e.x, e.y + 1.1, e.z) || clearLine(...o, e.x, e.y + 1.65, e.z)]; };
function heBang(n) {
    const N = NADES.he, P = { x: n.p[0], y: n.p[1], z: n.p[2] }; explosionFx(n.p, .7); Sound.at('he', P); shake = Math.max(shake, clamp(1 - Math.hypot(cam.x - P.x, cam.z - P.z) / 22, 0, .9)); addDecal(ATLAS.scorch, [P.x, topUnder(P.x, P.z, P.y + .3, .05) + .008, P.z], [0, 1, 0], 3, 3, rnd(6), .9);
    for (const e of ents) { if (e.dead || (e !== n.by && e.squad === n.by.squad)) continue; const [d, clear] = nearNade(n, e); if (d < N.radius && clear) hurt(e, N.dmg * Math.pow(1 - d / N.radius, .9), n.by, { zone: 'blast', ap: .57, wid: 'he', dir: norm([e.x - P.x, 1.1, e.z - P.z]) }); } smokeBlast(P.x, P.y, P.z); heardShot({ x: P.x, z: P.z, squad: n.by.squad });
}
function flashBang(n) {
    const P = { x: n.p[0], y: n.p[1], z: n.p[2] }; Sound.at('flash', P); fx.push(glow(n.p, 2.6, [9, 9, 10], .12), glow(n.p, .7, [14, 14, 15], .18)); lightsFx.push({ p: [...n.p], c: [60, 62, 70], r: 22, t: .14, life: .14 }); dust(n.p, [0, 1, 0], [.85, .85, .85], 8, 2, .7);
    for (const e of ents) { if (e.dead) continue; const o = [e.x, e.y + eyeOf(e), e.z], d = sub(n.p, o), L = len(d); if (L > 34 || !clearLine(...o, ...add(n.p, [0, 1, 0], .05)) || smoked(...o, ...n.p)) continue; const look = dot(basis(e.yaw, e.pitch).f, d) / L, k = look > .55 ? 1 : look > 0 ? .62 : look > -.4 ? .22 : .10; let t = 2.6 * k * clamp(1.25 - L / 34, 0, 1); if (bots.includes(e) && e.squad === n.by.squad) t *= .3; if (t < .25) continue; e.blind = Math.max(e.blind, t); e.blindBy = n.by; if (e === me) Sound.ring(t); else { e.tgt = null; e.react = .5; } }
}
function smokePop(n) { const s = smokeMake(n.p[0], topUnder(n.p[0], n.p[2], n.p[1] + .2, .05), n.p[2]); if (smokes.length > 7) smokes.shift(); smokes.push(s); Sound.at('smoke', s); }
function fireStart(n) {
    const x = n.p[0], z = n.p[2], y = topUnder(x, z, n.p[1] + .2, .05); if (n.p[1] - y > 1.5 || smokes.some(s => s.a > .4 && Math.hypot(s.x - x, s.z - z) < s.r)) { Sound.at('fizz', { x, z }); return; } const cells = fireCells(x, z, y, NADES[n.id].radius); if (!cells.length) return; fires.push({ set: cells.set, id: n.id, x, z, y, by: n.by, side: n.side, cells, t: 0, tick: .15, life: NADES[n.id].time }); Sound.at('ignite', { x, z }); addDecal(ATLAS.scorch, [x, y + .008, z], [0, 1, 0], 5.6, 5.6, rnd(6), .75);
    fires[fires.length - 1].stop = Sound.fire({ x, z }, NADES[n.id].time);
}
function decoyStart(n) { const g = n.by.guns.primary || n.by.guns.pistol; decoys.push({ x: n.p[0], y: n.p[1], z: n.p[2], by: n.by, gun: g ? g.id : 'glock', t: 0, next: .2, burst: 0 }); }

// ================================================================ little effects: sparks, tracers, dust, blood, shells, explosions
let fx = [], shells = [], lightsFx = [];
const glow = (p, s, c, life) => ({ x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, s0: s, s1: s * .6, c, a: -1, life, t: life, g: 0, ty: 2, sd: 0 });
function dust(p, n, c, k, v, s = .35) { for (; k--;) fx.push({ x: p[0], y: p[1], z: p[2], vx: n[0] * rnd(.4, v) + rnd(-.4, .4), vy: n[1] * rnd(.4, v) + rnd(-.1, .6), vz: n[2] * rnd(.4, v) + rnd(-.4, .4), s0: s * .25, s1: s * rnd(.8, 1.5), c, a: .5, life: rnd(.4, .9), t: .9, g: .4, drag: 3, ty: 0, sd: Math.random(), rot: rnd(6) }); }
// the mark of a bullet or knife. Anything but the ground is looked up on the real surface first
function impact(p, n, s, melee, d) { if (s && d && s.kind !== 'glass' && !s.mover) surfaceAt(p, n, d, (P, N, k) => { if (P) mark(P, N, s, melee, k); }); else mark(p, n, s, melee); }
function mark(p, n, s, melee, k = 1) {
    if (MAP.flow && n[1] > .8 && p[1] < .2 && wading({ x: p[0], y: 0, z: p[2] })) { plop(p[0], p[2]); return; }
    const kind = s ? s.kind : 'sand', q = add(p, n, .02); if (kind !== 'leaf' && !(s && s.mover)) addDecal(kind === 'metal' ? ATLAS.metalHole : ATLAS.hole, p, n, (melee ? .10 : .13) * k, melee ? .02 : .13 * k, rnd(6), .95); dust(q, n, { stone: [.62, .55, .44], sand: [.66, .56, .40], wood: [.46, .33, .20], metal: [.4, .4, .42], glass: [.75, .85, .9], leaf: [.25, .34, .14] }[kind], kind === 'metal' ? 1 : 3, 1.7, .32);
    if (kind === 'metal' || Math.random() < .25) for (let i = 0; i < 4; i++) fx.push({ x: q[0], y: q[1], z: q[2], vx: n[0] * 3 + rnd(-2, 2), vy: n[1] * 3 + rnd(0, 2.5), vz: n[2] * 3 + rnd(-2, 2), s0: .035, s1: .01, c: [6, 3.6, 1.4], a: -1, life: rnd(.1, .3), t: .3, g: 9, ty: 2, sd: 0 }); if (Math.random() < .3) Sound.at('hitwall', { x: p[0], z: p[2] });
}
function blood(p, d, t) { if (!cfg.blood) { dust(p, d.map(v => -v), [.5, .5, .52], 2, .8, .12); return; } for (let i = 0; i < 6; i++) fx.push({ x: p[0], y: p[1], z: p[2], vx: d[0] * rnd(.3, 2.2) + rnd(-.7, .7), vy: d[1] + rnd(-.2, 1.1), vz: d[2] * rnd(.3, 2.2) + rnd(-.7, .7), s0: .05, s1: rnd(.10, .24), c: [.34, .025, .02], a: .8, life: rnd(.25, .5), t: .5, g: 4, drag: 2, ty: 0, sd: Math.random(), rot: rnd(6) }); const r = rayWorld(...p, ...d, 2.4, null); if (r < 2.4 && HIT.s) surfaceAt(add(p, d, r), [...HIT.n], d, (P, N) => { if (P) addDecal(ATLAS.blood, P, N, .5, .5, rnd(6), .7); }); }
function tracer(a, b) { const L = len(sub(b, a)); if (L > 3 && Math.random() < .75) fx.push({ line: [a, norm(sub(b, a)), L], life: L / 170, t: L / 170, x: 0 }); }
function spark(a, b) { let p = a; for (let i = 1; i <= 6; i++) { const q = add(a, sub(b, a), i / 6).map(v => v + rnd(-.08, .08)); fx.push({ bolt: [p, sub(q, p)], life: .1, t: .1 }); p = q; } }
function shell(e, B) { const o = add(add([e.x, e.y + eyeOf(e), e.z], B.r, .16), B.f, .42); return { p: add(o, B.u, -.12), v: add(add(B.r.map(v => v * rnd(1.4, 2.4)), [0, 1, 0], rnd(1.2, 2.2)), B.f, rnd(-.4, .3)), a: rnd(6), t: 2.2, big: WEAPONS[held(e).id].pellets ? 1 : 0 }; }
function explosionFx(p, k) { if (MAP.flow && p[1] < 1 && wading({ x: p[0], y: 0, z: p[2] })) { plop(p[0], p[2], 3); ripple(p[0] + .3, p[2], 2); } if (k > 1) smokeBlast(p[0], p[1], p[2], 7);
    lightsFx.push({ p: add(p, [0, 1, 0], .8), c: [46 * k + 14, 26 * k + 8, 10 * k + 3], r: 12 + 22 * k, t: .35, life: .35 }); fx.push(glow(p, 5 * k + 1, [10, 7, 4], .10));
    for (let i = 0; i < 26 + 50 * k; i++) { const d = norm([rnd(-1, 1), rnd(-.1, 1.1), rnd(-1, 1)]), v = rnd(2, 15) * (.5 + k * .6); fx.push({ x: p[0], y: p[1] + .2, z: p[2], vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, s0: .4 * (k + .4), s1: rnd(1.0, 2.4) * (k + .35), c: [2.1, 1.25, .62], a: -.7, life: rnd(.18, .55) * (.7 + k * .6), t: .6, g: -1, drag: 4.5, ty: 1, sd: Math.random() }); }
    for (let i = 0; i < 20 + 36 * k; i++) { const d = norm([rnd(-1, 1), rnd(0, 1.2), rnd(-1, 1)]), v = rnd(1, 9) * (.5 + k * .6), g = rnd(.10, .26); fx.push({ x: p[0], y: p[1] + .2, z: p[2], vx: d[0] * v, vy: d[1] * v * .8, vz: d[2] * v, s0: .5 * (k + .4), s1: rnd(1.6, 3.6) * (k + .35), c: [g, g * .92, g * .82], a: .62, life: rnd(.9, 2.6), t: 2.6, g: -.4, drag: 2.6, ty: 0, sd: Math.random(), rot: rnd(6) }); }
    for (let i = 0; i < 40 * k + 14; i++) { const d = norm([rnd(-1, 1), rnd(0, 1), rnd(-1, 1)]), v = rnd(7, 20); fx.push({ x: p[0], y: p[1] + .2, z: p[2], vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, s0: .07, s1: .02, c: [8, 4.5, 1.6], a: -1, life: rnd(.3, .9), t: .9, g: 14, ty: 2, sd: 0 }); }
}
function updateFx(dt) {
    for (const p of fx) { p.life -= dt; if (p.line || p.bolt) continue; if (p.drag) { const k = Math.exp(-dt * p.drag); p.vx *= k; p.vy *= k; p.vz *= k; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y = Math.max(.03, p.y + p.vy * dt); p.z += p.vz * dt; } fx = fx.filter(p => p.life > 0); if (fx.length > 1800) fx.splice(0, fx.length - 1800);
    for (const s of shells) { s.t -= dt; s.v[1] -= 12 * dt; s.p = add(s.p, s.v, dt); s.a += dt * 14 * (len(s.v) > .5 ? 1 : 0); const g = topUnder(s.p[0], s.p[2], s.p[1] + .1, .01) + .012; if (s.p[1] < g) { s.p[1] = g; s.v = [s.v[0] * .45, Math.abs(s.v[1]) * .3, s.v[2] * .45]; } } shells = shells.filter(s => s.t > 0).slice(-40);
    for (const l of lightsFx) l.life -= dt; lightsFx = lightsFx.filter(l => l.life > 0);
}

// ================================================================ the match: rounds, money, bomb
// phase: menu → freeze (buying) → live → over → freeze … → end
const G = { mode: 'bomb', dm: null, phase: 'menu', t: 0, clock: 0, round: 0, score: [0, 0], streak: [0, 0], sides: ['T', 'CT'], bomb: null, diff: DIFFICULTY.normal, last: null };
const other = s => s === 'T' ? 'CT' : 'T';
function freshKit(e) { e.guns = { primary: null, pistol: dressGun(e, newGun(side(e) === 'T' ? 'glock' : 'usp')), knife: dressGun(e, newGun('knife')), zeus: null }; e.armor = 0; e.helmet = false; e.kit = false; e.nades = []; e.nade = null; }
const teamSize = (map, mode) => MAPS[map].small ? (RESPAWN[mode] ? 4 : 3) : RULES.teamSize;
// `net`: {squad, name, link, bots} when a friend plays along
function startMatch(mySide, diff, length = 'normal', net = null, mode = 'bomb') {  wantPics();
    G.mode = mode; G.zone = null; G.prem = null; ents.forEach(e => { e.sk = null; e.rt = 0; }); G.dm = RESPAWN[mode] ? modeRules(mode, length, net && !net.bots) : null;
    G.diff = DIFFICULTY[diff]; G.sides = [mySide, other(mySide)]; G.score = [0, 0]; G.streak = [0, 0]; G.round = 0; RULES.winRounds = MATCHES[length].win; RULES.halfAfter = MATCHES[length].half;
    const names = [...NAMES]; ents = [me]; const TS = teamSize(MAP.id, mode); for (let i = 1; i < TS * 2; i++) ents.push(mkEnt(names[i - 1], i < TS ? 0 : 1, i % 5)); bots = ents.slice(1); if (!PHONE) for (const b of bots) if (Math.random() < .25) { const g = pick(Object.values(SKINS).filter(s => s.w === 'glove')); b.wear = { g: [g.id, +rnd(0, .5).toFixed(3)] }; }
if (net) { const sq = [[me], []], it = [...NAMES]; for (const L of net.links) { const p = mkEnt(L.pal, L.team, 3); p.net = L; p.eq = L.eq; p.wear = L.wear; L.ent = p; sq[L.team].push(p); } const N = net.bots ? Math.max(TS, sq[0].length, sq[1].length) : 0; for (const q of [0, 1]) while (sq[q].length < N) sq[q].push(mkEnt(it.shift() || 'Bot', q, sq[q].length % 5)); ents = [...sq[0], ...sq[1]]; bots = ents.filter(e => e !== me && !e.net); }
    if (isFFA()) { ents = [me, ...ents.filter(e => e !== me && e.net), ...bots]; ents.forEach((e, i) => { e.squad = i; }); G.sides = ents.map((e, i) => i % 2 ? other(mySide) : mySide); }
    earned = { coins: 0, kills: 0, drops: [] }; ents.forEach(e => { e.money = MONEY.start; e.kills = e.deaths = e.heads = e.assists = e.lvl = 0; e.dead = true; e.load = null; e.likes = null; }); if (net) netRoster(); feed.length = 0; if (mode === 'prem') premSetup(); chatReset(); startRound();
}
// ================================================================ deathmatch
// a fresh start for one person; used every round and at every respawn
function resetPerson(e, x, z, yaw) { Object.assign(e, { hurtBy: null, blindBy: null, dead: false, rag: null, an: null, cr: 0, hp: 100, x, z, y: 0, yaw, pitch: 0, vx: 0, vy: 0, vz: 0, onGround: true, lift: 0, bomb: false, work: null, bought: {}, reload: 0, cool: 0, heat: 0, shots: 0, punchP: 0, punchY: 0, zoom: 0, hitFlash: 0, muzzle: 0, blind: 0, thr: 0, pin: 0, trk: null, want: null, last: 'knife' }); }
// somewhere open, far from enemies and out of their sight
function dmSpot(e) {
    let best = null, bs = -1e9; for (let i = 0; i < 40; i++) { const p = pick(OPEN); let s = rnd(4), near = 60; for (const o of ents) if (!o.dead && o !== e) { const d = flat(o, p); if (o.squad !== e.squad) { near = Math.min(near, d); if (d < 45 && sight(o, p.x, p.y + 1.4, p.z)) s -= 25; } else if (d < 3) s -= 10; } s += near < 12 ? -30 : Math.min(near, 34) * -.25 + 8; if (s > bs) { bs = s; best = p; } }
    let yaw = 0, far = 0; for (let a = 0; a < 6.28; a += .52) { const D = basis(a, 0).f, l = rayWorld(best.x, best.y + 1.5, best.z, D[0], 0, D[2], 30, null); if (l > far) { far = l; yaw = a; } } return { x: best.x, y: best.y, z: best.z, yaw };
}
function dmSpawn(e, quiet) {
    const p = dmSpot(e), s = side(e), human = e === me || e.net; if (!e.load) e.load = human ? { primary: s === 'T' ? 'ak47' : 'm4a4', pistol: 'deagle' } : {}; resetPerson(e, p.x, p.z, p.yaw); e.y = p.y; e.armor = 100; e.helmet = true; e.kit = false; e.nades = []; e.nade = null; e.safe = DM_SAFE; e.sp = (e.sp || 0) + 1;
    const L = human ? e.load : { primary: taste(e, s, pick(['rifle', 'rifle', 'cheap', 'smg'])), pistol: taste(e, s, 'pistol') }; e.guns = { primary: L.primary ? dressGun(e, newGun(L.primary)) : null, pistol: dressGun(e, newGun(L.pistol)), knife: e.guns.knife || dressGun(e, newGun('knife')), zeus: null }; if (isLadder()) ladderKit(e); if (isMoon()) e.guns = { primary: dressGun(e, newGun('ssg08')), pistol: null, knife: e.guns.knife, zeus: null }; e.slot = bestSlot(e); if (bots.includes(e)) freshBot(e); if (e === me) { spec = null; hurtFrom = null; } if (NET.host && !quiet) netAll('spawn', ents.indexOf(e), r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), e.sp);
}
function dmStart() { G.phase = 'live'; G.t = G.dm.time; ents.forEach(e => { e.dead = true; }); ents.forEach(e => dmSpawn(e, true)); if (NET.host) netRoundOut(); announce(MODES[G.mode], startLine()); Sound.play('go'); }
const startLine = () => isLadder() ? 'Every kill gives you the next gun' : G.mode === 'zone' ? `Hold the glowing ring. First team to ${G.dm.goal} points` : isFFA() ? `Everybody is an enemy. First to ${G.dm.goal} kills` : `First team to ${G.dm.goal} kills`;
function dmTick(dt) { for (const e of ents) { if (e.safe > 0) e.safe -= dt; if (e.dead && e.deadT > DM_WAIT) dmSpawn(e); } if (G.mode === 'zone') zoneTick(dt); if (G.t <= 0 || Math.max(...G.score) >= G.dm.goal) { if (NET.host) netAll('dmover', G.score[0], G.score[1]); dmOver(); } }
function dmOver() { G.phase = 'over'; G.t = 3.5; closeBuy(); const [a, b] = G.score, w_ = G.dm.winner; if (w_) announce(w_ === me ? 'You climbed the whole ladder' : `${w_.name} climbed the whole ladder`, `${a} to ${b}`); else if (isFFA()) { const L = ffaRank(); announce(L[0] === me ? 'You win' : `${L[0].name} wins`, L[0] === me ? `${me.kills} kills` : `You came ${nth(L.indexOf(me) + 1)} with ${me.kills}`); } else announce(a > b ? 'Your team wins' : a < b ? 'The other team wins' : 'It is a draw', `${a} to ${b}`); Sound.play(a > b ? 'win' : 'lose'); }
function startRound() {
    if (NET.host && NET.on) netAdmitAll(); G.round++; G.phase = 'freeze'; G.t = RULES.freeze; G.clock = 0; G.bomb = null; G.last = null; drops = []; fx = []; shells = []; lightsFx = []; flying = []; smokes = []; fires.forEach(f => f.stop && f.stop()); fires = []; decoys = []; spec = null; hurtFrom = null; clearDecals(); $('banner').className = '';
    if (isDM()) { botsNewRound(); dmStart(); return; }
    ['T', 'CT'].forEach(s => {
        const S = SPAWN[s], team = ents.filter(e => side(e) === s), order = team.map((_, i) => i).sort(() => Math.random() - .5);
        team.forEach((e, i) => {
            if (e.dead) freshKit(e); e.hurtBy = null; e.blindBy = null; e.dead = false; e.rag = null; e.an = null; e.cr = 0; e.hp = 100; e.x = S.x + (order[i] - (team.length - 1) / 2) * 2.2; e.z = S.z + rnd(-.8, .8); e.y = S.y || 0; e.vy = e.vx = e.vz = 0; e.onGround = true; e.lift = 0; e.yaw = S.yaw; e.pitch = 0; e.bomb = false; e.work = null; e.bought = {}; e.reload = 0; e.cool = 0; e.heat = 0; e.shots = 0; e.punchP = e.punchY = 0; e.zoom = 0; e.hitFlash = 0; e.muzzle = 0; e.blind = 0; e.thr = 0; e.pin = 0;
            for (const g of Object.values(e.guns)) if (g) { g.ammo = WEAPONS[g.id].mag || 0; g.reserve = WEAPONS[g.id].reserve || 0; } e.slot = bestSlot(e); e.last = 'knife';
        });
    });
    pick(living('T')).bomb = true; botsNewRound(); if (NET.host) netRoundOut();
    announce(`Round ${G.round}`, me.bomb ? 'You have the bomb. Plant it at A or B.' : side(me) === 'T' ? 'Help your team plant the bomb at A or B' : 'Stop the bomb from being planted at A or B'); Sound.play('round');
}
function endRound(winner, why) {
    if (G.phase !== 'live') return; G.phase = 'over'; G.t = RULES.endPause; closeBuy(); ents.forEach(e => { e.work = null; });
    const w = G.sides.indexOf(winner), l = 1 - w; G.score[w]++; G.streak[l]++; G.streak[w] = Math.max(0, G.streak[w] - 1); premRound(w);
    const lossPay = MONEY.loss[clamp(G.streak[l], 1, 5) - 1] + (G.bomb && winner === 'CT' ? MONEY.plantButLost : 0), winPay = MONEY.win[why];
    ents.forEach(e => give(e, e.squad === w ? winPay : lossPay)); G.last = { winner, why, pay: w === 0 ? winPay : lossPay, won: w === 0 };
    if (NET.host) netAll('over', winner, why, winPay, lossPay, G.score[0], G.score[1]); roundOver(winner, why, w);
}
function roundOver(winner, why, w) {
    const reasons = { elim: winner === 'T' ? 'Counter-Terrorists eliminated' : 'Terrorists eliminated', time: 'Time ran out, bomb not planted', bomb: 'The bomb exploded', defuse: 'The bomb was defused' };
    if (w === 0) earn(PAY.round); saveBag(); showBanner(winner, reasons[why], w === 0, G.last.pay); Sound.play(w === 0 ? 'win' : 'lose');
}
function nextRound() {
    if (isDM()) return endMatch();
    if (Math.max(...G.score) >= RULES.winRounds) return endMatch(); if (premTie() || premSwap()) return;
    if (G.round === RULES.halfAfter) { G.sides.reverse(); G.streak = [0, 0]; ents.forEach(e => { e.money = MONEY.start; e.dead = true; }); startRound(); announce('Halftime: teams switched sides', `You are now a ${side(me) === 'T' ? 'Terrorist' : 'Counter-Terrorist'}. Money is back to $${MONEY.start}.`); return; }
    startRound();
}
// coins and case drops for finishing a match; longer matches pay more
function matchRewards() { const won = G.score[0] > G.score[1], k = Math.min(16, RULES.winRounds) / 7; earn(Math.round((PAY.match + (won ? PAY.win : 0)) * k * (G.mode === 'prem' ? 2 : G.mode === 'comp' ? 1.5 : 1))); let n = RULES.winRounds < 5 ? (Math.random() < .6 ? 1 : 0) : RULES.winRounds > 10 ? 2 : 1; if (won && Math.random() < .5) n++; for (; n > 0; n--) { const b = pick(Object.keys(CASES)); bag.cases[b] = (bag.cases[b] || 0) + 1; earned.drops.push(b); } saveBag(); giveXP(won); if (G.mode === 'prem') premDone(won); }
function endMatch() { if (NET.host) { netAll('end'); NET.state = 'lobby'; for (const L of NET.links) { L.ent = null; L.ready = L.waiting = false; } } G.phase = 'end'; matchRewards(); career.matches++; if (G.score[0] > G.score[1]) career.wins++; saveCareer(); showMatchEnd(); }

// planting and defusing: call every frame while `e` keeps at it; anything that stops calling it cancels the work
function workOn(e, kind, dt) {
    if (!e.work || e.work.kind !== kind) { e.work = { kind, t: 0, need: kind === 'plant' ? RULES.plantTime : e.kit ? RULES.defuseKitTime : RULES.defuseTime }; e.reload = 0; e.zoom = 0; Sound.at(kind === 'plant' ? 'planting' : 'defusing', e); if (kind === 'defuse') heardDefuse(e); }
    e.vx = e.vz = 0; e.work.t += dt; if (e.work.t < e.work.need) return; if (NET.client) { e.work.t = e.work.need; return; } e.work = null; give(e, kind === 'plant' ? MONEY.planter : MONEY.defuser); if (kind === 'plant') planted(e, e.x, e.y, e.z, siteAt(e).id); else { defused(e); endRound('CT', 'defuse'); }
}
function planted(e, x, y, z, site) {
    if (NET.host) netAll('plant', ents.indexOf(e), r2(x), r2(y), r2(z), site); if (e === me) earn(PAY.bomb); e.work = null;
    { e.bomb = false; if (e.slot === 'bomb') { e.slot = 'knife'; switchTo(e, bestSlot(e)); } G.bomb = { x, y, z, t: RULES.bombTime, beep: .5, site }; log(`${tag(e)} planted the bomb at ${G.bomb.site}`); sayPlant(); announce(`Bomb planted at ${G.bomb.site}`, side(me) === 'T' ? 'Protect it until it explodes' : `Defuse it: hold ${keyName('use')} next to the bomb (${me.kit ? 5 : 10} seconds)`); Sound.play('planted'); botsBombPlanted(); }
}
function defused(e) { if (NET.host) netAll('defuse', ents.indexOf(e)); if (e === me) earn(PAY.bomb); e.work = null; G.bomb.done = true; log(`${tag(e)} defused the bomb`); Sound.at('defused', G.bomb); }
const canPlant = e => G.phase === 'live' && e.bomb && !G.bomb && e.onGround && !!siteAt(e);
const canDefuse = e => G.phase === 'live' && G.bomb && !G.bomb.done && side(e) === 'CT' && !e.dead && e.onGround && flat(e, G.bomb) < 1.7 && Math.abs(e.y - G.bomb.y) < 1.5 && !ents.some(o => o !== e && !o.dead && o.work && o.work.kind === 'defuse');
function explode() {
    if (NET.host) netAll('explode'); const b = G.bomb; b.done = b.gone = true; explosionFx([b.x, b.y + .3, b.z], 2.1); shake = clamp(1.7 - Math.hypot(cam.x - b.x, cam.z - b.z) / 55, .3, 1.5); flash = .25; Sound.at('explosion', b); addDecal(ATLAS.scorch, [b.x, b.y + .01, b.z], [0, 1, 0], 7, 7, 0, 1);
    ents.forEach(e => { const d = Math.hypot(e.x - b.x, e.y - b.y, e.z - b.z); hurt(e, 500 * Math.exp(-d * d / 130), null, { zone: 'bomb', wid: 'bomb', ap: .8, dir: norm([e.x - b.x, 1.4, e.z - b.z]) }); }); if (!NET.client) endRound('T', 'bomb');
}
function updateRound(dt) {
    G.clock += dt; G.t -= dt;
    if (G.phase === 'freeze' && G.t <= 0) { G.phase = 'live'; G.t = RULES.roundTime; Sound.play('go'); }
    else if (G.phase === 'live' && isDM()) dmTick(dt);
    else if (G.phase === 'live') {
        const b = G.bomb;
        if (b) { b.t -= dt; b.beep -= dt; if (b.beep <= 0) { b.beep = clamp(b.t / RULES.bombTime, .1, 1); b.lit = .12; Sound.at('beep', b); } b.lit -= dt; if (b.t <= 0) explode(); else if (!living('CT').length) endRound('T', 'elim'); }
        else if (!living('CT').length) endRound('T', 'elim'); else if (!living('T').length) endRound('CT', 'elim'); else if (G.t <= 0) endRound('CT', 'time');
    } else if (G.phase === 'over' && G.t <= 0) nextRound();
}

// ================================================================ buying (you and the bots use the same rules)
const inBuyZone = e => { const b = MAP.buy[side(e)]; return e.x > b[0] && e.z > b[1] && e.x < b[2] && e.z < b[3]; };
const buyTimeLeft = () => RULES.freeze + RULES.buyAfter - G.clock;
const g_knife = W => W.id === 'knife';
const canBuy = e => isDM() ? freeGuns() && !e.dead && G.phase === 'live' : !e.dead && (G.phase === 'freeze' || G.phase === 'live') && buyTimeLeft() > 0 && inBuyZone(e);
const forSide = (id, s) => isDM() ? !!WEAPONS[id] && id !== 'zeus' : !ITEM(id).team || ITEM(id).team === s;
const fullArmor = e => e.armor >= 99.5;
function priceOf(e, id) { return isDM() ? 0 : id === 'helm' ? (fullArmor(e) && !e.helmet ? GEAR.helm.price - GEAR.vest.price : e.helmet ? GEAR.vest.price : GEAR.helm.price) : ITEM(id).price; }
const nadeCount = (e, id) => e.nades.filter(n => n === id).length;
function owned(e, id) { if (NADES[id]) return nadeCount(e, id) >= NADES[id].max; if (id === 'vest') return fullArmor(e); if (id === 'helm') return fullArmor(e) && e.helmet; if (id === 'kit') return e.kit; const g = e.guns[WEAPONS[id].slot]; return !!g && g.id === id; }
const refundKey = id => NADES[id] ? 'n' + id : WEAPONS[id] ? WEAPONS[id].slot : id === 'kit' ? 'kit' : 'armor';
// you can hand something back for full price if you bought it this round and have not used it
function canRefund(e, id) { const b = e.bought[refundKey(id)]; return !!b && b.id === id && !b.used && (refundKey(id) !== 'armor' || fullArmor(e)); }
function refund(e, id) {
    if (!canBuy(e) || !canRefund(e, id)) return false; if (NET.client) { NET.link.ev('sell', id); return true; } const k = refundKey(id), b = e.bought[k];
    if (NADES[id]) { give(e, NADES[id].price); b.n--; if (!b.n) delete e.bought[k]; e.nades.splice(e.nades.lastIndexOf(id), 1); if (e.slot === 'nade' && e.nade === id) { e.slot = 'knife'; switchTo(e, bestSlot(e)); } return true; } delete e.bought[k]; give(e, b.paid);
    if (k === 'kit') e.kit = false; else if (k === 'armor') { e.armor = b.armor; e.helmet = b.helmet; } else { e.guns[k] = k === 'pistol' ? dressGun(e, newGun(side(e) === 'T' ? 'glock' : 'usp')) : null; if (e.slot === k) { e.slot = 'knife'; switchTo(e, bestSlot(e)); } } return true;
}
// deathmatch: any gun, free, right away, and you keep it after respawning
function dmTake(e, id) { if (!canBuy(e)) return 'Wait until you are back'; const W = WEAPONS[id]; if (!W || !['primary', 'pistol'].includes(W.slot)) return 'Not in deathmatch'; if (NET.client) { NET.link.ev('buy', id); return ''; } e.load = { ...(e.load || {}), [W.slot]: id }; e.guns[W.slot] = dressGun(e, newGun(id)); if (e.slot === W.slot) e.slot = 'knife'; switchTo(e, W.slot); return ''; }
// returns '' when it worked, otherwise the reason it did not
function buy(e, id) {
    if (isDM()) return dmTake(e, id); if (!canBuy(e)) return 'You can only buy at your spawn, early in the round'; if (!forSide(id, side(e))) return 'Not for your team'; if (owned(e, id)) return NADES[id] ? 'You cannot carry more of these' : 'You already have this'; if (NADES[id] && e.nades.length >= NADE_LIMIT) return `You can only carry ${NADE_LIMIT} grenades`;
    const k = refundKey(id), old = e.bought[k], back = WEAPONS[id] && old && !old.used ? old.paid : 0, price = priceOf(e, id); if (e.money + back < price) return 'Not enough money'; if (NET.client) { NET.link.ev('buy', id); return ''; }
    if (back) refund(e, old.id); e.money -= price;
    if (NADES[id]) { e.nades.push(id); e.bought[k] = { id, n: (old ? old.n : 0) + 1 }; }
    else if (id === 'kit') { e.kit = true; e.bought.kit = { id, paid: price }; }
    else if (GEAR[id]) { const p = old || { paid: 0, armor: e.armor, helmet: e.helmet }; e.armor = 100; if (id === 'helm') e.helmet = true; e.bought.armor = { id, paid: price + p.paid, armor: p.armor, helmet: p.helmet }; }
    else { const s = WEAPONS[id].slot; if (e.guns[s] && !(s === 'pistol' && WEAPONS[e.guns[s].id].price <= 200)) dropGun(e, s, true); e.guns[s] = dressGun(e, newGun(id)); e.bought[s] = { id, paid: price }; if (s === 'primary' || (s === 'pistol' && !e.guns.primary)) { e.slot = 'knife'; switchTo(e, s); } }
    return '';
}

// ================================================================ you
const stick = { x: 0, y: 0, m: 0 };   // the thumb stick on phones, m = how far it is pushed (0 to 1)
const keys = {}, act = {}; let paused = true, trig = false, spec = null;   // act = which actions are held down, after key binds
const cam = { x: 0, y: 20, z: 30, yaw: 0, pitch: -.5, fov: 1.2 };
const mySpread = W => { const sp = Math.hypot(me.vx, me.vz) / RUN, still = W.id === 'negev' ? Math.max(.2, 1 - me.shots / 22) : 1; const low = me.onGround ? 1 - .34 * me.cr : 1; return W.spread * still * low * (W.scope && !W.hold && me.zoom ? .55 : 1) + W.move * sp * sp * (PHONE ? .4 : 1) + (me.onGround || isMoon() ? 0 : .07) + me.heat * W.kick * DEG * .14 * still * low + (W.scope && W.kind === 'sniper' && !me.zoom ? .06 : 0); };
function updateMe(dt) {
    if (me.dead) { me.deadT += dt; me.blind = Math.max(0, me.blind - dt * 2); return; }
    const free = G.phase !== 'freeze', use = act.use && free, W = heldW(me); tickGun(me, dt); tickInspect(dt); me.hitFlash -= dt; crouchTo(me, act.crouch || act.crouch2, dt);
    // bomb work roots you to the spot
    if (use && canDefuse(me)) workOn(me, 'defuse', dt); else if ((use || (me.slot === 'bomb' && act.fire && !buyOpen)) && canPlant(me)) workOn(me, 'plant', dt); else me.work = null;
    let f = (act.fwd ? 1 : 0) - (act.back ? 1 : 0), s = (act.right ? 1 : 0) - (act.left ? 1 : 0); if (stick.m > .15) { f = -stick.y; s = stick.x; } const walk = act.walk || (stick.m > .15 && stick.m < .62), L = Math.hypot(f, s) || 1, sp = !free || me.work ? 0 : RUN * (W ? W.speed : 245) / 250 * (walk ? .48 : 1) * (me.zoom ? .55 : 1) * (1 - .64 * me.cr); f /= L; s /= L;
    const mx = (Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) * sp, mz = (-Math.cos(me.yaw) * f + Math.sin(me.yaw) * s) * sp, k = me.onGround ? 1 - Math.exp(-dt * 15) : 1 - Math.exp(-dt * 3); me.vx += (mx - me.vx) * k; me.vz += (mz - me.vz) * k; if (!free || me.work) me.vx = me.vz = 0;
    slide(me, me.vx * dt, me.vz * dt); if (act.jump && me.onGround && free && !me.work) { me.vy = 7.3; me.onGround = false; } fall(me, dt);
    const v = Math.hypot(me.vx, me.vz); if (me.onGround) { me.step += v * dt; strideOf(me, !walk && v > 2.5); }
    if (!free || me.work || buyOpen) { trig = false; me.pin = 0; return; }
    if (me.slot === 'nade') { // hold to pull the pin, let go to throw: left far, right short, both in between
        if (me.cool <= 0 && (act.fire || act.alt)) { if (!me.pin) Sound.play('pin'); me.pin = Math.max(me.pin || 0, 1); me.pinL = me.pinL || act.fire; me.pinR = me.pinR || act.alt; } else if (me.pin) { const pw = me.pinL && me.pinR ? .62 : me.pinL ? 1 : .34, d = basis(me.yaw, clamp(me.pitch + .16 * (1 - Math.abs(me.pitch) / 1.6), -1.5, 1.5)).f; me.pin = 0; me.pinL = me.pinR = false; throwNade(me, me.nade, d, 21.5 * pw + 1); } trig = false;
    } else if (W) {
        if (g_knife(W) && act.alt && me.cool <= 0) { trigger(me, mySpread, true); trig = false; }
        else if (W.windup) { me.wind = act.fire && me.reload <= 0 && me.cool <= 0 ? (me.wind || 0) + dt : 0; if (me.wind >= W.windup) { me.wind = 0; if (trigger(me, mySpread)) flash = .05; } trig = false; }
        else if (W.auto || W.hold ? act.fire || trig : trig) { if (trigger(me, mySpread)) { trig = false; if (!W.melee) flash = .05; } else if (me.cool > .15) trig = false; }
    }
}
function pressUse() { if (me.dead || canPlant(me) || canDefuse(me)) return; const d = gunNear(me); if (d && NET.client) NET.link.ev('take', d.u); else if (d) takeGun(me, d); }
function dropHeld() { const s = me.slot; if (isDM()) return; if (NET.client) { if (s === 'bomb' || s === 'primary' || s === 'pistol' || s === 'zeus') NET.link.ev('drop', s); } else if (s === 'bomb') dropBomb(me, true); else if (s !== 'nade') dropGun(me, s, true); }
function specNext(step = 1) { const t = ents.filter(e => !e.dead && e.squad === me.squad && e !== me); spec = t.length ? t[(t.indexOf(spec) + step + t.length) % t.length] : null; }

function update(dt) {
    time += dt; if (G.phase === 'menu' || G.phase === 'end') return; trainTick();
    if (NET.client) netRoundTick(dt); else updateRound(dt); if (G.phase === 'end') return; updateMe(dt); if (NET.on) netPeople(dt); updateBots(dt); updateDrops(dt); updateNades(dt); updateFx(dt);
    ents.forEach(e => { if (e.dead) { e.hitFlash -= dt; if (e !== me) e.deadT += dt; } });
    if (me.dead && !isDM() && me.deadT > 1.8 && (!spec || spec.dead)) specNext(0); if (hurtFrom) { hurtFrom.t -= dt; if (hurtFrom.t <= 0) hurtFrom = null; }
    flash = Math.max(0, flash - dt); shake = Math.max(0, shake - dt * .9); hitT -= dt; if (hitT <= 0) $('hit').style.opacity = 0; dmgT -= dt; if (dmgT <= 0) $('dmg').style.opacity = 0;
}

// the way a grenade will take, as a row of dots
function nadePath() { const N = NADES[me.nade]; if (!N) return; const pw = me.pinL && me.pinR ? .62 : me.pinL ? 1 : .34, d = basis(me.yaw, clamp(me.pitch + .16 * (1 - Math.abs(me.pitch) / 1.6), -1.5, 1.5)).f, o = [me.x, me.y + eyeOf(me), me.z], v = d.map(q => q * (21.5 * pw + 1)); v[0] += me.vx * .8; v[2] += me.vz * .8; const n = { p: add(o, d, .35), v }; if (solidAt(...n.p)) n.p = [...o]; let t = 0, k = 0; const T = N.fire ? N.fuse : Math.min(N.fuse, 2.2); while (t < T) { const h = flyStep(n, 1 / 60); t += 1 / 60; if (h && N.fire && h.n[1] > .6) break; if (++k % 5 === 0 && t > .12) R.parts.push([...n.p, .028, 1.5, 1.35, .8, -.8, 0, 0, 0, 2]); if (len(n.v) < .5) break; } R.parts.push([n.p[0], n.p[1] + .05, n.p[2], .16, 2.2, 1.0, .35, -.9, 0, 0, 0, 2]); }

// ================================================================ what to draw this frame
const SHELL = new Mesh(new Geo().mat([.86, .66, .26], 9).cyl([0, 0, -.011], [0, 0, .011], .0045, .0045, 7)), SHELL2 = new Mesh(new Geo().mat([.70, .14, .10], 0).cyl([0, 0, -.022], [0, 0, .018], .0095, .0095, 8).mat([.86, .66, .26], 9).cyl([0, 0, .018], [0, 0, .028], .010, .010, 8));
const MARK = {}; for (const s of ['T', 'CT']) { const g = new Geo().mat(s === 'T' ? [.62, .44, .16] : [.30, .46, .66], 7); g.cyl([0, .10, 0], [0, 0, 0], .075, .001, 4); MARK[s] = new Mesh(g); }
const LED = { on: new Mesh(new Geo().mat([1, .10, .08], 7).ball(0, 0, 0, .016, .016, .016, 8)), off: new Mesh(new Geo().mat([.25, .03, .03], 0).ball(0, 0, 0, .014, .014, .014, 8)), ok: new Mesh(new Geo().mat([.2, 1, .3], 7).ball(0, 0, 0, .016, .016, .016, 8)) };
function drawBody(e) {
    const id = heldId(e), W = WEAPONS[id], g = held(e), tint = e.hitFlash > 0 && !e.dead ? [1, 1, 1, .35] : null; animate(e);
    if (e.dead) { if (!e.rag) e.rag = makeRagdoll(e); drawRagdoll(R.queue, e.rag, side(e), lookFor(e)); return; }
    drawPerson(R.queue, { team: side(e), look: lookFor(e), x: e.x, y: e.y - (e.lift || 0), z: e.z, yaw: e.yaw + e.punchY, pitch: e.pitch + e.punchP, an: e.an, gun: id, skin: g ? skinFor(g) : null, glove: gloveLook(gloveOf(e)), work: e.work && e.work.kind, reload: e.reload > 0 && W && W.reload ? clamp(1 - e.reload / W.reload, .01, 1) : 0, throwing: e.thr > 0 || e.pin, muzzle: Math.max(0, e.muzzle), tint });
    if (e.muzzle > 0 && W && !W.quiet && !W.melee) { const m = muzzleOf(e, basis(e.yaw, e.pitch)); R.parts.push([...m, .20, 1.5, 1.0, .45, -1, rnd(6), 0, 0, 2], [...m, .16, 3.0, 2.2, 1.2, -1, rnd(6), 0, 0, 1 + rnd(.9)]); R.lights.push({ p: m, c: [9, 6.4, 3], r: 7 }); }
}
function drawScene() {
    R.queue.length = 0; R.hands.length = 0; R.parts.length = 0; R.lights.length = 0; R.smokes = smokes; const eye = me.dead ? spec : me; R.queue.push({ mesh: BULBMESH, M: ID }); if (G.phase === 'menu') return; drawFlames(); landmarksDraw(); zoneDraw();
    ents.forEach(e => { if (e !== eye && !(e === me && !e.dead) && !(e.dead && e.deadT > 45)) drawBody(e); });
    ents.forEach(e => { const far = Math.hypot(e.x - cam.x, e.z - cam.z); if (e !== eye && e !== me && !e.dead && e.squad === me.squad && far > 1.5 && cfg.marks) R.queue.push({ mesh: MARK[side(e)], M: matB(basis(time, 0), [e.x, e.y + 2.0, e.z], clamp(far * .07, .35, 1.8)) }); });
    drops.forEach(d => { const B = basis(d.yaw, 0); if (d.kind === 'gun') pushGun(R.queue, d.gun.id, mat([0, 1, 0], B.r.map(v => -v), B.f, [d.x, d.y - .02, d.z]), {}, null, skinFor(d.gun)); else { pushGun(R.queue, d.kind, matB(B, [d.x, d.y, d.z], 1.15)); if (d.kind === 'bomb') led(d.x, d.y, d.z, B, time % 1 < .15 ? 'on' : 'off'); } });
    if (G.bomb && !G.bomb.gone) { const b = G.bomb, B = basis(.6, 0); pushGun(R.queue, 'bomb', matB(B, [b.x, b.y + .055, b.z], 1.15)); led(b.x, b.y + .055, b.z, B, b.done ? 'ok' : b.lit > 0 ? 'on' : 'off'); if (b.lit > 0 && !b.done) { R.parts.push([b.x, b.y + .2, b.z, .30, 3, .3, .2, -.8, 0, 0, 0, 2]); R.lights.push({ p: [b.x, b.y + .4, b.z], c: [3, .25, .15], r: 4 }); } }
    flying.forEach(n => pushGun(R.queue, n.id, matB(turn(basis(n.spin * .4, 0), 0, n.spin), n.p, 1.1))); decoys.forEach(n => pushGun(R.queue, 'decoy', mat([1, 0, 0], [0, 0, 1], [0, 1, 0], [n.x, n.y, n.z])));
    shells.forEach(s => R.queue.push({ mesh: s.big ? SHELL2 : SHELL, M: matB(turn(basis(s.a, 0), 0, s.a), s.p) }));
    fires.forEach(f => R.lights.push({ p: [f.x, f.y + .9 + Math.sin(time * 17) * .1, f.z], c: [9 + 2 * Math.sin(time * 23), 4.4, 1.2], r: 9 })); lightsFx.forEach(l => { const k = l.life / l.t; R.lights.push({ p: l.p, c: l.c.map(v => v * k * k), r: l.r }); }); if (me.muzzle > 0 && !me.dead && held(me) && !WEAPONS[held(me).id].quiet && !WEAPONS[held(me).id].melee) R.lights.push({ p: add([me.x, me.y + eyeOf(me), me.z], basis(me.yaw, me.pitch).f, .9), c: [7, 5, 2.4], r: 7 });
    for (const p of fx) {
        if (p.line) { const [a, d, L] = p.line, k = 1 - p.life / p.t, l = Math.min(L, 6), s = k * (L - l) + Math.min(1.2, L * .1), q = add(a, d, s); R.parts.push([...q, .012, 5, 3.8, 2, -.55, d[0] * l, d[1] * l, d[2] * l, 3]); continue; } if (p.bolt) { R.parts.push([...p.bolt[0], .015, 3, 5, 12, -1, ...p.bolt[1], 3]); continue; }
        const k = clamp(1 - p.life / p.t, 0, 1), s = lerp(p.s0, p.s1, Math.sqrt(k)), a = p.ty === 2 ? p.a * Math.min(1, p.life / p.t * 2) : p.a * Math.min(1, p.life / p.t * 1.8); R.parts.push([p.x, p.y, p.z, s, ...p.c, a, p.ty === 1 ? 0 : (p.rot || 0) + k * .6, 0, 0, p.ty + Math.min(.99, p.sd)]);
    }
    if (eye === me && me.pin && me.slot === 'nade' && cfg.nadePath && G.mode !== 'comp' && G.mode !== 'prem') nadePath();
    if (demo && paused) drawHands(demo.e); else if (eye && !eye.dead && !scoped()) drawHands(eye);
}
function led(x, y, z, B, k) { R.queue.push({ mesh: LED[k], M: matB(B, add(add(add([x, y, z], B.u, .092), B.r, .13), B.f, .06)) }); }
