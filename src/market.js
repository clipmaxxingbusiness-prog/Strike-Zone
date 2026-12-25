// STRIKE ZONE — the market, trying out a weapon's moves, and changing skins in the middle of a match.
'use strict';
// ================================================================ the market: every skin there is, for much more than you would get for it
const MWEAR = [.035, .11, .26, .415, .62], mk = { kind: 'all', rar: 'all', q: '', n: 48, sel: null, wear: 0, got: 0 };
const MRAR = [['all', 'Any rarity'], ...RARITY.map((r, i) => [i, r.name]).reverse()];
const askPrice = (k, w) => { const r = SKINS[k].r, f = r > 4 ? 3 : r > 2 ? 2.5 : 2; return Math.max(10, Math.ceil(sellPrice({ k, w }) * f / 5) * 5); };
const marketList = () => { const q = mk.q.toLowerCase().trim().split(/\s+/).filter(Boolean); return Object.values(SKINS).filter(s => KINDS[mk.kind][1](wepOf(s.w)) && (mk.rar === 'all' || s.r === +mk.rar) && q.every(t => `${wepOf(s.w).name} ${s.name} ${CASES[s.box].name}`.toLowerCase().includes(t))).sort((a, b) => b.r - a.r || a.n - b.n); };
function marketTiles() { const L = marketList(), own = new Set(bag.items.map(i => i.k)); return `<div>${L.slice(0, mk.n).map(s => `<button class="tile${mk.sel === s.id ? ' on' : ''}${own.has(s.id) ? ' own' : ''}" data-mk="${s.id}" style="--r:${RARITY[s.r].c}">${skinImg(s.id)}<em>${wepOf(s.w).name}</em>${s.name}<small>${coins(askPrice(s.id, MWEAR[mk.wear]))}</small></button>`).join('') || '<p>Nothing by that name.</p>'}</div>${L.length > mk.n ? `<button class="more" data-a="mkmore">Show more (${L.length - mk.n} left)</button>` : ''}`; }
function marketHTML() {
    const seg = (o, v, d) => `<div class="seg">${o.map(([k, n]) => `<button data-${d}="${k}" class="${String(k) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`; if (mk.sel && !SKINS[mk.sel]) mk.sel = null; if (!mk.sel) { const L = marketList(); mk.sel = L.length ? L[0].id : null; } let info = ''; const s = mk.sel && SKINS[mk.sel];
    if (s) { const p = askPrice(s.id, MWEAR[mk.wear]), have = bag.items.filter(i => i.k === s.id).length, got = itemById(mk.got), new_ = got && got.k === s.id; info = `<aside class="info" style="--r:${rc(s.id)}"><h2>${wepOf(s.w).name}</h2><p><b style="color:${rc(s.id)}">${s.name}</b><br>${RARITY[s.r].name}, ${CASES[s.box].name}</p><div class="seg wears">${MWEAR.map((w, i) => `<button data-mw="${i}" class="${i === mk.wear ? 'on' : ''}" title="${wearName(w)}">${wearName(w).split(/[ -]/).map(q => q[0]).join('')}</button>`).join('')}</div><p class="dim">${wearName(MWEAR[mk.wear])}. You could sell it for ${coins(sellPrice({ k: s.id, w: MWEAR[mk.wear] }))}</p><div class="acts"><button class="go" data-a="mkbuy" ${bag.coins < p ? 'disabled' : ''}>${sure === 'mk' ? 'Really buy for ' : 'Buy for '}${coins(p)}</button>${new_ ? `<button class="${bag.eq[s.w] === got.i ? 'on' : ''}" data-a="equip" data-i="${got.i}">${bag.eq[s.w] === got.i ? 'Equipped' : 'Equip it'}</button>` : ''}<button data-a="demo" data-k="${s.id}" data-w="${MWEAR[mk.wear]}">See the animation</button></div>${bag.coins < p ? `<p class="dim">You need ${coins(p - bag.coins)} more.</p>` : have ? `<p class="dim">You have ${have === 1 ? 'one' : have} of these.</p>` : ''}</aside>`; }
    return `<section class="stuff market"><h2>Market</h2><p>Every skin, knife and pair of gloves, if you can pay for it. Two to three times what you would get for selling one.</p><div class="bar2">${seg(Object.entries(KINDS).map(([k, q]) => [k, q[0]]), mk.kind, 'mkind')}<input id="mkq" type="search" placeholder="Search by name" value="${esc(mk.q)}" autocomplete="off" spellcheck="false" maxlength="30"></div><div class="bar2 rar">${seg(MRAR, mk.rar, 'mrar')}</div><div class="inside" id="mklist">${marketTiles()}</div></section>${info}`;
}
function marketBuy(was) {
    const k = mk.sel, w = MWEAR[mk.wear], p = k && askPrice(k, w); if (!k || bag.coins < p) { Sound.play('no'); return; } if (p >= 300 && was !== 'mk') { sure = 'mk'; return; }
    const lo = mk.wear ? WEARS[mk.wear - 1][0] : 0, hi = Math.min(.9, WEARS[mk.wear][0]), it = { i: bag.uid++, k, w: +rnd(lo + .002, hi - .002).toFixed(4), n: 1 }; bag.coins -= p; bag.items.push(it); mk.got = it.i; stuffSel = it.i; saveBag(); Sound.play(SKINS[k].r > 4 ? 'jackpot' : 'buy');
}
addEventListener('input', e => { if (e.target.id !== 'mkq') return; mk.q = e.target.value; mk.n = 48; $('mklist').innerHTML = marketTiles(); $('mklist').scrollTop = 0; });

// ================================================================ see the animation: the weapon in your hands, on the map behind the menu or right where you stand
let demo = null;
function startDemo(k, w) {
    const s = SKINS[k]; if (!s) return; const glove = s.w === 'glove', kn = equipped('knife'), id = glove ? 'knife' : s.w, W = WEAPONS[id], e = { ...mkEnt('', me.squad, me.look), demo: true, dead: false, wear: bag.wear, slot: W.slot, guns: { primary: null, pistol: null, knife: newGun('knife'), zeus: null }, x: cam.x, y: 0, z: cam.z };
    const g = newGun(id); g.skin = glove ? (kn ? { k: kn.k, w: kn.w } : null) : { k, w }; e.guns[W.slot] = g; if (glove) e.gl = { k, w }; demo = { e, s, w, from: menuKind(), view, wait: 0, n: 0, kind: inspectKind(e) }; nextDemo(); demoBar();
}
function nextDemo() { const d = demo, two = INSPECT[d.kind + '#2']; beginInspect(d.e, two && d.n % 2 ? d.kind + '#2' : d.kind); d.n++; d.wait = 0; if (d.e.vm) d.e.vm.on = time - 9; }
function demoBar() { const d = demo, m = $('menu'), two = !!INSPECT[d.kind + '#2']; m.style.display = 'flex'; m.className = 'demo'; m.innerHTML = `<div class="demobar" style="--r:${RARITY[d.s.r].c}"><div><b>${wepOf(d.s.w).name} | ${d.s.name}</b><span>${two ? `Animation ${(d.n - 1) % 2 + 1} of 2` : 'Press ' + (PHONE ? 'the inspect button' : keyName('inspect')) + ' in a match to do this'}</span></div><button class="go" data-a="demonext">${two ? 'Next animation' : 'Play again'}</button><button data-a="demoend">Back</button></div>`; }
function endDemo() { if (!demo) return; const d = demo; demo = null; Sound.hush(); view = d.view; showMenu(d.from); }
function demoTick(dt) { const d = demo, e = d.e; if (e.vm && !(e.vm.on < time - 5)) e.vm.on = time - 9; if (e.insp > 0) tickInspect(dt, e); else if ((d.wait += dt) > .9) { nextDemo(); demoBar(); } }
// the picture behind it when no match is running
function demoScene(dt) { R.studio = false; R.backdrop = null; demoTick(dt); const o = MAP.menu.at; R.queue.push({ mesh: BULBMESH, M: ID }); drawFlames(); Object.assign(cam, { x: o[0], y: 1.62, z: o[2] + 3.2, yaw: .10 + Math.sin(time * .22) * .05, pitch: -.03 + Math.sin(time * .31) * .015, fov: vfov(cfg.fov) }); demo.e.x = cam.x; demo.e.z = cam.z; drawHands(demo.e); }
addEventListener('keydown', e => { if (demo && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); endDemo(); } }, true);

// ================================================================ your inventory while the match is on hold: one click and it is on your gun
let pKind = 'now';
function pauseStuffHTML() {
    const held_ = new Set(['knife', 'glove', ...Object.values(me.guns || {}).filter(Boolean).map(g => g.id)]), KK = [['now', 'What you carry'], ...Object.entries(KINDS).map(([k, q]) => [k, q[0]])], L = bag.items.filter(i => pKind === 'now' ? held_.has(SKINS[i.k].w) : KINDS[pKind][1](wepOf(SKINS[i.k].w))).sort((a, b) => SKINS[b.k].r - SKINS[a.k].r || SKINS[a.k].n - SKINS[b.k].n || a.w - b.w), sel = itemById(pSel);
    return `<h2>Inventory</h2><p class="dim">Click a skin to put it on, click it again to take it off. You see it on your gun right away.</p><div class="bar2"><div class="seg">${KK.map(([k, n]) => `<button data-pkind="${k}" class="${k === pKind ? 'on' : ''}">${n}</button>`).join('')}</div>${sel ? `<button data-a="demo" data-k="${sel.k}" data-w="${sel.w}">See the animation</button>` : ''}</div><div class="inside pstuff"><div>${L.map(i => { const s = SKINS[i.k]; return `<button class="tile${bag.eq[s.w] === i.i ? ' on' : ''}" data-peq="${i.i}" style="--r:${rc(i.k)}">${skinImg(i.k)}<em>${wepOf(s.w).name}</em>${s.name}<small>${wearName(i.w)}</small>${bag.eq[s.w] === i.i ? '<b class="eq">Equipped</b>' : ''}</button>`; }).join('') || `<p>${bag.items.length ? 'You have no skin for this yet.' : 'Your inventory is empty. Open some cases first.'}</p>`}</div></div>`;
}
let pSel = 0;
function wearNow(id) { pSel = id; equip(id); Sound.play('switch'); if (NET.client && NET.link) NET.link.ev('dress', myEq(), myWear()); if (NET.host) netAll('dressed', ents.indexOf(me), myWear()); }
// pictures of your own skins for the buy menu, painted one per frame
const needPics = new Set(); const gunPic = id => { const it = WEAPONS[id] && equipped(id); if (!it) return pic(id); if (SKINPICS[it.k]) return `<img src="${SKINPICS[it.k]}" alt="" draggable="false" class="own">`; needPics.add(it.k); return pic(id); };
const skinWord = id => { const it = WEAPONS[id] && equipped(id); return it ? ` <span style="color:${RARITY[SKINS[it.k].r].c}">${SKINS[it.k].name}</span>` : ''; };
const gunTag = id => { const it = WEAPONS[id] && equipped(id); return it ? `<i class="sk" style="background:${RARITY[SKINS[it.k].r].c}"></i>` : ''; };
function paintNeeded() { if (!needPics.size) return; const k = needPics.values().next().value; needPics.delete(k); skinPic(k); if (buyOpen) drawBuy(); }
const wantPics = () => { for (const w in bag.eq) { const it = equipped(w); if (it && !SKINPICS[it.k]) needPics.add(it.k); } };
