// Tornado Time 2: Tornado Time's own storm (src/tt1/tornado.js: the funnel, its cap and swirls, the junk riding it, its
// lightning, and buildings cracked into real pieces with wreck.js) put down in My Little Disaster's town. The town is K
// times Tornado Time's size, so the storm's group is scaled by K and the wreckage moves K times as far (setWorldScale).
// Its dust, sparks and blasts go through the town's own fire and dust (fx below), a little at a time.
import * as THREE from 'three';
import { createTwisters, setWorldScale } from './tt1/tornado.js';

export const K = 4, S0 = 0.34, MAX_S = 3; // the town against Tornado Time's; the storm's scale at size 1; its final size
export const visOf = (s) => 1 + (s - 1) * 2.5; // how big the storm looks (and reaches) at size s: as Tornado Time at the start, twice its size at F5 (Sean, 2026-12-05)
export const rankOf = (s) => Math.min(5, Math.floor(((s - 1) / (MAX_S - 1)) * 5 + 0.02)); // F0 to F5, as in Tornado Time

// Tornado Time's fx calls (sizes in its own units) onto the town's fire system, rate-limited: Tornado Time throws a puff of
// dust every few frames, and each of the town's dust clouds is dozens of particles
function makeFx(fire) {
  let dustAt = 0, burstAt = 0;
  const now = () => performance.now(), v = (p) => p || { x: 0, y: 0, z: 0 };
  // the funnel's own foot throws dust every few frames with a drift (vx): the funnel's ground swirl already shows that, so it is
  // dropped (the town's dust clouds are big and grey and hid the action); a building coming down still raises a small cloud
  const dust = (p, size = 1, vx) => { if (vx !== undefined) return; const t = now(); if (t - dustAt < 250) return; dustAt = t; p = v(p); fire.dustCloud(p.x, p.z, Math.min(7, size * K * 0.6), Math.min(10, size * K)); };
  const burst = (p, n = 6, size = 1) => { const t = now(); if (t - burstAt < 60) return; burstAt = t; p = v(p); fire.burst(p.x, Math.max(0.5, p.y || 0), p.z, Math.min(14, n), Math.min(4, size * K * 0.5)); };
  return {
    dust, sparks: (p, n) => burst(p, Math.round((n || 6) / 2), 0.4), bit: () => {}, scorch: () => {}, glow: () => {}, shock: () => {}, flash: () => {}, ember: () => {}, spray: () => {}, pool: () => {},
    puff: (kind, p, s = 1) => { if (kind === 'flame') burst(p, 3, s * 0.6); else dust(p, s * 0.7); },
    explode: (p, s = 1) => { p = v(p); fire.blast(p.x, p.z, Math.min(40, s * K * 4)); },
    zap: (p) => burst(p, 8, 0.6), ignite: () => {},
  };
}

export class Storm {
  constructor(D, skinKey) {
    setWorldScale(K);
    this.D = D; const { scene, fire } = D.ctx;
    this.fx = makeFx(fire); this.shells = [];
    this.tws = createTwisters(scene, { onBolt: () => {} }); this.tws.setFx(this.fx);
    const B = D.ctx.city.bounds; if (this.tws.setBounds) this.tws.setBounds({ x: (B.x1 - B.x0) / 2, z: (B.z1 - B.z0) / 2 });
    this.g = this.tws.make(true, [], skinKey && skinKey !== 'classic' ? skinKey : null); scene.add(this.g); this.tw = this.g.userData.twister;
  }
  place(x, z, s) { this.g.position.set(x, 0, z); this.g.scale.setScalar(S0 * K * visOf(s)); }
  // a torn building's copy is hidden once it has been cut into pieces: then it leaves the scene
  update(dt) { this.tws.update(dt); const S = this.shells; for (let i = S.length - 1; i >= 0; i--) if (!S[i].visible) { if (S[i].parent) S[i].parent.remove(S[i]); S.splice(i, 1); } }
  strike(x, z) { this.tws.strikeAt(this.tw, new THREE.Vector3(x, 0.2, z)); }
  // a building torn down: its own copy cracks, rises and is cut into pieces that the funnel takes
  // another storm in the same set (the rival): Tornado Time's rogue look, purple and pink
  extra(skin) { const g = this.tws.make(true, [], null, { skin }); g.scale.setScalar(0.001); this.D.ctx.scene.add(g); return g; }
  drop(g) { this.tws.remove(g, true); }
  tear(shell, b, tw = this.tw) {
    this.D.ctx.scene.add(shell); shell.updateMatrixWorld(true); this.shells.push(shell);
    const box = new THREE.Box3().setFromObject(shell), size = box.getSize(new THREE.Vector3()), centre = new THREE.Vector3((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2);
    this.tws.tear(shell, centre, size, tw);
  }
  dispose() { this.tws.clear(); this.tws.remove(this.g, true); for (const sh of this.shells) if (sh.parent) sh.parent.remove(sh); this.shells.length = 0; }
}
