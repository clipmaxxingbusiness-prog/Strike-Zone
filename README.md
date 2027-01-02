# Strike Zone

A first-person shooter in the style of Counter-Strike that runs in the browser. One HTML file, no downloads, no installs. A personal, non-commercial project.

**Play:** https://clipmaxxingbusiness-prog.github.io/Strike-Zone/

Works in Chrome on a computer (mouse and keyboard) and on phones (touch controls).

## What's in it

- **Casual:** bomb defusal with rounds, money and a buy menu, on the map you pick
- **Competitive:** the same rules against hard bots on a random map
- **Deathmatch:** no teams, everybody against everybody
- **Gun Ladder** (every kill gives you the next gun), **Hot Zone** (hold the moving ring) and **Moon Shots** (low gravity, sniper rifles)
- **Thirteen maps:** Sahil, Serpent, Frostport, Vigna, Depot, Brugg, Redrock, Lantern, Corvin, Transit, Palmera, Boneyard and Summit. Each has its own special area, such as a cargo ship to board, a hedge maze, a flooded cave or a train that runs right through
- **Bots** in three difficulties that see, hear and warn each other
- **Play with friends:** up to 10 people, bots fill the empty places
- **Agents, 711 skins, twenty cases, 21 kinds of knives and 40 pairs of gloves**, paid with play money only
- **Premier**: map bans, a rating with seven tiers, overtime, and bot lobbies with their own styles, buys and chat. XP and levels in every mode
- **Chat** with your team and your opponents: bots talk back, and your team follows orders and callouts like `rush b`, `3 at a`, `wait`, `help me` or `drop`. Swearing can be switched off in the settings
- **Market** to buy any skin directly, and an inventory in the pause menu to change skins during a match

## Controls (computer)

| Key | Does |
| --- | --- |
| W A S D | move |
| Mouse | look, left click to shoot, right click for the scope or a heavy stab |
| Space | jump |
| Ctrl or C | crouch |
| R | reload |
| E | plant, defuse, pick up |
| F | look at your weapon |
| B | buy menu |
| Tab | scores |
| Esc | pause |

You can change all of these in Settings.

## Playing with friends

Everybody opens the link. One of you picks **Play with friends**, then **Create a match**, and sends the 5-letter code to the others. The devices then talk to each other directly. The free public [PeerJS](https://peerjs.com) server only introduces them. If it won't connect, try another Wi-Fi or a phone hotspot.

## Playing on one network, for example at school

One computer runs a small server, everybody else only needs a browser on the same network. No internet needed.

1. Install [Node.js](https://nodejs.org) on that computer.
2. Put `index.html` (the game), `server/server.js` and `server/start-server.bat` into one folder and open `start-server.bat` (or run `node server.js`).
3. It shows an address like `http://192.168.1.20:8080`. Everybody opens that address in Chrome.

Ask before you do this on a school network. Some networks stop devices from seeing each other, then it cannot work there.

Skins and coins are saved in your browser, so they don't move between devices.

## Changing the game

The code is in `src/`: plain JavaScript and WebGL2, no libraries. Open `src/index.html` to try a change, then put everything into one file again:

```
cd src
python3 build.py ../index.html
```

Most numbers (damage, prices, money per kill, round times, difficulty) are in `src/data.js`. The sounds are made in `src/synth.js`.
