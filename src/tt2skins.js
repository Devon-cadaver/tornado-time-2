// Tornado Time 2: storm skins, a first few from Tornado Time (TORNADO-DESIGN.md section 3) to see how the town's tornado wears them.
// A skin recolours the funnel's two layers, the cloud on top, the dust at its foot and the junk riding it; light > 1 makes it glow.
import * as THREE from 'three';
export const SKINS = {
  classic: { name: 'Classic', icon: '\u{1F32A}\u{FE0F}' },
  fire: { name: 'Firenado', icon: '\u{1F525}', inner: ['#8a1a06', '#ff7a1a'], outer: ['#ff4a10', '#ffc040'], cloud: ['#3a1008', '#c0401a'], dust: ['#6a2a10', '#ff9a40'], junk: ['#ff5a10', '#ffb030', '#3a1a10', '#ffe080'], light: 1.25 },
  acid: { name: 'Acid Storm', icon: '\u{2623}\u{FE0F}', inner: ['#1a4a08', '#7dff3a'], outer: ['#3aff20', '#d0ff60'], cloud: ['#14280a', '#5a9a20'], dust: ['#2a4a10', '#9adf40'], junk: ['#7dff3a', '#c8ff60', '#2a3a14', '#5a2f80'], light: 1.5 },
  halloween: { name: 'Hallowstorm', icon: '\u{1F383}', inner: ['#14081e', '#5a2f80'], outer: ['#7a3aa0', '#ff8a1a'], cloud: ['#0e0614', '#4a2060'], dust: ['#2a1438', '#ff8a1a'], junk: ['#ff8a1a', '#1a1a1a', '#7a3aa0', '#ffd24a'], light: 1.2 },
};
export const skinKey = () => { try { const k = localStorage.getItem('tt2_skin'); return SKINS[k] ? k : 'classic'; } catch (e) { return 'classic'; } };
export const setSkin = (k) => { try { localStorage.setItem('tt2_skin', k); } catch (e) { /* no storage */ } };
const col = (m, ab) => { const u = m.material.uniforms; u.uColA.value.set(ab[0]); u.uColB.value.set(ab[1]); };
export function applySkin(tw, key = skinKey()) {
  const S = SKINS[key]; if (!S || !S.inner) return;
  col(tw.inner, S.inner); col(tw.outer, S.outer); col(tw.cloud, S.cloud); col(tw.dust, S.dust);
  for (const m of [tw.inner, tw.outer]) if (m.material.uniforms.uLight) m.material.uniforms.uLight.value = S.light;
  if (tw.junk) { const c = new THREE.Color(); for (let i = 0; i < tw.junk.count; i++) tw.junk.setColorAt(i, c.set(S.junk[i % S.junk.length])); if (tw.junk.instanceColor) tw.junk.instanceColor.needsUpdate = true; }
}
