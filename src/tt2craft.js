// Tornado Time 2: a craft the player flies over the town (the saucer of Beam 'Em Up, the gunship of Zombie Air Raid). It is
// steered exactly as the storm is (tt2.js STICK: drag anywhere for a floating stick, a tap flies it there), stays above the
// roofs, and is watched from Tornado Time's iso camera. To the round's HUD (tt2ui.js) and to the army (tt2foes.js) it looks
// like the storm does: this.tw has the storm's x, z, reach and grow(), so shells and bullets that would shrink a storm drain
// the craft instead (hurt), and this.face tells the HUD what its badge, bar and pills say.
import * as THREE from 'three';
import { STICK } from './tt2.js';
import { roofTop } from './tripod.js';
import { K } from './tt2storm.js';

const ISO = new THREE.Vector3(Math.sin(Math.PI / 4) * Math.cos(0.72), Math.sin(0.72), Math.cos(Math.PI / 4) * Math.cos(0.72)).normalize(), _v = new THREE.Vector3();
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (a, b) => a + Math.random() * (b - a);
// how big this town is, 0 (a hamlet of 300 buildings or fewer) to 1 (the big city): the rounds ask more, on a longer clock, as it goes up
export const townSize = (city) => clamp((city.buildings.length - 300) / 1700, 0, 1);
const wrap = (o) => ({ type: 'player', get alive() { return o.alive !== false; }, update: (h) => o.update(h), sync: (dt, t) => o.sync && o.sync(dt, t), dispose: () => o.dispose && o.dispose(), poi: (x, z) => o.poi && o.poi(x, z) });

export class Craft {
  // o: { alt: how high over the street it flies, speed, reach: its footprint on the ground, view: how much town the camera shows, dmg: what one unit of the army's fire costs it }
  constructor(be, x, z, o) {
    this.be = be; this.D = be.D; this.x = x; this.z = z; this.y = o.alt + 20; this.alt = o.alt; this.speed = o.speed; this.reach = o.reach; this.view = o.view || 10; this.dmg = o.dmg || 0.35;
    this.vx = 0; this.vz = 0; this.hdg = 0; this.moveTo = null; this.shown = 1; this.played = 0; this.zoom = 1; this.boostT = 0; this.gone = false;
    const me = this; // the storm's shape, for the HUD's map and the army's aim
    this.tw = { get x() { return me.x; }, set x(v) { me.x = v; }, get z() { return me.z; }, set z(v) { me.z = v; }, get reach() { return me.reach; }, get H() { return me.y; }, get maxH() { return 1e9; }, size: 1, alive: true, onGround: true, massTarget: 2500, grow: (m) => me.hurt(-m * me.dmg), radiusAt: () => me.reach };
    this.camT = new THREE.Vector3(x, 0, z); this.cam0 = true;
    be.D.list.push(wrap(this));
  }
  get alive() { return !this.gone; }
  rankNow() { return 0; }
  speedNow() { return this.speed * (this.boostT > 0 ? 1.4 : 1); }
  hurt() {} // (its own: energy, armour)
  // a tap (tt2.js: moved under 10 px, under 300 ms): on an enemy it strikes it; anywhere else it is the craft's own tap
  down(x, z) { this.tapAt = [x, z]; this.tapT = performance.now(); }
  move() {}
  up() {
    const sp = this.be.lastUp; this.be.lastUp = null; const p = this.tapAt; this.tapAt = null;
    if (!p || STICK.moved >= 10 || performance.now() - this.tapT > 300) return;
    if (sp && this.be.foes && this.be.foes.tap(sp.x, sp.y)) return;
    this.tap(p[0], p[1]);
  }
  tap(x, z) { this.moveTo = [x, z]; }
  // the stick, or the place tapped; over the roofs, never through them. Returns how fast it is going (0 to 1)
  fly(h) {
    const cam = this.be.g.camera, B = this.D.ctx.city.bounds, sp = this.speedNow(); this.played += h; this.boostT = Math.max(0, this.boostT - h);
    let sx = 0, sy = 0; if (STICK.on && STICK.moved >= 10) { const m = Math.min(1, STICK.m); sx = STICK.x * m; sy = STICK.y * m; }
    const mag = Math.min(1, Math.hypot(sx, sy)); let wx = 0, wz = 0;
    if (mag > 0.05) { this.moveTo = null; cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, rl = Math.hypot(e[0], e[2]) || 1, ul = Math.hypot(e[4], e[6]) || 1, dx = e[0] / rl * sx - e[4] / ul * sy, dz = e[2] / rl * sx - e[6] / ul * sy, l = Math.hypot(dx, dz) || 1; wx = dx / l * sp * mag; wz = dz / l * sp * mag; }
    else if (this.moveTo) { const dx = this.moveTo[0] - this.x, dz = this.moveTo[1] - this.z, dl = Math.hypot(dx, dz); if (dl < 0.6 * K) this.moveTo = null; else { const v = Math.min(sp, dl * 2.2); wx = dx / dl * v; wz = dz / dl * v; } }
    const f = Math.min(1, h * 5); this.vx += (wx - this.vx) * f; this.vz += (wz - this.vz) * f; // a little weight: it leans into a turn and coasts out of one
    this.x = clamp(this.x + this.vx * h, B.x0, B.x1); this.z = clamp(this.z + this.vz * h, B.z0, B.z1);
    const v = Math.hypot(this.vx, this.vz); if (v > 1) { let d = Math.atan2(this.vx, this.vz) - this.hdg; d = Math.atan2(Math.sin(d), Math.cos(d)); this.hdg += d * Math.min(1, h * 6); }
    this.y += (Math.max(this.alt, roofTop(this.D.ctx.city, this.x + this.vx * 0.5, this.z + this.vz * 0.5, this.reach + 4).top + 8) - this.y) * Math.min(1, h * 2);
    return v / sp;
  }
  // Tornado Time's iso view, following the craft (a point part way up to it, so a high flier stays in the frame with the street under it)
  camera(dt) {
    const g = this.be.g, cam = g.camera, ctr = g.controls, a = innerWidth / innerHeight, half = (a < 1 ? this.view / a * 0.8 : this.view) * (this.be.tth ? this.be.tth.zoom : this.zoom) * K;
    const dist = half / Math.tan(cam.fov * Math.PI / 360); g.shadowSpan = Math.max(60, half * 1.7);
    this.camT.lerp(_v.set(this.x + this.vx * 0.35, this.y * 0.7, this.z + this.vz * 0.35), this.cam0 ? 1 : Math.min(1, dt * 3)); this.cam0 = false;
    ctr.enabled = false; ctr.minDistance = 10; ctr.maxDistance = 5000; ctr.minPolarAngle = 0; ctr.maxPolarAngle = 1.5;
    ctr.target.copy(this.camT); cam.position.copy(this.camT).addScaledVector(ISO, dist); cam.lookAt(this.camT);
  }
  poi() { return { x: this.x, z: this.z, danger: this.reach * 2, range: 300 }; }
  follow() { return null; } // (the camera is set in camera())
  finish() { this.done = true; } // (it stays in the sky behind the end screen; shot down, it is gone: this.gone)
}

// a beam of light between two points for a moment (a ray, a tracer): one pool for the craft, cleared with it
export class Rays {
  constructor(scene, color, w = 0.18) { this.scene = scene; this.list = []; this.geo = new THREE.CylinderGeometry(w, w, 1, 5, 1, true).translate(0, 0.5, 0); this.mat = new THREE.MeshBasicMaterial({ color, fog: false }); this.up = new THREE.Vector3(0, 1, 0); this.a = new THREE.Vector3(); }
  shot(x0, y0, z0, x1, y1, z1, t = 0.16) { const m = new THREE.Mesh(this.geo, this.mat), d = this.a.set(x1 - x0, y1 - y0, z1 - z0), l = d.length() || 1; m.position.set(x0, y0, z0); m.quaternion.setFromUnitVectors(this.up, d.divideScalar(l)); m.scale.set(1, l, 1); m.frustumCulled = false; this.scene.add(m); this.list.push({ m, t }); }
  update(h) { for (let i = this.list.length - 1; i >= 0; i--) { const l = this.list[i]; if ((l.t -= h) <= 0) { this.scene.remove(l.m); this.list.splice(i, 1); } } }
  dispose() { for (const l of this.list) this.scene.remove(l.m); this.list.length = 0; this.geo.dispose(); this.mat.dispose(); }
}
