// STRIKE ZONE — playing the sounds: direction, distance, walls in between, echo, volume groups. The sounds themselves are made in synth.js.
'use strict';
const Sound = (() => {
    let ac = null, master, duck, wet, bus = {}, muted = false, vol = { all: 1, guns: 1, steps: 1, amb: .6 }, live = 0, amb = null, loops = [], own = [], lastStep = 0, warm = null;
    const MAXV = PHONE ? 24 : 60, HRTF = !PHONE, CACHE = new Map(), STEP = { sahil: 'sand', serpent: 'grass', frostport: 'snow', vigna: 'stone', depot: 'stone', brugg: 'stone', redrock: 'sand', lantern: 'stone', corvin: 'grass', transit: 'stone', palmera: 'sand', boneyard: 'sand', summit: 'snow' };
    // name: [loudness, how far it carries in metres, volume group, share of echo]
    const SPEC = {
        step: [.50, 7.5, 'steps', .025], splash: [.62, 10, 'steps', .06], horn: [.75, 34, 'fx', .3], rumble: [.95, 17, 'fx', .1], land: [.6, 7, 'steps', .04], hit: [.42, 0, 'fx', 0], headhit: [.50, 0, 'fx', 0], ouch: [.5, 5, 'fx', .05], die: [.75, 9, 'fx', .16], hitwall: [.5, 6, 'fx', .14], whiz: [.55, 0, 'fx', 0], beep: [.62, 13, 'fx', .22], planting: [.42, 8, 'fx', .1], planted: [.38, 0, 'ui', .1], defusing: [.55, 10, 'fx', .12], defused: [.6, 14, 'fx', .15], explosion: [1.5, 70, 'fx', .4], he: [1.25, 26, 'fx', .4], flash: [1.1, 20, 'fx', .4], smoke: [.7, 13, 'fx', .2], fizz: [.5, 10, 'fx', .1], ignite: [.85, 13, 'fx', .2], throw: [.4, 7, 'fx', .05], bounce: [.5, 9, 'fx', .16], clink: [.5, 9, 'fx', .16], pop: [.7, 12, 'fx', .2],
        pin: [.34, 5, 'fx', 0], casing: [.10, 2, 'fx', .06], swish: [.42, 5, 'fx', .03], zap: [.9, 14, 'guns', .2], empty: [.34, 3, 'fx', 0], pickup: [.40, 4, 'fx', 0], switch: [.30, 0, 'fx', 0], draw: [.32, 0, 'fx', 0], drawknife: [.26, 0, 'fx', .05], cloth: [.24, 0, 'fx', 0], metal: [.2, 0, 'fx', 0], tick: [.20, 0, 'ui', 0], buy: [.34, 0, 'ui', 0], sell: [.32, 0, 'ui', 0], cash: [.15, 0, 'ui', 0], no: [.25, 0, 'ui', 0], reel: [.24, 0, 'ui', 0], reveal: [.32, 0, 'ui', .12], nice: [.34, 0, 'ui', .16], jackpot: [.42, 0, 'ui', .2], round: [.28, 0, 'ui', .1], go: [.42, 0, 'ui', .1], win: [.40, 0, 'ui', .16], lose: [.38, 0, 'ui', .16],
    };
    const ready = () => ac && !muted && ac.state === 'running';
    function start() {
        if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
        const G_ = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = ac.createDynamicsCompressor(); Object.assign(lim.threshold, { value: -13 }); lim.knee.value = 10; lim.ratio.value = 7; lim.attack.value = .002; lim.release.value = .16;
        master = G_(.8 * vol.all, ac.destination); lim.connect(master); duck = ac.createBiquadFilter(); duck.type = 'lowpass'; duck.frequency.value = 20000; duck.connect(lim); for (const k of ['guns', 'steps', 'fx', 'amb']) bus[k] = G_(1, duck); bus.ui = G_(1, lim); volumes();
        try { const c = ac.createConvolver(), x = SYN.echo(PHONE ? .7 : 1.5, 2600, 5), b = ac.createBuffer(1, x.length, ac.sampleRate); b.getChannelData(0).set(x); c.normalize = true; c.buffer = b; c.connect(duck); wet = G_(1, c); } catch (e) { wet = null; console.warn('no echo', e); }   // the echo has to run at the speed of the sound card (48000 on most devices), other sounds may differ
        warmUp();
    }
    function buf(key, make) { let b = CACHE.get(key); if (!b) { const x = make(); b = ac.createBuffer(1, x.length, SYN.SR); b.getChannelData(0).set(x); CACHE.set(key, b); } return b; }
    const get = (n, v = 0) => buf(n + v, () => SYN.make(n, v)), gun = (id, v) => buf('gun ' + id + v, () => SYN.shot(id, v)), foot = (k, v) => buf('step ' + k + v, () => SYN.step(k, v)), part = (n, f) => buf('part ' + n + f.toFixed(2), () => SYN.part(n, f));
    // make the sounds in small bites while nothing is going on, so the first shot does not stutter
    function warmUp() {
        const L = []; for (const k of new Set(Object.values(STEP))) for (let v = 0; v < 8; v++) L.push(() => foot(k, v)); for (const n of ['hit', 'headhit', 'tick', 'empty', 'draw', 'drawknife', 'pickup', 'buy', 'round', 'go', 'land', 'casing', 'whiz', 'hitwall', 'ouch', 'die', 'bounce', 'swish', 'cloth', 'metal', 'cash']) for (let v = 0; v < SYN.variants(n); v++) L.push(() => get(n, v));
        for (const id in SYN.G) for (let v = 0; v < 2; v++) L.push(() => gun(id, v)); for (const id of ['ak47', 'usp', 'm4a4', 'awp', 'mac10']) for (const [, n] of SYN.plan(id)) L.push(() => part(n, SYN.pitch(id))); for (const n of SYN.names) for (let v = 0; v < SYN.variants(n); v++) L.push(() => get(n, v));
        let i = 0; warm = setInterval(() => { if (G.phase === 'live' && !paused) return; const t = performance.now(); while (i < L.length && performance.now() - t < 6) L[i++](); if (i >= L.length) clearInterval(warm); }, 40);
    }
    function volumes() { if (!ac) return; master.gain.value = muted ? 0 : .8 * vol.all; bus.guns.gain.value = vol.guns; bus.steps.gain.value = vol.steps; bus.amb.gain.value = vol.amb; bus.ui.gain.value = vol.ui === undefined ? 1 : vol.ui; }
    // where something is, seen from the camera: distance, right, ahead, and whether a wall is in between
    function where(p) { const dx = p.x - cam.x, dz = p.z - cam.z, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), y = p.y === undefined ? heightAt(p.x, p.z) : p.y, dy = y + 1.2 - cam.y; return { d: Math.hypot(dx, dz, dy), r: dx * c + dz * s, f: dx * s - dz * c, u: dy, y: y + 1.2 }; }
    const wall = (p, w) => w.d > 1.5 && !clearLine(cam.x, cam.y, cam.z, p.x, w.y, p.z);
    // plays one buffer. o: loud, p (place), reach, group, echo, rate, wait (seconds), soft (0 to 1: how much walls dull it)
    function emit(b, o) {
        let g = o.loud, cut = 20000, w = null, echo = o.echo || 0, wait = o.wait || 0; if (o.p) { w = where(o.p); g *= 1 / (1 + (w.d / o.reach) ** 2); if (g * vol[o.group === 'steps' ? 'steps' : 'all'] < .006) return null; cut = 20000 / (1 + (w.d / 26) ** 1.3); if (wall(o.p, w)) { cut = Math.min(cut, lerp(5000, 900, o.soft === undefined ? 1 : o.soft) / (1 + w.d / 40)); g *= .72; echo *= 1.5; } echo *= 1 + Math.min(1.6, w.d / 18); wait += w.d > 12 ? w.d / 343 : 0; }
        if (live >= MAXV && g < .2) return null; const s = ac.createBufferSource(), a = ac.createGain(), t = ac.currentTime + wait; s.buffer = b; s.playbackRate.value = o.rate || 1; s.loop = !!o.loop; a.gain.value = g; let n = s; if (cut < 15000) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .5; n.connect(f); n = f; } n.connect(a); n = a; let pan = null;
        if (w && w.d > .6) { pan = HRTF ? ac.createPanner() : ac.createStereoPanner(); if (HRTF) { pan.panningModel = 'HRTF'; pan.distanceModel = 'linear'; pan.rolloffFactor = 0; } aim(pan, w); n.connect(pan); n = pan; }
        n.connect(bus[o.group || 'fx']); if (wet && echo > .01) { const e = ac.createGain(); e.gain.value = echo * (vol[o.group] === undefined ? 1 : vol[o.group]); a.connect(e); e.connect(wet); } live++; s.onended = () => { live--; }; s.start(t); return { s, a, pan };
    }
    function aim(pan, w) { if (HRTF) { const L = Math.max(.5, w.d); if (pan.positionX) { pan.positionX.value = w.r / L; pan.positionY.value = w.u / L; pan.positionZ.value = -w.f / L; } else pan.setPosition(w.r / L, w.u / L, -w.f / L); } else pan.pan.value = clamp(w.r / Math.max(1, Math.hypot(w.r, w.f)), -1, 1) * .85; }
    const fade = (v, t = .05) => { if (!v) return; try { const T = ac.currentTime; v.a.gain.cancelScheduledValues(T); v.a.gain.setValueAtTime(v.a.gain.value, T); v.a.gain.linearRampToValueAtTime(0, T + t); v.s.stop(T + t + .01); } catch (e) { /* already over */ } };
    function sound(n, p, k = 1, wait = 0, rate = 1) { const S = SPEC[n]; if (!S) return null; return emit(get(n, Math.floor(Math.random() * SYN.variants(n))), { loud: S[0] * k, p: S[1] ? p : null, reach: S[1], group: S[2], echo: S[3], rate: rate * (S[2] === 'ui' || n === 'beep' ? 1 : rnd(.96, 1.04)), wait, soft: n === 'explosion' ? .2 : n === 'step' ? .75 : 1 }); }
    // your own steps are quiet: you hear yourself all the time, what matters are the others
    function footstep(e, land) { const k = STEP[MAP.id] || 'stone'; let v = Math.floor(rnd(8)); if (v === lastStep) v = (v + 3) % 8; lastStep = v; const mine = e === me && !me.dead, S = SPEC[land ? 'land' : 'step'], foot_ = e.footL = !e.footL; emit(land ? get('land') : foot(k, v), { loud: S[0] * (mine ? .22 : 1) * rnd(.72, 1.05) * (foot_ ? .92 : 1), p: mine ? null : e, reach: S[1], group: 'steps', echo: S[3], rate: rnd(.90, 1.10) * (foot_ ? .97 : 1.02), soft: .7 }); }
    const LOUD = W => W.id === 'awp' ? 1.05 : W.kind === 'sniper' ? .92 : W.kind === 'shotgun' ? .95 : W.id === 'deagle' || W.id === 'r8' ? .88 : W.kind === 'mg' ? .78 : W.kind === 'rifle' ? .76 : W.kind === 'smg' ? .60 : .64;
    function shot(id, e) {
        if (!ready()) return; const W = WEAPONS[id], mine = e === me && !me.dead, p = mine ? null : e; if (W.zap) { sound('zap', p); return; } if (W.melee) { sound('swish', p); return; }
        fade(e.voice, .09); const q = W.quiet; e.voice = emit(gun(id, Math.floor(rnd(2))), { loud: LOUD(W) * (q ? .52 : 1) * (mine ? .74 : 1), p, reach: q ? 8 : W.id === 'awp' ? 38 : W.slot === 'pistol' || W.kind === 'smg' ? 21 : 28, group: 'guns', echo: q ? .04 : .15, rate: rnd(.975, 1.03), soft: .55 });
        const f = SYN.pitch(id), near = mine || flat(e, cam) < 9; if (near && W.hold && W.kind === 'sniper') { own.push(piece('back', f, .50, p), piece('fwd', f, .92, p)); } else if (near && W.hold && W.kind === 'shotgun') own.push(piece('back', f, .30, p), piece('fwd', f, .47, p)); if (mine && W.kind !== 'sniper') sound('casing', null, 1, rnd(.42, .62));
        // a bullet that passes close to your head
        if (!mine && e.squad !== undefined && e.squad !== me.squad && !me.dead && e.yaw !== undefined) { const dx = cam.x - e.x, dz = cam.z - e.z, al = dx * Math.sin(e.yaw) - dz * Math.cos(e.yaw), si = Math.abs(dx * Math.cos(e.yaw) + dz * Math.sin(e.yaw)); if (al > 5 && si < 1.7 && Math.random() < .8 && clearLine(cam.x, cam.y, cam.z, e.x, e.y + 1.5, e.z)) sound('whiz', null, 1 - si * .35, .02); }
    }
    const piece = (n, f, wait, p, k = .5) => emit(part(n, f), { loud: k, p, reach: 6, group: 'fx', echo: .04, wait, rate: rnd(.98, 1.02) });
    // a sound may fail, the game may not: every call from outside is caught here
    const safe = o => { const said = new Set(); for (const k of Object.keys(o)) { const d = Object.getOwnPropertyDescriptor(o, k); if (typeof d.value !== 'function') continue; const f = d.value; o[k] = (...a) => { try { return f(...a); } catch (e) { if (!said.has(k)) { said.add(k); console.warn('sound', k, e); } return null; } }; } return o; };
    return safe({
        start, volume(v, g, s, a, u = 1) { vol = { all: v, guns: g, steps: s, amb: a, ui: u }; volumes(); }, toggle() { muted = !muted; volumes(); return muted; },
        play(n) { if (!ready()) return; if (n === 'switch') { const id = heldId(me); sound(id === 'knife' ? 'drawknife' : 'draw', null, 1, 0, clamp(SYN.pitch(id), .8, 1.25)); return; } sound(n); },
        at(n, p) { if (!ready()) return; if (n === 'step' || n === 'land') footstep(p, n === 'land'); else sound(n, p === me && !me.dead ? null : p); }, shot,
        reload(id, t, e) { if (!ready()) return; const mine = e === me && !me.dead; if (!mine && flat(e, cam) > 14) return; const f = SYN.pitch(id), L = SYN.plan(id).map(([a, n]) => piece(n, f, a * t, mine ? null : e, mine ? .55 : .75)); if (mine) own.push(...L); },
        // one single part of a gun being handled, heard by everybody close by
        part(n, id, e, wait = 0) { if (!ready()) return; const mine = e === me && !me.dead; if (!mine && flat(e, cam) > 14) return; const v = piece(n, SYN.pitch(id), wait, mine ? null : e, mine ? .55 : .75); if (mine && v) own.push(v); },
        hush() { if (ac) own.forEach(v => fade(v, .03)); own = []; },   // another gun in hand: the reload stops
        handling(n, k = 1, rate = 1) { if (ready()) { const v = SYN.names.includes(n) ? sound(n, null, k, 0, rate) : piece(n, rate, 0, null, .4 * k); if (v) own.push(v); if (own.length > 24) own.splice(0, 12); } },
        ring(t) { if (!ready()) return; const T = ac.currentTime, v = emit(get('tinnitus'), { loud: .16 * Math.min(1, t / 2.5), group: 'ui' }); if (v) { v.a.gain.setValueAtTime(v.a.gain.value, T + t * .6); v.a.gain.linearRampToValueAtTime(0, T + Math.min(3.9, t + .8)); } const f = duck.frequency; f.cancelScheduledValues(T); f.setValueAtTime(Math.max(420, 2600 - t * 560), T); f.setValueAtTime(Math.max(420, 2600 - t * 560), T + t * .35); f.exponentialRampToValueAtTime(20000, T + t + .4); },
        fire(p, t) { if (!ready()) return null; const v = emit(buf('fireloop', () => SYN.make('fireloop')), { loud: .001, p: null, group: 'fx', loop: true }); if (!v) return null; const L = { v, p, t }; const pan = ac.createStereoPanner(); v.a.disconnect(); v.a.connect(pan); pan.connect(bus.fx); L.pan = pan; loops.push(L); return () => { loops = loops.filter(q => q !== L); fade(v, .4); }; },
        // once per frame: fires follow your head, and the background fits the map
        tick() {
            if (!ac || ac.state !== 'running') return; for (const L of loops) { const w = where(L.p), T = ac.currentTime; L.v.a.gain.setTargetAtTime(.75 / (1 + (w.d / 8) ** 2), T, .08); L.pan.pan.setTargetAtTime(clamp(w.r / Math.max(1.5, Math.hypot(w.r, w.f)), -1, 1) * .8, T, .05); }
            const id = MAP && MAP.id, on = id && !document.hidden; if (amb && (amb.id !== id || !on)) { fade(amb.v, 1); amb = null; } if (on && !amb && !muted && vol.amb > 0 && (G.phase !== 'live' || CACHE.has('amb ' + id))) { const v = emit(buf('amb ' + id, () => SYN.ambient(id)), { loud: .34, group: 'amb', loop: true }); if (v) { const T = ac.currentTime; v.a.gain.setValueAtTime(0, T); v.a.gain.linearRampToValueAtTime(.34, T + 2); amb = { id, v }; } }
        },
        get state() { return { on: !!ac && ac.state, live, cached: CACHE.size, amb: amb && amb.id, loops: loops.length, echo: !!wet }; },
    });
})();
