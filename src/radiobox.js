// The radio station (Sean, as in Tornado Alley), laid out as a music player like Tornado Time's radio: what is playing with
// its progress, the buttons (shuffle, back, play or pause, next, repeat), the volume, then every song as a card (tap to play
// it now; its heart keeps it in the mix or takes it out) and whether the cinematic music joins in: action music in the fights
// in place of the chosen songs. Opens over whatever called it (the main menu, the pause menu, the Tower or the Lair).
// The choices themselves are in music.js.
let box = null, music = null, tick = 0;
const ICON = { 'tornado-alley': '\u{1F32A}️', 'twister-vs-army': '\u{1FA96}', 'clean-slate': '\u{1F9F9}', 'feeding-ground': '\u{1F479}', 'stomp-the-block': '\u{1F9B6}', 'saving-you-the-trouble': '\u{1F607}', 'tatsumaki-justice': '⚔️', 'my-little-disaster': '\u{1F4A5}', 'my-little-disaster-2': '\u{1F380}', 'napalm-requiem': '\u{1F525}', 'beam-beam-baby': '\u{1F6F8}', 'little-green-man-at-the-rodeo': '\u{1F920}', theme: '\u{1F4A5}', theme2: '\u{1F338}', calm: '\u{1F324}️', storm: '\u{1F32A}️', rebuild: '\u{1F528}' };
const iconOf = (id) => ICON[id] || '\u{1F3B5}', LV = ['Off', 'Quiet', 'Medium', 'Loud'];
const mmss = (t) => (isFinite(t) && t > 0 ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00');
const q = (sel) => box.querySelector(sel), player = () => music.players && music.players[music.cur];
const CSS = `#zd-stationbox{position:fixed;inset:0;z-index:70;overflow-y:auto;-webkit-overflow-scrolling:touch;background:rgba(26,15,46,.98);color:#f6ead2;font:14px/1.3 system-ui,-apple-system,sans-serif;padding:calc(12px + env(safe-area-inset-top)) 14px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;touch-action:pan-y}
#zd-stationbox[hidden]{display:none}
#zd-stationbox .in{max-width:400px;margin:0 auto;display:flex;flex-direction:column;gap:9px}
#zd-stationbox h2{margin:0;font:900 22px Impact,'Arial Black',sans-serif;letter-spacing:.03em;color:#ffc233;text-align:center}
#zd-stationbox button{margin:0;border-radius:10px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;padding:10px 8px;touch-action:manipulation}
#zd-stationbox .np{display:flex;gap:12px;align-items:center;background:#0f0a1c;border:2px solid #ffc233;border-radius:14px;padding:10px;text-align:left}
#zd-stationbox .art{width:56px;height:56px;border-radius:12px;background:linear-gradient(135deg,#ffc233,#8a5ad8);display:flex;align-items:center;justify-content:center;font-size:30px;flex:none}
#zd-stationbox .np small{display:block;color:#ffd27a;font-size:11px;font-weight:800;letter-spacing:1px}
#zd-stationbox .np b{display:block;font-size:16px;line-height:1.15}
#zd-stationbox .prog{height:7px;border-radius:4px;background:#0f0a1c;overflow:hidden}
#zd-stationbox .prog i{display:block;height:100%;width:0;background:#ffc233}
#zd-stationbox .times{display:flex;justify-content:space-between;font-size:11px;color:#b3a5d6;margin-top:-5px}
#zd-stationbox .ctl{display:flex;justify-content:center;align-items:center;gap:12px}
#zd-stationbox .ctl button{width:48px;height:48px;padding:0;border-radius:50%;font-size:19px;display:flex;align-items:center;justify-content:center}
#zd-stationbox .ctl .pp{width:62px;height:62px;font-size:26px}
#zd-stationbox .ctl .sm{width:40px;height:40px;font-size:15px;opacity:.5}
#zd-stationbox .ctl .sm.on{opacity:1;border-color:#ffc233;background:rgba(255,194,51,.2)}
#zd-stationbox .vol{display:flex;align-items:center;gap:10px;color:#ffd27a;font-weight:700}
#zd-stationbox .vol input{flex:1;min-width:0;height:28px;margin:0;accent-color:#ffc233}
#zd-stationbox .vol b{flex:0 0 58px;text-align:right;font-size:13px}
#zd-stationbox .sw{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left}
#zd-stationbox .sw small{display:block;font-weight:500;font-size:11.5px;opacity:.8;margin-top:2px}
#zd-stationbox .sw em{font-style:normal;flex:none;padding:3px 10px;border-radius:12px;background:rgba(255,255,255,.15);font-size:12px}
#zd-stationbox .sw.on{border-color:#ffc233;background:rgba(255,194,51,.2)}
#zd-stationbox .sw.on em{background:#ffc233;color:#2a1038}
#zd-stationbox .hint{font-size:11.5px;color:#b3a5d6;text-align:center}
#zd-stationbox .list{display:grid;gap:6px}
#zd-stationbox .card{display:flex;align-items:center;border-radius:10px;background:#221538}
#zd-stationbox .card button{background:none;border:0;border-radius:10px}
#zd-stationbox .card .heart{flex:0 0 44px;height:44px;padding:0;font-size:18px;color:#ff5a8a}
#zd-stationbox .card .name{flex:1;min-width:0;display:flex;align-items:center;gap:8px;text-align:left;font-size:13.5px;padding:8px 10px 8px 2px}
#zd-stationbox .card .name span{flex:none;font-size:20px}
#zd-stationbox .card .name u{flex:1;min-width:0;text-decoration:none}
#zd-stationbox .card .name em{font-style:normal;color:#ffc233;flex:none}
#zd-stationbox .card.off .heart{color:#6a5a88}
#zd-stationbox .card.off .name{color:#8a7aa8}
#zd-stationbox .card.playing{outline:2px solid #ffc233;background:#33240f}
#zd-stationbox .done{background:linear-gradient(#ffc233,#d9860e);color:#2a1038;border:0;font-weight:900}`;
function build() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  box = document.createElement('div'); box.id = 'zd-stationbox'; box.hidden = true;
  const stop = (e) => e.stopPropagation(); for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart']) box.addEventListener(ev, stop);
  box.innerHTML = '<div class="in"><h2>\u{1F4FB} RADIO STATION</h2><div class="np"><div class="art">\u{1F3B5}</div><div><small></small><b class="title"></b></div></div>' +
    '<div class="prog"><i></i></div><div class="times"><span class="t0">0:00</span><span class="t1">0:00</span></div>' +
    '<div class="ctl"><button type="button" class="sm shuf" title="Shuffle">\u{1F500}</button><button type="button" class="prev" title="Back">⏮</button><button type="button" class="pp" title="Play or pause">▶</button><button type="button" class="next" title="Next song">⏭</button><button type="button" class="sm rep" title="Repeat this song">\u{1F501}</button></div>' +
    '<label class="vol">\u{1F509}<input type="range" min="0" max="3" step="1"><b></b></label>' +
    '<button type="button" class="sw cine"></button><div class="hint">Tap a song to play it. The heart keeps it in the mix.</div><div class="list"></div><button type="button" class="done">DONE</button></div>';
  document.body.appendChild(box);
  const m = () => music, soon = () => setTimeout(mark, 150);
  q('.shuf').onclick = () => { m().setRepeat(false); draw(); };
  q('.rep').onclick = () => { m().setRepeat(!m().repeat); draw(); };
  q('.prev').onclick = () => { if (m().mood) m().playNow(m().mood); soon(); };
  q('.next').onclick = () => { m().skip(); soon(); };
  q('.pp').onclick = () => { const p = player(); if (!m().level) m().setLevel(2); else if (p && !p.el.paused) p.el.pause(); else if (p) p.el.play().catch(() => {}); else m().playNow(m().mood || m().radioSong()); soon(); };
  const vol = q('.vol input'); vol.oninput = () => { m().setLevel(+vol.value); q('.vol b').textContent = LV[m().level]; soon(); };
  q('.cine').onclick = () => { m().setCine(!m().cine); draw(); };
  q('.done').onclick = () => { box.hidden = true; clearInterval(tick); };
  q('.list').onclick = (e) => { const c = e.target.closest('.card'); if (!c) return; if (e.target.closest('.heart')) m().toggleSong(c.dataset.id); else m().playNow(c.dataset.id); draw(); soon(); };
}
// what changes by itself while the box is open: the card, the progress, the play button, which song is lit
function mark() {
  const m = music, p = player(), s = m.songs.find(x => x[0] === m.mood), on = !!s && m.level > 0, playing = on && !!p && !p.el.paused;
  q('.title').textContent = on ? s[1] : m.level ? 'NOTHING YET' : 'MUSIC IS OFF'; q('.art').textContent = on ? iconOf(s[0]) : '\u{1F3B5}';
  q('.np small').textContent = playing ? 'NOW PLAYING' : m.level ? 'PAUSED' : 'MUSIC IS OFF';
  const dur = on && p ? p.el.duration || 0 : 0, t = on && p ? p.el.currentTime || 0 : 0;
  q('.prog i').style.width = (dur > 0 ? Math.min(100, t / dur * 100) : 0).toFixed(1) + '%'; q('.t0').textContent = mmss(t); q('.t1').textContent = mmss(dur);
  q('.pp').textContent = playing ? '⏸' : '▶';
  for (const c of box.querySelectorAll('.card')) { const now = on && c.dataset.id === m.mood; c.classList.toggle('playing', now); c.querySelector('em').textContent = now && playing ? '♪' : '▶'; }
}
function draw() {
  const m = music, list = q('.list'), top = box.scrollTop;
  q('.shuf').classList.toggle('on', !m.repeat); q('.rep').classList.toggle('on', !!m.repeat);
  q('.vol input').value = m.level; q('.vol b').textContent = LV[m.level];
  const cn = q('.cine'); cn.classList.toggle('on', m.cine);
  cn.innerHTML = '<span>\u{1F3AC} CINEMATIC MUSIC<small>' + (m.cine ? 'Action music in the fights, in place of your songs' : 'Only your songs, fights too') + '</small></span><em>' + (m.cine ? 'ON' : 'OFF') + '</em>';
  list.innerHTML = m.songs.map(([id, name]) => '<div class="card' + (m.isOn(id) ? '' : ' off') + '" data-id="' + id + '"><button type="button" class="heart" title="In the mix, or out of it">' + (m.isOn(id) ? '♥' : '♡') + '</button><button type="button" class="name"><span>' + iconOf(id) + '</span><u>' + name + '</u><em>▶</em></button></div>').join('');
  box.scrollTop = top; mark();
}
export function openStation(m) { music = m; if (!box) build(); draw(); box.hidden = false; clearInterval(tick); tick = setInterval(mark, 500); }
