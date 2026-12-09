// Tornado Time 2: Zombie Air Raid. The gunship of Tornado Time's third game over this town, where the dead are up and biting.
// It is flown like the storm (tt2craft.js). Its door gun fires by itself at the nearest zombie; FIRE (or a double tap on the
// ground) sends a rocket, at the thickest of the horde in reach or at the place tapped. Kills are supplies: a big rocket, a
// salvo of three, then the nuke. The round is won the moment the horde is cut down to under a third of what it began as; it is
// lost on the clock, when the horde outgrows the town, when the spitters' acid brings the gunship down, or when the
// collateral bar fills: every civilian and every building hit is on your account.
import * as THREE from 'three';
import { Craft, Rays, clamp, rnd, townSize } from './tt2craft.js';
import { makeGunship, makeBomber } from './tt2units.js';
import { ST, KIND } from './people.js';
import { sfx } from './audio.js';
import { nuclearDamage } from './nuke.js';
import { craftLook, hordeOf, shipKey } from './tt2looks.js';

const HP = 200, AMMO = 12, NUKE_CD = 40, GUN_R = 30, AIM_R = 58;
const TIERS = [{ name: 'ROCKET', R: 6, cost: 1, icon: '\u{1F680}' }, { name: 'BIG ROCKET', R: 9, cost: 2, icon: '\u{1F680}' }, { name: 'SALVO', R: 9, cost: 3, n: 3, icon: '\u{1F680}' }, { name: 'NUKE', R: 9, cost: 3, icon: '\u{1F680}' }];
// the bomber's (Tornado Time's napalm bomber): it has no door gun; what it drops goes on burning (burn: seconds), and the fire
// takes whatever walks into it. The fire wall is five canisters laid in a row along the way it is flying
const BOMBS = [{ name: 'NAPALM', R: 8, cost: 1, burn: 5 }, { name: 'BIG BOMB', short: 'BIG', R: 13, cost: 2, burn: 3 }, { name: 'FIRE WALL', short: 'WALL', R: 7.5, cost: 3, n: 5, along: true, burn: 6 }, { name: 'NUKE', R: 7.5, cost: 3 }];
const CAN = new THREE.CylinderGeometry(0.5, 0.5, 2.2, 8).rotateX(Math.PI / 2), CANM = new THREE.MeshBasicMaterial({ color: 0xe8a33a });
const OPEN = [0, 0.12, 0.28, 0.48]; // the share of the first horde killed at which each opens (Tornado Time's supplies)
const BALL = new THREE.SphereGeometry(1, 8, 6), ACID = new THREE.MeshBasicMaterial({ color: 0x9aff3a }), RKT = new THREE.CylinderGeometry(0.28, 0.28, 2.6, 6).rotateX(Math.PI / 2), RKM = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
const _c = new THREE.Color(), _v = new THREE.Vector3();

export class AirCtl extends Craft {
  constructor(be, x, z) {
    const bm = shipKey() === 'bomber';
    super(be, x, z, bm ? { alt: 31, speed: 31, reach: 8, view: 8.2, dmg: 1 } : { alt: 23, speed: 25, reach: 8, view: 7, dmg: 1 });
    const g = be.g, P = g.people, city = g.city, B = city.bounds, u = townSize(city), scene = this.D.ctx.scene, L = this.look = craftLook(bm ? 'bomber' : 'heli');
    this.bomber = bm; this.T = bm ? BOMBS : TIERS; this.ammoMax = bm ? 10 : AMMO; this.burns = [];
    this.rotor = !bm; // (audio.js: the blades are heard)
    this.obj = bm ? makeBomber(L) : makeGunship(L); this.obj.rotation.order = 'YXZ'; scene.add(this.obj);
    this.rays = new Rays(scene, _c.set(L.ray).clone().multiplyScalar(3), 0.14);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, opacity: 0.85, depthTest: false, fog: false })); this.ring.renderOrder = 8; this.ring.frustumCulled = false; scene.add(this.ring);
    this.hp = HP; this.coll = 0; this.ammo = this.ammoMax; this.tier = 0; this.kills = 0; this.gunT = 0.5; this.fireT = 0; this.aimT = 0; this.aim = [x + 30, z]; this.locked = false; this.nukeT = 0; this.spitT = 4; this.scanT = 0; this.rockets = []; this.globs = []; this.chain = 0; this.chainT = 0; this.mult = 1; this.popN = 0; this.popT = 0; this.popAt = [x, z]; this.lastTap = null; this.held = false; this.saved = 0;
    // the horde's own look, painted on each of them as they turn
    const H = hordeOf().pal; if (H) { const zl = P.zombieLook; this.unpaint = () => { P.zombieLook = zl; }; P.zombieLook = function (i) { zl.call(P, i); const A = P.fa.arrays, o = i * 3, m = H.mix, hue = H.hue ? [[1, 0.3, 0.45], [0.3, 0.9, 0.4], [1, 0.8, 0.2], [0.4, 0.6, 1], [0.8, 0.4, 1]][i % 5] : null; for (let c = 0; c < 3; c++) { A.skin[o + c] += ((hue ? hue[c] : H.skin[c]) - A.skin[o + c]) * m; A.shirt[o + c] += ((hue ? hue[c] : H.shirt[c]) - A.shirt[o + c]) * m; A.pants[o + c] += ((hue ? hue[c] * 0.8 : H.pants[c]) - A.pants[o + c]) * m; } P.lookDirty = true; }; }
    // the outbreak: a few places in the streets, away from where the gunship comes in, and the people nearest them already bitten
    const spots = []; for (let i = 0; i < 90 && spots.length < 7 + Math.round(u * 5); i++) { const w = P.snapWalkable(rnd(B.x0 + 60, B.x1 - 60), rnd(B.z0 + 60, B.z1 - 60), 30); if (w && Math.hypot(w[0] - x, w[1] - z) > 140 && !spots.some((s) => Math.hypot(s[0] - w[0], s[1] - w[1]) < 60)) spots.push(w); }
    const out = []; for (let j = 0; j < P.active; j++) if (P.lvl[j] === -1 && P.isPrey(j) && P.kind[j] === KIND.CIVILIAN) { let d = 1e9; for (const s of spots) d = Math.min(d, Math.hypot(P.x[j] - s[0], P.z[j] - s[1])); out.push([d, j]); }
    out.sort((a, b) => a[0] - b[0]); const n0 = clamp(Math.round(out.length * 0.3), Math.min(30, out.length), Math.round(300 + 300 * u));
    for (let i = 0; i < n0; i++) { const j = out[i][1]; P.inf[j] = 1; P.inc[j] = P.inc0[j] = 0.6 + Math.random() * 3.5; P.dirty[j] = 1; }
    this.n0 = n0; this.goalN = Math.max(3, Math.round(n0 * 0.3)); this.over = Math.round(Math.max(n0 * 2.4, n0 + 120)); this.zNow = n0; this.civ0 = out.length - n0;
    this.base = { shot: P.stats.shot || 0, bombed: P.stats.bombed || 0, bc: P.stats.bombedCiv || 0, nc: P.stats.nukedCiv || 0, nz: P.stats.nukedZ || 0 };
    be.run = Math.round((110 + 70 * u) / 10) * 10;
    this.intro = (bm ? 'BOMBS AWAY! DRAG TO FLY.' : 'THE DEAD ARE UP! DRAG TO FLY.') + '\nCUT THE HORDE TO ' + this.goalN + '. SPARE THE LIVING!';
    this.goalText = 'Cut the horde to ' + this.goalN; this.winTitle = 'HORDE <i>CUT DOWN!</i>';
    this.ticks = OPEN.slice(1).map((v, i) => [Math.round(v / 0.6 * 100), ['BIG', bm ? 'WALL' : 'SALVO', 'NUKE'][i]]); this.meters = [['\u{1F6E1}\u{FE0F}', '#5ad6ff'], ['⚠\u{FE0F}', '#ff5a3a', true]]; this.goals = ['\u{1F9DF} HORDE', '\u{1F465} ALIVE'];
  }
  hurt(d) { if (this.why) return; this.hp = clamp(this.hp - d, 0, HP); if (d > 0) { this.hitT = 0.4; this.be.hits.pop(this.x, this.y + 3, this.z, '-ARMOR', 'car'); } if (this.hp <= 0) this.why = 'SHOT <i>DOWN!</i>'; }
  blame(n) { if (this.why) return; this.coll = Math.min(100, this.coll + n); if (this.coll >= 100) this.why = 'GROUNDED!'; }
  won() { return this.be.t > 7 && this.zNow <= this.goalN; }
  face() { return { badge: this.tier >= 3 ? '☢' : (this.bomber ? 'B' : 'R') + (this.tier + 1), lvl: this.tier, bar: this.kills / (this.n0 * 0.6), meters: [this.hp / HP, this.coll / 100], goals: [[this.zNow + ' → ' + this.goalN, this.zNow <= this.goalN], [String(this.alive0 ?? this.civ0), false]], pct: ['☠\u{FE0F} ' + this.kills + ' KILLS', false] }; }
  grade(win) { const be = this.be; if (win) { const f = 1 - be.t / be.run, c = this.coll; return f > 0.35 && c < 25 ? 'S' : f > 0.15 && c < 50 ? 'A' : 'B'; } const p = clamp((this.n0 - this.zNow) / Math.max(1, this.n0 - this.goalN), 0, 1); return p > 0.7 ? 'C' : p > 0.35 ? 'D' : 'F'; }
  lines(win) { const L = [['Zombies killed', this.kills], ['Horde left', this.zNow + ' (cut to ' + this.goalN + ')'], ['Collateral', Math.round(this.coll) + '%'], ['Armour left', Math.round(this.hp / HP * 100) + '%']]; if (win && this.saved) L.push(['Living saved', this.alive0 + ' (+' + this.saved.toLocaleString() + ')']); return L; }
  hudBuild(X) {
    const mk = (cls, html, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'xb ' + cls; b.innerHTML = html; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(true); }); const up = () => fn(false); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); X.appendChild(b); return b; };
    this.bFire = mk('', (this.bomber ? '\u{1F525}' : '\u{1F680}') + '<small>FIRE</small>', (on) => { this.held = on; if (on) this.fire(); });
    this.bNuke = mk('sm', '☢\u{FE0F}<small>NUKE</small><i class="cd"></i>', (on) => { if (on) this.nuke(); }); this.bNuke.hidden = true;
  }
  // a tap flies there; a second tap on the same place sends a rocket to it
  tap(x, z) { const t = performance.now(), l = this.lastTap; if (l && t - l[2] < 380 && Math.hypot(l[0] - x, l[1] - z) < 16) { this.lastTap = null; this.fire(x, z); return; } this.lastTap = [x, z, t]; this.moveTo = [x, z]; }
  kill(n, x, z, pts = 100) {
    if (n <= 0) return; const be = this.be; this.kills += n; this.chain += n; this.chainT = 2.6; this.mult = 1 + Math.min(4, Math.floor(this.chain / 8)); const p = n * pts * this.mult; be.extra += p; this.popN += p; this.popAt = [x, z];
    let t = 0; for (let i = 0; i < OPEN.length; i++) if (this.kills / this.n0 >= OPEN[i]) t = i;
    if (t > this.tier) { this.tier = t; this.hp = Math.min(HP, this.hp + 40); this.ammo = this.ammoMax; be.tth.banner('SUPPLIES! ' + this.T[t].name, 2.6); sfx('chime', this.x, this.y, this.z, { rate: 0.8 }); if (t >= 3 && this.bNuke) this.bNuke.hidden = false; }
  }
  // FIRE: the weapon the supplies have reached, at (x, z) or where the ring is
  fire(x, z) {
    const be = this.be; if (be.ended || be.g.paused || this.fireT > 0 || this.why) return; const T = this.T[Math.min(2, this.tier)];
    if (this.ammo < T.cost) { if (!this.dryT || performance.now() - this.dryT > 900) { this.dryT = performance.now(); be.tth.banner('RELOADING', 0.8); } return; }
    if (x == null) { x = this.aim[0]; z = this.aim[1]; } this.ammo -= T.cost; this.fireT = 0.34;
    const n = T.n || 1, a0 = Math.atan2(x - this.x, z - this.z), mid = (n - 1) / 2;
    if (T.along) { const moving = Math.hypot(this.vx, this.vz) > 2, a = moving ? this.hdg : a0; for (let i = 0; i < n; i++) this.rocket(x + Math.sin(a) * (i - mid) * 11, z + Math.cos(a) * (i - mid) * 11, T.R, i, T.burn); } // a row along the way it flies
    else for (let i = 0; i < n; i++) { const off = (i - mid) * 11, tx = x + Math.cos(a0) * off, tz = z - Math.sin(a0) * off; this.rocket(tx, tz, T.R, i, T.burn); }
  }
  rocket(tx, tz, R, i = 0, burn = 0) {
    const bm = this.bomber, U = this.obj.userData, pod = bm ? U.bay : U.pods ? U.pods[i % U.pods.length] : [0, 1, 2], m = new THREE.Mesh(bm ? CAN : RKT, bm ? CANM : RKM); this.obj.updateMatrixWorld(); this.obj.localToWorld(m.position.set(pod[0], pod[1], pod[2]));
    const to = new THREE.Vector3(tx, 0.5, tz), T = Math.max(0.25, m.position.distanceTo(to) / (bm ? 52 : 85)) + (bm ? i * 0.13 : 0); m.lookAt(to); this.D.ctx.scene.add(m);
    this.rockets.push({ m, vel: to.clone().sub(m.position).divideScalar(T), t: T, tx, tz, R, burn, puff: bm ? 1e9 : 0 }); sfx('whoosh', m.position.x, m.position.y, m.position.z, { gain: 0.7, rate: 1.1 + i * 0.1 });
  }
  explode(x, z, R, burn = 0) {
    if (burn) this.burns.push({ x, z, R: R * 0.85, t: burn, tick: 0.5, fx: 0 });
    const D = this.D, { people, fire } = D.ctx, r = people.blast(x, z, R, true);
    fire.burst(x, 2, z, 14, R * 0.42); fire.burst(x + R * 0.3, 1.5, z - R * 0.2, 8, R * 0.3); fire.dustCloud(x, z, R * 0.8, 10); D.shake(R > 9 ? 0.45 : 0.28); sfx(R > 9 ? 'boomBig' : 'boom', x, 1, z, { gain: 0.9 });
    this.kill(r.zk, x, z); if (r.ck) { this.blame(r.ck * 2); this.be.extra -= 500 * r.ck; this.be.hits.pop(x, 6, z, 'CIVILIAN! -' + (500 * r.ck).toLocaleString(), 'car'); }
  }
  nuke() {
    const be = this.be; if (this.tier < 3 || this.nukeT > 0 || be.ended || be.g.paused || this.why) return;
    this.nukeT = NUKE_CD; this.nukeN = 3; const [x, z] = this.aim; nuclearDamage(this.D, x, z, 30, { mini: true, clean: true, byPlayer: true }); sfx('nuke', x, 0, z); be.tth.banner('NUKE AWAY!', 2);
  }
  onEvent(e) { if (e.type === 'collapse') { this.blame(0.5); this.be.extra -= 250; this.be.hits.pop(e.x, 12, e.z, 'BUILDING! -250', 'car'); } }
  // where FIRE would land: the zombie in reach with the most of its kind round it and the fewest of the living
  takeAim() {
    const P = this.D.ctx.people, T = this.T[Math.min(2, this.tier)], R = T.R, c = []; P.around(this.x, this.z, AIM_R, (j, d2) => { if (P.st[j] === ST.ZOMBIE && d2 > 64) c.push(j); });
    let best = -1, bs = 0; const step = Math.max(1, Math.floor(c.length / 36));
    for (let i = 0; i < c.length; i += step) { const j = c[i]; let s = 0; P.around(P.x[j], P.z[j], R, (k) => { const st = P.st[k]; if (st === ST.ZOMBIE || st === ST.TURNING) s += 1; else if (P.isPrey(k)) s -= 6; }); if (s > bs) { bs = s; best = j; } }
    this.locked = best >= 0; if (this.locked) this.aim = [P.x[best], P.z[best]]; else { const v = Math.hypot(this.vx, this.vz) > 2; this.aim = [this.x + (v ? Math.sin(this.hdg) : 0) * 26, this.z + (v ? Math.cos(this.hdg) : 1) * 26]; }
  }
  update(h) {
    const be = this.be; if (be.ended || !h) return;
    const D = this.D, { people: P, fire } = D.ctx, S = P.stats;
    if (this.why) { fire.burst(this.x, this.y, this.z, 16, 6); fire.dustCloud(this.x, this.z, 14, 20); sfx('boomBig', this.x, this.y, this.z); D.shake(1); if (this.hp <= 0) this.gone = true; be.lose(this.why); return; }
    this.fly(h); this.fireT -= h; this.nukeT = Math.max(0, this.nukeT - h); this.hitT = Math.max(0, (this.hitT || 0) - h); this.ammo = Math.min(this.ammoMax, this.ammo + h / 1.3);
    if ((this.chainT -= h) <= 0 && this.chain) { this.chain = 0; this.mult = 1; } be.hits.mult = this.mult;
    if ((this.scanT -= h) <= 0) { // twice a second: the horde counted, and what the shots, blasts and the nuke took since the last count
      this.scanT = 0.5; let z = 0, a = 0; for (let j = 0; j < P.active; j++) { const s = P.st[j]; if (s === ST.ZOMBIE || s === ST.TURNING || s === ST.PILE || s === ST.CLIMB) z++; else if (P.inf[j] && s !== ST.DEAD && s !== ST.EVAC) z++; else if (P.kind[j] === KIND.CIVILIAN && s !== ST.DEAD && s !== ST.EVAC) a++; }
      this.zNow = z; this.alive0 = a; const b = this.base, nz = (S.nukedZ || 0) - b.nz, nc = (S.nukedCiv || 0) - b.nc;
      if (nz > 0) { this.kill(nz, this.aim[0], this.aim[1]); b.nz += nz; } if (nc > 0) { this.blame(nc); be.extra -= 250 * nc; b.nc += nc; }
      if (be.t > 7 && z >= this.over && !this.why) this.why = 'TOWN <i>OVERRUN!</i>';
      if (this.won()) { this.saved = a * 100; be.extra += this.saved; } // (the round ends on this count: the living are paid out)
    }
    if ((this.aimT -= h) <= 0) { this.aimT = 0.22; this.takeAim(); }
    if (this.held) this.fire();
    if (!this.bomber && (this.gunT -= h) <= 0) { // the door gun: the nearest zombie in the street
      this.gunT = 0.4; let tg = -1, bd = 1e9; P.around(this.x, this.z, GUN_R, (j, d2) => { if (d2 < bd && P.st[j] === ST.ZOMBIE) { bd = d2; tg = j; } });
      if (tg >= 0) {
        const tx = P.x[tg], tz = P.z[tg], U = this.obj.userData; if (U.muzzle) U.muzzle.getWorldPosition(_v); else _v.set(this.x, this.y, this.z);
        this.rays.shot(_v.x, _v.y, _v.z, tx + rnd(-0.4, 0.4), 0.6, tz + rnd(-0.4, 0.4), 0.07); this.gunAt = Math.atan2(tx - this.x, tz - this.z); sfx('shot', this.x, this.y, this.z, { gain: 0.32, rate: 1.25 });
        P.kill(tg, (tx - this.x) * 0.05, (tz - this.z) * 0.05, 'shot'); if (P.st[tg] === ST.DEAD) this.kill(1, tx, tz, P.ztype(tg).hp > 1 ? 250 : 100);
      }
    }
    if ((this.spitT -= h) <= 0) { // the spitters (and every ninth of the rest): acid lobbed at where the gunship is now
      this.spitT = rnd(1.1, 1.9); let n = 0; P.around(this.x, this.z, 44, (j) => { if (n < 2 && P.st[j] === ST.ZOMBIE && (P.ztype(j).spit || j % 9 === 0) && Math.random() < 0.5) { n++; const m = new THREE.Mesh(BALL, ACID); m.scale.setScalar(0.9); m.position.set(P.x[j], 1.6, P.z[j]); D.ctx.scene.add(m); this.globs.push({ m, x0: P.x[j], z0: P.z[j], x1: this.x, y1: this.y, z1: this.z, t: 0, T: 1.25 }); } });
      if (n) sfx('splash', this.x, 2, this.z, { gain: 0.3, rate: 1.6 });
    }
    for (let i = this.globs.length - 1; i >= 0; i--) { const s = this.globs[i]; s.t += h; const k = Math.min(1, s.t / s.T); s.m.position.set(s.x0 + (s.x1 - s.x0) * k, 1.6 + (s.y1 - 1.6) * k + Math.sin(k * Math.PI) * 9, s.z0 + (s.z1 - s.z0) * k);
      if (k >= 1) { D.ctx.scene.remove(s.m); this.globs.splice(i, 1); if (Math.hypot(this.x - s.x1, this.z - s.z1) < 8) { this.hurt(12); sfx('splash', this.x, this.y, this.z, { gain: 0.8 }); } } }
    for (let i = this.rockets.length - 1; i >= 0; i--) { const r = this.rockets[i]; r.t -= h; r.m.position.addScaledVector(r.vel, h); if ((r.puff -= h) <= 0) { r.puff = 0.05; fire.burst(r.m.position.x, r.m.position.y, r.m.position.z, 1, 0.9); }
      if (r.t <= 0) { D.ctx.scene.remove(r.m); this.rockets.splice(i, 1); this.explode(r.tx, r.tz, r.R, r.burn); } }
    for (let i = this.burns.length - 1; i >= 0; i--) { const b = this.burns[i]; b.t -= h; // the napalm goes on burning: flames over the patch, and what is in it or walks into it burns
      if ((b.fx -= h) <= 0) { b.fx = 0.14; const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * b.R; fire.burst(b.x + Math.cos(a) * r, 0.8, b.z + Math.sin(a) * r, 2, b.R * 0.24); }
      if ((b.tick -= h) <= 0) { b.tick = 0.5; const r = P.blast(b.x, b.z, b.R, true); this.kill(r.zk, b.x, b.z); if (r.ck) { this.blame(r.ck * 2); be.extra -= 500 * r.ck; be.hits.pop(b.x, 6, b.z, 'CIVILIAN! -' + (500 * r.ck).toLocaleString(), 'car'); } }
      if (b.t <= 0) this.burns.splice(i, 1); }
    if ((this.popT -= h) <= 0 && this.popN) { be.hits.pop(this.popAt[0], 5, this.popAt[1], '+' + this.popN.toLocaleString() + (this.mult > 1 ? ' x' + this.mult : ''), 'car'); this.popN = 0; this.popT = 0.4; }
    this.rays.update(h);
  }
  // the horde on the map
  dots(g, P2, dpr) { const P = this.D.ctx.people; g.fillStyle = '#9aff3a'; const s = 2 * dpr; for (let j = 0; j < P.active; j++) if (P.st[j] === ST.ZOMBIE) { const [x, y] = P2(P.x[j], P.z[j]); g.fillRect(x - s / 2, y - s / 2, s, s); } }
  sync(dt, t) {
    const o = this.obj, U = o.userData, v = Math.hypot(this.vx, this.vz) / this.speed; o.position.set(this.x, this.y + Math.sin(t * 1.7) * 0.25, this.z);
    let d = this.hdg - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, dt * 7); o.rotation.x += (v * 0.16 - o.rotation.x) * Math.min(1, dt * 4); o.rotation.z += (clamp(-d * 1.2, -0.35, 0.35) - o.rotation.z) * Math.min(1, dt * 4);
    if (U.rotor) U.rotor.rotation.y += dt * 26; if (U.tail) U.tail.rotation.x += dt * 34; if (U.props) for (const q of U.props) q.rotation.z += dt * 30;
    if (U.gun && this.gunAt != null) { let g = this.gunAt - o.rotation.y - U.gun.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); U.gun.rotation.y += g * Math.min(1, dt * 10); }
    const T = this.T[Math.min(2, this.tier)], R = this.ring; R.position.set(this.aim[0], 0.6, this.aim[1]); R.scale.setScalar(T.R * (1 + Math.sin(t * 6) * 0.04)); R.material.opacity = this.locked ? 0.9 : 0.35; R.material.color.set(this.ammo >= T.cost ? 0xff5a3a : 0x8a8a8a); R.visible = !this.gone;
    if (this.bFire) { const a = Math.floor(this.ammo), s = (T.short || T.name.replace('BIG ROCKET', 'BIG')) + ' ' + a; if (s !== this.fireS) { this.fireS = s; this.bFire.lastChild.textContent = s; this.bFire.classList.toggle('off', a < T.cost); } }
    if (this.bNuke && !this.bNuke.hidden) { const c = Math.round(this.nukeT / NUKE_CD * 100); if (c !== this.cdV) { this.cdV = c; this.bNuke.lastChild.style.height = c + '%'; this.bNuke.classList.toggle('off', c > 0); } }
    this.camera(dt);
  }
  dispose() {
    const scene = this.D.ctx.scene; scene.remove(this.obj, this.ring); this.ring.geometry.dispose(); this.ring.material.dispose(); this.rays.dispose(); if (this.unpaint) this.unpaint();
    for (const r of this.rockets) scene.remove(r.m); for (const s of this.globs) scene.remove(s.m); this.rockets.length = this.globs.length = this.burns.length = 0; if (this.be.hits) this.be.hits.mult = 1;
  }
}
