// STRIKE ZONE — a small game server for one network, for example a classroom.
// It needs nothing but Node.js:   node server.js        (or:  node server.js 8080)
// It gives the game to everybody who opens its address, keeps the list of open matches, and passes messages between the players.
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const PORT = +process.argv[2] || 8080, HERE = __dirname, GAME = ['Strike_Zone.html', 'index.html', '../index.html', '../Strike_Zone.html'].map(f => path.join(HERE, f)).find(f => fs.existsSync(f));
if (!GAME) { console.log('Put Strike_Zone.html into the same folder as server.js, then start it again.'); process.exit(1); }
const rooms = new Map();   // code → { host, players: Map(id → socket), name, info }
const page = () => fs.readFileSync(GAME, 'utf8').replace('<head>', '<head><script>window.SZ_LAN=1</script>');
const list = () => [...rooms].map(([code, r]) => ({ code, name: r.name, n: r.info.n, max: r.info.max, map: r.info.map, mode: r.info.mode, live: r.info.live }));
const web = http.createServer((q, a) => {
    const u = q.url.split('?')[0]; if (u === '/rooms') { a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); a.end(JSON.stringify(list())); return; }
    if (u !== '/' && u !== '/index.html') { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); a.end(page());
});
// ---------------------------------------------------------------- WebSocket by hand, so nothing has to be installed
const LIMIT = 256 * 1024;
class Sock {
    constructor(s) { this.s = s; this.buf = Buffer.alloc(0); this.parts = []; this.id = crypto.randomBytes(5).toString('hex'); this.room = null; this.last = Date.now(); this.budget = 0; s.setNoDelay(true); s.on('data', d => { try { this.eat(d); } catch (e) { this.end(); } }); s.on('close', () => this.bye()); s.on('error', () => this.end()); }
    eat(d) {
        this.last = Date.now(); this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d; if (this.buf.length > LIMIT * 2) return this.end();
        for (;;) {
            const b = this.buf; if (b.length < 2) return; const op = b[0] & 15, fin = b[0] & 128, masked = b[1] & 128; let n = b[1] & 127, o = 2; if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); o = 4; } else if (n === 127) { if (b.length < 10) return; n = Number(b.readBigUInt64BE(2)); o = 10; } if (n > LIMIT || !masked) return this.end(); if (b.length < o + 4 + n) return;
            const k = b.subarray(o, o + 4), p = Buffer.from(b.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= k[i & 3]; this.buf = b.subarray(o + 4 + n);
            if (op === 8) return this.end(); if (op === 9) { this.frame(10, p); continue; } if (op === 10) continue; this.parts.push(p); if (!fin) { if (this.parts.reduce((a, q) => a + q.length, 0) > LIMIT) return this.end(); continue; } const t = Buffer.concat(this.parts).toString('utf8'); this.parts = []; let m; try { m = JSON.parse(t); } catch (e) { continue; } if (m && typeof m === 'object') hear(this, m);
        }
    }
    frame(op, p) { if (this.s.destroyed || this.s.writableLength > 2e6) return; const n = p.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : (() => { const q = Buffer.alloc(10); q[0] = 128 | op; q[1] = 127; q.writeBigUInt64BE(BigInt(n), 2); return q; })(); this.s.write(Buffer.concat([h, p])); }
    say(o) { this.frame(1, Buffer.from(JSON.stringify(o))); }
    end() { this.s.destroy(); }
    bye() { all.delete(this); const r = this.room; if (!r) return; this.room = null; if (r.host === this) { rooms.delete(r.code); for (const p of r.players.values()) { p.room = null; p.say({ t: 'no', why: 'The match was closed.' }); } console.log(`- ${r.name} closed match ${r.code}`); } else { r.players.delete(this.id); r.host.say({ t: 'gone', from: this.id }); } }
}
const all = new Set(), text = (s, n) => String(s || '').replace(/[^\p{L}\p{N} _.,-]/gu, '').slice(0, n);
function hear(s, m) {
    const r = s.room;
    if (m.t === 'd' && r) { if (r.host === s) { const p = r.players.get(m.to); if (p) p.say({ t: 'd', d: m.d }); } else r.host.say({ t: 'd', from: s.id, d: m.d }); return; }
    if (m.t === 'host' && !r) { if (rooms.size > 60) return s.say({ t: 'no', why: 'This server is full.' }); let code; do code = Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[crypto.randomInt(31)]).join(''); while (rooms.has(code)); s.room = { code, host: s, players: new Map(), name: text(m.name, 14) || 'Friend', info: { n: 1, max: 10, map: '', mode: '', live: false } }; rooms.set(code, s.room); s.say({ t: 'code', code }); console.log(`+ ${s.room.name} opened match ${code}`); return; }
    if (m.t === 'info' && r && r.host === s) { r.info = { n: Math.min(99, m.n | 0), max: Math.min(99, m.max | 0), map: text(m.map, 20), mode: text(m.mode, 20), live: !!m.live }; return; }
    if (m.t === 'join' && !r) { const q = rooms.get(String(m.code || '').toUpperCase()); if (!q) return s.say({ t: 'no', why: 'No match with that code.' }); s.room = q; q.players.set(s.id, s); s.say({ t: 'joined' }); }
}
web.on('upgrade', (q, s) => { const k = q.headers['sec-websocket-key']; if (q.url !== '/ws' || !k || all.size > 400) { s.destroy(); return; } s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); all.add(new Sock(s)); });
setInterval(() => { for (const s of all) if (Date.now() - s.last > 40000) s.end(); else s.frame(9, Buffer.alloc(0)); }, 12000);
web.on('error', e => { console.log(e.code === 'EADDRINUSE' ? `Port ${PORT} is already used. Try:  node server.js ${PORT + 1}` : e.message); process.exit(1); });
web.listen(PORT, () => { const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address); console.log('\nSTRIKE ZONE server is running. Leave this window open.\n\nOpen one of these in Chrome:\n' + [`http://localhost:${PORT}   (this computer)`, ...ips.map(i => `http://${i}:${PORT}   (everybody on the same network)`)].map(x => '  ' + x).join('\n') + '\n\nWindows may ask about the firewall the first time: allow it for private networks.\n'); });
