// Buildings the tornado takes come apart: the standing shell shrinks, twists and sinks while chunks peel off it, get sucked
// in, spiral up round the funnel and are flung out. All chunks are one pooled InstancedMesh (at most MAX live at once).
import * as THREE from 'three';

const MAX = 150;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Shred {
  constructor(scene, tw) {
    this.scene = scene; this.tw = tw;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), MAX);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX; i++) this.mesh.setColorAt(i, _c.set(0x888888));
    scene.add(this.mesh);
    this.P = []; for (let i = 0; i < MAX; i++) this.P.push({ on: false });
    this.hi = 0; this.shells = [];
  }

  // shell: the building's own copy (city.extractBuilding); b: its footprint { x0, x1, z0, z1, baseY, top, wallCol }
  add(shell, b) {
    const hgt = b.top - b.baseY, w = Math.max(b.x1 - b.x0, b.z1 - b.z0);
    shell.updateMatrixWorld(true); this.scene.add(shell);
    const dur = 1.5 + Math.min(1.5, hgt * 0.04);
    this.shells.push({ g: shell, b, hgt, dur, t: 0, spawned: 0, n: Math.min(30, 9 + Math.round(hgt * 1.1)), w, ph: Math.random() * 6.28, x: shell.position.x, z: shell.position.z,
      hex: new THREE.Color(b.wallCol[0], b.wallCol[1], b.wallCol[2]) });
  }

  spawn(s) {
    let i = this.P.findIndex((p) => !p.on); if (i < 0) return;
    const b = s.b, k = 1 - s.t / s.dur, top = b.baseY + s.hgt * Math.max(0.12, k);
    const x = b.x0 + Math.random() * (b.x1 - b.x0), z = b.z0 + Math.random() * (b.z1 - b.z0), y = b.baseY + (top - b.baseY) * (0.35 + Math.random() * 0.65);
    const tw = this.tw, kk = Math.min(1, y / tw.H), lk = Math.pow(kk, 1.5) * tw.H * 0.22;
    const dx = x - (tw.x + tw.lean.x * lk), dz = z - (tw.z + tw.lean.y * lk);
    const sz = (0.5 + Math.random() * 1.5) * Math.min(1.6, 0.6 + s.w * 0.06), flat = Math.random() < 0.4;
    const p = this.P[i]; p.on = true; p.t = 0; p.mode = 0; p.fade = 1;
    p.a = Math.atan2(dz, dx); p.r = Math.hypot(dx, dz); p.y = y; p.vy = 2 + Math.random() * 6; p.jit = 0.7 + Math.random() * 0.6; p.hold = 1.3 + Math.random() * 2.4;
    p.w = 0.9 + Math.random() * 0.5; p.x = x; p.z = z; p.vx = 0; p.vz = 0;
    p.sx = flat ? sz * 1.6 : sz; p.sy = flat ? sz * 0.22 : sz * (0.5 + Math.random() * 0.6); p.sz = flat ? sz * 0.7 : sz * (0.6 + Math.random() * 0.5);
    p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.rz = Math.random() * 6; p.ax = (Math.random() - 0.5) * 8; p.ay = (Math.random() - 0.5) * 8; p.az = (Math.random() - 0.5) * 8;
    const r = Math.random(); _c.copy(s.hex); if (r < 0.2) _c.set(0x6a6660); else if (r < 0.32) _c.set(0x4a4038); else _c.multiplyScalar(0.8 + Math.random() * 0.35);
    this.mesh.setColorAt(i, _c); this.mesh.instanceColor.needsUpdate = true;
    if (i + 1 > this.hi) this.hi = i + 1;
  }

  update(h, onDone) {
    const tw = this.tw;
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i]; s.t += h; const u = Math.min(1, s.t / s.dur), g = s.g;
      while (s.spawned < s.n * Math.min(1, u * 1.15)) { s.spawned++; this.spawn(s); }
      const e = u * u, sy = Math.max(0.02, 1 - e), sxz = 1 - 0.55 * e, tl = Math.sin(s.ph + s.t * 9) * 0.05 * u;
      g.scale.set(sxz, sy, sxz); g.rotation.set(tl, s.t * 1.6 * u + tl, -tl); g.position.y = -s.hgt * 0.15 * e;
      // lean toward the funnel as it goes
      const dx = tw.x - s.x, dz = tw.z - s.z, d = Math.hypot(dx, dz) || 1; g.position.x = s.x + (dx / d) * Math.min(d, 3) * e; g.position.z = s.z + (dz / d) * Math.min(d, 3) * e;
      if (u >= 1) { this.scene.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.shells.splice(i, 1); if (onDone) onDone(s.b); }
    }
    const H = tw.H; let hi = 0;
    for (let i = 0; i < this.hi; i++) {
      const p = this.P[i];
      if (!p.on) { if (p.drawn) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); p.drawn = false; } continue; }
      p.t += h;
      if (p.mode === 0) { // sucked in and spiralling up
        const kk = Math.min(1, p.y / H), lk = Math.pow(kk, 1.5) * H * 0.22, cx = tw.x + tw.lean.x * lk, cz = tw.z + tw.lean.y * lk;
        const tr = tw.radiusAt(p.y) * p.jit; p.r += (tr - p.r) * Math.min(1, h * 2.2);
        p.a += h * (2.6 - kk * 1.3) * p.w * (6 / Math.max(6, p.r)) ** 0.5; p.y += p.vy * h; p.vy += h * 1.5;
        p.x = cx + Math.cos(p.a) * p.r; p.z = cz + Math.sin(p.a) * p.r;
        if (p.t > p.hold || p.y > H * 0.9) { // flung out along the tangent
          const sp = 16 + Math.random() * 18; p.mode = 1; p.vx = -Math.sin(p.a) * sp + Math.cos(p.a) * 8; p.vz = Math.cos(p.a) * sp + Math.sin(p.a) * 8; p.vy = 4 + Math.random() * 10; p.t = 0; }
      } else {
        p.vy -= 24 * h; p.x += p.vx * h; p.z += p.vz * h; p.y += p.vy * h;
        if (p.y < 0.3 && p.vy < 0) { p.y = 0.3; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; p.mode = 2; p.t = 0; }
      }
      if (p.mode === 2) { p.vy -= 24 * h; p.y = Math.max(0.2, p.y + p.vy * h); p.x += p.vx * h; p.z += p.vz * h; p.vx *= 0.92; p.vz *= 0.92; if (p.y <= 0.2) p.vy = Math.abs(p.vy) * 0.2; p.fade = Math.max(0, 1 - p.t / 0.9); if (p.fade <= 0) { p.on = false; continue; } }
      p.rx += p.ax * h; p.ry += p.ay * h; p.rz += p.az * h;
      const f = p.fade * Math.min(1, p.t * 4 + 0.3);
      _q.setFromEuler(_e.set(p.rx, p.ry, p.rz)); _p.set(p.x, p.y, p.z); _s.set(p.sx * f, p.sy * f, p.sz * f);
      this.mesh.setMatrixAt(i, _m.compose(_p, _q, _s)); p.drawn = true; hi = i + 1;
    }
    this.mesh.count = Math.max(hi, this.P.some((p) => p.on) ? hi : 0);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const s of this.shells) { this.scene.remove(s.g); s.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    this.shells.length = 0; this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose();
  }
}
