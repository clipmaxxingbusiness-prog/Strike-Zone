// STRIKE ZONE — gloves: six kinds, forty paint jobs. As rare as knives. The hands themselves are in hands.js; this file dresses them.
'use strict';
const GACC = [.10, .10, .11], GSKIN = [.70, .50, .38];   // the second colour of a pair, and bare skin
const GLOVE_KINDS = { racer: 'Racer', bandage: 'Bandage', highway: 'Highway', keeper: 'Keeper', cutoff: 'Cutoff', knight: 'Knight' };
// what sits on the back of a hand. X makes a ring of the palm: height, half thickness, half length, x, z, squareness
function gloveBack(g, s, kind, X, n) {
    const m = FINE ? 16 : 8, disc = (y, z, r, c, k = 0, x = .0372) => g.mat(c, k).cyl([x * s, y, z], [(x + .0011) * s, y, z], r, r * .9, FINE ? 12 : 7), knuckle = (c, k, f = 1) => { g.mat(c, k); for (let i = 0; i < 4; i++) g.ball((FBASE[i][0] + .0080) * s, FBASE[i][1], FBASE[i][2] - .0035, .0052 * f, .0082 * f, .0090 * f, FINE ? 12 : 8); };
    if (kind === 'racer') { for (let i = 0; i < 4; i++) g.mat(HOLE, 0).ball((FBASE[i][0] + .0095) * s, FBASE[i][1], FBASE[i][2] - .004, .0022, .0058, .0066, 10); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j & 1); i++) disc(-.012 - i * .0125 - (j & 1) * .006, -.026 - j * .0065, .0013, HOLE, 0, .0362); g.mat(GACC, 11).loft([X(-.0640, .0195, .0225, .0178, -.0400), X(-.0710, .0205, .0235, .0174, -.0450), X(-.0790, .0214, .0242, .0170, -.0520)], n); disc(-.0715, -.0440, .0042, BRASS, 9, .0376); }
    else if (kind === 'bandage') { g.mat([.8, .8, .8], 10); for (const [y, t, z, c] of [[-.004, .0158, -.0235, 0], [-.0165, .0163, -.0245, 1], [-.0300, .0163, -.0255, 0], [-.0430, .0163, -.0280, 1], [-.0560, .0162, -.0320, 0], [-.0690, .0178, -.0410, 1], [-.0820, .0212, -.0545, 0]]) { g.mat(c ? GACC : [.8, .8, .8], 10); const k = y < -.06 ? .0232 : .0250; g.loft([X(y + .0062, t - .0008, k - .0008, .0212 - (y < -.05 ? .004 : 0), z + .0015), X(y + .0040, t + .0010, k + .0008, .0212 - (y < -.05 ? .004 : 0), z + .0008), X(y - .0040, t + .0010, k + .0008, .0210 - (y < -.05 ? .004 : 0), z - .0014), X(y - .0062, t - .0008, k - .0008, .0210 - (y < -.05 ? .004 : 0), z - .0020)], n); } }
    else if (kind === 'highway') { g.mat(GACC, 1).loft([X(.0125, .0030, .0085, .0352, -.0135, 3), X(.0085, .0058, .0112, .0362, -.0140, 3), X(-.0120, .0066, .0120, .0372, -.0140, 3), X(-.0330, .0064, .0116, .0366, -.0140, 3), X(-.0560, .0056, .0104, .0338, -.0170, 3), X(-.0665, .0026, .0070, .0318, -.0180, 3)], m); for (let i = 0; i < 4; i++) g.mat([.8, .8, .8], 9).ball((FBASE[i][0] + .0138) * s, FBASE[i][1], FBASE[i][2] - .0030, .0030, .0066, .0072, 10); g.mat([.8, .8, .8], 8).loft([X(-.0080, .0020, .0070, .0365, -.0340, 3), X(-.0120, .0040, .0092, .0368, -.0350, 3), X(-.0420, .0040, .0088, .0362, -.0375, 3), X(-.0480, .0018, .0064, .0352, -.0385, 3)], m); g.mat(GACC, 8).loft([X(-.0700, .0212, .0242, .0176, -.0440), X(-.0760, .0224, .0252, .0172, -.0490), X(-.0880, .0232, .0254, .0166, -.0600), X(-.0930, .0226, .0246, .0165, -.0650)], n); disc(-.0800, -.0520, .0034, STL, 9, .0394); }
    else if (kind === 'keeper') { for (let j = 0; j < 5; j++) { const z = -.0150 - j * .0068; g.mat(j % 2 ? [.8, .8, .8] : GACC, 8).loft([X(.0075 - j * .0016, .0012, .0018, .0362, z, 2.6), X(.0040 - j * .0016, .0030, .0027, .0366, z, 2.6), X(-.0520 + j * .0020, .0030, .0027, .0352, z - .0035, 2.6), X(-.0560 + j * .0020, .0012, .0018, .0346, z - .0040, 2.6)], FINE ? 10 : 6); } g.mat(GACC, 10).loft([X(-.0660, .0194, .0226, .0178, -.0410), X(-.0720, .0212, .0244, .0174, -.0460), X(-.0900, .0232, .0250, .0166, -.0625), X(-.0960, .0230, .0244, .0165, -.0690)], n); g.mat([.8, .8, .8], 10).loft([X(-.0770, .0226, .0252, .0172, -.0500), X(-.0800, .0232, .0258, .0171, -.0525), X(-.0840, .0234, .0258, .0169, -.0565), X(-.0860, .0230, .0252, .0168, -.0585)], n); }
    else if (kind === 'cutoff') { g.mat(GACC, 11).loft([X(.0080, .0020, .0070, .0365, -.0170, 3), X(.0030, .0038, .0100, .0368, -.0180, 3), X(-.0300, .0042, .0115, .0370, -.0195, 3), X(-.0600, .0036, .0095, .0344, -.0230, 3), X(-.0650, .0016, .0060, .0330, -.0240, 3)], m); knuckle([.8, .8, .8], 10, .9); g.mat(GACC, 11).loft([X(-.0720, .0200, .0230, .0174, -.0455), X(-.0780, .0214, .0242, .0170, -.0510), X(-.0850, .0222, .0244, .0166, -.0575)], n); disc(-.0785, -.0505, .0036, STL, 9, .0384); }
    else if (kind === 'knight') { for (let j = 0; j < 5; j++) { const z = -.0085 - j * .0098, u = j * .0014; g.mat([.8, .8, .8], 9).loft([X(.0118 - u, .0030, .0060, .0340, z, 2.4), X(.0070 - u, .0054, .0076, .0356 + u * .6, z, 2.4), X(-.0230, .0060, .0080, .0366 + u * .6, z - .0010, 2.4), X(-.0560, .0052, .0072, .0332 + u * .6, z - .0040, 2.4), X(-.0640, .0026, .0056, .0312, z - .0050, 2.4)], m); } for (let i = 0; i < 4; i++) g.mat(BRASS, 9).ball((FBASE[i][0] + .0140) * s, FBASE[i][1], FBASE[i][2] - .0006, .0028, .0034, .0036, 8); g.mat([.8, .8, .8], 9).loft([X(-.0660, .0206, .0236, .0180, -.0400), X(-.0720, .0222, .0252, .0176, -.0450), X(-.0860, .0252, .0278, .0168, -.0580), X(-.0980, .0284, .0304, .0164, -.0700)], n); g.mat(BRASS, 9).loft([X(-.0955, .0282, .0302, .0165, -.0672), X(-.0980, .0292, .0312, .0164, -.0700), X(-.1000, .0286, .0306, .0164, -.0722)], n); }
}
// what sits on one finger bone; +z is the back of the finger
function gloveFinger(g, L, r0, r1, kind, tip) {
    const n = FINE ? 14 : 8, band = (y, r, h, c, k) => g.mat(c, k).loft([[y + h, r * .98, r * .98, 0, 0], [y + h * .6, r * 1.07, r * 1.07, 0, 0], [y - h * .6, r * 1.07, r * 1.07, 0, 0], [y - h, r * .98, r * .98, 0, 0]], n), plate = (c, k, a, b, h) => g.mat(c, k).loft([[-L * a, r0 * .46, r0 * .20, 0, r0 * .80, 2.6], [-L * (a + .10), r0 * .72, r0 * h, 0, r0 * .84, 2.6], [-L * (b - .10), r0 * .66, r0 * h, 0, r0 * .80, 2.6], [-L * b, r0 * .42, r0 * .18, 0, r0 * .72, 2.6]], FINE ? 10 : 6);
    if (kind === 'racer') { if (!tip) for (let i = 0; i < 3; i++) g.mat(HOLE, 0).cyl([0, -L * (.35 + i * .18), r0 * .90], [0, -L * (.35 + i * .18), r0 * 1.02], .0011, .0011, 7); }
    else if (kind === 'bandage') { band(-L * .22, r0, L * .15, [.8, .8, .8], 10); band(-L * .60, lerp(r0, r1, .6), L * .15, GACC, 10); }
    else if (kind === 'highway') plate(GACC, 1, .12, tip ? .80 : .84, .46);
    else if (kind === 'keeper') for (let i = 0; i < (tip ? 2 : 3); i++) g.mat(i % 2 ? GACC : [.8, .8, .8], 8).loft([[-L * (.16 + i * .26), r0 * .60, r0 * .16, 0, r0 * .86, 2.6], [-L * (.21 + i * .26), r0 * .74, r0 * .32, 0, r0 * .88, 2.6], [-L * (.31 + i * .26), r0 * .70, r0 * .30, 0, r0 * .84, 2.6], [-L * (.36 + i * .26), r0 * .54, r0 * .14, 0, r0 * .78, 2.6]], FINE ? 10 : 6);
    else if (kind === 'knight') { plate([.8, .8, .8], 9, .04, tip ? .90 : .52, .52); if (!tip) plate([.8, .8, .8], 9, .46, .94, .46); }
}
// every kind also lies on the table as a pair, for the inventory and the cases: backs towards you, thumbs in the middle
const GLOVE_FLAT = { f: [[.10, .20, .16, .13], [.07, .16, .14, .03], [.10, .20, .16, -.06], [.17, .27, .20, -.19]], t: [.55, .42, -.16, -.10] };
for (const k in GLOVE_KINDS) GUNS['glove_' + k] = G => { for (const s of [1, -1]) { const c = Math.cos(.10), q = Math.sin(.10) * s, M = mat([-s, 0, 0], [0, -q * s, c * s], [0, c, q], [0, -.020, -s * .060]); G.g.push(M); solidGlove(G.g, s, k, GLOVE_FLAT, true); G.g.pop(); } };
function solidGlove(g, s, kind, pose = GLOVE_FLAT, flat) {
    const c = [.8, .8, .8]; if (!flat) palmGeo(g, s, c, kind); else {   // on the table the cuff is cut off square to the arm
        const t = palmGeo(new Geo(), s, c, kind).d; for (let i = 0; i < t.length; i += 10) { const y = t[i + 1], z = t[i + 2], w = sstep(-.046, -.070, y + Math.max(0, z + .036) * 1.25); if (w <= 0) continue; const q = -.052 - y, zc = lerp(-.031, -.070, clamp(q / .046, 0, 1)), Y = -.027 - (z - zc) * 1.12, Z = -.043 - q * 1.05; t[i + 1] = lerp(y, Y, w); t[i + 2] = lerp(z, Z, w); } for (let i = 0; i < t.length; i += 30) for (let k = 0; k < 3; k++) { const o = i + k * 10; g.c = t.slice(o + 6, o + 9); g.m = t[o + 9]; g.v(t.slice(o, o + 3), t.slice(o + 3, o + 6)); }
    } for (const [k, r, u, f, o, z] of handParts(s, pose)) { const [i, a, b, tip, pad] = FINGER[k]; g.push(mat(r, u, f, o, z)); fingerGeo(g, (k[0] === 'f' ? PH : TH)[i], a, b, c, tip, pad, kind, k); g.pop(); } }
const SKIN_LIST4 = `
glove|Racer, Checkmate|6|S|check|#f4f1ea,#1a1b1f,#d8352b|0|.5|#15161a|racer
glove|Bandage, Fresh Paint|6|S|splat|#f0ece2,#e4572e,#2f7de1,#ffd23f|0|.85|#26282e|bandage
glove|Cutoff, Undergrowth|6|J|leaf|#10261a,#1f5a34,#3a8a48,#7ab84e|0|.7|#2a1c12|cutoff
glove|Highway, Pit Viper|6|J|snake|#a8c23a,#d8ec7a,#1c3a14,#f0f4c0|.1|.4|#121a10|highway
glove|Keeper, Synthwave|6|N|synth|#1a0b3a,#5a189a,#ff4d8d,#2ff3e0|.1|.45|#120a24|keeper
glove|Highway, Motherboard|6|N|circuit|#0c1118,#1e4a4f,#2ff3b0,#1a2330|.15|.4|#0a1014|highway
glove|Knight, Dragonhide|6|M|scales|#3a0c10,#c4202c,#6a1018|.55|.3|#1c0a0c|knight
glove|Racer, Oni|6|M|oni|#120709,#d8262c,#ffe14d|.05|.45|#0f0a0b|racer
glove|Bandage, Glacier|6|F|ice|#8fcbe6,#d8f1fb,#ffffff,#3f8fc0|.05|.6|#1c4a6a|bandage
glove|Knight, Northern Watch|6|F|aurora|#050f24,#0c2a44,#4dffb0,#5ce1e6,#b48cff|.6|.25|#16202c|knight
glove|Keeper, Player One|6|R|pixel|#1b1430,#37e2d5,#ff5c39,#ffd23f|0|.5|#140f24|keeper
glove|Racer, High Scorer|6|R|maze|#0d0a1e,#37e2d5,#ffd23f,#ff4f9a|.05|.45|#0a0816|racer
glove|Racer, Card Counter|6|C|cards|#17402e,#f7f1e3,#c8203c,#17171c|0|.5|#4a1018|racer
glove|Bandage, Confetti|6|C|confet|#f7f1e3,#c8203c,#f5b83d,#2f7de1,#2f9a5a|0|.85|#8a1428|bandage
glove|Knight, Sun Guard|6|D|sunray|#1c4a54,#f0b545,#d96a2a,#3a1c10|.7|.25|#2a160c|knight
glove|Cutoff, Caravan|6|D|weave|#3a2412,#c98a3a,#e8c078,#8a4a20|0|.8|#24140a|cutoff
glove|Highway, Steampunk|6|W|gears|#2a1c14,#b5673a,#d9a862,#8a909a|.4|.35|#1c120c|highway
glove|Cutoff, Mechanic|6|W|stitch|#5a2f1a,#8a5230,#f0dcb4,#c9a24a|0|.7|#1a1210|cutoff
glove|Keeper, Neon Rain|6|A|sign|#0b0a1c,#1c1236,#ff4f9a,#5ce1e6,#ffe14d,#a05cff|.1|.4|#0c0a14|keeper
glove|Racer, Black Cat|6|A|cats|#15121f,#ff4f9a,#5ce1e6|0|.5|#0e0c16|racer
glove|Keeper, Sprinkles|6|K|donut|#ffd9e4,#ff6fa8,#7a4326,#8fe0e8|0|.5|#c43a72|keeper
glove|Cutoff, Sushi Chef|6|K|sushi|#1f3a4a,#2a5068,#ff7a59,#f2475a,#ffb12e|0|.6|#101c24|cutoff
glove|Highway, Astronaut|6|V|astro|#0a0e2a,#1f2f6a,#ff8a2b,#8f5cff|.1|.4|#d8dce4|highway
glove|Keeper, Control Room|6|V|panel|#22262e,#5a6272,#ff5a3a,#7dff9a,#ffd23f,#5cd8ff|.1|.4|#14161c|keeper
glove|Racer, Leopard Print|6|Z|leop|#f0b04a,#d98a2a,#a85a1a,#1c110a|0|.6|#20120a|racer
glove|Bandage, Long Neck|6|Z|giraf|#f4dca4,#8a4a1c,#b8702c|0|.85|#4a2812|bandage
glove|Highway, Brickwork|6|T|brick|#e4302a,#ffcf1f,#2f6fe0,#2fa84a|0|.3|#15161a|highway
glove|Keeper, Rubber Duck|6|T|duck|#5cc8ec,#8fe0f6,#ffd21f,#ffb81f|0|.3|#e8641c|keeper
glove|Racer, Podium|6|G|flagw|#16171b,#f6f5f1,#e3202c,#ffd23f|.05|.45|#b81820|racer
glove|Highway, Slipstream|6|G|speed|#0c0f1c,#1c2a5a,#ff2f4a,#ffb81f,#ffffff|.2|.3|#0e1018|highway
glove|Bandage, Rune Binder|6|L|runes|#120e1c,#2a2038,#7dff9a,#5ce1e6|0|.7|#1c142a|bandage
glove|Knight, Moon Phase|6|L|moons|#0c0a24,#2a1f5a,#e8c268,#fff3d0|.6|.25|#120e24|knight
glove|Keeper, Turntable|6|E|vinyl|#f0b030,#ff3f7f,#ffe48a,#5ce1e6|0|.45|#17131f|keeper
glove|Cutoff, Mosh Pit|6|E|skulls|#e4206a,#fff4e0,#ffc83d,#2ff3e0|0|.6|#1a0c18|cutoff
glove|Bandage, Honeycomb|6|H|bees|#fff0c4,#f2b01e,#ffc84a,#7a4a14|0|.8|#5a3410|bandage
glove|Racer, Sunflower|6|H|sunfl|#2a4a24,#4f8a34,#ffc81f,#f2901e|0|.55|#24180c|racer
glove|Knight, Mercury|6|X|chrome|#1a2232,#e4ecf6,#7f90ac,#ffffff|.95|.08|#14181f|knight
glove|Highway, Hologram|6|X|holo|#ff8fd0,#8fb8ff,#8fffe0,#fff3a0|.6|.15|#16161e|highway
glove|Cutoff, Ugly Mittens|6|Y|knit|#b3202c,#f6f1e6,#1f6a42,#e8b83a|0|.9|#1f6a42|cutoff
glove|Knight, Fresh Snow|6|Y|snow|#1c4a8a,#5ca8d8,#ffffff,#d0f0ff|.6|.2|#e8eef4|knight
knife|Flip, Night Shift|6|N|galaxy|#05060c,#1c2a5a,#6a4ac8,#cfe0ff|.7|.2|#101218|flip
knife|Flip, Lemon Drop|6|K|candy|#ffe14a,#ffffff,#f2b01e|.4|.18|#2a2a1a|flip
knife|Flip, Zebra Crossing|6|Z|leop|#f4f2ec,#d8d4c8,#8a8680,#151517|.4|.25|#151517|flip
knife|Flip, Chrome Heart|6|X|chrome|#2a0a18,#ffc8dc,#d04a80,#ffffff|.85|.08|#1a0a12|flip
knife|Fillet, Deep Water|6|V|astro|#03141e,#0f4a5a,#3ae0d0,#1f7fb0|.6|.18|#0c2a34|fillet
knife|Fillet, Koi Pond|6|H|leaf|#0f2a3a,#1f5a6a,#ff7a3a,#ffd0a0|.55|.2|#3a2418|fillet
knife|Fillet, Northern Light|6|Y|snow|#0a1a3a,#2fd08a,#b0ffe0,#7a5ae0|.75|.14|#e8ecf0|fillet
knife|Fillet, Solo|6|E|wavef|#0c0a14,#2a1a3a,#ff5c3f,#ffd23d,#e0f0ff|.8|.15|#1a1420|fillet
knife|Cord, Trail Mix|6|J|leaf|#3a2a14,#7a5a2a,#b8883a,#4a5a2a|.5|.3|#b08a4a|cord
knife|Cord, Pit Crew|6|G|tread|#1a1a1e,#c4202c,#f0f0f0,#5a5a62|.8|.25|#c4202c|cord
knife|Cord, Hex|6|L|moons|#120a24,#5a1f7a,#b04ae0,#e8c0ff|.75|.18|#6a2a8a|cord
knife|Cord, Block Party|6|T|brick|#2fa84a,#ffcf1f,#e4302a,#2f6fe0|.2|.25|#ffcf1f|cord
`;
