// Tornado Time 2: the start screen. Tornado Time's look (lime, purple, gold) over the town, which is already built behind it.
// PLAY starts the tornado here; the towns are the levels, in the order of the road (places.js PATH), each opening when the one
// before it is wrecked; the radio station opens over it. Everything else My Little Disaster had (the globe, the other modes) is gone.
import { PLACES, PATH, placeKey, travel } from './places.js';
import { openStation } from './radiobox.js';
const CSS = `
#tt2{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:12px;padding:calc(18px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;overflow-y:auto;
  background:radial-gradient(circle at 50% 30%,rgba(40,20,70,.55),rgba(10,6,22,.88));color:#fff;font:700 14px/1.2 system-ui,-apple-system,sans-serif;touch-action:pan-y}
#tt2[hidden]{display:none}
#zd-globe{display:none!important}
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
#tt2 .lv button:disabled{opacity:.4;box-shadow:none}`;
let el = null;
export function showStart(game) {
  if (!el) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'tt2'; document.body.appendChild(el);
    for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation());
  }
  const here = placeKey(), reach = game.profile.reach('be');
  el.innerHTML = '<h1>TORNADO<i>TIME 2</i></h1><div class="sub">Steer the storm. Wreck the town. Grow.</div>' +
    '<button type="button" class="play">PLAY</button>' +
    '<div class="lab">LEVELS: WRECK A TOWN TO OPEN THE NEXT</div><div class="lv">' +
    PATH.map((k, i) => '<button type="button" data-k="' + k + '"' + (k === here ? ' class="on"' : '') + (i > reach ? ' disabled' : '') + '><b>' + (i > reach ? '\u{1F512}' : i + 1) + '</b>' + PLACES[k].name + '</button>').join('') +
    '</div><button type="button" class="radio">\u{1F4FB} RADIO STATION</button>';
  el.hidden = false; game.controls.enabled = false;
  el.querySelector('.play').onclick = () => { el.hidden = true; game.controls.enabled = true; game.startMode('be', 'tornado'); };
  el.querySelector('.radio').onclick = () => { if (game.audio) openStation(game.audio.music); };
  for (const b of el.querySelectorAll('.lv button')) b.onclick = () => { const k = b.dataset.k; if (k === here) el.querySelector('.play').onclick(); else travel(k, 'be', { kind: 'tornado' }); };
}
