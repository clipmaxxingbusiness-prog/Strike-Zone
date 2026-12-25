# Strike Zone

A first-person shooter in the style of Counter-Strike that runs in the browser. One HTML file, no downloads, no installs. A personal, non-commercial project.

**Play:** https://clipmaxxingbusiness-prog.github.io/Strike-Zone/

Works in Chrome on a computer (mouse and keyboard) and on phones (touch controls).

## What's in it

- **Casual:** bomb defusal with rounds, money and a buy menu, on the map you pick
- **Competitive:** the same rules against hard bots on a random map
- **Deathmatch** with every gun for free
- **Five maps:** Sahil (desert town), Serpent (jungle temple), Frostport (snowy harbor), Vigna (Italian hill town) and Depot (small freight yard for 1v1)
- **Bots** in three difficulties that see, hear and warn each other
- **Play with a friend:** 1v1, with bots on both teams, or together against bots
- All the guns and grenades, 200 skins and five cases, paid with play money only

## Controls (computer)

| Key | Does |
| --- | --- |
| W A S D | move |
| Mouse | look, left click to shoot, right click for the scope |
| Space | jump |
| Ctrl or C | crouch |
| R | reload |
| E | plant, defuse, pick up |
| F | look at your weapon |
| B | buy menu |
| Tab | scores |
| Esc | pause |

You can change all of these in Settings.

## Playing with a friend

You both open the link. One of you picks **Play with a friend**, then **Create a match**, and sends the 5-letter code to the other. The two devices then talk to each other directly. The free public [PeerJS](https://peerjs.com) server only introduces them. If it won't connect, try another Wi-Fi or a phone hotspot.

Skins and coins are saved in your browser, so they don't move between devices.

## Changing the game

The code is in `src/`: plain JavaScript and WebGL2, no libraries. Open `src/index.html` to try a change, then put everything into one file again:

```
cd src
python3 build.py ../index.html
```

Most numbers (damage, prices, money per kill, round times, difficulty) are in `src/data.js`. The sounds are made in `src/synth.js`.
