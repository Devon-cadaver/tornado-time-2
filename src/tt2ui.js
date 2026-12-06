// Tornado Time 2: the round's HUD, Tornado Time's own (tornado.html #ta and style.css): the F badge and the growth bar with its
// F1 to F5 ticks and the clock along the top, the gold TARGETS box with a chip per target (bright once the storm is big enough,
// a tap sends the storm there), the town and the score under it, the lime pause button, the round mini map bottom left with
// the town wrecked so far over it, zoom in, zoom out and skip song beside it, and the banner low in the middle.
// My Little Disaster's own HUD (its pills, bar, compass, minimap, news radio and toasts) is hidden while it shows.
import { rankOf, K, MAX_S } from './tt2storm.js';
import { PLACES, PATH, placeKey } from './places.js';
import { STICK, soundRow } from './tt2.js';
import { openStation } from './radiobox.js';

const CSS = `
body.tt2Round #zd-top,body.tt2Round #zd-bar,body.tt2Round #zd-minimap,body.tt2Round #zd-pause,body.tt2Round #zd-compass,body.tt2Round #zd-radio,body.tt2Round #zd-toast{display:none!important}
#ta{position:fixed;inset:0;pointer-events:none;z-index:5;color:#fff;font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
#ta[hidden]{display:none}
#ta button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#ta .top{position:absolute;top:env(safe-area-inset-top,0);left:0;right:0;padding:6px 10px 0;display:flex;flex-direction:column;gap:5px;font-weight:800;text-shadow:0 1px 3px #000}
#hudSize{display:flex;align-items:center;gap:9px}
#taRank{flex:none;min-width:30px;padding:3px 9px;border-radius:10px;background:#7dff3a;color:#12240a;font-size:20px;font-weight:900;line-height:1.15;text-align:center;text-shadow:none;box-shadow:0 3px 0 #3f9a1f,0 0 10px #7dff3a66}
#taRank.bump{animation:rankBump .7s}@keyframes rankBump{30%{transform:scale(1.5);box-shadow:0 3px 0 #3f9a1f,0 0 26px #7dff3a}}
#taGrow{position:relative;flex:1;min-width:0;height:8px;margin-bottom:10px;background:#ffffff26;border-radius:4px}
#taGrowFill{height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#7dff3a,#ffd24a,#ff5a3a)}
#taGrow .tick{position:absolute;top:-2px;width:2px;height:12px;background:#ffffffcc;transform:translateX(-1px)}
#taGrow .tick b{position:absolute;top:12px;left:50%;transform:translateX(-50%);font-size:9px;font-weight:900;color:#fff;text-shadow:0 1px 2px #000}
#taGrow .tick.got b{color:#7dff3a}
#taTime{flex:none;min-width:46px;text-align:right;font-size:20px}
#hudGoal{align-self:flex-start;box-sizing:border-box;max-width:min(560px,calc(100% - 56px));display:flex;align-items:center;gap:10px;padding:5px 9px 7px;border-radius:12px;background:#0b1416c4;border:2px solid #ffd24aaa;box-shadow:0 0 10px #ffd24a33}
#hudGoal .goalLbl{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:9.5px;font-weight:900;letter-spacing:.5px;line-height:1;color:#ffd24a;white-space:nowrap}
#taTargets{font-size:20px;letter-spacing:0;line-height:1;color:#fff}#taTargets.ok{color:#7dff3a}
#taPois{flex:none;display:flex;flex-wrap:nowrap;gap:5px;--cw:29px}
.poiChip{position:relative;flex:none;width:var(--cw);height:var(--cw);box-sizing:border-box;font-size:16px;border-radius:8px;background:#1c2a2e;border:2px solid #ffffff3a;display:flex;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;-webkit-tap-highlight-color:transparent}
.poiChip em{font-style:normal;opacity:.55}.poiChip.ready em{opacity:1}
.poiChip b{position:absolute;bottom:-6px;right:-6px;font-size:8px;font-weight:900;line-height:11px;padding:0 3px;border-radius:5px;background:#5a2f80;color:#fff;text-shadow:none}
.poiChip.ready{border-color:#ffd24a;animation:chipReady .7s infinite alternate}.poiChip.ready b{background:#ffd24a;color:#1a0f2e}@keyframes chipReady{from{box-shadow:0 0 4px #ffd24a88}to{box-shadow:0 0 13px #ffd24a}}
.poiChip.done{background:#1d5a18;border-color:#7dff3a;box-shadow:0 0 8px #7dff3a88;animation:none;cursor:default}.poiChip.done em{opacity:.6;filter:grayscale(1)}.poiChip.done b{display:none}
.poiChip.done::before{content:'';position:absolute;left:1px;right:1px;top:50%;height:3px;background:#ff4a3a;transform:rotate(-35deg);box-shadow:0 0 2px #000}
.poiChip.done::after{content:'';position:absolute;right:-6px;bottom:-6px;width:15px;height:15px;border-radius:50%;background:#7dff3a;box-shadow:0 0 0 2px #0b1416}
.poiChip.done i{position:absolute;right:-1px;bottom:-2px;width:4px;height:8px;border:solid #0b1416;border-width:0 2px 2px 0;transform:rotate(40deg);z-index:1}
.poiChip.boom{animation:poiBoom .8s ease-out}@keyframes poiBoom{0%{transform:scale(1)}25%{transform:scale(1.9);box-shadow:0 0 24px #7dff3a}100%{transform:scale(1)}}
#taSub{margin-right:56px;max-width:460px;display:flex;align-items:baseline;gap:10px;font-size:11.5px;font-weight:700;white-space:nowrap;opacity:.92}#taSub>span{white-space:nowrap}
#taLevel{color:#c9a6ff;overflow:hidden;text-overflow:ellipsis;min-width:0}#taScore{margin-left:auto;font-size:13px}#taCombo{color:#ffd24a}
#taPct{position:absolute;left:10px;bottom:calc(146px + env(safe-area-inset-bottom,0px));width:128px;box-sizing:border-box;text-align:center;padding:3px 7px;border-radius:9px;background:#0b1416c4;border:2px solid #ffffff55;font-size:12px;font-weight:900;white-space:nowrap;color:#fff}#taPct.ok{color:#7dff3a;border-color:#7dff3a}
#taMap{position:absolute;left:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));width:128px;height:128px;border-radius:50%;background:#0b1416c0;border:2px solid #ffffff55;pointer-events:auto;touch-action:none}
#taPause{position:absolute;right:10px;top:calc(48px + env(safe-area-inset-top,0px));pointer-events:auto;width:46px;height:46px;box-sizing:border-box;padding:0;margin:0;border-radius:12px;background:#7dff3a;border:3px solid #5a2f80;color:#5a2f80;font-size:20px;font-weight:900;line-height:1;box-shadow:0 0 12px #7dff3a99,0 4px 0 #3a1a5a}
#taPause:active{transform:translateY(2px);box-shadow:0 0 8px #7dff3a99,0 2px 0 #3a1a5a}
#taBanner{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:max-content;max-width:min(66vw,380px);padding:4px 10px;border-radius:10px;background:#1a0f2ecc;text-align:center;line-height:1.2;font-size:15px;font-weight:900;color:#ffd24a;text-shadow:0 1px 0 #5a2f80;white-space:pre-line;text-wrap:balance;opacity:0;transition:opacity .2s;pointer-events:none}
#ta .zoomBtn,#ta .skipHud{position:absolute;right:10px;width:46px;height:46px;box-sizing:border-box;padding:0;margin:0;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:900;line-height:1;pointer-events:auto;border:3px solid #5a2f80;color:#5a2f80}
#ta .zoomBtn{background:#ffd24a;font-size:28px;font-family:Arial,sans-serif;box-shadow:0 0 10px #ffd24a88,0 4px 0 #3a1a5a}#ta .zoomBtn:active,#ta .skipHud:active{transform:translateY(2px)}
#ta .skipHud{background:#7dff3a;font-size:18px;box-shadow:0 0 12px #7dff3a99,0 4px 0 #3a1a5a;top:calc(210px + env(safe-area-inset-top,0px))}
#ta .skipHud.skipBump{animation:skipPop .3s}@keyframes skipPop{50%{transform:scale(1.25)}}
#taZoomIn{top:calc(102px + env(safe-area-inset-top,0px))}#taZoomOut{top:calc(156px + env(safe-area-inset-top,0px))}
@media (max-width:760px),(max-height:520px){#taZoomIn{left:148px;bottom:calc(10px + env(safe-area-inset-bottom,0px));top:auto!important;right:auto!important}#taZoomOut{left:202px;bottom:calc(10px + env(safe-area-inset-bottom,0px));top:auto!important;right:auto!important}#ta .skipHud{left:256px;bottom:calc(10px + env(safe-area-inset-bottom,0px));top:auto!important;right:auto!important}}
@media (orientation:landscape) and (min-width:560px){#ta #hudGoal{position:fixed;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));max-width:48vw}
 #ta .zoomBtn,#ta .skipHud{width:34px;height:34px;top:auto!important;right:auto!important;bottom:calc(10px + env(safe-area-inset-bottom,0px));border-width:2px;border-radius:9px}
 #ta #taZoomIn{left:148px;font-size:20px}#ta #taZoomOut{left:188px;font-size:20px}#ta .skipHud{left:228px;font-size:13px}}
@media (orientation:landscape) and (min-width:560px) and (max-height:520px){#ta #taMap{width:96px;height:96px}#ta #taPct{width:96px;bottom:calc(112px + env(safe-area-inset-bottom,0px));padding:2px 4px}#ta #taZoomIn{left:116px}#ta #taZoomOut{left:156px}#ta .skipHud{left:196px}}
body.tt2Round #zd-paused{display:none!important}
#taPaused{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(10,4,22,.78);font-family:system-ui,-apple-system,sans-serif}
#taPaused[hidden]{display:none}
#taPaused h1{margin:0 0 4px;font:900 44px/1 Impact,'Arial Black',sans-serif;letter-spacing:.06em;color:#7dff3a;text-shadow:0 4px 0 #5a2f80,0 0 20px #7dff3a88}
#taPaused>button{min-width:220px;padding:12px 18px;border-radius:14px;border:3px solid #5a2f80;background:#ffd24a;color:#5a2f80;font:900 17px system-ui,sans-serif;cursor:pointer;touch-action:manipulation;box-shadow:0 0 12px #ffd24a88,0 5px 0 #3a1a5a}
#taPaused>button.go{background:#7dff3a;font-size:20px;box-shadow:0 0 14px #7dff3a99,0 5px 0 #3a1a5a}
#taPaused>button.menu{background:#24133f;color:#c9a6ff;border-color:#9a5fd6aa;box-shadow:0 5px 0 #0e0618}
#taPaused>button:active{transform:translateY(3px)}`;

const HTML = '<div class="top">' +
  '<div id="hudSize"><b id="taRank">F0</b><div id="taGrow"><div id="taGrowFill"></div>' + [1, 2, 3, 4, 5].map((f) => '<i class="tick" style="left:' + f * 20 + '%"><b>F' + f + '</b></i>').join('') + '</div><span id="taTime">2:00</span></div>' +
  '<div id="hudGoal"><span class="goalLbl">\u{1F3AF} TARGETS<b id="taTargets"></b></span><div id="taPois"></div></div>' +
  '<div id="taSub"><span id="taLevel"></span><span id="taScore">0</span><span id="taCombo"></span></div></div>' +
  '<canvas id="taMap"></canvas><div id="taPct"></div>' +
  '<button type="button" id="taZoomIn" class="zoomBtn">+</button><button type="button" id="taZoomOut" class="zoomBtn">−</button>' +
  '<button type="button" class="skipHud" title="Skip song">⏭</button>' +
  '<button type="button" id="taPause" aria-label="Pause">❚❚</button><div id="taBanner"></div>';

// a target's chip: its icon, from its name
const ICONS = [[/stadium|arena/i, '\u{1F3DF}️'], [/church|chapel|cathedral/i, '⛪'], [/dome|hall|capitol/i, '\u{1F3DB}️'], [/tower/i, '\u{1F5FC}'], [/hospital/i, '\u{1F3E5}'], [/school/i, '\u{1F3EB}'],
  [/factory|plant|mill/i, '\u{1F3ED}'], [/castle|pagoda/i, '\u{1F3EF}'], [/temple|shrine/i, '⛩️'], [/tallest/i, '\u{1F3D9}️'], [/high-rise/i, '\u{1F3E2}'], [/biggest/i, '\u{1F3EC}'], [/big block/i, '\u{1F3E4}'], [/hotel/i, '\u{1F3E8}'], [/bank/i, '\u{1F3E6}']];
const iconOf = (name) => { for (const [re, ic] of ICONS) if (re.test(name)) return ic; return '\u{1F3AF}'; };
const ZOOM_MIN = 0.55, ZOOM_MAX = 1.6;
const $ = (id) => document.getElementById(id);

export class TTHud {
  constructor(be) {
    this.be = be; this.g = be.g;
    if (!$('tt2-ta-css')) { const s = document.createElement('style'); s.id = 'tt2-ta-css'; s.textContent = CSS; document.head.appendChild(s); }
    let el = $('ta'); if (el) el.remove();
    el = this.el = document.createElement('div'); el.id = 'ta'; el.innerHTML = HTML; document.body.appendChild(el);
    document.body.classList.add('tt2Round');
    for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart']) for (const b of el.querySelectorAll('button')) b.addEventListener(ev, (e) => e.stopPropagation());
    let z = 1; try { z = +localStorage.getItem('tt2_zoom') || 1; } catch (e) { /* no storage */ } this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
    $('taZoomIn').addEventListener('pointerdown', (e) => { e.preventDefault(); this.setZoom(this.zoom * 0.85); });
    $('taZoomOut').addEventListener('pointerdown', (e) => { e.preventDefault(); this.setZoom(this.zoom * 1.18); });
    const sk = el.querySelector('.skipHud');
    sk.addEventListener('pointerdown', (e) => { e.preventDefault(); const m = this.g.audio && this.g.audio.music; if (m && m.skip) m.skip(); sk.classList.remove('skipBump'); void sk.offsetWidth; sk.classList.add('skipBump'); });
    $('taPause').addEventListener('click', () => this.pause(!this.g.paused));
    // Tornado Time's pause screen (My Little Disaster's, with its fight views and flying options, stays hidden): RESUME,
    // RESTART LEVEL, the radio station, sound and music, MAIN MENU
    const ps = this.ps = document.createElement('div'); ps.id = 'taPaused'; ps.hidden = true;
    ps.innerHTML = '<h1>PAUSED</h1><button type="button" class="go" data-g>▶ RESUME</button><button type="button" data-r>↺ RESTART LEVEL</button><button type="button" data-o>📻 RADIO STATION</button><button type="button" class="menu" data-m>MAIN MENU</button>';
    ps.insertBefore(soundRow(this.g), ps.querySelector('[data-m]'));
    for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'wheel']) ps.addEventListener(ev, (e) => e.stopPropagation());
    ps.querySelector('[data-g]').onclick = () => this.pause(false);
    ps.querySelector('[data-r]').onclick = () => { this.pause(false); this.be.start(); };
    ps.querySelector('[data-o]').onclick = () => { if (this.g.audio) openStation(this.g.audio.music); };
    ps.querySelector('[data-m]').onclick = () => { location.href = location.pathname; };
    document.body.appendChild(ps);
    // the mini map: tap it and the storm heads there
    this.map = $('taMap'); this.mctx = this.map.getContext('2d');
    this.map.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault(); const c = this.be.ctl; if (!c || this.be.ended) return;
      const r = this.map.getBoundingClientRect(), k = this.mapK(r.width), a = (e.clientX - r.left - r.width / 2) / k, b = -(e.clientY - r.top - r.height / 2) / k, B = this.g.city.bounds, V = this.vec();
      const x = this.cx + V.rx * a + V.ux * b, zz = this.cz + V.rz * a + V.uz * b;
      c.moveTo = [Math.max(B.x0 + 10, Math.min(B.x1 - 10, x)), Math.max(B.z0 + 10, Math.min(B.z1 - 10, zz))];
    });
    // pinch with two fingers to zoom, as in Tornado Time (the joystick lets go)
    const cv = this.g.renderer.domElement, pd = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    this.pinch = 0;
    this.onTS = (e) => { if (e.touches.length >= 2) { this.pinch = pd(e.touches); if (STICK.cancel) STICK.cancel(); } };
    this.onTM = (e) => { if (e.touches.length >= 2 && this.pinch > 0) { const d = pd(e.touches); if (d > 0) this.setZoom(this.zoom * this.pinch / d); this.pinch = d; if (e.cancelable) e.preventDefault(); } };
    this.onTE = (e) => { if (e.touches.length < 2) this.pinch = 0; };
    this.onWheel = (e) => { this.setZoom(this.zoom * (e.deltaY > 0 ? 1.08 : 0.926)); };
    cv.addEventListener('touchstart', this.onTS, { passive: true }); cv.addEventListener('touchmove', this.onTM, { passive: false }); addEventListener('touchend', this.onTE); cv.addEventListener('wheel', this.onWheel, { passive: true });
    this.bannerT = 0; this.cache = {};
    if (be.hits) be.hits.say = (text) => this.banner(String(text).toUpperCase()); // the big moments in Tornado Time's banner, not across the middle of the screen
  }
  pause(on) { this.g.setPaused(on); this.ps.hidden = !on; const r = this.ps.querySelector('.tt2snd'); if (r && r.redraw) r.redraw(); }
  setZoom(z) { this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z)); try { localStorage.setItem('tt2_zoom', String(this.zoom)); } catch (e) { /* no storage */ } }
  banner(text, t = 2.2) { const b = $('taBanner'); if (!b) return; b.textContent = text; b.style.opacity = 1; this.bannerT = t; }
  show(on) { this.el.hidden = !on; }
  // the screen's right and up, flat on the ground
  vec() { const m = this.g.camera.matrixWorld.elements, rl = Math.hypot(m[0], m[2]) || 1, ul = Math.hypot(m[4], m[6]) || 1; return { rx: m[0] / rl, rz: m[2] / rl, ux: m[4] / ul, uz: m[6] / ul }; }
  mapK(px) { const B = this.g.city.bounds; return (px / 2) / (Math.hypot(B.x1 - B.x0, B.z1 - B.z0) / 2); } // the whole town fits in the circle
  // the F a building needs before the storm can take it (its maxH, be.js TornadoCtl)
  needF(h) { const c = this.be.ctl; if (!c || !c.hMax) return 0; const s = 1 + Math.max(0, h / K - 3.2) / (c.hMax - 3.2 + 0.1) * (MAX_S - 1); return rankOf(Math.min(MAX_S, s + 0.001)); }
  // a new round: the target chips, the town's name, the map's picture of the town
  reset() {
    const be = this.be, c = this.g.city, B = c.bounds, T = be.targets.list;
    this.cx = (B.x0 + B.x1) / 2; this.cz = (B.z0 + B.z1) / 2; this.cache = {}; this.rankShown = -1; this.baseN = -1; this.show(true);
    this.tg = T.map((p) => ({ p, f: this.needF(c.buildings[p.k].top - c.buildings[p.k].baseY), icon: iconOf(p.name) }));
    $('taPois').innerHTML = this.tg.map((t, i) => '<span class="poiChip" data-i="' + i + '"><em>' + t.icon + '</em><b>F' + t.f + '</b><i></i></span>').join('');
    for (const ch of $('taPois').children) ch.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.goTo(this.tg[+ch.dataset.i]); });
    const here = placeKey(), at = PATH.indexOf(here); $('taLevel').textContent = (at >= 0 ? 'L' + (at + 1) + ' · ' : '') + (PLACES[here] ? PLACES[here].name : '');
  }
  goTo(t) {
    const c = this.be.ctl; if (!t || t.p.done || !c || this.be.ended) return;
    const ok = rankOf(c.shown) >= t.f; this.banner(ok ? '➤ ' + t.icon + ' ' + t.p.name.toUpperCase() : t.icon + ' ' + t.p.name.toUpperCase() + ' NEEDS F' + t.f);
    if (ok) c.moveTo = [t.p.x, t.p.z];
  }
  set(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }
  frame(dt, left) {
    const be = this.be, c = be.ctl; if (!c || !this.tg) return;
    const r = rankOf(c.shown);
    this.set('taRank', 'F' + r);
    const w = ((c.shown - 1) / (MAX_S - 1) * 100).toFixed(1) + '%'; if (this.cache.grow !== w) { this.cache.grow = w; $('taGrowFill').style.width = w; }
    if (r !== this.rankShown) { if (this.rankShown >= 0 && r > this.rankShown) { const b = $('taRank'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } this.rankShown = r; this.el.querySelectorAll('#taGrow .tick').forEach((t, i) => t.classList.toggle('got', i < r)); }
    const s = Math.ceil(left); this.set('taTime', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
    const red = left < 15; if (this.cache.red !== red) { this.cache.red = red; $('taTime').style.color = red ? '#ff5a3a' : ''; }
    this.set('taScore', Math.round(be.shown).toLocaleString());
    const H = be.hits; this.set('taCombo', H && H.mult > 1 ? 'x' + H.mult + ' COMBO' : '');
    const n = this.tg.filter((t) => t.p.done).length; this.set('taTargets', n + '/' + this.tg.length);
    if (this.cache.tOk !== (n === this.tg.length)) { this.cache.tOk = n === this.tg.length; $('taTargets').classList.toggle('ok', this.cache.tOk); }
    const chips = $('taPois').children;
    this.tg.forEach((t, i) => { const st = t.p.done ? 'done' : r >= t.f ? 'ready' : ''; if (t.st !== st) { if (st === 'done' && chips[i]) { chips[i].classList.add('boom'); } t.st = st; if (chips[i]) { chips[i].classList.toggle('done', st === 'done'); chips[i].classList.toggle('ready', st === 'ready'); } } });
    const tot = this.g.city.buildings.length, down = this.be.D.stats.buildings - (this.be.base ? this.be.base.b : 0), pct = Math.min(100, Math.round(down / Math.max(1, tot) * 100));
    this.set('taPct', '\u{1F4A5} ' + pct + '%'); const ok = be.score >= be.goal(); if (this.cache.pOk !== ok) { this.cache.pOk = ok; $('taPct').classList.toggle('ok', ok); }
    this.bannerT -= dt; if (this.bannerT <= 0 && this.cache.bOn !== false) { $('taBanner').style.opacity = 0; } this.cache.bOn = this.bannerT > 0;
    if ((this.mapT = (this.mapT || 0) - dt) <= 0) { this.mapT = 1 / 15; this.drawMap(); }
  }
  // the town as the mini map shows it: blocks light on dark streets, the wrecked ones gone; redrawn as buildings fall
  base() {
    const c = this.g.city, B = c.bounds, W = B.x1 - B.x0, H = B.z1 - B.z0, sc = 320 / Math.max(W, H);
    if (!this.baseC) this.baseC = document.createElement('canvas');
    const cv = this.baseC; cv.width = Math.ceil(W * sc); cv.height = Math.ceil(H * sc); const g = cv.getContext('2d');
    g.fillStyle = '#24403c'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#8fb0aa';
    c.buildings.forEach((b, k) => { if (!c.dead[k]) g.fillRect((b.x0 - B.x0) * sc, (b.z0 - B.z0) * sc, Math.max(1, (b.x1 - b.x0) * sc), Math.max(1, (b.z1 - b.z0) * sc)); });
  }
  drawMap() {
    const el = this.map, dpr = Math.min(2, devicePixelRatio || 1), S = Math.round(el.clientWidth * dpr) || 1; if (el.width !== S) el.width = el.height = S;
    const be = this.be, c = be.ctl, city = this.g.city, B = city.bounds, g = this.mctx, k = this.mapK(S), V = this.vec();
    const nb = be.D.stats.buildings; if (nb !== this.baseN) { this.baseN = nb; this.base(); }
    const P2 = (x, z) => { const dx = x - this.cx, dz = z - this.cz; return [S / 2 + k * (V.rx * dx + V.rz * dz), S / 2 - k * (V.ux * dx + V.uz * dz)]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 6.2832); g.clip();
    g.setTransform(k * V.rx, -k * V.ux, k * V.rz, -k * V.uz, S / 2, S / 2); g.drawImage(this.baseC, B.x0 - this.cx, B.z0 - this.cz, B.x1 - B.x0, B.z1 - B.z0);
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; const rk = rankOf(c.shown);
    for (const t of this.tg) { const [x, y] = P2(t.p.x, t.p.z);
      if (t.p.done) { g.font = 'bold ' + (13 * dpr) + 'px sans-serif'; g.fillStyle = '#7dff3a'; g.fillText('✓', x, y); }
      else { const ready = rk >= t.f; if (ready) { g.fillStyle = '#ffd24a66'; g.beginPath(); g.arc(x, y, 9 * dpr, 0, 6.2832); g.fill(); } g.globalAlpha = ready ? 1 : 0.6; g.font = (13 * dpr) + 'px sans-serif'; g.fillText(t.icon, x, y); g.globalAlpha = 1; } }
    if (be.foes && be.foes.eachDot) be.foes.eachDot((x, z, icon, col) => { const [px, py] = P2(x, z); g.strokeStyle = col; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(px, py, 7 * dpr, 0, 6.2832); g.stroke(); g.fillStyle = col; g.font = (11 * dpr) + 'px sans-serif'; g.fillText(icon, px, py); });
    if (c.moveTo) { const [x, y] = P2(c.moveTo[0], c.moveTo[1]); g.strokeStyle = '#ffd24a'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(x - 4 * dpr, y - 4 * dpr); g.lineTo(x + 4 * dpr, y + 4 * dpr); g.moveTo(x + 4 * dpr, y - 4 * dpr); g.lineTo(x - 4 * dpr, y + 4 * dpr); g.stroke(); }
    { const [x, y] = P2(c.tw.x, c.tw.z); g.fillStyle = '#ffffff'; g.strokeStyle = '#ff7a3a'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(x, y, Math.max(3 * dpr, c.tw.reach * k), 0, 6.2832); g.fill(); g.stroke(); }
    g.restore();
  }
  dispose() {
    const cv = this.g.renderer.domElement; cv.removeEventListener('touchstart', this.onTS); cv.removeEventListener('touchmove', this.onTM); removeEventListener('touchend', this.onTE); cv.removeEventListener('wheel', this.onWheel);
    this.el.remove(); this.ps.remove(); document.body.classList.remove('tt2Round');
  }
}
