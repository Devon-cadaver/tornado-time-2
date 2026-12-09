// Be The Disaster: pick a disaster and be it for a minute and a half. One finger
// drives it (two fingers pan and zoom): steer a tornado, fly an alien saucer,
// pull a tsunami through the streets, pour lava, tear a fault line across the
// city, open sinkholes, or call down meteors. Everything destroyed scores.
import * as THREE from 'three';
import { Twister } from './twister.js';
import { skinKey } from './tt2skins.js';
import { Storm, K, S0, MAX_S, rankOf, visOf } from './tt2storm.js';
// who the storm can pull off their feet from a distance: people out and about (not indoors, on roofs, in cars or already flying)
const FREE = new Uint8Array(32); for (const s of [ST.WALK, ST.IDLE, ST.FLEE, ST.RETURN, ST.SEEK, ST.COP, ST.FIREMAN, ST.FILM, ST.PRAY, ST.GO]) FREE[s] = 1;
import { STICK } from './tt2.js';
import { TTHud } from './tt2ui.js';
import { Splash } from './water.js';
import { LavaField } from './volcano.js';
import { Hole, swallow } from './impact.js';
import { saucerMesh, beamMesh } from './aliens.js';
import { ST, KIND } from './people.js';
import { roofTop } from './tripod.js';
import { Gauge, SIZED } from './gauge.js';
import { PLACES, PATH, placeKey, travel } from './places.js';
import { SEE } from './see.js';
import { Hits } from './hits.js';
import { Chain } from './chain.js';
import { Targets } from './targets.js';
import { Mix, EXTRA } from './mix.js';
import { Foes } from './tt2foes.js';
import { BeamCtl } from './tt2beam.js';
import { AirCtl } from './tt2air.js';
const SEE_KINDS = new Set(['saucer', 'tripod', 'zombies', 'riot', 'villains', 'kaiju', 'worm']); // see-through helps: someone in the streets to keep in sight
import { ZombiesCtl, RiotCtl, FloodCtl, VolcanoCtl, DustCtl, BlizzardCtl, SolarCtl, NukeCtl, ReactorCtl, RoamingHoleCtl, TripodCtl, VillainsCtl, WormCtl, KaijuCtl } from './be-more.js';

const RUN = 120; // arcade length: short runs, one tap to go again (was 180)
// ranks against the town's goal (30 a building), so a hamlet and the city rank alike (playtests: fixed scores made the small towns all S and Metro all C)
const RANKS = [[0, 'F'], [0.25, 'D'], [0.6, 'C'], [1, 'B'], [1.6, 'A'], [2.5, 'S']];
export const BE = {
  tornado: { name: 'Tornado', k: 0.9, hint: 'Put a finger down and push to steer. Feed it to grow from EF0 to EF5' },
  sinkhole: { name: 'Sinkhole', k: 0.6, hint: 'Hold to size a sinkhole (up to ten blocks wide), let go and the ground gives way' },
  zombies: { name: 'Zombie outbreak', k: 7, zom: true, hint: 'Tap to bite someone. Hold and drag and the horde follows your finger' },
  riot: { name: 'Riot', k: 15.5, hint: 'Drag to lead the mob. It smashes and burns wherever you take it, and grows' },
  quake: { name: 'Earthquake', k: 0.6, hint: 'Drag across the city to tear a fault line through it' },
  flood: { name: 'Flood', k: 1.15, hint: 'Hold to make it pour: the water rises while you hold and drains when you let go' },
  meteor: { name: 'Meteor shower', k: 0.3, hint: 'Hold to size the rock, from a fireball to a planet killer. Let go and it comes down there' },
  lava: { name: 'Lava', k: 2.6, hint: 'Drag to pour lava. It runs down the streets and swallows what it touches' },
  haboob: { name: 'Dust storm', k: 0.9, hint: 'Drag to pull the wall of dust through the streets. It lifts cars and people' },
  coldwave: { name: 'Blizzard', k: 7, hint: 'Drag to steer a freezing blizzard. Everyone it catches freezes solid' },
  tsunami: { name: 'Tsunami', k: 0.5, hint: 'Drag to pull the wave. The water surges toward your finger' },
  saucer: { name: 'Alien saucer', k: 4.2, hint: 'Drag to fly and blast the streets. Hold still over a crowd to beam them up' },
  solar: { name: 'Solar flare', k: 1.25, hint: 'Hold to charge a flare, let go to strike. The longer you hold, the wider it hits' },
  tripod: { name: 'Alien tripod', k: 8.2, hint: 'Drag to walk it. Hold under it to beam people up. Tap to sweep the heat ray' },
  volcano: { name: 'Volcano', k: 1.9, hint: 'Hold to size the volcano and let go where it bursts out. Then hold anywhere to rain lava bombs there' },
  blackhole: { name: 'Black hole', k: 1.55, hint: 'Drag to move the black hole. It grows with everything it swallows' },
  nuclear: { name: 'Nuclear strike', k: 0.16, hint: 'Hold to set the yield, let go to launch. Three warheads, another every 30 seconds' },
  meltdown: { name: 'Meltdown', k: 4.5, zom: true, hint: 'Hold to overload the reactor until it blows, then drag to steer the fallout over the city' },
  worm: { name: 'Giant worm', k: 2.4, hint: 'Drag to steer it under the streets. Let go and it bursts out of the ground there' },
  kaiju: { name: 'Kaiju', k: 4.8, hint: 'Drag to walk it. Tap a car to throw it, tap people to send a tentacle, tap a building to swipe it, tap open ground to roar' },
  // Tornado Time 2's other two games (arcade: the key of their own road of towns in the profile; song: what plays first)
  beam: { name: "Beam 'Em Up!", k: 1, arcade: 'bu', song: 'beam-beam-baby', hint: 'Drag to fly. The beam takes whoever is under you' },
  airraid: { name: 'Zombie Air Raid', k: 0, arcade: 'ar', song: 'napalm-requiem', hint: 'Drag to fly. FIRE sends a rocket into the horde' },
  villains: { name: 'Super villains', k: 1.8, hint: 'Play as Blur, Tyrant or Weaver; Switch changes who. Blur runs where you drag, Tyrant grabs and throws what you tap, Weaver webs the street' },
};

// a disaster the player drives, run by the disaster manager like any other event
const wrap = (o) => ({ type: 'player', get alive() { return o.alive !== false; }, update: (h) => o.update(h), sync: (dt, t) => o.sync && o.sync(dt, t), dispose: () => o.dispose && o.dispose(), poi: (x, z) => o.poi && o.poi(x, z) });

class TornadoCtl {
  // Tornado Time 2: the storm plays as Tornado Time's does. Its look is Tornado Time's own (tt2storm.js); the town's Twister
  // underneath, never drawn, still does the taking (people, cars, trees, buildings) at Tornado Time's reach. Size runs
  // from 1 to 3 (F0 to F5) by what it eats, measured as Tornado Time measures it; speed, the stick, a tap (go there, with a
  // bolt of lightning), the level-up boost and the camera (iso, following, pulling back as it grows) are all Tornado Time's
  constructor(be, x, z) {
    this.be = be; const D = be.D, city = D.ctx.city, B = city.bounds, me = this;
    const tw = this.tw = new Twister(D, x, z, { player: true, size: 1, speed: 1 });
    this.size = 1; this.shown = 1; this.mass = 0; this.boostT = 0; this.rank = 0; this.zoom = 1; this.played = 0; this.moveTo = null;
    const hs = city.buildings.map((b) => (b.top - b.baseY) / K); this.hMax = Math.max(3.2, ...hs);
    this.massTarget = hs.reduce((a, h) => a + h, 0) * 0.6 + 12; // what F5 takes: about 60% of the town (a bot that never misses gets there in 35 to 45 s)
    Object.defineProperty(tw, 'reach', { get: () => 1.6 * visOf(me.shown) * K });
    Object.defineProperty(tw, 'maxH', { get: () => (3.2 + ((me.shown - 1) / (MAX_S - 1)) * (me.hMax - 3.2 + 0.1)) * K });
    tw.applySize = () => { const k = visOf(me.shown) * S0 * K; tw.H = 11 * k; tw.r0 = 0.35 * k; tw.r1 = 3.6 * k; tw.vort.H = tw.H; tw.vort.scale = 0.3 + 0.3 * me.shown; };
    tw.grow = (m) => me.addSize(m / 2500); tw.massTarget = 2500; // the enemies (tt2foes.js) feed and seed it in those units: 2500 is a whole size step (F0 to F5 is 2), so a plane eaten (120) is about a ninth of an F level
    const eaten = tw.onEat; tw.eat = (kind, value) => { tw.eaten[kind]++; if (eaten) eaten(kind, value); me.addMass(kind === 'buildings' ? (value - 40) / 6 / K : kind === 'cars' ? 0.4 : kind === 'trees' ? 0.05 : 0.06); }; // (counted once: the town's own eat also grew it through grow, which doubled every bite)
    tw.onTear = (shell, b) => me.storm.tear(shell, b);
    for (const m of [tw.inner, tw.outer, tw.cloud, tw.dust, tw.junk]) if (m) m.visible = false;
    tw.boltT = 1e9; tw.applySize();
    this.storm = new Storm(D, skinKey()); this.storm.place(x, z, 1);
    this.camT = new THREE.Vector3(x, 0, z); this.cam0 = true;
    D.list.push(wrap(this));
  }
  get alive() { return this.tw.alive; }
  // size from what it has eaten. A bigger storm sweeps a wider path (it eats about as fast as its reach squared), so the mass
  // a level takes goes up as its size cubed, so each F level takes about as long as the one before (linear, F1 to F5 took 8 s)
  addMass(m) { if (!Number.isFinite(m)) return; this.mass = Math.max(0, this.mass + m); const v = Math.cbrt(1 + Math.min(1, this.mass / this.massTarget) * (Math.pow(visOf(MAX_S), 3) - 1)); this.size = Math.min(MAX_S, 1 + (v - 1) / (visOf(MAX_S) - 1) * (MAX_S - 1)); }
  addSize(ds) { if (!Number.isFinite(ds)) return; const s = Math.max(1, Math.min(MAX_S, this.size + ds)), v = visOf(s), V = visOf(MAX_S); this.mass = (v * v * v - 1) / (V * V * V - 1) * this.massTarget; this.size = s; }
  rankNow() { return rankOf(this.shown); }
  speedNow() { return (3.2 + this.shown * 0.7) * K * (this.boostT > 0 ? 1.7 : 1); }
  // a tap (moved under 10 px, under 300 ms) is in tt2.js's STICK: here, where it landed in the town
  down(x, z) { this.tapAt = [x, z]; this.tapT = performance.now(); }
  move() {}
  up() {
    const sp = this.be.lastUp; this.be.lastUp = null; const p = this.tapAt; this.tapAt = null;
    if (!p || STICK.moved >= 10 || performance.now() - this.tapT > 300) return;
    if (sp && this.be.foes && this.be.foes.tap(sp.x, sp.y)) return; // a tap on an enemy zaps it instead
    this.moveTo = p; this.strike(p[0], p[1]);
  }
  strike(x, z) { // Tornado Time's bolt where you tapped: whoever is standing there is struck
    this.storm.strike(x, z); const D = this.be.D, people = D.ctx.people; D.flash && D.flash(0.3);
    people.around(x, z, 1.8 * K, (j) => { const s = people.st[j]; if (s === 8 || s === 19 || s === 20) return; people.kill(j, 0, 0, 'bolt'); });
  }
  update(h) {
    const tw = this.tw, cam = this.be.g.camera; this.played += h; this.boostT = Math.max(0, this.boostT - h);
    { const r = rankOf(this.shown); if (r > this.rank) { this.rank = r; this.boostT = 3; if (this.be.tth) this.be.tth.banner('F' + r + '! SPEED BOOST'); else this.be.g.toast('F' + r + '! SPEED BOOST', 1800); this.be.D.shake(0.5); } }
    let sx = 0, sy = 0; if (STICK.on && STICK.moved >= 10) { const m = Math.min(1, STICK.m); sx = STICK.x * m; sy = STICK.y * m; }
    const mag = Math.min(1, Math.hypot(sx, sy)), sp = this.speedNow(); let mx = 0, mz = 0;
    if (mag > 0.05) { this.moveTo = null; cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, rl = Math.hypot(e[0], e[2]) || 1, ul = Math.hypot(e[4], e[6]) || 1; let dx = e[0] / rl * sx - e[4] / ul * sy, dz = e[2] / rl * sx - e[6] / ul * sy; const l = Math.hypot(dx, dz) || 1; mx = dx / l * sp * mag * h; mz = dz / l * sp * mag * h; }
    else if (this.moveTo) { const dx = this.moveTo[0] - tw.x, dz = this.moveTo[1] - tw.z, dl = Math.hypot(dx, dz); if (dl < 0.5 * K) this.moveTo = null; else { const st = Math.min(dl, sp * h); mx = dx / dl * st; mz = dz / dl * st; } }
    else { mx = Math.sin(this.played * 0.9) * h * 0.6 * K; mz = Math.cos(this.played * 0.7) * h * 0.6 * K; } // a tornado never sits still
    const B = this.be.D.ctx.city.bounds; tw.x = Math.min(B.x1, Math.max(B.x0, tw.x + mx)); tw.z = Math.min(B.z1, Math.max(B.z0, tw.z + mz));
    tw.vx = mx / Math.max(h, 1e-3); tw.vz = mz / Math.max(h, 1e-3); tw.steerT = null;
    this.shown += (this.size - this.shown) * Math.min(1, h * 1.5); tw.size = this.shown; tw.speed = sp; tw.applySize();
    const vx = tw.vx, vz = tw.vz; tw.vx = tw.vz = 0; tw.update(h); tw.vx = vx; tw.vz = vz; // (moved above, so its own movement is held at nothing)
    this.pull(h);
  }
  // people out in the open are pulled off their feet from three times the storm's reach: thrown tumbling (people.js: a rag doll)
  // toward it and round it, rising as they near, and a building in the way knocks them back off its wall; after a few knocks they
  // go up and over. At the funnel the storm takes them (the town's twister's orbit)
  pull(h) {
    const tw = this.tw, p = this.be.D.ctx.people, city = this.be.D.ctx.city, R = tw.reach, PR = R * 3, x = tw.x, z = tw.z, L = this.sucked || (this.sucked = []);
    if (L.length < 40) p.around(x, z, PR, (j, d2) => {
      if (!FREE[p.st[j]] || L.length >= 40) return; const d = Math.sqrt(d2); if (d < R) return; // (the funnel takes those itself)
      if (Math.random() > h * (0.4 + 2.4 * (1 - d / PR))) return; // nearer: sooner
      const ux = (x - p.x[j]) / (d || 1), uz = (z - p.z[j]) / (d || 1); p.fling(j, ux * 4 - uz * 2, 3 + Math.random() * 4, uz * 4 + ux * 2); if (p.st[j] === ST.AIR) L.push({ j, t: 0, bump: 0, hits: 0 });
    });
    for (let n = L.length - 1; n >= 0; n--) {
      const o = L[n], j = o.j; if (p.st[j] !== ST.AIR) { L.splice(n, 1); continue; } o.t += h;
      const dx = x - p.x[j], dz = z - p.z[j], d = Math.hypot(dx, dz) || 1;
      if (d < R) { p.st[j] = ST.EXT; tw.addOrbit(j); tw.eat('people', 10); L.splice(n, 1); continue; } // into the funnel
      if (o.t > 7 || d > PR * 1.4) { L.splice(n, 1); continue; } // got away: falls where it is
      const k = Math.max(0, 1 - d / PR), ux = dx / d, uz = dz / d;
      if (o.bump > 0) o.bump -= h; // knocked back off a wall: a moment to fly before the wind has it again
      else { const sp = R * (1.2 + 3.2 * k), f = Math.min(1, h * 2.5); p.tx[j] += (ux * sp - uz * sp * 0.55 - p.tx[j]) * f; p.tz[j] += (uz * sp + ux * sp * 0.55 - p.tz[j]) * f; p.wt[j] += ((o.hits >= 3 ? 14 : 2 + 9 * k) - p.wt[j]) * Math.min(1, h * 2); }
      // a wall in the way (just ahead, below its roof): off it they bounce, spinning
      const nx = p.x[j] + p.tx[j] * h * 2, nz = p.z[j] + p.tz[j] * h * 2, y = p.y[j]; let hit = null;
      city.buildingsNear(nx, nz, 0.01, (kb, dd, b) => { if (!hit && y < b.top && nx > b.x0 && nx < b.x1 && nz > b.z0 && nz < b.z1) hit = b; });
      if (hit) {
        const zFace = p.x[j] > hit.x0 && p.x[j] < hit.x1; // already between its x walls: coming in through a z wall
        if (zFace) { p.tz[j] *= -0.55; p.tx[j] *= 0.7; } else { p.tx[j] *= -0.55; p.tz[j] *= 0.7; }
        p.wt[j] = 2 + Math.random() * 4; o.bump = 0.3; o.hits++;
        if (o.hits === 1 && Math.random() < 0.5) this.be.D.ctx.fire.burst(p.x[j], y, p.z[j], 3, 0.6); // a puff where they hit
      }
    }
  }
  sync(dt, t) {
    const tw = this.tw; this.tw.sync(dt, t); this.storm.place(tw.x, tw.z, this.shown); this.storm.update(dt);
    // the camera: Tornado Time's iso view (45 degrees round, 0.72 up), following the storm, pulling back as it grows
    const g = this.be.g, cam = g.camera, ctr = g.controls, a = innerWidth / innerHeight, s = (this.shown + visOf(this.shown)) / 2, view = 6.5 + s * 2.6 + Math.max(0, s - 1.4) * 3.2, half = (a < 1 ? view / a * 0.8 : view) * (this.be.tth ? this.be.tth.zoom : this.zoom) * K;
    const dist = half / Math.tan(cam.fov * Math.PI / 360); g.shadowSpan = Math.max(60, half * 1.7); // (main.js: shadows drawn over what is in view only)
    this.camT.lerp(_v.set(tw.x, 0, tw.z), this.cam0 ? 1 : Math.min(1, dt * 3)); this.cam0 = false;
    ctr.enabled = false; ctr.minDistance = 10; ctr.maxDistance = 5000; ctr.minPolarAngle = 0; ctr.maxPolarAngle = 1.5;
    ctr.target.copy(this.camT); cam.position.copy(this.camT).addScaledVector(ISO, dist); cam.lookAt(this.camT);
  }
  dispose() { this.tw.dispose(); this.storm.dispose(); }
  poi() { return { x: this.tw.x, z: this.tw.z, danger: this.tw.reach * 2.8, range: 340 }; }
  follow() { return null; } // (the camera is set in sync)
  label() { return 'F' + rankOf(this.shown); }
  finish() { this.tw.player = false; this.tw.life = 0; }
}
const _v = new THREE.Vector3(), ISO = new THREE.Vector3(Math.sin(Math.PI / 4) * Math.cos(0.72), Math.sin(0.72), Math.cos(Math.PI / 4) * Math.cos(0.72)).normalize();

class SinkholeCtl {
  constructor(be) { this.be = be; this.cur = null; this.n = 0; be.D.list.push(wrap(this)); }
  down(x, z) { this.be.gauge.start('sinkhole', x, z); }
  dig(x, z, Rmax) { const D = this.be.D; this.n++; this.cur = { x, z, R: 2, Rmax, hole: new Hole(D, x, z, { R: 2, depth: 90, rim: 1.3, shape: 'shaft', wall: '#6e5a46', floor: '#4a3c2a', rimCol: '#7a6650' }) }; D.shake(0.4); D.ctx.people.scare(x, z, 40, 0.6); }
  move(x, z) { this.be.gauge.move(x, z); }
  up() { const r = this.be.gauge.release(); if (r && !this.cur) this.dig(r.x, r.z, r.v); } // the hole opens where you let go and widens to the size you set
  settle() { const c = this.cur; if (!c) return; this.cur = null; this.be.D.ctx.people.block(c.x, c.z, c.R + 0.3); this.be.D.ctx.traffic.closeNear(c.x, c.z, c.R + 3); }
  update(h) {
    const c = this.cur; if (!c) return;
    const D = this.be.D, { city, fire } = D.ctx;
    c.R = Math.min(c.Rmax, c.R + h * (4 + c.R * 0.12)); c.hole.setR(c.R); D.shake(0.15); // faster the wider it gets
    if (c.R >= c.Rmax) { this.settle(); return; }
    swallow(D, c.x, c.z, c.R);
    city.buildingsNear(c.x, c.z, c.R, (k, d, b) => { const bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2; if (Math.hypot(bx - c.x, bz - c.z) < c.R + 2) D.destroyBuilding(k, 'collapse', { dir: Math.atan2(c.z - bz, c.x - bx), noRubble: true, noCrush: true }); });
    if (Math.random() < h * 4) { const a = Math.random() * 6.28; fire.dustCloud(c.x + Math.cos(a) * c.R, c.z + Math.sin(a) * c.R, 4, 8); }
  }
  label() { return this.cur ? Math.round(this.cur.R * 2) + ' m wide' : 'Hold to size it'; }
  poi() { const c = this.cur; return c ? { x: c.x, z: c.z, danger: c.R + 10, range: 160 } : null; }
}

class QuakeCtl {
  constructor(be) { this.be = be; this.held = false; this.len = 0; be.D.list.push(wrap(this)); }
  down(x, z) { this.held = true; this.last = [x, z]; this.tip = [x, z]; this.tx = x; this.tz = z; }
  move(x, z) { this.tx = x; this.tz = z; }
  up() { this.held = false; }
  update(h) {
    if (!this.held) return;
    this.be.D.shake(0.22);
    // the fault tears toward your finger at up to 35 m/s, a jagged line one 7 m break at a time
    const t = this.tip, dx = this.tx - t[0], dz = this.tz - t[1], d = Math.hypot(dx, dz), s = Math.min(d, 35 * h);
    if (d > 0.01) { t[0] += dx / d * s; t[1] += dz / d * s; }
    const L = Math.hypot(t[0] - this.last[0], t[1] - this.last[1]);
    if (L >= 7) { const j = (Math.random() - 0.5) * 3; this.split(t[0] - dz / (d || 1) * j, t[1] + dx / (d || 1) * j); }
  }
  split(x, z) {
    const D = this.be.D, { city, people, traffic, fire } = D.ctx, [lx, lz] = this.last, L = Math.hypot(x - lx, z - lz);
    this.last = [x, z]; this.len += L;
    const a = Math.atan2(z - lz, x - lx), mx = (x + lx) / 2, mz = (z + lz) / 2, nx = -Math.sin(a), nz = Math.cos(a);
    D.decals.add('crack', mx, mz, L + 2, 3.4, -a);
    D.shake(0.7);
    const near = (px, pz) => { const t = Math.max(0, Math.min(L, (px - lx) * Math.cos(a) + (pz - lz) * Math.sin(a))); return Math.hypot(px - (lx + Math.cos(a) * t), pz - (lz + Math.sin(a) * t)); };
    city.buildingsNear(mx, mz, L / 2 + 12, (k, d, b) => {
      const bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2, dd = Math.max(0, near(bx, bz) - Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2);
      if (dd < 9 && Math.random() < 0.3 + (b.top - b.baseY) / 70) D.destroyBuilding(k, 'collapse', { dir: Math.atan2(nz, nx) * (Math.random() < 0.5 ? 1 : -1) });
      else if (dd < 9 && Math.random() < 0.06) fire.igniteBuilding(k); // a gas main goes up
    });
    people.around(mx, mz, L / 2 + 4, (j) => { if (near(people.x[j], people.z[j]) < 2.5) people.fallIn(j); });
    people.scare(mx, mz, 70, 0.7);
    traffic.near(mx, mz, L / 2 + 8, (car) => { if (car.mode === 0 && near(car.x, car.z) < 7) traffic.crash(car, null, 8); });
    for (const pc of traffic.parkedNear(mx, mz, L / 2 + 3)) if (near(pc.x, pc.z) < 3) traffic.takeParked(pc);
    for (const it of city.takeStreetNear(mx, mz, L / 2 + 3)) if (near(it.x, it.z) < 3) D.debris.add(it.x, it.y, it.z, it.s * 0.8, it.s * 0.5, it.s * 0.8, it.kind === 'tree' ? it.col : '#4a4540', 'fly', { v: [nx * 4, 4, nz * 4] });
  }
  label() { return Math.round(this.len) + ' m of faults'; }
  poi() { return this.held ? { x: this.last[0], z: this.last[1], danger: 20, range: 150 } : null; }
}

class MeteorCtl {
  constructor(be) { this.be = be; this.cd = 0; this.n = 0; be.D.list.push(wrap(this)); }
  down(x, z) {
    if (this.cd > 0) { this.be.g.toast('The next meteor is ' + Math.ceil(this.cd) + ' s away'); return; }
    this.be.gauge.start('meteor', x, z);
  }
  move(x, z) { this.be.gauge.move(x, z); }
  up() {
    const r = this.be.gauge.release(); if (!r) return;
    this.n++; this.cd = 3 + r.v / 10; // a planet killer takes a while to come round again
    this.be.D.start('meteor', r.x, r.z, { ...r.opts, warn: 3, quiet: true, mushroom: r.v < 40 && this.n % 2 === 1 });
  }
  update(h) { this.cd = Math.max(0, this.cd - h); }
  label() { return this.cd > 0 ? 'Next in ' + Math.ceil(this.cd) + ' s' : 'Ready'; }
}

class LavaCtl {
  constructor(be) {
    this.be = be; const D = be.D, B = D.ctx.city.bounds, n = D.ctx.low ? 120 : 150, span = Math.max(B.x1 - B.x0, B.z1 - B.z0) + 60;
    this.field = new LavaField(D, (B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2, { n, cell: span / n });
    this.splash = new Splash(D.ctx.scene, 1500); this.splash.mat.blending = THREE.AdditiveBlending; this.splash.mat.uniforms.uColor.value.setRGB(3, 0.9, 0.18); this.splash.points.renderOrder = 7;
    this.held = false; this.poured = 0; D.list.push(wrap(this));
  }
  down(x, z) { this.held = true; this.x = x; this.z = z; } move(x, z) { this.x = x; this.z = z; } up() { this.held = false; }
  update(h) {
    this.splash.update(h);
    if (!this.held) return;
    this.field.pour(this.x, this.z, 150 * h); this.poured += 150 * h;
    this.splash.emit(this.x, 1, this.z, 6, { up: [5, 13], spread: 6, life: 1.6, size: 2.2 });
    if (Math.random() < 0.3) this.be.D.ctx.fire.burst(this.x, 1, this.z, 6, 2.4);
  }
  sync() { this.splash.sync(1, this.be.D.ctx.fire.uniforms.uScale.value); }
  dispose() { this.be.D.ctx.scene.remove(this.splash.points); this.splash.points.geometry.dispose(); this.splash.mat.dispose(); }
  label() { return Math.round(this.poured).toLocaleString() + ' m³ poured'; }
  poi() { return this.held ? { x: this.x, z: this.z, danger: 45, range: 300 } : null; }
}

class TsunamiCtl {
  follow() { const F = this.be.g.front(this.ev); return F && !F.gone ? [F.x, F.z] : null; } // the camera rides along the wave front (it stayed put and lost it)
  constructor(be) { this.be = be; this.held = false; this.waves = 0; this.next(0.01); be.D.list.push(wrap(this)); }
  next(warn) {
    this.waves++; this.mop = false;
    // the water near your finger surges toward it; the rest of the wave rolls in slowly
    const pull = (t, F) => {
      if (this.mop) return 1.6; // most of the city is under: the stragglers catch up
      if (!this.held || !this.ev) return 0.5;
      const sw = this.ev.sw, dx = this.fx - sw.origin.x, dz = this.fz - sw.origin.y, d = Math.abs(t - (dx * sw.tan.x + dz * sw.tan.y));
      return d < 220 && dx * sw.dir.x + dz * sw.dir.y > F - 30 ? 0.5 + 2 * (1 - d / 220) : 0.5;
    };
    this.prev = this.ev;
    this.ev = this.be.D.start('tsunami', null, null, { side: 0, warn, quiet: true, speed: 16, pull, start: -20 }); // always off the ocean
  }
  down(x, z) { this.held = true; this.fx = x; this.fz = z; } move(x, z) { this.fx = x; this.fz = z; } up() { this.held = false; }
  update(h) {
    const ev = this.ev, sw = ev.sw;
    if (this.prev && this.prev.alive) this.prev.recedeT += h * 3; // the last wave drains out fast, before the next one lands
    if (ev.phase === 'wave' && !this.mop) {
      const B = this.be.D.ctx.city.bounds, half = (B.x1 - B.x0) / 2;
      let n = 0, past = 0;
      for (let k = 0; k < sw.F.length; k++) { if (Math.abs(-sw.halfW + k * sw.segW) > half) continue; n++; if (sw.F[k] > sw.extent - 60) past++; }
      this.mop = past > n * 0.6;
    }
    if (ev.phase === 'recede') this.next(16);
  }
  label() { return 'Wave ' + this.waves + (this.ev.phase === 'warn' && this.waves > 1 ? ' coming' : ''); }
}

class SaucerCtl {
  constructor(be, x, z) {
    this.be = be; const D = be.D;
    this.obj = saucerMesh(); this.obj.scale.setScalar(1.3); this.beam = beamMesh(); D.ctx.scene.add(this.obj, this.beam);
    this.x = x; this.z = z; this.y = 30; this.tx = x; this.tz = z; this.vx = 0; this.vz = 0; this.held = false;
    this.lift = []; this.car = null; this.n = 0; this.zapT = 1; this.lasers = []; this.abducted = 0;
    this.laserGeo = new THREE.CylinderGeometry(0.18, 0.18, 1, 5, 1, true).translate(0, 0.5, 0); this.laserMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 6, 2.2), fog: false });
    D.list.push(wrap(this));
  }
  down(x, z) { this.held = true; this.tx = x; this.tz = z; } move(x, z) { this.tx = x; this.tz = z; } up() { this.held = false; }
  update(h) {
    const D = this.be.D, { people, traffic } = D.ctx;
    const dx = this.tx - this.x, dz = this.tz - this.z, d = Math.hypot(dx, dz) || 0.001, v = Math.min(30, d * 1.5);
    this.vx = dx / d * v; this.vz = dz / d * v; this.x += this.vx * h; this.z += this.vz * h;
    const beaming = this.held && d < 16; this.off = beaming ? 0 : (this.off || 0) + h; const drop = this.off > 0.8; // a drifting finger doesn't drop them at once
    this.y += (Math.max(beaming ? 22 : 32, roofTop(D.ctx.city, this.x, this.z, 8.5).top + 7) - this.y) * Math.min(1, h * 1.6); // over the roofs, never through them
    this.beam.visible = beaming;
    if (beaming && (this.n -= h) <= 0) {
      this.n = 0.3; let got = 0;
      people.around(this.x, this.z, 10, (j) => { if (got < 3 && this.lift.length < 20 && people.lvl[j] === -1 && people.grab(j)) { this.lift.push(j); got++; } });
      if (!this.car && Math.random() < 0.2) traffic.near(this.x, this.z, 8, (car) => { if (!this.car && !car.mission && !car.gone && (car.mode === 0 || car.mode === 2) && Math.hypot(car.x - this.x, car.z - this.z) < 8 && traffic.grab(car)) this.car = car; });
    }
    for (let k = this.lift.length - 1; k >= 0; k--) {
      const j = this.lift[k];
      if (people.st[j] !== ST.EXT) { this.lift.splice(k, 1); continue; }
      if (drop) { people.fling(j, (Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3); this.lift.splice(k, 1); continue; } // dropped
      if (!beaming) continue; // held a moment
      people.x[j] += (this.x - people.x[j]) * Math.min(1, h * 1.5); people.z[j] += (this.z - people.z[j]) * Math.min(1, h * 1.5); people.y[j] += 3.4 * h;
      if (people.y[j] > this.y - 1.5) { people.st[j] = ST.EVAC; people.lvl[j] = -1; people.stats.abducted++; this.abducted++; this.lift.splice(k, 1); }
    }
    if (this.car) {
      const c = this.car;
      if (drop) { traffic.fling(c, 0, 0, 0); this.car = null; }
      else if (!beaming) { /* held a moment */ }
      else { c.x += (this.x - c.x) * Math.min(1, h * 1.2); c.z += (this.z - c.z) * Math.min(1, h * 1.2); c.y = (c.y || 0) + 2.6 * h; c.yaw += h; if (c.y > this.y - 2) { traffic.remove(c); this.car = null; } }
    }
    if (!beaming && (this.zapT -= h) <= 0) { this.zapT = 0.35; this.zap(); } // it fires on anything below while it flies
    for (let i = this.lasers.length - 1; i >= 0; i--) { const l = this.lasers[i]; if ((l.t -= h) <= 0) { D.ctx.scene.remove(l.m); this.lasers.splice(i, 1); } }
  }
  zap() {
    const D = this.be.D, { city, traffic, fire, people } = D.ctx, r = Math.random(), x = this.x, z = this.z;
    let tx, ty, tz;
    if (r < 0.5) {
      const ks = []; city.buildingsNear(x, z, 36, (k) => ks.push(k)); if (!ks.length) return;
      const k = ks[Math.floor(Math.random() * ks.length)], b = city.buildings[k];
      tx = Math.max(b.x0, Math.min(b.x1, x)); tz = Math.max(b.z0, Math.min(b.z1, z)); ty = b.baseY + Math.random() * (b.top - b.baseY);
      if (b.top - b.baseY < 30 && Math.random() < 0.3) D.destroyBuilding(k, 'collapse'); else if (Math.random() < 0.6) fire.igniteBuilding(k);
    } else if (r < 0.8) {
      let c = null; traffic.near(x, z, 36, (car) => { if (!c && !car.gone && (car.mode === 0 || car.mode === 2) && !car.burning) c = car; }); if (!c) return;
      tx = c.x; ty = 1; tz = c.z; traffic.burn(c);
    } else {
      let j0 = -1; people.around(x + (Math.random() - 0.5) * 20, z + (Math.random() - 0.5) * 20, 14, (j) => { if (j0 < 0 && people.hittable(j)) j0 = j; }); if (j0 < 0) return;
      tx = people.x[j0]; ty = 0.3; tz = people.z[j0];
      people.around(tx, tz, 2.5, (j) => { if (people.hittable(j) && people.kind[j] !== KIND.ALIEN) { people.wz[j] = people.st[j] === ST.ZOMBIE ? 1 : 0; people.kill(j, 0, 0, 'zap'); } });
    }
    fire.burst(tx, ty, tz, 8, 1.6);
    const m = new THREE.Mesh(this.laserGeo, this.laserMat), from = new THREE.Vector3(x, this.y - 1, z), dv = new THREE.Vector3(tx, ty, tz).sub(from);
    m.position.copy(from); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize()); m.scale.set(1, dv.length(), 1);
    D.ctx.scene.add(m); this.lasers.push({ m, t: 0.18 });
  }
  sync(dt, realT) {
    this.obj.position.set(this.x, this.y + Math.sin(realT * 2) * 0.3, this.z); this.obj.userData.spin.rotation.y += dt * 1.6;
    this.obj.rotation.x = -this.vz * 0.01; this.obj.rotation.z = this.vx * 0.01;
    if (this.beam.visible) { this.beam.position.set(this.x, this.y - 0.8, this.z); this.beam.scale.set(1, Math.max(1, this.y - 0.8), 1); this.beam.material.uniforms.uTime.value = realT; this.beam.material.uniforms.uOn.value = 1; }
  }
  dispose() {
    const D = this.be.D; D.ctx.scene.remove(this.obj, this.beam); this.beam.material.dispose();
    for (const l of this.lasers) D.ctx.scene.remove(l.m); this.laserGeo.dispose(); this.laserMat.dispose();
  }
  follow() { return [this.x + this.vx * 0.8, this.z + this.vz * 0.8]; }
  label() { return this.abducted + ' abducted'; }
  poi() { return { x: this.x, z: this.z, danger: 22, range: 300 }; }
}

export class BeTheDisaster {
  constructor(g, kind = 'tornado') {
    SEE.on = SEE_KINDS.has(kind); SEE.far = 600; // see-through for the ones that are someone in the streets; not for the ones that flatten a whole area (playtests: it speckled the very buildings a tornado was wrecking)
    this.g = g; this.D = g.disasters; this.kind = BE[kind] ? kind : 'tornado'; this.msgs = {};
    this.road = BE[this.kind].arcade || 'be'; g.profile.mode = this.road; // each game has its own road of towns; the level keeps step with it
    if (this.kind === 'tornado' || BE[this.kind].arcade) try { localStorage.setItem('tt2_game', this.kind); } catch (e) { /* no storage */ } // the start screen comes back to this game
    this.el = {
      score: g.addPill('zd-rp', 'Score'), what: g.addPill('zd-al', '', 'zd-ef'),
      b: g.addPill('zd-d', 'Buildings'), p: g.addPill('zd-h', 'Victims'), c: g.addPill('', 'Cars'), stars: g.addPill('zd-stars', ''), clock: g.addPill('', '', 'zd-clock'),
    };
    this.targets = new Targets(g, this.el.stars); // three landmarks to bring down in each town
    this.mix = new Mix(this); // a second disaster joins in
    this.hits = new Hits(g, this.el.score); // points popping up where things fall, combos, the big moments
    this.chain = new Chain(this.D, (text, slow) => this.hits.moment(text, slow)); // the town finishes what the disaster starts
    g.addButton('zd-restart', 'Restart', () => this.start());
    g.addButton('zd-menu-btn', 'Menu', () => { location.href = location.pathname; }); // back to the start screen
    this.end = document.getElementById('zd-end') || document.createElement('div'); this.end.id = 'zd-end'; this.end.hidden = true;
    if (!this.end.parentNode) document.body.appendChild(this.end);
    // one finger drives the disaster; two fingers (or the right mouse button) pan, pinch or wheel to zoom
    this.gauge = new Gauge(g.disasters.ctx.scene); // hold-to-size
    g.controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_PAN };
    g.controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.bindDrag();
    if (this.kind === 'tornado' || BE[this.kind].arcade) this.tth = new TTHud(this); // Tornado Time's own HUD (tt2ui.js)
    this.start();
  }

  bindDrag() {
    const g = this.g, dom = g.renderer.domElement, held = new Set();
    let driving = false;
    const at = (e) => g.worldPoint(e.clientX, e.clientY);
    dom.addEventListener('pointerdown', (e) => {
      if (this.dead) return;
      held.add(e.pointerId);
      if (held.size > 1) { if (driving && this.ctl) this.ctl.up(); driving = false; return; } // a second finger: pan or zoom instead
      if (e.button !== 0 || this.ended || !this.ctl) return;
      const p = at(e); if (!p) return;
      driving = true; this.ctl.down(p.x, p.z);
    });
    dom.addEventListener('pointermove', (e) => { if (this.dead || !driving || held.size !== 1 || !this.ctl) return; const p = at(e); if (p) this.ctl.move(p.x, p.z); });
    const up = (e) => { held.delete(e.pointerId); if (!this.dead && driving && !held.size) { driving = false; this.lastUp = e.type === 'pointerup' ? { x: e.clientX, y: e.clientY } : null; if (this.ctl) this.ctl.up(); } };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  }

  start() {
    const g = this.g, D = g.disasters, B = g.city.bounds, p = g.people, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
    this.end.hidden = true; this.ended = false; g.profile.played(this.road, placeKey()); // where you left off
    { const M = g.audio && g.audio.music, s = BE[this.kind].song; if (s && !this.started && M && M.level > 0 && M.playNow) M.playNow(s); } // the game's own song first (not if the music is off)
    if (g.radio && this.started) g.radio.cue(this.kind); // on the air (the first time, radio.begin does it)
    this.started = true;
    if (this.gauge) this.gauge.cancel();
    if (this.foes) { this.foes.dispose(); this.foes = null; }
    g.resetWorld(); g.setSpeed(1); D.boats.auto = false; // nobody comes to the rescue
    this.t = 0; this.score = 0; this.tick = 0; this.shown = 0; this.said10 = false; this.pts = 0; this.raw = 0; this.mixT = 0;
    this.hits.reset(); this.wrecked = new WeakSet(); this.chain.reset(); this.extra = 0; this.targets.pick(); this.mix.reset();
    { const hs = g.city.buildings.map(b => b.top - b.baseY).sort((a, b) => a - b); this.bigH = Math.max(30, hs[Math.floor(hs.length * 0.96)] || 30); } // the tallest few in this town are the big ones
    D.weather.set(this.kind === 'tornado' ? 'storm' : 'clear', true);
    // a few outbreaks already under way, for some extra chaos
    if (this.kind !== 'tornado' && !BE[this.kind].arcade) for (let k = 0; k < 3; k++) { const w = p.snapWalkable(B.x0 + 80 + Math.random() * (B.x1 - B.x0 - 160), B.z0 + 80 + Math.random() * (B.z1 - B.z0 - 160), 20); if (w) p.infectAt(w[0], w[1], 5); }
    const k = this.kind;
    this.run = RUN; this.rule = null; this.lost = null; this.total = 0; this.early = 0; this.metSaid = false;
    if (k === 'tornado') { // Tornado Time's win rule: a share of the town wrecked and two of its targets, on a clock that is longer in a bigger town (35% in 120 s in a hamlet, 20% in 240 s in the big city)
      const u = Math.max(0, Math.min(1, (g.city.buildings.length - 300) / 1700)); this.run = Math.round((120 + u * 120) / 10) * 10; this.rule = { pct: Math.round(35 - u * 15), need: Math.min(2, this.targets.list.length) };
    }
    if (k === 'tornado') { this.ctl = new TornadoCtl(this, B.x0 + 90, cz); this.foes = new Foes(this); } // (Tornado Time 2: looking down steeply, as in Tornado Time, so the buildings do not hide the storm)
    else if (k === 'beam') { this.ctl = new BeamCtl(this, B.x0 + 90, cz); this.foes = new Foes(this, this.ctl.foeOpts); } // the saucer, and the army that comes for it
    else if (k === 'airraid') { this.targets.clear(); this.ctl = new AirCtl(this, B.x0 + 90, cz); } // the gunship over the horde (nothing here is to be wrecked)
    else if (k === 'saucer') { this.ctl = new SaucerCtl(this, cx, cz); g.lookAt(cx, cz, 380); }
    else if (k === 'sinkhole') { this.ctl = new SinkholeCtl(this); g.lookAt(cx, cz, 420); }
    else if (k === 'quake') { this.ctl = new QuakeCtl(this); g.lookAt(cx, cz, 450); }
    else if (k === 'blackhole') { this.ctl = new RoamingHoleCtl(this, cx, cz); g.lookAt(cx, cz, 520); }
    else if (k === 'zombies') { this.ctl = new ZombiesCtl(this); g.lookAt(cx, cz, 420); }
    else if (k === 'riot') { this.ctl = new RiotCtl(this, cx, cz); g.lookAt(cx, cz, 360); }
    else if (k === 'flood') { this.ctl = new FloodCtl(this); g.lookAt(cx, cz, 480); }
    else if (k === 'haboob') { this.ctl = new DustCtl(this); g.lookAt(B.x1 - 160, cz, 540); }
    else if (k === 'coldwave') { this.ctl = new BlizzardCtl(this, cx, cz); g.lookAt(cx, cz, 420); }
    else if (k === 'solar') { this.ctl = new SolarCtl(this); g.lookAt(cx, cz, 480); }
    else if (k === 'tripod') { this.ctl = new TripodCtl(this, cx, cz); g.lookAt(cx, cz, 380); }
    else if (k === 'volcano') { this.ctl = new VolcanoCtl(this); g.lookAt(cx, cz, 500); }
    else if (k === 'nuclear') { this.ctl = new NukeCtl(this); g.lookAt(cx, cz, 600); }
    else if (k === 'meltdown') { this.ctl = new ReactorCtl(this); }
    else if (k === 'meteor') { this.ctl = new MeteorCtl(this); g.lookAt(cx, cz, 520); }
    else if (k === 'lava') { this.ctl = new LavaCtl(this); g.lookAt(cx, cz, 420); }
    else if (k === 'tsunami') { this.ctl = new TsunamiCtl(this); g.lookAt(cx, B.z1 - 120, 520); }
    else if (k === 'worm') { this.ctl = new WormCtl(this, cx, cz); g.lookAt(cx, cz, 440); }
    else if (k === 'kaiju') { this.ctl = new KaijuCtl(this, cx, cz); g.lookAt(cx, cz, 480); }
    else if (k === 'villains') { this.ctl = new VillainsCtl(this, cx, cz); g.lookAt(cx, cz, 380); }
    this.base = this.measure();
    if (this.tth) { this.tth.reset(); this.tth.banner(this.ctl.intro || 'DRAG TO STEER. TAP TO STRIKE.\nWRECK ' + this.rule.pct + '% AND ' + this.rule.need + ' TARGETS!', 4.5); } else g.toast(BE[k].hint, 6000);
    this.hits.say('Go!');
  }

  // one of the town's three targets down: a star and a bonus of a tenth of the town's goal
  landmark(k) {
    const p = this.targets.hit(k); if (!p) return;
    const bonus = Math.round(this.goal() * 0.1); this.extra += bonus;
    this.hits.moment(p.name + ' down!', 0.9); this.hits.pop(p.x, p.y, p.z, '\u2605 +' + bonus.toLocaleString());
    if (this.targets.got === this.targets.list.length) setTimeout(() => { if (!this.ended) this.hits.say('All three!', 'combo'); }, 1600);
  }
  // where the disaster is now (a second one starts near it)
  at() { const c = this.ctl, p = c && c.poi && c.poi(), f = !p && c && c.follow && c.follow(), tg = this.g.controls.target; return p ? { x: p.x, z: p.z } : f ? { x: f[0], z: f[1] } : { x: tg.x, z: tg.z }; }

  // the points a unit of wrecking is worth now: the disaster's own k, but no more than 1 while a second disaster is loose
  // (and a little after: what it set off is still coming down), or its damage would score at a weak disaster's high k
  rate() { const k = BE[this.kind].k; return this.mixT > 0 || this.D.list.some(e => e.extra && e.alive) ? Math.min(k, 1) : k; }

  goal() { return 30 * this.g.city.buildings.length; } // the win line (the tornado has its own: rule, below)
  pctDown() { return Math.min(100, (this.D.stats.buildings - (this.base ? this.base.b : 0)) / Math.max(1, this.g.city.buildings.length) * 100); } // how much of the town is down
  won() { const c = this.ctl; if (c && c.won) return !this.lost && c.won(); const R = this.rule; return R ? !this.lost && Math.round(this.pctDown()) >= R.pct && this.targets.got >= R.need : this.score >= this.goal(); }
  lose(why) { if (this.ended) return; this.lost = why; this.finish(); } // the rogue twister absorbed the storm

  // what the world reports: buildings down, fires, wrecked cars score where they happen (never people)
  onEvent(e) {
    const H = this.hits; if (!H || this.ended || !this.ctl) return;
    if (this.ctl.onEvent) this.ctl.onEvent(e); // (the gunship: what falls is on your account)
    if (!BE[this.kind].k) return; // nothing wrecked scores there
    const k = this.rate(), c = this.g.city;
    if (e.type === 'collapse') { const b = c.buildings[e.k]; if (b) H.hit('b', e.x, b.top, e.z, k, { big: b.top - b.baseY >= this.bigH }); this.chain.collapse(e.k, e.fall); this.landmark(e.k); }
    else if (e.type === 'fire') { const b = c.buildings[e.k]; if (b && !c.dead[e.k]) H.hit('fire', (b.x0 + b.x1) / 2, b.top, (b.z0 + b.z1) / 2, k); this.chain.fire(e.k); }
    else if (e.type === 'carland' || e.type === 'carfire' || e.type === 'crash') for (const cr of [e.car, e.other]) if (cr && !cr.mission && !this.wrecked.has(cr)) { this.wrecked.add(cr); H.hit('car', cr.x, 2, cr.z, k); } // each car once
  }

  // what has been wrecked so far
  measure() {
    const { people, traffic, fire } = this.g, D = this.g.disasters;
    let cars = 0; for (const c of traffic.cars) if (!c.mission && (c.gone || c.mode !== 0 || c.frozen)) cars++; // frozen solid counts too
    for (const pc of traffic.parkedList) if (!pc.alive || pc.burnt) cars++;
    let fires = 0; const dead = this.g.city.dead; for (let k = 0; k < fire.bFire.length; k++) if (fire.bFire[k] && !dead[k]) fires++;
    return { b: D.stats.buildings, dead: people.stats.dead, abd: people.stats.abducted, cars, fires, zom: people.stats.zombies };
  }

  tap() {}
  busy() { return true; } // a finger here drives the disaster
  phase() { return 0.1 + (this.t / (this.run || RUN)) * 0.25; }
  // Tornado Time 2's day and night: each town down the road has its own time of day, and the light moves through the round:
  // an afternoon into sunset, then a dusk into moonlight, then the last of the night into sunrise. Only the light: the
  // people stay out as by day (phase, above), and the night is lifted so the round can be read on a phone
  lightPhase() {
    if (!this.tth) return this.phase();
    const D = this.g.daylight; if (D) D.lift = 1;
    if (this.span == null) { const at = PATH.indexOf(placeKey()); this.span = [[0.08, 0.4], [0.34, 0.62], [0.8, 1.08]][(at < 0 ? 0 : at) % 3]; }
    const u = Math.min(1, this.t / (this.run || RUN)); return this.span[0] + (this.span[1] - this.span[0]) * u;
  }
  zombieNight() { return this.kind === 'zombies'; } // the zombie run is a night run; the other runs' starting outbreaks do not bring the dark

  update(sdt, dt) {
    if (this.hits) this.hits.frame(dt, this.ended ? 0 : sdt);
    if (this.ended) return;
    const g = this.g;
    this.gauge.update(dt);
    if (this.gauge.active) { const R = SIZED[this.gauge.kind].ring(this.gauge.v), d = g.camera.position.distanceTo(g.controls.target), want = Math.min(g.controls.maxDistance || 1100, R * 3); if (want > d + 5) g.zoomTo = want; }
    this.t += sdt;
    if (this.foes) this.foes.update(sdt); // the storm's enemies (Tornado Time 2)
    const f = this.ctl && this.ctl.follow && this.ctl.follow();
    if (f) { // the camera rides along with a moving disaster
      const tg = g.controls.target, k = 1 - Math.exp(-dt * (this.kind === 'tornado' ? 7 : 2.2)), dx = (f[0] - tg.x) * k, dz = (f[1] - tg.z) * k;
      tg.x += dx; tg.z += dz; g.camera.position.x += dx; g.camera.position.z += dz;
    }
    const hd = this.ctl && this.ctl.heading && this.ctl.heading(); // a side to watch from (the dust storm: ahead of the wall, facing it): the camera swings round to it
    if (hd != null) {
      const tg = g.controls.target, c = g.camera.position, ox = c.x - tg.x, oz = c.z - tg.z, Hd = Math.hypot(ox, oz) || 1;
      let a = Math.atan2(oz, ox); const d = ((hd - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; a += Math.max(-dt * 0.9, Math.min(dt * 0.9, d));
      c.x = tg.x + Math.cos(a) * Hd; c.z = tg.z + Math.sin(a) * Hd;
    }
    if ((this.tick -= sdt) <= 0) {
      this.tick = 0.5;
      const m = this.measure(), b = this.base;
      this.got = { b: m.b - b.b, dead: m.dead - b.dead, abd: m.abd - b.abd, cars: m.cars - b.cars, fires: m.fires - b.fires, zom: BE[this.kind].zom ? Math.max(0, m.zom - b.zom) : 0 };
      const G = this.got, raw = 150 * G.b + 12 * G.dead + 30 * G.abd + 40 * G.cars + 60 * G.fires + 12 * G.zom;
      this.pts += (raw - this.raw) * this.rate(); this.raw = raw; // a half second's wrecking at this moment's rate
      this.score = Math.max(0, Math.round(this.pts + this.hits.bonus + this.extra)); // the zombie modes count their horde too; the combos and landmarks on top
    }
    this.chain.step(sdt); // (no second disaster in Tornado Time 2)
    if (this.D.list.some(e => e.extra && e.alive)) this.mixT = Math.max(this.mixT, 8); else if (this.mixT > 0) this.mixT -= sdt;
    const run = this.run || RUN;
    if (this.rule && !this.ended) { // Tornado Time's rules: the goal met is said once; the whole town and every target down ends the round there, with a bonus for the time left
      if (!this.metSaid && this.won()) { this.metSaid = true; this.tth.banner('TOWN GOAL MET! KEEP WRECKING', 2.6); }
      if (this.pctDown() >= 99.5 && this.targets.got >= this.targets.list.length) { const bonus = 5000 + 250 * Math.ceil(Math.max(0, run - this.t)); this.extra += bonus; this.score += bonus; this.total = bonus; this.finish(); return; }
    }
    if (this.ctl && this.ctl.won && this.won()) { const bonus = 100 * Math.ceil(Math.max(0, run - this.t)); this.extra += bonus; this.score += bonus; this.early = bonus; this.finish(); return; } // the other two games end the moment their goal is met, the time left paid out
    if (!this.said10 && run - this.t <= 10) { this.said10 = true; this.hits.say('10 seconds!', 'small'); }
    if (this.t >= run) this.finish();
    this.targets.frame();
    this.hud(dt);
  }

  hud(dt = 1) {
    const e = this.el, G = this.got || { b: 0, dead: 0, abd: 0, cars: 0 }, left = Math.max(0, (this.run || RUN) - this.t);
    const was = Math.round(this.shown); this.shown += (this.score - this.shown) * Math.min(1, dt * 7); if (this.score - this.shown < 1) this.shown = this.score; // the score rolls up
    if (this.tth) { this.tth.frame(dt, left); return; } // Tornado Time's own HUD is up: the pills under it are hidden, nothing written to them
    const now = Math.round(this.shown); e.score.textContent = now.toLocaleString();
    if (now > was + 50) { const p = e.score.parentNode; p.classList.add('bump'); clearTimeout(this.bumpT); this.bumpT = setTimeout(() => p.classList.remove('bump'), 130); }
    e.clock.parentNode.classList.toggle('hurry', left <= 10);
    e.what.textContent = BE[this.kind].name + (this.ctl && this.ctl.label ? ' · ' + this.ctl.label() : '');
    e.b.textContent = G.b; e.p.textContent = G.dead + G.abd; e.c.textContent = G.cars;
    e.clock.textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
  }

  finish() {
    const win = this.won(), R = this.rule, pct = Math.round(this.pctDown()); // (before the targets are cleared)
    this.ended = true; if (this.foes) { this.foes.dispose(); this.foes = null; } if (this.tth) this.tth.show(false);
    const g = this.g, G = this.got || { b: 0, dead: 0, abd: 0, cars: 0, fires: 0 };
    this.gauge.cancel();
    if (this.ctl && this.ctl.up) this.ctl.up();
    if (this.ctl && this.ctl.finish) this.ctl.finish();
    const goal = this.goal(), bar = goal * Math.pow(2167 / g.city.buildings.length, 0.6); // the win line is the goal; ranks are against a bar that is higher in small towns (one finger reaches a hamlet's every street, not a city's)
    let rank = 'F'; for (const [s, rk] of RANKS) if (this.score >= s * bar) rank = rk;
    const C = this.ctl && this.ctl.won ? this.ctl : null; if (C && C.grade) rank = C.grade(win);
    const r = g.profile.addBe(this.kind, this.score), best = (g.profile.data.beBest || {})[this.kind] || 0;
    const H = this.hits; H.say('Time!');
    if (this.mix.open) { this.mix.open = false; this.mix.el.hidden = true; }
    let lines = [['Buildings destroyed', G.b], ['Victims', (G.dead + G.abd).toLocaleString()], ['Cars wrecked', G.cars], ['Fires started', G.fires]];
    const T = this.targets; if (T.list.length) lines.unshift([R ? 'Targets' : 'Landmarks', '\u2605'.repeat(T.got) + '\u2606'.repeat(T.list.length - T.got) + (R ? ' (need ' + R.need + ')' : ' (' + T.got + ' of ' + T.list.length + ')')]);
    if (R) lines.unshift(['Town wrecked', pct + '% (need ' + R.pct + '%)']);
    T.clear();
    if (this.mix.chosen) lines.push(['Second disaster', EXTRA[this.mix.chosen].name]);
    if (this.total) lines.unshift(['Total destruction', '+' + this.total.toLocaleString()]);
    if (H.best > 1 && !R) lines.unshift(['Best combo', '\u00D7' + H.best + ' (' + H.bestN + ' hits)'], ['Combo bonus', '+' + Math.round(H.bonus).toLocaleString()]);
    // the road: wreck enough of this town (a score of 30 a building) and the next one opens
    if (C && C.lines) lines = C.lines(win); if (this.early) lines.push(['Time bonus', '+' + this.early.toLocaleString()]);
    const here = placeKey(), at = PATH.indexOf(here), opened = win ? g.profile.clear(this.road, here) : null;
    if (win) g.profile.beat(here); // its name shows on the globe from now on
    if (g.profile.level > r.level) { r.level = g.profile.level; r.levelUp = r.level > r.before; } // a new town: a level with it
    const done = at === PATH.length - 1 && win; // the last town wrecked: the road is done
    const nextKey = PATH[at + 1], nextOpen = at >= 0 && nextKey && at + 1 <= g.profile.reach(this.road);
    const road = at < 0 ? '' : done ? '<div class="lvl">That was the last town. The whole road is in ruins: you are the disaster</div>' : opened ? '<div class="lvl">New town open: ' + PLACES[opened].name + '</div>' : nextKey && !nextOpen ? '<div class="xp">' + (C ? C.goalText : R ? 'Wreck ' + R.pct + '% and ' + R.need + ' targets' : 'Score ' + goal.toLocaleString()) + ' here to open ' + PLACES[nextKey].name + '</div>' : '';
    if (G.abd && !C) lines.splice(2, 0, ['Beamed up', G.abd.toLocaleString()]);
    if (G.zom && !C) lines.splice(2, 0, ['Zombies made', G.zom.toLocaleString()]);
    if (this.tth) { // the tornado's own end screen (tt2ui.js): the result on the radar scope
      this.tth.end({ win, title: this.lost || (this.total ? 'TOTAL <i>DESTRUCTION!</i>' : win && C ? C.winTitle : null), bad: !!this.lost, rank, score: this.score, lines, delay: 1700, note: road.replace(/<[^>]+>/g, ''), next: nextOpen ? PLACES[nextKey].name : null, onNext: () => (C ? travel(nextKey, 'be', { kind: this.kind }) : g.journey(nextKey)), onAgain: () => this.start(),
        sub: (r.best ? 'New best!' : 'Best ' + best.toLocaleString()) + ' · +' + r.xp.toLocaleString() + ' XP' + (r.levelUp ? ' · Level ' + r.level + '!' : '') });
      return;
    }
    g.endScreen(this.end, '<h2>' + BE[this.kind].name + '</h2><div>Rank ' + rank + (r.best ? ' · new best!' : ' · best ' + best.toLocaleString()) + '</div>' +
      '<div class="stars" style="letter-spacing:0">' + rank + '</div>' +
      '<div class="score">Score ' + this.score.toLocaleString() + '</div>' +
      '<div class="xp">+' + r.xp.toLocaleString() + ' XP' + (r.levelUp ? ' · level up! Level ' + r.level : '') + '</div>' + road, lines,
      (nextOpen ? '<button class="zd-btn go" type="button" id="zd-next">On to ' + PLACES[nextKey].name + '</button>' : '') + '<button class="zd-btn' + (nextOpen ? '' : ' go') + '" type="button" id="zd-again">Again</button><button class="zd-btn" type="button" id="zd-other">Menu</button>');
    this.end.querySelector('#zd-again').onclick = () => this.start();
    this.end.querySelector('#zd-other').onclick = () => { location.href = location.pathname; };
    if (nextOpen) this.end.querySelector('#zd-next').onclick = () => g.journey(nextKey);
    setTimeout(() => { if (this.ended) this.end.hidden = false; }, 1700);
  }
}
