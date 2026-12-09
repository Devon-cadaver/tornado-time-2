// Tornado Time 2: the skins of the saucer and the gunship, and of the horde. Tornado Time's sets (its craftSkinData.js: one
// per storm skin, with these names), here as paint for this town's models (tt2units.js makeSaucer and makeGunship take the
// colours): hull, its darker panels, the stripe, the glass and the lamps, which also colour the beam, the ray and the tracers.
// All of them are open; the one chosen for each craft is kept on the phone. Looks only: nothing here changes play.
const ROWS = [ // key, icon, the saucer's name, the gunship's name, hull, panels, stripe, glass, lamps
  ['classic', '\u{1F6F8}', 'Classic Saucer', 'Olive Gunship', null],
  ['poo', '\u{1F4A9}', 'Sewer Saucer', 'Flushcopter', 0x4a4530, 0x2f2c1e, 0xd9c84a, 0x8fd65a, 0x9aff3a],
  ['halloween', '\u{1F383}', 'Hallowsaucer', "Jack-o'-Copter", 0x2e1e28, 0x1c1219, 0xff7a1a, 0xffa53a, 0xff8a1a],
  ['christmas', '\u{1F384}', 'Snow Globe', 'Flurrycopter', 0xe9eef2, 0xb9c8d4, 0xd92a2a, 0x9fd6ff, 0x6ae0ff],
  ['fire', '\u{1F525}', 'Ember Saucer', 'Scorcher', 0x40302a, 0x281c18, 0xff5a1a, 0xffb347, 0xff4a1a],
  ['shark', '\u{1F988}', 'Fishbowl', 'Chompcopter', 0x6a8a9a, 0x4a6878, 0xf2f2f2, 0x5ac8e8, 0x3ad0ff],
  ['easter', '\u{1F430}', 'Eggship', 'Hopcopter', 0xf5c6dc, 0xbfe6d0, 0xffe27a, 0xc9a6ff, 0xff9ad6],
  ['acid', '\u{1F9EA}', 'Acid Saucer', 'Toxicopter', 0x2e4020, 0x1c2a14, 0xb8ff2a, 0xd0ff5a, 0xb8ff2a],
  ['july4', '\u{1F386}', 'Liberty Saucer', 'Firecracker', 0xf2f2f2, 0x2a4a9a, 0xd92a2a, 0x5a8aff, 0xffffff],
  ['clown', '\u{1F921}', 'Big Top', 'Honkcopter', 0xf2e8d0, 0xd92a3a, 0x2a6ad9, 0xffd24a, 0xff5ad0],
  ['zombie', '\u{1F9DF}', 'Grave Saucer', 'Gravecopter', 0x5a6a4a, 0x3a4632, 0x8a1a1a, 0x9aba6a, 0x8aff5a],
  ['ghost', '\u{1F47B}', 'Spook Saucer', 'Spookcopter', 0xd6e6e0, 0x9ab8b0, 0x6ad6c0, 0xb0ffe6, 0x8affd6],
  ['mallow', '\u{1F361}', "S'more Saucer", 'Mallowcopter', 0xf2e6d6, 0xb07a4a, 0x5a3a22, 0xffe6c0, 0xffb86a],
  ['planet', '\u{1FA90}', 'Little Planet', 'Orbitcopter', 0x3a5aa0, 0x2a3f78, 0xe8c27a, 0x8ab0ff, 0xffd28a],
  ['wormhole', '\u{1F300}', 'Warp Ring', 'Vortex Copter', 0x1e2e70, 0x141e4c, 0xff8a2a, 0x5a7aff, 0x5ab0ff],
  ['grid', '\u{1F4DF}', 'Wireframe', 'Gridcopter', 0x101820, 0x080c10, 0x2ae6ff, 0x1a6a7a, 0x2ae6ff],
  ['void', '\u{1F311}', 'Eclipse', 'Blackout Copter', 0x16161c, 0x0a0a0d, 0x3a2a5a, 0x2a2a3a, 0xb05aff],
  ['glitch', '\u{1F47E}', 'Saucer Not Found', 'Glitchcopter', 0x1e1e28, 0xff2a6a, 0x2affd0, 0x2a6aff, 0xff2ad0],
  ['toon', '\u{1F4A5}', 'Toon Saucer', 'Tooncopter', 0xffd92a, 0xd92a2a, 0x2a5ad9, 0xffffff, 0xffe22a],
  ['noir', '\u{1F3A9}', 'Noir Saucer', 'Gumshoe Copter', 0x9a9a9a, 0x3a3a3a, 0xf2f2f2, 0xc8c8c8, 0xffffff],
  ['slasher', '\u{1F52A}', 'Slasher Saucer', 'Chop Chopper', 0x1e1214, 0x0e090a, 0xb01218, 0x5a1a1e, 0xff2a2a],
  ['disco', '\u{1FAA9}', 'Disco Saucer', 'Discopter', 0xd0d6e0, 0xff3aa0, 0xffd24a, 0x3ab0ff, 0xff5ae0],
  ['bit', '\u{1F579}\u{FE0F}', 'Bit Saucer', 'Bitcopter', 0x2a4ad9, 0x1a2f9a, 0xffd22a, 0x8ab0ff, 0xffe25a],
  ['cat', '\u{1F431}', 'Cat Saucer', 'Purrcopter', 0xe8943a, 0xf2e2c0, 0xff8ab0, 0x7a5a3a, 0xffb0c8],
  ['cash', '\u{1F4B0}', 'Gold Saucer', 'Cashcopter', 0x3a8a4a, 0x2a6a38, 0xffd24a, 0xc8f0b0, 0xffe25a],
  ['duck', '\u{1F986}', 'Bath Saucer', 'Quackcopter', 0xffd92a, 0xffb01a, 0xff7a1a, 0xa0e0ff, 0xffffff],
  ['cow', '\u{1F42E}', 'Moo Saucer', 'Moocopter', 0xf2f2f2, 0x1e1e1e, 0xffa0b8, 0xc8e0f0, 0xffc8d8],
  ['doodle', '✏\u{FE0F}', 'Doodle Saucer', 'Doodlecopter', 0xf5f2e6, 0xc8d6f0, 0x2a4ad9, 0xe0e8ff, 0x2a6aff],
];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
// kind: 'ufo' (the saucer) or 'heli' (the gunship)
export const LOOKS = ROWS.map((r) => ({ key: r[0], icon: r[1], ufo: r[2], heli: r[3], pal: r[4] == null ? null : { hull: r[4], hull2: r[5], trim: r[6], dome: r[7], glass: r[7], glow: r[8] } }));
const DEF = { ufo: { glow: 0x7dff3a }, heli: { glow: 0xff5a3a, ray: 0xffd24a }, bomber: { glow: 0xff7a2a, ray: 0xffd24a } };
// the bomber's names (Tornado Time's), in the rows' order
const BOMBERS = ['Olive Bomber', 'Stink Bomber', 'Hallowbomber', 'Frostbomber', 'Blaze Bomber', 'Chomp Bomber', 'Bunny Bomber', 'Acid Bomber', 'Liberty Bomber', 'Pie Bomber', 'Grave Bomber', 'Spook Bomber', "S'more Bomber", 'Comet Bomber', 'Warp Bomber', 'Grid Bomber', 'Void Bomber', 'Bug Bomber', 'Toon Bomber', 'Noir Bomber', 'Slasher Bomber', 'Disco Bomber', 'Bit Bomber', 'Cat Bomber', 'Cash Bomber', 'Quack Bomber', 'Moo Bomber', 'Doodle Bomber'];
LOOKS.forEach((l, i) => { l.bomber = BOMBERS[i] || 'Bomber'; });
const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* no storage */ } };
export const lookKey = (kind) => { const k = get('tt2_look_' + kind, 'classic'); return LOOKS.some((l) => l.key === k) ? k : 'classic'; };
export const setLook = (kind, key) => put('tt2_look_' + kind, key);
export const lookOf = (kind) => LOOKS.find((l) => l.key === lookKey(kind));
// the colours the model takes (the classic one: the model's own, with the lamps it has always had)
export function craftLook(kind) { const l = lookOf(kind); return l.pal ? { ...l.pal, ray: kind === 'ufo' ? l.pal.glow : 0xffd24a } : { ...DEF[kind] }; }
// Zombie Air Raid's two aircraft: 'heli' (the gunship) or 'bomber'
export const shipKey = () => (get('tt2_ship', 'heli') === 'bomber' ? 'bomber' : 'heli');
export const setShip = (k) => put('tt2_ship', k);
export const swatch = (l) => (l.pal ? 'linear-gradient(135deg,' + hex(l.pal.hull) + ' 0 45%,' + hex(l.pal.trim) + ' 45% 60%,' + hex(l.pal.glow) + ' 60%)' : 'linear-gradient(135deg,#b9c0c4 0 45%,#d94f2a 45% 60%,#7dff3a 60%)');

// the horde's looks (Tornado Time's hordeSkinData.js: twelve of them). The town's zombies repainted as they turn (tt2air.js):
// skin, shirt and trousers, each [r, g, b] 0 to 1; mix: how far toward them (the rest stays the person they were)
export const HORDES = [
  { key: 'bones', icon: '\u{1F9DF}', name: 'Rotters', pal: null },
  { key: 'vamp', icon: '\u{1F9DB}', name: 'Vampires', pal: { skin: [0.86, 0.84, 0.9], shirt: [0.08, 0.06, 0.1], pants: [0.35, 0.02, 0.05], mix: 0.9 } },
  { key: 'orc', icon: '\u{1F479}', name: 'Orcs', pal: { skin: [0.32, 0.52, 0.2], shirt: [0.36, 0.24, 0.14], pants: [0.2, 0.16, 0.12], mix: 0.9 } },
  { key: 'mummy', icon: '\u{1F9FB}', name: 'Mummies', pal: { skin: [0.88, 0.82, 0.66], shirt: [0.9, 0.85, 0.7], pants: [0.82, 0.76, 0.6], mix: 0.95 } },
  { key: 'gourd', icon: '\u{1F383}', name: 'Gourd Heads', pal: { skin: [1, 0.5, 0.08], shirt: [0.16, 0.34, 0.12], pants: [0.2, 0.14, 0.08], mix: 0.9 } },
  { key: 'wolf', icon: '\u{1F43A}', name: 'Werewolves', pal: { skin: [0.4, 0.33, 0.27], shirt: [0.36, 0.3, 0.25], pants: [0.2, 0.22, 0.34], mix: 0.85 } },
  { key: 'frost', icon: '\u{1F9CA}', name: 'Frostbitten', pal: { skin: [0.62, 0.86, 1], shirt: [0.78, 0.92, 1], pants: [0.42, 0.62, 0.86], mix: 0.85 } },
  { key: 'clown', icon: '\u{1F921}', name: 'Clowns', pal: { skin: [1, 1, 1], shirt: [1, 0.2, 0.5], pants: [0.2, 0.5, 1], mix: 0.9 } },
  { key: 'gummy', icon: '\u{1F36C}', name: 'Gummies', pal: { skin: [1, 0.3, 0.45], shirt: [1, 0.3, 0.45], pants: [1, 0.3, 0.45], mix: 1, hue: true } },
  { key: 'bot', icon: '\u{1F916}', name: 'Rust Bots', pal: { skin: [0.62, 0.66, 0.7], shirt: [0.42, 0.46, 0.5], pants: [0.16, 0.7, 0.8], mix: 0.95 } },
  { key: 'sea', icon: '\u{1F419}', name: 'Drowned', pal: { skin: [0.2, 0.6, 0.56], shirt: [0.1, 0.2, 0.36], pants: [0.08, 0.14, 0.24], mix: 0.9 } },
  { key: 'haunt', icon: '\u{1F47B}', name: 'Haunts', pal: { skin: [0.75, 1, 0.9], shirt: [0.7, 1, 0.88], pants: [0.6, 0.92, 0.8], mix: 0.95 } },
];
export const hordeKey = () => { const k = get('tt2_horde', 'bones'); return HORDES.some((l) => l.key === k) ? k : 'bones'; };
export const setHorde = (key) => put('tt2_horde', key);
export const hordeOf = () => HORDES.find((l) => l.key === hordeKey());
