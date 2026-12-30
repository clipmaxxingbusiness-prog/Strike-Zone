// STRIKE ZONE — touch controls: left thumb walks, right thumb looks, buttons for the rest.
'use strict';
const ICON = {
    lock: '<path fill-rule="evenodd" d="M7 10V7.500a5 5 0 0 1 10 0V10h1.500v11h-13V10zm2.500 0h5V7.500a2.500 2.500 0 0 0-5 0z"/>',
    chat: '<path d="M3 4h18v12H10l-5 4.500V16H3z"/>',
    fire: '<path d="M12 2c2 2 3 4.500 3 7v3H9V9c0-2.500 1-5 3-7zM9 13.500h6V20H9zM8 21h8v1.500H8z"/>', aim: '<path fill-rule="evenodd" d="M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zm0 2a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13z"/><path d="M11 1.500h2V9h-2zM11 15h2v7.500h-2zM1.500 11H9v2H1.500zM15 11h7.500v2H15z"/>', short: '<path d="M4 17c2-8 9-10 13-5l2-2v7h-7l2.500-2.500C11 10.500 7.500 12 6.500 17z"/>',
    jump: '<path d="M12 3l8 8.500h-5V21H9v-9.500H4z"/>', crouch: '<path d="M4 6l8 7 8-7v4.500l-8 7-8-7zM4 19h16v2H4z"/>', reload: '<path d="M12 4a8 8 0 1 0 8 8h-2.500A5.500 5.500 0 1 1 12 6.500V10l5.500-4.800L12 .5z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', score: '<path d="M3 5h18v2.500H3zM3 10.700h18v2.500H3zM3 16.500h18V19H3z"/>',
};
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
// name, label for screen readers, distance of its middle from the right and bottom edge, size
const PADS = [['fire', 'Shoot', 100, 108, 82], ['aim', 'Scope', 104, 188, 54], ['jump', 'Jump', 34, 176, 54], ['crouch', 'Crouch', 34, 46, 54], ['reload', 'Reload', 178, 62, 48]];
$('touch').innerHTML = `<div id="stick"><i></i><b>${ico('lock')}</b></div>${PADS.map(([k, n, r, b, d]) => `<button class="tb" data-tb="${k}" aria-label="${n}" style="--r:${r};--y:${b};--d:${d}">${ico(k)}</button>`).join('')}<button class="tb left" data-tb="fire2" aria-label="Shoot" style="--d:52">${ico('fire')}</button><button class="tb word" data-tb="use"></button><button class="tb word" data-tb="buy">Buy</button><button class="tb top" data-tb="score" aria-label="Scoreboard">${ico('score')}</button><button class="tb top" data-tb="chat" aria-label="Chat">${ico('chat')}</button><button class="tb top" data-tb="pause" aria-label="Pause">${ico('pause')}</button>`;
const TBTN = {}; $('touch').querySelectorAll('[data-tb]').forEach(b => { TBTN[b.dataset.tb] = b; }); TBTN.chat.addEventListener('touchend', e => { e.preventDefault(); if (running()) { dropFingers(); Chat.show(true); } });

const fingers = new Map(), STICK_R = 52; let aimAt = null, aimT = 0, autoT = 0, autoOn = false, runLock = false, holdT = 0; const tipsSeen = store.get('sz-tips', { lock: false });
const running = () => PHONE && !paused && G.phase !== 'menu' && G.phase !== 'end';
// where a finger is on the picture, also when the picture is drawn turned
// (works for touches and for pointer events)
const spot = e => VIEW.turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
function touchPlay() { paused = false; $('menu').style.display = 'none'; $('hud').classList.remove('off'); dropFingers(); }
function touchPause() { if (!running()) return; paused = true; view = 'home'; closeBuy(); dropFingers(); showMenu('pause'); saveBag(); }
// keep running without a thumb on the stick, so the other thumb can aim and shoot
function lockRun(on) { runLock = on; const e = $('stick'); e.removeAttribute('style'); e.className = on ? 'on run locked' : ''; stick.x = 0; stick.y = on ? -1 : 0; stick.m = on ? 1 : 0; e.firstChild.style.transform = on ? `translateY(${-STICK_R}px)` : ''; if (on) { Sound.play('tick'); if (!tipsSeen.lock) { tipsSeen.lock = true; store.set('sz-tips', tipsSeen); } } }
function dropFingers() { runLock = false; $('stick').removeAttribute('style'); $('stick').firstChild.style.transform = ''; fingers.clear(); stick.x = stick.y = stick.m = 0; for (const o of [act, isDown]) Object.keys(o).forEach(k => { o[k] = false; }); trig = autoOn = false; $('stick').className = ''; Object.values(TBTN).forEach(b => b.classList.remove('down', 'held')); }

function look_(dx, dy, ms) {   // quick swipes turn further than slow ones, so you can both aim finely and spin round
    if (me.dead) return; const v = Math.hypot(dx, dy) / Math.max(4, ms), k = .0040 * cfg.tSens * (.72 + Math.min(1.5, v) * .62) * (scoped() ? cfg.zoomSens * 1.15 * Math.tan(cam.fov / 2) / Math.tan(vfov(cfg.fov) / 2) : 1) * (aimAt && aimAt.near ? .62 : 1);
    me.yaw += dx * k; me.pitch = clamp(me.pitch - dy * k * .82 * (cfg.invert ? -1 : 1), -1.5, 1.5);
}
function padDown(k, f) {
    const b = TBTN[k]; b.classList.add('down');
    if (k === 'fire' || k === 'fire2') { f.look = k === 'fire'; doAct('fire'); } else if (k === 'aim') { if (me.slot === 'nade') act.alt = true; else doAct('alt'); f.look = true; } else if (k === 'jump') act.jump = true; else if (k === 'crouch') { act.crouch = !act.crouch; b.classList.toggle('held', act.crouch); }
    else if (k === 'reload') { if (!me.dead) startReload(me); } else if (k === 'use') doAct('use'); else if (k === 'buy') { dropFingers(); openBuy(); } else if (k === 'score') { act.score = true; } else if (k === 'pause') touchPause();
}
function padUp(k) {
    TBTN[k].classList.remove('down'); const other = [...fingers.values()].some(f => f.pad === (k === 'fire' ? 'fire2' : k === 'fire2' ? 'fire' : '-'));
    if ((k === 'fire' || k === 'fire2') && !other) act.fire = false; else if (k === 'aim') act.alt = false; else if (k === 'jump' || k === 'use' || k === 'score') act[k] = false;
}
// Fingers are followed with touch events: every phone browser reports all of them at once that way, also inside an app.
function fingerDown(e, id, now) {
    const p = spot(e), pad = e.target.closest('[data-tb]'), gun = e.target.closest('#guns [data-n],#guns [data-s]'), f = { x: p.x, y: p.y, sx: p.x, sy: p.y, t: now };
    if (pad) { f.pad = pad.dataset.tb; fingers.set(id, f); padDown(f.pad, f); return; }
    if (me.dead) { f.dead = true; f.wall = performance.now(); fingers.set(id, f); return; }
    if (gun) { if (gun.dataset.n) { if (me.slot === 'nade' && me.nade === gun.dataset.n) startInspect(); else if (me.nades.includes(gun.dataset.n)) switchTo(me, 'nade', gun.dataset.n); } else if (me.slot === gun.dataset.s) startInspect(); else switchTo(me, gun.dataset.s); return; }
    if (p.x < VIEW.w * .40 && ![...fingers.values()].some(q => q.stick)) { if (runLock) lockRun(false); f.stick = true; f.sx = Math.max(p.x, 60); f.sy = Math.min(p.y, VIEW.h - 56); const s = $('stick'); s.style.left = f.sx + 'px'; s.style.top = f.sy + 'px'; s.style.bottom = 'auto'; s.className = 'on'; moveStick(f, p); } else f.look = true;
    fingers.set(id, f);
}
function moveStick(f, p) {
    const R_ = STICK_R, dx = p.x - f.sx, dy = p.y - f.sy, l = Math.hypot(dx, dy), k = l > R_ ? R_ / l : 1, ahead = dy < 0 && Math.abs(dx) < -dy * .75, far = R_ * (ahead ? 2.6 : 1.5); stick.m = Math.min(1, l / R_); stick.x = l ? dx / l : 0; stick.y = l ? dy / l : 0;
    if (l > far) { f.sx += dx * (1 - far / l); f.sy += dy * (1 - far / l); $('stick').style.left = f.sx + 'px'; $('stick').style.top = f.sy + 'px'; }
    f.lock = ahead && dy < -R_ * 1.65; const c = $('stick').classList; $('stick').firstChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; c.toggle('run', stick.m >= .62); c.toggle('ahead', ahead && stick.m >= 1); c.toggle('locking', f.lock);
}
function fingerMove(e, id, now) { const f = fingers.get(id); if (!f) return; const p = spot(e); if (f.stick) moveStick(f, p); else if (f.look) look_(p.x - f.x, p.y - f.y, now - f.t); f.x = p.x; f.y = p.y; f.t = now; }
function fingerUp(id, lost) {
    const f = fingers.get(id); if (!f) return; fingers.delete(id); if (f.pad) padUp(f.pad); if (f.stick) lockRun(!!f.lock && !lost); if (f.dead) { act.jump = false; if (me.dead && performance.now() - f.wall < 260 && Math.hypot(f.x - f.sx, f.y - f.sy) < 14) specNext(); }
}
if (PHONE) {
    const each = (e, f) => { for (const t of e.changedTouches) f(t); }, sweep = e => { const on = new Set([...e.touches].map(t => t.identifier)); for (const id of [...fingers.keys()]) if (!on.has(id)) fingerUp(id, true); };   // if a finger ever gets lost, let go of its button
    const O = { passive: false, capture: true };
    document.addEventListener('touchstart', e => { if (!running() || buyOpen) return; if (e.cancelable) e.preventDefault(); Sound.start(); sweep(e); each(e, t => { if (running() && !buyOpen) fingerDown(t, t.identifier, e.timeStamp); }); }, O);
    document.addEventListener('touchmove', e => { if (!running() || buyOpen) return; if (e.cancelable) e.preventDefault(); each(e, t => fingerMove(t, t.identifier, e.timeStamp)); }, O);
    document.addEventListener('touchend', e => { if (fingers.size && e.cancelable) e.preventDefault(); each(e, t => fingerUp(t.identifier)); sweep(e); }, O);
    document.addEventListener('touchcancel', e => { each(e, t => fingerUp(t.identifier, true)); }, O);
}
if (PHONE) {
    // no zooming or text picking
    document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden) touchPause(); });
    // sliders on a turned screen: browsers only follow the finger along the real width, so do it here
    let r = null; const drag = e => { const b = r.el.getBoundingClientRect(), o = r.el, q = clamp((e.clientY - b.top - 8) / (b.height - 16), 0, 1), v = +o.min + q * (o.max - o.min); o.value = v; o.dispatchEvent(new Event('input', { bubbles: true })); };
    document.addEventListener('pointerdown', e => { if (VIEW.turned && e.target.matches('input[type=range]')) { r = { el: e.target, id: e.pointerId }; drag(e); } }); document.addEventListener('pointermove', e => { if (r && r.id === e.pointerId) drag(e); }); for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { if (r && r.id === e.pointerId) { drag(e); r = null; } });
    // menus: drag the soldier or the gun round with a finger
    let d = null; $('menu').addEventListener('pointerdown', e => { if (G.phase === 'menu' && !e.target.closest('button,input,section,aside,nav,.wonbox,.rollbox')) d = { id: e.pointerId, ...spot(e) }; });
    document.addEventListener('pointermove', e => { if (!d || d.id !== e.pointerId) return; const p = spot(e), x = p.x - d.x, y = p.y - d.y; d.x = p.x; d.y = p.y; look.idle = 0; if (!['home', 'settings', 'friend'].includes(view)) { look.yaw += x * .011; look.pitch = clamp(look.pitch + y * .008, -1.2, 1.2); } else agent.yaw += x * .01; });
    for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { if (d && d.id === e.pointerId) d = null; });
}

// ================================================================ every frame while playing
function aimHelp(dt) {
    aimT -= dt; const W = heldW(me); if (me.dead || G.phase !== 'live' || !W || me.blind > .4 || (!cfg.tAssist && !cfg.tAuto)) { aimAt = null; return; }
    const at = e => { const dx = e.x - me.x, dz = e.z - me.z, d = Math.hypot(dx, dz), y = e.y + 1.22 - .42 * (e.cr || 0) - (me.y + eyeOf(me)); return { e, d, a: angDiff(Math.atan2(dx, -dz), me.yaw), b: Math.atan2(y, d) - me.pitch, size: Math.atan2(.30, d) }; };
    if (aimT <= 0) { aimT = .1; let best = null; for (const e of ents) { if (e.dead || e.squad === me.squad) continue; const q = at(e), o = Math.hypot(q.a, q.b * .7); if (q.d > 55 || o > .16 || (best && o > best.o)) continue; if (canSee(me, e)) best = { ...q, o }; } aimAt = best; }
    if (!aimAt || aimAt.e.dead) { aimAt = null; return; } const q = at(aimAt.e), o = Math.hypot(q.a, q.b * .7); aimAt.a = q.a; aimAt.b = q.b; aimAt.size = q.size; aimAt.near = cfg.tAssist && o < q.size * 1.6 + .02;
    const busy = stick.m > .2 || act.fire || [...fingers.values()].some(f => f.look); if (cfg.tAssist && busy && o < .10 && W.mag) { const k = 1 - Math.exp(-dt * 3.0), lim = .22 * dt; if (Math.abs(q.a) > q.size * .4) me.yaw += clamp(q.a * k, -lim, lim); if (Math.abs(q.b) > q.size * .7) me.pitch += clamp(q.b * k * .6, -lim * .5, lim * .5); }
}
function autoShoot(dt) {
    autoT -= dt; holdT -= dt; const W = heldW(me); if (act.fire && !me.dead && W && W.mag && !W.auto && !W.hold && !W.windup && W.kind !== 'sniper' && me.cool <= 0 && holdT <= 0) { trig = true; holdT = Math.max(.17, 66 / W.rpm); }   // holding the button keeps a pistol firing too
    const on = cfg.tAuto && aimAt && !me.dead && !buyOpen && W && W.mag && me.slot !== 'nade' && Math.abs(aimAt.a) < aimAt.size && aimAt.b > -.75 / aimAt.d && aimAt.b < .55 / aimAt.d && (W.kind !== 'sniper' || me.zoom);
    if (on) { if (W.auto) { act.fire = true; autoOn = true; } else if (autoT <= 0) { trig = true; autoT = Math.max(.24, 60 / W.rpm); } } else if (autoOn) { autoOn = false; if (![...fingers.values()].some(f => f.pad === 'fire' || f.pad === 'fire2')) act.fire = false; }
}
const seen_ = {}; function put(k, v) { if (seen_[k] === v) return; seen_[k] = v; return true; }
function touchShow() { const on = running() && !buyOpen; if (put('show', on)) $('touch').style.display = on ? 'block' : 'none'; }
function touchFrame(dt) {
    aimHelp(dt); autoShoot(dt); const W = heldW(me) || {}, dead = me.dead, nade = me.slot === 'nade', d = !dead && gunNear(me);
    for (const f of fingers.values()) if (f.dead && performance.now() - f.wall > 260) act.jump = true;
    if (runLock && (dead || G.phase !== 'live' && G.phase !== 'over' || me.work || act.use)) lockRun(false);
    if (dead && act.crouch) { act.crouch = false; TBTN.crouch.classList.remove('held'); }
    const use = dead ? '' : me.work ? 'Hold' : canDefuse(me) ? 'Hold to defuse' : canPlant(me) ? 'Hold to plant' : d ? 'Pick up ' + WEAPONS[d.gun.id].name : act.use ? 'Hold' : '';
    if (put('use', use)) { TBTN.use.textContent = use; TBTN.use.style.display = use ? '' : 'none'; } if (put('buy', canBuy(me) + G.mode)) { TBTN.buy.style.display = canBuy(me) ? '' : 'none'; TBTN.buy.textContent = isDM() ? 'Guns' : 'Buy'; }
    const aim = !dead && (nade || !!W.scope); if (put('aim', aim + '' + nade)) { TBTN.aim.style.display = aim ? '' : 'none'; TBTN.aim.innerHTML = ico(nade ? 'short' : 'aim'); TBTN.aim.setAttribute('aria-label', nade ? 'Short throw' : 'Scope'); }
    if (put('dead', dead)) $('touch').classList.toggle('dead', dead); if (put('zoom', me.zoom)) TBTN.aim.classList.toggle('held', me.zoom > 0); if (put('mag', !!W.mag)) TBTN.reload.style.display = W.mag ? '' : 'none';
}
