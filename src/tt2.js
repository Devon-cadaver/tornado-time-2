// Tornado Time 2: the start screen. Tornado Time's radar menu (PLAY in the middle of the scope, the towns round it, round
// choices under it) in this town's look (tt2radar.js), over the town, which is already built behind it. The towns are the
// levels, in the order of the road (places.js PATH), six to a page, each opening when the one before it is wrecked.
import { PLACES, PATH, placeKey, travel } from './places.js';
import { openStation } from './radiobox.js';
import { SKINS, skinKey, setSkin } from './tt2skins.js';
import { radar, blip, rb, row, shield, howTo, pick } from './tt2radar.js';
import { LOOKS, lookKey, setLook, lookOf, swatch, HORDES, hordeKey, setHorde, hordeOf, shipKey, setShip } from './tt2looks.js';
export const STICK = { on: false, x: 0, y: 0, m: 0, moved: 0 }; // the joystick: pushed which way on the screen (x right, y down) and how far (0 to 1)
const CSS = `
#tt2{z-index:60}
#zd-globe,#zd-pause,#zd-compass,body:not(.tt2Play) #zd-minimap{display:none!important}
#sRadar{--S:min(92vw,350px,calc(100vh - 352px))}
#tt2 .gtabs{display:flex;gap:6px;flex:none}#tt2 .gtabs button{margin:0;padding:6px 11px 5px;border-radius:18px;border:2px solid #6b4a22;background:#1a120cf2;color:#d9c29a;font:900 11.5px/1 system-ui,sans-serif;letter-spacing:.04em;white-space:nowrap}
#tt2 .gtabs button b{font-size:15px;font-weight:400;margin-right:4px;vertical-align:-1px}#tt2 .gtabs button.on{border-color:#7dff3a;color:#13200a;background:#7dff3a;box-shadow:0 0 12px #7dff3a88}
#tt2 .ropts.four{gap:2px}#tt2 .ropts.four .oblip{width:80px}#tt2 .ropts.four .oblip .oi{width:56px;height:56px;font-size:26px}#tt2 .ropts.five{gap:0}#tt2 .ropts.five .oblip{width:68px}#tt2 .ropts.five .oblip .oi{width:50px;height:50px;font-size:23px}#tt2 .ropts.five .oblip b{font-size:10px}#tt2 .ropts.five .oblip small{font-size:8.5px}
#sRadar .pg{position:absolute;top:50%;width:13%;height:13%;margin:0;padding:0;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #e8a33a;background:#1a120cf2;color:#ffd24a;font:900 calc(var(--S)*.05)/1 system-ui,sans-serif;display:grid;place-content:center}
#sRadar .pg.l{left:22%}#sRadar .pg.r{left:78%}#sRadar .pg:disabled{opacity:.25}
@media (orientation:landscape) and (max-height:520px){#tt2{display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto auto;column-gap:22px;align-content:center;justify-content:center;align-items:center}#tt2[hidden]{display:none}#tt2>h1,#tt2>.sub,#tt2>.gtabs{grid-column:2}#sRadar{--S:calc(100vh - 28px);grid-column:1;grid-row:1 / 5}#tt2>.ropts,#tt2>.rrow{grid-column:2}}`;
// SOUND and MUSIC, on or off with one tap each, as on Tornado Time's start and pause screens (game.audio is read when asked:
// it does not exist yet when the menus are built)
export const soundOn = (game) => { const A = game.audio; return !!(A && A.level > 0); };
export const musicOn = (game) => { const A = game.audio; return !!(A && A.music && A.music.level > 0); };
export function toggleSound(game) { const A = game.audio; if (!A) return; const lv = A.level > 0 ? 0 : 2; A.level = lv; A.muted = lv === 0; try { localStorage.setItem('zday_sound2', String(lv)); } catch (er) { /* no storage */ }
  if (A.ctx) { A.master.gain.setTargetAtTime([0, 0.2, 0.38, 0.6][lv], A.ctx.currentTime, 0.05); if (lv) A.ctx.resume(); } else A.unlock(); }
export function toggleMusic(game) { const A = game.audio; if (!A || !A.music) return; A.music.setLevel(A.music.level > 0 ? 0 : 2); }
// the two as small round buttons; .redraw() shows how they stand now
export function soundBtns(game) {
  const bs = rb('', 'SOUND', '#ffb347', () => { toggleSound(game); draw(); }), bm = rb('', 'MUSIC', '#ff8a5a', () => { toggleMusic(game); draw(); });
  const draw = () => { const s = soundOn(game), m = musicOn(game); bs.set(s ? '🔊' : '🔇', s); bm.set('🎵', m); };
  draw(); return { bs, bm, redraw: draw };
}
// the three games, each with its own road of towns in the profile (be.js BE: arcade)
export const GAMES = {
  tornado: { road: 'be', icon: '\u{1F32A}\u{FE0F}', tab: 'TORNADO', h1: 'TORNADO <i>TIME 2</i>', sub: 'You are the storm. Wreck the town!' },
  beam: { road: 'bu', icon: '\u{1F6F8}', tab: 'BEAM UP', h1: "BEAM <i>'EM UP!</i>", sub: 'You are the saucer. Take them all!' },
  airraid: { road: 'ar', icon: '\u{1F681}', tab: 'AIR RAID', h1: 'ZOMBIE <i>AIR RAID</i>', sub: 'You are the gunship. Cut down the horde!' },
};
export const gameKey = () => { let k = 'tornado'; try { k = localStorage.getItem('tt2_game') || k; } catch (e) { /* no storage */ } return GAMES[k] ? k : 'tornado'; };
let el = null;
let page = -1;
export function showStart(game) {
  if (!el) {
    stickPicture();
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = shield(document.createElement('div')); el.id = 'tt2'; el.className = 't2m'; document.body.appendChild(el);
  }
  const kind = gameKey(), G = GAMES[kind], here = placeKey(), at = Math.max(0, PATH.indexOf(here)), reach = game.profile.reach(G.road), pages = Math.ceil(PATH.length / 6);
  game.profile.mode = G.road; if (page < 0) page = Math.floor(Math.min(at, reach) / 6);
  // PLAY: this town, or (when this game's road has not come this far yet) the furthest town it has opened
  const play = () => { if (at > reach) { travel(PATH[reach], 'be', { kind }); return; } el.hidden = true; game.controls.enabled = true; document.body.classList.add('tt2Play'); game.startMode('be', kind); };
  el.innerHTML = '<div class="gtabs">' + Object.keys(GAMES).map((k) => '<button type="button" data-k="' + k + '"' + (k === kind ? ' class="on"' : '') + '><b>' + GAMES[k].icon + '</b>' + GAMES[k].tab + '</button>').join('') + '</div><h1>' + G.h1 + '</h1><div class="sub">' + G.sub + '</div>';
  for (const b of el.querySelectorAll('.gtabs button')) b.onclick = () => { try { localStorage.setItem('tt2_game', b.dataset.k); } catch (e) { /* no storage */ } page = -1; showStart(game); };
  const r = radar('sRadar'); el.appendChild(r);
  // the towns on the scope: this page's six (the town you are in is gold; a wrecked one has its star; the ones ahead are locked)
  const draw = () => {
    for (const o of r.querySelectorAll('.rblip,.pg')) o.remove();
    const ks = PATH.slice(page * 6, page * 6 + 6);
    ks.forEach((k, j) => { const i = page * 6 + j, lock = i > reach, b = blip('<b>' + (lock ? '🔒' : i + 1) + '</b><span>' + PLACES[k].name + '</span>' + ((kind === 'tornado' ? game.profile.beaten(k) : i < reach) ? '<em>★</em>' : ''), j / 6, lock ? null : '#e8a33a');
      if (k === here) b.classList.add('on'); b.disabled = lock; b.onclick = () => { if (k === here) play(); else travel(k, 'be', { kind }); }; r.appendChild(b); });
    if (pages > 1) { const L = document.createElement('button'), R = document.createElement('button'); L.type = R.type = 'button'; L.className = 'pg l'; R.className = 'pg r'; L.textContent = '◀'; R.textContent = '▶'; L.disabled = page === 0; R.disabled = page === pages - 1;
      L.onclick = () => { page--; draw(); }; R.onclick = () => { page++; draw(); }; r.append(L, R); }
  };
  const go = document.createElement('button'); go.type = 'button'; go.className = 'rgo play'; go.textContent = 'PLAY'; go.onclick = play; r.appendChild(go); draw();
  // the round choices under it: your storm (a tap takes the next one), the radio station
  const opts = document.createElement('div'); opts.className = 'ropts';
  const mk = (k, title) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'oblip'; b.innerHTML = '<span class="oi"></span><b>' + title + '</b><small></small>'; b.style.setProperty('--k', k); opts.appendChild(b); return b; };
  const bCr = kind === 'airraid' ? mk('#5ad6ff', 'AIRCRAFT') : null; // Zombie Air Raid: the gunship or the napalm bomber (a tap takes the other)
  const bSk = mk('#ffd24a', kind === 'tornado' ? 'STORM' : kind === 'beam' ? 'SAUCER' : 'PAINT'), bHo = kind === 'airraid' ? mk('#b8ff2a', 'HORDE') : null, bRa = mk('#ff8a5a', 'RADIO'), bHow = mk('#9ad65a', 'HOW TO');
  if (bHo) opts.classList.add('four', 'five');
  if (kind === 'tornado') { // your storm: a tap takes the next one
    const skin = () => { const S = SKINS[skinKey()]; bSk.firstChild.textContent = S.icon; bSk.lastChild.textContent = S.name.toUpperCase(); };
    bSk.onclick = () => { const ks = Object.keys(SKINS); setSkin(ks[(ks.indexOf(skinKey()) + 1) % ks.length]); skin(); }; skin();
  } else { // your craft's paint, and the horde's look: a card to choose from (tt2looks.js)
    const kindOf = () => (kind === 'beam' ? 'ufo' : shipKey()), skin = () => { const c = kindOf(), L = lookOf(c); bSk.firstChild.textContent = L.icon; bSk.firstChild.style.background = swatch(L); bSk.lastChild.textContent = L[c].toUpperCase(); };
    bSk.onclick = () => { const c = kindOf(); pick(c === 'ufo' ? 'YOUR SAUCER' : c === 'bomber' ? 'YOUR BOMBER' : 'YOUR GUNSHIP', LOOKS.map((L) => ({ key: L.key, icon: L.icon, name: L[c], sw: swatch(L) })), lookKey(c), (k) => { setLook(c, k); skin(); }); }; skin();
    if (bCr) { const sub = el.querySelector('.sub'), cr = () => { const b = shipKey() === 'bomber'; bCr.firstChild.textContent = b ? '✈️' : '🚁'; bCr.lastChild.textContent = b ? 'BOMBER' : 'GUNSHIP'; if (sub) sub.textContent = b ? 'You are the bomber. Burn the horde out!' : GAMES.airraid.sub; skin(); }; bCr.onclick = () => { setShip(shipKey() === 'bomber' ? 'heli' : 'bomber'); cr(); }; cr(); }
    if (bHo) { const h = () => { const H = hordeOf(); bHo.firstChild.textContent = H.icon; bHo.lastChild.textContent = H.name.toUpperCase(); }; bHo.onclick = () => pick('THE HORDE', HORDES.map((H) => ({ key: H.key, icon: H.icon, name: H.name })), hordeKey(), (k) => { setHorde(k); h(); }); h(); }
  }
  bRa.firstChild.textContent = '📻'; bRa.lastChild.textContent = 'STATION'; bRa.onclick = () => { if (game.audio) openStation(game.audio.music); };
  bHow.firstChild.textContent = '❓'; bHow.lastChild.textContent = 'PLAY'; bHow.onclick = () => howTo(kind);
  el.appendChild(opts);
  const S = soundBtns(game); el.appendChild(row(S.bs, S.bm));
  el.hidden = false; game.controls.enabled = false;
}
// the joystick's picture: a ring where the finger lands and a knob that follows it (the steering itself is in be.js TornadoCtl)
export function stickPicture() {
  const st = document.createElement('style'); st.textContent = '#zd-globe{display:none!important}#tt2Stick{position:fixed;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:#ffffff1a;border:2px solid #ffffff55;pointer-events:none;z-index:6;display:none}#tt2Stick i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#c9a6ffcc}';
  document.head.appendChild(st);
  const s = document.createElement('div'); s.id = 'tt2Stick'; s.innerHTML = '<i></i>'; document.body.appendChild(s); const k = s.firstChild;
  let id = null, x0 = 0, y0 = 0;
  // as Tornado Time's: nothing shows for the first 10 px (that is a tap); then the ring sits where the finger landed and the knob goes up to 55 px out
  addEventListener('pointerdown', (e) => { if (id !== null || e.target.tagName !== 'CANVAS' || !document.body.classList.contains('tt2Play')) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; s.style.left = x0 + 'px'; s.style.top = y0 + 'px'; k.style.transform = ''; STICK.on = true; STICK.m = 0; STICK.moved = 0; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy) || 1, m = Math.min(d, 55); STICK.moved = Math.max(STICK.moved, d); if (STICK.moved < 10) return; s.style.display = 'block'; k.style.transform = 'translate(' + (dx / d * m * 36 / 55) + 'px,' + (dy / d * m * 36 / 55) + 'px)'; STICK.x = dx / d; STICK.y = dy / d; STICK.m = m / 55; });
  const up = (e) => { if (e.pointerId !== id) return; id = null; s.style.display = 'none'; STICK.on = false; STICK.m = 0; };
  STICK.cancel = () => { id = null; s.style.display = 'none'; STICK.on = false; STICK.m = 0; STICK.moved = 99; }; // a second finger: a pinch, not a push
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
