// Tornado Time 2: the storm's enemies, modelled for this town (Sean, 2026-12-08: the first ones were Tornado Time's block models,
// and the town's own traffic kit made four times too big; both looked like toys next to the buildings). These are built at
// about real size and then a little over (so they read from where the storm is watched), in many small parts: sloped armour,
// road wheels, hatches, racks, aerials, glass, stripes. Vertex colours in the town's worn, warm palette, each part a shade
// darker toward its underside (a baked soft shadow), one standard material that takes the town's light and casts shadows.
// Every model faces +z. What moves is its own group: the plane's propellers, the truck's radar, the tank's turret.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = new THREE.Color();
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // the same models every time
// vertex colours: the part's colour, a touch different from its neighbours, darker low down
function paint(g, hex, shade = 0.26) {
  g.computeBoundingBox(); const bb = g.boundingBox, P = g.attributes.position, n = P.count, a = new Float32Array(n * 3), h = Math.max(1e-3, bb.max.y - bb.min.y), j = 0.95 + rnd() * 0.1;
  C.set(hex);
  for (let i = 0; i < n; i++) { const k = ((1 - shade) + shade * ((P.getY(i) - bb.min.y) / h)) * j; a[i * 3] = C.r * k; a[i * 3 + 1] = C.g * k; a[i * 3 + 2] = C.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// a box; o.top / o.bot: [sx, sz] squeeze its top or bottom face (sloped armour, a tapered wing); o.shear: [dx, dz] slide the top;
// o.rx, o.ry, o.rz: turned (in that order: z, x, y) before it is put in place
function box(w, h, d, x, y, z, hex, o = {}) {
  const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position;
  if (o.top || o.bot || o.shear) { const t = o.top || [1, 1], b = o.bot || [1, 1], s = o.shear || [0, 0];
    for (let i = 0; i < P.count; i++) { const up = P.getY(i) > 0, k = up ? t : b; P.setX(i, P.getX(i) * k[0] + (up ? s[0] : 0)); P.setZ(i, P.getZ(i) * k[1] + (up ? s[1] : 0)); }
    g.computeVertexNormals(); }
  if (o.rz) g.rotateZ(o.rz); if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry);
  g.translate(x, y, z); return paint(g, hex, o.shade);
}
// a cylinder (or cone: r0 at the +axis end, r1 at the other), along y, x or z
function cyl(r0, r1, len, x, y, z, hex, axis = 'y', seg = 12, o = {}) {
  const g = new THREE.CylinderGeometry(r0, r1, len, seg);
  if (o.sx || o.sz) g.scale(o.sx || 1, 1, o.sz || 1);
  if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
  g.translate(x, y, z); return paint(g, hex, o.shade);
}
function ball(r, x, y, z, hex, sy = 1, seg = 12) { const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1)); g.scale(1, sy, 1); g.translate(x, y, z); return paint(g, hex); }
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.08 });
const mesh = (parts, mat = MAT) => { const g = mergeGeometries(parts); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; };
// lamps: their own unlit material, one per model so each can blink on its own
const lamp = (hex) => new THREE.MeshBasicMaterial({ color: hex });
const glow = (parts, mat) => { const g = mergeGeometries(parts.map((p) => { p.deleteAttribute('color'); return p; })); return new THREE.Mesh(g, mat); };
const blink = (m, on, hz, duty = 0.5, ph = 0) => { const c0 = m.material.color.clone(), off = c0.clone().multiplyScalar(0.12); m.onBeforeRender = () => { m.material.color.copy(((performance.now() / 1000 * hz + ph) % 1) < duty ? c0 : off); }; return m; };

// ---------------------------------------------------------------- the cloud seeder: a twin turboprop, flare racks under its wings
const P_WHITE = '#e4e0d4', P_BELLY = '#b9b5a8', P_RED = '#b8431c', P_NAVY = '#27384a', P_GLASS = '#18232c', P_MET = '#8e9296', P_DARK = '#2a2c2e';
export function makePlane() {
  seed = 11; const g = new THREE.Group(), body = new THREE.Group(), p = [], S = 1.5; body.scale.setScalar(S); g.add(body);
  // fuselage: nose, cabin, tail cone (a little taller than wide), a darker belly
  p.push(cyl(0.2, 0.78, 2.3, 0, 0, 5.55, P_WHITE, 'z', 14, { sz: 1.06 }), ball(0.21, 0, 0, 6.68, P_DARK, 1, 8),
    cyl(0.8, 0.8, 7.6, 0, 0, 0.6, P_WHITE, 'z', 14, { sz: 1.08 }), cyl(0.8, 0.26, 4.9, 0, 0.14, -5.65, P_WHITE, 'z', 14, { sz: 1.08 }),
    box(1.2, 0.3, 9.6, 0, -0.74, 0.4, P_BELLY, { top: [1.15, 1], shade: 0.4 }));
  // the cheat line down each side, the cockpit glass, the cabin windows, the door
  for (const s of [-1, 1]) { p.push(box(0.05, 0.16, 9.2, s * 0.815, -0.12, 0.2, P_RED), box(0.05, 0.07, 9.2, s * 0.82, -0.3, 0.2, P_NAVY));
    for (let i = 0; i < 5; i++) p.push(box(0.05, 0.3, 0.42, s * 0.79, 0.27, 2.3 - i * 0.85, P_GLASS));
  }
  p.push(box(1.24, 0.52, 1.5, 0, 0.5, 4.75, P_GLASS, { top: [0.66, 0.42], shear: [0, -0.42] }), box(0.07, 0.56, 1.54, 0, 0.52, 4.75, P_WHITE, { top: [1, 0.42], shear: [0, -0.42] }), box(1.0, 0.06, 0.7, 0, 0.8, 4.2, P_WHITE));
  // the wings (low, swept back a touch, tips up), their red tips, the flaps' line
  for (const s of [-1, 1]) {
    p.push(box(0.2, 7.4, 2.0, s * 4.3, -0.34, 0.55, P_WHITE, { top: [0.45, 0.52], shear: [0, -0.3], rz: -s * (Math.PI / 2 - 0.07) }),
      box(0.13, 0.7, 1.08, s * 7.85, -0.08, 0.25, P_RED, { top: [0.6, 0.7], shear: [0, -0.1], rz: -s * (Math.PI / 2 - 0.07) }),
      box(4.6, 0.03, 0.06, s * 4.4, -0.2, -0.1, P_BELLY), box(0.9, 0.2, 2.6, s * 1.15, -0.46, 0.6, P_WHITE, { top: [0.6, 0.9] }));
    // an engine on each wing: nacelle, intake, exhaust stubs
    p.push(cyl(0.44, 0.5, 2.5, s * 2.6, -0.1, 1.55, P_WHITE, 'z', 12), cyl(0.5, 0.3, 1.5, s * 2.6, -0.14, -0.4, P_WHITE, 'z', 12), cyl(0.36, 0.44, 0.3, s * 2.6, -0.1, 2.9, P_MET, 'z', 12),
      box(0.3, 0.16, 0.5, s * 2.6, -0.56, 2.3, P_DARK), cyl(0.07, 0.07, 0.5, s * 2.6 + 0.47, -0.2, 2.0, P_DARK, 'z', 6), cyl(0.07, 0.07, 0.5, s * 2.6 - 0.47, -0.2, 2.0, P_DARK, 'z', 6),
      box(0.06, 0.2, 2.3, s * 2.6, 0.38, 1.4, P_RED));
    // cloud seeding gear: a rack of flares under each wing, a burner pod near the tip
    p.push(box(1.5, 0.1, 0.5, s * 5.2, -0.42, -0.1, P_DARK));
    for (let i = 0; i < 6; i++) p.push(cyl(0.06, 0.06, 0.46, s * (4.55 + i * 0.26), -0.52, -0.12, i % 2 ? '#c9a13a' : P_RED, 'z', 6));
    p.push(cyl(0.13, 0.13, 1.5, s * 6.9, -0.34, 0.3, P_MET, 'z', 8), cyl(0.02, 0.13, 0.3, s * 6.9, -0.34, 1.2, P_RED, 'z', 8));
    // tailplane
    p.push(box(0.12, 2.5, 1.2, s * 1.35, 0.42, -7.0, P_WHITE, { top: [0.5, 0.55], shear: [0, -0.22], rz: -s * (Math.PI / 2 - 0.05) }));
  }
  // the fin (swept), its red top, a dorsal fillet, aerials, the belly beacon's mount
  p.push(box(0.16, 2.5, 1.9, 0, 1.55, -6.75, P_WHITE, { top: [0.5, 0.5], shear: [0, -0.95] }), box(0.17, 0.5, 1.0, 0, 2.62, -7.62, P_RED, { top: [0.6, 0.85], shear: [0, -0.18] }),
    box(0.1, 0.5, 2.4, 0, 0.75, -4.6, P_WHITE, { top: [0.4, 0.1], shear: [0, -1.1] }), box(0.03, 0.4, 0.25, 0, 1.0, 1.4, P_DARK, { top: [1, 0.5] }), box(0.03, 0.3, 0.2, 0, 1.0, -1.2, P_DARK, { top: [1, 0.5] }));
  body.add(mesh(p));
  // propellers: a spinner, four blades, and the blur of them turning
  const props = [], disc = new THREE.MeshBasicMaterial({ color: 0xd8dcdc, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const pr = new THREE.Group(), q = [cyl(0.03, 0.26, 0.6, 0, 0, 0.3, P_MET, 'z', 10)];
    for (let i = 0; i < 4; i++) { q.push(box(0.2, 1.25, 0.05, 0, 0.75, 0.06, P_DARK, { top: [0.6, 1], rz: i * Math.PI / 2, ry: 0 }), box(0.13, 0.16, 0.055, 0, 1.3, 0.06, '#d9b42c', { rz: i * Math.PI / 2 })); }
    pr.add(mesh(q)); const d = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), disc); d.position.z = 0.08; pr.add(d); pr.position.set(s * 2.6, -0.1, 3.05); body.add(pr); props.push(pr); }
  // lights: red on the left wingtip, green on the right, a white tail light, a red beacon that flashes
  body.add(glow([box(0.1, 0.1, 0.2, 8.2, -0.05, 0.5, '#fff')], lamp(0xff2a1a)), glow([box(0.1, 0.1, 0.2, -8.2, -0.05, 0.5, '#fff')], lamp(0x2aff5a)),
    blink(glow([ball(0.13, 0, 0.98, 0.2, '#fff', 1, 6), ball(0.13, 0, -0.95, 0.4, '#fff', 1, 6)], lamp(0xff3020)), true, 1.1, 0.18), glow([box(0.14, 0.12, 0.3, 1.2, -0.4, 1.75, '#fff'), box(0.14, 0.12, 0.3, -1.2, -0.4, 1.75, '#fff')], lamp(0xfff2c0)));
  g.userData.props = props; g.userData.rackX = 5.2 * S; g.userData.span = 16.6 * S; return g;
}

// ---------------------------------------------------------------- the storm chaser: an armoured intercept truck, radar turning on its roof
const T_STEEL = '#7b8086', T_LITE = '#90969b', T_DARKS = '#4a4f54', T_BLACK = '#17181a', T_ORANGE = '#cf5a1e', T_YEL = '#d9b42c', T_TYRE = '#141414', T_RIM = '#7d8185';
export function makeChaser() {
  seed = 23; const g = new THREE.Group(), body = new THREE.Group(), p = [], S = 1.45; body.scale.setScalar(S); g.add(body);
  // chassis and six fat wheels on three axles, mud guards over them
  p.push(box(2.1, 0.34, 6.5, 0, 0.78, 0, T_BLACK), box(1.1, 0.3, 0.9, 0, 0.6, 2.2, T_BLACK), box(1.1, 0.3, 1.9, 0, 0.6, -1.9, T_BLACK));
  for (const z of [2.2, -1.3, -2.55]) for (const s of [-1, 1]) {
    p.push(cyl(0.56, 0.56, 0.46, s * 1.08, 0.56, z, T_TYRE, 'x', 14), cyl(0.3, 0.3, 0.48, s * 1.08, 0.56, z, T_RIM, 'x', 8), cyl(0.12, 0.12, 0.52, s * 1.08, 0.56, z, T_BLACK, 'x', 6),
      box(0.5, 0.08, 1.4, s * 1.1, 1.2, z, T_DARKS, { top: [1, 0.7] }));
  }
  // the armoured shell: lower body, skirts that drop to the road against the wind, a sloped bonnet, the cab, the box behind it
  p.push(box(2.5, 0.85, 6.6, 0, 1.42, 0, T_STEEL, { top: [0.95, 0.98] }), box(2.3, 0.5, 1.9, 0, 2.02, 2.25, T_STEEL, { top: [0.86, 0.7], shear: [0, -0.2] }),
    box(2.4, 1.05, 2.5, 0, 2.38, 0.05, T_LITE, { top: [0.8, 0.8], shear: [0, -0.12] }), box(2.44, 1.0, 2.5, 0, 2.34, -2.0, T_STEEL, { top: [0.92, 0.96] }),
    box(2.52, 0.17, 6.62, 0, 1.52, 0, T_ORANGE), box(2.53, 0.05, 6.63, 0, 1.38, 0, T_BLACK));
  for (const s of [-1, 1]) { p.push(box(0.08, 0.62, 2.1, s * 1.3, 0.83, 0.45, T_DARKS, { rz: s * 0.2 }), box(0.08, 0.5, 0.7, s * 1.3, 0.88, 3.0, T_DARKS, { rz: s * 0.2 }));
    // side windows behind steel slats, a door line, a mirror, steps
    p.push(box(0.06, 0.5, 1.5, s * 1.08, 2.5, 0.1, '#1b2730', { rz: -s * 0.2 })); for (let i = 0; i < 3; i++) p.push(box(0.05, 0.05, 1.6, s * 1.12, 2.34 + i * 0.17, 0.1, T_DARKS, { rz: -s * 0.2 }));
    p.push(box(0.03, 0.8, 0.04, s * 1.27, 1.5, -0.75, T_BLACK), box(0.22, 0.3, 0.08, s * 1.42, 2.3, 1.2, T_BLACK), box(0.3, 0.05, 0.8, s * 1.32, 0.95, 0.9, T_BLACK),
      box(0.06, 0.34, 0.7, s * 1.23, 2.4, -2.0, '#1b2730')); }
  // windscreen (raked) behind a hail grille, wipers' sill
  p.push(box(1.9, 0.78, 0.08, 0, 2.42, 1.2, '#1b2730', { rx: -0.42 })); for (let i = 0; i < 5; i++) p.push(box(0.05, 0.84, 0.05, -0.8 + i * 0.4, 2.44, 1.26, T_DARKS, { rx: -0.42 }));
  p.push(box(2.0, 0.05, 0.05, 0, 2.44, 1.28, T_DARKS, { rx: -0.42 }), box(2.0, 0.06, 0.12, 0, 2.03, 1.42, T_BLACK));
  // front: bull bar, winch, grille; rear: yellow and black hazard stripes, a spare wheel, cans
  p.push(box(2.5, 0.14, 0.14, 0, 1.1, 3.42, T_BLACK), box(2.5, 0.14, 0.14, 0, 1.6, 3.42, T_BLACK), box(0.14, 0.7, 0.14, -0.8, 1.35, 3.42, T_BLACK), box(0.14, 0.7, 0.14, 0.8, 1.35, 3.42, T_BLACK),
    box(0.7, 0.3, 0.3, 0, 0.95, 3.4, T_DARKS), box(1.5, 0.4, 0.06, 0, 1.75, 3.31, T_BLACK));
  for (let i = 0; i < 8; i++) p.push(box(0.3, 0.3, 0.05, -1.05 + i * 0.3, 1.2, -3.32, i % 2 ? T_BLACK : T_YEL, { rz: 0.5 }));
  p.push(cyl(0.5, 0.5, 0.3, 0, 2.2, -3.4, T_TYRE, 'z', 12), cyl(0.26, 0.26, 0.32, 0, 2.2, -3.42, T_RIM, 'z', 8), box(0.3, 0.5, 0.18, -0.9, 2.1, -3.35, '#6a2a1e'), box(0.3, 0.5, 0.18, 0.9, 2.1, -3.35, '#3a4a32'));
  // the roof: a rack, the light bar, a weather mast with its wind cups, an exhaust stack, a camera turret, aerials
  p.push(box(2.0, 0.06, 2.4, 0, 2.92, -1.9, T_BLACK), box(1.5, 0.16, 0.3, 0, 3.0, 0.4, T_BLACK), cyl(0.05, 0.05, 2.0, -0.95, 3.9, -3.0, T_RIM), box(0.9, 0.04, 0.04, -0.95, 4.86, -3.0, T_RIM), box(0.04, 0.04, 0.9, -0.95, 4.86, -3.0, T_RIM),
    cyl(0.09, 0.09, 1.5, 1.1, 3.4, -0.9, T_DARKS), cyl(0.12, 0.12, 0.3, 1.1, 4.2, -0.9, T_BLACK), box(0.5, 0.34, 0.5, 0, 3.12, -0.25, T_DARKS), cyl(0.14, 0.14, 0.36, 0, 3.14, 0.1, T_BLACK, 'z', 8),
    cyl(0.02, 0.02, 2.4, 0.9, 4.1, -2.9, T_BLACK, 'y', 4), cyl(0.02, 0.02, 1.8, 0.6, 3.8, -2.9, T_BLACK, 'y', 4), box(0.8, 0.4, 0.6, -0.4, 3.15, -2.3, '#5a5f52'), box(0.6, 0.3, 0.9, 0.5, 3.1, -2.2, '#3e434a'));
  for (const [x, z] of [[-0.5, -3.0], [-1.4, -3.0], [-0.95, -2.55], [-0.95, -3.45]]) p.push(ball(0.09, x, 4.86, z, T_BLACK, 1, 6));
  body.add(mesh(p));
  // the radar: a white dome on a post, a dish arm turning on top of it
  const mast = new THREE.Group(); mast.position.set(0, 3.0, -1.55); body.add(mast);
  body.add(mesh([cyl(0.16, 0.2, 0.5, 0, 3.2, -1.55, T_DARKS), ball(0.5, 0, 3.75, -1.55, '#dedbd0', 0.85, 12)]));
  mast.add(mesh([cyl(0.05, 0.05, 0.5, 0, 1.35, 0, T_RIM), box(1.5, 0.14, 0.22, 0, 1.62, 0, '#dedbd0', { top: [1, 0.6] }), box(0.2, 0.3, 0.3, 0.6, 1.62, 0, T_ORANGE)]));
  // lamps: amber flashers on the bar (each half in turn), headlights, tail lights
  body.add(blink(glow([box(0.36, 0.14, 0.26, -0.52, 3.06, 0.42, '#fff')], lamp(0xffa018)), true, 2.2, 0.5, 0), blink(glow([box(0.36, 0.14, 0.26, 0.52, 3.06, 0.42, '#fff')], lamp(0xffa018)), true, 2.2, 0.5, 0.5),
    glow([box(0.34, 0.2, 0.06, -0.85, 1.75, 3.33, '#fff'), box(0.34, 0.2, 0.06, 0.85, 1.75, 3.33, '#fff'), box(0.12, 0.12, 0.06, -0.35, 3.0, 0.57, '#fff'), box(0.12, 0.12, 0.06, 0.35, 3.0, 0.57, '#fff')], lamp(0xfff2c0)),
    glow([box(0.3, 0.14, 0.05, -1.0, 1.75, -3.32, '#fff'), box(0.3, 0.14, 0.05, 1.0, 1.75, -3.32, '#fff')], lamp(0xff2a1a)));
  // the camera's flash (tt2foes.js lights it when a picture is taken)
  const fm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), fl = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), fm);
  fl.scale.setScalar(2.4); fl.position.set(0, 3.14 * S, 0.5 * S); g.add(fl);
  g.userData.mast = mast; g.userData.flash = fl; g.userData.fm = fm; return g;
}

// ---------------------------------------------------------------- the army's tank: sloped hull, seven road wheels a side, a turret that tracks the storm
const K_OLIVE = '#5b6045', K_LITE = '#6c7152', K_DARK = '#40452f', K_SAND = '#6e6248', K_TRACK = '#1f201c', K_METAL = '#2b2d28', K_RUB = '#33352e';
export function makeTank() {
  seed = 37; const g = new THREE.Group(), body = new THREE.Group(), p = [], S = 1.25; body.scale.setScalar(S); g.add(body);
  // tracks (cut back at each end), road wheels with pale hubs, the drive sprocket and idler, return rollers
  for (const s of [-1, 1]) {
    p.push(box(0.78, 1.04, 8.1, s * 1.5, 0.56, 0, K_TRACK, { bot: [1, 0.82], shade: 0.45 }));
    for (let i = 0; i < 7; i++) { const z = -2.85 + i * 0.95; p.push(cyl(0.36, 0.36, 0.2, s * 1.93, 0.42, z, K_RUB, 'x', 12), cyl(0.2, 0.2, 0.22, s * 1.94, 0.42, z, K_OLIVE, 'x', 8), cyl(0.07, 0.07, 0.25, s * 1.95, 0.42, z, K_METAL, 'x', 6)); }
    p.push(cyl(0.34, 0.34, 0.2, s * 1.93, 0.66, 3.72, K_METAL, 'x', 10), cyl(0.34, 0.34, 0.2, s * 1.93, 0.66, -3.72, K_METAL, 'x', 10));
    // armoured skirts in panels, mud flaps
    for (let i = 0; i < 6; i++) p.push(box(0.09, 0.56, 1.2, s * 1.93, 1.0, -3.1 + i * 1.24, i === 2 || i === 4 ? K_SAND : K_OLIVE, { bot: [1, 0.96] }));
    p.push(box(0.8, 0.07, 8.2, s * 1.5, 1.3, 0, K_OLIVE), box(0.8, 0.4, 0.06, s * 1.5, 1.05, -4.08, K_RUB), box(0.8, 0.3, 0.06, s * 1.5, 1.15, 4.1, K_RUB, { rx: 0.5 }));
    // stowage boxes along the hull top's edges, a tow cable
    p.push(box(0.5, 0.26, 1.5, s * 1.5, 1.46, -1.6, K_DARK), box(0.5, 0.22, 1.0, s * 1.5, 1.44, 0.9, K_OLIVE), cyl(0.03, 0.03, 2.8, s * 1.2, 1.38, -0.2, K_METAL, 'z', 5));
  }
  // the hull: tub, the sloped front plate, the deck, engine grilles and the exhaust at the back
  p.push(box(2.3, 0.75, 7.6, 0, 0.85, 0, K_DARK, { shade: 0.5 }), box(3.0, 0.42, 6.6, 0, 1.36, -0.5, K_OLIVE, { top: [0.98, 1] }),
    box(3.0, 0.62, 1.9, 0, 1.2, 3.5, K_OLIVE, { top: [1, 0.12], shear: [0, -0.84] }), box(2.3, 0.5, 0.9, 0, 0.85, 3.85, K_DARK, { bot: [1, 0.3], shear: [0, 0] }),
    box(2.7, 0.1, 2.5, 0, 1.6, -2.6, K_DARK), box(2.4, 0.5, 0.12, 0, 1.05, -3.84, K_METAL));
  for (let i = 0; i < 6; i++) p.push(box(2.3, 0.05, 0.12, 0, 1.67, -3.6 + i * 0.4, K_METAL));
  for (let i = 0; i < 5; i++) p.push(box(0.36, 0.06, 0.34, -0.9 + i * 0.45, 0.9, -3.92, K_TRACK));
  p.push(box(0.5, 0.1, 0.6, -0.5, 1.6, 2.2, K_DARK), cyl(0.05, 0.05, 0.3, 1.2, 1.2, 4.2, K_METAL, 'z', 5), cyl(0.05, 0.05, 0.3, -1.2, 1.2, 4.2, K_METAL, 'z', 5));
  body.add(mesh(p));
  // the turret: it turns to follow the storm (tt2foes.js); its gun fires from the muzzle
  const tur = new THREE.Group(), q = []; tur.position.set(0, 1.6, 0.3); body.add(tur);
  q.push(cyl(1.25, 1.3, 0.16, 0, 0.08, 0, K_METAL, 'y', 16),
    box(3.0, 0.82, 3.4, 0, 0.56, -0.5, K_LITE, { top: [0.8, 0.9], bot: [1, 1] }), box(2.9, 0.8, 1.7, 0, 0.55, 1.75, K_LITE, { top: [0.62, 0.4], bot: [1, 1], shear: [0, -0.42] }),
    box(2.5, 0.5, 1.1, 0, 0.52, -2.6, K_DARK), box(2.6, 0.04, 1.2, 0, 0.8, -2.62, K_METAL), box(0.7, 0.3, 0.5, -0.6, 0.86, -2.6, K_SAND), box(0.8, 0.24, 0.4, 0.5, 0.86, -2.7, '#4a4f3a'),
    box(0.9, 0.62, 0.7, 0, 0.5, 2.45, K_DARK, { top: [0.8, 0.9] }),
    cyl(0.12, 0.13, 4.6, 0, 0.5, 5.0, K_METAL, 'z', 10), cyl(0.2, 0.2, 0.8, 0, 0.5, 4.9, K_DARK, 'z', 10), cyl(0.16, 0.16, 0.34, 0, 0.5, 7.28, K_METAL, 'z', 10), cyl(0.17, 0.2, 1.0, 0, 0.5, 3.1, K_OLIVE, 'z', 10),
    // hatches, the commander's cupola and machine gun, the gunner's sight, smoke launchers, aerials
    cyl(0.42, 0.46, 0.22, 0.62, 1.06, -0.5, K_DARK, 'y', 12), cyl(0.3, 0.3, 0.05, 0.62, 1.2, -0.5, K_OLIVE, 'y', 10), cyl(0.36, 0.36, 0.08, -0.68, 1.0, -0.6, K_DARK, 'y', 10),
    box(0.1, 0.14, 1.2, 0.62, 1.42, 0.0, K_METAL), box(0.16, 0.2, 0.34, 0.62, 1.36, -0.4, K_METAL), cyl(0.04, 0.04, 0.3, 0.62, 1.22, -0.25, K_METAL, 'y', 5),
    box(0.4, 0.3, 0.5, -0.6, 1.08, 0.9, K_DARK), box(0.3, 0.2, 0.04, -0.6, 1.1, 1.16, '#1b2730'),
    cyl(0.015, 0.02, 2.6, -1.1, 2.2, -2.2, K_METAL, 'y', 4), cyl(0.015, 0.02, 2.0, 1.1, 1.9, -2.2, K_METAL, 'y', 4));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.push(cyl(0.07, 0.07, 0.3, s * (1.42 - i * 0.02), 0.62 + (i % 2) * 0.16, 0.7 - i * 0.22, K_METAL, 'z', 6, {}));
  tur.add(mesh(q));
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.5, 7.5); tur.add(muzzle);
  body.add(glow([box(0.22, 0.14, 0.06, -1.2, 1.2, 4.34, '#fff'), box(0.22, 0.14, 0.06, 1.2, 1.2, 4.34, '#fff')], lamp(0xfff2c0)), glow([box(0.2, 0.1, 0.05, -1.2, 1.3, -3.9, '#fff'), box(0.2, 0.1, 0.05, 1.2, 1.3, -3.9, '#fff')], lamp(0xc02018)));
  g.userData.tur = tur; g.userData.muzzle = muzzle; return g;
}

// ---------------------------------------------------------------- a soldier: helmet, pack, rifle up at the storm (three make a squad)
const S_OLIVE = '#5a6142', S_DARK = '#3b4030', S_SKIN = '#b98a62', S_BOOT = '#1d1c18', S_GUN = '#1a1a1a';
export function makeSoldier() {
  seed = 51; const p = [];
  for (const s of [-1, 1]) p.push(box(0.34, 1.0, 0.4, s * 0.22, 0.6, s * 0.12, S_DARK), box(0.36, 0.2, 0.56, s * 0.22, 0.1, s * 0.12 + 0.08, S_BOOT));
  p.push(box(0.86, 0.95, 0.5, 0, 1.55, 0, S_OLIVE, { top: [1.08, 1] }), box(0.9, 0.16, 0.54, 0, 1.12, 0, S_BOOT), box(0.6, 0.7, 0.3, 0, 1.6, -0.38, S_DARK),
    box(0.36, 0.34, 0.36, 0, 2.2, 0, S_SKIN), cyl(0.3, 0.33, 0.22, 0, 2.42, 0, S_OLIVE, 'y', 8), box(0.7, 0.05, 0.7, 0, 2.32, 0, S_OLIVE),
    box(0.24, 0.26, 0.9, 0.42, 1.72, 0.36, S_OLIVE, { rx: -0.25 }), box(0.24, 0.26, 0.8, -0.38, 1.66, 0.3, S_OLIVE, { rx: -0.2, ry: 0.5 }),
    box(0.1, 0.16, 1.7, 0.16, 1.86, 0.86, S_GUN, { rx: -0.3 }), box(0.1, 0.3, 0.14, 0.16, 1.62, 0.6, S_GUN));
  const g = new THREE.Group(), m = mesh(p); m.scale.setScalar(1.15); g.add(m); return g;
}
