// STRIKE ZONE — a small console for play money and skins. Opens with the key under Esc, or with five quick clicks on your coins. It never touches the match itself.
'use strict';
const WEARIN = { fn: [0, .069], mw: [.071, .149], ft: [.151, .379], ww: [.381, .449], bs: [.46, .95] }, NICKS = { flutter: 'butterfly', claw: 'karambit', m9: 'bayonet', shadow: 'dagger', navaja: 'pocket', drifter: 'nomad', ranger: 'hunter', slide: 'switchblade', huntsman: 'hunter', trench: 'knuckle', gut: 'gut hook', paracord: 'cord' };
const plainText = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(), tight = s => plainText(s).replace(/ /g, '');
const CHEATS = {
    help: { say: 'all commands', run: () => ['coins 10000   adds coins', 'knives   lists every knife', 'knife   gives a random knife', 'knife butterfly monarch   gives that one', 'gloves   lists every pair', 'glove racer oni   gives that one', 'skin ak47   lists the skins of a gun', 'skin ak47 dust road   gives that one', 'cases 5   five of every case', 'agents   unlocks all agents', 'Add fn, mw, ft, ww or bs for the wear, and st for a kill counter.'] },
    coins: { run: w => { const n = Math.floor(+String(w[0] || 10000).replace(/[,._]/g, '')); if (!(n > 0)) return ['Type a number, like: coins 10000']; bag.coins = Math.min(9999999, bag.coins + n); return [`You have ${bag.coins.toLocaleString('en-US')} coins now`]; } },
    cases: { run: w => { const n = clamp(Math.floor(+w[0] || 5), 1, 100); for (const b in CASES) bag.cases[b] = (bag.cases[b] || 0) + n; return [`${n} of every case added`]; } },
    agents: { run: () => { bag.agents = AGENTS.map(a => a.id); return ['All agents are yours. Pick one in the menu under Agents.']; } },
    knives: { run: () => ofGun('knife').map(s => s.name) },
    gloves: { run: () => ofGun('glove').map(s => s.name) },
    glove: { run: w => giveSkin(ofGun('glove'), w, true) },
    knife: { run: w => giveSkin(ofGun('knife'), w, true) },
    skin: { run: w => { const id = Object.keys(WEAPONS).find(k => w[0] && (tight(k) === tight(w[0]) || tight(WEAPONS[k].name) === tight(w[0]))) || Object.keys(WEAPONS).find(k => w[1] && tight(WEAPONS[k].name) === tight(w[0] + w[1])), two = id && tight(id) !== tight(w[0]) && tight(WEAPONS[id].name) !== tight(w[0]); if (!id || !ofGun(id).length) return ['Name a gun first, like: skin ak47']; const rest = w.slice(two ? 2 : 1); return rest.length ? giveSkin(ofGun(id), rest) : ofGun(id).map(s => `${s.name} (${RARITY[s.r].name})`); } },
};
const ofGun = id => Object.values(SKINS).filter(s => s.w === id).sort((a, b) => a.name < b.name ? -1 : 1);
function giveSkin(L, w, any) {
    const wear = w.find(x => WEARIN[x]), st = w.includes('st'), q = w.filter(x => x !== wear && x !== 'st').map(x => NICKS[x] || x), hit = L.filter(s => q.every(x => tight(s.name).includes(tight(x)))); if (!q.length && !any) return ['Which one?']; if (!hit.length) return ['There is no skin with that name. Check the list first.'];
    const s = pick(hit), [a, b] = WEARIN[wear || 'fn'], it = { i: bag.uid++, k: s.id, w: +rnd(a, b).toFixed(4), n: 1 }; if (st) it.st = 0; bag.items.push(it); if (bag.eq[s.w] !== it.i) equip(it.i); Sound.play(s.r > 5 ? 'jackpot' : 'nice'); return [`${WEAPONS[s.w].name} | ${s.name}, ${wearName(it.w)} ${it.w}. It is equipped.`];
}
const Con = {
    el: null, past: [], at: 0,
    make() { const d = this.el = document.createElement('div'); d.id = 'con'; d.innerHTML = '<div class="out" aria-live="polite"></div><form><input aria-label="Command" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="Type help"><button>Run</button><button type="button" class="x">Close</button></form>'; document.body.append(d); const f = d.querySelector('form'), i = this.in = d.querySelector('input'); f.onsubmit = e => { e.preventDefault(); this.run(i.value); i.value = ''; if (!PHONE) i.focus(); }; d.querySelector('.x').onclick = () => this.show(false);
        for (const n of ['keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'wheel', 'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend']) d.addEventListener(n, e => { e.stopPropagation(); if (n !== 'keydown') return; if (e.code === 'Escape' || e.code === 'Backquote') { e.preventDefault(); this.show(false); } else if (e.code === 'ArrowUp' && this.past.length) { e.preventDefault(); this.at = Math.max(0, this.at - 1); i.value = this.past[this.at]; } }, { passive: n !== 'keydown' }); this.print('Coins and skins only. Type help to see what you can do.'); },
    get open() { return !!this.el && this.el.classList.contains('on'); },
    show(on) { if (!this.el) this.make(); this.el.classList.toggle('on', on); for (const k in act) act[k] = false; for (const k in isDown) isDown[k] = false; if (on) this.in.focus(); else this.in.blur(); },
    print(t, me_) { const p = document.createElement('p'); p.textContent = t; if (me_) p.className = 'me'; const o = this.el.firstElementChild; o.append(p); while (o.children.length > 200) o.firstChild.remove(); o.scrollTop = o.scrollHeight; },
    run(line) { const w = plainText(line.replace(/(\d)[,._](?=\d)/g, '$1')).split(' ').filter(Boolean); if (!w.length) return; this.past.push(line); this.at = this.past.length; this.print('> ' + line, true); const c = CHEATS[w[0]]; if (!c) { this.print('I do not know that one. Type help.'); return; } c.run(w.slice(1)).forEach(t => this.print(t)); saveBag(); if (G.phase === 'menu' && !busy && view !== 'roll' && view !== 'won') showMenu('main'); },
};
addEventListener('keydown', e => { if (e.code !== 'Backquote' || e.repeat || waiting || Con.open || (e.target.matches && e.target.matches('input,textarea')) || Object.values(binds).includes('Backquote')) return; e.preventDefault(); e.stopImmediatePropagation(); Con.show(true); }, true);
let coinTaps = [];
document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.purse')) return; const t = performance.now(); coinTaps = coinTaps.filter(q => t - q < 2500); coinTaps.push(t); if (coinTaps.length >= 5) { coinTaps = []; Con.show(true); } });
