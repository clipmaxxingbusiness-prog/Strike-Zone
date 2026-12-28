// STRIKE ZONE — all the numbers you might want to tweak: match rules, money, guns, grenades and the shop.
'use strict';

// ---------------------------------------------------------------- match rules (seconds)
const RULES = {
    teamSize: 5,        // you + 4 bots against 5 bots
    winRounds: 7,       // first team to this many rounds wins (the Play screen changes it)
    halfAfter: 6,       // teams swap sides after this many rounds
    freeze: 12,         // buying time before anybody can move
    buyAfter: 13,       // you can still buy this long after the round goes live (in your spawn)
    roundTime: 115,
    bombTime: 40,
    plantTime: 3.2,
    defuseTime: 10,
    defuseKitTime: 5,
    endPause: 6,
};
const MATCHES = { short: { label: 'Short', win: 4, half: 3 }, normal: { label: 'Normal', win: 7, half: 6 }, long: { label: 'Long', win: 13, half: 12 } };

// kills to win and seconds on the clock: for teams (moon shots), everybody alone (deathmatch), and 1 against 1
const DEATHMATCH = { short: { goal: 25, solo: 15, duel: 10, time: 300 }, normal: { goal: 50, solo: 30, duel: 20, time: 600 }, long: { goal: 100, solo: 50, duel: 30, time: 900 } }, DM_WAIT = 2, DM_SAFE = 1.5;
const MODES = { bomb: 'Casual', comp: 'Competitive', prem: 'Premier', dm: 'Deathmatch', ladder: 'Gun Ladder', zone: 'Hot Zone', moon: 'Moon Shots' };   // competitive: hard bots and a map nobody picked

const MONEY = {
    start: 800, max: 16000,
    win: { elim: 3250, time: 3250, bomb: 3500, defuse: 3500 },
    loss: [1400, 1900, 2400, 2900, 3400],   // grows with every round lost in a row
    plantButLost: 600, planter: 300, defuser: 300,
};

// How good the bots are. react = seconds before they shoot, err = how shaky their aim is, dmg = damage they do to YOU.
// edge = how much steadier defenders aim; it keeps both sides winning about equally often (tuned by simulating matches).
const DIFFICULTY = {
    easy:   { label: 'Easy',   react: .75, err: .052, dmg: .6,  head: 0, edge: .86, brain: .45, sense: .5 },
    normal: { label: 'Normal', react: .54, err: .040, dmg: .85, head: .05, edge: .84, brain: .8, sense: 1 },
    hard:   { label: 'Hard',   react: .34, err: .030, dmg: 1,   head: .1, edge: .86, brain: 1, sense: 1.5 },
};

// ---------------------------------------------------------------- guns
// dmg = body damage (head x4, legs x0.75) · ap = share of damage that goes through armor · rpm = shots per minute
// spread = aim error standing still · move = extra error while running · speed = running speed (knife is 250)
// kick = how far the view climbs per shot, in degrees · side = how much it wanders left and right, in degrees
// fall = damage kept every 10 m · team = only that side can buy it
// reward = money for a kill with it: weak and difficult guns pay more, strong ones less
// auto = keeps firing while you hold the button · hold = slow gun, fires again as soon as it is ready
// scope = zoom levels (smaller = closer), right-click steps through them · pen = how well bullets go through crates and doors
const WEAPONS = {};
(function () {
    const pistol = { slot: 'pistol', reward: 300, speed: 240, reload: 2.2, fall: .85, pen: .5 }, smg = { slot: 'primary', kind: 'smg', reward: 600, speed: 240, auto: true, pen: .5 }, shotgun = { slot: 'primary', kind: 'shotgun', reward: 900, speed: 220, fall: .55, pen: .3 }, rifle = { slot: 'primary', kind: 'rifle', reward: 300, auto: true, pen: 1 }, sniper = { slot: 'primary', kind: 'sniper', reward: 300, hold: true, pen: 1.3 }, mg = { slot: 'primary', kind: 'mg', reward: 300, auto: true, pen: 1 };
    const W = (id, name, price, base, o) => { WEAPONS[id] = { name, price, spread: .006, move: .014, side: .3, ...base, ...o }; };
    W('knife', 'Knife', 0, {}, { slot: 'knife', dmg: 40, ap: .85, rpm: 110, speed: 250, reward: 1500, melee: 1.9, spread: 0, move: 0, kick: 0, fall: 1 });
    W('zeus', 'Zeus x27', 200, {}, { reward: 560, slot: 'zeus', dmg: 500, ap: 1, rpm: 60, mag: 1, reserve: 0, reload: 1, speed: 220, melee: 4.6, spread: 0, move: 0, kick: 0, fall: 1, zap: true, about: 'One shot, one kill, but only if you are right next to them.' });
    // pistols
    W('glock', 'Glock-18', 200, pistol, { reward: 450, team: 'T', dmg: 30, ap: .47, rpm: 400, mag: 20, reserve: 120, spread: .008, move: .012, kick: .30, about: 'Free starter pistol for Terrorists.' });
    W('usp', 'USP-S', 200, pistol, { reward: 410, team: 'CT', dmg: 35, ap: .505, rpm: 352, mag: 12, reserve: 24, spread: .005, kick: .36, fall: .91, quiet: true, about: 'Free, quiet starter pistol for Counter-Terrorists.' });
    W('p2000', 'P2000', 200, pistol, { reward: 430, team: 'CT', dmg: 35, ap: .505, rpm: 352, mag: 13, reserve: 52, spread: .0055, kick: .36, fall: .91, about: 'Like the USP-S with more bullets, but loud.' });
    W('dualies', 'Dual Berettas', 300, pistol, { reward: 390, dmg: 38, ap: .575, rpm: 500, mag: 30, reserve: 120, reload: 3.7, spread: .011, move: .012, kick: .32, fall: .79, about: 'Two pistols, thirty bullets. Spam at close range.' });
    W('p250', 'P250', 300, pistol, { reward: 370, dmg: 38, ap: .64, rpm: 400, mag: 13, reserve: 26, spread: .008, kick: .42, about: 'Cheap upgrade that hurts armored players.' });
    W('tec9', 'Tec-9', 500, pistol, { reward: 320, team: 'T', dmg: 33, ap: .906, rpm: 500, mag: 18, reserve: 90, reload: 2.5, spread: .009, move: .010, kick: .40, fall: .79, about: 'Accurate while running. Made for rushing.' });
    W('fiveseven', 'Five-SeveN', 500, pistol, { reward: 330, team: 'CT', dmg: 32, ap: .911, rpm: 400, mag: 20, reserve: 100, spread: .0065, kick: .34, fall: .81, about: 'Goes through armor and holds twenty rounds.' });
    W('cz75', 'CZ75-Auto', 500, pistol, { reward: 150, auto: true, dmg: 31, ap: .776, rpm: 600, mag: 12, reserve: 12, reload: 2.8, spread: .009, kick: .46, about: 'Fully automatic pistol with very few bullets.' });
    W('deagle', 'Desert Eagle', 700, pistol, { reward: 380, dmg: 53, ap: .932, rpm: 267, mag: 7, reserve: 35, speed: 230, spread: .005, move: .045, kick: 1.15, side: .15, about: 'One headshot kills. Stand still to hit anything.' });
    W('r8', 'R8 Revolver', 600, pistol, { reward: 520, dmg: 86, ap: .932, rpm: 150, mag: 8, reserve: 8, speed: 220, spread: .005, move: .045, kick: 1.10, side: .15, fall: .94, windup: .2, about: 'Hits like a rifle. The trigger takes a moment.' });
    // submachine guns
    W('mac10', 'MAC-10', 1050, smg, { reward: 650, team: 'T', dmg: 29, ap: .575, rpm: 800, mag: 30, reserve: 100, reload: 2.6, spread: .014, move: .010, kick: .26, fall: .80, about: 'Run and gun up close. Kills pay well.' });
    W('mp9', 'MP9', 1250, smg, { reward: 600, team: 'CT', dmg: 26, ap: .60, rpm: 857, mag: 30, reserve: 120, reload: 2.1, spread: .011, move: .009, kick: .24, fall: .85, about: 'Very fast, great on the move. Kills pay well.' });
    W('mp7', 'MP7', 1500, smg, { reward: 580, dmg: 29, ap: .625, rpm: 750, mag: 30, reserve: 120, reload: 3.1, speed: 220, spread: .009, move: .011, kick: .23, fall: .85, about: 'Easy to control at medium range.' });
    W('mp5', 'MP5-SD', 1500, smg, { reward: 630, dmg: 27, ap: .625, rpm: 750, mag: 30, reserve: 120, reload: 2.9, speed: 235, spread: .009, move: .010, kick: .20, fall: .85, quiet: true, about: 'Silenced and very steady.' });
    W('ump45', 'UMP-45', 1200, smg, { reward: 550, dmg: 35, ap: .65, rpm: 666, mag: 25, reserve: 100, reload: 3.5, speed: 230, spread: .010, move: .011, kick: .28, fall: .75, about: 'Big bullets for small money.' });
    W('p90', 'P90', 2350, smg, { reward: 280, dmg: 26, ap: .69, rpm: 857, mag: 50, reserve: 100, reload: 3.3, speed: 230, spread: .011, move: .010, kick: .22, fall: .86, about: 'Fifty bullets. Hold the button and hope.' });
    W('bizon', 'PP-Bizon', 1400, smg, { reward: 700, dmg: 27, ap: .575, rpm: 750, mag: 64, reserve: 120, reload: 2.4, spread: .012, move: .010, kick: .20, fall: .80, about: 'Sixty-four bullets, weak against armor.' });
    // shotguns and machine guns
    W('nova', 'Nova', 1050, shotgun, { reward: 1000, hold: true, dmg: 26, ap: .50, rpm: 68, mag: 8, reserve: 32, reload: 4.35, shell: 0.45, pellets: 9, spread: .042, move: .008, kick: 1.3, about: 'Pump shotgun. Loads shell by shell, and you can shoot in between.' });
    W('xm1014', 'XM1014', 2000, shotgun, { reward: 800, auto: true, dmg: 20, ap: .80, rpm: 171, mag: 7, reserve: 32, reload: 3.55, shell: 0.4, speed: 215, pellets: 6, spread: .042, move: .008, kick: .95, fall: .60, about: 'Semi-automatic shotgun. Just keep clicking.' });
    W('sawedoff', 'Sawed-Off', 1100, shotgun, { reward: 1100, team: 'T', hold: true, dmg: 32, ap: .75, rpm: 71, mag: 7, reserve: 32, reload: 3.9, shell: 0.45, speed: 210, pellets: 8, spread: .062, move: .006, kick: 1.4, fall: .42, about: 'Shortest range in the game, biggest bang.' });
    W('mag7', 'MAG-7', 1300, shotgun, { reward: 950, team: 'CT', hold: true, dmg: 30, ap: .75, rpm: 71, mag: 5, reserve: 32, reload: 2.4, speed: 225, pellets: 8, spread: .044, move: .008, kick: 1.3, fall: .47, about: 'Magazine-fed shotgun that reloads fast.' });
    W('m249', 'M249', 5200, mg, { reward: 200, dmg: 32, ap: .80, rpm: 750, mag: 100, reserve: 200, reload: 5.7, speed: 195, spread: .009, move: .060, kick: .34, fall: .97, about: 'A hundred bullets and a very empty wallet.' });
    W('negev', 'Negev', 1700, mg, { reward: 220, dmg: 35, ap: .75, rpm: 800, mag: 150, reserve: 300, reload: 5.7, speed: 150, spread: .012, move: .070, kick: .22, fall: .97, about: 'Gets easier to aim the longer you shoot.' });
    // rifles
    W('galil', 'Galil AR', 1800, rifle, { reward: 350, team: 'T', dmg: 30, ap: .775, rpm: 666, mag: 35, reserve: 90, reload: 3, speed: 215, spread: .006, move: .045, kick: .42, fall: .98, about: 'Budget rifle for when an AK is too expensive.' });
    W('famas', 'FAMAS', 1950, rifle, { reward: 360, team: 'CT', dmg: 30, ap: .70, rpm: 666, mag: 25, reserve: 90, reload: 3.3, speed: 220, spread: .0055, move: .042, kick: .40, fall: .96, about: 'Budget rifle for when an M4 is too expensive.' });
    W('ak47', 'AK-47', 2700, rifle, { reward: 300, team: 'T', dmg: 36, ap: .775, rpm: 600, mag: 30, reserve: 90, reload: 2.5, speed: 215, spread: .0035, move: .050, kick: .54, side: .34, fall: .98, about: 'One headshot kills, even through a helmet.' });
    W('m4a4', 'M4A4', 2900, rifle, { reward: 310, team: 'CT', dmg: 33, ap: .70, rpm: 666, mag: 30, reserve: 90, reload: 3.1, speed: 225, spread: .0032, move: .042, kick: .42, fall: .97, about: 'Accurate all-round rifle that is easy to control.' });
    W('m4a1s', 'M4A1-S', 2900, rifle, { reward: 290, team: 'CT', dmg: 38, ap: .70, rpm: 600, mag: 20, reserve: 80, reload: 3.1, speed: 225, spread: .0027, move: .042, kick: .34, fall: .94, quiet: true, about: 'Silenced, low recoil, smaller magazine.' });
    W('sg553', 'SG 553', 3000, rifle, { reward: 260, team: 'T', dmg: 30, ap: 1, rpm: 545, mag: 30, reserve: 90, reload: 2.8, speed: 210, spread: .0032, move: .046, kick: .46, fall: .98, scope: [.72, .42], about: 'Scoped rifle that ignores armor.' });
    W('aug', 'AUG', 3300, rifle, { reward: 270, team: 'CT', dmg: 28, ap: .90, rpm: 600, mag: 30, reserve: 90, reload: 3.8, speed: 220, spread: .0030, move: .042, kick: .38, fall: .98, scope: [.72, .42], about: 'Scoped rifle, very steady when zoomed in.' });
    // snipers
    W('ssg08', 'SSG 08', 1700, sniper, { reward: 500, dmg: 88, ap: .85, rpm: 48, mag: 10, reserve: 90, reload: 3.7, speed: 230, spread: .001, move: .020, kick: 1.2, fall: .98, scope: [.40, .15], about: 'Light sniper. One headshot kills.' });
    W('awp', 'AWP', 4750, sniper, { reward: 100, dmg: 115, ap: .975, rpm: 41, mag: 5, reserve: 30, reload: 3.7, speed: 200, spread: .0005, move: .090, kick: 1.8, fall: .99, scope: [.32, .11], about: 'One shot to the body kills. Slow, loud, expensive.' });
    W('g3sg1', 'G3SG1', 5000, sniper, { reward: 120, team: 'T', auto: true, dmg: 80, ap: .825, rpm: 240, mag: 20, reserve: 90, reload: 4.7, speed: 215, spread: .0012, move: .080, kick: .80, fall: .98, scope: [.32, .13], about: 'Automatic sniper. Everybody will hate you.' });
    W('scar20', 'SCAR-20', 5000, sniper, { reward: 130, team: 'CT', auto: true, dmg: 80, ap: .825, rpm: 240, mag: 20, reserve: 90, reload: 3.1, speed: 215, spread: .0012, move: .080, kick: .80, fall: .98, scope: [.32, .13], about: 'Automatic sniper. Everybody will hate you.' });
    Object.keys(WEAPONS).forEach(k => { WEAPONS[k].id = k; });
})();

// ---------------------------------------------------------------- grenades: fuse in seconds, max = how many you can carry (4 in total)
const NADES = {
    he:      { name: 'HE grenade',  price: 300, max: 1, fuse: 1.6, reward: 300, radius: 9.5, dmg: 98, about: 'Goes bang. Also blows a hole in smoke.' },
    flash:   { name: 'Flashbang',   price: 200, max: 2, fuse: 1.6, about: 'Blinds everybody who looks at it, including you.' },
    smoke:   { name: 'Smoke',       price: 300, max: 1, fuse: 1.9, time: 18, radius: 3.7, about: 'A thick cloud nobody can see through. Puts out fire.' },
    molotov: { name: 'Molotov',     price: 400, max: 1, team: 'T',  fuse: 2.2, time: 7, radius: 3.6, dmg: 40, reward: 300, fire: true, about: 'Sets the floor on fire and blocks a path.' },
    incend:  { name: 'Incendiary',  price: 500, max: 1, team: 'CT', fuse: 2.2, time: 5.5, radius: 3.6, dmg: 40, reward: 300, fire: true, about: 'Sets the floor on fire and blocks a path.' },
    decoy:   { name: 'Decoy',       price: 50,  max: 1, fuse: 2.0, time: 14, about: 'Pretends to be your gun. Bots fall for it.' },
};
const NADE_LIMIT = 4;
const GEAR = {
    vest: { name: 'Kevlar vest',     price: 650,  about: 'Armor for the body. Takes some of the damage for you.' },
    helm: { name: 'Kevlar + helmet', price: 1000, about: 'Armor for body and head. Only $350 if your vest is still full.' },
    kit:  { name: 'Defuse kit',      price: 400,  team: 'CT', about: 'Defuse the bomb in 5 seconds instead of 10.' },
};
// buy menu columns; press the column number, then the item number
const SHOP = [
    { title: 'Gear',     items: ['vest', 'helm', 'kit', 'zeus'] },
    { title: 'Pistols',  items: ['glock', 'usp', 'p2000', 'dualies', 'p250', 'tec9', 'fiveseven', 'cz75', 'deagle', 'r8'] },
    { title: 'SMGs',     items: ['mac10', 'mp9', 'mp7', 'mp5', 'ump45', 'p90', 'bizon'] },
    { title: 'Heavy',    items: ['nova', 'xm1014', 'sawedoff', 'mag7', 'm249', 'negev'] },
    { title: 'Rifles',   items: ['galil', 'famas', 'ak47', 'm4a4', 'm4a1s', 'sg553', 'aug', 'ssg08', 'awp', 'g3sg1', 'scar20'] },
    { title: 'Grenades', items: ['flash', 'smoke', 'he', 'molotov', 'incend', 'decoy'] },
];
const TRAIN_ = { name: 'Train', reward: 0 };
const ITEM = id => WEAPONS[id] || NADES[id] || GEAR[id] || (id === 'train' ? TRAIN_ : undefined);
// where the left hand holds the long guns (distance in front of the grip, height); pistols use both hands on the grip
const LEFT_HAND = { mac10: [.17, -.01], mp9: [.185, -.035], mp7: [.17, -.05], mp5: [.27, .01], ump45: [.24, .0], p90: [.10, -.01], bizon: [.27, -.02], nova: [.34, .0], xm1014: [.33, .0], sawedoff: [.27, .0], mag7: [.22, .0], m249: [.30, .0], negev: [.30, .0], galil: [.29, .02], famas: [.29, .01], ak47: [.28, .02], m4a4: [.27, .02], m4a1s: [.27, .02], sg553: [.27, .02], aug: [.21, -.03], ssg08: [.24, .01], awp: [.28, .0], g3sg1: [.30, .01], scar20: [.29, .01] };
