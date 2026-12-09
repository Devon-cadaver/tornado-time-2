// Tornado Time 2: the menus' look. Tornado Time's radar menus (a round scope, the one green button in its middle, round choices
// on it, small round buttons under it), redrawn for this town (Sean, 2026-12-08): a storm chaser's weather radar in worn brass
// and warm dark glass instead of neon purple, bearing ticks round its rim, storm echoes on the glass, the town showing through
// behind. The start screen (tt2.js), the pause screen and the end of a round (tt2ui.js) are all built from these pieces.
const CSS = `
.t2m{--rim:#e8a33a;--hot:#ff7a1a;--panel:#1a120cf2;--gold:#ffd24a;--go:#7dff3a;--dim:#d9c29a;position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:10px;box-sizing:border-box;
  padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));overflow-y:auto;color:#fff3dc;font:700 13px/1.2 system-ui,-apple-system,sans-serif;touch-action:pan-y;
  background:radial-gradient(circle at 50% 42%,rgba(52,30,12,.42),rgba(10,7,5,.9))}
.t2m[hidden]{display:none}
.t2m h1{margin:0;text-align:center;font:900 clamp(26px,8.6vw,38px)/1 Impact,'Arial Black',sans-serif;letter-spacing:.04em;color:var(--go);text-shadow:0 3px 0 #2a1708,0 0 18px #7dff3a66}
.t2m h1 i{font-style:normal;color:var(--gold);text-shadow:0 3px 0 #2a1708,0 0 14px #ffd24a66}
.t2m .sub{margin-top:-5px;text-align:center;color:var(--dim);font-size:13px;text-shadow:0 1px 3px #000}
.t2m button{font-family:system-ui,-apple-system,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.rdr{--S:340px;position:relative;flex:none;width:var(--S);height:var(--S)}
.rdr>.rscope{position:absolute;inset:0;border-radius:50%;border:3px solid var(--rim);overflow:hidden;pointer-events:none;box-shadow:0 0 0 4px #1a120c,0 0 0 6px #6b4a22,0 0 28px #ff7a1a55,inset 0 0 46px #000c;
  background:radial-gradient(circle at 30% 34%,#ff5a1a30 0,transparent 24%),radial-gradient(circle at 70% 66%,#ffd24a1c 0,transparent 20%),radial-gradient(circle at 62% 24%,#7dff3a12 0,transparent 16%),repeating-radial-gradient(circle,#150f0aee 0 12.2%,#4a3519ee 12.2% 12.8%)}
.rdr>.rscope::before{content:'';position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,#ffb34700 0deg,#ffb34700 285deg,#ffb347aa 360deg);animation:t2mSweep 5s linear infinite}
.rdr>.rscope::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(50% - .5px),#e8a33a55 0 calc(50% + .5px),transparent 0),linear-gradient(0deg,transparent calc(50% - .5px),#e8a33a55 0 calc(50% + .5px),transparent 0)}
.rdr>.rscope>i{position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from -.6deg,#e8a33acc 0 1.2deg,transparent 1.2deg 10deg);-webkit-mask:radial-gradient(circle,transparent 0 67.4%,#000 67.8%);mask:radial-gradient(circle,transparent 0 67.4%,#000 67.8%);opacity:.7}
@keyframes t2mSweep{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.rdr>.rscope::before{animation:none}}
.rdr .rblip,.rdr .rgo{position:absolute;left:var(--x,50%);top:var(--y,50%);transform:translate(-50%,-50%);min-width:0;min-height:0;margin:0;padding:0;border-radius:50%;display:grid;place-content:center;justify-items:center;text-align:center;font-weight:900;line-height:1.08}
.rdr .rblip{--k:var(--rim);width:23%;height:23%;background:var(--panel);border:3px solid var(--k);box-shadow:0 0 12px var(--k),inset 0 0 12px #000a;color:var(--k);font-size:clamp(8px,calc(var(--S)*.029),11px);overflow:hidden}
.rdr .rblip b{font:900 calc(var(--S)*.062)/1 Impact,'Arial Black',sans-serif}
.rdr .rblip span{display:block;max-width:calc(var(--S)*.2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rdr .rblip em{font-style:normal;color:var(--gold);font-size:.95em;line-height:1}
.rdr .rblip.on{background:var(--gold);border-color:#fff0b0;color:#1a120c;box-shadow:0 0 20px var(--gold)}.rdr .rblip.on em{color:#1a120c}
.rdr .rblip:disabled{--k:#7a6a54;color:#a08e74;box-shadow:inset 0 0 12px #000a;opacity:.8}
.rdr .rgo{width:36%;height:36%;background:var(--go);color:#13200a;border:3px solid #d8ffc0;box-shadow:0 0 26px #7dff3a,0 6px 0 #3f8f1f;font:900 clamp(15px,calc(var(--S)*.074),29px)/1 Impact,'Arial Black',sans-serif;letter-spacing:.08em;animation:t2mGo 1.6s ease-in-out infinite}
@keyframes t2mGo{50%{box-shadow:0 0 42px #7dff3a,0 0 12px #fff,0 6px 0 #3f8f1f}}
.rdr .rgo:active,.rdr .rblip:active{transform:translate(-50%,-50%) scale(.94)}
.ropts{display:flex;gap:8px;justify-content:center;flex:none}
.ropts .oblip{--k:var(--gold);width:86px;margin:0;padding:0;background:none;border:0;display:grid;justify-items:center;gap:2px;color:#fff3dc;font-weight:900}
.ropts .oblip .oi{width:62px;height:62px;border-radius:50%;border:3px solid var(--k);box-shadow:0 0 12px var(--k),inset 0 0 12px #000a;background:var(--panel);display:grid;place-content:center;font-size:29px;line-height:1}
.ropts .oblip b{font-size:10px;letter-spacing:1px;color:var(--k)}.ropts .oblip small{font-size:9.5px;line-height:1.05;max-width:86px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ropts .oblip:active .oi{transform:scale(.94)}
.rrow{display:flex;gap:14px;justify-content:center;flex:none}
.rrow .rb{display:grid;justify-items:center;gap:3px;font-size:9px;font-weight:900;letter-spacing:1px;color:var(--dim);text-shadow:0 1px 3px #000;background:none;border:0;padding:0;margin:0}
.rrow .rb>i{font-style:normal;width:50px;height:50px;border-radius:50%;display:grid;place-content:center;background:var(--panel);border:2px solid var(--k,#e8a33a);color:#fff;font-size:21px;box-shadow:0 4px 0 #0a0705}
.rrow .rb.off>i{opacity:.5;border-style:dashed}.rrow .rb:active>i{transform:translateY(3px);box-shadow:0 1px 0 #0a0705}
.t2how{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,7,5,.82);font:700 14px/1.35 system-ui,-apple-system,sans-serif;color:#fff3dc}
.t2how .card{width:min(92vw,360px);background:#1a120cf8;border:3px solid #e8a33a;border-radius:18px;box-shadow:0 0 0 4px #1a120c,0 0 0 6px #6b4a22,0 0 26px #ff7a1a55;padding:16px 16px 14px}
.t2how h2{margin:0 0 8px;text-align:center;font:900 26px/1 Impact,'Arial Black',sans-serif;letter-spacing:.05em;color:#7dff3a;text-shadow:0 3px 0 #2a1708}
.t2how .r{display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;padding:6px 0;border-top:1px solid #e8a33a33}.t2how .r i{font-style:normal;font-size:23px;text-align:center}.t2how .r b{color:#ffd24a}
.t2how .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;max-height:min(62vh,430px);overflow-y:auto;padding:2px;-webkit-overflow-scrolling:touch}
.t2how .grid button{display:grid;justify-items:center;gap:3px;margin:0;padding:7px 3px 6px;border-radius:12px;border:2px solid #6b4a22;background:#120c08;color:#fff3dc;font:700 10.5px/1.1 system-ui,sans-serif;letter-spacing:0;box-shadow:none}
.t2how .grid button.on{border-color:#7dff3a;box-shadow:0 0 10px #7dff3a88}.t2how .grid button u{width:44px;height:44px;border-radius:50%;border:2px solid #e8a33a;display:grid;place-content:center;font-size:21px;text-decoration:none;text-shadow:0 1px 3px #000}
.t2how button{display:block;margin:10px auto 0;padding:10px 30px;border-radius:30px;border:3px solid #d8ffc0;background:#7dff3a;color:#13200a;font:900 18px Impact,'Arial Black',sans-serif;letter-spacing:.08em;box-shadow:0 5px 0 #3f8f1f;cursor:pointer}`;
let done = false;
export function radarCss() { if (done) return; done = true; const st = document.createElement('style'); st.id = 't2m-css'; st.textContent = CSS; document.head.appendChild(st); }
// the scope: a square of side --S; put .rgo and .rblip buttons in it
export function radar(id) { radarCss(); const r = document.createElement('div'); r.className = 'rdr'; r.id = id; r.innerHTML = '<div class="rscope"><i></i></div>'; return r; }
// a round choice on the scope, at angle a (0: top, clockwise, in turns) and radius r (percent of the scope)
export function blip(html, a, k, r = 36) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rblip'; b.innerHTML = html; const w = a * Math.PI * 2 - Math.PI / 2; b.style.setProperty('--x', (50 + Math.cos(w) * r) + '%'); b.style.setProperty('--y', (50 + Math.sin(w) * r) + '%'); if (k) b.style.setProperty('--k', k); return b; }
// a small round button with its label under it (the row under the scope)
export function rb(icon, label, k, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rb'; b.innerHTML = '<i>' + icon + '</i><span>' + label + '</span>'; if (k) b.style.setProperty('--k', k); b.onclick = (e) => { e.stopPropagation(); fn(b); }; b.set = (ic, on) => { b.firstChild.textContent = ic; b.classList.toggle('off', !on); }; return b; }
export function row(...bs) { const r = document.createElement('div'); r.className = 'rrow'; r.append(...bs); return r; }
// keep a menu's taps from reaching the town under it
export function shield(el) { for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation()); return el; }
// HOW TO PLAY: one card, this game's own rules
const HOW = { tornado: [['\u{1F446}', '<b>Drag</b> anywhere to steer the storm. Pinch, or + and −, to zoom.'], ['\u{1F3DA}\u{FE0F}', '<b>Wreck</b> buildings, cars and trees to grow, from F0 up to F5.'], ['\u{1F3AF}', '<b>Targets</b> are worth the most. Some need a bigger storm first.'],
  ['⚡', '<b>Tap an enemy</b> to strike it with lightning: planes, the chaser, tanks, the rival twister.'], ['\u{1F5FA}\u{FE0F}', '<b>Tap the map</b> and the storm heads there.'], ['⏱\u{FE0F}', 'Wreck enough before the clock runs out and the <b>next town</b> opens.']],
  beam: [['\u{1F446}', '<b>Drag</b> anywhere to fly the saucer. Pinch, or + and −, to zoom.'], ['\u{1F47D}', '<b>The beam</b> takes whoever is under you. Every one fills the bar: E1 up to E5.'], ['\u{1F4A5}', '<b>The death ray</b> fires by itself at the nearest building. It gets heavier with each E.'],
    ['\u{1F3AF}', '<b>Tap an enemy</b> to ray it: tanks and soldiers drain your energy.'], ['☢\u{FE0F}', '<b>NUKE</b> opens at E4. It takes a while to charge again.'], ['⏱\u{FE0F}', 'Beam enough people, wreck enough of the town and two targets before the clock runs out.']],
  airraid: [['\u{1F446}', '<b>Drag</b> anywhere to fly the gunship. The door gun fires by itself.'], ['\u{1F680}', '<b>FIRE</b> sends a rocket at the thickest of the horde. Double tap the ground to put one there.'], ['\u{1F9DF}', '<b>Cut the horde down</b> to the number shown before the clock runs out. They bite, and it grows.'],
    ['⚠\u{FE0F}', '<b>Collateral:</b> every civilian or building you hit fills it. Full, and you are grounded.'], ['\u{1F7E2}', '<b>Spitters</b> lob acid at you. Keep moving.'], ['\u{1F4E6}', '<b>Kills</b> bring supplies: bigger rockets, a salvo, then the nuke.'], ['\u{2708}\u{FE0F}', '<b>The bomber</b> (AIRCRAFT, on the start screen) has no gun. Its napalm goes on burning: lay it in their path.']] };
// a choice from a list (a skin): items [{ key, icon, name, sw: its colours as a CSS background }]; fn(key) when one is taken
export function pick(title, items, cur, fn) {
  radarCss(); const el = shield(document.createElement('div')); el.className = 't2how';
  el.innerHTML = '<div class="card"><h2>' + title + '</h2><div class="grid">' + items.map((t, i) => '<button type="button" data-i="' + i + '"' + (t.key === cur ? ' class="on"' : '') + '><u style="background:' + (t.sw || '#1a120c') + '">' + t.icon + '</u>' + t.name + '</button>').join('') + '</div><button type="button" class="x">CLOSE</button></div>';
  for (const b of el.querySelectorAll('.grid button')) b.onclick = () => { fn(items[+b.dataset.i].key); el.remove(); };
  el.querySelector('.x').onclick = () => el.remove(); el.onclick = (e) => { if (e.target === el) el.remove(); }; document.body.appendChild(el);
  const on = el.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' });
}
export function howTo(kind) {
  radarCss(); const el = shield(document.createElement('div')); el.className = 't2how';
  el.innerHTML = '<div class="card"><h2>HOW TO PLAY</h2>' + (HOW[kind] || HOW.tornado).map((h) => '<div class="r"><i>' + h[0] + '</i><span>' + h[1] + '</span></div>').join('') + '<button type="button">GOT IT</button></div>';
  el.querySelector('button').onclick = () => el.remove(); el.onclick = (e) => { if (e.target === el) el.remove(); }; document.body.appendChild(el);
}

