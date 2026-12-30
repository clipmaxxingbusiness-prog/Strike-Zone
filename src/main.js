// STRIKE ZONE — loading, the frame loop, keyboard and mouse.
'use strict';
let locked = false, t0 = 0, fpsN = 0, fpsT = 0, slowN = 0, slowT = 0;
const scoped = () => !me.dead && me.zoom > 0 && !me.work && me.reload <= 0 && !!(heldW(me) || {}).scope && (!heldW(me).hold || me.cool < .75);
addEventListener('resize', () => { measureView(); if (R.T) applySettings(false); });

function aimCamera(dt) {
    let e = me, y = eyeOf(me); if (me.dead) { if (spec) { e = spec; y = eyeOf(spec); } else y = Math.max(.3, EYE - me.deadT * 2.6); } const j = shake * shake * .035 * cfg.shake / 100, run = e.onGround && cfg.bob ? Math.min(1, Math.hypot(e.vx, e.vz) / 5) : 0, snap = e === me ? 1 : 1 - Math.exp(-dt * 14), W = heldW(me);
    cam.x = e.x; cam.y = e.y + y + (e.lift || 0) + Math.sin(time * 9) * run * .018; cam.z = e.z; const yaw = e.yaw + (e === me ? e.punchY : 0) + rnd(-j, j), pit = clamp((me.dead && !spec ? Math.min(.35, me.deadT * .5) : e.pitch + (e === me ? e.punchP : 0)) + rnd(-j, j), -1.55, 1.55);
    cam.yaw += angDiff(yaw, cam.yaw) * snap; cam.pitch += (pit - cam.pitch) * snap; const want = scoped() ? W.scope[me.zoom - 1] : vfov(cfg.fov); cam.fov += (want - cam.fov) * (1 - Math.exp(-dt * 30)); if (Math.abs(want - cam.fov) < .002) cam.fov = want;
}
// one bad frame must never stop the game: the next one is always ordered, and the first few errors go to the console
let badFrames = 0;
let capAt = 0; function frame(now) { requestAnimationFrame(frame); if (cfg.fpsCap && !PHONE) { if (now < capAt - 2) return; capAt = Math.max(capAt + 1000 / cfg.fpsCap, now - 50); } try { oneFrame(now); } catch (e) { if (badFrames++ < 5) console.error(e); } }
function oneFrame(now) {
    const real = (now - t0) / 1000, dt = Math.min(.05, real); t0 = now; fpsN++; fpsT += real; if (fpsT > .5) { if (cfg.fps) $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = fpsT = 0; }
    if (PHONE) touchShow(); Sound.tick();
    if (G.phase === 'menu') { time += dt; menuScene(dt); R.white = 0; }
    else { if (NET.on) { if (PHONE && !paused) touchFrame(dt); netSteps(now); } else if (!paused) { const fast = me.dead && !isDM() && me.deadT > .8 && act.jump && G.phase === 'live' ? 4 : 1; if (PHONE) touchFrame(dt); for (let i = 0; i < fast; i++) update(dt); } if (G.phase === 'freeze') warmSkins(); aimCamera(dt); if (demo && paused) { if (!NET.on) time += dt; demoTick(dt); } else if (demo) demo = null; if (paused && view === 'pstuff') workPics(8); else paintNeeded(); drawScene(); const b = me.dead ? (spec ? 0 : me.blind) : me.blind; R.white = clamp(b / 1.1, 0, 1) ** 1.6; if (cfg.darkFlash) { const d = $('dark'); d.style.opacity = R.white; R.white = 0; } else if ($('dark').style.opacity !== '0') $('dark').style.opacity = '0'; R.studio = false; }
    R.frame({ o: [cam.x, cam.y, cam.z], B: basis(cam.yaw, cam.pitch), fov: cam.fov }, time); if (G.phase !== 'menu' && G.phase !== 'end') drawHud(); autoQuality(real);
}
// "Auto" quality: if the game stays under about 45 FPS for a while, go one step down
const Capped = { from: null, fps: 0, stop: false, bad: false };
const LEVELS = ['low', 'medium', 'high', 'ultra'], AutoPC = { calm: 0, tried: {}, from: null, fps: 0, up: null };
function setAuto(q) { autoLevel = q; store.set(AUTOKEY, { q }); applySettings(); drawSettings(); slowN = slowT = 0; AutoPC.calm = 0; }
function autoQuality(real) {
    if (!PHONE) return autoPC(real); if (cfg.quality !== 'auto' || document.hidden || real > .5 || R.gi.done < BAKE_DIRS || autoLevel === 'mini' || Capped.stop) { slowN = slowT = 0; return; } slowN++; slowT += real; if (slowT <= 3) return; const f = slowN / slowT;
    if (Capped.from) { if (f < Capped.fps * 1.12) { autoLevel = Capped.from; Capped.stop = true; Capped.from = null; store.set(AUTOKEY, { q: autoLevel }); applySettings(); slowN = slowT = 0; return; } Capped.from = null; }   // lower quality didn't help: the phone itself limits the speed (battery saver), so go back
    if (f < 42 && !Capped.bad) { Capped.bad = true; slowN = slowT = 0; return; } Capped.bad = false;   // one slow moment is not enough, wait for a second one
    if (f < 42) { Capped.from = autoLevel; Capped.fps = f; autoLevel = { ultra: 'high', high: 'medium', medium: 'low' }[autoLevel] || 'mini'; store.set(AUTOKEY, { q: autoLevel }); applySettings(); drawSettings(); } slowN = slowT = 0;
}
// computers: down after two slow stretches in a row while you are really playing, back again if that didn't help (then something else was slow), and up again when there is room
function autoPC(real) {
    if (cfg.quality !== 'auto' || document.hidden || !document.hasFocus() || real > .25 || R.gi.done < BAKE_DIRS || G.phase === 'menu' || G.phase === 'end' || paused) { slowN = slowT = 0; return; } slowN++; slowT += real; if (slowT <= 4) return;
    const f = slowN / slowT, i = Math.max(0, LEVELS.indexOf(autoLevel)), A = AutoPC, cap = cfg.fpsCap ? cfg.fpsCap * .92 : 999; slowN = slowT = 0;
    if (A.up) { const u = A.up; A.up = null; if (f < Math.min(cap, 52)) { A.tried[autoLevel] = 1; setAuto(u); } return; }
    if (A.from) { const w = A.from; A.from = null; if (f < A.fps * 1.12) { A.tried = { stay: 1 }; setAuto(w); return; } }
    const slow = f < Math.min(cap, autoLevel === 'ultra' ? 52 : 45); if (slow && !A.tried.stay && i > 0) { A.calm = 0; if (!A.bad) { A.bad = true; return; } A.bad = false; A.from = autoLevel; A.fps = f; setAuto(LEVELS[i - 1]); return; } A.bad = false;
    if (!slow && f > Math.min(cap, 57) && i < 3 && !A.tried[LEVELS[i + 1]]) { if (++A.calm >= 3) { A.up = autoLevel; setAuto(LEVELS[i + 1]); } } else A.calm = 0;
}

// ================================================================ input. `act` holds what you are doing, whatever keys you picked
const isDown = {};
function press(code) {
    if (Chat.open) return;
    const a = Object.keys(binds).find(k => binds[k] === code), n = /^Digit(\d)$/.exec(code); if (buyOpen && n) return buyKey(+n[1]); if (buyOpen && (code === 'Mouse0' || code === 'Mouse2')) return buyClick(code === 'Mouse2'); if (a) doAct(a);
}
function doAct(a) {
    if (me.dead && a === 'fire') return specNext(); if (cfg.crouchT && (a === 'crouch' || a === 'crouch2')) { act.crouch = !act.crouch; return; } if (cfg.walkT && a === 'walk') { act.walk = !act.walk; return; } act[a] = true; const slot = { slot1: 'primary', slot2: 'pistol', slot5: 'bomb' }[a], nade = { nadeHe: 'he', nadeFlash: 'flash', nadeSmoke: 'smoke', nadeDecoy: 'decoy' }[a];
    if (a === 'fire') trig = true; else if (a === 'alt') zoomStep(); else if (a === 'buy') { if (buyOpen) closeBuy(); else openBuy(); } else if (slot) switchTo(me, slot); else if (a === 'slot3') switchTo(me, me.slot === 'knife' && me.guns.zeus ? 'zeus' : 'knife'); else if (a === 'slot4') cycleNade(); else if (nade && me.nades.includes(nade)) switchTo(me, 'nade', nade); else if (a === 'nadeFire') { const f = me.nades.find(x => NADES[x].fire); if (f) switchTo(me, 'nade', f); }
    else if (a === 'reload' && !me.dead) startReload(me); else if (a === 'last') switchTo(me, hasSlot(me, me.last) ? me.last : bestSlot(me)); else if (a === 'drop' && !me.dead && !me.work) dropHeld(); else if (a === 'use') pressUse(); else if (a === 'inspect') startInspect(); else if (a === 'chatAll' || a === 'chatTeam') Chat.show(true, a === 'chatAll' || isFFA()); else if (a === 'mute') announce(Sound.toggle() ? 'Sound off' : 'Sound on');
}
const release = code => { const a = Object.keys(binds).find(k => binds[k] === code); if (!a || cfg.crouchT && (a === 'crouch' || a === 'crouch2') || cfg.walkT && a === 'walk') return; act[a] = false; if (a === 'alt' && cfg.scopeH && !PHONE && (heldW(me) || {}).scope) me.zoom = 0; };
// right-click: first zoom, second zoom, back to normal
function zoomStep() { const W = heldW(me); if (me.dead || !W || !W.scope || me.reload > 0) return; me.zoom = cfg.scopeH && !PHONE ? 1 : (me.zoom + 1) % (W.scope.length + 1); Sound.play('switch'); }
function cycleNade() { const k = Object.keys(NADES).filter(n => me.nades.includes(n)); if (!k.length) return; switchTo(me, 'nade', me.slot === 'nade' ? k[(k.indexOf(me.nade) + 1) % k.length] : me.nade && k.includes(me.nade) ? me.nade : k[0]); }
addEventListener('keydown', e => {
    if (waiting) { e.preventDefault(); takeBind(e.code); return; } if (e.code === 'Escape' && !e.repeat && !paused && G.phase !== 'menu') { e.preventDefault(); Keys.at = -9e9; if (buyOpen) closeBuy(); else if (locked) document.exitPointerLock(); return; }
    if (paused || G.phase === 'menu') { if (e.code === 'Escape' && !e.repeat && document.fullscreenElement && view !== 'psettings') document.exitFullscreen(); if (e.code === 'Escape' && G.phase !== 'menu' && G.phase !== 'end' && (view === 'psettings' || view === 'pkeys' || view === 'pstuff')) { view = 'home'; showMenu('pause'); } return; }
    if (e.ctrlKey || Object.values(binds).includes(e.code) || ['Space', 'Tab', 'Slash', 'Quote'].includes(e.code)) e.preventDefault(); if (e.repeat || isDown[e.code]) return; isDown[e.code] = true; press(e.code);
});
addEventListener('keyup', e => { isDown[e.code] = false; release(e.code); });
addEventListener('mousedown', e => { if (!paused && !PHONE) press('Mouse' + e.button); }); addEventListener('mouseup', e => PHONE || release('Mouse' + e.button));
addEventListener('contextmenu', e => e.preventDefault());
// Ctrl is crouch: without the first part, crouching and scrolling to another gun makes the browser zoom the page
addEventListener('wheel', e => { if (e.ctrlKey && !paused && G.phase !== 'menu' && G.phase !== 'end') e.preventDefault(); if (paused || buyOpen || me.dead) return; const s = ['primary', 'pistol', 'knife', 'nade', 'bomb'].filter(k => hasSlot(me, k)), i = s.indexOf(me.slot); switchTo(me, s[(i + (e.deltaY > 0 ? 1 : -1) + s.length) % s.length]); }, { passive: false });
addEventListener('mousemove', e => {
    if (paused || PHONE) return; if (buyOpen) { if (locked) moveCursor(e.movementX, e.movementY); else moveCursor(e.clientX, e.clientY, true); return; }
    if (!locked || me.dead || Math.abs(e.movementX) > 900) return; const k = cfg.sens * .022 * DEG * (scoped() ? cfg.zoomSens * Math.tan(cam.fov / 2) / Math.tan(vfov(cfg.fov) / 2) : 1); me.yaw += e.movementX * k; me.pitch = clamp(me.pitch - e.movementY * k * (cfg.invert ? -1 : 1), -1.5, 1.5);
});
// full screen, and holding on to browser keys while in it (Ctrl + W would close the tab otherwise)
const Keys = {
    need: false, held: false, at: -9e9,
    async look() { try { this.need = !!(navigator.keyboard && navigator.keyboard.lock) && (await navigator.permissions.query({ name: 'keyboard-lock' })).state === 'prompt'; if (!this.need) this.ask(); } catch (e) { this.need = false; this.ask(); } },
    async ask() { try { await navigator.keyboard.lock(); this.held = true; } catch (e) { this.held = false; } },
    full() { if (!cfg.fullAuto || document.fullscreenElement || (navigator.userActivation && !navigator.userActivation.isActive) || !document.documentElement.requestFullscreen) return; this.at = performance.now(); const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(() => { this.at = performance.now(); if (PHONE && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }, () => { this.at = -9e9; }); },
};
if (!PHONE) Keys.look();
addEventListener('beforeunload', e => { saveBag(); if (G.phase !== 'menu' && G.phase !== 'end') { e.preventDefault(); e.returnValue = ''; } });
// Chrome refuses to grab the mouse again for about a second after Esc, so keep trying for a moment
function grabMouse(tries = 6, raw = cfg.raw) {
    if (locked) return; const fail = e => { if (locked) return; if (raw && e && e.name === 'NotSupportedError') return grabMouse(tries, false); if (tries > 0) setTimeout(() => grabMouse(tries - 1, raw), 300); else if ($('msg')) $('msg').textContent = 'The browser did not let the game use the mouse. Click again.'; };
    try { const p = cv.requestPointerLock(raw ? { unadjustedMovement: true } : undefined); if (p && p.catch) p.catch(fail); } catch (e) { fail(e); }
}
function enterGame() { if (PHONE) { touchPlay(); Keys.full(); return; } grabMouse(); Keys.full(); }
document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === cv; for (const o of [act, isDown, keys]) Object.keys(o).forEach(k => { o[k] = false; }); trig = false;
    if (locked) { paused = false; $('menu').style.display = 'none'; $('hud').classList.remove('off'); } else if (G.phase !== 'menu' && G.phase !== 'end' && !paused && performance.now() - Keys.at < 1500) { grabMouse(5); }   // going full screen can drop the mouse for a moment
    else if (G.phase !== 'menu' && G.phase !== 'end') { if (paused) return; if (Chat.open) Chat.show(false); paused = true; view = 'home'; leaving = false; closeBuy(); showMenu('pause'); }
});

// ================================================================ loading, in small bites so the bar moves
(async function load() {
    const step = async (t, p) => { $('loadtxt').textContent = t; $('loadbar').style.width = p + '%'; await new Promise(r => setTimeout(r, 16)); };
    try {
        await step('Building the map', 10); if (!MAPS[pick_.map]) pick_.map = 'sahil'; loadMap(pick_.map); await step('Painting the walls', 25); applySettings(false); await step('Packing the armory', 45); const ids = Object.keys(MODEL); for (let i = 0; i < ids.length; i++) { const m = MODEL[ids[i]]; PICS[ids[i]] = snapshot(partsOf(ids[i]), NADES[ids[i]] || ids[i] === 'bomb' || ids[i] === 'case' || GEAR[ids[i]] ? 130 : 340, 130, m.box); if (i % 8 === 7) await step('Packing the armory', 45 + 45 * i / ids.length); }
        await step('Letting the sun in', 95); rebuildTargets(); agent = { side: pick_.side, look: Math.floor(rnd(5)), yaw: .35 }; showMenu('main'); t0 = performance.now(); requestAnimationFrame(t => { frame(t); $('load').remove(); });
    } catch (e) { $('loadtxt').textContent = 'Something went wrong while loading: ' + e.message; throw e; }
})();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); saveBag(); const d = document.createElement('div'); d.id = 'load'; d.innerHTML = '<h1>STRIKE ZONE</h1><p>Your device took the graphics memory back. Tap to load the game again. Your coins and skins are safe.</p>'; d.onclick = () => location.reload(); document.body.append(d); });
window.__fps = { G, me, get ents() { return ents; }, get bots() { return bots; }, cam, act, plan, cfg, setPaused(v) { paused = v; if (!v) { $('menu').style.display = 'none'; $('hud').classList.remove('off'); } } };   // for automated tests
