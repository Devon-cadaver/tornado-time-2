// Tornado Time 2: the storm's enemies, ported from Tornado Time 1 (src/ally/main.js, foes.js). Seeding planes spray and shrink
// the storm, a storm chaser films it (and calls in another plane if it gets away), tanks shell it, and a rival twister roams:
// bigger than you it hurts, smaller and you swallow it. A tap on any of them zaps it with lightning instead of moving the storm.
import * as THREE from 'three';
import { Twister } from './twister.js';
import { CURVE } from './curve.js';
import { makePlane, makeChaser, makeTank, makeSoldier } from './tt2units.js';
import { PATH, placeKey } from './places.js';
import { S0, K, visOf } from './tt2storm.js';
import { sfx } from './audio.js';
// Tornado Time's rogue twister (src/ally/foes.js ROGUE)
const ROGUE = { layers: [0x16061e, 0x5a1a8a, 0xff3ad0], op: [0.9, 0.55, 0.3], cloud: 0x140818, dust: 0x3a1a4a, junk: [0x1a1020, 0x8a2ab0, 0xff3ad0, 0x2a2a30], bolts: [0xff3ad0, 0xff8af0], boltGlow: 0xff2ac0, lights: [0xff3ad0, 0xb03aff, 0xffffff], glow: true };

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), SP = new THREE.SphereGeometry(1, 6, 4), RING = new THREE.RingGeometry(0.86, 1, 40);
const L = (c) => new THREE.MeshLambertMaterial({ color: c });
const M = { white: L(0xf2f2f2), orange: L(0xf07a28), dark: L(0x2a2e33), glass: L(0x5a86a8), steel: L(0x8a9096), dsteel: L(0x4a5056), tire: L(0x1a1a1c), olive: L(0x4a5a32), light: L(0x5e6e40), black: L(0x1c2018) };
M.lamp = new THREE.MeshBasicMaterial({ color: 0xfff2c0 }); M.spray = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.8, depthWrite: false }); M.shell = new THREE.MeshBasicMaterial({ color: 0xffc060 }); M.tracer = new THREE.MeshBasicMaterial({ color: 0xfff0a0 });
const part = (par, mat, sx, sy, sz, x, y, z, geo = BX) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); par.add(m); return m; };

const CSS = `.tt2foe{position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;font:700 11px/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000;will-change:transform;text-align:center;white-space:nowrap}
.tt2foe .i{font-size:20px;line-height:1}.tt2foe .a{position:absolute;left:50%;top:50%;width:0;height:0;font-size:13px;color:#ffd24a}.tt2foe .a b{position:absolute;left:-6px;top:-8px;font-weight:700}
.tt2foe .bar{width:46px;height:5px;background:#0008;border-radius:3px;overflow:hidden;margin:2px auto 0}.tt2foe .bar i{display:block;height:100%;width:0;background:#ffd24a}
.tt2foe.tag{font-size:12px;padding:2px 7px;border-radius:9px;background:#000a}`;

export class Foes {
  // o (Beam 'Em Up's saucer, tt2beam.js): { craft: true: the army alone (no seeders, chaser or rival), aiming up at it; hurt: what its hits are called; bolt(x, y, z): its own shot on what is tapped }
  constructor(be, o = {}) {
    this.o = o; this.be = be; this.g = be.g; this.D = be.D; this.scene = be.D.ctx.scene; this.t = 0; this.planes = []; this.tanks = []; this.squads = []; this.furrows = []; this.pulled = []; this.shots = []; this.drops = []; this.chaser = null; this.rival = null; this.els = [];
    const k = this.k = Math.min(5, Math.floor(Math.max(0, PATH.indexOf(placeKey())) / 3)); // how far down the road this town is: the army and the seeders come sooner and in greater number (Tornado Time's level table)
    this.seedT = rnd(34, 42) - k * 4; this.chaserT = rnd(24, 30); this.rivalT = rnd(46, 56); this.tankT = 40; this.squadT = 30; this.extra = 0; this.seeded = 0; this.zapCd = 0; this.popT = 0; this.v = new THREE.Vector3();
    if (!document.getElementById('tt2foe-css')) { const s = document.createElement('style'); s.id = 'tt2foe-css'; s.textContent = CSS; document.head.appendChild(s); }
    for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(SP, M.spray); m.visible = false; m.userData.life = 0; this.scene.add(m); this.drops.push(m); }
    const P = this.P; for (let i = 0; i < 3 + Math.floor(k / 2); i++) this.spawnTank(P); for (let i = 0; i < 2 + k; i++) this.spawnSquad();
  }
  get ctl() { return this.be.ctl; }
  get P() { return this.be.ctl && this.be.ctl.tw; }
  rank() { const c = this.ctl; if (c && c.rankNow) return c.rankNow(); const s = this.P.size; return clamp(Math.floor((s - 0.5) / 2.5 * 5.99), 0, 5); }
  speed() { const c = this.ctl; if (c && c.speedNow) return c.speedNow(); const p = this.P; return p.speed * (1 + p.size * 0.15); }
  toast(t, ms = 2200) { if (this.be.tth) this.be.tth.banner(t, ms / 1000); else this.g.toast(t, ms); }
  // each enemy on the mini map: where, its icon, its colour
  eachDot(f) { for (const p of this.planes) f(p.g.position.x, p.g.position.z, '✈', '#9fd6ff'); if (this.chaser) f(this.chaser.x, this.chaser.z, '\u{1F4F7}', '#ffffff'); for (const t of this.tanks) f(t.x, t.z, '✖', '#ff5a3a'); for (const q of this.squads) f(q.x, q.z, '•', '#c8d48a'); if (this.rival && !this.rival.dead) f(this.rival.tw.x, this.rival.tw.z, '\u{1F32A}', '#ff9a3a'); }
  pts(n, x, y, z, label) { this.be.extra += n; this.be.hits.pop(x, y, z, label + ' +' + n); } // score, and the number floats up where it happened
  grow(m) { this.P.grow(m); const c = this.ctl; if (c) c.boostT = Math.max(c.boostT || 0, 2.2); } // feeding on an enemy: bigger, and a short speed boost
  shrink(m, x, z) { this.P.grow(-m); if (this.popT <= 0) { this.popT = this.o.craft ? 1.8 : 0.6; this.be.hits.pop(x ?? this.P.x, this.o.craft ? this.P.H : 40, z ?? this.P.z, this.o.hurt || '-SIZE', 'car'); } }
  bolt(x, y, z, from) { if (this.o.bolt) this.o.bolt(x, y, z); else this.D.strike(x, z, { from }); } // what strikes a tapped enemy: lightning, or the craft's own shot
  boom(x, y, z, s = 1) { sfx(s > 1.4 ? 'boomBig' : 'boom', x, y, z, { gain: Math.min(1, 0.6 + s * 0.3) }); const f = this.D.ctx.fire; f.burst(x, y, z, 12, 5 * s); f.burst(x + 3 * s, y, z - 2 * s, 8, 4 * s); f.dustCloud(x, z, 7 * s, 12 * s); this.D.shake(0.35 * s); }
  scr(x, y, z) { // the screen point of a world point, bent the way the world is
    const c = this.g.camera, r = { left: 0, top: 0, width: innerWidth, height: innerHeight }, /* (the canvas fills the window: no layout read for every enemy every frame) */ t = CURVE.c.value, v = this.v;
    v.set(x, y - CURVE.k.value * ((x - t.x) ** 2 + (z - t.y) ** 2), z).project(c);
    return { x: (v.x * 0.5 + 0.5) * r.width + r.left, y: (-v.y * 0.5 + 0.5) * r.height + r.top, vx: v.x, vy: v.y, on: v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.92, ok: v.z < 1, r };
  }
  mark(icon, cls = '') { const e = document.createElement('div'); e.className = 'tt2foe ' + cls; e.innerHTML = '<span class="i">' + icon + '</span><div class="a"><b>▲</b></div><div class="bar"><i></i></div>'; document.body.appendChild(e); this.els.push(e); return e; }
  unmark(e) { if (e) { e.remove(); const i = this.els.indexOf(e); if (i >= 0) this.els.splice(i, 1); } }
  // an arrow at the screen edge when it is off screen; on screen the marker hides (or, with bar, shows the progress bar over it)
  edge(e, x, y, z, bar) {
    const s = this.scr(x, y, z), W = s.r.width, H = s.r.height;
    if (s.on) { e.style.display = bar != null ? 'block' : 'none'; e.firstChild.style.display = 'none'; e.children[1].style.display = 'none'; e.children[2].style.display = bar != null ? 'block' : 'none'; if (bar != null) { e.children[2].firstChild.style.width = Math.round(bar * 100) + '%'; e.style.transform = 'translate(' + s.x + 'px,' + (s.y - 50) + 'px) translate(-50%,-50%)'; } return; }
    let vx = s.vx, vy = s.vy; if (!s.ok) { vx = -vx; vy = -vy; }
    const a = Math.atan2(vy, vx), k = 0.86 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), sx = s.r.left + (Math.cos(a) * k * 0.5 + 0.5) * W, sy = s.r.top + (-Math.sin(a) * k * 0.5 + 0.5) * H;
    e.style.display = 'block'; e.firstChild.style.display = 'block'; e.children[1].style.display = 'block'; e.children[2].style.display = 'none';
    e.children[1].style.transform = 'rotate(' + (Math.PI / 2 - a) + 'rad) translateY(-24px)'; e.style.transform = 'translate(' + clamp(sx, 24, innerWidth - 24) + 'px,' + clamp(sy, 90, innerHeight - 40) + 'px) translate(-50%,-50%)';
  }

  // ---------- roads: a vehicle follows the street grid toward a spot, turning at crossings
  roadPoint(dmin, dmax) {
    const B = this.g.city.bounds, P = this.P, pe = this.g.people;
    for (let i = 0; i < 90; i++) { const x = rnd(B.x0 + 30, B.x1 - 30), z = rnd(B.z0 + 30, B.z1 - 30), d = Math.hypot(x - P.x, z - P.z); if (d > dmin && d < dmax && pe.onRoad(x, z)) return [x, z]; }
    const a = rnd(0, 6.28), d = (dmin + dmax) / 2; return [clamp(P.x + Math.cos(a) * d, B.x0 + 30, B.x1 - 30), clamp(P.z + Math.sin(a) * d, B.z0 + 30, B.z1 - 30)];
  }
  drive(v, wx, wz, sp, dt) {
    const pe = this.g.people; v.tt = (v.tt || 0) - dt;
    if (v.tt <= 0) {
      v.tt = 0.25; const l = Math.hypot(wx - v.x, wz - v.z) || 1, ux = (wx - v.x) / l, uz = (wz - v.z) / l; let best = null, bs = -9;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!pe.onRoad(v.x + dx * 12, v.z + dz * 12)) continue; const s = dx * ux + dz * uz + (dx === v.dx && dz === v.dz ? 0.4 : 0) - (dx === -v.dx && dz === -v.dz ? 0.8 : 0); if (s > bs) { bs = s; best = [dx, dz]; } }
      v.free = !best; if (best) { v.dx = best[0]; v.dz = best[1]; }
    }
    if (v.free) { const l = Math.hypot(wx - v.x, wz - v.z) || 1; v.dx = (wx - v.x) / l; v.dz = (wz - v.z) / l; } // off the streets: straight across
    v.x += v.dx * sp * dt; v.z += v.dz * sp * dt; v.g.position.set(v.x, 0, v.z);
    const want = Math.atan2(v.dx, v.dz); let d = want - v.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); v.g.rotation.y += d * Math.min(1, dt * 5);
  }
  face(v, tx, tz, dt) { const want = Math.atan2(tx - v.x, tz - v.z); let d = want - v.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); v.g.rotation.y += d * Math.min(1, dt * 3); }

  // ---------- being pulled into the storm: a spiral up the funnel, then a bang
  pull(g, onDone) { const P = this.P; sfx('whoomph', g.position.x, g.position.y, g.position.z); this.pulled.push({ g, t: 0, a: Math.atan2(g.position.z - P.z, g.position.x - P.x), r: Math.max(6, Math.hypot(g.position.x - P.x, g.position.z - P.z)), y0: g.position.y, s0: g.scale.x, onDone }); }
  updatePulled(dt) {
    const P = this.P;
    for (let i = this.pulled.length - 1; i >= 0; i--) {
      const o = this.pulled[i]; o.t += dt; const k = Math.min(1, o.t / 1.4), a = o.a + k * 10, r = o.r * (1 - k * 0.8);
      o.g.position.set(P.x + Math.cos(a) * r, o.y0 + k * P.H * 0.5, P.z + Math.sin(a) * r); o.g.rotation.y += dt * 9; o.g.scale.setScalar(o.s0 * (1 - k * 0.6));
      if (k >= 1) { this.scene.remove(o.g); this.pulled.splice(i, 1); if (o.onDone) o.onDone(o.g.position); }
    }
  }

  // ---------- seeding planes
  spawnPlane() {
    const P = this.P, a = rnd(0, 6.28), g = makePlane(); g.rotation.order = 'YXZ'; g.position.set(P.x + Math.cos(a) * 400, rnd(50, 62), P.z + Math.sin(a) * 400); this.scene.add(g);
    const zone = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); zone.rotation.x = -Math.PI / 2; zone.renderOrder = 6; this.scene.add(zone);
    this.planes.push({ g, zone, arrow: this.mark('✈'), heading: Math.atan2(P.x - g.position.x, P.z - g.position.z), life: 26, cool: 0, near: false, spraying: false, warned: false });
    this.toast('CLOUD SEEDER!');
  }
  killPlane(pl) { this.scene.remove(pl.g, pl.zone); pl.zone.material.dispose(); this.unmark(pl.arrow); const i = this.planes.indexOf(pl); if (i >= 0) this.planes.splice(i, 1); }
  spray(pl) { const d = this.drops.find((m) => m.userData.life <= 0); if (!d) return; const sx = (Math.random() < 0.5 ? -1 : 1) * pl.g.userData.rackX; pl.g.localToWorld(d.position.set(sx, -1, 0)); d.userData.life = 2; d.userData.vy = -rnd(30, 45); d.visible = true; d.scale.setScalar(2.5); }
  zapPlane(pl) {
    if (pl.crash) return; this.D.strike(pl.g.position.x, pl.g.position.z, { from: pl.g.position.y + 20 });
    pl.crash = { vy: 4, roll: (Math.random() < 0.5 ? -1 : 1) * rnd(5, 8), smoke: 0, rz: 0 }; pl.spraying = false; pl.zone.visible = false; this.unmark(pl.arrow); pl.arrow = null;
    this.pts(250, pl.g.position.x, pl.g.position.y, pl.g.position.z, 'HIT!'); this.toast('PLANE HIT!');
  }
  updatePlanes(dt) {
    const P = this.P, rk = this.rank(); let sprayed = false;
    if (this.t > 70 && this.seedT > 12) this.seedT = 12;
    this.seedT -= dt; const maxUp = 1 + (this.t > 55 ? 1 : 0) + Math.floor(this.k / 2) + this.extra;
    if (this.seedT <= 0) { this.seedT = rnd(22, 28) - this.k * 2; if (this.planes.filter((p) => !p.crash).length < maxUp) this.spawnPlane(); }
    for (let i = this.planes.length - 1; i >= 0; i--) {
      const pl = this.planes[i], g = pl.g, p = g.position;
      if (pl.crash) { // zapped: it spins down, trailing smoke, and blows up where it lands
        const C = pl.crash; C.vy += 55 * dt; p.y -= C.vy * dt; p.x += Math.sin(pl.heading) * 28 * dt; p.z += Math.cos(pl.heading) * 28 * dt; C.rz += C.roll * dt; g.rotation.set(0.6, pl.heading, C.rz); for (const pr of g.userData.props) pr.rotation.z += dt * 40;
        C.smoke -= dt; if (C.smoke <= 0) { C.smoke = 0.12; this.D.ctx.fire.burst(p.x, p.y, p.z, 4, 3); }
        if (p.y <= 2) { this.boom(p.x, 2, p.z, 1.6); this.furrows.push({ x: p.x, z: p.z, dx: Math.sin(pl.heading), dz: Math.cos(pl.heading), i: 0, t: 0, n: 0, h: pl.heading }); this.pts(500, p.x, 20, p.z, 'PLANE DOWN'); this.grow(120); this.toast('PLANE DOWN!'); this.killPlane(pl); }
        continue;
      }
      pl.life -= dt; pl.cool -= dt;
      const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
      if (d < 110) pl.near = true; else if (pl.near) { pl.near = false; pl.cool = 6; } // a pass: it overshoots, then comes round again
      if (pl.life > 0 && pl.cool <= 0) { let dr = Math.atan2(dx, dz) - pl.heading; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); pl.heading += clamp(dr, -1, 1) * 0.5 * dt; }
      p.x += Math.sin(pl.heading) * 50 * dt; p.z += Math.cos(pl.heading) * 50 * dt; g.rotation.set(0, pl.heading, 0); for (const pr of g.userData.props) pr.rotation.z += dt * 40;
      const zr = 28 + P.reach * 1.1; pl.zone.position.set(p.x, 0.8, p.z); pl.zone.scale.setScalar(zr); pl.zone.visible = pl.life > 0; pl.zone.material.opacity = pl.spraying ? 0.5 + Math.sin(this.t * 12) * 0.15 : 0.22;
      if (pl.arrow) this.edge(pl.arrow, p.x, p.y, p.z);
      if (rk >= 3 && pl.life > 0 && d < P.radiusAt(p.y) + 12) { // a big storm swallows a low plane
        this.pts(500, p.x, p.y, p.z, 'PLANE DOWN'); this.grow(150); this.toast('PLANE DOWN!'); this.D.shake(0.4); const gg = g; this.scene.remove(pl.zone); this.unmark(pl.arrow); this.planes.splice(i, 1); this.pull(gg, (q) => this.boom(q.x, q.y, q.z, 1)); continue;
      }
      pl.spraying = pl.life > 0 && pl.cool <= 0 && d < zr;
      if (pl.spraying) { sprayed = true; if (Math.random() < dt * 16) this.spray(pl); if (!pl.warned) { pl.warned = true; this.be.hits.pop(p.x, p.y, p.z, 'INCOMING!', 'car'); } } else if (d > 150) pl.warned = false;
      const rv = this.rival; if (rv && !rv.out && pl.life > 0 && Math.hypot(rv.tw.x - p.x, rv.tw.z - p.z) < zr) { rv.cut += 0.22 * dt; if (!pl.spraying && Math.random() < dt * 16) this.spray(pl); } // over the rogue twister: seeded just the same
      if (pl.life <= 0 && d > 520) this.killPlane(pl);
    }
    if (sprayed) this.seeded = 1.5; // the seed sticks: it keeps shrinking the storm a moment after a pass
    if (this.seeded > 0) this.shrink(this.P.massTarget * 0.025 * dt);
    this.seeded -= dt;
    for (const m of this.drops) { if (m.userData.life <= 0) continue; m.userData.life -= dt; m.position.y += m.userData.vy * dt; m.scale.multiplyScalar(1 + dt * 0.8); if (m.userData.life <= 0 || m.position.y < 1) { m.userData.life = 0; m.visible = false; } }
  }

  // a shot-down plane ploughs on through the town: a line of fire and wreckage along its heading, six steps of 13
  updateFurrows(dt) {
    const c = this.g.city;
    for (let i = this.furrows.length - 1; i >= 0; i--) {
      const f = this.furrows[i]; f.t -= dt; if (f.t > 0) continue; f.t = 0.09; f.i++;
      const x = f.x + f.dx * f.i * 13, z = f.z + f.dz * f.i * 13; this.boom(x, 2, z, 0.9); this.D.ctx.fire.burst(x, 3, z, 10, 5);
      c.buildingsNear(x, z, 13, (k, d, b) => { if (f.n < 7 && !c.dead[k] && b.top - b.baseY < 70) { f.n++; this.D.destroyBuilding(k, 'collapse', { dir: f.h }); } });
      if (f.i >= 6) { if (f.n) this.be.hits.pop(x, 14, z, 'FURROW! ' + f.n + ' DOWN', 'car'); this.furrows.splice(i, 1); }
    }
  }

  // ---------- soldiers: squads of three on the streets, rifles up at the storm (Tornado Time's army). Their fire stings a
  // little; the storm passing over them, or a bolt, takes the whole squad
  spawnSquad() {
    const [x, z] = this.roadPoint(160, 440), g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const m = makeSoldier(); m.position.set((i - 1) * 3.4, 0, (i % 2) * 2.6 - 1.3); g.add(m); }
    g.position.set(x, 0, z); this.scene.add(g); this.squads.push({ g, x, z, dx: 1, dz: 0, cd: rnd(1, 2.5) });
  }
  killSquad(q) { this.scene.remove(q.g); const i = this.squads.indexOf(q); if (i >= 0) this.squads.splice(i, 1); }
  zapSquad(q) { this.bolt(q.x, 2, q.z, 70); this.boom(q.x, 2, q.z, 0.8); this.pts(120, q.x, 8, q.z, 'SQUAD'); this.killSquad(q); }
  updateSquads(dt) {
    const P = this.P;
    this.squadT -= dt; if (this.squadT <= 0) { this.squadT = 26; if (this.squads.length < 2 + this.k) this.spawnSquad(); }
    for (let i = this.squads.length - 1; i >= 0; i--) {
      const q = this.squads[i], dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz), near = 60 + P.reach * 1.6;
      if (d < P.reach * 1.05 + 5) { this.pts(this.o.craft ? 180 : 120, q.x, 8, q.z, this.o.craft ? 'SQUAD BEAMED' : 'SOLDIERS'); this.grow(30); this.squads.splice(i, 1); this.pull(q.g, null); continue; }
      if (d > near) this.drive(q, P.x, P.z, 9, dt); else { q.g.position.set(q.x, 0, q.z); this.face(q, P.x, P.z, dt); }
      q.cd -= dt; if (d < near + 40 && q.cd <= 0) { q.cd = rnd(0.5, 0.9); this.shoot(q); }
    }
  }
  shoot(q) { // a tracer from one of the three, straight at the funnel
    const P = this.P, m = new THREE.Mesh(BX, M.tracer), from = new THREE.Vector3(q.x + rnd(-3, 3), 2.4, q.z + rnd(-2, 2)), to = new THREE.Vector3(P.x + rnd(-4, 4), this.o.craft ? P.H + rnd(-2, 2) : rnd(5, 16), P.z + rnd(-4, 4)), T = from.distanceTo(to) / 150;
    m.scale.set(0.25, 0.25, 3.2); m.position.copy(from); m.lookAt(to); this.scene.add(m); this.shots.push({ m, vel: to.clone().sub(from).divideScalar(T), life: T, b: true }); sfx('shot', from.x, from.y, from.z, { gain: 0.7 });
  }

  // ---------- the storm chaser
  spawnChaser() {
    const [x, z] = this.roadPoint(260, 420), g = makeChaser(); g.position.set(x, 0, z); this.scene.add(g);
    this.chaser = { g, x, z, dx: 1, dz: 0, mode: 'approach', shots: 0, fleeT: 0, flashT: 0, arrow: this.mark('📷') }; this.toast('STORM CHASER!');
  }
  removeChaser() { const c = this.chaser; if (!c) return; if (c.g) this.scene.remove(c.g); this.unmark(c.arrow); this.chaser = null; this.chaserT = rnd(32, 46); }
  zapChaser() {
    const c = this.chaser, p = c.g.position; this.D.strike(p.x, p.z, { from: 70 }); this.boom(p.x, 2, p.z, 1.3); this.pts(600, p.x, 10, p.z, 'CHASER ZAPPED'); this.grow(80); this.toast('CHASER DOWN!'); this.removeChaser();
  }
  updateChaser(dt) {
    const P = this.P;
    if (!this.chaser) { this.chaserT -= dt; if (this.chaserT <= 0) this.spawnChaser(); return; }
    const c = this.chaser, g = c.g, dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz), sp = this.speed(), u = g.userData;
    if (d < P.reach * 1.1 + 8) { const q = c.g.position; this.pts(800, q.x, 10, q.z, 'CHASER CAUGHT'); this.grow(100); this.toast('CHASER CAUGHT!'); u.fm.opacity = 0; this.pull(g, (p2) => this.boom(p2.x, p2.y, p2.z, 1)); c.g = null; this.removeChaser(); return; }
    let bar = null;
    if (c.mode === 'approach') { // drive in along the streets until close enough for a good picture
      if (d < 40 + P.reach * 3 && d > P.reach * 1.2 + 20) c.mode = 'shoot'; else this.drive(c, P.x, P.z, sp * 0.9, dt);
    } else if (c.mode === 'shoot') { // parked, snapping away; bolts early if the storm comes right at it
      this.face(c, P.x, P.z, dt); c.shots += dt; c.flashT -= dt; if (c.flashT <= 0) { c.flashT = rnd(0.35, 0.65); u.fm.opacity = 1; if (Math.random() < 0.5) this.be.hits.pop(c.x, 12, c.z, 'SNAP!', 'car'); }
      bar = c.shots / 3; if (c.shots >= 3 || d < P.reach * 1.1 + 28) { c.mode = 'flee'; this.toast(c.shots >= 3 ? 'GOT THE SHOT! CATCH IT!' : 'CHASER BOLTING!'); }
    } else { // race off along the streets, a touch faster than the storm
      c.fleeT += dt; this.drive(c, c.x + dx * 10, c.z + dz * 10, sp * 1.15, dt);
      if (c.fleeT > 4 && d > 230 + 40 * P.size) { if (c.shots >= 1.5) { this.extra++; this.toast('IT GOT AWAY! +1 SEEDER', 2800); this.seedT = Math.min(this.seedT, 2); } else this.toast('CHASER LEFT'); this.removeChaser(); return; }
    }
    u.fm.opacity = Math.max(0, u.fm.opacity - dt * 6); u.mast.rotation.y += dt * 4;
    this.edge(c.arrow, c.x, 8, c.z, bar);
  }

  // ---------- tanks
  spawnTank(P) {
    const [x, z] = this.roadPoint(220, 520), g = makeTank(); g.position.set(x, 0, z); this.scene.add(g); this.tanks.push({ g, x, z, dx: 1, dz: 0, cd: rnd(2, 4), arrow: this.mark('▲') });
  }
  killTank(t) { this.scene.remove(t.g); this.unmark(t.arrow); const i = this.tanks.indexOf(t); if (i >= 0) this.tanks.splice(i, 1); }
  zapTank(t) { this.bolt(t.x, 3, t.z, 70); this.boom(t.x, 2, t.z, 1); this.pts(150, t.x, 8, t.z, 'TANK'); this.killTank(t); }
  updateTanks(dt) {
    const P = this.P, rk = this.rank();
    this.tankT -= dt; if (this.tankT <= 0) { this.tankT = 30; if (this.tanks.length < 4 + Math.floor(this.k / 2)) this.spawnTank(P); }
    for (let i = this.tanks.length - 1; i >= 0; i--) {
      const t = this.tanks[i], dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz), near = 100 + P.reach * 1.5;
      if (rk >= 2 && d < P.reach * 1.1 + 8) { this.pts(200, t.x, 8, t.z, 'TANK'); this.grow(60); this.toast(this.o.craft ? 'TANK BEAMED UP!' : 'TANK SUCKED UP!'); this.tanks.splice(i, 1); this.unmark(t.arrow); this.pull(t.g, (q) => this.boom(q.x, q.y, q.z, 0.8)); continue; }
      if (d > near) this.drive(t, P.x, P.z, 14, dt); else if (d < near - 45) this.drive(t, t.x + dx * 10, t.z + dz * 10, 14, dt); else t.g.position.set(t.x, 0, t.z);
      const tur = t.g.userData.tur; let w = Math.atan2(P.x - t.x, P.z - t.z) - t.g.rotation.y - tur.rotation.y; w = Math.atan2(Math.sin(w), Math.cos(w)); tur.rotation.y += w * Math.min(1, dt * 4);
      t.cd -= dt; if (d < 150 + P.reach * 2 && t.cd <= 0) { t.cd = rnd(2, 3.5); this.fire(t); }
      this.edge(t.arrow, t.x, 6, t.z);
    }
    for (let i = this.shots.length - 1; i >= 0; i--) { // shells fly at the storm and shrink it a little
      const s = this.shots[i]; s.life -= dt; s.m.position.addScaledVector(s.vel, dt); if (!s.b) s.vel.y -= 14 * dt;
      if (s.life <= 0 && s.b) { if (Math.hypot(s.m.position.x - P.x, s.m.position.z - P.z) < P.reach * 2.5) this.shrink(3, s.m.position.x, s.m.position.z); this.scene.remove(s.m); this.shots.splice(i, 1); continue; }
      if (s.life <= 0) { const q = s.m.position; this.D.ctx.fire.burst(q.x, q.y, q.z, 5, 3); sfx('boom', q.x, q.y, q.z, { gain: 0.5, rate: 1.3 }); if (Math.hypot(q.x - P.x, q.z - P.z) < P.reach * 2.5) this.shrink(22, q.x, q.z); this.scene.remove(s.m); this.shots.splice(i, 1); }
    }
  }
  fire(t) {
    const P = this.P, tur = t.g.userData.tur, m = new THREE.Mesh(SP, M.shell), from = new THREE.Vector3(); t.g.userData.muzzle.getWorldPosition(from); m.scale.setScalar(1.6); m.position.copy(from); this.scene.add(m);
    const to = new THREE.Vector3(P.x + rnd(-6, 6), this.o.craft ? P.H : rnd(6, P.H * 0.3), P.z + rnd(-6, 6)), T = from.distanceTo(to) / 90, vel = to.clone().sub(from).divideScalar(T); vel.y += 7 * T; // a gentle arc
    this.shots.push({ m, vel, life: T }); this.D.ctx.fire.burst(from.x, from.y, from.z, 3, 2); sfx('rifle', from.x, from.y, from.z, { gain: 1, rate: 0.55 });
  }

  // ---------- the rival twister
  spawnRival() {
    const P = this.P, B = this.g.city.bounds; let x = P.x, z = P.z;
    for (let k = 0; k < 30; k++) { const a = rnd(0, 6.28), d = rnd(240, 340), px = P.x + Math.cos(a) * d, pz = P.z + Math.sin(a) * d; if (px > B.x0 + 80 && px < B.x1 - 80 && pz > B.z0 + 80 && pz < B.z1 - 80) { x = px; z = pz; break; } }
    if (x === P.x) { x = (B.x0 + B.x1) / 2; z = (B.z0 + B.z1) / 2; }
    const s0 = clamp(P.size * rnd(0.8, 1.15), 0.6, 3), tw = new Twister(this.D, x, z, { size: s0, life: 50, speed: 14 }), rv = { tw, s0, cut: 0, stun: 0, immune: 0, biteT: 0, clash: 0, hold: 0, out: false, dead: false, arrow: this.mark('🌪️'), tag: this.mark('', 'tag') };
    rv.tag.firstChild.style.fontSize = '12px'; this.rival = rv;
    // Tornado Time's own rogue twister drawn over it (the town's twister underneath does the wrecking, unseen), its buildings torn up the same way
    const st = this.ctl && this.ctl.storm; if (st) { rv.look = st.extra(ROGUE); const lt = rv.look.userData.twister; for (const m of [tw.inner, tw.outer, tw.cloud, tw.dust, tw.junk]) if (m) m.visible = false; tw.boltT = 1e9; tw.onTear = (shell, b) => st.tear(shell, b, lt); }
    const place = () => { if (rv.look) { rv.look.position.set(tw.x, 0, tw.z); rv.look.scale.setScalar(S0 * K * Math.max(0.001, visOf(tw.size))); rv.look.visible = tw.phase !== 'gone'; } };
    this.D.list.push({ type: 'rival', get alive() { return tw.alive && !rv.dead; }, update: (h) => tw.update(h), sync: (dt, t) => { tw.sync(dt, t); place(); }, dispose: () => { if (!rv.freed) { rv.freed = true; tw.dispose(); if (rv.look && st) st.drop(rv.look); } }, poi: () => (tw.phase === 'gone' ? null : { x: tw.x, z: tw.z, danger: tw.reach * 2.8, range: 340 }) });
    this.toast('ROGUE TWISTER!');
  }
  endRival() { const rv = this.rival; if (!rv) return; rv.dead = true; if (rv.look && this.ctl && this.ctl.storm) { this.ctl.storm.drop(rv.look); rv.look = null; } this.unmark(rv.arrow); this.unmark(rv.tag); this.rival = null; this.rivalT = rnd(28, 40); }
  zapRival() {
    const rv = this.rival, tw = rv.tw; this.D.strike(tw.x, tw.z, { from: tw.H * 0.9 });
    if (rv.immune > 0) { this.be.hits.pop(tw.x, 50, tw.z, 'NO EFFECT YET', 'car'); return; }
    rv.immune = 2.4; rv.stun = 1.4; rv.cut += 0.22; this.pts(100, tw.x, 40, tw.z, 'SHRUNK!');
  }
  updateRival(dt) {
    if (!this.rival) { this.rivalT -= dt; if (this.rivalT <= 0) this.spawnRival(); return; }
    const rv = this.rival, tw = rv.tw, P = this.P, B = this.g.city.bounds;
    if (!tw.alive) { this.endRival(); return; }
    if (rv.out) { // drawn into your storm
      tw.x += (P.x - tw.x) * Math.min(1, dt * 3); tw.z += (P.z - tw.z) * Math.min(1, dt * 3); tw.vort.x = tw.x; tw.vort.z = tw.z; tw.size *= Math.max(0, 1 - dt * 2.5); tw.applySize();
      if (tw.size < 0.12) { tw.phase = 'gone'; tw.vort.alive = false; this.endRival(); } return;
    }
    rv.stun -= dt; rv.immune -= dt; rv.biteT -= dt; rv.clash -= dt; rv.hold = Math.max(0, rv.hold - dt * 0.4);
    const sz = Math.max(0.4, rv.s0 - rv.cut); if (Math.abs(sz - tw.size) > 0.004) { tw.size += (sz - tw.size) * Math.min(1, dt * 3); tw.applySize(); }
    const dx = P.x - tw.x, dz = P.z - tw.z, d = Math.hypot(dx, dz) || 1, ratio = tw.size / P.size, big = ratio > 1.1, small = ratio < 0.92, sp = this.speed();
    const inside = tw.x > B.x0 + 70 && tw.x < B.x1 - 70 && tw.z > B.z0 + 70 && tw.z < B.z1 - 70;
    tw.speed = rv.stun > 0 ? 0.01 : 14 + tw.size * 2;
    if (rv.stun <= 0 && inside) { // bigger and close: it hunts you; smaller and close: it runs
      if (big && d < 320) { tw.heading = Math.atan2(dz, dx); tw.speed = sp * 0.8; } else if (small && d < 260) { tw.heading = Math.atan2(-dz, -dx); tw.speed = sp * 0.72; }
    }
    const hit = tw.onGround && P.onGround && d < (P.reach + tw.reach) * 0.7;
    if (hit) {
      const mx = (P.x + tw.x) / 2, mz = (P.z + tw.z) / 2;
      if (small) { // swallowed
        rv.out = true; this.pts(1500, tw.x, 50, tw.z, 'TWISTER DOWN'); this.grow(250); this.toast('TWISTER DOWN!', 2600); this.D.shake(0.8); this.D.strike(mx, mz, { from: P.H });
      } else if (rv.stun <= 0 && big) { // it hurts: your size drains, and it shoves you off
        this.shrink(P.massTarget * 0.03 * dt, P.x, P.z); P.x -= dx / d * 40 * dt; P.z -= dz / d * 40 * dt; rv.hold += dt;
        if (rv.biteT <= 0) { rv.biteT = 0.45; this.shrink(P.massTarget * 0.012, P.x, P.z); this.D.shake(0.35); if (rv.hold > 1 && !rv.warn) { rv.warn = true; this.toast('IT IS ABSORBING YOU! GET AWAY', 2000); } }
        if (rv.hold >= 3) { rv.hold = 0; rv.warn = false; this.D.strike(mx, mz, { from: P.H }); this.D.shake(1); this.toast('ABSORBED!', 2600); this.be.lose('ABSORBED!'); return; }
      } else if (rv.stun <= 0 && rv.clash <= 0) { // an even match: both thrown back
        rv.clash = 0.9; P.x -= dx / d * 40; P.z -= dz / d * 40; tw.x += dx / d * 40; tw.z += dz / d * 40; this.shrink(P.massTarget * 0.008); rv.cut += 0.05; this.D.shake(0.5); this.toast('EVEN MATCH! STRIKE IT', 1600);
      }
    } else rv.warn = false;
    this.edge(rv.arrow, tw.x, 30, tw.z);
    const s = this.scr(tw.x, tw.H * 0.8, tw.z), tg = rv.tag; tg.firstChild.textContent = small ? 'SMALLER: EAT IT' : big ? 'BIGGER: KEEP AWAY' : 'EVEN: STRIKE IT'; tg.style.color = small ? '#7dff3a' : big ? '#ff5a5a' : '#ffd24a';
    tg.children[1].style.display = 'none'; tg.children[2].style.display = 'none'; tg.style.display = s.on ? 'block' : 'none'; if (s.on) tg.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px) translate(-50%,-100%)';
  }

  // ---------- the loop, and taps
  update(dt) {
    if (!dt || !this.P || !this.P.alive) return;
    this.t += dt; this.zapCd -= dt; this.popT -= dt;
    if (!this.o.craft) { this.updatePlanes(dt); this.updateFurrows(dt); this.updateChaser(dt); }
    this.updateTanks(dt); this.updateSquads(dt); if (!this.o.craft) this.updateRival(dt); this.updatePulled(dt);
  }
  // a tap on an enemy zaps it instead of moving the storm. Returns true if it hit one
  tap(cx, cy) {
    if (!this.P) return false;
    const near = (x, y, z, r) => { const s = this.scr(x, y, z); return s.ok && Math.hypot(s.x - cx, s.y - cy) < r; };
    let what = null;
    for (const pl of this.planes) if (!pl.crash && pl.life > 0 && near(pl.g.position.x, pl.g.position.y, pl.g.position.z, 64)) { what = () => this.zapPlane(pl); break; }
    const c = this.chaser; if (!what && c && c.g && near(c.x, 4, c.z, 58)) what = () => this.zapChaser();
    if (!what) for (const t of this.tanks) if (near(t.x, 4, t.z, 54)) { what = () => this.zapTank(t); break; }
    if (!what) for (const q of this.squads) if (near(q.x, 3, q.z, 46)) { what = () => this.zapSquad(q); break; }
    const rv = this.rival; if (!what && rv && !rv.out && (near(rv.tw.x, rv.tw.H * 0.25, rv.tw.z, 60) || near(rv.tw.x, rv.tw.H * 0.6, rv.tw.z, 70))) what = () => { const eat = rv.tw.size / this.P.size < 0.92; this.zapRival(); if (eat && this.ctl) { this.ctl.goal = [rv.tw.x, rv.tw.z]; this.ctl.k = 1; } }; // a twister small enough to swallow: strike it, then chase it
    if (!what) return false;
    if (this.zapCd <= 0) { this.zapCd = 0.45; what(); }
    return true;
  }
  dispose() {
    for (const pl of this.planes.slice()) this.killPlane(pl);
    if (this.chaser) { this.removeChaser(); }
    for (const t of this.tanks.slice()) this.killTank(t);
    for (const q of this.squads.slice()) this.killSquad(q); this.furrows.length = 0;
    for (const o of this.pulled) this.scene.remove(o.g); this.pulled.length = 0;
    for (const s of this.shots) this.scene.remove(s.m); this.shots.length = 0;
    for (const m of this.drops) this.scene.remove(m); this.drops.length = 0;
    if (this.rival) this.endRival();
    for (const e of this.els.slice()) this.unmark(e);
  }
}
