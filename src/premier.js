// STRIKE ZONE — Premier: a ranked ladder against lobbies that behave like people. Map bans, a rating, overtime, team styles, chat. And the level you get from XP in every mode.
'use strict';
const TIERS = [[0, 'Dust', '#9aa5b1'], [5000, 'Bronze', '#d08f52'], [10000, 'Jade', '#46c78d'], [15000, 'Sapphire', '#4c96f0'], [20000, 'Violet', '#ab74f5'], [25000, 'Crimson', '#f2505f'], [30000, 'Sun', '#ffc93e']];
const RANKNAMES = ['Recruit', 'Scout', 'Runner', 'Gunner', 'Raider', 'Sergeant', 'Vanguard', 'Captain', 'Warlord', 'Legend'], LEVEL_XP = 5000, LEVEL_MAX = 40, WEEK_POOL = 6000, PLACE_WINS = 3;
const weekNo = () => Math.floor((Date.now() / 864e5 + 3) / 7), tierOf = r => TIERS.reduce((a, t) => r >= t[0] ? t : a, TIERS[0]);
const prof = store.get('sz-prof', { xp: 0, lvl: 1, star: 0, wk: 0, pool: WEEK_POOL, r: 9000, best: 0, won: 0, lost: 0, ws: 0, ls: 0, hist: [], maps: {} }), saveProf = () => store.set('sz-prof', prof);
if (prof.wk !== weekNo()) { prof.wk = weekNo(); prof.pool = WEEK_POOL; saveProf(); }
const placed = () => prof.won >= PLACE_WINS, rtTag = (r, big) => { const t = tierOf(r), n = Math.round(r); return `<span class="rt${big ? ' big' : ''}" style="--t:${t[2]}">${n >= 1000 ? `${Math.floor(n / 1000)}<i>,${String(n % 1000).padStart(3, '0')}</i>` : n}</span>`; };
const lvlName = l => RANKNAMES[clamp(Math.floor((l - 1) / 4), 0, 9)];
const lvlHTML = () => `<div class="lvl" title="${prof.xp} of ${LEVEL_XP} XP"><b>${prof.lvl}</b><span>${lvlName(prof.lvl)}${prof.star ? ` ${'★'.repeat(Math.min(5, prof.star))}` : ''}<i><u style="width:${prof.xp / LEVEL_XP * 100}%"></u></i></span></div>`;

// ================================================================ XP: every mode pays, the first matches of a week pay three times as much
let gotXP = null, premRes = null;
function giveXP(won) {
    const rounds = isDM() ? 0 : G.score[0], base = Math.round((isDM() ? 60 + me.kills * 12 : rounds * 45 + me.kills * 14 + (me.assists | 0) * 6) + (won ? 120 : 40)) * (G.mode === 'prem' ? 1.5 : G.mode === 'comp' ? 1.2 : 1) | 0, extra = Math.min(prof.pool, base * 2), from = prof.lvl; prof.pool -= extra; prof.xp += base + extra; const gift = [];
    while (prof.xp >= LEVEL_XP) { prof.xp -= LEVEL_XP; if (prof.lvl >= LEVEL_MAX) { prof.lvl = 1; prof.star++; } else prof.lvl++; const n = prof.lvl % 10 === 0 || prof.lvl === 1 ? 5 : 1; for (let i = 0; i < n; i++) { const b = pick(Object.keys(CASES)); bag.cases[b] = (bag.cases[b] || 0) + 1; gift.push(b); } bag.coins += 500; }
    gotXP = { base, extra, up: prof.lvl !== from || gift.length ? prof.lvl : 0, gift }; saveProf(); saveBag();
}
const xpHTML = () => !gotXP ? '' : `<div class="xpbox">${lvlHTML()}<span>+${gotXP.base} XP${gotXP.extra ? `<small>+${gotXP.extra} weekly bonus</small>` : ''}</span>${gotXP.up ? `<b class="up">Level ${gotXP.up}! ${coins(500)} and ${gotXP.gift.length === 1 ? CASES[gotXP.gift[0]].name : gotXP.gift.length + ' cases'}</b>` : ''}</div>`;

// ================================================================ the lobby: ten people with a rating, a job, a good or a bad day
const HANDLES = ['toastcrumb', 'LagWizard', 'sunny side up', 'waffle', 'mikey_09', 'potato.exe', 'quietstorm', 'dropmeapls', 'bushcamper', 'notabot47', 'kevlarkid', 'TiltedTim', 'oldman_jon', 'pixelpete', 'smokecriminal', 'one_deag', 'noodle', 'brb dinner', 'zzz', 'crispy', 'mango', 'hedgefund', 'ferretlord', 'KobaltK', 'silentdisco', 'grandma', 'moss', 'wallflower', 'Rubberduck', 'biscuit', 'hexa', 'northpaw', 'dizzy', 'snackattack', 'peeker', 'lurkmore', 'Tuesday', 'cold tea', 'juno', 'papercut', 'fennec', 'ghostpepper', 'ctrl', 'halfbuy', 'moonlit', 'raccoon', 'clutchcat', 'banjo', 'viktor_k', 'elbowdrop', 'sprinkles', 'no mic', 'Osprey', 'tofu', 'ACE_ventura99', 'plan b', 'kiwi', 'slowpoke', 'dentist', 'rainy'];
// how a team likes to play. T: which plans, how much later or earlier; CT: which set-ups; force: how often they buy with little money
const STYLES = {
    patient: { t: { split: 30, spread: 45, fake: 18, mid: 7 }, wait: 1.35, ct: { push: .4, stack: 1, middle: .8 }, force: .25 }, fast: { t: { rush: 38, split: 34, spread: 10, fake: 6, mid: 12 }, wait: .6, ct: { push: 2.2, stack: 1.2, middle: 1 }, force: .7 },
    tricky: { t: { rush: 4, split: 18, spread: 18, fake: 48, mid: 12 }, wait: 1.05, ct: { push: 1.2, stack: 2.2, middle: 1 }, force: .4 }, mids: { t: { split: 22, spread: 20, fake: 10, mid: 48 }, wait: 1, ct: { push: 1, stack: .4, middle: 2.6 }, force: .4 },
    steady: { t: { rush: 6, split: 28, spread: 32, fake: 18, mid: 16 }, wait: 1, ct: {}, force: .4 }, loose: { t: { rush: 18, split: 18, spread: 36, fake: 10, mid: 18 }, wait: .85, ct: { push: 2.6, middle: 1.4, stack: .7 }, force: .6 } };
let lobby = null;
const premMode = () => G.mode === 'prem' && !!G.prem, styleOf = s => premMode() ? STYLES[G.prem.style[G.sides.indexOf(s)]] : null;
const skl = b => b.sk || ONE_SK, ONE_SK = { r: 1, e: 1, h: 1 };
// numbers for a rating: at 9,000, where everybody starts, about like Hard; higher up clearly better than Hard
const skillAt = r => { const t = clamp(r / 30000, 0, 1.12); return { react: .40 - .165 * t, err: .0342 - .0155 * t, head: .075 + .14 * t, brain: Math.min(1.12, .95 + .16 * t), sense: 1.35 + .5 * t }; };
function makeLobby() {
    const names = shuffled(HANDLES), r = prof.r, even = gauss() * 700, mk = (mean, i) => ({ name: names.pop(), r: Math.round(clamp(mean + gauss() * 1100, 200, 34500)), form: clamp(gauss() * .10, -.2, .2), job: ['sniper', 'entry', 'support', 'lurker', 'caller'][i % 5] });
    const us = Array.from({ length: 4 }, (_, i) => mk(r, i + 1)), them = Array.from({ length: 5 }, (_, i) => mk(r + even, i)); if (Math.random() < .14) { const s = pick(them); s.r = Math.min(34900, s.r + 4500); s.form += .1; }   // now and then one of them is much better than his team
    if (Math.random() < .65) pick(us).job = 'sniper'; const avg = L => L.reduce((a, p) => a + p.r, 0) / L.length, a = (avg(us) * 4 + r) / 5, b = avg(them), edge = clamp((b - a) / 12, -110, 110), k = pick_.plen === 'normal' ? .5 : 1, W = Math.round((260 + 45 * Math.min(4, prof.ws) + edge) * k), Ls = Math.round((250 + 45 * Math.min(4, prof.ls) - edge) * k);
    const pool = shuffledBy(compMaps(), weekNo()).slice(0, 7); return { us, them, a, b, W, L: Ls, pool, ban: {}, turn: 0, first: Math.random() < .5 ? 0 : 1, style: [pick(Object.keys(STYLES)), pick(Object.keys(STYLES))], len: pick_.plen === 'normal' ? 'normal' : 'long', t: 0, map: null, side: null, said: {}, call: {} };
}
function shuffledBy(L, seed) { const q = seeded(seed * 7919 + 11), A = [...L]; for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; }

// ================================================================ map bans: 2, then 3, then 1. Whoever bans in the middle picks the side
const BAN_ORDER = [0, 0, 1, 1, 1, 0];
const banTurn = () => lobby.turn < 6 ? (BAN_ORDER[lobby.turn] + lobby.first) % 2 : -1, picker = () => (1 + lobby.first) % 2;
function ban(id) { const Q = lobby; if (Q.ban[id] !== undefined || Q.turn > 5) return; Q.ban[id] = banTurn(); Q.turn++; Q.t = 0; Sound.play('no'); if (Q.turn > 5) { Q.map = Q.pool.find(m => Q.ban[m] === undefined); if (picker() === 1) Q.side = Math.random() < .55 ? 'CT' : 'T'; Sound.play('round'); } if (view === 'veto') showMenu('main'); }
function enemyBan() { const Q = lobby, L = Q.pool.filter(m => Q.ban[m] === undefined), score = m => { const h = prof.maps[m] || [0, 0]; return (h[0] - h[1]) * 1.2 + rnd(3); }; L.sort((a, b) => score(b) - score(a)); ban(L[0]); }   // they look at which maps you win on
function vetoTick(dt) { if (view !== 'veto' || !lobby || G.phase !== 'menu') return; lobby.t += dt; if (banTurn() === 1 && lobby.t > 1.15) enemyBan(); else if (lobby.turn > 5 && lobby.side && !lobby.go && lobby.t > 2.2) { lobby.go = true; startPrem(); } }
function vetoHTML() {
    const Q = lobby, w = banTurn(), wait = Q.turn > 5, list = (L, t, own) => `<div class="team"><h3>${t}<small>average ${(Math.round((own ? Q.a : Q.b) / 100) * 100).toLocaleString('en-US')}</small></h3>${own ? `<p class="you"><b>You</b>${placed() ? rtTag(prof.r) : '<em>placement</em>'}</p>` : ''}${L.map(p => `<p><b>${esc(p.name)}</b>${rtTag(p.r)}</p>`).join('')}</div>`, left = BAN_ORDER.slice(Q.turn).findIndex(x => (x + Q.first) % 2 !== w), n = left < 0 ? 6 - Q.turn : left;
    return `<div class="veto"><h2>${wait ? MAPS[Q.map].name : w === 0 ? `Your turn: ban ${n} ${n === 1 ? 'map' : 'maps'}` : 'They are banning'}</h2><p class="sub">${wait ? (Q.side ? `${teamName(picker() ? other(Q.side) : Q.side)} is your starting side` : 'Your team picks the side to start on') : 'The last map standing is the one you play'}</p><div class="vt">${list(Q.us, 'Your team', true)}<div class="vm">${Q.pool.map(m => { const b = Q.ban[m]; return `<button data-ban="${m}" class="${b !== undefined ? 'out' : wait ? 'win' : ''}" ${w === 0 && b === undefined ? '' : 'disabled'}><img src="${THUMBS[m]}" alt=""><b>${MAPS[m].name}</b>${b !== undefined ? `<u>${b ? 'They banned it' : 'You banned it'}</u>` : ''}</button>`; }).join('')}</div>${list(Q.them, 'Opponents')}</div>${wait && !Q.side ? `<div class="acts"><button class="go" data-pside="CT">Start as Counter-Terrorists</button><button class="go" data-pside="T">Start as Terrorists</button></div>` : `<p class="stake">Win <b class="w">+${Q.W}</b> Loss <b class="l">-${Q.L}</b></p>`}${wait && Q.side ? '' : '<button class="quit" data-a="vetoquit">Leave the lobby</button>'}</div>`;
}
function premSearch() { lobby = makeLobby(); view = 'veto'; showMenu('main'); Sound.play('round'); }
function startPrem() { const Q = lobby, mine = picker() ? other(Q.side) : Q.side, id = Q.map; busy = true; enterGame(); mapCard(id, `Premier. Win +${Q.W}, loss -${Q.L}`); setTimeout(() => { if (MAP.id !== id) { loadMap(id); applySettings(false); } busy = false; view = 'home'; startMatch(mine, 'hard', Q.len, null, 'prem'); mapCard(id, `Premier. Win +${Q.W}, loss -${Q.L}`); if (!PHONE && !locked) { paused = false; $('menu').style.display = 'none'; $('hud').classList.remove('off'); grabMouse(); } }, 90); }
// called by startMatch before the first round: names, ratings and habits
function premSetup() {
    const Q = G.prem = lobby || makeLobby(), base = skillAt((Q.a + Q.b) / 2); G.diff = { ...DIFFICULTY.hard, ...base, label: 'Premier' }; Q.call = {}; Q.said = {}; Q.reg = RULES.halfAfter; Q.ot = 0; chat.length = 0; me.rt = placed() ? prof.r : 0;
    [[ents.filter(e => e !== me && e.squad === 0), Q.us], [ents.filter(e => e.squad === 1), Q.them]].forEach(([E, L]) => E.forEach((e, i) => { const p = L[i]; if (!p) return; const s = skillAt(p.r), f = 1 - p.form; e.name = esc(p.name); e.rt = p.r; e.job = p.job; e.sk = { r: s.react / base.react * f, e: s.err / base.err * f, h: s.head / base.head / f }; e.likes = {}; if (p.job === 'sniper') e.likes.Trifle = e.likes.CTrifle = 'awp'; }));
    setTimeout(() => { if (premMode()) { say(pick(ents.filter(e => e.squad === 0 && e !== me)), pick(['glhf', 'gl all', 'hey', 'lets get this', 'hf'])); if (Math.random() < .5) say(pick(ents.filter(e => e.squad === 1)), pick(['glhf', 'gl', 'hf gl', 'hi']), true); } }, 2500);
}
// overtime: at a tie both teams play six more rounds, first to four, with full money
function premTie() { if (!premMode() || G.score[0] !== G.score[1] || G.score[0] !== RULES.winRounds - 1) return false; RULES.winRounds += 3; G.prem.ot++; G.streak = [0, 0]; ents.forEach(e => { e.money = 12500; e.dead = true; }); G.prem.next = G.round + 3; startRound(); announce(G.prem.ot > 1 ? `Overtime ${G.prem.ot}` : 'Overtime', 'First to win four of the next six rounds. Everybody has $12,500'); return true; }
function premSwap() { if (!premMode() || !G.prem.ot || G.round !== G.prem.next) return false; G.prem.next = -1; G.sides.reverse(); G.streak = [0, 0]; ents.forEach(e => { e.money = 12500; e.dead = true; }); startRound(); announce('Sides switched', `You are now a ${side(me) === 'T' ? 'Terrorist' : 'Counter-Terrorist'}`); return true; }

// ================================================================ money: the team decides together
function premCall(s) {
    const Q = G.prem, q = G.sides.indexOf(s), key = q + '-' + G.round; if (Q.call[key]) return Q.call[key]; const T = ents.filter(e => e.squad === q), rich = T.filter(e => e.money >= 3700 || e.guns.primary).length, mid_ = T.filter(e => e.money >= 2300 || e.guns.primary).length, last = G.round === RULES.halfAfter || Math.max(...G.score) === RULES.winRounds - 1;
    const c = last ? 'force' : rich >= T.length * .6 ? 'full' : mid_ >= T.length * .6 && Math.random() < STYLES[Q.style[q]].force + (G.streak[q] > 2 ? .15 : 0) ? 'force' : 'eco'; Q.call[key] = c;
    if (q === 0 && !me.dead) say(pick(bots.filter(b => b.squad === 0)), c === 'full' ? pick(['full buy', 'we can buy', 'buy up']) : c === 'force' ? pick(['force', 'lets force', 'just force it']) : pick(['eco', 'save this one', 'dont buy, save']), false, rnd(.6, 2.2)); return c;
}
// alone against three with the bomb down: people keep their gun for the next round
function premSaves(b) {
    if (!premMode() || side(b) !== 'CT' || !G.bomb || G.bomb.done || b.work) return false; if (b.saving === G.round) return true; if (b.saveAsk === G.round || !b.guns.primary || living('CT').length > 1 || living('T').length < 3) return false; b.saveAsk = G.round; if (Math.max(...G.score) >= RULES.winRounds - 1 || Math.random() < .35) return false; b.saving = G.round; if (b.squad === 0) say(b, pick(['saving', 'im saving', 'not worth it, saving'])); return true;
}

// ================================================================ chat, so that it sounds like a lobby. What your team writes about enemies is true
const chat = []; let chatN = 0;
function say(e, text, all = false, wait = 0) { if (!e || !premMode()) return; const n = G.prem; if (wait) { chatQ.push({ e, text, all, at: time + wait, n }); return; } chat.push({ e, text, all, t: time, s: side(e) }); if (chat.length > 5) chat.shift(); if (e.squad === 0) Sound.play('tick'); }
const chatQ = [];
function chatTick() { for (let i = chatQ.length - 1; i >= 0; i--) if (time >= chatQ[i].at) { const q = chatQ.splice(i, 1)[0]; if (q.n === G.prem && (!q.e.dead || q.all || q.late)) say(q.e, q.text, q.all); } const n = PHONE ? 2 : 5, L = premMode() ? chat.filter(c => time - c.t < 9).slice(-n) : []; setHTML('chat', L.map(c => `<p class="${css(c.s)}">${c.all ? '<i>[all]</i> ' : ''}<b>${c.e === me ? 'You' : c.e.name}</b> ${c.text}</p>`).join('')); }
const saidLately = (k, s) => { const S = G.prem.said, was = S[k] || -99; if (time - was < s) return true; S[k] = time; return false; };
function premSpot(b, o) { if (!premMode() || b.squad !== 0 || G.phase !== 'live') return; const at = placeAt(o); if (!at || saidLately('spot', 3.5) || saidLately('at' + at, 14)) return; const n = ents.filter(e => !e.dead && e.squad === 1 && (e === o || time - (e.spotted || -99) < 2.5 && flat(e, o) < 12)).length; say(b, o.bomb ? `bomb at ${at}` : n > 1 ? `${n} at ${at}` : pick([`one at ${at}`, `1 ${at}`, `${at}, one`]), false, rnd(.4, 1)); }
function premKill(t, by, o) {
    if (!premMode() || !by || by === t || G.phase !== 'live') return; if (t.squad === 0 && t !== me && by.squad === 1 && !by.dead && !saidLately('low', 5)) { const at = placeAt(by) || 'there'; chatQ.push({ e: t, text: by.hp < 70 ? `${by.name} has ${Math.ceil(by.hp)} hp, ${at}` : `last one was at ${at}`, at: time + rnd(.8, 1.6), n: G.prem, late: true }); }
    if (by === me && o && o.zone === 'head' && Math.random() < .18 && !saidLately('nice', 20)) chatQ.push({ e: pick(bots.filter(b => b.squad === 0)), text: pick(['nice shot', 'ns', 'wow', 'nice']), at: time + 1, n: G.prem, late: true });
}
function premRound(w) {
    if (!premMode()) return; const Q = G.prem, us = ents.filter(e => e.squad === 0 && e !== me), them = ents.filter(e => e.squad === 1), put = (e, text, all, d = rnd(.8, 2.5)) => chatQ.push({ e, text, all, at: time + d, n: Q, late: true }), l = 1 - w;
    if (Math.max(...G.score) >= RULES.winRounds) { put(pick(us), w ? pick(['gg', 'nt guys', 'unlucky']) : pick(['gg', 'ggwp', 'good game', 'wp all']), true, .8); put(pick(them), pick(['gg', 'ggs', 'wp', 'gg wp']), true, 1.6); return; }
    if (Math.random() < .4) put(pick(us), w ? pick(['nt', 'unlucky', 'we go next', 'close', 'its fine']) : pick(['nice', 'gj', 'lets go', 'good round', 'keep it up'])); if (Math.random() < .07) put(pick(them), w ? pick(['ez', 'too good', 'lol']) : pick(['nice one', 'lucky', 'how']), true);
    // a team that keeps losing tries something else
    if (G.streak[l] > 0 && G.streak[l] % 3 === 0) { Q.style[l] = pick(Object.keys(STYLES).filter(k => k !== Q.style[l])); if (l === 0) put(pick(us), pick(['lets try something else', 'switch it up', 'they are reading us, new plan']), false, 3); }
}

// ================================================================ after the match
function premDone(won, left) {
    const Q = G.prem; if (!Q || Q.done) return; Q.done = true; const was = prof.r, shown = placed(), edge = Math.ceil((was + 1) / 5000) * 5000, floor = Math.floor(was / 5000) * 5000; let r = was + (won ? Q.W : -Q.L), note = '';
    // a colour is won or lost in one match that counts: the rating stops just before the border first
    if (shown && won && r >= edge && was !== edge - 1 && edge <= 30000) { r = edge - 1; note = 'Your next win is a promotion match'; } else if (shown && !won && r < floor && was !== floor && floor > 0) { r = floor; note = 'Your next loss would cost you your colour'; } r = clamp(r, 0, 35000);
    prof.r = r; if (won) { prof.won++; prof.ws++; prof.ls = 0; } else { prof.lost++; prof.ls++; prof.ws = 0; } const m = prof.maps[MAP.id] || (prof.maps[MAP.id] = [0, 0]); m[won ? 0 : 1]++; if (placed()) prof.best = Math.max(prof.best, r); if (!shown && placed()) note = 'Placement done. This is your rating'; else if (shown && tierOf(r)[1] !== tierOf(was)[1]) note = won ? `Promoted to ${tierOf(r)[1]}` : `You dropped to ${tierOf(r)[1]}`;
    prof.hist.push([MAP.id, G.score[0], G.score[1], won ? 1 : 0, r - was]); prof.hist = prof.hist.slice(-8); saveProf(); premRes = { won, was, r, shown, note, left }; lobby = null;
}
const premEndHTML = () => !premRes || G.mode !== 'prem' ? '' : `<div class="ratebox">${placed() ? rtTag(premRes.r, true) + (premRes.shown ? `<b class="${premRes.won ? 'w' : 'l'}">${premRes.r >= premRes.was ? '+' : ''}${premRes.r - premRes.was}</b>` : '') : `<span>${prof.won} of ${PLACE_WINS} placement wins</span>`}${premRes.note ? `<em>${premRes.note}</em>` : ''}</div>`;
// the Premier part of the play screen
function premPlayHTML() {
    const t = tierOf(prof.r), nx = TIERS[TIERS.indexOf(t) + 1], len = pick_.plen === 'normal' ? 'normal' : 'long', n = prof.won + prof.lost, H = [...prof.hist].reverse();
    return `<div class="prem" style="--t:${placed() ? t[2] : '#9aa5b1'}"><div class="pr1">${placed() ? `${rtTag(prof.r, true)}<div><b>${t[1]}</b><span>${nx ? `${(nx[0] - prof.r).toLocaleString('en-US')} to ${nx[1]}` : 'The highest tier'}<i><u style="width:${nx ? (prof.r - t[0]) / (nx[0] - t[0]) * 100 : 100}%"></u></i></span></div>` : `<span class="rt big none">?</span><div><b>Placement</b><span>Win ${PLACE_WINS - prof.won} more ${PLACE_WINS - prof.won === 1 ? 'match' : 'matches'} to get your rating</span></div>`}<p>${n ? `${prof.won} won, ${prof.lost} lost${prof.ws > 1 ? `<br>${prof.ws} wins in a row` : prof.ls > 1 ? `<br>${prof.ls} losses in a row` : ''}${prof.best ? `<br>Best ${prof.best.toLocaleString('en-US')}` : ''}` : 'No matches yet'}</p></div>${H.length ? `<div class="hist">${H.map(([m, a, b, w, d]) => `<span class="${w ? 'w' : 'l'}"><img src="${THUMBS[m] || ''}" alt=""><b>${a}:${b}</b>${placed() ? `<small>${d > 0 ? '+' : ''}${d}</small>` : ''}</span>`).join('')}</div>` : ''}</div><div class="row"><label>Match<small>${len === 'long' ? 'First to 13 rounds, overtime at 12 to 12' : 'First to 7 rounds, overtime at 6 to 6. Counts half'}</small></label><div class="seg"><button data-pk="plen" data-pv="long" class="${len === 'long' ? 'on' : ''}">Full</button><button data-pk="plen" data-pv="normal" class="${len === 'normal' ? 'on' : ''}">Short</button></div></div>`;
}
$('hud').insertAdjacentHTML('beforeend', '<div id="chat"></div>');
