// STRIKE ZONE — the sound workshop. Every sound is built here from layers (crack, body, thump, moving metal, echo); there are no audio files.
'use strict';
const SYN = (() => {
    const SR = 44100, T2 = Math.PI * 2, N = s => Math.max(1, Math.round(s * SR)), zero = s => new Float32Array(N(s));
    const dice = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5) >>> 0) / 4294967296); };
    const hash = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) + 1; };
    // filters: low, high, band
    function filt(x, type, f, q = .707) {
        const w = T2 * Math.min(f, SR * .45) / SR, c = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a; let b0, b1, b2; if (type === 'low') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'high') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else { b0 = a; b1 = 0; b2 = -a; }
        b0 /= a0; b1 /= a0; b2 /= a0; const a1 = -2 * c / a0, a2 = (1 - a) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } return x;
    }
    const noise = (s, r) => { const o = zero(s); for (let i = 0; i < o.length; i++) o[i] = r() * 2 - 1; return o; };
    // fade in over `a` seconds, then fall to a third every `d` seconds
    const one = x => peak(x, 1);   // same height for every layer, so the mix below means what it says
    const shape = (x, a, d) => { const na = Math.max(1, a * SR), k = Math.exp(-1 / (d * SR)); let e = 1; for (let i = 0; i < x.length; i++) { if (i < na) x[i] *= i / na; else { x[i] *= e; e *= k; } } return x; };
    const put = (o, x, at = 0, g = 1) => { const s = Math.round(at * SR); for (let i = Math.max(0, -s); i < x.length && s + i < o.length; i++) o[s + i] += x[i] * g; return o; };
    const sat = (x, k) => { const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; };
    const peak = (x, p = .95) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= p / m; const e = Math.min(x.length, 400); for (let i = 0; i < e; i++) x[x.length - 1 - i] *= i / e; return x; };
    // a falling or steady tone
    const tone = (s, f0, f1, d, wave = 0, a = .002) => { const o = zero(s); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, f = f1 + (f0 - f1) * Math.exp(-t / (s * .25)); p += T2 * f / SR; o[i] = Math.sin(p) + (wave ? wave * (Math.sin(2 * p) * .5 + Math.sin(3 * p) * .33 + Math.sin(5 * p) * .2) : 0); } return shape(o, a, d); };
    // struck metal, wood or glass: a handful of ringing tones that are not in tune with each other
    const ring = (s, f, d, r, n = 6, spread = 1) => { const o = zero(s); for (let k = 0; k < n; k++) { const q = f * (1 + k * .62 * spread + r() * .35 * spread), dd = d / (1 + k * .45), a = 1 / (1 + k * .55), ph = r() * 6; if (q > 17000) continue; const c = T2 * q / SR, e = Math.exp(-1 / (dd * SR)); let v = a; for (let i = 0; i < o.length; i++) { o[i] += Math.sin(i * c + ph) * v; v *= e; } } return o; };
    const hiss = (s, type, f, q, a, d, r) => shape(filt(noise(s, r), type, f, q), a, d);
    // one part of a gun moving: a dull knock, a scrape and a little metal
    const clack = (f, r, { d = .022, metal = .5, dull = .6, len = .11 } = {}) => { const o = zero(len); put(o, one(hiss(len, 'band', f, 1.1, .0004, d * .45, r)), 0, 1); put(o, one(ring(len, f * 1.35, d, r, 5)), 0, metal * .42); put(o, tone(len, f * .30, f * .17, d * .6), 0, dull * .30); return peak(o, .9); };
    const slide = (s, f, r, up = 1) => { const x = noise(s, r); for (let i = 0; i < x.length; i++) { const t = i / x.length; x[i] *= Math.sin(t * Math.PI) ** 1.4 * (.6 + .4 * Math.sin(i * .021 * (1 + t * up))); } return filt(x, 'band', f, .9); };
    const seq = (s, L) => { const o = zero(s); for (const [t, x, g = 1] of L) put(o, x, t, g); return o; };

    // ---------------------------------------------------------------- gunshots
    // low = pitch of the thump, body = where the bang sits, d = how long the bang lasts, crack = sharp edge, mech = moving parts, tail = echo in seconds, dark = how dull the echo is, drive = how hard it hits
    const G = {
        glock: [120, 1250, .026, .75, .45, .34, 900, 2.6], usp: [150, 1700, .020, 0, .75, .10, 1500, 1.3], p2000: [115, 1150, .028, .7, .45, .36, 880, 2.6], dualies: [112, 1320, .026, .8, .45, .36, 950, 2.7], p250: [105, 1050, .031, .8, .5, .40, 820, 2.9], tec9: [118, 1480, .025, .85, .55, .36, 1000, 2.8], fiveseven: [125, 1650, .024, .95, .45, .36, 1150, 2.6], cz75: [122, 1380, .024, .8, .5, .32, 1000, 2.7], deagle: [68, 780, .052, 1, .5, .70, 620, 4.2], r8: [62, 700, .058, 1, .3, .75, 580, 4.4],
        mac10: [128, 1000, .022, .6, .65, .26, 850, 2.6], mp9: [135, 1500, .020, .75, .5, .26, 1050, 2.5], mp7: [140, 1750, .019, .7, .5, .25, 1200, 2.3], mp5: [160, 1900, .017, 0, .85, .08, 1500, 1.2], ump45: [98, 820, .028, .5, .6, .30, 700, 2.8], p90: [138, 1600, .019, .8, .45, .27, 1150, 2.5], bizon: [126, 1200, .021, .6, .65, .26, 900, 2.4],
        nova: [58, 560, .070, .85, .3, .85, 520, 4.8], xm1014: [64, 640, .058, .85, .55, .70, 580, 4.4], sawedoff: [52, 600, .078, 1, .3, .80, 540, 5.2], mag7: [62, 720, .062, 1, .3, .72, 600, 4.8], m249: [78, 860, .038, .95, .65, .50, 700, 3.8], negev: [84, 960, .034, 1, .75, .46, 780, 3.6],
        galil: [92, 1050, .036, .9, .6, .46, 800, 3.4], famas: [100, 1350, .031, 1, .5, .42, 950, 3.2], ak47: [76, 820, .046, 1, .7, .58, 680, 4.0], m4a4: [94, 1180, .037, 1, .5, .50, 860, 3.5], m4a1s: [125, 1450, .024, .12, .8, .14, 1300, 1.6], sg553: [86, 1000, .041, 1, .5, .54, 780, 3.7], aug: [96, 1280, .036, .95, .45, .48, 900, 3.4],
        ssg08: [72, 900, .055, 1, .15, .85, 680, 4.0], awp: [46, 520, .095, 1, .1, 1.45, 480, 6.0], g3sg1: [66, 760, .056, 1, .6, .74, 620, 4.4], scar20: [70, 820, .053, 1, .5, .72, 660, 4.3],
    };
    function shot(id, v = 0) {
        const [low, body, d, crack, mech, tail, dark, drive] = G[id] || G.glock, r = dice(hash(id) + v * 977), S = .10 + tail * 1.25, o = zero(S), quiet = crack < .2;
        if (quiet) { put(o, one(hiss(.12, 'band', body, .8, .0015, d, r)), 0, 1); put(o, one(hiss(.09, 'low', 620, .7, .001, d * 1.2, r)), 0, .45); put(o, tone(.1, low * 1.8, low, .02), 0, .16); put(o, one(hiss(.05, 'high', 5200, .7, .0004, .006, r)), 0, .22 + crack); }
        else {
            const w = zero(.012), n = w.length; for (let i = 0; i < n; i++) { const t = i / n; w[i] = (1 - 3.2 * t) * Math.exp(-t * 4.5); } put(o, w, 0, .5);   // the pressure wave
            put(o, one(hiss(.03, 'high', 3400, .7, .0002, .0042, r)), 0, crack * .55); put(o, one(hiss(.05, 'band', 5200, .8, .0002, .010, r)), .0006, crack * .34);   // crack
            put(o, one(hiss(d * 7, 'band', body, .55, .0006, d, r)), 0, 1.15); put(o, one(hiss(d * 8, 'band', body * .42, .7, .001, d * 1.4, r)), .001, .62);   // bang
            put(o, tone(.08 + d * 3, low * 2.6, low * 1.15, .020 + d * .75), 0, .26 + (130 - Math.min(130, low)) * .0032);   // thump in the chest
        }
        sat(o, drive * .62);
        if (!quiet) {   // walls answer: a few separate slaps, then a dark roll that fades
            for (const [t, g] of [[.031 + r() * .02, .24], [.074 + r() * .03, .17], [.137 + r() * .05, .12], [.23 + r() * .08, .07]]) if (t < S - .05) put(o, one(filt(hiss(.10, 'band', dark * 1.6, .5, .004, .022 + d * .5, r), 'low', dark * 2.6)), t, g * (.5 + tail * .5));
            const roll = shape(filt(filt(noise(S, r), 'low', dark, .6), 'high', 70), .022, tail * .27); put(o, one(roll), .008, .20 + tail * .09); const air = shape(filt(noise(S, r), 'band', dark * 2.6, .5), .010, tail * .11); put(o, one(air), .004, .16);
        }
        if (mech > .05) { const m = dice(hash(id) * 3 + v); put(o, clack(2300 + m() * 900, m, { d: .012, metal: .7, dull: .2 }), .018, mech * (quiet ? .34 : .16)); put(o, clack(1700 + m() * 700, m, { d: .016, metal: .6, dull: .35 }), .046 + m() * .012, mech * (quiet ? .42 : .18)); }
        return peak(o, .97);
    }

    // ---------------------------------------------------------------- reloading: the parts, and which gun does what (times from 0 to 1 of the reload)
    const part = {
        out: (r, f = 1) => seq(.2, [[0, clack(1500 * f, r, { d: .014, metal: .5 }), .8], [.018, slide(.13, 1900 * f, r), .7], [.12, clack(900 * f, r, { d: .012, metal: .2, dull: .8 }), .35]]),
        in: (r, f = 1) => seq(.2, [[0, slide(.07, 1500 * f, r, 2), .55], [.062, clack(1150 * f, r, { d: .026, metal: .5, dull: 1.1 }), 1], [.078, clack(2700 * f, r, { d: .012, metal: .9, dull: .1 }), .45]]),
        back: (r, f = 1) => seq(.18, [[0, slide(.10, 2300 * f, r, -.4), .75], [.088, clack(1700 * f, r, { d: .018, metal: .8 }), .9]]),
        fwd: (r, f = 1) => seq(.16, [[0, slide(.035, 2700 * f, r), .4], [.026, clack(1350 * f, r, { d: .028, metal: 1, dull: .9 }), 1], [.036, clack(3300 * f, r, { d: .016, metal: 1, dull: 0 }), .5]]),
        shell: r => seq(.16, [[0, slide(.05, 1300, r), .5], [.045, clack(980, r, { d: .018, metal: .3, dull: 1 }), .8], [.075, clack(2400, r, { d: .012, metal: .8, dull: .1 }), .5]]),
        cover: (r, f = 1) => seq(.24, [[0, clack(1200 * f, r, { d: .02, metal: .7 }), .6], [.05, slide(.09, 1400, r), .45], [.13, clack(620 * f, r, { d: .034, metal: .8, dull: 1.3 }), 1]]),
        belt: r => seq(.5, [...Array(9)].map((_, i) => [i * .045 + r() * .012, clack(2600 + r() * 1500, r, { d: .012, metal: 1.1, dull: .1 }), .28 + r() * .25])),
        rounds: r => seq(.42, [...Array(6)].map((_, i) => [i * .05 + r() * .02, ring(.12, 3800 + r() * 2400, .02, r, 4), .22])),
        cyl: r => seq(.34, [...Array(10)].map((_, i) => [i * i * .0021 + i * .008, clack(3000, r, { d: .006, metal: .9, dull: .1, len: .05 }), .55 - i * .03])),
    };
    const RELOAD = {
        mag: [[.12, 'out'], [.58, 'in'], [.82, 'back'], [.91, 'fwd']], pistol: [[.10, 'out'], [.55, 'in'], [.84, 'fwd']], tube: n => [...[...Array(n)].map((_, i) => [.08 + i * .72 / n, 'shell']), [.86, 'back'], [.93, 'fwd']], belt: [[.06, 'cover'], [.22, 'out'], [.44, 'in'], [.54, 'belt'], [.74, 'cover'], [.88, 'back'], [.94, 'fwd']], r8: [[.08, 'cover'], [.2, 'rounds'], [.55, 'shell'], [.66, 'shell'], [.8, 'cyl'], [.9, 'cover']], dualies: [[.1, 'out'], [.16, 'out'], [.45, 'in'], [.68, 'in'], [.86, 'fwd'], [.91, 'fwd']],
    };
    const plan_ = id => { const W = WEAPONS[id]; return id === 'r8' ? RELOAD.r8 : id === 'dualies' ? RELOAD.dualies : W.kind === 'mg' ? RELOAD.belt : W.kind === 'shotgun' && id !== 'mag7' ? RELOAD.tube(5) : W.slot === 'pistol' ? RELOAD.pistol : RELOAD.mag; };
    const pitch = id => { const W = WEAPONS[id] || {}; return W.slot === 'pistol' ? 1.28 : W.kind === 'smg' ? 1.12 : W.kind === 'mg' ? .74 : W.kind === 'sniper' ? .84 : W.kind === 'shotgun' ? .86 : .94 + (hash(id) % 9) * .018; };

    // ---------------------------------------------------------------- footsteps, by floor
    // A shoe on the ground is not a tone and not a click: a short soft thud, the sole rolling off, a little grit. So everything here is
    // filtered noise. Heel and toe blend into one another, and all eight versions differ in weight, length and brightness.
    const thud = (r, f, d, a = .004) => { const x = noise(.16, r); filt(x, 'low', f, .6); filt(x, 'low', f * 1.5, .6); filt(x, 'high', 150, .7); return one(shape(x, a, d)); };
    const rub = (r, s, f, w, from, top) => { const x = filt(filt(noise(s, r), 'high', f / w, .6), 'low', f * w, .6), n = x.length; let g = 0; for (let i = 0; i < n; i++) { const t = i / n, e = t < top ? t / top : (1 - t) / (1 - top); if (i % 90 === 0) g = .72 + r() * .28; x[i] *= e * e * g; } return one(x); };
    function step(kind, v) {
        const r = dice(hash(kind) + v * 131 + 5), o = zero(.30), w = .85 + r() * .3, roll = .055 + r() * .03, soft = { snow: .55, sand: .8, grass: .75 }[kind] || 1;
        put(o, thud(r, 620 * w, .018 * w + .005), 0, .85 * soft); put(o, thud(r, 820 * w, .013), roll, (.38 + r() * .18) * soft);   // heel, then the ball of the foot
        if (kind === 'snow') { put(o, rub(r, .17, 1300 * w, 1.9, 0, .45), .008, .62); for (let i = 0; i < 34; i++) put(o, hiss(.014, 'low', 1900 + r() * 900, .6, .0012, .003, r), .02 + r() * .13, .10 + r() * .12); }
        else if (kind === 'sand') { put(o, rub(r, .16, 1150 * w, 2.0, 0, .30), .006, .42); put(o, rub(r, .12, 1700 * w, 1.8, 0, .4), roll + .02, .20); }
        else if (kind === 'grass') { put(o, rub(r, .18, 1500 * w, 1.9, 0, .35), .004, .40); put(o, rub(r, .10, 2300 * w, 1.6, 0, .5), roll, .13); }
        else { put(o, rub(r, .08, 1050 * w, 1.9, 0, .18), .002, .42); put(o, rub(r, .12, 1700 * w, 1.8, 0, .4), roll + .012, .16 + r() * .10); }
        filt(o, 'low', kind === 'snow' ? 3200 : 2600, .6); return peak(o, .8);
    }

    // ---------------------------------------------------------------- everything else
    const chord = (L, d, w = .35, s = 1.4) => { const o = zero(s); for (const [t, f, g = 1] of L) { put(o, tone(Math.min(s - t, d * 5), f, f, d, w, .006), t, g * .5); put(o, tone(Math.min(s - t, d * 5), f * 1.004, f * 1.004, d * .9, w, .009), t, g * .35); } return peak(filt(o, 'low', 5200), .8); };
    const blast = (r, s, low, dark, drive) => { const o = zero(s); put(o, one(hiss(.06, 'high', 2600, .7, .0002, .010, r)), 0, .7); put(o, one(hiss(s * .5, 'band', 620, .4, .001, s * .05, r)), 0, 1.2); put(o, one(hiss(s * .5, 'band', 210, .5, .001, s * .075, r)), 0, .8); put(o, tone(s * .6, low * 3, low * 1.2, s * .10), 0, .62); sat(o, drive * .7); put(o, one(shape(filt(noise(s, r), 'low', dark * 1.6, .6), .03, s * .19)), .01, .42); for (let i = 0; i < 26; i++) put(o, clack(500 + r() * 2200, r, { d: .012, metal: .1, dull: .5, len: .06 }), .25 + r() * s * .5, .05 + r() * .08); return peak(sat(o, 1.3), .98); };
    const vowel = (s, f0, f1, F, r) => { const o = zero(s); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length; p += (f1 + (f0 - f1) * (1 - t)) * (1 + .02 * Math.sin(i * .004)) / SR; o[i] = ((p % 1) * 2 - 1) * .55 + (r() * 2 - 1) * .32; } const m = zero(s); for (const [f, g, q] of F) put(m, filt(o.slice(), 'band', f, q), 0, g); return shape(m, .018, s * .30); };
    const L = {
        hitwall: (r, v) => seq(.16, [[0, clack(1300 + v * 420, r, { d: .012, metal: .15, dull: .8 }), .9], [.004, hiss(.12, 'band', 2600, .6, .001, .020, r), .7], [.03 + v * .01, hiss(.08, 'band', 4200, .8, .004, .014, r), .3]]),
        // a foot in shallow water: a soft slap, then drops
        splash: (r, v) => { const o = zero(.42), w = .9 + r() * .3; put(o, one(filt(hiss(.16, 'low', 1100 * w, .6, .004, .028, r), 'high', 240, .6)), 0, 1); put(o, one(hiss(.24, 'band', 1900 * w, .7, .02, .05, r)), .02, .5); for (let i = 0; i < 9; i++) { const f = 700 + r() * 1300; put(o, tone(.05, f, f * 1.5, .012, .1, .003), .07 + r() * .24, .05 + r() * .07); } return peak(filt(o, 'low', 4200, .6), .8); },
        horn: () => { const o = zero(1.9); for (const [f, g] of [[311, 1], [370, .8], [466, .65], [622, .25]]) { put(o, tone(.75, f * .97, f, .9, .5, .05), 0, g); put(o, tone(.95, f * .97, f, 1.2, .5, .05), .85, g); } for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] *= t < .7 ? 1 : t < .85 ? Math.max(0, 1 - (t - .7) * 7) : t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) * 3.4); } return peak(filt(o, 'low', 2400, .6), .8); },
        rumble: r => { const S = 9.5, x = filt(filt(noise(S, r), 'low', 260, .6), 'low', 420, .6), y = filt(noise(S, r), 'band', 1300, .7), o = zero(S); for (let i = 0; i < o.length; i++) { const t = i / SR, e = t < 3 ? (t / 3) ** 3 : t < 6.6 ? 1 : Math.max(0, 1 - (t - 6.6) / 2.7) ** 2; o[i] = (x[i] * 3 + y[i] * .28) * e; } for (let t = 2.6; t < 7; t += .33) for (const k of [0, .085]) put(o, thud(r, 420, .03), t + k, .5 * Math.min(1, (t - 2.2) * 1.2) * (t > 6.4 ? .5 : 1)); return peak(o, .85); },
        whiz: (r, v) => { const o = noise(.16, r), n = o.length; for (let i = 0; i < n; i++) { const t = i / n; o[i] *= Math.exp(-(((t - .28) / .14) ** 2)); } return peak(seq(.18, [[0, filt(o, 'band', 2600 + v * 700, 2.2), 1], [.038, hiss(.02, 'high', 4200, .7, .0002, .003, r), 1.1]]), .8); },
        hit: r => peak(seq(.13, [[0, one(hiss(.07, 'band', 950, .8, .0004, .012, r)), 1], [0, tone(.1, 300, 160, .018), .38], [.002, one(hiss(.04, 'band', 3000, .8, .0005, .007, r)), .45]]), .8),
        headhit: r => peak(seq(.34, [[0, ring(.32, 2350, .062, r, 6, .8), .5], [0, clack(3000, r, { d: .02, metal: 1, dull: .3 }), .9], [0, tone(.08, 420, 200, .018), .7]]), .9),
        ouch: (r, v) => peak(seq(.34, [[0, one(hiss(.08, 'low', 900, .7, .001, .018, r)), .7], [0, tone(.12, 180, 95, .022), .4], [.03, one(vowel(.24, 165 + v * 14, 105, [[620, 1.2, 5], [1150, .7, 6], [2500, .25, 6]], r)), .8]]), .8),
        die: (r, v) => peak(seq(.95, [[0, one(vowel(.36, 175 + v * 18, 82, [[560, 1.2, 5], [1020, .7, 6], [2400, .22, 6]], r)), .75], [.34, tone(.18, 150, 75, .03), .4], [.34, one(hiss(.2, 'low', 1000, .6, .003, .035, r)), .7], [.47, tone(.14, 120, 70, .02), .22], [.47, one(hiss(.2, 'band', 1500, .6, .004, .03, r)), .4], [.52, clack(1300, r, { d: .02, metal: .7 }), .4]]), .85),
        land: r => peak(filt(seq(.28, [[0, thud(r, 560, .032), 1], [.018, thud(r, 440, .030), .5], [.02, rub(r, .16, 1100, 2, 0, .3), .35]]), 'low', 2800, .6), .85),
        beep: () => peak(filt(seq(.16, [[0, tone(.14, 1010, 1010, .05, .8, .001), 1], [0, tone(.14, 2020, 2020, .035, .3, .001), .35]]), 'low', 5200), .8),
        planting: r => seq(2.8, [...[.25, .67, 1.09, 1.51, 1.93, 2.35].map((t, i) => [t, seq(.12, [[0, tone(.09, [1209, 1336, 1477][i % 3], [1209, 1336, 1477][i % 3], .03), .35], [0, tone(.09, 770 + i % 2 * 82, 770 + i % 2 * 82, .03), .35], [0, clack(2600, r, { d: .008, metal: .2, dull: .3 }), .35]])]), [0, slide(.2, 1400, r), .5]]),
        planted: () => chord([[0, 392, .8], [.13, 392, .8], [.26, 587, 1], [.26, 294, .6]], .16, .6, .95),
        defusing: r => seq(1.3, [[0, slide(.16, 2600, r), .6], [.16, clack(1900, r, { d: .016, metal: .7 }), .8], [.46, clack(3200, r, { d: .012, metal: 1, dull: .1 }), .6], [.62, slide(.12, 3400, r), .4], [.86, clack(2300, r, { d: .012, metal: .8 }), .6], [1.05, clack(3600, r, { d: .008, metal: 1, dull: 0 }), .5]]),
        defused: r => peak(seq(1.1, [[0, clack(2000, r, { d: .02, metal: .7 }), .7], [.08, chord([[0, 523], [.10, 784]], .22, .4, 1), .9]]), .85),
        explosion: r => blast(r, 3.4, 30, 260, 3.2), he: r => blast(r, 1.7, 44, 420, 3),
        flash: r => peak(sat(seq(1.0, [[0, one(hiss(.05, 'high', 2600, .7, .0002, .008, r)), .8], [0, one(hiss(.2, 'band', 1700, .4, .0006, .026, r)), 1.1], [0, tone(.2, 280, 110, .03), .3], [.012, one(hiss(.95, 'band', 1000, .5, .02, .16, r)), .2]]), 2.4), .97),
        smoke: r => { const o = filt(noise(2.6, r), 'band', 3400, .5); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] *= Math.min(1, t / .05) * Math.exp(-t / .85) * (.85 + .15 * Math.sin(t * 40)); } return peak(seq(2.7, [[0, clack(1500, r, { d: .02, metal: .7 }), 1.1], [0, tone(.12, 220, 110, .02), .3], [.03, one(o), .5]]), .8); },
        fizz: r => { const o = filt(noise(1.2, r), 'high', 2600); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] *= Math.min(1, t / .03) * Math.exp(-t / .32); } return peak(o, .7); },
        ignite: r => { const o = zero(1.3); put(o, hiss(.08, 'high', 4200, .7, .0004, .014, r), 0, 1); for (let i = 0; i < 16; i++) put(o, ring(.18, 3000 + r() * 4200, .018 + r() * .02, r, 3), r() * .13, .24); const w = filt(noise(1.2, r), 'low', 620); for (let i = 0; i < w.length; i++) { const t = i / SR; w[i] *= Math.min(1, t / .09) * Math.exp(-t / .30); } put(o, w, .05, 2.4); return peak(o, .9); },
        fireloop: r => { const S = 3, o = filt(noise(S, r), 'low', 420); for (let i = 0; i < o.length; i++) o[i] *= 1.5 * (.8 + .2 * Math.sin(T2 * i / SR * 2 / S * 3)); for (let i = 0; i < 90; i++) put(o, clack(1200 + r() * 3200, r, { d: .004, metal: 0, dull: .3, len: .03 }), r() * (S - .05), .12 + r() * r() * .55); return loopy(peak(o, .8)); },
        throw: r => { const o = noise(.28, r), n = o.length; for (let i = 0; i < n; i++) { const t = i / n; o[i] *= Math.sin(t * Math.PI) ** 2.2; } return peak(seq(.3, [[0, filt(o, 'band', 900, 1), 1], [0, clack(2400, r, { d: .01, metal: .6 }), .15]]), .7); },
        pin: r => peak(seq(.3, [[0, clack(3600, r, { d: .012, metal: 1.2, dull: 0 }), .8], [.05, ring(.22, 4600, .045, r, 4), .35], [.09, clack(2500, r, { d: .008, metal: .8, dull: .1 }), .5]]), .7),
        bounce: (r, v) => peak(seq(.22, [[0, clack(1500 + v * 260, r, { d: .022, metal: .9, dull: .7 }), 1], [0, ring(.2, 1900 + v * 300, .035, r, 5), .3]]), .8), clink: r => peak(ring(.3, 2900, .05, r, 7), .7), pop: r => peak(seq(.4, [[0, one(hiss(.25, 'band', 1100, .5, .001, .035, r)), 1], [0, tone(.14, 240, 110, .025), .35]]), .8),
        casing: (r, v) => peak(seq(.4, [0, .09 + v * .012, .15 + v * .017, .19 + v * .02].map((t, i) => [t, ring(.14, 4300 + v * 420 + i * 160, .022, r, 5, .8), 1 / (1 + i * .8)])), .6),
        empty: r => clack(2700, r, { d: .009, metal: .7, dull: .3, len: .06 }), pickup: r => peak(seq(.26, [[0, slide(.09, 1500, r), .7], [.07, clack(1250, r, { d: .022, metal: .6 }), 1], [.13, clack(2300, r, { d: .012, metal: .9 }), .5]]), .8),
        draw: r => peak(seq(.3, [[0, slide(.14, 1200, r), .7], [.12, clack(1500, r, { d: .016, metal: .6 }), .9], [.17, clack(2600, r, { d: .012, metal: .8, dull: .1 }), .45]]), .7), drawknife: r => peak(seq(.5, [[0, slide(.13, 4200, r, 3), .8], [.09, ring(.4, 3100, .085, r, 5, .7), .42]]), .6), cloth: r => peak(seq(.3, [[0, slide(.26, 1000, r), 1], [.1, slide(.14, 2600, r), .35]]), .6), metal: r => clack(2100, r, { d: .014, metal: .8, dull: .3 }),
        swish: (r, v) => { const o = noise(.24, r), n = o.length; for (let i = 0; i < n; i++) { const t = i / n; o[i] *= Math.exp(-(((t - .4) / .2) ** 2)); } return peak(filt(o, 'band', 1500 + v * 350, 1.3), .8); }, zap: r => { const o = zero(.55); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += (62 + 28 * r()) / SR; o[i] = ((p % 1) < .16 ? 1 : -.12) * (r() < .6 ? 1 : .2) * Math.exp(-t / .16); } return peak(seq(.6, [[0, filt(o, 'high', 900), 1], [0, hiss(.05, 'high', 3000, .7, .0002, .01, r), 1.6]]), .9); },
        tick: r => clack(1900, r, { d: .006, metal: .1, dull: .5, len: .04 }), buy: r => peak(seq(.3, [[0, slide(.08, 1600, r), .5], [.05, clack(1300, r, { d: .02, metal: .5 }), 1], [.12, clack(2500, r, { d: .014, metal: .9 }), .6]]), .8), sell: r => peak(seq(.45, [[0, ring(.2, 3900, .03, r, 4), .5], [.06, ring(.2, 4400, .03, r, 4), .5], [.13, ring(.3, 3600, .05, r, 4), .6]]), .6),
        cash: r => peak(seq(.4, [[0, ring(.3, 2637, .05, r, 2, .02), .6], [.055, ring(.34, 3520, .07, r, 2, .02), .7]]), .5), no: () => peak(filt(seq(.2, [[0, tone(.08, 196, 180, .03, .8), 1], [.09, tone(.1, 156, 146, .035, .8), 1]]), 'low', 1800), .6),
        reel: r => seq(.05, [[0, clack(2300, r, { d: .007, metal: .35, dull: .5, len: .045 }), 1]]), reveal: () => chord([[0, 392], [.07, 587]], .2, .3, 1), nice: () => chord([[0, 523], [.07, 659], [.14, 784], [.14, 392, .6]], .28, .3, 1.5), jackpot: () => chord([[0, 392, .8], [0, 196, .8], [.09, 523], [.18, 659], [.27, 784], [.36, 1047], [.48, 1319, .8], [.48, 523, .7]], .42, .35, 2.6),
        round: () => chord([[0, 294, .9], [0, 147, .8], [.16, 440, .8]], .22, .5, 1.2), go: r => peak(seq(.7, [[0, tone(.2, 120, 70, .04), .5], [0, one(hiss(.12, 'low', 700, .6, .001, .025, r)), .4], [.015, chord([[0, 587], [0, 294, .8]], .13, .6, .6), .8]]), .8),
        win: () => chord([[0, 262, .8], [0, 131, .9], [.14, 330, .8], [.28, 392, .9], [.44, 523, 1], [.44, 330, .7], [.44, 196, .7]], .48, .5, 2.7), lose: () => chord([[0, 330, .9], [0, 165, .8], [.2, 294, .9], [.42, 247, 1], [.42, 123, .9], [.42, 185, .7]], .46, .5, 2.5),
        tinnitus: () => { const o = zero(4); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = (Math.sin(T2 * 3950 * t) + .6 * Math.sin(T2 * 4170 * t)) * Math.min(1, t / .08) * Math.exp(-t / 1.3); } return peak(o, .5); },
    };
    // the end runs into the beginning, so it can repeat without a click
    function loopy(x) { const f = Math.min(N(.35), x.length >> 2), n = x.length - f, o = x.slice(0, n); for (let i = 0; i < f; i++) { const t = i / f; o[i] = x[i] * Math.sqrt(t) + x[n + i] * Math.sqrt(1 - t); } return o; }
    // quiet background of each map
    function ambient(id) {
        const r = dice(hash(id)), S = 11, wind = (f, g, w) => { const x = filt(noise(S, r), 'low', f), y = zero(S); for (let i = 0; i < x.length; i++) { const t = i / SR; y[i] = x[i] * g * (.55 + .3 * Math.sin(T2 * t * w / S) + .15 * Math.sin(T2 * t * (w * 2 + 1) / S + 1)); } return y; }, o = zero(S);
        const bird = (t, f, n, g) => { for (let k = 0; k < n; k++) put(o, tone(.10, f * (1.25 - r() * .1), f * (.9 + r() * .2), .03, 0, .012), t + k * (.12 + r() * .03), g); }, bug = (f, rate, g) => { for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += Math.sin(T2 * f * t) * Math.max(0, Math.sin(T2 * Math.round(rate * S) / S * t)) ** 6 * g * (.6 + .4 * Math.sin(T2 * t * 2 / S)); } };
        if (id === 'serpent') { put(o, wind(500, .5, 2)); bug(4300, 7, .030); bug(5150, 11, .018); for (let i = 0; i < 7; i++) bird(r() * (S - 1.2), 1700 + r() * 2100, 2 + Math.floor(r() * 4), .05 + r() * .06); } else if (id === 'frostport') { put(o, wind(420, 1.3, 3)); put(o, filt(wind(2600, .5, 2), 'band', 900, 1.5), 0, .8); for (const t of [2.2, 2.75, 7.4]) put(o, tone(.42, 1500, 900, .16, .5, .04), t, .045); put(o, tone(2.4, 98, 97, .8, .7, .2), 4.6, .06); }
        else if (id === 'brugg') { put(o, wind(420, .5, 2)); put(o, filt(wind(900, .5, 6), 'band', 620, 1.2), 0, .5); for (const t of [2.0, 2.5, 7.8]) put(o, tone(.38, 1450, 950, .15, .5, .04), t, .03); bird(5.1, 2700, 3, .04); for (const t of [3.6, 4.8]) { put(o, tone(2.2, 523, 523, .7, 0, .004), t, .035); put(o, tone(1.8, 1382, 1382, .5, 0, .004), t, .014); } }
        else if (id === 'boneyard') { put(o, wind(480, 1.2, 2)); put(o, filt(wind(2000, .5, 1), 'band', 820, 2), 0, .4); for (const t of [2.4, 7.1]) put(o, tone(1.3, 310, 260, .5, .5, .2), t, .05); }
        else if (id === 'summit') { put(o, wind(560, 1.5, 3)); put(o, filt(wind(2600, .7, 2), 'band', 1300, 1.6), 0, .6); for (const t of [3.1, 3.5]) put(o, tone(.5, 1700, 1200, .2, .4, .05), t, .03); }
        else if (id === 'redrock') { put(o, wind(520, 1.2, 2)); put(o, filt(wind(2200, .5, 1), 'band', 760, 2), 0, .5); bug(4100, 9, .022); put(o, tone(.9, 1900, 1150, .3, .3, .05), 6.4, .035); }
        else if (id === 'lantern') { put(o, filt(noise(S, r), 'high', 1400), 0, .050); put(o, wind(300, .7, 2)); for (let i = 0; i < 90; i++) put(o, tone(.03, 1400 + r() * 2600, 900, .008, 0, .001), r() * (S - .1), .010 + r() * .028); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += (Math.sin(T2 * 100 * t) * .5 + Math.sin(T2 * 200 * t) * .3) * .018; } }
        else if (id === 'corvin') { put(o, wind(460, .9, 2)); put(o, filt(wind(2400, .4, 3), 'band', 1100, 1.4), 0, .5); for (const t of [1.6, 2.1, 2.6, 8.2, 8.7]) put(o, tone(.26, 640, 520, .10, .6, .02), t, .040); bird(5.0, 2200, 4, .04); }
        else if (id === 'transit') { put(o, wind(260, .9, 2)); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += (Math.sin(T2 * 50 * t) * .5 + Math.sin(T2 * 100 * t) * .4) * .030; } for (const [t, f] of [[4.0, 659], [4.45, 523], [4.9, 587], [5.35, 392]]) put(o, tone(1.1, f, f, .35, 0, .008), t, .032); }
        else if (id === 'palmera') { const w = filt(noise(S, r), 'low', 1500); for (let i = 0; i < w.length; i++) { const t = i / SR; o[i] += w[i] * .42 * Math.max(0, .5 - .5 * Math.cos(T2 * t * 2 / S)) ** 2; } put(o, wind(500, .35, 3)); for (const t of [1.4, 1.9, 6.6]) put(o, tone(.4, 1500, 900, .15, .5, .04), t, .035); bug(4600, 12, .012); }
        else if (id === 'vigna') { put(o, wind(560, .5, 2)); bug(4700, 14, .022); bird(1.4, 2500, 4, .06); bird(5.8, 3000, 3, .05); bird(8.6, 2300, 5, .05); } else if (id === 'depot') { put(o, wind(300, 1, 2)); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += (Math.sin(T2 * 60 * t) * .5 + Math.sin(T2 * 120 * t) * .4 + Math.sin(T2 * 180 * t) * .16) * .05; } bug(3900, 5, .014); for (const t of [3.1, 8.2]) put(o, ring(1.2, 260, .22, r, 5), t, .03); } else { put(o, wind(430, 1.15, 3)); put(o, filt(wind(3000, .5, 5), 'band', 1500, .8), 0, .5); bird(6.1, 2100, 2, .03); }
        return loopy(peak(o, .5));
    }
    // how a place answers: used for every sound except the menu
    function echo(s, dark, seed) { const r = dice(seed), x = noise(s, r); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= (t < .004 ? 0 : 1) * Math.exp(-t / (s * .17)); } return filt(filt(x, 'low', dark), 'high', 120); }
    const VARIANTS = { splash: 4, hitwall: 3, whiz: 2, ouch: 3, die: 3, bounce: 3, casing: 3, swish: 2 };
    return { SR, G, shot, step, ambient, echo, plan: plan_, pitch, names: Object.keys(L), variants: n => VARIANTS[n] || 1, make: (n, v = 0) => { const x = L[n](dice(hash(n) + v * 7919), v); return x; }, part: (n, f) => peak(part[n](dice(hash(n) + Math.round(f * 100)), f), .85) };
})();
