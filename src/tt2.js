// Tornado Time 2: the start screen. Tornado Time's look (lime, purple, gold) over the town, which is already built behind it.
// PLAY starts the tornado here; the towns are the levels, in the order of the road (places.js PATH), each opening when the one
// before it is wrecked; the radio station opens over it. Everything else My Little Disaster had (the globe, the other modes) is gone.
import { PLACES, PATH, placeKey, travel } from './places.js';
import { openStation } from './radiobox.js';
import { SKINS, skinKey, setSkin } from './tt2skins.js';
export const STICK = { on: false, x: 0, y: 0, m: 0, moved: 0 }; // the joystick: pushed which way on the screen (x right, y down) and how far (0 to 1)
const CSS = `
#tt2{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:12px;padding:calc(18px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto;
  background:radial-gradient(circle at 50% 30%,rgba(40,20,70,.55),rgba(10,6,22,.88));color:#fff;font:700 14px/1.2 system-ui,-apple-system,sans-serif;touch-action:pan-y}
#tt2[hidden]{display:none}
#zd-globe,#zd-pause,#zd-compass{display:none!important}
#tt2 h1{margin:0;text-align:center;font:900 clamp(40px,13vw,64px)/.9 Impact,'Arial Black',sans-serif;letter-spacing:.03em;color:#7dff3a;text-shadow:0 4px 0 #5a2f80,0 0 24px #7dff3a88}
#tt2 h1 i{display:block;font-style:normal;color:#ffd24a;font-size:.55em;text-shadow:0 3px 0 #5a2f80,0 0 18px #ffd24a88}
#tt2 .sub{margin-top:-4px;text-align:center;color:#e6d8ff;font-weight:700;font-size:13px}
#tt2 button{font:900 15px system-ui,sans-serif;cursor:pointer;touch-action:manipulation;border-radius:14px;border:3px solid #5a2f80;color:#5a2f80;padding:10px 14px}
#tt2 .play{font:900 28px Impact,'Arial Black',sans-serif;letter-spacing:.1em;padding:14px 56px;background:#7dff3a;box-shadow:0 0 18px #7dff3a99,0 5px 0 #3a1a5a;animation:tt2Beat 1.4s ease-in-out infinite}
#tt2 .play:active,#tt2 .radio:active{transform:translateY(3px)}
@keyframes tt2Beat{50%{transform:scale(1.05)}}
#tt2 .radio{background:#ffd24a;box-shadow:0 0 12px #ffd24a88,0 4px 0 #3a1a5a}
#tt2 .lab{font-size:12px;letter-spacing:.08em;color:#c9a6ff}
#tt2 .lv{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:min(92vw,420px)}
#tt2 .lv button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 2px;min-width:0;font-size:10px;line-height:1.1;background:#c9a6ff;border-width:2px;border-radius:10px;box-shadow:0 3px 0 #3a1a5a}
#tt2 .lv button b{font-size:17px;color:#2a1038}
#tt2 .lv button.on{background:#7dff3a;outline:3px solid #ffd24a}
#tt2 .sk{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:min(92vw,420px)}#tt2 .sk button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;min-width:0;font-size:10px;background:#ffd24a;border-width:2px;border-radius:10px;box-shadow:0 3px 0 #3a1a5a}#tt2 .sk button b{font-size:20px}#tt2 .sk button.on{background:#7dff3a;outline:3px solid #fff}
#tt2 .lv button:disabled{opacity:.4;box-shadow:none}`;
// SOUND and MUSIC, on or off with one tap each, as on Tornado Time's start and pause screens
const SND_CSS = '.tt2snd{display:flex;gap:8px;justify-content:center}.tt2snd button{font:900 13px system-ui,sans-serif!important;padding:8px 12px!important;border-radius:10px!important;border:2px solid #9a5fd6aa!important;background:#24133f!important;color:#c9a6ff!important;box-shadow:0 4px 0 #0e0618!important;cursor:pointer;touch-action:manipulation}.tt2snd button.on{color:#7dff3a!important;border-color:#7dff3a!important}';
export function soundRow(game) {
  if (!document.getElementById('tt2snd-css')) { const st = document.createElement('style'); st.id = 'tt2snd-css'; st.textContent = SND_CSS; document.head.appendChild(st); }
  const row = document.createElement('div'); row.className = 'tt2snd';
  row.innerHTML = '<button type="button" data-s></button><button type="button" data-m></button>';
  const bs = row.querySelector('[data-s]'), bm = row.querySelector('[data-m]');
  const draw = () => { const A = game.audio; const s = A && A.level > 0, m = A && A.music && A.music.level > 0; bs.textContent = (s ? '\u{1F50A}' : '\u{1F507}') + ' SOUND: ' + (s ? 'ON' : 'OFF'); bm.textContent = '\u{1F3B5} MUSIC: ' + (m ? 'ON' : 'OFF'); bs.classList.toggle('on', !!s); bm.classList.toggle('on', !!m); };
  for (const ev of ['pointerdown', 'pointerup', 'touchstart']) row.addEventListener(ev, (e) => e.stopPropagation());
  bs.onclick = (e) => { e.stopPropagation(); const A = game.audio; if (!A) return; const lv = A.level > 0 ? 0 : 2; A.level = lv; A.muted = lv === 0; try { localStorage.setItem('zday_sound2', String(lv)); } catch (er) { /* no storage */ }
    if (A.ctx) { A.master.gain.setTargetAtTime([0, 0.2, 0.38, 0.6][lv], A.ctx.currentTime, 0.05); if (lv) A.ctx.resume(); } else A.unlock(); draw(); };
  bm.onclick = (e) => { e.stopPropagation(); const A = game.audio; if (!A || !A.music) return; A.music.setLevel(A.music.level > 0 ? 0 : 2); draw(); };
  row.redraw = draw; draw(); return row;
}
let el = null;
export function showStart(game) {
  if (!el) {
    stickPicture();
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'tt2'; document.body.appendChild(el);
    for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation());
  }
  const here = placeKey(), reach = game.profile.reach('be');
  el.innerHTML = '<h1>TORNADO<i>TIME 2</i></h1><div class="sub">Steer the storm. Wreck the town. Grow.</div>' +
    '<button type="button" class="play">PLAY</button>' +
    '<div class="lab">LEVELS: WRECK A TOWN TO OPEN THE NEXT</div><div class="lv">' +
    PATH.map((k, i) => '<button type="button" data-k="' + k + '"' + (k === here ? ' class="on"' : '') + (i > reach ? ' disabled' : '') + '><b>' + (i > reach ? '\u{1F512}' : i + 1) + '</b>' + PLACES[k].name + '</button>').join('') +
    '</div><div class="lab">YOUR STORM</div><div class="sk">' + Object.keys(SKINS).map((k) => '<button type="button" data-s="' + k + '"' + (k === skinKey() ? ' class="on"' : '') + '><b>' + SKINS[k].icon + '</b>' + SKINS[k].name + '</button>').join('') + '</div><button type="button" class="radio">\u{1F4FB} RADIO STATION</button>';
  el.insertBefore(soundRow(game), el.querySelector('.lab'));
  el.hidden = false; game.controls.enabled = false;
  el.querySelector('.play').onclick = () => { el.hidden = true; game.controls.enabled = true; document.body.classList.add('tt2Play'); game.startMode('be', 'tornado'); };
  el.querySelector('.radio').onclick = () => { if (game.audio) openStation(game.audio.music); };
  for (const b of el.querySelectorAll('.sk button')) b.onclick = () => { setSkin(b.dataset.s); for (const o of el.querySelectorAll('.sk button')) o.classList.toggle('on', o === b); };
  for (const b of el.querySelectorAll('.lv button')) b.onclick = () => { const k = b.dataset.k; if (k === here) el.querySelector('.play').onclick(); else travel(k, 'be', { kind: 'tornado' }); };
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
