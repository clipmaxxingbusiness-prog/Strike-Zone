// STRIKE ZONE — the list of skins, and your coins, cases and inventory.
'use strict';
const SKIN_LIST = `
ak47|Dust Road|0|S|spray|#b59a6b,#8d7549,#d0bb8e|0|.7
ak47|Backwoods|0|J|spray|#4c5a34,#2f3a22,#6b6a45|0|.7
ak47|Carbon Run|1|F|carbon|#16181c,#3b4048,#5fb4e8|.4|.35
ak47|Night Shift|1|N|tone|#2a2d3a,#15161d,#8a5cf6|.2|.4
ak47|Hornet|2|S|tape|#24262b,#f2b91d,#e4572e|.1|.4
ak47|Tidal|2|F|seig|#123a5e,#e9f3f7,#3f8fc0|.1|.4
ak47|Old Oak|3|M|wood|#4a2a14,#8c5a2c,#e0b968|0|.35|#2a1a10
ak47|Sunset Drive|4|N|synth|#1a0b3a,#5a189a,#ff4d8d,#2ff3e0|.2|.3|#160a2a
ak47|Koi Garden|4|M|koi|#0f3d4c,#2b7487,#e8482c,#f0a429|.15|.3
ak47|Magma Core|5|M|lava|#1a1312,#38241d,#c4360c,#ffb02e|.2|.5
ak47|Jade Emperor|5|J|drag|#0d2a20,#1f5a3f,#2fae72,#ffe14d,#e8b53a,#f0e6b0|.5|.25|#c79a34
m4a4|Sandbar|0|S|solid|#a38e68|0|.7
m4a4|Undergrowth|0|J|digi|#2f3a22,#4c5a34,#6d7347,#8d8a5c|0|.7
m4a4|Cold Front|1|F|brush|#6f8fa6,#dfeaf1,#1f3b52|.6|.35
m4a4|Reed Tiger|2|J|tiger|#b8a04c,#2a2818,#8c8338|0|.5
m4a4|Hexlight|2|N|hex|#14141c,#34384a,#4a4f68,#2ff3e0|.3|.35
m4a4|Paint Fight|3|S|splat|#f0ece2,#e4572e,#2f7de1,#ffd23f,#26282e|0|.4
m4a4|Mainframe|4|N|circuit|#0c1118,#1e4a4f,#2ff3b0,#1a2330|.3|.3
m4a4|Tail Gunner|4|S|shark|#6d7b6a,#d8d6c8,#e4a11b|.2|.45
m4a4|Winter Howl|5|F|wolf|#0c1a3a,#27508a,#a8d0ea,#0d1a2c|.25|.3|#dfeaf5
m4a4|Sun Idol|5|J|glyph|#6b4a10,#c9962c,#fff0b0,#ffe14d|.9|.25|#2b6a4a
m4a1s|Graphite|0|N|solid|#4b4e54|.2|.55
m4a1s|Peppermint|1|F|tone|#bfe3d8,#5aa695,#ffffff|0|.4
m4a1s|Blue Lagoon|1|N|fade|#1c6fb0,#28b8c8|.4|.35
m4a1s|River Snake|2|J|snake|#3c4a22,#6f8036,#1c2412,#c9b45a|.1|.4
m4a1s|Contour|2|M|topo|#26282c,#d6a44a,#f0cf8c|.2|.45
m4a1s|Glacier|3|F|ice|#8fcbe6,#d8f1fb,#ffffff,#3f8fc0|.3|.15
m4a1s|Rooftops|3|N|city|#120b2e,#4a1f6e,#d1497a,#ffd86b,#5ce1e6|.1|.35
m4a1s|Cathedral|4|S|glass|#15151a,#c43c3c,#e0a13c,#2f7de1,#3aa66a,#8a4bd0|.2|.12
m4a1s|First Blossom|4|M|sakura|#f5dfe0,#c7dbe8,#4a2c24,#f58fb0,#ffffff|0|.35
m4a1s|Ember Wing|5|M|wing|#1c0c10,#4a1016,#c4300f,#ff7a1a,#ffc935|.35|.3|#1a0c0e
awp|Limestone|0|S|solid|#b3ab98|0|.7
awp|Canopy|0|J|spray|#3f5230,#26331d,#71804a|0|.7
awp|Ice Road|1|F|tone|#d9e6ee,#7ea6bf,#1f3b52|0|.45
awp|Pit Lane|2|S|check|#e9e6dd,#1a1b1f,#d8352b|0|.4
awp|Static|2|N|zebra|#101018,#7a2ff7|.2|.35
awp|Storm Front|3|F|bolt|#0d1526,#2b4a78,#8fd8ff|.3|.35
awp|Green Mamba|4|J|scales|#14301c,#3fae5a,#1c5a30|.45|.3
awp|Page One|4|S|half|#ffd23f,#ffb01f,#e4572e,#2f7de1|0|.4
awp|Deep Current|4|F|jelly|#04182e,#0b4a6e,#5ce1e6,#ff8fd0,#b48cff|.25|.2
awp|Event Horizon|5|N|galaxy|#05040f,#2a1260,#a02fd0,#ff8a4c|.4|.2
awp|Great Tide|5|M|wave|#f0dcb4,#e8b98a,#143a66,#2b6a9e,#d8352b|.1|.35
awp|Black Dragon|5|M|drag|#1a0a0c,#3c1014,#b3202a,#ffe14d,#e8a33a,#f3dba0|.5|.22|#c79a34
glock|Putty|0|S|solid|#a89a86|0|.65
glock|Moss Bank|0|J|digi|#39442a,#5a6a3a,#7d8450|0|.7
glock|Soda|1|N|fade|#ff6fa8,#ffb35c|.2|.35
glock|Frostbite|1|F|brush|#9cc4dc,#ffffff|.6|.3
glock|Peppermint Twist|3|S|candy|#f7f2ea,#d8352b,#f7f2ea,#3aa66a|0|.25
glock|Beekeeper|2|J|honey|#8c5410,#f0a81c,#ffc84a|.1|.3
glock|High Score|3|N|inv|#0b0b16,#2ff3e0,#ff4d8d,#ffe14d,#7dff6a|.1|.35
glock|Hot Rod Club|3|S|flame|#15151a,#d8352b,#ff8a1f,#ffe14d|.35|.2
glock|Cat Cafe|4|S|cats|#ffd9c9,#f6f1e8,#4a4650,#f0a14c,#b9b3c6|0|.4
glock|Nebula|4|N|galaxy|#0a0820,#3a1f8a,#2f7de1,#ff6fd0|.35|.25
glock|Volcano Day|5|M|lava|#20110e,#4a1c12,#ff4a0c,#ffd24a|.2|.45
usp|Charcoal|0|N|solid|#3a3c42|.1|.6
usp|Pine Needle|0|F|spray|#38524a,#22332f,#5a7a6c|0|.65
usp|Blue Steel|1|F|brush|#34567c,#9fc4e8|.75|.28
usp|Copper Line|1|M|tone|#3a2a22,#a8623a,#f0b88a|.5|.35
usp|Tailor|2|S|hound|#ece6d8,#26282e|0|.55
usp|Paper Cranes|2|M|crane|#1c2f4a,#2f4a6e,#f6f1e8,#e4572e,#ffd23f|0|.45
usp|Widow|3|N|web|#17161f,#c9c6d8,#ff2f5f|.2|.35
usp|Leaf Cutter|3|J|leaf|#10261a,#1f5a34,#3a8a48,#7ab84e|.05|.4
usp|Kraken|4|F|krak|#041a26,#0e4a5a,#c4483c,#f08a6a|.2|.3
usp|Oni Mask|5|M|oni|#120709,#d8262c,#ffe14d|.25|.3|#0f0a0b
usp|Temple Glow|5|J|glyph|#16241c,#24382c,#4dffb0,#4dffb0|.3|.35|#14201a
deagle|Brass Knuckle|0|S|solid|#a88a4a|.7|.4
deagle|Swamp|0|J|spray|#4a5236,#2c3322,#7a7a4e|0|.65
deagle|Scrapyard|1|S|rust|#6a7078,#6e3a1c,#b8622c,#8a9098|.4|.7
deagle|Cobalt|1|N|brush|#1f3fa8,#8fb0ff|.8|.22
deagle|Rattler|2|J|snake|#a8854a,#d8bc7c,#4a2f1a,#e8d8a8|.1|.4
deagle|Lap Record|3|S|stripe|#c4262c,#f4f1ea,#1a1b1f|.3|.2
deagle|Ice Pick|3|F|ice|#4f9fce,#c4ecfb,#ffffff,#1f5f94|.4|.12
deagle|Thunderhead|3|N|bolt|#170b2e,#4a2078,#ffe14d|.35|.3
deagle|Gilded Vine|4|M|engr|#1c1d22,#e0b04a|.8|.25|#e0b04a
deagle|Drift King|4|S|graff|#26222e,#ff4d8d,#ffd23f,#2ff3e0|.1|.35
deagle|Emerald Idol|5|J|glyph|#0f5a3a,#1f8a58,#ffe9a0,#ffe14d|.7|.2|#d8a93a
deagle|Phantom Tide|5|F|krak|#0a0f2a,#1f2f6e,#5f8fff,#b8d8ff|.45|.2|#c4d8f4
p250|Clay|0|M|solid|#9a6a4e|0|.65
p250|Bamboo|1|J|tiger|#c9c07a,#5a6a30|0|.5
p250|Confetti|2|N|polka|#26222e,#ff4d8d,#2ff3e0,#ffe14d|0|.4
p250|Boneyard|3|M|bones|#1a1a1f,#e8dcc0,#ff4a2a|.1|.45
p250|Northern Lights|4|F|aurora|#050f24,#0c2a44,#4dffb0,#5ce1e6,#b48cff|.2|.25
tec9|Mud|0|J|spray|#6a5638,#42351f,#8c7850|0|.7
tec9|Taxi|1|S|check|#f2b91d,#1a1b1f,#1a1b1f|0|.4
tec9|Shockwave|2|N|zebra|#10121c,#2ff3e0|.2|.35
tec9|Rib Cage|3|M|bones|#5a1218,#f0e2c8|.1|.45
tec9|Spore|4|J|mush|#10201c,#1f3f38,#e4572e,#4dffd0,#b48cff|.1|.35
fiveseven|Fog|0|F|solid|#9aa6ae|0|.6
fiveseven|Desert Tile|1|M|plaid|#c9b08a,#8c5a3a,#f0e2c8|0|.55
fiveseven|Toucan|2|J|poly|#0f5a3a,#3aa66a,#ffd23f,#ff8a1f|.1|.35
fiveseven|Arcade Token|3|N|inv|#241040,#ffd23f,#ff4d8d,#5ce1e6|.1|.35
fiveseven|Origami King|4|M|crane|#7a1a20,#a02a30,#ffe9a0,#ffffff,#f0a429|.1|.4|#e0b04a
famas|Barley|0|S|spray|#b8a878,#8c7c50,#d8cca4|0|.7
famas|Deep Fern|1|J|leaf|#24381f,#3a5a30,#5a7a42|0|.6
famas|Polar Digit|2|F|digi|#e8eff4,#b4c8d6,#7e9cb0,#4a6478|0|.5
famas|Shatterglass|3|N|glass|#101018,#7a2ff7,#2ff3e0,#ff4d8d,#2f7de1|.3|.12
famas|Whale Song|4|F|wave|#d8ecf4,#9cc8dc,#0f4a6e,#2f8ab0,#f7d08a|.1|.35
famas|Titan Frame|5|S|mecha|#d8d8d4,#a8acb0,#d8352b,#5ce1e6|.4|.35
galil|Clay Pit|0|S|spray|#a07850,#74532f,#c8a47c|0|.7
galil|Olive Drab|0|J|solid|#5a6038|0|.65
galil|Orange Peel|1|S|tone|#e07a1f,#2a2b30|0|.4
galil|Snow Leopard|2|F|polka|#e4e8ea,#5a6068,#8c949c|0|.5
galil|Lizard King|4|J|scales|#5a4a14,#d8b83a,#8c7a1c|.4|.3
galil|Fever Dream|4|N|eyes|#14101e,#f4eef8,#ff4d8d,#2ff3e0,#ffe14d|.1|.35
galil|Forge Giant|5|M|mecha|#4a2a1c,#7a4a2c,#e0a13c,#ff7a1a|.6|.35
ssg08|Dry Grass|0|J|digi|#8c8450,#6a6638,#b0a878,#4a4a2c|0|.7
ssg08|Chalk|0|F|solid|#d4d8da|0|.6
ssg08|Sea Mist|1|F|fade|#9cc8c4,#e8f0e4|.1|.4
ssg08|Honeycomb|2|J|hex|#3a2408,#c47a14,#f0a81c,#ffd24a|.1|.35
ssg08|Ghost Forest|3|F|wolf|#1a2430,#4a6478,#c4d4dc,#141e28|.1|.4
ssg08|Marionette|4|S|skulls|#1a1a20,#f0e2c8,#ff4d8d,#5ce1e6|.1|.4
ssg08|Lotus Hour|5|M|mandala|#1c0f2e,#e0b04a,#d1497a,#5c3a9e,#f0e2c8|.35|.3
mp9|Sandpaper|0|S|spray|#c4b48c,#a0906a|0|.7
mp9|Slipstream|1|F|stripe|#dce6ec,#2f7de1,#1f3b52|.1|.35
mp9|Bubblegum|2|N|candy|#ff8fc0,#ffffff,#8fd8ff|0|.25
mp9|Poison Frog|3|J|splat|#0f3f8a,#0b0b0e,#2f8aff,#ffe14d|.1|.25
mp9|Orbit|4|N|galaxy|#04101e,#0f4a6e,#2ff3b0,#ffe14d|.35|.25
mac10|Primer|0|N|solid|#7a7c80|0|.7
mac10|Rust Bucket|1|S|rust|#4a5a5a,#5a2c14,#a8552a,#6a7a7a|.35|.75
mac10|Lime Zest|2|J|fruit|#e8f0c0,#e4572e,#8cc83c|0|.4
mac10|Laser Tag|3|N|hex|#0c0a16,#2a1f4a,#3a2a66,#ff2f92|.3|.3
mac10|Street Tax|4|S|graff|#1c2630,#7dff6a,#2ff3e0,#ff8a1f|.1|.35
mac10|Devil Dog|5|M|oni|#0a0a12,#5a2fd0,#7dff6a|.25|.3|#0c0a12
aug|Lichen|0|J|spray|#6a7450,#4a5438,#8c9470|0|.7
aug|Midnight Blue|1|F|solid|#1f3454|.3|.4
aug|Marble Hall|2|M|marble|#26282c,#8a8c92,#f0eee8|.1|.15
aug|Radio Tower|3|N|bolt|#04141e,#0f4a5a,#7dff6a|.25|.35
aug|Winter Palace|4|F|engr|#e8eef4,#4f8fc4|.35|.25|#4f8fc4
sg553|Quarry|0|S|digi|#8c8a84,#6a6864,#a8a69e,#4a4a48|0|.7
sg553|Tangerine|1|N|fade|#ff8a1f,#ffd23f|.1|.4
sg553|Cherry Bomb|2|S|fruit|#f7ece0,#c4202c,#f0a429|0|.4
sg553|River Tiger|3|J|tiger|#e07a1f,#17120e,#f0b45a|.1|.4
sg553|Ash Phoenix|4|M|wing|#16181c,#34383f,#6a7078,#b4bac2,#ff7a1a|.3|.35
p90|Ocean Floor|0|F|spray|#3a5a6a,#24404e,#5a7a88|0|.65
p90|Highland|1|M|plaid|#2f5a3f,#1c2f4a,#d8352b|0|.55
p90|Gummy|2|N|marble|#ff4d8d,#ffd23f,#2ff3e0|.05|.2
p90|Shoal|3|F|koi|#0a4a6a,#1f7a9a,#ffb35c,#ffe14d|.1|.3
p90|Sugar Skulls|4|S|skulls|#2a1040,#f7f2ea,#ff8a1f,#2ff3e0,#ff4d8d|.05|.35
p90|Jungle Spirit|5|J|mush|#06161a,#0f3a34,#7dff6a,#4dffd0,#ffe14d|.15|.3
ump45|Canvas|0|S|solid|#8c8264|0|.7
ump45|Kelp|1|F|topo|#1c3f44,#5a9a94,#8cc8bc|.1|.45
ump45|Work Zone|2|S|tape|#e07a1f,#f7f2ea|0|.45
ump45|Wildflower|3|J|sakura|#dce8c0,#9cc48c,#3a4a24,#ffd23f,#fff0a0|0|.4
ump45|Cold Fusion|4|N|circuit|#0a0a1c,#2a2a6a,#8f6fff,#141430|.3|.3
p2000|Pebble|0|F|solid|#7e868c|0|.6
p2000|Violet Haze|1|N|fade|#5a3ac4,#c44fd0|.3|.35
p2000|Ivory Trade Wind|3|M|seig|#f0e6cc,#a8343a,#e0b04a|0|.35
dualies|Twin Olive|0|J|solid|#5f6a3c|.1|.6
dualies|Checkmate|2|S|check|#f0ece2,#1a1b1f,#8a8c92|0|.35
dualies|Silver Serpents|3|J|snake|#5a6268,#aab4bc,#1f5a3a,#dfe6ea|.75|.2
dualies|Heart of Gold|4|M|engr|#7a1a24,#f0c36a|.7|.22|#f0c36a
cz75|Sediment|1|M|damas|#8c5a3a,#e0c49a|.1|.5
cz75|Pixel Rain|2|N|digi|#0c0f1c,#1f2f5a,#2f7de1,#5ce1e6|.15|.4
cz75|Black Ice|3|F|ice|#0f1a24,#24404e,#8fd8ff,#e8f8ff|.4|.12
r8|Saddle|1|S|wood|#5a2f1a,#8c5230,#e0b98a|0|.4
r8|Desert Flower|2|M|mandala|#e8d4ac,#c4483c,#2f7a8a,#e0a13c|.05|.4
r8|Highwayman|4|S|engr|#2a2c32,#c9d0d8|.9|.2|#c9d0d8
mp7|Taupe|0|M|solid|#7a6e60|0|.65
mp7|Coral Reef|2|F|poly|#0f4a6e,#2f8ab0,#ff8f7a,#ffd8b0|.05|.35
mp7|Overclock|3|N|mecha|#1a1c26,#2e3242,#7a2ff7,#2ff3e0|.35|.3
mp5|Pistachio|0|F|solid|#a4b48c|0|.6
mp5|Lab Rat|2|N|polka|#e8ecf0,#2ff3b0,#7a2ff7|0|.35
mp5|Monsoon|3|J|bolt|#0f1f1c,#2a4f44,#c4ffd8|.2|.35
bizon|Gravel|0|N|digi|#7a7a74,#5a5a56,#9a9a92|0|.7
bizon|Big Cat|2|J|tiger|#d89a4a,#3a2414,#f0c484|0|.45
bizon|Water Lantern|3|M|crane|#0f2440,#1f3f66,#ffb35c,#ffe9a0|.05|.4
nova|Brown Paper|0|M|solid|#94744e|0|.7
nova|Mint Condition|1|F|tone|#7ac4a8,#f0f6f0,#2a5a4a|0|.4
nova|Swamp Thing|3|J|eyes|#16241a,#d8e8a0,#7dff6a,#ffd23f|.05|.4
xm1014|Asphalt|0|N|solid|#44464a|0|.65
xm1014|Blood Orange|2|N|fade|#c4202c,#ff8a1f,#ffd23f|.2|.35
xm1014|Old Gods|3|M|glyph|#4a3a2c,#6e5a42,#e8d8b0|.05|.55
mag7|Sea Foam|1|F|solid|#6fb8a8|.1|.45
mag7|Caution|2|S|tape|#d8352b,#f7f2ea|0|.4
mag7|Heatwave|3|N|zebra|#ff4d1f,#ffd23f|.1|.35
sawedoff|Barn Door|0|M|wood|#6a3a24,#94583a,#d8b088|0|.55
sawedoff|Night Bloom|3|J|sakura|#0f1c1a,#1f3f38,#6a4a34,#b48cff,#5ce1e6|.05|.35
g3sg1|Tundra|0|F|spray|#c4d0d4,#94a8b0,#e4ecee|0|.65
g3sg1|Temple Wall|3|J|glyph|#5a6048,#7a8262,#e0dcc0|.05|.55
scar20|Dune Tan|0|M|digi|#b49a6e,#94794e,#d0bc94|0|.7
scar20|Ocean Current|3|F|damas|#0f3a5a,#5ce1e6|.4|.3
negev|Barrel Roll|1|S|candy|#5a6048,#e8e4d4|0|.5
negev|Dragonfly|3|M|poly|#1c0f2e,#5a2fd0,#2ff3e0,#7dff6a|.35|.2
m249|Convoy|0|J|spray|#6a6a4a,#4a4a32|0|.7
m249|Power Plant|2|N|hex|#1a1c12,#3a4020,#5a6428,#c4ff3a|.1|.4
zeus|Fuse Box|2|N|tape|#2ff3e0,#15151a|0|.4
zeus|Tesla|4|F|bolt|#0a1428,#1f4a8a,#8fd8ff|.3|.25
knife|Claw, Molten|6|M|lava|#1a0f0c,#3a1c14,#ff5a0c,#ffe14d|.3|.35|#16100e|claw
knife|Claw, Sunburst|6|S|fade|#ff3f8a,#ff8a1f,#ffe14d|.95|.12|#17181c|claw
knife|Claw, Viper|6|J|scales|#0f3a1f,#4fd07a,#1f6a3a|.8|.18|#1a2418|claw
knife|Dagger, Damascus|6|M|damas|#3a3c42,#e8ecf0|.95|.18|#4a2a1a|dagger
knife|Dagger, Violet Ink|6|N|marble|#1a0a3a,#7a2ff7,#ff4dd8|.95|.12|#120c1e|dagger
knife|Dagger, Frozen Lake|6|F|ice|#3f8fc0,#c4ecfb,#ffffff,#1f5f94|.8|.08|#12202c|dagger
knife|Kukri, Golden Hour|6|J|engr|#8c6414,#ffe08a|.95|.15|#2f5a3a|kukri
knife|Kukri, Night Drive|6|N|synth|#1a0b3a,#5a189a,#ff4d8d,#2ff3e0|.6|.18|#160a2a|kukri
knife|Kukri, Tiger Steel|6|S|tiger|#d8dade,#2a2b30,#aab0b8|.95|.2|#c4262c|kukri
knife|Bayonet, Aurora|6|F|aurora|#0a1a3a,#1f4a6e,#4dffb0,#5ce1e6,#ff8fd0|.85|.15|#0c1420
knife|Bayonet, Crimson Silk|6|M|marble|#3a060c,#c4202c,#ff8a7a|.95|.13|#e0b04a
knife|Bayonet, Starfield|6|N|galaxy|#05040f,#2a1260,#2f7de1,#ff8fd0|.8|.15|#0c0a18
knife|Bayonet, Old Iron|6|S|rust|#9a9ea4,#6e3a1c,#c4682c,#c4c8cc|.7|.45|#2a2b30
`;
// gloves are not a weapon, but they live in the same bag
const GLOVE_W = { id: 'glove', name: 'Gloves', slot: 'glove', glove: true }, wepOf = w => w === 'glove' ? GLOVE_W : WEAPONS[w];
// knives that changed shape or name. The id still comes from the old name, so nobody loses a knife: old word -> [new word, new shape]
const RENAMED = { Sickle: ['Gut Hook', 'gut'], Hatchet: ['Survival', 'survival'], Cutlass: ['Stiletto', 'stiletto'], Machete: ['Bowie', 'bowie'], Cleaver: ['Skeleton', 'skeleton'], Ranger: ['Hunter'], Drifter: ['Nomad'], Flutter: ['Butterfly'], Claw: ['Karambit'], Slide: ['Switchblade'], Trench: ['Knuckle'] };
const SKINS = {}; (SKIN_LIST.trim() + '\n' + SKIN_LIST2.trim() + '\n' + SKIN_LIST3.trim() + '\n' + SKIN_LIST4.trim()).split('\n').forEach((l, i) => { let [w, name, rar, box, art, cols, metal, rough, acc, model] = l.split('|'); const id = w + ':' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), rn = w === 'knife' && RENAMED[name.split(',')[0]]; if (rn) { name = rn[0] + name.slice(name.indexOf(',')); model = rn[1] || model; } SKINS[id] = { id, w, name, r: +rar, box, art, c: cols.split(','), metal: +metal || 0, rough: +rough || .5, acc: acc || '#1c1d21', model: model ? (w === 'glove' ? 'glove_' : 'knife_') + model : null, n: i, flip: ['half', 'graff', 'stripe', 'mecha', 'decal'].includes(art), pearl: ['galaxy', 'fade', 'scales', 'marble', 'chrome', 'holo'].includes(art) ? .35 : 0 }; });
const skinTitle = k => `${wepOf(SKINS[k].w).name} | ${SKINS[k].name}`, inCase = (b, r) => Object.values(SKINS).filter(s => s.box === b && (r === undefined || s.r === r));
const CASEINFO = CASES;

// ================================================================ painted textures are made when first needed and forgotten when there are too many
const PAINTED = new Map();
// the part of the gun the artwork is stretched over: the body, not the magazine or the scope (those get the pattern mirrored on)
function artBox(s) { const b = MODEL[s.model || s.w].box, W = WEAPONS[s.w]; if (s.w === 'knife' || s.w === 'glove') return b; if (W.slot !== 'primary') return { ...b, y0: Math.max(b.y0, b.y1 - .115) }; const y1 = s.w === 'p90' ? .08 : Math.min(b.y1, s.w === 'famas' ? .14 : .10); return { ...b, y1, y0: Math.max(b.y0, y1 - (b.z1 - b.z0 < .6 ? .15 : .19)) }; }
function paintSkin(s, box, wear) { const a = (box.y1 - box.y0) / (box.z1 - box.z0), W = PHONE ? 640 : 1024, H = Math.round(clamp(W * a, W * .2, W * .88)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); fillAll(x, W, H, '#222'); x.save(); P_[s.art](x, W, H, s.c, seeded(s.n * 977 + 13), Math.sqrt(W * H) / 560, undefined, wear); x.restore(); return c; }
function skinTexture(k, s, box, wear) {
    const id = s.art === 'rust' ? k + WEARS.findIndex(q => wear <= q[0]) : k; let t = PAINTED.get(id); if (t) { t.used = time; return t; } if (PAINTED.size > (PHONE ? 26 : 44)) { let old = null; for (const [k, v] of PAINTED) if (!old || v.used < PAINTED.get(old).used) old = k; gl.deleteTexture(PAINTED.get(old).tex); PAINTED.delete(old); }
    const c = paintSkin(s, box, wear), tex = gl.createTexture(); bindTex(14, gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); if (ANISO) gl.texParameterf(gl.TEXTURE_2D, ANISO.TEXTURE_MAX_ANISOTROPY_EXT, 8); t = { tex, used: time }; PAINTED.set(id, t); return t;
}
// what the renderer needs to draw item {k: skin id, w: wear}
function lookOf(k, wear = .02) { const s = SKINS[k]; if (!s) return null; const box = artBox(s), t = skinTexture(k, s, box, wear); return { tex: t.tex, box, metal: s.metal, rough: s.rough, acc: lin(rgbOf(s.acc).map(v => v / 255)), pearl: s.pearl, wear, flip: s.flip, model: s.model, coat: s.w === 'knife' ? 1 : 0, map: s.w === 'glove' ? 2 : 0 }; }
// a painted pair on somebody's hands: which kind, and the piece of the picture for every bone of a hand
const GBOX = { z0: -.085, z1: .050, y0: -.105, y1: .040 }, GLOOK = new Map();
function gloveLook(q) { if (!q || !SKINS[q.k] || SKINS[q.k].w !== 'glove') return null; const id = q.k + '|' + q.w, l = lookOf(q.k, q.w); let G = GLOOK.get(id); if (G) { G.palm.tex = G.whole.tex = l.tex; for (const b of [...G.bones, ...G.bonesL]) b.tex = l.tex; return G; } const sz = GBOX.z1 - GBOX.z0, sy = GBOX.y1 - GBOX.y0, palm = { ...l, box: GBOX, map: 2 }, bones = []; for (let i = 0; i < 5; i++) { const B = i < 4 ? FBASE[i] : TBASE; let d = 0; for (let j = 0; j < 3; j++) { const z = B[2] + d - GBOX.z0, y = B[1] - GBOX.y0; bones.push({ ...l, map: 3, box: { z0: z, z1: z + sz, y0: y, y1: y + sy } }); d += (i < 4 ? PH : TH)[j]; } } G = { kind: SKINS[q.k].model.slice(6), palm, bones, bonesL: bones.map(b => ({ ...b, map: 4 })), whole: palm }; if (GLOOK.size > 40) GLOOK.clear(); GLOOK.set(id, G); return G; }
const gloveOf = e => e.gl ? e.gl : e === me || e.demo ? equipped('glove') && { k: equipped('glove').k, w: equipped('glove').w } : e.wear && e.wear.g ? { k: e.wear.g[0], w: e.wear.g[1] } : null;
const myWear = () => { const g = equipped('glove'); return g ? { ...bag.wear, g: [g.k, g.w] } : bag.wear; };
const skinFor = g => g && g.skin ? lookOf(g.skin.k, g.skin.w) : null;
const SKINPICS = {}; function skinPic(k) { return SKINPICS[k] || (SKINPICS[k] = snapshot(partsOf(SKINS[k].model || SKINS[k].w), 360, 144, MODEL[SKINS[k].model || SKINS[k].w].box, lookOf(k))); }

// ================================================================ your stuff: coins, cases and skins, saved in this browser
const START_COINS = 1000; const bag = store.get('sz-bag', { coins: START_COINS, cases: { S: 1, N: 1 }, items: [], eq: {}, uid: 1, opened: 0 }); bag.items = bag.items.filter(i => SKINS[i.k]); bag.agents = (bag.agents || []).filter(k => AGENT[k]); bag.wear = bag.wear || {};
function buyAgent(id) { if (!AGENT[id] || bag.agents.includes(id) || bag.coins < AGENT_PRICE) return false; bag.coins -= AGENT_PRICE; bag.agents.push(id); bag.wear[AGENT[id].side] = id; saveBag(); return true; }
function wearAgent(side_, id) { if (id && !bag.agents.includes(id)) return; if (id) bag.wear[side_] = id; else delete bag.wear[side_]; saveBag(); }
const saveBag = () => store.set('sz-bag', bag), itemById = i => bag.items.find(q => q.i === i), equipped = w => itemById(bag.eq[w]);
const PAY = { dm: 5, kill: 15, head: 5, assist: 8, round: 25, bomb: 30, match: 100, win: 250 }; let earned = { coins: 0, kills: 0, drops: [] };
const earn = n => { bag.coins += n; earned.coins += n; };
const sellPrice = it => Math.max(3, Math.round(RARITY[SKINS[it.k].r].sell * (1.25 - it.w * .6) * (it.st !== undefined ? 1.8 : 1)));
function rollRarity(q = Math.random() * 100) { for (let r = RARITY.length - 1; r > 0; r--) { if (q < RARITY[r].odds) return r; q -= RARITY[r].odds; } return 0; }
// the rare special ones are knives half of the time and gloves the other half
function rollItem(b) { let r = rollRarity(); while (r < 6 && !inCase(b, r).length) r++; const gl_ = Math.random() < .5, k = pick(r < 6 ? inCase(b, r) : inCase(b, 6).filter(s => (s.w === 'glove') === gl_)).id, q = Math.random(), w = q < .10 ? rnd(0, .07) : q < .35 ? rnd(.07, .15) : q < .78 ? rnd(.15, .38) : q < .90 ? rnd(.38, .45) : rnd(.45, .85), it = { i: 0, k, w: +w.toFixed(4), n: 1 }; if (Math.random() < .1) it.st = 0; return it; }
function openCase(b) { if (!(bag.cases[b] > 0)) return null; bag.cases[b]--; bag.opened++; const it = rollItem(b); it.i = bag.uid++; bag.items.push(it); saveBag(); return it; }
function buyCase(b, n = 1) { if (bag.coins < CASE_PRICE * n) return false; bag.coins -= CASE_PRICE * n; bag.cases[b] = (bag.cases[b] || 0) + n; saveBag(); return true; }
function sellItem(id) { const it = itemById(id); if (!it) return 0; const p = sellPrice(it); bag.items.splice(bag.items.indexOf(it), 1); for (const w in bag.eq) if (bag.eq[w] === id) delete bag.eq[w]; bag.coins += p; saveBag(); return p; }
const spares = () => { const seen = {}, out = []; [...bag.items].sort((a, b) => a.w - b.w).forEach(it => { const eq = bag.eq[SKINS[it.k].w] === it.i; if (eq) { seen[it.k] = 1; return; } if (seen[it.k]) out.push(it); else seen[it.k] = 1; }); return out.filter(it => bag.eq[SKINS[it.k].w] !== it.i); };
function equip(id) { const it = itemById(id); if (!it) return; const w = SKINS[it.k].w; if (bag.eq[w] === id) delete bag.eq[w]; else bag.eq[w] = id; saveBag(); ents.length && me.guns && Object.values(me.guns).forEach(g => { if (g && g.id === w && g.own) g.skin = equipped(w) || null; }); }
// guns you buy wear your skin; bots show off random ones
function dressGun(e, g) { if (!g) return g; if (e.net) { const q = e.eq && e.eq[g.id]; g.skin = q ? { k: q[0], w: q[1] } : null; } else if (e === me) { g.skin = equipped(g.id) || null; g.own = true; } else if (Math.random() < (g.id === 'knife' ? .2 : .55)) { const L = Object.values(SKINS).filter(s => s.w === g.id); if (L.length) { const s = L[Math.floor(Math.random() ** 1.5 * L.length)]; g.skin = { k: s.id, w: rnd(0, .5) }; } } return g; }

// during freeze time, paint the skins that will be in the round, one every few frames, so nothing hitches in a fight
let warmN = 0; function warmSkins() { if (++warmN % 4) return; for (const e of ents) for (const k in e.guns) { const g = e.guns[k]; if (g && g.skin && !PAINTED.has(g.skin.k)) { lookOf(g.skin.k); return; } } }
