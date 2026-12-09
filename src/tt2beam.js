// Tornado Time 2: Beam 'Em Up! The saucer of Tornado Time's second game over this town. It is flown like the storm (tt2craft.js);
// its beam takes whoever is under it, by itself; its death ray fires by itself at the nearest building; a tap on an enemy
// rays it. Everyone beamed fills the bar, E1 to E5: a heavier ray, three rays, a mini nuke, a big nuke. The army (tt2foes.js:
// tanks and squads, here aiming up) drains its energy, which is its life; the beamed and the big targets give some back.
// The round is won the moment enough are beamed, enough of the town is down and two of its targets have fallen.
import * as THREE from 'three';
import { Craft, Rays, clamp, townSize } from './tt2craft.js';
import { makeSaucer } from './tt2units.js';
import { beamMesh } from './aliens.js';
import { ST } from './people.js';
import { sfx } from './audio.js';
import { nuclearDamage } from './nuke.js';
import { craftLook } from './tt2looks.js';

const E_MAX = 200, LV = [0, 0.15, 0.35, 0.6, 0.9], NAMES = ['DEATH RAY', 'HEAVY RAY', 'TRIPLE RAY', 'MINI NUKE', 'BIG NUKE'], NUKE_CD = 25;
const _c = new THREE.Color();

export class BeamCtl extends Craft {
  constructor(be, x, z) {
    super(be, x, z, { alt: 24, speed: 26, reach: 8.5, view: 7.5, dmg: 0.45 });
    const g = be.g, city = g.city, u = townSize(city), scene = this.D.ctx.scene, L = this.look = craftLook('ufo');
    this.obj = makeSaucer(L); this.obj.scale.setScalar(0.72); this.beam = beamMesh(); this.beam.material.uniforms.uColor.value.copy(_c.set(L.glow)).multiplyScalar(1.6); scene.add(this.obj, this.beam);
    this.rays = new Rays(scene, _c.set(L.ray || L.glow).clone().multiplyScalar(4), 0.32);
    this.energy = E_MAX; this.beamed = 0; this.lv = 0; this.lift = []; this.car = null; this.n = 0; this.rayT = 1.2; this.nukeT = 0; this.hp = new Map(); this.cur = []; this.want = -1; this.popN = 0; this.popT = 0; this.kills = 0;
    let out = 0; { const p = g.people; for (let j = 0; j < p.active; j++) if (p.lvl[j] === -1 && p.isPrey(j)) out++; } // who is out in the streets to be taken
    this.tgN = be.targets.list.length;
    this.need = { abd: Math.max(12, Math.min(Math.round(110 + 130 * u), Math.round(out * 0.4))), pct: Math.round(30 - 12 * u), tg: Math.min(2, this.tgN) };
    be.run = Math.round((150 + 150 * u) / 10) * 10;
    this.intro = 'DRAG TO FLY. THE BEAM DOES THE REST.\nBEAM ' + this.need.abd + ', WRECK ' + this.need.pct + '% AND ' + this.need.tg + ' TARGETS!';
    this.goalText = 'Beam ' + this.need.abd + ', wreck ' + this.need.pct + '% and ' + this.need.tg + ' targets'; this.winTitle = 'TOWN <i>ABDUCTED!</i>';
    this.ticks = [[15, 'E2'], [35, 'E3'], [60, 'E4'], [90, 'E5']]; this.meters = [['⚡', '#5ad6ff']]; this.goals = ['\u{1F47D} BEAMED'];
    this.foeOpts = { craft: true, hurt: '-ENERGY', bolt: (bx, by, bz) => { this.ray(bx, by, bz); this.kills++; } };
  }
  rankNow() { return this.lv; } // (the army's tanks can be taken from E3)
  hurt(d) { if (this.shot) return; this.energy = clamp(this.energy - d, 0, E_MAX); if (d > 0) this.hitT = 0.35; if (this.energy <= 0) this.shot = true; }
  won() { const N = this.need; return this.beamed >= N.abd && Math.round(this.be.pctDown()) >= N.pct && this.be.targets.got >= N.tg; }
  face() { const N = this.need, pct = Math.round(this.be.pctDown()); return { badge: 'E' + (this.lv + 1), lvl: this.lv, bar: this.beamed / N.abd, meters: [this.energy / E_MAX], goals: [[this.beamed + '/' + N.abd, this.beamed >= N.abd]], pct: ['\u{1F4A5} ' + pct + '% / ' + N.pct + '%', pct >= N.pct], tgNeed: N.tg }; }
  grade(win) { const N = this.need, be = this.be; if (win) { const f = 1 - be.t / be.run; return f > 0.4 ? 'S' : f > 0.2 ? 'A' : 'B'; } const p = (Math.min(1, this.beamed / N.abd) + Math.min(1, be.pctDown() / N.pct) + Math.min(1, be.targets.got / Math.max(1, N.tg))) / 3; return p > 0.75 ? 'C' : p > 0.4 ? 'D' : 'F'; }
  lines() { const N = this.need, be = this.be; return [['Beamed up', this.beamed + ' (need ' + N.abd + ')'], ['Town wrecked', Math.round(be.pctDown()) + '% (need ' + N.pct + '%)'], ['Targets', be.targets.got + ' of ' + this.tgN + ' (need ' + N.tg + ')'], ['Energy left', Math.round(this.energy / E_MAX * 100) + '%'], ['Army rayed', this.kills]]; }
  hudBuild(X) {
    const b = this.bNuke = document.createElement('button'); b.type = 'button'; b.className = 'xb'; b.hidden = true; b.innerHTML = '☢️<small>NUKE</small><i class="cd"></i>';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.nuke(); }); X.appendChild(b);
  }
  tap(x, z) { this.moveTo = [x, z]; this.want = -1; this.D.ctx.city.buildingsNear(x, z, 3, (k) => { if (this.want < 0) this.want = k; }); } // a building tapped: the ray takes that one first
  // one of the beamed aboard
  got(n) {
    const N = this.need; this.beamed += n; this.hurt(-n); this.popN += n;
    let lv = 0; for (let i = 0; i < LV.length; i++) if (this.beamed / N.abd >= LV[i]) lv = i;
    if (lv > this.lv) { this.lv = lv; this.boostT = 3; this.be.tth.banner('E' + (lv + 1) + '! ' + NAMES[lv], 2.6); sfx('warp', this.x, this.y, this.z, { gain: 0.8 }); if (lv >= 3 && this.bNuke) { this.bNuke.hidden = false; this.bNuke.lastChild.previousSibling.textContent = lv >= 4 ? 'BIG NUKE' : 'NUKE'; } }
  }
  ray(x, y, z) { this.rays.shot(this.x, this.y - 1.2, this.z, x, y, z, 0.2); this.D.ctx.fire.burst(x, y, z, 7, 2.2); sfx('laser', x, y, z, { gain: 0.45, rate: 0.9 + Math.random() * 0.3 }); }
  // the death ray: the tapped building if it is near, else the nearest (three of them from E3); a building takes a hit for every 4 m of its height
  autoRay() {
    const D = this.D, city = D.ctx.city, R = 34, near = []; city.buildingsNear(this.x, this.z, R, (k, d) => near.push([k === this.want ? -1 : d, k])); if (!near.length) return;
    near.sort((a, b) => a[0] - b[0]); const n = this.lv >= 2 ? 3 : 1, dmg = this.lv === 1 ? 2 : 1; // (E2: one heavy ray; from E3: three)
    for (let i = 0; i < Math.min(n, near.length); i++) {
      const k = near[i][1], b = city.buildings[k], cx = clamp(this.x, b.x0, b.x1), cz = clamp(this.z, b.z0, b.z1);
      let hp = this.hp.get(k); if (hp == null) hp = Math.max(1, Math.ceil((b.top - b.baseY) / 4)); hp -= dmg; this.hp.set(k, hp);
      this.ray(cx, b.top - 0.5, cz);
      if (hp <= 0) { const big = this.be.targets.list.some((p) => p.k === k && !p.done); D.destroyBuilding(k, 'collapse', { dir: Math.atan2((b.z0 + b.z1) / 2 - this.z, (b.x0 + b.x1) / 2 - this.x) }); if (big) { this.hurt(-35); this.boostT = 4; } } // a big target: energy back and a burst of speed
    }
  }
  nuke() {
    if (this.lv < 3 || this.nukeT > 0 || this.be.ended || this.be.g.paused) return;
    const big = this.lv >= 4; this.nukeT = NUKE_CD; nuclearDamage(this.D, this.x, this.z, big ? 80 : 30, { mini: !big, clean: true, byPlayer: true }); sfx('nuke', this.x, 0, this.z);
    this.be.tth.banner(big ? 'BIG NUKE!' : 'MINI NUKE!', 2);
  }
  update(h) {
    const be = this.be; if (be.ended || !h) return;
    if (this.shot) { const f = this.D.ctx.fire; f.burst(this.x, this.y, this.z, 16, 6); f.dustCloud(this.x, this.z, 14, 20); sfx('boomBig', this.x, this.y, this.z); this.D.shake(1); this.gone = true; be.lose('SHOT <i>DOWN!</i>'); return; }
    const D = this.D, { people, traffic } = D.ctx; this.fly(h); this.nukeT = Math.max(0, this.nukeT - h); this.hitT = Math.max(0, (this.hitT || 0) - h);
    if ((this.n -= h) <= 0) { // the beam takes who is under it (two at a time, ten on their way up at once), and a car
      this.n = 0.25; let got = 0;
      people.around(this.x, this.z, this.reach * 0.95, (j) => { if (got < 2 && this.lift.length < 10 && people.grab(j)) { this.lift.push(j); got++; } });
      if (!this.car) traffic.near(this.x, this.z, 8, (car) => { if (!this.car && !car.mission && !car.gone && (car.mode === 0 || car.mode === 2) && Math.hypot(car.x - this.x, car.z - this.z) < 8 && traffic.grab(car)) this.car = car; });
    }
    for (let k = this.lift.length - 1; k >= 0; k--) {
      const j = this.lift[k]; if (people.st[j] !== ST.EXT) { this.lift.splice(k, 1); continue; }
      const f = Math.min(1, h * 3.5); people.x[j] += (this.x - people.x[j]) * f; people.z[j] += (this.z - people.z[j]) * f; people.y[j] += 11 * h;
      if (people.y[j] > this.y - 2.5) { people.st[j] = ST.EVAC; people.lvl[j] = -1; people.stats.abducted++; this.lift.splice(k, 1); this.got(1); }
    }
    if (this.car) { const c = this.car, f = Math.min(1, h * 3); c.x += (this.x - c.x) * f; c.z += (this.z - c.z) * f; c.y = (c.y || 0) + 11 * h; c.yaw += h * 2; if (c.y > this.y - 3) { traffic.remove(c); this.car = null; be.extra += 110; be.hits.pop(this.x, this.y, this.z, '\u{1F697} +150', 'car'); } }
    if ((this.popT -= h) <= 0 && this.popN) { be.hits.pop(this.x, 5, this.z,'\u{1F47D} +' + this.popN * 30, 'car'); sfx('chime', this.x, this.y, this.z, { gain: 0.35, rate: 1.2 + Math.min(0.6, this.popN * 0.1) }); this.popN = 0; this.popT = 0.45; }
    if ((this.rayT -= h) <= 0) { this.rayT = 0.5; this.autoRay(); }
    this.rays.update(h);
  }
  sync(dt, t) {
    const o = this.obj, U = o.userData, on = this.lift.length || this.car ? 1 : 0.35; o.position.set(this.x, this.y + Math.sin(t * 2) * 0.4, this.z);
    if (U.spin) U.spin.rotation.y += dt * 2.2; o.rotation.x = this.vz * 0.008; o.rotation.z = -this.vx * 0.008;
    if (U.lamps) U.lamps.color.set(this.hitT > 0 ? 0xff3a2a : this.look.glow); // hit: the rim flashes red
    const b = this.beam; b.visible = !this.gone; b.position.set(this.x, o.position.y - 1.2, this.z); b.scale.set(1.2, Math.max(1, o.position.y - 1.2), 1.2); b.material.uniforms.uTime.value = t; b.material.uniforms.uOn.value += (on - b.material.uniforms.uOn.value) * Math.min(1, dt * 6);
    if (this.bNuke && !this.bNuke.hidden) { const v = Math.round(this.nukeT / NUKE_CD * 100); if (v !== this.cdV) { this.cdV = v; this.bNuke.lastChild.style.height = v + '%'; this.bNuke.classList.toggle('off', v > 0); } }
    this.camera(dt);
  }
  dispose() {
    const { scene, people, traffic } = this.D.ctx; scene.remove(this.obj, this.beam); this.beam.material.dispose(); this.rays.dispose();
    for (const j of this.lift) if (people.st[j] === ST.EXT) people.fling(j, 0, 0, 0); this.lift.length = 0; if (this.car) { traffic.fling(this.car, 0, 0, 0); this.car = null; }
  }
}
