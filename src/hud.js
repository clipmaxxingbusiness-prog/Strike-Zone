// STRIKE ZONE — everything on top of the 3D view: score, radar, kill feed, buy menu.
'use strict';
const css = s => (s || 'T').toLowerCase();                                  // 'T' → class "t", 'CT' → class "ct"
const tag = e => `<b class="${css(side(e))}">${e === me ? 'You' : e.name}</b>`;
const money = n => '$' + n.toLocaleString('en-US');
const teamName = s => s === 'T' ? 'Terrorists' : 'Counter-Terrorists';
const setHTML = (id, h) => { const el = $(id); if (el._h !== h) { el._h = h; el.innerHTML = h; } };   // only touch the page when something changed
// gun pictures are photos of the 3D models, taken once while the game loads
const PICS = { train: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 20"><path d="M3 3h36c4 0 7 6 7 10v2H1V5c0-1 1-2 2-2zm2 3v5h7V6zm10 0v5h7V6zm10 0v5h7V6zm10 0v5h8c-1-3-2-5-4-5zM5 16h6v2H5zm14 0h6v2h-6zm14 0h6v2h-6z" fill-rule="evenodd"/></svg>') }; const pic = id => `<img src="${PICS[id]}" alt="" draggable="false">`;
// small symbols for the kill feed
const SYM = {
    head: ['Headshot', '<path d="M12 2.2c-4.6 0-7.6 3-7.6 7.2 0 2.5.9 4.3 2.5 5.7v3.1c0 .7.5 1.2 1.2 1.2h1.6v2.4h6.2v-2.4c2.7-.5 3.4-2 3.4-4l1.5-.5c.5-.2.7-.7.4-1.2l-1.6-3c-.1-5.200-3-8.500-7.600-8.500z"/><path d="M10.700 5.200h2.200v2.300h2.300v2.200h-2.300V12h-2.200V9.700H8.400V7.500h2.300z" fill="#14181d"/>'],
    smoke: ['Through smoke', '<circle cx="8" cy="13" r="5"/><circle cx="14" cy="9" r="5.500"/><circle cx="17.500" cy="14.500" r="4.500"/><rect x="7" y="14" width="11" height="5" rx="2.500"/>'],
    noscope: ['No scope', '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.200A6.800 6.800 0 0 1 18.800 12 6.800 6.800 0 0 1 12 18.800 6.800 6.800 0 0 1 5.200 12 6.800 6.800 0 0 1 12 5.200zM11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z" fill-rule="evenodd"/><path d="M3 4.500 4.500 3 21 19.500 19.500 21z"/>'],
    blind: ['While blind', '<path d="M12 5.500C7 5.500 3.200 9 1.500 12 3.200 15 7 18.500 12 18.500S20.800 15 22.500 12C20.800 9 17 5.500 12 5.500zm0 10.300A3.800 3.800 0 1 1 12 8.200a3.800 3.800 0 0 1 0 7.600z" fill-rule="evenodd"/><path d="M3.500 2.500 5 1l16 21-1.500 1.200z"/>'],
    wall: ['Through a wall', '<path d="M8 2h8v5.500H8zM8 9h3v6H8zM13 9h3v6h-3zM8 16.500h8V22H8zM1 11h5.500v2H1zM17.500 11H20V8.500l3.500 3.500-3.500 3.500V13h-2.500z"/>'],
};
const sym = k => `<svg class="sym ${k}" viewBox="0 0 24 24" role="img" aria-label="${SYM[k][0]}"><title>${SYM[k][0]}</title>${SYM[k][1]}</svg>`;
// the knife somebody really carries: its own shape and name
const knifeSkin = g => g && g.skin && SKINS[g.skin.k], knifeId = e => { const s = knifeSkin(e.guns && e.guns.knife); return s && s.model && PICS[s.model] ? s.model : 'knife'; }, knifeWord = g => { const s = knifeSkin(g); return s ? s.name.split(',')[0].replace(/^Knife \| /, '') : 'Knife'; };
function killLine(t, by, wid, o) { const g = `<span class="g">${pic(wid === 'knife' && by ? knifeId(by) : wid)}</span>`; return (o.blind ? sym('blind') : '') + (by && by !== t ? tag(by) : '') + (o.as && o.as.e ? `<span class="plus">+</span>${o.as.flash ? `<span class="g">${pic('flash')}</span>` : ''}${tag(o.as.e)}` : '') + g + (o.noscope ? sym('noscope') : '') + (o.smoke ? sym('smoke') : '') + (o.wall ? sym('wall') : '') + (o.zone === 'head' ? sym('head') : '') + tag(t); }

// ================================================================ messages
const feed = []; let annT = 0;
function log(html, mine) { feed.push({ html, mine, t: time }); if (feed.length > cfg.feedN) feed.shift(); }
function announce(a, b = '') { $('announce').firstElementChild.textContent = a; $('announce').lastElementChild.textContent = b; $('announce').style.opacity = 1; annT = time + 3.6; }
function showBanner(s, why, won, pay) { const b = $('banner'); b.className = 'on ' + css(s); b.children[0].textContent = `${teamName(s)} win`; b.children[1].textContent = why; b.children[2].textContent = `${won ? 'Round won' : 'Round lost'}: +${money(pay)}`; $('announce').style.opacity = 0; annT = 0; }

// ================================================================ radar (north, the CT side, is up)
const RS = 480, RD = $('radar').getContext('2d'), radarBg = document.createElement('canvas');
let rs = RS / 96, rHalf = 48; const rx = v => (v + rHalf) * rs;   // small maps are shown larger
function drawRadarMap() {
    rHalf = MAP.small ? 27 : MAP.half || 48; rs = RS / 2 / rHalf;
    radarBg.width = radarBg.height = RS; const c = radarBg.getContext('2d'); c.fillStyle = 'rgba(16,20,25,.80)'; c.fillRect(0, 0, RS, RS); const n = NAV.n, k = NAV.c * rs;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (NAV.block[j * n + i]) continue; const x = posOf(i), z = posOf(j), roof = gridAt(Math.floor((x + GX) / 2), Math.floor((z + GZ) / 2)) === 2; c.fillStyle = roof ? '#4d565f' : NAV.h[j * n + i] > .5 ? '#9aa4ae' : '#7a848e'; c.fillRect(rx(x) - k / 2 - .6, rx(z) - k / 2 - .6, k + 1.2, k + 1.2); }
    SITES.forEach(s => { c.fillStyle = 'rgba(214,82,52,.50)'; c.fillRect(rx(s.x - s.w / 2), rx(s.z - s.d / 2), s.w * rs, s.d * rs); }); c.fillStyle = '#fff'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; SITES.forEach(s => c.fillText(s.id, rx(s.x), rx(s.z)));
}
function drawRadar() {
    const eye = me.dead && spec ? spec : me, zm = cfg.radarZoom / 100, rot = cfg.radarRot; RD.setTransform(1, 0, 0, 1, 0, 0); RD.clearRect(0, 0, RS, RS); if (zm > 1 || rot) { RD.fillStyle = 'rgba(16,20,25,.80)'; RD.fillRect(0, 0, RS, RS); RD.save(); RD.translate(RS / 2, RS / 2); if (rot) RD.rotate(-eye.yaw); RD.scale(zm, zm); const lim = rot ? 1e9 : RS / 2 - RS / 2 / zm, c0 = v => clamp(v - RS / 2, -lim, lim); RD.translate(-RS / 2 - (zm > 1 || rot ? c0(rx(eye.x)) : 0), -RS / 2 - (zm > 1 || rot ? c0(rx(eye.z)) : 0)); } else RD.save(); RD.drawImage(radarBg, 0, 0); smokes.forEach(s => { RD.fillStyle = `rgba(225,228,232,${.6 * s.a})`; RD.beginPath(); RD.arc(rx(s.x), rx(s.z), s.r * rs, 0, 7); RD.fill(); }); fires.forEach(f => { RD.fillStyle = 'rgba(255,120,30,.75)'; RD.beginPath(); RD.arc(rx(f.x), rx(f.z), 3 * rs, 0, 7); RD.fill(); });
    const dot = (e, col, r) => { RD.fillStyle = col; RD.strokeStyle = '#000'; RD.lineWidth = 2; RD.beginPath(); RD.arc(rx(e.x), rx(e.z), r, 0, 7); RD.fill(); RD.stroke(); };
    if (G.mode === 'zone' && G.zone) { const Z = G.zone; RD.strokeStyle = Z.own === 0 ? '#6fdc8c' : Z.own === 1 ? '#ff5a4a' : '#ffe14d'; RD.lineWidth = 4; RD.beginPath(); RD.arc(rx(Z.x), rx(Z.z), ZONE_R * rs, 0, 7); RD.stroke(); }
    ents.forEach(e => { if (e.dead || e === eye) return; if (e.squad !== me.squad) { if (time - (e.spotted || -99) < 1.2) dot(e, '#ff4a3a', 9); return; } dot(e, (TEAMCOL[cfg.teamCol] || TEAMCOL.std)[side(e) === 'T' ? 0 : 1], 9); if (e.bomb) { RD.fillStyle = '#ff4a3a'; RD.fillRect(rx(e.x) - 4.5, rx(e.z) - 4.5, 9, 9); } });
    const b = G.bomb && !G.bomb.gone ? G.bomb : side(me) === 'T' ? drops.find(d => d.kind === 'bomb') : null; if (b) { RD.fillStyle = time % .8 < .4 ? '#ff4a3a' : '#ffd0c8'; RD.strokeStyle = '#000'; RD.fillRect(rx(b.x) - 9, rx(b.z) - 9, 18, 18); RD.strokeRect(rx(b.x) - 9, rx(b.z) - 9, 18, 18); }
    if (!eye.dead) { RD.save(); RD.translate(rx(eye.x), rx(eye.z)); RD.rotate(eye.yaw); RD.fillStyle = 'rgba(255,255,255,.14)'; RD.beginPath(); RD.moveTo(0, 0); RD.arc(0, 0, 90, -Math.PI / 2 - .8, -Math.PI / 2 + .8); RD.fill(); RD.fillStyle = '#fff'; RD.strokeStyle = '#000'; RD.lineWidth = 2; RD.beginPath(); RD.moveTo(0, -15); RD.lineTo(10, 11); RD.lineTo(0, 5); RD.lineTo(-10, 11); RD.closePath(); RD.fill(); RD.stroke(); RD.restore(); }
    RD.restore();
}

// ================================================================ scoreboard
function boardHTML() {
    if (isFFA()) return `<table class="sb ffa"><caption class="${css(side(me))}">Everybody for themselves, first to ${G.dm.goal}</caption><tr><th>Player</th><th>Kills</th><th>Deaths</th><th>Headshots</th></tr>${ffaRank().map((e, i) => `<tr class="${e === me ? 'me ' : ''}${e.dead ? 'dead' : ''}"><td>${i + 1}. ${e.name}</td><td>${e.kills}</td><td>${e.deaths}</td><td>${e.kills ? Math.round(e.heads / e.kills * 100) + '%' : ''}</td></tr>`).join('')}</table>`;
    return [0, 1].map(q => `<table class="sb"><caption class="${css(G.sides[q])}">${teamName(G.sides[q])}: ${G.score[q]}</caption><tr><th>Player</th><th>Kills</th><th>Assists</th><th>Deaths</th><th>Headshots</th><th>${isLadder() ? 'Gun' : isDM() ? '' : 'Money'}</th></tr>` + ents.filter(e => e.squad === q).sort((a, b) => (isLadder() ? (b.lvl | 0) - (a.lvl | 0) : 0) || b.kills - a.kills || (b.assists | 0) - (a.assists | 0) || a.deaths - b.deaths).map(e => `<tr class="${e === me ? 'me ' : ''}${e.dead ? 'dead' : ''}"><td>${e.rt && premMode() ? rtTag(e.rt) + ' ' : ''}${e.name}${e.bomb && q === 0 ? ' (bomb)' : ''}</td><td>${e.kills}</td><td>${e.assists || 0}</td><td>${e.deaths}</td><td>${e.kills ? Math.round(e.heads / e.kills * 100) + '%' : ''}</td><td>${isLadder() ? Math.min(G.dm.goal, (e.lvl | 0) + 1) : q === 0 && !isDM() ? money(e.money) : ''}</td></tr>`).join('') + '</table>').join('');
}

// ================================================================ buy menu. The mouse stays captured by the game, so we draw our own pointer.
let buyOpen = false, buyCol = -1, hover = null, curX = 0, curY = 0, buyMsg = '', buyMsgT = 0;
const colItems = c => SHOP[c].items.filter(id => forSide(id, side(me)));
// the gun in the corner glows in the colour of its skin's rarity; plain and gray ones glow white
const glowOf = g => { const s = g.skin && SKINS[g.skin.k]; return s && s.r > 0 ? RARITY[s.r].c : '#dfe6ee'; };
function openBuy() { if (buyOpen) return; if (!canBuy(me)) { announce(me.dead ? 'You are dead' : buyTimeLeft() <= 0 ? 'Buy time is over' : 'Go back to your spawn to buy'); Sound.play('no'); return; } buyOpen = true; buyCol = -1; hover = null; buyMsg = ''; act.fire = false; me.zoom = 0; curX = VIEW.w / 2; curY = VIEW.h / 2; $('buy').style.display = 'flex'; $('hud').classList.add('buying'); if (PHONE) { buyCol = lastCat; drawBuy(); return; } $('cursor').style.display = 'block'; moveCursor(0, 0); drawBuy(); }
function closeBuy() { if (!buyOpen) return; buyOpen = false; $('hud').classList.remove('buying'); $('buy').style.display = $('cursor').style.display = 'none'; }
function moveCursor(dx, dy, abs) { if (abs) { curX = dx; curY = dy; } else { curX = clamp(curX + dx, 0, VIEW.w - 4); curY = clamp(curY + dy, 0, VIEW.h - 4); } $('cursor').style.transform = `translate(${curX}px,${curY}px)`; const el = document.elementFromPoint(curX, curY), it = el && el.closest('.it'), h = it ? it.dataset.id : null; if (h !== hover) { hover = h; if (h) Sound.play('tick'); drawBuy(); } }
function buyClick(right) { if (!hover) return; if (right) sellBack(hover); else shopItem(hover); }
function sellBack(id) { if (refund(me, id)) { Sound.play('sell'); buyMsg = ''; } else { buyMsg = 'You can only sell back unused things you bought this round'; buyMsgT = time + 2.5; Sound.play('no'); } drawBuy(); }
function shopItem(id) { if (owned(me, id) && canRefund(me, id)) return sellBack(id); buyMsg = buy(me, id); buyMsgT = time + 2.5; Sound.play(buyMsg ? 'no' : 'buy'); drawBuy(); }
function buyKey(n) { if (n === 0) { buyCol = -1; } else if (buyCol < 0) { if (n <= SHOP.length) { buyCol = n - 1; Sound.play('tick'); } } else { const id = colItems(buyCol)[n - 1]; if (id) { hover = id; shopItem(id); } buyCol = -1; } drawBuy(); }
const bar = (label, v) => `<div class="bar">${label}<div><i style="width:${clamp(v, .04, 1) * 100}%"></i></div></div>`;
const statBars = W => bar('Damage', W.dmg * (W.pellets ? 4 : 1) / 115) + bar('Fire rate', W.rpm / 860) + bar('Accuracy', 1 - Math.sqrt(W.spread / .062)) + bar('Recoil', W.kick / 1.8) + bar('Through armor', W.ap);
// phones: one kind of gear at a time, tap to buy, a Sell button on things you can hand back
let lastCat = 0;
function drawBuyTouch() {
    if (buyCol < 0) buyCol = lastCat; if (!colItems(buyCol).length) buyCol = SHOP.findIndex((c, i) => colItems(i).length); const left = Math.max(0, Math.ceil(buyTimeLeft())), it = hover && ITEM(hover);
    setHTML('buyhead', `<div class="cats">${SHOP.map((c, i) => !colItems(i).length ? '' : `<button data-cat="${i}" class="${i === buyCol ? 'on' : ''}">${c.title}</button>`).join('')}</div><button class="go" data-shut="1">Done</button>`);
    setHTML('buycols', colItems(buyCol).map(id => { const own = owned(me, id), back = canRefund(me, id), p = priceOf(me, id), k = refundKey(id), old = WEAPONS[id] && me.bought[k] && !me.bought[k].used ? me.bought[k].paid : 0, n = NADES[id] ? nadeCount(me, id) : 0, full = NADES[id] && me.nades.length >= NADE_LIMIT; return `<div data-id="${id}" class="it${own || n ? ' own' : ''}${!own && (p > me.money + old || full) ? ' poor' : ''}"><div class="n">${ITEM(id).name}${n ? ` ×${n}` : ''}</div>${gunPic(id)}${gunTag(id)}${back ? `<button data-sell="${id}">Sell</button>` : `<div class="p">${own ? 'Owned' : p ? money(p) : 'Free'}</div>`}</div>`; }).join(''));
    setHTML('buyinfo', `${isDM() ? '<b class="cash">Free</b>' : `<b class="cash">${money(me.money)}</b><span class="${left < 6 ? 'late' : ''}">${left} s left</span>`}<div class="d">${buyMsg ? `<b class="err">${buyMsg}</b>` : it ? `<b>${it.name}</b> ${it.about}${rewardLine(it)}` : isDM() ? 'Tap a gun to take it' : 'Tap to buy'}</div>`);
}
$('buy').addEventListener('click', e => { if (!PHONE || !buyOpen) return; const q = a => e.target.closest(a), c = q('[data-cat]'), s = q('[data-sell]'), it = q('.it'); if (c) { lastCat = buyCol = +c.dataset.cat; hover = null; Sound.play('tick'); drawBuy(); } else if (q('[data-shut]')) closeBuy(); else if (s) sellBack(s.dataset.sell); else if (it) { hover = it.dataset.id; if (!NADES[hover] && owned(me, hover)) { drawBuy(); return; } buyMsg = buy(me, hover); buyMsgT = time + 2.5; Sound.play(buyMsg ? 'no' : 'buy'); drawBuy(); } });
function drawBuy() {
    $('buy').classList.toggle('dm', isDM());
    if (PHONE) return drawBuyTouch();
    const left = Math.max(0, Math.ceil(buyTimeLeft())); setHTML('buyhead', isDM() ? `<b>Pick a gun</b><span class="cash">Everything is free</span><span class="r">You keep it until you pick another. <kbd>${keyName('buy')}</kbd> closes.</span>` : `<b>Buy menu</b><span class="cash">${money(me.money)}</span><span class="${left < 6 ? 'late' : ''}">${left} seconds left to buy</span><span class="r">Click to buy, right-click to sell back. <kbd>${keyName('buy')}</kbd> closes.</span>`);
    setHTML('buycols', SHOP.map((c, i) => !colItems(i).length ? '' : `<div class="col${buyCol === i ? ' sel' : ''}"><h3><kbd>${i + 1}</kbd>${c.title}</h3>${colItems(i).map((id, j) => {
        const own = owned(me, id), back = canRefund(me, id), p = priceOf(me, id), k = refundKey(id), old = WEAPONS[id] && me.bought[k] && !me.bought[k].used ? me.bought[k].paid : 0, n = NADES[id] ? nadeCount(me, id) : 0, full = NADES[id] && me.nades.length >= NADE_LIMIT;
        return `<div data-id="${id}" class="it${hover === id ? ' hov' : ''}${own || n ? ' own' : ''}${!own && (p > me.money + old || full) ? ' poor' : ''}"><div class="n">${buyCol === i ? `<kbd>${j + 1}</kbd>` : ''}${ITEM(id).name}${n ? ` ×${n}` : ''}</div>${gunPic(id)}${gunTag(id)}<div class="p">${own ? (back ? 'Sell back' : 'Owned') : p ? money(p) : 'Free'}</div></div>`;
    }).join('')}</div>`).join(''));
    const it = hover && ITEM(hover), W = hover && WEAPONS[hover];
    setHTML('buyinfo', `<div class="d">${buyMsg ? `<b class="err">${buyMsg}</b>` : it ? `<b>${it.name}${skinWord(hover)}</b>${it.about}${W && W.scope ? ' Right-click zooms, right-click again zooms closer.' : ''}${rewardLine(it)}` : isDM() ? 'Click a gun to take it, or press a column number and then a gun number.' : `Grenades: ${me.nades.length} of ${NADE_LIMIT}. Point at something to see what it does, or press a column number and then an item number.`}</div>` + (W && !W.zap ? statBars(W) : ''));
}

// "+$600, MP9 kill": what a kill just paid you
const killWord = wid => ({ he: 'Grenade', molotov: 'Fire', incend: 'Fire', knife: 'Knife', bomb: 'Bomb' })[wid] || (ITEM(wid) || {}).name || '';
function killPay(wid, I, foe, head) {
    if (!foe || !I) return; const n = isDM() ? dmCoins(I) + (head ? 2 : 0) : I.reward || 0; if (!n) return; const el = document.createElement('div'); el.innerHTML = `<b>+${isDM() ? '<i class="coin"></i>' + n : money(n)}</b> ${killWord(wid)} kill`; const box = $('pay'); box.prepend(el); while (box.children.length > 3) box.lastChild.remove(); setTimeout(() => el.classList.add('go'), 2000); setTimeout(() => el.remove(), 2500); Sound.play('cash');
}
function assistPay(t) { const el = document.createElement('div'); el.innerHTML = `<b>+<i class="coin"></i>${PAY.assist}</b> Assist on ${t.name}`; const box = $('pay'); box.prepend(el); while (box.children.length > 3) box.lastChild.remove(); setTimeout(() => el.classList.add('go'), 2000); setTimeout(() => el.remove(), 2500); }
const rewardLine = W => !W || !W.reward ? '' : isDM() ? ` <u>${dmCoins(W)} coins per kill</u>` : ` <u>${money(W.reward)} per kill</u>`;

// ================================================================ refreshed every frame
function pips(q) { return ents.filter(e => e.squad === q).map(e => `<i${e.dead ? ' class="x"' : ''}></i>`).join(''); }
function hint() {
    if (me.dead || me.work || buyOpen || !cfg.tips) return ''; if (isDM()) return !PHONE && freeGuns() && G.dm.time - G.t < 25 ? `<kbd>${keyName('buy')}</kbd> any gun, for free` : ''; if (PHONE) return canDefuse(me) && !me.kit ? 'Takes 10 seconds without a kit' : me.slot === 'nade' && G.phase === 'live' ? 'Hold fire, aim, let go to throw' : me.slot === 'bomb' && !siteAt(me) ? 'You can only plant on site A or B' : stick.m >= 1 && !runLock && !tipsSeen.lock && G.phase === 'live' ? 'Slide up to the lock to keep running' : ''; const d = gunNear(me), s = siteAt(me), U_ = `<kbd>${keyName('use')}</kbd>`;
    if (canDefuse(me)) return `Hold ${U_} to defuse${me.kit ? '' : ' (10 seconds without a kit)'}`; if (canPlant(me)) return `Hold ${U_} to plant the bomb`;
    if (me.bomb && G.phase === 'live' && (act.use || (me.slot === 'bomb' && act.fire))) return s ? '' : 'You can only plant on site A or B'; if (d) return `${U_} pick up ${WEAPONS[d.gun.id].name}`;
    if (me.slot === 'nade' && G.phase === 'live') return `<kbd>${keyName('fire')}</kbd> far <kbd>${keyName('alt')}</kbd> short, let go to throw`; if (canBuy(me) && G.phase === 'freeze') return `Press <kbd>${keyName('buy')}</kbd> to buy weapons and grenades`; return '';
}
let foeAt = 0, foeWas = false; function aimedFoe() { if (time - foeAt < .06 && time >= foeAt) return foeWas; foeAt = time; const B = basis(me.yaw + me.punchY, me.pitch + me.punchP), O = [me.x, me.y + eyeOf(me), me.z], wall = rayWorld(...O, ...B.f, 60, null); foeWas = ents.some(t => t !== me && !t.dead && t.squad !== me.squad && rayBox(...O, ...B.f, { x0: t.x - RAD, x1: t.x + RAD, z0: t.z - RAD, z1: t.z + RAD, y0: t.y, y1: t.y + 1.82 - .48 * t.cr }) < wall) && !smokes.length; return foeWas; }
function drawHud() {
    const mm = v => { v = Math.max(0, Math.ceil(v)); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); }, planted = G.bomb && G.phase === 'live', eye = me.dead ? spec : me;
    // like CS, the clock hides the exact time once the bomb is down
    setHTML('clock', G.phase === 'over' ? 'End' : planted ? 'BOMB ' + G.bomb.site : mm(G.t)); $('clock').className = planted ? 'bomb' : G.phase === 'freeze' ? 'buy' : '';
    ['L', 'R'].forEach((k, q) => { setHTML('sc' + k, String(G.score[q])); $('sc' + k).className = 'sc ' + css(G.sides[q]); setHTML('pips' + k, pips(q)); $('pips' + k).className = 'pips ' + css(G.sides[q]); $('pips' + k).style.display = isDM() ? 'none' : ''; });
    setHTML('modeline', modeLine());
    while (feed.length && time - feed[0].t > 6) feed.shift(); setHTML('feed', feed.map(f => `<div${f.mine ? ' class="mine"' : ''}>${f.html}</div>`).join(''));
    if (annT && time > annT) { $('announce').style.opacity = 0; annT = 0; }
    setHTML('money', (isDM() ? '' : money(me.money)) + `<small>${eye ? placeAt(eye) : ''}${canBuy(me) && !isDM() ? ', buy zone' : ''}</small>`); setHTML('hint', hint());
    $('hp').style.display = $('ammo').style.display = $('guns').style.display = eye ? '' : 'none';
    if (eye) {
        const g = held(eye), W = heldW(eye), hp = Math.ceil(eye.hp);
        setHTML('hp', `<span class="${hp <= 25 ? 'low' : ''}"><small>Health</small>${hp}</span><span><small>Armor${eye.helmet && eye.armor > 0 ? ' + helmet' : ''}</small>${Math.ceil(eye.armor)}</span>${eye.kit ? '<span><small>Defuse kit</small></span>' : ''}`);
        setHTML('ammo', !g ? `<small>${eye.slot === 'bomb' ? 'Bomb' : eye.nade ? NADES[eye.nade].name : ''}</small>` : !W.mag ? `<small>${W.name}</small>` : eye.reload > 0 && !W.shell ? '<small>Reloading</small>' : `<span class="${g.ammo <= W.mag * .2 ? 'low' : ''}">${g.ammo}</span> <small>/ ${g.reserve}</small>`);
        const line = (k, n) => eye.guns[k] ? `<div data-s="${k}" class="${k}${eye.slot === k ? ' on' : ''}" style="--glow:${glowOf(eye.guns[k])}">${k === 'knife' ? knifeWord(eye.guns[k]) : WEAPONS[eye.guns[k].id].name} ${pic(k === 'knife' ? knifeId(eye) : eye.guns[k].id)} <u>${n}</u></div>` : '';
        setHTML('guns', line('primary', keyName('slot1')) + line('pistol', keyName('slot2')) + line('knife', keyName('slot3')) + line('zeus', keyName('slot3')) + (eye.nades.length ? `<div class="nades${eye.slot === 'nade' ? ' on' : ''}">${[...new Set(eye.nades)].map(n => `<span data-n="${n}" class="${eye.slot === 'nade' && eye.nade === n ? 'sel' : ''}">${pic(n)}${nadeCount(eye, n) > 1 ? '×2' : ''}</span>`).join('')} <u>${keyName('slot4')}</u></div>` : '') + (eye.bomb ? `<div data-s="bomb" class="c4${eye.slot === 'bomb' ? ' on' : ''}">Bomb ${pic('bomb')} <u>${keyName('slot5')}</u></div>` : ''));
    }
    const w = eye && eye.work; $('work').style.display = w ? 'block' : 'none'; if (w) { const t = w.kind === 'plant' ? 'Planting the bomb' : eye.kit ? 'Defusing with kit' : 'Defusing'; if ($('work').firstElementChild.textContent !== t) $('work').firstElementChild.textContent = t; $('work').querySelector('i').style.width = clamp(w.t / w.need, 0, 1) * 100 + '%'; }
    const sc = scoped(), HW = heldW(me) || {}; $('scope').style.display = sc ? 'block' : 'none'; $('scope').className = HW.kind === 'rifle' ? 'light' : ''; $('cross').style.display = (me.dead ? !!spec : !sc && HW.kind !== 'sniper') ? '' : 'none'; if (cfg.chDyn && !me.dead && held(me)) drawCrosshair($('cross'), 1, Math.round(Math.min(40, mySpread(HW) * 420)), cfg.chFoe && aimedFoe()); else drawCrosshair($('cross'), 1, cfg.chFoe && !me.dead && aimedFoe() ? 'foe' : 0);
    if (hurtFrom && !me.dead) { $('from').style.display = 'block'; $('from').style.opacity = Math.min(1, hurtFrom.t * 1.5); $('from').style.transform = `rotate(${angDiff(Math.atan2(hurtFrom.x - me.x, -(hurtFrom.z - me.z)), me.yaw)}rad)`; } else $('from').style.display = 'none';
    $('spec').style.display = me.dead && G.phase !== 'over' ? 'block' : 'none'; if (me.dead) setHTML('spec', (spec ? `Watching ${tag(spec)}` : 'You died') + `<small>${isDM() ? 'Back in a moment' : NET.on ? (spec ? (PHONE ? 'Tap' : 'Click') + ' for the next teammate' : 'You are back next round') : PHONE ? (spec ? 'Tap for the next teammate. ' : '') + 'Hold to speed up the round.' : `${spec ? 'Click for the next teammate. ' : ''}Hold <kbd>${keyName('jump')}</kbd> to speed up the round.`}</small>`);
    $('tab').style.display = act.score ? 'block' : 'none'; if (act.score) setHTML('tab', `<div class="boards">${boardHTML()}</div>${NET.on ? `<p class="ping">${(NET.client ? [[NET.pal, NET.link.ping]] : NET.links.map(L => [L.pal, L.ping])).map(([n, p]) => `Ping to ${n}: ${p} ms`).join(', ')}</p>` : ''}`);
    if (buyOpen) { if (!canBuy(me)) closeBuy(); else { if (buyMsg && time > buyMsgT) buyMsg = ''; drawBuy(); } }
    if (NET.on) { const q = quietOnes(); setHTML('net', q ? `Waiting for ${q}` : ''); } else setHTML('net', ''); drawRadar(); chatTick();
}
